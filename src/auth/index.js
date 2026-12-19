// Authentication module for Kowloon client

import { getToken, setToken, removeToken } from '../utils/storage.js';
import { AuthenticationError, NetworkError } from '../utils/errors.js';

/**
 * Authentication client
 */
export class AuthClient {
  /**
   * @param {HttpClient} http - HTTP client instance
   * @param {Object} storage - Optional custom storage adapter
   */
  constructor(http, storage = null) {
    this.http = http;
    // null must mean "use the default", not be passed through as the
    // adapter (storage helpers only apply their default for undefined).
    this.storage = storage ?? undefined;
    this._user = null;
    this._token = null;
    // True once storage has been read, so "no token" is cached too rather
    // than hitting storage on every anonymous request. Reset on set/logout.
    this._tokenLoaded = false;
    // Callbacks run whenever the session identity changes (login, register,
    // setSession, logout) -- KowloonClient uses this to drop per-user caches.
    this._sessionListeners = [];
  }

  /** @private */
  _sessionChanged() {
    for (const fn of this._sessionListeners) {
      try { fn(); } catch { /* listener errors must not break auth */ }
    }
  }

  /**
   * Get current auth token
   * @returns {Promise<string|null>}
   */
  async getToken() {
    if (this._tokenLoaded) return this._token;
    const stored = (await getToken('kowloon_token', this.storage)) || null;
    // A login/setSession/logout may have landed while the storage read was
    // in flight; it wins. Overwriting it here dropped a fresh login's token
    // for the rest of the session (every request then went out signed out).
    if (!this._tokenLoaded) {
      this._token = stored;
      this._tokenLoaded = true;
    }
    return this._token;
  }

  /**
   * Called by HttpClient when the server rejects `token` with a 401. Logs
   * out only if that token is still the current one (a re-login during the
   * in-flight request must not be undone). @private
   * @returns {Promise<boolean>} true if the session was cleared
   */
  async _invalidateToken(token) {
    if (!token || (await this.getToken()) !== token) return false;
    await this.logout();
    return true;
  }

  /**
   * Get current user
   * @returns {Object|null}
   */
  getUser() {
    return this._user;
  }

  /**
   * Check if user is authenticated
   * @returns {Promise<boolean>}
   */
  async isAuthenticated() {
    return !!(await this.getToken());
  }

  /**
   * Register a new user. Kowloon has no server-wide open-signup switch — every
   * registration requires a valid invite code, individual or an admin-issued
   * "open" link (which can itself be unlimited-redemption).
   * @param {Object} credentials
   * @param {string} credentials.username - Username
   * @param {string} credentials.password - Password
   * @param {string} credentials.inviteCode - Invite code (always required)
   * @param {string} [credentials.email] - Email (optional)
   * @param {Object} [credentials.profile] - Profile data (optional)
   * @param {string[]} [credentials.acknowledgedRules] - IDs of every server rule the user ticked off
   * @param {boolean} [credentials.acceptTerms] - True when the user agreed to the ToS + Privacy Policy. Required by servers that have published those pages.
   * @returns {Promise<Object>} { user, token }
   */
  async register(credentials) {
    const { username, password, email, profile, inviteCode, acknowledgedRules, acceptTerms } = credentials;

    if (!username || !password) {
      throw new AuthenticationError('Username and password are required');
    }
    if (!inviteCode) {
      throw new AuthenticationError('An invite code is required to register');
    }

    const response = await this.http.post('/register', {
      username,
      password,
      email,
      profile,
      inviteCode,
      acknowledgedRules,
      acceptTerms,
    });

    // Servers that require email verification create the account but hold
    // it until the link is clicked: no token yet. That's success, not an
    // error -- throwing here showed "Registration failed" for an account
    // that existed, after the invite was spent (2026-11-29 audit).
    if (response.requiresVerification) {
      return { requiresVerification: true, message: response.message || null, user: response.user || null };
    }
    if (!response.token) {
      throw new AuthenticationError('Registration failed - no token received');
    }

    // Store token and user
    this._token = response.token;
    this._tokenLoaded = true;
    this._user = response.user;
    await setToken(this._token, 'kowloon_token', this.storage);
    this._sessionChanged();

    return {
      user: this._user,
      token: this._token,
    };
  }

