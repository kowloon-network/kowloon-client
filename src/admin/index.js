// Admin module for Kowloon client
// Separate import: import { AdminClient } from 'kowloon-client/admin'
// Requires server admin or moderator role.

import { ValidationError } from '../utils/errors.js';

// DiscoverySection.contentType by curatable refType — single source of truth
// so web/mobile "Add to Discovery" UIs don't each hardcode this mapping (and
// drift from the server's contentType enum in schema/DiscoverySection.js).
// A section is one-per-type (locked design decision), so the caller doesn't
// need to ask the admin which shelf to use — it's implied by what they're
// curating.
export const DISCOVERY_CONTENT_TYPE_BY_REF_TYPE = {
  Post: 'posts',
  Circle: 'circles',
  Group: 'groups',
  Server: 'servers',
};

/**
 * Admin client — all methods hit /admin/* endpoints
 * Bypasses normal visibility, can optionally include soft-deleted items.
 */
export class AdminClient {
  /**
   * @param {HttpClient} http - HTTP client instance
   */
  constructor(http) {
    this.http = http;
  }

  /**
   * Build standard list params
   * @private
   */
  _listParams({ page, limit, since, showDeleted, type, deleted, search, status, targetType, actorId } = {}) {
    const params = {};
    if (page) params.page = page;
    if (limit) params.limit = limit;
    if (since) params.since = since;
    // showDeleted was the only way to reach ?deleted=, so a caller passing a
    // raw `deleted` value (e.g. AdminUsersPage's "All" filter, deleted:
    // 'include') was silently dropped -- never reached the server.
    if (showDeleted) params.deleted = 'true';
    else if (deleted) params.deleted = deleted;
    if (type) params.type = type;
    if (search) params.search = search;
    // status was missing entirely -- getFlagged({ status: filter }) (the
    // Moderation page's Open/Resolved/Dismissed tabs) silently always fell
    // back to the server's own "open" default, no matter which tab was active.
    if (status) params.status = status;
    if (targetType) params.targetType = targetType;
    if (actorId) params.actorId = actorId;
    return params;
  }

  // ---- Activities ----

  async getActivities(options = {}) {
    return await this.http.get('/admin/activities', { params: this._listParams(options) });
  }

  async getActivity(options) {
    const { activityId } = options;
    if (!activityId) throw new ValidationError('activityId is required');
    return await this.http.get(`/admin/activities/${encodeURIComponent(activityId)}`);
  }

  async updateActivity(options) {
    const { activityId, updates } = options;
    if (!activityId) throw new ValidationError('activityId is required');
    return await this.http.patch(`/admin/activities/${encodeURIComponent(activityId)}`, updates);
  }

  async deleteActivity(options) {
    const { activityId, fullDelete } = options;
    if (!activityId) throw new ValidationError('activityId is required');
    const params = {};
    if (fullDelete) params.fullDelete = 'true';
    return await this.http.delete(`/admin/activities/${encodeURIComponent(activityId)}`, { params });
  }

  // ---- Users ----

  async getUsers(options = {}) {
    return await this.http.get('/admin/users', { params: this._listParams(options) });
  }

  /**
   * Create an account directly, bypassing registration (invite codes, open/
   * closed registration). Omit `password` and the server generates a strong
   * one and returns it as `generatedPassword` — returned exactly once, so
   * surface it to the admin rather than discarding it.
   * @param {Object} options
   * @param {string} options.username - lowercase letters, numbers, underscores
   * @param {string} [options.password] - omit to have one generated
   * @param {string} [options.email]
   * @param {string} [options.name] - display name
   * @returns {Promise<{ok: boolean, user: Object, generatedPassword?: string}>}
   */
  async createUser(options = {}) {
    const { username, password, email, name } = options;
    if (!username) throw new ValidationError('username is required');
    return await this.http.post('/admin/users', {
      username,
      ...(password ? { password } : {}),
      ...(email ? { email } : {}),
      ...(name ? { name } : {}),
    });
  }

