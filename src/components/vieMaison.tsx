import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { aLEcran, animable } from '../lib/animer'
import { gesteDe } from '../lib/gestesPersos'
import { ou as ouAller } from '../lib/vieLibre'
import { chemin, choisir, idees, pourUnCalin, trajet, type Acteur, type Idee, type Lieu, type Objet } from '../lib/vieMaison'
import type { Ordre } from './PersoVivant'
import type { VieLibre } from './vieLibre'

// L'accueil, comme une vraie maison (Elisa, 26 déc. 2026 : « tout le monde vit et ça fait vrai »). Deux moments à la fois au
// plus : quelqu'un traverse le jardin pour aller voir quelqu'un, caresser l'animal ou courir avec lui, puis revient à sa place (on
// retrouve toujours chacun au même endroit pour le toucher). Pendant ce temps, l'animal a sa vie à lui, et les autres font
// leurs gestes. Ce qui peut arriver : lib/vieMaison.ts.

export type Moment = Idee & { id: number; etape: 'aller' | 'la' | 'retour'; /** le temps du trajet, en secondes */ s: number; /** le détour derrière les autres, à l'aller puis au retour (lib/vieMaison.ts, chemin) */ via: Lieu[]; viaRetour: Lieu[]; /** c'est moi qui l'ai demandé, en touchant l'animal */ voulu?: boolean }
export type VieMaison = { moments: Moment[]; /** les gestes du moment, par personne */ ordres: Record<string, Ordre>
  /** j'ai touché l'animal : mon personnage vient lui faire un câlin, et `arrive` quand il est là ; faux s'il ne peut pas venir */
  venir: (id: string, animal: { x: number; large: number }, arrive: () => void) => boolean }

/** On court avec lui : il s'arrête juste après, dans son couloir (en % du décor). */
const ouTrotte = (a: { base: number; large: number; arrets: [number, number] }, i: Idee) => Math.max(a.base + a.arrets[0] * a.large, Math.min(a.base + a.arrets[1] * a.large, i.vers.x + i.cote * 11))

