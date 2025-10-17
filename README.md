# 🛡️ e12 Security Discord Bot

A comprehensive Discord security and moderation bot with Carl-bot style features including advanced moderation commands, auto-moderation, anti-nuke protection, anti-raid detection, and extensive server management tools.

## ✨ Features

### 🔨 Moderation Commands
- **!ban @user [reason]** - Ban a user from the server
- **!kick @user [reason]** - Kick a user from the server
- **!timeout @user <minutes> [reason]** - Timeout/mute a user for specified minutes
- **!warn @user <reason>** - Warn a user (auto-kicks at 3 warnings)
- **!warnings [@user]** - Check warnings for yourself or another user
- **!clearwarnings @user** - Clear all warnings for a user (Admin only)
- **!nickname @user <name>** - Change a user's nickname (leave empty to reset)

### 🧹 Channel Management
- **!purge <amount>** - Delete 1-100 messages (bulk delete)
- **!slowmode <seconds>** - Set slowmode (0-21600 seconds, 0 to disable)
- **!lock [#channel]** - Lock a channel (prevent sending messages)
- **!unlock [#channel]** - Unlock a channel
- **!lockall** - Lock all text channels in the server (Admin only)
- **!deletechannel [#channel]** - Delete a channel

### 🔍 Utility Commands
- **!snipe** - Show the last deleted message in the channel
- **!clearsnipe** - Clear snipe data for the current channel
- **!setprefix <prefix>** - Change the bot's command prefix (Admin only)
- **!dm @user <message>** - Send a direct message to a user (sends message directly without prefix)

### 🤖 Auto-Moderation System
The bot includes Carl-bot style auto-moderation features:

- **!automod** - View current auto-moderation settings
- **!automod spam on/off** - Toggle anti-spam detection
- **!automod invite on/off** - Toggle Discord invite link blocking
- **!automod mention on/off** - Toggle anti-mass mention protection

**Auto-Mod Features:**
- **Anti-Spam**: Detects and prevents spam (5+ messages in 3 seconds)
  - Automatically deletes spam messages
  - Times out spammers for 30 seconds
- **Anti-Invite**: Blocks Discord invite links from non-moderators
  - Automatically deletes messages with invite links
- **Anti-Mass Mention**: Prevents mass mentioning (5+ mentions)
  - Deletes messages with excessive mentions
  - Times out users for 60 seconds

### 🔒 Server Protection Commands
- **!vclimit #channel <limit>** - Set user limit for a voice channel (0 = unlimited)
- **!verification <level>** - Set server verification level (none, low, medium, high, highest)

### 👋 Welcome/Goodbye System
- **!setwelcome #channel <message>** - Set welcome message for new members
- **!setgoodbye #channel <message>** - Set goodbye message for leaving members
- **!enablewelcome** - Enable welcome messages
- **!disablewelcome** - Disable welcome messages
- **!enablegoodbye** - Enable goodbye messages
- **!disablegoodbye** - Disable goodbye messages

**Message Variables:**
- `{user}` - Mentions the user
- `{username}` - User's username
- `{server}` - Server name

**Example:** `!setwelcome #general Welcome {user} to {server}! We're glad to have you here.`

### 🛡️ Automatic Security Features
- **Anti-Nuke Protection** - Automatically detects mass channel/role deletions (3+ in 10 seconds) and alerts moderators
- **Anti-Raid Protection** - Detects suspicious join patterns (5+ users in 10 seconds) and alerts moderators
- **Auto-Moderation** - Real-time spam, invite, and mass mention detection with automatic actions
- **Warning System** - Track user warnings with auto-kick at 3 warnings
- **Permission Checking** - All commands verify proper permissions before executing

### Help Command
- **!help** - Shows all available commands (adapts to your server's prefix)

## 🚀 Setup Instructions

### Step 1: Enable Privileged Intents (REQUIRED)

Your bot needs certain privileged intents enabled to work properly:

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Select your bot application
3. Click on **Bot** in the left sidebar
4. Scroll down to **Privileged Gateway Intents**
5. **Toggle ON (make them blue):**
   - ✅ **Server Members Intent**
   - ✅ **Message Content Intent**
6. **Click "Save Changes"** at the bottom

**Important:** Both intents must be enabled AND saved for the bot to function.

### Step 2: Invite the Bot to Your Server

1. Go to the Discord Developer Portal
2. Select your application
3. Go to OAuth2 → URL Generator
4. Select scopes:
   - ☑️ `bot`
5. Select bot permissions:
   - ☑️ `Administrator` (recommended for full functionality)
   - OR select individual permissions (see Required Permissions section)
6. Copy the generated URL and open it in your browser
7. Select your server and click **Authorize**

### Step 3: Configure the Bot

Once invited, use these commands to set up:
- `!setprefix <prefix>` - Change the command prefix (default: `!`)
- `!automod` - Check auto-moderation settings
- `!setwelcome #channel <message>` - Set up welcome messages
- `!verification high` - Set verification level for raid protection

## 📋 Required Permissions

For full functionality, the bot needs these Discord permissions:
- **Administrator** (recommended) - Enables all features
- OR these individual permissions:
  - Ban Members
  - Kick Members
  - Moderate Members (Timeout)
  - Manage Channels
  - Manage Messages
  - Manage Nicknames
  - Manage Guild (for verification)
  - View Audit Log
  - Send Messages
  - Embed Links
  - Manage Roles

## 🔐 Security & Auto-Mod Details

### Anti-Nuke Protection
- Triggers: 3+ channel/role deletions within 10 seconds
- Action: Alerts system channel immediately
- Recommended: Set proper role hierarchy

### Anti-Raid Protection
- Triggers: 5+ users joining within 10 seconds
- Action: Alerts system channel
- Tip: Use `!verification high` during raids

### Auto-Spam Detection
- Triggers: 5+ messages within 3 seconds
- Actions: Deletes messages, 30-second timeout
- Exemption: Users with Manage Messages permission

### Anti-Invite Protection
- Detects: discord.gg, discord.com/invite links
- Actions: Deletes message immediately
- Exemption: Users with Manage Guild permission

### Anti-Mass Mention
- Triggers: 5+ user/role mentions in one message
- Actions: Deletes message, 60-second timeout
- Exemption: Users with Mention Everyone permission

### Warning System
- 1-2 warnings: User warned
- 3 warnings: User automatically kicked
- Track warnings with `!warnings @user`
- Clear warnings with `!clearwarnings @user`

## ⚙️ Server-Specific Settings

All settings are stored per server and persist in memory:
- Custom prefix (default: `!`)
- Auto-moderation toggles
- Welcome/goodbye messages and settings
- Warning data
- Snipe data (per channel)

**Note:** Settings are stored in memory and will reset when the bot restarts. For permanent storage, a database would be needed.

## 📝 Command Examples

```
!setprefix ?
?kick @Spammer Advertising
?ban @BadUser Repeated violations
?warn @User Stop spamming
?warnings @User
?purge 50
?slowmode 5
?lock #general
?automod spam on
?automod invite on
?nickname @User CleanNickname
?setwelcome #welcome Welcome {user} to {server}! 🎉
?verification high
```

## ⚠️ Important Notes

1. **Privileged Intents Required**: Enable Server Members and Message Content intents in Discord Developer Portal
2. **Role Hierarchy**: Bot's role must be higher than users it moderates
3. **System Channel**: Anti-nuke and anti-raid alerts require a system channel
4. **Auto-Mod**: Moderators are exempt from all auto-moderation rules
5. **Message Age**: Purge command only works on messages less than 14 days old

## 🛠️ Troubleshooting

**Bot won't start / "Disallowed Intents" error:**
- Enable Server Members Intent and Message Content Intent in Discord Developer Portal
- Make sure to click "Save Changes" after toggling

**Commands not working:**
- Check bot has required permissions
- Verify you're using the correct prefix (`!help` to check)
- Ensure bot can read/send messages in channel

**Auto-mod not working:**
- Check settings with `!automod`
- Verify bot has Manage Messages permission
- Moderators are exempt from auto-mod

**Can't kick/ban users:**
- Bot's role must be higher than target user's role
- Bot needs Kick/Ban Members permissions

## 📊 Comparison to Carl-bot

This bot includes many Carl-bot inspired features:
- ✅ Advanced moderation (ban, kick, timeout, warn)
- ✅ Auto-moderation (spam, invites, mass mentions)
- ✅ Warning system with auto-actions
- ✅ Purge/clear messages
- ✅ Slowmode control
- ✅ Channel locking
- ✅ Welcome/goodbye messages
- ✅ Custom prefix per server
- ✅ Anti-raid and anti-nuke protection
- ✅ Nickname management

## 📞 Support

For more help with Discord bots, check out:
- [Discord Developer Portal](https://discord.com/developers/applications)
- [Discord.js Documentation](https://discord.js.org/)
- Use `!help` in Discord to see all commands