  async getUser(options) {
    const { userId } = options;
    if (!userId) throw new ValidationError('userId is required');
    return await this.http.get(`/admin/users/${encodeURIComponent(userId)}`);
  }

  async updateUser(options) {
    const { userId, updates } = options;
    if (!userId) throw new ValidationError('userId is required');
    return await this.http.patch(`/admin/users/${encodeURIComponent(userId)}`, updates);
  }

  async deleteUser(options) {
    const { userId, fullDelete } = options;
    if (!userId) throw new ValidationError('userId is required');
    const params = {};
    if (fullDelete) params.fullDelete = 'true';
    return await this.http.delete(`/admin/users/${encodeURIComponent(userId)}`, { params });
  }

  async restoreUser(options) {
    const { userId } = options;
    if (!userId) throw new ValidationError('userId is required');
    return await this.http.post(`/admin/users/${encodeURIComponent(userId)}/restore`);
  }

  // ---- Circles ----

  async getCircles(options = {}) {
    return await this.http.get('/admin/circles', { params: this._listParams(options) });
  }

  async getCircle(options) {
    const { circleId } = options;
    if (!circleId) throw new ValidationError('circleId is required');
    return await this.http.get(`/admin/circles/${encodeURIComponent(circleId)}`);
  }

  async updateCircle(options) {
    const { circleId, updates } = options;
    if (!circleId) throw new ValidationError('circleId is required');
    return await this.http.patch(`/admin/circles/${encodeURIComponent(circleId)}`, updates);
  }

  async createCircle(options = {}) {
    const { name, summary, icon, to, canReply, canReact } = options;
    if (!name) throw new ValidationError('name is required');
    const body = { name };
    if (summary !== undefined) body.summary = summary;
    if (icon !== undefined) body.icon = icon;
    if (to) body.to = to;
    if (canReply) body.canReply = canReply;
    if (canReact) body.canReact = canReact;
    return await this.http.post('/admin/circles', body);
  }

  async deleteCircle(options) {
    const { circleId, fullDelete } = options;
    if (!circleId) throw new ValidationError('circleId is required');
    const params = {};
    if (fullDelete) params.fullDelete = 'true';
    return await this.http.delete(`/admin/circles/${encodeURIComponent(circleId)}`, { params });
  }

  async restoreCircle(options) {
    const { circleId } = options;
    if (!circleId) throw new ValidationError('circleId is required');
    return await this.http.post(`/admin/circles/${encodeURIComponent(circleId)}/restore`);
  }

  // ---- Groups ----

  async getGroups(options = {}) {
    return await this.http.get('/admin/groups', { params: this._listParams(options) });
  }

  async getGroup(options) {
    const { groupId } = options;
    if (!groupId) throw new ValidationError('groupId is required');
    return await this.http.get(`/admin/groups/${encodeURIComponent(groupId)}`);
  }

  async createGroup(options = {}) {
    const { name, summary, icon, rsvpPolicy, to, canReply, canReact, urls, location } = options;
    if (!name) throw new ValidationError('name is required');
    const body = { name };
    if (summary !== undefined) body.summary = summary;
    if (icon !== undefined) body.icon = icon;
    if (rsvpPolicy) body.rsvpPolicy = rsvpPolicy;
    if (to) body.to = to;
    if (canReply) body.canReply = canReply;
    if (canReact) body.canReact = canReact;
    if (urls) body.urls = urls;
    if (location) body.location = location;
    return await this.http.post('/admin/groups', body);
  }

  async updateGroup(options) {
    const { groupId, updates } = options;
    if (!groupId) throw new ValidationError('groupId is required');
    return await this.http.patch(`/admin/groups/${encodeURIComponent(groupId)}`, updates);
  }

  async deleteGroup(options) {
    const { groupId, fullDelete } = options;
    if (!groupId) throw new ValidationError('groupId is required');
    const params = {};
    if (fullDelete) params.fullDelete = 'true';
    return await this.http.delete(`/admin/groups/${encodeURIComponent(groupId)}`, { params });
  }

