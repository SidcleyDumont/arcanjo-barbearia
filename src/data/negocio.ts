// Única fonte de preços, horários e contatos. Altere aqui e o site inteiro acompanha.
export const contato = {
  nome: 'Arcanjo Barbearia',
  whatsapp: '5583981932866',
  whatsappTexto: '83 98193-2866',
  mensagem: 'Olá! Conheci a Arcanjo Barbearia pelo site e gostaria de saber mais sobre os serviços e horários disponíveis.',
  email: 'thiagoarcanjo2025@gmail.com',
  instagram: 'https://www.instagram.com/arcanjo.barbearia/',
  instagramTexto: '@arcanjo.barbearia',
  rua: 'Rua Travessa do Rosário, 527',
  bairro: 'Centro',
  cidade: 'Mamanguape',
  uf: 'PB',
};
const destino = encodeURIComponent(`${contato.rua}, ${contato.bairro}, ${contato.cidade} - ${contato.uf}`);
export const rota = `https://www.google.com/maps/dir/?api=1&destination=${destino}`;
export const mapa = `https://www.google.com/maps?q=${destino}&z=16&output=embed`;
// Não usar wa.me: o redirecionamento dele troca emojis por "�" (conferido em 28/12/2026). Este é o destino final dele e preserva o texto.
export const whats = (texto = contato.mensagem) => `https://api.whatsapp.com/send?phone=${contato.whatsapp}&text=${encodeURIComponent(texto)}`;

export const servicos = [
  { id: 'corte', nome: 'Corte', preco: 20 },
  { id: 'barba', nome: 'Barba', preco: 20 },
  { id: 'sobrancelhas', nome: 'Sobrancelhas', preco: 8 },
  { id: 'pigmentacao', nome: 'Pigmentação', preco: 20 },
  { id: 'limpeza', nome: 'Limpeza de pele', preco: 20 },
  { id: 'luzes', nome: 'Luzes', preco: 70 },
  { id: 'platinado', nome: 'Platinado', preco: 90 },
];
export const combos = [
  { nome: 'Corte + Barba', itens: ['corte', 'barba'], preco: 35 },
  { nome: 'Corte + Sobrancelhas', itens: ['corte', 'sobrancelhas'], preco: 25 },
  { nome: 'Corte + Pigmentação', itens: ['corte', 'pigmentacao'], preco: 35 },
  { nome: 'Corte + Limpeza de pele', itens: ['corte', 'limpeza'], preco: 35 },
  { nome: 'Corte + Luzes', itens: ['corte', 'luzes'], preco: 80 },
  { nome: 'Corte + Platinado', itens: ['corte', 'platinado'], preco: 100 },
  { nome: 'Barba + Sobrancelhas', itens: ['barba', 'sobrancelhas'], preco: 25 },
  { nome: 'Barba + Pigmentação', itens: ['barba', 'pigmentacao'], preco: 35 },
  { nome: 'Barba + Limpeza', itens: ['barba', 'limpeza'], preco: 35 },
];
export const masters = [
  { nome: 'Corte + Barba + Sobrancelhas', itens: ['corte', 'barba', 'sobrancelhas'], preco: 40 },
  { nome: 'Corte + Barba + Sobrancelhas + Limpeza', itens: ['corte', 'barba', 'sobrancelhas', 'limpeza'], preco: 60 },
];
export const separado = (itens: string[]) => itens.reduce((t, i) => t + servicos.find((s) => s.id === i)!.preco, 0);
export const reais = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

// Minutos desde a meia-noite. Domingo = 0.
const manha: [number, number] = [480, 720], tarde: [number, number] = [810, 1080];
export const turnos: [number, number][][] = [[manha], ...Array.from({ length: 6 }, () => [manha, tarde])];

export const fotos = [
  { arq: 'perfil', alt: 'Homem de perfil com corte degradê e barba cheia, sob luzes quentes' },
  { arq: 'tesoura', alt: 'Tesoura e pente trabalhando o corte na lateral da cabeça' },
  { arq: 'maquina', alt: 'Máquina de acabamento dourada, de perto, no contorno da barba' },
  { arq: 'barba', alt: 'Barbeiro de luvas alinhando a barba de um cliente deitado na cadeira' },
  { arq: 'ferramentas', alt: 'Tesouras, navalha e pentes alinhados na bancada escura' },
  { arq: 'cadeira', alt: 'Cadeira de barbeiro de couro marrom com braços cromados' },
  { arq: 'nuca', alt: 'Máquina fazendo o acabamento da nuca' },
  { arq: 'final', alt: 'Homem com o corte e a barba finalizados' },
];

// Pedido que o cliente envia pelo WhatsApp (modelo aprovado pelo usuário). Asteriscos viram negrito.
export const mensagemPedido = (itens: { nome: string; preco: number; combo: boolean }[]) => [
  `Olá! 👋 Vim pelo site da *${contato.nome}* e gostaria de agendar um atendimento.`, '',
  '✂️ *Meu pedido:*', ...itens.map((i) => `• ${i.combo ? 'Combo ' : ''}${i.nome}: ${reais(i.preco)}`), '',
  `💰 *Valor total: ${reais(itens.reduce((t, i) => t + i.preco, 0))}*`, '',
  '📅 Gostaria de saber quais horários estão disponíveis.', '',
  'Aguardo retorno! 💈',
].join('\n');
