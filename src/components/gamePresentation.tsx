import { UsersRound } from 'lucide-react'
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { animationsCalmes } from '../lib/fete'
import { compagnonJeu } from '../lib/compagnonJeu'

export const AMBIANCES: Record<string, [string, string]> = {
  puissance4: ['#6D4BD1', '#F0EAFE'],
  morpion: ['#26765B', '#E6F4ED'],
  bataille: ['#28779B', '#E5F3FA'],
  quidenous: ['#A26820', '#FFF3D9'],
  dessin: ['#A65740', '#FFF0E6'],
  moitie: ['#2F6FA8', '#E7F1FA'],
  telephone: ['#6D4BD1', '#F0EAFE'],
  tour: ['#3F7FB8', '#E6F1FB'],
  porte: ['#B5546E', '#FDEBEF'],
  probable: ['#6B21A8', '#EFE4FB'],
  dilemme: ['#C8411F', '#FDEAE4'],
  avoues: ['#BE185D', '#FDE7F1'],
  roles: ['#A16207', '#FEF3C7'],
  grave: ['#0E7490', '#E0F4F8'],
  ecrit: ['#C2410C', '#FFEDD5'],
  verites: ['#B91C1C', '#FEE2E2'],
  connait: ['#86198F', '#FAE8FF'],
}

/** À combien on joue : solo (avec le compagnon de la famille), un nombre de joueurs, et sur un seul téléphone ou chacun le sien. */
/** avec : qui joue avec moi quand je suis seul, s'il n'est pas le compagnon de la famille (On porte ! : Mochi, le seul debout) */
export type Joueurs = { solo?: boolean; /** solo en essai, seul face au jeu (jeux de soirée) : pas le compagnon */ essai?: boolean; avec?: string; min: number; max?: number; tel?: 'un' | 'chacun' }

/** Les pastilles d'une tuile, toujours écrites pareil (Elisa, 12 déc. : « quand on peut jouer solo, à 2, à 3 ») :
 *  « Solo », « À 2 », « 2 à 8 », « 2 et + ». */
export function pastillesJoueurs(j: Joueurs): string[] {
  const n = j.max === j.min ? `À ${j.min}` : j.max ? `${j.min} à ${j.max}` : `${j.min} et +`
  return j.solo ? ['Solo', n] : [n]
}

/** Une tuile de jeu dans « Jouer ensemble », comme les cartes de « Nos univers » (la revue design du 26 déc. : trois styles sur
 *  la même page). Le style BD commence quand on entre dans le jeu. Son illustration sur sa couleur, à combien on joue, son nom
 *  et ce qu'on y fait ; `aMoi` : c'est mon tour, `enCours` : des parties attendent un proche. */
