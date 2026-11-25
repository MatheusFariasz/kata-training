# Contrato: Edge Functions

Todas em `supabase/functions/`, Deno. Segredos só em `supabase secrets` (nunca no repositório público).

## `send-rest-alarms` (chamada só pelo job do `pg_cron`)

- **Autenticação**: cabeçalho `Authorization: Bearer <CRON_SECRET>`; qualquer outro valor → `401`.
- **Entrada**: corpo vazio.
- **Efeito**: pega até 100 `rest_alarms` com `status = 'pending' and fire_at <= now()` (com
  `for update skip locked`), envia um Web Push para cada `push_subscriptions` com o conteúdo abaixo e
  marca `status = 'sent'`. Push com resposta 404/410 apaga a inscrição.
- **Conteúdo do push** (JSON): `{ "type": "rest-end", "title": "Descanso acabou", "body": "Próxima série de <exercise_name>", "url": "/treino" }`.
- **Saída**: `200 { "sent": n, "failed": n }`.
- **Segredos**: `CRON_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.

## `delete-account` (chamada pelo app em Pessoal → Excluir conta)

- **Autenticação**: JWT do usuário (`Authorization: Bearer <access_token>`); sem JWT válido → `401`.
- **Entrada**: `{ "confirm": "EXCLUIR" }`; outro valor → `400`.
- **Efeito**: `auth.admin.deleteUser(uid)` com a chave secreta; as tabelas apagam em cascata.
- **Saída**: `200 { "deleted": true }`. Depois disso o app apaga o banco local `kata-<uid>`, tira o id de
  `kata-accounts` e volta para a entrada.

## Operações feitas direto pelo app (sem função, protegidas por RLS)

| Operação | Como |
|---|---|
| Enviar alterações | `upsert` por tabela, em lotes de até 500 linhas |
| Baixar alterações | `select * where updated_at > :cursor order by updated_at limit 1000` |
| Agendar o fim do descanso | `insert into rest_alarms` |
| Cancelar o alarme | `update rest_alarms set status = 'canceled' where id = :id and status = 'pending'` |
| Salvar a inscrição de push | `upsert into push_subscriptions on conflict (endpoint)` |
