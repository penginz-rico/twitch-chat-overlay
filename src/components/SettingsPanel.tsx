interface Props {
  opacity: number;
  fontSize: number;
  onOpacityChange: (value: number) => void;
  onFontSizeChange: (value: number) => void;
}

export function SettingsPanel({ opacity, fontSize, onOpacityChange, onFontSizeChange }: Props) {
  return (
    <div className="settings-panel">
      <div className="setting-row">
        <label>Opacity</label>
        <input
          type="range"
          min="10"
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
    </div>
  );
}
