import { useState, useEffect, useRef, useCallback } from 'react';
import tmi from 'tmi.js';
import { fetchGlobalEmotes, fetchChannelEmotes } from '../services/emotes';
import {
  AutoReplyRule,
  AntiSpamConfig,
  DEFAULT_ANTI_SPAM,
  findMatchingRule,
  shouldReply,
  recordReply,
  expandReply,
} from '../services/autoReply';

export type MessageType = 'message' | 'raid' | 'sub' | 'subgift' | 'submysterygift' | 'live' | 'discord' | 'follow';

export interface ChatMessage {
  id: string;
  twitchId?: string;
  type: MessageType;
  channel: string;
  username: string;
  color: string;
  message: string;
  timestamp: Date;
  emotes?: Record<string, string[]>;
  badges?: Record<string, string>;
  // Event-specific fields
  viewers?: number;
  recipient?: string;
  giftCount?: number;
  isFirstMsg?: boolean;
  isRedemption?: boolean;
  redemptionId?: string;
}

const MAX_MESSAGES = 5000;
const MESSAGES_STORAGE_KEY = 'twitch-overlay-messages';
let messageIdCounter = 0;

export function nextId(): string {
  return String(++messageIdCounter);
}

function loadPersistedMessages(retentionMinutes: number): ChatMessage[] {
  try {
    const stored = localStorage.getItem(MESSAGES_STORAGE_KEY);
    if (!stored) return [];
    const parsed: ChatMessage[] = JSON.parse(stored).map((m: any) => ({
      ...m,
      timestamp: new Date(m.timestamp),
    }));
    const cutoff = retentionMinutes > 0
      ? Date.now() - retentionMinutes * 60 * 1000
      : 0;
    const valid = cutoff > 0
      ? parsed.filter((m) => m.timestamp.getTime() > cutoff)
      : parsed;
    // Resume the id counter past any persisted ids
    for (const m of valid) {
      const num = parseInt(m.id, 10);
      if (!isNaN(num) && num > messageIdCounter) messageIdCounter = num;
    }
    return valid;
  } catch {
    return [];
  }
}

function persistMessages(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages));
  } catch { /* ignore quota errors */ }
}

