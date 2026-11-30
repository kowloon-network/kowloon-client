// Discover feed helpers shared by the web app and the mobile app.
//
// The feed itself comes from client.feeds.getDiscoverFeed() (GET /discover/feed).
// These are the small pure pieces both apps need to render it the same way.

/**
 * Stable list key for a Discover item: "<kind>:<id>". Media rows key on
 * their first post. Used as React keys and for de-duplicating pages.
 * @param {Object} item - One entry of the response's `items`
 * @returns {string|null}
 */
export function discoverItemKey(item) {
  if (!item || !item.kind) return null;
  const obj =
    item.kind === 'media'
      ? item.posts?.[0]
      : item[item.kind];
  return obj?.id ? `${item.kind}:${obj.id}` : null;
}

/**
 * Append a page of Discover items to the ones already shown, dropping any
 * repeat (same kind + id) and anything without an id.
 * @param {Object[]} prev
 * @param {Object[]} next
 * @returns {Object[]}
 */
export function mergeDiscoverItems(prev = [], next = []) {
  const seen = new Set(prev.map(discoverItemKey));
  const out = [...prev];
  for (const it of next || []) {
    const k = discoverItemKey(it);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(it);
  }
  return out;
}

/**
 * Turn a post from a Discover media row into the tile shape the existing
 * DiscoverMediaTile components draw (`mediaKind`, `mediaImage`, `mediaUrl`,
 * plus the post's own fields for content warnings and the author).
 * Photos (or a featured image) show as a picture; otherwise the first video
 * becomes a play tile. Returns null for a post with nothing to show.
 * @param {Object} post
 * @returns {Object|null}
 */
export function discoverMediaTile(post) {
  if (!post?.id) return null;
  const atts = Array.isArray(post.attachments) ? post.attachments : [];
  const kindOf = (a) =>
    a?.kind ||
    (String(a?.mediaType || '').startsWith('image/') ? 'photo'
      : String(a?.mediaType || '').startsWith('video/') ? 'video'
      : null);
  const photo = atts.find((a) => kindOf(a) === 'photo' && a.url);
  const video = atts.find((a) => kindOf(a) === 'video' && a.url);
  const image = photo?.url || post.featuredImage || post.image || null;
  if (image) {
    return { ...post, mediaKind: 'image', mediaImage: image, mediaUrl: null, mediaName: photo?.alt || post.title || null };
  }
  if (video) {
    return { ...post, mediaKind: 'video', mediaImage: null, mediaUrl: video.url, mediaName: video.name || post.title || null };
  }
  return null;
}

/**
 * Is this a brand-new viewer -- nobody in their Following circle except
 * themselves? Such a viewer's feed opens on Discover (unless they saved a
 * default view). Resolves false when it can't tell (no circle, network error),
 * so a failure never moves anyone off their usual feed.
 * @param {Object} client - a KowloonClient
 * @param {Object} user   - the signed-in user ({ id, following })
 * @returns {Promise<boolean>}
 */
export async function isNewcomer(client, user) {
  const circleId = user?.following || user?.circles?.following;
  if (!client?.feeds || !circleId || !user?.id) return false;
  try {
    const res = await client.feeds.getCircleMembers({ circleId, limit: 5 });
    const members = res?.orderedItems ?? res?.items ?? [];
    return !members.some((m) => (m?.id || m) && (m?.id || m) !== user.id);
  } catch {
    return false;
  }
}
