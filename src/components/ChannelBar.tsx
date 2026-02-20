import { useState } from 'react';

interface Props {
  channels: string[];
  filterChannel: string | null;
  channelColors?: Record<string, string>;
  onAdd: (channel: string) => void;
  onRemove: (channel: string) => void;
  onFilter: (channel: string | null) => void;
  onClear: () => void;
  connected: boolean;
}

export function ChannelBar({ channels, filterChannel, channelColors, onAdd, onRemove, onFilter, onClear, connected }: Props) {
  const [input, setInput] = useState('');

  function handleAdd() {
    const channel = input.trim().toLowerCase();
    if (channel && !channels.includes(channel)) {
      onAdd(channel);
    }
    setInput('');
  }

  return (
    <div className="channel-bar">
      <div className="channel-bar-header">
        <span className={`connection-dot ${connected ? 'connected' : ''}`} />
        <span className="channel-bar-title">Channels</span>
        <button className="clear-btn" onClick={onClear} title="Clear chat">
          &#8999;
        </button>
      </div>

      <div className="channel-tabs">
        <button
          className={`channel-tab ${filterChannel === null ? 'active' : ''}`}
          onClick={() => onFilter(null)}
        >
          All
        </button>
        {channels.map((ch) => {
          const color = channelColors?.[ch] || '#9147ff';
          const isActive = filterChannel === ch;
          return (
            <div key={ch} className="channel-tab-wrapper">
              <button
                className={`channel-tab ${isActive ? 'active' : ''}`}
                onClick={() => onFilter(ch)}
                style={isActive ? { borderColor: color, background: `${color}30`, color: '#e0e0e0' } : {}}
              >
                {ch}
              </button>
              <button
                className="channel-remove"
                onClick={() => onRemove(ch)}
                title={`Remove ${ch}`}
              >
                x
              </button>
            </div>
          );
        })}
      </div>

      <div className="channel-add">
        <input
          type="text"
          placeholder="Add channel..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <button onClick={handleAdd}>+</button>
      </div>
    </div>
  );
}
