# Research: Kata MVP

**Feature**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Date**: 2026-11-22

Cada item: decisão, por quê, alternativas. As escolhas de base (PWA, React, Dexie, Supabase, Zustand,
React Router, Vitest/Testing Library/Playwright) já estão na constituição e em `docs/ARQUITETURA.md`;
aqui ficam só os pontos que a spec abriu.

## R1. Banco local por conta (sair mantém os dados)

- **Decisão**: um banco Dexie por conta, com o nome `kata-<userId>`. Sair só fecha o banco e apaga a
  sessão de login. Entrar abre o banco da conta. Uma lista local `kata-accounts` guarda os ids já vistos
  no aparelho, sem dados de treino.
- **Por quê**: atende à clarificação "sair mantém no celular, outra conta não vê" sem filtrar por
  `user_id` em toda consulta, e a fila de envio pendente sobrevive a sair e entrar.
- **Alternativas**: um banco só com `user_id` em todas as linhas (risco de vazar dados entre contas num
  filtro esquecido); apagar ao sair (rejeitado pelo dono do produto).

## R2. Identidade das linhas e relógio

- **Decisão**: ids gerados no aparelho com `crypto.randomUUID()`. Toda tabela sincronizada tem
  `updated_at` (definido pelo servidor num gatilho, para não depender do relógio do celular),
  `deleted_at` e `user_id`. No aparelho, `local_updated_at` ordena a fila de envio.
- **Por quê**: criar offline exige id local; o relógio do servidor evita que um celular com a hora
  errada "vença" sempre.
- **Alternativas**: ids sequenciais do servidor (não funciona offline); UUID v7 por biblioteca (nova
  dependência sem ganho real neste volume).

## R3. Sincronização

- **Decisão**:
  1. Toda gravação vai para a tabela Dexie e, na mesma transação, para `outbox` (tabela, id, operação).
  2. Envio: com rede, a fila é enviada em lotes por tabela com `upsert`, na ordem de dependência
     (fichas → treinos → exercícios próprios → exercícios da ficha → sessões → séries). Falha mantém o
     item na fila e repete com espera crescente (1 s, 2 s, 4 s… até 60 s). O envio começa menos de
     1 s depois de cada gravação (gravações seguidas vão juntas), além dos momentos do item 3.
     Num mesmo lote, a linha que libera a vaga única (ficha que sai de uso, treino que termina) sobe
     antes da que ocupa.
  3. Recebimento: ao abrir, ao voltar a rede, ao voltar o foco e a cada 30 s com o app aberto, o app
     baixa as linhas com `updated_at` maior que o último cursor de cada tabela.
  4. Conflito: "a última edição vence" pelo `updated_at` do servidor; linha apagada (`deleted_at`) vence
     edição antiga.
- **Por quê**: cumpre o SC-003 (outro aparelho vê em até 1 min) sem tempo real, que custa conexões
  abertas e complica o offline.
- **Alternativas**: Supabase Realtime (mais peças e conexões; deixado para depois); bibliotecas de sync
  prontas como PowerSync ou ElectricSQL (serviço extra e custo; volume pequeno não justifica).

## R4. Conta e login

- **Decisão**: Supabase Auth com e-mail e senha (confirmação por e-mail, "Esqueci a senha" por link que
  abre `/nova-senha`) e Google (OAuth com redirecionamento). O Google devolve o comprovante de identidade
  (`id_token`, com `state` e `nonce`) para o próprio app, que o troca por uma sessão com `signInWithIdToken`:
  assim a tela do Google mostra `kata-treino.vercel.app`, e não o endereço do Supabase. A sessão fica salva pelo `supabase-js`. Ao
  abrir sem rede com sessão salva, o app entra direto no banco local; se o token expirou, o app segue
  offline e só pede login de novo quando houver rede e a renovação falhar.
- **Por quê**: o princípio II (v2.0.0) exige conta antes do primeiro uso e uso offline depois de entrar.
- **Alternativas**: link mágico sem senha (o protótipo usa senha); código de 6 dígitos (o dono escolheu
  o link).

