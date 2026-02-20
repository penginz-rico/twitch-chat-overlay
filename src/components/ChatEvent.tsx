import { ChatMessage } from '../hooks/useTwitchChat';

interface Props {
  message: ChatMessage;
  showChannelBadge?: boolean;
  channelColors?: Record<string, string>;
}

const EVENT_CONFIG: Record<string, { icon: string; className: string }> = {
  raid: { icon: '\u{1F30A}', className: 'chat-event-raid' },
  sub: { icon: '\u2B50', className: 'chat-event-sub' },
  subgift: { icon: '\u{1F381}', className: 'chat-event-gift' },
  submysterygift: { icon: '\u{1F381}', className: 'chat-event-gift' },
  live: { icon: '\u{1F534}', className: 'chat-event-live' },
  discord: { icon: '\u{1F4AC}', className: 'chat-event-discord' },
  follow: { icon: '\u{1F49C}', className: 'chat-event-follow' },
};

export function ChatEvent({ message, showChannelBadge, channelColors }: Props) {
  const config = EVENT_CONFIG[message.type] || { icon: '\u2728', className: '' };

  // Always show channel badge for raid events so you know which channel is being raided
  const alwaysShowChannel = message.type === 'raid' || message.type === 'follow';

  return (
    <div className={`chat-event ${config.className}`}>
      {(showChannelBadge || alwaysShowChannel) && (
        <>
          {message.channel.split('/').map((ch) => {
            const color = channelColors?.[ch];
            return (
              <span
                key={ch}
                className="channel-badge"
                style={color ? { background: `${color}30`, color } : undefined}
              >
                {ch}
              </span>
            );
          })}
        </>
      )}
      <span className="chat-event-icon">{config.icon}</span>
      <span className="chat-event-text">{message.message}</span>
    </div>
  );
}
