import test from 'node:test';
import assert from 'node:assert/strict';

const yukle = () => import('../api/ask.js');
const sahteRes = () => ({
  kod: 200, basliklar: {}, govde: undefined,
  setHeader(a, d) { this.basliklar[a.toLowerCase()] = d; },
  status(k) { this.kod = k; return this; },
  json(g) { this.govde = g; return this; },
});

test('POST dışındaki istek 405 alır', async () => {
  const { default: handler } = await yukle();
  const res = sahteRes();
  await handler({ method: 'GET' }, res);
  assert.equal(res.kod, 405);
});

test('bozuk veya eksik gövde çökmez, yedek döner', async () => {
  const { default: handler } = await yukle();
  for (const body of [undefined, null, 'bozuk{json', {}, { question: ['dizi'] }]) {
    const res = sahteRes();
    await handler({ method: 'POST', body }, res);
    assert.equal(res.kod, 200);
    assert.equal(res.govde.clip_id, 'YEDEK_01');
  }
});

test('body okunurken hata fırlatılırsa da yedek döner', async () => {
  const { default: handler } = await yukle();
  const res = sahteRes();
  await handler({ method: 'POST', get body() { throw new Error('Invalid JSON'); } }, res);
  assert.equal(res.govde.clip_id, 'YEDEK_01');
});

test('anahtar kelime sorusu API anahtarı olmadan da çalışır', async () => {
  const { default: handler } = await yukle();
  const res = sahteRes();
  await handler({ method: 'POST', body: { question: 'Uzayda tırnak nasıl kesilir?' } }, res);
  assert.equal(res.govde.clip_id, 'TIRNAK_01');
  assert.equal(res.govde.layer, 'keyword');
});
