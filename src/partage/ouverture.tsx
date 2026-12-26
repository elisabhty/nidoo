// « C'est ouvert ! » : un vrai moment, au milieu de l'écran (Elisa, 26 déc. : « centré en longueur dans la page… la transition est
// trop rapide, j'ai rien compris »). Mochi glisse de là où il était jusqu'au milieu, le cadenas s'ouvre, la fiche sort de
// l'enveloppe, on a le temps de lire ; puis elle arrive. Un toucher passe à la suite.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { centrerMochi } from '../lib/mochiAxe'

/** Une planche de quatorze dessins posée par-dessus l'enveloppe, au pixel près (scripts/mochi_fiche.py). */
const OUVRE = { x: 170, y: 150, l: 216, h: 222, n: 14, L: 458, H: 560 }
/** En millisecondes : il glisse, l'enveloppe s'ouvre, on lit, puis tout s'efface. */
export const TEMPS = { glisse: 560, attend: 420, ouvre: 980, lit: 850, part: 320 }
const charger = (n: string) => new Promise<HTMLImageElement>((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = `./art/accueil/mochi-${n}.webp` })
let planche: Promise<[HTMLImageElement, HTMLImageElement]> | null = null
/** Demandée pendant qu'on tape le code : elle est là quand il est bon. */
export const preparerOuverture = () => { planche ??= Promise.all([charger('enveloppe'), charger('ouvre')]); planche.catch(() => { planche = null }) }

export const Enveloppe = ({ taille }: { taille: number }) => <img data-mochi="" src="./art/accueil/mochi-enveloppe.webp" alt="" style={{ height: taille, width: (taille * OUVRE.L) / OUVRE.H, ...centrerMochi('mochi-enveloppe') }} draggable={false} />

export function Ouverture({ taille, depuis, texte, onFini }: { taille: number; /** où était Mochi, l'instant d'avant */ depuis: DOMRect | null; texte: string; onFini: () => void }) {
  const heros = useRef<HTMLDivElement>(null), toile = useRef<HTMLCanvasElement>(null)
  const [part, setPart] = useState(false), [lu, setLu] = useState(false)
  const fini = useRef(onFini)
  fini.current = onFini
  const calme = useRef(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false).current
  const partir = useCallback(() => setPart(true), [])
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    const m = heros.current, r = m?.querySelector('[data-mochi]')?.getBoundingClientRect()
    if (!m || !r || !depuis || calme) return
    const s = depuis.height / r.height
    m.animate([{ transform: `translate(${depuis.left + depuis.width / 2 - r.left - r.width / 2}px, ${depuis.top + depuis.height / 2 - r.top - r.height / 2}px) scale(${s})` }, { transform: 'none' }], { duration: TEMPS.glisse, easing: 'cubic-bezier(0.32, 0.72, 0.18, 1)' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let f = 0, vivant = true
    preparerOuverture()
    const dessiner = (base: HTMLImageElement, p: HTMLImageElement, i: number) => {
      const c = toile.current?.getContext('2d')
      if (!c) return
      c.clearRect(0, 0, OUVRE.L, OUVRE.H)
      c.drawImage(base, 0, 0)
      c.drawImage(p, i * OUVRE.l, 0, OUVRE.l, OUVRE.h, OUVRE.x, OUVRE.y, OUVRE.l, OUVRE.h)
    }
    const attend = calme ? 0 : TEMPS.attend, ouvre = calme ? 0 : TEMPS.ouvre
    const t1 = window.setTimeout(() => planche?.then(([base, p]) => {
      if (!vivant) return
      if (calme) return dessiner(base, p, OUVRE.n - 1)
      const t0 = performance.now()
      const pas = () => {
        const u = Math.min(1, (performance.now() - t0) / ouvre)
        dessiner(base, p, Math.min(OUVRE.n - 1, Math.floor(u * OUVRE.n)))
        if (u < 1) f = requestAnimationFrame(pas)
      }
      pas()
    }, () => undefined), attend)
    // l'heure de partir ne dépend pas des images : quoi qu'il arrive, la fiche s'ouvre
    const t2 = window.setTimeout(() => setLu(true), attend + ouvre * 0.55), t3 = window.setTimeout(partir, attend + ouvre + TEMPS.lit)
    return () => { vivant = false; cancelAnimationFrame(f); [t1, t2, t3].forEach((t) => window.clearTimeout(t)) }
  }, [calme, partir])
  useEffect(() => {
    if (!part) return
    const t = window.setTimeout(() => fini.current(), calme ? 0 : TEMPS.part)
    return () => window.clearTimeout(t)
  }, [part, calme])
  const place = { height: taille, width: (taille * OUVRE.L) / OUVRE.H }
  return (
    <main className="pe-porte pe-ouverture" data-part={part || undefined} onClick={partir}>
      <div className="pe-scene">
        <div ref={heros} className="pe-heros"><span className="relative block"><Enveloppe taille={taille} /><canvas ref={toile} width={OUVRE.L} height={OUVRE.H} style={{ ...place, ...centrerMochi('mochi-enveloppe') }} className="absolute inset-0" aria-hidden="true" /></span></div>
        <div role="status"><h1>C’est ouvert !</h1><p data-lu={lu || undefined}>{texte}</p></div>
      </div>
    </main>
  )
}
