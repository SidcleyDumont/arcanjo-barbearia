// Testes no Chrome, por grupos em paralelo. Uso: npm run build && npm run preview (outra janela) && npm test
import { chromium } from 'playwright-core';
const url = process.env.URL_SITE || 'http://localhost:4322/';
let ok = 0; const falhas = [];
const v = (c, n) => { c ? ok++ : falhas.push(n); };
// Tabela copiada do briefing do cliente, de propósito separada de src/data/negocio.ts
const SERV = { 'Corte': '20,00', 'Barba': '20,00', 'Sobrancelhas': '8,00', 'Pigmentação': '20,00', 'Limpeza de pele': '20,00', 'Luzes': '70,00', 'Platinado': '90,00' };
const COMBO = { 'Corte + Barba': '35,00', 'Corte + Sobrancelhas': '25,00', 'Corte + Pigmentação': '35,00', 'Corte + Limpeza de pele': '35,00', 'Corte + Luzes': '80,00', 'Corte + Platinado': '100,00', 'Barba + Sobrancelhas': '25,00', 'Barba + Pigmentação': '35,00', 'Barba + Limpeza': '35,00' };
const MASTER = { 'Corte + Barba + Sobrancelhas': '40,00', 'Corte + Barba + Sobrancelhas + Limpeza': '60,00' };
const MSG = 'Olá! Conheci a Arcanjo Barbearia pelo site e gostaria de saber mais sobre os serviços e horários disponíveis.';
const din = (x) => 'R$ ' + x.toFixed(2).replace('.', ',');
const modelo = (itens) => `Olá! 👋 Vim pelo site da *Arcanjo Barbearia* e gostaria de agendar um atendimento.\n\n✂️ *Meu pedido:*\n${itens.map(([n, r]) => `• ${n}: ${din(r)}`).join('\n')}\n\n💰 *Valor total: ${din(itens.reduce((t, i) => t + i[1], 0))}*\n\n📅 Gostaria de saber quais horários estão disponíveis.\n\nAguardo retorno! 💈`;
const b = await chromium.launch({ channel: 'chrome' });
async function abrir(o = {}) {
  const { hora, intro, ...ctx } = o;
  const c = await b.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'no-preference', ...ctx });
  const p = await c.newPage(); p.erros = []; if (!intro) await p.addInitScript(() => sessionStorage.setItem('abertura', 'vista'));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && p.erros.push(m.text()));
  p.on('pageerror', (e) => p.erros.push(e.message));
  p.on('response', (r) => r.status() >= 400 && p.erros.push(`${r.status()} ${r.url()}`));
  if (hora) await p.clock.setFixedTime(new Date(hora));
  await p.goto(url, { waitUntil: 'load' }); return p;
}
const txt = (s) => s.replace(/\s+/g, ' ').trim();
async function conteudo() {
  const p = await abrir();
  const s = await p.$$eval('[data-servico]', (e) => e.map((x) => [x.querySelector('.cartao-nome').textContent, x.querySelector('.cartao-preco').textContent]));
  v(s.length === 7, '7 serviços'); for (const [n, r] of s) v(r === `R$ ${SERV[n]}`, `serviço ${n}: ${r}`);
  const c = await p.$$eval('.linha', (e) => e.map((x) => [x.querySelector('.linha-nome').textContent, x.querySelector('.linha-preco').textContent]));
  v(c.length === 9, '9 combos'); for (const [n, r] of c) v(r === `R$ ${COMBO[n]}`, `combo ${n}: ${r}`);
  const m = await p.$$eval('.mestre', (e) => e.map((x) => [[...x.querySelectorAll('h3 span')].map((i) => i.textContent).join(' + '), x.querySelector('strong').textContent]));
  v(m.length === 2, '2 masters'); for (const [n, r] of m) v(r === `R$ ${MASTER[n]}`, `master ${n}: ${r}`);
  const h = txt(await p.textContent('#horarios'));
  for (const t of ['Segunda a sábado', '08:00 às 12:00', 'Intervalo para almoço', '12:00 às 13:30', '13:30 às 18:00', 'Domingo']) v(h.includes(t), `horário: ${t}`);
  v(txt(await p.textContent('#localizacao')).includes('Rua Travessa do Rosário, 527'), 'endereço');
  const links = await p.$$eval('a[href]', (e) => e.map((a) => [a.getAttribute('href'), a.target]));
  const w = links.filter(([l]) => /wa\.me|whatsapp\.com/.test(l));
  v(w.length >= 6 && w.every(([l, t]) => l.startsWith('https://api.whatsapp.com/send?phone=5583981932866&text=') && t === '_blank'), 'WhatsApp em todos os botões');
  v(w.some(([l]) => decodeURIComponent(l.split('text=')[1]) === MSG), 'mensagem do WhatsApp');
  v(links.some(([l]) => l === 'mailto:thiagoarcanjo2025@gmail.com'), 'e-mail');
  v(links.some(([l]) => l === 'https://www.instagram.com/arcanjo.barbearia/'), 'instagram');
  v(links.some(([l]) => l.startsWith('https://www.google.com/maps/dir/?api=1&destination=Rua%20Travessa%20do%20Ros%C3%A1rio%2C%20527')), 'como chegar');
  for (const [l] of links.filter(([l]) => l.startsWith('#'))) v(await p.$(l) !== null, `âncora ${l}`);
  v(await p.$$eval('h1', (e) => e.length) === 1, 'um h1');
  v(!p.erros.length, 'console: ' + p.erros.join(' | '));
}
async function pedido() {
  const num = (x) => +x.replace(',', '.');
  await Promise.all([{}, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }].map(async (o, k) => {
    const p = await abrir(o), q = k ? 'celular' : 'computador', sv = (s) => `[data-servico=${s}]`, cb = (s) => `[data-combo="${s}"]`;
    const link = async (s = '[data-pedido-link]') => decodeURIComponent((await p.getAttribute(s, 'href')).split('text=')[1]), val = () => p.textContent('[data-pedido-valor]');
    const confere = async (itens, n) => { const t = din(itens.reduce((a, i) => a + i[1], 0)); v(await val() === t, `${q} ${n}: ${await val()} em vez de ${t}`); v(await link() === modelo(itens), `${q} mensagem ${n}`); v(await p.locator('[data-tirar]').count() === itens.length, `${q} itens na barra ${n}`); };
    v(await p.isHidden('[data-pedido]'), `${q} barra começa fechada`);
    // Sem escolha, nenhum botão "Agendar" abre o WhatsApp
    let abriu = 0; p.context().on('page', () => abriu++);
    for (let i = 0; i < await p.locator('[data-agendar]').count(); i++) { const a = p.locator('[data-agendar]').nth(i); if (!await a.isVisible()) continue; await a.click(); await p.waitForTimeout(700); v((await p.textContent('[data-escolha]')).includes('pelo menos um') && await p.$eval('#servicos', (e) => Math.abs(e.getBoundingClientRect().top) < innerHeight), `${q} agendar ${i} leva aos serviços`); await p.evaluate(() => { document.querySelector('[data-escolha]').textContent = ''; scrollTo(0, 0); }); }
    v(!abriu, `${q} WhatsApp não abre sem serviço`);
    for (const [i, [n, r]] of Object.entries(SERV).entries()) { const c = p.locator('[data-servico]').nth(i); await c.click(); v(await c.getAttribute('aria-pressed') === 'true', `${q} ${n} marcado`); await confere([[n, num(r)]], n); await c.click(); v(await c.getAttribute('aria-pressed') === 'false' && await p.isHidden('[data-pedido]'), `${q} ${n} desmarcado`); }
    for (const [lista, sel] of [[COMBO, '.linha'], [MASTER, '.mestre .botao']]) for (const [i, [n, r]] of Object.entries(lista).entries()) { const c = p.locator(sel).nth(i); await c.click(); await confere([['Combo ' + n, num(r)]], n); await c.click(); }
    // Exemplo do usuário: 20 + 8 = 28, sem desconto automático, com a troca oferecida
    await p.click(sv('corte')); await p.click(sv('sobrancelhas')); await confere([['Corte', 20], ['Sobrancelhas', 8]], 'corte e sobrancelhas');
    v((await p.textContent('[data-pedido-dica] span')) === 'Combo Corte + Sobrancelhas: R$ 3,00 a menos.', `${q} oferta do combo`);
    await p.waitForTimeout(700); // entrada da barra
    v(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await p.$eval('[data-pedido-link]', (e) => { const r = e.getBoundingClientRect(); return r.right <= innerWidth && r.bottom <= innerHeight; }), `${q} barra cabe na tela`);
    v(await p.$eval('.pedido', (e) => e.offsetHeight <= innerHeight * 0.28), `${q} barra não toma a tela`);
    await p.click('[data-trocar]'); await confere([['Combo Corte + Sobrancelhas', 25]], 'troca pelo combo'); v(await p.isHidden('[data-pedido-dica]'), `${q} oferta some`);
    // Serviço que já está no combo não entra de novo
    v(await p.getAttribute(sv('corte'), 'aria-disabled') === 'true' && await p.isVisible(sv('corte') + ' .cartao-incluso'), `${q} corte aparece incluído`);
    await p.locator(sv('corte')).click({ force: true }); await confere([['Combo Corte + Sobrancelhas', 25]], 'corte repetido'); v((await p.textContent('[data-pedido-aviso]')).includes('já está incluído'), `${q} avisa repetição`);
    // Combo que cruza com outro substitui; combo sem cruzamento soma
    await p.click(cb('corte,luzes')); await confere([['Combo Corte + Luzes', 80]], 'combo substitui combo');
    await p.click(cb('barba,sobrancelhas')); await confere([['Combo Corte + Luzes', 80], ['Combo Barba + Sobrancelhas', 25]], 'dois combos sem repetição');
    v(await link('.abertura [data-agendar]') === await link(), `${q} botão da abertura leva o pedido`);
    await p.locator('[data-tirar]').first().click(); await confere([['Combo Barba + Sobrancelhas', 25]], 'tirar pela barra');
    await p.click('[data-limpar]'); v(await p.isHidden('[data-pedido]') && await p.getAttribute(sv('barba'), 'aria-disabled') === null, `${q} limpar`);
    for (const s of ['corte', 'barba', 'sobrancelhas', 'pigmentacao', 'limpeza', 'luzes', 'platinado']) await p.click(sv(s));
    await confere(Object.entries(SERV).map(([n, r]) => [n, num(r)]), 'todos os avulsos'); v(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${q} sete itens sem estouro`);
    await p.locator(cb('corte,barba,sobrancelhas')).click(); v(await val() === 'R$ 240,00', `${q} master substitui três avulsos: ${await val()}`);
    v(!p.erros.length, `${q} console pedido: ${p.erros.join(' | ')}`); await p.context().close();
  }));
  const p = await abrir();
  await p.click('[data-foto="0"]'); v(await p.isVisible('.ampliada img'), 'galeria abre'); const a = await p.getAttribute('.ampliada img', 'src');
  await p.keyboard.press('ArrowRight'); v(await p.getAttribute('.ampliada img', 'src') !== a, 'galeria avança'); await p.keyboard.press('Escape'); v(await p.isHidden('.ampliada'), 'galeria fecha');
  v(!p.erros.length, 'console pedido: ' + p.erros.join(' | '));
}
async function relogio() {
  // Horários em UTC; Mamanguape é UTC-3. 28/12/2026 é segunda, 27/12 é domingo.
  await Promise.all([['2026-12-28T10:59:00Z', 'Fechada agora, abre hoje às 08:00'], ['2026-12-28T11:00:00Z', 'Aberta agora, até 12:00'], ['2026-12-28T15:00:00Z', 'Intervalo de almoço, volta às 13:30'], ['2026-12-28T16:30:00Z', 'Aberta agora, até 18:00'], ['2026-12-28T21:00:00Z', 'Fechada agora, abre amanhã às 08:00'], ['2026-12-27T14:59:00Z', 'Aberta agora, até 12:00'], ['2026-12-27T15:00:00Z', 'Fechada agora, abre amanhã às 08:00']]
    .map(async ([hora, t]) => { const p = await abrir({ hora }); const r = await p.textContent('[data-agora]'); v(r === t, `relógio ${hora}: ${r}`); await p.context().close(); }));
}
async function filme() {
  const p = await abrir(); let quadros = 0; const contar = async () => (quadros = await p.evaluate(() => new Set(performance.getEntriesByType('resource').filter((r) => r.name.includes('/midia/filme/') && r.responseEnd).map((r) => r.name)).size)); await p.waitForTimeout(1500);
  v(await tocando(p), 'vídeo toca');
  const [t, h] = await p.evaluate(() => { const e = document.querySelector('#filme'); return [e.offsetTop, e.offsetHeight - innerHeight]; });
  const ir = async (f) => { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), t + h * f); await p.waitForTimeout(1100); return p.evaluate(() => { const c = document.querySelector('#filme canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = []; for (let i = 0; i < d.length; i += 4001) s.push(d[i]); return s; }); };
  await ir(0); for (let i = 0; i < 100 && await contar() < 144; i++) await p.waitForTimeout(150); v(quadros === 144, `quadros do filme: ${quadros}`); await p.waitForTimeout(500);
  const ida = []; for (const f of [0.1, 0.36, 0.6, 0.9]) ida.push(await ir(f)); const volta = []; for (const f of [0.6, 0.36, 0.1]) volta.push(await ir(f));
  const dif = (x, y) => x.reduce((t, a, i) => t + Math.abs(a - y[i]), 0) / x.length; // média por canal, 0 a 255
  for (let i = 0; i < 3; i++) { v(dif(ida[i], ida[i + 1]) > 3, `filme avança ${i}`); v(dif(ida[i], volta[2 - i]) < 1, `filme volta igual ${i}: ${dif(ida[i], volta[2 - i])}`); }
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(300);
  await p.click('[data-movimento]'); v(await p.$eval('[data-video]', (x) => x.paused) && await p.isVisible('.cena img'), 'pausar movimento');
  await p.click('[data-movimento]'); v(await p.isVisible('#filme canvas'), 'religar movimento');
  p.erros = p.erros.filter((e) => !e.includes('willReadFrequently')); // aviso causado pela leitura de pixels deste teste
  v(!p.erros.length, 'console filme: ' + p.erros.join(' | '));
}
async function larguras() {
  await Promise.all([[320, 640], [360, 740], [390, 844], [768, 1024], [844, 390], [1024, 768], [1920, 1080]].map(async ([width, height]) => {
    const p = await abrir({ viewport: { width, height }, isMobile: width < 900, hasTouch: width < 900 }); const n = `${width}x${height}`;
    v(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} sem estouro lateral`);
    const fora = await p.evaluate(() => [...document.querySelectorAll('h1,h2,h3,.botao,.parte,.cartao span,.linha span,strong,dd,address,.canais a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.className + ':' + e.textContent.slice(0, 20)));
    v(!fora.length, `${n} fora da tela: ${fora.join(', ')}`);
    const apertado = await p.evaluate(() => [...document.querySelectorAll('.cartao')].filter((c) => { const k = c.getBoundingClientRect(), faixa = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, n = faixa(c.querySelector('.cartao-nome')), r = faixa(c.querySelector('.cartao-preco')), m = c.querySelector('.cartao-marca').getBoundingClientRect(); const bate = (a) => m.width && a.right > m.left - 3 && a.left < m.right && a.bottom > m.top && a.top < m.bottom; return n.right > k.right - 8 || r.right > k.right - 8 || bate(n) || bate(r); }).map((c) => c.dataset.servico));
    v(!apertado.length, `${n} cartão apertado: ${apertado.join(', ')}`);
    const hero = await p.evaluate(() => { const t = document.querySelector('.topo').getBoundingClientRect().bottom, l = document.querySelector('.emblema-caixa').getBoundingClientRect().top, b = document.querySelector('.abertura .botao').getBoundingClientRect().bottom; return [l >= t - 1, b <= innerHeight]; });
    v(hero[0], `${n} logo sob o menu`); v(hero[1], `${n} botão principal visível na 1ª tela`);
    if (width <= 1000) { await p.click('.menu-botao'); v(await p.isVisible('#menu a[href="#horarios"]'), `${n} menu abre`); await p.click('#menu a[href="#horarios"]'); v(await p.isHidden('#menu a[href="#horarios"]'), `${n} menu fecha`); }
    v(!p.erros.length, `${n} console: ${p.erros.join(' | ')}`); await p.context().close();
  }));
}
async function aberturaDaMarca() {
  const tem = (p) => p.evaluate(() => document.documentElement.classList.contains('intro')), op = (p, s) => p.$eval(s, (e) => +getComputedStyle(e).opacity);
  await Promise.all([[1366, 768], [390, 844]].map(async ([width, height]) => {
    const n = `abertura ${width}`, p = await abrir({ intro: true, viewport: { width, height } });
    v(await tem(p) && await op(p, '.abertura-base') === 0, `${n} começa`);
    await p.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 6000 }); await p.waitForTimeout(1500);
    v(await op(p, '.abertura-base') === 1 && await op(p, '.topo') === 1 && await op(p, '.parte-slogan') === 0, `${n} termina na página`); v(await tocando(p), `${n} vídeo de fundo toca depois dela`);
    await p.reload(); await p.waitForTimeout(300); v(!await tem(p), `${n} não repete na mesma visita`); v(!p.erros.length, `${n} console: ${p.erros.join(' | ')}`);
    const r = await abrir({ intro: true, viewport: { width, height } }); await r.mouse.wheel(0, 300); v(await r.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 1000 }).then(() => true, () => false), `${n} rolar pula`); // bem antes dos 3,7 s da abertura
    const k = await abrir({ intro: true, viewport: { width, height } }); await k.click('[data-pular]'); await k.waitForTimeout(100); v(!await tem(k), `${n} botão pula`);
  }));
}
const tocando = (p) => p.waitForFunction(() => { const x = document.querySelector('[data-video]'); return !x.paused && x.currentTime > 0; }, null, { timeout: 9000 }).then(() => true, () => false);
async function reservas() {
  const r = await abrir({ reducedMotion: 'reduce' }); await r.waitForTimeout(600);
  v(await r.textContent('[data-movimento]') === 'Ativar movimento' && await r.$eval('[data-video]', (x) => !x.src), 'movimento reduzido não baixa vídeo'); v(await r.isVisible('.cena h2'), 'cenas paradas visíveis');
  await r.click('[data-movimento]'); v(await tocando(r), 'pessoa pode ligar o movimento');
  const s = await abrir({ javaScriptEnabled: false }); v(await s.isVisible('.cartao-preco') && await s.isVisible('.dia dd') && await s.isVisible('.cena h2'), 'sem JavaScript o conteúdo aparece');
}
await Promise.all([conteudo(), pedido(), relogio(), filme(), larguras(), reservas(), aberturaDaMarca()].map((x) => x.catch((e) => falhas.push('QUEBROU ' + e.message.slice(0, 400)))));
await b.close();
console.log(`${ok} verificações ok, ${falhas.length} falhas`); falhas.forEach((f) => console.log(' - ' + f)); process.exit(falhas.length ? 1 : 0);
