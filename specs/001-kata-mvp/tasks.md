---

description: "Lista de tarefas do Kata MVP (tudo o que está no protótipo)"
---

# Tasks: Kata MVP (tudo o que está no protótipo)

**Input**: documentos em `specs/001-kata-mvp/` ([plan.md](./plan.md), [spec.md](./spec.md),
[research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/),
[quickstart.md](./quickstart.md))

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: obrigatórios. A constituição (princípio III, NÃO NEGOCIÁVEL) exige TDD: cada tarefa de teste
vem antes da implementação e MUST falhar antes de o código existir.

**Organization**: tarefas agrupadas por história. Todas as histórias P1 vêm primeiro; US4 (Fichas) abre
as P1 porque o treino precisa de uma ficha. O uso real só começa com as 9 histórias prontas.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem depender de tarefa aberta)
- **[Story]**: história da spec (US1…US9)
- **[Dono]**: tarefa do dono do produto, fora do código (numeração da spec em "Tarefas do dono do
  produto"); o desenvolvimento guia, mas quem faz é o dono
- Citações `data-model.md › entidade.campo` apontam para a regra canônica do campo; não repetimos a regra

## Path Conventions

Projeto único: `src/` (app), `supabase/` (nuvem), `e2e/` (Playwright), conforme a estrutura do plan.md.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: contas, repositório, ferramentas e esqueleto do app

- [X] T001 [Dono] Criar ou usar a conta no GitHub e autorizar o repositório público `kata-training` (tarefa 1 da spec)
- [X] T002 Inicializar o Git na raiz, ajustar `.gitignore` (`.env*.local`, `supabase/.temp/`, `supabase/.branches/`, `playwright-report/`, `test-results/`) e criar `README.md` do Kata (nome, descrição, como rodar); criar o repositório remoto `kata-training` com a descrição e os tópicos de plan.md; commit e envio só quando o dono pedir
- [X] T003 [Dono] Criar a conta no Supabase entrando com o GitHub e o projeto `kata-training` na região South America (São Paulo), guardando a senha do banco (tarefa 2)
- [X] T004 [Dono] Passar a URL e a chave pública do projeto Supabase para criar `.env.local` (tarefa 3); a chave secreta nunca vai para o código
- [X] T005 [Dono] Instalar o Docker Desktop (tarefa 10)
- [X] T006 [Dono] Instalar a Supabase CLI e rodar `! supabase login` (tarefa 9)
- [X] T007 Rodar `supabase init` e `supabase link --project-ref <ref>`, ajustando `supabase/config.toml` (Auth: e-mail com confirmação, Google ligado, `site_url` e `additional_redirect_urls` com `http://localhost:5173` e `https://kata-treino.vercel.app`)
- [X] T008 [P] Remover o esqueleto do Vite (`src/App.tsx`, `src/App.css`, `src/assets/`) e ajustar `index.html` (lang `pt-BR`, título "Kata", `theme-color`, viewport sem zoom)
- [X] T009 [P] Instalar `@fontsource/shippori-mincho`, `@fontsource/zen-kaku-gothic-new` e `@fontsource/barlow-condensed` (research R9) e criar `.env.example` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`
- [X] T010 [P] Configurar `vite-plugin-pwa` em modo `injectManifest` em `vite.config.ts` (manifest: nome "Kata", subtítulo "ficha de treino", `lang: pt-BR`, `display: standalone`, ícones do logo "Mar raso" em `public/icons/`) com `src/sw.ts` inicial só com o precache (research R11)
- [X] T011 [P] Criar `vercel.json` com reescrita de todas as rotas para `index.html` e `Cache-Control: no-cache` para `sw.js` e `manifest.webmanifest` (research R14)
- [X] T012 [P] Configurar no `.oxlintrc.json` a regra de importações proibidas: `src/core/**` não importa `react`, `dexie`, `@supabase/*` nem `src/data|features|ui` (constituição IV)
- [X] T013 [P] Ajustar `src/test/setup.ts` (jest-dom, `fake-indexeddb/auto`, relógio falso utilitário) e criar `src/test/factories.ts` com fábricas de ficha, treino, exercício, sessão e série
- [X] T014 [P] Acrescentar scripts em `package.json`: `test:db` (`supabase test db`), `test:functions` (`deno test supabase/functions`), `check` (typecheck + lint + test); ajustar `playwright.config.ts` para ler `.env.test.local` com o Supabase local
- [X] T015 [P] Gerar os arquivos de imagem a partir de `docs/prototipo.html`: logo "Mar raso" em SVG (`src/ui/assets/logo.svg`), ícones do app em 192, 512 e maskable (`public/icons/`), `apple-touch-icon` (a faixa do topo no protótipo é o padrão de ondas gerado em CSS, não a foto; `docs/onda.jpg` não entra no app)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: banco na nuvem, banco local, sincronização, sessão de login, layout e componentes base

**⚠️ CRITICAL**: nenhuma história começa antes desta fase terminar

### Protótipo das telas novas (constituição: prototipar antes de implementar)

- [X] T016 Prototipar em `docs/prototipo.html`, no mesmo estilo, as telas e os avisos novos da tabela "Divergências do protótipo" da spec: "Esqueci a senha" e "Nova senha", "Treinar mesmo assim", pedido de permissão de notificação com explicação, sem internet na entrada, "Nova versão", aviso "Adicione o Kata à tela inicial" (Android e iPhone), remover série com segundo toque e o aviso de erro com "Tentar novamente"
- [X] T017 [Dono] Aprovar no protótipo as telas e os avisos de T016 ou pedir ajustes (tarefa 12 da spec); as tarefas que implementam essas telas só começam depois

### Nuvem (testes primeiro)

- [X] T018 Escrever os testes pgTAP de [contracts/database.md](./contracts/database.md) (isolamento entre usuários A e B em todas as tabelas, `updated_at` do cliente ignorado, segunda ficha ativa e segunda sessão `in_progress` falham, cascata ao apagar usuário) em `supabase/tests/rls.test.sql`, `supabase/tests/constraints.test.sql` e `supabase/tests/cascade.test.sql`
- [X] T019 Criar a migração das tabelas em `supabase/migrations/0001_schema.sql`: `profiles`, `fichas`, `treinos`, `custom_exercises`, `ficha_exercises`, `sessions`, `set_logs`, `push_subscriptions`, `rest_alarms`, com os campos comuns e as restrições de data-model.md › profiles.name, profiles.body_weight_kg, profiles.rest_s, profiles.rest_warm_s, profiles.theme, profiles.tips_seen, profiles.today_pick, fichas.name, fichas.is_active, treinos.position, treinos.name, treinos.color, custom_exercises.name, custom_exercises.muscles, ficha_exercises.exercise_ref, ficha_exercises.name, ficha_exercises.sets, ficha_exercises.rep_min, ficha_exercises.rep_max, ficha_exercises.load_step, ficha_exercises.note, sessions.status, sessions.local_date, sessions.ficha_size, sessions.complete, sessions.counts_in_queue, sessions.effort, sessions.energy, sessions.pain, sessions.note, set_logs.weight_kg, set_logs.reps, set_logs.is_warmup, set_logs.record_kind, push_subscriptions.endpoint, rest_alarms.status
- [X] T020 Criar `supabase/migrations/0002_rls_triggers.sql`: RLS por dono, gatilho `set_updated_at`, índices `(user_id, updated_at)`, índice único parcial de uma ficha ativa (data-model.md › fichas.is_active) e de uma sessão `in_progress` (data-model.md › sessions.status) por usuário
- [X] T021 Criar `supabase/migrations/0003_profile_on_signup.sql`: gatilho em `auth.users` que cria `profiles` com o nome do cadastro ou do Google (data-model.md › profiles.name)
- [X] T022 Rodar `supabase start` e `npm run test:db` até os testes de T018 passarem

### Tipos e regras de base

- [X] T023 [P] Definir os tipos do domínio (Ficha, Treino, FichaExercise, Session, SetLog, Profile, ExerciseRef, cores e enums de data-model.md › treinos.color, sessions.energy, sessions.pain, set_logs.record_kind, profiles.theme) em `src/core/types.ts`
- [X] T024 [P] Escrever testes da biblioteca (cerca de 120 itens, slugs únicos, busca sem acento e sem maiúsculas por trecho, sem resultado oferece criar) em `src/core/library.test.ts`
- [X] T025 [P] Implementar a biblioteca e a busca em `src/core/library.ts` (research R8), com grupos musculares de data-model.md › custom_exercises.muscles; passar T024

### Banco local e sincronização (testes primeiro)

- [X] T026 Escrever testes do banco por conta (abrir `kata-<userId>`, contas isoladas, `kata-accounts` registra ids, sair fecha sem apagar) em `src/data/db.test.ts`
- [X] T027 Implementar o Dexie por conta em `src/data/db.ts` com as tabelas de data-model.md, índices `[exerciseRef+loggedAt]`, `localDate`, `status`, e as tabelas locais `outbox` e `syncState` (research R1, R2); passar T026
- [X] T028 Escrever testes dos repositórios (toda gravação escreve a linha e o item de `outbox` na mesma transação; apagar preenche `deletedAt`; leituras ignoram apagados) em `src/data/repos/repos.test.ts`
- [X] T029 Implementar a base dos repositórios em `src/data/repos/base.ts` (gerar id, `localUpdatedAt`, transação linha + outbox, apagar lógico); passar T028
- [X] T030 Escrever testes do envio e do recebimento (ordem de dependência entre tabelas, lotes de 500, repetição com espera de 1 s a 60 s, cursor por tabela, a última edição vence, apagado vence edição antiga) com o cliente Supabase simulado em `src/data/sync/sync.test.ts`
- [X] T031 Implementar o envio da fila em `src/data/sync/push.ts` e o recebimento por cursor em `src/data/sync/pull.ts` ([contracts/edge-functions.md](./contracts/edge-functions.md), operações diretas; research R3)
- [X] T032 Implementar o agendador da sincronização em `src/data/sync/scheduler.ts` (ao abrir, ao voltar a rede, ao voltar o foco, a cada 30 s com o app aberto; uma execução por vez); passar T030
- [X] T033 [P] Criar o cliente em `src/data/supabase.ts` lendo `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`

### Sessão de login (as telas ficam na US5)

- [X] T034 Escrever testes da sessão (entrar com sessão salva sem rede abre o banco local; token vencido sem rede segue offline; sem sessão leva a `/entrar`) em `src/data/auth.test.ts`
- [X] T035 Implementar `src/data/auth.ts` com estado de sessão (Zustand), abrir e fechar o banco da conta ao entrar e sair, e as funções criar conta, entrar por e-mail, entrar com Google, esqueci a senha, nova senha e sair (research R4); passar T034

### App, layout e componentes base

- [X] T036 [P] Criar os tokens de cor claro e escuro, tipografia e espaçamento do protótipo em `src/ui/tokens.css` e o tema (`system`/`light`/`dark`, data-model.md › profiles.theme) em `src/ui/theme.ts`
- [X] T037 [P] Escrever testes dos componentes base (folha com fechar por fundo e Esc, aviso com "Desfazer" por 6 s, botão destrutivo pede segundo toque, alvos de 44 px, rótulos acessíveis) em `src/ui/base.test.tsx`; aviso de erro com "Tentar novamente" e estado de erro no lugar do conteúdo (FR-056)
- [X] T038 [P] Implementar `src/ui/Sheet.tsx`, `src/ui/Toast.tsx`, `src/ui/Button.tsx` (afunda no toque, variantes principal, fantasma e perigo), `src/ui/TagSeal.tsx` (letra + cor do treino) e `src/ui/Sun.tsx` (vermelho, dourado com raios) e `src/ui/ErrorState.tsx` (FR-056); passar T037
- [X] T039 Criar as rotas e as guardas de [contracts/routes.md](./contracts/routes.md) em `src/app/router.tsx`, o layout com a faixa da onda no topo e as 5 abas com ícone e texto em `src/app/Layout.tsx` (abas somem em `/treino*`, FR-006) e o ponto de entrada em `src/main.tsx`
- [X] T040 [P] Escrever o teste de componente das guardas (sem sessão → `/entrar`; com sessão e sem ficha → `/primeira-ficha`; com ficha → Início) em `src/app/router.test.tsx`
- [X] T041 [P] Criar o cenário de ponta a ponta comum em `e2e/support/setup.ts` (criar usuário no Supabase local pela API de admin, entrar e semear ficha de exemplo, limpar depois)

**Checkpoint**: nuvem com RLS testada, banco local com fila, sessão de login e layout prontos

---

## Phase 3: User Story 4 - Montar e manter as fichas (Priority: P1)

**Goal**: criar e editar fichas, treinos e exercícios, com várias fichas guardadas

**Independent Test**: criar uma ficha com dois treinos, adicionar exercícios pela busca e por nome próprio, editar a regra de um exercício, trocar de ficha e voltar

### Tests for User Story 4 ⚠️

- [X] T042 [P] [US4] Escrever testes das regras de ficha (letra pela posição, reposicionar ao excluir, 1–6 treinos, não excluir o último, primeira cor não usada, copiar ficha com ids novos e o mesmo `exercise_ref`) em `src/core/ficha.test.ts`
- [X] T043 [P] [US4] Escrever testes de componente da aba Fichas (card "Em uso" com "desde · N treinos · N guardadas", grade de treinos, "+ Novo treino" some com 6) e o estado de erro (FR-056: falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o que foi ajustado; falha ao carregar mostra a mensagem com "Tentar novamente") em `src/features/fichas/FichasPage.test.tsx`
- [X] T044 [P] [US4] Escrever testes de componente do detalhe do treino e das folhas (lápis: nome e cor; lixeira: confirmação e aviso de histórico; exercício: séries, faixa, passo, remover em vermelho com segundo toque; estado vazio "Nenhum exercício ainda") e o estado de erro (FR-056: falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o que foi ajustado; falha ao carregar mostra a mensagem com "Tentar novamente") em `src/features/fichas/TreinoDetail.test.tsx`
- [X] T045 [P] [US4] Escrever testes de componente de "Adicionar exercício" (busca, "Criar “texto”" sem resultado) e de "Suas fichas" (renomear, ativar guardada, copiar, nova; bloqueio com treino em andamento) em `src/features/fichas/sheets.test.tsx`

### Implementation for User Story 4

- [X] T046 [US4] Implementar as regras de ficha em `src/core/ficha.ts` (data-model.md › treinos.position, treinos.color, fichas.is_active); passar T042
- [X] T047 [P] [US4] Implementar os repositórios `src/data/repos/fichas.ts`, `src/data/repos/treinos.ts`, `src/data/repos/fichaExercises.ts` e `src/data/repos/customExercises.ts` (data-model.md › fichas.name, treinos.name, ficha_exercises.sets, ficha_exercises.rep_min, ficha_exercises.rep_max, ficha_exercises.load_step, ficha_exercises.note, ficha_exercises.name, ficha_exercises.exercise_ref, custom_exercises.name), com consultas reativas (`liveQuery`)
- [X] T048 [US4] Implementar a aba Fichas em `src/features/fichas/FichasPage.tsx`; passar T043
- [X] T049 [US4] Implementar o detalhe do treino e as folhas de treino e exercício em `src/features/fichas/TreinoDetail.tsx`, `src/features/fichas/TreinoSheet.tsx` e `src/features/fichas/ExerciseEditSheet.tsx` (frase da regra: "Faça N séries de X a Y reps…"); passar T044
- [X] T050 [US4] Implementar `src/features/fichas/AddExerciseSheet.tsx` (biblioteca de T025 e criação de exercício próprio) e `src/features/fichas/FichasSheet.tsx` (renomear, trocar, copiar, nova; bloqueada com sessão `in_progress`, data-model.md › sessions.status); passar T045
- [X] T051 [US4] Escrever e passar o fluxo de ponta a ponta de fichas em `e2e/fichas.spec.ts`

**Checkpoint**: fichas completas e testadas

---

## Phase 4: User Story 1 - Fazer o treino do dia e registrar as séries (Priority: P1) 🎯 núcleo

**Goal**: começar o treino, registrar cada série com um toque, descanso automático, aquecimento, correções

**Independent Test**: ficha com um treino e dois exercícios; registrar todas as séries com um toque cada, sem internet, e conferir carga e reps salvas

### Tests for User Story 1 ⚠️

- [X] T052 [P] [US1] Revisar `src/core/progression.test.ts` contra FR-022: progressão dupla por série, pirâmide, peso do corpo só +1 rep, deslocamento da meta pela diferença da série anterior de hoje, exercício "primeira vez", frase "Subir carga em N séries, +1 rep nas outras"
- [X] T053 [P] [US1] Escrever testes da "última vez" (sessão `done` mais recente com o mesmo `exercise_ref`, uma série por posição, ignora aquecimentos e sessões apagadas) em `src/core/lastTime.test.ts`
- [X] T054 [P] [US1] Escrever testes do descanso (restante calculado por `endsAt`, fim, pular, erro máximo de 1 s depois de pausar o relógio) em `src/core/rest.test.ts`
- [X] T055 [P] [US1] Escrever testes de componente da lista do treino (meta de todas as séries, feitas/total, contador, barra) e o estado de erro (FR-056: falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o que foi ajustado; falha ao carregar mostra a mensagem com "Tentar novamente") em `src/features/treino/WorkoutList.test.tsx`
- [X] T056 [P] [US1] Escrever testes de componente da tela do exercício: "Série 1 de 4"; "última vez" embaixo dos números; − e + em passos; Feito registra com um toque e mostra "Série 1 registrada: 60×9" com Desfazer; Feito no descanso avisa e vira "Registrar agora"; aquecimento com metade da carga e 10 reps sem contar série; "2✓" abre "Corrigir série 2", onde "Remover esta série" é vermelho e pede segundo toque; aviso de carga 25% acima; exercício completo vira "Próximo exercício ›" e o estado de erro (FR-056: falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o que foi ajustado; falha ao carregar mostra a mensagem com "Tentar novamente") em `src/features/treino/ExerciseScreen.test.tsx`
- [X] T057 [P] [US1] Escrever testes de componente do menu ⋯ (tabela, observação, passo da carga, série extra, remover a última em vermelho com segundo toque, pular) em `src/features/treino/ExerciseMenu.test.tsx`

### Implementation for User Story 1

- [X] T058 [US1] Implementar `src/core/progression.ts` (meta por série, deslocamento, frase da meta); passar T052
- [X] T059 [P] [US1] Implementar `src/core/lastTime.ts`; passar T053
- [X] T060 [P] [US1] Implementar `src/core/rest.ts`; passar T054
- [X] T061 [US1] Implementar os repositórios `src/data/repos/sessions.ts` e `src/data/repos/setLogs.ts`: começar sessão `in_progress` com o snapshot de letra, nome, cor e `ficha_size`, registrar, corrigir, remover e desfazer série (data-model.md › sessions.status, sessions.local_date, sessions.ficha_size, set_logs.weight_kg, set_logs.reps, set_logs.is_warmup; série editável só com a sessão em andamento, data-model.md › set_logs regra de edição)
- [X] T062 [US1] Implementar o estado de tela do treino (exercício aberto, aquecimento, valores ajustados, série extra, descanso com `endsAt`, aviso de "Registrar agora", último registro para desfazer) em `src/features/treino/workoutStore.ts`
- [X] T063 [US1] Implementar a lista do treino em `src/features/treino/WorkoutList.tsx` (sair mantém a sessão, FR-020); passar T055
- [X] T064 [US1] Implementar a tela do exercício em `src/features/treino/ExerciseScreen.tsx`, com abas de séries em `src/features/treino/SetTabs.tsx`, ajuste em `src/features/treino/TuneRow.tsx` (segurar acelera; tocar no número abre `src/features/treino/EditSetSheet.tsx` com "Última", −5, +2,5, +5) e o botão em `src/ui/DoneButton.tsx`; passar T056
- [X] T065 [US1] Implementar o descanso em `src/features/treino/RestTimer.tsx` (tempo de data-model.md › profiles.rest_s e profiles.rest_warm_s, pular, aviso "Descanso acabou" com vibração conforme o ajuste)
- [X] T066 [US1] Implementar o menu ⋯ e a tabela de séries em `src/features/treino/ExerciseMenu.tsx` e `src/features/treino/SetTableSheet.tsx`; passar T057
- [X] T067 [US1] Manter a tela acesa durante o treino com a Wake Lock API, pedindo de novo ao voltar o foco, em `src/features/treino/useWakeLock.ts` (FR-033)
- [X] T068 [US1] Escrever e passar o fluxo de ponta a ponta "treino com um toque", "Feito no descanso" e "offline" do quickstart em `e2e/treino.spec.ts`

**Checkpoint**: dá para treinar e registrar tudo, inclusive sem internet

---

## Phase 5: User Story 2 - Bater recorde de propósito ou de surpresa (Priority: P1)

**Goal**: modo recorde, recorde programado (sol vermelho) e recorde surpresa (sol dourado)

**Independent Test**: num exercício com recorde, entrar no modo recorde, registrar a sugestão e ver o sol vermelho; fora do modo, passar do recorde e ver o sol dourado

### Tests for User Story 2 ⚠️

- [X] T069 [P] [US2] Revisar `src/core/records.test.ts` contra FR-023, FR-034–FR-037: Epley, empate não é recorde (tolerância 0,05), teto anti-recorde fora do modo (igualar a última vez ou reduzir reps), sugestão do modo (meta se passa; senão +1 rep na faixa ou +1 passo), recorde como série ("recorde: 60 kg", "9 reps com 60 kg"), tipo `planned`/`surprise`, "recorde ao alcance"
- [X] T070 [P] [US2] Escrever testes de componente do modo recorde (botão só com recorde, fora do aquecimento e com séries abertas; cheio em vermelho "Recorde ao alcance"; mensagens "Passa do seu recorde…" e "Assim não passa…"; botões "Tentar recorde" e "Feito (sem recorde)"; aviso de surpresa fora do modo; sol no canto da lista) em `src/features/treino/RecordMode.test.tsx`

### Implementation for User Story 2

- [X] T071 [US2] Implementar `src/core/records.ts` e integrar o teto anti-recorde em `src/core/progression.ts`; passar T069
- [X] T072 [US2] Implementar o modo recorde na tela do exercício (estilo da tela trocado, recorde embaixo dos números, mensagens) em `src/features/treino/RecordMode.tsx` e gravar o tipo de recorde ao registrar (data-model.md › set_logs.record_kind); passar T070
- [X] T073 [US2] Mostrar o sol vermelho no canto dos exercícios com recorde ao alcance na lista do treino em `src/features/treino/WorkoutList.tsx`
- [X] T074 [US2] Implementar a animação do sol nascendo (vermelho e dourado), com vibração e aviso "Recorde!" / "Recorde surpresa!", em `src/ui/Sunrise.tsx`
- [X] T075 [US2] Escrever e passar os fluxos "recorde programado" e "recorde surpresa" em `e2e/recorde.spec.ts`

**Checkpoint**: recordes funcionando

---

## Phase 6: User Story 3 - Concluir o treino e responder o questionário (Priority: P1)

**Goal**: finalizar, ver o resumo, responder 4 passos e salvar no histórico

**Independent Test**: registrar uma série, finalizar, responder ou pular as 4 perguntas, salvar e ver o treino no Histórico

### Tests for User Story 3 ⚠️

- [X] T076 [P] [US3] Escrever testes do resumo (volume, variação contra o último treino da mesma letra, recordes e surpresas do dia, variação por exercício, "pulado"; treino completo ou não) em `src/core/summary.test.ts`
- [X] T077 [P] [US3] Escrever testes de componente de finalizar e do questionário (sem série avisa; com séries abertas lista e confirma; esforço avança sozinho; dor com várias escolhas e "Continuar"; "Nenhuma" avança; voltar, pular, refazer; nota no fim) e o estado de erro (FR-056: falha ao salvar o treino mantém as séries e as respostas do questionário e mostra "Não foi possível salvar. Tentar novamente") em `src/features/treino/Summary.test.tsx`

### Implementation for User Story 3

- [X] T078 [US3] Implementar `src/core/summary.ts`; passar T076
- [X] T079 [US3] Implementar a confirmação de finalizar em `src/features/treino/FinishSheet.tsx` e o resumo em `src/features/treino/SummaryPage.tsx`
- [X] T080 [US3] Implementar o questionário em passos em `src/features/treino/Quiz.tsx` (data-model.md › sessions.effort, sessions.energy, sessions.pain, sessions.note); passar T077
- [X] T081 [US3] Implementar salvar em `src/data/repos/sessions.ts`: status `done`, `finished_at`, `complete` e `counts_in_queue` (data-model.md › sessions.complete, sessions.counts_in_queue), voltando ao Início
- [X] T082 [US3] Implementar a onda que cobre a tela ao salvar e as folhas de bordo caindo depois em `src/ui/WaveCover.tsx` e `src/ui/Leaves.tsx`
- [X] T083 [US3] Escrever e passar o fluxo "concluir" do quickstart em `e2e/concluir.spec.ts`

**Checkpoint**: as quatro histórias P1 completas: dá para montar a ficha, treinar, bater recorde e concluir

---

## Phase 7: User Story 5 - Entrar no app: conta, primeira ficha e dicas (Priority: P2)

**Goal**: conta obrigatória (Google e e-mail), "Esqueci a senha", primeira ficha (do zero ou pronta), dicas por tela

**Independent Test**: do zero, criar conta por e-mail, ficha pronta (3 dias, Hipertrofia, Começando) e conferir A, B, C com 3 exercícios cada, 3 × 8–12

### Tests for User Story 5 ⚠️

- [X] T084 [P] [US5] Escrever testes da ficha pronta (2–5 dias, divisões, séries e faixas por objetivo, 3/4/5 exercícios por experiência, exercícios marcados "primeira vez") em `src/core/fichaPronta.test.ts`
- [X] T085 [P] [US5] Escrever testes de componente da entrada (validação de nome, e-mail e senha de 8+; Google; "Já tem conta? Entrar"; "Esqueci a senha" envia link; nova senha; sem internet avisa e oferece tentar de novo) em `src/features/entrada/Entrada.test.tsx`
- [X] T086 [P] [US5] Escrever testes de componente da primeira ficha e das 3 perguntas (com voltar) e o estado de erro (FR-056: falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o que foi ajustado; falha ao carregar mostra a mensagem com "Tentar novamente") em `src/features/entrada/PrimeiraFicha.test.tsx`
- [X] T087 [P] [US5] Escrever testes de componente das dicas (uma vez por tela, destaque no elemento, "Próxima", "Pular", "Entendi", marca em data-model.md › profiles.tips_seen; Progresso mostra dados de exemplo e volta ao real) em `src/features/dicas/Coach.test.tsx`

### Implementation for User Story 5

- [X] T088 [US5] Implementar `src/core/fichaPronta.ts`; passar T084
- [X] T089 [US5] Implementar as telas `src/features/entrada/ContaPage.tsx` (logo "Mar raso", Google, e-mail, entrar, esqueci a senha) e `src/features/entrada/NovaSenhaPage.tsx` usando `src/data/auth.ts` (data-model.md › profiles.name); passar T085
- [X] T090 [US5] Implementar `src/features/entrada/PrimeiraFichaPage.tsx` e `src/features/entrada/PerguntasPage.tsx` (do zero cria o treino A vazio e abre o detalhe com a dica); passar T086
- [X] T091 [US5] Implementar o mecanismo de dicas em `src/features/dicas/Coach.tsx`, os textos do protótipo por tela em `src/features/dicas/tips.ts` e os dados de exemplo em `src/features/dicas/demoData.ts`; passar T087
- [X] T092 [P] [US5] [Dono] Criar no Google Cloud o projeto, a tela de consentimento e as credenciais OAuth (Web) com o retorno do Supabase, e colar ID e segredo no Supabase em Authentication → Google (tarefa 5)
- [X] T093 [P] [US5] [Dono] No Supabase real, ligar o login por e-mail com confirmação e cadastrar as URLs permitidas (tarefa 4)
- [X] T094 [P] [US5] Escrever testes de componente do aviso de instalar (aparece a cada carregamento da página no navegador sem o app instalado e não reaparece ao voltar de outra aba sem recarregar; não aparece em `display-mode: standalone` nem em `/treino*`; Android usa `beforeinstallprompt`; iPhone mostra o passo a passo e, fora do Safari, orienta abrir no Safari; outros navegadores mostram o caminho pelo menu; "Agora não" fecha só até a próxima abertura) em `src/app/InstallPrompt.test.tsx`
- [X] T095 [US5] Implementar a detecção de instalação e de plataforma em `src/app/installState.ts` e o aviso em `src/app/InstallPrompt.tsx` (FR-057, depois da aprovação em T017); passar T094
- [X] T096 [US5] Escrever e passar o fluxo "entrar e ficha pronta" e o de "Esqueci a senha" (e-mail pego no Inbucket do Supabase local) e o aviso de instalar (aparece no navegador comum; não aparece com `display-mode: standalone` emulado) em `e2e/entrada.spec.ts`

**Checkpoint**: um usuário novo chega sozinho até a primeira ficha

---

## Phase 8: User Story 6 - Início: treino de hoje e fila da semana (Priority: P2)

**Goal**: saudação, frase do dia, card "Hoje", fila da semana com troca, "Treinar mesmo assim"

**Independent Test**: ficha A, B, C com B feito; o Início sugere A; tocar em C troca o de hoje; "Começar treino" abre C

### Tests for User Story 6 ⚠️

- [X] T097 [P] [US6] Escrever testes da semana e da fila (semana de segunda a domingo por `localDate`; feitos com `counts_in_queue`; troca do de hoje por data-model.md › profiles.today_pick; semana completa; "Treinar mesmo assim" pega o próximo da ordem sem mexer na semana seguinte) em `src/core/week.test.ts`
- [X] T098 [P] [US6] Escrever testes da frase do dia (uma por dia, troca sozinha) e do tempo estimado (média das últimas sessões do treino; sem histórico, ~55 min) em `src/core/quotes.test.ts` e `src/core/estimate.test.ts`
- [X] T099 [P] [US6] Escrever testes de componente do Início (card Hoje com metas e ↑, "N recordes ao alcance hoje", Começar/Retomar, fila, aviso de treino em andamento, "Semana completa" com "Treinar mesmo assim", "Sem exercícios ainda" com "Ir para Fichas", frase desligável) e o estado de erro (FR-056: falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o que foi ajustado; falha ao carregar mostra a mensagem com "Tentar novamente") em `src/features/inicio/InicioPage.test.tsx`

### Implementation for User Story 6

- [X] T100 [US6] Implementar `src/core/week.ts`; passar T097
- [X] T101 [P] [US6] Implementar `src/core/quotes.ts` (frases do protótipo) e `src/core/estimate.ts`; passar T098
- [X] T102 [US6] Implementar `src/features/inicio/InicioPage.tsx` (data-model.md › profiles.quotes ligado/desligado, profiles.today_pick); passar T099
- [X] T103 [US6] Implementar a folha de bordo que atravessa o Início uma vez por dia em `src/ui/LeafDrift.tsx`
- [X] T104 [US6] Escrever e passar o fluxo da fila e da troca do treino de hoje em `e2e/inicio.spec.ts`

**Checkpoint**: o dia começa pelo Início

---

## Phase 9: User Story 7 - Ver o histórico (Priority: P2)

**Goal**: calendário do mês, card do dia, séries de cada exercício

**Independent Test**: salvar dois treinos em dias diferentes, navegar entre meses e conferir o card de cada dia

### Tests for User Story 7 ⚠️

- [X] T105 [P] [US7] Escrever testes do mês do histórico (grade segunda a domingo, resumo "N treinos · X t · Y recordes", marca de recorde e de surpresa, dois treinos no mesmo dia) em `src/core/history.test.ts`
- [X] T106 [P] [US7] Escrever testes de componente do Histórico (calendário, hoje destacado, card com letra, nome, data, duração, toneladas, séries, esforço, etiquetas de energia, dor e surpresa, nota; "Ver séries de cada exercício"; alternar treinos do mesmo dia; mês vazio "Nenhum treino neste mês.") e o estado de erro (FR-056: falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o que foi ajustado; falha ao carregar mostra a mensagem com "Tentar novamente") em `src/features/historico/HistoricoPage.test.tsx`

### Implementation for User Story 7

- [X] T107 [US7] Implementar `src/core/history.ts`; passar T105
- [X] T108 [US7] Implementar `src/features/historico/HistoricoPage.tsx` e `src/features/historico/SessionSetsSheet.tsx` (rota `/historico/:ano-:mes`); passar T106
- [X] T109 [US7] Escrever e passar o fluxo do histórico em `e2e/historico.spec.ts`

**Checkpoint**: tudo o que foi treinado aparece no calendário

---

## Phase 10: User Story 8 - Ver o progresso e a faixa (Priority: P3)

**Goal**: frase do mês, faixa, grupos por tendência com curva e dica, grou ao subir de grau

**Independent Test**: com 8 sessões por exercício, conferir grupos, dicas, curva e faixa pelos pontos

### Tests for User Story 8 ⚠️

- [X] T110 [P] [US8] Revisar `src/core/belts.test.ts` contra FR-047 e FR-048 e a clarificação: qualquer treino salvo incompleto vale 0,5; ×1,5 com 4+ semanas seguidas de ficha completa (pelo `ficha_size` da sessão); pular semana zera a sequência; a faixa nunca cai; 7 faixas, 4 graus; depois da preta, graus a cada 50 pontos (o bônus vale a partir da semana seguinte à 4ª semana completa; a semana em andamento não conta)
- [X] T111 [P] [US8] Escrever testes das tendências (1RM das últimas 8 sessões, variação das últimas 4; ≥ +2% subindo, > −1% igual, abaixo caiu; parado há 3+; frase do mês por média; dicas de destrave) em `src/core/trends.test.ts`
- [X] T112 [P] [US8] Escrever testes de componente do Progresso (frase do mês, card da faixa com "Faltam N treinos completos" e bônus, "Como a faixa funciona", grupos com "Ver os outros N" e "Igual" abre e fecha, folha do exercício com curva, estado "Ainda sem treinos para comparar…") e o estado de erro (FR-056: falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o que foi ajustado; falha ao carregar mostra a mensagem com "Tentar novamente") em `src/features/progresso/ProgressoPage.test.tsx`

### Implementation for User Story 8

- [X] T113 [US8] Implementar `src/core/belts.ts`; passar T110
- [X] T114 [P] [US8] Implementar `src/core/trends.ts`; passar T111
- [X] T115 [US8] Implementar o desenho da faixa com graus em `src/ui/Belt.tsx` e as curvas (mini e da folha) em `src/ui/Sparkline.tsx` e `src/ui/LineChart.tsx`, com rótulos acessíveis
- [X] T116 [US8] Implementar `src/features/progresso/ProgressoPage.tsx`, `src/features/progresso/BeltInfoSheet.tsx` e `src/features/progresso/ExerciseTrendSheet.tsx` (aba que rola); passar T112
- [X] T117 [US8] Implementar o grou de origami e o aviso "Novo grau…" / "Faixa …! Constância é tudo." ao salvar um treino que sobe de grau ou faixa, em `src/ui/Crane.tsx` e na conclusão (`src/features/treino/SummaryPage.tsx`)

**Checkpoint**: a evolução e a constância ficam visíveis

---

## Phase 11: User Story 9 - Pessoal: conta e ajustes (Priority: P3)

**Goal**: conta, ajustes, rever dicas, exportar CSV, sair e excluir conta

**Independent Test**: descanso em 2:00, som desligado, tema escuro e conferir no treino; exportar; excluir a conta

### Tests for User Story 9 ⚠️

- [X] T118 [P] [US9] Escrever o teste do CSV contra um arquivo esperado, byte a byte, conforme [contracts/csv-export.md](./contracts/csv-export.md) em `src/core/csv.test.ts`
- [X] T119 [P] [US9] Escrever testes Deno da função `delete-account` (sem JWT 401, confirmação errada 400, sucesso apaga o usuário) em `supabase/functions/delete-account/index.test.ts`
- [X] T120 [P] [US9] Escrever testes de componente do Pessoal (conta com inicial, nome, e-mail, faixa e treinos; editar perfil; ajustes de descanso de 15 em 15 s nos limites; vibração, sons, frases, tema aplicados na hora; rever dicas; exportar; sair com confirmação; excluir em vermelho com "Excluir para sempre") e o estado de erro (FR-056: falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o que foi ajustado; falha ao carregar mostra a mensagem com "Tentar novamente") em `src/features/pessoal/PessoalPage.test.tsx`

### Implementation for User Story 9

- [X] T121 [US9] Implementar `src/core/csv.ts`; passar T118
- [X] T122 [US9] Implementar a Edge Function em `supabase/functions/delete-account/index.ts` ([contracts/edge-functions.md](./contracts/edge-functions.md)); passar T119
- [X] T123 [US9] Implementar o repositório do perfil em `src/data/repos/profile.ts` (data-model.md › profiles.name, profiles.body_weight_kg, profiles.rest_s, profiles.rest_warm_s, profiles.vibration, profiles.sound, profiles.quotes, profiles.theme, profiles.tips_seen)
- [X] T124 [US9] Implementar `src/features/pessoal/PessoalPage.tsx` e `src/features/pessoal/ProfileSheet.tsx` (exportar baixa antes o que faltar; excluir chama a função e apaga o banco local da conta); passar T120
- [X] T125 [US9] Escrever e passar os fluxos "sair e voltar" e "outra conta" do quickstart em `e2e/pessoal.spec.ts`

**Checkpoint**: as 9 histórias completas

---

## Phase 12: Notificação do fim do descanso (FR-028a, US1)

**Goal**: com o celular bloqueado e internet, notificação no fim do descanso em até 10 s

**Independent Test**: no Supabase local, agendar um alarme vencido e ver o push enviado; no celular, o fluxo da tarefa 11 do dono

- [X] T126 [US1] Escrever testes Deno da função `send-rest-alarms` (segredo errado 401, envia só alarmes `pending` vencidos, marca `sent`, apaga inscrição com 404/410) em `supabase/functions/send-rest-alarms/index.test.ts`
- [X] T127 [US1] Implementar `supabase/functions/send-rest-alarms/index.ts` com `npm:web-push` (data-model.md › rest_alarms.status, push_subscriptions.endpoint); passar T126
- [X] T128 [US1] Criar `supabase/migrations/0004_rest_alarms_cron.sql`: ligar `pg_cron` e `pg_net`, guardar `CRON_SECRET` no Vault e o job `rest-alarms` a cada 5 s que só chama a função com alarme vencido ([contracts/database.md](./contracts/database.md), Agendador), com teste pgTAP em `supabase/tests/cron.test.sql`
- [X] T129 [US1] Gerar as chaves VAPID e documentar em `supabase/README.md` como guardá-las com `supabase secrets set` (sem gravar valores no repositório)
- [X] T130 [US1] [Dono] Guardar no Supabase real os segredos `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` e `CRON_SECRET` e ligar `pg_cron` e `pg_net` em Database → Extensions (tarefas 7 e 8)
- [X] T131 [US1] Escrever testes de `src/data/push.ts` (pede permissão no primeiro treino com explicação; salva a inscrição; agenda ao começar o descanso; cancela ao registrar ou pular; sem permissão ou sem rede não faz nada) em `src/data/push.test.ts`
- [X] T132 [US1] Implementar `src/data/push.ts` e ligar ao descanso em `src/features/treino/RestTimer.tsx`; passar T131
- [X] T133 [US1] Tratar `push` ("Descanso acabou · Próxima série de …") e `notificationclick` (abre `/treino` e volta ao último exercício) em `src/sw.ts`

---

## Phase 13: Polish & Cross-Cutting Concerns

**Purpose**: sons, animações, acessibilidade, desempenho, publicação e conferência final

- [X] T134 [P] Portar os sons sintetizados do protótipo (madeira ao registrar, taiko no recorde, som da surpresa, sino no fim do descanso e ao concluir), só tocando com data-model.md › profiles.sound ligado e criando o áudio no primeiro toque, em `src/ui/sound.ts`, e ligar nos pontos de US1, US2, US3
- [X] T135 [P] Implementar a água que enche o botão Feito, a barra do treino em onda e o círculo de água do descanso em `src/ui/DoneButton.tsx`, `src/ui/WaveBar.tsx` e `src/features/treino/RestTimer.tsx`
- [X] T136 Garantir `prefers-reduced-motion` em todas as animações (onda, folhas, sol, grou, água) e duração abaixo de 3 s, com teste de componente em `src/ui/motion.test.tsx`
- [X] T137 [P] Escrever o teste Playwright de layout que confere que nenhuma tela principal rola em 360×640 e que os alvos têm 44 px, em `e2e/layout.spec.ts`; e que cada tela da lista de [contracts/routes.md](./contracts/routes.md) é alcançada em até 3 toques a partir de uma aba, que registrar uma série prevista custa 1 toque e que do Início à primeira série são 3 toques (SC-001, SC-002)
- [X] T138 [P] Rodar a checagem de acessibilidade (axe no Playwright) nos temas claro e escuro, em `e2e/a11y.spec.ts`, e corrigir os contrastes abaixo de AA em `src/ui/tokens.css`
- [X] T139 Aviso de atualização do app ("Nova versão: toque para atualizar"), nunca durante um treino, em `src/app/UpdatePrompt.tsx`
- [X] T140 Medir o pacote (JavaScript inicial abaixo de 250 KB comprimido) e a abertura offline abaixo de 2 s; dividir rotas pesadas (Progresso, Pessoal) com `React.lazy` em `src/app/router.tsx`
- [X] T141 Atualizar `docs/ARQUITETURA.md` com o que mudou na implementação (banco por conta, cálculo de recorde e faixa, agendador) e o `README.md`
- [X] T142 [Dono] Criar a conta na Vercel com o GitHub, importar `kata-training` com o nome `kata-treino` (`kata-training` já estava em uso) e cadastrar `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_VAPID_PUBLIC_KEY` (tarefa 6)
- [X] T143 Aplicar as migrações e as funções no Supabase real (`supabase db push`, `supabase functions deploy`) e conferir a primeira publicação em `https://kata-treino.vercel.app`
- [X] T144 Rodar o quickstart inteiro (portões, fluxos de ponta a ponta, conferência no Chrome lado a lado com `docs/prototipo.html`) conforme [quickstart.md](./quickstart.md); medir 20 alarmes de descanso no Supabase local e registrar o atraso (meta SC-008: 95% em até 10 s); conferir que todos os textos estão em português do Brasil com palavras de academia (FR-055)
- [X] T145 [Dono] Testar no próprio celular: instalar, entrar com Google, permitir notificações, treinar com o celular bloqueado e em modo avião (tarefa 11)
- [ ] T146 [Dono] Teste com 5 pessoas que treinam, cronometrando criar conta e ficha pronta (menos de 2 min) e concluir com o questionário (menos de 30 s), sem ajuda (SC-004, SC-005, SC-009; tarefa 13 da spec)
- [ ] T147 [US5] Receber o login com Google no próprio app, para a tela do Google mostrar o endereço do Kata: `src/data/googleLogin.ts` (com testes), `src/data/auth.ts`, `src/app/session.ts` e o endereço do app na credencial do Google Cloud (research R4)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: começa já. T003–T006 são do dono e destravam T007 e a Phase 2.
- **Foundational (Phase 2)**: depende do Setup; bloqueia todas as histórias. As telas novas (aprovadas em T017) só são implementadas depois da aprovação.
- **US4 → US1 → US2 → US3**: nesta ordem (o treino precisa da ficha; recorde e conclusão usam a tela do exercício).
- **US5, US6, US7**: depois de US3 (Início e Histórico leem sessões salvas; a primeira ficha usa as telas de US4). Entre si podem andar em paralelo.
- **US8**: depois de US3 (pontos e tendências vêm das sessões salvas).
- **US9**: depois de US5 (sair, excluir e rever dicas).
- **Phase 12 (notificação)**: depois de US1; T130 (dono) antes de testar na nuvem real.
- **Polish (Phase 13)**: depois de todas as histórias; T142 (dono) antes de T143.

### Within Each User Story

- Testes primeiro, falhando; depois `src/core` → `src/data` → `src/features`/`src/ui`; ponta a ponta no fim.
- Portões antes de dar a tarefa por feita: `npm run check` verde.

### Parallel Opportunities

- Setup: T008–T015 em paralelo; as tarefas do dono correm em paralelo com elas.
- Foundational: T023–T025, T033, T036–T038, T040, T041 em paralelo depois das migrações.
- Em cada história, as tarefas de teste [P] em paralelo; regras puras [P] em paralelo.
- US5, US6 e US7 podem andar em paralelo depois de US3.

---

## Parallel Example: User Story 1

```bash
# Testes da US1 juntos (todos devem falhar primeiro):
Task: "Revisar src/core/progression.test.ts contra FR-022"
Task: "Testes da última vez em src/core/lastTime.test.ts"
Task: "Testes do descanso em src/core/rest.test.ts"
Task: "Testes de componente da lista em src/features/treino/WorkoutList.test.tsx"
Task: "Testes de componente da tela do exercício em src/features/treino/ExerciseScreen.test.tsx"

# Regras puras juntas, depois dos testes:
Task: "Implementar src/core/lastTime.ts"
Task: "Implementar src/core/rest.ts"
```

---

## Implementation Strategy

### Construção por história, uso real no fim

1. Setup + Foundational (com as tarefas do dono em paralelo).
2. P1: US4 → US1 → US2 → US3. **Parar e validar**: montar uma ficha, treinar, bater recorde e concluir no Supabase local.
3. P2: US5, US6, US7. Validar a entrada de um usuário novo.
4. P3: US8, US9. Validar faixa, ajustes, exportar e excluir.
5. Notificação do descanso, acabamento, publicação e teste no celular real.

O uso real começa só no passo 5 (clarificação de 2026-11-22). Os checkpoints servem para validar, não
para lançar.

---

## Notes

- [P] = arquivos diferentes, sem dependência aberta; [Dono] = feito pelo dono do produto.
- Commits e envios ao GitHub só quando o dono pedir (constituição, fluxo de desenvolvimento).
- Nenhuma chave secreta no repositório público; `.env.local` fora do Git.
- Testes antigos de `src/core` são revistos nas tarefas T052, T069 e T110.
