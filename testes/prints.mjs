// Prints para revisão visual. Uso: node testes/prints.mjs <pasta-de-saida>
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const saida = process.argv[2], url = process.env.URL_SITE || 'http://localhost:4322/';
mkdirSync(saida, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' });
const ids = ['essencia', 'servicos', 'combos', 'combos-master', 'galeria', 'horarios', 'localizacao', 'contato'];
async function tela(nome, width, height) {
  const c = await b.newContext({ viewport: { width, height }, reducedMotion: 'no-preference', isMobile: width < 700, hasTouch: width < 700, deviceScaleFactor: 1 });
  const p = await c.newPage(); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(2600);
  const foto = (n) => p.screenshot({ path: `${saida}/${nome}-${n}.jpg`, type: 'jpeg', quality: 80 });
  await foto('00-hero');
  const f = await p.evaluate(() => { const e = document.querySelector('#filme'); return [e.offsetTop, e.offsetHeight - innerHeight]; });
  const ir = (y) => p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y);
  await ir(f[0]); await p.waitForTimeout(2500);
  for (const [i, v] of [0.08, 0.225, 0.36, 0.62, 0.72, 0.97].entries()) { await ir(f[0] + f[1] * v); await p.waitForTimeout(900); await foto(`01-filme${i}`); }
  for (const [i, id] of ids.entries()) { await ir(await p.evaluate((id) => document.getElementById(id).getBoundingClientRect().top + scrollY - 50, id)); await p.waitForTimeout(1500); await foto(`1${i}-${id}`); }
  await c.close();
}
await Promise.all([tela('pc', 1440, 900), tela('cel', 390, 844)]);
await b.close();
