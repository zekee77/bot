# e12 Security Discord Bot - Project Documentation

## Overview
This is a comprehensive Discord security bot named "e12 security" designed to protect Discord servers with Carl-bot style advanced moderation commands, auto-moderation systems, automated security features, and extensive server management tools.

## Project Status
**Created:** October 17, 2025
**Status:** Active Development
**Current Version:** 3.0.0 (Carl-bot Enhanced)

## Recent Changes
- **Oct 17, 2025 (v3.0 Carl-bot Enhancement):** Major Carl-bot style features added
  - Added kick command for member removal
  - Implemented comprehensive warn system with tracking and auto-kick at 3 warnings
  - Added purge/clear messages command (bulk delete 1-100 messages)
  - Implemented slowmode command (0-21600 seconds)
  - Added lock/unlock commands for individual channels
  - Created auto-moderation system: anti-spam detection (5 msgs/3s)
  - Created auto-moderation system: anti-invite links detection
  - Created auto-moderation system: anti-mass mention (5+ mentions)
  - Added nickname management command
  - Added automod configuration command to toggle features
  - Updated help command with comprehensive categorized commands

- **Oct 17, 2025 (v2.0):** Major feature expansion
  - Added snipe command to show deleted messages
  - Implemented custom prefix system per server (setprefix)
  - Added clearsnipe command to clear snipe data
  - Added lockall command to lock all text channels
  - Implemented VC limit command for voice channel user limits
  - Created welcome/goodbye message system with variables
  - Added enable/disable controls for welcome and goodbye messages
  - Implemented verification level setup command
  - Updated help command to show all new features with current prefix

- **Oct 17, 2025 (v1.0):** Initial bot creation
  - Implemented core moderation commands (ban, timeout, deletechannel, dm)
  - Added anti-nuke protection for channel/role deletions
  - Added anti-raid detection for suspicious join patterns
  - Created comprehensive README with setup instructions
  - Configured Node.js environment with discord.js

## Project Architecture

### Technology Stack
- **Runtime:** Node.js 20
- **Main Library:** discord.js (latest version)
- **Language:** JavaScript

### File Structure
```
/
├── index.js           # Main bot file with all logic
├── package.json       # Node.js dependencies
├── README.md         # User documentation and setup guide
├── replit.md         # Project documentation (this file)
└── .gitignore        # Git ignore rules
```

### Key Features Implemented

#### 1. Moderation Commands
- **Ban:** Ban users with reasons
- **Kick:** Kick users from server
- **Timeout:** Timeout users for specified durations
- **Warn:** Warn users with tracking (auto-kick at 3 warnings)
- **Warnings:** View warning history
- **Clear Warnings:** Reset user warnings
- **Nickname:** Change or reset user nicknames
- **DM:** Send DMs to users (with permission check)

#### 2. Channel Management
- **Purge:** Bulk delete 1-100 messages
- **Slowmode:** Set message rate limit (0-21600s)
- **Lock:** Lock specific channel
- **Unlock:** Unlock specific channel
- **Lockall:** Lock all text channels
- **Delete Channel:** Remove channels

#### 3. Utility Commands
- **Snipe:** Show last deleted message in channel with embed
- **Clear Snipe:** Clear snipe data for current channel
- **Set Prefix:** Customize command prefix per server
- **DM:** Send direct messages to users

#### 4. Auto-Moderation System
- **Anti-Spam Detection:**
  - Triggers: 5+ messages in 3 seconds
  - Action: Delete messages, 30s timeout
  - Exemption: Users with Manage Messages permission

- **Anti-Invite Protection:**
  - Detects: Discord invite links (discord.gg, etc.)
  - Action: Delete message immediately
  - Exemption: Users with Manage Guild permission

- **Anti-Mass Mention:**
  - Triggers: 5+ user/role mentions
  - Action: Delete message, 60s timeout
  - Exemption: Users with Mention Everyone permission

- **Configuration Command:**
  - View current settings
  - Toggle spam/invite/mention protection
  - Per-server configuration

#### 5. Server Protection
- **Lock All:** Lock all text channels in server
- **VC Limit:** Set user limits on voice channels
- **Verification:** Change server verification level (none, low, medium, high, highest)

#### 6. Welcome/Goodbye System
- Customizable welcome messages for new members
- Customizable goodbye messages for leaving members
- Enable/disable controls for each
- Variable substitution: {user}, {username}, {server}
- Per-server channel configuration

