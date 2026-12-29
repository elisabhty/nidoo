import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { aLEcran, animable } from '../lib/animer'
import { gesteDe } from '../lib/gestesPersos'
import { ou as ouAller } from '../lib/vieLibre'
import { bande, ceuxDe, choisir, idees, LARGE, place, pourUnCalin, trajet, type Acteur, type Animal, type Bande, type Idee, type Lieu, type Objet } from '../lib/vieMaison'
import type { Ordre } from './PersoVivant'
import type { VieLibre } from './vieLibre'

// L'accueil, comme une vraie maison (Elisa, 26 déc. 2026 : « tout le monde vit et ça fait vrai »). Deux moments à la fois au
// plus : quelqu'un traverse le jardin pour aller voir quelqu'un, caresser l'animal ou courir avec lui, puis revient à sa place (on
// retrouve toujours chacun au même endroit pour le toucher). Pendant ce temps, l'animal a sa vie à lui, et les autres font
// leurs gestes. Ce qui peut arriver : lib/vieMaison.ts. Celui qui part réserve son bout de jardin, du départ à l'arrivée, jusqu'à
// ce qu'il soit rentré : personne d'autre n'y passe, l'animal non plus (Elisa, 27 déc. : « pas des fantômes à se marcher dessus »).

export type Moment = Idee & { id: number; etape: 'aller' | 'la' | 'retour'; /** le temps du trajet, en secondes ; 0 : il est déjà là */ s: number; /** c'est moi qui l'ai demandé, en touchant l'animal */ voulu?: boolean }
export type VieMaison = { moments: Moment[]; /** les gestes du moment, par personne */ ordres: Record<string, Ordre>
  /** j'ai touché l'animal : mon personnage vient lui faire un câlin, et `arrive` quand il est là ; faux s'il ne peut pas venir */
  venir: (id: string, animal: { x: number; large: number }, arrive: () => void) => boolean }

