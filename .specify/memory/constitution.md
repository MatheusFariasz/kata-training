<!--
Sync Impact Report
- Version change: 1.0.0 → 2.0.0 (MAJOR: a regra "funciona sem conta" do princípio II foi redefinida)
- Modified principles: II. Local primeiro (título mantido); conta passa a ser obrigatória antes do
  primeiro uso; o uso offline depois de entrar continua garantido
- Added sections: none
- Removed sections: none
- Motivo: emenda aprovada pelo dono do produto em 2026-11-22 para seguir o protótipo
  (spec 001-kata-mvp, FR-001)
- Templates: plan/spec/tasks templates read this file at runtime; no template edits required
- Follow-up: docs/ARQUITETURA.md, passo 4 de "Sincronização", ainda diz "Sem conta, o app funciona igual"
- Deferred TODOs: none
-->
# Kata Constitution

## Core Principles

### I. Simples no meio da série

O Kata é usado com o celular numa mão, cansado, entre uma série e outra. Toda tela MUST seguir estas regras:

- Registrar uma série MUST custar um toque quando a pessoa fez o que estava previsto.
- Qualquer parte do app MUST ser alcançada em até 3 toques a partir de uma aba; só fluxos complexos podem chegar a 4.
- As telas principais MUST caber sem rolagem num celular de 360×640; só Progresso e Pessoal podem rolar.
- Cada tela MUST ter uma ação principal clara; textos MUST usar palavras de academia, não termos técnicos.
- Alvos de toque MUST ter no mínimo 44×44 px; ações destrutivas MUST pedir confirmação e ser vermelhas.
- Decisões de interface seguem as heurísticas de Nielsen.

Rationale: se registrar um treino der trabalho, a pessoa volta para o papel ou para o bloco de notas.

### II. Local primeiro

- Toda gravação MUST ir primeiro para o banco local do aparelho e aparecer na tela sem esperar a rede.
- O app MUST funcionar inteiro sem internet durante o treino; a sincronização com a nuvem acontece em segundo plano.
- Nenhuma ação do usuário pode se perder: falhas de sincronização MUST ficar numa fila e ser repetidas.
- Apagar MUST marcar a linha como apagada (`deleted_at`) para que a sincronização propague.
- O app MUST exigir conta antes do primeiro uso; só criar conta e entrar precisam de internet.
- Depois de entrar, o app MUST continuar funcionando inteiro sem internet, inclusive ao reabrir sem rede.

Rationale: academia tem sinal ruim, e perder um treino registrado destrói a confiança no app.
A conta na entrada garante backup e troca de celular desde o primeiro treino.

### III. Testes antes do código (NÃO NEGOCIÁVEL)

- TDD é obrigatório: escrever o teste, ver o teste falhar, implementar, ver passar, refatorar.
- Toda regra do núcleo (progressão, recorde, faixa, semana leve, sincronização) MUST ter teste unitário antes da implementação.
- Toda tela MUST ter teste de componente para a ação principal e para os estados vazio e de erro.
- Os fluxos críticos MUST ter teste de ponta a ponta num celular emulado: entrar e criar ficha, fazer um treino, bater recorde, concluir.
- Uma entrega só termina com os testes, a checagem de tipos e o lint passando; depois de completo, o app é conferido no Chrome.

Rationale: as regras de progressão e faixa mexem com a motivação do usuário; um erro silencioso nelas é pior do que uma tela feia.

### IV. Regras puras no núcleo

- A lógica de domínio MUST ficar em `src/core` como funções puras, sem React, sem banco e sem rede.
- As dependências só descem: `features` → `data` → `core`; `core` não importa nada do app.
- Números de treino MUST usar as unidades do domínio (kg, reps, segundos) e arredondar só na exibição.
- Fórmulas (1RM de Epley, pontos de faixa, metas) MUST ter um único lugar no código.

Rationale: regras puras são fáceis de testar e de reaproveitar na versão desktop.

### V. Identidade com moderação e acessível

- O visual segue a identidade ukiyo-e do protótipo (paleta Onda de Kanagawa, Shippori Mincho, Zen Kaku Gothic, Barlow Condensed), sempre por tokens de cor.
- Todas as telas MUST funcionar no tema claro e no escuro com contraste AA.
- Animações e sons só aparecem em momentos de significado (registrar, descanso, recorde, concluir, subir de grau), duram menos de 3 s e MUST respeitar `prefers-reduced-motion` e o ajuste de som do usuário.
- Kanji não é usado como elemento de navegação ou título.

Rationale: o tema dá personalidade, mas nunca pode atrapalhar o registro ou excluir quem usa leitor de tela.

### VI. Privacidade e dados do usuário

- Dados de treino pertencem ao usuário: cada linha na nuvem MUST ter dono e ser protegida por RLS.
- O usuário MUST conseguir exportar seus dados e excluir a conta com todos os dados.
- Nenhum rastreador ou SDK de terceiros que envie dados pessoais sem consentimento explícito.
- O app MUST atender à LGPD antes de abrir contas para o público.

Rationale: confiança é o que faz alguém registrar anos de treino num app.

## Restrições técnicas

- PWA instalável com React, TypeScript em modo estrito e Vite; offline com `vite-plugin-pwa`.
- Banco local: IndexedDB via Dexie. Nuvem: Supabase (Auth, Postgres com RLS, Edge Functions).
- Estado de tela com Zustand; rotas com React Router; estilo com CSS e tokens, sem biblioteca de componentes.
- Testes: Vitest e Testing Library; ponta a ponta com Playwright (Pixel 7 e iPhone 14).
- Interface em português do Brasil; carga em kg.
- Nova dependência só entra com motivo registrado no plano da feature.
- A decisão por PWA aceita a limitação do descanso com a tela bloqueada no iPhone; o plano é
  Wake Lock, tempo calculado pelo horário de término e push agendado quando houver rede.

## Fluxo de desenvolvimento

- Toda feature segue o Spec Kit: especificar → esclarecer → planejar → tarefas → analisar → implementar.
- Uma tela nova ou muito alterada MUST ser prototipada antes (no protótipo navegável) e aprovada pelo dono do produto.
- Decisões de produto em aberto são levadas ao dono do produto em perguntas objetivas, com uma opção recomendada.
- O protótipo em `docs/prototipo.html` é a referência visual; quando a implementação diverge dele, a especificação explica por quê.
- Commits e envios ao GitHub só acontecem quando o dono do produto pedir.
- Portões de qualidade antes de dar uma tarefa por feita: testes, checagem de tipos e lint passando.

## Governance

Esta constituição vale acima de outras práticas do projeto. Planos e tarefas MUST checar conformidade
com ela na seção de Constitution Check; uma violação só entra com justificativa escrita no plano.

Emendas: proposta escrita, aprovação do dono do produto e atualização deste arquivo com nova versão.
Versionamento semântico: MAJOR para remover ou redefinir princípio, MINOR para princípio ou seção nova,
PATCH para ajuste de redação. Revisão de conformidade a cada feature, no `/speckit-analyze`.
Orientações do dia a dia ficam em `docs/ARQUITETURA.md`.

**Version**: 2.0.0 | **Ratified**: 2026-11-22 | **Last Amended**: 2026-11-22
