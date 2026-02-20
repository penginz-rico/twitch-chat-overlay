# Twitch Chat Overlay

A transparent, always-on-top overlay that displays Twitch chat over your games. Click-through by default so it never interferes with gameplay.

## Features

- **Transparent overlay** — sits on the right side of your screen showing live Twitch chat
- **Click-through** — mouse clicks pass through to your game by default
- **Global hotkey** (`Ctrl+Shift+Q`) — toggles interactive mode to add/remove channels, scroll chat, and adjust settings
- **Multi-channel** — monitor multiple channels at once with filter tabs and channel badges
- **Clickable links** — URLs in chat are clickable when in interactive mode, opening in your default browser
- **Customizable** — adjustable background opacity (0–100%), font size, scrollback history, and more
- **Auto-reply** — keyword-triggered auto-replies per channel with anti-spam protection and test preview
- **Channel live alerts** — see a highlighted notification when a monitored channel goes live
- **Follow alerts** — get notified when someone follows (polls every 60s; requires mod/broadcaster auth)
- **First-time chatter badge** — NEW badge highlights first-time chatters in a channel
- **Channel point redemptions** — redemption messages are marked with a ⭐ icon and yellow left-border
- **Per-channel color coding** — each channel gets an auto-assigned color (or pick your own) for badges and tabs
- **Mod actions** — 🛡 button on each message for timeout (60s/10m/1h) and ban (toggle in Settings)
- **Discord whisper invite** — click a username to whisper a Discord invite link (with confirmation dialog and clipboard fallback)
- **Discord invite log** — successful whispers and clipboard copies appear as local-only events in chat
- **System tray** — runs in the background with tray controls
- **Persistent chat** — messages survive app restarts if they're within the History retention window
- **Auto-scrolling** — chat scrolls automatically, pauses when you scroll up
- **Co-stream dedup** — duplicate messages from the same user across co-streaming channels are merged into a single line with both channel badges
- **Event channel badges** — raids always show which channel they occurred on; other events show channel badges in multi-channel view
- **F12 DevTools** — press F12 to open a detached DevTools window for troubleshooting
- **Version display** — current version shown in the stats bar (sourced from package.json via semantic versioning)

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
2. **Press `Ctrl+Shift+Q`** — enters interactive mode (purple border appears)
3. **Add a channel** — type a Twitch channel name (e.g. `bearded_odin`) and click +
4. **Press `Ctrl+Shift+Q` again** — locks the overlay back to click-through mode
5. **Chat messages** appear with colored usernames over your game

### Interactive Mode Controls
- **Channel tabs** — click to filter chat to a single channel, or "All" to see everything
- **x button** — remove a channel
- **Settings gear** — adjust background opacity, font size, auto-hide timeout, highlight keywords, scrollback history, credentials, auto-reply rules, and hotkey
- **Lock icon** — return to click-through mode
- **Click links** — URLs in chat messages are clickable and open in your default browser
- **Click usernames** — shows a confirmation prompt, then whispers a Discord invite (or copies to clipboard). A local-only chat event logs the result
- **Scroll up** — pause auto-scroll to read chat history; click "New messages" to resume

### System Tray
Right-click the purple tray icon for:
- Toggle interactive/click-through mode
- Show/Hide the overlay
- Quit

## Setting Up Twitch API Access

Some features (auto-reply, live alerts, whispers) require Twitch API credentials. The app has a built-in OAuth flow — no third-party sites needed.

