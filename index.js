const { Client, GatewayIntentBits, PermissionFlagsBits, AuditLogEvent, ChannelType, GuildVerificationLevel } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
  ]
});

const DEFAULT_PREFIX = '!';
const serverPrefixes = new Map();
const snipeData = new Map();
const antiNukeData = new Map();
const antiRaidData = new Map();
const welcomeSettings = new Map();
const goodbyeSettings = new Map();
const warnData = new Map();
const userMessageTracker = new Map();
const automodSettings = new Map();

const NUKE_THRESHOLD = 3;
const RAID_THRESHOLD = 5;
const TIME_WINDOW = 10000;
const SPAM_THRESHOLD = 5;
const SPAM_TIME_WINDOW = 3000;

function getPrefix(guildId) {
  return serverPrefixes.get(guildId) || DEFAULT_PREFIX;
}

function getAutomodSettings(guildId) {
  if (!automodSettings.has(guildId)) {
    automodSettings.set(guildId, {
      antiSpam: true,
      antiInvite: true,
      antiMassMention: true,
      massMentionLimit: 5
    });
  }
  return automodSettings.get(guildId);
}

client.once('ready', () => {
  console.log(`✅ Bot logged in as ${client.user.tag}`);
  console.log(`🔐 e12 security is now protecting your servers!`);
  client.user.setActivity('Protecting servers 🛡️', { type: 'WATCHING' });
});

client.on('messageDelete', (message) => {
  if (message.author && !message.author.bot && message.guild) {
    snipeData.set(message.channel.id, {
      content: message.content || 'No content',
      author: message.author.tag,
      authorId: message.author.id,
      timestamp: Date.now(),
      attachments: message.attachments.map(a => a.url)
    });
  }
});

client.on('guildMemberAdd', async (member) => {
  const guildId = member.guild.id;
  const now = Date.now();

  if (!antiRaidData.has(guildId)) {
    antiRaidData.set(guildId, []);
  }

  const guildJoins = antiRaidData.get(guildId);
  guildJoins.push({ userId: member.id, timestamp: now });

  const recentJoins = guildJoins.filter(join => now - join.timestamp < TIME_WINDOW);
  antiRaidData.set(guildId, recentJoins);

  if (recentJoins.length >= RAID_THRESHOLD) {
    const systemChannel = member.guild.systemChannel;
    if (systemChannel) {
      systemChannel.send(`🚨 **ANTI-RAID ALERT** 🚨\n${recentJoins.length} users joined in the last ${TIME_WINDOW / 1000} seconds!\nThis may be a raid. Consider enabling verification or locking down the server.`);
    }
    console.log(`⚠️ ANTI-RAID: ${recentJoins.length} users joined rapidly in ${member.guild.name}`);
  }

  const welcomeConfig = welcomeSettings.get(guildId);
  if (welcomeConfig && welcomeConfig.enabled && welcomeConfig.channelId) {
    const channel = member.guild.channels.cache.get(welcomeConfig.channelId);
    if (channel) {
      const message = welcomeConfig.message
        .replace('{user}', `<@${member.id}>`)
        .replace('{username}', member.user.username)
        .replace('{server}', member.guild.name);
      channel.send(message).catch(console.error);
    }
  }
});

