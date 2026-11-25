# Kata · arquitetura

Kata é uma ficha de treino. O app é muito simples de usar no meio da série e funciona sem internet. O protótipo navegável está em `docs/prototipo.html` e serve de referência visual e de regras.

## Decisões

| Tema | Decisão | Por quê |
|---|---|---|
| Plataforma | PWA instalável: React 19 + TypeScript + Vite | Um código só, sem loja, rápido de lançar. A versão desktop depois reaproveita tudo. |
| Dados | Local primeiro (IndexedDB via Dexie) com sincronização para o Supabase | A academia costuma ter sinal ruim. O treino nunca espera a rede. |
| Nuvem | Supabase na região São Paulo: Auth (Google e e-mail com "Esqueci a senha"; Apple depois), Postgres com RLS, Edge Functions | Conta, backup e troca de celular. Cada linha tem `user_id` e só o dono lê. Dados no Brasil ajudam na LGPD. |
| Agendador | `pg_cron` + `pg_net` no Supabase | Dispara a notificação push do fim do descanso com o celular bloqueado. |
| Hospedagem | Vercel, plano grátis, `kata-training.vercel.app`, publicada a cada envio ao GitHub | Simples e com link de teste por mudança. O plano grátis não permite uso comercial: rever antes de cobrar. |
| Código | Repositório público no GitHub | Nenhuma chave secreta no código: só a URL e a chave pública do Supabase vão para o app. |
| Offline e instalação | `vite-plugin-pwa` (Workbox) | Cache do app, manifest e ícone na tela inicial. |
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

## Descanso com a tela bloqueada

Um PWA não consegue rodar um cronômetro com o celular bloqueado, principalmente no iPhone. O plano é:

1. Durante o treino, a tela não apaga (Screen Wake Lock). Isso resolve a maior parte dos casos.
2. O descanso é calculado pelo horário de término, não por contagem. Quem bloqueia e volta vê o tempo certo na hora.
3. Com internet, o app agenda uma notificação push no Supabase para o fim do descanso; o `pg_cron` confere os avisos pendentes e os envia (funciona no Android e no iPhone com o app instalado, iOS 16.4 ou mais novo).
4. A vibração funciona no Android. O iPhone não deixa um site vibrar.

Se isso não bastar no uso real, dá para empacotar o mesmo código como app nativo depois (Capacitor), com notificação local.

## Testes

- **Regras (Vitest):** escritas antes do código (TDD), para tudo que está em `core`.
- **Telas (Testing Library):** cada tela renderiza, responde ao toque e grava no banco local.
- **Ponta a ponta (Playwright, Pixel 7 e iPhone 14 emulados):** criar conta e ficha, fazer um treino, bater recorde e concluir.
- **Chrome:** com o app completo, um passeio guiado pelo Chrome para conferir visual, animações e sons.

Comandos: `npm test`, `npm run test:watch`, `npm run typecheck`, `npm run e2e`.

## Regras já decididas (do protótipo)

- **Progressão dupla por série:** cada série compara com a mesma série da última vez. Chegou ao topo da faixa de reps, a carga sobe um passo e as reps voltam ao mínimo; senão, +1 rep.
- **Recorde:** 1RM estimado (Epley: `carga × (1 + reps/30)`). Fora do modo recorde, a meta nunca vem pronta para bater recorde. O modo recorde sugere o mínimo que passa.
  - **Recorde programado:** feito no modo recorde. Mostra o sol vermelho.
  - **Recorde surpresa:** feito fora do modo recorde. Mostra o sol dourado.
- **Faixa (ritmo rápido):** treino completo vale 1 ponto e pela metade vale 0,5. Com 4 ou mais semanas seguidas de ficha completa, cada treino vale ×1,5. São 7 faixas, cada uma com 4 graus.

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
  - editar e apagar treino no histórico;
  - reordenar exercícios arrastando.
- **Biblioteca:** pelo menos 100 exercícios com busca, e a opção de criar um que não está na lista.
- **Fora do MVP:**
  - calculadora de anilhas;
  - supersérie e drop set;
  - vídeo de exercício;
  - integração com Saúde;
  - versão social;
  - versão desktop.
