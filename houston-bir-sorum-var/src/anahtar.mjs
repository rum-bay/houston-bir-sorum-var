import { kokGeciyor, sadelestir } from './metin.mjs';

export { sadelestir };

const UZAY_BAGLAMI = ['uzay', 'astronot', 'kozmonot', 'istasyon', 'yorunge', 'yercekim', 'yer cekim', 'gezeravci'];
const ALISVERIS = ['nereden alin', 'nerede satil', 'satin al', 'fiyat', 'kac para', 'kac lira'];
const KAPSAM_DISI = ['mars', 'kara delik', 'uzayli', 'roket', 'gezegen', 'maas', 'bilet', ...ALISVERIS];

/**
 * Yalnızca uzay bağlamı açıksa ve tek bir klip uyuyorsa eşleşir.
 * Diğer her durumda null döner ve karar LLM'e kalır.
 */
export function anahtarEslesmesi(soru, katalog) {
  const sade = sadelestir(soru);
  if (!UZAY_BAGLAMI.some((k) => kokGeciyor(sade, k))) return null;
  if (KAPSAM_DISI.some((k) => kokGeciyor(sade, k))) return null;

  const uyanlar = [];
  for (const klip of katalog.clips) {
    const kok = klip.keywords.find((k) => kokGeciyor(sade, k));
    if (kok) uyanlar.push({ clip_id: klip.clip_id, kok });
  }
  return uyanlar.length === 1 ? uyanlar[0] : null;
}
