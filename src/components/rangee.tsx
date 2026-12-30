import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type RefObject, type ReactNode, type PointerEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { colonnesEgales, ecartQuiDepasse } from '../lib/personnes'

/**
 * Une rangée de têtes (ou de prénoms) à choisir, qui défile de côté dans une grande famille. Trois choses qu'une simple
 * bande ne fait pas (Elisa, 23 déc. : « regarde ailleurs si ça pourrait faire pareil ») :
 *  - la dernière tête visible est toujours coupée vers son milieu, jamais juste au bord : on devine les autres ;
 *  - un fondu, du côté où il reste quelqu'un ;
 *  - la personne choisie est à l'écran, dès l'ouverture. `choisi` change avec le choix.
 */
export function Rangee({ ecart, choisi, boite, className = '', style, onScroll, children, ...reste }: HTMLAttributes<HTMLDivElement> & {
  /** l'écart prévu entre deux, en px */
  ecart: number
  choisi?: string
  boite?: RefObject<HTMLDivElement>
}) {
  const ici = useRef<HTMLDivElement>(null)
  const ref = boite ?? ici
  const [gap, setGap] = useState(ecart)
  const [bords, setBords] = useState({ g: false, d: false })
  // ce qui est déjà réglé : on ne redemande un rendu que si quelque chose change (en développement, quatre têtes qui tiennent
  // juste en se serrant, sur 360 points, tournaient sans fin)
  const regle = useRef({ gap: ecart, g: false, d: false })
  const suivre = useCallback(() => {
    const el = ref.current
    if (!el) return
    const g = el.scrollLeft > 2
    const d = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
    if (regle.current.g === g && regle.current.d === d) return
    regle.current = { ...regle.current, g, d }
    setBords({ g, d })
  }, [ref])
  const regler = useCallback(() => {
    const el = ref.current
    if (!el?.clientWidth) return
    const s = getComputedStyle(el)
    const debut = parseFloat(s.paddingLeft) || 0
    const juste = ecartQuiDepasse([...el.children].map((x) => (x as HTMLElement).offsetWidth), el.clientWidth - debut, ecart, parseFloat(s.paddingRight) || 0)
    if (juste !== regle.current.gap) {
      regle.current = { ...regle.current, gap: juste }
      setGap(juste)
    }
    suivre()
  }, [ref, ecart, suivre])
  // à chaque rendu : quelqu'un arrive, un prénom change de largeur (rien ne bouge si rien n'a changé)
  useLayoutEffect(regler)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(regler)
    o.observe(el)
    return () => o.disconnect()
  }, [ref, regler])
  const vu = useRef(false)
  useEffect(() => {
    const el = ref.current
    const premier = !vu.current
    vu.current = true
    if (!el?.clientWidth) return
    const a = el.getBoundingClientRect()
    const g = a.left + (el.scrollLeft > 2 ? 20 : 0)
    const d = a.right - (el.scrollLeft + el.clientWidth < el.scrollWidth - 2 ? 20 : 0)
    const places = [...el.querySelectorAll<HTMLElement>('[aria-pressed="true"], [aria-checked="true"]')].map((x) => x.getBoundingClientRect())
    // une déjà bien en vue (hors du fondu) : rien ne bouge sous le doigt, même quand on en coche plusieurs
    if (!places.length || places.some((b) => b.left >= g && b.right <= d)) return
    const milieu = (a.left + a.right) / 2
    const b = places.reduce((x, y) => (Math.abs(y.left + y.width / 2 - milieu) < Math.abs(x.left + x.width / 2 - milieu) ? y : x))
    const calme = premier || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: el.scrollLeft + b.left - a.left - (el.clientWidth - b.width) / 2, behavior: calme ? 'auto' : 'smooth' })
  }, [ref, choisi])
  return (
    <div
      {...reste}
      ref={ref}
      onScroll={(e) => {
        suivre()
        onScroll?.(e)
      }}
      className={`no-bar flex overflow-x-auto ${bords.d || bords.g ? `rangee-fondu ${bords.g ? 'fondu-g' : ''} ${bords.d ? 'fondu-d' : ''}` : ''} ${className}`}
      style={{ ...style, columnGap: gap }}
    >
      {children}
    </div>
  )
}

/** Toutes les têtes à l'écran, sur des rangées égales (dix : cinq et cinq) : personne n'est caché sur le côté. Pour ce
 *  qu'on vient regarder (qui a répondu) et pour cocher plusieurs personnes. `large` : la place qu'il faut à chacune. */
export function ToutesLesTetes({ n, large, className = '', style, children, ...reste }: HTMLAttributes<HTMLDivElement> & { n: number; large: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [cols, setCols] = useState(() => colonnesEgales(n, 5))
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const regler = () => {
      const s = getComputedStyle(el)
      const w = el.clientWidth - (parseFloat(s.paddingLeft) || 0) - (parseFloat(s.paddingRight) || 0)
      if (w > 0) setCols(colonnesEgales(n, w / large))
    }
    regler()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(regler)
    o.observe(el)
    return () => o.disconnect()
  }, [n, large])
  return (
    <div {...reste} ref={ref} className={`toutes-tetes ${className}`} style={{ ...style, '--par-rangee': cols } as CSSProperties}>
      {children}
    </div>
  )
}

/** Les choix personnalisables : une seule ligne qui défile, et le + toujours à portée du pouce.
 * La puce choisie revient dans la partie visible, sans déplacer verticalement la feuille. */
export function RangeeAvecPlus({ choisi, contenuCle, nom, role = 'radiogroup', ajout, children, className = '' }: {
  choisi: string; contenuCle: string; nom: string; role?: 'group' | 'radiogroup'; className?: string; children: ReactNode
  ajout?: { nom: string; ferme?: string; actif?: boolean; disabled?: boolean; onClick: () => void; onPointerDown?: (e: PointerEvent<HTMLButtonElement>) => void }
}) {
  const rangee = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = rangee.current, puce = el?.querySelector<HTMLElement>('[aria-pressed="true"], [aria-checked="true"]')
    if (!el || !puce) return
    const placer = () => {
      const gauche = puce.offsetLeft, droite = gauche + puce.offsetWidth
      if (droite > el.scrollLeft + el.clientWidth) el.scrollLeft = droite - el.clientWidth
      else if (gauche < el.scrollLeft) el.scrollLeft = gauche
    }
    placer()
    const frame = requestAnimationFrame(placer)
    return () => cancelAnimationFrame(frame)
  }, [choisi, contenuCle])
  return <div className={`flex min-w-0 items-center gap-2 ${className}`}>
    <div ref={rangee} className="no-bar relative flex min-w-0 shrink gap-2 overflow-x-auto overscroll-x-contain py-0.5" role={role} aria-label={nom}>
      {children}
    </div>
    {ajout && <button type="button" aria-label={ajout.actif ? ajout.ferme ?? ajout.nom : ajout.nom} title={ajout.actif ? ajout.ferme ?? ajout.nom : ajout.nom} aria-expanded={ajout.actif === undefined ? undefined : ajout.actif}
      disabled={ajout.disabled} onPointerDown={ajout.onPointerDown} onClick={ajout.onClick} className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce disabled:opacity-50">
      {ajout.actif ? <X size={18} strokeWidth={2.6} aria-hidden="true" /> : <Plus size={20} strokeWidth={2.6} aria-hidden="true" />}
    </button>}
  </div>
}
