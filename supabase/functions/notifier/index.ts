// NIDOO — « notifier » : envoie à Apple (APNs) les notifications des proches, quand la base l'appelle
// (supabase/migrations/20261204233000_notifications_proches.sql) : une tâche confiée, un commentaire, une réponse ;
// une invitation à une partie en direct (20261221110000_invitations_jeux.sql, sorte « jeu ») ; et une demande pour
// rejoindre la maison, aux responsables (20261221190000_notification_demandes.sql, sorte « demande ») ; et ce
// qui se décide à deux pour un enfant qui a deux maisons (…_deux_maisons.sql, sorte « maisons »).
// Elle ne décide de rien : la base dit quoi envoyer et à quels iPhone (notification_a_envoyer), une seule fois, et
// seulement pour une écriture de moins de 10 minutes ; l'appeler à la main ne renvoie donc rien.
//
// Les secrets, posés par Elisa dans Supabase (Edge Functions › Secrets), jamais dans le code :
//   APNS_CLE     le contenu du fichier .p8 de la clé « Apple Push Notifications service » (Apple Developer › Keys)
//   APNS_CLE_ID  l'identifiant de cette clé (10 caractères)
//   APNS_EQUIPE  le Team ID du compte Apple Developer (10 caractères)
import { createClient } from 'jsr:@supabase/supabase-js@2'

const SUJET = Deno.env.get('APNS_SUJET') ?? 'com.getupworkspace.nidoo'

type Appareil = { jeton: string; bac_a_sable: boolean }
type Message = { titre: string; corps: string; fil: string; ouvrir: Record<string, string>; appareils: Appareil[] }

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

async function envoyer(a: Appareil, bac: boolean, charge: unknown, auth: string): Promise<'ok' | 'mort' | 'mauvais' | 'erreur'> {
  const hote = bac ? 'api.sandbox.push.apple.com' : 'api.push.apple.com'
  try {
    const r = await fetch(`https://${hote}/3/device/${a.jeton}`, {
      method: 'POST',
      headers: { authorization: `bearer ${auth}`, 'apns-topic': SUJET, 'apns-push-type': 'alert', 'apns-priority': '10', 'content-type': 'application/json' },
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

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('', { status: 405 })
  const { sorte, id } = ((await req.json().catch(() => ({}))) ?? {}) as { sorte?: string; id?: string }
  if ((sorte !== 'tache' && sorte !== 'commentaire' && sorte !== 'jeu' && sorte !== 'demande' && sorte !== 'maisons') || typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) {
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
      : sorte === 'maisons'
      ? await sb.rpc('notification_maisons_a_envoyer', { p_id: id })
      : await sb.rpc('notification_a_envoyer', { p_sorte: sorte, p_id: id })
  if (error) {
    console.error('notification_a_envoyer', error.message)
    return new Response(JSON.stringify({ envoye: 0 }), { status: 500 })
  }
  let envoye = 0
  for (const n of (data ?? []) as Message[]) {
    const charge = { aps: { alert: { title: n.titre, body: n.corps }, sound: 'default', 'thread-id': n.fil }, nidoo: n.ouvrir }
    for (const a of n.appareils) {
      let r = await envoyer(a, a.bac_a_sable, charge, auth)
      // un iPhone de test (Xcode) : son jeton ne vaut que pour le serveur « bac à sable »
      if (r === 'mauvais' && !a.bac_a_sable) {
        r = await envoyer(a, true, charge, auth)
        if (r === 'ok') await sb.from('appareils').update({ bac_a_sable: true }).eq('jeton', a.jeton)
      }
      if (r === 'ok') envoye++
      // l'appli désinstallée, ou un jeton qui ne vaut plus rien : on l'oublie
      else if (r === 'mort' || r === 'mauvais') await sb.from('appareils').delete().eq('jeton', a.jeton)
    }
  }
  return new Response(JSON.stringify({ envoye }), { headers: { 'content-type': 'application/json' } })
})
