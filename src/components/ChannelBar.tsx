import { useState } from 'react';

interface Props {
  channels: string[];
  filterChannel: string | null;
  onAdd: (channel: string) => void;
  onRemove: (channel: string) => void;
  onFilter: (channel: string | null) => void;
  onClear: () => void;
  connected: boolean;
}

export function ChannelBar({ channels, filterChannel, onAdd, onRemove, onFilter, onClear, connected }: Props) {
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
        {channels.map((ch) => (
          <div key={ch} className="channel-tab-wrapper">
            <button
              className={`channel-tab ${filterChannel === ch ? 'active' : ''}`}
              onClick={() => onFilter(ch)}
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
        ))}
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
