import { reais, turnos, whats, mensagemPedido } from '../data/negocio';
import { alternar, inclusoEm, item, sugestao, total, type Item } from '../data/selecao';
import { iniciarFilme } from './filme';
import { iniciarAbertura } from './abertura';
import { iniciarModelos } from './modelos';

const raiz = document.documentElement;
const $ = <T extends Element = HTMLElement>(s: string, e: ParentNode = document) => e.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, e: ParentNode = document) => [...e.querySelectorAll<T>(s)];
const movendo = () => raiz.classList.contains('mov');

/* Movimento: respeita o sistema, mas deixa a pessoa escolher */
const video = $<HTMLVideoElement>('[data-video]');
const chave = $<HTMLButtonElement>('[data-movimento]');
const filme = iniciarFilme($('#filme'));
const modelos = iniciarModelos($('[data-modelos]'), () => movendo() && !raiz.classList.contains('intro'));
const abertura = iniciarAbertura(() => aplicar());
let videoNaTela = true;
function tocar() {
  // Durante a abertura a rede fica só para ela: o vídeo de fundo e o filme esperam
  if (!movendo() || !videoNaTela || document.hidden || raiz.classList.contains('intro')) return video.pause();
  if (!video.src) video.src = matchMedia('(max-width: 760px) and (orientation: portrait)').matches ? '/midia/abertura-p.mp4' : '/midia/abertura-g.mp4';
  video.play().catch(() => {}); // autoplay recusado: a imagem fixa continua no lugar
}
video.addEventListener('playing', () => video.classList.add('tocando'));
function aplicar() {
  chave.textContent = movendo() ? 'Pausar movimento' : 'Ativar movimento';
  tocar(); filme.atualizar(); modelos.atualizar();
}
chave.hidden = false;
chave.addEventListener('click', () => {
  raiz.classList.toggle('mov');
  try { localStorage.setItem('movimento', movendo() ? 'sim' : 'nao'); } catch {}
  if (movendo() && scrollY < 80) abertura.tocar(true); else if (!movendo()) abertura.encerrar();
  aplicar();
});
new IntersectionObserver(([e]) => { videoNaTela = e.isIntersecting; tocar(); }).observe($('#inicio'));
document.addEventListener('visibilitychange', () => { tocar(); modelos.atualizar(); });
if (raiz.classList.contains('intro')) abertura.tocar();
if (document.readyState === 'complete') aplicar(); else addEventListener('load', aplicar, { once: true });

/* Entradas: uma vez, só apresentação */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
$$('[data-surgir],[data-cortar]').forEach((el) => io.observe(el));

/* Anel de luz do vídeo do cliente em volta da logo, uma vez, quando a seção aparece */
const anel = $<HTMLVideoElement>('[data-anel]');
new IntersectionObserver(([e], o) => { if (e.isIntersecting && movendo()) { anel.play().catch(() => {}); o.disconnect(); } }, { threshold: 0.7 }).observe(anel);

anel.addEventListener('ended', () => anel.remove());

/* Topo e menu */
const topo = $('#topo'), menuBotao = $<HTMLButtonElement>('.menu-botao'), flutuante = $('.flutuante');
let contatoNaTela = false;
const rolar = () => {
  topo.classList.toggle('rolou', scrollY > 30);
  flutuante.classList.toggle('visivel', scrollY > innerHeight * 0.7 && !contatoNaTela && !raiz.classList.contains('com-pedido'));
};
addEventListener('scroll', rolar, { passive: true });
new IntersectionObserver(([e]) => { contatoNaTela = e.isIntersecting; rolar(); }, { threshold: 0.35 }).observe($('#contato'));
// No celular o botão verde sai da frente de textos, preços e horários ("Agendar" segue fixo no topo)
const naFrente = new Map<Element, boolean>();
const livrar = new IntersectionObserver((es) => {
  es.forEach((e) => naFrente.set(e.target, e.isIntersecting));
  raiz.classList.toggle('sem-flutuante', [...naFrente.values()].some(Boolean));
}, { rootMargin: '-82% 0px 0px 0px' });
$$('.cartoes, .linhas, .cabeca, .mestre, .cena-texto, .essencia-texto, .modelos, .dia, .local-grade > :first-child, .rodape').forEach((e) => livrar.observe(e));
const menu = (abrir: boolean) => { topo.classList.toggle('aberto', abrir); menuBotao.setAttribute('aria-expanded', String(abrir)); menuBotao.textContent = abrir ? 'Fechar' : 'Menu'; };
menuBotao.addEventListener('click', () => menu(!topo.classList.contains('aberto')));
$$('#menu a').forEach((a) => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && topo.classList.contains('aberto')) { menu(false); menuBotao.focus(); } });

