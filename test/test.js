// Run: node test/test.js   (a pretend Discord and a pretend translator; nothing is sent anywhere)
import { readFileSync } from 'fs';
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'ok: ' : 'FAIL: ') + m); };
const pair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
const toHex = (b) => Buffer.from(b).toString('hex'), KEY = toHex(await crypto.subtle.exportKey('raw', pair.publicKey));
const tok = (id) => Buffer.from(id).toString('base64').replace(/=/g, '') + '.abc.def';
let calls = [], app, mode = {};
globalThis.fetch = async (u, o = {}) => {
  const path = String(u).replace('https://discord.com/api/v10', ''), method = o.method || 'GET', data = o.body ? JSON.parse(o.body) : null; calls.push({ path, method, data, auth: (o.headers || {}).Authorization });
  if (path === '/applications/@me' && mode.refuse) return new Response('{}', { status: 401 });
  if (path === '/applications/@me' && method === 'PATCH') { if (mode.unreachable) return new Response('{}', { status: 400 }); Object.assign(app, data); return Response.json(app); }
  if (path === '/applications/@me') return Response.json(app);
  if (path.endsWith('/commands')) return new Response('[]', { status: mode.commands || 200 });
  return new Response('{}');
};
const A = 'https://bot.me.workers.dev';
let n = 0; const load = async () => (await import('../src/index.js?' + (++n))).default;   // discord.js keeps its memory, so each case uses its own app id
function world(id, over) {
  const kv = new Map(); calls = []; mode = {}; app = { id, name: 'My <b>Bot</b>', verify_key: KEY, interactions_endpoint_url: null };
  return Object.assign({ DISCORD_TOKEN: tok(id), GAME: 'general', AI: { run: async (m, a) => { world.asked = a; return { response: 'es\nHello friends [[0]]' }; } },
    KV: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); }, delete: async (k) => { kv.delete(k); }, kv } }, over);
}
const get = async (w, env) => (await w.fetch(new Request(A + '/'), env, {})).text();
const press = async (w, env, body, origin) => { const r = await w.fetch(new Request(A + '/finish', { method: 'POST', headers: { Origin: origin || A, 'Content-Type': 'application/x-www-form-urlencoded' }, body: body || '' }), env, {}); return { status: r.status, text: await r.text() }; };
async function send(w, env, it, bad) {
  const body = JSON.stringify(it), t = '1700000000', later = [];
  const sig = toHex(await crypto.subtle.sign({ name: 'Ed25519' }, pair.privateKey, new TextEncoder().encode(t + body)));
  const r = await w.fetch(new Request(A + '/', { method: 'POST', headers: { 'X-Signature-Ed25519': bad ? '00'.repeat(64) : sig, 'X-Signature-Timestamp': t }, body }), env, { waitUntil: (p) => later.push(p) });
  await Promise.all(later); return { status: r.status, d: r.status === 200 ? await r.json() : null };
}
let r0, w = await load(), env = world('1001'), t = await get(w, env);
ok(/Finish setup/.test(t) && !/Add it to my/.test(t), 'a new bot shows Finish setup');
ok(!t.includes(env.DISCORD_TOKEN) && t.includes('My &#60;b&#62;Bot') && !t.includes('My <b>'), 'the page never shows the token, and a bot name cannot break it');
ok((await press(w, env, '', 'https://evil.example')).status === 403 && !calls.some((c) => c.method !== 'GET'), 'the button works only from the bot’s own page');
t = (await press(w, env)).text;
ok(calls.find((c) => c.method === 'PUT').path === '/applications/1001/commands' && calls.find((c) => c.method === 'PUT').data.length === 4 && app.interactions_endpoint_url === A + '/', 'one press sends 4 commands and saves the address');
ok(/is ready/.test(t) && t.includes('client_id=1001&#38;scope=applications.commands') && !/scope=bot|permissions=/.test(t), 'then it gives a link that asks for no channel access');
ok((await get(w, env)).includes('is ready'), 'opening the page later still shows it is ready');
r0 = await w.fetch(new Request(A + '/finish'), env, {}); ok(r0.status === 302 && r0.headers.get('Location') === A + '/', 'reopening the page after the button works');
ok((await send(w, env, { type: 1 })).d.type === 1 && (await send(w, env, { type: 1 }, true)).status === 401, 'answers Discord, and refuses a fake signature');
const msg = (name, extra) => Object.assign({ type: 2, application_id: '1001', token: 'T', locale: 'en-US', guild_id: '5', channel_id: '6', member: { user: { id: '7' } }, data: { name, target_id: '9', resolved: { messages: { 9: { id: '9', content: 'Hola amigos <@123>', author: { id: '8', username: 'Ana' } } } } } }, extra);
calls = []; let r = await send(w, env, msg('Translate'));
ok(r.d.type === 5 && r.d.data.flags === 64 && calls[0].path === '/webhooks/1001/T/messages/@original' && calls[0].data.content.includes('Spanish → English') && calls[0].data.content.includes('Hello friends <@123>') && calls[0].data.allowed_mentions.parse.length === 0, 'Translate answers privately, keeps mentions and pings nobody');
ok(!/kingshot|KvK/i.test(JSON.stringify(world.asked)), 'a general server gets no game words');
env.GAME = ' Kingshot '; await send(w, env, msg('Translate')); ok(/Kingshot/.test(world.asked.messages[0].content) && /rally = group attack/.test(world.asked.messages[0].content), 'GAME = kingshot adds them'); env.GAME = 'general';
r = await send(w, env, msg('Post translation')); ok(r.d.data.components.length <= 5 && r.d.data.flags === 64, 'Post translation offers the languages');
calls = []; r = await send(w, env, { type: 3, application_id: '1001', token: 'T', data: { custom_id: 'post:fr' }, message: { embeds: r.d.data.embeds } }); ok(r.d.type === 7 && calls.some((c) => c.path === '/webhooks/1001/T' && c.method === 'POST'), 'and posts for everyone');
r = await send(w, env, { type: 2, member: { user: { id: '7' } }, data: { name: 'language', options: [{ name: 'language', value: 'ko' }] } }); ok(env.KV.kv.get('lang:7') === 'ko' && !/Kingdom/.test(r.d.data.content), '/language saves the choice');
ok([...env.KV.kv.keys()].sort().join() === 'key:1001,lang:7', 'only the language choice and the public key are stored');
env.AI.run = async () => { throw new Error('4006: you have used up your daily free allocation of neurons'); }; calls = []; await send(w, env, msg('Translate')); ok(/used up/.test(calls[0].data.content), 'says so when the day’s allowance is gone');
w = await load(); env = world('1002'); app.interactions_endpoint_url = 'https://other.example/'; t = (await press(w, env)).text;
ok(/already works somewhere else/.test(t) && !calls.some((c) => c.method !== 'GET') && app.interactions_endpoint_url === 'https://other.example/', 'a bot that works elsewhere is not taken over');
w = await load(); t = (await press(w, env, 'move=1')).text; ok(/is ready/.test(t) && app.interactions_endpoint_url === A + '/', 'unless the owner chooses to move it');
w = await load(); env = world('1003', { DISCORD_TOKEN: '' }); ok(/bot token is missing/.test(await get(w, env)), 'explains a missing token');
env = world('1004'); mode.refuse = 1; ok(/did not accept the bot token/.test(await get(w, env)), 'explains a wrong token');
env = world('1005', { KV: undefined }); ok(/storage is not connected/.test(await get(w, env)), 'explains missing storage');
w = await load(); env = world('1006'); mode.unreachable = 1; ok(/could not reach this bot/.test((await press(w, env)).text), 'explains when Discord cannot reach it yet');
w = await load(); env = world('1007'); mode.commands = 500; ok(/did not accept the commands/.test((await press(w, env)).text) && !app.interactions_endpoint_url, 'explains when the commands are refused');
env = world('1008', { DISCORD_TOKEN: ' Bot ' + tok('1008') + '\n' }); await get(w, env); ok(calls[0].auth === 'Bot ' + tok('1008'), 'a token pasted with spaces or "Bot" still works');
const guide = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'), pr = (guide.match(/<pre id="prompt"[^>]*>([\s\S]*?)<\/pre>/) || [])[1] || '';
ok(/Never ask me for it/.test(pr) && /DISCORD_TOKEN/.test(pr) && /Finish setup/.test(pr) && !/<\w/.test(pr), 'the AI prompt covers the setup and protects the token');
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
ok(!/kvk-signup|kingdom ?174|1582546811858583604/i.test(['src/index.js', 'src/discord.js', 'src/page.js', 'src/translate.js', 'wrangler.toml', 'docs/index.html'].map(read).join('')), 'nothing from Kingdom 174 is left in it');
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
