// Regras da seleção. Preços e combos vêm só de negocio.ts: aqui nada é inventado.
import { servicos, combos, masters } from './negocio';
export interface Item { id: string; nome: string; preco: number; itens: string[]; combo: boolean }
export const catalogo: Item[] = [
  ...servicos.map((s) => ({ ...s, itens: [s.id], combo: false })),
  ...[...combos, ...masters].map((c) => ({ ...c, id: c.itens.join(','), combo: true })),
];
export const item = (id: string) => catalogo.find((i) => i.id === id)!;
const cruza = (a: Item, b: Item) => a.itens.some((i) => b.itens.includes(i));
export const total = (lista: Item[]) => lista.reduce((t, i) => t + i.preco, 0);
const ordenar = (lista: Item[]) => catalogo.filter((i) => lista.includes(i));

// Um serviço nunca é cobrado duas vezes: combo novo substitui o que se repete; serviço já incluído em combo não entra.
export function alternar(lista: Item[], novo: Item): { lista: Item[]; aviso: string } {
  if (lista.includes(novo)) return { lista: lista.filter((i) => i !== novo), aviso: '' };
  const repetidos = lista.filter((i) => cruza(i, novo));
  if (!novo.combo && repetidos.length) return { lista, aviso: `${novo.nome} já está incluído no combo ${repetidos[0].nome}.` };
  return {
    lista: ordenar([...lista.filter((i) => !repetidos.includes(i)), novo]),
    aviso: repetidos.length ? `O combo ${novo.nome} entrou no lugar de ${repetidos.map((i) => i.nome).join(' e ')}, para não cobrar em dobro.` : '',
  };
}
export const inclusoEm = (lista: Item[], servico: string) => lista.find((i) => i.combo && i.itens.includes(servico));

// Combo já cadastrado que cobre exatamente parte do que foi escolhido, por menos. Só sugere: quem troca é o cliente.
export function sugestao(lista: Item[]) {
  return catalogo.filter((c) => c.combo && !lista.includes(c)).map((c) => {
    const troca = lista.filter((i) => cruza(i, c));
    const serve = troca.every((i) => i.itens.every((x) => c.itens.includes(x))) && c.itens.every((x) => troca.some((i) => i.itens.includes(x)));
    return { combo: c, menos: serve ? total(troca) - c.preco : 0 };
  }).filter((s) => s.menos > 0).sort((a, b) => b.menos - a.menos)[0];
}
