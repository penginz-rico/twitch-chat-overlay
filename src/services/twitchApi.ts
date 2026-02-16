function authHeaders(clientId: string, oauthToken: string) {
  return {
    'Client-ID': clientId,
    Authorization: `Bearer ${oauthToken.replace(/^oauth:/i, '')}`,
  };
}

// Cache for user ID lookups
const userIdCache = new Map<string, string>();

export async function getUserId(
  login: string,
  clientId: string,
  oauthToken: string
): Promise<string | null> {
  const lower = login.toLowerCase();
  if (userIdCache.has(lower)) return userIdCache.get(lower)!;

  try {
    const res = await fetch(
      `https://api.twitch.tv/helix/users?login=${encodeURIComponent(lower)}`,
      { headers: authHeaders(clientId, oauthToken) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const user = data.data?.[0];
    if (user) {
      userIdCache.set(lower, user.id);
      return user.id;
    }
    return null;
  } catch {
    return null;
  }
}

export async function sendWhisper(
  fromUserId: string,
  toUserId: string,
  message: string,
  clientId: string,
  oauthToken: string
): Promise<boolean> {
  try {
    const res = await fetch(
      `https://api.twitch.tv/helix/whispers?from_user_id=${fromUserId}&to_user_id=${toUserId}`,
      {
        method: 'POST',
        headers: {
          ...authHeaders(clientId, oauthToken),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message }),
      }
    );
    return res.status === 204 || res.ok;
  } catch {
    return false;
  }
}

let ownUserIdCache: string | null = null;

export async function getOwnUserId(
  clientId: string,
  oauthToken: string
): Promise<string | null> {
  if (ownUserIdCache) return ownUserIdCache;
  try {
    const res = await fetch('https://api.twitch.tv/helix/users', {
      headers: authHeaders(clientId, oauthToken),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const id = data.data?.[0]?.id;
    if (id) ownUserIdCache = id;
    return id || null;
  } catch {
    return null;
  }
}

export interface StreamInfo {
  channel: string;
  isLive: boolean;
  title: string;
  gameName: string;
  viewerCount: number;
}

export async function checkLiveStatus(
  channels: string[],
  clientId: string,
  oauthToken: string
): Promise<StreamInfo[]> {
  if (!clientId || !oauthToken || channels.length === 0) return [];

  const params = channels
    .map((c) => `user_login=${encodeURIComponent(c.toLowerCase())}`)
    .join('&');
  const url = `https://api.twitch.tv/helix/streams?${params}`;

  try {
    const res = await fetch(url, {
      headers: authHeaders(clientId, oauthToken),
    });

    if (!res.ok) return [];

    const data = await res.json();
    const liveMap = new Map<string, any>();
    for (const stream of data.data || []) {
      liveMap.set(stream.user_login.toLowerCase(), stream);
    }

    return channels.map((ch) => {
      const lower = ch.toLowerCase();
      const stream = liveMap.get(lower);
      return {
        channel: ch,
        isLive: !!stream,
        title: stream?.title || '',
        gameName: stream?.game_name || '',
        viewerCount: stream?.viewer_count || 0,
      };
    });
  } catch {
    return [];
  }
}
