import { useMemo } from 'react';
import { ChatMessage } from '../hooks/useTwitchChat';

interface Props {
  messages: ChatMessage[];
}

export function ChatStats({ messages }: Props) {
  const stats = useMemo(() => {
    const now = Date.now();
    const oneMinAgo = now - 60_000;
    const fiveMinAgo = now - 300_000;

    let recentCount = 0;
    const chatters = new Set<string>();

    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      const ts = msg.timestamp.getTime();
      if (ts < fiveMinAgo) break;
      if (msg.type === 'message') {
        chatters.add(msg.username);
        if (ts >= oneMinAgo) {
          recentCount++;
        }
      }
    }

    return { msgsPerMin: recentCount, uniqueChatters: chatters.size };
  }, [messages.length]);

  const hasActivity = stats.msgsPerMin > 0 || stats.uniqueChatters > 0;

  return (
    <div className="chat-stats">
      {hasActivity && (
        <>
          <span className="stat">{stats.msgsPerMin} msg/min</span>
          <span className="stat-sep">|</span>
          <span className="stat">{stats.uniqueChatters} chatters</span>
          <span className="stat-sep">|</span>
        </>
      )}
      <span className="stat stat-version">v{__APP_VERSION__}</span>
    </div>
  );
}
