interface ElectronAPI {
  platform: string;
  setInteractive: (value: boolean) => void;
  onInteractiveChanged: (callback: (value: boolean) => void) => void;
  getHotkey: () => Promise<string>;
  setHotkey: (hotkey: string) => void;
  onHotkeyChanged: (callback: (hotkey: string) => void) => void;
  getWindowBounds: () => Promise<{ x: number; y: number; width: number; height: number }>;
  openExternal: (url: string) => void;
  getConfig: () => Promise<{
    oauthToken: string;
    clientId: string;
    discordInvite: string;
    discordBotToken: string;
    discordChannelId: string;
    discordInviteMode: 'static' | 'bot';
  }>;
  setConfig: (updates: Record<string, string>) => void;
  onConfigChanged: (callback: (updates: Record<string, string>) => void) => void;
  startOAuth: (clientId: string) => Promise<string>;
  createDiscordInvite: (botToken: string, channelId: string) => Promise<string | null>;
}

declare const __APP_VERSION__: string;

interface Window {
  electronAPI?: ElectronAPI;
}
