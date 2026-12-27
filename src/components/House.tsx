import { UserRoundPlus } from 'lucide-react'
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { confettis } from '../lib/fete'
import { fanions } from '../lib/feteMaison'
import { success, tap } from '../lib/haptic'
import { jouer, sonCompagnon } from '../lib/sons'
import { ilDort } from '../lib/compagnonDates'
import { ANIMALS, CARE, moodOf, petStage } from '../lib/data'
import type { HouseCare, HouseType, Member, Pet } from '../lib/types'
import type { NomGeste } from '../lib/gestesPersos'
import { AGE_SCALE, lookOf, echelleTaille } from '../lib/look'
import { persoOf } from '../lib/persos'
import { Character } from './Character'
import { Marcheur } from './marcheur'
import { COIN, couloir, GAMELLE, JARDIN, SPOTS } from '../lib/placesMaison'
import { PersoVivant, type Ordre } from './PersoVivant'
import { Smiley } from './Smiley'
import { dayPhase, season as seasonOf, todayKey, type Season } from '../lib/util'
import { animalMood, careFor, CareIcon, HandIcon, hungerOf, NoteIcon, RainCloud } from './care'
import { PetFigure } from './pet'
import { pose } from './jeuCompagnon'
import { useVieLibre } from './vieLibre'
import { useSceneAuRepos } from '../lib/sceneAuRepos'
import { ouEst, sonMoment, useVieMaison, type VieMaison } from './vieMaison'
import { profondeur, voieLibre, type Acteur } from '../lib/vieMaison'

// La maison de la famille : un décor vivant qui suit l'heure, la maison en 3D
// et les décorations débloquées avec les étoiles. Tout réagit au toucher.

const SKY = {
  matin: 'linear-gradient(180deg, #FFD9C2 0%, #FBE3EC 45%, #EFE6FB 100%)',
  jour: 'linear-gradient(180deg, #CFE4FB 0%, #E6ECFC 50%, #F3ECFB 100%)',
  soir: 'linear-gradient(180deg, #F7B48E 0%, #EBB2C6 45%, #BFA6EC 100%)',
  // la nuit (Elisa, 30 nov. : « plus douce et féerique ») ; puis 18 déc. : « assez sombre, c'est pas une belle couleur » :
  // le violet du ciel de ses films, et un peu plus de nuit (Elisa, 18 déc. : « un peu plus noir, ça part trop violet ») :
  // un indigo profond, qui s'éclaircit en lavande à l'horizon
  nuit: 'linear-gradient(180deg, #2C1B70 0%, #35228A 38%, #4A33A6 70%, #7860C6 100%)',
} as const
type Phase = keyof typeof SKY

// Positions en % du décor (largeur de référence : celle du cadre).
// Les fenêtres du bas et la porte de chaque maison, mesurées sur l'image (carrée) : x au centre, rebord, largeur du carreau.
// box : largeur minimale du cadre dans le décor (en %), pour qu'on voie bien le visage ; frame : couleur du cadre.
// L'immeuble n'a personne sur le pas de la porte : sa porte est trop près des fenêtres.
const OPENINGS: Record<HouseType, { win: { x: number; sill: number; w: number }[]; door: { x: number; y: number } | null; box: number; frame: string }> = {
  maison: { win: [{ x: 0.261, sill: 0.8, w: 0.169 }, { x: 0.712, sill: 0.8, w: 0.169 }], door: { x: 0.487, y: 0.885 }, box: 10, frame: '#E9A882' },
  appartement: { win: [{ x: 0.399, sill: 0.585, w: 0.112 }, { x: 0.676, sill: 0.585, w: 0.1 }], door: null, box: 8.5, frame: '#9C86D9' },
  chalet: { win: [{ x: 0.667, sill: 0.744, w: 0.118 }], door: { x: 0.433, y: 0.856 }, box: 9.5, frame: '#C98F55' },
}
// le vide transparent sous chaque image (en % de sa hauteur), pour la poser bien au sol en vignette
const VIDE_BAS: Record<HouseType, number> = { maison: 6.1, appartement: 2.7, chalet: 9.4 }
const HOUSE: Record<HouseType, { w: number; bottom: number; smoke: [number, number] }> = {
  maison: { w: 47, bottom: 15, smoke: [62, 64] },
  appartement: { w: 33, bottom: 15, smoke: [44, 64] },
  chalet: { w: 49, bottom: 15, smoke: [36, 67] },
}
const ORDER = Object.keys(SPOTS)
// Décorations qui ont une vraie boucle animée (bande de sprites deco-<clé>-anim.webp).
const ANIM: Record<string, { frames: number; dur: number }> = {
  balancoire: { frames: 8, dur: 1.9 },
  fontaine: { frames: 6, dur: 0.8 },
}
// la lueur derrière la maison, la nuit : elle s'éteint avant le haut du décor (sinon son bord se voit sous l'en-tête)
const HALO = 'linear-gradient(transparent 15%, #000 48%)'
const cover: CSSProperties = { position: 'absolute', inset: 0 }
// Le décor est dessiné pour un cadre 16/11 ; plus large (widget moyen), tout se resserre en largeur.
const BASE = 16 / 11
const careId = (c: HouseCare) => `${c.item_key}|${c.day}`

/** La main, puis mon personnage, puis la main… : à qui le tour, gardé d'une ouverture à l'autre (une caresse par jour suffit). */
const TOUR_CARESSE = 'nidoo.caresse.main'
const aMoiDeVenir = () => {
  try {
    if (localStorage.getItem(TOUR_CARESSE) !== '1') return true
    localStorage.removeItem(TOUR_CARESSE)
  } catch {
    /* sans mémoire : la main */
  }
  return false
}
const dejaVenu = () => {
  try {
    localStorage.setItem(TOUR_CARESSE, '1')
  } catch {
    /* tant pis */
  }
}

/** Un proche dans le jardin, avec son humeur du jour (null : pas encore donnée). */
/** attention : il pense à moi (un petit mot, un dessin pas encore découverts) : un cœur bat au-dessus de sa tête. */
export type HousePerson = { m: Member; mood: string | null; label: string; me: boolean; attention?: boolean; /** il dort dans son autre maison : sa fenêtre reste allumée ici, avec cette maison-là dans une bulle */ loin?: string }

/** Un geste envoyé à un proche, joué pour de vrai dans le jardin : on va le voir et on le fait. */
export type HouseScene = { id: string; from: string; to: string; kind: string }
const SCENE_ART: Record<string, string> = { calin: 'geste-calin', bisou: 'geste-bisou', coeur: 'geste-coeur', courage: 'geste-courage', mot: 'geste-mot' }
// Chacun bouge selon son humeur.
const MOVES: Record<string, string> = {
  heureux: 'sautille 1.8s ease-in-out infinite',
  fete: 'sautille 0.9s ease-in-out infinite',
  motive: 'sautille 1.3s ease-in-out infinite',
  serein: 'respire 4.5s ease-in-out infinite',
  fatigue: 'oscille 4s ease-in-out infinite',
  nostalgique: 'oscille 6s ease-in-out infinite',
  stresse: 'oscille 0.9s ease-in-out infinite',
  triste: 'respire 5s ease-in-out infinite',
  chagrin: 'respire 5s ease-in-out infinite',
  malade: 'oscille 5s ease-in-out infinite',
  bof: 'respire 4s ease-in-out infinite',
  agace: 'oscille 1.2s ease-in-out infinite',
}

const LEAVES = ['#E8833A', '#D9572B', '#F2B33D', '#B5532A', '#E9A23B']
const PETALS = ['#F9C4D5', '#FDE6EE', '#F4A9C2', '#FFFFFF']

