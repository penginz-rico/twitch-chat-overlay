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

// Timeout a user (duration in seconds)
export async function timeoutUser(
  broadcasterId: string,
  moderatorId: string,
  userId: string,
  duration: number,
  clientId: string,
  oauthToken: string
): Promise<boolean> {
  try {
    const res = await fetch(
      `https://api.twitch.tv/helix/moderation/bans?broadcaster_id=${broadcasterId}&moderator_id=${moderatorId}`,
      {
        method: 'POST',
        headers: { ...authHeaders(clientId, oauthToken), 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { user_id: userId, duration } }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

// Permanently ban a user
export async function banUser(
  broadcasterId: string,
  moderatorId: string,
  userId: string,
  clientId: string,
  oauthToken: string
): Promise<boolean> {
  try {
    const res = await fetch(
      `https://api.twitch.tv/helix/moderation/bans?broadcaster_id=${broadcasterId}&moderator_id=${moderatorId}`,
      {
        method: 'POST',
        headers: { ...authHeaders(clientId, oauthToken), 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { user_id: userId } }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export interface FollowerInfo {
  userId: string;
  userLogin: string;
  userDisplayName: string;
  followedAt: string;
}

// Get the most recent follower's followed_at date (used to initialize baseline)
export async function getLatestFollowerDate(
  broadcasterId: string,
  moderatorId: string,
  clientId: string,
  oauthToken: string
): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.twitch.tv/helix/channels/followers?broadcaster_id=${broadcasterId}&moderator_id=${moderatorId}&first=1`,
      { headers: authHeaders(clientId, oauthToken) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.data?.[0]?.followed_at || null;
  } catch {
    return null;
  }
}

// Fetch followers newer than sinceDate (ISO string), most recent first
export async function getNewFollowers(
  broadcasterId: string,
  moderatorId: string,
  sinceDate: string,
  clientId: string,
  oauthToken: string
): Promise<FollowerInfo[]> {
  try {
    const res = await fetch(
      `https://api.twitch.tv/helix/channels/followers?broadcaster_id=${broadcasterId}&moderator_id=${moderatorId}&first=20`,
      { headers: authHeaders(clientId, oauthToken) }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const since = new Date(sinceDate).getTime();
    return ((data.data || []) as any[])
      .filter((f) => new Date(f.followed_at).getTime() > since)
      .map((f) => ({
        userId: f.user_id,
        userLogin: f.user_login,
        userDisplayName: f.user_name,
        followedAt: f.followed_at,
      }));
  } catch {
    return [];
  }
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
