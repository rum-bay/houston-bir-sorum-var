import { readFileSync } from 'node:fs';
import { geminiSecici } from '../src/gemini.mjs';
import { yonlendir } from '../src/yonlendirici.mjs';

const katalog = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url), 'utf8'));

function soruyuOku(req) {
  try {
    const govde = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    return govde?.question;
  } catch {
    return '';
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Yalnızca POST' });
  }
  const secici = geminiSecici({
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || undefined,
  });
  const olcum = ({ hata }) => {
    if (hata) console.error('Seçici hatası:', hata);
  };
  return res.status(200).json(await yonlendir(soruyuOku(req), { katalog, secici, olcum }));
}