  /**
   * Login with username and password
   * @param {Object} credentials
   * @param {string} [credentials.username] - Username
   * @param {string} [credentials.id] - User ID (@user@domain)
   * @param {string} credentials.password - Password
   * @returns {Promise<Object>} { user, token }
   */
  async login(credentials) {
    const { username, id, password } = credentials;

    if ((!username && !id) || !password) {
      throw new AuthenticationError('Username/ID and password are required');
    }

    const response = await this.http.post('/auth/login', {
      username,
      id,
      password,
    });

    if (!response.token) {
      throw new AuthenticationError('Login failed - no token received');
    }

    // Store token and user
    this._token = response.token;
    this._tokenLoaded = true;
    this._user = response.user;
    await setToken(this._token, 'kowloon_token', this.storage);
    this._sessionChanged();

    return {
      user: this._user,
      token: this._token,
    };
  }

  /**
   * Adopt an already-issued token + user (e.g. a visiting session token
   * returned by client.oauth.exchange()) without hitting /auth/login.
   * @param {string} token
   * @param {Object} user
   * @returns {Promise<void>}
   */
  async setSession(token, user) {
    this._token = token;
    this._tokenLoaded = true;
    this._user = user;
    await setToken(this._token, 'kowloon_token', this.storage);
    this._sessionChanged();
  }

  /**
   * Logout (clear token and user)
   * @returns {Promise<void>}
   */
  async logout() {
    this._token = null;
    this._tokenLoaded = true;
    this._user = null;
    await removeToken('kowloon_token', this.storage);
    this._sessionChanged();
  }

