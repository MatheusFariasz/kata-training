-- Apagar o usuário em auth.users não deixa linhas órfãs (contracts/database.md, regra 2)
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values ('44444444-4444-4444-4444-444444444444', 'c@teste.local');
insert into public.fichas (id, user_id, name, is_active) values
  ('c0000000-0000-0000-0000-000000000001', '44444444-4444-4444-4444-444444444444', 'Ficha', true);
insert into public.treinos (id, user_id, ficha_id, position, name, color) values
  ('c0000000-0000-0000-0000-000000000002', '44444444-4444-4444-4444-444444444444',
   'c0000000-0000-0000-0000-000000000001', 0, 'Peito', 'anil');
insert into public.custom_exercises (id, user_id, name) values
  ('c0000000-0000-0000-0000-000000000003', '44444444-4444-4444-4444-444444444444', 'Meu');
insert into public.ficha_exercises (id, user_id, treino_id, exercise_ref, name, position, sets, rep_min, rep_max) values
  ('c0000000-0000-0000-0000-000000000004', '44444444-4444-4444-4444-444444444444',
   'c0000000-0000-0000-0000-000000000002', 'lib:supino-reto', 'Supino', 0, 3, 8, 12);
insert into public.sessions (id, user_id, ficha_id, treino_id, letter, treino_name, color, ficha_size, started_at, local_date) values
  ('c0000000-0000-0000-0000-000000000005', '44444444-4444-4444-4444-444444444444',
   'c0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', 'A', 'Peito', 'anil', 1, now(), current_date);
insert into public.set_logs (id, user_id, session_id, ficha_exercise_id, exercise_ref, exercise_name, position, weight_kg, reps, logged_at) values
  ('c0000000-0000-0000-0000-000000000006', '44444444-4444-4444-4444-444444444444',
   'c0000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000004', 'lib:supino-reto', 'Supino', 0, 60, 10, now());
insert into public.push_subscriptions (id, user_id, endpoint, p256dh, auth) values
  ('c0000000-0000-0000-0000-000000000007', '44444444-4444-4444-4444-444444444444', 'https://push.teste/c', 'k', 'a');
insert into public.rest_alarms (id, user_id, subscription_id, fire_at, exercise_name) values
  ('c0000000-0000-0000-0000-000000000008', '44444444-4444-4444-4444-444444444444',
   'c0000000-0000-0000-0000-000000000007', now(), 'Supino');

delete from auth.users where id = '44444444-4444-4444-4444-444444444444';

select is_empty($$select 1 from public.profiles where id = '44444444-4444-4444-4444-444444444444'$$, 'perfil apagado');
select is_empty($$select 1 from public.fichas where user_id = '44444444-4444-4444-4444-444444444444'$$, 'fichas apagadas');
select is_empty($$select 1 from public.treinos where user_id = '44444444-4444-4444-4444-444444444444'$$, 'treinos apagados');
select is_empty($$select 1 from public.custom_exercises where user_id = '44444444-4444-4444-4444-444444444444'$$, 'exercícios próprios apagados');
select is_empty($$select 1 from public.ficha_exercises where user_id = '44444444-4444-4444-4444-444444444444'$$, 'exercícios da ficha apagados');
select is_empty($$select 1 from public.sessions where user_id = '44444444-4444-4444-4444-444444444444'$$, 'sessões apagadas');
select is_empty($$select 1 from public.set_logs where user_id = '44444444-4444-4444-4444-444444444444'$$, 'séries apagadas');
select is_empty($$select 1 from public.push_subscriptions where user_id = '44444444-4444-4444-4444-444444444444'$$, 'aparelhos apagados');
select is_empty($$select 1 from public.rest_alarms where user_id = '44444444-4444-4444-4444-444444444444'$$, 'avisos apagados');

select * from finish();
rollback;