## R5. Notificação do fim do descanso (o "cron job")

- **Decisão**: Web Push com chaves VAPID.
  1. No primeiro treino, o app pede permissão e salva a inscrição em `push_subscriptions`.
  2. Ao começar um descanso, com rede, o app grava em `rest_alarms` o horário de término
     (`fire_at`). Registrar ou pular apaga o alarme.
  3. Um job `pg_cron` a cada 5 s roda um SQL que só chama a Edge Function `send-rest-alarms` (via
     `pg_net`) quando existe alarme pendente vencido. A função envia o push com a biblioteca `web-push`
     e marca o alarme como enviado.
  4. O service worker mostra "Descanso acabou" e, ao tocar, abre o exercício.
- **Por quê**: atende ao FR-028a (até 10 s de atraso). O SQL condicional evita chamar a função a cada
  5 s sem necessidade, o que estouraria a cota gratuita de chamadas de função (cerca de 500 mil/mês).
- **Alternativas**: a Edge Function esperar até o horário (limite de tempo de execução menor que um
  descanso de 10 min); notificação agendada no aparelho (a Notification Triggers API não existe nos
  navegadores atuais); job a cada minuto (atraso de até 60 s).
- **Limites conhecidos**: iPhone só recebe com o app instalado na tela inicial (iOS 16.4+). Push sem
  rede não chega; vale a tela acesa e o tempo certo ao voltar.

## R6. Descanso, tela acesa e segundo plano

- **Decisão**: o descanso guarda `endsAt` (horário) e a tela calcula o restante a cada quadro; a Screen
  Wake Lock API fica ativa enquanto houver treino em andamento e é pedida de novo ao voltar o foco.
- **Por quê**: SC-008 (erro de no máximo 1 s ao voltar) e o plano já aprovado na arquitetura.

## R7. Recorde, "última vez" e faixa são calculados, não guardados

- **Decisão**: recorde, "última vez", curvas do Progresso, pontos e grau da faixa são derivados das
  sessões e séries pelas funções puras de `src/core`. O banco local tem índices por
  `[exerciseRef+loggedAt]` e por `localDate`.
- **Por quê**: uma fonte só de verdade (sem tabela de recordes para ficar fora de sincronia entre
  aparelhos); a clarificação "recorde pertence ao exercício" sai de graça pela chave `exerciseRef`. Volume
  esperado (cerca de 10 mil séries em 3 anos) é pequeno para calcular na hora.
- **Detalhe da faixa**: a sessão guarda `fichaSize` (número de treinos da ficha no dia) para saber se a
  semana ficou completa mesmo que a ficha mude depois. Semana de segunda a domingo no fuso do aparelho
  (`localDate`).
- **Alternativas**: tabela `exercise_stats` atualizada ao salvar (rápido, mas conflita entre aparelhos).

## R8. Biblioteca de exercícios

- **Decisão**: arquivo de dados estático em `src/core/library.ts` com cerca de 120 exercícios (`slug`,
  nome, grupos musculares), embutido no app. Exercícios próprios ficam na tabela `custom_exercises`. A
  referência de um exercício na ficha é `lib:<slug>` ou `custom:<uuid>`. Busca sem acento e sem
  maiúsculas.
- **Por quê**: funciona offline, sem tabela no servidor para manter; trocar o nome de um exercício da
  biblioteca não quebra o histórico (o histórico guarda o nome do dia).
- **Alternativas**: tabela global no Supabase (precisa de rede no primeiro uso e de migração para cada
  ajuste).

## R9. Fontes e identidade offline

- **Decisão**: fontes servidas pelo próprio app via `@fontsource/shippori-mincho`,
  `@fontsource/zen-kaku-gothic-new` e `@fontsource/barlow-condensed`, só com os pesos usados e o
  subconjunto latino. A Grande Onda (domínio público) e o logo vão como SVG/imagem otimizada.
- **Por quê**: Google Fonts por CDN não carrega offline na primeira vez sem rede; constituição pede
  identidade por tokens.
