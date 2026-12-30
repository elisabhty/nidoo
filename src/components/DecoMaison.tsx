// La déco de saison, sur l'accueil : la même que dans le widget « Notre maison » (lib/decos.ts), aux mêmes dates (Elisa, 28 déc. :
// « il faut que ça soit raccord avec le fond aussi dans l'appli »). Rien ici ne se touche, et rien ne prend la place d'une décoration
// qu'on a achetée : l'arbre du jardin change de saison, la fontaine et la boîte aux lettres passent devant.
import type { CSSProperties } from 'react'
import { GUIRLANDE, SEUIL, TOIT, taille, type Chute as QuoiTombe, type Deco } from '../lib/decos'
import type { HouseType } from '../lib/types'

const img = (n: string) => `./art/decos/${n}.webp`
/** Où est la maison dans son image (en part) : ce qu'on y accroche se compte à partir d'elle, comme dans le widget. */
const BORDS: Record<HouseType, { left: string; top: string; width: string; height: string }> = {
  maison: { left: '2.78%', top: '6.33%', width: '94.33%', height: '87.34%' },
  appartement: { left: '13.22%', top: '2.89%', width: '73.45%', height: '94.22%' },
  chalet: { left: '2.78%', top: '9.67%', width: '94.33%', height: '80.55%' },
}
const rien = 'pointer-events-none absolute block select-none'
/** Une image posée : son milieu, son pied et sa hauteur, en part du cadre. */
const pose = (p: { x: number; y: number; h: number }): CSSProperties => ({ left: `${p.x * 100}%`, bottom: `${(1 - p.y) * 100}%`, height: `${p.h * 100}%`, transform: 'translateX(-50%)' })

/** Sur la maison : la neige du toit, la guirlande, et ce qui est posé près de la porte. */
export function SurLaMaison({ deco, type, seuil, filtre }: { deco: Deco; type: HouseType; seuil: boolean; filtre?: string }) {
  const h = TOIT[type]
  return (
    <span className="pointer-events-none absolute block" style={{ ...BORDS[type], filter: filtre }} aria-hidden="true">
      {deco.toit && h && <img src={img(`noel-toit-${type}`)} alt="" className={rien} style={{ left: 0, bottom: 0, width: '100%', height: `${h * 100}%` }} />}
      {deco.guirlande && <img src={img(deco.guirlande)} alt="" className={`${rien} w-auto max-w-none`} style={pose({ ...GUIRLANDE[type], h: GUIRLANDE[type].h * taille(deco.guirlande) })} />}
      {seuil && deco.seuil && <img src={img(deco.seuil)} alt="" className={`${rien} w-auto max-w-none drop-shadow-[0_2px_2px_rgba(29,26,43,0.14)]`} style={pose({ ...SEUIL[type], h: SEUIL[type].h * taille(deco.seuil) })} />}
    </span>
  )
}

/** Au fond du jardin : l'arbre de la saison (celui qu'on a acheté, plus grand, le remplace) et les petits, au loin. */
export function AuFond({ deco, a, s, filtre }: { deco: Deco; /** ce qu'on a acheté */ a: (k: string) => boolean; s: number; filtre?: string }) {
  const l: [string, number, number, number][] = []
  if (!a('arbre')) l.push([deco.arbre, 8, 30.5, 14])
  if (deco.loin) l.push([deco.loin, 22.6, 34.5, 5.6], ...(a('balancoire') ? [] : [[deco.loin, 80.5, 35, 6.6]] as [string, number, number, number][]), ...(a('cabane') ? [] : [[deco.loin, 95.5, 34, 8]] as [string, number, number, number][]))
  return (
    <>
      {l.map(([n, x, bas, w]) => (
        <span key={`${n}${x}`} className={`${rien} aspect-square`} style={{ left: `${x - (w * s) / 2}%`, bottom: `${bas}%`, width: `${w * s}%`, zIndex: 1, filter: filtre }} aria-hidden="true">
          <img src={img(n)} alt="" className="h-full w-full object-contain object-bottom" />
        </span>
      ))}
    </>
  )
}

/** Dans le coin, devant : là où serait la fontaine. */
export function DansLeCoin({ deco, s, filtre }: { deco: Deco; s: number; filtre?: string }) {
  const w = 11.5 * s * Math.min(1.15, taille(deco.coin))
  return (
    <span className={`${rien} aspect-square`} style={{ left: `${5.9 - w / 2}%`, bottom: '1%', width: `${w}%`, zIndex: 9, filter: filtre }} aria-hidden="true">
      <img src={img(deco.coin)} alt="" className="h-full w-full object-contain object-bottom" />
    </span>
  )
}

