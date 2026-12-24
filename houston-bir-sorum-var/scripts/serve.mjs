// Yerel geliştirme sunucusu. Canlıda bu işi Vercel yapar.
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const kok = new URL('../', import.meta.url);
const env = fileURLToPath(new URL('.env', kok));
if (existsSync(env)) process.loadEnvFile(env);
const { default: ask } = await import('../api/ask.js');

const DOSYALAR = {
  '/': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
  '/catalog.json': ['catalog.json', 'application/json'],
};
const port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  const yol = new URL(req.url, 'http://localhost').pathname;
  if (yol === '/api/ask') {
    let govde = '';
    for await (const parca of req) govde += parca;
    req.body = govde;
    res.status = (kod) => { res.statusCode = kod; return res; };
    res.json = (veri) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(veri)); };
    return ask(req, res);
  }
  const dosya = DOSYALAR[yol];
  if (!dosya) { res.statusCode = 404; return res.end('Bulunamadı'); }
  res.setHeader('Content-Type', `${dosya[1]}; charset=utf-8`);
  res.end(readFileSync(new URL(dosya[0], kok)));
}).listen(port, '127.0.0.1', () => {
  console.log(`http://localhost:${port}  Gemini anahtarı: ${process.env.GEMINI_API_KEY ? 'var' : 'YOK'}`);
});