  async restoreGroup(options) {
    const { groupId } = options;
    if (!groupId) throw new ValidationError('groupId is required');
    return await this.http.post(`/admin/groups/${encodeURIComponent(groupId)}/restore`);
  }

  // ---- Posts ----

  async getPosts(options = {}) {
    return await this.http.get('/admin/posts', { params: this._listParams(options) });
  }

  async getPost(options) {
    const { postId } = options;
    if (!postId) throw new ValidationError('postId is required');
    return await this.http.get(`/admin/posts/${encodeURIComponent(postId)}`);
  }

  async createPost(options = {}) {
    const { type, title, source, summary, image, attachments, tags, to, canReply, canReact, location } = options;
    if (!source?.content?.trim() && !title?.trim()) {
      throw new ValidationError('source.content or title is required');
    }
    const body = {};
    if (type) body.type = type;
    if (title) body.title = title;
    if (source) body.source = source;
    if (summary !== undefined) body.summary = summary;
    if (image !== undefined) body.image = image;
    if (attachments) body.attachments = attachments;
    if (tags) body.tags = tags;
    if (to) body.to = to;
    if (canReply) body.canReply = canReply;
    if (canReact) body.canReact = canReact;
    if (location) body.location = location;
    return await this.http.post('/admin/posts', body);
  }

  async updatePost(options) {
    const { postId, updates } = options;
    if (!postId) throw new ValidationError('postId is required');
    return await this.http.patch(`/admin/posts/${encodeURIComponent(postId)}`, updates);
  }

  async deletePost(options) {
    const { postId, fullDelete } = options;
    if (!postId) throw new ValidationError('postId is required');
    const params = {};
    if (fullDelete) params.fullDelete = 'true';
    return await this.http.delete(`/admin/posts/${encodeURIComponent(postId)}`, { params });
  }

  async restorePost(options) {
    const { postId } = options;
    if (!postId) throw new ValidationError('postId is required');
    return await this.http.post(`/admin/posts/${encodeURIComponent(postId)}/restore`);
  }

  // ---- Bookmarks ----

  async getBookmarks(options = {}) {
    return await this.http.get('/admin/bookmarks', { params: this._listParams(options) });
  }

  // Save a new order for one set of sibling server bookmarks (same folder),
  // top first.
  async reorderBookmarks(options = {}) {
    const { ids } = options;
    if (!Array.isArray(ids) || !ids.length) throw new ValidationError('ids is required');
    return await this.http.post('/admin/bookmarks/reorder', { ids });
  }

  async getBookmark(options) {
    const { bookmarkId } = options;
    if (!bookmarkId) throw new ValidationError('bookmarkId is required');
    return await this.http.get(`/admin/bookmarks/${encodeURIComponent(bookmarkId)}`);
  }

  async createBookmark(options = {}) {
    const { title, summary, type, href, target, image, tags, to, parentFolder } = options;
    if (!title) throw new ValidationError('title is required');
    const body = { title };
    if (summary !== undefined) body.summary = summary;
    if (type) body.type = type;
    if (href) body.href = href;
    if (target) body.target = target;
    if (image !== undefined) body.image = image;
    if (tags) body.tags = tags;
    if (to) body.to = to;
    if (parentFolder !== undefined) body.parentFolder = parentFolder;
    return await this.http.post('/admin/bookmarks', body);
  }

  async updateBookmark(options) {
    const { bookmarkId, updates } = options;
    if (!bookmarkId) throw new ValidationError('bookmarkId is required');
    return await this.http.patch(`/admin/bookmarks/${encodeURIComponent(bookmarkId)}`, updates);
  }

  async deleteBookmark(options) {
    const { bookmarkId, fullDelete } = options;
    if (!bookmarkId) throw new ValidationError('bookmarkId is required');
    const params = {};
    if (fullDelete) params.fullDelete = 'true';
    return await this.http.delete(`/admin/bookmarks/${encodeURIComponent(bookmarkId)}`, { params });
  }

  async restoreBookmark(options) {
    const { bookmarkId } = options;
    if (!bookmarkId) throw new ValidationError('bookmarkId is required');
    return await this.http.post(`/admin/bookmarks/${encodeURIComponent(bookmarkId)}/restore`);
  }

