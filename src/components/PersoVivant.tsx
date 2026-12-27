import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { aLEcran, animable, arreterPistes, jouerPistes, montrer, suivant } from '../lib/animer'
import { VISAGE_PROCHE } from '../lib/data'
import { gesteDe, gestesDe, type NomGeste, type Partie } from '../lib/gestesPersos'
import { figurineHD, habiller, habillePret } from '../lib/habille'
import { encodeLook, type Look } from '../lib/look'
import { marionnetteDe, marionnettePrete, type Marionnette } from '../lib/marionnettes'
import type { NomMembre } from '../lib/membres'
import { persoOf } from '../lib/persos'
import { AuPoignet, Cadre, Character, parDessus, SurLaTete, useChargees } from './Character'
import { Morceau, useLargeur } from './morceau'

// Un personnage qui bouge pour de vrai (Elisa, 25 déc. 2026 : « faire bouger les animaux, les personnages »). Avant, sa
// figurine était une image d'un bloc : elle glissait, se penchait, rebondissait. C'est maintenant une marionnette de
// feutrine (lib/marionnettes.ts) : il lève la main, marche, danse, saute, prend dans ses bras, cligne des yeux — habillé
// comme il l'est vraiment. Tant qu'elle n'est pas prête, ou si l'iPhone demande moins d'animations, la figurine fixe reste.
//
// Tout passe par des transformations jouées par le téléphone lui-même (Web Animations) : rien n'est redessiné à chaque
// image, l'appli reste fluide et la batterie tranquille. Personne ne bouge hors de l'écran ni quand l'appli est cachée.

/** La marionnette de ce look ; pendant qu'une nouvelle tenue se prépare, celle d'avant. null : pas encore prête.
 *  `patience` : attendre que le look ne change plus depuis tant de millisecondes (on est en train de le composer). */
