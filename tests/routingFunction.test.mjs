import test from 'node:test';
import assert from 'node:assert/strict';

let handler;
let configuredKey = 'test-key';
globalThis.Deno = {
  env: { get: (name) => name === 'OPENROUTESERVICE_API_KEY' ? configuredKey : name === 'SUPABASE_URL' ? 'https://database.test' : 'service-key' },
  serve: (fn) => { handler = fn; },
};
await import('../supabase/functions/routing/index.ts');

test('rejects invalid coordinates and missing configuration', async () => {
  configuredKey = '';
  assert.equal((await handler(new Request('https://example.test/?action=search&text=Delhi'))).status, 503);
  configuredKey = 'test-key';
  assert.equal((await handler(new Request('https://example.test/?action=route&startLng=1&startLat=2'))).status, 400);
});

test('sends directions coordinates to the routing provider', async () => {
  const originalFetch = globalThis.fetch;
  let upstream;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://database.test/')) return Response.json(true);
    upstream = { url: String(url), ...init };
    return new Response(JSON.stringify({ features: [] }), { status: 200 });
  };
  try {
    const response = await handler(new Request('https://example.test/?action=route&startLng=77&startLat=12&endLng=78&endLat=13'));
    assert.equal(response.status, 200);
    assert.equal(upstream.url, 'https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson');
    assert.deepEqual(JSON.parse(upstream.body).coordinates, [[77, 12], [78, 13]]);
    assert.equal(upstream.headers.Authorization, 'test-key');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('uses the current geocoding endpoint', async () => {
  const originalFetch = globalThis.fetch;
  let upstream;
  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://database.test/')) return Response.json(true);
    upstream = new URL(url);
    return new Response(JSON.stringify({ features: [] }), { status: 200 });
  };
  try {
    const response = await handler(new Request('https://example.test/?action=search&text=Bengaluru'));
    assert.equal(response.status, 200);
    assert.equal(upstream.origin + upstream.pathname, 'https://api.heigit.org/pelias/v1/search');
    assert.equal(upstream.searchParams.get('text'), 'Bengaluru');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('validates reverse geocoding coordinates and forwards them to the provider', async () => {
  const originalFetch = globalThis.fetch;
  let upstream;
  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://database.test/')) return Response.json(true);
    upstream = new URL(url);
    return Response.json({ features: [{ properties: { locality: 'Mumbai' } }] });
  };
  try {
    assert.equal((await handler(new Request('https://example.test/?action=reverse&lat=&lng=72'))).status, 400);
    assert.equal((await handler(new Request('https://example.test/?action=reverse&lat=91&lng=72'))).status, 400);
    assert.equal((await handler(new Request('https://example.test/?action=reverse&lat=19.1&lng=72.9'))).status, 200);
    assert.equal(upstream.origin + upstream.pathname, 'https://api.heigit.org/pelias/v1/reverse');
    assert.equal(upstream.searchParams.get('point.lat'), '19.1');
    assert.equal(upstream.searchParams.get('point.lon'), '72.9');
    assert.equal(upstream.searchParams.get('layers'), 'locality,localadmin,county,region');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('checks a shared budget before calling the provider and fails closed', async () => {
  const originalFetch = globalThis.fetch;
  let upstreamCalls = 0;
  try {
    globalThis.fetch = async (url) => {
      if (String(url).startsWith('https://database.test/')) return Response.json(false);
      upstreamCalls++;
      return Response.json({});
    };
    assert.equal((await handler(new Request('https://example.test/?action=search&text=Delhi'))).status, 429);
    globalThis.fetch = async () => new Response('unavailable', { status: 503 });
    assert.equal((await handler(new Request('https://example.test/?action=search&text=Delhi'))).status, 503);
    assert.equal(upstreamCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('validates and sends bounded road-distance matrix requests', async () => {
  const originalFetch = globalThis.fetch;
  let upstream;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://database.test/')) return Response.json(true);
    upstream = { url: String(url), body: JSON.parse(init.body) };
    return Response.json({ distances: [[42]] });
  };
  const matrix = (body) => new Request('https://example.test/?action=matrix', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  try {
    assert.equal((await handler(matrix({ origin: [77, 12], destinations: [[78, 13]] }))).status, 200);
    assert.equal(upstream.url, 'https://api.heigit.org/openrouteservice/v2/matrix/driving-car');
    assert.deepEqual(upstream.body.locations, [[77, 12], [78, 13]]);
    assert.deepEqual(upstream.body.destinations, ['1']);
    assert.equal(upstream.body.units, 'km');
    assert.equal((await handler(matrix({ origin: [77, 12], destinations: Array(26).fill([78, 13]) }))).status, 400);
    assert.equal((await handler(matrix({ origin: [999, 12], destinations: [[78, 13]] }))).status, 400);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
