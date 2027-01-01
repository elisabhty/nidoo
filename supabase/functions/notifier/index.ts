// NIDOO — « notifier » : envoie à Apple (APNs) les notifications des proches, quand la base l'appelle
// (supabase/migrations/20261204233000_notifications_proches.sql) : une tâche confiée, un commentaire, une réponse ;
// une invitation à une partie en direct (20261221110000_invitations_jeux.sql, sorte « jeu ») ; et une demande pour
// rejoindre la maison, aux responsables (20261221190000_notification_demandes.sql, sorte « demande ») ; et ce
// qui se décide à deux pour un enfant qui a deux maisons (…_deux_maisons.sql, sorte « maisons ») ; un geste ou une photo
// d'un proche (20261225050000_widgets_photos_gestes.sql, sortes « geste » et « photo ») : ses widgets se remettent à jour,
// et le geste s'ouvre dans l'île dynamique de l'iPhone qui sait le faire ; et « ta demande est acceptée », à celui qui
// attendait devant la porte (20261225205000_demande_acceptee.sql, sorte « acceptee ») ; une fiche confiée à quelqu'un sans
// Nidoo, qui vient d'être ouverte, ou une modification proposée (20261225193000_partages_fiche.sql, sortes « fiche » et
// « correction ») ; et le petit rappel de celui qui attend, à ceux qui peuvent lui ouvrir (…_rappel_demande.sql, sorte « rappel ») ;
// et les nuits d'un bébé, à ses deux parents (…_notifications_maisons_nuits.sql, sorte « nuits »).
// Elle ne décide de rien : la base dit quoi envoyer et à quels iPhone (notification_a_envoyer), une seule fois, et
// seulement pour une écriture de moins de 10 minutes ; l'appeler à la main ne renvoie donc rien.
//
// Les secrets, posés par Elisa dans Supabase (Edge Functions › Secrets), jamais dans le code :
//   APNS_CLE     le contenu du fichier .p8 de la clé « Apple Push Notifications service » (Apple Developer › Keys)
//   APNS_CLE_ID  l'identifiant de cette clé (10 caractères)
//   APNS_EQUIPE  le Team ID du compte Apple Developer (10 caractères)
// La base compose les textes en français ; chaque iPhone les reçoit dans la langue de son appli (public.appareils.langue,
// …_langue_appareils.sql), avec le même moteur que les écrans (langues.js, fait par scripts/langues-notifier.mjs).
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { dire } from './langues.js'

const SUJET = Deno.env.get('APNS_SUJET') ?? 'com.getupworkspace.nidoo'

/** direct : le jeton qui ouvre une activité en direct à distance (iOS 17.2) */
type Appareil = { jeton: string; bac_a_sable: boolean; direct?: string | null }
type Message = {
  widgets_seuls?: boolean
  titre: string; corps: string; fil: string; ouvrir: Record<string, string>; appareils: Appareil[]
  /** réveiller l'appli un instant, sans l'ouvrir : elle remet les widgets à jour */
  rafraichir?: boolean
  /** la nuit, sans un bruit : elle attend sur l'écran, sans réveiller */
  silencieux?: boolean
  /** la même place que la précédente du même nom : « a retiré sa demande » remplace la demande */
  remplace?: string | null
  /** l'activité en direct à ouvrir : son type Swift, ce qui ne change pas, ce qui change */
  direct?: { type: string; attributs: Record<string, unknown>; etat: Record<string, unknown> }
}

