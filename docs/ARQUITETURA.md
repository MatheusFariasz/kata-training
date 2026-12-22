# Kata · arquitetura

Kata é uma ficha de treino. O app é muito simples de usar no meio da série e funciona sem internet. O protótipo navegável está em `docs/prototipo.html` e serve de referência visual e de regras.

## Decisões

| Tema | Decisão | Por quê |
|---|---|---|
| Plataforma | PWA instalável: React 19 + TypeScript + Vite | Um código só, sem loja, rápido de lançar. A versão desktop depois reaproveita tudo. |
| Dados | Local primeiro (IndexedDB via Dexie), um banco por conta (`kata-<userId>`), com sincronização para o Supabase | A academia costuma ter sinal ruim. O treino nunca espera a rede. Duas contas no mesmo celular não se veem. |
| Nuvem | Supabase na região São Paulo: Auth (Google e e-mail com "Esqueci a senha"; Apple depois), Postgres com RLS, Edge Functions | Conta, backup e troca de celular. Cada linha tem `user_id` e só o dono lê. Dados no Brasil ajudam na LGPD. |
| Agendador | `pg_cron` + `pg_net` no Supabase, com Web Push (VAPID) | Dispara a notificação push do fim do descanso com o celular bloqueado. |
| Hospedagem | Vercel, plano grátis, `kata-treino.vercel.app`, publicada a cada envio ao GitHub | Simples e com link de teste por mudança. O plano grátis não permite uso comercial: rever antes de cobrar. |
| Código | Repositório público no GitHub | Nenhuma chave secreta no código: só a URL e a chave pública do Supabase vão para o app. |
| Offline e instalação | `vite-plugin-pwa` (Workbox, modo `injectManifest`) | Cache do app, manifest, ícone na tela inicial e o service worker próprio que mostra o push. |
| Estado de tela | Zustand | Pouco código. Os dados persistentes ficam no Dexie, não no estado. |
| Rotas | React Router | Abas e telas do treino. |
| Estilo | CSS com tokens (cores claro/escuro do protótipo) | Mantém a identidade ukiyo-e sem biblioteca de componentes. |
| Sons | Web Audio sintetizado (madeira, taiko, koto, sino) | Sem arquivos de áudio, igual ao protótipo. |
| Testes | TDD, em 3 camadas (abaixo) e teste no Chrome com o app completo | As regras de progressão, recorde e faixa não podem quebrar sem a gente ver. |

## Camadas do código

```
src/
  core/       regras puras, sem React e sem banco (progressão, recorde, faixa, semana leve)
  data/       Dexie (tabelas locais), fila de sincronização e cliente Supabase
  features/   telas por assunto: inicio, fichas, treino, progresso, historico, pessoal, entrada
  ui/         componentes visuais reaproveitados (botão Feito, abas, folhas, sol)
  test/       configuração dos testes
e2e/          fluxos de ponta a ponta (Playwright)
```

As setas só descem: `features` usa `core` e `data`, `data` usa `core`, e `core` não importa nada do app.

## Sincronização (local primeiro)

1. Toda gravação vai primeiro para o Dexie e entra numa fila `outbox`.
2. Com internet, a fila envia para o Supabase (`upsert`). Ao abrir o app, baixa o que mudou desde a última vez (`updated_at`).
3. Conflitos: fichas e exercícios usam "a última edição vence", pelo `updated_at`. Treinos e séries quase nunca são editados em dois lugares, então só são acrescentados. Apagar marca `deleted_at` em vez de sumir com a linha.
4. A conta é obrigatória na entrada. Só criar a conta e entrar precisam de internet. Depois de entrar, o app funciona inteiro sem rede, e a sincronização acontece quando a rede voltar.

### Banco por conta

- Cada conta tem o seu banco no aparelho, `kata-<userId>`; `kata-accounts` lista as contas que já entraram.
- **Sair** só fecha o banco: os dados e a fila ficam no aparelho e voltam sem baixar de novo quando a mesma conta entra. Outra conta abre outro banco e não vê nada.
- **Excluir a conta** chama a Edge Function `delete-account` (apaga o usuário; as tabelas apagam em cascata) e, só se deu certo, apaga o banco `kata-<userId>` do aparelho.
- Num celular novo, o app espera a primeira sincronização antes de decidir se a pessoa ainda precisa montar a primeira ficha (senão criaria uma ficha duplicada).
- Recorde, "última vez", curvas do Progresso e a faixa são **calculados** das sessões e séries (`src/core`), nunca guardados: uma fonte só de verdade entre aparelhos.

## Descanso com a tela bloqueada

Um PWA não consegue rodar um cronômetro com o celular bloqueado, principalmente no iPhone. O plano é:

1. Durante o treino, a tela não apaga (Screen Wake Lock). Isso resolve a maior parte dos casos.
2. O descanso é calculado pelo horário de término, não por contagem. Quem bloqueia e volta vê o tempo certo na hora.
3. Com internet, o app agenda uma notificação push no Supabase para o fim do descanso; o `pg_cron` confere os avisos pendentes e os envia (funciona no Android e no iPhone com o app instalado, iOS 16.4 ou mais novo).
4. A vibração funciona no Android. O iPhone não deixa um site vibrar.

