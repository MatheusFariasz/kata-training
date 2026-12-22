-- Feature 2 (specs/002-ajustes-acessibilidade-historico/data-model.md): sons em grupos com volume, tamanho
-- do texto, séries previstas do treino, aviso de teste e "apagado vence editado" garantido no servidor.

-- profiles: três grupos de som, volume e tamanho do texto. `sound` fica para versões antigas do app.
alter table public.profiles
  add column sound_set boolean not null default true,
  add column sound_rest boolean not null default true,
  add column sound_record boolean not null default true,
  add column volume int not null default 100 check (volume between 0 and 100 and volume % 10 = 0),
  add column text_size text not null default 'md' check (text_size in ('md', 'lg', 'xl'));
-- Quem tinha os sons desligados continua sem nenhum (FR-013).
update public.profiles set sound_set = false, sound_rest = false, sound_record = false where not sound;

-- sessions: o que a ficha previa no dia, para reavaliar um treino corrigido (FR-032).
alter table public.sessions add column planned jsonb check (planned is null or jsonb_typeof(planned) = 'array');

-- rest_alarms: descanso ou aviso de teste (FR-004).
alter table public.rest_alarms add column kind text not null default 'rest' check (kind in ('rest', 'test'));

-- O tipo de retorno muda, então a função é refeita com os mesmos acessos da 0004.
drop function public.claim_rest_alarms(integer);
create function public.claim_rest_alarms(max_rows integer default 100)
returns table (id uuid, exercise_name text, kind text, subscription_id uuid, endpoint text, p256dh text, auth text)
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
    returning a.id, a.exercise_name, a.kind, a.subscription_id
  )
  select c.id, c.exercise_name, c.kind, s.id, s.endpoint, s.p256dh, s.auth
  from claimed c
  join public.push_subscriptions s on s.id = c.subscription_id and s.deleted_at is null;
$$;
revoke all on function public.claim_rest_alarms(integer) from public, anon, authenticated;
grant execute on function public.claim_rest_alarms(integer) to service_role;

-- Apagado vence editado: uma edição feita sem internet noutro aparelho não traz o treino de volta.
create function public.keep_deleted()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.deleted_at is not null and new.deleted_at is null then
    new.deleted_at := old.deleted_at;
  end if;
  return new;
end;
$$;
revoke all on function public.keep_deleted() from public, anon, authenticated;
create trigger keep_deleted before update on public.sessions for each row execute function public.keep_deleted();
create trigger keep_deleted before update on public.set_logs for each row execute function public.keep_deleted();
