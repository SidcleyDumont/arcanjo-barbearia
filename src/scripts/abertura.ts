// Abertura da marca: poeira dourada, coroa, ARCANJO, BARBEARIA, slogan e passagem para a página.
// Nada trava: rolar, tocar, clicar ou teclar encerra na hora.
const DURACAO = 3700;
export function iniciarAbertura(aoTerminar: () => void) {
  const raiz = document.documentElement;
  const luz = document.querySelector<HTMLVideoElement>('[data-luz]')!, tela = document.querySelector<HTMLCanvasElement>('[data-poeira]')!;
  let fim = 0, raf = 0;
  const eventos = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll'] as const;
  function encerrar() {
    clearTimeout(fim); eventos.forEach((e) => removeEventListener(e, encerrar));
    raiz.classList.remove('intro');
    try { sessionStorage.setItem('abertura', 'vista'); } catch {}
    aoTerminar();
  }
  function poeira() {
    cancelAnimationFrame(raf);
    const c = tela.getContext('2d')!, d = Math.min(devicePixelRatio || 1, 1.5), W = (tela.width = tela.clientWidth * d), H = (tela.height = tela.clientHeight * d);
    const n = Math.round(Math.min(110, 40 + W / 18)), t0 = performance.now();
    const g = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H * 1.1, r: (0.5 + Math.random() ** 3 * 2.4) * d, v: (8 + Math.random() * 26) * d, f: Math.random() * 6.3, a: 0.25 + Math.random() * 0.75 }));
    const passo = (agora: number) => {
      const t = (agora - t0) / 1000, vida = Math.min(1, t / 0.7) * Math.min(1, Math.max(0, (6.2 - t) / 2));
      c.clearRect(0, 0, W, H); if (vida <= 0 && t > 1) return;
      for (const p of g) {
        const y = (((p.y - p.v * t) % H) + H) % H, x = p.x + Math.sin(t * 0.6 + p.f) * 14 * d;
        c.globalAlpha = vida * p.a * (0.55 + 0.45 * Math.sin(t * 3 + p.f)); c.fillStyle = p.r > 2 * d ? '#ffe3a0' : '#e0ab4c';
        c.beginPath(); c.arc(x, y, p.r, 0, 6.3); c.fill();
      }
      raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
  }
  function tocar(pedida = false) {
    raiz.classList.add('intro');
    poeira();
    if (!luz.src) luz.src = matchMedia('(max-width: 760px)').matches ? '/marca/luz-passagem-p.mp4' : '/marca/luz-passagem.mp4';
    luz.currentTime = 0;
    setTimeout(() => { if (raiz.classList.contains('intro')) luz.play().catch(() => {}); }, 300);
    fim = window.setTimeout(encerrar, DURACAO);
    // o clique que pediu a abertura não pode encerrá-la
    setTimeout(() => { if (raiz.classList.contains('intro')) eventos.forEach((e) => addEventListener(e, encerrar, { passive: true })); }, pedida ? 250 : 0);
  }
  return { tocar, encerrar: () => { cancelAnimationFrame(raf); tela.getContext('2d')!.clearRect(0, 0, tela.width, tela.height); encerrar(); } };
}
