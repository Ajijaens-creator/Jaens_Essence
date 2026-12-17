import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectIntent, respond, suggestions } from '../../src/app/ai-mock.js';
import { search } from '../../src/app/search.js';
import { parseHash } from '../../src/app/router.js';
import { findPortal } from '../../src/data/portals.js';

test('AI mock detects English and Indonesian intents', () => {
  assert.equal(detectIntent('Ringkas penjualan'), 'sales');
  assert.equal(detectIntent('Cek stok'), 'stock');
  assert.equal(detectIntent('Buat order'), 'order');
  assert.equal(detectIntent('request payout'), 'payment');
  assert.equal(detectIntent('harga lotion'), 'price');
  assert.equal(detectIntent('tier distributor'), 'tier');
  assert.equal(detectIntent('xyz'), 'fallback');
});

test('AI mock never executes sensitive actions: they return a blocked approval draft', () => {
  for (const q of ['create order', 'request payout', 'refund customer', 'transfer money']) {
    const r = respond(q, { portal: findPortal('agent') });
    assert.ok(r.approval, q);
    assert.match(r.approval.note + r.text, /disabled|not|never/i);
  }
});

test('AI mock is context-aware: partner portals see their own tier prices', () => {
  const r = respond('harga produk', { portal: findPortal('distributor') });
  assert.match(r.text, /Distributor Utama/);
  assert.match(r.text, /Rp96\.000/); // 160k lotion at 40% off
  const d = respond('product price', { portal: findPortal('dropship') });
  assert.match(d.text, /commission Rp24\.000/);
});

test('AI responses always flag demo / assumption status', () => {
  for (const q of ['sales', 'cost', 'stock', 'price', 'bundle', 'tier', 'hello', '???']) {
    const r = respond(q, { portal: findPortal('management') });
    assert.match(r.text, /demo|assumption|not |planning|scripted|preview/i, q);
  }
  assert.ok(suggestions('dropship').length >= 3);
});

test('global search finds products, modules, portals and tiers', () => {
  assert.equal(search('lotion')[0].title, 'Body Lotion');
  assert.ok(search('commission wallet').some((r) => r.href === '#/dropship/wallet'));
  assert.ok(search('operations').some((r) => r.group === 'Portals'));
  assert.ok(search('agen').some((r) => r.group === 'Partner tiers'));
  assert.deepEqual(search('   '), []);
  assert.deepEqual(search('nonexistent-thing'), []);
});

test('router parses hashes and falls back safely', () => {
  assert.equal(parseHash('#/operations/inventory').module.id, 'inventory');
  assert.equal(parseHash('#/commerce/settings').module.kind, 'settings');
  assert.ok(parseHash('').redirect);
  assert.equal(parseHash('#/nope/x').portal.id, 'management');
  assert.equal(parseHash('#/agent/nope').notFound, 'nope');
});
