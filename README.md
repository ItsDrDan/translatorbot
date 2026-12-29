# Discord translator bot

Members press and hold a message → Apps → Translate, and read it in their own language. Each server owner runs the bot on their own free Cloudflare account, so nobody shares an allowance.

- **Setup guide:** https://itsdrdan.github.io/translatorbot/ (`docs/index.html`). The owner makes a Discord app, presses Deploy to Cloudflare, pastes the bot token, then presses Finish setup on the bot's own page.
- **Commands:** Translate, Post translation, `/language`, `/say`. 37 languages.
- **Settings** (`wrangler.toml`): `GAME = "kingshot"` adds war-game words. Leave `general` for any other server.
- **Secret:** `DISCORD_TOKEN`, entered in Cloudflare. Never write it in a file that goes to GitHub.
- **Privacy:** the bot gets only the message somebody picks or types into `/say`, sends it to Workers AI on the owner's account, and saves none of it. It saves only `/language` choices.

`npm test` runs the tests. Nothing is sent to Discord.

`src/translate.js` started as a copy of the translator in `ItsDrDan/kvk` (`bot/src/translate.js`). Fix a bug in one, then check the other.

`TIP` in `docs/index.html` turns on a tip link. The guide asks search engines not to list it while the bot is being tried out: remove the `robots` line to change that.
