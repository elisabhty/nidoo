// Le banc des marionnettes : les vrais personnages et compagnons animés de l'appli, côte à côte, figés en plein geste, pour
// voir de près leurs raccords (cou, épaules, ailes, queue). Piloté par scripts/banc/marionnettes.py (serveur de développement).
import { useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { PersoVivant } from '../../src/components/PersoVivant'
import { PetFigure } from '../../src/components/pet'
import type { NomGesteAnimal } from '../../src/lib/gestesAnimaux'
import type { NomGeste } from '../../src/lib/gestesPersos'
import { lookOf } from '../../src/lib/look'

/** `a` : un personnage (son avatar) ; `sp` : un compagnon, avec son habit `o` ; `g` : le geste, du côté `c`. */
export type Cas = { a?: string; sp?: string; o?: string | null; g: string; c?: 1 | -1; n?: string; h?: string | null }

let demander: ((n: number) => void) | null = null
let racine: Root | null = null

function Page({ cas, w, cols, marge }: { cas: Cas[]; w: number; cols: number; marge: number }) {
  const [n, setN] = useState(0)
  demander = setN
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${Math.round(w * (1 + 2 * marge))}px)`, alignItems: 'end' }}>
      {cas.map((c, i) => (
        <div key={i} style={{ padding: `${w * marge * 1.6}px ${w * marge}px ${w * 0.08}px`, position: 'relative' }}>
          <div style={{ width: w }}>
            {c.a ? (
              <PersoVivant look={lookOf(c.a)} mood={c.h ?? null} echelle={1} extras ordre={n ? { geste: c.g as NomGeste, cote: c.c ?? 1, n } : null} />
            ) : (
              <PetFigure pet={{ species: c.sp!, outfit: c.o ?? null }} yeux="cligne" ordre={n ? { geste: c.g as NomGesteAnimal, n } : null} />
            )}
          </div>
          <span style={{ position: 'absolute', left: 6, bottom: 2, font: '11px sans-serif', color: '#fff', textShadow: '0 0 3px #000' }}>{c.n}</span>
        </div>
      ))}
    </div>
  )
}

export function monter(cas: Cas[], w: number, cols: number, marge: number, fond: string) {
  racine?.unmount()
  document.getElementById('banc-marionnettes')?.remove()
  const el = document.createElement('div')
  el.id = 'banc-marionnettes'
  el.style.cssText = `position:absolute;left:0;top:0;z-index:99999;background:${fond}`
  document.body.append(el)
  // (le côté des gestes des compagnons se tire au sort : toujours le même ici)
  Math.random = () => 0.3
  racine = createRoot(el)
  racine.render(<Page cas={cas} w={w} cols={cols} marge={marge} />)
}

/** Combien sont devenus des marionnettes (leurs membres sont des toiles). */
export const prets = () => [...document.querySelectorAll('#banc-marionnettes > div > div')].filter((e) => e.querySelectorAll('canvas').length > 3).length
export const jouer = () => demander?.(Date.now())

/** Le geste arrêté à l'instant t (0 à 1) ; la respiration, elle, reste au repos. */
export function figer(t: number) {
  for (const a of document.getAnimations()) {
    a.pause()
    const d = a.effect?.getComputedTiming().duration
    a.currentTime = !(a instanceof CSSAnimation) && typeof d === 'number' && d > 600 ? t * d : 0
  }
}
