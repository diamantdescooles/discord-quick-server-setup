# Discord QuickSetup

A small self-hosted Discord bot that previews and creates reusable server layouts. Existing channels and roles are left untouched.

## Features

- Community, gaming, developer and original numbered layouts
- Preview by default; explicitly opt in to creation
- Skips matching channels in the same category
- Administrator-only setup command
- No privileged gateway intents required

## Getting started

1. Install Node.js 22.12 or newer.
2. Create an application and bot in the [Discord Developer Portal](https://discord.com/developers/applications).
3. Install the bot in your test server using the `bot` and `applications.commands` scopes. Grant Manage Channels, View Channels and Send Messages. Do not grant Administrator to the bot.
4. Run `npm install`.
5. Copy `.env.example` to `.env` and set `DISCORD_TOKEN`. Optionally set `GUILD_ID` to your test server ID. Never share your token.
6. Run `npm start`.
7. As a server administrator, run `/setup template:community` to preview. Run `/setup template:community apply:true` to create the layout.

Global command registration may take time. If registration reports Missing Access, verify the server ID and that the bot is installed in that server.

## Customize

Edit `src/templates.js` to add or change layouts. Categories named Voice contain voice channels; others contain text channels.

## Limitations

This early release creates channels only. It deliberately does not assign roles, overwrite permissions, delete channels or offer automatic rollback. A failed setup may leave partially created channels; rerunning skips matching channels. Test in a disposable server first. Existing server permissions apply to new channels.

## Contributing

Issues and pull requests are welcome. Describe the problem, reproduction steps and expected behavior. Never include bot tokens or private server data. Run `npm run check` before submitting changes.

## License

MIT. See LICENSE.
