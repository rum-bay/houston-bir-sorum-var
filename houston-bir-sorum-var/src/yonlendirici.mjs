import { anahtarEslesmesi } from './anahtar.mjs';
import { cevapOlustur } from './cevap.mjs';
import { guvenlikKontrolu } from './guvenlik.mjs';

export const GUVEN_ESIGI = 0.5;
export const ZAMAN_ASIMI_MS = 2000;

async function sureliSec(secici, soru, katalog, ms) {
  const kontrol = new AbortController();
  let sayac;
  const sureDoldu = new Promise((_, reddet) => {
    sayac = setTimeout(() => {
      const hata = new Error('zaman aşımı');
      reddet(hata);
      kontrol.abort(hata);
    }, ms);
  });
  try {
    return await Promise.race([secici(soru, katalog, { signal: kontrol.signal }), sureDoldu]);
  } finally {
    clearTimeout(sayac);
  }
}

/**
 * Güvenlik → anahtar kelime → LLM seçici → yedek.
 * @param secici (soru, katalog, {signal}) => {clip_id, confidence, tokens}; null ise LLM katmanı kapalıdır
 * @param olcum  LLM çağrısından sonra {tokens, hata} alır; yalnızca eval ve log için
 */
export async function yonlendir(soru, { katalog, secici, zamanAsimiMs = ZAMAN_ASIMI_MS, olcum = () => {} }) {
  const basla = performance.now();
  const cevap = (alanlar) => cevapOlustur(katalog, { ...alanlar, latency_ms: performance.now() - basla });
  const yedek = (reason, confidence = 1) =>
    cevap({ clip_id: katalog.fallback_id, confidence, reason, layer: 'fallback' });

  const engel = guvenlikKontrolu(soru);
  if (engel?.karar === 'destek') {
    return cevap({ clip_id: katalog.support_id, confidence: 1, reason: engel.neden, layer: 'keyword' });
  }
  if (engel) return yedek(engel.neden);

  const eslesme = anahtarEslesmesi(soru, katalog);
  if (eslesme) {
    return cevap({ clip_id: eslesme.clip_id, confidence: 1, reason: `anahtar kelime: "${eslesme.kok}"`, layer: 'keyword' });
  }
  if (!secici) return yedek('anahtar kelime eşleşmedi', 0);

  let secim;
  try {
    secim = await sureliSec(secici, soru, katalog, zamanAsimiMs);
    olcum({ tokens: secim?.tokens ?? 0, hata: null });
  } catch (hata) {
    olcum({ tokens: 0, hata: hata.message });
    return yedek('seçici cevap veremedi', 0);
  }

  const klip = katalog.clips.find((k) => k.clip_id === secim?.clip_id);
  if (!klip || klip.kind === 'note') return yedek('katalog dışı seçim engellendi', 0);
  if (!(secim.confidence >= GUVEN_ESIGI)) return yedek('seçici yeterince emin değil', secim.confidence);
  if (klip.kind === 'fallback') return yedek('soruya uyan klip yok', secim.confidence);
  return cevap({ clip_id: klip.clip_id, confidence: secim.confidence, reason: `soruya en yakın klip: ${klip.title}`, layer: 'llm' });
}
