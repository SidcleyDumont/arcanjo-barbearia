// Celular, só com toque. Uso: node testes/celular.mjs [pasta-dos-prints]. MOTOR=webkit usa o motor do Safari (precisa estar instalado).
import * as pw from 'playwright-core';
const url = process.env.URL_SITE || 'http://localhost:4322/', motor = process.env.MOTOR || 'chromium', pasta = process.argv[2];
const b = await pw[motor].launch(motor === 'chromium' ? { channel: 'chrome' } : {});
let ok = 0; const falhas = []; const v = (c, n) => { c ? ok++ : falhas.push(n); };
const SECOES = ['#inicio', '#filme', '#essencia', '#servicos', '#combos', '#combos-master', '#galeria', '#horarios', '#localizacao', '#contato', '.rodape'];
await Promise.all([[360, 640], [375, 667], [390, 844], [430, 932]].map(async ([width, height]) => {
  const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'no-preference' }), p = await c.newPage(), n = `${width}px`, erros = [];
  try {
    p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => m.type() === 'error' && erros.push(m.text())); p.on('response', (r) => r.status() >= 400 && erros.push(r.status() + ' ' + r.url()));
    const foto = async (k) => pasta && p.screenshot({ path: `${pasta}/${width}-${k}.jpg`, type: 'jpeg', quality: 75, scale: 'css' });
    const ir = async (s, d = 0) => { await p.evaluate(([s, d]) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - d, behavior: 'instant' }), [s, d]); };
    // Abertura: a logo cabe, um toque pula, e ela termina sozinha
    await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('.parte-slogan', { state: 'attached' }); await p.waitForTimeout(2900); await foto('00-abertura');
    v(await p.$$eval('.parte', (e) => e.every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })), `${n} logo da abertura inteira na tela`);
    await p.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 8000 }); await p.waitForTimeout(1300);
    for (const [i, s] of SECOES.entries()) { await ir(s, i ? 74 : 0); await p.waitForTimeout(s === '#filme' ? 1500 : 1000); await foto(`${String(i + 1).padStart(2, '0')}-${s.slice(1)}`); }
    // Página inteira: estouro, corte, deformação, alvos de toque e vazios
    const r = await p.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden],.so-leitor,dialog:not([open])'); };
      const nome = (e) => (e.className?.baseVal ?? e.className ?? '').toString().slice(0, 28) + ':' + (e.textContent || e.alt || '').trim().slice(0, 24);
      const txt = [...document.querySelectorAll('h1,h2,h3,p,a,button,span,strong,dd,dt,address,li')].filter(vis);
      return {
        lateral: document.documentElement.scrollWidth - innerWidth,
        fora: txt.filter((e) => { const r = e.getBoundingClientRect(); return (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.pedido-itens'); }).map(nome),
        cortado: txt.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible' && !e.closest('.pedido-itens')).map(nome),
        deformada: [...document.querySelectorAll('img')].filter((i) => vis(i) && i.naturalWidth && getComputedStyle(i).objectFit === 'fill' && Math.abs(i.clientWidth / i.clientHeight / (i.naturalWidth / i.naturalHeight) - 1) > 0.03).map((i) => i.src.split('/').pop()),
        quebrada: [...document.querySelectorAll('img')].filter((i) => vis(i) && i.complete && !i.naturalWidth).map((i) => i.src),
        alvo: [...document.querySelectorAll('a,button')].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 40 || r.width < 40; }).map((e) => nome(e) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)),
        miudo: [...new Set(txt.filter((e) => e.children.length === 0 && parseFloat(getComputedStyle(e).fontSize) < 14).map(nome))],
        altura: Math.round(document.documentElement.scrollHeight / innerHeight * 10) / 10,
      };
    });
    v(r.lateral <= 0, `${n} rolagem lateral de ${r.lateral}px`);
    for (const k of ['fora', 'cortado', 'deformada', 'quebrada', 'alvo', 'miudo']) v(!r[k].length, `${n} ${k}: ${r[k].join(' | ')}`);
    // O botão verde não pode ficar sobre texto, preço ou botão em nenhum ponto da página
    const cobre = await p.evaluate(async () => {
      const f = document.querySelector('.flutuante'), ruins = new Set();
      for (let y = 0; y < document.body.scrollHeight; y += Math.round(innerHeight / 5)) {
        scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 380));
        if (getComputedStyle(f).visibility === 'hidden') continue;
        const a = f.getBoundingClientRect();
        for (const e of document.querySelectorAll('h1,h2,h3,p,.botao,strong,dd,dt,address,.cartao span,.linha span,.canais a')) {
          if (e.closest('.topo,[hidden],dialog,.pedido,.so-leitor')) continue;
          if (e.closest('.cena-texto') && +getComputedStyle(e.closest('.cena-texto')).opacity < 0.3) continue;
          const g = document.createRange(); g.selectNodeContents(e);
          if ([...g.getClientRects()].some((r) => r.width > 2 && r.right > a.left + 6 && r.left < a.right - 6 && r.bottom > a.top + 6 && r.top < a.bottom - 6)) ruins.add((e.textContent || '').trim().slice(0, 26));
        }
      }
      return [...ruins];
    });
    v(!cobre.length, `${n} botão verde cobre: ${cobre.join(' | ')}`);
    // Toque: um elemento só conta se nada estiver por cima dele
    const tocar = async (s) => { await p.locator(s).first().scrollIntoViewIfNeeded(); await p.locator(s).first().tap({ timeout: 5000 }); };
    const val = () => p.textContent('[data-pedido-valor]'), msg = async () => new URL(await p.getAttribute('[data-pedido-link]', 'href')).searchParams.get('text');
    await ir('#inicio'); await p.waitForTimeout(300); await p.locator('.abertura [data-agendar]').tap(); await p.waitForTimeout(1200);
    v(await p.isVisible('.escolha-aviso:not(:empty)') && c.pages().length === 1, `${n} agendar sem serviço orienta e não abre o WhatsApp`); await foto('20-sem-servico');
    await tocar('[data-servico=corte]'); await tocar('[data-servico=sobrancelhas]'); await p.waitForTimeout(700); v(await val() === 'R$ 28,00', `${n} soma 28`); await foto('21-soma');
    const barra = await p.evaluate(() => { const g = (s) => document.querySelector(s).getBoundingClientRect(), b = g('.pedido'), l = g('[data-pedido-link]'), t = g('[data-pedido-valor]'); const livre = (r) => { const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e?.closest('.pedido'); }; return { pct: b.height / innerHeight, dentro: l.bottom <= innerHeight && l.right <= innerWidth && t.right <= innerWidth, livre: livre(l) && livre(t), alt: l.height }; });
    v(barra.pct <= 0.28, `${n} barra ocupa ${Math.round(barra.pct * 100)}% da tela`); v(barra.dentro && barra.livre && barra.alt >= 44, `${n} total e botão visíveis e livres`);
    await tocar('[data-trocar]'); v(await val() === 'R$ 25,00', `${n} troca pelo combo`);
    await tocar('[data-combo="barba,limpeza"]'); v(await val() === 'R$ 60,00', `${n} dois combos`); await p.waitForTimeout(400); await foto('22-combos');
    await tocar('.mestre-2 [data-combo]'); v(await val() === 'R$ 60,00' && await p.locator('[data-tirar]').count() === 1, `${n} master substitui`); await foto('23-master');
    v(await msg() === 'Olá! 👋 Vim pelo site da *Arcanjo Barbearia* e gostaria de agendar um atendimento.\n\n✂️ *Meu pedido:*\n• Combo Corte + Barba + Sobrancelhas + Limpeza: R$ 60,00\n\n💰 *Valor total: R$ 60,00*\n\n📅 Gostaria de saber quais horários estão disponíveis.\n\nAguardo retorno! 💈', `${n} mensagem`);
    const [w] = await Promise.all([c.waitForEvent('page', { timeout: 8000 }), p.locator('[data-pedido-link]').tap()]); await w.waitForURL(/whatsapp\.com/, { timeout: 15000, waitUntil: 'commit' }).catch(() => {}); v(/whatsapp\.com\/send/.test(w.url()) && /5583981932866/.test(w.url()) && !/%EF%BF%BD/i.test(w.url()), `${n} toque abre o WhatsApp: ${w.url().slice(0, 70)}`); await w.close();
    // Fim da página com a barra aberta: nada escondido atrás dela
    await p.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' })); await p.waitForTimeout(500); v(await p.evaluate(() => [...document.querySelectorAll('.rodape p')].at(-1).getBoundingClientRect().bottom <= document.querySelector('.pedido').getBoundingClientRect().top), `${n} rodapé livre da barra`); await foto('24-fim');
    await p.locator('[data-limpar]').tap(); v(await p.isHidden('[data-pedido]'), `${n} limpar`);
    await tocar('.menu-botao'); await p.waitForTimeout(300); await foto('25-menu'); await p.locator('#menu a[href="#horarios"]').tap(); await p.waitForTimeout(1200); v(await p.$eval('#horarios', (e) => { const t = e.getBoundingClientRect().top; return t > -40 && t < innerHeight / 2; }) && await p.isHidden('#menu a[href="#horarios"]'), `${n} menu leva aos horários`);
    await tocar('[data-foto="1"]'); await p.waitForTimeout(400); v(await p.isVisible('.ampliada img'), `${n} galeria amplia`); await foto('26-galeria'); const a = await p.getAttribute('.ampliada img', 'src'); await p.locator('[data-proxima]').tap(); v(await p.getAttribute('.ampliada img', 'src') !== a, `${n} galeria avança`); await p.locator('[data-fechar]').tap(); v(await p.isHidden('.ampliada img'), `${n} galeria fecha`);
    v(!erros.length, `${n} erros: ${erros.join(' | ')}`); console.log(n, 'altura da página:', r.altura, 'telas; barra', Math.round(barra.pct * 100) + '%');
  } catch (e) { falhas.push(`${n} QUEBROU ${e.message.slice(0, 300)}`); }
  await c.close();
}));
await b.close(); console.log(`${motor}: ${ok} ok, ${falhas.length} falhas`); falhas.forEach((f) => console.log(' - ' + f)); process.exit(falhas.length ? 1 : 0);
