import { useState, useEffect, useRef, useCallback } from 'react';
import tmi from 'tmi.js';
import { fetchGlobalEmotes, fetchChannelEmotes } from '../services/emotes';

export type MessageType = 'message' | 'raid' | 'sub' | 'subgift' | 'submysterygift';

export interface ChatMessage {
  id: string;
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
}

const MAX_MESSAGES = 200;
let messageIdCounter = 0;

function nextId(): string {
  return String(++messageIdCounter);
}

export function useTwitchChat(channels: string[]) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const clientRef = useRef<tmi.Client | null>(null);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const pushMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => {
      const next = [...prev, msg];
      return next.length > MAX_MESSAGES ? next.slice(-MAX_MESSAGES) : next;
    });
  }, []);

  useEffect(() => {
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

    const client = new tmi.Client({
      connection: {
        secure: true,
        reconnect: true,
      },
      channels: channels.map((c) => c.toLowerCase()),
    });

    clientRef.current = client;

    // Chat messages
    client.on('message', (_channel, tags, message) => {
      const channel = _channel.replace('#', '');

      // Try to fetch channel emotes using room-id if available
      if (tags['room-id']) {
        fetchChannelEmotes(tags['room-id']);
      }

      pushMessage({
        id: nextId(),
        type: 'message',
        channel,
        username: tags['display-name'] || tags.username || 'anonymous',
        color: tags.color || '#9147ff',
        message,
        timestamp: new Date(),
        emotes: tags.emotes as Record<string, string[]> | undefined,
        badges: tags.badges as Record<string, string> | undefined,
      });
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
    client.on('subscription', (_channel, username, _method, message, userstate) => {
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
    });

    // Gift sub events
    client.on('subgift', (_channel, username, _streakMonths, recipient, _methods, userstate) => {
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
    });

    // Mystery gift sub events
    client.on('submysterygift', (_channel, username, numbOfSubs, _methods, userstate) => {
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
    });

    client.on('connected', () => setConnected(true));
    client.on('disconnected', () => setConnected(false));

    client.connect().catch(console.error);

    return () => {
      client.disconnect().catch(() => {});
      clientRef.current = null;
      setConnected(false);
    };
  }, [channels.join(','), pushMessage]);

  return { messages, connected, clearMessages };
}