#### 7. Security Systems
- **Anti-Nuke:** Detects rapid channel/role deletions (3+ in 10 seconds)
- **Anti-Raid:** Detects suspicious join patterns (5+ joins in 10 seconds)
- **Auto-Moderation:** Real-time spam, invite, mass mention detection
- **Warning System:** Track warnings with auto-actions

#### 8. Permission System
- All commands check user permissions before execution
- Guild-only command enforcement (no DM crashes)
- Uses Discord's PermissionFlagsBits for proper validation
- Moderators exempt from auto-moderation

### Data Storage
All settings stored in memory using Maps:
- `serverPrefixes` - Custom prefixes per server
- `snipeData` - Deleted messages per channel
- `welcomeSettings` - Welcome message config per server
- `goodbyeSettings` - Goodbye message config per server
- `warnData` - Warning tracking per user per server
- `antiNukeData` - Deletion tracking for anti-nuke
- `antiRaidData` - Join tracking for anti-raid
- `userMessageTracker` - Message tracking for spam detection
- `automodSettings` - Auto-mod configuration per server

**Note:** Settings reset on bot restart (in-memory storage)

### Configuration
- **Default Prefix:** `!` (customizable per server)
- **Intents Required:** Guilds, GuildMembers, GuildMessages, MessageContent, GuildModeration
- **Environment Variables:** DISCORD_TOKEN (required)

### Auto-Moderation Thresholds
- **Spam:** 5 messages within 3000ms (3 seconds) → 30s timeout
- **Mass Mention:** 5+ mentions per message → 60s timeout
- **Invite Links:** Instant deletion on detection

## Important Notes

### Required Setup for Users
1. **Discord Developer Portal Configuration:**
   - Must enable Server Members Intent (privileged)
   - Must enable Message Content Intent (privileged)
   - These are REQUIRED for the bot to work

2. **Bot Permissions Needed:**
   - Ban Members
   - Kick Members
   - Moderate Members
   - Manage Channels
   - Manage Messages
   - Manage Nicknames
   - Manage Guild (for verification)
   - View Audit Log
   - Send Messages
   - Administrator (recommended)

### Security Thresholds
- Anti-Nuke: 3 deletions within 10,000ms (10 seconds)
- Anti-Raid: 5 joins within 10,000ms (10 seconds)
- Anti-Spam: 5 messages within 3,000ms (3 seconds)
- Mass Mention: 5+ mentions in one message

### Warning System
- Warnings are tracked per user per server
- 3 warnings = automatic kick
- Moderators can view and clear warnings
- Warning history includes reason, moderator, and timestamp

### Limitations
- All settings are stored in memory and reset on bot restart
- For persistent storage, a database would be needed
- Welcome/goodbye messages are per-server, not per-channel
- Purge command limited to messages <14 days old (Discord API)

## User Preferences
- No specific preferences documented yet

## Dependencies
- discord.js: Latest version (auto-installed)
- Node.js: v20.19.3

## Workflow
- **Name:** Discord Bot
- **Command:** `node index.js`
- **Type:** Console application

## Command List (Default Prefix: !)

### Moderation
- !ban @user [reason]
- !kick @user [reason]
- !timeout @user <minutes> [reason]
- !warn @user <reason>
- !warnings [@user]
- !clearwarnings @user
- !nickname @user <name>
- !dm @user <message>

### Channel Management
- !purge <amount>
- !slowmode <seconds>
- !lock [#channel]
- !unlock [#channel]
- !lockall
- !deletechannel [#channel]

### Utility
- !snipe
- !clearsnipe
- !setprefix <prefix>
- !help

### Auto-Moderation
- !automod
- !automod spam on/off
- !automod invite on/off
- !automod mention on/off

### Server Protection
- !vclimit #channel <limit>
- !verification <level>

### Welcome/Goodbye
- !setwelcome #channel <message>
- !setgoodbye #channel <message>
- !enablewelcome / !disablewelcome
- !enablegoodbye / !disablegoodbye

## Comparison to Carl-bot
This bot now includes Carl-bot inspired features:
- ✅ Advanced moderation (ban, kick, timeout, warn)
- ✅ Auto-moderation (spam, invites, mass mentions)
- ✅ Warning system with auto-kick
- ✅ Purge/clear messages
- ✅ Slowmode control
- ✅ Channel locking (individual and bulk)
- ✅ Welcome/goodbye system
- ✅ Custom prefix per server
- ✅ Anti-raid and anti-nuke protection
- ✅ Nickname management
- ✅ Comprehensive help command
