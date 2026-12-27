import { GAMES } from '../lib/jeux'
import { PARTIES } from '../lib/parties'
import type { NomDemo } from '../lib/demos'
import { Demo } from './demo'

/** La règle avant de jouer : le dessin du jeu et une phrase (audit du 25 déc.) ; le détail, dans une vraie partie, a sa propre vue. */
const REGLES: Record<string, { fond: string; phrase: string; demo?: NomDemo }> = {
  puissance4: { fond: '#f0eafd', phrase: 'Chacun son tour, un jeton dans une colonne : le premier qui en aligne 4 gagne.' },
  morpion: { fond: '#e9f6ef', phrase: 'Pose ton cœur ou ton étoile : trois à la suite, et c’est gagné.' },
  tour: { fond: '#e8f1fc', phrase: 'À tour de rôle, empilez les pièces pour construire la tour la plus haute possible.', demo: 'jeu-tour' },
  bataille: { fond: '#e8f1fc', phrase: 'Le premier à couler les 4 bateaux adverses remporte la partie.', demo: 'jeu-bataille' },
  dessin: { fond: '#fdefe8', phrase: 'L’un dessine un mot, l’autre a trois essais pour le deviner.', demo: 'jeu-dessin' },
  moitie: { fond: '#e8f1fc', phrase: 'L’un dessine la moitié gauche, l’autre la droite, sans voir celle de l’autre.', demo: 'jeu-moitie' },
}
/** Ce jeu a sa partie filmée : le « ? » l'ouvre, en haut à droite (Elisa, 27 déc.). */
export const regleFilmee = (jeu: string) => !!REGLES[jeu]?.demo
export function RegleFilmee({ jeu }: { jeu: string }) {
  const demo = REGLES[jeu]?.demo
  return demo ? <div className="anim-entre pb-1"><Demo nom={demo} /></div> : null
}
export function RegleDuJeu({ jeu }: { jeu: string }) {
  const e = REGLES[jeu]
  const art = (GAMES as Record<string, { art: string }>)[jeu]?.art ?? (PARTIES as Record<string, { art: string }>)[jeu]?.art
  if (!e) return null
  return (
    <div className="mb-5 flex items-center gap-4 rounded-groupe bg-carte p-3.5 shadow-carte">
      <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-[18px] max-[359px]:hidden" style={{ background: e.fond }}><img src={`./art/${art}.webp`} alt="" className="h-[60px] w-[60px] object-contain" /></span>
      <p className="min-w-0 flex-1 text-corps font-semibold leading-snug">{e.phrase}</p>
    </div>
  )
}