/* Escolha de serviços: avulsos somam, combos têm preço próprio e nada é cobrado duas vezes (regras em data/selecao.ts) */
let lista: Item[] = [];
const pedido = $('[data-pedido]'), linkPedido = $<HTMLAnchorElement>('[data-pedido-link]'), faltaEscolher = $('[data-escolha]');
const agendar = $$<HTMLAnchorElement>('[data-agendar]'), semPedido = agendar[0].href;
new ResizeObserver(() => raiz.style.setProperty('--pedido', `${pedido.offsetHeight}px`)).observe(pedido);
function mostrar(aviso = '') {
  $$('[data-servico]').forEach((b) => {
    const dentro = !!inclusoEm(lista, b.dataset.servico!);
    b.setAttribute('aria-pressed', String(lista.includes(item(b.dataset.servico!))));
    b.classList.toggle('incluso', dentro); b.toggleAttribute('aria-disabled', dentro); if (dentro) b.setAttribute('aria-disabled', 'true');
  });
  $$('[data-combo]').forEach((b) => { const on = lista.includes(item(b.dataset.combo!)); b.setAttribute('aria-pressed', String(on)); if (b.classList.contains('botao')) { b.textContent = on ? 'Combo escolhido' : 'Escolher este combo'; b.setAttribute('aria-label', `${b.textContent}: ${b.dataset.nome}`); } });
  const link = lista.length ? whats(mensagemPedido(lista)) : semPedido;
  agendar.forEach((a) => (a.href = link)); linkPedido.href = link;
  raiz.classList.toggle('com-pedido', lista.length > 0);
  pedido.hidden = !lista.length; rolar();
  if (!lista.length) return;
  faltaEscolher.textContent = '';
  $('[data-pedido-itens]').replaceChildren(...lista.map((i) => {
    const li = document.createElement('li'), b = document.createElement('button'), v = document.createElement('b');
    b.type = 'button'; b.dataset.tirar = i.id; v.textContent = reais(i.preco); b.setAttribute('aria-label', `Tirar ${i.nome}, ${reais(i.preco)}`);
    b.append(i.nome + ' ', v); li.append(b); return li;
  }));
  const valor = reais(total(lista)), s = sugestao(lista), dica = $('[data-pedido-dica]'), av = $('[data-pedido-aviso]');
  $('[data-pedido-valor]').textContent = valor;
  av.textContent = aviso; av.hidden = !aviso;
  dica.hidden = !s;
  const oferta = s ? `Combo ${s.combo.nome}: ${reais(s.menos)} a menos.` : '';
  $('span', dica).textContent = oferta; if (s) $('[data-trocar]').dataset.trocar = s.combo.id;
  $('[data-pedido-status]').textContent = `${aviso} ${lista.map((i) => i.nome).join(', ')}. Total ${valor}. ${oferta}`.trim();
}
const mudar = (id: string) => { const r = alternar(lista, item(id)); lista = r.lista; mostrar(r.aviso); };
const voltarAoInicio = () => $('[data-servico]').focus({ preventScroll: true });
$$('[data-servico]').forEach((b) => b.addEventListener('click', () => mudar(b.dataset.servico!)));
$$('[data-combo]').forEach((b) => b.addEventListener('click', () => mudar(b.dataset.combo!)));
$('[data-trocar]').addEventListener('click', (e) => { mudar((e.currentTarget as HTMLElement).dataset.trocar!); linkPedido.focus(); });
$('[data-pedido-itens]').addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-tirar]'); if (!b) return;
  mudar(b.dataset.tirar!); if (lista.length) $('[data-tirar]').focus(); else voltarAoInicio();
});
$('[data-limpar]').addEventListener('click', () => { lista = []; mostrar(); voltarAoInicio(); });
// Sem nada escolhido, "Agendar" leva à lista em vez de abrir um pedido vazio
agendar.forEach((a) => a.addEventListener('click', (e) => {
  if (lista.length) return;
  e.preventDefault(); menu(false);
  faltaEscolher.textContent = 'Escolha pelo menos um serviço ou combo para agendar.';
  $('#servicos').scrollIntoView(); $('[data-servico]').focus({ preventScroll: true });
}));

/* Aberto agora, pelo relógio de Mamanguape */
const hora = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function agora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Fortaleza', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), min = +p.hour * 60 + +p.minute;
  const aberto = turnos[dia].find(([a, b]) => min >= a && min < b), depois = turnos[dia].find(([a]) => a > min);
  const almoco = !aberto && depois && min >= 720;
  const el = $('[data-agora]');
  el.textContent = aberto ? `Aberta agora, até ${hora(aberto[1])}` : almoco ? `Intervalo de almoço, volta às ${hora(depois![0])}` : depois ? `Fechada agora, abre hoje às ${hora(depois[0])}` : 'Fechada agora, abre amanhã às 08:00';
  el.classList.toggle('aberta', !!aberto); el.hidden = false;
  $$('[data-dias]').forEach((d) => d.classList.toggle('hoje', d.dataset.dias!.split(',').includes(String(dia))));
}
agora(); setInterval(agora, 30000);

/* Galeria ampliada */
const quadros = $$<HTMLButtonElement>('[data-foto]'), dlg = $<HTMLDialogElement>('.ampliada'), grande = $<HTMLImageElement>('img', dlg);
let atual = 0;
const ver = (i: number) => { atual = (i + quadros.length) % quadros.length; grande.src = quadros[atual].dataset.grande!; grande.alt = $<HTMLImageElement>('img', quadros[atual]).alt; };
quadros.forEach((q, i) => q.addEventListener('click', () => { ver(i); dlg.showModal(); }));
$('[data-anterior]').addEventListener('click', () => ver(atual - 1));
$('[data-proxima]').addEventListener('click', () => ver(atual + 1));
$('[data-fechar]').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') ver(atual - 1); if (e.key === 'ArrowRight') ver(atual + 1); });
dlg.addEventListener('close', () => quadros[atual].focus());

/* Mapa do Google só carrega se a pessoa pedir */
const caixa = $('[data-mapa]');
$('button', caixa).addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.src = caixa.dataset.mapa!; f.title = 'Mapa com o endereço da Arcanjo Barbearia'; f.referrerPolicy = 'no-referrer-when-downgrade';
  caixa.replaceChildren(f); f.focus();
});
