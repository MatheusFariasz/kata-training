-- Kata · cria o perfil ao cadastrar (contracts/database.md, regra 6; data-model.md › profiles.name)
-- Nome: o digitado no cadastro (name), o do Google (full_name ou name) ou o começo do e-mail.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  n text;
begin
  n := btrim(coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    ''
  ));
  if n = '' then
    n := 'Atleta';
  end if;
  insert into public.profiles (id, name) values (new.id, left(n, 60));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