const b64url = (d: ArrayBuffer | Uint8Array | string) => {
  const octets = typeof d === 'string' ? new TextEncoder().encode(d) : new Uint8Array(d)
  let s = ''
  for (const o of octets) s += String.fromCharCode(o)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// le jeton signé qu'Apple demande (ES256), refait toutes les 40 minutes (Apple : entre 20 et 60)
let signe: { valeur: string; le: number } | null = null
async function jetonApple(): Promise<string | null> {
  const cle = Deno.env.get('APNS_CLE')
  const kid = Deno.env.get('APNS_CLE_ID')
  const equipe = Deno.env.get('APNS_EQUIPE')
  if (!cle || !kid || !equipe) return null
  if (signe && Date.now() - signe.le < 40 * 60 * 1000) return signe.valeur
  const pem = cle.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0))
  const k = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const tete = b64url(JSON.stringify({ alg: 'ES256', kid }))
  const corps = b64url(JSON.stringify({ iss: equipe, iat: Math.floor(Date.now() / 1000) }))
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode(`${tete}.${corps}`))
  signe = { valeur: `${tete}.${corps}.${b64url(sig)}`, le: Date.now() }
  return signe.valeur
}

async function envoyer(jeton: string, bac: boolean, charge: unknown, auth: string, sorte: 'alert' | 'liveactivity' | 'background' = 'alert', remplace?: string | null): Promise<'ok' | 'mort' | 'mauvais' | 'erreur'> {
  const hote = bac ? 'api.sandbox.push.apple.com' : 'api.push.apple.com'
  try {
    const r = await fetch(`https://${hote}/3/device/${jeton}`, {
      method: 'POST',
      headers: { authorization: `bearer ${auth}`, 'apns-topic': sorte === 'liveactivity' ? `${SUJET}.push-type.liveactivity` : SUJET, 'apns-push-type': sorte, 'apns-priority': sorte === 'background' ? '5' : '10', 'content-type': 'application/json', ...(remplace ? { 'apns-collapse-id': remplace.slice(0, 64) } : {}) },
      body: JSON.stringify(charge),
    })
    if (r.ok) return 'ok'
    const raison = ((await r.json().catch(() => ({}))) as { reason?: string }).reason
    if (r.status === 410 || raison === 'Unregistered') return 'mort'
    if (raison === 'BadDeviceToken' || raison === 'DeviceTokenNotForTopic') return 'mauvais'
    console.error('APNs', r.status, raison)
    return 'erreur'
  } catch (e) {
    console.error('APNs injoignable', String(e))
    return 'erreur'
  }
}

