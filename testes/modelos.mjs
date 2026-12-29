// Vídeo dos cortes e layout em 10 larguras. Uso: node testes/modelos.mjs [pasta-dos-prints]. MOTOR=webkit usa o motor do Safari.
import * as pw from 'playwright-core';
const url = process.env.URL_SITE || 'http://localhost:4322/', motor = process.env.MOTOR || 'chromium', pasta = process.argv[2];
const b = await pw[motor].launch(motor === 'chromium' ? { channel: 'chrome' } : {});
const TELAS = [[320, 640], [375, 667], [390, 844], [430, 932], [768, 1024], [820, 1180], [1024, 768], [1280, 720], [1440, 900], [1920, 1080]].filter(([w]) => motor === 'chromium' || w < 1100).filter((_, i) => !process.env.PARTE || i % 2 === +process.env.PARTE); // PARTE=0 e PARTE=1 dividem as telas em dois processos
const falhas = []; let ok = 0; const tabela = {};
async function tela([width, height]) {
  const toque = width < 1100, r = tabela[width] = { layout: 0, video: 0, navegacao: 0 };
  const v = (g, c, n) => { if (c) ok++; else { r[g]++; falhas.push(`${width}px ${g}: ${n}`); } };
  const c = await b.newContext({ viewport: { width, height }, isMobile: toque, hasTouch: toque, reducedMotion: 'no-preference' });
  await c.addInitScript(() => { sessionStorage.setItem('abertura', 'vista'); window.cls = 0; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); } catch {} });
  const p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => m.type() === 'error' && erros.push(m.text())); p.on('response', (x) => x.status() >= 400 && erros.push(`${x.status()} ${x.url()}`));
  try {
    const est = () => p.evaluate(() => { const c = document.querySelector('.modelos'), x = c.querySelector('video'), i = c.querySelector('img'); return { src: x.getAttribute('src'), pausado: x.paused, t: x.currentTime, mudo: x.muted && x.volume >= 0, laco: x.loop, inline: x.playsInline, ctrl: x.controls, img: +getComputedStyle(i).opacity, imgOk: i.complete && i.naturalWidth === 576, vw: x.videoWidth, vh: x.videoHeight }; });
    const centro = () => p.evaluate(() => { const c = document.querySelector('.modelos').getBoundingClientRect(), t = document.querySelector('.topo').offsetHeight; scrollTo({ top: c.top + scrollY - t - (innerHeight - t - c.height) / 2, behavior: 'instant' }); });
    const ate = (f, ms = 9000) => p.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
    const tocando = () => ate(() => { const c = document.querySelector('.modelos'), x = c.querySelector('video'); return !x.paused && x.currentTime > 0.1 && +getComputedStyle(c.querySelector('img')).opacity === 0; });
    await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(800);
    v('video', !(await est()).src, 'baixou antes da hora');
    await centro(); v('video', await tocando(), 'não toca ao chegar'); let e = await est();
    v('video', e.mudo && e.laco && e.inline && !e.ctrl, 'mudo, laço, inline e sem controles'); v('video', Math.abs(e.vw / e.vh - 0.5625) < 0.002 && (motor === 'webkit' || e.vw === 576), `arquivo ${e.vw}x${e.vh}`); // o WebKit do Windows informa o tamanho exibido
   
    await p.waitForTimeout(1100); await centro(); await p.waitForTimeout(200); // depois da entrada, que desloca 26px
    const cls = await p.evaluate(() => window.cls); v('layout', cls < 0.02, 'salto de layout ' + cls);
    const g = await p.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), c = q('.modelos'), t = q('.topo'), f = q('.flutuante'), fv = getComputedStyle(document.querySelector('.flutuante')).visibility !== 'hidden'; return { l: c.width, meio: Math.abs(c.left + c.width / 2 - document.documentElement.clientWidth / 2), prop: c.width / c.height, topo: c.top - t.bottom, fim: innerHeight - c.bottom, verde: fv && f.left < c.right && f.right > c.left && f.top < c.bottom, antes: c.top - Math.max(q('.essencia-texto').bottom, q('.essencia-foto').bottom), depois: q('#servicos h2').top - c.bottom, ordem: document.querySelector('#essencia').nextElementSibling.contains(document.querySelector('.modelos')) && document.querySelector('.modelos').parentElement.nextElementSibling.id === 'servicos' }; });
    r.largura = Math.round(g.l); v('layout', g.meio < 1, 'fora do centro'); v('layout', Math.abs(g.prop - 0.5625) < 0.003, 'proporção ' + g.prop); v('layout', g.topo >= 0 && g.fim >= 0, `coberto pelo topo ou cortado: ${g.topo} / ${g.fim}`); v('layout', !g.verde, 'botão verde sobre o vídeo'); v('layout', g.ordem, 'posição'); r.vaos = `${Math.round(g.antes)}/${Math.round(g.depois)}`;
    if (pasta) await p.screenshot({ path: `${pasta}/${width}-video.jpg`, type: 'jpeg', quality: 80 });
    // Laço: na volta ao início a imagem do primeiro corte cobre o vídeo
    const laco = await p.evaluate(() => new Promise((fim) => { const c = document.querySelector('.modelos'), x = c.querySelector('video'), i = c.querySelector('img'); let ant = 0, op = 0, ouvir; const prazo = setTimeout(() => { clearInterval(ouvir); fim({ voltou: false, em: x.currentTime, pausado: x.paused }); }, 12000); x.currentTime = x.duration - 1.6; ouvir = setInterval(() => { if (ant > 9.5 && x.currentTime < 3) { clearTimeout(prazo); clearInterval(ouvir); return setTimeout(() => fim({ voltou: true, op, tocando: !x.paused }), 400); } ant = x.currentTime; op = +getComputedStyle(i).opacity; }, 16); }));
    v('video', laco.voltou && laco.tocando, `laço não recomeça ${JSON.stringify(laco)}`); v('video', laco.op > 0.95, `emenda do laço aparece (${laco.op})`); v('video', await tocando(), 'segue tocando após o laço');
    // Fora da tela pausa; na volta retoma
    await p.evaluate(() => scrollTo({ top: document.querySelector('#combos').getBoundingClientRect().top + scrollY, behavior: 'instant' })); await p.waitForTimeout(500);
    const f1 = await est(); await p.waitForTimeout(500); const f2 = await est(); v('video', f1.pausado && f1.t === f2.t, 'não pausa fora da tela'); await centro(); v('video', await tocando(), 'não retoma na volta');
    // Pausar movimento com o vídeo na tela, depois pelo toque real no botão
    await p.evaluate(() => document.querySelector('[data-movimento]').click()); e = await est(); v('video', e.pausado && e.img === 1 && e.imgOk, 'pausar movimento não mostra o primeiro corte na hora');
    await centro(); await p.waitForTimeout(500); v('video', (await est()).t === e.t, 'avança pausado'); if (pasta) await p.screenshot({ path: `${pasta}/${width}-pausado.jpg`, type: 'jpeg', quality: 80 });
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); const chave = p.locator('[data-movimento]'); await (toque ? chave.tap() : chave.click()); await p.evaluate(() => scrollTo({ top: 200, behavior: 'instant' })); await p.waitForTimeout(300); await centro(); v('video', await tocando(), 'não volta ao religar o movimento');
    // Navegação e agendamento
    const clicar = async (s) => { const l = p.locator(s).first(); await l.scrollIntoViewIfNeeded(); await (toque ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })); };
    if (await p.isVisible('.menu-botao')) await clicar('.menu-botao'); await p.waitForTimeout(200); await clicar('#menu a[href="#servicos"]'); await p.waitForTimeout(1300);
    v('navegacao', await p.evaluate(() => { const t = document.querySelector('#servicos h2').getBoundingClientRect().top; return t > document.querySelector('.topo').offsetHeight && t < innerHeight; }), 'menu não leva aos serviços');
    await clicar('[data-servico=corte]'); await clicar('[data-servico=sobrancelhas]'); v('navegacao', await p.textContent('[data-pedido-valor]') === 'R$ 28,00', 'soma');
    const m = decodeURIComponent((await p.getAttribute('[data-pedido-link]', 'href'))); v('navegacao', m.startsWith('https://api.whatsapp.com/send?phone=5583981932866&text=') && m.includes('• Corte: R$ 20,00\n• Sobrancelhas: R$ 8,00') && m.includes('R$ 28,00'), 'mensagem');
    if (pasta) { await p.waitForTimeout(700); await p.screenshot({ path: `${pasta}/${width}-servicos.jpg`, type: 'jpeg', quality: 80 }); }
    await p.locator('[data-limpar]').click(); v('navegacao', await p.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].every((a) => document.querySelector(a.getAttribute('href')))), 'âncoras');
    v('layout', await p.evaluate(() => { return ['.dia dd', '.dia dt'].every((s) => { const r = [...document.querySelectorAll(s)].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }); return r.every((a, i) => r.every((b, j) => i === j || a.right + 10 <= b.left || b.right + 10 <= a.left || a.bottom <= b.top + 2 || b.bottom <= a.top + 2)); }); }), 'horários encostados');
    v('layout', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rolagem lateral');
    v('navegacao', !erros.length, 'console: ' + erros.join(' | '));
    if (pasta) { await p.evaluate(() => { document.querySelectorAll('[data-surgir],[data-cortar]').forEach((x) => x.classList.add('visto')); document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')); }); for (const s of ['essencia', 'galeria', 'horarios']) { await p.evaluate((s) => scrollTo({ top: document.getElementById(s).getBoundingClientRect().top + scrollY - (s === 'horarios' ? innerHeight / 2 : 60), behavior: 'instant' }), s); await p.waitForTimeout(1300); await p.screenshot({ path: `${pasta}/${width}-${s}.jpg`, type: 'jpeg', quality: 80 }); } }
  } catch (e) { r.video++; falhas.push(`${width}px QUEBROU ${e.message.slice(0, 250)}`); }
  await c.close();
}
async function reservas() {
  const v = (c, n) => { c ? ok++ : falhas.push(n); };
  const ir = async (o, antes) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference', ...o }), p = await c.newPage(); p.erros = []; p.on('pageerror', (e) => p.erros.push(e.message)); if (antes) await p.addInitScript(antes); await p.goto(url); await p.locator('.modelos').scrollIntoViewIfNeeded(); await p.waitForTimeout(1500); return p; };
  const foto = (p) => p.$eval('.modelos img', (i) => i.naturalWidth === 576 && getComputedStyle(i).opacity === '1');
  let p = await ir({ reducedMotion: 'reduce' }); v(await foto(p) && await p.$eval('.modelos video', (x) => x.paused && !x.getAttribute('src')), 'movimento reduzido: imagem parada, sem baixar o vídeo');
  p = await ir({}, () => { sessionStorage.setItem('abertura', 'vista'); HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('x', 'NotAllowedError')); }); v(await foto(p) && !p.erros.length, 'autoplay bloqueado: imagem no lugar, sem erro');
  p = await ir({ javaScriptEnabled: false }); v(await p.isVisible('.modelos img'), 'sem JavaScript: imagem no lugar');
}
// Em trios, para não disputar processador e falsear o tempo do vídeo
for (let i = 0; i < TELAS.length; i += 3) await Promise.all(TELAS.slice(i, i + 3).map(tela)); await reservas();
await b.close(); console.table(tabela); console.log(`${motor}: ${ok} ok, ${falhas.length} falhas`); falhas.forEach((f) => console.log(' - ' + f)); process.exit(falhas.length ? 1 : 0);
