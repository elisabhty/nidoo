import { useState, type CSSProperties, type ReactNode } from 'react'
import { coeurs } from '../lib/fete'
import { tap } from '../lib/haptic'
import { jouer } from '../lib/sons'

// Une page où il n'y a rien : Mochi tient compagnie (Elisa, 27 déc., devant « Tout est fait ! » écrit seul au milieu : « mets
// la mascotte peut-être, ça fait triste ici, vérifie ailleurs aussi »). Une pose par situation, toujours la même : les bras
// levés quand tout est fait, la surprise quand une recherche ne donne rien, l'appareil photo pour les souvenirs…
// Pas partout : la garde alternée, les personnes bloquées et les nuits du bébé restent sobres.

const POSES = {
  fait: 'accueil/mochi-confettis',
  repos: 'accueil/mochi-rire',
  dort: 'accueil/mochi-dort',
  note: 'accueil/mochi-crayon',
  ici: 'accueil/mochi-ami',
  photo: 'mochi-photo',
  cherche: 'accueil/mochi-sursaute',
  chut: 'accueil/mochi-oreille',
  coeur: 'accueil/mochi-coeur',
  idee: 'accueil/mochi-etoile',
  attend: 'accueil/mochi-sablier',
  biscuit: 'accueil/mochi-biscuit',
  lettre: 'accueil/mochi-enveloppe',
  chef: 'panda-regal-fin',
  gateau: 'mochi-gateau',
} as const
export type PoseMochi = keyof typeof POSES

/** Mochi seul, à la taille voulue : il arrive d'un petit bond, respire, et saute quand on le caresse. */
export function MochiLa({ pose, taille = 148 }: { pose: PoseMochi; taille?: number }) {
  const [caresse, caresser] = useState(0)
  return (
    <span className="mochi-la" style={{ '--mochi': `${taille}px` } as CSSProperties}>
      <button type="button" key={caresse} data-saute={caresse > 0 || undefined} aria-label="Caresser Mochi" onClick={(e) => {
        tap()
        coeurs(e.currentTarget, 7)
        jouer('geste-calin', 0.5)
        caresser((n) => n + 1)
      }}>
        <img src={`./art/${POSES[pose]}.webp`} alt="" draggable={false} />
      </button>
    </span>
  )
}

/** Rien ici : Mochi, un titre, une phrase, et de quoi faire la suite. `petit` : dans une carte ou une feuille. */
export function MochiVide({ pose, titre, texte, petit = false, className = '', children }: { pose: PoseMochi; titre?: ReactNode; texte?: ReactNode; petit?: boolean; className?: string; children?: ReactNode }) {
  return (
    <div role="status" className={`mochi-vide ${className}`} data-petit={petit || undefined}>
      <MochiLa pose={pose} taille={petit ? 96 : 148} />
      {titre && <p className={`font-rond ${petit ? 'text-titre3' : 'text-titre2'} text-encre [text-wrap:balance]`}>{titre}</p>}
      {texte && <p className={`${titre ? 'mt-1' : ''} max-w-[290px] text-sous text-brume [text-wrap:balance]`}>{texte}</p>}
      {children}
    </div>
  )
}