/** `animal` : où il est assis dans le décor (% de la largeur), sa largeur, et sa vie. `dispo` : il ne dort pas, on ne s'en occupe pas. */
export function useVieMaison({ actif, acteurs, animal, fleurs, objets, racine, caresser }: {
  actif: boolean
  acteurs: Acteur[]
  animal: { base: number; large: number; zone: [number, number]; /** où il se pose, sans rien cacher */ arrets: [number, number]; vie: VieLibre; dispo: boolean } | null
  fleurs: number | null
  /** sa niche, la boîte aux lettres : on ne s'arrête pas devant */ objets: Objet[]
  racine: RefObject<HTMLElement>
  /** l'animal qu'on caresse ferme les yeux */ caresser: () => void
}): VieMaison {
  const [moments, setMoments] = useState<Moment[]>([])
  const [ordres, setOrdres] = useState<Record<string, Ordre>>({})
  const vu = useRef({ acteurs, animal, fleurs, objets, caresser })
  vu.current = { acteurs, animal, fleurs, objets, caresser }
  /** l'animal est pris (on vient le caresser, on court avec lui), et par quels moments : il ne part pas ailleurs */
  const tenu = useRef(new Set<number>())
  /** là où l'animal est en train de passer, en % du décor, et jusqu'à quand (ms) */
  const piste = useRef<{ par: Bande; fin: number }>({ par: [0, 0], fin: 0 })
  /** les bouts de jardin pris, par moment */
  const reserves = useRef(new Map<number, Bande>())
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

  /** l'animal, dans le décor : là où il est, par où il passe, et où il se pose (en %) */
  const lAnimal = useCallback((): Animal | null => {
    const a = vu.current.animal
    if (!a) return null
    const enDecor = ([g, d]: [number, number]): Bande => [a.base + g * a.large, a.base + d * a.large]
    return { x: a.base + a.vie.ou.current * a.large, large: a.large, zone: enDecor(a.zone), arrets: enDecor(a.arrets), fixe: tenu.current.size > 0 }
  }, [])
  /** il vient jusque-là : le temps que ça prend (s), 0 s'il y est déjà à un cheveu près, null s'il ne peut pas */
  const appeler = (x: number, calin = false): number | null => {
    const a = vu.current.animal
    if (!a) return null
    const vers = (x - a.base) / a.large
    return Math.abs(vers - a.vie.ou.current) < 0.1 ? 0 : a.vie.trotter(vers, calin) || null
  }
  /** tout ce qui est pris en ce moment, sauf par un moment */
  const prises = useCallback((sauf?: number) => [...reserves.current].filter(([n]) => n !== sauf).map(([, b]) => b), [])
  /** il part : son bout de jardin, et celui de l'animal s'il bouge avec lui */
  const reserver = (n: number, i: Idee, de: { x: number }[], a: Animal | null) => {
    const l = [i.vers.x, ...de.map((q) => q.x), ...(a && i.animalVers !== undefined ? [a.x, i.animalVers] : [])]
    reserves.current.set(n, [Math.min(...l), Math.max(...l)])
  }
  const rendre = useCallback((n: number) => (reserves.current.delete(n), tenu.current.delete(n)), [])

  const venir = useCallback((id: string, ou: { x: number; large: number }, arrive: () => void) => {
    const moi = vu.current.acteurs.find((g) => g.id === id), avant = enCours.current.find((m) => m.qui === id)
    if (!marche.current || !animable() || avant?.voulu) return false
    // il était parti ailleurs ? il laisse, et vient de là où il en est
    const scene = racine.current?.getBoundingClientRect(), lui = racine.current?.querySelector(`[data-lui="${CSS.escape(id)}"]`)?.getBoundingClientRect()
    const ici = moi && avant && scene && lui && scene.width ? { ...moi, x: ((lui.left + lui.width / 2 - scene.left) / scene.width) * 100, y: avant.etape === 'la' ? avant.vers.y : moi.y } : moi
    const a: Animal = { ...lAnimal(), ...ou, fixe: [...tenu.current].some((n) => n !== avant?.id) }
    const i = pourUnCalin(ici, a, vu.current.acteurs, prises(avant?.id), vu.current.objets)
    if (!moi || !ici || !i) return false
    // quelqu'un est entre eux deux : l'animal vient à lui
    const trotte = i.animalVers === undefined ? 0 : appeler(i.animalVers, true)
    if (trotte === null) return false
    const n = Date.now() + Math.random(), s = trajet(ici, i.vers, true)
    const change = (q: Partial<Moment>) => setMoments((l) => l.map((m) => (m.id === n ? { ...m, ...q } : m)))
    if (avant) rendre(avant.id)
    occupes.current.set(id, n)
    tenu.current.add(n)
    reserver(n, i, [ici, moi], a)
    setMoments((l) => [...l.filter((m) => m.qui !== id), { ...i, id: n, etape: 'aller', s, voulu: true }])
    plusTard(() => {
      change({ etape: 'la' })
      setOrdres((o) => ({ ...o, [id]: { geste: 'calin', cote: i.cote, n: `${n}a` } }))
      arrive()
      plusTard(() => {
        tenu.current.delete(n)
        const retour = trajet(i.vers, moi)
        change({ etape: 'retour', s: retour })
        plusTard(() => {
          setMoments((l) => l.filter((m) => m.id !== n))
          rendre(n)
          libre(id, n)
        }, retour + 0.1)
      }, gesteDe('calin').duree / 1000 + 0.15)
    }, Math.max(s, trotte) + 0.05)
    return true
  }, [plusTard, libre, racine, lAnimal, prises, rendre])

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
      const pr = occupes.current, lui = lAnimal(), pris = prises()
      // on va le voir s'il est là, tranquille ; deux à la fois, un de chaque côté. Il court, il dort, on s'en occupe : on n'y va pas, et
      // on ne passe pas dessus
      const file = Date.now() < piste.current.fin, dispo = !!a?.dispo && !a.vie.occupe && !file && !enCours.current.some((m) => m.quoi === 'course')
      if (lui && !dispo) pris.push(a!.vie.occupe || file ? piste.current.par : place(lui))
      const libres = idees(gens, dispo ? lui : null, f, pris, vu.current.objets).filter((q) => !ceuxDe(q).some((g) => pr.has(g)) && (q.quoi !== 'danse' || !pr.size))
      const i = choisir(libres, avant, Math.random())
      if (!i) return plusTard(tour, 1.6)
      avant = i
      const id = Date.now() + Math.random()
      const qui = gens.find((g) => g.id === i.qui)
      // ceux qui le suivent : chacun regarde autour de lui à son moment, pas tous le même geste
      const suivants = (i.suite ?? []).map((q) => ({ ...q, geste: (['regarde', 'etire', 'coucou'] as const)[Math.floor(Math.random() * 3)], attente: 300 + Math.random() * 1500, de: gens.find((g) => g.id === q.qui)! }))
      // leurs gestes, l'un après l'autre ; rend le temps que ça prend
      const gestes = (): number => {
        let t = 0
        if (suivants.length) setOrdres((o) => ({ ...o, ...Object.fromEntries(suivants.map((q): [string, Ordre] => [q.qui, { geste: q.geste, cote: i.cote, n: `${id}-${q.qui}`, attente: q.attente }])) }))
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
        setOrdres(Object.fromEntries(joyeux.map((g): [string, Ordre] => [g.id, { geste: Math.random() < 0.22 ? (Math.random() < 0.5 ? 'applaudit' : 'joie') : 'danse', cote: Math.random() < 0.5 ? 1 : -1, n: `${id}-${g.id}`, attente: Math.random() * 900 }])))
        return plusTard(tour, 5.2 + Math.random() * 1.6)
      }
      const court = i.quoi === 'course'
      const s = trajet(qui, i.vers, court)
      const trotte = i.animalVers === undefined ? 0 : appeler(i.animalVers)
      // il devait bouger, et il ne peut pas : on n'y va pas non plus
      if (trotte === null) return plusTard(tour, 0.8)
      if (lui && trotte) piste.current = { par: bande(lui, { x: i.animalVers! }), fin: Date.now() + trotte * 1000 + 80 }
      reserver(id, i, [qui, ...suivants.flatMap((q) => [q.de, q.vers])], lui)
      if (a && (i.quoi === 'caresse' || court)) tenu.current.add(id)
      const eux = ceuxDe(i)
      eux.forEach((q) => pr.set(q, id))
      setMoments((l) => [...l, { ...i, id, etape: 'aller', s }, ...suivants.map((q): Moment => ({ ...i, id, qui: q.qui, vers: q.vers, suite: undefined, etape: 'aller', s }))])
      plusTard(() => {
        change(id, 'la')
        if (i.quoi === 'caresse' && pr.get(i.qui) === id) plusTard(() => vu.current.caresser(), 0.35)
        plusTard(() => {
          tenu.current.delete(id)
          const retour = trajet(i.vers, qui, court)
          change(id, 'retour', { s: retour })
          if (i.avec) libre(i.avec, id)
          plusTard(() => {
            change(id, null)
            rendre(id)
            for (const q of [i.qui, ...suivants.map((x) => x.qui)]) libre(q, id)
            plusTard(tour, 0.7 + Math.random() * 1.9)
          }, retour + 0.1)
        }, gestes() + 0.15)
      }, (i.quoi === 'caresse' ? Math.max(s, trotte) : s) + 0.05)
    }
    const pr = occupes.current
    plusTard(tour, 1.4 + Math.random() * 0.6)
    // un deuxième moment en même temps, quand la maison est assez pleine (à deux, ils se retrouvent autour de l'animal)
    if (vu.current.acteurs.length > (vu.current.animal ? 1 : 2)) plusTard(tour, 4.2 + Math.random())
    return () => {
      minuteurs.forEach((t) => window.clearTimeout(t))
      minuteurs.clear()
      reserves.current.clear()
      tenu.current.clear()
      pr.clear()
      setMoments([])
      setOrdres({})
    }
  }, [actif, racine, plusTard, libre, lAnimal, prises, rendre])

  // l'animal, de son côté
  const la = !!animal?.dispo
  useEffect(() => {
    if (!actif || !la || !animable()) return
    let t = 0
    let tour = 0
    let pret = Date.now() + 2600
    const suite = () => {
      t = window.setTimeout(() => {
        const a = vu.current.animal
        if (!a || tenu.current.size || a.vie.occupe || Date.now() < piste.current.fin || !aLEcran(racine.current)) return suite()
        // on l'a appelé jusque devant sa niche, ou il a couru jusque-là : il rentre tout de suite, il ne la cache pas
        const de = a.vie.ou.current, rentre = de < a.arrets[0] - 0.1 || de > a.arrets[1] + 0.1
        if (!rentre && Date.now() < pret) return suite()
        const pose = (x: number) => Math.max(a.arrets[0], Math.min(a.arrets[1], x)), vers = rentre ? pose(de) : pose(ouAller(de, a.arrets, Math.random(), 0.5))
        const enDecor = (g: number, d: number): Bande => [a.base + g * a.large, a.base + d * a.large]
        // quelqu'un marche ou s'est arrêté par là : il attend que la place se libère
        const barre = ([g, d]: Bande) => prises().some(([c, e]) => e > g - LARGE && c < d + LARGE)
        // une fois sur trois, un papillon passe (sa vidéo : pas trop souvent, pour la batterie) : il court partout dans son couloir
        const partout = enDecor(Math.min(de, a.zone[0]), Math.max(de, a.zone[1])), papillon = !rentre && tour % 3 === 0 && !barre(partout)
        const par = papillon ? partout : bande({ x: enDecor(de, de)[0] }, { x: enDecor(vers, vers)[0] })
        if (barre(par)) return suite()
        if (!rentre) tour++
        // presque pas de place où aller (à quatre dans le jardin) : il reste assis, et attend le papillon
        if (!papillon && Math.abs(vers - de) < (rentre ? 0.06 : 0.3)) { pret = Date.now() + 2400; return suite() }
        const d = papillon ? a.vie.sortir(vers, true) : a.vie.trotter(vers)
        piste.current = { par, fin: Date.now() + d * 1000 + 80 }
        pret = Date.now() + d * 1000 + 2000 + Math.random() * 3200
        suite()
      }, 550)
    }
    suite()
    return () => window.clearTimeout(t)
  }, [actif, la, racine, prises])

  return { moments, ordres, venir }
}

/** Le moment où quelqu'un se déplace. */
export const sonMoment = (moments: Moment[], id: string) => moments.find((m) => m.qui === id) ?? null
/** Où il est : à sa place, ou là où il est allé. */
export const ouEst = (m: Moment | null, place: Lieu): Lieu => (m && m.etape !== 'retour' ? m.vers : place)
