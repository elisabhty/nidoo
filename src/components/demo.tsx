// Les explications en images (Elisa, 25 déc. : « des animations avec vraie image animée ») : les vrais écrans, pris sur
// l'appli et sur un iPhone, qui s'enchaînent ; un doigt montre où toucher, la caméra s'approche, et l'étape en cours s'allume
// dessous. Toucher une étape la montre ; toucher l'image met en pause. Animations réduites : rien ne bouge tout seul, chaque
// étape montre son image. (Pas de vidéo : iOS les bloque en économie d'énergie.)
import { ChevronUp, Pause, Play } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { tr } from '../langues/parole'
import { DEMOS, filmee, FRANCAISES, planDe, type NomDemo, type Plan, type Prises } from '../lib/demos'
import { usePrises } from '../lib/demosLangue'
import { select } from '../lib/haptic'
import { allerAuDebut } from '../lib/suivreDepli'
import { Repli } from './gestes'
import './demo.css'

const calme = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
/** Le temps d'un plan : la caméra arrive, le doigt se pose, on touche. */
const dureeDe = (p: Plan) => p.ms ?? (p.geste === 'appui' ? 3000 : p.doigt ? 2500 : 2300)
type Ici = { e: number; p: number; ph: 'arrive' | 'doigt' | 'touche' }

