import { useState } from 'react';

interface Props {
  opacity: number;
  fontSize: number;
  showTimestamps: boolean;
  idleTimeout: number;
  highlightKeywords: string[];
  hotkey: string;
  onOpacityChange: (value: number) => void;
  onFontSizeChange: (value: number) => void;
  onTimestampsChange: (value: boolean) => void;
  onIdleTimeoutChange: (value: number) => void;
  onHighlightKeywordsChange: (keywords: string[]) => void;
  onHotkeyChange: (hotkey: string) => void;
}

export function SettingsPanel({
  opacity, fontSize, showTimestamps, idleTimeout, highlightKeywords, hotkey,
  onOpacityChange, onFontSizeChange, onTimestampsChange, onIdleTimeoutChange,
  onHighlightKeywordsChange, onHotkeyChange,
}: Props) {
  const [keywordsInput, setKeywordsInput] = useState(highlightKeywords.join(', '));
  const [capturingHotkey, setCapturingHotkey] = useState(false);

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
    // Ignore standalone modifier keys
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(key)) return;

    parts.push(key.length === 1 ? key.toUpperCase() : key);
    const combo = parts.join('+');

    onHotkeyChange(combo);
    setCapturingHotkey(false);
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
        <label>Hotkey</label>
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
    </div>
  );
}
