# Discord QuickSetup

A small self-hosted Discord bot that previews and creates reusable server layouts. Setup leaves existing channels and roles untouched. Explicit moderation commands can change messaging overwrites.

## Features

- Community, gaming, developer and original numbered layouts
- Preview by default; explicitly opt in to creation
- Skips matching channels in the same category
- Administrator-only setup command
- Read-only defaults for new information channels
- Comma-prefix lock, unlock and help commands

## Getting started

1. Install Node.js 22.12 or newer.
2. Create an application and bot in the [Discord Developer Portal](https://discord.com/developers/applications).
3. Install the bot in your test server using the `bot` and `applications.commands` scopes. Grant Manage Channels, Manage Roles, View Channels and Send Messages. Enable Message Content Intent in the Bot settings. Do not grant Administrator to the bot.
4. Run `npm install`.
5. Copy `.env.example` to `.env` and set `DISCORD_TOKEN`. Optionally set `GUILD_ID` to your test server ID. Never share your token.
6. Run `npm start`.
7. As a server administrator, run `/setup template:community` to preview. Run `/setup template:community apply:true` to create the layout.

Global command registration may take time. If registration reports Missing Access, verify the server ID and that the bot is installed in that server.

## Moderation

Use `,lock` or `,unlock` in a text channel, optionally followed by a channel mention. `,help` lists commands. The caller needs Manage Channels in the target channel. Locks deny messaging and thread creation for @everyone; explicit role/member allows and administrators may override this. Unlock restores the saved messaging flags only. Keep the local `lock-state.json` file across restarts; never publish it. If an operation fails or permissions change externally, review the saved record and channel permissions manually.

## Customize

Edit `src/templates.js` to add or change layouts. Categories named Voice contain voice channels; others contain text channels.

## Limitations

This early release does not assign roles, delete channels or offer automatic setup rollback. Setup only configures new channels. A failed setup may leave partially created channels; rerunning skips matching channels. Test in a disposable server first. New welcome, rules, announcements and psa channels deny messaging to @everyone; explicit role/member allows and administrators may override this. Other channels inherit category permissions. No private staff channel is created.

## Contributing

Issues and pull requests are welcome. Describe the problem, reproduction steps and expected behavior. Never include bot tokens or private server data. Run `npm run check` before submitting changes.
## What's new
- Automatic read-only permissions for announcement and information channels.
- Channel locking and unlocking commands.
- 🔒 and 🔓 reaction confirmations.
- Persistent lock states across restarts.
- Moderator permission checks.
- Help command.

## License

MIT. See LICENSE.
