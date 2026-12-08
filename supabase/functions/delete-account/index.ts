// Edge Function delete-account (contracts/edge-functions.md): o app chama em Pessoal → Excluir conta.
// Usa a chave secreta que o próprio Supabase injeta na função; nada de segredo no repositório.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { handle } from './handler.ts'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

Deno.serve((req) =>
  handle(req, {
    async userIdFromJwt(jwt) {
      const { data, error } = await admin.auth.getUser(jwt)
      return error ? null : (data.user?.id ?? null)
    },
    async deleteUser(id) {
      const { error } = await admin.auth.admin.deleteUser(id)
      if (error) throw error
    },
  }),
)
