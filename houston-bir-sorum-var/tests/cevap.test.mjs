import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const katalog = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url), 'utf8'));
const yukle = () => import('../src/cevap.mjs');

test('katalog dışı clip_id dönerse yedek devreye girer', async () => {
  const { cevapOlustur } = await yukle();
  for (const clip_id of ['HACK_99', '', undefined, 'tuvalet_01', '__proto__']) {
    const c = cevapOlustur(katalog, { clip_id, confidence: 0.99, reason: 'x', layer: 'llm', latency_ms: 5 });
    assert.equal(c.clip_id, katalog.fallback_id);
    assert.equal(c.fallback, true);
    assert.equal(c.layer, 'fallback');
  }
});

test('geçerli clip_id olduğu gibi döner, gerekçe 120 karakteri aşmaz', async () => {
  const { cevapOlustur } = await yukle();
  const c = cevapOlustur(katalog, { clip_id: 'UYKU_01', confidence: 0.876, reason: 'a'.repeat(500), layer: 'llm', latency_ms: 5.4 });
  assert.equal(c.clip_id, 'UYKU_01');
  assert.equal(c.fallback, false);
  assert.equal(c.confidence, 0.88);
  assert.equal(c.latency_ms, 5);
  assert.ok(c.reason.length <= 120);
});