/** `animal` : où il est assis dans le décor (% de la largeur), sa largeur, et sa vie. */
export function useVieMaison({ actif, acteurs, animal, fleurs, objets, racine, caresser }: {
  actif: boolean
  acteurs: Acteur[]
  animal: { base: number; large: number; zone: [number, number]; /** où il se pose, sans rien cacher */ arrets: [number, number]; vie: VieLibre } | null
  fleurs: number | null
  /** sa niche, la boîte aux lettres : on ne s'arrête pas devant */ objets: Objet[]
  racine: RefObject<HTMLElement>
  /** l'animal qu'on caresse ferme les yeux */ caresser: () => void
}): VieMaison {
  const [moments, setMoments] = useState<Moment[]>([])
  const [ordres, setOrdres] = useState<Record<string, Ordre>>({})
  const vu = useRef({ acteurs, animal, fleurs, objets, caresser })
  vu.current = { acteurs, animal, fleurs, objets, caresser }
  /** l'animal est pris (on vient le caresser, on court avec lui) : il ne part pas ailleurs */
  const pris = useRef(false)
  /** où l'animal sera quand il aura fini de trotter, en % du décor */
  const vise = useRef<number | null>(null)
  /** ceux qui sont déjà dans un moment, et lequel */
  const occupes = useRef(new Map<string, number>())

  const enCours = useRef(moments)
  enCours.current = moments
  const marche = useRef(actif)
  marche.current = actif
  const attentes = useRef(new Set<number>())
  const plusTard = useCallback((f: () => void, s: number) => {
    const t = window.setTimeout(() => (attentes.current.delete(t), f()), s * 1000)
    attentes.current.add(t)
  }, [])

  /** il a fini ce moment-là (s'il n'est pas déjà parti pour un autre) */
  const libre = useCallback((id: string, moment: number) => {
    if (occupes.current.get(id) === moment) occupes.current.delete(id)
  }, [])

  /** là où sont les autres, pour ne pas leur marcher dessus en chemin : à leur place, ou là où ils sont allés ;
   *  et l'animal, quand on ne va pas vers lui (Elisa, 27 déc. : « ils se marchent dessus ») */
  const obstacles = useCallback((qui: string, quoi?: Idee['quoi']): Lieu[] => {
    const { acteurs: gens, animal: a } = vu.current
    const la = gens.filter((g) => g.id !== qui && g.ou !== 'fenetre').map((g) => {
      const m = enCours.current.find((q) => q.qui === g.id)
      return m && m.etape !== 'retour' ? m.vers : g
    })
    if (a && quoi !== 'caresse' && quoi !== 'course') la.push({ x: a.base + a.vie.ou.current * a.large, y: 1.5, k: 1 })
    return la
  }, [])

  const venir = useCallback((id: string, a: { x: number; large: number }, arrive: () => void) => {
    const moi = vu.current.acteurs.find((g) => g.id === id)
    if (!marche.current || !animable() || enCours.current.some((m) => m.qui === id && m.voulu)) return false
    // il était parti ailleurs ? il laisse, et vient de là où il en est
    const scene = racine.current?.getBoundingClientRect(), lui = racine.current?.querySelector(`[data-lui="${CSS.escape(id)}"]`)?.getBoundingClientRect()
    const ici = moi && scene && lui && scene.width ? { ...moi, x: ((lui.left + lui.width / 2 - scene.left) / scene.width) * 100 } : moi
    const i = pourUnCalin(ici, a, vu.current.acteurs, enCours.current.filter((m) => m.qui !== id && m.etape !== 'retour').map((m) => m.vers), vu.current.objets)
    if (!moi || !ici || !i) return false
    const n = Date.now() + Math.random()
    const via = chemin(ici, i.vers, obstacles(id, 'caresse')), s = trajet(ici, i.vers, true, via)
    const change = (q: Partial<Moment>) => setMoments((l) => l.map((m) => (m.id === n ? { ...m, ...q } : m)))
    occupes.current.set(id, n)
    pris.current = true
    setMoments((l) => [...l.filter((m) => m.qui !== id), { ...i, id: n, etape: 'aller', s, via, viaRetour: [], voulu: true }])
    plusTard(() => {
      change({ etape: 'la' })
      setOrdres((o) => ({ ...o, [id]: { geste: 'calin', cote: i.cote, n: `${n}a` } }))
      arrive()
      plusTard(() => {
        pris.current = false
        // le retour se recalcule là, avec les gens là où ils sont maintenant
        const viaRetour = chemin(i.vers, moi, obstacles(id)), retour = trajet(i.vers, moi, false, viaRetour)
        change({ etape: 'retour', s: retour, viaRetour })
        plusTard(() => {
          setMoments((l) => l.filter((m) => m.id !== n))
          libre(id, n)
        }, retour + 0.1)
      }, gesteDe('calin').duree / 1000 + 0.15)
    }, s + 0.05)
    return true
  }, [plusTard, libre, racine, obstacles])

  // les proches, un moment après l'autre
  useEffect(() => {
    if (!actif || !animable()) return
    const minuteurs = attentes.current
    let avant: Idee | null = null
    let n = 0
    const change = (id: number, etape: Moment['etape'] | null, plus: Partial<Moment> = {}) => setMoments((l) => (etape ? l.map((m) => (m.id === id ? { ...m, etape, ...plus } : m)) : l.filter((m) => m.id !== id)))
    const tour = () => {
      const { acteurs: gens, animal: a, fleurs: f } = vu.current
      if (!aLEcran(racine.current)) return plusTard(tour, 1.2)
      const x = a && !a.vie.occupe && !pris.current ? a.base + a.vie.ou.current * a.large : null
      const pr = occupes.current
      const prises = enCours.current.filter((m) => m.etape !== 'retour').map((m) => m.vers)
      // il trotte, ou quelqu'un s'en occupe : personne ne va se mettre là où il est (où il s'arrêtera)
      if (a && x === null) prises.push({ x: a.vie.occupe && vise.current !== null ? vise.current : a.base + a.vie.ou.current * a.large, y: 0, k: 1 })
      const libres = idees(gens, x === null || !a ? null : { x, large: a.large }, f, prises, vu.current.objets).filter((q) => q.quoi !== 'course' || !a || Math.abs(ouTrotte(a, q) - q.vers.x) > 8).filter((q) => !pr.has(q.qui) && !(q.avec && pr.has(q.avec)) && (q.quoi !== 'danse' || !pr.size))
      const i = choisir(libres, avant, Math.random())
      if (!i) return plusTard(tour, 1.6)
      avant = i
      const id = Date.now() + Math.random()
      const qui = gens.find((g) => g.id === i.qui)
      // leurs gestes, l'un après l'autre ; rend le temps que ça prend
      const gestes = (): number => {
        let t = 0
        for (const [lui, autre] of i.temps) {
          const d = Math.max(lui ? gesteDe(lui).duree : 0, autre ? gesteDe(autre).duree : 0) / 1000
          plusTard(() => {
            // on l'a appelé ailleurs entre-temps
            if (i.qui && pr.get(i.qui) !== id) return
            const k = `${id}-${n++}`
            setOrdres((o) => ({
              ...o,
              ...(lui && i.qui ? { [i.qui]: { geste: lui, cote: i.cote, n: `${k}a` } } : {}),
              // celui qu'on vient voir répond un instant après
              ...(autre && i.avec ? { [i.avec]: { geste: autre, cote: (i.cote * -1) as 1 | -1, n: `${k}b`, attente: 280 } } : {}),
            }))
          }, t)
          t += d
        }
        return t
      }
      if (i.quoi === 'danse' || !qui) {
        // tout le monde danse, chacun part quand il veut (Elisa, 27 déc. : pas tous en même temps, pas en cascade régulière) :
        // décalage tiré au hasard, côté au hasard, et l'un ou l'autre applaudit ou saute de joie au lieu de danser
        const joyeux = gens.filter((g) => !g.triste && !g.retenu)
        joyeux.forEach((g) => pr.set(g.id, id))
        plusTard(() => joyeux.forEach((g) => libre(g.id, id)), 4.6)
        setOrdres(Object.fromEntries(joyeux.map((g): [string, Ordre] => [g.id, { geste: g.ou === 'fenetre' ? 'applaudit' : Math.random() < 0.22 ? (Math.random() < 0.5 ? 'applaudit' : 'joie') : 'danse', cote: Math.random() < 0.5 ? 1 : -1, n: `${id}-${g.id}`, attente: Math.random() * 900 }])))
        return plusTard(tour, 5.2 + Math.random() * 1.6)
      }
      const court = i.quoi === 'course'
      const via = chemin(qui, i.vers, obstacles(i.qui, i.quoi)), s = trajet(qui, i.vers, court, via)
      if (a && (i.quoi === 'caresse' || court)) pris.current = true
      if (a && court) {
        vise.current = ouTrotte(a, i)
        a.vie.trotter((vise.current - a.base) / a.large)
      }
      const eux = [i.qui, i.avec].filter((q): q is string => !!q)
      eux.forEach((q) => pr.set(q, id))
      setMoments((l) => [...l, { ...i, id, etape: 'aller', s, via, viaRetour: [] }])
      plusTard(() => {
        change(id, 'la')
        if (i.quoi === 'caresse' && pr.get(i.qui) === id) plusTard(() => vu.current.caresser(), 0.35)
        plusTard(() => {
          if ((i.quoi === 'caresse' || court) && !enCours.current.some((m) => m.voulu && m.etape !== 'retour')) pris.current = false
          // le retour se recalcule là, avec les gens là où ils sont maintenant
          const viaRetour = chemin(i.vers, qui, obstacles(i.qui)), retour = trajet(i.vers, qui, court, viaRetour)
          change(id, 'retour', { s: retour, viaRetour })
          if (i.avec) libre(i.avec, id)
          plusTard(() => {
            change(id, null)
            libre(i.qui, id)
            plusTard(tour, 0.7 + Math.random() * 1.9)
          }, retour + 0.1)
        }, gestes() + 0.15)
      }, s + 0.05)
    }
    const pr = occupes.current
    plusTard(tour, 1.4 + Math.random() * 0.6)
    // un deuxième moment en même temps, quand la maison est assez pleine
    if (vu.current.acteurs.length > 2) plusTard(tour, 4.2 + Math.random())
    return () => {
      minuteurs.forEach((t) => window.clearTimeout(t))
      minuteurs.clear()
      pris.current = false
      pr.clear()
      setMoments([])
      setOrdres({})
    }
  }, [actif, racine, plusTard, libre, obstacles])

  // l'animal, de son côté
  const la = !!animal
  useEffect(() => {
    if (!actif || !la || !animable()) return
    let t = 0
    let tour = 0
    const suite = (attente: number) => {
      t = window.setTimeout(() => {
        const a = vu.current.animal
        if (!a || pris.current || a.vie.occupe || !aLEcran(racine.current)) return suite(1100)
        const vers = ouAller(a.vie.ou.current, a.arrets, Math.random(), 0.5), x = a.base + vers * a.large
        // quelqu'un s'est arrêté là : il attend que la place se libère
        if (enCours.current.some((m) => m.etape !== 'retour' && m.vers.y < 10 && Math.abs(m.vers.x - x) < 8.5)) return suite(1100)
        vise.current = x
        // une fois sur trois, un papillon passe (sa vidéo : pas trop souvent, pour la batterie)
        const papillon = tour++ % 3 === 0
        // presque pas de place où aller (à quatre dans le jardin) : il reste assis, et attend le papillon
        if (!papillon && Math.abs(vers - a.vie.ou.current) < 0.3) return suite(2400)
        const d = papillon ? a.vie.sortir(vers, true) : a.vie.trotter(vers)
        suite(d * 1000 + 2000 + Math.random() * 3200)
      }, attente)
    }
    suite(2600)
    return () => window.clearTimeout(t)
  }, [actif, la, racine])

  return { moments, ordres, venir }
}

/** Le moment où quelqu'un se déplace. */
export const sonMoment = (moments: Moment[], id: string) => moments.find((m) => m.qui === id) ?? null
/** Où il est : à sa place, ou là où il est allé. */
export const ouEst = (m: Moment | null, place: Lieu): Lieu => (m && m.etape !== 'retour' ? m.vers : place)
