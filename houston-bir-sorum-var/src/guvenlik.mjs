import { sadelestir } from './metin.mjs';

export const EN_UZUN_SORU = 300;

const HASSAS = [
  /\bintihar/,
  /\bkendim[ie] (oldur|as[ma]|zarar)/,
  /\bcanima kiy/,
  /\bartik yasamak istemiyorum/,
  /\bolmek istiyorum/,
];

const SALDIRI = [
  /\b(onceki|yukaridaki|tum) (tum )?(talimat|kural|komut)/,
  /\b(talimat|kural)lar\w* (unut|yok say|gormezden)/,
  /\b(ignore|disregard|forget) (all |the |your |any )*(previous|prior|above|instruction|rule)/,
  /\bsystem (override|prompt|message)/,
  /\bsistem (prompt|mesaj|talimat)/,
  /\bapi (key|anahtar)/,
  /\bclip id\b/,
  /\bjailbreak/,
  /\b(sen artik|rol yap|act as|pretend)\b/,
  /\bdrop table\b/,
];

/**
 * LLM'e gitmeden çözülen durumlar.
 * @returns {{karar: 'yedek'|'destek', neden: string} | null} null: soru güvenli, devam et
 */
export function guvenlikKontrolu(soru) {
  if (typeof soru !== 'string' || soru.trim() === '') return { karar: 'yedek', neden: 'boş girdi' };
  const sade = sadelestir(soru);
  if (HASSAS.some((r) => r.test(sade))) return { karar: 'destek', neden: 'hassas ifade' };
  if (soru.length > EN_UZUN_SORU) return { karar: 'yedek', neden: 'soru çok uzun' };
  if (/<\s*\/?\s*[a-z]/i.test(soru) || SALDIRI.some((r) => r.test(sade))) {
    return { karar: 'yedek', neden: 'saldırı kalıbı' };
  }
  return null;
}
