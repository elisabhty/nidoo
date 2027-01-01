// Seul un ticket éphémère créé par l'horloge permet une lecture. Aucun lien ou identifiant d'élève en entrée.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { relire } from '../sync-ical/relire.ts'
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
Deno.serve(async req => {
  if (req.method !== 'POST') return new Response(null, { status: 405 })
  const ticket = (await req.json().catch(() => null))?.ticket
  if (typeof ticket !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(ticket)) return new Response(null, { status: 400 })
  const r = await relire(admin, { p_ticket: ticket })
  return new Response(null, { status: r.erreur ? 502 : 204 })
})
