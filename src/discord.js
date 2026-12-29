/* Talks to Discord with the one secret the owner enters, the bot token. Discord can tell the bot its own id, name and public key,
   so nobody has to copy those by hand, and the bot can save its own web address with Discord (finish). */
import { TRANSLATE_COMMANDS } from './translate.js';

const api = (env, path, method, data) => fetch((env.DISCORD_API || 'https://discord.com/api/v10') + path, {
  method: method || 'GET', body: data ? JSON.stringify(data) : undefined,
  headers: { Authorization: 'Bot ' + token(env), 'Content-Type': 'application/json', 'User-Agent': 'DiscordBot (https://github.com, 1.0)' } });
const token = (env) => String(env.DISCORD_TOKEN || '').trim().replace(/^Bot\s+/i, '');
// The first part of a bot token is the application id. A new token for another bot must never use the old bot's key.
function idIn(env) { try { return atob(token(env).split('.')[0].replace(/-/g, '+').replace(/_/g, '/')).replace(/\D/g, ''); } catch (e) { return ''; } }

let seen = { at: 0, token: '', app: null }, keys = {};
// { app } or { problem: 'token' | 'refused' | 'discord' }. Asked at most every 20 seconds, however often the page is opened.
export async function whoAmI(env, fresh) {
  if (!token(env)) return { problem: 'token' };
  if (!fresh && seen.app && seen.token === token(env) && Date.now() - seen.at < 20000) return { app: seen.app };
  const r = await api(env, '/applications/@me').catch(() => null);
  if (r && r.status === 401) return { problem: 'refused' };
  if (!r || !r.ok) return { problem: 'discord' };
  const app = await r.json(); seen = { at: Date.now(), token: token(env), app };
  return { app };
}

export async function publicKey(env) {
  const id = idIn(env); if (keys[id]) return keys[id];
  let key = id && env.KV ? await env.KV.get('key:' + id).catch(() => null) : null;
  if (!key) {
    const me = await whoAmI(env); if (!me.app) return null;
    key = me.app.verify_key; if (env.KV) await env.KV.put('key:' + id, key).catch(() => {});
  }
  return (keys[id] = key);
}

/* Sends Discord the command list and this bot's web address. Safe to run more than once.
   A bot that already answers at another address is left alone unless the owner says to move it: moving would stop the other one. */
export async function finish(env, address, move) {
  const { app, problem } = await whoAmI(env, true); if (!app) return { problem };
  if (app.interactions_endpoint_url && app.interactions_endpoint_url !== address && !move) return { app, problem: 'elsewhere' };
  await publicKey(env);
  const c = await api(env, '/applications/' + app.id + '/commands', 'PUT', TRANSLATE_COMMANDS);
  if (!c.ok) { console.log('commands refused: ' + c.status + ' ' + (await c.text()).slice(0, 300)); return { app, problem: 'commands' }; }
  const e = await api(env, '/applications/@me', 'PATCH', { interactions_endpoint_url: address });
  if (!e.ok) { console.log('address refused: ' + e.status + ' ' + (await e.text()).slice(0, 300)); return { app, problem: 'address' }; }
  seen = { at: Date.now(), token: token(env), app: Object.assign({}, app, { interactions_endpoint_url: address }) };
  return { app: seen.app };
}

const hex = (h) => new Uint8Array((String(h).match(/../g) || []).map((b) => parseInt(b, 16)));
export async function verify(env, request, body) {
  const sig = request.headers.get('X-Signature-Ed25519'), t = request.headers.get('X-Signature-Timestamp');
  if (!sig || !t) return false;
  try {
    const key = await crypto.subtle.importKey('raw', hex(await publicKey(env)), { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'Ed25519' }, key, hex(sig), new TextEncoder().encode(t + body));
  } catch (e) { return false; }
}
