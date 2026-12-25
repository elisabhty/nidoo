// NIDOO — « widget-photo » (Elisa, 12 déc. : « pouvoir partager dans le widget ») : le widget « Notre photo » demande
// ici, avec sa clé widget, la dernière photo que la famille a mise sur les widgets. Le fichier reste dans le stockage
// privé « moments » : on le lit avec le rôle service et on le renvoie tel quel, jamais de lien public.
// La clé ne donne que la photo de sa maison (voir public.widget_photo_chemin, migration 20261212170000_photo_widget).
// Depuis le 25 déc. le widget feuillette toutes ses photos : il dit laquelle (widget_photo_fichier, migration
// 20261225050000_widgets_photos_gestes) ; elle doit être dans sa pile, sinon rien.
// Appel : POST { "p_key": "nw_…", "p_photo"?: "…" } → l'image (en-tête x-photo : son id), ou 204 s'il n'y a pas de photo.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const erreur = (message: string, status: number) =>
  new Response(JSON.stringify({ message }), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })

Deno.serve(async (req) => {
  if (req.method !== 'POST') return erreur('METHODE', 405)
  let cle: unknown, laquelle: unknown
  try {
    const corps = await req.json()
    cle = corps?.p_key
    laquelle = corps?.p_photo
  } catch {
    return erreur('CORPS', 400)
  }
  if (typeof cle !== 'string' || cle.length !== 67) return erreur('CLE_INCONNUE', 401)
  const une = typeof laquelle === 'string' && /^[0-9a-f-]{36}$/i.test(laquelle)
  const r = une ? await admin.rpc('widget_photo_fichier', { p_key: cle, p_photo: laquelle }) : await admin.rpc('widget_photo_chemin', { p_key: cle })
  if (r.error) return erreur(r.error.message.includes('CLE_INCONNUE') ? 'CLE_INCONNUE' : 'SERVEUR', r.error.message.includes('CLE_INCONNUE') ? 401 : 500)
  const photo = r.data as { id: string; chemin: string; seau?: string } | null
  if (!photo) return new Response(null, { status: 204 })
  const f = await admin.storage.from(photo.seau === 'instants' ? 'instants' : 'moments').download(photo.chemin)
  if (f.error || !f.data) return erreur('FICHIER', 404)
  return new Response(f.data, {
    headers: { 'content-type': f.data.type || 'image/jpeg', 'x-photo': photo.id, 'cache-control': 'private, max-age=300' },
  })
})