  // ---- Pages ----

  async getPages(options = {}) {
    return await this.http.get('/admin/pages', { params: this._listParams(options) });
  }

  // Save a new order for one set of sibling pages (same parent), top first.
  async reorderPages(options = {}) {
    const { ids } = options;
    if (!Array.isArray(ids) || !ids.length) throw new ValidationError('ids is required');
    return await this.http.post('/admin/pages/reorder', { ids });
  }

  async getPage(options) {
    const { pageId } = options;
    if (!pageId) throw new ValidationError('pageId is required');
    return await this.http.get(`/admin/pages/${encodeURIComponent(pageId)}`);
  }

  async updatePage(options) {
    const { pageId, updates } = options;
    if (!pageId) throw new ValidationError('pageId is required');
    return await this.http.patch(`/admin/pages/${encodeURIComponent(pageId)}`, updates);
  }

  async createPage(options = {}) {
    const { title, slug, type, summary, source, to, canReply, canReact, order, parentId, href, tags } = options;
    if (!title) throw new ValidationError('title is required');
    const body = { title };
    if (slug) body.slug = slug;
    if (type) body.type = type;
    if (summary) body.summary = summary;
    if (source) body.source = source;
    if (to) body.to = to;
    if (canReply) body.canReply = canReply;
    if (canReact) body.canReact = canReact;
    if (order !== undefined) body.order = order;
    if (parentId) body.parentId = parentId;
    if (href) body.href = href;
    if (tags) body.tags = tags;
    if ('image' in options) body.image = options.image;
    return await this.http.post('/admin/pages', body);
  }

  async deletePage(options) {
    const { pageId, fullDelete } = options;
    if (!pageId) throw new ValidationError('pageId is required');
    const params = {};
    if (fullDelete) params.fullDelete = 'true';
    return await this.http.delete(`/admin/pages/${encodeURIComponent(pageId)}`, { params });
  }

  async restorePage(options) {
    const { pageId } = options;
    if (!pageId) throw new ValidationError('pageId is required');
    return await this.http.post(`/admin/pages/${encodeURIComponent(pageId)}/restore`);
  }

  // ---- Discover: shelves + discovery items ----

  async getSections(options = {}) {
    return await this.http.get('/admin/sections', { params: this._listParams(options) });
  }

  async createSection(options = {}) {
    const { name, summary, order, to, active } = options;
    if (!name) throw new ValidationError('name is required');
    const body = { name };
    if (summary !== undefined) body.summary = summary;
    if (order !== undefined) body.order = order;
    if (to) body.to = to;
    if (active !== undefined) body.active = active;
    return await this.http.post('/admin/sections', body);
  }

  async updateSection(options) {
    const { sectionId, updates } = options;
    if (!sectionId) throw new ValidationError('sectionId is required');
    return await this.http.patch(`/admin/sections/${encodeURIComponent(sectionId)}`, updates);
  }

  async deleteSection(options) {
    const { sectionId, fullDelete } = options;
    if (!sectionId) throw new ValidationError('sectionId is required');
    const params = {};
    if (fullDelete) params.fullDelete = 'true';
    return await this.http.delete(`/admin/sections/${encodeURIComponent(sectionId)}`, { params });
  }

  async getDiscoveryItems(options = {}) {
    const { section, refType, ...rest } = options;
    const params = this._listParams(rest);
    if (section) params.section = section;
    if (refType) params.refType = refType;
    return await this.http.get('/admin/discovery', { params });
  }

  async addDiscoveryItem(options = {}) {
    const { ref, section, note, order } = options;
    if (!ref) throw new ValidationError('ref is required');
    if (!section) throw new ValidationError('section is required');
    const body = { ref, section };
    if (note !== undefined) body.note = note;
    if (order !== undefined) body.order = order;
    return await this.http.post('/admin/discovery', body);
  }

