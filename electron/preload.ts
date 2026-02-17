import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  setInteractive: (value: boolean) => ipcRenderer.send('set-interactive', value),
  onInteractiveChanged: (callback: (value: boolean) => void) => {
    ipcRenderer.on('interactive-changed', (_event, value) => callback(value));
  },
  getHotkey: (): Promise<string> => ipcRenderer.invoke('get-hotkey'),
  setHotkey: (hotkey: string) => ipcRenderer.send('set-hotkey', hotkey),
  onHotkeyChanged: (callback: (hotkey: string) => void) => {
    ipcRenderer.on('hotkey-changed', (_event, hotkey) => callback(hotkey));
  },
  getWindowBounds: (): Promise<{ x: number; y: number; width: number; height: number }> =>
    ipcRenderer.invoke('get-window-bounds'),
  openExternal: (url: string) => ipcRenderer.send('open-external', url),
  getConfig: (): Promise<{ oauthToken: string; clientId: string; discordInvite: string }> =>
    ipcRenderer.invoke('get-config'),
  setConfig: (updates: Record<string, string>) => ipcRenderer.send('set-config', updates),
  onConfigChanged: (callback: (updates: Record<string, string>) => void) => {
    ipcRenderer.on('config-changed', (_event, updates) => callback(updates));
  },
  startOAuth: (clientId: string): Promise<string> => ipcRenderer.invoke('start-oauth', clientId),
  createDiscordInvite: (botToken: string, channelId: string): Promise<string | null> =>
    ipcRenderer.invoke('create-discord-invite', botToken, channelId),
});
