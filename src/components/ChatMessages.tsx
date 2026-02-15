import { useEffect, useRef, useState } from 'react';
import { ChatMessage } from '../hooks/useTwitchChat';

interface Props {
  messages: ChatMessage[];
  showChannelBadge: boolean;
  filterChannel: string | null;
}

export function ChatMessages({ messages, showChannelBadge, filterChannel }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  const filtered = filterChannel
    ? messages.filter((m) => m.channel === filterChannel)
    : messages;

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [filtered.length, autoScroll]);

  function handleScroll() {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const atBottom = scrollHeight - scrollTop - clientHeight < 40;
    setAutoScroll(atBottom);
  }

  return (
    <div className="chat-messages" ref={containerRef} onScroll={handleScroll}>
      {filtered.map((msg) => (
        <div key={msg.id} className="chat-msg">
          {showChannelBadge && (
            <span className="channel-badge">{msg.channel}</span>
          )}
          <span className="chat-username" style={{ color: msg.color }}>
            {msg.username}
          </span>
          <span className="chat-text">{msg.message}</span>
        </div>
      ))}
      {!autoScroll && (
        <button
          className="scroll-btn"
          onClick={() => {
            setAutoScroll(true);
            if (containerRef.current) {
              containerRef.current.scrollTop = containerRef.current.scrollHeight;
            }
          }}
        >
          &#8595; New messages
        </button>
      )}
    </div>
  );
}
