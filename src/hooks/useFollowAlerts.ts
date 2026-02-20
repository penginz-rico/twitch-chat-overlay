import { useEffect, useRef } from 'react';
import { getUserId, getOwnUserId, getLatestFollowerDate, getNewFollowers } from '../services/twitchApi';

export function useFollowAlerts(
  channels: string[],
  clientId: string,
  oauthToken: string,
  enabled: boolean,
  onNewFollower: (channel: string, username: string) => void
) {
  const onNewFollowerRef = useRef(onNewFollower);
  onNewFollowerRef.current = onNewFollower;

  useEffect(() => {
    if (!enabled || !clientId || !oauthToken || channels.length === 0) return;

    const lastSeen: Record<string, string | null> = {};
    const initialized = new Set<string>();
    let cancelled = false;

    async function pollChannel(channel: string) {
      const broadcasterId = await getUserId(channel, clientId, oauthToken);
      const moderatorId = await getOwnUserId(clientId, oauthToken);
      if (!broadcasterId || !moderatorId || cancelled) return;

      if (!initialized.has(channel)) {
        lastSeen[channel] = await getLatestFollowerDate(broadcasterId, moderatorId, clientId, oauthToken);
        initialized.add(channel);
        return;
      }

      if (!lastSeen[channel]) return;

      const newFollowers = await getNewFollowers(
        broadcasterId,
        moderatorId,
        lastSeen[channel]!,
        clientId,
        oauthToken
      );

      if (cancelled) return;

      for (const follower of newFollowers) {
        onNewFollowerRef.current(channel, follower.userDisplayName || follower.userLogin);
      }

      if (newFollowers.length > 0) {
        lastSeen[channel] = newFollowers[0].followedAt;
      }
    }

    async function pollAll() {
      if (cancelled) return;
      await Promise.all(channels.map(pollChannel));
    }

    pollAll();
    const interval = setInterval(pollAll, 60_000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [channels.join(','), clientId, oauthToken, enabled]);
}
