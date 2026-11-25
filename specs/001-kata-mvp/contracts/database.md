# Contrato: banco na nuvem (Supabase/Postgres)

Campos de cada tabela: [data-model.md](../data-model.md). Este contrato fixa as regras que os testes
pgTAP (`supabase/tests/`) verificam.

## Tabelas

`profiles`, `fichas`, `treinos`, `custom_exercises`, `ficha_exercises`, `sessions`, `set_logs`,
`push_subscriptions`, `rest_alarms`, todas no schema `public`.

## Regras obrigatórias

1. **RLS ligada em todas as tabelas.** Política única por tabela: `user_id = auth.uid()` para
   select, insert, update e delete (`profiles`: `id = auth.uid()`). Usuário anônimo não lê nada.
2. **`user_id` com padrão `auth.uid()`** e chave estrangeira para `auth.users(id) on delete cascade`.
   Excluir o usuário apaga tudo.
3. **Gatilho `set_updated_at`** antes de insert e update: `updated_at = now()`, ignorando o valor enviado.
4. **Índices** `(user_id, updated_at)` em todas as tabelas sincronizadas (cursor da sincronização) e
   `rest_alarms (status, fire_at)`.
5. **Restrições** que repetem as regras do modelo: `rep_min <= rep_max`, `effort between 1 and 5`,
   `weight_kg >= 0`, `reps >= 1`, `load_step in (1,2,2.5,5,10)`, `position between 0 and 5` em
   `treinos`, índice único parcial de uma ficha ativa por usuário (`where is_active and deleted_at is null`)
   e uma sessão `in_progress` por usuário.
6. **Criação do perfil**: gatilho em `auth.users` cria a linha de `profiles` com o nome vindo do cadastro
   (`raw_user_meta_data.name` ou o nome do Google).

## Agendador

- Extensões `pg_cron` e `pg_net` ligadas.
- Job `rest-alarms` com agenda `5 seconds`: se existir `rest_alarms` com `status = 'pending' and
  fire_at <= now()`, chama `net.http_post` para a função `send-rest-alarms` com a chave guardada no
  Vault do Supabase. Sem alarme vencido, não chama nada.

## Testes exigidos (pgTAP)

- Usuário A não lê, altera nem apaga linhas do usuário B em nenhuma tabela.
- `updated_at` enviado pelo cliente é ignorado.
- Segunda ficha ativa e segunda sessão `in_progress` falham.
- Apagar o usuário em `auth.users` não deixa linhas órfãs.
