# Implementation Plan: Kata MVP (tudo o que está no protótipo)

**Branch**: `001-kata-mvp` | **Date**: 2026-11-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-kata-mvp/spec.md`

## Summary

Transformar o protótipo `docs/prototipo.html` no app real: PWA instalável em React e TypeScript, com
conta obrigatória (Supabase Auth: e-mail e Google), banco local primeiro (Dexie, um por conta) que
sincroniza com o Postgres do Supabase em segundo plano, e as regras de domínio (progressão dupla,
recorde por Epley, faixa) como funções puras em `src/core`. O fim do descanso com o celular bloqueado
usa Web Push disparado por um job `pg_cron`. Hospedagem na Vercel (`kata-training.vercel.app`), código
no repositório público `kata-training`. Decisões detalhadas em [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 7 (modo estrito) no app; TypeScript/Deno 2 nas Edge Functions; SQL
(Postgres 17) nas migrações.

**Primary Dependencies**: React 19, React Router 7, Zustand 5, Dexie 4, `@supabase/supabase-js` 2,
`vite-plugin-pwa` 2 (modo `injectManifest`, Workbox); novas: `@fontsource/shippori-mincho`,
`@fontsource/zen-kaku-gothic-new`, `@fontsource/barlow-condensed` (fontes offline) e, só na Edge
Function, `npm:web-push` (envio do push).

**Storage**: IndexedDB via Dexie no aparelho (banco `kata-<userId>`); Supabase Postgres na região São
Paulo com RLS; `pg_cron` + `pg_net` para o agendador.

**Testing**: Vitest + Testing Library + `fake-indexeddb` (regras e telas); pgTAP com `supabase test db`
(RLS, gatilhos); Deno test (Edge Functions); Playwright com Pixel 7 e iPhone 14 contra o Supabase local;
conferência manual no Chrome no fim.

**Target Platform**: navegadores de celular atuais: Chrome Android e Safari iOS 16.4+ (push só com o app
instalado). Desktop só para desenvolvimento.

**Project Type**: aplicativo web instalável (PWA) com backend gerenciado (Supabase).

**Performance Goals**: retorno visual do "Feito" em menos de 100 ms; app aberto offline em menos de 2 s
num Android intermediário; animações a 60 fps; outro aparelho vê as mudanças em até 1 min (SC-003);
notificação do descanso em até 10 s (SC-008).

**Constraints**: funciona inteiro offline depois do primeiro login; telas principais sem rolagem em
360×640; alvos de 44 px; contraste AA nos dois temas; animações abaixo de 3 s e com movimento reduzido;
JavaScript inicial abaixo de 250 KB comprimido (sem fontes); nenhum segredo no repositório público;
cotas gratuitas de Supabase e Vercel.

**Scale/Scope**: início com 1 usuário, projetado para até ~1.000 contas no plano gratuito; ~10 mil
séries por usuário em 3 anos; 9 histórias, ~15 telas e ~25 folhas, biblioteca de ~120 exercícios.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* Constituição v2.0.0.

| Princípio | Como o plano cumpre | Situação |
|---|---|---|
| I. Simples no meio da série | Um toque no Feito; até 3 toques do Início à série (SC-002); layout fixo 360×640 conferido no Playwright e no Chrome; alvos 44 px nos componentes de `src/ui`; destrutivas vermelhas com confirmação | ✅ |
| II. Local primeiro | Dexie primeiro com `outbox` na mesma transação; sync em segundo plano com repetição; `deleted_at`; conta obrigatória e offline depois de entrar (R1–R4) | ✅ |
| III. Testes antes do código | TDD em `src/core` (Vitest), telas com estado vazio e de erro (Testing Library), pgTAP para RLS, Playwright para os 4 fluxos críticos; portões em [quickstart.md](./quickstart.md) | ✅ |
| IV. Regras puras no núcleo | Progressão, recorde, faixa, fila, tendências, CSV e "ficha pronta" em `src/core`, sem React nem banco; recorde e faixa calculados, não guardados (R7); Epley num único lugar | ✅ |
| V. Identidade com moderação | Tokens de cor claro/escuro, fontes offline (R9), sons e animações só nos momentos da spec com `prefers-reduced-motion` e ajuste de som (R10); sem kanji na navegação | ✅ |
| VI. Privacidade | RLS em todas as tabelas com testes; exportar CSV e excluir conta (R12); nenhum SDK de terceiros de rastreio; segredos só no Supabase. LGPD (termos e política) fica como pendência antes de abrir ao público, já registrada na spec | ✅ |
| Restrições técnicas | Stack da constituição; novas dependências com motivo (fontes: offline; `web-push`: envio do push no servidor) | ✅ |
| Fluxo | Telas do protótipo já aprovadas; as telas e os avisos novos (tabela "Divergências do protótipo" da spec) são prototipados e aprovados pelo dono antes de implementar (tarefas da fase 2); divergências registradas na spec | ✅ |

**Reavaliação após o design (Phase 1)**: sem violações. O modelo de dados mantém `deleted_at` e
`user_id` em todas as tabelas, e os contratos exigem RLS testada. Não há itens em Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/001-kata-mvp/
├── plan.md              # Este arquivo
├── research.md          # Phase 0: decisões técnicas
├── data-model.md        # Phase 1: entidades, regras e valores calculados
├── quickstart.md        # Phase 1: como validar
├── contracts/
│   ├── database.md      # Tabelas, RLS, gatilhos, agendador
│   ├── edge-functions.md
│   ├── csv-export.md
│   └── routes.md        # Telas e rotas
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── core/                    # Regras puras (sem React, sem banco, sem rede)
│   ├── progression.ts       # Meta por série, deslocamento, teto anti-recorde
│   ├── records.ts           # Epley, recorde, sugestão do modo recorde, tipo de recorde
│   ├── belts.ts             # Pontos, sequência de semanas, faixa e grau
│   ├── week.ts              # Semana (seg–dom), fila, treino de hoje
│   ├── trends.ts            # Tendência por exercício e frase do mês
│   ├── summary.ts           # Volume e variações do resumo
│   ├── fichaPronta.ts       # Ficha gerada pelas 3 perguntas
│   ├── library.ts           # ~120 exercícios + busca sem acento
│   ├── csv.ts               # Exportação
│   ├── quotes.ts            # Frase do dia
│   └── types.ts
├── data/
│   ├── db.ts                # Dexie por conta (kata-<userId>) + kata-accounts
│   ├── repos/               # Leitura e escrita por entidade (grava + outbox na mesma transação)
│   ├── sync/                # push (outbox), pull (cursores), agendamento e repetição
│   ├── supabase.ts          # Cliente
│   ├── auth.ts              # Entrar, criar conta, Google, esqueci a senha, sair
│   └── push.ts              # Permissão, inscrição, alarmes do descanso
├── features/
│   ├── entrada/             # Conta, nova senha, primeira ficha, ficha pronta
│   ├── inicio/
│   ├── fichas/              # Lista, detalhe do treino, folhas de ficha/treino/exercício, biblioteca
│   ├── treino/              # Lista, exercício, modo recorde, descanso, menu, tabela, resumo, questionário
│   ├── historico/
│   ├── progresso/           # Frase do mês, faixa, grupos, curva
│   ├── pessoal/             # Conta, ajustes, exportar, sair, excluir
│   └── dicas/               # Dicas por tela (coach) e dados de exemplo do Progresso
├── ui/                      # Botão Feito, abas, folha, aviso (toast), estado de erro (ErrorState.tsx), selo/tag, sol, onda, folhas, grou, sons, tokens
├── sw.ts                    # Service worker: cache + push + clique na notificação
├── app/                     # Rotas, guardas, layout com abas, tema, aviso de instalar (InstallPrompt.tsx, installState.ts), aviso de nova versão
└── test/                    # setup, fábricas de dados de teste

supabase/
├── migrations/              # Tabelas, RLS, gatilhos, pg_cron
├── functions/
│   ├── send-rest-alarms/
│   └── delete-account/
├── tests/                   # pgTAP
└── config.toml

e2e/                         # Playwright: fluxos do quickstart
public/                      # Ícones, manifest, imagem da onda
vercel.json                  # Reescrita para index.html e cabeçalhos
```

