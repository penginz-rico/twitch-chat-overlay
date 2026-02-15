interface ElectronAPI {
  platform: string;
  setInteractive: (value: boolean) => void;
  onInteractiveChanged: (callback: (value: boolean) => void) => void;
}

interface Window {
  electronAPI?: ElectronAPI;
}