export function useTwitchChat(
  channels: string[],
  retentionMinutes: number = 60,
  oauthToken?: string,
  autoReplyRules?: AutoReplyRule[]
) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadPersistedMessages(retentionMinutes));
  const [connected, setConnected] = useState(false);
  const [modChannels, setModChannels] = useState<string[]>([]);
  const clientRef = useRef<tmi.Client | null>(null);
  const botUsernameRef = useRef<string>('');

  const clearMessages = useCallback(() => {
    setMessages([]);
    localStorage.removeItem(MESSAGES_STORAGE_KEY);
  }, []);

  const pushMessage = useCallback(
    (msg: ChatMessage) => {
      setMessages((prev) => {
        const cutoff =
          retentionMinutes > 0
            ? Date.now() - retentionMinutes * 60 * 1000
            : 0;
        let next: ChatMessage[];
        if (cutoff > 0) {
          const pruned = prev.filter((m) => m.timestamp.getTime() > cutoff);
          next = [...pruned, msg];
        } else {
          next = [...prev, msg];
        }
        return next.length > MAX_MESSAGES ? next.slice(-MAX_MESSAGES) : next;
      });
    },
    [retentionMinutes]
  );

  const sendMessage = useCallback((channel: string, message: string) => {
    return clientRef.current?.say(channel, message);
  }, []);

  const whisper = useCallback((username: string, message: string) => {
    return clientRef.current?.whisper(username, message);
  }, []);

  // Periodic cleanup of old messages
  useEffect(() => {
    if (retentionMinutes <= 0) return;
    const interval = setInterval(() => {
      setMessages((prev) => {
        const cutoff = Date.now() - retentionMinutes * 60 * 1000;
        return prev.filter((m) => m.timestamp.getTime() > cutoff);
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [retentionMinutes]);

  // Persist messages to localStorage (debounced)
  useEffect(() => {
    const timer = setTimeout(() => persistMessages(messages), 2000);
    return () => clearTimeout(timer);
  }, [messages]);

  useEffect(() => {
    setModChannels([]);

    if (channels.length === 0) {
      if (clientRef.current) {
        clientRef.current.disconnect();
        clientRef.current = null;
        setConnected(false);
      }
      return;
    }

    // Fetch global third-party emotes on first connect
    fetchGlobalEmotes();

    const clientOptions: tmi.Options = {
      connection: {
        secure: true,
        reconnect: true,
      },
      channels: channels.map((c) => c.toLowerCase()),
    };

    // Authenticated connection if OAuth token provided
    if (oauthToken) {
      const token = oauthToken.startsWith('oauth:')
        ? oauthToken
        : `oauth:${oauthToken}`;
      clientOptions.identity = {
        username: '',
        password: token,
      };
    }

    const client = new tmi.Client(clientOptions);
    clientRef.current = client;

    // Chat messages
    client.on('message', (_channel, tags, message) => {
      const channel = _channel.replace('#', '');

      // Try to fetch channel emotes using room-id if available
      if (tags['room-id']) {
        fetchChannelEmotes(tags['room-id']);
      }

      const username = tags['display-name'] || tags.username || 'anonymous';
      const redemptionId = tags['custom-reward-id'] as string | undefined;

      pushMessage({
        id: nextId(),
        twitchId: tags['id'],
        type: 'message',
        channel,
        username,
        color: tags.color || '#9147ff',
        message,
        timestamp: new Date(),
        emotes: tags.emotes as Record<string, string[]> | undefined,
        badges: tags.badges as Record<string, string> | undefined,
        isFirstMsg: (tags as any)['first-msg'] === '1' || (tags as any)['first-msg'] === true || undefined,
        isRedemption: redemptionId ? true : undefined,
        redemptionId: redemptionId || undefined,
      });

      // Auto-reply check
      if (
        oauthToken &&
        autoReplyRules &&
        autoReplyRules.length > 0 &&
        botUsernameRef.current
      ) {
        const rule = findMatchingRule(autoReplyRules, channel, message);
        if (
          rule &&
          shouldReply(
            channel,
            username,
            botUsernameRef.current,
            DEFAULT_ANTI_SPAM
          )
        ) {
          const reply = expandReply(rule.reply, username);
          client.say(channel, reply).catch(console.error);
          recordReply(channel, username);
        }
      }
    });

    // Raid events
    client.on('raided', (_channel, username, viewers) => {
      pushMessage({
        id: nextId(),
        type: 'raid',
        channel: _channel.replace('#', ''),
        username,
        color: '#4fc3f7',
        message: `${username} raided with ${viewers} viewers!`,
        timestamp: new Date(),
        viewers: Number(viewers),
      });
    });

    // Subscription events
    client.on(
      'subscription',
      (_channel, username, _method, message, userstate) => {
        pushMessage({
          id: nextId(),
          type: 'sub',
          channel: _channel.replace('#', ''),
          username,
          color: '#ffd740',
          message: message || `${username} subscribed!`,
          timestamp: new Date(),
          badges: userstate.badges as Record<string, string> | undefined,
        });
      }
    );

    // Gift sub events
    client.on(
      'subgift',
      (_channel, username, _streakMonths, recipient, _methods, userstate) => {
        pushMessage({
          id: nextId(),
          type: 'subgift',
          channel: _channel.replace('#', ''),
          username,
          color: '#f48fb1',
          message: `${username} gifted a sub to ${recipient}!`,
          timestamp: new Date(),
          recipient,
          badges: userstate.badges as Record<string, string> | undefined,
        });
      }
    );

    // Mystery gift sub events
    client.on(
      'submysterygift',
      (_channel, username, numbOfSubs, _methods, userstate) => {
        pushMessage({
          id: nextId(),
          type: 'submysterygift',
          channel: _channel.replace('#', ''),
          username,
          color: '#f48fb1',
          message: `${username} gifted ${numbOfSubs} subs to the community!`,
          timestamp: new Date(),
          giftCount: Number(numbOfSubs),
          badges: userstate.badges as Record<string, string> | undefined,
        });
      }
    );

    client.on('connected', () => {
      setConnected(true);
      // Resolve bot username from the connection
      const username = client.getUsername();
      if (username) {
        botUsernameRef.current = username;
      }
    });
    client.on('disconnected', () => setConnected(false));

    // Track which channels we are a mod/broadcaster in.
    // userstate fires per channel on authenticated join/send and includes our badges.
    // Cast through any because tmi.js typings don't expose this event.
    (client as any).on('userstate', (_channel: string, state: any) => {
      const channel = _channel.replace('#', '');
      const badges = state.badges as Record<string, string> | undefined;
      if (badges?.moderator === '1' || badges?.broadcaster === '1') {
        setModChannels((prev) => prev.includes(channel) ? prev : [...prev, channel]);
      }
    });

    client.connect().catch(console.error);

    return () => {
      client.disconnect().catch(() => {});
      clientRef.current = null;
      setConnected(false);
    };
  }, [channels.join(','), pushMessage, oauthToken, autoReplyRules]);

  return { messages, connected, modChannels, clearMessages, pushMessage, sendMessage, whisper };
}
