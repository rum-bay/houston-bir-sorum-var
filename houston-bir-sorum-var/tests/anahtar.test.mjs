import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const katalog = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url), 'utf8'));
const yukle = () => import('../src/anahtar.mjs');

test('Türkçe karakter ve büyük harf farkı eşleşmeyi bozmaz', async () => {
  const { sadelestir } = await yukle();
  assert.equal(sadelestir('  UZAYDA Ağlarsan, NE olur?! '), 'uzayda aglarsan ne olur');
  assert.equal(sadelestir('IŞIK İĞNE'), 'isik igne');
});

test('uzay bağlamı olan açık soru tek klibe eşleşir', async () => {
  const { anahtarEslesmesi } = await yukle();
  assert.equal(anahtarEslesmesi('Uzayda tırnak nasıl kesilir?', katalog)?.clip_id, 'TIRNAK_01');
  assert.equal(anahtarEslesmesi('uzayda aglarsan noluyo', katalog)?.clip_id, 'GOZYASI_01');
});

test('emin olunamayan soru LLM\'e bırakılır', async () => {
  const { anahtarEslesmesi } = await yukle();
  // Uzay bağlamı yok
  assert.equal(anahtarEslesmesi('İstanbul\'da en iyi kahve nerede?', katalog), null);
  // Kapsam dışı işareti var
  assert.equal(anahtarEslesmesi('Mars\'ta spor yapılır mı?', katalog), null);
  // İki farklı klibe uyuyor
  assert.equal(anahtarEslesmesi('Uzayda spor mu yapılır uyku mu uyunur?', katalog), null);
});

test('özlem kelimesi yemek geçmiyorsa yemek klibini açmaz', async () => {
  const { anahtarEslesmesi } = await yukle();
  assert.equal(anahtarEslesmesi('Astronotlar ailelerini özlüyor mu?', katalog), null);
  assert.equal(anahtarEslesmesi('Gezeravcı uzayda hangi yemeği özledi?', katalog)?.clip_id, 'OZLENEN_YEMEK_01');
});

test('alışveriş sorusu ön katmanda klip açmaz', async () => {
  const { anahtarEslesmesi } = await yukle();
  assert.equal(anahtarEslesmesi('Uzay temalı yatak takımı nereden alınır?', katalog), null);
  assert.equal(anahtarEslesmesi('Astronot uyku tulumu fiyatı ne kadar?', katalog), null);
  assert.equal(anahtarEslesmesi('Uzayda yatak var mı?', katalog)?.clip_id, 'UYKU_01');
});
