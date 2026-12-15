import test from 'node:test';
import assert from 'node:assert/strict';
import { placeName } from '../src/data/reverseGeocode.ts';

test('chooses a place name without showing a street address', () => {
  assert.equal(placeName({ features: [{ properties: { name: 'Main Road', locality: ' Mumbai ' } }] }), 'Mumbai');
  assert.equal(placeName({ features: [{ properties: { localadmin: 'Pune' } }] }), 'Pune');
});

test('reports when no usable place is returned', () => {
  assert.equal(placeName({ features: [] }), null);
  assert.equal(placeName({ features: [{ properties: { locality: ' ' } }] }), null);
  assert.equal(placeName(null), null);
});
