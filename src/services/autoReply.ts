export interface AutoReplyRule {
  channel: string;
  keyword: string;
  reply: string;
  enabled: boolean;
}

export interface AntiSpamConfig {
  perUserCooldownMs: number;
  globalCooldownMs: number;
  maxRepliesPerMinute: number;
}

export const DEFAULT_ANTI_SPAM: AntiSpamConfig = {
  perUserCooldownMs: 300000,    // 5 minutes
  globalCooldownMs: 5000,       // 5 seconds
  maxRepliesPerMinute: 3,
};

// Cooldown tracking
const userCooldowns = new Map<string, number>();
let lastGlobalReply = 0;
let repliesThisMinute = 0;
let minuteStart = Date.now();

export function shouldReply(
  channel: string,
  username: string,
  botUsername: string,
  config: AntiSpamConfig
): boolean {
  if (username.toLowerCase() === botUsername.toLowerCase()) return false;

  const now = Date.now();

  // Reset minute counter
  if (now - minuteStart > 60000) {
    repliesThisMinute = 0;
    minuteStart = now;
  }

  if (repliesThisMinute >= config.maxRepliesPerMinute) return false;
  if (now - lastGlobalReply < config.globalCooldownMs) return false;

  const key = `${channel}:${username}`.toLowerCase();
  const lastReply = userCooldowns.get(key) || 0;
  if (now - lastReply < config.perUserCooldownMs) return false;

  return true;
}

export function recordReply(channel: string, username: string): void {
  const key = `${channel}:${username}`.toLowerCase();
  userCooldowns.set(key, Date.now());
  lastGlobalReply = Date.now();
  repliesThisMinute++;
}

export function findMatchingRule(
  rules: AutoReplyRule[],
  channel: string,
  message: string
): AutoReplyRule | null {
  const lower = message.toLowerCase();
  return (
    rules.find(
      (r) =>
        r.enabled &&
        r.channel.toLowerCase() === channel.toLowerCase() &&
        lower.includes(r.keyword.toLowerCase())
    ) || null
  );
}

export function expandReply(template: string, username: string): string {
  return template.replace(/\{username\}/g, `@${username}`);
}