  async updateDiscoveryItem(options) {
    const { discoveryId, updates } = options;
    if (!discoveryId) throw new ValidationError('discoveryId is required');
    return await this.http.patch(`/admin/discovery/${encodeURIComponent(discoveryId)}`, updates);
  }

  async removeDiscoveryItem(options) {
    const { discoveryId, fullDelete } = options;
    if (!discoveryId) throw new ValidationError('discoveryId is required');
    const params = {};
    if (fullDelete) params.fullDelete = 'true';
    return await this.http.delete(`/admin/discovery/${encodeURIComponent(discoveryId)}`, { params });
  }

  async restoreDiscoveryItem(options) {
    const { discoveryId } = options;
    if (!discoveryId) throw new ValidationError('discoveryId is required');
    return await this.http.post(`/admin/discovery/${encodeURIComponent(discoveryId)}/restore`);
  }

  // ---- Invites ----

  async createInvite(options = {}) {
    // Field names must match the server (routes/admin/invites.js): email +
    // maxRedemptions, not the old recipient/amount, which were silently dropped
    // — so individual invites lost their email and the server rejected them.
    const { type, email, maxRedemptions, expiresAt, note, welcomeMessage } = options;

    const body = {};
    if (type) body.type = type;
    if (email) body.email = email;
    if (maxRedemptions != null) body.maxRedemptions = maxRedemptions;
    if (expiresAt) body.expiresAt = expiresAt;
    if (note) body.note = note;
    if (welcomeMessage) body.welcomeMessage = welcomeMessage;

    return await this.http.post('/admin/invites', body);
  }

  async getInvites(options = {}) {
    const { page, type, redeemed, since, active, limit } = options;

    const params = {};
    if (page) params.page = page;
    // `active` and `limit` were dropped, so the admin Active/Inactive tabs
    // did nothing and only 20 invites ever showed (2026-11-29 audit).
    if (active !== undefined && active !== null) params.active = String(active);
    if (limit) params.limit = limit;
    if (type) params.type = type;
    if (redeemed !== undefined) params.redeemed = String(redeemed);
    if (since) params.since = since;

    return await this.http.get('/admin/invites', { params });
  }

  async deleteInvite(options) {
    const { inviteId } = options;
    if (!inviteId) throw new ValidationError('inviteId is required');
    return await this.http.delete(`/admin/invites/${encodeURIComponent(inviteId)}`);
  }

  // ---- Server moderation ----

  /**
   * Servers currently blocked or suspended by this server's admins.
   * @returns {Promise<{servers: Array, total: number}>}
   */
  // ---- Block lists (server Blocked / Defederated circles) ----
  // list: 'blocked' | 'defederated'. target: '@name@example.org' (a person)
  // or 'example.org' (a server). Banning someone on THIS server permanently
  // deletes their account -- the server refuses (409) unless confirmBan.

  async getBlocklists() {
    return await this.http.get('/admin/blocklist');
  }

  async addToBlocklist(options = {}) {
    const { list, target, summary, confirmBan } = options;
    if (!list) throw new ValidationError('list is required');
    if (!target) throw new ValidationError('target is required');
    return await this.http.post('/admin/blocklist', { list, target, summary, confirmBan: confirmBan === true });
  }

  async updateBlocklistEntry(options = {}) {
    const { list, id, summary } = options;
    if (!list || !id) throw new ValidationError('list and id are required');
    return await this.http.patch(`/admin/blocklist/${list}/${encodeURIComponent(id)}`, { summary });
  }

  async removeFromBlocklist(options = {}) {
    const { list, id } = options;
    if (!list || !id) throw new ValidationError('list and id are required');
    return await this.http.delete(`/admin/blocklist/${list}/${encodeURIComponent(id)}`);
  }

  async setBlocklistVisibility(options = {}) {
    const { list, isPublic } = options;
    if (!list) throw new ValidationError('list is required');
    return await this.http.patch(`/admin/blocklist/${list}/visibility`, { public: isPublic === true });
  }

  // Banned emails / email domains. kind: 'email' | 'domain'.
  async getBannedEmails() {
    return await this.http.get('/admin/blocklist/emails');
  }

