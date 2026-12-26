import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { aLEcran, animable, arreterPistes, jouerPistes, montrer, suivant } from '../lib/animer'
import { gesteAnimal, HABITUDES, REVES, type NomGesteAnimal, type PartieAnimal } from '../lib/gestesAnimaux'
import { charger } from '../lib/habille'
import { MEMBRES_ANIMAUX, type MembreAnimal } from '../lib/membresAnimaux'
import type { Piece } from '../lib/marionnettes'
import { Morceau, useLargeur } from './morceau'

// Le compagnon qui bouge pour de vrai (Elisa, 25 déc. 2026 : « faire bouger les animaux ») : sa tête penche, ses oreilles
// frémissent, sa queue bat, ses ailes s'ouvrent, il cligne des yeux. Ses morceaux, et ses yeux fermés, viennent de son propre
// dessin (scripts/banc/animaux_membres.py) : au repos, c'est lui, au pixel près. Ce qu'il porte suit la bonne partie : le
// bonnet va avec la tête, le nœud et le bandana restent au cou, le pull est sur le corps.

const pretes = new Map<string, HTMLImageElement>()
/** Les planches d'une espèce (et de son pull) : null tant qu'elles ne sont pas là, ou si on ne doit pas animer (endormi, il
 *  ne bouge pas : elles servent quand même, pour ses yeux fermés). */
export function usePlanches(species: string, pull: boolean, vit: boolean, dort = false): { tout: HTMLImageElement; corps: HTMLImageElement } | null {
  const a = `./art/vie/${species}.webp`, b = pull ? `./art/vie/${species}-pull.webp` : a
  const [, encore] = useState(0)
  const actif = vit && !!MEMBRES_ANIMAUX[species] && (dort || animable())
  useEffect(() => {
    if (!actif) return
    let live = true
    for (const u of new Set([a, b])) {
      if (pretes.has(u)) continue
      charger(u)
        .then((im) => (im.decode ? im.decode().catch(() => {}).then(() => im) : im))
        .then((im) => {
          pretes.set(u, im)
          if (live) encore((n) => n + 1)
        })
        .catch(() => {
          /* son dessin fixe reste */
        })
    }
    return () => {
      live = false
    }
  }, [a, b, actif])
  const tout = pretes.get(a), corps = pretes.get(b)
  return actif && tout && corps ? { tout, corps } : null
}

export type OrdreAnimal = { geste: NomGesteAnimal; n: string | number }

const sens = (p: PartieAnimal): 1 | -1 => (p === 'oreilleG' || p === 'aileD' ? -1 : 1)

