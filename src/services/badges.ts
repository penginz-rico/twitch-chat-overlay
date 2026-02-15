export interface BadgeInfo {
  name: string;
  url: string;
}

// Static map of common Twitch badge UUIDs
// These are the most common global badges; version '1' is the default
const BADGE_MAP: Record<string, string> = {
  broadcaster: 'https://static-cdn.jtvnw.net/badges/v1/5527c58c-fb7d-422d-b71b-f309dcb85cc1/1',
  moderator: 'https://static-cdn.jtvnw.net/badges/v1/3267646d-33f0-4b17-b3df-f923571571d1/1',
  vip: 'https://static-cdn.jtvnw.net/badges/v1/b817aba4-fad8-49e2-b88a-7cc744dfa6ec/1',
  subscriber: 'https://static-cdn.jtvnw.net/badges/v1/5d9f2208-5dd8-11e7-8513-2ff4adfae661/1',
  turbo: 'https://static-cdn.jtvnw.net/badges/v1/bd444ec6-8f34-4bf9-91f4-af1e3428d80f/1',
  premium: 'https://static-cdn.jtvnw.net/badges/v1/bbbe0db0-a598-423e-86d0-f9fb98ca1933/1',
  partner: 'https://static-cdn.jtvnw.net/badges/v1/d12a2e27-16f6-41d0-ab77-b780518f00a3/1',
  staff: 'https://static-cdn.jtvnw.net/badges/v1/d97c37bd-a6f5-4c38-8f57-4e4bef88af34/1',
  admin: 'https://static-cdn.jtvnw.net/badges/v1/9ef7e029-4cdf-4d4d-a0d5-e2b3f2571d87/1',
  'bits-leader': 'https://static-cdn.jtvnw.net/badges/v1/8bedf8c3-7a6d-4df2-b62f-791b96a5dd31/1',
  'sub-gifter': 'https://static-cdn.jtvnw.net/badges/v1/a5ef6c17-2e5b-4d8f-9b80-2779fd722414/1',
  glhf_pledge: 'https://static-cdn.jtvnw.net/badges/v1/3158e758-3cb4-43c5-94b3-7571571d2c54/1',
  artist_badge: 'https://static-cdn.jtvnw.net/badges/v1/4300a897-03dc-4e83-8c3e-c3d475e82f17/1',
};

export function getBadges(badgesObj: Record<string, string> | undefined): BadgeInfo[] {
  if (!badgesObj) return [];

  const badges: BadgeInfo[] = [];
  for (const [name] of Object.entries(badgesObj)) {
    const url = BADGE_MAP[name];
    if (url) {
      badges.push({ name, url });
    }
  }
  return badges;
}

export function getUserRole(badgesObj: Record<string, string> | undefined): string | null {
  if (!badgesObj) return null;
  if ('broadcaster' in badgesObj) return 'broadcaster';
  if ('moderator' in badgesObj) return 'mod';
  if ('vip' in badgesObj) return 'vip';
  if ('subscriber' in badgesObj) return 'sub';
  return null;
}
