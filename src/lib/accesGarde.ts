// « Il faut pas que ça oublie » (Elisa, 25 déc. au soir). Les pages sans appli (enfant.html, partage.html) reconnaissent un
// téléphone à un secret gardé dans son navigateur. Or l'iPhone efface tout ce qu'une page a écrit après sept jours sans visite :
// il fallait redonner un code, et une fiche confiée se fermait (« déjà ouverte ailleurs »).
// Ici, ce secret est aussi rangé avec les mots de passe du téléphone, derrière Face ID, Touch ID ou l'empreinte (une « clé
// d'accès », WebAuthn) : rien ne l'efface, et seul son propriétaire peut la rouvrir. Le secret n'est ni dans l'adresse ni dans un
// message : transférer le lien ne donne toujours rien.
//  · c'est l'identifiant de la clé (`user.id`, 64 octets au plus) qui porte le secret : le téléphone ne le rend qu'à cette
//    adresse, une fois la personne reconnue. Le serveur n'a rien à savoir : il vérifie le secret, comme avant ;
//  · l'accès retiré, suspendu ou fini reste fermé : la base décide toujours seule.
export type SorteAcces = 'planning' | 'fiche'
/** Le premier octet dit à quelle page il sert : les deux portent la même adresse, le téléphone les propose ensemble. */
const MARQUE: Record<SorteAcces, number> = { planning: 1, fiche: 2 }
const CLE = (s: SorteAcces) => `nidoo.acces-garde.${s}`
const lire = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const ecrire = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* navigation privée */ } }

export const accesGarde = (s: SorteAcces) => lire(CLE(s)) === '1'
export const noterGarde = (s: SorteAcces) => ecrire(CLE(s), '1')
/** « Plus tard » : on ne le redemande pas en grand, la ligne reste. */
export const remisAPlusTard = (s: SorteAcces) => lire(`${CLE(s)}.tard`) === '1'
export const plusTard = (s: SorteAcces) => ecrire(`${CLE(s)}.tard`, '1')

/** Ce téléphone sait-il reconnaître son propriétaire ? (pas dans la fenêtre d'une autre appli, ni sans code de déverrouillage) */
export async function gardePossible(): Promise<boolean> {
  try {
    if (typeof PublicKeyCredential === 'undefined' || !navigator.credentials?.create) return false
    // (un téléphone qui ne répond pas ne retient pas la page)
    return await Promise.race([PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(), new Promise<boolean>((ok) => setTimeout(ok, 1200, false))])
  } catch { return false }
}
/** Tous les navigateurs de l'iPhone et de l'iPad, et Safari sur Mac : ceux qui effacent au bout de sept jours. */
export function navigateurOublie(ua = navigator.userAgent, doigts = navigator.maxTouchPoints): boolean {
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (doigts > 1 || (/Safari/.test(ua) && !/Chrom|Firefox|Edg/.test(ua))))
}
/** Le mot que la personne connaît déjà, à dire après « Activer » et « Ouvrir avec » (Elisa, 26 déc. : « Garder mon accès » et
 *  « Retrouver mon accès » ne se comprenaient pas). */
export function moyenDeReconnaitre(ua = navigator.userAgent, haut = Math.max(screen.width, screen.height), doigts = navigator.maxTouchPoints): string {
  if (/iPhone|iPod/.test(ua)) return haut >= 780 ? 'Face\u00a0ID' : 'Touch\u00a0ID'
  if (/Android/.test(ua)) return 'l’empreinte'
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && doigts > 1)) return 'Face\u00a0ID ou Touch\u00a0ID'
  return /Macintosh/.test(ua) ? 'Touch\u00a0ID' : /Windows/.test(ua) ? 'Windows\u00a0Hello' : 'la reconnaissance'
}
export const appareilDit = (ua = navigator.userAgent, doigts = navigator.maxTouchPoints) => (/iPhone|iPod|Android/.test(ua) ? 'téléphone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && doigts > 1) ? 'iPad' : 'ordinateur')

const hasard = (n: number) => crypto.getRandomValues(new Uint8Array(n))
export const versOctets = (s: SorteAcces, cle: string) => new Uint8Array([MARQUE[s], ...(cle.match(/../g) ?? []).map((x) => parseInt(x, 16))])
/** Le secret, ou null si cette clé est celle de l'autre page (ou d'autre chose). */
export function depuisOctets(s: SorteAcces, b: ArrayBuffer | null | undefined): string | null {
  const o = b ? new Uint8Array(b) : null
  return o && o.length === 25 && o[0] === MARQUE[s] ? [...o.slice(1)].map((x) => x.toString(16).padStart(2, '0')).join('') : null
}

/** Range le secret derrière Face ID. `quoi` : ce que le téléphone affichera, avec le jour (« Planning de Noé · 25 déc. ») : après un
 *  nouveau code il y en a deux, et on reconnaît le dernier. Refaite avec le même secret, la clé remplace l'ancienne. */
export async function garderAcces(s: SorteAcces, cle: string, quoi: string): Promise<'garde' | 'annule' | 'souci'> {
  if (!/^[0-9a-f]{48}$/.test(cle)) return 'souci'
  try {
    const nom = `${quoi} · ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`
    const c = await navigator.credentials.create({ publicKey: {
      // (rien à prouver au serveur : le défi ne sert pas)
      challenge: hasard(32), rp: { id: location.hostname, name: 'Nidoo' }, user: { id: versOctets(s, cle), name: nom, displayName: nom },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], attestation: 'none', timeout: 120000,
      authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
    } })
    if (!c) return 'annule'
    noterGarde(s)
    return 'garde'
  } catch (e) { return (e as Error)?.name === 'NotAllowedError' || (e as Error)?.name === 'AbortError' ? 'annule' : 'souci' }
}
/** Le téléphone reconnaît la personne et rend le secret. null : elle a refermé, ou il n'y en a pas pour cette page. */
export async function retrouverAcces(s: SorteAcces): Promise<string | null> {
  try {
    const c = (await navigator.credentials.get({ publicKey: { challenge: hasard(32), rpId: location.hostname, userVerification: 'required', timeout: 120000 } })) as PublicKeyCredential | null
    const cle = depuisOctets(s, (c?.response as AuthenticatorAssertionResponse | undefined)?.userHandle)
    if (cle) noterGarde(s)
    return cle
  } catch { return null }
}
