import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const katalog = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url), 'utf8'));
const yukle = () => import('../src/gemini.mjs');
const yanit = (govde, ok = true, status = 200) => ({ ok, status, json: async () => govde });

test('Gemini\'ye yalnızca soru ile clip_id, başlık ve etiket gider', async () => {
  const { geminiSecici } = await yukle();
  let istek;
  const fetchFn = async (url, ayar) => {
    istek = { url, ayar, govde: JSON.parse(ayar.body) };
    return yanit({ answers: { klip: { type: 'choice', choice: 'UYKU_01', confidence: 0.9 } }, usage: { total_input_tokens: 1200 } });
  };
  const sonuc = await geminiSecici({ apiKey: 'test', fetchFn })('Nasıl uyuyorlar?', katalog, {});
  assert.deepEqual(sonuc, { clip_id: 'UYKU_01', confidence: 0.9, tokens: 1200 });

  const { criteria } = istek.govde.questions.klip;
  const beklenen = katalog.clips.filter((k) => k.kind !== 'note').map((k) => k.clip_id);
  assert.deepEqual(Object.keys(criteria).sort(), beklenen.sort());
  assert.equal(istek.govde.input, 'Nasıl uyuyorlar?');
  assert.equal(istek.ayar.headers['x-goog-api-key'], 'test');
  assert.doesNotMatch(istek.url, /key=/);
  for (const k of katalog.clips) {
    if (k.transcript) assert.ok(!istek.ayar.body.includes(k.transcript));
    if (k.source_url) assert.ok(!istek.ayar.body.includes(k.source_url));
  }
});

test('HTTP hatası ve anahtar yokluğu hata fırlatır', async () => {
  const { geminiSecici } = await yukle();
  await assert.rejects(geminiSecici({ apiKey: 'test', fetchFn: async () => yanit({}, false, 429) })('s', katalog, {}), /429/);
  await assert.rejects(geminiSecici({ apiKey: '', fetchFn: async () => yanit({}) })('s', katalog, {}), /GEMINI_API_KEY/);
});
