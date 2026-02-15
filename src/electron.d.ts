interface ElectronAPI {
  platform: string;
  setInteractive: (value: boolean) => void;
  onInteractiveChanged: (callback: (value: boolean) => void) => void;
  getHotkey: () => Promise<string>;
  setHotkey: (hotkey: string) => void;
  onHotkeyChanged: (callback: (hotkey: string) => void) => void;
  getWindowBounds: () => Promise<{ x: number; y: number; width: number; height: number }>;
}

interface Window {
  electronAPI?: ElectronAPI;
}
