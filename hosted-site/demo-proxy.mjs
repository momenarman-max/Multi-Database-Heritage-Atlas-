const registrationDigest = '4a79eae644fcfb41d03e3893751b5a34a2abf5f665c827322f1e1e6add906f15';
const controlPath = '/_atlas/register-tunnel';
const tunnelPattern = /^https:\/\/[a-z0-9]+(?:-[a-z0-9]+)*\.trycloudflare\.com$/;

async function registerTunnel(request, db) {
  if (request.method !== 'POST') return new Response(null, {status: 405});
  const key = request.headers.get('X-Atlas-Registration') || '';
  if (key.length !== 44) return new Response(null, {status: 403});
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
  const digest = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  if (digest !== registrationDigest) return new Response(null, {status: 403});
  const body = await request.json().catch(() => null);
  if (typeof body?.origin !== 'string' || body.origin.length > 128 || !tunnelPattern.test(body.origin)) {
    return new Response(null, {status: 400});
  }
  await db.prepare('INSERT INTO demo_route(id, origin) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET origin = excluded.origin')
    .bind(body.origin).run();
  return new Response(null, {status: 204, headers: {'Cache-Control':'no-store'}});
}
const localOrigin = 'http://127.0.0.1:8766';

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    if (incoming.pathname === controlPath) return registerTunnel(request, env.DB);
    const method = request.method;
    if (!['GET', 'HEAD', 'POST'].includes(method)) return new Response(null, {status: 405});
    const headers = new Headers();
    const session = (request.headers.get('cookie') || '').match(/(?:^|;\s*)(atlas_sid=[\w-]{43})(?:;|$)/);
    if (session) headers.set('cookie', session[1]);
    if (method === 'POST') {
      if (request.headers.get('origin') !== incoming.origin) return new Response(null, {status: 403});
      headers.set('origin', localOrigin);
      headers.set('content-type', request.headers.get('content-type') || '');
    }
    const route = await env.DB.prepare('SELECT origin FROM demo_route WHERE id = 1').first();
    if (!route || !tunnelPattern.test(route.origin)) return new Response('Atlas demo is offline', {status: 503});
    const upstream = new URL(route.origin);
    upstream.pathname = incoming.pathname;
    upstream.search = incoming.search;
    try {
      const response = await fetch(upstream, {
        method, headers, body: method === 'POST' ? await request.arrayBuffer() : undefined,
        redirect: 'manual', cache: 'no-store'
      });
      const out = new Headers({'Cache-Control': 'no-store'});
      for (const name of ['content-type','content-security-policy','x-content-type-options']) {
        if (response.headers.has(name)) out.set(name, response.headers.get(name));
      }
      const cookie = response.headers.get('set-cookie');
      if (cookie?.startsWith('atlas_sid=')) out.set('set-cookie', cookie.split(/,\s*(?=[\w-]+=)/)[0] + '; Secure');
      return new Response(response.body, {status: response.status, headers: out});
    } catch {
      return Response.json({error: 'تعذّر الاتصال بجهاز العرض.'}, {status: 503, headers: {'Cache-Control':'no-store'}});
    }
  }
};
