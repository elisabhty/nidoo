import { useCallback, useEffect, useId, useRef, type CSSProperties } from 'react'
import { attenteGeste, gesteSuivant, MOUVEMENTS, type Geste } from '../lib/gestes'
import { animal, boiteHabit, boiteImage, contourTete, depasse, dessinDe, HABITS, type Boite } from '../lib/habitsAnimaux'
import { PAUPIERES } from '../lib/paupieres'
import type { Pet } from '../lib/types'
import { PetVivant, usePlanches, type OrdreAnimal } from './petVivant'

// Le compagnon dessiné, avec ce qu'il porte. Jusqu'au 26 novembre 2026 l'habit était simplement posé par-dessus,
// d'après trois repères approximatifs : le nœud et le bandana lui couvraient la bouche, le bonnet flottait au-dessus
// de ses oreilles et sortait de l'image, le pull était un bloc plus large que lui, et chaque habit traînait son
// ombre grise (dessinée dans l'image) comme une languette blanche. Maintenant :
// - chaque animal a ses repères mesurés (lib/animaux.ts) : ses yeux, son crâne, son corps, ses pattes ;
// - ce qu'il porte au cou ou sur le corps passe SOUS son menton : sa tête est redessinée par-dessus ;
// - le bonnet et le pull sont dessinés pour chacun (22 déc. 2026, scripts/banc/compagnons_habilles.py) : avant, le même
//   bonnet pour tous (avec ses propres oreilles, en plus des siennes) et un pull plat découpé à sa forme. Maintenant ses
//   oreilles sortent du bonnet, ses pattes sortent des manches ; sa tête reste celle de son dessin, au pixel près ;
// - s'il dépasse de l'image (le pompon), l'animal et son bonnet rapetissent ensemble juste ce qu'il faut : rien ne sort
//   jamais du cadre.
// Les calculs sont dans lib/habitsAnimaux.ts (vérifiés par tests/animaux.test.mjs).

