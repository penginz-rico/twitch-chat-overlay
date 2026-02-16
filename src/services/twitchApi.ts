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

  const token = oauthToken.replace(/^oauth:/i, '');

  try {
    const res = await fetch(url, {
      headers: {
        'Client-ID': clientId,
        Authorization: `Bearer ${token}`,
      },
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
