import { useState } from 'react';
import { AutoReplyRule, expandReply } from '../services/autoReply';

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
  channelColors: Record<string, string>;
  modActionsEnabled: boolean;
  modBtnColor: string;
  followAlertsEnabled: boolean;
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
  onChannelColorChange: (channel: string, color: string) => void;
  onModActionsEnabledChange: (enabled: boolean) => void;
  onModBtnColorChange: (color: string) => void;
  onFollowAlertsEnabledChange: (enabled: boolean) => void;
}

export function SettingsPanel({
  opacity, fontSize, showTimestamps, idleTimeout, highlightKeywords, hotkey,
  retentionMinutes, oauthToken, clientId, discordInvite,
  discordBotToken, discordChannelId, discordInviteMode,
  autoReplyRules, channels, channelColors, modActionsEnabled, modBtnColor, followAlertsEnabled,
  onOpacityChange, onFontSizeChange, onTimestampsChange, onIdleTimeoutChange,
  onHighlightKeywordsChange, onHotkeyChange, onRetentionChange,
  onOauthTokenChange, onClientIdChange, onDiscordInviteChange,
  onDiscordBotTokenChange, onDiscordChannelIdChange, onDiscordInviteModeChange,
  onAutoReplyRulesChange, onChannelColorChange, onModActionsEnabledChange,
  onModBtnColorChange, onFollowAlertsEnabledChange,
}: Props) {
  const [keywordsInput, setKeywordsInput] = useState(highlightKeywords.join(', '));
  const [capturingHotkey, setCapturingHotkey] = useState(false);
  const [showCredentials, setShowCredentials] = useState(false);
  const [showAutoReply, setShowAutoReply] = useState(false);
  const [showChannelColors, setShowChannelColors] = useState(false);
  const [showModActions, setShowModActions] = useState(false);
  const [showFollowAlerts, setShowFollowAlerts] = useState(false);
  const [oauthStatus, setOauthStatus] = useState<'idle' | 'authorizing' | 'success' | 'error'>('idle');
  const [testingRuleIdx, setTestingRuleIdx] = useState<number | null>(null);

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

      {/* Channel Colors Section */}
      {channels.length > 0 && (
        <div className="settings-section">
          <div
            className="settings-section-header"
            onClick={() => setShowChannelColors(!showChannelColors)}
          >
            <span className={`settings-section-toggle ${showChannelColors ? 'open' : ''}`}>
              &#9654;
            </span>
            Channel Colors
          </div>
          {showChannelColors && (
            <div className="channel-color-list">
              {channels.map((ch) => (
                <div key={ch} className="channel-color-row">
                  <span className="channel-color-name" style={{ color: channelColors[ch] || '#9147ff' }}>
                    {ch}
                  </span>
                  <input
                    type="color"
                    className="channel-color-picker"
                    value={channelColors[ch] || '#9147ff'}
                    onChange={(e) => onChannelColorChange(ch, e.target.value)}
                    title={`Color for #${ch}`}
                  />
                </div>
              ))}
              <div className="setting-note">Pick a color for each channel's badge and tab.</div>
            </div>
          )}
        </div>
      )}

      {/* Mod Actions Section */}
      <div className="settings-section">
        <div
          className="settings-section-header"
          onClick={() => setShowModActions(!showModActions)}
        >
          <span className={`settings-section-toggle ${showModActions ? 'open' : ''}`}>
            &#9654;
          </span>
          Mod Actions
        </div>
        {showModActions && (
          <>
            <div className="setting-row">
              <label>Enable</label>
              <input
                type="checkbox"
                checked={modActionsEnabled}
                onChange={(e) => onModActionsEnabledChange(e.target.checked)}
              />
            </div>
            {modActionsEnabled && !oauthToken && (
              <div className="setting-note">
                Authorize with Twitch in Credentials to use mod actions. Re-authorize if you already have a token — new scopes are required.
              </div>
            )}
            {modActionsEnabled && (
              <div className="channel-color-row" style={{ marginTop: '4px' }}>
                <label style={{ fontSize: '11px', color: '#aaa', width: '65px', flexShrink: 0 }}>Button Color</label>
                <input
                  type="color"
                  className="channel-color-picker"
                  value={modBtnColor}
                  onChange={(e) => onModBtnColorChange(e.target.value)}
                  title="Mod button glow color"
                />
                <span style={{ fontSize: '10px', color: '#aaa', marginLeft: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                  <svg width="10" height="12" viewBox="0 0 24 24" fill={modBtnColor} xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/>
                  </svg>
                  preview
                </span>
              </div>
            )}
            {modActionsEnabled && oauthToken && (
              <div className="setting-note">
                A 🛡 button appears on each message in interactive mode. You must be a moderator or broadcaster in the channel.
              </div>
            )}
          </>
        )}
      </div>

      {/* Follow Alerts Section */}
      <div className="settings-section">
        <div
          className="settings-section-header"
          onClick={() => setShowFollowAlerts(!showFollowAlerts)}
        >
          <span className={`settings-section-toggle ${showFollowAlerts ? 'open' : ''}`}>
            &#9654;
          </span>
          Follow Alerts
        </div>
        {showFollowAlerts && (
          <>
            <div className="setting-row">
              <label>Enable</label>
              <input
                type="checkbox"
                checked={followAlertsEnabled}
                onChange={(e) => onFollowAlertsEnabledChange(e.target.checked)}
              />
            </div>
            {followAlertsEnabled && !oauthToken && (
              <div className="setting-note">
                Authorize with Twitch in Credentials to enable follow alerts. Re-authorize if needed — new scopes are required.
              </div>
            )}
            {followAlertsEnabled && oauthToken && (
              <div className="setting-note">
                Polls for new followers every 60s. You must be the broadcaster or a moderator of the channel.
              </div>
            )}
          </>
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
              Grants chat read/write, whisper, mod, and follower permissions.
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
                      onClick={() => setTestingRuleIdx(testingRuleIdx === i ? null : i)}
                      title="Test reply"
                    >
                      &#9654;
                    </button>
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
                  {testingRuleIdx === i && (
                    <div className="auto-reply-test-preview">
                      {expandReply(rule.reply, 'testuser')}
                    </div>
                  )}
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
              Anti-spam: max 3 replies/min, 5min cooldown per user, 5sec between replies. Click ▶ to preview reply.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
