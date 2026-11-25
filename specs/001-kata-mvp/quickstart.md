# Quickstart: validar o Kata MVP

Guia para provar que a feature funciona de ponta a ponta. Detalhes de dados em
[data-model.md](./data-model.md); regras da nuvem em [contracts/](./contracts/).

## Pré-requisitos

- Node 22+, `npm install` feito.
- Docker Desktop aberto e Supabase CLI instalada (`supabase --version`) para a nuvem local.
- `.env.local` (fora do Git) com `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` do Supabase
  local (mostrados por `supabase start`) ou do projeto real, para o teste no celular.
- Para o teste no celular: as tarefas "[Dono]" da spec feitas (Supabase, Google, Vercel).

## 1. Portões de qualidade (toda entrega)

```bash
npm run typecheck     # tipos sem erro
npm run lint          # sem erro
npm test              # Vitest: regras de src/core e telas
supabase start        # nuvem local
supabase test db      # pgTAP: RLS, gatilhos, restrições
npm run e2e           # Playwright: Pixel 7 e iPhone 14
```

Resultado esperado: tudo verde. Uma tarefa só termina assim (constituição, princípio III).

## 2. Fluxos de ponta a ponta (Playwright, contra a nuvem local)

| Fluxo | Passos | Esperado |
|---|---|---|
| Entrar e ficha pronta | `/entrar` → criar conta por e-mail → Ficha pronta: 3 dias, Hipertrofia, Começando | Fichas com A, B, C, 3 exercícios cada, 3 × 8–12 |
| Treino com um toque | Início → Começar treino → 1º exercício → Feito | "Série 1 registrada", descanso 1:30 correndo |
| Feito no descanso | Tocar Feito durante o descanso | Não registra; "Registrar agora"; segundo toque registra |
| Recorde programado | Exercício com recorde → Modo recorde → Tentar recorde | Sol vermelho, "Recorde!" |
| Recorde surpresa | Fora do modo, + até passar o recorde → Feito | Sol dourado, "Recorde surpresa!" |
| Concluir | Finalizar → Finalizar mesmo assim → 4 perguntas → Salvar | Volta ao Início, fila andou, dia marcado no Histórico |
| Offline | Modo avião do navegador → treino completo → voltar a rede | Nada perdido; linhas aparecem no banco em até 1 min |
| Sair e voltar | Pessoal → Sair → entrar de novo | Mesmos dados, sem baixar de novo |
| Outra conta | Sair → criar conta B | B não vê nada de A |
| Aviso de instalar | Abrir `/` no navegador comum; depois emular o app instalado | Aviso "Adicione o Kata à tela inicial" com "Instalar" e "Agora não"; instalado, não aparece |

## 3. Conferência manual no Chrome (fim da feature)

`npm run dev`, DevTools no modo celular 360×640, temas claro e escuro:

- Nenhuma tela principal rola (só Progresso e Pessoal).
- Contraste AA (Lighthouse → Acessibilidade sem falhas de contraste).
- Animações e sons nos momentos certos; com "Reduzir movimento" do sistema, sem movimento.
- Comparar lado a lado com `docs/prototipo.html`.

## 4. Teste no celular real (tarefa 11 do dono)

1. Abrir `https://kata-training.vercel.app` no celular, instalar na tela inicial.
2. Entrar com Google; permitir notificações no primeiro treino.
3. Registrar uma série, bloquear o celular.
4. Esperado: notificação "Descanso acabou" em até 10 s depois do fim; ao abrir, o tempo está certo.
5. Repetir com o celular em modo avião: sem notificação, mas tudo salvo e enviado quando a rede voltar.