client.on('guildMemberRemove', async (member) => {
  const guildId = member.guild.id;
  const goodbyeConfig = goodbyeSettings.get(guildId);
  
  if (goodbyeConfig && goodbyeConfig.enabled && goodbyeConfig.channelId) {
    const channel = member.guild.channels.cache.get(goodbyeConfig.channelId);
    if (channel) {
      const message = goodbyeConfig.message
        .replace('{user}', member.user.tag)
        .replace('{username}', member.user.username)
        .replace('{server}', member.guild.name);
      channel.send(message).catch(console.error);
    }
  }
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.guild) return;

  const guildId = message.guild.id;
  const automod = getAutomodSettings(guildId);

  if (!userMessageTracker.has(guildId)) {
    userMessageTracker.set(guildId, new Map());
  }
  const guildTracker = userMessageTracker.get(guildId);

  if (!guildTracker.has(message.author.id)) {
    guildTracker.set(message.author.id, []);
  }
  const userMessages = guildTracker.get(message.author.id);
  userMessages.push(Date.now());

  const recentMessages = userMessages.filter(time => Date.now() - time < SPAM_TIME_WINDOW);
  guildTracker.set(message.author.id, recentMessages);

  if (automod.antiSpam && recentMessages.length >= SPAM_THRESHOLD) {
    if (message.member.permissions.has(PermissionFlagsBits.ManageMessages)) return;
    
    try {
      await message.delete();
      const warning = await message.channel.send(`⚠️ ${message.author}, please slow down! Anti-spam protection activated.`);
      setTimeout(() => warning.delete().catch(() => {}), 5000);
      
      try {
        await message.member.timeout(30000, 'Auto-moderation: Spam detected');
      } catch (err) {
        console.error('Failed to timeout user:', err);
      }
    } catch (err) {
      console.error('Failed to delete spam message:', err);
    }
    return;
  }

  if (automod.antiInvite && !message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
    const inviteRegex = /(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\/[a-zA-Z0-9]+/gi;
    if (inviteRegex.test(message.content)) {
      try {
        await message.delete();
        const warning = await message.channel.send(`🚫 ${message.author}, Discord invite links are not allowed!`);
        setTimeout(() => warning.delete().catch(() => {}), 5000);
      } catch (err) {
        console.error('Failed to delete invite:', err);
      }
      return;
    }
  }

  if (automod.antiMassMention) {
    const mentions = message.mentions.users.size + message.mentions.roles.size;
    if (mentions >= automod.massMentionLimit && !message.member.permissions.has(PermissionFlagsBits.MentionEveryone)) {
      try {
        await message.delete();
        const warning = await message.channel.send(`🚫 ${message.author}, mass mentioning is not allowed!`);
        setTimeout(() => warning.delete().catch(() => {}), 5000);
        
        try {
          await message.member.timeout(60000, 'Auto-moderation: Mass mention detected');
        } catch (err) {
          console.error('Failed to timeout user:', err);
        }
      } catch (err) {
        console.error('Failed to delete mass mention:', err);
      }
      return;
    }
  }

  const prefix = getPrefix(message.guild.id);
  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  if (command === 'kick') {
    if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
      return message.reply('❌ You need Kick Members permission to use this command.');
    }

    const user = message.mentions.users.first();
    if (!user) {
      return message.reply(`❌ Please mention a user to kick. Usage: \`${prefix}kick @user [reason]\``);
    }

    const member = message.guild.members.cache.get(user.id);
    if (!member) {
      return message.reply('❌ User not found in this server.');
    }

    if (!member.kickable) {
      return message.reply('❌ I cannot kick this user. They may have a higher role than me.');
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      await member.kick(reason);
      message.reply(`✅ Successfully kicked **${user.tag}** | Reason: ${reason}`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to kick the user. Make sure I have the required permissions.');
    }
  }

  if (command === 'warn') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
      return message.reply('❌ You need Moderate Members permission to use this command.');
    }

    const user = message.mentions.users.first();
    if (!user) {
      return message.reply(`❌ Please mention a user to warn. Usage: \`${prefix}warn @user <reason>\``);
    }

    const reason = args.slice(1).join(' ');
    if (!reason) {
      return message.reply('❌ Please provide a reason for the warning.');
    }

    if (!warnData.has(guildId)) {
      warnData.set(guildId, new Map());
    }
    const guildWarns = warnData.get(guildId);

    if (!guildWarns.has(user.id)) {
      guildWarns.set(user.id, []);
    }

    const userWarns = guildWarns.get(user.id);
    userWarns.push({
      reason,
      moderator: message.author.tag,
      timestamp: Date.now()
    });

    const warnCount = userWarns.length;
    message.reply(`⚠️ **${user.tag}** has been warned (${warnCount} total warnings)\nReason: ${reason}`);

    try {
      await user.send(`⚠️ You have been warned in **${message.guild.name}**\nReason: ${reason}\nTotal warnings: ${warnCount}`);
    } catch (err) {
      message.channel.send('⚠️ Could not DM the user about their warning.');
    }

    if (warnCount >= 3) {
      const member = message.guild.members.cache.get(user.id);
      if (member && member.kickable) {
        try {
          await member.kick(`Auto-kick: Reached ${warnCount} warnings`);
          message.channel.send(`🔨 **${user.tag}** has been automatically kicked for reaching ${warnCount} warnings.`);
        } catch (err) {
          console.error('Failed to auto-kick:', err);
        }
      }
    }
  }

  if (command === 'warnings') {
    const user = message.mentions.users.first() || message.author;
    
    if (!warnData.has(guildId) || !warnData.get(guildId).has(user.id)) {
      return message.reply(`✅ **${user.tag}** has no warnings.`);
    }

    const userWarns = warnData.get(guildId).get(user.id);
    const embed = {
      color: 0xffa500,
      title: `⚠️ Warnings for ${user.tag}`,
      description: userWarns.map((w, i) => `**${i + 1}.** ${w.reason}\n*By ${w.moderator} - <t:${Math.floor(w.timestamp / 1000)}:R>*`).join('\n\n'),
      footer: { text: `Total: ${userWarns.length} warnings` }
    };

    message.reply({ embeds: [embed] });
  }

  if (command === 'clearwarnings') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to clear warnings.');
    }

    const user = message.mentions.users.first();
    if (!user) {
      return message.reply(`❌ Please mention a user. Usage: \`${prefix}clearwarnings @user\``);
    }

    if (warnData.has(guildId) && warnData.get(guildId).has(user.id)) {
      warnData.get(guildId).delete(user.id);
      message.reply(`✅ Cleared all warnings for **${user.tag}**.`);
    } else {
      message.reply(`✅ **${user.tag}** has no warnings to clear.`);
    }
  }

  if (command === 'purge' || command === 'clear') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return message.reply('❌ You need Manage Messages permission to use this command.');
    }

    const amount = parseInt(args[0]);
    if (isNaN(amount) || amount < 1 || amount > 100) {
      return message.reply(`❌ Please provide a number between 1 and 100. Usage: \`${prefix}purge <amount>\``);
    }

    try {
      const deleted = await message.channel.bulkDelete(amount + 1, true);
      const reply = await message.channel.send(`✅ Deleted ${deleted.size - 1} messages.`);
      setTimeout(() => reply.delete().catch(() => {}), 5000);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to delete messages. Note: I can only delete messages younger than 14 days.');
    }
  }

  if (command === 'slowmode') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return message.reply('❌ You need Manage Channels permission to use this command.');
    }

    const seconds = parseInt(args[0]);
    if (isNaN(seconds) || seconds < 0 || seconds > 21600) {
      return message.reply(`❌ Please provide a number between 0 and 21600 seconds. Usage: \`${prefix}slowmode <seconds>\``);
    }

    try {
      await message.channel.setRateLimitPerUser(seconds);
      if (seconds === 0) {
        message.reply('✅ Slowmode disabled for this channel.');
      } else {
        message.reply(`✅ Slowmode set to ${seconds} seconds for this channel.`);
      }
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to set slowmode.');
    }
  }

  if (command === 'lock') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return message.reply('❌ You need Manage Channels permission to use this command.');
    }

    const channel = message.mentions.channels.first() || message.channel;

    try {
      await channel.permissionOverwrites.edit(message.guild.id, {
        SendMessages: false,
      });
      message.reply(`🔒 ${channel} has been locked.`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to lock the channel.');
    }
  }

  if (command === 'unlock') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return message.reply('❌ You need Manage Channels permission to use this command.');
    }

    const channel = message.mentions.channels.first() || message.channel;

    try {
      await channel.permissionOverwrites.edit(message.guild.id, {
        SendMessages: null,
      });
      message.reply(`🔓 ${channel} has been unlocked.`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to unlock the channel.');
    }
  }

  if (command === 'nickname' || command === 'nick') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageNicknames)) {
      return message.reply('❌ You need Manage Nicknames permission to use this command.');
    }

    const member = message.mentions.members.first();
    if (!member) {
      return message.reply(`❌ Please mention a user. Usage: \`${prefix}nickname @user <nickname>\``);
    }

    const nickname = args.slice(1).join(' ');

    try {
      await member.setNickname(nickname || null);
      if (nickname) {
        message.reply(`✅ Changed nickname for **${member.user.tag}** to **${nickname}**.`);
      } else {
        message.reply(`✅ Removed nickname for **${member.user.tag}**.`);
      }
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to change nickname. The user may have a higher role than me.');
    }
  }

  if (command === 'automod') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to configure auto-moderation.');
    }

    const setting = args[0]?.toLowerCase();
    const value = args[1]?.toLowerCase();

    if (!setting) {
      const currentSettings = getAutomodSettings(guildId);
      const embed = {
        color: 0x00ff00,
        title: '🤖 Auto-Moderation Settings',
        fields: [
          { name: 'Anti-Spam', value: currentSettings.antiSpam ? '✅ Enabled' : '❌ Disabled', inline: true },
          { name: 'Anti-Invite', value: currentSettings.antiInvite ? '✅ Enabled' : '❌ Disabled', inline: true },
          { name: 'Anti-Mass Mention', value: currentSettings.antiMassMention ? '✅ Enabled' : '❌ Disabled', inline: true },
          { name: 'Mass Mention Limit', value: `${currentSettings.massMentionLimit} mentions`, inline: true },
        ],
        footer: { text: `Usage: ${prefix}automod <spam|invite|mention> <on|off>` }
      };
      return message.reply({ embeds: [embed] });
    }

    const settings = getAutomodSettings(guildId);

    if (setting === 'spam') {
      settings.antiSpam = value === 'on';
      message.reply(`✅ Anti-spam ${value === 'on' ? 'enabled' : 'disabled'}.`);
    } else if (setting === 'invite') {
      settings.antiInvite = value === 'on';
      message.reply(`✅ Anti-invite ${value === 'on' ? 'enabled' : 'disabled'}.`);
    } else if (setting === 'mention') {
      settings.antiMassMention = value === 'on';
      message.reply(`✅ Anti-mass mention ${value === 'on' ? 'enabled' : 'disabled'}.`);
    } else {
      message.reply(`❌ Invalid setting. Options: spam, invite, mention`);
    }
  }

  if (command === 'ban') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
      return message.reply('❌ You need Ban Members permission to use this command.');
    }

    const user = message.mentions.users.first();
    if (!user) {
      return message.reply(`❌ Please mention a user to ban. Usage: \`${prefix}ban @user [reason]\``);
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      await message.guild.members.ban(user, { reason });
      message.reply(`✅ Successfully banned **${user.tag}** | Reason: ${reason}`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to ban the user. Make sure I have the required permissions.');
    }
  }

  if (command === 'timeout') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
      return message.reply('❌ You need Moderate Members permission to use this command.');
    }

    const user = message.mentions.users.first();
    const duration = parseInt(args[1]);

    if (!user || !duration) {
      return message.reply(`❌ Usage: \`${prefix}timeout @user <minutes> [reason]\``);
    }

    const member = message.guild.members.cache.get(user.id);
    if (!member) {
      return message.reply('❌ User not found in this server.');
    }

    const reason = args.slice(2).join(' ') || 'No reason provided';
    const timeoutDuration = duration * 60 * 1000;

    try {
      await member.timeout(timeoutDuration, reason);
      message.reply(`✅ **${user.tag}** has been timed out for ${duration} minutes | Reason: ${reason}`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to timeout the user. Make sure I have the required permissions.');
    }
  }

  if (command === 'deletechannel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return message.reply('❌ You need Manage Channels permission to use this command.');
    }

    const channel = message.mentions.channels.first() || message.channel;

    try {
      const channelName = channel.name;
      await channel.delete();
      if (channel.id !== message.channel.id) {
        message.reply(`✅ Successfully deleted channel **#${channelName}**`);
      }
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to delete the channel. Make sure I have the required permissions.');
    }
  }

  if (command === 'dm') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return message.reply('❌ You need Manage Messages permission to use this command.');
    }

    const user = message.mentions.users.first();
    if (!user) {
      return message.reply(`❌ Please mention a user to DM. Usage: \`${prefix}dm @user <message>\``);
    }

    const dmMessage = args.slice(1).join(' ');
    if (!dmMessage) {
      return message.reply('❌ Please provide a message to send.');
    }

    try {
      await user.send(dmMessage);
      message.reply(`✅ Successfully sent DM to **${user.tag}**`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to send DM. The user might have DMs disabled.');
    }
  }

  if (command === 'snipe') {
    const snipe = snipeData.get(message.channel.id);
    if (!snipe) {
      return message.reply('❌ No recently deleted messages to snipe in this channel.');
    }

    const timeDiff = Math.floor((Date.now() - snipe.timestamp) / 1000);
    const embed = {
      color: 0xff0000,
      author: {
        name: snipe.author,
      },
      description: snipe.content,
      footer: {
        text: `Deleted ${timeDiff} seconds ago`,
      },
      timestamp: new Date(snipe.timestamp),
    };

    if (snipe.attachments.length > 0) {
      embed.image = { url: snipe.attachments[0] };
    }

    message.reply({ embeds: [embed] });
  }

  if (command === 'clearsnipe') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return message.reply('❌ You need Manage Messages permission to use this command.');
    }

    snipeData.delete(message.channel.id);
    message.reply('✅ Cleared snipe data for this channel.');
  }

  if (command === 'setprefix') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to change the prefix.');
    }

    const newPrefix = args[0];
    if (!newPrefix) {
      return message.reply(`❌ Please provide a new prefix. Usage: \`${prefix}setprefix <new_prefix>\``);
    }

    if (newPrefix.length > 5) {
      return message.reply('❌ Prefix must be 5 characters or less.');
    }

    serverPrefixes.set(message.guild.id, newPrefix);
    message.reply(`✅ Prefix changed to \`${newPrefix}\``);
  }

  if (command === 'lockall') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to lock all channels.');
    }

    try {
      let locked = 0;
      const channels = message.guild.channels.cache.filter(c => c.type === ChannelType.GuildText);
      
      for (const [id, channel] of channels) {
        try {
          await channel.permissionOverwrites.edit(message.guild.id, {
            SendMessages: false,
          });
          locked++;
        } catch (err) {
          console.error(`Failed to lock ${channel.name}:`, err);
        }
      }

      message.reply(`🔒 Successfully locked ${locked} text channels.`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to lock channels. Make sure I have the required permissions.');
    }
  }

  if (command === 'vclimit') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return message.reply('❌ You need Manage Channels permission to set voice channel limits.');
    }

    const channel = message.mentions.channels.first();
    const limit = parseInt(args[1]);

    if (!channel) {
      return message.reply(`❌ Please mention a voice channel. Usage: \`${prefix}vclimit #channel <limit>\``);
    }

    if (channel.type !== ChannelType.GuildVoice) {
      return message.reply('❌ The mentioned channel must be a voice channel.');
    }

    if (isNaN(limit) || limit < 0 || limit > 99) {
      return message.reply('❌ Limit must be a number between 0 and 99 (0 = unlimited).');
    }

    try {
      await channel.setUserLimit(limit);
      message.reply(`✅ Set user limit for **${channel.name}** to ${limit === 0 ? 'unlimited' : limit} users.`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to set user limit. Make sure I have the required permissions.');
    }
  }

  if (command === 'setwelcome') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to set welcome messages.');
    }

    const channel = message.mentions.channels.first();
    if (!channel) {
      return message.reply(`❌ Please mention a channel. Usage: \`${prefix}setwelcome #channel <message>\`\nVariables: {user}, {username}, {server}`);
    }

    const welcomeMessage = args.slice(1).join(' ');
    if (!welcomeMessage) {
      return message.reply('❌ Please provide a welcome message.');
    }

    welcomeSettings.set(message.guild.id, {
      channelId: channel.id,
      message: welcomeMessage,
      enabled: true,
    });

    message.reply(`✅ Welcome message set for ${channel}!\nPreview: ${welcomeMessage.replace('{user}', message.author.tag).replace('{username}', message.author.username).replace('{server}', message.guild.name)}`);
  }

  if (command === 'setgoodbye') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to set goodbye messages.');
    }

    const channel = message.mentions.channels.first();
    if (!channel) {
      return message.reply(`❌ Please mention a channel. Usage: \`${prefix}setgoodbye #channel <message>\`\nVariables: {user}, {username}, {server}`);
    }

    const goodbyeMessage = args.slice(1).join(' ');
    if (!goodbyeMessage) {
      return message.reply('❌ Please provide a goodbye message.');
    }

    goodbyeSettings.set(message.guild.id, {
      channelId: channel.id,
      message: goodbyeMessage,
      enabled: true,
    });

    message.reply(`✅ Goodbye message set for ${channel}!\nPreview: ${goodbyeMessage.replace('{user}', message.author.tag).replace('{username}', message.author.username).replace('{server}', message.guild.name)}`);
  }

  if (command === 'enablewelcome') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to enable welcome messages.');
    }

    const config = welcomeSettings.get(message.guild.id);
    if (!config) {
      return message.reply(`❌ No welcome message configured. Use \`${prefix}setwelcome\` first.`);
    }

    config.enabled = true;
    welcomeSettings.set(message.guild.id, config);
    message.reply('✅ Welcome messages enabled.');
  }

  if (command === 'disablewelcome') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to disable welcome messages.');
    }

    const config = welcomeSettings.get(message.guild.id);
    if (!config) {
      return message.reply('❌ No welcome message configured.');
    }

    config.enabled = false;
    welcomeSettings.set(message.guild.id, config);
    message.reply('✅ Welcome messages disabled.');
  }

  if (command === 'enablegoodbye') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to enable goodbye messages.');
    }

    const config = goodbyeSettings.get(message.guild.id);
    if (!config) {
      return message.reply(`❌ No goodbye message configured. Use \`${prefix}setgoodbye\` first.`);
    }

    config.enabled = true;
    goodbyeSettings.set(message.guild.id, config);
    message.reply('✅ Goodbye messages enabled.');
  }

  if (command === 'disablegoodbye') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to disable goodbye messages.');
    }

    const config = goodbyeSettings.get(message.guild.id);
    if (!config) {
      return message.reply('❌ No goodbye message configured.');
    }

    config.enabled = false;
    goodbyeSettings.set(message.guild.id, config);
    message.reply('✅ Goodbye messages disabled.');
  }

  if (command === 'verification') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ You need Administrator permission to set verification level.');
    }

    const level = args[0]?.toLowerCase();
    const levels = {
      none: GuildVerificationLevel.None,
      low: GuildVerificationLevel.Low,
      medium: GuildVerificationLevel.Medium,
      high: GuildVerificationLevel.High,
      highest: GuildVerificationLevel.VeryHigh,
    };

    if (!level || !levels[level]) {
      return message.reply(`❌ Invalid verification level. Options: none, low, medium, high, highest\nUsage: \`${prefix}verification <level>\``);
    }

    try {
      await message.guild.setVerificationLevel(levels[level]);
      message.reply(`✅ Server verification level set to **${level}**.`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Failed to set verification level. Make sure I have the required permissions.');
    }
  }

  if (command === 'help') {
    const helpEmbed = {
      color: 0x0099ff,
      title: '🛡️ e12 Security Bot Commands',
      description: `Current prefix: \`${prefix}\``,
      fields: [
        {
          name: '🔨 Moderation Commands',
          value: `\`${prefix}ban @user [reason]\` - Ban a user\n\`${prefix}kick @user [reason]\` - Kick a user\n\`${prefix}timeout @user <minutes> [reason]\` - Timeout a user\n\`${prefix}warn @user <reason>\` - Warn a user\n\`${prefix}warnings [@user]\` - Check warnings\n\`${prefix}clearwarnings @user\` - Clear warnings\n\`${prefix}nickname @user <name>\` - Change nickname`,
        },
        {
          name: '🧹 Channel Management',
          value: `\`${prefix}purge <amount>\` - Delete messages (1-100)\n\`${prefix}slowmode <seconds>\` - Set slowmode (0-21600)\n\`${prefix}lock [#channel]\` - Lock a channel\n\`${prefix}unlock [#channel]\` - Unlock a channel\n\`${prefix}lockall\` - Lock all text channels\n\`${prefix}deletechannel [#channel]\` - Delete a channel`,
        },
        {
          name: '🔍 Utility Commands',
          value: `\`${prefix}snipe\` - Show last deleted message\n\`${prefix}clearsnipe\` - Clear snipe data\n\`${prefix}setprefix <prefix>\` - Change bot prefix\n\`${prefix}dm @user <message>\` - Send a DM`,
        },
        {
          name: '🤖 Auto-Moderation',
          value: `\`${prefix}automod\` - View auto-mod settings\n\`${prefix}automod spam on/off\` - Toggle anti-spam\n\`${prefix}automod invite on/off\` - Toggle anti-invite\n\`${prefix}automod mention on/off\` - Toggle anti-mass mention`,
        },
        {
          name: '🔒 Server Protection',
          value: `\`${prefix}vclimit #channel <limit>\` - Set voice channel user limit\n\`${prefix}verification <level>\` - Set server verification level`,
        },
        {
          name: '👋 Welcome/Goodbye System',
          value: `\`${prefix}setwelcome #channel <message>\`\n\`${prefix}setgoodbye #channel <message>\`\n\`${prefix}enablewelcome\` / \`${prefix}disablewelcome\`\n\`${prefix}enablegoodbye\` / \`${prefix}disablegoodbye\`\nVariables: {user}, {username}, {server}`,
        },
        {
          name: '🛡️ Automatic Security Features',
          value: '**Anti-Nuke**: Detects mass channel/role deletions\n**Anti-Raid**: Detects suspicious join patterns\n**Auto-Moderation**: Spam, invites, mass mentions',
        },
      ],
      timestamp: new Date(),
      footer: {
        text: 'e12 Security Bot | Powered by discord.js',
      },
    };

    message.reply({ embeds: [helpEmbed] });
  }
});

