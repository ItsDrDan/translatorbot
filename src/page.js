/* The bot's own page: open the bot's web address in a browser to finish the setup, check it, and get the link that adds it to a server.
   It never shows or asks for the token. */
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
export const inviteLink = (id) => 'https://discord.com/oauth2/authorize?client_id=' + encodeURIComponent(id) + '&scope=applications.commands&integration_type=0';

const TOKEN_HOW = 'In Cloudflare, open this Worker → <b>Settings</b>. Press the pencil next to <code>DISCORD_TOKEN</code>, then <b>Rotate</b>, paste the token and press <b>Deploy</b>. If it is not listed, press <b>Add variable</b> and add a <b>Secret</b> with that name. Then reload this page.';
const PROBLEMS = {
  token: ['The bot token is missing', TOKEN_HOW],
  refused: ['Discord did not accept the bot token', 'A bot token is one long line with <b>two dots</b> in it. Only numbers is the Application ID, and long with no dots is the Public Key. It may also have been copied only in part, or replaced by a newer one. In the Discord Developer Portal open your app → <b>Bot</b> → <b>Reset Token</b> and copy the new one. ' + TOKEN_HOW],
  discord: ['Discord did not answer', 'Wait a minute, then reload this page.'],
  commands: ['Discord did not accept the commands', 'Wait a minute, then press the button again.'],
  address: ['Discord could not reach this bot', 'A new Worker can take a minute to start. Wait a minute, then press the button again.'],
  KV: ['The storage is not connected', 'In Cloudflare, open this Worker → <b>Settings</b> → <b>Bindings</b> → <b>Add</b> → <b>KV namespace</b>. Name it <code>KV</code>, pick or create a namespace, and press <b>Deploy</b>.'],
  AI: ['The translator is not connected', 'In Cloudflare, open this Worker → <b>Settings</b> → <b>Bindings</b> → <b>Add</b> → <b>Workers AI</b>. Name it <code>AI</code> and press <b>Deploy</b>.']
};

export function page({ app, problem, missing, address }) {
  const live = !!(app && app.interactions_endpoint_url === address), name = app ? esc(app.name) : 'Your translator bot';
  const row = (ok, text) => '<li class="' + (ok ? 'ok' : 'no') + '"><span aria-hidden="true">' + (ok ? '✓' : '○') + '</span> ' + text + '<span class="sr">' + (ok ? ' (done)' : ' (not done)') + '</span></li>';
  const box = (p) => '<div class="box" role="alert"><h2>' + p[0] + '</h2><p>' + p[1] + '</p></div>';
  const form = (label, move) => '<form method="post" action="/finish">' + (move ? '<input type="hidden" name="move" value="1">' : '') + '<button' + (move ? ' class="plain"' : '') + '>' + label + '</button></form>';
  let main = '';
  if (missing) main = box(PROBLEMS[missing]);
  else if (!app) main = box(PROBLEMS[problem] || PROBLEMS.discord);
  else if (!live && app.interactions_endpoint_url) main = '<div class="box" role="alert"><h2>This Discord bot already works somewhere else</h2><p>It answers at <code>' + esc(app.interactions_endpoint_url) + '</code>. Moving it here would <b>stop it there and replace its commands</b>.</p><p>If that is a different bot, make a new app in the Discord Developer Portal and use its token instead.</p></div>' + form('Move it here anyway', true);
  else main = (problem ? box(PROBLEMS[problem] || PROBLEMS.discord) : '') + (live
    ? '<p class="big">🎉 ' + name + ' is ready.</p><a class="btn" href="' + esc(inviteLink(app.id)) + '" target="_blank" rel="noopener">Add it to my Discord server</a><p class="small">You need the Manage Server permission there. The bot asks for no access to your channels.</p><h2>How to use it</h2><ul><li><b>Translate a message:</b> press and hold it (right-click on a computer) → <b>Apps</b> → <b>Translate</b>. Only you see the answer.</li><li><b>Translate for everyone:</b> the same menu → <b>Post translation</b>, then pick a language.</li><li><b><code>/language</code></b> picks the language you read.</li><li><b><code>/say</code></b> posts your message with a translation under it.</li></ul><p class="small">Commands not showing yet? Close Discord fully and open it again.</p>' + form('Run the setup again').replace('<button>', '<button class="plain">')
    : '<p>Almost done. This button gives Discord your bot’s commands and its web address.</p>' + form('Finish setup'));
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${name} · setup</title><style>
:root{color-scheme:light dark;--bg:#f4f5fb;--card:#fff;--ink:#1d2033;--soft:#565b75;--line:#dcdff0;--go:#4350d8;--ok:#12734a;--warn:#fff4dc;--warnline:#c98a12}
@media(prefers-color-scheme:dark){:root{--bg:#14162a;--card:#1e2140;--ink:#eef0ff;--soft:#b3b8d8;--line:#363b66;--go:#5865f2;--ok:#6fe0a8;--warn:#3a2f14;--warnline:#e0a93a}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 system-ui,sans-serif;padding:24px 16px}main{max-width:620px;margin:0 auto;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:24px}
h1{font-size:1.5rem;margin:0 0 12px;overflow-wrap:anywhere}h2{font-size:1.1rem;margin:20px 0 6px}ul{padding-left:20px}.checks{list-style:none;padding:0;margin:0 0 16px}.ok span:first-child{color:var(--ok);font-weight:700}.box{background:var(--warn);border-left:4px solid var(--warnline);border-radius:8px;padding:4px 16px;margin:0 0 16px}.box h2{margin-top:12px}
code{overflow-wrap:anywhere;font-size:.92em}.big{font-size:1.2rem;font-weight:700}.small{color:var(--soft);font-size:.92rem}button,.btn{display:inline-block;min-height:48px;padding:12px 22px;border:0;border-radius:10px;background:var(--go);color:#fff;font:600 1rem system-ui,sans-serif;text-decoration:none;cursor:pointer}.plain{background:none;color:var(--ink);border:1px solid var(--soft)}
button:focus-visible,.btn:focus-visible{outline:3px solid var(--ink);outline-offset:3px}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}form{margin:12px 0 0}</style></head><body><main><h1>🌐 ${name}</h1>
<ul class="checks">${row(!missing, 'Cloudflare is set up')}${row(!!app, 'The bot token works')}${row(live, 'Connected to Discord')}</ul>${main}</main></body></html>`;
}
