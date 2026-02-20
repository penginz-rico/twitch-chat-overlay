import { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, globalShortcut, screen, shell } from 'electron';
import path from 'path';
import fs from 'fs';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let isInteractive = false;
let updateTrayMenu: (() => void) | null = null;

// Config file for persistent settings
interface OverlayConfig {
  hotkey: string;
  windowBounds?: { x: number; y: number; width: number; height: number };
  oauthToken?: string;
  clientId?: string;
  discordInvite?: string;
  discordBotToken?: string;
  discordChannelId?: string;
  discordInviteMode?: 'static' | 'bot';
}

const DEFAULT_HOTKEY = 'Ctrl+Shift+Q';

function getConfigPath(): string {
  return path.join(app.getPath('userData'), 'overlay-config.json');
}

function loadConfig(): OverlayConfig {
  try {
    const data = fs.readFileSync(getConfigPath(), 'utf-8');
    return { hotkey: DEFAULT_HOTKEY, ...JSON.parse(data) };
  } catch {
    return { hotkey: DEFAULT_HOTKEY };
  }
}

function saveConfig(config: OverlayConfig): void {
  try {
    fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2));
  } catch { /* ignore */ }
}

let config = loadConfig();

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

  function buildTrayMenu() {
    if (!tray) return;
    const contextMenu = Menu.buildFromTemplate([
      {
        label: isInteractive ? `Lock Overlay (${config.hotkey})` : `Unlock Overlay (${config.hotkey})`,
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

  buildTrayMenu();
  updateTrayMenu = buildTrayMenu;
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
  updateTrayMenu?.();
}

function registerHotkey(hotkey: string): boolean {
  try {
    globalShortcut.unregisterAll();
    globalShortcut.register(hotkey, () => {
      toggleInteractive();
    });
    return true;
  } catch {
    return false;
  }
}

// Debounce for saving window bounds
let boundsTimer: ReturnType<typeof setTimeout> | null = null;

function saveBoundsDebounced() {
  if (boundsTimer) clearTimeout(boundsTimer);
  boundsTimer = setTimeout(() => {
    if (!mainWindow) return;
    const bounds = mainWindow.getBounds();
    config.windowBounds = bounds;
    saveConfig(config);
  }, 500);
}

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  // Use saved bounds or default to right edge
  const bounds = config.windowBounds || {
    width: 400,
    height: screenHeight,
    x: screenWidth - 400,
    y: 0,
  };

  mainWindow = new BrowserWindow({
    ...bounds,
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

  // Save window bounds on move/resize
  mainWindow.on('move', saveBoundsDebounced);
  mainWindow.on('resize', saveBoundsDebounced);

  // Minimize to tray instead of closing
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  createTray();

  // Register global hotkey
  registerHotkey(config.hotkey);

  // IPC handlers
  ipcMain.on('set-interactive', (_event, value: boolean) => {
    if (value !== isInteractive) {
      toggleInteractive();
    }
  });

  ipcMain.handle('get-hotkey', () => config.hotkey);

  ipcMain.on('set-hotkey', (_event, newHotkey: string) => {
    const success = registerHotkey(newHotkey);
    if (success) {
      config.hotkey = newHotkey;
      saveConfig(config);
      mainWindow?.webContents.send('hotkey-changed', newHotkey);
      updateTrayMenu?.();
    }
  });

  ipcMain.handle('get-window-bounds', () => {
    return mainWindow?.getBounds();
  });

  // Open external URLs in default browser
  ipcMain.on('open-external', (_event, url: string) => {
    if (typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'))) {
      shell.openExternal(url);
    }
  });

  // Config get/set for credentials
  ipcMain.handle('get-config', () => ({
    oauthToken: config.oauthToken || '',
    clientId: config.clientId || '',
    discordInvite: config.discordInvite || '',
    discordBotToken: config.discordBotToken || '',
    discordChannelId: config.discordChannelId || '',
    discordInviteMode: config.discordInviteMode || 'static',
  }));

  ipcMain.on('set-config', (_event, updates: Partial<OverlayConfig>) => {
    if (updates.oauthToken !== undefined) config.oauthToken = updates.oauthToken;
    if (updates.clientId !== undefined) config.clientId = updates.clientId;
    if (updates.discordInvite !== undefined) config.discordInvite = updates.discordInvite;
    if (updates.discordBotToken !== undefined) config.discordBotToken = updates.discordBotToken;
    if (updates.discordChannelId !== undefined) config.discordChannelId = updates.discordChannelId;
    if (updates.discordInviteMode !== undefined) config.discordInviteMode = updates.discordInviteMode;
    saveConfig(config);
    mainWindow?.webContents.send('config-changed', updates);
  });

  // Discord bot invite generation (runs in main process to avoid CORS)
  ipcMain.handle('create-discord-invite', async (_event, botToken: string, channelId: string) => {
    try {
      const res = await fetch(`https://discord.com/api/v10/channels/${channelId}/invites`, {
        method: 'POST',
        headers: {
          Authorization: `Bot ${botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          max_uses: 1,
          max_age: 1800,
          unique: true,
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        console.error(`Discord API error ${res.status}: ${body}`);
        return null;
      }

      const data = await res.json();
      return data.code ? `https://discord.gg/${data.code}` : null;
    } catch (err) {
      console.error('Discord invite error:', err);
      return null;
    }
  });

  // Twitch OAuth flow
  ipcMain.handle('start-oauth', async (_event, clientId: string) => {
    const scopes = ['chat:read', 'chat:edit', 'user:manage:whispers', 'moderator:manage:banned_users', 'moderator:read:followers'];
    const redirectUri = 'http://localhost/oauth/callback';
    const authUrl =
      `https://id.twitch.tv/oauth2/authorize` +
      `?client_id=${encodeURIComponent(clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=token` +
      `&scope=${encodeURIComponent(scopes.join(' '))}`;

    return new Promise<string>((resolve, reject) => {
      const authWindow = new BrowserWindow({
        width: 600,
        height: 700,
        parent: mainWindow || undefined,
        modal: true,
        show: true,
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
        },
      });

      authWindow.setMenuBarVisibility(false);

      // Capture the redirect with the token in the URL fragment
      authWindow.webContents.on('will-redirect', (_e, url) => {
        if (url.startsWith(redirectUri)) {
          const hash = url.split('#')[1] || '';
          const params = new URLSearchParams(hash);
          const accessToken = params.get('access_token');
          if (accessToken) {
            config.oauthToken = accessToken;
            saveConfig(config);
            mainWindow?.webContents.send('config-changed', { oauthToken: accessToken });
            resolve(accessToken);
          } else {
            reject(new Error('No access token in redirect'));
          }
          authWindow.close();
        }
      });

      // Also handle navigation (some flows use navigation instead of redirect)
      authWindow.webContents.on('will-navigate', (_e, url) => {
        if (url.startsWith(redirectUri)) {
          const hash = url.split('#')[1] || '';
          const params = new URLSearchParams(hash);
          const accessToken = params.get('access_token');
          if (accessToken) {
            config.oauthToken = accessToken;
            saveConfig(config);
            mainWindow?.webContents.send('config-changed', { oauthToken: accessToken });
            resolve(accessToken);
          } else {
            reject(new Error('No access token in redirect'));
          }
          authWindow.close();
        }
      });

      authWindow.on('closed', () => {
        reject(new Error('Auth window closed'));
      });

      authWindow.loadURL(authUrl);
    });
  });

  // F12 to toggle DevTools for troubleshooting
  globalShortcut.register('F12', () => {
    if (mainWindow?.webContents.isDevToolsOpened()) {
      mainWindow.webContents.closeDevTools();
    } else {
      mainWindow?.webContents.openDevTools({ mode: 'detach' });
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