client.on('channelDelete', async (channel) => {
  try {
    const auditLogs = await channel.guild.fetchAuditLogs({
      type: AuditLogEvent.ChannelDelete,
      limit: 1,
    });

    const deleteLog = auditLogs.entries.first();
    if (!deleteLog) return;

    const { executor } = deleteLog;

    const guildId = channel.guild.id;
    const now = Date.now();

    if (!antiNukeData.has(guildId)) {
      antiNukeData.set(guildId, new Map());
    }

    const guildData = antiNukeData.get(guildId);

    if (!guildData.has(executor.id)) {
      guildData.set(executor.id, []);
    }

    const userDeletions = guildData.get(executor.id);
    userDeletions.push(now);

    const recentDeletions = userDeletions.filter(time => now - time < TIME_WINDOW);
    guildData.set(executor.id, recentDeletions);

    if (recentDeletions.length >= NUKE_THRESHOLD) {
      const systemChannel = channel.guild.systemChannel;
      if (systemChannel) {
        systemChannel.send(`🚨 **ANTI-NUKE ALERT** 🚨\n**${executor.tag}** deleted ${recentDeletions.length} channels in ${TIME_WINDOW / 1000} seconds!\nThis appears to be a nuke attempt. Please review their permissions immediately.`);
      }

      console.log(`⚠️ ANTI-NUKE: ${executor.tag} deleted ${recentDeletions.length} channels rapidly`);
    }
  } catch (error) {
    console.error('Error in anti-nuke detection:', error);
  }
});