  async addBannedEmail(options = {}) {
    const { kind = 'email', value, note } = options;
    if (!value) throw new ValidationError('value is required');
    return await this.http.post('/admin/blocklist/emails', { kind, value, note });
  }

  async removeBannedEmail(options = {}) {
    const { kind = 'email', value } = options;
    if (!value) throw new ValidationError('value is required');
    return await this.http.delete(`/admin/blocklist/emails/${kind}/${encodeURIComponent(value)}`);
  }

  async getModeratedServers() {
    return await this.http.get('/admin/servers/moderated');
  }

  /**
   * Block or defederate another server.
   * @param {Object} options
   * @param {string} options.server - "@example.org", "https://example.org" or
   *   "example.org" -- all three resolve to the same server.
   * @param {'blocked'|'suspended'} options.level - 'blocked' refuses replies
   *   and reacts but keeps pulling content, so existing subscribers don't
   *   lose what they follow. 'suspended' is full defederation.
   * @param {string} [options.reason]
   */
  async moderateServer(options) {
    const { server, level, reason } = options || {};
    if (!server) throw new ValidationError('server is required');
    if (!['blocked', 'suspended'].includes(level)) {
      throw new ValidationError("level must be 'blocked' or 'suspended'");
    }
    return await this.http.post('/admin/servers/moderate', {
      server,
      level,
      ...(reason ? { reason } : {}),
    });
  }

  /** Clear whichever level is set and return the server to active. */
  async unmoderateServer(options) {
    const { server } = options || {};
    if (!server) throw new ValidationError('server is required');
    return await this.http.post('/admin/servers/unmoderate', { server });
  }

  // ---- Moderation ----

  async getFlagged(options = {}) {
    return await this.http.get('/admin/flagged', { params: this._listParams(options) });
  }

  async getFlag(options) {
    const { flagId } = options;
    if (!flagId) throw new ValidationError('flagId is required');
    return await this.http.get(`/admin/flagged/${encodeURIComponent(flagId)}`);
  }

  async resolveFlag(options) {
    const { flagId, status, notes } = options;
    if (!flagId) throw new ValidationError('flagId is required');
    if (!['resolved', 'dismissed'].includes(status)) throw new ValidationError("status must be 'resolved' or 'dismissed'");
    return await this.http.patch(`/admin/flagged/${encodeURIComponent(flagId)}`, { status, notes });
  }

  // Dismiss with no action on the target. Notifies the reporter only.
  async ignoreFlag(options) {
    const { flagId } = options;
    if (!flagId) throw new ValidationError('flagId is required');
    return await this.http.post(`/admin/flagged/${encodeURIComponent(flagId)}/ignore`);
  }

  // Soft-delete the flagged item. Notifies the reporter and the item's author.
  async removeFlaggedItem(options) {
    const { flagId } = options;
    if (!flagId) throw new ValidationError('flagId is required');
    return await this.http.post(`/admin/flagged/${encodeURIComponent(flagId)}/remove`);
  }

  // Permanently delete the flagged item (no undo). Notifies the reporter and
  // the item's author.
  async hardDeleteFlaggedItem(options) {
    const { flagId } = options;
    if (!flagId) throw new ValidationError('flagId is required');
    return await this.http.post(`/admin/flagged/${encodeURIComponent(flagId)}/hard-delete`);
  }

  // Put a content warning on the flagged post or reply instead of removing
  // it, and resolve the report. contentWarning = { categories, note };
  // sensitive = blur its photos. Notifies the reporter and the author.
  async warnFlaggedItem(options) {
    const { flagId, contentWarning, sensitive } = options;
    if (!flagId) throw new ValidationError('flagId is required');
    return await this.http.post(`/admin/flagged/${encodeURIComponent(flagId)}/content-warning`, {
      contentWarning: contentWarning ?? null,
      sensitive: sensitive === true,
    });
  }

