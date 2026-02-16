import { useState } from 'react';
import { AutoReplyRule } from '../services/autoReply';

interface Props {
  opacity: number;
  fontSize: number;
  showTimestamps: boolean;
  idleTimeout: number;
  highlightKeywords: string[];
  hotkey: string;
  retentionMinutes: number;
  oauthToken: string;
  clientId: string;
  discordInvite: string;
  discordBotToken: string;
  discordChannelId: string;
  discordInviteMode: 'static' | 'bot';
  autoReplyRules: AutoReplyRule[];
  channels: string[];
  onOpacityChange: (value: number) => void;
  onFontSizeChange: (value: number) => void;
  onTimestampsChange: (value: boolean) => void;
  onIdleTimeoutChange: (value: number) => void;
  onHighlightKeywordsChange: (keywords: string[]) => void;
  onHotkeyChange: (hotkey: string) => void;
  onRetentionChange: (value: number) => void;
  onOauthTokenChange: (token: string) => void;
  onClientIdChange: (clientId: string) => void;
  onDiscordInviteChange: (invite: string) => void;
  onDiscordBotTokenChange: (token: string) => void;
  onDiscordChannelIdChange: (channelId: string) => void;
  onDiscordInviteModeChange: (mode: 'static' | 'bot') => void;
  onAutoReplyRulesChange: (rules: AutoReplyRule[]) => void;
}

