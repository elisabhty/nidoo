// « Une transition automatique vers l'écran de bienvenue, sans perdre sa personnalisation » (Elisa, 25 déc.) : le personnage
// qu'on refait dans la maison de démonstration, pendant qu'on attend devant la sienne. La demande déjà partie ne se modifie
// pas : il reste sur ce téléphone, on le voit tout de suite devant la porte, et il devient le mien dans la maison dès qu'on
// m'y accepte (lib/store.tsx).
import { encodeLook, lookOf, portes, toutEnlever, mettre, type Look } from './look'

export type PersoAttente = { /** la maison où j'attends */ fid: string; display_name: string; avatar: string; color: string }
const CLE = 'nidoo.perso-attente'

export function persoGarde(): PersoAttente | null {
  try {
    const p = JSON.parse(localStorage.getItem(CLE) ?? 'null') as Partial<PersoAttente> | null
    return p && [p.fid, p.display_name, p.avatar, p.color].every((x) => typeof x === 'string' && x) ? (p as PersoAttente) : null
  } catch {
    return null
  }
}
export function garderPerso(p: PersoAttente) {
  try { localStorage.setItem(CLE, JSON.stringify(p)) } catch { /* il gardera celui de sa demande */ }
}
export function oublierPerso() {
  try { localStorage.removeItem(CLE) } catch { /* sans gravité */ }
}

/** Ce qui s'achète avec les étoiles de la maison de démonstration y reste : on ne garde que ce qu'on portait déjà. */
export function sansAchats(avatar: string, avant: string): string {
  if (!avatar.startsWith('perso:')) return avatar
  const look = lookOf(avatar), dejaA = portes(lookOf(avant))
  const achats = portes(look).filter((a) => !dejaA.includes(a))
  if (!achats.length) return avatar
  const nu: Look = portes(look).filter((a) => dejaA.includes(a)).reduce(mettre, toutEnlever(look))
  return encodeLook(nu)
}
