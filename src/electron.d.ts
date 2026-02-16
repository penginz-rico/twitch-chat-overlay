interface ElectronAPI {
  platform: string;
  setInteractive: (value: boolean) => void;
  onInteractiveChanged: (callback: (value: boolean) => void) => void;
  getHotkey: () => Promise<string>;
  setHotkey: (hotkey: string) => void;
  onHotkeyChanged: (callback: (hotkey: string) => void) => void;
  getWindowBounds: () => Promise<{ x: number; y: number; width: number; height: number }>;
  openExternal: (url: string) => void;
  getConfig: () => Promise<{ oauthToken: string; clientId: string; discordInvite: string }>;
  setConfig: (updates: Record<string, string>) => void;
  onConfigChanged: (callback: (updates: Record<string, string>) => void) => void;
}

interface Window {
  electronAPI?: ElectronAPI;
}
