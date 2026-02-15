import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  setInteractive: (value: boolean) => ipcRenderer.send('set-interactive', value),
  onInteractiveChanged: (callback: (value: boolean) => void) => {
    ipcRenderer.on('interactive-changed', (_event, value) => callback(value));
  },
});