  // Add, change or remove the content warning on any post or reply (no
  // report needed). Pass contentWarning: null and sensitive: false to
  // remove it. Moderators may use this. Notifies the author.
  async setContentWarning(options) {
    const { target, contentWarning, sensitive } = options;
    if (!target) throw new ValidationError('target is required');
    return await this.http.post('/admin/content-warning', {
      target,
      contentWarning: contentWarning ?? null,
      sensitive: sensitive === true,
    });
  }

  // Put the flagged item's author on the server Blocked list. For a local
  // author that's a ban (permanent deletion) and needs confirmBan: true.
  // Notifies the reporter only.
  async blockFlaggedAuthor(options) {
    const { flagId, confirmBan, summary } = options;
    if (!flagId) throw new ValidationError('flagId is required');
    return await this.http.post(`/admin/flagged/${encodeURIComponent(flagId)}/block`, {
      confirmBan: confirmBan === true,
      summary,
    });
  }

  // ---- Settings ----

  async getSettings(options = {}) {
    const params = {};
    if (options.page) params.page = options.page;
    return await this.http.get('/admin/settings', { params });
  }

  async getSetting(options) {
    const { settingId } = options;
    if (!settingId) throw new ValidationError('settingId is required');
    return await this.http.get(`/admin/settings/${encodeURIComponent(settingId)}`);
  }

  async updateSetting(options) {
    const { settingId, value } = options;
    if (!settingId) throw new ValidationError('settingId is required');
    return await this.http.patch(`/admin/settings/${encodeURIComponent(settingId)}`, { value });
  }

  async deleteSetting(options) {
    const { settingId } = options;
    if (!settingId) throw new ValidationError('settingId is required');
    return await this.http.delete(`/admin/settings/${encodeURIComponent(settingId)}`);
  }

  // ---- Server Management ----

  async restartServer() {
    return await this.http.post('/admin/server/restart');
  }

  async serverStats() {
    return await this.http.get('/admin/system');
  }

  async getAdmins() {
    return await this.http.get('/admin/system/admins');
  }

  async addAdmin({ userId }) {
    if (!userId) throw new ValidationError('userId is required');
    return await this.http.post('/admin/system/admins', { userId });
  }

  async removeAdmin({ userId }) {
    if (!userId) throw new ValidationError('userId is required');
    return await this.http.delete(`/admin/system/admins/${encodeURIComponent(userId)}`);
  }

  async getMods() {
    return await this.http.get('/admin/system/mods');
  }

  async addMod({ userId }) {
    if (!userId) throw new ValidationError('userId is required');
    return await this.http.post('/admin/system/mods', { userId });
  }

  async removeMod({ userId }) {
    if (!userId) throw new ValidationError('userId is required');
    return await this.http.delete(`/admin/system/mods/${encodeURIComponent(userId)}`);
  }

  async getLogs(options = {}) {
    const { tail = 200, level = 'all' } = options;
    return await this.http.get('/admin/system/logs', { params: { tail, level } });
  }

  // ---- Backup / Restore ----

  // kind: 'full' (database + uploaded files, the default) or 'database'.
  async createBackup({ kind = 'full' } = {}) {
    return await this.http.post('/admin/backup', { kind });
  }

  async listBackups() {
    return await this.http.get('/admin/backup');
  }

  // Schedule, space used by backups, size estimates and free disk.
  async backupSummary() {
    return await this.http.get('/admin/backup/summary');
  }

  // { database: 'off'|'daily'|'weekly', full: 'off'|'daily'|'weekly', keep, hour (UTC) }
  async setBackupSchedule(schedule) {
    if (!schedule || typeof schedule !== 'object') throw new ValidationError('schedule is required');
    return await this.http.put('/admin/backup/schedule', schedule);
  }

  async getBackupJob(jobId) {
    if (!jobId) throw new ValidationError('jobId is required');
    return await this.http.get(`/admin/backup/${encodeURIComponent(jobId)}`);
  }

  async deleteBackup(jobId) {
    if (!jobId) throw new ValidationError('jobId is required');
    return await this.http.delete(`/admin/backup/${encodeURIComponent(jobId)}`);
  }

