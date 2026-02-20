import { useEffect, useRef, useState, useMemo } from 'react';
import { ChatMessage } from '../hooks/useTwitchChat';
import { parseAllEmotes, EmoteSegment } from '../services/emotes';
import { getBadges, getUserRole } from '../services/badges';
import { ChatEvent } from './ChatEvent';

export type ModAction = { type: 'timeout'; duration: number } | { type: 'ban' };

interface Props {
  messages: ChatMessage[];
  showChannelBadge: boolean;
  filterChannel: string | null;
  showTimestamps: boolean;
  highlightKeywords: string[];
  isInteractive: boolean;
  channelColors?: Record<string, string>;
  modActionsEnabled?: boolean;
  modBtnColor?: string;
  modChannels?: string[];
  onUsernameClick?: (username: string, channel: string) => void;
  onModAction?: (username: string, channel: string, action: ModAction) => void;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const match = hex.replace('#', '').match(/^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!match) return null;
  return { r: parseInt(match[1], 16), g: parseInt(match[2], 16), b: parseInt(match[3], 16) };
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function MessageContent({ segments }: { segments: EmoteSegment[] }) {
  return (
    <span className="chat-text">
      {segments.map((seg, i) =>
        seg.type === 'emote' ? (
          <img
            key={i}
            className="chat-emote"
            src={seg.url}
            alt={seg.text}
            title={seg.text}
          />
        ) : seg.type === 'link' ? (
          <a
            key={i}
            className="chat-link"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              window.electronAPI?.openExternal(seg.url!);
            }}
            title={seg.url}
          >
            {seg.text}
          </a>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </span>
  );
}

export function ChatMessages({
  messages,
  showChannelBadge,
  filterChannel,
  showTimestamps,
  highlightKeywords,
  isInteractive,
  channelColors,
  modActionsEnabled,
  modBtnColor = '#00e676',
  modChannels,
  onUsernameClick,
  onModAction,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const autoScrollRef = useRef(autoScroll);
  autoScrollRef.current = autoScroll;
  const [modMenuId, setModMenuId] = useState<string | null>(null);

  // Co-stream dedup: merge duplicate messages from the same user with identical text
  // across different channels into a single message with combined channel labels.
  // Scans backward through recent messages since duplicates may not be strictly adjacent.
  const merged = useMemo(() => {
    const result: ChatMessage[] = [];
    for (const msg of messages) {
      if (msg.type === 'message') {
        let foundMatch = false;
        for (let i = result.length - 1; i >= Math.max(0, result.length - 20); i--) {
          const existing = result[i];
          if (existing.type !== 'message') continue;
          if (
            existing.username.toLowerCase() === msg.username.toLowerCase() &&
            existing.message === msg.message &&
            !existing.channel.split('/').includes(msg.channel)
          ) {
            result[i] = { ...existing, channel: existing.channel + '/' + msg.channel };
            foundMatch = true;
            break;
          }
        }
        if (foundMatch) continue;
      }
      result.push(msg);
    }
    return result;
  }, [messages]);

  const filtered = filterChannel
    ? merged.filter((m) => m.channel.split('/').includes(filterChannel))
    : merged;

  const keywordsLower = useMemo(
    () => highlightKeywords.map((k) => k.toLowerCase()).filter(Boolean),
    [highlightKeywords.join(',')]
  );

  function scrollToBottom() {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }

  useEffect(() => {
    if (autoScroll) {
      // Use rAF to ensure layout is settled before scrolling
      requestAnimationFrame(scrollToBottom);
    }
  }, [filtered.length, autoScroll]);

  // Snap to bottom and resume auto-scroll when overlay is locked
  useEffect(() => {
    if (!isInteractive) {
      setAutoScroll(true);
      setModMenuId(null);
      requestAnimationFrame(scrollToBottom);
    }
  }, [isInteractive]);

  // Re-scroll when emote/badge images finish loading (they expand container height)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleImageLoad = () => {
      if (autoScrollRef.current) {
        scrollToBottom();
      }
    };
    // Use capture phase since load events don't bubble
    container.addEventListener('load', handleImageLoad, true);
    return () => container.removeEventListener('load', handleImageLoad, true);
  }, []);

  function handleScroll() {
    if (!containerRef.current || !isInteractive) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const atBottom = scrollHeight - scrollTop - clientHeight < 40;
    setAutoScroll(atBottom);
  }

  function hasKeywordMatch(text: string): boolean {
    if (keywordsLower.length === 0) return false;
    const lower = text.toLowerCase();
    return keywordsLower.some((kw) => lower.includes(kw));
  }

