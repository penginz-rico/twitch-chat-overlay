import { useState, useEffect } from 'react';
import { useTwitchChat } from './hooks/useTwitchChat';
import { ChatMessages } from './components/ChatMessages';
import { ChannelBar } from './components/ChannelBar';
import { SettingsPanel } from './components/SettingsPanel';

const CHANNELS_KEY = 'twitch-overlay-channels';
const OPACITY_KEY = 'twitch-overlay-opacity';
const FONT_SIZE_KEY = 'twitch-overlay-font-size';

function loadChannels(): string[] {
  try {
    const stored = localStorage.getItem(CHANNELS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [channels, setChannels] = useState<string[]>(loadChannels);
  const [isInteractive, setIsInteractive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [filterChannel, setFilterChannel] = useState<string | null>(null);
  const [opacity, setOpacity] = useState(() => {
    const stored = localStorage.getItem(OPACITY_KEY);
    return stored ? Number(stored) : 70;
  });
  const [fontSize, setFontSize] = useState(() => {
    const stored = localStorage.getItem(FONT_SIZE_KEY);
    return stored ? Number(stored) : 14;
  });

  const { messages, connected, clearMessages } = useTwitchChat(channels);

  useEffect(() => {
    localStorage.setItem(CHANNELS_KEY, JSON.stringify(channels));
  }, [channels]);

  useEffect(() => {
    localStorage.setItem(OPACITY_KEY, String(opacity));
  }, [opacity]);

  useEffect(() => {
    localStorage.setItem(FONT_SIZE_KEY, String(fontSize));
  }, [fontSize]);

  useEffect(() => {
    window.electronAPI?.onInteractiveChanged((value: boolean) => {
      setIsInteractive(value);
    });
  }, []);

  function handleAddChannel(channel: string) {
    if (!channels.includes(channel)) {
      setChannels((prev) => [...prev, channel]);
    }
  }

  function handleRemoveChannel(channel: string) {
    setChannels((prev) => prev.filter((c) => c !== channel));
    if (filterChannel === channel) {
      setFilterChannel(null);
    }
  }

  return (
    <div
      className={`overlay ${isInteractive ? 'interactive' : ''}`}
      style={{
        '--overlay-opacity': opacity / 100,
        '--chat-font-size': `${fontSize}px`,
      } as React.CSSProperties}
    >
      {isInteractive && (
        <div className="toolbar">
          <span className="toolbar-title">Twitch Chat Overlay</span>
          <div className="toolbar-actions">
            <button
              className={`toolbar-btn ${showSettings ? 'active' : ''}`}
              onClick={() => setShowSettings(!showSettings)}
              title="Settings"
            >
              &#9881;
            </button>
            <button
              className="toolbar-btn"
              onClick={() => window.electronAPI?.setInteractive(false)}
              title="Lock overlay (Ctrl+Shift+O)"
            >
              &#128274;
            </button>
          </div>
        </div>
      )}

      {isInteractive && showSettings && (
        <SettingsPanel
          opacity={opacity}
          fontSize={fontSize}
          onOpacityChange={setOpacity}
          onFontSizeChange={setFontSize}
        />
      )}

      {isInteractive && (
        <ChannelBar
          channels={channels}
          filterChannel={filterChannel}
          onAdd={handleAddChannel}
          onRemove={handleRemoveChannel}
          onFilter={setFilterChannel}
          onClear={clearMessages}
          connected={connected}
        />
      )}

      <ChatMessages
        messages={messages}
        showChannelBadge={channels.length > 1 && filterChannel === null}
        filterChannel={filterChannel}
      />

      {!isInteractive && channels.length === 0 && (
        <div className="empty-hint">
          Press Ctrl+Shift+O to add channels
        </div>
      )}
    </div>
  );
}
