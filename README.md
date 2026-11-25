# Kata · ficha de treino

PWA para registrar treinos de musculação com um toque, que funciona sem internet. Visual inspirado no
ukiyo-e (A Grande Onda de Kanagawa, Hokusai, c. 1831, domínio público).

- Protótipo navegável: `docs/prototipo.html`
- Arquitetura: `docs/ARQUITETURA.md`
- Especificação, plano e tarefas (Spec Kit): `specs/001-kata-mvp/`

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
npm run test:db      # RLS, gatilhos e restrições (pgTAP)
npm run e2e          # ponta a ponta (Pixel 7 e iPhone 14 emulados)
```

## Segurança

O repositório é público: nenhuma chave secreta entra no código. O app só usa a URL e a chave pública do
Supabase; as chaves secretas ficam nos segredos do Supabase e da Vercel.
