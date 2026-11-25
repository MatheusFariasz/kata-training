// Textos das dicas por tela (protótipo › TUT). Cada passo aponta para um elemento com `data-tip`.
export type TipScreen = 'ficha' | 'fdet' | 'home' | 'prog' | 'hist' | 'me' | 'ex'

export const TIPS: Record<TipScreen, [target: string, text: string][]> = {
  ficha: [
    ['treino', 'Cada treino da ficha tem uma letra e uma cor. Toque num treino para ver e editar os exercícios.'],
    ['ficha', 'Aqui você troca de ficha ou cria outra. As antigas ficam guardadas com o histórico.'],
    ['abas', 'Agora é só explorar. Cada aba mostra uma dica na primeira vez.'],
  ],
  fdet: [
    ['add', 'Comece adicionando os exercícios deste treino.'],
    ['editar', 'O lápis muda o nome e a cor do treino. A lixeira exclui.'],
  ],
  home: [
    ['hoje', 'Este é o treino de hoje. O app segue a ordem da ficha e mostra a meta de cada exercício.'],
    ['semana', 'Quer treinar outro hoje? Toque nele aqui embaixo.'],
  ],
  prog: [
    ['demo', 'Estes são dados de exemplo, só para mostrar a tela.'],
    ['frase', 'Em uma frase: você está evoluindo ou não.'],
    ['faixa', 'Sua faixa. Ela sobe com constância: cada treino completo vale um ponto. Toque para ver as regras.'],
    ['grupos', 'Os exercícios com mini gráfico. Os que precisam de atenção aparecem primeiro, com uma dica.'],
  ],
  hist: [['calendario', 'Cada treino salvo vira um dia colorido, com a letra e a cor do treino.']],
  me: [['conta', 'Sua conta: edite seus dados, saia ou exclua a conta aqui.']],
  ex: [
    ['series', 'Aquecimento e séries. Toque numa série feita para corrigir.'],
    ['ajuste', 'Ajuste a carga e as reps com − e +. Embaixo aparece o que você fez da última vez.'],
    ['recorde', 'Modo recorde: toque quando quiser tentar bater o seu recorde.'],
    ['feito', 'Fez a série? Toque em Feito.'],
  ],
}
