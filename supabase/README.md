# Supabase do Kata

Banco, regras de acesso e funções do app. O repositório é público: **nenhum segredo entra aqui**.

| Pasta | O que tem |
|---|---|
| `migrations/` | Tabelas, RLS, gatilhos e o agendador do descanso (`0004`) |
| `tests/` | Testes pgTAP (`npm run test:db`) |
| `functions/` | Edge Functions `delete-account` e `send-rest-alarms` (`npm run test:functions`) |

## Aviso do fim do descanso (Web Push)

O app grava em `rest_alarms` a hora em que o descanso acaba. O job `rest-alarms` do `pg_cron` roda a
cada 5 s e, só quando há alarme vencido, chama a função `send-rest-alarms`, que manda o push.

### 1. Gerar as chaves VAPID (uma vez)

Numa pasta fora do repositório:

```sh
npx web-push generate-vapid-keys
```

Saem duas chaves. A **pública** vai para o app e para a função; a **privada** só para a função.
Gere também um segredo para o cron, por exemplo com `openssl rand -hex 32`.

### 2. Guardar os segredos no projeto real

```sh
supabase secrets set VAPID_PUBLIC_KEY=<pública> VAPID_PRIVATE_KEY=<privada> \
  VAPID_SUBJECT=mailto:<seu e-mail> CRON_SECRET=<segredo do cron>
```

Na Vercel, cadastre `VITE_VAPID_PUBLIC_KEY` com a mesma chave pública.

### 3. Ligar o agendador no projeto real

Em Database → Extensions, ligue `pg_cron` e `pg_net` (a migração `0004` também tenta ligar). Depois,
no SQL Editor, guarde no Vault o endereço da função e o mesmo `CRON_SECRET`:

```sql
select vault.create_secret('https://<ref>.supabase.co/functions/v1/send-rest-alarms', 'rest_alarms_url');
select vault.create_secret('<segredo do cron>', 'cron_secret');
```

Sem esses dois segredos no Vault, o job roda mas não chama nada.

### Local

- `supabase/functions/.env` (fora do Git) com `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
  `VAPID_SUBJECT` e `CRON_SECRET`; `supabase functions serve` lê esse arquivo.
- `.env.local` e `.env.test.local` com `VITE_VAPID_PUBLIC_KEY`.
- No Vault local, o endereço visto de dentro do Docker:

```sql
select vault.create_secret('http://host.docker.internal:54321/functions/v1/send-rest-alarms', 'rest_alarms_url');
select vault.create_secret('<CRON_SECRET do functions/.env>', 'cron_secret');
```

## Publicar

```sh
supabase db push
supabase functions deploy delete-account
supabase functions deploy send-rest-alarms   # verify_jwt = false vem do config.toml
```
