import { useCallback, useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { dureeClip, repitApresClip, type Clip } from '../lib/clips'
import { attenteGeste, gesteSuivant, MOUVEMENTS, type Geste } from '../lib/gestes'
import type { Controle } from './clipCompagnon'
import { animal, boiteHabit, boiteImage, BUSTE_DU_PULL, contourTete, depasse, OBJET, pullSansManches, type Boite } from '../lib/habitsAnimaux'
import type { Pet } from '../lib/types'

// Le compagnon dessiné, avec ce qu'il porte. Jusqu'au 26 novembre 2026 l'habit était simplement posé par-dessus,
// d'après trois repères approximatifs : le nœud et le bandana lui couvraient la bouche, le bonnet flottait au-dessus
// de ses oreilles et sortait de l'image, le pull était un bloc plus large que lui, et chaque habit traînait son
// ombre grise (dessinée dans l'image) comme une languette blanche. Maintenant :
// - chaque animal a ses repères mesurés (lib/animaux.ts) : ses yeux, son crâne, son corps, ses pattes ;
// - ce qu'il porte au cou ou sur le corps passe SOUS son menton : sa tête est redessinée par-dessus ;
// - le pull est découpé à la forme de son corps, sans sa queue (public/art/pet-<espèce>-corps.webp), et s'arrête
//   au-dessus de ses pattes ; il est sans manches (un compagnon assis de face n'a pas de bras à y glisser), sauf
//   pour ceux qui ont des ailes le long du corps, où elles tombent ;
// - le bonnet se pose sur son crâne, à la largeur de sa tête ; s'il dépasse de l'image, l'animal et son bonnet
//   rapetissent ensemble juste ce qu'il faut : rien ne sort jamais du cadre.
// Les calculs sont dans lib/habitsAnimaux.ts (vérifiés par tests/animaux.test.mjs).

const reduit = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Il vit (lib/gestes.ts) : à poser sur une enveloppe autour de sa figure (corps) et sur son ombre (ombre), deux
 *  éléments sans autre animation CSS (sa respiration reste sur la figure elle-même). actif : il fait ses petits gestes
 *  tout seul, à partir de « debut » ms ; joie() : il saute de joie (on l'a touché). Rien quand l'iPhone demande de
 *  réduire les animations, ni quand il n'est pas à l'écran.
 *  Avec sa vraie animation (clip, joué par ctrl : components/clipCompagnon.tsx), c'est elle qu'il joue, tout seul de
 *  temps en temps et quand on le touche ; ses petits gestes ne servent plus que si l'iPhone refuse la vidéo. */
export function useGestes(actif: boolean, debut = 2000, clip?: Clip, ctrl?: RefObject<Controle | null>) {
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
        const visible = document.visibilityState === 'visible' && corps.current?.getClientRects().length
        const c = clip && ctrl?.current
        if (visible && c) {
          const r = c.jouer(() => faire(gesteSuivant(dernier.current)))
          if (r !== 'non') return suite(dureeClip(clip) + repitApresClip(Math.random()))
        }
        if (visible) faire(gesteSuivant(dernier.current))
        suite(attenteGeste(Math.random()))
      }, attente)
    }
    suite(debut)
    return () => window.clearTimeout(t)
  }, [actif, debut, faire, clip, ctrl])
  const joie = () => {
    const r = clip && ctrl?.current ? ctrl.current.jouer(() => faire('joie')) : 'non'
    if (r === 'non') faire('joie')
  }
  return { corps, ombre, joie }
}

const pct = (b: Boite): CSSProperties => ({ left: `${b.l * 100}%`, top: `${b.t * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` })

export function PetFigure({ pet, className = '', style, filter }: { pet: Pick<Pet, 'species' | 'outfit'>; className?: string; style?: CSSProperties; filter?: string }) {
  const src = `./art/pet-${pet.species}.webp`
  const outfit = pet.outfit && OBJET[pet.outfit] ? pet.outfit : null
  const objet = outfit ? boiteHabit(outfit, pet.species) : null
  const surLaTete = outfit === 'habit:bonnet'
  // le pull sans ses manches (voir BUSTE_DU_PULL)
  const sansManches = outfit === 'habit:pull' && pullSansManches(pet.species) ? { clipPath: `inset(0 ${(1 - BUSTE_DU_PULL[1]) * 100}% 0 ${BUSTE_DU_PULL[0] * 100}%)` } : null
  const habit = outfit && objet && <img src={`./art/${outfit.replace(':', '-')}.webp`} alt="" className="absolute block max-w-none" style={{ ...pct(boiteImage(outfit, objet)), ...sansManches }} draggable={false} />
  const trop = depasse(outfit, pet.species)
  // son corps sans sa queue (scripts/banc/animaux.py) : le pull ne déborde ni de lui ni sur sa queue
  const masque = `url("./art/pet-${pet.species}-corps.webp")`
  const tete = `polygon(${contourTete(animal(pet.species)).map(([x, y]) => `${x * 100}% ${y * 100}%`).join(', ')})`
  return (
    <span className={`relative block aspect-square ${className}`} style={{ ...style, filter }}>
      <span className="absolute inset-0 block" style={trop ? { transform: `scale(${1 / (1 + trop)})`, transformOrigin: '50% 100%' } : undefined}>
        <img src={src} alt="" className="absolute inset-0 block h-full w-full" draggable={false} />
        {habit && surLaTete && habit}
        {habit && !surLaTete && (
          <>
            {outfit === 'habit:pull' ? (
              <span className="absolute inset-0 block" style={{ WebkitMaskImage: masque, maskImage: masque, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' }}>
                {habit}
              </span>
            ) : (
              habit
            )}
            {/* sa tête repasse devant : ce qu'il porte se glisse sous son menton */}
            <img src={src} alt="" className="absolute inset-0 block h-full w-full" style={{ clipPath: tete }} draggable={false} />
          </>
        )}
      </span>
    </span>
  )
}
