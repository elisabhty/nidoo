import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { tap } from '../lib/haptic'
import { GAMES } from '../lib/jeux'
import { PARTIES } from '../lib/parties'
import { Repli } from './gestes'

/** La règle avant de jouer : le dessin du jeu et une phrase (audit du 25 déc.) ; le détail se déplie, une étape après l'autre.
 *  Les phrases de La tour et de la Bataille navale sont celles d'Elisa (21 déc.). */
const REGLES: Record<string, { fond: string; phrase: string; pas?: string[] }> = {
  puissance4: { fond: '#f0eafd', phrase: 'Chacun son tour, un jeton dans une colonne : le premier qui en aligne 4 gagne.' },
  morpion: { fond: '#e9f6ef', phrase: 'Pose ton cœur ou ton étoile : trois à la suite, et c’est gagné.' },
  tour: { fond: '#e8f1fc', phrase: 'À tour de rôle, empilez les pièces pour construire la tour la plus haute possible.', pas: ['Fais glisser ta pièce, tourne-la et dépose-la délicatement.', 'Attention, si tu fais tomber une seule pièce, tu perds la partie !'] },
  bataille: { fond: '#e8f1fc', phrase: 'Le premier à couler les 4 bateaux adverses remporte la partie.', pas: ['Tes 4 bateaux sont placés au hasard. Tu peux modifier leur disposition avant de commencer.', 'Ensuite, à vous de tirer à tour de rôle !'] },
  dessin: { fond: '#fdefe8', phrase: 'L’un dessine un mot, l’autre a trois essais pour le deviner.', pas: ['Le dessin se fait sous les yeux de l’autre, qui propose dès qu’il a une idée.', 'Puis on échange. Il y a quatre manches.'] },
  moitie: { fond: '#e8f1fc', phrase: 'L’un dessine la moitié gauche, l’autre la droite, sans voir celle de l’autre.', pas: ['Vous avez 25 secondes par dessin, et trois dessins à faire.', 'À la fin, on recolle les deux moitiés.'] },
}
export function RegleDuJeu({ jeu }: { jeu: string }) {
  const e = REGLES[jeu]
  const [ouvert, setOuvert] = useState(false)
  const art = (GAMES as Record<string, { art: string }>)[jeu]?.art ?? (PARTIES as Record<string, { art: string }>)[jeu]?.art
  if (!e) return null
  return (
    <div className="mb-5 rounded-groupe bg-carte p-3.5 shadow-carte">
      <div className="flex items-center gap-4">
        <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-[18px] max-[359px]:hidden" style={{ background: e.fond }}><img src={`./art/${art}.webp`} alt="" className="h-[60px] w-[60px] object-contain" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-corps font-semibold leading-snug">{e.phrase}</p>
          {e.pas && (
            <button type="button" aria-expanded={ouvert} onClick={() => { tap(); setOuvert((v) => !v) }} className="presse -mb-2 -ml-2 mt-0.5 flex min-h-11 items-center gap-1 px-2 text-note font-bold text-teinte-fonce">
              Comment on joue
              <ChevronDown size={16} strokeWidth={2.6} aria-hidden="true" className={`transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </div>
      {e.pas && (
        <Repli ferme={!ouvert}>
          <ol className="space-y-2 pt-3 text-sous leading-snug">
            {e.pas.map((p, i) => <li key={p} className="flex gap-2.5"><span className="pas-num" aria-hidden="true">{i + 1}</span><span className="min-w-0">{p}</span></li>)}
          </ol>
        </Repli>
      )}
    </div>
  )
}
