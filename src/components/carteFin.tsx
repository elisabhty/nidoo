import { AutresJeux } from './sortieJeu'
import { RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { debout } from '../lib/compagnonDebout'
import { tap } from '../lib/haptic'
import { Serie } from './serie'
import type { GenreSerie } from '../lib/series'

// La fin d'un jeu, la même partout : une petite carte au bas de la page, avec le compagnon de la famille (Elisa, 23 déc., en montrant celle du
// mot mystère : « je veux juste comme le petit message que t'as mis en bas »). Plus d'écran violet, ni de grande carte
// posée sur le plateau : on voit toujours comment la partie s'est finie. Gagné, il tend l'étoile (Elisa, 29 déc. : le compagnon, dans tous les jeux).

export type IssueFin = 'gagne' | 'perdu' | 'egal' | 'ensemble' | 'arret'
/** Ce que dit la carte : le titre, une phrase, ce que la maison a reçu (le même nombre chez tous les joueurs), et un mot en
 *  petit quand il n'y a pas d'étoile alors qu'on en attend une. */
export type Fin = { issue: IssueFin; titre: string; texte?: string; etoiles?: number; note?: string }

/** Au-delà du plafond du jour, la maison ne reçoit plus rien : on le dit, au lieu d'annoncer des étoiles qui n'arrivent pas. */
export const PLUS_D_ETOILES = 'Tu as déjà gagné toutes tes étoiles de jeu pour aujourd’hui.'

/** Le compagnon, un titre, une phrase, les étoiles gagnées ; en dessous, un seul bouton. */
export function CartePanda({ gagne, titre, texte, etoiles, note, children }: { gagne: boolean; titre: ReactNode; texte?: string; etoiles?: number; note?: string; children?: ReactNode }) {
  const d = debout()
  return (
    <div className="mot-carte anim-entre">
      <div className="flex items-center gap-3">
        <span className="mot-carte-panda" aria-hidden="true">
          <img src={d.dessin} alt="" draggable={false} />
          {gagne && <img className="mot-carte-etoile" style={{ bottom: `${d.mains * 100}%` }} src="./art/picto-etoile.webp" alt="" draggable={false} />}
        </span>
        <div className="min-w-0 flex-1" role="status">
          <p className="font-rond text-titre2 font-extrabold leading-[1.08] text-encre [text-wrap:balance]">{titre}</p>
          {texte && <p className="mt-1 text-note leading-snug text-brume [text-wrap:balance]">{texte}</p>}
          {!!etoiles && (
            <p className="mot-carte-gain">+{etoiles} <img src="./art/picto-etoile.webp" alt={etoiles > 1 ? 'étoiles' : 'étoile'} className="h-[17px] w-[17px]" /> pour la maison</p>
          )}
          {note && <p className="mt-1.5 text-mini font-semibold leading-snug text-teinte-fonce [text-wrap:balance]">{note}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

/** La carte au bas d'un jeu : elle se fait sa place en douceur (le plateau remonte un peu), et reste en vue si la page est
 *  plus longue que l'écran. */
export function CarteFin({ autresJeux, issue, titre, texte, etoiles, note, revanche, reactions, serie = 0, genre }: Fin & {
  autresJeux: () => void
  genre?: GenreSerie
  /** les victoires d'affilée, celle-ci comprise : la flamme (serie.tsx) dès la deuxième */
  serie?: number
  /** rejouer ; sans, on regarde la partie d'un proche */
  revanche?: { label: string; onClick: () => void; disabled?: boolean }
  /** le bouton des réactions, à côté : le bandeau du haut, où il était, se replie (la carte dit déjà qui a gagné) */
  reactions?: ReactNode
}) {
  return (
    <div className="fin-place">
      <div className="relative min-h-0">
        {(issue === 'gagne' || issue === 'ensemble') && serie >= 2 && <Serie n={serie} genre={genre} />}
        <CartePanda gagne={issue === 'gagne' || issue === 'ensemble'} titre={titre} texte={texte} etoiles={etoiles} note={note}>
          {revanche && (
            <div className="mt-3 flex items-center gap-2.5">
              <button type="button" disabled={revanche.disabled} onClick={() => (tap(), revanche.onClick())} className="presse ios-primary btn-fondu flex min-h-[46px] min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sous font-bold text-white disabled:opacity-60">
                <RotateCcw size={18} strokeWidth={2.4} aria-hidden="true" /> {revanche.label}
              </button>
              {reactions}
            </div>
          )}
          <AutresJeux ouvrir={autresJeux} disabled={revanche?.disabled} />
        </CartePanda>
      </div>
    </div>
  )
}
