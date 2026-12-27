import { Check, ChevronRight, RotateCw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CADRES, peindreCadre } from '../lib/cadres'
import { FILTRES, type FiltreKey } from '../lib/filtres'
import { select, tap } from '../lib/haptic'
import { CATS, cleSticker, COULEURS_MOT, largeurDepart, MAX_MOT, nomDe, nomSticker, PERSO, stickerImgUrl, stickerSrc } from '../lib/stickers'
import type { Sticker } from '../lib/types'

// ═════════════════════════ Les stickers posés, qu'on déplace du doigt ═════════════════════════

type Geste = {
  i: number
  ptrs: Map<number, [number, number]>
  base: Sticker
  // repère du geste en cours : un doigt (déplacer), deux doigts (pincer, tourner) ou la poignée
  mode: 'un' | 'deux' | 'poignee'
  ref: { x: number; y: number; d: number; a: number; cx: number; cy: number }
  bouge: boolean
}

/**
 * Les stickers par-dessus une feuille de W × H unités : un doigt les déplace, deux doigts (ou la poignée)
 * les agrandissent et les tournent, la croix les enlève. Le sticker touché passe devant les autres.
 * `begin` est appelé avant chaque changement (pour pouvoir l'annuler), `end(changed)` à la fin du geste.
 */
