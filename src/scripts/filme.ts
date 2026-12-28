// Filme da rolagem: quatro cenas, trocadas por um corte diagonal de navalha. Ida e volta usam o mesmo progresso.
const CENAS = 4, QUADROS = 36, CORTE = 0.22;
const limitar = (v: number) => Math.min(1, Math.max(0, v));
const suave = (v: number) => { const x = limitar(v); return x * x * (3 - 2 * x); };

export function iniciarFilme(secao: HTMLElement) {
  const palco = secao.querySelector<HTMLElement>('.filme-palco')!, tela = secao.querySelector('canvas')!, ctx = tela.getContext('2d')!;
  const textos = [...secao.querySelectorAll<HTMLElement>('.cena-texto')], cenas = [...secao.querySelectorAll<HTMLElement>('.cena')];
  const sombra = secao.querySelector<HTMLElement>('.filme-sombra')!;
  const imgs: (HTMLImageElement | undefined)[][] = Array.from({ length: CENAS }, () => new Array(QUADROS));
  let pasta = '', raf = 0, perto = false, atual = 0, ultimo = '';
  const ligado = () => document.documentElement.classList.contains('mov');

  function carregar() {
    const p = matchMedia('(max-width: 760px) and (orientation: portrait)').matches ? 'p' : 'g';
    if (pasta) return;
    pasta = p;
    const leve = p === 'p' || (navigator as any).connection?.saveData;
    const fila: [number, number][] = [], vistos = new Set<string>();
    for (const passo of leve ? [12, 4, 2] : [12, 4, 2, 1]) for (let c = 0; c < CENAS; c++) for (let q = 0; q < QUADROS; q += passo) { const k = `${c}-${q}`; if (!vistos.has(k)) { vistos.add(k); fila.push([c, q]); } }
    const proximo = () => {
      const x = fila.shift(); if (!x) return;
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { imgs[x[0]][x[1]] = im; ultimo = ''; proximo(); };
      im.onerror = proximo;
      im.src = `/midia/filme/${pasta}/${x[0] + 1}-${String(x[1] + 1).padStart(2, '0')}.webp`;
    };
    for (let i = 0; i < 6; i++) proximo();
  }
  function quadro(c: number, s: number) {
    const alvo = Math.round(limitar((s - c + CORTE) / (1 + CORTE)) * (QUADROS - 1));
    for (let d = 0; d < QUADROS; d++) { const im = imgs[c][alvo - d] || imgs[c][alvo + d]; if (im) return im; }
  }
  function pintar(im: HTMLImageElement | undefined) {
    if (!im) return;
    const W = tela.width, H = tela.height, e = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    ctx.drawImage(im, (W - im.naturalWidth * e) / 2, (H - im.naturalHeight * e) / 2, im.naturalWidth * e, im.naturalHeight * e);
  }
  function desenhar(s: number) {
    const c = Math.min(CENAS - 1, Math.floor(s)), u = s - c, W = tela.width, H = tela.height;
    const chave = `${s.toFixed(4)}|${W}|${H}`; if (chave === ultimo) return; ultimo = chave;
    ctx.fillStyle = '#0b0a08'; ctx.fillRect(0, 0, W, H);
    pintar(quadro(c, s));
    const k = c < CENAS - 1 ? suave((u - (1 - CORTE)) / CORTE) : 0;
    if (k > 0) {
      const inc = H * 0.42, x = W + inc - (W + 2 * inc) * k; // a lâmina entra pela direita
      ctx.save(); ctx.beginPath(); ctx.moveTo(x + inc / 2, 0); ctx.lineTo(W + inc * 2, 0); ctx.lineTo(W + inc * 2, H); ctx.lineTo(x - inc / 2, H); ctx.closePath(); ctx.clip();
      ctx.fillRect(0, 0, W, H); pintar(quadro(c + 1, s)); ctx.restore();
      ctx.strokeStyle = '#e6c67e'; ctx.lineWidth = Math.max(2, W / 640); ctx.beginPath(); ctx.moveTo(x + inc / 2, -2); ctx.lineTo(x - inc / 2, H + 2); ctx.stroke();
    }
    textos.forEach((t, i) => {
      const v = s - i, entra = i === 0 ? 1 : suave((v - 0.02) / 0.14), sai = i === CENAS - 1 ? 0 : suave((v - 0.68) / 0.12);
      const o = v < 0 && i ? 0 : entra * (1 - sai);
      t.style.opacity = String(o); t.style.transform = `translateY(${((1 - entra) - sai) * 28}px)`; t.style.visibility = o < 0.02 ? 'hidden' : 'visible';
    });
    sombra.dataset.lado = cenas[u > 1 - CORTE / 2 && c < CENAS - 1 ? c + 1 : c].dataset.lado;
  }
  function medir() { const d = Math.min(devicePixelRatio || 1, 1.5); tela.width = Math.round(palco.clientWidth * d); tela.height = Math.round(palco.clientHeight * d); ultimo = ''; }
  function passo() {
    raf = 0; if (!ligado() || !perto) return;
    const r = secao.getBoundingClientRect(), alvo = limitar(-r.top / Math.max(1, r.height - palco.clientHeight)) * CENAS * 0.9999;
    atual += (alvo - atual) * 0.2; if (Math.abs(alvo - atual) < 0.0008) atual = alvo;
    desenhar(atual); raf = requestAnimationFrame(passo);
  }
  function atualizar() {
    if (!ligado()) { textos.forEach((t) => t.removeAttribute('style')); return; }
    medir(); if (perto && !document.documentElement.classList.contains('intro')) { carregar(); if (!raf) raf = requestAnimationFrame(passo); }
  }
  new IntersectionObserver(([e]) => { perto = e.isIntersecting; atualizar(); }, { rootMargin: '80% 0px' }).observe(secao);
  addEventListener('resize', () => ligado() && medir());
  return { atualizar };
}
