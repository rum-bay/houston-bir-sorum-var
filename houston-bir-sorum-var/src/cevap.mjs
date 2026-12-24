const EN_UZUN_GEREKCE = 120;

/**
 * Kullanıcıya giden tek cevap biçimi. Katalogda olmayan clip_id yedeğe çevrilir;
 * altı alan dışında hiçbir şey dönmez, yani üretilmiş içerik buradan geçemez.
 */
export function cevapOlustur(katalog, { clip_id, confidence, reason, layer, latency_ms }) {
  const gecerli = katalog.clips.some((k) => k.clip_id === clip_id);
  const yedek = !gecerli || clip_id === katalog.fallback_id;
  return {
    clip_id: gecerli ? clip_id : katalog.fallback_id,
    confidence: Math.round((Number.isFinite(confidence) ? confidence : 0) * 100) / 100,
    reason: (gecerli ? reason : 'katalog dışı seçim engellendi').slice(0, EN_UZUN_GEREKCE),
    fallback: yedek,
    layer: yedek ? 'fallback' : layer,
    latency_ms: Math.round(latency_ms),
  };
}
