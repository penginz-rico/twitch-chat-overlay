import { ChatMessage } from '../hooks/useTwitchChat';

interface Props {
  message: ChatMessage;
  showChannelBadge?: boolean;
}

const EVENT_CONFIG: Record<string, { icon: string; className: string }> = {
  raid: { icon: '\u{1F30A}', className: 'chat-event-raid' },
  sub: { icon: '\u2B50', className: 'chat-event-sub' },
  subgift: { icon: '\u{1F381}', className: 'chat-event-gift' },
  submysterygift: { icon: '\u{1F381}', className: 'chat-event-gift' },
  live: { icon: '\u{1F534}', className: 'chat-event-live' },
  discord: { icon: '\u{1F4AC}', className: 'chat-event-discord' },
};

export function ChatEvent({ message, showChannelBadge }: Props) {
  const config = EVENT_CONFIG[message.type] || { icon: '\u2728', className: '' };

  return (
    <div className={`chat-event ${config.className}`}>
      {showChannelBadge && (
        <span className="channel-badge">{message.channel}</span>
      )}
      <span className="chat-event-icon">{config.icon}</span>
      <span className="chat-event-text">{message.message}</span>
    </div>
  );
}