**Structure Decision**: projeto único (app web) com a pasta `supabase/` para a nuvem, seguindo as camadas
de `docs/ARQUITETURA.md` (`features` → `data` → `core`). O esqueleto atual do Vite (`App.tsx`,
`App.css`, `assets/`) é substituído; os testes antigos de `src/core` são revistos contra a spec na fase
de tarefas (R15).

## Ordem de construção (para o /speckit-tasks)

1. **Preparação**: tarefas "[Dono]" da spec + instalar o Docker Desktop; Git e repositório
   `kata-training`; Supabase local; migrações e RLS; tokens, fontes e componentes base; PWA.
2. **Núcleo**: regras de `src/core` com TDD (progressão, recorde, semana e fila, faixa, tendências,
   resumo, ficha pronta, biblioteca, CSV).
3. **Dados**: Dexie por conta, repositórios com outbox, sincronização, autenticação.
4. **Histórias na ordem da spec**: US4 Fichas → US1 Treino → US2 Recorde → US3 Concluir → US5 Entrada →
   US6 Início → US7 Histórico → US8 Progresso e faixa → US9 Pessoal.
5. **Notificação do descanso**: push, alarmes, `pg_cron`, Edge Function.
6. **Acabamento**: animações e sons, dicas, acessibilidade, conferência no Chrome, publicação na Vercel e
   teste no celular real.

O uso real só começa com tudo pronto (clarificação de 2026-11-22).

## Complexity Tracking

Sem violações da constituição a justificar.
