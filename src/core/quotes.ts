// Frase do dia (FR-009): troca sozinha uma vez por dia; pode ser desligada em Pessoal.
export const QUOTES: readonly [text: string, author: string][] = [
  ['Não há limites, só platôs. E você não deve ficar neles: precisa ir além.', 'Bruce Lee'],
  ['Não temo quem praticou 10.000 chutes uma vez, mas quem praticou um chute 10.000 vezes.', 'Bruce Lee'],
  ['Hoje é a vitória sobre o eu de ontem.', 'Miyamoto Musashi'],
  ['Mil dias de treino para forjar, dez mil para polir.', 'Miyamoto Musashi'],
  ['Caia sete vezes, levante oito.', 'Provérbio japonês'],
  ['Seja como a água, meu amigo.', 'Bruce Lee'],
  ['A gota d’água fura a pedra, não pela força, mas pela constância.', 'Provérbio'],
]

/** Dia do ano (1–366) no fuso do aparelho. */
const dayOfYear = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5)

export const quoteOfDay = (d: Date): readonly [string, string] => QUOTES[dayOfYear(d) % QUOTES.length]