export default function House({
  type, items, className = '', phase = dayPhase(), bare = false, season = seasonOf(), photos = [], photoAccrochee, onPhoto, onAddPhoto, tombe = null, appel = false, people = [], onPerson, scene = null, onSceneEnd, ratio, cares, onCare, since, petted = true, onPet, pet = null, gold = false, fete = false, onInviter, ciels = false, enPause = false,
}: {
  type: HouseType
  items: string[]
  className?: string
  phase?: Phase
  bare?: boolean
  /** La maison suit les saisons : feuilles, neige, pétales, papillons. */
  season?: Season
  /** Les dernières photos partagées, accrochées au fil avec des pinces à linge. */
  photos?: (string | null)[]
  photoAccrochee?: string
  /** toucher une photo accrochée (pour la remplacer ou la décrocher) */
  onPhoto?: (i: number) => void
  /** toucher une place libre (un cadre vide « + », là où une photo a été décrochée) */
  onAddPhoto?: (i: number) => void
  /** la photo qu'on vient de décrocher : elle tombe du fil, sa pince reste (Elisa, 1ᵉʳ déc. : « je préfère des
   *  micro-interactions » à un message) */
  tombe?: { place: number; src: string } | null
  /** le cadre « + » fait coucou juste après : c'est là qu'on en accroche une autre */
  appel?: boolean
  /** La famille devant la maison, chacun avec son humeur. */
  people?: HousePerson[]
  onPerson?: (m: Member) => void
  /** Un câlin, un bisou… : celui qui l'envoie va voir l'autre dans le jardin. */
  scene?: HouseScene | null
  onSceneEnd?: () => void
  /** Largeur / hauteur du cadre (16/11 par défaut ; plus large pour un widget moyen). */
  ratio?: number
  /** Les soins du jour : qui a nourri le chat, arrosé les fleurs… */
  cares?: HouseCare[]
  /** Toucher un animal qui a faim ou une plante qui a soif s'en occupe. */
  onCare?: (key: string) => void
  /** Date d'arrivée de chaque décoration : un animal oublié devient triste, puis déprime. */
  since?: Record<string, string>
  /** Ai-je déjà eu mon étoile de caresse aujourd'hui ? (sinon, une petite main invite à caresser) */
  petted?: boolean
  /** Caresser un animal nourri ; renvoie les étoiles gagnées. */
  onPet?: (key: string) => Promise<number>
  /** Le compagnon de la famille (il grandit avec l'amour). */
  pet?: Pet | null
  /** La gamelle dorée du centre commercial, posée près de son coin. */
  gold?: boolean
  /** Un anniversaire aujourd'hui : des fanions sur le fil, des ballons de chaque côté, des confettis (Elisa, 4 déc.). */
  fete?: boolean
  /** Seul dans la maison : une place en pointillés au jardin, « Inviter » (maquette d'Elisa, 15 déc.). */
  onInviter?: () => void
  /** Le ciel passe du jour au crépuscule et à la nuit en fondu (sur la Maison, quand le soleil se couche). */
  ciels?: boolean
  /** une page ou une fenêtre est posée dessus : personne ne fait de geste pour rien */
  enPause?: boolean
}) {
  const night = phase === 'nuit'
  // un identifiant par maison : plusieurs maisons sur la page (vignettes, choix du type), et une cachée prenait les
  // dégradés des autres (les collines disparaissaient)
  const uid = useId().replace(/:/g, '')
  const base = HOUSE[type]
  const s = ratio ? Math.min(1, BASE / ratio) : 1
  // En vignette, la maison occupe presque tout le cadre.
  const h = bare ? { ...base, w: base.w * 1.5, bottom: 11 } : { ...base, w: base.w * s, smoke: [50 + (base.smoke[0] - 50) * s, base.smoke[1]] as [number, number] }
  // Les fenêtres et la porte, placées dans le décor : une partie de la famille s'y installe.
  const R = ratio ?? BASE
  const op0 = OPENINGS[type]
  const openings: Openings = {
    win: op0.win.map((w) => ({ x: 50 + (w.x - 0.5) * h.w, y: h.bottom + (1 - w.sill) * h.w * R, w: Math.max(w.w * h.w, op0.box * s) })),
    door: op0.door && { x: 50 + (op0.door.x - 0.5) * h.w, y: h.bottom + (1 - op0.door.y) * h.w * R },
    frame: op0.frame,
    ground: Math.max(0, h.bottom - 10),
    R,
  }
  const has = (k: string) => items.includes(k) || (k === 'compagnon' && !!pet)
  // le compagnon grandit : bébé, jeune, adulte
  const spotW = (k: string) => SPOTS[k].w * (k === 'compagnon' && pet ? petStage(pet.love).scale : 1)
  // la nuit, à peine tamisé : les couleurs de la feutrine restent belles (Elisa, 18 déc.)
  const dim = night ? 'brightness(0.9) saturate(0.95)' : undefined
  const [bounce, setBounce] = useState(0)
  const [poke, setPoke] = useState<{ key: string; n: number } | null>(null)

  // Soins : ce qui a déjà été fait aujourd'hui, et le « +3 » qui monte quand quelqu'un s'en occupe (soi ou un proche, en direct).
  const today = todayKey()
  const cared = (k: string) => !!cares?.some((c) => c.item_key === k && c.day === today)
  const seenCares = useRef<Set<string> | null>(null)
  const [gains, setGains] = useState<{ key: string; id: string; n: number }[]>([])
  // Comment va chaque animal ou plante (triste, déprimé, fané) ; les caresses en cours.
  const hunger = (k: string) => (cares ? hungerOf(k, cares, since) : 0)
  // le compagnon n'est jamais triste ni déprimé : on revient le voir par affection, pas par culpabilité (Elisa, 3 déc.)
  const moodOfKey = (k: string) => (ANIMALS.includes(k) && k !== 'compagnon' ? animalMood(hunger(k)) : 'bien')
  const sadFilter = (k: string) => {
    if (!cares || !CARE[k]) return undefined
    if (ANIMALS.includes(k)) {
      const m = moodOfKey(k)
      return m === 'deprime' ? 'grayscale(0.75) brightness(0.92)' : m === 'triste' ? 'saturate(0.5)' : undefined
    }
    return hunger(k) >= 2 ? 'saturate(0.45) sepia(0.3)' : undefined
  }
  /** `moi` : mon personnage est venu lui faire un câlin ; sinon, la main passe */
  const [pets, setPets] = useState<{ key: string; id: number; n: number; moi?: boolean }[]>([])
  /** mon personnage arrive : l'animal s'assoit et l'attend (`n` : l'étoile gagnée, montrée au câlin) */
  const [jarrive, setJarrive] = useState<{ id: number; moi: string } | null>(null)
  const etoileDuCalin = useRef<{ id: number; n: number }>({ id: 0, n: 0 })
  const stroke = (key: string) => {
    if (key === 'compagnon' && jarrive) return
    const id = Date.now()
    const moi = key === 'compagnon' && !scene && aMoiDeVenir() ? people.find((p) => p.me)?.m.id : undefined
    if (moi) setJarrive({ id, moi })
    else {
      jouer(key === 'compagnon' ? sonCompagnon(pet?.species) : 'oiseaux')
      setPets((p) => [...p.filter((x) => x.key !== key), { key, id, n: 0 }])
    }
    void onPet?.(key).then((n) => {
      if (!n) return
      etoileDuCalin.current = { id, n }
      setPets((p) => p.map((x) => (x.id === id ? { ...x, n } : x)))
    })
  }
  useEffect(() => {
    if (!cares) return
    if (seenCares.current) {
      const fresh = cares.filter((c) => c.day === today && CARE[c.item_key] && !seenCares.current!.has(careId(c)))
      if (fresh.length) {
        success()
        jouer('etoiles', 0.6)
        setGains((g) => [...g, ...fresh.map((c) => ({ key: c.item_key, id: `${careId(c)}:${Date.now()}`, n: CARE[c.item_key].stars }))])
      }
    }
    seenCares.current = new Set(cares.map(careId))
  }, [cares, today])

  // Une décoration qui vient d'être installée arrive avec une gerbe d'étoiles.
  const known = useRef<string[] | null>(null)
  const [fresh, setFresh] = useState<string[]>([])
  useEffect(() => {
    if (known.current) {
      const added = items.filter((k) => !known.current!.includes(k))
      if (added.length) {
        success()
        setFresh(added)
        const t = window.setTimeout(() => setFresh([]), 1600)
        known.current = items
        return () => window.clearTimeout(t)
      }
    }
    known.current = items
  }, [items])

  // La scène : aller voir l'autre, faire le geste, revenir.
  const [act, setAct] = useState<null | 'aller' | 'geste' | 'retour'>(null)
  const endRef = useRef(onSceneEnd)
  endRef.current = onSceneEnd
  useEffect(() => {
    if (!scene) return
    setAct('aller')
    const t = [
      window.setTimeout(() => setAct('geste'), 1300),
      window.setTimeout(() => setAct('retour'), 3900),
      window.setTimeout(() => {
        setAct(null)
        endRef.current?.()
      }, 5300),
    ]
    return () => t.forEach((x) => window.clearTimeout(x))
  }, [scene?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const touch = (key: string) => {
    tap()
    setPoke((p) => ({ key, n: (p?.n ?? 0) + 1 }))
  }

  // ───── la maison vit (Elisa, 26 déc. 2026 : « tout le monde vit et ça fait vrai ») : l'animal se promène, trotte, court après
  // un papillon ; les proches vont se voir, le caressent, courent avec lui (vieMaison.tsx)
  const { placed, extra } = arrange(people, openings)
  const vivante = !bare && !enPause
  const luiAnimal = useRef<HTMLSpanElement>(null), figureAnimal = useRef<HTMLSpanElement>(null), ombreAnimal = useRef<HTMLSpanElement>(null)
  const bulleAnimal = useRef<HTMLSpanElement | null>(null), ouAnimal = useRef(0)
  const largeAnimal = spotW('compagnon') * s, baseAnimal = SPOTS.compagnon.x
  // il se promène dans son couloir, et se pose là où il ne cache ni son coin, ni les fleurs, ni personne
  const passage = couloir({ large: largeAnimal, coin: !!pet?.bed, gamelle: gold, fleurs: has('fleurs'), gens: placed.filter((x) => x.at.where === 'jardin').length })
  const enLui = ([a, b]: [number, number]): [number, number] => [(a - baseAnimal) / largeAnimal, (b - baseAnimal) / largeAnimal]
  const zoneAnimal = enLui(passage.zone)
  const [caresses, setCaresses] = useState(0)
  const soigne = gains.some((g) => g.key === 'compagnon') || pets.some((x) => x.key === 'compagnon') || !!jarrive
  const vieAnimal = useVieLibre({
    species: pet?.species ?? 'chat', habille: !!pet?.outfit, seul: false, stop: !pet || !vivante || ilDort() || soigne, zone: zoneAnimal, ampleur: 2.2, pasDeTrot: 0.42, nuit: night,
    lui: luiAnimal, figure: figureAnimal, ombre: ombreAnimal, suiveurs: bulleAnimal, ou: ouAnimal,
  })
  const acteurs = placed.map(({ p, at, scale }): Acteur => {
    const a = lookOf(p.m.avatar, p.m.user_id ?? p.m.id).a
    return { id: p.m.id, x: at.x, y: at.y, k: at.k, ou: at.where, moi: p.me, petit: a >= 2, bebe: a === 3, triste: LOURDES.includes(p.mood ?? ''), retenu: !!p.attention || !!p.loin, h: TAILLE * scale * s * 1.6 * R }
  })
  const racine = useRef<HTMLDivElement>(null)
  useSceneAuRepos(racine, enPause)
  const vie = useVieMaison({
    actif: vivante && !scene, acteurs, fleurs: has('fleurs') ? SPOTS.fleurs.x : null, racine,
    objets: [...(pet?.bed ? [{ x: COIN.x, y: 3, l: 8.5 }] : []), ...(has('boite') ? [{ x: SPOTS.boite.x, y: SPOTS.boite.bottom!, l: 6.5 }] : [])],
    animal: pet ? { base: baseAnimal, large: largeAnimal, zone: zoneAnimal, arrets: enLui(passage.arrets), vie: vieAnimal, dispo: !ilDort() && !soigne } : null,
    caresser: () => setCaresses((n) => n + 1),
  })
  // (après le rendu : l'animal vient de s'asseoir là où il en était, on sait où le rejoindre)
  const { venir } = vie
  useEffect(() => {
    if (!jarrive) return
    const { id, moi } = jarrive
    const calin = (avecMoi: boolean) => {
      jouer(sonCompagnon(pet?.species))
      setPets((p) => [...p.filter((x) => x.key !== 'compagnon'), { key: 'compagnon', id, n: etoileDuCalin.current.id === id ? etoileDuCalin.current.n : 0, moi: avecMoi }])
      setJarrive(null)
    }
    // d'où il est (à la fenêtre, déjà en visite), il ne peut pas venir : la main, tout de suite
    if (venir(moi, { x: baseAnimal + ouAnimal.current * largeAnimal, large: largeAnimal }, () => calin(true))) dejaVenu()
    else calin(false)
  }, [jarrive?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // une page s'ouvre par-dessus, une attention part : il ne viendra plus
  const jouable = vivante && !scene
  useEffect(() => {
    if (!jouable) setJarrive(null)
  }, [jouable])

  const deco = (key: string) => {
    const sp = SPOTS[key]
    const glow = key === 'lanterne' && night ? 'drop-shadow(0 0 10px rgba(255,214,120,0.95))' : undefined
    const poked = poke?.key === key
    const sad = sadFilter(key)
    // la nuit assombrit les objets du décor, pas le compagnon : il est de la famille, éclairé comme elle (Elisa, 16 déc. :
    // « pourquoi l'animal est sombre »)
    const look = [glow ?? (key === 'compagnon' ? undefined : dim), sad].filter(Boolean).join(' ') || undefined
    return (
      <span
        key={key}
        onClick={() => {
          touch(key)
          if (key === 'compagnon') figureAnimal.current?.animate([{ transform: 'none' }, { transform: 'scale(1.12, 0.86)', offset: 0.22 }, { transform: 'translateY(-14%) scale(0.95, 1.07)', offset: 0.5 }, { transform: 'scale(1.05, 0.95)', offset: 0.78 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' })
          if (onCare && CARE[key] && !cared(key)) onCare(key)
          else if (onPet && ANIMALS.includes(key)) stroke(key)
        }}
        className="absolute"
        style={{ left: `${sp.x - (spotW(key) * s) / 2}%`, bottom: sp.bottom != null ? `${sp.bottom}%` : undefined, top: sp.top != null ? `${sp.top}%` : undefined, width: `${spotW(key) * s}%`, zIndex: sp.z, animation: moodOfKey(key) === 'deprime' ? undefined : sp.roam }}
      >
        {key === 'compagnon' && vieAnimal.papillon}
        <span className="block" style={{ animation: `pousse 0.6s var(--ressort) ${fresh.includes(key) ? 0 : 0.15 + ORDER.indexOf(key) * 0.07}s both`, transformOrigin: '50% 100%' }}>
          <span key={poked && key !== 'compagnon' ? poke.n : 0} className="block" style={{ animation: poked && key !== 'compagnon' ? 'rebond 0.7s var(--ressort)' : undefined, transformOrigin: '50% 100%' }}>
            {key === 'compagnon' && pet ? (
              // il cligne des yeux, et dort la nuit (Elisa, 3 déc.), aux mêmes heures que sur sa page ; nourri, il mange ;
              // caressé, il ferme les yeux et roule la tête (25 déc.)
              <span ref={luiAnimal} className="relative block" style={{ transformOrigin: '50% 100%' }}>
                <span aria-hidden className="absolute inset-x-[14%] bottom-[0.5%] block h-[7%]"><span ref={ombreAnimal} className="ombre-sol block h-full w-full" /></span>
                <span ref={figureAnimal} className="block" style={{ transformOrigin: '50% 100%' }}>
                  <span className="relative block" style={{ transform: vieAnimal.sens < 0 ? 'scaleX(-1)' : undefined, transition: vieAnimal.immobile ? undefined : 'transform 0.16s ease' }}>
                    <PetFigure pet={pet} yeux={ilDort() ? 'fermes' : 'cligne'} className="w-full transition-[filter] duration-700" filter={look} immobile={enPause || vieAnimal.immobile}
                      style={{ animation: sp.anim, transformOrigin: '50% 100%', visibility: vieAnimal.cache ? 'hidden' : undefined }}
                      ordre={gains.some((g) => g.key === key) ? { geste: 'mange', n: gains.find((g) => g.key === key)!.id } : pets.some((x) => x.key === key) ? { geste: 'content', n: pets.find((x) => x.key === key)!.id }
                        : caresses && vie.moments.some((m) => m.quoi === 'caresse') ? { geste: 'content', n: `c${caresses}` } : vieAnimal.trotte ? { geste: 'remue', n: `t${vieAnimal.trotte}` } : null} />
                    {vieAnimal.clip}
                  </span>
                </span>
              </span>
            ) : ANIM[key] ? (
              <span className="block aspect-square w-full overflow-hidden transition-[filter] duration-700" style={{ filter: look }}>
                <img
                  src={`./art/deco-${key}-anim.webp`}
                  alt=""
                  className="block h-full max-w-none"
                  style={{ width: `${ANIM[key].frames * 100}%`, animation: `sprite ${ANIM[key].dur * (sad ? 2.4 : 1)}s steps(${ANIM[key].frames}) infinite` }}
                />
              </span>
            ) : (
              <img src={`./art/deco-${key}.webp`} alt="" className="block w-full transition-[filter] duration-700" style={{ animation: sp.anim, transformOrigin: '50% 100%', filter: look }} />
            )}
          </span>
        </span>
        {fresh.includes(key) && (
          <span className="pointer-events-none absolute inset-0">
            {[0, 1, 2, 3].map((i) => (
              <img key={i} src="./art/picto-etoile.webp" alt="" className="absolute left-[30%] top-[10%] w-[40%]" style={{ animation: `jaillit 1.1s ease-out ${i * 0.07}s both`, ['--jx' as string]: `${(i - 1.5) * 110}%` }} />
            ))}
          </span>
        )}
        {/* l'arbre secoué laisse tomber deux oranges */}
        {key === 'arbre' && poked && (
          <span key={`o${poke.n}`} className="pointer-events-none absolute inset-0">
            {[[30, 0], [62, 0.12]].map(([x, d]) => (
              <span key={x} className="absolute top-[38%] aspect-square w-[11%] rounded-full" style={{ left: `${x}%`, background: 'radial-gradient(circle at 35% 30%, #FFC27A, #F08A2C 70%)', animation: `chute 0.9s ease-in ${d}s both` }} />
            ))}
          </span>
        )}
      </span>
    )
  }

  // Au-dessus de tout (même des personnages) : la bulle « j'ai faim / j'ai soif », puis le soin lui-même.
  const careLayer = (key: string) => {
    const sp = SPOTS[key]
    const c = careFor(key, pet)
    const need = !cared(key)
    const mine = gains.filter((g) => g.key === key)
    const animal = ANIMALS.includes(key)
    const mood = moodOfKey(key)
    const petting = pets.filter((p) => p.key === key)
    const invite = animal && !need && !petted && !!onPet
    if (!need && !mine.length && !petting.length && !invite) return null
    const water = c.kind === 'arroser'
    const icon = Math.round(19 * Math.max(0.75, s))
    const sadLabel = mood === 'deprime' ? `${c.who.replace(/^./, (x) => x.toUpperCase())} déprime${c.plural ? 'nt' : ''} : ${c.plural ? 'ils' : 'il'} n’${c.plural ? 'ont' : 'a'} pas mangé depuis deux jours. ` : mood === 'triste' ? `${c.who.replace(/^./, (x) => x.toUpperCase())} ${c.plural ? 'sont tristes' : 'est triste'} : pas mangé hier. ` : ''
    return (
      <span
        key={`soin-${key}`}
        // sa bulle le suit
        ref={key === 'compagnon' ? (el) => { bulleAnimal.current = el; if (el) el.style.transform = ouAnimal.current ? pose(ouAnimal.current, 1, false) : '' } : undefined}
        className="pointer-events-none absolute aspect-square"
        style={{ left: `${sp.x - (spotW(key) * s) / 2}%`, bottom: `${sp.bottom ?? 0}%`, width: `${spotW(key) * s}%`, zIndex: 11, animation: mood === 'deprime' ? undefined : sp.roam }}
      >
        {/* un animal qui déprime a son petit nuage de pluie */}
        {need && mood === 'deprime' && (
          <span className="absolute bottom-[150%] left-1/2 block w-[110%] -translate-x-1/2" style={{ animation: 'flotte 3s ease-in-out infinite' }}>
            <RainCloud size="100%" />
            {[22, 44, 66].map((x, i) => (
              <span key={x} className="absolute top-[58%] block h-[16%] w-[5%] rounded-full bg-[#7CA6D6]" style={{ left: `${x}%`, animation: `pluie 1.1s linear ${i * 0.35}s infinite` }} />
            ))}
          </span>
        )}
        {need &&
          (onCare && key === 'compagnon' ? (
            // sa gamelle seule, sans « J'ai faim ! » écrit à côté (Elisa, 20 déc. : « juste l'icône »)
            <button data-sortie="bulle" type="button" onClick={() => (touch(key), onCare(key))} aria-label={`${c.need}. ${c.verb} : +${c.stars} étoile${c.stars > 1 ? 's' : ''}`}
              className="cible compagnon-bulle pointer-events-auto absolute bottom-[96%] left-1/2 flex rounded-full bg-white p-[4px] shadow-[0_3px_10px_rgba(29,26,43,0.22)]">
              <CareIcon k={key} size={20} />
            </button>
          ) : onCare ? (
            <button
              data-sortie="bulle"
              onClick={() => {
                touch(key)
                onCare(key)
              }}
              // (l'arrosoir, un peu à gauche des fleurs : il cachait la boîte aux lettres)
              className={`cible pointer-events-auto absolute bottom-[88%] ${key === 'fleurs' ? 'left-[24%]' : 'left-1/2'} flex rounded-full bg-white p-[3px] shadow-[0_3px_10px_rgba(29,26,43,0.25)] ${mood !== 'bien' ? 'ring-2 ring-[#F4B793]' : ''}`}
              style={{ animation: `appelle ${mood === 'bien' ? 2.2 : 1.1}s ease-in-out infinite` }}
              aria-label={`${sadLabel || `${c.need}. `}${c.verb} : +${c.stars} étoile${c.stars > 1 ? 's' : ''}`}
            >
              <CareIcon k={key} size={icon} />
            </button>
          ) : (
            <span className={`absolute bottom-[88%] left-1/2 flex -translate-x-1/2 rounded-full bg-white p-[2px] shadow-[0_2px_6px_rgba(29,26,43,0.22)] ${mood !== 'bien' ? 'ring-2 ring-[#F4B793]' : ''}`}>
              <CareIcon k={key} size={Math.round(17 * Math.max(0.75, s))} />
            </span>
          ))}
        {/* nourri, pas encore caressé aujourd'hui : une petite main invite à le faire */}
        {invite && !petting.length && !mine.length && (key === 'compagnon' ? (
          <button type="button" onClick={() => (touch(key), stroke(key))} aria-label={`Caresser ${c.who} : +1 étoile`}
            className="cible compagnon-bulle pointer-events-auto absolute bottom-[96%] left-1/2 flex rounded-full bg-white p-[4px] shadow-[0_3px_10px_rgba(29,26,43,0.22)]">
            {/* juste la main, sans « Un câlin ? » écrit à côté (Elisa, 20 déc., comme pour « J'ai faim ! ») */}
            <HandIcon size={20} />
          </button>
        ) : (
          <button
            onClick={() => {
              touch(key)
              stroke(key)
            }}
            className="cible pointer-events-auto absolute bottom-[88%] left-1/2 flex rounded-full bg-[#FFE4EC] p-[3px] shadow-[0_3px_10px_rgba(29,26,43,0.22)]"
            style={{ animation: 'appelle 2.6s ease-in-out infinite' }}
            aria-label={`Caresser ${c.who} : +1 étoile`}
          >
            <HandIcon size={icon + 2} />
          </button>
        ))}
        {/* la caresse : la main passe et repasse (ou mon personnage le serre contre lui), le chat ronronne, les oiseaux chantent */}
        {petting.map((p) => (
          <span key={p.id} className="absolute inset-0" style={{ animation: 'apparait 3s ease both' }} onAnimationEnd={(e) => e.target === e.currentTarget && setPets((all) => all.filter((x) => x.id !== p.id))}>
            {key === 'compagnon' ? (
              <>
                {!p.moi && (
                  <span className="absolute left-[12%] top-[-34%] block w-[78%] drop-shadow-[0_2px_4px_rgba(29,26,43,0.3)]" style={{ animation: 'caresse 0.62s ease-in-out 3' }}>
                    <HandIcon size="100%" />
                  </span>
                )}
                <span className="absolute top-[-52%] left-[70%] whitespace-nowrap font-rond text-[11px] font-semibold italic text-[#8B5A2B]" style={{ animation: 'jaillit 1.6s ease-out 0.5s both', ['--jx' as string]: '30%' }}>
                  ronron
                </span>
              </>
            ) : (
              [0, 1, 2].map((i) => (
                <span key={i} className="absolute left-[34%] top-[-10%] block w-[30%]" style={{ animation: `jaillit 1.5s ease-out ${i * 0.28}s both`, ['--jx' as string]: `${(i - 1) * 120}%` }}>
                  <NoteIcon size="100%" color={['#6E56CF', '#E77BA0', '#3E9BE9'][i]} />
                </span>
              ))
            )}
            {[0, 1, 2].map((i) => (
              <img key={i} src="./art/geste-coeur.webp" alt="" className="absolute left-[25%] top-[-6%] w-[50%]" style={{ animation: `jaillit 1.3s ease-out ${(p.moi ? 0.7 : 1.1) + i * 0.2}s both`, ['--jx' as string]: `${(i - 1) * 90}%` }} />
            ))}
            {p.n > 0 && (
              <span
                className="absolute bottom-[110%] left-1/2 flex items-center gap-[3px] whitespace-nowrap rounded-full bg-white py-[3px] pl-[8px] pr-[5px] text-[13px] font-bold text-teinte-fonce shadow-[0_4px_12px_rgba(29,26,43,0.25)]"
                style={{ animation: 'gain 1.6s ease-out 1.2s both' }}
              >
                +{p.n} <img src="./art/picto-etoile.webp" alt="" className="h-[15px] w-[15px]" />
              </span>
            )}
          </span>
        ))}
        {mine.map((g) => (
          <span key={g.id} className="absolute inset-0">
            {/* l'arrosoir qui verse, ou la gamelle / les graines qui arrivent */}
            {water ? (
              <span className="absolute left-[-18%] top-[-58%] block w-[62%] origin-[80%_60%]" style={{ animation: 'verse 1.7s ease-in-out both' }}>
                <CareIcon k={key} size="100%" />
              </span>
            ) : key === 'compagnon' ? (
              <span className="absolute bottom-[-6%] left-[58%] block w-[46%]" style={{ animation: 'pop 0.45s var(--ressort) both' }}>
                <CareIcon k={key} size="100%" />
              </span>
            ) : null}
            {water || key === 'cabane'
              ? [12, 30, 48, 64, 22, 56].map((x, i) => (
                  <span
                    key={i}
                    className="absolute top-[8%] block w-[7%]"
                    style={{
                      left: `${x}%`,
                      aspectRatio: water ? '0.72' : '1.5',
                      borderRadius: water ? '50% 50% 50% 50% / 62% 62% 38% 38%' : '50%',
                      background: water ? '#5AAEF0' : i % 2 ? '#D9A43A' : '#EEC35A',
                      animation: `pluie 0.9s ease-in ${0.35 + i * 0.14}s both`,
                    }}
                  />
                ))
              : [0, 1, 2].map((i) => (
                  <img key={i} src="./art/geste-coeur.webp" alt="" className="absolute left-[30%] top-[0%] w-[40%]" style={{ animation: `jaillit 1.2s ease-out ${0.3 + i * 0.12}s both`, ['--jx' as string]: `${(i - 1) * 90}%` }} />
                ))}
            {/* le gain, qui monte au-dessus */}
            <span
              className="absolute bottom-[70%] left-1/2 flex items-center gap-[3px] whitespace-nowrap rounded-full bg-white py-[3px] pl-[8px] pr-[5px] text-[13px] font-bold text-teinte-fonce shadow-[0_4px_12px_rgba(29,26,43,0.25)]"
              style={{ animation: 'gain 2.2s ease-out 0.25s both' }}
              onAnimationEnd={() => setGains((all) => all.filter((x) => x.id !== g.id))}
            >
              +{g.n} <img src="./art/picto-etoile.webp" alt="" className="h-[15px] w-[15px]" />
            </span>
          </span>
        ))}
      </span>
    )
  }

  return (
    <div
      ref={racine}
      className={`relative overflow-hidden ${ratio ? '' : 'aspect-16/11'} ${className}`}
      style={{ background: SKY[phase], aspectRatio: ratio }}
      role={people.length ? 'group' : 'img'}
      aria-label={people.length ? 'La maison de la famille et l’humeur de chacun' : 'La maison de la famille'}
    >
      {ciels && (Object.keys(SKY) as Phase[]).map((k) => <span key={k} className="ciel-fondu" style={{ background: SKY[k], opacity: k === phase ? 1 : 0 }} />)}
      {/* ciel : se décale moins vite que le reste au défilement */}
      <div key={ciels ? phase : undefined} className={ciels ? 'ciel-arrive' : undefined} style={{ ...cover, transform: 'translateY(calc(var(--par, 0) * 0.14px))' }}>
        {night ? (
          <>
            {[[10, 14], [24, 30], [41, 9], [68, 16], [86, 34], [92, 10], [55, 24], [16, 44], [33, 20], [77, 6], [48, 38], [62, 4], [5, 28]].map(([x, y], i) => (
              <span key={i} className={`absolute rounded-full bg-[#FFE5AC] ${i % 4 === 1 ? 'h-[4px] w-[4px] shadow-[0_0_6px_rgba(255,229,172,0.8)]' : 'h-[3px] w-[3px]'}`} style={{ left: `${x}%`, top: `${y}%`, animation: `scintille ${2 + (i % 4) * 0.6}s ease-in-out ${i * 0.3}s infinite` }} />
            ))}
            {!bare && <span className="absolute left-[18%] top-[12%] h-[2px] w-[14%] rounded-full opacity-0" style={{ background: 'linear-gradient(90deg, rgba(255,229,172,0) 0%, #FFE5AC 100%)', animation: 'filante 11s ease-in 3s infinite' }} />}
            {/* la lune, tout à droite : entre la dernière photo du fil et le bord, elle n'est plus cachée */}
            <span className="absolute right-[2.5%] top-[11%] aspect-square w-[7.5%] rounded-full" style={{ boxShadow: 'inset -8px 3px 0 0 #FFE5AC', transform: 'rotate(-20deg)', filter: 'drop-shadow(0 0 8px rgba(255,229,172,0.6))' }} />
          </>
        ) : (
          <>
            <span className="absolute h-[34%] w-[25%] rounded-full" style={{ right: phase === 'soir' ? '62%' : '6%', top: phase === 'jour' ? '2%' : '14%', background: 'radial-gradient(circle, rgba(255,236,170,0.95) 0%, rgba(255,225,150,0.5) 32%, rgba(255,225,150,0) 68%)', animation: bare ? undefined : 'halo 6s ease-in-out infinite' }} />
            {!bare && (
              <>
                <span className="absolute left-0 top-[14%] h-[9%] w-[20%] rounded-full bg-white/70 blur-[5px]" style={{ animation: 'passe 70s linear -20s infinite' }} />
                <span className="absolute left-0 top-[6%] h-[7%] w-[15%] rounded-full bg-white/60 blur-[5px]" style={{ animation: 'passe 95s linear -60s infinite' }} />
                <span className="absolute left-0 top-[24%] h-[6%] w-[12%] rounded-full bg-white/50 blur-[5px]" style={{ animation: 'passe 120s linear -95s infinite' }} />
              </>
            )}
          </>
        )}
        {!bare && has('montgolfiere') && deco('montgolfiere')}
      </div>

      {/* collines */}
      <svg viewBox="0 0 320 220" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ transform: 'translateY(calc(var(--par, 0) * 0.05px))' }} aria-hidden>
        <defs>
          <linearGradient id={`c1-${phase}-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: night ? '#82A668' : '#CDE9CC', transition: 'stop-color 0.85s ease' }} />
            <stop offset="1" style={{ stopColor: night ? '#749B5D' : '#B5DCB9', transition: 'stop-color 0.85s ease' }} />
          </linearGradient>
          <linearGradient id={`c2-${phase}-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: night ? '#638F55' : '#BFE3C0', transition: 'stop-color 0.85s ease' }} />
            <stop offset="1" style={{ stopColor: night ? '#57824C' : '#A3D2AB', transition: 'stop-color 0.85s ease' }} />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="190" rx="170" ry="52" fill={`url(#c1-${phase}-${uid})`} />
        <ellipse cx="280" cy="196" rx="170" ry="56" fill={`url(#c1-${phase}-${uid})`} />
        <ellipse cx="160" cy="240" rx="260" ry="70" fill={`url(#c2-${phase}-${uid})`} />
      </svg>

      {!bare && ORDER.filter((k) => k !== 'montgolfiere' && has(k) && SPOTS[k].z < 4).map((k) => deco(k))}

      {/* en vignette : la maison entière, bien cadrée, quelle que soit la forme du cadre (Elisa, 21 novembre :
          « que la maison, l'appartement, le chalet soient bien cadrés » ; le toit et la cheminée étaient coupés) */}
      {bare && (
        <div className="absolute inset-x-[7%] bottom-[8%] top-[9%]" style={{ zIndex: 4 }}>
          <span className="absolute bottom-[-3%] left-1/2 h-[9%] w-[62%] -translate-x-1/2 rounded-[50%] bg-[#1d1a2b]/20 blur-xs" />
          <img src={`./art/maison-${type}.webp`} alt="" draggable={false} className="relative block h-full w-full select-none object-contain object-bottom" style={{ transform: `translateY(${VIDE_BAS[type]}%)`, filter: night ? 'brightness(0.86)' : undefined }} />
        </div>
      )}

      {/* un anniversaire : un bouquet de ballons de chaque côté de la maison, attachés derrière ses murs ; les toucher
          fait pleuvoir les confettis */}
      {!bare && fete &&
        [-1, 1].map((cote) => (
          <button
            key={`ballons${cote}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              tap()
              confettis()
            }}
            className="absolute block"
            style={{
              width: `${15 * s}%`,
              left: `${50 + cote * (h.w * 0.5 + 2.5 * s) - 7.5 * s}%`,
              bottom: `${h.bottom + h.w * R * 0.34}%`,
              zIndex: 3,
              animation: `flotte ${3.2 + (cote + 1) * 0.4}s ease-in-out ${cote * 0.7}s infinite`,
            }}
            aria-label="Des ballons pour l’anniversaire"
          >
            <span className="block" style={{ animation: 'pousse 0.7s var(--ressort) backwards', transformOrigin: '50% 100%' }}>
              <img src="./art/stickers/ballons.webp" alt="" className="block w-full" style={{ transform: cote > 0 ? 'scaleX(-1)' : undefined, filter: night ? 'brightness(0.82)' : undefined }} />
            </span>
          </button>
        ))}

      {/* ombre de contact, halo des fenêtres la nuit, puis la maison */}
      {!bare && <span className="absolute left-1/2 h-[7%] -translate-x-1/2 ombre-sol" data-sol="maison" style={{ width: `${h.w * 0.92}%`, bottom: `${h.bottom - 2.5}%`, zIndex: 4 }} />}
      {night && !bare && <span className="absolute left-1/2 aspect-square -translate-x-1/2 rounded-full" style={{ width: `${h.w * 1.5}%`, bottom: `${h.bottom - 6}%`, zIndex: 3, background: 'radial-gradient(circle, rgba(255,206,120,0.42) 0%, rgba(255,206,120,0) 62%)', WebkitMaskImage: HALO, maskImage: HALO, animation: 'scintille 4.5s ease-in-out infinite' }} />}
      {!bare && <div
        onClick={() => {
          tap()
          setBounce((n) => n + 1)
        }}
        className="absolute left-1/2 -translate-x-1/2"
        style={{ width: `${h.w}%`, bottom: `${h.bottom}%`, zIndex: 4 }}
      >
        <span key={bounce} className="block" style={{ animation: bounce ? 'rebond 0.7s var(--ressort)' : 'pousse 0.7s var(--ressort) both', transformOrigin: '50% 100%' }}>
          <img src={`./art/maison-${type}.webp`} alt="" className="block w-full" style={{ animation: bare ? undefined : 'respire 5.5s ease-in-out infinite', transformOrigin: '50% 100%', filter: night ? 'brightness(0.96)' : 'brightness(1)', transition: 'filter 0.85s ease' }} />
        </span>
        {bounce > 0 && !bare && (
          <span key={`c${bounce}`} className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
            {[0, 1, 2].map((i) => (
              <img key={i} src="./art/geste-coeur.webp" alt="" className="absolute w-[16%]" style={{ animation: `jaillit 1s ease-out ${i * 0.08}s both`, ['--jx' as string]: `${(i - 1) * 70}%` }} />
            ))}
          </span>
        )}
      </div>}

      {!bare &&
        has('fumee') &&
        [0, 1, 2].map((i) => (
          <span key={i} className="pointer-events-none absolute h-[7%] w-[5%] rounded-full bg-white/90 opacity-0 blur-[2px]" style={{ left: `${h.smoke[0]}%`, bottom: `${h.smoke[1]}%`, zIndex: 5, animation: `fumee 3.8s ease-out ${i * 1.25}s infinite` }} />
        ))}

      {!bare && ORDER.filter((k) => has(k) && SPOTS[k].z >= 4).map((k) => deco(k))}

      {/* le coin du compagnon (panier, coussin, niche, arbre) et sa gamelle dorée */}
      {!bare && pet?.bed && (
        <img
          src={`./art/${pet.bed.replace(':', '-')}.webp`}
          alt=""
          className="pointer-events-none absolute block"
          style={{ left: `${COIN.x - ((pet.bed === 'lit:arbre' || pet.bed === 'lit:niche' ? 13 : 10.5) * s) / 2}%`, bottom: `${COIN.bottom}%`, width: `${(pet.bed === 'lit:arbre' || pet.bed === 'lit:niche' ? 13 : 10.5) * s}%`, zIndex: COIN.z, animation: 'pop 0.6s var(--ressort) both' }}
        />
      )}
      {!bare && pet && gold && (
        <img src="./art/shop-gamelle.webp" alt="" className="pointer-events-none absolute block" style={{ left: `${GAMELLE.x - (GAMELLE.w * s) / 2}%`, bottom: `${GAMELLE.bottom}%`, width: `${GAMELLE.w * s}%`, zIndex: GAMELLE.z }} />
      )}

      {/* vie du décor : lucioles la nuit, pollen le jour, neige sur le chalet */}
      {!bare && night &&
        [[14, 30], [31, 22], [47, 12], [63, 26], [82, 18], [91, 34], [24, 40]].map(([x, y], i) => (
          <span key={i} className="pointer-events-none absolute h-[4px] w-[4px] rounded-full bg-[#FFF0A8] opacity-0" style={{ left: `${x}%`, bottom: `${y}%`, zIndex: 9, boxShadow: '0 0 8px 2px rgba(255,236,150,0.85)', animation: `luciole ${6 + (i % 3) * 2}s ease-in-out ${i * 0.9}s infinite`, ['--lx' as string]: `${i % 2 ? 26 : -22}px`, ['--ly' as string]: `${-18 - (i % 3) * 8}px` }} />
        ))}
      {!bare && !night && type !== 'chalet' &&
        [[12, 20], [36, 34], [58, 16], [74, 30], [90, 22]].map(([x, y], i) => (
          <span key={i} className="pointer-events-none absolute h-[3px] w-[3px] rounded-full bg-white opacity-0" style={{ left: `${x}%`, bottom: `${y}%`, zIndex: 9, animation: `luciole ${9 + i * 1.5}s ease-in-out ${i * 1.3}s infinite`, ['--lx' as string]: `${i % 2 ? 30 : -24}px`, ['--ly' as string]: '-46px' }} />
        ))}
      {/* la saison */}
      {!bare && season === 'automne' &&
        Array.from({ length: 11 }).map((_, i) => (
          <span key={`f${i}`} className="pointer-events-none absolute top-[-6%]" style={{ left: `${(i * 29 + 7) % 96}%`, zIndex: 9, animation: `feuille ${8 + (i % 4) * 1.7}s linear ${-i * 1.3}s infinite`, ['--fx' as string]: `${i % 2 ? 46 : -38}px`, ['--fr' as string]: `${i % 2 ? 520 : -460}deg` }}>
            <span className="block h-[9px] w-[9px]" style={{ background: LEAVES[i % LEAVES.length], borderRadius: '0 80% 0 80%' }} />
          </span>
        ))}
      {!bare && season === 'printemps' &&
        Array.from({ length: 10 }).map((_, i) => (
          <span key={`p${i}`} className="pointer-events-none absolute top-[-6%]" style={{ left: `${(i * 31 + 3) % 96}%`, zIndex: 9, animation: `feuille ${9 + (i % 4) * 1.5}s linear ${-i * 1.4}s infinite`, ['--fx' as string]: `${i % 2 ? 40 : -34}px`, ['--fr' as string]: `${i % 2 ? 300 : -280}deg` }}>
            <span className="block h-[7px] w-[6px] rounded-[60%_60%_60%_10%]" style={{ background: PETALS[i % PETALS.length] }} />
          </span>
        ))}
      {!bare && season === 'ete' && !night &&
        [[18, 30, '#F76B15'], [70, 40, '#6E56CF']].map(([x, y, c], i) => (
          <span key={`b${i}`} className="pointer-events-none absolute flex" style={{ left: `${x}%`, bottom: `${y}%`, zIndex: 9, animation: `papillon ${11 + i * 3}s ease-in-out ${-i * 4}s infinite` }}>
            {[0, 1].map((w) => (
              <span key={w} className="block h-[9px] w-[8px] rounded-full" style={{ background: c as string, opacity: 0.9, transformOrigin: w ? '0 50%' : '100% 50%', animation: 'aile 0.35s ease-in-out infinite' }} />
            ))}
          </span>
        ))}
      {!bare && (season === 'hiver' || season === 'noel') && type !== 'chalet' &&
        Array.from({ length: 14 }).map((_, i) => (
          <span key={`n${i}`} className="pointer-events-none absolute top-[-4%] rounded-full bg-white" style={{ left: `${(i * 41 + 9) % 100}%`, width: 3 + (i % 3), height: 3 + (i % 3), opacity: 0.85, zIndex: 9, animation: `neige ${7 + (i % 5) * 1.6}s linear ${-i * 0.9}s infinite`, ['--nx' as string]: `${i % 2 ? 22 : -18}px` }} />
        ))}

      {/* un anniversaire : des confettis de toutes les couleurs tombent doucement */}
      {!bare && fete &&
        Array.from({ length: 16 }).map((_, i) => (
          <span key={`c${i}`} className="pointer-events-none absolute top-[-6%]" style={{ left: `${(i * 23 + 4) % 97}%`, zIndex: 9, animation: `feuille ${7 + (i % 4) * 1.6}s linear ${-i * 0.8}s infinite`, ['--fx' as string]: `${i % 2 ? 34 : -30}px`, ['--fr' as string]: `${i % 2 ? 420 : -380}deg` }}>
            <span className="block" style={{ width: i % 3 ? 7 : 5, height: i % 3 ? 4 : 5, borderRadius: i % 3 ? 1.5 : 9, background: CONFETTIS[i % CONFETTIS.length] }} />
          </span>
        ))}

      {/* le fil à photos : un cordon noir sur toute la largeur, les photos tenues par des pinces à linge en bois */}
      {!bare && (photos.length > 0 || onAddPhoto) && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[40%]" style={{ zIndex: 8 }}>
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <path d="M-2 3 Q 50 17 102 3" fill="none" stroke="#1D1A2B" strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            {/* De nuit, quelques lumières sur le cordon de l’accueil, derrière les photos. */}
            {night && onAddPhoto && !fete && (
              <path d="M-2 3 Q 50 17 102 3" fill="none" stroke="#ffedbf" strokeWidth={1.45} strokeLinecap="round"
                pathLength={16} strokeDasharray="0 2" strokeDashoffset={-1} style={{ filter: 'drop-shadow(0 0 1px #ffac44)' }} />
            )}
          </svg>
          {(() => {
            // cinq places sur la corde (Elisa, 21 novembre) : les photos, puis des cadres « + » à remplir
            // (seulement là où l'on peut en accrocher ; ailleurs, juste les photos)
            // une seule place « + » à la fois (Elisa, 1er déc.) : les photos, puis un cadre libre s'il reste de la place
            // (à l'endroit d'une photo décrochée s'il y en a une, sinon au bout)
            const base = photos.slice(0, 5)
            const slots: { src: string | null; i: number; tombe?: boolean }[] = base.flatMap((src, i) => (src ? [{ src, i }] : []))
            // la photo décrochée garde sa place le temps de tomber ; les autres se resserrent ensuite (en glissant)
            if (tombe && !base.includes(tombe.src)) {
              const rang = base.slice(0, tombe.place).filter(Boolean).length
              slots.splice(Math.min(rang, slots.length), 0, { src: tombe.src, i: tombe.place, tombe: true })
            }
            if (onAddPhoto && slots.length < 5) {
              const trou = base.findIndex((p) => !p)
              slots.push({ src: null, i: trou >= 0 ? trou : base.length })
            }
            // un anniversaire : des fanions de feutrine entre les photos
            const drapeaux = fete
              ? fanions(slots.map((_, i, all) => ((i + 1) / (all.length + 1)) * 100)).map((x, k) => {
                  const t = (x + 2) / 104
                  const y = 3 + 28 * t * (1 - t)
                  const pente = (Math.atan((28 * (1 - 2 * t)) / 104 / R) * 180) / Math.PI
                  return (
                    <span key={`fanion-${x}`} className="absolute" style={{ left: `${x}%`, top: `${(y / 40) * 100}%`, width: `${4.4 * s}%`, transform: `translateX(-50%) rotate(${pente}deg)`, transformOrigin: '50% 0' }}>
                      {/* ils poussent sur le fil, l'un après l'autre, puis se balancent */}
                      <span className="block origin-top" style={{ animation: `pousse 0.6s var(--ressort) ${k * 0.05}s backwards` }}>
                        <span className="block origin-top" style={{ animation: `balance ${3.4 + (k % 3) * 0.8}s ease-in-out ${-k * 0.6}s infinite` }}>
                          <Fanion c={FANIONS[k % FANIONS.length]} />
                        </span>
                      </span>
                    </span>
                  )
                })
              : null
            return [drapeaux, ...slots.map(({ src, i: place, tombe: tombante }, i, all) => {
              const x = ((i + 1) / (all.length + 1)) * 100
              const t = (x + 2) / 104
              const y = 3 + 28 * t * (1 - t) // le creux du cordon à cet endroit (sur 40)
              // des inclinaisons légères (Elisa, 30 nov.)
              const r = [-3, 2.5, -2, 3, -2.5, 2, -1.5][i]
              const cadre = src ? (
                <span className={`relative block rounded-[2px] bg-white p-[7%] pb-[22%] shadow-[0_1px_1.5px_rgba(29,26,43,0.16),0_7px_10px_-5px_rgba(29,26,43,0.32)] ${tombante ? 'photo-tombe' : src === photoAccrochee ? 'photo-accrochee' : ''}`} style={{ transform: `translateY(14%) rotate(${r}deg)`, transformOrigin: '50% 0', ['--r' as string]: `${r}deg` }}>
                  <img src={src} alt="" className="block aspect-square w-full object-cover" />
                  {/* le petit crayon n'apparaît qu'au toucher (Elisa, 30 nov.) : au repos, juste la photo */}
                  {onPhoto && (
                    <span className="absolute bottom-[2.5%] right-[5%] flex aspect-square w-[22%] items-center justify-center rounded-full bg-teinte text-white opacity-0 transition-opacity duration-150 group-active:opacity-100 group-focus-visible:opacity-100">
                      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M4 20h4L19 9l-4-4L4 16v4z" />
                      </svg>
                    </span>
                  )}
                </span>
              ) : (
                <span className="block rounded-[3px] border-[1.5px] border-dashed border-teinte/70 bg-white/90 p-[7%] pb-[22%] shadow-[0_1px_1.5px_rgba(29,26,43,0.12),0_6px_9px_-5px_rgba(29,26,43,0.25)]" style={{ transform: `translateY(14%) rotate(${r}deg)`, transformOrigin: '50% 0' }}>
                  {/* la place libre : un « + » bien visible, dans un rond violet */}
                  <span className="flex aspect-square w-full items-center justify-center">
                    <span className="flex aspect-square w-[62%] items-center justify-center rounded-full bg-teinte text-white shadow-[0_2px_5px_rgba(104,66,206,0.35)]">
                      <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" aria-hidden>
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                  </span>
                </span>
              )
              const touche = tombante ? undefined : src ? onPhoto && (() => onPhoto(place)) : onAddPhoto && (() => onAddPhoto(place))
              return (
                // une clé par photo (pas par rang) : quand une photo s'en va, les autres glissent à leur nouvelle place
                <span key={src ? src.slice(-48) : 'libre'} className={`absolute -translate-x-1/2 ${src ? '' : 'anim-pop'}`} style={{ left: `${x}%`, top: `${(y / 40) * 100}%`, width: `${11.5 * s}%`, transition: 'left 0.55s cubic-bezier(0.22, 1, 0.36, 1), top 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}>
                  <span className={`block origin-top ${!src && appel ? 'cadre-coucou' : ''}`} style={!src && appel ? undefined : { animation: `balance ${4.2 + (i % 3) * 0.9}s ease-in-out ${-i * 0.7}s infinite` }}>
                    {touche ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          touche()
                        }}
                        className="presse cible group pointer-events-auto block w-full"
                        aria-label={src ? `Photo ${place + 1} accrochée : la remplacer ou la décrocher` : 'Place libre : accrocher une photo'}
                      >
                        {cadre}
                      </button>
                    ) : (
                      cadre
                    )}
                    {/* la pince à linge en bois */}
                    {/* plus petite et plus claire : on la remarque à peine (Elisa, 30 nov.) */}
                    <span className="pointer-events-none absolute left-1/2 top-[-6%] block h-[26%] w-[15%] -translate-x-1/2 rounded-[1.5px] shadow-[0_1px_1px_rgba(29,26,43,0.22)]" style={{ background: 'linear-gradient(90deg, #D9AE7C 0%, #F0D3A8 50%, #DDB383 100%)' }}>
                      <span className="absolute inset-x-0 top-[44%] h-[10%] bg-[#A9784A]/45" />
                    </span>
                  </span>
                </span>
              )
            })]
          })()}
        </div>
      )}

      {/* la famille dans le jardin : chacun son personnage, sa taille, son humeur sur le visage et dans une bulle */}
      {!bare && people.length > 0 && <Jardin people={people} placed={placed} acteurs={acteurs} animal={pet ? { x: baseAnimal + ouAnimal.current * largeAnimal, large: largeAnimal } : null} extra={extra} vie={vie} onTouch={touch} onPerson={onPerson} poke={poke} scene={act ? scene : null} act={act} s={s} op={openings} enPause={enPause} />}
      {!bare && onInviter && people.length === 1 && (
        <button type="button" onClick={() => (tap(), onInviter())} aria-label="Inviter un proche" className="presse cible absolute flex w-max -translate-x-1/2 flex-col items-center" style={{ left: '78%', bottom: '3%', zIndex: 8 }}>
          <span className="mb-1 whitespace-nowrap rounded-full bg-white px-[9px] py-[2px] text-[11px] font-bold leading-[15px] text-teinte-fonce shadow-[0_3px_8px_rgba(29,26,43,0.18)]">+ Inviter</span>
          <span className="grid h-[56px] w-[42px] place-items-center rounded-[16px] border-2 border-dashed border-teinte/55 bg-white/60 text-teinte-fonce">
            <UserRoundPlus size={18} strokeWidth={2.4} aria-hidden="true" />
          </span>
        </button>
      )}

      {/* les soins du jour, par-dessus tout le monde */}
      {!bare && cares && Object.keys(CARE).filter(has).map(careLayer)}

      {!bare && type === 'chalet' &&
        Array.from({ length: 16 }).map((_, i) => (
          <span key={i} className="pointer-events-none absolute top-[-4%] rounded-full bg-white" style={{ left: `${(i * 37 + 5) % 100}%`, width: 3 + (i % 3), height: 3 + (i % 3), opacity: 0.85, zIndex: 9, animation: `neige ${7 + (i % 5) * 1.6}s linear ${-i * 0.9}s infinite`, ['--nx' as string]: `${i % 2 ? 22 : -18}px` }} />
        ))}
    </div>
  )
}

/** Les couleurs de la fête : lilas, pêche, menthe, beurre, rose (le haut, puis le bas plus soutenu). */
const FANIONS: [string, string][] = [
  ['#D9CCF7', '#B7A1EC'],
  ['#FCD9C2', '#F3B18A'],
  ['#D3EEDB', '#A3D6B2'],
  ['#FCEDBA', '#F0D078'],
  ['#FAD0DC', '#EEA0BA'],
]
const CONFETTIS = ['#B7A1EC', '#F3B18A', '#A3D6B2', '#F0D078', '#EEA0BA', '#FFFFFF']

/** Un fanion de feutrine : un triangle aux coins arrondis, et sa couture. */
function Fanion({ c }: { c: [string, string] }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 10 12" className="block w-full drop-shadow-[0_1px_1.2px_rgba(29,26,43,0.22)]" aria-hidden>
      <defs>
        <linearGradient id={`f${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c[0]} />
          <stop offset="1" stopColor={c[1]} />
        </linearGradient>
      </defs>
      <path d="M0.8 0.8H9.2L5 11.2Z" fill={`url(#f${id})`} stroke={`url(#f${id})`} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M2.2 1.9H7.8L5 8.7Z" fill="none" stroke="#fff" strokeOpacity="0.65" strokeWidth="0.32" strokeDasharray="0.62 0.5" strokeLinejoin="round" />
    </svg>
  )
}

// Où se tient chacun : dans le jardin, devant la porte d'entrée, ou à une fenêtre du bas.
type Where = 'jardin' | 'porte' | 'fenetre'
/** La largeur d'une grande personne au jardin, en % du décor. */
const TAILLE = 15.5

/** x, y : position dans le décor (en %) ; pour une fenêtre, y est le rebord et w la largeur du cadre. */
type At = { x: number; y: number; k: number; where: Where; w?: number }
type Placed = { p: HousePerson; at: At; i: number; scale: number }
/** Les ouvertures de la maison, déjà placées dans le décor. */
export type Openings = { win: { x: number; y: number; w: number }[]; door: { x: number; y: number } | null; frame: string; ground: number; R: number }

/** Répartit la famille : jusqu'à 3, tout le monde au jardin ; au-delà, deux restent au moins dehors,
 *  les autres vont aux fenêtres du bas et sur le pas de la porte. Moi et les petits restent au jardin. */
function arrange(tous: HousePerson[], op0: Openings): { placed: Placed[]; extra: number } {
  const loin = tous.filter((p) => p.loin).slice(0, op0.win.length)
  if (loin.length) {
    const w = op0.win.slice(op0.win.length - loin.length)
    const reste = arrange(tous.filter((p) => !loin.includes(p)), { ...op0, win: op0.win.slice(0, op0.win.length - loin.length) })
    return { placed: [...reste.placed, ...loin.map((p, k): Placed => ({ p, i: 5 + k, scale: 1, at: { x: w[k].x, y: w[k].y, k: 1, w: w[k].w, where: 'fenetre' } }))], extra: reste.extra }
  }
  const people = tous, op = op0
  const age = (p: HousePerson) => lookOf(p.m.avatar, p.m.user_id ?? p.m.id).a
  const rank = (p: HousePerson) => (p.me ? 0 : age(p) >= 2 ? 1 : 2)
  const ordered = [...people].sort((a, b) => rank(a) - rank(b))
  const cap = 4 + (op.door ? 1 : 0) + op.win.length
  const shown = ordered.length > cap ? ordered.slice(0, cap - 1) : ordered
  const n = shown.length
  // la taille réglée au curseur s'ajoute à celle de l'âge
  const scale = (p: HousePerson) => {
    const l = lookOf(p.m.avatar, p.m.user_id ?? p.m.id)
    return (AGE_SCALE[l.a] ?? 1) * echelleTaille(l)
  }
  // jusqu'à 3 au jardin : toujours sur les côtés, personne devant la porte (Elisa, 26 novembre : « on ne voit pas la maison »)
  if (n <= 3) return { placed: shown.map((p, i) => ({ p, i, scale: scale(p), at: { ...JARDIN[n][i], where: 'jardin' as const } })), extra: 0 }
  const wins = Math.min(op.win.length, n - 2)
  const rest = n - wins
  const door = op.door && rest >= 3 ? 1 : 0
  const garden = rest - door
  const placed = shown.map((p, i): Placed => {
    let at: At
    if (i < garden) at = { ...JARDIN[garden][i], where: 'jardin' }
    else if (i < garden + door && op.door) at = { x: op.door.x, y: op.door.y - 1, k: 0.8, where: 'porte' }
    else {
      const w = op.win[i - garden - door]
      at = { x: w.x, y: w.y, k: 1, w: w.w, where: 'fenetre' }
    }
    return { p, i, scale: scale(p), at }
  })
  return { placed, extra: people.length - shown.length }
}

/** Seul dans la maison (Elisa, 26 novembre : « s'il est seul, dire : moi je me sens un peu seul… ») : mon personnage
 *  le dit, puis propose d'appuyer sur lui pour l'humeur du jour, ou d'inviter ses proches (le bouton est juste sous la
 *  maison). Une phrase après l'autre, sur deux lignes au plus : la maison reste visible. */
function BulleSeul({ m, x }: { m: Member; x: number }) {
  const feminin = ['femme', 'fille'].includes(persoOf(lookOf(m.avatar, m.user_id ?? m.id)).g)
  const phrases = [`Je me sens un peu ${feminin ? 'seule' : 'seul'}…`, 'Comment te sens-tu\u00a0?', 'Ou invite tes proches\u00a0!']
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % 3), 3400)
    return () => window.clearInterval(t)
  }, [])
  return (
    <span className={`relative mb-[3px] ${x < 24 ? 'self-start' : x > 76 ? 'self-end' : ''}`} style={{ animation: 'flotte 3.6s ease-in-out infinite' }}>
      <span key={i} className="anim-pop block w-max max-w-[136px] rounded-[11px] bg-teinte px-[8px] py-[3px] text-center text-[11px] font-bold leading-[14px] text-white shadow-[0_3px_8px_rgba(102,70,204,0.35)]">
        {phrases[i]}
      </span>
      <span className={`absolute bottom-[-3px] h-[7px] w-[7px] rotate-45 bg-teinte ${x < 24 ? 'left-[22%]' : x > 76 ? 'right-[22%]' : 'left-1/2 -translate-x-1/2'}`} aria-hidden="true" />
    </span>
  )
}

/** Des humeurs lourdes : on ne le fait pas danser, on va plutôt le voir. */
const LOURDES = ['triste', 'chagrin', 'malade', 'fatigue', 'stresse', 'agace', 'bof', 'nostalgique']

/** À la fenêtre, on ne voit que son buste. */
const A_LA_FENETRE: NomGeste[] = ['coucou', 'regarde', 'rire', 'reflechit']

/** Le geste d'une attention, chez celui qui l'envoie (`de`) et chez celui qui la reçoit. `cote` : où est celui qui envoie par
 *  rapport à l'autre (-1 : à sa gauche). Lancé de loin (vers une fenêtre), on le fait de la main. */
function demande(quoi: string, de: boolean, loin: boolean, cote: 1 | -1): Omit<Ordre, 'n'> {
  const vers = (de ? -cote : cote) as 1 | -1
  if (loin) return de ? { geste: quoi === 'courage' ? 'courage' : quoi === 'mot' ? 'coucou' : 'coeur', cote: vers } : { geste: quoi === 'courage' ? 'courage' : 'joie', cote: vers, attente: 900 }
  switch (quoi) {
    case 'calin': return { geste: 'calin', cote: vers }
    case 'bisou': return de ? { geste: 'bisou', cote: vers } : { geste: 'rire', cote: vers, attente: 760 }
    case 'courage': return { geste: 'courage', cote: vers, attente: de ? 0 : 320 }
    case 'coeur': return de ? { geste: 'coeur', cote: vers } : { geste: 'applaudit', cote: vers, attente: 700 }
    default: return de ? { geste: 'coucou', cote: vers } : { geste: 'coucou', cote: vers, attente: 420 }
  }
}

function Jardin({
  people, placed, acteurs, animal, extra, vie, onTouch, onPerson, poke, scene, act, s = 1, op, enPause = false,
}: {
  people: HousePerson[]
  placed: Placed[]
  acteurs: Acteur[]
  /** où il est assis, sa largeur (% du décor) */ animal: { x: number; large: number } | null
  extra: number
  /** le moment en cours : qui va voir qui (vieMaison.tsx) */ vie: VieMaison
  onTouch: (key: string) => void
  onPerson?: (m: Member) => void
  poke: { key: string; n: number } | null
  scene: HouseScene | null
  act: null | 'aller' | 'geste' | 'retour'
  s?: number
  op: Openings
  enPause?: boolean
}) {
  // touché, il saute ; un instant après, il retourne à sa vie
  const [pokeFini, setPokeFini] = useState(0)
  useEffect(() => {
    if (!poke) return
    const t = window.setTimeout(() => setPokeFini(poke.n), 900)
    return () => window.clearTimeout(t)
  }, [poke?.n]) // eslint-disable-line react-hooks/exhaustive-deps
  // seul dans la maison : mon personnage le dit (et ce qu'on peut y faire)
  const seul = people.length === 1 && people[0].me
  const from = scene && placed.find((x) => x.p.m.id === scene.from)
  const to = scene && placed.find((x) => x.p.m.id === scene.to)
  const live = from && to && from !== to ? { from, to, side: from.at.x <= to.at.x ? -1 : 1 } : null
  // Vers quelqu'un à sa fenêtre : on va sous la fenêtre et on lui envoie le geste vers le haut.
  // Depuis une fenêtre : on l'envoie de là-haut. Sinon, on va le voir et on le fait pour de vrai.
  const fromWin = live?.from.at.where === 'fenetre'
  const toWin = live?.to.at.where === 'fenetre'
  // quelqu'un est entre eux deux : il ne lui passe pas dessus, il l'envoie de sa place (Elisa, 27 déc. : « pas des fantômes »)
  const but: At | null = !live || fromWin ? null : toWin ? { x: live.to.at.x + live.side * 11, y: op.ground, k: live.from.at.k, where: 'jardin' } : { ...live.to.at, x: live.to.at.x + live.side * 8 * live.to.at.k * s, where: 'jardin' }
  const autres = acteurs.filter((a) => a.id !== scene?.from && a.id !== (toWin ? '' : scene?.to))
  const dest = but && voieLibre(live!.from.at, but, TAILLE * live!.from.scale * s * 1.6 * op.R, autres) ? but : null
  const thrown = live && (fromWin || toWin || !dest)
  // l'animal, lui, est tout petit : on passe derrière lui, un peu plus loin de nous
  const parDerriere = (() => {
    if (!dest || !animal) return []
    const c = -live!.side, d = animal.large / 2 + 3, de = live!.from.at.x
    if ((animal.x - de) * c < 4 || (dest.x - animal.x) * c < 4) return []
    return [animal.x - c * d, c > 0 ? Math.min(dest.x, animal.x + d) : Math.max(dest.x, animal.x - d)].map((x) => ({ x, y: 9.5, k: 0.92 * live!.from.at.k }))
  })()
  const doing = live && act === 'geste' ? scene!.kind : null
  const R = op.R
  const nuit = ilDort()
  // ses quelques pas ne le mènent ni devant son voisin, ni derrière les fleurs (en pixels, sur un iPhone de 390 de large)
  const pasDeCote = (at: At) => {
    const place = Math.min(...placed.filter((q) => q.at.where === 'jardin' && q.at !== at).map((q) => Math.abs(q.at.x - at.x)), at.x < 50 ? 10.5 : 20)
    const px = Math.min(13, ((place - 8) / 2) * 3.9)
    return px >= 3.5 ? px : false
  }
  const height = (x: Placed, k = x.at.k) => (x.at.where === 'fenetre' ? (x.at.w ?? 10) * R * 1.08 : TAILLE * k * x.scale * s * 1.6 * R)
  // le trajet du geste lancé (bas → fenêtre, ou fenêtre → bas)
  const flight =
    thrown && doing
      ? {
          x0: dest ? dest.x : live.from.at.x,
          y0: fromWin ? live.from.at.y + height(live.from) * 0.5 : dest ? dest.y + height(live.from, 1) * 0.72 : live.from.at.y + height(live.from) * 0.72,
          x1: live.to.at.x,
          y1: toWin ? live.to.at.y + height(live.to) * 0.45 : live.to.at.y + height(live.to) * 0.7,
        }
      : null

  return (
    <>
      {placed.map((x) => {
        const { p, at, i, scale } = x
        const md = moodOf(p.mood)
        const hop = poke?.key === p.m.id
        const isFrom = live?.from.p.m.id === p.m.id
        const isTo = live?.to.p.m.id === p.m.id
        const label = p.me
          ? md ? `Moi : ${md.label}. Changer mon humeur` : 'Partager mon humeur'
          : p.attention
            ? `${p.label} pense à toi. Découvrir son attention`
            : `${p.label}${at.where === 'fenetre' ? ', à la fenêtre' : at.where === 'porte' ? ', sur le pas de la porte' : ''} : ${md ? md.label : 'pas encore d’humeur aujourd’hui'}. ${p.loin ? 'Voir ses deux maisons' : p.m.user_id ? 'Lui envoyer un câlin' : 'Donner son humeur du jour'}`
        const bubble = p.loin ? (
          <span className="relative mb-[3px] flex rounded-full bg-white p-[3px] shadow-[0_0_0_2px_#7cc39a,0_3px_8px_rgba(40,110,75,.35)]" style={{ animation: 'flotte 3.8s ease-in-out infinite' }}>
            <img src={`./art/${p.loin}.webp`} alt="" className="block object-contain" style={{ width: 21, height: 21 }} />
            <span className="absolute bottom-[-4px] left-1/2 -z-10 h-[8px] w-[8px] -translate-x-1/2 rotate-45 bg-white shadow-[2px_2px_0_0_#7cc39a]" />
          </span>
        ) : p.attention ? (
          // il pense à moi (Elisa, 2 déc. : « l'accueil, plus pratique ») : la maison le dit, un cœur bat au-dessus de sa
          // tête ; toucher ce proche ouvre son attention
          <span className="coeur-bat relative mb-[3px] flex rounded-full bg-white p-[3px] shadow-[0_0_0_2px_#6840CC,0_3px_8px_rgba(102,70,204,0.4)]">
            <img src="./art/geste-coeur.webp" alt="" className="block object-contain" style={{ width: Math.round(19 * Math.max(0.8, s)), height: Math.round(19 * Math.max(0.8, s)) }} />
            <span className="absolute bottom-[-4px] left-1/2 -z-10 h-[8px] w-[8px] -translate-x-1/2 rotate-45 bg-white shadow-[2px_2px_0_0_#6840CC]" />
          </span>
        ) : md ? (
          // le visage seul, pour moi comme pour les autres (Elisa, 15 déc. : « ou ne pas mettre d'écriture ») : écrite à
          // côté, une humeur longue (« Un brin nostalgique ») cachait la maison. La mienne, un peu plus grande ; la
          // toucher l'écrit en toutes lettres.
          <span className="relative mb-[3px] flex rounded-full bg-white p-[2px] shadow-[0_3px_8px_rgba(29,26,43,0.2)]" style={{ animation: `flotte ${3.6 + i * 0.5}s ease-in-out infinite` }}>
            <Smiley mood={md.key} size={Math.round((p.me && at.where === 'jardin' ? 26 : 20) * Math.max(0.8, s))} />
            <span className="absolute bottom-[-3px] left-1/2 -z-10 h-[7px] w-[7px] -translate-x-1/2 rotate-45 bg-white" />
          </span>
        ) : p.me && seul ? (
          <BulleSeul m={p.m} x={at.x} />
        ) : p.me ? (
          // un peu vers la gauche : au-dessus de moi, elle ne cache ni l'arbre ni celui qui est à la fenêtre d'à côté
          <span className="relative -ml-[26%] mb-[3px] self-start whitespace-nowrap rounded-full bg-teinte px-[7px] py-[2px] text-[11px] font-bold leading-[15px] text-white shadow-[0_3px_8px_rgba(102,70,204,0.35)] max-[360px]:ml-0 max-[360px]:self-center" style={{ animation: 'flotte 3.6s ease-in-out infinite' }}>
            Comment vas-tu ?
            <span className="absolute bottom-[-3px] left-[34%] h-[7px] w-[7px] rotate-45 bg-teinte max-[360px]:left-[48%]" />
          </span>
        ) : null
        const click = () => {
          onTouch(p.m.id)
          onPerson?.(p.m)
        }
        const look = lookOf(p.m.avatar, p.m.user_id ?? p.m.id)
        // ce qu'on lui demande : la scène d'abord (il fait le câlin, ou il le reçoit), puis le doigt qui l'a touché
        const ordre: Ordre | null =
          doing && (isFrom || isTo)
            ? { ...demande(doing, isFrom, !!thrown, live!.side as 1 | -1), n: `${scene!.id}${isFrom ? 'de' : 'a'}` }
            : hop && poke!.n !== pokeFini
              ? { geste: 'saute', cote: i % 2 ? 1 : -1, n: poke!.n }
              : vie.ordres[p.m.id] ?? null
        const m = scene ? null : sonMoment(vie.moments, p.m.id)
        const bouge = !!m
        const recoit = !scene && vie.moments.some((q) => q.avec === p.m.id && q.etape === 'la')

        // ── à la fenêtre : le buste derrière le rebord, dans la lumière de la maison
        if (at.where === 'fenetre') {
          const busy = (isFrom || isTo) && doing
          return (
            <button key={p.m.id} data-calme onClick={click} className="cible absolute flex -translate-x-1/2 flex-col items-center" style={{ left: `${at.x}%`, bottom: `${at.y}%`, width: `${at.w}%`, zIndex: 5 }} aria-label={label}>
              {bubble}
              <span className="relative block w-full overflow-hidden" style={{ aspectRatio: '1 / 1.08', borderRadius: '44% 44% 9% 9% / 36% 36% 7% 7%', background: 'radial-gradient(circle at 50% 30%, #FFF4D2 0%, #FFDB8F 52%, #F0B661 100%)' }}>
                <span key={hop ? poke!.n : 0} className="absolute bottom-[-16%] left-[-5%] block w-[110%]" style={{ animation: hop || (isTo && doing) ? 'rebond 0.7s var(--ressort)' : undefined, transformOrigin: '50% 100%' }}>
                  <PersoVivant
                    look={look}
                    mood={p.mood}
                    bust
                    blush={doing === 'bisou' && isTo}
                    className="block h-auto w-full"
                    vit={!busy && !p.loin && !enPause && !recoit}
                    vif
                    gestes={A_LA_FENETRE}
                    debut={2600 + i * 700}
                    nuit={nuit}
                    ordre={ordre}
                    repli={
                      <span className="block" style={{ animation: busy && isFrom ? 'sautille 0.5s ease-in-out infinite' : MOVES[p.mood ?? ''] ?? `respire ${3 + (i % 3) * 0.6}s ease-in-out infinite`, transformOrigin: '50% 100%' }}>
                        <Character look={look} mood={p.mood} bust blush={doing === 'bisou' && isTo} className="block h-auto w-full" blinkDelay={i * 1.3} />
                      </span>
                    }
                  />
                </span>
                {/* le cadre de la fenêtre, par-dessus */}
                <span className="pointer-events-none absolute inset-0" style={{ borderRadius: 'inherit', boxShadow: `inset 0 0 0 ${Math.max(1.5, 2.6 * s)}px ${op.frame}, inset 0 6px 10px rgba(255,255,255,0.35)` }} />
              </span>
              {/* le rebord */}
              <span className="block h-[4px] w-[118%] rounded-full shadow-[0_2px_3px_rgba(29,26,43,0.18)]" style={{ background: op.frame }} />
            </button>
          )
        }

        // ── au jardin ou sur le pas de la porte
        const away = isFrom && !!dest && (act === 'aller' || act === 'geste')
        const pos = away ? dest! : ouEst(m, at)
        const hug = !thrown && doing === 'calin' && (isFrom || isTo)
        const lean = !thrown && doing && (isFrom || (isTo && doing === 'calin')) ? (isFrom ? -live!.side : live!.side) * (doing === 'bisou' ? 11 : 7) : 0
        const walking = isFrom && !!dest && act !== 'geste'
        const pas = at.where === 'jardin' && pasDeCote(at)
        // sous une fenêtre, on lève la tête et on envoie le geste vers le haut
        const lookUp = isFrom && toWin && doing
        return (
          <Marcheur
            key={p.m.id}
            data-calme
            data-lui={p.m.id}
            onClick={click}
            className="cible absolute flex -translate-x-1/2 flex-col items-center"
            x={pos.x}
            y={pos.y}
            l={TAILLE * pos.k * scale * s}
            duree={bouge ? m!.s * 1000 : 1300}
            allure={bouge ? 'linear' : 'ease-in-out'}
            etapes={walking ? (away ? parDerriere : [...parDerriere].reverse()).map((v) => ({ x: v.x, y: v.y, l: TAILLE * v.k * scale * s })) : undefined}
            style={{
              // son rang suit ses pieds : plus bas à l'écran, plus devant (lib/vieMaison.ts, profondeur) ; en marchant, toujours
              // devant la maison et ses fenêtres ; celui qui va voir l'animal passe devant les fleurs et le panier, et celui qui le
              // prend dans ses bras, devant lui
              zIndex: m?.voulu ? 10 : m?.quoi === 'caresse' ? 9 : isFrom ? (act === 'geste' ? 9 : 8) : Math.max(bouge ? 6 : 0, profondeur(pos.y)),
            }}
            aria-label={label}
          >
            {/* pas de bulle pendant qu'on va voir quelqu'un : elle passerait devant ceux qui sont à la fenêtre */}
            {(away || bouge) && !p.attention && !p.loin ? null : bubble}
            {/* le personnage, en marionnette : il fait quelques pas, salue, danse selon son humeur, cligne des yeux, saute quand
                on le touche. En attendant qu'elle soit prête : sa figurine fixe, comme avant. */}
            <PersoVivant
              look={look}
              mood={p.mood}
              extras
              blush={doing === 'bisou' && isTo}
              className="block h-auto w-full"
              vit={!away && !isTo && !isFrom && !enPause && !bouge && !recoit}
              vif
              debut={1700 + i * 520}
              nuit={nuit}
              ordre={ordre}
              marche={walking || (bouge && m!.etape !== 'la' && m!.s > 0)}
              promenade={pas}
              ombre={<span className="absolute bottom-[0.5%] left-1/2 h-[6%] w-[70%] -translate-x-1/2 ombre-sol" />}
              repli={
                <span className="relative block w-full" style={{ animation: away || isTo || !pas ? undefined : `marche ${8 + i * 1.7}s ease-in-out ${-i * 2}s infinite`, ['--mx' as string]: `${(i % 2 ? -1 : 1) * Math.min(7, pas || 0)}px` }}>
                  <span className="absolute bottom-[0.5%] left-1/2 h-[6%] w-[70%] -translate-x-1/2 ombre-sol" />
                  <span key={hop || (isTo && thrown && doing) ? `${poke?.n ?? 0}${doing ?? ''}` : 0} className="block" style={{ animation: hop || (isTo && thrown && doing) ? 'rebond 0.7s var(--ressort)' : undefined, transformOrigin: '50% 100%' }}>
                    <span
                      className="block transition-transform duration-500"
                      style={{
                        animation: walking ? 'sautille 0.42s ease-in-out infinite' : lookUp || (doing === 'courage' && isFrom) ? 'sautille 0.5s ease-in-out infinite' : MOVES[p.mood ?? ''] ?? `respire ${3 + (i % 3) * 0.6}s ease-in-out infinite`,
                        transform: lookUp ? `rotate(${live!.side * 6}deg)` : lean ? `rotate(${lean}deg)` : undefined,
                        transformOrigin: '50% 100%',
                      }}
                    >
                      <Character look={look} mood={p.mood} extras pose={hug ? 'calin' : undefined} blush={doing === 'bisou' && isTo} className="block h-auto w-full" blinkDelay={i * 1.3} />
                    </span>
                  </span>
                </span>
              }
            />
          </Marcheur>
        )
      })}

      {/* le geste lui-même : entre les deux, ou lancé vers la fenêtre (et depuis la fenêtre) */}
      {doing && live && !flight && (
        <span className="pointer-events-none absolute" style={{ left: `${live.to.at.x + live.side * 4 * live.to.at.k - 6 * s}%`, bottom: `${live.to.at.y + 30}%`, width: `${12 * s}%`, zIndex: 10 }}>
          {[0, 1, 2].map((n) => (
            <img
              key={`${scene!.id}${n}`}
              src={`./art/${SCENE_ART[doing] ?? 'geste-coeur'}.webp`}
              alt=""
              className="absolute left-0 top-0 w-full"
              style={{ animation: `jaillit 1.5s ease-out ${n * 0.35}s both`, ['--jx' as string]: `${(n - 1) * 60}%` }}
            />
          ))}
        </span>
      )}
      {doing && flight &&
        [0, 1, 2].map((n) => (
          <img
            key={`${scene!.id}v${n}`}
            src={`./art/${SCENE_ART[doing] ?? 'geste-coeur'}.webp`}
            alt=""
            className="pointer-events-none absolute"
            style={{
              width: `${(n === 1 ? 11 : 8) * s}%`,
              zIndex: 10,
              animation: `envoi 1.5s ease-in-out ${n * 0.4}s both`,
              ['--x0' as string]: `${flight.x0 + (n - 1) * 2}%`,
              ['--y0' as string]: `${flight.y0}%`,
              ['--x1' as string]: `${flight.x1 + (n - 1) * 3}%`,
              ['--y1' as string]: `${flight.y1 + (n - 1) * 1.5}%`,
            }}
          />
        ))}

      {extra > 0 && (
        // au pied de la maison, au-dessus de l'animal et à gauche des derniers (la famille de 12, 22 déc.)
        <span aria-label={`et ${extra} autres`} role="img" className="absolute bottom-[22%] left-[69%] flex h-[30px] w-[30px] -translate-x-1/2 items-center justify-center rounded-full bg-white/90 text-[12px] font-semibold text-encre shadow-[0_2px_8px_rgba(29,26,43,0.2)]" style={{ zIndex: 8 }}>
          +{extra}
        </span>
      )}
    </>
  )
}
