import { useState, useEffect, useRef } from 'react';
import { useTwitchChat } from './hooks/useTwitchChat';
import { ChatMessages } from './components/ChatMessages';
import { ChannelBar } from './components/ChannelBar';
import { SettingsPanel } from './components/SettingsPanel';
import { ChatStats } from './components/ChatStats';

const CHANNELS_KEY = 'twitch-overlay-channels';
const OPACITY_KEY = 'twitch-overlay-opacity';
const FONT_SIZE_KEY = 'twitch-overlay-font-size';
const TIMESTAMPS_KEY = 'twitch-overlay-timestamps';
const IDLE_TIMEOUT_KEY = 'twitch-overlay-idle-timeout';
const KEYWORDS_KEY = 'twitch-overlay-keywords';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [channels, setChannels] = useState<string[]>(() => loadFromStorage(CHANNELS_KEY, []));
  const [isInteractive, setIsInteractive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [filterChannel, setFilterChannel] = useState<string | null>(null);
  const [opacity, setOpacity] = useState(() => loadFromStorage(OPACITY_KEY, 70));
  const [fontSize, setFontSize] = useState(() => loadFromStorage(FONT_SIZE_KEY, 14));
  const [showTimestamps, setShowTimestamps] = useState(() => loadFromStorage(TIMESTAMPS_KEY, false));
  const [idleTimeout, setIdleTimeout] = useState(() => loadFromStorage(IDLE_TIMEOUT_KEY, 0));
  const [highlightKeywords, setHighlightKeywords] = useState<string[]>(() => loadFromStorage(KEYWORDS_KEY, []));
  const [hotkey, setHotkey] = useState('Ctrl+Shift+Q');
  const [isIdle, setIsIdle] = useState(false);

  const { messages, connected, clearMessages } = useTwitchChat(channels);
  const lastMessageTimeRef = useRef<number>(Date.now());

  // Persist settings to localStorage
  useEffect(() => { localStorage.setItem(CHANNELS_KEY, JSON.stringify(channels)); }, [channels]);
  useEffect(() => { localStorage.setItem(OPACITY_KEY, JSON.stringify(opacity)); }, [opacity]);
  useEffect(() => { localStorage.setItem(FONT_SIZE_KEY, JSON.stringify(fontSize)); }, [fontSize]);
  useEffect(() => { localStorage.setItem(TIMESTAMPS_KEY, JSON.stringify(showTimestamps)); }, [showTimestamps]);
  useEffect(() => { localStorage.setItem(IDLE_TIMEOUT_KEY, JSON.stringify(idleTimeout)); }, [idleTimeout]);
  useEffect(() => { localStorage.setItem(KEYWORDS_KEY, JSON.stringify(highlightKeywords)); }, [highlightKeywords]);

  // Track last message time for auto-hide
  useEffect(() => {
    if (messages.length > 0) {
      lastMessageTimeRef.current = Date.now();
      setIsIdle(false);
    }
  }, [messages.length]);

  // Auto-hide idle check
  useEffect(() => {
    if (idleTimeout <= 0) {
      setIsIdle(false);
      return;
    }
    const interval = setInterval(() => {
      if (Date.now() - lastMessageTimeRef.current > idleTimeout * 1000) {
        setIsIdle(true);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [idleTimeout]);

  // Electron IPC listeners
  useEffect(() => {
    window.electronAPI?.onInteractiveChanged((value: boolean) => {
      setIsInteractive(value);
    });
    window.electronAPI?.onHotkeyChanged((newHotkey: string) => {
      setHotkey(newHotkey);
    });
    // Load current hotkey from main process
    window.electronAPI?.getHotkey().then(setHotkey);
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

  function handleHotkeyChange(newHotkey: string) {
    window.electronAPI?.setHotkey(newHotkey);
    setHotkey(newHotkey);
  }

  const overlayClasses = [
    'overlay',
    isInteractive ? 'interactive' : '',
    isIdle && !isInteractive ? 'idle' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={overlayClasses}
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
              title={`Lock overlay (${hotkey})`}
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
          showTimestamps={showTimestamps}
          idleTimeout={idleTimeout}
          highlightKeywords={highlightKeywords}
          hotkey={hotkey}
          onOpacityChange={setOpacity}
          onFontSizeChange={setFontSize}
          onTimestampsChange={setShowTimestamps}
          onIdleTimeoutChange={setIdleTimeout}
          onHighlightKeywordsChange={setHighlightKeywords}
          onHotkeyChange={handleHotkeyChange}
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
        showTimestamps={showTimestamps}
        highlightKeywords={highlightKeywords}
      />

      <ChatStats messages={messages} />

      {!isInteractive && channels.length === 0 && (
        <div className="empty-hint">
          Press {hotkey} to add channels
        </div>
      )}
    </div>
  );
}
