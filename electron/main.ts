import { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, globalShortcut, screen } from 'electron';
import path from 'path';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let isInteractive = false;

function createTray() {
  // Create a tiny 16x16 purple square as tray icon
  const canvas = Buffer.alloc(16 * 16 * 4);
  for (let i = 0; i < 16 * 16; i++) {
    canvas[i * 4] = 145;     // R
    canvas[i * 4 + 1] = 71;  // G
    canvas[i * 4 + 2] = 255; // B
    canvas[i * 4 + 3] = 255; // A
  }
  const trayIcon = nativeImage.createFromBuffer(canvas, { width: 16, height: 16 });
  tray = new Tray(trayIcon);
  tray.setToolTip('Twitch Chat Overlay');

  function updateTrayMenu() {
    if (!tray) return;
    const contextMenu = Menu.buildFromTemplate([
      {
        label: isInteractive ? 'Lock Overlay (Click-through)' : 'Unlock Overlay (Interactive)',
        click: () => toggleInteractive(),
      },
      { type: 'separator' },
      {
        label: 'Show/Hide',
        click: () => {
          if (mainWindow?.isVisible()) {
            mainWindow.hide();
          } else {
            mainWindow?.show();
          }
        },
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray!.setContextMenu(contextMenu);
  }

  tray.on('double-click', () => toggleInteractive());

  updateTrayMenu();
  return updateTrayMenu;
}

function toggleInteractive() {
  if (!mainWindow) return;
  isInteractive = !isInteractive;

  if (isInteractive) {
    mainWindow.setIgnoreMouseEvents(false);
    mainWindow.setSkipTaskbar(false);
  } else {
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
    mainWindow.setSkipTaskbar(true);
  }

  mainWindow.webContents.send('interactive-changed', isInteractive);
}

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  mainWindow = new BrowserWindow({
    width: 400,
    height: screenHeight,
    x: screenWidth - 400,
    y: 0,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Start in click-through mode
  mainWindow.setIgnoreMouseEvents(true, { forward: true });
  mainWindow.setAlwaysOnTop(true, 'screen-saver');

  // Minimize to tray instead of closing
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  const updateTrayMenu = createTray();

  // Register global hotkey to toggle interactive mode
  globalShortcut.register('Ctrl+Shift+O', () => {
    toggleInteractive();
    updateTrayMenu();
  });

  // IPC handlers
  ipcMain.on('set-interactive', (_event, value: boolean) => {
    if (value !== isInteractive) {
      toggleInteractive();
      updateTrayMenu();
    }
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
