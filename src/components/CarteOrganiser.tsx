import type { ReactNode } from 'react'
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
  children: ReactNode
}

/** Le formulaire reste monté quand l’illustration disparaît, pour garder le clavier et le curseur. */
export function CarteOrganiser({ entete, children }: Props) {
  const scene = entete && scenes[entete.scene]
  const ouvert = !!entete && !entete.replie
  const taille = entete?.compact ? 'w-[clamp(105px,18svh,160px)]' : 'w-[clamp(124px,23svh,204px)]'
  return (
    <div
      className={`mx-4 rounded-groupe bg-carte shadow-carte ${ouvert ? 'px-4 py-5' : 'p-3.5'}`}
      style={scene && ouvert ? { backgroundImage: `radial-gradient(ellipse 75% 55% at 50% 20%, ${scene.teinte}, transparent)` } : undefined}
    >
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
