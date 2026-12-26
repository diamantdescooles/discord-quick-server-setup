require('dotenv').config();
const { Client, GatewayIntentBits, PermissionFlagsBits: P, ChannelType, SlashCommandBuilder, Events, MessageFlags } = require('discord.js');
const templates = require('./templates');
if (!process.env.DISCORD_TOKEN) throw new Error('Set DISCORD_TOKEN in .env');
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });
const busy = new Set();
const { installModeration, readOnly } = require('./moderation');
installModeration(client);
const command = new SlashCommandBuilder().setName('setup').setDescription('Preview or create a server template').setDefaultMemberPermissions(P.Administrator)
.addStringOption(o => o.setName('template').setDescription('Server layout').setRequired(true).addChoices(...Object.keys(templates).map(name => ({name,value:name}))))
.addBooleanOption(o => o.setName('apply').setDescription('Create channels (default: preview only)'));
client.once(Events.ClientReady, async c => {
 console.log(`Logged in as ${c.user.tag}`);
 try {
  const commands = process.env.GUILD_ID ? (await c.guilds.fetch(process.env.GUILD_ID)).commands : c.application.commands;
  const existing = (await commands.fetch()).find(x => x.name === 'setup');
  if (existing) await commands.edit(existing.id, command.toJSON()); else await commands.create(command.toJSON());
  console.log('Registered /setup');
 } catch(e) { console.error('Registration failed:', e.message, 'Check GUILD_ID and ensure this application is installed in that server.'); }
});
client.on(Events.InteractionCreate, async i => {
 if (!i.isChatInputCommand() || i.commandName !== 'setup') return;
 if (!i.inGuild() || !i.memberPermissions?.has(P.Administrator)) return i.reply({content:'Server administrators only.',flags:MessageFlags.Ephemeral});
 if (busy.has(i.guildId)) return i.reply({content:'A setup is already running.',flags:MessageFlags.Ephemeral});
 busy.add(i.guildId);
 try {
 await i.deferReply({flags:MessageFlags.Ephemeral});
 const guild = i.guild;
 const template = templates[i.options.getString('template',true)];
 const apply = i.options.getBoolean('apply') === true;
 const channels = await guild.channels.fetch();
 const lines = [];
 let created = 0;
 if (apply && !(await guild.members.fetchMe()).permissions.has(P.ManageChannels)) throw new Error('Bot needs Manage Channels permission.');
 for (const [name,names] of Object.entries(template)) {
  let category = channels.find(c => c?.type === ChannelType.GuildCategory && c.name === name);
  lines.push(`${category ? 'Existing' : 'New'} category: ${name}`);
  if (!category && apply) { category = await guild.channels.create({name,type:ChannelType.GuildCategory,reason:'QuickSetup template'}); created++; }
  for (const child of names) {
   const type = name === 'Voice' ? ChannelType.GuildVoice : ChannelType.GuildText;
   const existing = category && channels.find(c => c?.parentId === category.id && c.name === child && c.type === type);
   const restricted = type === ChannelType.GuildText && readOnly.has(child);
   lines.push(`  ${existing ? 'Existing (unchanged)' : 'New'}: ${child}${!existing && restricted ? ' (read-only for @everyone)' : ''}`);
   if (!existing && apply) { const options = {name:child,type,parent:category.id,reason:'QuickSetup template'};
    if (restricted) {
     if (!(await guild.members.fetchMe()).permissions.has(P.ManageRoles)) throw new Error('Bot needs Manage Roles for channel overwrites.');
     const overwrites = category.permissionOverwrites.cache.map(o => ({id:o.id,type:o.type,allow:o.allow.bitfield,deny:o.deny.bitfield}));
     let everyone = overwrites.find(o => o.id === guild.id);
     if (!everyone) { everyone = {id:guild.id,type:0,allow:0n,deny:0n}; overwrites.push(everyone); }
     const mask = P.SendMessages | P.SendMessagesInThreads | P.CreatePublicThreads | P.CreatePrivateThreads;
     everyone.allow &= ~mask; everyone.deny |= mask;
     options.permissionOverwrites = overwrites;
    }
    await guild.channels.create(options); created++; }
  }
 }
 await i.editReply({content: `${apply ? `Created ${created} categories/channels.` : 'Preview only. Set apply:true to create missing channels.'}\n\n${lines.join('\n')}`,allowedMentions:{parse:[]}});
 } catch(e) { console.error(e); if(i.deferred) await i.editReply('Setup stopped. Some channels may already have been created. Check bot permissions and rerun.'); }
 finally { busy.delete(i.guildId); }
});
client.login(process.env.DISCORD_TOKEN).catch(e => {console.error('Login failed:',e.message);process.exitCode=1;});
