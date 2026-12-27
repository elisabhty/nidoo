// « Les photos du jour » (Elisa, 25 déc. : « quand on va ouvrir la carte des défis, on aura les photos de la famille, avec les
// cœurs […] publié dans le fil, ça reste, et dans la carte, c'est un jour »). La carte montre la même chose que le widget
// « Photos et dessins » : les photos du défi, celles du fil mises sur les widgets, et ce qu'on envoie à toute la famille.
// Vingt-quatre heures, puis elles s'en vont ; seules celles publiées dans le fil y restent.
import { sorteDeDefi, sortePourTous } from './defisFil'
import type { Moment, Reaction } from './types'

export const DUREE_CARTE = 24 * 3600e3

type Photo = Pick<Moment, 'id' | 'member_id' | 'created_at' | 'challenge' | 'reply_to' | 'deleted_at' | 'image_url' | 'widget' | 'hors_fil'>

/** Les photos des dernières vingt-quatre heures, la plus récente d'abord. (Une réponse à la question du jour n'y est pas :
 *  on la découvre en répondant.) `aussi` : celle qu'on vient de toucher y est, même si sa journée est passée. */
export function photosDuJour<T extends Photo>(moments: readonly T[], maintenant = Date.now(), aussi?: string): T[] {
  return moments
    .filter((m) => {
      if (m.reply_to || m.deleted_at || !m.image_url) return false
      const age = maintenant - new Date(m.created_at).getTime()
      if (!(age < DUREE_CARTE) && m.id !== aussi) return false
      const sorte = sorteDeDefi(m.challenge)
      return sorte ? sorte === 'photo' : !!m.widget || !!sortePourTous(m.challenge)
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

/** Ce qu'on lit sous le prénom : d'où vient la photo. */
export function origine(m: Pick<Moment, 'challenge'>): string {
  const tous = sortePourTous(m.challenge)
  if (tous) return tous === 'dessin' ? 'Dessin' : tous === 'carte' ? 'Carte' : ''
  return sorteDeDefi(m.challenge) === 'photo' ? 'Défi' : ''
}

/** « Toi et Mamie », « Mamie, Papa et 2 autres » : moi d'abord. */
export function noms(liste: readonly string[]): string {
  if (liste.length <= 2) return liste.join(' et ')
  const autres = liste.length - 2
  return `${liste[0]}, ${liste[1]} et ${autres === 1 ? '1 autre' : `${autres} autres`}`
}

/** Le bout de phrase après les prénoms : un cœur « aime », une autre réaction « a réagi ». */
export function verbe(rs: readonly Pick<Reaction, 'emoji' | 'member_id'>[], moi: string): string {
  const coeurs = rs.every((r) => ['coeur', '❤️', '❤'].includes(r.emoji))
  const seulMoi = rs.length === 1 && rs[0].member_id === moi
  if (rs.length === 1) return coeurs ? (seulMoi ? 'aimes' : 'aime') : seulMoi ? 'as réagi' : 'a réagi'
  const avecMoi = rs.some((r) => r.member_id === moi)
  return coeurs ? (avecMoi ? 'aimez' : 'aiment') : avecMoi ? 'avez réagi' : 'ont réagi'
}
