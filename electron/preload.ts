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
});
