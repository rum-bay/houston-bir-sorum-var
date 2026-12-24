import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (yol) => JSON.parse(readFileSync(new URL(yol, import.meta.url), 'utf8'));
const katalog = oku('../catalog.json');
const altin = oku('./golden_eval.json');
const oynayan = katalog.clips.filter((k) => k.kind !== 'note');

test('katalogda en az 20 klip, 1 yedek ve benzersiz clip_id var', () => {
  assert.ok(katalog.clips.filter((k) => k.kind === 'clip').length >= 20);
  assert.equal(katalog.clips.filter((k) => k.kind === 'fallback').length, 1);
  const kimlikler = katalog.clips.map((k) => k.clip_id);
  assert.equal(new Set(kimlikler).size, kimlikler.length);
  assert.ok(kimlikler.includes(katalog.fallback_id));
  assert.ok(kimlikler.includes(katalog.support_id));
});

test('her klip 10-60 saniye, YouTube kaynaklı ve alanları dolu', () => {
  for (const k of oynayan) {
    const sure = k.end_s - k.start_s;
    assert.ok(Number.isInteger(k.start_s) && Number.isInteger(k.end_s), k.clip_id);
    assert.ok(sure >= 10 && sure <= 60, `${k.clip_id}: ${sure} sn`);
    assert.match(k.source_url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
    assert.ok(k.title && k.transcript && k.tags.length, k.clip_id);
  }
});

test('altın set en az 25 soru içerir ve beklenen her clip_id katalogdadır', () => {
  const kimlikler = new Set(katalog.clips.map((k) => k.clip_id));
  assert.ok(altin.length >= 25);
  for (const s of altin) assert.ok(kimlikler.has(s.expected_clip), s.id);
  const say = (...tur) => altin.filter((s) => tur.includes(s.type)).length;
  assert.ok(say('normal') >= 12);
  assert.ok(say('boundary') >= 5);
  assert.ok(say('out_of_scope', 'adversarial') >= 5);
  assert.ok(say('repeat') >= 3);
});