  backupDownloadUrl(jobId) {
    if (!jobId) throw new ValidationError('jobId is required');
    const base = this.http.baseUrl?.replace(/\/$/, '') || '';
    return `${base}/admin/backup/${encodeURIComponent(jobId)}/download`;
  }

  // Upload a backup archive and queue a restore. The archive goes up in
  // parts (one modest request each, streamed into storage on the server), so
  // archives of many GB get through -- a single multi-GB request was held in
  // server memory, capped at 512 MB, and cut off by proxy/Node timeouts.
  // onProgress({ sent, total }) after each part; `signal` aborts.
  async restoreFromFile(file, { onProgress, signal, retries = 3 } = {}) {
    if (!file) throw new ValidationError('file is required');
    const name = file.name || 'archive.tar.gz';
    const total = file.size;

    let started;
    try {
      started = await this.http.post('/admin/backup/restore/uploads', { name, size: total }, { signal });
    } catch (err) {
      // A server from before part-by-part uploads: send it whole.
      if (err?.status === 404 || err?.statusCode === 404) return this._restoreFromFileWhole(file);
      throw err;
    }
    const { key, uploadId, partSize } = started;
    const qs = (extra) => new URLSearchParams({ key, uploadId, ...extra }).toString();

    try {
      let sent = 0;
      if (onProgress) onProgress({ sent, total });
      const parts = Math.max(1, Math.ceil(total / partSize));
      for (let i = 0; i < parts; i++) {
        const chunk = file.slice(i * partSize, Math.min(total, (i + 1) * partSize));
        const url = this.http._buildUrl(`/admin/backup/restore/uploads/part?${qs({ partNumber: String(i + 1) })}`);
        for (let attempt = 1; ; attempt++) {
          const token = await this.http.getToken();
          const headers = { 'Content-Type': 'application/octet-stream' };
          if (token) headers['Authorization'] = `Bearer ${token}`;
          let response;
          let body;
          try {
            response = await fetch(url, { method: 'PUT', headers, body: chunk, signal });
            body = this.http.parseRawBody(await response.text());
          } catch (err) {
            if (signal?.aborted || attempt >= retries) throw err;
            continue; // network hiccup: send this part again
          }
          if (response.ok) break;
          // Client errors won't get better on retry; 5xx and 429 might.
          if (attempt >= retries || (response.status < 500 && response.status !== 429)) {
            throw await this.http.rawResponseError(response.status, body, { url, method: 'PUT', token, fallback: 'Restore upload failed' });
          }
        }
        sent += chunk.size;
        if (onProgress) onProgress({ sent, total });
      }
      return await this.http.post('/admin/backup/restore/uploads/complete', { key, uploadId, size: total, name }, { signal });
    } catch (err) {
      // Best effort: don't leave the parts sitting in storage.
      this.http.delete('/admin/backup/restore/uploads', { params: { key, uploadId } }).catch(() => {});
      throw err;
    }
  }

  async _restoreFromFileWhole(file) {
    const formData = new FormData();
    formData.append('archive', file, file.name || 'archive.tar.gz');

    // Raw fetch — HttpClient always JSON.stringifies the body, which doesn't work for FormData
    const token = await this.http.getToken();
    const url = this.http._buildUrl('/admin/backup/restore');
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(url, { method: 'POST', headers, body: formData });
    // Typed KowloonError + session-expiry handling, same as request().
    const body = this.http.parseRawBody(await response.text());
    if (!response.ok) {
      throw await this.http.rawResponseError(response.status, body, { url, token, fallback: 'Restore failed' });
    }
    return body;
  }

  async adminSearch(options) {
    const { query, page, since, showDeleted, searchIn } = options;
    if (!query) throw new ValidationError('query is required');

    const params = { q: query };
    if (page) params.page = page;
    if (since) params.since = since;
    if (showDeleted) params.deleted = 'true';
    if (searchIn) {
      const types = Object.entries(searchIn)
        .filter(([, v]) => v)
        .map(([k]) => k);
      if (types.length > 0) params.searchIn = types.join(',');
    }

    return await this.http.get('/admin/search', { params });
  }
}

export default AdminClient;
