# Contrato: telas e rotas

O endereço de cada tela, para links da notificação, do e-mail de senha e dos testes de ponta a ponta.
Folhas (sheets) e dicas não têm rota própria.

| Rota | Tela | Guarda |
|---|---|---|
| `/entrar` | Crie sua conta / Entrar / Esqueci a senha | Só sem sessão |
| `/nova-senha` | Criar senha nova (link do e-mail) | Token de recuperação |
| `/primeira-ficha` | Monte sua ficha (do zero ou pronta) | Com sessão e sem ficha |
| `/primeira-ficha/perguntas/:n` | Ficha pronta, pergunta 1 a 3 | Idem |
| `/` | Início | Com sessão e com ficha |
| `/fichas` | Fichas | Idem |
| `/fichas/:treinoId` | Detalhe do treino | Idem |
| `/progresso` | Progresso (rola) | Idem |
| `/historico` e `/historico/:ano-:mes` | Histórico | Idem |
| `/pessoal` | Pessoal (rola) | Idem |
| `/treino` | Lista de exercícios do treino em andamento | Sessão `in_progress` |
| `/treino/:fichaExerciseId` | Tela do exercício | Idem |
| `/treino/resumo` | Resumo e questionário | Idem, com ao menos uma série |

Regras:

- Sem sessão de login, toda rota leva a `/entrar`; com sessão e sem ficha, a `/primeira-ficha`.
- Nas rotas `/treino*` as abas somem (FR-006).
- A notificação do descanso abre `/treino` e o app vai para o exercício aberto por último.
- Testes de ponta a ponta usam estes caminhos e os rótulos acessíveis dos botões (os mesmos textos do
  protótipo), nunca classes CSS.
