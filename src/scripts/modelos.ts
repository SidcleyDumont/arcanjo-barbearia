/* Vídeo dos cortes. A imagem parada é o primeiro quadro e fica por cima do vídeo: aparece com o movimento
   desligado, enquanto o vídeo não toca e na emenda do laço, para o último corte não saltar para o primeiro. */
export function iniciarModelos(caixa: HTMLElement, podeMover: () => boolean) {
  const video = caixa.querySelector('video')!;
  let perto = false, naTela = false;
  function atualizar() {
    const pode = podeMover();
    if (pode && perto && !video.src) { video.preload = 'auto'; video.src = video.dataset.src!; }
    if (!pode || !naTela || document.hidden) { video.pause(); return; }
    if (video.src && video.paused) video.play().catch(() => {}); // autoplay recusado: a imagem continua no lugar
  }
  video.muted = true;
  video.addEventListener('playing', () => caixa.classList.add('tocando'));
  video.addEventListener('timeupdate', () => caixa.classList.toggle('emenda', video.duration - video.currentTime < 0.65));
  // Há versão do motor do Safari que volta ao início do laço e para ali: religa, se ainda puder tocar
  for (const ev of ['seeked', 'ended']) video.addEventListener(ev, () => { if (video.paused && (video.ended || video.currentTime < 0.2)) atualizar(); });
  new IntersectionObserver(([e]) => { perto = e.isIntersecting; atualizar(); }, { rootMargin: '700px 0px' }).observe(caixa);
  new IntersectionObserver(([e]) => { naTela = e.isIntersecting; atualizar(); }, { threshold: 0.2 }).observe(caixa);
  return { atualizar };
}
