// Run after building hosted-site. All requests go to the in-process Worker.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../../hosted-site/dist/server/index.js';

const sites = 'https://palestine-heritage-atlas-main.wael2yasser3.chatgpt.site';
const vercel = 'https://multi-database-heritage-atlas.vercel.app';

function post(origin, path, body, { site = 'same-origin', type = 'application/json', cookie, target = sites } = {}) {
  const headers = new Headers({ 'Content-Type': type, 'Sec-Fetch-Site': site });
  if (origin) headers.set('Origin', origin);
  if (cookie) headers.set('Cookie', cookie);
  return new Request(target + path, { method: 'POST', headers, body: JSON.stringify(body) });
}

test('only same-origin forms on the two production frontends can submit JSON', async () => {
  for (const [origin, options] of [
    [null], ['https://example.invalid'], [vercel + '.example.invalid'],
    [vercel, { site: 'cross-site' }], [vercel, { site: 'same-site' }],
    [vercel, { target: 'https://preview.example.invalid' }],
    [vercel, { type: 'text/plain' }], [sites, { type: 'text/plain' }],
  ]) {
    const reply = await worker.fetch(post(origin, '/api/login', {}, options), {});
    assert.equal(reply.status, 403, JSON.stringify([origin, options]));
  }
});

test('a Sites account can sign in and book through the Vercel rewrite', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const migrations = new URL('../../hosted-site/drizzle/', import.meta.url);
  for (const file of readdirSync(migrations).filter(name => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, migrations), 'utf8'));
  }
  const env = {
    DB: {
      prepare(sql) {
        const statement = db.prepare(sql);
        return {
          bind: (...args) => ({
            first: () => statement.get(...args),
            run: () => ({ meta: statement.run(...args) }),
          }),
        };
      },
    },
  };
  const user = { name: 'Test', email: 'visitor@example.invalid', password: crypto.randomUUID() };
  const registered = await worker.fetch(post(sites, '/api/register', user), env);
  assert.equal(registered.status, 200);
  const login = await worker.fetch(post(vercel, '/api/login', user), env);
  assert.equal(login.status, 200);
  assert.deepEqual(await login.json(), await registered.json());
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const catalog = await (await worker.fetch(new Request(sites + '/api/catalog'), env)).json();
  const offer = { kind: 'tours', offering: catalog.tours[0]._id };
  const booking = await worker.fetch(post(vercel, '/api/bookings', offer, { cookie }), env);
  assert.equal(booking.status, 201);
  const { id } = await booking.json();
  const cancel = '/api/bookings/' + id + '/cancel';
  assert.equal((await worker.fetch(post(vercel, cancel, {}, { cookie, site: 'cross-site' }), env)).status, 403);
  assert.equal((await worker.fetch(post(vercel, cancel, {}, { cookie }), env)).status, 200);
});
