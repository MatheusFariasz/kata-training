-- A função send-rest-alarms entra como service_role. O Supabase local dá acesso às tabelas novas sozinho,
-- mas o da nuvem não: sem estes grants, claim_rest_alarms falha com 42501 e o aviso nunca sai.
-- O revoke deixa o local igual à nuvem, para os testes enxergarem a falta de um grant.
revoke all on public.rest_alarms, public.push_subscriptions from service_role;

-- Pegar os alarmes vencidos (for update) e marcar como enviados.
grant select, update on public.rest_alarms to service_role;
-- Ler a inscrição e apagar a que não existe mais (404/410).
grant select, delete on public.push_subscriptions to service_role;