  function getChannelColor(ch: string): string {
    return channelColors?.[ch] || '#9147ff';
  }

  return (
    <div
      className="chat-messages"
      ref={containerRef}
      onScroll={handleScroll}
      onClick={() => setModMenuId(null)}
    >
      <div className="chat-messages-spacer" />
      {filtered.map((msg) => {
        // Event messages (raids, subs, live, etc.)
        if (msg.type !== 'message') {
          return (
            <ChatEvent
              key={msg.id}
              message={msg}
              showChannelBadge={showChannelBadge}
              channelColors={channelColors}
            />
          );
        }

        const role = getUserRole(msg.badges);
        const badges = getBadges(msg.badges);
        const segments = parseAllEmotes(msg.message, msg.emotes, msg.channel);
        const isHighlighted = hasKeywordMatch(msg.message);
        const rgb = hexToRgb(msg.color);
        const userBg = rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.08)` : undefined;

        const classes = [
          'chat-msg',
          role ? `chat-msg-${role}` : '',
          isHighlighted ? 'chat-msg-highlight' : '',
          msg.isRedemption ? 'chat-msg-redemption' : '',
        ].filter(Boolean).join(' ');

        const isModInChannel = msg.channel.split('/').some((ch) => modChannels?.includes(ch));
        const showModBtn = isInteractive && modActionsEnabled && isModInChannel;
        const modOpen = modMenuId === msg.id;

        return (
          <div key={msg.id} className={classes} style={userBg ? { background: userBg } : undefined}>
            {showTimestamps && (
              <span className="chat-time">{formatTime(msg.timestamp)}</span>
            )}
            {msg.isFirstMsg && (
              <span className="chat-first-badge" title="First-time chatter">NEW</span>
            )}
            {msg.isRedemption && (
              <span className="chat-redemption-icon" title="Channel points redemption">&#127775;</span>
            )}
            {showChannelBadge && msg.channel.split('/').map((ch) => {
              const color = getChannelColor(ch);
              return (
                <span
                  key={ch}
                  className="channel-badge"
                  style={{ background: `${color}30`, color }}
                >
                  {ch}
                </span>
              );
            })}
            {badges.map((badge) => (
              <img
                key={badge.name}
                className="chat-badge"
                src={badge.url}
                alt={badge.name}
                title={badge.name}
              />
            ))}
            <span
              className={`chat-username ${isInteractive ? 'chat-username-clickable' : ''}`}
              style={{ color: msg.color }}
              onClick={
                isInteractive && onUsernameClick
                  ? () => onUsernameClick(msg.username, msg.channel)
                  : undefined
              }
            >
              {msg.username}
            </span>
            <MessageContent segments={segments} />
            {showModBtn && (
              <div
                className={`chat-msg-action-area ${modOpen ? 'open' : ''}`}
                onClick={(e) => e.stopPropagation()}
              >
                {!modOpen ? (
                  <button
                    className="mod-btn"
                    title="Mod actions"
                    onClick={(e) => {
                      e.stopPropagation();
                      setModMenuId(msg.id);
                    }}
                  >
                    <svg width="12" height="14" viewBox="0 0 24 24" fill={modBtnColor} xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/>
                    </svg>
                  </button>
                ) : (
                  <div className="mod-menu">
                    <button
                      className="mod-menu-btn"
                      onClick={() => { onModAction?.(msg.username, msg.channel, { type: 'timeout', duration: 60 }); setModMenuId(null); }}
                    >
                      60s
                    </button>
                    <button
                      className="mod-menu-btn"
                      onClick={() => { onModAction?.(msg.username, msg.channel, { type: 'timeout', duration: 600 }); setModMenuId(null); }}
                    >
                      10m
                    </button>
                    <button
                      className="mod-menu-btn"
                      onClick={() => { onModAction?.(msg.username, msg.channel, { type: 'timeout', duration: 3600 }); setModMenuId(null); }}
                    >
                      1h
                    </button>
                    <button
                      className="mod-menu-btn mod-menu-btn-ban"
                      onClick={() => { onModAction?.(msg.username, msg.channel, { type: 'ban' }); setModMenuId(null); }}
                    >
                      Ban
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
      {!autoScroll && (
        <button
          className="scroll-btn"
          onClick={() => {
            setAutoScroll(true);
            requestAnimationFrame(scrollToBottom);
          }}
        >
          &#8595; New messages
        </button>
      )}
    </div>
  );
}
