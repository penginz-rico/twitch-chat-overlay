import { useState, useEffect, useRef, useCallback } from 'react';
import { useTwitchChat, nextId } from './hooks/useTwitchChat';
import { useLiveStatus } from './hooks/useLiveStatus';
import { ChatMessages } from './components/ChatMessages';
import { ChannelBar } from './components/ChannelBar';
import { SettingsPanel } from './components/SettingsPanel';
import { ChatStats } from './components/ChatStats';
import { AutoReplyRule } from './services/autoReply';
import { getUserId, getOwnUserId, sendWhisper } from './services/twitchApi';
import { createSingleUseInvite } from './services/discordApi';

const CHANNELS_KEY = 'twitch-overlay-channels';
const OPACITY_KEY = 'twitch-overlay-opacity';
const FONT_SIZE_KEY = 'twitch-overlay-font-size';
const TIMESTAMPS_KEY = 'twitch-overlay-timestamps';
const IDLE_TIMEOUT_KEY = 'twitch-overlay-idle-timeout';
const KEYWORDS_KEY = 'twitch-overlay-keywords';
const RETENTION_KEY = 'twitch-overlay-retention';
const AUTO_REPLY_KEY = 'twitch-overlay-auto-reply';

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
  const [retentionMinutes, setRetentionMinutes] = useState(() => loadFromStorage(RETENTION_KEY, 60));
  const [autoReplyRules, setAutoReplyRules] = useState<AutoReplyRule[]>(() => loadFromStorage(AUTO_REPLY_KEY, []));

  // Credentials (loaded from Electron config)
  const [oauthToken, setOauthToken] = useState('');
  const [clientId, setClientId] = useState('');
  const [discordInvite, setDiscordInvite] = useState('');
  const [discordBotToken, setDiscordBotToken] = useState('');
  const [discordChannelId, setDiscordChannelId] = useState('');
  const [discordInviteMode, setDiscordInviteMode] = useState<'static' | 'bot'>('static');

  // Confirm dialog for Discord invites
  const [confirmInvite, setConfirmInvite] = useState<{ username: string; channel: string } | null>(null);

  // Toast notification
  const [toast, setToast] = useState<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const { messages, connected, clearMessages, pushMessage, whisper } = useTwitchChat(
    channels,
    retentionMinutes,
    oauthToken || undefined,
    autoReplyRules
  );
  const lastMessageTimeRef = useRef<number>(Date.now());

  // Live status polling
  useLiveStatus(channels, clientId, oauthToken, (channel, title) => {
    pushMessage({
      id: nextId(),
      type: 'live',
      channel,
      username: channel,
      color: '#ff5252',
      message: `#${channel} went live - "${title}"`,
      timestamp: new Date(),
    });
  });

  // Persist settings to localStorage
  useEffect(() => { localStorage.setItem(CHANNELS_KEY, JSON.stringify(channels)); }, [channels]);
  useEffect(() => { localStorage.setItem(OPACITY_KEY, JSON.stringify(opacity)); }, [opacity]);
  useEffect(() => { localStorage.setItem(FONT_SIZE_KEY, JSON.stringify(fontSize)); }, [fontSize]);
  useEffect(() => { localStorage.setItem(TIMESTAMPS_KEY, JSON.stringify(showTimestamps)); }, [showTimestamps]);
  useEffect(() => { localStorage.setItem(IDLE_TIMEOUT_KEY, JSON.stringify(idleTimeout)); }, [idleTimeout]);
  useEffect(() => { localStorage.setItem(KEYWORDS_KEY, JSON.stringify(highlightKeywords)); }, [highlightKeywords]);
  useEffect(() => { localStorage.setItem(RETENTION_KEY, JSON.stringify(retentionMinutes)); }, [retentionMinutes]);
  useEffect(() => { localStorage.setItem(AUTO_REPLY_KEY, JSON.stringify(autoReplyRules)); }, [autoReplyRules]);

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
    window.electronAPI?.getHotkey().then(setHotkey);

    // Load credentials from config
    window.electronAPI?.getConfig().then((cfg) => {
      setOauthToken(cfg.oauthToken);
      setClientId(cfg.clientId);
      setDiscordInvite(cfg.discordInvite);
      setDiscordBotToken(cfg.discordBotToken);
      setDiscordChannelId(cfg.discordChannelId);
      setDiscordInviteMode(cfg.discordInviteMode || 'static');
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

  function handleHotkeyChange(newHotkey: string) {
    window.electronAPI?.setHotkey(newHotkey);
    setHotkey(newHotkey);
  }

  function handleOauthTokenChange(token: string) {
    setOauthToken(token);
    window.electronAPI?.setConfig({ oauthToken: token });
  }

  function handleClientIdChange(id: string) {
    setClientId(id);
    window.electronAPI?.setConfig({ clientId: id });
  }

  function handleDiscordInviteChange(invite: string) {
    setDiscordInvite(invite);
    window.electronAPI?.setConfig({ discordInvite: invite });
  }

  function handleDiscordBotTokenChange(token: string) {
    setDiscordBotToken(token);
    window.electronAPI?.setConfig({ discordBotToken: token });
  }

  function handleDiscordChannelIdChange(channelId: string) {
    setDiscordChannelId(channelId);
    window.electronAPI?.setConfig({ discordChannelId: channelId });
  }

  function handleDiscordInviteModeChange(mode: 'static' | 'bot') {
    setDiscordInviteMode(mode);
    window.electronAPI?.setConfig({ discordInviteMode: mode });
  }

  function handleUsernameClick(username: string, channel: string) {
    setConfirmInvite({ username, channel });
  }

  async function sendDiscordInvite(username: string, _channel: string) {
    // Resolve the invite link (static or bot-generated)
    let invite: string | null = null;

    if (discordInviteMode === 'bot' && discordBotToken && discordChannelId) {
      showToast('Generating single-use invite...');
      invite = await createSingleUseInvite(discordBotToken, discordChannelId);
      if (!invite) {
        showToast('Failed to generate Discord invite — check bot token and channel ID');
        return;
      }
    } else if (discordInviteMode === 'static' && discordInvite) {
      invite = discordInvite;
    } else {
      showToast('Configure a Discord invite in Settings > Credentials first');
      return;
    }

    if (oauthToken && clientId) {
      // Use Helix API to whisper
      showToast(`Sending whisper to ${username}...`);
      try {
        // Resolve both user IDs in parallel
        const [fromId, toId] = await Promise.all([
          getOwnUserId(clientId, oauthToken),
          getUserId(username, clientId, oauthToken),
        ]);

        if (fromId && toId) {
          const success = await sendWhisper(fromId, toId, invite, clientId, oauthToken);
          if (success) {
            pushMessage({
              id: nextId(),
              type: 'discord',
              channel: _channel,
              username: username,
              color: '#7289da',
              message: `@${username} sent ${invite}`,
              timestamp: new Date(),
            });
          } else {
            await navigator.clipboard.writeText(invite);
            pushMessage({
              id: nextId(),
              type: 'discord',
              channel: _channel,
              username: username,
              color: '#7289da',
              message: `${invite} copied to clipboard`,
              timestamp: new Date(),
            });
          }
        } else {
          await navigator.clipboard.writeText(invite);
          pushMessage({
            id: nextId(),
            type: 'discord',
            channel: _channel,
            username: username,
            color: '#7289da',
            message: `${invite} copied to clipboard`,
            timestamp: new Date(),
          });
        }
      } catch {
        await navigator.clipboard.writeText(invite);
        pushMessage({
          id: nextId(),
          type: 'discord',
          channel: _channel,
          username: username,
          color: '#7289da',
          message: `${invite} copied to clipboard`,
          timestamp: new Date(),
        });
      }
    } else {
      // No auth, just copy to clipboard
      await navigator.clipboard.writeText(invite);
      pushMessage({
        id: nextId(),
        type: 'discord',
        channel: _channel,
        username: username,
        color: '#7289da',
        message: `${invite} copied to clipboard`,
        timestamp: new Date(),
      });
    }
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
          retentionMinutes={retentionMinutes}
          oauthToken={oauthToken}
          clientId={clientId}
          discordInvite={discordInvite}
          discordBotToken={discordBotToken}
          discordChannelId={discordChannelId}
          discordInviteMode={discordInviteMode}
          autoReplyRules={autoReplyRules}
          channels={channels}
          onOpacityChange={setOpacity}
          onFontSizeChange={setFontSize}
          onTimestampsChange={setShowTimestamps}
          onIdleTimeoutChange={setIdleTimeout}
          onHighlightKeywordsChange={setHighlightKeywords}
          onHotkeyChange={handleHotkeyChange}
          onRetentionChange={setRetentionMinutes}
          onOauthTokenChange={handleOauthTokenChange}
          onClientIdChange={handleClientIdChange}
          onDiscordInviteChange={handleDiscordInviteChange}
          onDiscordBotTokenChange={handleDiscordBotTokenChange}
          onDiscordChannelIdChange={handleDiscordChannelIdChange}
          onDiscordInviteModeChange={handleDiscordInviteModeChange}
          onAutoReplyRulesChange={setAutoReplyRules}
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
        isInteractive={isInteractive}
        onUsernameClick={handleUsernameClick}
      />

      <ChatStats messages={messages} />

      {!isInteractive && channels.length === 0 && (
        <div className="empty-hint">
          Press {hotkey} to add channels
        </div>
      )}

      {confirmInvite && (
        <div className="confirm-overlay">
          <div className="confirm-dialog">
            <p>Are you sure you want to send <strong>{confirmInvite.username}</strong> a Discord invite?</p>
            <div className="confirm-actions">
              <button
                className="confirm-btn confirm-yes"
                onClick={() => {
                  const { username, channel } = confirmInvite;
                  setConfirmInvite(null);
                  sendDiscordInvite(username, channel);
                }}
              >
                Yes
              </button>
              <button
                className="confirm-btn confirm-no"
                onClick={() => setConfirmInvite(null)}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-notification">{toast}</div>}
    </div>
  );
}
