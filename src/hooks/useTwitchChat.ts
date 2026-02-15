import { useState, useEffect, useRef, useCallback } from 'react';
import tmi from 'tmi.js';

export interface ChatMessage {
  id: string;
  channel: string;
  username: string;
  color: string;
  message: string;
  timestamp: Date;
}

const MAX_MESSAGES = 200;
let messageIdCounter = 0;

export function useTwitchChat(channels: string[]) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const clientRef = useRef<tmi.Client | null>(null);

  const clearMessages = useCallback(() => {
    setMessages([]);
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

    const client = new tmi.Client({
      connection: {
        secure: true,
        reconnect: true,
      },
      channels: channels.map((c) => c.toLowerCase()),
    });

    clientRef.current = client;

    client.on('message', (_channel, tags, message) => {
      const chatMsg: ChatMessage = {
        id: String(++messageIdCounter),
        channel: _channel.replace('#', ''),
        username: tags['display-name'] || tags.username || 'anonymous',
        color: tags.color || '#9147ff',
        message,
        timestamp: new Date(),
      };

      setMessages((prev) => {
        const next = [...prev, chatMsg];
        return next.length > MAX_MESSAGES ? next.slice(-MAX_MESSAGES) : next;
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
  }, [channels.join(',')]); // reconnect when channel list changes

  return { messages, connected, clearMessages };
}
