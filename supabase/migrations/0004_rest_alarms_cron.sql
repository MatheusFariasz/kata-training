-- Agendador do fim do descanso (contracts/database.md › Agendador, research R5).
-- O job roda a cada 5 s, mas só chama a função quando há alarme vencido: sem isso, a cota gratuita de
-- chamadas de função acabaria. O endereço da função e o CRON_SECRET ficam no Vault (supabase/README.md).

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Pega até max_rows alarmes pendentes vencidos e já os marca como enviados, na mesma instrução.
-- `skip locked` deixa duas chamadas ao mesmo tempo dividirem os alarmes sem repetir nenhum.
create or replace function public.claim_rest_alarms(max_rows integer default 100)
returns table (id uuid, exercise_name text, subscription_id uuid, endpoint text, p256dh text, auth text)
language sql
security invoker
set search_path = ''
as $$
  with due as (
    select a.id
    from public.rest_alarms a
    where a.status = 'pending' and a.fire_at <= now() and a.deleted_at is null
    order by a.fire_at
    limit max_rows
    for update skip locked
  ),
  claimed as (
    update public.rest_alarms a
    set status = 'sent'
    from due
    where a.id = due.id
    returning a.id, a.exercise_name, a.subscription_id
  )
  select c.id, c.exercise_name, s.id, s.endpoint, s.p256dh, s.auth
  from claimed c
  join public.push_subscriptions s on s.id = c.subscription_id and s.deleted_at is null;
$$;

revoke all on function public.claim_rest_alarms(integer) from public, anon, authenticated;
grant execute on function public.claim_rest_alarms(integer) to service_role;

-- O que o job roda: só chama a função se houver alarme vencido e se o Vault tiver os segredos.
create or replace function public.rest_alarms_tick()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  if not exists (
    select 1 from public.rest_alarms
    where status = 'pending' and fire_at <= now() and deleted_at is null
  ) then
    return;
  end if;

  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'rest_alarms_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cron_secret';
  if v_url is null or v_secret is null then
    return;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
end;
$$;

revoke all on function public.rest_alarms_tick() from public, anon, authenticated;

-- Salvar a inscrição de push deste navegador na conta que entrou. A inscrição é do navegador, não da
-- conta: se outra conta já usou este celular, a linha dela sai (o upsert direto bateria na RLS).
create or replace function public.save_push_subscription(p_id uuid, p_endpoint text, p_p256dh text, p_auth text, p_user_agent text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'sem login' using errcode = '42501';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id <> v_uid;
  insert into public.push_subscriptions (id, user_id, endpoint, p256dh, auth, user_agent)
  values (p_id, v_uid, p_endpoint, p_p256dh, p_auth, p_user_agent)
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, user_agent = excluded.user_agent, deleted_at = null
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.save_push_subscription(uuid, text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(uuid, text, text, text, text) to authenticated;

select cron.schedule('rest-alarms', '5 seconds', 'select public.rest_alarms_tick()');
