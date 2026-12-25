import { ChevronDown } from 'lucide-react'
import { useRef, useState } from 'react'
import { tap } from '../lib/haptic'
import { GAMES } from '../lib/jeux'
import { PARTIES } from '../lib/parties'
import type { NomDemo } from '../lib/demos'
import { Demo, enVue } from './demo'
import { Repli } from './gestes'

/** La règle avant de jouer : le dessin du jeu et une phrase (audit du 25 déc.) ; le détail se déplie, montré dans une vraie partie. */
const REGLES: Record<string, { fond: string; phrase: string; demo?: NomDemo }> = {
  puissance4: { fond: '#f0eafd', phrase: 'Chacun son tour, un jeton dans une colonne : le premier qui en aligne 4 gagne.' },
  morpion: { fond: '#e9f6ef', phrase: 'Pose ton cœur ou ton étoile : trois à la suite, et c’est gagné.' },
  tour: { fond: '#e8f1fc', phrase: 'À tour de rôle, empilez les pièces pour construire la tour la plus haute possible.', demo: 'jeu-tour' },
  bataille: { fond: '#e8f1fc', phrase: 'Le premier à couler les 4 bateaux adverses remporte la partie.', demo: 'jeu-bataille' },
  dessin: { fond: '#fdefe8', phrase: 'L’un dessine un mot, l’autre a trois essais pour le deviner.', demo: 'jeu-dessin' },
  moitie: { fond: '#e8f1fc', phrase: 'L’un dessine la moitié gauche, l’autre la droite, sans voir celle de l’autre.', demo: 'jeu-moitie' },
}
export function RegleDuJeu({ jeu }: { jeu: string }) {
  const e = REGLES[jeu]
  const [ouvert, setOuvert] = useState(false), [monte, setMonte] = useState(false), boite = useRef<HTMLDivElement>(null)
  const art = (GAMES as Record<string, { art: string }>)[jeu]?.art ?? (PARTIES as Record<string, { art: string }>)[jeu]?.art
  if (!e) return null
  return (
    <div className="mb-5 rounded-groupe bg-carte p-3.5 shadow-carte">
      <div className="flex items-center gap-4">
        <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-[18px] max-[359px]:hidden" style={{ background: e.fond }}><img src={`./art/${art}.webp`} alt="" className="h-[60px] w-[60px] object-contain" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-corps font-semibold leading-snug">{e.phrase}</p>
          {e.demo && (
            <button type="button" aria-expanded={ouvert} onClick={() => { tap(); setMonte(true); setOuvert((v) => !v); if (!ouvert) enVue(boite.current) }} className="presse -mb-2 -ml-2 mt-0.5 flex min-h-11 items-center gap-1 px-2 text-note font-bold text-teinte-fonce">
              Comment on joue
              <ChevronDown size={16} strokeWidth={2.6} aria-hidden="true" className={`transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </div>
      {e.demo && (
        <Repli ferme={!ouvert}>
          <div ref={boite} className="scroll-mb-4 pt-3" style={{ ['--demo-h' as string]: 'clamp(200px, 34vh, 310px)' }}>{monte && <Demo nom={e.demo} />}</div>
        </Repli>
      )}
    </div>
  )
}