### Step 1: Create a Twitch Application
1. Go to the [Twitch Developer Console](https://dev.twitch.tv/console/apps)
2. Click **Register Your Application**
   - **Name**: anything (e.g. "Chat Overlay")
   - **OAuth Redirect URL**: `http://localhost/oauth/callback`
   - **Category**: Chat Bot
3. Click **Create**, then click **Manage** on your new app
4. Copy the **Client ID**

### Step 2: Authorize in the Overlay
1. Open the overlay settings (gear icon)
2. Expand the **Credentials** section
3. Paste your **Client ID** into the Client ID field
4. Click **Authorize with Twitch** — a Twitch login window will open
5. Log in with your Twitch account and approve the permissions
6. The window closes automatically and you'll see "Authorized"

The app requests these scopes: `chat:read`, `chat:edit`, `user:manage:whispers`, `moderator:manage:banned_users`, `moderator:read:followers`

### Discord Invite

You can choose between two modes in Settings > Credentials > Discord Mode:

#### Static Link
1. Create an invite link for your Discord server
2. Select **Static Link** mode
3. Paste the invite URL

#### Bot (Single-Use Invites)
Generates a unique one-time-use invite for each user, expiring after 30 minutes.

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Click **New Application**, give it a name, then go to **Bot** and click **Reset Token** to copy the bot token
3. Under **OAuth2 > URL Generator**, select the `bot` scope and the **Create Instant Invite** permission
4. Use the generated URL to add the bot to your server
5. In your Discord server, right-click the text channel you want invites to point to and click **Copy Channel ID** (enable Developer Mode in Discord settings if you don't see this)
6. In the overlay settings, select **Bot (Single-Use)** mode, paste the bot token and channel ID

## Auto-Reply

Configure keyword-triggered auto-replies per channel:

1. Open Settings > Auto-Reply
2. Select a channel, enter a keyword and reply message
3. Use `{username}` in the reply template to mention the original poster
   - Example: keyword `hey Rico`, reply `hey {username}! Hope you're having a great day!`
   - When someone says "hey Rico", the bot replies "hey @TheirName! Hope you're having a great day!"

### Anti-Spam Protection
- Maximum 3 replies per minute
- 5-minute cooldown per user (won't reply to the same person twice within 5 minutes)
- 5-second global cooldown between any replies
- Never replies to itself

## Building

```bash
npm run package
```

The packaged app will be in `release/win-unpacked/`.

To create a desktop shortcut after building:
```powershell
powershell -ExecutionPolicy Bypass -File create-shortcut.ps1
```

## Settings

| Setting | Range | Description |
|---|---|---|
| Opacity | 0–100% | Controls background transparency of the chat area, message bubbles, events, and stats bar. 100% = solid, 0% = fully transparent. Text and emotes remain fully visible. |
| Font Size | 10–24px | Chat message text size |
| Timestamps | On/Off | Show message timestamps |
| Auto-hide | 0–300s | Fade out the overlay after no messages for this long (0 = disabled) |
| History | 5–120min | How far back to retain chat messages for scrollback (default: 60min). Messages persist across restarts within this window. |
| Highlights | Comma-separated | Keywords to highlight in chat (golden border + background) |
| Lock Key | Key combo | Global shortcut to toggle click-through mode (default: `Ctrl+Shift+Q`) |
| Client ID | String | Twitch application Client ID (from dev.twitch.tv) |
| Authorize | Button | Logs in via Twitch to grant chat and whisper permissions |
| Discord Mode | Static / Bot | Choose between a static invite link or bot-generated single-use invites |
| Invite Link | URL | Discord invite link (static mode) |
| Bot Token | String | Discord bot token (bot mode) |
| Channel ID | String | Discord channel ID for invite generation (bot mode) |
| Auto-Reply | Per-channel rules | Keyword-triggered auto-replies with `{username}` placeholder. Click ▶ on a rule to preview the reply. |
| Channel Colors | Color picker | Auto-assigned color per channel for badges and tabs; override with the color picker in Settings |
| Mod Actions | On/Off | Show a 🛡 button on messages in channels where you are a mod or broadcaster. Timeout (60s/10m/1h) or ban the user. Requires re-authorization. |
| Follow Alerts | On/Off | Show a 💜 alert when someone follows. Polls every 60s. Requires re-authorization. |

## Versioning

This project uses [semantic versioning](https://semver.org/) (`Major.Minor.Patch`):

- **Patch** (1.1.**1**) — bug fixes
- **Minor** (1.**2**.0) — new features
- **Major** (**2**.0.0) — breaking changes or major overhauls

The version is defined in `package.json` and displayed in the stats bar at the bottom of the overlay. When making changes, bump the version in `package.json` and run `npm run package`.

## Tech Stack

- Electron
- React + TypeScript
- Vite
- tmi.js (Twitch IRC)
- Twitch Helix API (live status)

## License

This project is licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) — free to use, share, and modify for non-commercial purposes.
