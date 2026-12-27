// Les calculs de « Continuer avec Apple / Google », sans rien toucher à l'écran ni au réseau (tests/connexion.test.mjs).

export type Fournisseur = 'apple' | 'google'
export const NOMS: Record<Fournisseur, string> = { apple: 'Apple', google: 'Google' }

/** L'empreinte SHA-256 d'un texte. Écrite ici : crypto.subtle n'existe pas dans toutes les pages de l'appli iPhone. */
export function sha256(texte: string): Uint8Array {
  const premiers: number[] = []
  for (let n = 2; premiers.length < 64; n++) if (premiers.every((p) => n % p)) premiers.push(n)
  const frac = (x: number) => ((x - Math.floor(x)) * 4294967296) | 0
  const K = premiers.map((p) => frac(Math.cbrt(p)))
  const H = premiers.slice(0, 8).map((p) => frac(Math.sqrt(p)))
  const t = new TextEncoder().encode(texte)
  const m = new Uint8Array(((t.length + 72) >> 6) << 6)
  m.set(t)
  m[t.length] = 0x80
  const vue = new DataView(m.buffer)
  vue.setUint32(m.length - 4, t.length * 8)
  const tourne = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  const w = new Int32Array(64)
  for (let bloc = 0; bloc < m.length; bloc += 64) {
    for (let i = 0; i < 16; i++) w[i] = vue.getInt32(bloc + i * 4)
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2]
      w[i] = (w[i - 16] + w[i - 7] + (tourne(a, 7) ^ tourne(a, 18) ^ (a >>> 3)) + (tourne(b, 17) ^ tourne(b, 19) ^ (b >>> 10))) | 0
    }
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const x = (h + (tourne(e, 6) ^ tourne(e, 11) ^ tourne(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const y = ((tourne(a, 2) ^ tourne(a, 13) ^ tourne(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      h = g; g = f; f = e; e = (d + x) | 0; d = c; c = b; b = a; a = (x + y) | 0
    }
    ;[a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0 })
  }
  const r = new Uint8Array(32)
  H.forEach((v, i) => new DataView(r.buffer).setInt32(i * 4, v))
  return r
}
export const hexa = (o: Uint8Array) => Array.from(o, (x) => x.toString(16).padStart(2, '0')).join('')
export const base64url = (o: Uint8Array) => btoa(String.fromCharCode(...o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** L'adresse où Google renvoie l'appli : l'identifiant à l'envers (com.googleusercontent.apps.…). */
export const schemaGoogle = (client: string) => client.split('.').reverse().join('.')
export const retourGoogle = (client: string) => `${schemaGoogle(client)}:/oauth2redirect`

export function adresseGoogle(o: { client: string; nonce: string; verif: string; etat: string; langue?: string }) {
  const p = new URLSearchParams({
    client_id: o.client, redirect_uri: retourGoogle(o.client), response_type: 'code', scope: 'openid email',
    code_challenge: base64url(sha256(o.verif)), code_challenge_method: 'S256', state: o.etat,
    // Google recopie ce nonce dans le jeton ; le serveur reçoit le vrai et compare les empreintes
    nonce: hexa(sha256(o.nonce)), prompt: 'select_account', hl: o.langue ?? 'fr',
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`
}

/** Ce que Google répond : le code à échanger, null si on a refusé, ou une erreur. */
export function codeDuRetour(url: string, etat: string): string | null {
  const p = new URLSearchParams(url.split('?')[1]?.split('#')[0] ?? '')
  if (p.get('error') === 'access_denied') return null
  const code = p.get('code')
  if (!code || p.get('state') !== etat) throw new Error('CONNEXION_ECHEC')
  return code
}

/** Ce qu'on dit quand ça ne marche pas. `test` : le bouton « Passer pour le test » est sur la page. */
export function souciConnexion(e: unknown, f: Fournisseur, test = false): string {
  const { message = '', code = '' } = (typeof e === 'object' && e ? e : { message: String(e) }) as { message?: string; code?: string }
  const nom = NOMS[f]
  if (/CONNEXION_FERMEE|provider_disabled|manual_linking_disabled|is not enabled|linking is disabled/i.test(`${code} ${message}`)) {
    return `La connexion avec ${nom} n’est pas encore activée.${test ? ' Touche « Passer pour le test ».' : ''}`
  }
  if (/identity_already_exists|already linked/i.test(`${code} ${message}`)) return `Ce compte ${nom} ouvre déjà une autre maison Nidoo.`
  if (/fetch|load failed|network|internet|offline|timed? ?out/i.test(message)) return 'Pas de connexion. Réessaie dans un instant.'
  return `${nom} n’a pas répondu comme prévu. Réessaie.`
}
