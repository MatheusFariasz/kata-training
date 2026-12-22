-- Agendador do fim do descanso (contracts/database.md › Agendador; migração 0004).
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

-- O job existe, a cada 5 s, e só roda a função de verificação.
select is(
  (select schedule from cron.job where jobname = 'rest-alarms'), '5 seconds', 'job rest-alarms a cada 5 s');
select is(
  (select command from cron.job where jobname = 'rest-alarms'), 'select public.rest_alarms_tick()', 'job chama rest_alarms_tick');

insert into auth.users (id, email) values
  ('55555555-5555-5555-5555-555555555555', 'd@teste.local'),
  ('66666666-6666-6666-6666-666666666666', 'e@teste.local');
insert into public.push_subscriptions (id, user_id, endpoint, p256dh, auth) values
  ('d0000000-0000-0000-0000-000000000001', '55555555-5555-5555-5555-555555555555', 'https://push.teste/d', 'k', 'a');
insert into public.rest_alarms (id, user_id, subscription_id, fire_at, status, exercise_name) values
  ('d0000000-0000-0000-0000-000000000011', '55555555-5555-5555-5555-555555555555', 'd0000000-0000-0000-0000-000000000001', now() + interval '1 minute', 'pending', 'Futuro'),
  ('d0000000-0000-0000-0000-000000000012', '55555555-5555-5555-5555-555555555555', 'd0000000-0000-0000-0000-000000000001', now() - interval '2 seconds', 'canceled', 'Cancelado'),
  ('d0000000-0000-0000-0000-000000000013', '55555555-5555-5555-5555-555555555555', 'd0000000-0000-0000-0000-000000000001', now() - interval '2 seconds', 'sent', 'Enviado');

-- Sem alarme vencido: não chama nada, mesmo com os segredos no Vault. Os segredos do teste
-- substituem os que já existirem (tudo volta no rollback do fim).
delete from vault.secrets where name in ('rest_alarms_url', 'cron_secret');
select vault.create_secret('http://funcao.teste/send-rest-alarms', 'rest_alarms_url');
select vault.create_secret('segredo-teste', 'cron_secret');
create temp table before_calls as select count(*) as n from net.http_request_queue;
select public.rest_alarms_tick();
select is((select count(*) from net.http_request_queue), (select n from before_calls), 'sem alarme vencido, nenhuma chamada');

-- Com alarme vencido: uma chamada com o segredo do Vault.
insert into public.rest_alarms (id, user_id, subscription_id, fire_at, status, exercise_name) values
  ('d0000000-0000-0000-0000-000000000014', '55555555-5555-5555-5555-555555555555', 'd0000000-0000-0000-0000-000000000001', now() - interval '1 second', 'pending', 'Supino reto');
select public.rest_alarms_tick();
select is((select count(*) from net.http_request_queue), (select n + 1 from before_calls), 'alarme vencido, uma chamada');
select is(
  (select headers ->> 'Authorization' from net.http_request_queue order by id desc limit 1), 'Bearer segredo-teste', 'chamada leva o CRON_SECRET');
select is(
  (select url from net.http_request_queue order by id desc limit 1), 'http://funcao.teste/send-rest-alarms', 'chamada vai para a função');

-- claim_rest_alarms: só pendentes vencidos, e marca como enviados. Roda como a função de verdade
-- (service_role): se faltar um grant, o teste quebra.
set local role service_role;
select results_eq(
  $$select id, exercise_name, endpoint from public.claim_rest_alarms(100)$$,
  $$values ('d0000000-0000-0000-0000-000000000014'::uuid, 'Supino reto'::text, 'https://push.teste/d'::text)$$,
  'pega só o alarme pendente vencido');
select is((select status::text from public.rest_alarms where id = 'd0000000-0000-0000-0000-000000000014'), 'sent', 'marca como enviado');
select is_empty($$select * from public.claim_rest_alarms(100)$$, 'segunda chamada não repete');
select is((select status::text from public.rest_alarms where id = 'd0000000-0000-0000-0000-000000000011'), 'pending', 'futuro continua pendente');
select is((select status::text from public.rest_alarms where id = 'd0000000-0000-0000-0000-000000000012'), 'canceled', 'cancelado continua cancelado');

-- Inscrição que não existe mais (404/410): a função apaga pelo id.
select lives_ok(
  $$delete from public.push_subscriptions where id = 'd0000000-0000-0000-0000-0000000000ff'$$, 'função apaga inscrição');
select throws_ok($$delete from public.rest_alarms$$, '42501', null, 'função não apaga alarmes');
reset role;

-- Quem entrou não chama as funções do agendador.
set local role authenticated;
set local request.jwt.claims = '{"sub": "55555555-5555-5555-5555-555555555555", "role": "authenticated"}';
select throws_ok($$select * from public.claim_rest_alarms(100)$$, '42501', null, 'app não pega alarmes');
select throws_ok($$select public.rest_alarms_tick()$$, '42501', null, 'app não roda o job');

-- save_push_subscription: a inscrição deste navegador passa para a conta que entrou.
set local request.jwt.claims = '{"sub": "66666666-6666-6666-6666-666666666666", "role": "authenticated"}';
select is(
  public.save_push_subscription('e0000000-0000-0000-0000-000000000001', 'https://push.teste/d', 'k2', 'a2', 'teste'),
  'e0000000-0000-0000-0000-000000000001'::uuid, 'outra conta salva o mesmo navegador');
select is(
  public.save_push_subscription('e0000000-0000-0000-0000-000000000002', 'https://push.teste/d', 'k3', 'a3', 'teste'),
  'e0000000-0000-0000-0000-000000000001'::uuid, 'salvar de novo mantém o mesmo id');
reset role;
select results_eq(
  $$select user_id, p256dh from public.push_subscriptions where endpoint = 'https://push.teste/d'$$,
  $$values ('66666666-6666-6666-6666-666666666666'::uuid, 'k3'::text)$$,
  'uma linha só, da conta nova, com as chaves novas');

select * from finish();
rollback;
