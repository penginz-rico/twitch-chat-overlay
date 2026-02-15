# Twitch Chat Overlay

A transparent, always-on-top overlay that displays Twitch chat over your games. Click-through by default so it never interferes with gameplay.

## Features

- **Transparent overlay** — sits on the right side of your screen showing live Twitch chat
- **Click-through** — mouse clicks pass through to your game by default
- **Global hotkey** (`Ctrl+Shift+O`) — toggles interactive mode to add/remove channels, scroll chat, and adjust settings
- **Multi-channel** — monitor multiple channels at once with filter tabs and channel badges
- **No login required** — connects anonymously to Twitch IRC (read-only)
- **Customizable** — adjustable overlay opacity and font size
- **System tray** — runs in the background with tray controls
- **Auto-scrolling** — chat scrolls automatically, pauses when you scroll up

## Quick Start

### From Desktop Shortcut
Double-click the **Twitch Chat Overlay** shortcut on your desktop.

### From Source
```bash
npm install
npm run dev
```

## Usage

1. **Launch the app** — the overlay appears on the right side of your screen (invisible until you add channels)
2. **Press `Ctrl+Shift+O`** — enters interactive mode (purple border appears)
3. **Add a channel** — type a Twitch channel name (e.g. `bearded_odin`) and click +
4. **Press `Ctrl+Shift+O` again** — locks the overlay back to click-through mode
5. **Chat messages** appear with colored usernames over your game

### Interactive Mode Controls
- **Channel tabs** — click to filter chat to a single channel, or "All" to see everything
- **x button** — remove a channel
- **Settings gear** — adjust overlay opacity and font size
- **Lock icon** — return to click-through mode

### System Tray
Right-click the purple tray icon for:
- Toggle interactive/click-through mode
- Show/Hide the overlay
- Quit

## Building

```bash
npm run package
```

The packaged app will be in `release/win-unpacked/`.

To create a desktop shortcut after building:
```powershell
powershell -ExecutionPolicy Bypass -File create-shortcut.ps1
```

## Tech Stack

- Electron
- React + TypeScript
- Vite
- tmi.js (Twitch IRC)