type Quoi = { nom: NomDemo; /** chez l'autre parent, tout est en vert */ vert?: boolean; /** on y est déjà : les premières étapes sont passées */ des?: number; /** les mots de ce cas-là (le nom du widget choisi) */ dits?: (string | undefined)[] }
/** Les écrans suivent la langue des réglages (lib/demosLangue.ts) ; une image qui n'arrive pas : ceux en français. */
export function Demo(x: Quoi) {
  const siennes = usePrises(), [secours, setSecours] = useState(false)
  if (!siennes) return <div className="demo" data-f={DEMOS[x.nom].format} aria-busy="true"><div className="demo-scene" style={{ ['--r' as string]: DEMOS[x.nom].ratio }} /></div>
  const prises = secours || !filmee(x.nom, siennes) ? FRANCAISES : siennes
  return <Film key={prises.base} {...x} prises={prises} onRate={() => prises !== FRANCAISES && setSecours(true)} />
}
function Film({ nom, vert, des = 0, dits, prises, onRate }: Quoi & { prises: Prises; onRate: () => void }) {
  const film = { ...DEMOS[nom], ratio: prises.brut[nom].ratio }, fixe = useMemo(calme, [])
  // chaque étape dure au moins le temps de lire sa phrase
  const mots = dits?.join('|')
  const etapes = useMemo(() => film.etapes.map((x, i) => ({ ...x, dit: dits?.[i] ?? x.dit })).slice(des).map((x) => {
    const plans = x.plans.map((id) => planDe(nom, id, prises)), t = plans.map(dureeDe), manque = 1500 + 42 * tr(x.dit).length - t.reduce((a, b) => a + b, 0)
    if (manque > 0) t[0] += manque
    return { dit: x.dit, plans, t, total: t.reduce((a, b) => a + b, 0) }
  }), [prises, nom, des, mots]) // eslint-disable-line react-hooks/exhaustive-deps
  const images = useMemo(() => [...new Set(etapes.flatMap((x) => x.plans.map((p) => p.img)))], [etapes])
  const dernier = (e: number): Ici => ({ e, p: etapes[e].plans.length - 1, ph: 'doigt' })
  const [ici, setIci] = useState<Ici>(() => (fixe ? dernier(0) : { e: 0, p: 0, ph: 'arrive' }))
  const [pause, setPause] = useState(fixe)
  const t = useRef(0), etape = useRef(0), pretes = useRef(new Set<string>()), scene = useRef<HTMLDivElement>(null), liste = useRef<HTMLOListElement>(null)
  const anneau = (e: number, part: number) => liste.current?.children[e]?.querySelector<HTMLElement>('.demo-num')?.style.setProperty('--part', String(part))

  useEffect(() => {
    if (pause || fixe) return
    let avant = 0, image = 0, vue = true
    const oeil = 'IntersectionObserver' in window && scene.current ? new IntersectionObserver((l) => { vue = l[l.length - 1].isIntersecting }, { threshold: 0.35 }) : null
    if (oeil && scene.current) oeil.observe(scene.current)
    const tour = (m: number) => {
      image = requestAnimationFrame(tour)
      const dt = Math.min(avant ? m - avant : 0, 250)
      avant = m
      if (!vue) return
      const e = etape.current, x = etapes[e]
      let p = 0, reste = t.current + dt
      while (p < x.plans.length - 1 && reste >= x.t[p]) reste -= x.t[p++]
      // (une image encore en route, sur la page du lien : on l'attend)
      if (!pretes.current.has(x.plans[p].img)) return
      t.current += dt
      if (t.current >= x.total) {
        anneau(e, 0)
        etape.current = (e + 1) % etapes.length
        t.current = 0
        return
      }
      anneau(e, t.current / x.total)
      const pl = x.plans[p], loin = x.t[p] - reste, ph = !pl.doigt || loin > (pl.geste === 'appui' ? 2300 : 1750) ? 'arrive' : loin > (pl.geste === 'appui' ? 1500 : pl.vers ? 1050 : 620) ? 'doigt' : 'touche'
      setIci((y) => (y.e === e && y.p === p && y.ph === ph ? y : { e, p, ph }))
    }
    image = requestAnimationFrame(tour)
    return () => { cancelAnimationFrame(image); oeil?.disconnect() }
  }, [pause, fixe, etapes])

  const aller = (e: number) => {
    select()
    anneau(etape.current, 0)
    etape.current = e; t.current = 0
    setIci(fixe ? dernier(e) : { e, p: 0, ph: 'arrive' })
    if (!fixe) setPause(false)
  }
  // un zoom à 0 : l'écran en entier, quelle que soit la place qu'on a
  const [entier, setEntier] = useState(0.45)
  useLayoutEffect(() => { const b = scene.current?.getBoundingClientRect(); if (b?.width) setEntier(Math.min(1, (b.height - 30) / ((b.width - 36) * film.ratio))) }, [film.ratio])
  const plan = etapes[ici.e].plans[ici.p], [cx, cy, z] = plan.vue ?? [0.5, 0.5, 1], zoom = z || entier
  // (sans doigt sur ce plan, il attend, caché, là où il était)
  const ou = plan.doigt && (ici.ph === 'touche' && plan.vers ? plan.vers : plan.doigt), garde = useRef<[number, number]>([0.5, 0.5])
  if (ou) garde.current = ou
  const rang = images.indexOf(plan.img), seul = etapes.length === 1
  return (
    <div className="demo" data-f={film.format} data-vert={vert || undefined} data-pause={pause || undefined}>
      <div className="relative">
        <div ref={scene} className="demo-scene" style={{ ['--r' as string]: film.ratio }} role="img" aria-label={`Démonstration. ${etapes[ici.e].dit}`} onClick={() => !fixe && (select(), setPause((v) => !v))}>
          <div className="demo-camera" style={{ ['--x' as string]: cx, ['--y' as string]: cy, ['--d' as string]: plan.doigt?.[1] ?? cy, ['--z' as string]: zoom } as CSSProperties}>
            {images.map((src, i) => <img key={src} src={src} alt="" draggable={false} decoding="async" data-la={i <= rang || undefined} onError={onRate} ref={(n) => { if (n?.complete) pretes.current.add(src) }} onLoad={() => pretes.current.add(src)} />)}
            <span className="demo-doigt" data-ph={plan.doigt ? ici.ph : 'arrive'} data-g={plan.geste ?? 'touche'} style={{ left: `${garde.current[0] * 100}%`, top: `${garde.current[1] * 100}%` }}><i /></span>
          </div>
        </div>
        {!fixe && !seul && <button type="button" onClick={() => (select(), setPause((v) => !v))} aria-label={pause ? 'Reprendre la démonstration' : 'Mettre la démonstration en pause'} className="demo-pause presse">{pause ? <Play size={16} strokeWidth={2.6} fill="currentColor" /> : <Pause size={16} strokeWidth={2.6} fill="currentColor" />}</button>}
      </div>
      {seul ? <p className="demo-seul">{etapes[0].dit}{!fixe && <button type="button" onClick={() => (select(), setPause((v) => !v))} aria-label={pause ? 'Reprendre la démonstration' : 'Mettre la démonstration en pause'} className="demo-pause demo-pause-ligne presse">{pause ? <Play size={14} strokeWidth={2.6} fill="currentColor" /> : <Pause size={14} strokeWidth={2.6} fill="currentColor" />}</button>}</p> : (
        <ol ref={liste} className="demo-pas">
          {etapes.map((x, i) => (
            <li key={x.dit}>
              <button type="button" onClick={() => aller(i)} aria-current={i === ici.e ? 'step' : undefined} className="presse">
                <span className="demo-num" aria-hidden="true"><svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="13.4" pathLength="1" /></svg>{i + 1}</span>
                <span className="min-w-0 flex-1">{x.dit}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

/** Une fois déplié, ce qu'on vient d'ouvrir vient se mettre en entier sous les yeux. */
export const enVue = (e: HTMLElement | null) => void window.setTimeout(() => e?.scrollIntoView({ behavior: calme() ? 'auto' : 'smooth', block: 'nearest' }), 460)

/** « Voir comment faire » : la démonstration se déplie là où on en a besoin, et se replie. */
export function VoirComment({ nom, vert, des, titre = 'Voir comment faire', className = '' }: { nom: NomDemo; vert?: boolean; des?: number; titre?: string; className?: string }) {
  const [ouvert, setOuvert] = useState(false), [tour, setTour] = useState(0)
  return (
    <div className={className}>
      <button type="button" data-au-debut="" aria-expanded={ouvert} onClick={(e) => { select(); setOuvert((v) => !v); if (!ouvert) { setTour((n) => n + 1); allerAuDebut(e.currentTarget) } }} className="demo-ouvre presse" data-vert={vert || undefined}>
        <span aria-hidden="true">{ouvert ? <ChevronUp size={16} strokeWidth={2.8} className="!ml-0" /> : <Play size={12} strokeWidth={2.6} fill="currentColor" />}</span>{ouvert ? 'Masquer la démonstration' : titre}
      </button>
      <Repli ferme={!ouvert}><div className="pt-3">{tour > 0 && <Demo key={tour} nom={nom} vert={vert} des={des} />}</div></Repli>
    </div>
  )
}