/** L'arbre du jardin, habillé pour la saison. */
export const ArbreDeSaison = ({ nom, style }: { nom: string; style?: CSSProperties }) => (
  <span className="block aspect-square w-full" style={{ padding: '3% 5% 3%', ...style }}><img src={img(nom)} alt="" className="h-full w-full object-contain object-bottom" /></span>
)
/** Ce qui en tombe quand on le secoue. */
export const FRUIT: Record<string, string> = { oranger: '#F08A2C', cerisier: '#F4A9C2', 'arbre-automne': '#D9572B', 'arbre-coeurs': '#E5566D', 'sapin-neige': '#FFFFFF', 'noel-sapin': '#F2B33D', palmier: '#8A5A36' }

// ───────── Ce qui tombe du ciel ─────────

const FEUILLES = ['#E8833A', '#D9572B', '#F2B33D', '#B5532A', '#E9A23B']
const PETALES = ['#F9C4D5', '#FDE6EE', '#F4A9C2', '#FFFFFF']
const COEURS = ['#F29BB4', '#E5566D', '#F7BFD0']
const CONFETTIS = ['#B7A1EC', '#F3B18A', '#A3D6B2', '#F0D078', '#EEA0BA', '#FFFFFF']

export function Chute({ quoi, nuit }: { quoi: QuoiTombe; nuit: boolean }) {
  if (quoi === 'papillons') return nuit ? null : (
    <>
      {[[18, 30, '#F76B15'], [70, 40, '#6E56CF']].map(([x, y, c], i) => (
        <span key={i} className="pointer-events-none absolute flex" style={{ left: `${x}%`, bottom: `${y}%`, zIndex: 9, animation: `papillon ${11 + i * 3}s ease-in-out ${-i * 4}s infinite` }}>
          {[0, 1].map((w) => <span key={w} className="block h-[9px] w-[8px] rounded-full" style={{ background: c as string, opacity: 0.9, transformOrigin: w ? '0 50%' : '100% 50%', animation: 'aile 0.35s ease-in-out infinite' }} />)}
        </span>
      ))}
    </>
  )
  if (quoi === 'neige') return (
    <>
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="pointer-events-none absolute top-[-4%] rounded-full bg-white" style={{ left: `${(i * 41 + 9) % 100}%`, width: 3 + (i % 3), height: 3 + (i % 3), opacity: 0.85, zIndex: 9, animation: `neige ${7 + (i % 5) * 1.6}s linear ${-i * 0.9}s infinite`, ['--nx' as string]: `${i % 2 ? 22 : -18}px` }} />
      ))}
    </>
  )
  // des feuilles, des pétales, des cœurs, des confettis : le même vol, une autre forme
  const n = quoi === 'coeurs' ? 8 : quoi === 'confettis' ? 14 : quoi === 'feuilles' ? 11 : 10
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="pointer-events-none absolute top-[-6%]" style={{ left: `${(i * (quoi === 'petales' ? 31 : quoi === 'confettis' ? 23 : 29) + 5) % 96}%`, zIndex: 9, animation: `feuille ${8 + (i % 4) * 1.6}s linear ${-i * 1.3}s infinite`, ['--fx' as string]: `${i % 2 ? 42 : -36}px`, ['--fr' as string]: `${(i % 2 ? 1 : -1) * (quoi === 'coeurs' ? 26 : 360)}deg` }}>
          {quoi === 'feuilles' ? <span className="block h-[9px] w-[9px]" style={{ background: FEUILLES[i % 5], borderRadius: '0 80% 0 80%' }} />
            : quoi === 'petales' ? <span className="block h-[7px] w-[6px] rounded-[60%_60%_60%_10%]" style={{ background: PETALES[i % 4] }} />
            : quoi === 'confettis' ? <span className="block" style={{ width: i % 3 ? 7 : 5, height: i % 3 ? 4 : 5, borderRadius: i % 3 ? 1.5 : 9, background: CONFETTIS[i % 6] }} />
            : <svg viewBox="0 0 24 24" className="block h-[10px] w-[10px]" aria-hidden="true"><path d="M12 21C5 15.5 2 12 2 8a5.2 5.2 0 0 1 10-2 5.2 5.2 0 0 1 10 2c0 4-3 7.5-10 13Z" fill={COEURS[i % 3]} /></svg>}
        </span>
      ))}
    </>
  )
}