Como o agendador funciona (detalhes e segredos em `supabase/README.md`):

```
app ── começa o descanso ──▶ insert rest_alarms (fire_at, pending)
app ── registra, pula ou o descanso acaba na frente ──▶ update status = canceled
pg_cron, a cada 5 s ──▶ rest_alarms_tick(): só se houver alarme vencido, net.http_post
send-rest-alarms ──▶ claim_rest_alarms(): pega e marca `sent` (skip locked, nunca repete) ──▶ Web Push
service worker ──▶ "Descanso acabou · Próxima série de …"; o toque volta ao último exercício
```

- No primeiro treino o app explica e pede a permissão; "Agora não" não pergunta de novo.
- A inscrição de push é do navegador: `save_push_subscription` a passa para a conta que entrou (duas contas no mesmo celular).
- Agendar e cancelar rodam em fila no app: pular logo depois de registrar nunca deixa um alarme para trás.
- Com o app em segundo plano, o fim do descanso na tela não cancela o alarme, para o push chegar.
- O service worker sempre mostra a notificação (o Safari cancela a inscrição de quem recebe push sem mostrar nada).

Se isso não bastar no uso real, dá para empacotar o mesmo código como app nativo depois (Capacitor), com notificação local.

## Atualização e tamanho

- O service worker é registrado no `main.tsx` (`virtual:pwa-register`). Versão nova espera; o app mostra "Nova versão: toque para atualizar" fora do treino e só troca quando a pessoa toca.
- Progresso, Histórico e Pessoal vêm em arquivos à parte (rotas `lazy`); o service worker guarda todos, então abrem sem internet.
- Medido em dezembro de 2026: JavaScript inicial com 187 KB comprimidos (meta: 250 KB); abrir sem internet levou cerca de 0,3 s com o processador 4× mais lento (meta: 2 s).

## Testes

- **Regras (Vitest):** escritas antes do código (TDD), para tudo que está em `core`.
- **Telas (Testing Library):** cada tela renderiza, responde ao toque e grava no banco local.
- **Banco (pgTAP):** RLS entre contas, gatilhos, restrições, cascata ao apagar o usuário e o agendador do descanso.
- **Edge Functions (Deno):** `delete-account` e `send-rest-alarms`, com as dependências trocadas por falsas.
- **Ponta a ponta (Playwright, Pixel 7 e iPhone 14 emulados, sempre no Supabase local):** criar conta e ficha, fazer um treino, bater recorde, concluir, sair e voltar, outra conta, alarme do descanso no banco, layout em 360×640 com alvos de 44 px e contagem de toques, e acessibilidade (axe) nos temas claro e escuro.
- **Chrome:** com o app completo, um passeio guiado pelo Chrome para conferir visual, animações e sons.

Comandos: `npm test`, `npm run test:watch`, `npm run typecheck`, `npm run test:db`, `npm run test:functions`, `npm run e2e`.

## Regras já decididas (do protótipo)

- **Progressão dupla por série:** cada série compara com a mesma série da última vez. Chegou ao topo da faixa de reps, a carga sobe um passo e as reps voltam ao mínimo; senão, +1 rep.
- **Recorde:** 1RM estimado (Epley: `carga × (1 + reps/30)`). Fora do modo recorde, a meta nunca vem pronta para bater recorde. O modo recorde sugere o mínimo que passa.
  - **Recorde programado:** feito no modo recorde. Mostra o sol vermelho.
  - **Recorde surpresa:** feito fora do modo recorde. Mostra o sol dourado.
- **Faixa (ritmo rápido):** treino completo vale 1 ponto e pela metade vale 0,5. Com 4 ou mais semanas seguidas de ficha completa, cada treino vale ×1,5. São 7 faixas, cada uma com 4 graus. Ficar sem treinar não baixa a faixa; apagar ou corrigir um treino salvo recalcula os pontos e pode baixá-la.

| Faixa | Branca | Amarela | Laranja | Verde | Azul | Marrom | Preta |
|---|---|---|---|---|---|---|---|
| Pontos | 0 | 8 | 24 | 50 | 90 | 150 | 240 |

## Escopo do MVP

- **Já no protótipo:**
  - entrada com conta e ficha obrigatória;
  - fichas;
  - treino com modo recorde;
  - questionário pós-treino;
  - histórico;
  - progresso;
  - faixa;
  - pessoal;
  - animações e sons.
- **Falta decidir a tela antes de fazer (protótipo primeiro):**
  - exercício por tempo;
  - peso corporal e medidas;
  - lembrete de treino;
  - treino avulso;
  - semana leve;
  - reordenar exercícios arrastando.
- **Feito na Feature 2** (`specs/002-ajustes-acessibilidade-historico/`): editar e apagar treino no Histórico, sons em 3 grupos com volume, aviso do descanso em Pessoal, contraste, tamanho do texto e leitor de tela.
- **Biblioteca:** pelo menos 100 exercícios com busca, e a opção de criar um que não está na lista.
- **Fora do MVP:**
  - calculadora de anilhas;
  - supersérie e drop set;
  - vídeo de exercício;
  - integração com Saúde;
  - versão social;
  - versão desktop.
