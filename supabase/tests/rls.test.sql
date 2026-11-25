-- Usuário A não lê, altera nem apaga linhas do usuário B (contracts/database.md › Testes exigidos)
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

-- Dois usuários; o gatilho de cadastro cria os perfis.
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'a@teste.local', '{"name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'b@teste.local', '{"name":"Bruno"}');

-- Dados do usuário B, gravados como superusuário.
insert into public.fichas (id, user_id, name, is_active) values
  ('b0000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Ficha B', true);
insert into public.treinos (id, user_id, ficha_id, position, name, color) values
  ('b0000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222',
   'b0000000-0000-0000-0000-000000000001', 0, 'Peito', 'anil');
insert into public.custom_exercises (id, user_id, name) values
  ('b0000000-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'Meu exercício');
insert into public.ficha_exercises (id, user_id, treino_id, exercise_ref, name, position, sets, rep_min, rep_max) values
  ('b0000000-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222',
   'b0000000-0000-0000-0000-000000000002', 'lib:supino-reto', 'Supino reto', 0, 3, 8, 12);
insert into public.sessions (id, user_id, ficha_id, treino_id, letter, treino_name, color, ficha_size, started_at, local_date) values
  ('b0000000-0000-0000-0000-000000000005', '22222222-2222-2222-2222-222222222222',
   'b0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002',
   'A', 'Peito', 'anil', 1, now(), current_date);
insert into public.set_logs (id, user_id, session_id, ficha_exercise_id, exercise_ref, exercise_name, position, weight_kg, reps, logged_at) values
  ('b0000000-0000-0000-0000-000000000006', '22222222-2222-2222-2222-222222222222',
   'b0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000004',
   'lib:supino-reto', 'Supino reto', 0, 60, 10, now());
insert into public.push_subscriptions (id, user_id, endpoint, p256dh, auth) values
  ('b0000000-0000-0000-0000-000000000007', '22222222-2222-2222-2222-222222222222', 'https://push.teste/b', 'k', 'a');
insert into public.rest_alarms (id, user_id, subscription_id, fire_at, exercise_name) values
  ('b0000000-0000-0000-0000-000000000008', '22222222-2222-2222-2222-222222222222',
   'b0000000-0000-0000-0000-000000000007', now(), 'Supino reto');

-- RLS ligada em todas as tabelas.
select ok(relrowsecurity, 'RLS ligada em ' || relname)
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('profiles', 'fichas', 'treinos', 'custom_exercises', 'ficha_exercises',
                  'sessions', 'set_logs', 'push_subscriptions', 'rest_alarms')
order by relname;

-- Daqui em diante, como o usuário A.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is((select count(*)::int from public.profiles), 1, 'A vê só o próprio perfil');
select is((select name from public.profiles), 'Ana', 'o perfil visto é o de A');

-- A não lê nada de B.
select is_empty('select 1 from public.fichas', 'A não lê fichas de B');
select is_empty('select 1 from public.treinos', 'A não lê treinos de B');
select is_empty('select 1 from public.custom_exercises', 'A não lê exercícios próprios de B');
select is_empty('select 1 from public.ficha_exercises', 'A não lê exercícios da ficha de B');
select is_empty('select 1 from public.sessions', 'A não lê sessões de B');
select is_empty('select 1 from public.set_logs', 'A não lê séries de B');
select is_empty('select 1 from public.push_subscriptions', 'A não lê aparelhos de B');
select is_empty('select 1 from public.rest_alarms', 'A não lê avisos de B');

-- A não altera nada de B (o update não encontra a linha).
select is_empty($$update public.fichas set name = 'x' where true returning 1$$, 'A não altera fichas de B');
select is_empty($$update public.treinos set name = 'x' where true returning 1$$, 'A não altera treinos de B');
select is_empty($$update public.custom_exercises set name = 'x' where true returning 1$$, 'A não altera exercícios próprios de B');
select is_empty($$update public.ficha_exercises set name = 'x' where true returning 1$$, 'A não altera exercícios da ficha de B');
select is_empty($$update public.sessions set note = 'x' where true returning 1$$, 'A não altera sessões de B');
select is_empty($$update public.set_logs set reps = 1 where true returning 1$$, 'A não altera séries de B');
select is_empty($$update public.push_subscriptions set auth = 'x' where true returning 1$$, 'A não altera aparelhos de B');
select is_empty($$update public.rest_alarms set status = 'canceled' where true returning 1$$, 'A não altera avisos de B');
select is_empty($$update public.profiles set name = 'x' where id = '22222222-2222-2222-2222-222222222222' returning 1$$, 'A não altera o perfil de B');

-- A não apaga nada de B.
select is_empty('delete from public.fichas where true returning 1', 'A não apaga fichas de B');
select is_empty('delete from public.treinos where true returning 1', 'A não apaga treinos de B');
select is_empty('delete from public.custom_exercises where true returning 1', 'A não apaga exercícios próprios de B');
select is_empty('delete from public.ficha_exercises where true returning 1', 'A não apaga exercícios da ficha de B');
select is_empty('delete from public.sessions where true returning 1', 'A não apaga sessões de B');
select is_empty('delete from public.set_logs where true returning 1', 'A não apaga séries de B');
select is_empty('delete from public.push_subscriptions where true returning 1', 'A não apaga aparelhos de B');
select is_empty('delete from public.rest_alarms where true returning 1', 'A não apaga avisos de B');

-- A não grava linhas em nome de B.
select throws_ok(
  $$insert into public.fichas (id, user_id, name) values (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'falsa')$$,
  '42501', null, 'A não cria ficha com o user_id de B');

-- A grava as próprias linhas; user_id vem de auth.uid().
select lives_ok(
  $$insert into public.fichas (id, name, is_active) values ('a0000000-0000-0000-0000-000000000001', 'Ficha A', true)$$,
  'A cria a própria ficha sem informar user_id');
select is((select user_id from public.fichas where id = 'a0000000-0000-0000-0000-000000000001'),
  '11111111-1111-1111-1111-111111111111'::uuid, 'user_id preenchido com o id de A');

-- Anônimo não lê nada.
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok('select 1 from public.fichas', '42501', null, 'anônimo não lê fichas');
select throws_ok('select 1 from public.profiles', '42501', null, 'anônimo não lê perfis');

select * from finish();
rollback;
