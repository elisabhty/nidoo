// « Découvrir mon nid » (Elisa, 17 déc.) : le film où Panda ouvre la porte, juste avant d'entrer dans la maison. Une seule
// fois : après les questions de départ d'une maison qu'on vient de créer ou de rejoindre ; et une fois, à l'ouverture de
// l'appli, pour ceux qui étaient déjà là.
const VU = 'nidoo.nid-vu'
const cle = (fid: string) => `nidoo.nid.${fid}`

/** La maison vient d'être créée ou rejointe : Panda nous y attend. */
export function attendreAuNid(fid: string) {
  try {
    localStorage.setItem(cle(fid), 'voir')
  } catch {
    /* on entrera sans le film */
  }
}
/** On vient de tourner la clé et de toucher « Entrer dans ma maison » : la porte s'ouvre et on passe, sans un bouton de plus. */
let direct: string | null = null
export const entrerDirect = (fid: string) => { direct = fid }
export const entreeDirecte = (fid: string) => direct === fid
export function nidADecouvrir(fid: string): boolean {
  try {
    return localStorage.getItem(cle(fid)) === 'voir' || !localStorage.getItem(VU)
  } catch {
    return false
  }
}
/** Cet appareil a demandé à rejoindre cette maison et n'y est pas encore entré. */
export function nidAttendu(fid: string): boolean {
  try {
    return localStorage.getItem(cle(fid)) === 'voir'
  } catch {
    return false
  }
}

/** La porte s'ouvre sur « Bienvenue chez toi, Ely ! » (Elisa, 21 déc.) : je viens d'entrer dans une maison qui existait
 *  déjà, acceptée par un responsable (cet appareil a envoyé la demande, ou elle date de moins d'une semaine). */
export function arriveeAcceptee(s: { family: { id: string }; me: { id: string; joined_at: string }; members: { id: string; user_id: string | null; joined_at: string }[] }): boolean {
  const t = Date.parse(s.me.joined_at)
  const avant = s.members.some((m) => m.id !== s.me.id && !!m.user_id && Date.parse(m.joined_at) < t - 60e3)
  return avant && (nidAttendu(s.family.id) || Date.now() - t < 7 * 86400e3)
}

export function nidDecouvert(fid: string) {
  try {
    localStorage.removeItem(cle(fid))
    localStorage.setItem(VU, '1')
  } catch {
    /* il se remontrera, sans gravité */
  }
}