- **Nova dependência**: as três `@fontsource/*` (só arquivos de fonte, sem código em tempo de execução).

## R10. Sons e animações

- **Decisão**: porta direta do protótipo: sons sintetizados com Web Audio (`src/ui/sound.ts`) e
  animações em CSS (onda, folhas, sol, grou, água no Feito, círculo do descanso). Com
  `prefers-reduced-motion`, as animações viram troca de estado sem movimento; com o som desligado, nada
  toca. O contexto de áudio só é criado no primeiro toque (regra dos navegadores).
- **Alternativas**: arquivos de áudio (peso e cache); biblioteca de animação (desnecessária).

## R11. PWA e service worker

- **Decisão**: `vite-plugin-pwa` no modo `injectManifest`, com service worker próprio
  (`src/sw.ts`) que faz o cache do app (Workbox) e trata `push` e `notificationclick`. Atualização
  avisada com "Nova versão: toque para atualizar", nunca no meio de um treino.
- **Por quê**: o modo padrão (`generateSW`) não deixa tratar push.

## R12. Exportar e excluir conta

- **Decisão**: CSV gerado no aparelho a partir do banco local (formato em
  [contracts/csv-export.md](./contracts/csv-export.md)), depois de baixar o que faltar. Excluir conta
  chama a Edge Function `delete-account`, que apaga o usuário no Auth (as tabelas apagam em cascata) e,
  com sucesso, o app apaga o banco local da conta.
- **Por quê**: o princípio VI exige exportar e excluir; a chave secreta necessária para apagar um usuário
  só pode ficar na função.

## R13. Testes da nuvem (RLS e funções)

- **Decisão**: testes do banco em pgTAP (`supabase test db`) e das funções com o Deno test, rodando no
  Supabase local (`supabase start`, que precisa do Docker Desktop). Os testes de ponta a ponta usam o
  Supabase local, nunca o projeto real.
- **Por quê**: o princípio VI exige RLS; testar contra a nuvem real mistura dados de teste com dados
  reais.
- **Consequência**: nova tarefa do dono do produto: instalar o Docker Desktop.

## R14. Hospedagem e variáveis

- **Decisão**: Vercel (plano Hobby) com `vercel.json` reescrevendo todas as rotas para `index.html` e
  cabeçalhos de cache (service worker sem cache longo). Variáveis `VITE_SUPABASE_URL` e
  `VITE_SUPABASE_PUBLISHABLE_KEY` (a chave pública; no painel antigo do Supabase aparece como "anon").
  `.env.local` fica fora do Git.
- **Repositório público**: chaves secretas (`service_role`/secret, VAPID privada, segredo do Google) só
  nos segredos do Supabase.

## R15. Testes antigos de `src/core`

- **Decisão**: os testes existentes (`progression`, `records`, `belts`) são revistos na fase de tarefas
  contra a spec. Já está decidido que `sessionPoints` deixa de diferenciar "pela metade" de "qualquer
  treino salvo incompleto" (clarificação: qualquer treino salvo vale 0,5).

## R16. Aviso de instalar na tela inicial

- **Decisão**: `src/app/installState.ts` considera o app instalado quando `matchMedia('(display-mode: standalone)')`
  é verdadeiro ou, no iPhone, `navigator.standalone` é verdadeiro. No Android/Chrome, o app guarda o evento
  `beforeinstallprompt` e o "Instalar" chama `prompt()`. No iPhone, como o Safari não oferece instalação por
  código, o aviso mostra o passo a passo (Compartilhar → Adicionar à Tela de Início); em outro navegador do
  iPhone, orienta abrir no Safari. Sem nenhum dos dois, o aviso mostra o caminho pelo menu do navegador.
  O evento `appinstalled` esconde o aviso na hora.
- **Por quê**: FR-057; instalar é o que faz a notificação do descanso funcionar no iPhone.
- **Alternativas**: não mostrar nada no iPhone (a maioria não sabe que dá para instalar um site).
