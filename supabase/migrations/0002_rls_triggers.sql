-- Kata · segurança, updated_at e índices (contracts/database.md, regras 1 a 5)

-- updated_at sempre vem do servidor: o valor enviado pelo aparelho é ignorado.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_at := coalesce(new.created_at, now());
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'fichas', 'treinos', 'custom_exercises', 'ficha_exercises',
    'sessions', 'set_logs', 'push_subscriptions', 'rest_alarms'
  ] loop
    execute format(
      'create trigger set_updated_at before insert or update on public.%I
         for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    -- O acesso pela API é liberado tabela a tabela, só para quem entrou.
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;

  foreach t in array array[
    'fichas', 'treinos', 'custom_exercises', 'ficha_exercises',
    'sessions', 'set_logs', 'push_subscriptions', 'rest_alarms'
  ] loop
    execute format(
      'create policy owner_all on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create index %I on public.%I (user_id, updated_at)', t || '_sync_idx', t);
  end loop;
end;
$$;

-- profiles: o dono é o próprio id; o perfil nasce pelo gatilho de cadastro, então o aparelho não insere.
create policy owner_select on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy owner_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke insert, delete on public.profiles from authenticated;
create index profiles_sync_idx on public.profiles (id, updated_at);

-- Uma ficha ativa e uma sessão em andamento por conta.
create unique index fichas_one_active on public.fichas (user_id)
  where is_active and deleted_at is null;
create unique index sessions_one_in_progress on public.sessions (user_id)
  where status = 'in_progress' and deleted_at is null;

-- O envio dos avisos de descanso procura os vencidos.
create index rest_alarms_due_idx on public.rest_alarms (status, fire_at);

-- Índices das chaves estrangeiras (apagar em cascata e consultas por pai).
create index treinos_ficha_idx on public.treinos (ficha_id);
create index ficha_exercises_treino_idx on public.ficha_exercises (treino_id);
create index set_logs_session_idx on public.set_logs (session_id);
create index rest_alarms_subscription_idx on public.rest_alarms (subscription_id);
