// Edge Function send-rest-alarms (contracts/edge-functions.md): chamada só pelo job `rest-alarms` do
// pg_cron. Segredos em `supabase secrets` (CRON_SECRET, VAPID_*); nada deles no repositório.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3'
import { handle, type DueAlarm } from './handler.ts'

webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

interface ClaimRow {
  id: string
  exercise_name: string
  kind: 'rest' | 'test'
  subscription_id: string
  endpoint: string
  p256dh: string
  auth: string
}

Deno.serve((req) =>
  handle(req, {
    cronSecret: Deno.env.get('CRON_SECRET') ?? '',
    async claimDue(limit) {
      const { data, error } = await admin.rpc('claim_rest_alarms', { max_rows: limit })
      if (error) throw error
      return ((data ?? []) as ClaimRow[]).map(
        (r): DueAlarm => ({
          id: r.id,
          exerciseName: r.exercise_name,
          kind: r.kind,
          subscription: { id: r.subscription_id, endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth },
        }),
      )
    },
    async sendPush(sub, payload) {
      // TTL curto: um aviso de descanso que chega minutos depois não serve.
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, { TTL: 60, urgency: 'high' })
    },
    async deleteSubscription(id) {
      const { error } = await admin.from('push_subscriptions').delete().eq('id', id)
      if (error) throw error
    },
  }),
)