export function PetVivant({ species, planches, pull = false, dort = false, immobile = false, bonnet = false, ordre, auCou, surLaTete }: {
  species: string
  planches: { tout: HTMLImageElement; corps: HTMLImageElement }
  pull?: boolean
  /** il dort, les yeux fermés : il respire, et il rêve */
  dort?: boolean
  /** il se remet droit et ne bouge plus (sa vidéo va partir de là) */
  immobile?: boolean
  /** un bonnet tient ses oreilles */
  bonnet?: boolean
  ordre?: OrdreAnimal | null
  /** le nœud, le bandana : devant le corps, sous le menton */
  auCou?: ReactNode
  /** son bonnet : il suit la tête */
  surLaTete?: ReactNode
}) {
  const M = MEMBRES_ANIMAUX[species]
  const boite = useRef<HTMLSpanElement>(null)
  const refs = useRef<Partial<Record<PartieAnimal, HTMLSpanElement | null>>>({})
  const menton = useRef<HTMLSpanElement>(null)
  const fermes = useRef<HTMLCanvasElement>(null), plisses = useRef<HTMLCanvasElement>(null)
  const largeur = useLargeur(boite)
  const occupe = useRef(0)
  const membres = useRef((): Record<PartieAnimal, (HTMLElement | null)[]> => {
    const el = (p: PartieAnimal) => [refs.current[p] ?? null]
    return { corps: el('corps'), tete: [...el('tete'), menton.current], oreilleG: el('oreilleG'), oreilleD: el('oreilleD'), queue: el('queue'), aileG: el('aileG'), aileD: el('aileD') }
  })
  const jouer = useRef((nom: NomGesteAnimal, cote: 1 | -1) => {
    if (!animable()) return 0
    const mv = gesteAnimal(nom, cote, species)
    jouerPistes(membres.current(), mv.pistes, mv.duree, sens)
    for (const [oeil, r] of [['dort', fermes], ['rit', plisses]] as const) montrer(r.current, (mv.yeux ?? []).filter((y) => y[2] === oeil).map(([a, b]) => [a, b]), mv.duree)
    occupe.current = performance.now() + mv.duree
    return mv.duree
  })
  useEffect(() => {
    if (!immobile) return
    arreterPistes(membres.current())
    for (const r of [fermes, plisses]) montrer(r.current, [], 0)
    occupe.current = 0
  }, [immobile])
  useEffect(() => {
    if (ordre) jouer.current(ordre.geste, Math.random() < 0.5 ? 1 : -1)
  }, [ordre?.n]) // eslint-disable-line react-hooks/exhaustive-deps
  // il cligne des yeux
  useEffect(() => {
    if (dort || immobile) return
    let t = 0
    const suite = (attente: number) => {
      t = window.setTimeout(() => {
        const encore = Math.random() < 0.2
        if (performance.now() > occupe.current && aLEcran(boite.current)) fermes.current?.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 130 })
        suite(encore ? 280 : 2400 + Math.random() * 3400)
      }, attente)
    }
    suite(1200 + Math.random() * 2200)
    return () => window.clearTimeout(t)
  }, [dort, immobile])
  // de temps en temps, un geste à lui ; endormi, il rêve : une oreille frémit, sa queue remue, il cale mieux sa tête (Elisa, 26 déc.)
  useEffect(() => {
    if (immobile) return
    let dernier: NomGesteAnimal | null = null
    let t = 0
    const suite = (attente: number) => {
      t = window.setTimeout(() => {
        if (!aLEcran(boite.current) || performance.now() < occupe.current) return suite(1200)
        const g = suivant(dort ? REVES[species] ?? REVES.chat : HABITUDES[species] ?? HABITUDES.chat, dernier, Math.random())
        dernier = g
        suite(jouer.current(g, Math.random() < 0.5 ? 1 : -1) + (dort ? 1800 + Math.random() * 3600 : 1100 + Math.random() * 2600))
      }, attente)
    }
    suite(900 + Math.random() * 1500)
    return () => window.clearTimeout(t)
  }, [species, dort, immobile])

  const calque = 'absolute inset-0 block'
  const pivot = (q?: Piece): CSSProperties => ({ transformOrigin: q ? `${q.px * 100}% ${q.py * 100}%` : '50% 95%' })
  const membre = (nom: MembreAnimal & PartieAnimal) =>
    M[nom] && (
      <span ref={(e) => (refs.current[nom] = e)} className={calque} style={pivot(M[nom])}>
        <Morceau planche={planches.tout} piece={M[nom]} largeur={largeur} />
      </span>
    )
  return (
    <span ref={boite} className={calque}>
      <span ref={(e) => (refs.current.corps = e)} className={calque} style={pivot(M.corps)}>
        {membre('queue')}
        <span className={calque}>
          <Morceau planche={planches.corps} piece={pull ? M.pull : M.corps} largeur={largeur} />
        </span>
        {/* en pull, les ailes sont dans les manches */}
        {!pull && membre('aileG')}
        {!pull && membre('aileD')}
        {/* l'ombre et les poils de son menton, sur son corps ou sur son pull : ils suivent la tête, sous le nœud et le bandana */}
        <span ref={menton} className={calque} style={pivot(M.tete)}>
          <Morceau planche={planches.corps} piece={pull ? M.mentonPull : M.menton} largeur={largeur} />
        </span>
        {auCou}
        <span ref={(e) => (refs.current.tete = e)} className={calque} style={pivot(M.tete)}>
          {/* ses oreilles sont derrière sa tête, et continuent dessous : elles se couchent sans ouvrir de jour */}
          {bonnet ? (
            <>
              <Morceau planche={planches.tout} piece={M.oreilleG} largeur={largeur} />
              <Morceau planche={planches.tout} piece={M.oreilleD} largeur={largeur} />
            </>
          ) : (
            <>
              {membre('oreilleG')}
              {membre('oreilleD')}
            </>
          )}
          <Morceau planche={planches.tout} piece={M.tete} largeur={largeur} />
          <Morceau planche={planches.tout} piece={M.dort} largeur={largeur} refer={fermes} className={dort ? '' : 'opacity-0'} />
          <Morceau planche={planches.tout} piece={M.rit} largeur={largeur} refer={plisses} className="opacity-0" />
          {surLaTete}
        </span>
      </span>
    </span>
  )
}
