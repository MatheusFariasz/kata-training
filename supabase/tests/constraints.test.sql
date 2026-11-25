-- updated_at do servidor, uma ficha ativa, uma sessão em andamento e as restrições do modelo
-- (contracts/database.md, regras 3 e 5)
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'a@teste.local', '{"full_name":"Ana Google"}'),
  ('33333333-3333-3333-3333-333333333333', 'semnome@teste.local', '{}');

select is((select name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Ana Google', 'perfil usa o nome do Google');
select is((select name from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  'semnome', 'sem nome, o perfil usa o começo do e-mail');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

-- updated_at enviado pelo aparelho é ignorado.
insert into public.fichas (id, name, is_active, updated_at)
  values ('a0000000-0000-0000-0000-000000000001', 'Ficha A', true, '2000-01-01');
select isnt((select updated_at from public.fichas where id = 'a0000000-0000-0000-0000-000000000001'),
  '2000-01-01'::timestamptz, 'insert ignora o updated_at do aparelho');
update public.fichas set name = 'Ficha A2', updated_at = '2000-01-01'
  where id = 'a0000000-0000-0000-0000-000000000001';
select isnt((select updated_at from public.fichas where id = 'a0000000-0000-0000-0000-000000000001'),
  '2000-01-01'::timestamptz, 'update ignora o updated_at do aparelho');

-- Uma ficha ativa por conta.
select throws_ok(
  $$insert into public.fichas (id, name, is_active) values (gen_random_uuid(), 'Outra', true)$$,
  '23505', null, 'segunda ficha ativa falha');
select lives_ok(
  $$insert into public.fichas (id, name, is_active) values (gen_random_uuid(), 'Guardada', false)$$,
  'ficha guardada é aceita');

-- Uma sessão em andamento por conta.
insert into public.treinos (id, ficha_id, position, name, color)
  values ('a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 0, 'Peito', 'anil');
insert into public.sessions (id, ficha_id, treino_id, letter, treino_name, color, ficha_size, started_at, local_date)
  values ('a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001',
          'a0000000-0000-0000-0000-000000000002', 'A', 'Peito', 'anil', 1, now(), current_date);
select throws_ok(
  $$insert into public.sessions (id, ficha_id, treino_id, letter, treino_name, color, ficha_size, started_at, local_date)
    values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002',
            'A', 'Peito', 'anil', 1, now(), current_date)$$,
  '23505', null, 'segunda sessão em andamento falha');

-- Restrições do modelo.
select throws_ok(
  $$insert into public.ficha_exercises (id, treino_id, exercise_ref, name, position, sets, rep_min, rep_max)
    values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000002', 'lib:supino-reto', 'Supino', 0, 3, 12, 8)$$,
  '23514', null, 'rep_min maior que rep_max falha');
select throws_ok(
  $$insert into public.ficha_exercises (id, treino_id, exercise_ref, name, position, sets, rep_min, rep_max, load_step)
    values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000002', 'lib:supino-reto', 'Supino', 0, 3, 8, 12, 3)$$,
  '23514', null, 'passo de carga fora da lista falha');
select throws_ok(
  $$update public.sessions set effort = 6 where id = 'a0000000-0000-0000-0000-000000000003'$$,
  '23514', null, 'esforço 6 falha');
select throws_ok(
  $$insert into public.set_logs (id, session_id, ficha_exercise_id, exercise_ref, exercise_name, position, weight_kg, reps, logged_at)
    values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000003', gen_random_uuid(), 'lib:supino-reto', 'Supino', 0, -1, 10, now())$$,
  '23514', null, 'carga negativa falha');
select throws_ok(
  $$insert into public.set_logs (id, session_id, ficha_exercise_id, exercise_ref, exercise_name, position, weight_kg, reps, logged_at)
    values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000003', gen_random_uuid(), 'lib:supino-reto', 'Supino', 0, 60, 0, now())$$,
  '23514', null, 'zero repetições falha');
select throws_ok(
  $$insert into public.treinos (id, ficha_id, position, name, color)
    values (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 6, 'Sétimo', 'sumi')$$,
  '23514', null, 'treino na posição 6 falha');
select throws_ok(
  $$update public.profiles set rest_s = 100 where true$$,
  '23514', null, 'descanso fora do passo de 15 s falha');

select * from finish();
rollback;