export function GameTile({ kind, art, name, hint, badge, joueurs, enCours = 0, aMoi = false, onClick }: { kind: string; art: string; name: string; hint: string; badge?: string; joueurs?: Joueurs; enCours?: number; aMoi?: boolean; onClick: () => void }) {
  const [accent, fond] = AMBIANCES[kind] ?? AMBIANCES.puissance4
  const pastilles = joueurs ? pastillesJoueurs(joueurs) : []
  const qui = joueurs ? [joueurs.solo ? (joueurs.essai ? 'essayable en solo, ou ' : `seul avec ${joueurs.avec ?? compagnonJeu().nom} ou `) : '', pastilles[pastilles.length - 1].replace('À', 'à').replace('et +', 'ou plus'), ' joueurs', joueurs.tel === 'un' ? ', sur un seul téléphone' : joueurs.tel === 'chacun' ? ', chacun sur son téléphone' : ''].join('') : ''
  const etat = badge ?? (aMoi ? 'À toi !' : enCours ? 'En cours' : null)
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${name}, ${hint}${qui ? `, ${qui}` : ''}${badge ? `, ${badge}` : ''}${aMoi ? ', à toi de jouer' : enCours ? `, ${enCours} partie${enCours > 1 ? 's' : ''} en cours` : ''}`}
      className="game-tile presse"
      style={{ '--game-accent': accent, '--game-tint': fond } as CSSProperties}
    >
      <span className="game-tile-art" aria-hidden="true">
        <img src={`./art/${art}.webp`} alt="" />
        {etat && <span className="game-tile-badge" data-moi={(aMoi && !badge) || undefined}>{etat}</span>}
      </span>
      <span className="game-tile-texte" aria-hidden="true">
        <span className="game-tile-nom">{name}</span>
        <span className="game-tile-aide">{hint}</span>
        {pastilles.length > 0 && <span className="game-tile-joueurs"><UsersRound size={13} strokeWidth={2.4} />{pastilles.join(' · ')}</span>}
      </span>
    </button>
  )
}

/** Le fond rayonnant de chaque jeu, dans le style BD des jeux de soirée (Elisa, 10 déc. : « fais le reste des jeux
 *  dans la même DA ») : la couleur du fond, des rayons clairs et des rayons foncés. */
export const SOLEILS: Record<string, [string, string, string]> = {
  puissance4: ['#4f46e5', '#5d55ec', '#4238d0'],
  morpion: ['#16a34a', '#1db457', '#12903f'],
  bataille: ['#0284c7', '#0a94da', '#0274b0'],
  quidenous: ['#f59e0b', '#faae1f', '#de8c06'],
  dessin: ['#f2643a', '#f7754d', '#db5229'],
  moitie: ['#0ea5e9', '#22b2f0', '#0891c9'],
  annee: ['#e11d48', '#e8335b', '#c8163d'],
  telephone: ['#7c3aed', '#8a4ff0', '#6d2ad8'],
  tour: ['#2563eb', '#3571f0', '#1d53d2'],
}

/** Les trois couleurs du fond d'un jeu, pour que sa page entière les prenne (Page, `soleil`). */
export const soleilDe = (kind: string) => SOLEILS[kind] ?? SOLEILS.tour

/** Entre deux parties : le temps que la finie s'en aille. */
export const placeNette = () => new Promise<void>((r) => window.setTimeout(r, animationsCalmes() ? 0 : 230))

/** `vide` : la partie finie s'en va (la carte de fin descend, le plateau se vide), juste avant que la suivante prenne sa place. */
export function GamePresentation({ kind, children, vide = false }: { kind: string; children: ReactNode; vide?: boolean }) {
  const [accent, fond] = AMBIANCES[kind] ?? AMBIANCES.tour
  const [s0, s1, s2] = SOLEILS[kind] ?? SOLEILS.tour
  // le plateau ne bouge pas pendant que la carte s'en va, puis glisse jusqu'à sa place de la partie suivante
  const salle = useRef<HTMLDivElement>(null)
  const haut = useRef<number | null>(null)
  useLayoutEffect(() => {
    const el = salle.current, table = el?.querySelector<HTMLElement>(':scope > .game-table')
    // (les autres jeux changent tout leur contenu : il s'efface sur place)
    const plateau = table?.querySelector<HTMLElement>('.p4-grille, .morpion-cadre, .tour-boite'), repere = plateau ?? table?.lastElementChild
    if (!el || !table || !repere) return
    const y = () => repere.getBoundingClientRect().top
    if (vide) {
      el.removeAttribute('data-vide')
      const avant = y()
      el.setAttribute('data-vide', 'true')
      table.style.setProperty('--haut', '0px')
      table.style.setProperty('--haut', `${Math.max(0, avant - y())}px`)
      haut.current = plateau ? avant : null
    } else {
      table.style.removeProperty('--haut')
      if (haut.current === null || !plateau) return
      const ecart = haut.current - y()
      haut.current = null
      const bouge = plateau.closest<HTMLElement>('.p4-cadre') ?? plateau
      if (Math.abs(ecart) > 2 && !animationsCalmes()) bouge.animate([{ transform: `translateY(${ecart}px)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' })
    }
  }, [vide])
  return <div ref={salle} className="game-room" data-kind={kind} data-vide={vide || undefined} style={{ '--game-accent': accent, '--game-tint': fond, '--s0': s0, '--s1': s1, '--s2': s2 } as CSSProperties}>{children}</div>
}

/** Le bandeau d'une partie : à qui le tour, dit une seule fois (les pastilles des joueurs disent autre chose). VoiceOver
 *  l'annonce à chaque changement, avec `detail` (le dernier coup) dans la même phrase. */
export function GameStatus({ art, status, detail, active, finished, extra }: { art: string; status: string; detail?: string; active: boolean; finished: boolean; extra?: ReactNode }) {
  return (
    <div className="game-status" data-active={active} data-finished={finished}>
      <div className="game-status-art"><img src={`./art/${art}.webp`} alt="" /></div>
      <p role="status" className="min-w-0 flex-1 font-rond text-titre3 leading-tight">{status}{detail && <span className="sr-only">. {detail}</span>}</p>
      {extra}
    </div>
  )
}
