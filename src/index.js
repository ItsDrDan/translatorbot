/* Translator bot for Discord, as a Cloudflare Worker. Each owner runs it on their own free Cloudflare account.
   GET /        the bot's setup and status page (page.js)
   POST /finish the page's button: sends Discord the commands and this address (discord.js)
   POST /       commands and button taps from Discord, checked by signature (translate.js) */
import { finish, verify, whoAmI } from './discord.js';
import { page } from './page.js';
import { handleTranslate } from './translate.js';

const json = (d) => new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } });
const html = (s) => new Response(s, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'" } });
let pressed = 0;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), address = url.origin + '/', missing = !env.KV ? 'KV' : !env.AI ? 'AI' : '';
    if (request.method === 'GET' && url.pathname === '/') return html(page({ address, missing, ...(missing ? {} : await whoAmI(env)) }));
    if (request.method === 'GET' && url.pathname === '/finish') return Response.redirect(address, 302);   // the page reopened after the button
    if (request.method === 'POST' && url.pathname === '/finish') {
      if (missing) return html(page({ address, missing }));
      if (request.headers.get('Origin') !== url.origin) return new Response('Please use the button on this bot’s own page.', { status: 403 });
      if (Date.now() - pressed < 5000) return html(page({ address, ...(await whoAmI(env)) }));
      pressed = Date.now();
      const f = await request.formData().catch(() => null);
      return html(page({ address, ...(await finish(env, address, !!f && f.get('move') === '1')) }));
    }
    if (request.method !== 'POST' || url.pathname !== '/') return new Response('Not found', { status: 404 });
    const body = await request.text();
    if (!(await verify(env, request, body))) return new Response('Bad request signature', { status: 401 });
    const it = JSON.parse(body);
    if (it.type === 1) return json({ type: 1 });
    try { const r = await handleTranslate(env, it, (p) => ctx.waitUntil(p)); if (r) return json(r); } catch (e) { console.log('failed: ' + (e && e.message || e)); }
    return json({ type: 4, data: { content: 'Something went wrong. Please try again in a moment.', flags: 64 } });
  }
};
