# Kata · ficha de treino

PWA para registrar treinos de musculação com um toque, que funciona sem internet. Visual inspirado no
ukiyo-e (A Grande Onda de Kanagawa, Hokusai, c. 1831, domínio público).

- Protótipo navegável: `docs/prototipo.html`
- Arquitetura: `docs/ARQUITETURA.md`
- Especificação, plano e tarefas (Spec Kit): `specs/001-kata-mvp/` e
  `specs/002-ajustes-acessibilidade-historico/`

## Stack

React 19 + TypeScript + Vite, PWA com `vite-plugin-pwa`; banco local Dexie (IndexedDB) sincronizado com
Supabase (Auth, Postgres com RLS, Edge Functions, `pg_cron`); Zustand e React Router; testes com Vitest,
Testing Library, pgTAP e Playwright. Hospedagem na Vercel.

## Rodar

```bash
npm install
cp .env.example .env.local   # preencha com o Supabase local ou do projeto
npm run dev
```

## Testes e portões de qualidade

```bash
npm run check        # tipos + lint + testes (Vitest)
supabase start       # Supabase local (precisa do Docker Desktop)
npm run test:db      # RLS, gatilhos, restrições e agendador (pgTAP)
npm run test:functions  # Edge Functions (Deno)
npm run e2e          # ponta a ponta (Pixel 7 e iPhone 14 emulados), inclui layout e acessibilidade
```

Os testes de ponta a ponta usam só o Supabase local: crie `.env.test.local` com `VITE_SUPABASE_URL`,
`VITE_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY` mostrados por `supabase start`.

## Aviso do fim do descanso

Web Push com chaves VAPID e um job do `pg_cron`. Como gerar as chaves, guardar os segredos e ligar o
agendador: `supabase/README.md`. No app, `VITE_VAPID_PUBLIC_KEY` (sem ela, o aviso fica desligado).

## Segurança

O repositório é público: nenhuma chave secreta entra no código. O app só usa a URL e a chave pública do
Supabase; as chaves secretas ficam nos segredos do Supabase e da Vercel.
