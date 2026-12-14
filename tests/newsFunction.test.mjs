import test from 'node:test';
import assert from 'node:assert/strict';

let handler;
globalThis.Deno = { serve: (fn) => { handler = fn; } };
await import('../supabase/functions/news/index.ts');

test('rejects invalid methods and regions without contacting Google', async () => {
  assert.equal((await handler(new Request('https://example.test/?region=world', { method: 'POST' }))).status, 405);
  assert.equal((await handler(new Request('https://example.test/?region=unknown'))).status, 400);
});

test('reports provider and malformed feed errors without caching them', async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response('blocked', { status: 429 });
    assert.equal((await handler(new Request('https://example.test/?region=india'))).status, 502);
    globalThis.fetch = async () => new Response('<html>Not a feed</html>');
    assert.equal((await handler(new Request('https://example.test/?region=india'))).status, 502);
    globalThis.fetch = async () => new Response('x'.repeat(1000001));
    assert.equal((await handler(new Request('https://example.test/?region=india'))).status, 502);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('requests and caches the appropriate Google News search', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(new URL(url));
    return new Response('<rss><channel></channel></rss>');
  };
  try {
    const world = await handler(new Request('https://example.test/?region=world'));
    assert.equal(world.status, 200);
    assert.match(world.headers.get('content-type'), /application\/xml/);
    assert.equal(calls[0].origin + calls[0].pathname, 'https://news.google.com/rss/search');
    assert.equal(calls[0].searchParams.get('gl'), 'US');
    assert.match(calls[0].searchParams.get('q'), /when:14d/);
    await handler(new Request('https://example.test/?region=world'));
    assert.equal(calls.length, 1);
    await handler(new Request('https://example.test/?region=india'));
    assert.equal(calls.length, 2);
    assert.equal(calls[1].searchParams.get('gl'), 'IN');
    assert.match(calls[1].searchParams.get('q'), /India/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
