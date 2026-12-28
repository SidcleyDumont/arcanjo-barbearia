// Abre no Chrome o link real gerado pelo site e confere o texto que o WhatsApp recebe. Não envia mensagem. Precisa de internet.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome' }); let falhas = 0;
await Promise.all([['computador', { viewport: { width: 1366, height: 768 } }], ['celular', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' }]].map(async ([n, o]) => {
  const c = await b.newContext(o), p = await c.newPage(); await p.goto(process.env.URL_SITE || 'http://localhost:4322/');
  await p.click('[data-servico=sobrancelhas]'); const href = await p.getAttribute('[data-pedido-link]', 'href'), texto = new URL(href).searchParams.get('text');
  const w = await c.newPage(); await w.goto(href, { waitUntil: 'domcontentloaded' }); await w.waitForTimeout(3000);
  const links = await w.$$eval('a[href]', (e) => e.map((a) => a.href)); const recebidos = [w.url(), ...links].filter((u) => /[?&]text=/.test(u)).map((u) => [u.split(/[?]/)[0], new URL(u).searchParams.get('text')]);
  const ruins = recebidos.filter(([, t]) => t !== texto || t.includes('\uFFFD')); if (!recebidos.length || ruins.length) falhas++;
  console.log(n, recebidos.length, 'endereços com o texto,', ruins.length, 'com diferença:', recebidos.map(([u]) => u).join(' ')); if (n === 'computador') console.log('\n' + texto + '\n'); if (ruins.length) console.log(ruins);
}));
await b.close(); process.exit(falhas ? 1 : 0);