export function SettingsPanel({
  opacity, fontSize, showTimestamps, idleTimeout, highlightKeywords, hotkey,
  retentionMinutes, oauthToken, clientId, discordInvite,
  discordBotToken, discordChannelId, discordInviteMode,
  autoReplyRules, channels,
  onOpacityChange, onFontSizeChange, onTimestampsChange, onIdleTimeoutChange,
  onHighlightKeywordsChange, onHotkeyChange, onRetentionChange,
  onOauthTokenChange, onClientIdChange, onDiscordInviteChange,
  onDiscordBotTokenChange, onDiscordChannelIdChange, onDiscordInviteModeChange,
  onAutoReplyRulesChange,
}: Props) {
  const [keywordsInput, setKeywordsInput] = useState(highlightKeywords.join(', '));
  const [capturingHotkey, setCapturingHotkey] = useState(false);
  const [showCredentials, setShowCredentials] = useState(false);
  const [showAutoReply, setShowAutoReply] = useState(false);
  const [oauthStatus, setOauthStatus] = useState<'idle' | 'authorizing' | 'success' | 'error'>('idle');

  // Auto-reply add form state
  const [newRuleChannel, setNewRuleChannel] = useState('');
  const [newRuleKeyword, setNewRuleKeyword] = useState('');
  const [newRuleReply, setNewRuleReply] = useState('');

  // Local credential inputs
  const [localClientId, setLocalClientId] = useState(clientId);
  const [localDiscord, setLocalDiscord] = useState(discordInvite);
  const [localBotToken, setLocalBotToken] = useState(discordBotToken);
  const [localChannelId, setLocalChannelId] = useState(discordChannelId);

  function handleStartOAuth() {
    if (!localClientId) {
      setOauthStatus('error');
      return;
    }
    setOauthStatus('authorizing');
    window.electronAPI?.startOAuth(localClientId)
      .then((token) => {
        onOauthTokenChange(token);
        setOauthStatus('success');
      })
      .catch(() => {
        setOauthStatus('error');
      });
  }

  function handleRevokeOAuth() {
    onOauthTokenChange('');
    setOauthStatus('idle');
  }

  function handleKeywordsBlur() {
    const keywords = keywordsInput
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    onHighlightKeywordsChange(keywords);
  }

  function handleHotkeyCapture(e: React.KeyboardEvent) {
    e.preventDefault();
    e.stopPropagation();

    const parts: string[] = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');

    const key = e.key;
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(key)) return;

    parts.push(key.length === 1 ? key.toUpperCase() : key);
    const combo = parts.join('+');

    onHotkeyChange(combo);
    setCapturingHotkey(false);
  }

  function handleAddRule() {
    if (!newRuleChannel || !newRuleKeyword || !newRuleReply) return;
    const rule: AutoReplyRule = {
      channel: newRuleChannel,
      keyword: newRuleKeyword,
      reply: newRuleReply,
      enabled: true,
    };
    onAutoReplyRulesChange([...autoReplyRules, rule]);
    setNewRuleKeyword('');
    setNewRuleReply('');
  }

  function handleRemoveRule(index: number) {
    onAutoReplyRulesChange(autoReplyRules.filter((_, i) => i !== index));
  }

  function handleToggleRule(index: number) {
    const updated = autoReplyRules.map((r, i) =>
      i === index ? { ...r, enabled: !r.enabled } : r
    );
    onAutoReplyRulesChange(updated);
  }

  return (
    <div className="settings-panel">
      <div className="setting-row">
        <label>Opacity</label>
        <input
          type="range"
          min="0"
          max="100"
          value={opacity}
          onChange={(e) => onOpacityChange(Number(e.target.value))}
        />
        <span>{opacity}%</span>
      </div>
      <div className="setting-row">
        <label>Font Size</label>
        <input
          type="range"
          min="10"
          max="24"
          value={fontSize}
          onChange={(e) => onFontSizeChange(Number(e.target.value))}
        />
        <span>{fontSize}px</span>
      </div>
      <div className="setting-row">
        <label>Timestamps</label>
        <input
          type="checkbox"
          checked={showTimestamps}
          onChange={(e) => onTimestampsChange(e.target.checked)}
        />
      </div>
      <div className="setting-row">
        <label>Auto-hide</label>
        <input
          type="range"
          min="0"
          max="300"
          step="10"
          value={idleTimeout}
          onChange={(e) => onIdleTimeoutChange(Number(e.target.value))}
        />
        <span>{idleTimeout === 0 ? 'Off' : `${idleTimeout}s`}</span>
      </div>
      <div className="setting-row">
        <label>History</label>
        <input
          type="range"
          min="5"
          max="120"
          step="5"
          value={retentionMinutes}
          onChange={(e) => onRetentionChange(Number(e.target.value))}
        />
        <span>{retentionMinutes}m</span>
      </div>
      <div className="setting-row setting-row-wide">
        <label>Highlights</label>
        <input
          type="text"
          className="setting-text-input"
          placeholder="keyword1, keyword2, ..."
          value={keywordsInput}
          onChange={(e) => setKeywordsInput(e.target.value)}
          onBlur={handleKeywordsBlur}
        />
      </div>
      <div className="setting-row">
        <label>Lock Key</label>
        {capturingHotkey ? (
          <input
            type="text"
            className="setting-text-input hotkey-capture"
            placeholder="Press keys..."
            readOnly
            autoFocus
            onKeyDown={handleHotkeyCapture}
            onBlur={() => setCapturingHotkey(false)}
          />
        ) : (
          <button
            className="hotkey-btn"
            onClick={() => setCapturingHotkey(true)}
          >
            {hotkey}
          </button>
        )}
      </div>

      {/* Credentials Section */}
      <div className="settings-section">
        <div
          className="settings-section-header"
          onClick={() => setShowCredentials(!showCredentials)}
        >
          <span className={`settings-section-toggle ${showCredentials ? 'open' : ''}`}>
            &#9654;
          </span>
          Credentials
        </div>
        {showCredentials && (
          <>
            <div className="setting-row setting-row-wide">
              <label>Client ID</label>
              <input
                type="text"
                className="setting-text-input"
                placeholder="Your Twitch Client ID"
                value={localClientId}
                onChange={(e) => setLocalClientId(e.target.value)}
                onBlur={() => onClientIdChange(localClientId)}
              />
            </div>
            <div className="setting-row setting-row-wide">
              <label>Twitch</label>
              {oauthToken ? (
                <div style={{ display: 'flex', gap: '4px', flex: 1, alignItems: 'center' }}>
                  <span style={{ color: '#00e676', fontSize: '11px', flex: 1 }}>Authorized</span>
                  <button className="auto-reply-add-btn" style={{ background: '#444' }} onClick={handleRevokeOAuth}>
                    Revoke
                  </button>
                </div>
              ) : (
                <button
                  className="auto-reply-add-btn"
                  onClick={handleStartOAuth}
                  disabled={!localClientId || oauthStatus === 'authorizing'}
                  style={{ flex: 1 }}
                >
                  {oauthStatus === 'authorizing'
                    ? 'Authorizing...'
                    : oauthStatus === 'error'
                    ? 'Retry — Enter Client ID first'
                    : 'Authorize with Twitch'}
                </button>
              )}
            </div>
            <div className="setting-row setting-row-wide">
              <label>Discord Mode</label>
              <select
                className="setting-text-input"
                value={discordInviteMode}
                onChange={(e) => onDiscordInviteModeChange(e.target.value as 'static' | 'bot')}
              >
                <option value="static">Static Link</option>
                <option value="bot">Bot (Single-Use)</option>
              </select>
            </div>
            {discordInviteMode === 'static' ? (
              <div className="setting-row setting-row-wide">
                <label>Invite Link</label>
                <input
                  type="text"
                  className="setting-text-input"
                  placeholder="https://discord.gg/..."
                  value={localDiscord}
                  onChange={(e) => setLocalDiscord(e.target.value)}
                  onBlur={() => onDiscordInviteChange(localDiscord)}
                />
              </div>
            ) : (
              <>
                <div className="setting-row setting-row-wide">
                  <label>Bot Token</label>
                  <input
                    type="password"
                    className="setting-text-input"
                    placeholder="Discord bot token"
                    value={localBotToken}
                    onChange={(e) => setLocalBotToken(e.target.value)}
                    onBlur={() => onDiscordBotTokenChange(localBotToken)}
                  />
                </div>
                <div className="setting-row setting-row-wide">
                  <label>Channel ID</label>
                  <input
                    type="text"
                    className="setting-text-input"
                    placeholder="Discord channel ID for invites"
                    value={localChannelId}
                    onChange={(e) => setLocalChannelId(e.target.value)}
                    onBlur={() => onDiscordChannelIdChange(localChannelId)}
                  />
                </div>
                <div className="setting-note">
                  Create a Discord bot at discord.com/developers, add it to your server with Create Invite permission,
                  then paste the bot token and the channel ID where invites should point.
                </div>
              </>
            )}
            <div className="setting-note">
              Enter your Client ID from dev.twitch.tv, then click Authorize to log in via Twitch.
              Grants chat read/write and whisper permissions.
            </div>
          </>
        )}
      </div>

      {/* Auto-Reply Section */}
      <div className="settings-section">
        <div
          className="settings-section-header"
          onClick={() => setShowAutoReply(!showAutoReply)}
        >
          <span className={`settings-section-toggle ${showAutoReply ? 'open' : ''}`}>
            &#9654;
          </span>
          Auto-Reply
        </div>
        {showAutoReply && (
          <>
            {!oauthToken && (
              <div className="setting-note">
                Authorize with Twitch in the Credentials section above to enable auto-reply.
              </div>
            )}
            <div className="auto-reply-rules">
              {autoReplyRules.map((rule, i) => (
                <div key={i} className="auto-reply-rule">
                  <span className="auto-reply-rule-channel">#{rule.channel}</span>
                  <span className="auto-reply-rule-keyword">{rule.keyword}</span>
                  <span className="auto-reply-rule-reply">{rule.reply}</span>
                  <div className="auto-reply-rule-actions">
                    <button
                      className="auto-reply-rule-btn"
                      onClick={() => handleToggleRule(i)}
                      title={rule.enabled ? 'Disable' : 'Enable'}
                    >
                      {rule.enabled ? '\u2705' : '\u274C'}
                    </button>
                    <button
                      className="auto-reply-rule-btn delete"
                      onClick={() => handleRemoveRule(i)}
                      title="Delete rule"
                    >
                      &#128465;
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="auto-reply-add-form">
              <select
                value={newRuleChannel}
                onChange={(e) => setNewRuleChannel(e.target.value)}
              >
                <option value="">Channel</option>
                {channels.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Keyword"
                value={newRuleKeyword}
                onChange={(e) => setNewRuleKeyword(e.target.value)}
              />
              <input
                type="text"
                placeholder="Reply ({username} = @poster)"
                value={newRuleReply}
                onChange={(e) => setNewRuleReply(e.target.value)}
              />
              <button className="auto-reply-add-btn" onClick={handleAddRule}>
                +
              </button>
            </div>
            <div className="setting-note">
              Anti-spam: max 3 replies/min, 5min cooldown per user, 5sec between replies.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
