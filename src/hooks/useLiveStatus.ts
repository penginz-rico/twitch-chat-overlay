import { useEffect, useRef } from 'react';
import { checkLiveStatus } from '../services/twitchApi';

export function useLiveStatus(
  channels: string[],
  clientId: string,
  oauthToken: string,
  onChannelWentLive: (channel: string, title: string) => void
) {
  const prevLive = useRef(new Set<string>());
  const callbackRef = useRef(onChannelWentLive);
  callbackRef.current = onChannelWentLive;

  useEffect(() => {
    if (!clientId || !oauthToken || channels.length === 0) return;

    let cancelled = false;

    const poll = async () => {
      const statuses = await checkLiveStatus(channels, clientId, oauthToken);
      if (cancelled) return;

      const nowLive = new Set<string>();
      for (const s of statuses) {
        if (s.isLive) {
          const lower = s.channel.toLowerCase();
          nowLive.add(lower);
          if (!prevLive.current.has(lower)) {
            callbackRef.current(s.channel, s.title);
          }
        }
      }
      prevLive.current = nowLive;
    };

    poll();
    const interval = setInterval(poll, 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [channels.join(','), clientId, oauthToken]);
}
