import type { ReactNode } from 'react'
import { animationsCalmes } from '../lib/fete'
import { Volet } from './ui'

// Une seule image pour les quatre vues. Chaque scène occupe un quart de la planche.
const scenes = {
  agenda: { position: 'left top', teinte: '#f1ebff' },
  tache: { position: 'right top', teinte: '#eaf7f2' },
  course: { position: 'left bottom', teinte: '#fff0df' },
  cours: { position: 'right bottom', teinte: '#eeefff' },
}

type Props = {
  entete?: { scene: keyof typeof scenes; titre: string; description: string; compact?: boolean; replie?: boolean }
  /** un menu ouvert dépasse de la carte : elle passe devant la suite de la page */ devant?: boolean
  children: ReactNode
}

/** Le formulaire reste monté quand l’illustration disparaît, pour garder le clavier et le curseur. */
export function CarteOrganiser({ entete, devant = false, children }: Props) {
  const scene = entete && scenes[entete.scene]
  const ouvert = !!entete && !entete.replie
  const taille = entete?.compact ? 'w-[clamp(105px,18svh,160px)]' : 'w-[clamp(124px,23svh,204px)]'
  return (
    // l'illustration se replie, et le cadre se resserre en même temps qu'elle (ses marges changeaient d'un coup à la première
    // lettre : le champ sautait sous le doigt) ; le fond coloré s'efface au lieu de s'éteindre
    <div
      className={`relative isolate mx-4 rounded-groupe bg-carte shadow-carte ${devant ? 'z-30' : ''}`}
      style={{ padding: ouvert ? '20px 16px' : '14px', transition: animationsCalmes() ? 'none' : `padding ${ouvert ? '380ms cubic-bezier(0.32, 0.72, 0, 1)' : '400ms cubic-bezier(0.3, 0.05, 0.2, 1)'}` }}
    >
      {scene && <div aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 rounded-[inherit] transition-opacity duration-300 ${ouvert ? '' : 'opacity-0'}`} style={{ backgroundImage: `radial-gradient(ellipse 75% 55% at 50% 20%, ${scene.teinte}, transparent)` }} />}
      {entete && scene && (
        <Volet ouvert={ouvert}>
          <div className="flex flex-col items-center pb-5 text-center">
            <div aria-hidden="true" className={`relative mb-3 aspect-square max-w-[65%] ${taille}`}>
              <span className="absolute inset-x-[12%] bottom-0 h-[6%] rounded-[50%] bg-[#522a69]/15 blur-[5px]" />
              <span className="flotte-doux absolute inset-0 bg-no-repeat" style={{ backgroundImage: 'url(./art/organiser.webp)', backgroundSize: '200% 200%', backgroundPosition: scene.position }} />
            </div>
            <h2 className="text-balance font-rond text-titre2 wrap-anywhere">{entete.titre}</h2>
            <p className="mt-2 max-w-[34ch] text-balance text-sous text-brume">{entete.description}</p>
          </div>
        </Volet>
      )}
      {children}
    </div>
  )
}
