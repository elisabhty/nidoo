// NIDOO — « widget-photo » (Elisa, 12 déc. : « pouvoir partager dans le widget ») : le widget « Notre photo » demande
// ici, avec sa clé widget, la dernière photo que la famille a mise sur les widgets. Le fichier reste dans le stockage
// privé « moments » : on le lit avec le rôle service et on le renvoie tel quel, jamais de lien public.
// La clé ne donne que la photo de sa maison (voir public.widget_photo_chemin, migration 20261212170000_photo_widget).
// Appel : POST { "p_key": "nw_…" } → l'image (en-tête x-photo : son id), ou 204 s'il n'y a pas de photo.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const erreur = (message: string, status: number) =>
  new Response(JSON.stringify({ message }), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })

Deno.serve(async (req) => {
  if (req.method !== 'POST') return erreur('METHODE', 405)
  let cle: unknown
  try {
    cle = (await req.json())?.p_key
  } catch {
    return erreur('CORPS', 400)
  }
  if (typeof cle !== 'string' || cle.length !== 67) return erreur('CLE_INCONNUE', 401)
  const r = await admin.rpc('widget_photo_chemin', { p_key: cle })
  if (r.error) return erreur(r.error.message.includes('CLE_INCONNUE') ? 'CLE_INCONNUE' : 'SERVEUR', r.error.message.includes('CLE_INCONNUE') ? 401 : 500)
  const photo = r.data as { id: string; chemin: string } | null
  if (!photo) return new Response(null, { status: 204 })
  const f = await admin.storage.from('moments').download(photo.chemin)
  if (f.error || !f.data) return erreur('FICHIER', 404)
  return new Response(f.data, {
    headers: { 'content-type': f.data.type || 'image/jpeg', 'x-photo': photo.id, 'cache-control': 'private, max-age=300' },
  })
})
