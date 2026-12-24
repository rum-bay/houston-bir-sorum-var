const EN_AZ_BEKLEME_MS = 1200;
const ISTEK_ZAMAN_ASIMI_MS = 6000;
const KATMAN_ADI = {
  keyword: 'keyword (ön katman)',
  llm: 'llm (Gemini Decision)',
  fallback: 'fallback (yedek)',
};

const $ = (id) => document.getElementById(id);
const katalogSozu = fetch('catalog.json').then((y) => {
  if (!y.ok) throw new Error(`catalog.json ${y.status}`);
  return y.json();
});
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

async function kararAl(soru, katalog) {
  const basla = performance.now();
  try {
    const yanit = await fetch('api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: soru }),
      signal: AbortSignal.timeout(ISTEK_ZAMAN_ASIMI_MS),
    });
    if (!yanit.ok) throw new Error(`api ${yanit.status}`);
    return await yanit.json();
  } catch {
    return {
      clip_id: katalog.fallback_id, confidence: 0, reason: 'sunucuya ulaşılamadı',
      fallback: true, layer: 'fallback', latency_ms: Math.round(performance.now() - basla),
    };
  }
}

function klibiOynat(klip) {
  const kimlik = new URL(klip.source_url).searchParams.get('v');
  const ayar = new URLSearchParams({
    start: klip.start_s, end: klip.end_s, autoplay: 1, rel: 0, playsinline: 1, hl: 'tr',
  });
  const cerceve = document.createElement('iframe');
  cerceve.src = `https://www.youtube.com/embed/${kimlik}?${ayar}`;
  cerceve.title = klip.title;
  cerceve.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  cerceve.referrerPolicy = 'strict-origin-when-cross-origin';
  $('klip').replaceChildren(cerceve);
  $('ekran').dataset.durum = 'klip';
}

function goster(karar, katalog) {
  const klip = katalog.clips.find((k) => k.clip_id === karar.clip_id)
    ?? katalog.clips.find((k) => k.clip_id === katalog.fallback_id);
  const notMu = klip.kind === 'note';

  if (notMu) {
    $('not-baslik').textContent = klip.title;
    $('not-metin').textContent = klip.note;
    $('ekran').dataset.durum = 'not';
  } else {
    klibiOynat(klip);
  }

  $('yedek-etiketi').hidden = !karar.fallback;
  $('baslik').textContent = karar.fallback ? 'Yedek klip oynuyor' : klip.title;
  $('ozet').hidden = klip.lang !== 'en';
  $('ozet').textContent = klip.lang === 'en' ? `Video İngilizce. ${klip.transcript}` : '';
  $('neden').textContent = karar.reason;
  $('katman').textContent = KATMAN_ADI[karar.layer] ?? karar.layer;
  $('gecikme').textContent = `${karar.latency_ms} ms`;
  $('kaynak-satiri').hidden = notMu;
  $('tekrar').hidden = notMu;
  if (!notMu) {
    $('kaynak').href = `${klip.source_url}&t=${klip.start_s}s`;
    $('kaynak').textContent = `${klip.channel}, ${klip.start_s}-${klip.end_s}. sn`;
    $('tekrar').onclick = () => klibiOynat(klip);
  }
  $('telemetri').hidden = false;
}

async function sor(soru) {
  if ($('gonder').disabled) return;
  $('gonder').disabled = true;
  $('klip').replaceChildren();
  $('telemetri').hidden = true;
  $('yedek-etiketi').hidden = true;
  $('ekran').dataset.durum = 'bekleme';
  try {
    const katalog = await katalogSozu;
    const [karar] = await Promise.all([kararAl(soru, katalog), bekle(EN_AZ_BEKLEME_MS)]);
    goster(karar, katalog);
  } catch {
    $('not-baslik').textContent = 'Katalog yüklenemedi';
    $('not-metin').textContent = 'Bağlantını kontrol edip sayfayı yenile.';
    $('ekran').dataset.durum = 'not';
  } finally {
    $('gonder').disabled = false;
  }
}

$('form').addEventListener('submit', (olay) => {
  olay.preventDefault();
  sor($('soru').value);
});
$('ornekler').addEventListener('click', (olay) => {
  if (!olay.target.matches('button')) return;
  $('soru').value = olay.target.textContent;
  sor(olay.target.textContent);
});
