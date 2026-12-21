import { ArrowRight, Crown, Eye, Lightbulb, RotateCcw, Trophy, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { tap } from '../lib/haptic'
import { surEcran } from './surEcran'
import { Btn } from './ui'

// La carte de fin des jeux, la même partout (Elisa, 21 déc., après celle d'On porte : « pareil ailleurs, faut que ce soit
// UI UX au maximum »). En haut, un médaillon : le dessin du jeu, sur une couleur qui dit l'issue, et les deux joueurs à
// ses pieds (une couronne sur celui qui a gagné). Puis le titre et une phrase ; les étoiles pour la maison ; deux
// chiffres côte à côte ; un conseil. Une seule grande action (la revanche), et en dessous, plus discrets, « Voir le
// plateau » (la carte s'efface pour regarder la fin de la partie ; une pastille la rouvre) et « Autres jeux ».

export type IssueFin = 'gagne' | 'perdu' | 'egal' | 'ensemble' | 'arret'
export type TuileFin = { icone: LucideIcon; label: string; valeur: string; /** en doré : un record, le meilleur score */ or?: boolean }

const FOND: Record<IssueFin, string> = { gagne: '#FFF3D6', perdu: '#FFE4E1', egal: '#EEE8FF', ensemble: '#E3F6EA', arret: '#EEEAF6' }

/** Une durée de partie, en mots : « 4 min », « 2 h 05 », « 3 jours ». */
export function dureePartie(debut: string, fin: string): string {
  const s = Math.max(0, (Date.parse(fin) - Date.parse(debut)) / 1000)
  if (!Number.isFinite(s) || s < 60) return 'moins d’1 min'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`
  const j = Math.round(h / 24)
  return `${j} jour${j > 1 ? 's' : ''}`
}

export function CarteFin({
  ouverte,
  onOuvrir,
  onVoir,
  issue,
  titre,
  texte,
  art,
  equipe,
  gagnant,
  etoiles,
  tuiles = [],
  conseil,
  principal,
  onQuitter,
  quitter = 'Autres jeux',
}: {
  /** la carte, ou seulement la pastille qui la rouvre (après « Voir le plateau ») */
  ouverte: boolean
  onOuvrir: () => void
  onVoir: () => void
  issue: IssueFin
  titre: string
  texte?: string
  /** le dessin du jeu, sans « ./art/ » ni « .webp » */
  art: string
  /** les deux joueurs, au pied du médaillon (moi à gauche) */
  equipe: [ReactNode, ReactNode]
  /** 0 : moi, 1 : l'autre (la couronne) */
  gagnant?: 0 | 1
  etoiles?: number
  tuiles?: TuileFin[]
  conseil?: string
  principal?: { label: string; onClick: () => void; icone?: 'revanche' | 'suite'; disabled?: boolean }
  onQuitter: () => void
  quitter?: string
}) {
  if (!ouverte) {
    return surEcran(
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-55 flex justify-center" style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}>
        <button type="button" onClick={() => { tap(); onOuvrir() }} className="anim-pop presse pointer-events-auto flex min-h-12 items-center gap-2 rounded-full bg-encre px-5 font-rond text-sous font-bold text-white shadow-[0_14px_30px_-10px_rgba(29,26,43,0.6)]">
          <Trophy size={18} strokeWidth={2.4} aria-hidden="true" /> Voir le résultat
        </button>
      </div>,
    )
  }
  const Couronne = ({ cote }: { cote: 0 | 1 }) =>
    gagnant === cote ? <Crown size={16} strokeWidth={2.4} fill="#FFD766" className="absolute -top-3 left-1/2 -translate-x-1/2 text-[#E6A800]" aria-hidden="true" /> : null
  return surEcran(
    <div className="absolute inset-0 z-55 flex items-end justify-center bg-black/30 px-4" style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}>
      <div className="anim-monte relative w-full max-w-[420px] rounded-[32px] bg-fond px-5 pb-5 pt-14 text-center shadow-[0_30px_80px_-20px_rgba(29,26,43,0.5)]" role="dialog" aria-modal="true" aria-label={titre}>
        {/* le médaillon : le jeu, et les deux joueurs à ses pieds */}
        <div className="absolute -top-12 left-1/2 -translate-x-1/2">
          <div className="grid h-[96px] w-[96px] place-items-center rounded-full shadow-[0_10px_24px_-8px_rgba(29,26,43,0.35)] ring-[5px] ring-fond" style={{ background: FOND[issue] }}>
            <img src={`./art/${art}.webp`} alt="" className="h-[66px] w-[66px] object-contain" style={issue === 'perdu' ? { transform: 'rotate(-10deg)' } : undefined} />
          </div>
          <span className="absolute -bottom-1 -left-3 rounded-full ring-[3px] ring-fond"><Couronne cote={0} />{equipe[0]}</span>
          <span className="absolute -bottom-1 -right-3 rounded-full ring-[3px] ring-fond"><Couronne cote={1} />{equipe[1]}</span>
        </div>
        <p className="font-rond text-titre1 leading-tight">{titre}</p>
        {texte && <p className="mx-auto mt-1 max-w-[320px] text-sous leading-snug text-brume [text-wrap:balance]">{texte}</p>}
        {!!etoiles && (
          <p className="anim-pop mx-auto mt-2.5 flex w-fit items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3 py-1 text-note font-bold text-[#8A5A00]">
            <img src="./art/picto-etoile.webp" alt="" className="h-[18px] w-[18px]" /> +{etoiles} étoile{etoiles > 1 ? 's' : ''} pour la maison
          </p>
        )}
        {tuiles.length > 0 && (
          <div className={`mt-3.5 grid gap-2 ${tuiles.length > 1 ? 'grid-cols-2' : ''}`}>
            {tuiles.map((t) => (
              <div key={t.label} className={`rounded-[18px] px-3 py-2 text-left ${t.or ? 'bg-[#FFF3D6]' : 'bg-remplissage'}`}>
                <p className={`flex items-center gap-1 truncate text-mini font-semibold uppercase tracking-[0.04em] ${t.or ? 'text-[#8A5A00]' : 'text-brume'}`}>
                  <t.icone size={13} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> {t.label}
                </p>
                <p className={`truncate font-rond text-titre3 leading-tight ${t.or ? 'text-[#8A5A00]' : 'text-encre'}`}>{t.valeur}</p>
              </div>
            ))}
          </div>
        )}
        {conseil && (
          <p className="mt-2.5 flex items-start justify-center gap-1.5 text-left text-note font-semibold text-teinte-fonce">
            <Lightbulb size={16} strokeWidth={2.4} className="mt-px shrink-0" aria-hidden="true" />
            <span>{conseil}</span>
          </p>
        )}
        <div className="mt-4 flex flex-col gap-2">
          {principal && (
            <Btn disabled={principal.disabled} onClick={principal.onClick}>
              {principal.icone === 'revanche' && <RotateCcw size={18} strokeWidth={2.4} aria-hidden="true" />}
              {principal.label}
              {principal.icone === 'suite' && <ArrowRight size={18} strokeWidth={2.6} aria-hidden="true" />}
            </Btn>
          )}
          {/* deux boutons plus discrets, sur une ligne (le même dessin que Btn, avec moins de marge pour tenir) */}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { tap(); onVoir() }} className="presse btn-fondu flex min-h-[52px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-teinte-doux px-2 text-sous font-bold text-teinte-fonce">
              <Eye size={17} strokeWidth={2.4} aria-hidden="true" /> Voir le plateau
            </button>
            <button type="button" onClick={onQuitter} className="presse btn-fondu flex min-h-[52px] items-center justify-center whitespace-nowrap rounded-full bg-remplissage px-2 text-sous font-bold text-encre">
              {quitter}
            </button>
          </div>
        </div>
      </div>
    </div>,
  )
}