client.on('roleDelete', async (role) => {
  try {
    const auditLogs = await role.guild.fetchAuditLogs({
      type: AuditLogEvent.RoleDelete,
      limit: 1,
    });

    const deleteLog = auditLogs.entries.first();
    if (!deleteLog) return;

    const { executor } = deleteLog;

    const guildId = role.guild.id;
    const now = Date.now();

    if (!antiNukeData.has(guildId)) {
      antiNukeData.set(guildId, new Map());
    }

    const guildData = antiNukeData.get(guildId);

    if (!guildData.has(executor.id)) {
      guildData.set(executor.id, []);
    }

    const userDeletions = guildData.get(executor.id);
    userDeletions.push(now);

    const recentDeletions = userDeletions.filter(time => now - time < TIME_WINDOW);
    guildData.set(executor.id, recentDeletions);

    if (recentDeletions.length >= NUKE_THRESHOLD) {
      const systemChannel = role.guild.systemChannel;
      if (systemChannel) {
        systemChannel.send(`🚨 **ANTI-NUKE ALERT** 🚨\n**${executor.tag}** deleted ${recentDeletions.length} roles in ${TIME_WINDOW / 1000} seconds!\nThis appears to be a nuke attempt. Please review their permissions immediately.`);
      }

      console.log(`⚠️ ANTI-NUKE: ${executor.tag} deleted ${recentDeletions.length} roles rapidly`);
    }
  } catch (error) {
    console.error('Error in anti-nuke detection:', error);
  }
});

client.on('error', error => {
  console.error('Discord client error:', error);
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('❌ ERROR: DISCORD_TOKEN environment variable is not set!');
  console.log('Please set your Discord bot token in the Secrets tab.');
  process.exit(1);
}

client.login(token).catch(error => {
  console.error('❌ Failed to login:', error);
  process.exit(1);
});
