import { Radio } from 'lucide-react'
import { compagnonJeu } from '../lib/compagnonJeu'
import { placePrenom } from '../lib/elision'
import { select } from '../lib/haptic'
import { PANDA } from '../lib/parties'
import type { Member } from '../lib/types'
import { Rangee } from './rangee'
import { TeteCompagnon } from './teteCompagnon'
import { Avatar } from './ui'

/** « Avec qui ? » : la même suite pour tous les jeux à deux (audit du 25 déc.). La règle, la question, les têtes, puis
 *  comment ça se joue avec cette personne ; le bouton du bas dit l'action (« Jouer avec Moka », « Inviter Papa »).
 *  Le compagnon de la famille est là dès que le jeu se joue contre lui : seul dans la maison, on peut jouer quand même. */
export function AvecQui({ choisi, onChoix, compagnon, proches, commencee }: { choisi: string | null; onChoix: (id: string) => void; compagnon: boolean; proches: Member[]; /** une partie est déjà commencée avec lui */ commencee?: boolean }) {
  const nomCompagnon = compagnonJeu().nom
  const lui = proches.find((m) => m.id === choisi)
  const choix = (id: string) => {
    select()
    onChoix(id)
  }
  return (
    <>
      <p id="avec-qui" className="text-center font-rond text-titre3">Avec qui ?</p>
      <Rangee ecart={16} choisi={choisi ?? undefined} role="group" aria-labelledby="avec-qui" className="rangee-persos -mx-5 mt-2 px-5">
        {compagnon && (
          <button type="button" onClick={() => choix(PANDA)} aria-pressed={choisi === PANDA} className="choix-perso presse flex w-[70px] shrink-0 flex-col items-center gap-1">
            <span className="rond-perso"><TeteCompagnon taille={58} /></span>
            <span className={`prenom-2 text-sous ${choisi === PANDA ? 'font-semibold text-teinte-fonce' : ''}`}>{nomCompagnon}</span>
          </button>
        )}
        {proches.map((m) => (
          <button key={m.id} type="button" onClick={() => choix(m.id)} aria-pressed={choisi === m.id} className={`choix-perso presse flex ${placePrenom(m.display_name, 'w-[70px]', 'w-max min-w-[70px] max-w-[100px]')} shrink-0 flex-col items-center gap-1`}>
            <span className="rond-perso"><Avatar m={m} size={58} /></span>
            <span className={`prenom-2 text-sous ${choisi === m.id ? 'font-semibold text-teinte-fonce' : ''}`}>{m.display_name}</span>
          </button>
        ))}
      </Rangee>
      {/* en direct, ou chacun son tour : les deux existent avec un proche, on dit quand (la même hauteur pour tous) */}
      <p className="mx-auto mt-3 flex min-h-[44px] max-w-[320px] items-center justify-center gap-2 text-center text-note leading-snug text-brume" aria-live="polite">
        {commencee ? (
          <span>Votre partie est déjà commencée : vous la reprenez là où elle en était.</span>
        ) : lui ? (
          <span><b className="whitespace-nowrap text-encre"><Radio size={14} strokeWidth={2.6} className="-mt-0.5 mr-1 inline text-teinte" aria-hidden="true" />En direct</b> si {lui.display_name} est dans Nidoo. Sinon, <b className="whitespace-nowrap text-encre">chacun son tour</b>, quand vous voulez.</span>
        ) : choisi === PANDA ? (
          <span>Vous jouez tout de suite, sur ce téléphone.</span>
        ) : null}
      </p>
    </>
  )
}