// « etat » : l'appli demande si une notification peut partir (la clé d'Apple est là, et elle se lit), pour ne promettre
// de prévenir que si c'est vrai (l'écran d'attente). Un oui ou un non, rien d'autre.
const APPLI = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type', 'access-control-allow-methods': 'POST' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: APPLI })
  if (req.method !== 'POST') return new Response('', { status: 405 })
  const { sorte, id } = ((await req.json().catch(() => ({}))) ?? {}) as { sorte?: string; id?: string }
  if (sorte === 'etat') {
    const pret = !!(await jetonApple().catch(() => null))
    return new Response(JSON.stringify({ pret }), { headers: { ...APPLI, 'content-type': 'application/json' } })
  }
  if (!['tache', 'commentaire', 'jeu', 'demande', 'rappel', 'acceptee', 'maisons', 'geste', 'photo', 'fiche', 'correction', 'cours', 'nuits'].includes(sorte ?? '') || typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) {
    return new Response(JSON.stringify({ envoye: 0 }), { status: 400 })
  }
  // sans la clé d'Apple, on ne touche à rien : la notification pourra partir au prochain appel
  const auth = await jetonApple()
  if (!auth) return new Response(JSON.stringify({ envoye: 0, raison: 'cle-apple-absente' }), { status: 503 })

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { data, error } = sorte === 'jeu'
    ? await sb.rpc('notification_jeu_a_envoyer', { p_id: id })
    : sorte === 'demande'
      ? await sb.rpc('notification_demande_a_envoyer', { p_id: id })
      : sorte === 'rappel'
      ? await sb.rpc('notification_rappel_a_envoyer', { p_id: id })
      : sorte === 'acceptee'
      ? await sb.rpc('notification_acceptee_a_envoyer', { p_id: id })
      : sorte === 'maisons'
      ? await sb.rpc('notification_maisons_a_envoyer', { p_id: id })
      : sorte === 'cours'
      ? await sb.rpc('notification_cours_a_envoyer', { p_id: id })
      : sorte === 'nuits'
      ? await sb.rpc('notification_nuits_a_envoyer', { p_id: id })
      : sorte === 'fiche' || sorte === 'correction'
      ? await sb.rpc('notification_fiche_a_envoyer', { p_sorte: sorte, p_id: id })
      : sorte === 'geste'
      ? await sb.rpc('notification_geste_widget', { p_id: id })
      : sorte === 'photo'
      ? await sb.rpc('notification_geste_a_envoyer', { p_sorte: sorte, p_id: id })
      : await sb.rpc('notification_a_envoyer', { p_sorte: sorte, p_id: id })
  if (error) {
    console.error('notification_a_envoyer', error.message)
    return new Response(JSON.stringify({ envoye: 0 }), { status: 500 })
  }
  // la langue de chaque iPhone (une base sans la colonne, ou un iPhone qui ne l'a pas dite : le français)
  const messages = (data ?? []) as Message[], jetons = [...new Set(messages.flatMap((n) => n.appareils.map((a) => a.jeton)))]
  const { data: dites } = jetons.length ? await sb.from('appareils').select('jeton, langue').in('jeton', jetons) : { data: [] }
  const langues = new Map(((dites ?? []) as { jeton: string; langue: string | null }[]).map((x) => [x.jeton, x.langue]))
  let envoye = 0
  for (const n of messages) {
    for (const a of n.appareils) {
      if (n.widgets_seuls) {
        const r = await envoyer(a.jeton, a.bac_a_sable, { aps: { 'content-available': 1 } }, auth, 'background', 'nidoo-widgets')
        if (r === 'ok') envoye++
        continue
      }
      const ou = langues.get(a.jeton), alerte = { title: dire(n.titre, ou), body: dire(n.corps, ou) }
      const charge = { aps: { alert: alerte, ...(n.silencieux ? { 'interruption-level': 'passive' } : { sound: 'default' }), 'thread-id': n.fil, ...(n.rafraichir ? { 'content-available': 1 } : {}) }, nidoo: n.ouvrir }
      // l'île dynamique s'ouvre toute seule sur le geste ; si elle ne peut pas (refusée, jeton changé), la notification
      if (n.direct && a.direct) {
        const maintenant = Math.floor(Date.now() / 1000)
        const ile = { aps: {
          timestamp: maintenant, event: 'start', 'stale-date': maintenant + 4 * 3600,
          'attributes-type': n.direct.type, attributes: n.direct.attributs, 'content-state': n.direct.etat,
          alert: { ...alerte, sound: 'default' },
        } }
        const r = await envoyer(a.direct, a.bac_a_sable, ile, auth, 'liveactivity')
        if (r === 'ok') {
          envoye++
          // et, sans un bruit, ses widgets se remettent à jour
          await envoyer(a.jeton, a.bac_a_sable, { aps: { 'content-available': 1 } }, auth, 'background')
          continue
        }
        if (r === 'mort' || r === 'mauvais') await sb.from('appareils').update({ direct: null }).eq('jeton', a.jeton)
      }
      let r = await envoyer(a.jeton, a.bac_a_sable, charge, auth, 'alert', n.remplace)
      // un iPhone de test (Xcode) : son jeton ne vaut que pour le serveur « bac à sable »
      if (r === 'mauvais' && !a.bac_a_sable) {
        r = await envoyer(a.jeton, true, charge, auth, 'alert', n.remplace)
        if (r === 'ok') await sb.from('appareils').update({ bac_a_sable: true }).eq('jeton', a.jeton)
      }
      if (r === 'ok') envoye++
      // l'appli désinstallée, ou un jeton qui ne vaut plus rien : on l'oublie
      else if (r === 'mort' || r === 'mauvais') await sb.from('appareils').delete().eq('jeton', a.jeton)
    }
  }
  return new Response(JSON.stringify({ envoye }), { headers: { 'content-type': 'application/json' } })
})
