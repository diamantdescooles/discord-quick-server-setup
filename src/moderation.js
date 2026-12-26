
const { Events, PermissionFlagsBits: P, ChannelType } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

const file = path.join(__dirname, '..', 'lock-state.json');

const fields = [
    'SendMessages',
    'SendMessagesInThreads',
    'CreatePublicThreads',
    'CreatePrivateThreads'
];

function load() {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {
        if (e.code === 'ENOENT') return {};
        throw e;
    }
}

function save(state) {
    fs.writeFileSync(
        file + '.tmp',
        JSON.stringify(state, null, 2),
        { mode: 0o600 }
    );
    fs.renameSync(file + '.tmp', file);
}

function installModeration(client) {
    let busy = false;

    client.on(Events.MessageCreate, async m => {
        if (!m.inGuild() || m.author.bot || !m.content.startsWith(',')) return;

        const [cmd, arg, ...rest] = m.content.trim().split(/\s+/);
        const command = cmd.toLowerCase();

        if (![',lock', ',unlock', ',help'].includes(command)) return;

        const reply = content => m.reply({
            content,
            allowedMentions: {
                parse: [],
                repliedUser: false
            }
        });

        if (command === ',help') {
            return reply(
                '`/setup` previews layouts.\n' +
                '`,lock [#channel]` locks a channel.\n' +
                '`,unlock [#channel]` unlocks a channel.'
            );
        }

        if (rest.length || (arg && !/^<#\d+>$/.test(arg))) {
            return reply('Use ,lock or ,unlock with an optional channel mention.');
        }

        if (busy) {
            return reply('Another moderation operation is running. Try again.');
        }

        busy = true;

        try {
            const channel = arg
                ? await m.guild.channels.fetch(arg.slice(2, -1))
                : m.channel;

            if (!channel || channel.type !== ChannelType.GuildText) {
                return await reply('Choose a server text channel.');
            }

            if (!channel.permissionsFor(m.member)?.has([
                P.ManageChannels,
                P.ViewChannel
            ])) {
                return await reply(
                    'You need Manage Channels and View Channel in the target channel.'
                );
            }

            const me = await m.guild.members.fetchMe();

            if (!channel.permissionsFor(me)?.has([
                P.ManageRoles,
                P.ViewChannel
            ])) {
                return await reply(
                    'Bot needs Manage Roles and View Channel in the target channel.'
                );
            }

            const state = load();
            const key = `${m.guild.id}:${channel.id}`;
            const current = channel.permissionOverwrites.cache.get(m.guild.id);

            if (command === ',lock') {
                if (state[key]) {
                    return await reply('A lock record already exists. Unlock first.');
                }

                const previous = Object.fromEntries(
                    fields.map(f => [
                        f,
                        current?.allow.has(P[f])
                            ? true
                            : current?.deny.has(P[f])
                                ? false
                                : null
                    ])
                );

                state[key] = previous;
                save(state);

                await channel.permissionOverwrites.edit(
                    m.guild.id,
                    Object.fromEntries(fields.map(f => [f, false])),
                    { reason: `QuickSetup lock by ${m.author.id}` }
                );

                await m.react('🔒').catch(() => {});

            } else {
                if (!state[key]) {
                    return await reply('No saved lock for this channel. Nothing changed.');
                }

                if (fields.some(f => !current?.deny.has(P[f]))) {
                    return await reply(
                        'Permissions changed since lock (or lock failed). Review manually; saved record retained.'
                    );
                }

                await channel.permissionOverwrites.edit(
                    m.guild.id,
                    state[key],
                    { reason: `QuickSetup unlock by ${m.author.id}` }
                );

                delete state[key];
                save(state);

                await m.react('🔓').catch(() => {});.
            }

        } catch (e) {
            console.error('Moderation failed:', e.message);

            await reply(
                'Operation failed. Check bot permissions and saved lock state.'
            ).catch(() => {});

        } finally {
            busy = false;
        }
    });
}

module.exports = { installModeration };