  /**
   * Restore session from stored token
   * @returns {Promise<Object|null>} User object if session restored, null otherwise
   */
  async restoreSession() {
    const token = await this.getToken();
    if (!token) return null;

    try {
      const payload = this._decodeToken(token);
      this._user = payload.user || null;
      if (!this._user?.id) {
        await this.logout();
        return null;
      }
      // Expired token: don't resurrect a dead session from the cached
      // snapshot (exp is seconds since epoch).
      if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
        await this.logout();
        return null;
      }
      // Fetch fresh profile/prefs/admin flag so stale JWT snapshot doesn't linger.
      // isServerAdmin / isServerMod and the user's system-circle IDs (following, groups,
      // etc.) are not in the JWT payload — only /auth/me carries them.
      try {
        const fresh = await this.http.get('/auth/me');
        const freshUser = fresh?.user;
        if (freshUser?.id) {
          this._user = {
            ...this._user,
            profile: freshUser.profile ?? this._user.profile,
            prefs: freshUser.prefs ?? this._user.prefs,
            isServerAdmin: !!freshUser.isServerAdmin,
            isServerMod: !!freshUser.isServerMod,
            following: freshUser.following ?? this._user.following,
            allFollowing: freshUser.allFollowing ?? this._user.allFollowing,
            blocked: freshUser.blocked ?? this._user.blocked,
            muted: freshUser.muted ?? this._user.muted,
            groups: freshUser.groups ?? this._user.groups,
            // Own email (Settings). Absent for visiting sessions.
            ...('email' in freshUser
              ? { email: freshUser.email, emailVerified: !!freshUser.emailVerified }
              : {}),
          };
        }
      } catch (err) {
        // The server rejecting the token (401/403) or the account no longer
        // existing (404) ends the session. A network failure (offline,
        // timeout) or a transient 5xx keeps the cached snapshot.
        if (!(err instanceof NetworkError) && [401, 403, 404].includes(err?.statusCode)) {
          await this.logout();
          return null;
        }
      }
      return this._user;
    } catch (e) {
      // Invalid token, clear it
      await this.logout();
      return null;
    }
  }

  /**
   * Change the logged-in user's password.
   * Returns a fresh token, which replaces the stored one so the current
   * session survives the change. The server signs out all OTHER existing
   * sessions (tokens issued before the change are rejected).
   * @param {Object} passwords
   * @param {string} passwords.currentPassword
   * @param {string} passwords.newPassword
   * @returns {Promise<{ok: boolean, token: string}>}
   */
  async changePassword({ currentPassword, newPassword } = {}) {
    if (!currentPassword || !newPassword) {
      throw new AuthenticationError(
        'Current password and new password are required'
      );
    }

    const response = await this.http.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });

    if (response?.token) {
      this._token = response.token;
      this._tokenLoaded = true;
      await setToken(this._token, 'kowloon_token', this.storage);
    }

    return response;
  }

  /**
   * Ask the server to email a password-reset link. Works signed out. Pass
   * the account's email, or its username / Kowloon ID for people who forgot
   * which email they used; the link always goes to the email on file. The
   * server answers the same whether or not the account exists, so this never
   * reveals who has one. The link opens the server's web reset page.
   * @param {Object} options
   * @param {string} [options.email]
   * @param {string} [options.username] "ann", "@ann" or "@ann@this.server"
   * @returns {Promise<{ok: boolean, message: string}>}
   */
  async requestPasswordReset({ email, username } = {}) {
    if (email) return await this.http.post('/auth/forgot-password', { email: email.trim() });
    if (username) return await this.http.post('/auth/forgot-password', { username: username.trim() });
    throw new AuthenticationError('Email or username is required');
  }

  /**
   * Ask the server to send a new email-verification link. Works signed in or
   * out. The server answers the same whether or not the address exists or is
   * already verified (no account enumeration).
   * @param {Object} options
   * @param {string} options.email
   */
  async resendVerification({ email } = {}) {
    if (!email) throw new AuthenticationError('Email is required');
    return await this.http.post('/auth/resend-verification', { email: email.trim() });
  }

  /**
   * Change the logged-in user's email address. Requires the current
   * password (the email is how an account is recovered). The new address
   * starts unverified and is sent a verification link.
   * @param {Object} options
   * @param {string} options.password
   * @param {string} options.email
   * @returns {Promise<{ok: boolean, email: string, verificationSent: boolean}>}
   */
  async changeEmail({ password, email } = {}) {
    if (!password || !email) {
      throw new AuthenticationError('Password and new email are required');
    }
    const res = await this.http.post('/auth/change-email', { password, email });
    if (this._user && res?.email) {
      this._user = { ...this._user, email: res.email, emailVerified: false };
    }
    return res;
  }

  /**
   * Sign out every other session on this account (other phones, browsers)
   * and keep this one: the server returns a fresh token, which is stored.
   * @returns {Promise<{ok: boolean}>}
   */
  async signOutEverywhere() {
    const response = await this.http.post('/auth/sign-out-everywhere', {});
    if (response?.token) {
      this._token = response.token;
      this._tokenLoaded = true;
      await setToken(this._token, 'kowloon_token', this.storage);
    }
    return response;
  }

  /**
   * "Download my data": status of the latest copy, or null. Once ready it
   * carries `downloadUrl`, a signed link good for an hour -- open it in a
   * browser to save the zip. Other fields: status (pending, running, done,
   * failed), stage, readyAt, expiresAt, sizeBytes, fileName, error.
   * @returns {Promise<Object|null>}
   */
  async getDataExport() {
    const res = await this.http.get('/auth/export');
    return res?.export ?? null;
  }

  /**
   * Ask for a new copy of your data. It's built in the background; poll
   * getDataExport() for progress. The server also emails when it's ready.
   * Throws (status 429) if asked again within an hour.
   * @returns {Promise<Object>} the export's status
   */
  async requestDataExport() {
    const res = await this.http.post('/auth/export', {});
    return res?.export ?? null;
  }

  /**
   * Permanently delete the logged-in user's account (Apple App Store
   * Guideline 5.1.1(v) self-service deletion). Requires the current
   * password. On success the account and its content are gone server-side,
   * so this clears the local session the same as logout() rather than
   * storing a token.
   * @param {Object} options
   * @param {string} options.password
   * @returns {Promise<{ok: boolean}>}
   */
  async deleteAccount({ password } = {}) {
    if (!password) {
      throw new AuthenticationError('Password is required');
    }

    const response = await this.http.post('/auth/delete-account', { password });
    await this.logout();
    return response;
  }

  /**
   * Decode JWT token (client-side only, does NOT verify signature)
   * @private
   * @param {string} token - JWT token
   * @returns {Object} Decoded payload
   */
  _decodeToken(token) {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) throw new Error('Invalid token format');

      // JWTs use base64url — normalize to standard base64 before decoding
      let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';

      const decoded = JSON.parse(
        typeof Buffer !== 'undefined'
          ? Buffer.from(b64, 'base64').toString('utf8')
          : atob(b64)
      );

      return decoded;
    } catch (e) {
      throw new AuthenticationError('Failed to decode token');
    }
  }
}

export default AuthClient;
