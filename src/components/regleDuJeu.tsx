import { GAMES } from '../lib/jeux'
import { PARTIES } from '../lib/parties'

/** La règle avant de jouer : le dessin du jeu, et ce qu'on fait, une étape après l'autre (Elisa, 25 déc. : le niveau de « Où
 *  trouver la référence ? » partout). Les phrases de La tour et de la Bataille navale sont les siennes (21 déc.). */
const ETAPES: Record<string, { fond: string; pas: string[] }> = {
  puissance4: { fond: '#f0eafd', pas: ['Chacun son tour, un jeton dans une colonne.', 'Le premier qui en aligne 4 gagne.'] },
  morpion: { fond: '#e9f6ef', pas: ['Pose ton cœur ou ton étoile.', 'Trois à la suite, et c’est gagné.'] },
  tour: { fond: '#e8f1fc', pas: ['À tour de rôle, empilez les pièces pour construire la tour la plus haute possible.', 'Fais glisser ta pièce, tourne-la et dépose-la délicatement.', 'Attention, si tu fais tomber une seule pièce, tu perds la partie !'] },
  bataille: { fond: '#e8f1fc', pas: ['Tes 4 bateaux sont placés au hasard. Tu peux modifier leur disposition avant de commencer.', 'Ensuite, à vous de tirer à tour de rôle !', 'Le premier à couler les 4 bateaux adverses remporte la partie.'] },
  dessin: { fond: '#fdefe8', pas: ['L’un dessine un mot, l’autre a trois essais pour le deviner.', 'Puis on échange. Il y a quatre manches.'] },
  moitie: { fond: '#e8f1fc', pas: ['L’un dessine la moitié gauche, l’autre la droite, sans voir celle de l’autre.', 'Vous avez 25 secondes par dessin, et trois dessins à faire.', 'À la fin, on recolle les deux moitiés.'] },
}
export function RegleDuJeu({ jeu }: { jeu: string }) {
  const e = ETAPES[jeu]
  const art = (GAMES as Record<string, { art: string }>)[jeu]?.art ?? (PARTIES as Record<string, { art: string }>)[jeu]?.art
  if (!e) return null
  return (
    <div className="mb-5 flex items-center gap-4 rounded-groupe bg-carte p-3.5 shadow-carte">
      <span className="grid h-[84px] w-[84px] shrink-0 place-items-center rounded-[18px] max-[359px]:hidden" style={{ background: e.fond }}><img src={`./art/${art}.webp`} alt="" className="h-[66px] w-[66px] object-contain" /></span>
      <ol className="min-w-0 flex-1 space-y-2 text-sous leading-snug">
        {e.pas.map((p, i) => <li key={p} className="flex gap-2.5"><span className="pas-num" aria-hidden="true">{i + 1}</span><span className="min-w-0">{p}</span></li>)}
      </ol>
    </div>
  )
}
