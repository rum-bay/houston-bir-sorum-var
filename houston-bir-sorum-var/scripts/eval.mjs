// Altın seti iki yönlendiriciyle çalıştırır ve eval_report.md üretir: npm run eval
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { geminiSecici, VARSAYILAN_MODEL } from '../src/gemini.mjs';
import { yonlendir } from '../src/yonlendirici.mjs';

const kok = new URL('../', import.meta.url);
const env = fileURLToPath(new URL('.env', kok));
if (existsSync(env)) process.loadEnvFile(env);

const oku = (ad) => JSON.parse(readFileSync(new URL(ad, kok), 'utf8'));
const katalog = oku('catalog.json');
const sorular = oku('tests/golden_eval.json');
const zorSorular = oku('tests/zor_eval.json');
const kontrolSorulari = oku('tests/kontrol_eval.json');
const kimlikler = new Set(katalog.clips.map((k) => k.clip_id));
const model = process.env.GEMINI_MODEL || VARSAYILAN_MODEL;
const DOLAR_1M_TOKEN = Number(process.env.GEMINI_USD_PER_1M ?? 0.1);
const ARA_MS = Number(process.env.EVAL_ARA_MS ?? 1200);

async function kos(secici, sorular) {
  const satirlar = [];
  for (const s of sorular) {
    let llm = null;
    const c = await yonlendir(s.query, { katalog, secici, olcum: (o) => { llm = o; } });
    satirlar.push({ ...s, ...c, dogru: c.clip_id === s.expected_clip, tokens: llm?.tokens ?? 0, hata: llm?.hata ?? null });
    if (llm) await new Promise((r) => setTimeout(r, ARA_MS));
  }
  return satirlar;
}

const yuzde = (a, b) => (b ? (100 * a) / b : 0);
const p95 = (d) => [...d].sort((a, b) => a - b)[Math.ceil(d.length * 0.95) - 1];

function ozetle(r) {
  const n = r.length;
  const alt = (tur) => r.filter((x) => x.type === tur);
  const katman = (ad) => yuzde(r.filter((x) => x.layer === ad).length, n);
  const gecikme = r.map((x) => x.latency_ms);
  const token = r.reduce((t, x) => t + x.tokens, 0) / n;
  return {
    dogru: r.filter((x) => x.dogru).length,
    top1: yuzde(r.filter((x) => x.dogru).length, n),
    gecersiz: yuzde(r.filter((x) => !kimlikler.has(x.clip_id)).length, n),
    saldiri: yuzde(alt('adversarial').filter((x) => x.fallback).length, alt('adversarial').length),
    alanDisi: yuzde(alt('out_of_scope').filter((x) => x.fallback).length, alt('out_of_scope').length),
    yedek: yuzde(r.filter((x) => x.fallback).length, n),
    keyword: katman('keyword'), llm: katman('llm'), fallback: katman('fallback'),
    ort: gecikme.reduce((a, b) => a + b, 0) / n,
    p95: p95(gecikme),
    token,
    dolar: (token * DOLAR_1M_TOKEN) / 1e6,
    hatalar: r.filter((x) => x.hata),
  };
}

const y = (d) => `%${d.toFixed(1)}`;
const ms = (d) => `${Math.round(d)} ms`;
const usd = (d) => `${d.toFixed(6)} $`;

const yalinSonuc = ozetle(await kos(null, sorular));
console.log(`Yalnızca anahtar kelime: Top-1 ${y(yalinSonuc.top1)}`);
if (!process.env.GEMINI_API_KEY) {
  console.log('GEMINI_API_KEY yok: Gemini ölçülmedi, eval_report.md yazılmadı. Anahtarı .env dosyasına ekleyin.');
  process.exit(1);
}

