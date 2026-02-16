export interface EmoteSegment {
  type: 'text' | 'emote' | 'link';
  text: string;
  url?: string;
}

// Parse Twitch native emotes from tmi.js emotes tag
// emoteTags format: { emoteId: ["start-end", ...] }
export function parseTwitchEmotes(
  message: string,
  emoteTags: Record<string, string[]> | undefined
): EmoteSegment[] {
  if (!emoteTags || Object.keys(emoteTags).length === 0) {
    return [{ type: 'text', text: message }];
  }

  const positions: { start: number; end: number; id: string }[] = [];
  for (const [id, ranges] of Object.entries(emoteTags)) {
    for (const range of ranges) {
      const [start, end] = range.split('-').map(Number);
      positions.push({ start, end, id });
    }
  }
  positions.sort((a, b) => a.start - b.start);

  const segments: EmoteSegment[] = [];
  let lastIndex = 0;

  for (const pos of positions) {
    if (pos.start > lastIndex) {
      segments.push({ type: 'text', text: message.slice(lastIndex, pos.start) });
    }
    segments.push({
      type: 'emote',
      text: message.slice(pos.start, pos.end + 1),
      url: `https://static-cdn.jtvnw.net/emoticons/v2/${pos.id}/static/dark/1.0`,
    });
    lastIndex = pos.end + 1;
  }

  if (lastIndex < message.length) {
    segments.push({ type: 'text', text: message.slice(lastIndex) });
  }

  return segments;
}

// Third-party emote caches
interface ThirdPartyEmote {
  name: string;
  url: string;
}

const bttvGlobalCache: ThirdPartyEmote[] = [];
const bttvChannelCache = new Map<string, ThirdPartyEmote[]>();
const sevenTVGlobalCache: ThirdPartyEmote[] = [];
const sevenTVChannelCache = new Map<string, ThirdPartyEmote[]>();
let globalsFetched = false;

export async function fetchGlobalEmotes(): Promise<void> {
  if (globalsFetched) return;
  globalsFetched = true;

  try {
    const bttvRes = await fetch('https://api.betterttv.net/3/cached/emotes/global');
    if (bttvRes.ok) {
      const data = await bttvRes.json();
      for (const emote of data) {
        bttvGlobalCache.push({
          name: emote.code,
          url: `https://cdn.betterttv.net/emote/${emote.id}/1x`,
        });
      }
    }
  } catch { /* ignore */ }

  try {
    const stvRes = await fetch('https://7tv.io/v3/emote-sets/global');
    if (stvRes.ok) {
      const data = await stvRes.json();
      if (data.emotes) {
        for (const emote of data.emotes) {
          sevenTVGlobalCache.push({
            name: emote.name,
            url: `https://cdn.7tv.app/emote/${emote.id}/1x.webp`,
          });
        }
      }
    }
  } catch { /* ignore */ }
}

export async function fetchChannelEmotes(channelId: string): Promise<void> {
  if (bttvChannelCache.has(channelId) && sevenTVChannelCache.has(channelId)) return;

  if (!bttvChannelCache.has(channelId)) {
    try {
      const res = await fetch(`https://api.betterttv.net/3/cached/users/twitch/${channelId}`);
      if (res.ok) {
        const data = await res.json();
        const emotes: ThirdPartyEmote[] = [];
        for (const emote of [...(data.channelEmotes || []), ...(data.sharedEmotes || [])]) {
          emotes.push({
            name: emote.code,
            url: `https://cdn.betterttv.net/emote/${emote.id}/1x`,
          });
        }
        bttvChannelCache.set(channelId, emotes);
      }
    } catch { /* ignore */ }
  }

  if (!sevenTVChannelCache.has(channelId)) {
    try {
      const res = await fetch(`https://7tv.io/v3/users/twitch/${channelId}`);
      if (res.ok) {
        const data = await res.json();
        const emotes: ThirdPartyEmote[] = [];
        if (data.emote_set?.emotes) {
          for (const emote of data.emote_set.emotes) {
            emotes.push({
              name: emote.name,
              url: `https://cdn.7tv.app/emote/${emote.id}/1x.webp`,
            });
          }
        }
        sevenTVChannelCache.set(channelId, emotes);
      }
    } catch { /* ignore */ }
  }
}

// Build a lookup map of third-party emote name -> URL for a channel
function getThirdPartyMap(channelId: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const e of bttvGlobalCache) map.set(e.name, e.url);
  for (const e of sevenTVGlobalCache) map.set(e.name, e.url);
  for (const e of bttvChannelCache.get(channelId) || []) map.set(e.name, e.url);
  for (const e of sevenTVChannelCache.get(channelId) || []) map.set(e.name, e.url);
  return map;
}

// Full emote parsing: Twitch native first, then scan text segments for BTTV/7TV
export function parseAllEmotes(
  message: string,
  emoteTags: Record<string, string[]> | undefined,
  channelId: string
): EmoteSegment[] {
  const twitchSegments = parseTwitchEmotes(message, emoteTags);
  const thirdParty = getThirdPartyMap(channelId);
  if (thirdParty.size === 0) return twitchSegments;

  const result: EmoteSegment[] = [];
  for (const seg of twitchSegments) {
    if (seg.type === 'emote') {
      result.push(seg);
      continue;
    }
    // Split text by words and check for third-party emotes
    const words = seg.text.split(/(\s+)/);
    let textBuffer = '';
    for (const word of words) {
      const url = thirdParty.get(word);
      if (url) {
        if (textBuffer) {
          result.push({ type: 'text', text: textBuffer });
          textBuffer = '';
        }
        result.push({ type: 'emote', text: word, url });
      } else {
        textBuffer += word;
      }
    }
    if (textBuffer) {
      result.push({ type: 'text', text: textBuffer });
    }
  }
  return parseLinks(result);
}

// Detect URLs in text segments and convert to link segments
const URL_REGEX = /(https?:\/\/[^\s<>'"]+)/g;

function parseLinks(segments: EmoteSegment[]): EmoteSegment[] {
  const result: EmoteSegment[] = [];
  for (const seg of segments) {
    if (seg.type !== 'text') {
      result.push(seg);
      continue;
    }
    const parts = seg.text.split(URL_REGEX);
    for (const part of parts) {
      if (!part) continue;
      if (/^https?:\/\//.test(part)) {
        result.push({ type: 'link', text: part, url: part });
      } else {
        result.push({ type: 'text', text: part });
      }
    }
  }
  return result;
}