const reduit = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Il vit (lib/gestes.ts) : à poser sur une enveloppe autour de sa figure (corps) et sur son ombre (ombre), deux
 *  éléments sans autre animation CSS (sa respiration reste sur la figure elle-même). actif : il fait ses petits gestes
 *  tout seul, à partir de « debut » ms ; joie() : il saute de joie (on l'a touché). Rien quand l'iPhone demande de
 *  réduire les animations, ni quand il n'est pas à l'écran. */
export function useGestes(actif: boolean, debut = 2000) {
  const corps = useRef<HTMLSpanElement>(null)
  const ombre = useRef<HTMLSpanElement>(null)
  const dernier = useRef<Geste | null>(null)
  const faire = useCallback((g: Geste) => {
    const el = corps.current
    if (!el || reduit() || typeof el.animate !== 'function') return
    const m = MOUVEMENTS[g]
    el.getAnimations().forEach((a) => a.cancel())
    el.animate(m.cadres, { duration: m.duree, easing: 'ease-in-out' })
    const o = ombre.current
    if (o && typeof o.animate === 'function') {
      o.getAnimations().forEach((a) => a.cancel())
      if (m.ombre) o.animate(m.ombre, { duration: m.duree, easing: 'ease-in-out' })
    }
    dernier.current = g
  }, [])
  useEffect(() => {
    if (!actif || reduit()) return
    let t = 0
    const suite = (attente: number) => {
      t = window.setTimeout(() => {
        if (document.visibilityState === 'visible' && corps.current?.getClientRects().length) faire(gesteSuivant(dernier.current))
        suite(attenteGeste(Math.random()))
      }, attente)
    }
    suite(debut)
    return () => window.clearTimeout(t)
  }, [actif, debut, faire])
  return { corps, ombre, joie: () => faire('joie') }
}

const pct = (b: Boite): CSSProperties => ({ left: `${b.l * 100}%`, top: `${b.t * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` })

/** Ses paupières (Elisa, 3 déc. : « clignement des yeux ») : sur chaque œil, une paupière de la couleur de son pelage
 *  descend et remonte (cligne), ou reste baissée, avec ses cils en sourire (il dort). Rien de plus à dessiner : le
 *  milieu de ses yeux vient de lib/animaux.ts, leur taille et la couleur du pelage de lib/paupieres.ts. */
function Paupieres({ species, fermees }: { species: string; fermees: boolean }) {
  const id = useId().replace(/:/g, '')
  const p = PAUPIERES[species]
  if (!p) return null
  const a = animal(species)
  const r = p.r * 400
  // la paupière déborde un peu de l'œil, et s'efface en douceur sur le pelage (opaque jusqu'au bord de l'œil)
  const R = r * 1.24
  const haut = R * 2 + 6
  const yeux = [a.ex - a.d / 2, a.ex + a.d / 2].map((x) => [x * 400, a.ey * 400] as const)
  const anime = !fermees && !reduit()
  return (
    <svg viewBox="0 0 400 400" className="pointer-events-none absolute inset-0 block h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.haut} />
          <stop offset="1" stopColor={p.bas} />
        </linearGradient>
        <radialGradient id={`${id}d`}>
          <stop offset={r / R} stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {yeux.map(([x, y], i) => (
          <mask key={i} id={`${id}m${i}`} maskUnits="userSpaceOnUse" x={x - R} y={y - R} width={R * 2} height={R * 2}>
            <ellipse cx={x} cy={y} rx={R} ry={R} fill={`url(#${id}d)`} />
          </mask>
        ))}
      </defs>
      {yeux.map(([x, y], i) => (
        <g key={i} mask={`url(#${id}m${i})`}>
          {/* ouverte : la paupière attend au-dessus de l'œil (hors du masque, donc invisible) ; elle descend, reste un
              instant, remonte (SMIL : le même dans Safari et ailleurs) */}
          <g transform={fermees ? undefined : `translate(0 ${-haut})`}>
            {anime && (
              <animateTransform
                attributeName="transform"
                type="translate"
                values={`0 ${-haut};0 ${-haut};0 0;0 0;0 ${-haut}`}
                keyTimes="0;0.915;0.936;0.946;1"
                dur="4.6s"
                begin="1.1s"
                repeatCount="indefinite"
              />
            )}
            <rect x={x - R - 2} y={y - R - 2} width={R * 2 + 4} height={R * 2 + 4} fill={`url(#${id}p)`} />
            {/* ses cils, en sourire */}
            <path d={`M ${x - r * 0.7} ${y + r * 0.1} Q ${x} ${y + r * 0.66} ${x + r * 0.7} ${y + r * 0.1}`} stroke="#3B2A22" strokeOpacity="0.85" strokeWidth={r * 0.16} strokeLinecap="round" fill="none" />
          </g>
        </g>
      ))}
    </svg>
  )
}

export function PetFigure({ pet, className = '', style, filter, yeux = 'ouverts', ordre, immobile }: { pet: Pick<Pet, 'species' | 'outfit'>; className?: string; style?: CSSProperties; filter?: string
  /** ouverts (une vignette), cligne (il vit : il cligne, penche la tête, remue les oreilles et la queue), fermes (il dort) */
  yeux?: 'ouverts' | 'cligne' | 'fermes'
  /** un geste demandé : on le caresse, on le nourrit */
  ordre?: OrdreAnimal | null
  /** il se remet droit et attend (sa vidéo va partir de son dessin) */
  immobile?: boolean }) {
  const outfit = pet.outfit && HABITS.includes(pet.outfit) ? pet.outfit : null
  const src = dessinDe(pet.species, outfit)
  const objet = outfit ? boiteHabit(outfit, pet.species) : null
  const surLaTete = outfit === 'habit:bonnet'
  const trop = depasse(outfit, pet.species)
  const tete = `polygon(${contourTete(animal(pet.species)).map(([x, y]) => `${x * 100}% ${y * 100}%`).join(', ')})`
  const paupieres = yeux !== 'ouverts' ? <Paupieres species={pet.species} fermees={yeux === 'fermes'} /> : null
  const planches = usePlanches(pet.species, outfit === 'habit:pull', yeux !== 'ouverts', yeux === 'fermes')
  const bonnet = surLaTete && objet ? <img src={`./art/habit-bonnet-${pet.species}.webp`} alt="" className="absolute block max-w-none" style={pct(objet)} draggable={false} /> : null
  if (planches)
    return (
      <span className={`relative block aspect-square ${className}`} style={{ ...style, filter }}>
        <span className="absolute inset-0 block" style={trop ? { transform: `scale(${1 / (1 + trop)})`, transformOrigin: '50% 100%' } : undefined}>
          <PetVivant
            species={pet.species}
            planches={planches}
            pull={outfit === 'habit:pull'}
            dort={yeux === 'fermes'}
            bonnet={surLaTete}
            ordre={ordre}
            immobile={immobile}
            auCou={objet && outfit && !surLaTete ? <img src={`./art/${outfit.replace(':', '-')}.webp`} alt="" className="absolute block max-w-none" style={pct(boiteImage(outfit, objet))} draggable={false} /> : null}
            surLaTete={bonnet}
          />
        </span>
      </span>
    )
  return (
    <span className={`relative block aspect-square ${className}`} style={{ ...style, filter }}>
      <span className="absolute inset-0 block" style={trop ? { transform: `scale(${1 / (1 + trop)})`, transformOrigin: '50% 100%' } : undefined}>
        <img src={src} alt="" className="absolute inset-0 block h-full w-full" draggable={false} />
        {surLaTete && paupieres}
        {bonnet}
        {objet && outfit && !surLaTete && (
          <>
            <img src={`./art/${outfit.replace(':', '-')}.webp`} alt="" className="absolute block max-w-none" style={pct(boiteImage(outfit, objet))} draggable={false} />
            {/* sa tête repasse devant : ce qu'il porte se glisse sous son menton */}
            <img src={src} alt="" className="absolute inset-0 block h-full w-full" style={{ clipPath: tete }} draggable={false} />
          </>
        )}
        {!surLaTete && paupieres}
      </span>
    </span>
  )
}