function useMarionnette(look: Look, echelle: number, patience: number): { cle: string; m: Marionnette; look: Look } | null {
  const cle = encodeLook(look)
  const [etat, setEtat] = useState<{ cle: string; m: Marionnette; look: Look } | null>(() => {
    const m = animable() ? marionnettePrete(look, echelle) : undefined
    return m ? { cle, m, look } : null
  })
  useEffect(() => {
    if (etat?.cle === cle || !animable()) return
    let live = true
    const t = window.setTimeout(() => {
      marionnetteDe(look, echelle)
        .then((m) => live && setEtat({ cle, m, look }))
        .catch(() => {
          /* la figurine fixe reste */
        })
    }, marionnettePrete(look, echelle) ? 0 : patience)
    return () => {
      live = false
      window.clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle, echelle])
  return etat
}

const sens = (p: Partie): 1 | -1 => (p === 'brasD' || p === 'jambeD' ? -1 : 1)

/** Deux grands gestes à la fois au plus au jardin, trois sur l'accueil : une maison qui vit, pas une cour de récréation. */
let enScene = 0

export type Ordre = { geste: NomGeste; cote?: 1 | -1; /** change à chaque nouvel ordre */ n: string | number; attente?: number }

type Props = {
  look: Look
  /** son humeur du jour : elle choisit ses gestes */
  mood?: string | null
  bust?: boolean
  extras?: boolean
  blush?: boolean
  className?: string
  style?: CSSProperties
  /** il fait ses petits gestes tout seul */
  vit?: boolean
  /** sur l'accueil : moins de repos entre deux gestes, et de vrais pas (Elisa, 26 déc. : « trop statiques ») */
  vif?: boolean
  /** seulement ceux-là (à la fenêtre, on ne voit pas ses jambes) */
  gestes?: NomGeste[]
  /** quand il commence (ms) */
  debut?: number
  /** son tout premier geste (il danse dans la tenue qu'on vient de lui mettre) ; ensuite, au hasard */
  premier?: NomGeste
  nuit?: boolean
  /** un geste demandé : on l'a touché, il fait un câlin… */
  ordre?: Ordre | null
  /** il marche (il va voir quelqu'un) */
  marche?: boolean
  /** il peut faire quelques pas de côté dans le jardin, avec son ombre */
  promenade?: boolean | /** jusqu'où, en pixels : pas devant son voisin */ number
  /** son ombre au sol */
  ombre?: ReactNode
  /** la taille de sa planche : 0.5 dans le jardin, 1 quand il est en grand */
  echelle?: number
  /** ce qu'on montre tant que la marionnette n'est pas prête (sinon : la figurine fixe) */
  repli?: ReactNode
  /** il se regarde dans la glace (la cabine, « Mon personnage ») : sa nouvelle tenue se voit tout de suite, fixe, et il
   *  bouge dès qu'on s'arrête d'en changer */
  essayage?: boolean
  /** la figurine fixe est prête à l'écran */
  onPret?: () => void
}

export function PersoVivant(props: Props) {
  // (data-sans-place : la marionnette prend la place de la figurine fixe sans un mouvement, au lieu de l'entrée et de la
  // sortie de lib/apparitions.ts, qui montrait les deux un instant)
  return props.essayage ? <DevantLaGlace {...props} /> : <span data-sans-place="" className="contents"><DansLaMaison {...props} /></span>
}

function DansLaMaison(props: Props) {
  const { look, mood = null, bust = false, extras, blush, className, repli, echelle = 0.5, onPret } = props
  const pret = useMarionnette(look, echelle, 0)
  // le chapeau, les boucles d'oreilles : montrés tout de suite avec lui, pas après coup
  const la = useChargees(pret ? parDessus(persoOf(pret.look), pret.look).images : [])
  if (!pret || !la) return <>{repli ?? <Character look={look} mood={mood} bust={bust} extras={extras} blush={blush} className={className} onPret={onPret} />}</>
  return <Vivant {...props} look={pret.look} m={pret.m} />
}

/** Il essaie des habits : la figurine fixe est toujours là, dessous, qui prépare la suivante. On touche un pull : il se remet
 *  droit dans l'ancien, la figurine fixe prend sa place dès qu'elle porte le nouveau (d'un seul coup, comme avant), et il se
 *  remet à bouger quand on s'arrête d'en changer. */
function DevantLaGlace(props: Props) {
  const { look, mood = null, bust = false, extras, blush, className, echelle = 1, onPret } = props
  const cle = encodeLook(look)
  const pret = useMarionnette(look, echelle, 420)
  const la = useChargees(pret ? parDessus(persoOf(pret.look), pret.look).images : [])
  const [habille, setHabille] = useState('')
  useEffect(() => {
    let live = true
    const fini = () => live && setHabille(cle)
    habiller(look).then(fini, fini)
    return () => {
      live = false
    }
  }, [cle]) // eslint-disable-line react-hooks/exhaustive-deps
  const vivant = !!pret && la && (pret.cle === cle || habille !== cle)
  return (
    <span data-sans-place="" className="relative block w-full">
      <span aria-hidden={vivant || undefined} className={vivant ? 'invisible absolute inset-x-0 bottom-0 block' : 'block'}>
        <Character look={look} mood={mood} bust={bust} extras={extras} blush={blush} className={className} onPret={onPret} />
      </span>
      {vivant && <Vivant {...props} look={pret.look} m={pret.m} calme={pret.cle !== cle} />}
    </span>
  )
}

function Vivant({ look, m, mood: humeur = null, bust = false, extras = false, blush = false, className = '', style, vit = false, vif = false, gestes, debut = 1200, premier, nuit = false, ordre, marche = false, promenade = false, ombre, calme = false }: Props & { m: Marionnette; /** il se remet droit, et ne bouge plus */ calme?: boolean }) {
  const p = persoOf(look)
  const mood = humeur ? VISAGE_PROCHE[humeur] ?? humeur : humeur
  const boite = useRef<HTMLSpanElement>(null)
  const largeur = useLargeur(boite)
  // son tempo à lui, tiré une fois au montage (Elisa, 27 déc. : « les personnages font les gestes tous en même temps ») :
  // premier geste étalé, repos personnel, réessai étalé, respiration à son rythme et à sa phase. Stable pour cette
  // instance, donc deux proches avec le même modèle ne se recalent plus.
  const tempo = useRef<{ premier: number; repos: number; reessai: number; souffle: number; phase: number } | null>(null)
  if (!tempo.current) {
    const souffle = 3 + Math.random() * 1.4
    tempo.current = {
      premier: 800 + Math.random() * 5200,
      repos: 2500 + Math.random() * 3500,
      reessai: 700 + Math.random() * 2500,
      souffle,
      phase: -Math.random() * souffle,
    }
  }

  // ───── les membres
  const promener = useRef<HTMLSpanElement>(null)
  const tout = useRef<HTMLSpanElement>(null), tronc = useRef<HTMLSpanElement>(null), tete = useRef<HTMLSpanElement>(null), fond = useRef<HTMLSpanElement>(null)
  const brasG = useRef<HTMLSpanElement>(null), brasD = useRef<HTMLSpanElement>(null), jambeG = useRef<HTMLSpanElement>(null), jambeD = useRef<HTMLSpanElement>(null)
  const echarpe = useRef<HTMLSpanElement>(null)
  const ombreRef = useRef<HTMLSpanElement>(null)
  const dort = useRef<HTMLCanvasElement>(null), rit = useRef<HTMLCanvasElement>(null)
  const membres = useCallback(
    (): Record<Partie, (HTMLElement | null)[]> => ({
      tout: [tout.current], tronc: [tronc.current], tete: [tete.current, fond.current], brasG: [brasG.current], brasD: [brasD.current], jambeG: [jambeG.current], jambeD: [jambeD.current], ombre: [ombreRef.current],
    }),
    [],
  )
  /** jusqu'à quand un geste est en cours ; la marche dure tant qu'on ne l'arrête pas */
  const occupe = useRef(0)
  const minuteurs = useRef<number[]>([])
  /** les bras qui passent devant la tête, puis qui reviennent */
  const devant = useRef<number[]>([])
  useEffect(() => () => devant.current.forEach((x) => window.clearTimeout(x)), [])

  const jouer = useCallback((nom: NomGeste, cote: 1 | -1 = 1, combien?: number) => {
    const mv = gesteDe(nom, cote)
    const fois = mv.boucle ? combien ?? Infinity : 1
    jouerPistes(membres(), mv.pistes, mv.duree, sens, fois)
    // les bras levés passent devant la tête, le temps du geste
    // (deux simples changements de calque, au départ et à la fin : en animation, le téléphone refaisait l'ordre de toute la
    // scène à chaque image, presque tout le temps : Elisa, 27 déc., « au ralenti »)
    devant.current.forEach((x) => window.clearTimeout(x))
    const calque = (z: string) => { for (const el of [brasG.current, brasD.current]) if (el) el.style.zIndex = z }
    calque('3')
    devant.current = mv.devant ? [window.setTimeout(() => calque('7'), mv.duree * 0.1), window.setTimeout(() => calque('3'), mv.duree * 0.9)] : []
    // … mais ils sortent toujours de dessous l'écharpe
    echarpe.current?.getAnimations().forEach((a) => a.cancel())
    if (mv.devant) echarpe.current?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.1 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { opacity: 0, offset: 0.9 }, { opacity: 0 }], { duration: mv.duree })
    for (const [oeil, r] of [['dort', dort], ['rit', rit]] as const) montrer(r.current, (mv.yeux ?? []).filter((y) => y[2] === oeil).map(([a, b]) => [a, b]), mv.duree)
    const duree = mv.duree * fois
    occupe.current = performance.now() + duree
    return duree
  }, [membres])
  const arreter = useCallback(() => {
    arreterPistes(membres())
    occupe.current = 0
  }, [membres])
  const visible = useCallback(() => aLEcran(boite.current), [])

  // ───── on lui demande un geste
  useEffect(() => {
    if (!ordre) return
    const t = window.setTimeout(() => jouer(ordre.geste, ordre.cote ?? 1), ordre.attente ?? 0)
    return () => window.clearTimeout(t)
  }, [ordre?.n]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!marche) return
    jouer('marche')
    return arreter
  }, [marche, jouer, arreter])
  useEffect(() => {
    if (calme) arreter()
  }, [calme, arreter])

  // ───── il cligne des yeux
  useEffect(() => {
    let t = 0
    const suite = () => {
      t = window.setTimeout(() => {
        const el = dort.current
        if (el && performance.now() > occupe.current && visible()) {
          el.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 130 })
          // parfois deux fois de suite
          if (Math.random() < 0.22) minuteurs.current.push(window.setTimeout(() => dort.current?.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 120 }), 260))
        }
        suite()
      }, 2200 + Math.random() * 3600)
    }
    suite()
    return () => {
      window.clearTimeout(t)
      minuteurs.current.forEach((x) => window.clearTimeout(x))
      minuteurs.current = []
    }
  }, [visible])

  // ───── il vit : un geste de temps en temps, ou quelques pas
  const age = look.a
  const listeCle = (gestes ?? gestesDe(humeur, age, nuit)).join()
  const libre = vit && !marche && !calme
  const x = useRef(0)
  useEffect(() => {
    if (!libre) return
    const liste = listeCle.split(',') as NomGeste[]
    let dernier: NomGeste | null = null
    let t = 0
    let tenu = false
    const relacher = () => {
      if (tenu) enScene--
      tenu = false
    }
    const pas = () => {
      const el = promener.current
      if (!el) return 0
      // quatre à huit pas, jusqu'à l'autre côté de sa place
      const loin = typeof promenade === 'number' ? promenade * (0.6 + Math.random() * 0.4) : vif ? 8 + Math.random() * 7 : 4 + Math.random() * 5
      const vers = (x.current > 0 ? -1 : 1) * loin
      const n = Math.max(2, Math.round(Math.abs(vers - x.current) / 5.5))
      const duree = jouer('marche', 1, n)
      const a = el.animate([{ transform: `translateX(${x.current}px)` }, { transform: `translateX(${vers}px)` }], { duration: duree, easing: 'linear', fill: 'forwards', id: 'promenade' })
      x.current = vers
      a.onfinish = () => {
        el.style.transform = `translateX(${vers}px)`
        a.cancel()
        arreter()
      }
      return duree
    }
    const suite = (attente: number) => {
      t = window.setTimeout(() => {
        relacher()
        if (!visible() || performance.now() < occupe.current || (!premier && enScene >= (vif ? 3 : 2))) return suite(tempo.current!.reessai * (0.7 + Math.random() * 0.6))
        enScene++
        tenu = true
        let duree: number
        if (promenade && Math.random() < 0.34) duree = pas()
        else {
          const g = !dernier && premier ? premier : suivant(liste, dernier, Math.random())
          dernier = g
          duree = jouer(g, Math.random() < 0.5 ? 1 : -1)
        }
        // un peu de calme entre deux gestes
        t = window.setTimeout(() => {
          relacher()
          suite(vif ? tempo.current!.repos * (0.75 + Math.random() * 0.7) : tempo.current!.repos * (1.4 + Math.random()))
        }, duree)
      }, attente)
    }
    suite(premier ? debut : vif ? tempo.current!.premier : debut + tempo.current!.premier * 0.5)
    return () => {
      window.clearTimeout(t)
      relacher()
    }
  }, [libre, vif, listeCle, promenade, debut, premier, jouer, arreter, visible])
  // il part se promener : en marchant, il rattrape ses petits pas de côté (sinon il arrivait décalé, sur celui qu'il allait voir)
  useEffect(() => {
    const el = promener.current
    if (!marche || !el || !x.current) return
    const ou = new DOMMatrixReadOnly(getComputedStyle(el).transform).m41
    el.getAnimations().forEach((n) => n.id === 'promenade' && n.cancel())
    x.current = 0
    el.style.transform = ''
    el.animate([{ transform: `translateX(${ou}px)` }, { transform: 'none' }], { duration: 550, easing: 'linear', id: 'promenade' })
  }, [marche])

  // ───── à l'écran
  const src = habillePret(look) ?? figurineHD(p)
  const pivot = (nom: NomMembre): CSSProperties => {
    const q = m.pieces[nom]
    return { transformOrigin: q ? `${q.px * 100}% ${q.py * 100}%` : '50% 50%' }
  }
  const M = (nom: NomMembre, refer?: RefObject<HTMLCanvasElement>, cl?: string) => <Morceau planche={m.planche} piece={m.pieces[nom]} largeur={largeur} refer={refer} className={cl} />
  // chacun respire à son rythme et à sa phase (par instance, pas par modèle) ; triste ou fatigué, plus lentement
  const lent = !!mood && ['triste', 'fatigue', 'nostalgique', 'bof'].includes(mood)
  const souffle = tempo.current!.souffle * (lent ? 1.35 : 1)
  const calque = 'absolute inset-0 block'
  const corps = (
    <span ref={boite} className={calque} style={{ ['--mv' as string]: `${souffle}s`, ['--mvd' as string]: `${tempo.current!.phase * (lent ? 1.35 : 1)}s` }}>
      <span ref={tout} className={calque} style={{ transformOrigin: `${(m.pieces.buste?.px ?? 0.5) * 100}% 99%`, willChange: 'transform' }}>
        {/* (à sa fenêtre, on ne voit pas ses jambes) */}
        {!bust && <span ref={jambeG} className={calque} style={pivot('jambeG')}>{M('jambeG')}</span>}
        {!bust && <span ref={jambeD} className={calque} style={pivot('jambeD')}>{M('jambeD')}</span>}
        <span ref={tronc} className={calque} style={pivot('buste')}>
          <span className={`${calque} mv-souffle`} style={pivot('buste')}>
            <span ref={fond} className={calque} style={{ ...pivot('tete'), zIndex: 0 }}>
              <span className={`${calque} mv-tete`} style={pivot('tete')}>{M('fond')}</span>
            </span>
            <span className={calque} style={{ zIndex: 1 }}>
              {M('bassin')}
              {M('buste')}
            </span>
            <span ref={brasG} className={calque} style={{ ...pivot('brasG'), zIndex: 3 }}>
              <span className={`${calque} mv-bras`} style={pivot('brasG')}>
                {M('brasG')}
                <AuPoignet p={p} look={look} />
              </span>
            </span>
            <span ref={brasD} className={calque} style={{ ...pivot('brasD'), zIndex: 3 }}>
              <span className={`${calque} mv-bras mv-bras-d`} style={pivot('brasD')}>{M('brasD')}</span>
            </span>
            {m.pieces.echarpe && <span className={calque} style={{ zIndex: 4 }}>{M('echarpe')}</span>}
            {m.pieces.echarpeDevant && <span ref={echarpe} className={`${calque} opacity-0`} style={{ zIndex: 8 }}>{M('echarpeDevant')}</span>}
            <span ref={tete} className={calque} style={{ ...pivot('tete'), zIndex: 5 }}>
              <span className={`${calque} mv-tete`} style={pivot('tete')}>
                {M('tete')}
                {M('dort', dort, 'opacity-0')}
                {M('rit', rit, 'opacity-0')}
                <SurLaTete p={p} look={look} src={src} blush={blush} mood={mood} extras={extras} />
              </span>
            </span>
          </span>
        </span>
      </span>
    </span>
  )
  const cadre = <Cadre p={p} look={look} bust={bust} className={className} style={style}>{corps}</Cadre>
  if (!promenade && !ombre) return cadre
  return (
    <span ref={promener} className="relative block w-full" style={{ transform: x.current ? `translateX(${x.current}px)` : undefined }}>
      {ombre && <span ref={ombreRef} className="absolute inset-0 block" style={{ transformOrigin: '50% 98%' }}>{ombre}</span>}
      {cadre}
    </span>
  )
}
