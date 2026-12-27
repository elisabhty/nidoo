// « Continuer avec Apple », « Continuer avec Google » (Elisa, 22 déc.). Le compte invisible de chaque iPhone reçoit une
// vraie clé : la même maison se retrouve sur un nouveau téléphone. Ici, on demande à Apple ou à Google qui on est ; le
// serveur (Supabase) vérifie leur jeton signé et ouvre la session (supabaseBackend.ts, « connecter »).
import { langue } from '../langues/parole'
import { CapacitorHttp } from '@capacitor/core'
import { GOOGLE_CLIENT_IOS, SUPABASE_KEY, SUPABASE_URL } from '../config'
import { adresseGoogle, base64url, codeDuRetour, retourGoogle, schemaGoogle, type Fournisseur } from './connexionRegles'
import { pont, pontSait } from './pont'

/** Un jeton d'identité, et de quoi le vérifier. */
export type Identite = { provider: Fournisseur; token: string; nonce: string; access_token?: string }

/** L'appli installée sait ouvrir ces feuilles (pas le site, ni une appli construite avant le 22 décembre). */
export const peutSeConnecter = () => !!SUPABASE_URL && pontSait('connexionApple')

const hasard = () => base64url(crypto.getRandomValues(new Uint8Array(32)))

/** Les connexions ouvertes chez Supabase (Authentication › Providers) : on le sait avant d'ouvrir une feuille pour rien. */
let ouverts: Promise<Partial<Record<Fournisseur, boolean>>> | null = null
export function connexionsOuvertes() {
  return (ouverts ??= fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
    .then(async (r) => {
      if (!r.ok) throw new Error('Failed to fetch (settings)')
      return ((await r.json()) as { external?: Partial<Record<Fournisseur, boolean>> }).external ?? {}
    })
    .catch((e) => { ouverts = null; throw e }))
}

async function parApple(): Promise<Identite | null> {
  const nonce = hasard()
  const r = await pont!.connexionApple({ nonce })
  return r.annule || !r.jeton ? null : { provider: 'apple', token: r.jeton, nonce }
}

async function parGoogle(): Promise<Identite | null> {
  const [nonce, verif, etat] = [hasard(), hasard(), hasard()]
  const r = await pont!.connexionWeb({ url: adresseGoogle({ client: GOOGLE_CLIENT_IOS, nonce, verif, etat, langue: langue() }), schema: schemaGoogle(GOOGLE_CLIENT_IOS) })
  if (r.annule || !r.url) return null
  const code = codeDuRetour(r.url, etat)
  if (!code) return null
  // le code s'échange contre le jeton, sans mot de passe d'application : la preuve est `verif` (PKCE)
  const { status, data } = await CapacitorHttp.post({
    url: 'https://oauth2.googleapis.com/token',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    data: { client_id: GOOGLE_CLIENT_IOS, code, code_verifier: verif, grant_type: 'authorization_code', redirect_uri: retourGoogle(GOOGLE_CLIENT_IOS) },
  })
  const jetons = (typeof data === 'string' ? JSON.parse(data) : data) as { id_token?: string; access_token?: string }
  if (status !== 200 || !jetons?.id_token) throw new Error('CONNEXION_ECHEC')
  return { provider: 'google', token: jetons.id_token, nonce, access_token: jetons.access_token }
}

/** Qui est-ce ? null : la feuille a été refermée. */
export async function demanderIdentite(f: Fournisseur): Promise<Identite | null> {
  if (!(await connexionsOuvertes())[f] || (f === 'google' && !GOOGLE_CLIENT_IOS)) {
    // activée entre-temps ? on redemandera au prochain toucher
    ouverts = null
    throw new Error('CONNEXION_FERMEE')
  }
  return f === 'apple' ? parApple() : parGoogle()
}
