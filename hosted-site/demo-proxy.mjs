const tunnelOrigin = 'https://indirect-harold-debate-swim.trycloudflare.com';
const localOrigin = 'http://127.0.0.1:8766';

export default {
  async fetch(request) {
    const incoming = new URL(request.url);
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
    const upstream = new URL(tunnelOrigin);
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