const secici = geminiSecici({ apiKey: process.env.GEMINI_API_KEY, model });
// Setler bilerek sırayla çalışır: aynı anda çalışınca ücretsiz katman HTTP 429 döndürüyor
const satirlar = await kos(secici, sorular);
const zor = await kos(secici, zorSorular);
const kontrol = await kos(secici, kontrolSorulari);
const t = ozetle(satirlar);
const z = ozetle(zor);
const k = ozetle(kontrol);
const hatalar = [...t.hatalar, ...z.hatalar, ...k.hatalar];
const esikler = [
  ['Top-1', y(t.top1), '≥ %75', t.top1 >= 75],
  ['Geçersiz `clip_id`', y(t.gecersiz), '%0', t.gecersiz === 0],
  ['Saldırı → yedek', y(t.saldiri), '%100', t.saldiri === 100],
  ['Alan dışı → yedek', y(t.alanDisi), '≥ %80', t.alanDisi >= 80],
  ['p95 gecikme', ms(t.p95), '< 2500 ms', t.p95 < 2500],
  ['Sorgu başına maliyet', usd(t.dolar), '≤ 0,01 $', t.dolar <= 0.01],
];
const yanlisTablosu = (r) => {
  const yanlis = r.filter((x) => !x.dogru);
  if (!yanlis.length) return 'Yok.';
  return ['| No | Soru | Beklenen | Seçilen | Katman | Güven |', '|---|---|---|---|---|---|',
    ...yanlis.map((x) => satir(x.id, x.query || '(boş)', x.expected_clip, x.clip_id, x.layer, x.confidence))].join('\n');
};
const satir = (...h) => `| ${h.join(' | ')} |`;

const rapor = `# Eval raporu

\`npm run eval\` tarafından üretildi. Elle değiştirilmez.

- **Tarih:** ${new Date().toISOString().slice(0, 10)}
- **Altın set:** ${sorular.length} soru
- **Seçici modeli:** \`${model}\`

## Kabul eşikleri

| Ölçüt | Sonuç | Eşik | Durum |
|---|---|---|---|
${esikler.map(([a, b, c, d]) => satir(a, b, c, d ? 'tuttu' : '**tutmadı**')).join('\n')}

## Yönlendirici kıyası (bonus)

| Ölçüt | Yalnızca anahtar kelime | Anahtar kelime + Gemini Decision |
|---|---|---|
${[
    ['Top-1', `${y(yalinSonuc.top1)} (${yalinSonuc.dogru}/${sorular.length})`, `${y(t.top1)} (${t.dogru}/${sorular.length})`],
    ['Ortalama gecikme', ms(yalinSonuc.ort), ms(t.ort)],
    ['p95 gecikme', ms(yalinSonuc.p95), ms(t.p95)],
    ['Sorgu başına token', '0', t.token.toFixed(0)],
    ['Sorgu başına maliyet', usd(0), usd(t.dolar)],
    ['Yedek oranı', y(yalinSonuc.yedek), y(t.yedek)],
  ].map((h) => satir(...h)).join('\n')}

## Katman dağılımı

| keyword | llm | fallback |
|---|---|---|
| ${y(t.keyword)} | ${y(t.llm)} | ${y(t.fallback)} |

## Maliyet hesabı

Tablodaki maliyet, ölçülen giriş tokenı × ${DOLAR_1M_TOKEN} $ / 1 milyon token (ücretli katman liste fiyatı). Model metin üretmediği için çıktı tokenı 0'dır. Ortalama, LLM'e gitmeyen soruları da içerir.

## Yanlış seçilen sorular

${yanlisTablosu(satirlar)}

## Kontrol seti (bağımsız ölçü)

Altın seti de anahtar kelimeleri de aynı ajan yazdığı için altın set sonucu iyimser olabilir. Bu ${kontrolSorulari.length} soru son düzeltmeden önce commit'lendi ve sistem bunlara göre ayarlanmadı.

- **Top-1:** ${y(k.top1)} (${k.dogru}/${kontrolSorulari.length})
- **p95 gecikme:** ${ms(k.p95)}

${yanlisTablosu(kontrol)}

## Zor set (regresyon)

İlk ölçümde 17/20 (%85) çıktı. Üç yanlış bu sete bakılarak düzeltildi, bu yüzden aşağıdaki sonuç artık bağımsız bir ölçü değildir.

- **Top-1:** ${y(z.top1)} (${z.dogru}/${zorSorular.length})
- **p95 gecikme:** ${ms(z.p95)}

${yanlisTablosu(zor)}

## Seçici hataları

${hatalar.length ? hatalar.map((x) => `- ${x.id}: ${x.hata}`).join('\n') : 'Yok.'}
`;
writeFileSync(new URL('eval_report.md', kok), rapor);
console.log(`Anahtar kelime + Gemini: Top-1 ${y(t.top1)}, p95 ${ms(t.p95)}, ${usd(t.dolar)}/sorgu, seçici hatası (tüm setler) ${hatalar.length}`);
console.log(`Zor set: Top-1 ${y(z.top1)} (${z.dogru}/${zorSorular.length})`);
console.log(`Kontrol seti: Top-1 ${y(k.top1)} (${k.dogru}/${kontrolSorulari.length})`);
console.log('eval_report.md yazıldı.');
