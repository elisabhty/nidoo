// À qui est un événement, sur l'accueil et dans le calendrier (Elisa, 25 déc. au soir) : dans le coin de son image, la maison ou le
// cadenas ; au bout de la ligne, les têtes.
import { House, Lock } from 'lucide-react'
import { accesAgenda } from '../lib/accesAgenda'
import { estFete } from '../lib/fetes'
import { useHome } from '../lib/store'
import type { FamEvent, Member } from '../lib/types'
import { SigneTache } from './choixQui'
import { EventIcon } from './sheets'

/** Pour qui est cette date, d'un seul signe : la maison (toute la maison) ou le cadenas (moi seul la vois). Avec des têtes, la maison
 *  se tait : elles le disent ; le cadenas reste toujours. */
export function signeDe(e: FamEvent, moi: string) {
  // une fête est à tout le monde : rien à dire (Elisa, 27 déc.)
  if (estFete(e)) return null
  const { visibilite } = accesAgenda(e, moi)
  return visibilite === 'prive' ? 'prive' as const : visibilite === 'famille' && !e.members?.length ? 'maison' as const : null
}
export const DIT = { prive: 'Moi uniquement', maison: 'Toute la maison' }

/** Son image, et son signe dans le coin (Elisa, 25 déc. au soir : « dans l'icône »). Toujours au même endroit, sur l'accueil et dans le
 *  calendrier ; les couleurs sont celles de Tâches : lilas pour la maison, gris pour le cadenas. VoiceOver le dit avec la ligne. */
export function ImageSignee({ e, taille }: { e: FamEvent; taille: number }) {
  const { state } = useHome()
  const signe = signeDe(e, state.me.id), Dessin = signe === 'prive' ? Lock : House
  return (
    <span className="relative block">
      <EventIcon event={e} size={taille} />
      {signe && <span className="rdv-coin" data-coin={signe} data-petit={taille < 40 || undefined}><Dessin strokeWidth={2.5} aria-hidden="true" /></span>}
    </span>
  )
}

/** Au bout de la ligne, seulement les têtes : ceux que ça concerne, ou à défaut ceux qui la voient. */
export function Qui({ e, taille }: { e: FamEvent; taille: number }) {
  const { state } = useHome()
  const acces = accesAgenda(e, state.me.id)
  const tetes = (l: string[] | undefined) => (l ?? []).map((id) => state.members.find((m) => m.id === id)).filter((m): m is Member => !!m)
  const pour = tetes(e.members)
  if (!pour.length && acces.visibilite !== 'selection') return null
  return <SigneTache pour={pour} voient={tetes([state.me.id, ...acces.visible_par])} acces="selection" taille={taille} />
}