export function StickerStage({
  W,
  H,
  k,
  setK,
  sel,
  setSel,
  begin,
  end,
  disabled = false,
}: {
  W: number
  H: number
  k: Sticker[]
  setK: (k: Sticker[]) => void
  sel: number | null
  setSel: (i: number | null) => void
  begin: () => void
  end: (changed: boolean) => void
  disabled?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const geste = useRef<Geste | null>(null)
  const kRef = useRef(k)
  kRef.current = k
  const [, bump] = useState(0)

  const unit = () => W / Math.max(1, box.current?.getBoundingClientRect().width ?? 1)
  const centreEcran = (st: Sticker) => {
    const r = box.current!.getBoundingClientRect()
    return [r.left + (st.x / W) * r.width, r.top + (st.y / H) * r.height] as const
  }

  const rebase = (g: Geste) => {
    const st = kRef.current[g.i]
    g.base = { ...st }
    const pts = [...g.ptrs.values()]
    const [cx, cy] = centreEcran(st)
    if (g.mode === 'poignee') {
      const [x, y] = pts[0]
      g.ref = { x, y, d: Math.hypot(x - cx, y - cy), a: Math.atan2(y - cy, x - cx), cx, cy }
    } else if (pts.length >= 2) {
      g.mode = 'deux'
      const [[x1, y1], [x2, y2]] = pts
      g.ref = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, d: Math.hypot(x2 - x1, y2 - y1), a: Math.atan2(y2 - y1, x2 - x1), cx, cy }
    } else {
      g.mode = 'un'
      g.ref = { x: pts[0][0], y: pts[0][1], d: 1, a: 0, cx, cy }
    }
  }

  const move = (e: PointerEvent) => {
    const g = geste.current
    if (!g || !g.ptrs.has(e.pointerId)) return
    e.preventDefault()
    g.ptrs.set(e.pointerId, [e.clientX, e.clientY])
    const u = unit()
    const b = g.base
    const pts = [...g.ptrs.values()]
    let next: Sticker
    if (g.mode === 'poignee') {
      const [x, y] = pts[0]
      const d = Math.hypot(x - g.ref.cx, y - g.ref.cy)
      const a = Math.atan2(y - g.ref.cy, x - g.ref.cx)
      next = { ...b, s: b.s * (d / Math.max(8, g.ref.d)), r: b.r + ((a - g.ref.a) * 180) / Math.PI }
    } else if (g.mode === 'deux' && pts.length >= 2) {
      const [[x1, y1], [x2, y2]] = pts
      const mx = (x1 + x2) / 2
      const my = (y1 + y2) / 2
      const d = Math.hypot(x2 - x1, y2 - y1)
      const a = Math.atan2(y2 - y1, x2 - x1)
      next = { ...b, x: b.x + (mx - g.ref.x) * u, y: b.y + (my - g.ref.y) * u, s: b.s * (d / Math.max(8, g.ref.d)), r: b.r + ((a - g.ref.a) * 180) / Math.PI }
    } else {
      const [x, y] = pts[0]
      next = { ...b, x: b.x + (x - g.ref.x) * u, y: b.y + (y - g.ref.y) * u }
    }
    // bien droit quand on en est tout près ; jamais perdu hors de la feuille
    let r = ((next.r % 360) + 540) % 360 - 180
    if (Math.abs(r) < 3.5) r = 0
    next = {
      ...next,
      x: Math.round(Math.max(0, Math.min(W, next.x))),
      y: Math.round(Math.max(0, Math.min(H, next.y))),
      s: Math.round(Math.max(48, Math.min(W * 0.95, next.s))),
      r: Math.round(r * 10) / 10,
    }
    if (!g.bouge && Math.hypot(next.x - b.x, next.y - b.y) + Math.abs(next.s - b.s) + Math.abs(next.r - b.r) > 2) g.bouge = true
    const all = kRef.current.slice()
    all[g.i] = next
    kRef.current = all
    setK(all)
  }

  const up = (e: PointerEvent) => {
    const g = geste.current
    if (!g || !g.ptrs.has(e.pointerId)) return
    g.ptrs.delete(e.pointerId)
    if (g.ptrs.size === 0 || g.mode === 'poignee') {
      geste.current = null
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('pointerdown', down2, true)
      end(g.bouge)
      return
    }
    rebase(g)
  }

  // un deuxième doigt posé n'importe où pendant qu'on tient un sticker : on pince
  const down2 = (e: PointerEvent) => {
    const g = geste.current
    if (!g || g.mode === 'poignee' || g.ptrs.has(e.pointerId) || g.ptrs.size >= 2) return
    e.preventDefault()
    e.stopPropagation()
    g.ptrs.set(e.pointerId, [e.clientX, e.clientY])
    rebase(g)
  }

  useEffect(
    () => () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('pointerdown', down2, true)
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  )

  const start = (i: number, e: React.PointerEvent, poignee = false) => {
    e.stopPropagation()
    e.preventDefault()
    if (disabled || geste.current) return
    begin()
    // le sticker touché passe devant
    let all = kRef.current
    let j = i
    if (i !== all.length - 1) {
      all = [...all.slice(0, i), ...all.slice(i + 1), all[i]]
      j = all.length - 1
      kRef.current = all
      setK(all)
    }
    if (sel !== j) select()
    setSel(j)
    const g: Geste = { i: j, ptrs: new Map([[e.pointerId, [e.clientX, e.clientY]]]), base: all[j], mode: poignee ? 'poignee' : 'un', ref: { x: 0, y: 0, d: 1, a: 0, cx: 0, cy: 0 }, bouge: i !== j }
    geste.current = g
    rebase(g)
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('pointerdown', down2, true)
  }

  return (
    <div ref={box} className="pointer-events-none absolute inset-0">
      {k.map((st, i) => {
        const cle = cleSticker(st)
        const url = stickerImgUrl(cle)
        if (!url) {
          stickerSrc(cle, () => bump((n) => n + 1))
          return null
        }
        const on = sel === i
        return (
          <div
            key={`${i}-${cle}`}
            className="pointer-events-auto absolute touch-none select-none"
            style={{ left: `${(st.x / W) * 100}%`, top: `${(st.y / H) * 100}%`, width: `${(st.s / W) * 100}%`, transform: `translate(-50%, -50%) rotate(${st.r}deg)` }}
            onPointerDown={(e) => start(i, e)}
            role="img"
            aria-label={`Sticker ${nomDe(st)}`}
          >
            <img src={url} alt="" draggable={false} className="pointer-events-none block w-full" style={{ filter: 'drop-shadow(0 1.5px 3px rgba(29,26,43,0.24))' }} />
            {on && (
              <>
                <span className="pointer-events-none absolute -inset-1.5 rounded-[12px] border-2 border-dashed border-white shadow-[0_0_0_1px_rgba(29,26,43,0.25)]" />
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  disabled={disabled}
                  onClick={(e) => {
                    e.stopPropagation()
                    tap()
                    begin()
                    setK(kRef.current.filter((_, j) => j !== i))
                    setSel(null)
                    end(true)
                  }}
                  className="absolute -left-4 -top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white text-rouge shadow-[0_2px_8px_rgba(29,26,43,0.3)]"
                  style={{ transform: `rotate(${-st.r}deg)` }}
                  aria-label="Enlever ce sticker"
                >
                  <X size={16} strokeWidth={2.8} />
                </button>
                <span
                  onPointerDown={(e) => start(i, e, true)}
                  className="absolute -bottom-4 -right-4 flex h-8 w-8 items-center justify-center rounded-full bg-teinte text-white shadow-[0_2px_8px_rgba(29,26,43,0.3)]"
                  role="button"
                  aria-label="Agrandir ou tourner le sticker"
                >
                  <RotateCw size={15} strokeWidth={2.8} />
                </span>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Un sticker seul, en image (les petits mots sont dessinés par le téléphone : on attend qu'ils soient prêts). */
export function StickerImg({ cle, className, style }: { cle: string; className?: string; style?: React.CSSProperties }) {
  const [, bump] = useState(0)
  const url = stickerImgUrl(cle)
  useEffect(() => {
    if (!url) stickerSrc(cle, () => bump((n) => n + 1))
  }, [cle, url])
  const nom = cle.startsWith('perso:') ? cle.split(':').slice(2).join(':') : nomSticker(cle)
  return url ? <img src={url} alt={nom} draggable={false} className={className} style={style} /> : <span className={className} style={{ ...style, aspectRatio: '1' }} />
}

// ═════════════════════════ La planche de stickers ═════════════════════════

export function StickerTray({ onPick, onClose, start, hauteurGrille = 200, sansTitre = false }: { onPick: (key: string, t?: string, c?: number) => void; onClose: () => void; start?: string; /** la hauteur des stickers (ils défilent dedans) : plus petite là où tout doit tenir dans l'écran */ hauteurGrille?: number | string; /** sans « Stickers ✕ » : là où le bouton « Stickers » qui l'a ouvert le referme (le défi photo) */ sansTitre?: boolean }) {
  const [cat, setCat] = useState(start ?? CATS[0].key)
  const [, bump] = useState(0)
  const piles = useRef<HTMLDivElement>(null)
  const [plus, setPlus] = useState(true)
  const voirPlus = () => {
    const r = piles.current
    if (r) setPlus(r.scrollWidth - r.scrollLeft - r.clientWidth > 6)
  }
  useEffect(() => {
    // la pile choisie au départ (« fete ») se montre
    const r = piles.current
    const b = r?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (r && b && b.offsetLeft + b.offsetWidth > r.clientWidth - 48) r.scrollLeft = b.offsetLeft - 8
    voirPlus()
  }, [])
  const items = CATS.find((c) => c.key === cat)?.items ?? []
  const mots = cat === 'mots'
  // le mot qu'on écrit soi-même, et sa couleur
  const [mot, setMot] = useState('')
  const [couleur, setCouleur] = useState(0)
  const apercu = mot.trim() ? stickerImgUrl(cleSticker({ i: PERSO, t: mot.trim(), c: couleur })) : null
  if (mot.trim() && !apercu) stickerSrc(cleSticker({ i: PERSO, t: mot.trim(), c: couleur }), () => bump((n) => n + 1))
  const coller = () => {
    if (!mot.trim()) return
    tap()
    onPick(PERSO, mot.trim(), couleur)
    setMot('')
  }
  return (
    <div className={`anim-fondu rounded-groupe bg-carte p-2.5 shadow-carte ${sansTitre ? 'mt-1.5' : 'mt-3'}`}>
      {/* en haut : le titre et « Fermer » en rond avec une croix (Elisa, 21 novembre) */}
      <div className={`mb-2 flex items-center justify-between pl-1.5 ${sansTitre ? 'hidden' : ''}`}>
        <p className="text-sous font-bold text-encre">Stickers</p>
        <button onClick={() => (tap(), onClose())} aria-label="Fermer les stickers" className="presse flex h-8 w-8 items-center justify-center rounded-full bg-doux text-encre/70">
          <X size={15} strokeWidth={2.8} />
        </button>
      </div>
      {/* les piles : une flèche qui fait signe tant qu'il y en a d'autres à droite (elle les fait défiler) */}
      <div className="relative">
        <div ref={piles} onScroll={voirPlus} className="no-bar relative -ml-1 flex gap-1.5 overflow-x-auto px-1 py-0.5 pr-12">
          {CATS.map((c) => (
            <button
              key={c.key}
              onClick={() => {
                select()
                setCat(c.key)
              }}
              aria-pressed={cat === c.key}
              className={`presse choix-pop h-9 shrink-0 rounded-full px-3.5 text-note font-semibold transition-colors ${cat === c.key ? 'bg-teinte text-white' : 'bg-doux text-encre'}`}
            >
              {c.label}
            </button>
          ))}
        </div>
        {plus && (
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pl-8" style={{ background: 'linear-gradient(to right, rgba(255,255,255,0), #fff 45%)' }}>
            <button onClick={() => (tap(), piles.current?.scrollBy({ left: 160, behavior: 'smooth' }))} aria-label="Voir les autres piles de stickers" className="presse pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce">
              <ChevronRight size={17} strokeWidth={2.8} className="fleche-signe" />
            </button>
          </div>
        )}
      </div>
      {mots && (
        <div className="mt-2 rounded-[16px] bg-fond p-2">
          <div className="flex items-center gap-2">
            <input
              className="champ h-10! min-w-0 flex-1 rounded-full! bg-carte! px-3.5! text-appel!"
              placeholder="Écris ton mot…"
              maxLength={MAX_MOT}
              value={mot}
              onChange={(e) => setMot(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && coller()}
              enterKeyHint="done"
              aria-label="Ton mot"
            />
            <button
              onClick={coller}
              disabled={!mot.trim()}
              className="presse flex h-10 shrink-0 items-center gap-1 rounded-full bg-teinte px-3.5 text-sous font-semibold text-white disabled:opacity-40"
            >
              <Check size={16} strokeWidth={2.8} /> Coller
            </button>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            {COULEURS_MOT.map(([c, d], i) => (
              <button
                key={i}
                onClick={() => {
                  select()
                  setCouleur(i)
                }}
                aria-label={`Couleur du mot ${i + 1}`}
                aria-pressed={couleur === i}
                className="flex h-8 w-8 items-center justify-center rounded-full"
                style={{ boxShadow: couleur === i ? `0 0 0 2px #FFFFFF, 0 0 0 4px ${d}` : undefined }}
              >
                <span className="h-6 w-6 rounded-full" style={{ background: `linear-gradient(180deg, ${c}, ${d})` }} />
              </button>
            ))}
          </div>
          {apercu && (
            <div className="mt-2 flex h-16 items-center justify-center">
              <img src={apercu} alt="" className="max-h-full max-w-full object-contain" />
            </div>
          )}
        </div>
      )}
      {/* (une pile, un bloc : la nouvelle arrive en fondu, du haut, au lieu de remplacer chaque sticker d'un coup) */}
      <div key={cat} className={`no-bar mt-2 grid ${mots ? 'grid-cols-3' : 'grid-cols-5'} gap-1.5 overflow-y-auto`} style={{ maxHeight: hauteurGrille }}>
        {items.map((key) => {
          const url = stickerImgUrl(key)
          if (!url) stickerSrc(key, () => bump((n) => n + 1))
          return (
            <button
              key={key}
              onClick={() => {
                tap()
                onPick(key)
              }}
              className={`presse flex items-center justify-center rounded-[14px] bg-fond p-1 ${mots ? 'h-14' : 'aspect-square'}`}
              aria-label={`Coller ${nomSticker(key)}`}
            >
              {url ? <img src={url} alt="" draggable={false} className="max-h-full max-w-full object-contain" style={{ filter: 'drop-shadow(0 1px 2px rgba(29,26,43,0.2))' }} /> : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Un nouveau sticker, posé vers le milieu, un peu de travers comme collé à la main. */
export function nouveauSticker(key: string, W: number, H: number, deja: number, t?: string, c?: number): Sticker {
  const j = deja % 5
  return {
    i: key,
    x: Math.round(W / 2 + [0, -0.18, 0.18, -0.1, 0.1][j] * W),
    y: Math.round(H / 2 + [0, -0.1, 0.1, 0.16, -0.16][j] * H),
    s: Math.round(largeurDepart(key, t) * (W / 1000)),
    r: Math.round((Math.random() * 20 - 10) * 10) / 10,
    ...(key === PERSO ? { t, c: c ?? 0 } : {}),
  }
}

// ═════════════════════════ Les filtres photo ═════════════════════════

// Révéler le choix actif en restant dans le carrousel (sans déplacer la feuille).
function useVignetteVisible(choix: string, editeur: boolean) {
  const rang = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = rang.current
    const bouton = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!editeur || !el || !bouton) return
    const a = el.getBoundingClientRect()
    const b = bouton.getBoundingClientRect()
    const marge = 12
    const delta = b.left < a.left + marge ? b.left - a.left - marge
      : b.right > a.right - marge ? b.right - a.right + marge : 0
    if (delta) el.scrollBy({ left: delta, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [choix, editeur])
  return rang
}

export function FilterRow({ f, setF, vignettes, busy, editeur = false }: { f: FiltreKey; setF: (f: FiltreKey) => void; vignettes: Record<FiltreKey, string> | null; busy?: boolean; editeur?: boolean }) {
  const rang = useVignetteVisible(f, editeur)
  return (
    // la même hauteur que la rangée des cadres (84 px, 92 dans le défi photo) : passer de Filtres à Cadres ne fait plus bouger la feuille
    // (Elisa, 27 novembre : « ça bouge quand on passe de filtres à cadres »)
    <div ref={rang} className={`no-bar -mx-5 flex items-center gap-2.5 overflow-x-auto px-5 ${editeur ? "defi-photo-vignettes h-[92px] snap-x snap-proximity py-2" : "h-[84px] py-1"}`} aria-busy={busy}>
      {FILTRES.map((x) => {
        const on = f === x.key
        return (
          <button
            key={x.key}
            onClick={() => {
              select()
              setF(x.key)
            }}
            disabled={busy}
            aria-pressed={on}
            className="vignette-choix flex shrink-0 snap-start flex-col items-center gap-1"
          >
            {/* le filtre choisi : son liseré violet arrive en douceur et la vignette se soulève un peu */}
            <span className={`vignette-image block h-12 w-12 overflow-hidden rounded-[14px] bg-remplissage transition-shadow duration-200 ${on ? 'ring-[2.5px] ring-teinte ring-offset-2 ring-offset-fond' : 'ring-1 ring-black/5'}`}>
              {vignettes ? <img src={vignettes[x.key]} alt="" className="h-full w-full object-cover" /> : null}
            </span>
            <span className={`text-legende ${on ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>{x.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Les mêmes filtres, tous visibles, en grille (la page de dessin). */
export function GrilleFiltres({ f, setF, vignettes, busy }: { f: FiltreKey; setF: (f: FiltreKey) => void; vignettes: Record<FiltreKey, string> | null; busy?: boolean }) {
  return (
    <div className="mt-1.5 grid grid-cols-3 gap-x-2 gap-y-2.5 p-[3px]" aria-busy={busy}>
      {FILTRES.map((x) => {
        const on = f === x.key
        return (
          <button key={x.key} type="button" onClick={() => { select(); setF(x.key) }} disabled={busy} aria-pressed={on} className="presse flex flex-col items-center gap-1">
            <span className={`block aspect-[2/1] w-full overflow-hidden rounded-[14px] bg-remplissage transition-shadow duration-200 ${on ? 'ring-[2.5px] ring-teinte' : 'ring-1 ring-black/5'}`}>
              {vignettes ? <img src={vignettes[x.key]} alt="" className="h-full w-full object-cover" /> : null}
            </span>
            <span className={`text-legende ${on ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>{x.label}</span>
          </button>
        )
      })}
    </div>
  )
}

// ═════════════════════════ Les cadres sur une photo ═════════════════════════

/** Le cadre dessiné par-dessus l'aperçu d'une photo (W × H unités, 1000 de large). */
export function CadreCanvas({ fr, W, H }: { fr?: string; W: number; H: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [n, bump] = useState(0)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const draw = () => {
      const r = c.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 3)
      c.width = Math.max(1, Math.round(r.width * dpr))
      c.height = Math.max(1, Math.round(r.height * dpr))
      const ctx = c.getContext('2d')!
      ctx.setTransform(c.width / W, 0, 0, c.width / W, 0, 0)
      ctx.clearRect(0, 0, W, H)
      peindreCadre(ctx, fr, W, H, () => bump((x) => x + 1))
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(c)
    return () => ro.disconnect()
  }, [fr, W, H, n])
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" />
}

export function CadreRow({ fr, setFr, vignettes, busy, editeur = false }: { fr?: string; setFr: (k?: string) => void; vignettes: Record<string, string> | null; busy?: boolean; editeur?: boolean }) {
  const rang = useVignetteVisible(fr ?? 'aucun', editeur)
  return (
    <div ref={rang} className={`no-bar -mx-5 flex items-center gap-2.5 overflow-x-auto px-5 ${editeur ? "defi-photo-vignettes h-[92px] snap-x snap-proximity py-2" : "h-[84px] py-1"}`}>
      {CADRES.map((x) => {
        const on = (fr ?? 'aucun') === x.key
        return (
          <button
            key={x.key}
            onClick={() => {
              select()
              setFr(x.key === 'aucun' ? undefined : x.key)
            }}
            disabled={busy}
            aria-pressed={on}
            className={`vignette-choix flex shrink-0 snap-start flex-col items-center gap-1 ${editeur ? "w-max min-w-14 px-1" : "w-14"}`}
          >
            <span className={`vignette-image block h-14 w-12 overflow-hidden rounded-[10px] bg-remplissage transition-shadow duration-200 ${on ? 'ring-[2.5px] ring-teinte ring-offset-2 ring-offset-fond' : 'ring-1 ring-black/5'}`}>
              {vignettes ? <img src={vignettes[x.key]} alt="" className="h-full w-full object-cover" /> : null}
            </span>
            <span className={`text-center text-legende ${editeur ? "whitespace-nowrap" : "w-full truncate"} ${on ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>{x.label}</span>
          </button>
        )
      })}
    </div>
  )
}
