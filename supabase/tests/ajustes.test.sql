-- Feature 2 (migração 0006): ajustes novos, aviso de teste e apagado vence editado.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email) values ('77777777-7777-7777-7777-777777777777', 'f@teste.local');
insert into public.push_subscriptions (id, user_id, endpoint, p256dh, auth) values
  ('f0000000-0000-0000-0000-000000000001', '77777777-7777-7777-7777-777777777777', 'https://push.teste/f', 'k', 'a');
insert into public.rest_alarms (id, user_id, subscription_id, fire_at, exercise_name, kind) values
  ('f0000000-0000-0000-0000-000000000011', '77777777-7777-7777-7777-777777777777', 'f0000000-0000-0000-0000-000000000001', now() - interval '1 second', 'Teste', 'test');

select results_eq(
  $$select sound_set, sound_rest, sound_record, volume, text_size from public.profiles where id = '77777777-7777-7777-7777-777777777777'$$,
  $$values (true, true, true, 100, 'md'::text)$$, 'padrões de quem cria conta agora');
select throws_ok($$update public.profiles set volume = 45 where id = '77777777-7777-7777-7777-777777777777'$$, '23514', null, 'volume de 10 em 10');
select throws_ok($$update public.profiles set text_size = 'xxl' where id = '77777777-7777-7777-7777-777777777777'$$, '23514', null, 'tamanho de texto válido');

set local role service_role;
select results_eq($$select id, kind from public.claim_rest_alarms(100)$$,
  $$values ('f0000000-0000-0000-0000-000000000011'::uuid, 'test'::text)$$, 'a função recebe o tipo do aviso');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "77777777-7777-7777-7777-777777777777", "role": "authenticated"}';
select throws_ok($$select * from public.claim_rest_alarms(100)$$, '42501', null, 'app não pega alarmes');
insert into public.sessions (id, ficha_id, treino_id, letter, treino_name, color, ficha_size, status, started_at, finished_at, local_date, planned) values
  ('f0000000-0000-0000-0000-000000000021', gen_random_uuid(), gen_random_uuid(), 'A', 'Peito', 'anil', 1, 'done', now(), now(), current_date, '[{"id": "x", "sets": 3}]');
update public.sessions set deleted_at = now() where id = 'f0000000-0000-0000-0000-000000000021';
update public.sessions set deleted_at = null, note = 'editado depois' where id = 'f0000000-0000-0000-0000-000000000021';
select isnt((select deleted_at from public.sessions where id = 'f0000000-0000-0000-0000-000000000021'), null, 'treino apagado não volta');
insert into public.set_logs (id, session_id, ficha_exercise_id, exercise_ref, exercise_name, position, weight_kg, reps, logged_at, deleted_at) values
  ('f0000000-0000-0000-0000-000000000031', 'f0000000-0000-0000-0000-000000000021', gen_random_uuid(), 'lib:supino-reto', 'Supino', 0, 60, 8, now(), now());
update public.set_logs set deleted_at = null, reps = 9 where id = 'f0000000-0000-0000-0000-000000000031';
select isnt((select deleted_at from public.set_logs where id = 'f0000000-0000-0000-0000-000000000031'), null, 'série apagada não volta');
select throws_ok($$update public.sessions set planned = '{}' where id = 'f0000000-0000-0000-0000-000000000021'$$, '23514', null, 'planned é uma lista');
reset role;

select * from finish();
rollback;
