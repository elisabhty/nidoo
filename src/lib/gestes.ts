// Le compagnon vit (Elisa, 3 décembre : « faire en sorte qu'il bouge ») : il respire déjà ; de temps en temps, il fait
// un petit geste — un double saut, il penche la tête, il s'étire, il regarde à gauche puis à droite. Touché, il saute
// de joie. Ce ne sont que des mouvements de son image entière (pas de dessin animé image par image) : ils restent
// légers et partent du bas, comme un animal assis.

export type Geste = 'saut' | 'penche' | 'etire' | 'regarde' | 'joie'

/** Les gestes qu'il fait tout seul, dans l'ordre où il les enchaîne (jamais deux fois le même de suite). */
export const GESTES_SEULS: Geste[] = ['penche', 'saut', 'regarde', 'etire']

type Mouvement = { cadres: Keyframe[]; duree: number; ombre?: Keyframe[] }

export const MOUVEMENTS: Record<Geste, Mouvement> = {
  saut: {
    duree: 1150,
    cadres: [
      { transform: 'none', offset: 0 },
      { transform: 'scale(1.06, 0.94)', offset: 0.14 },
      { transform: 'translateY(-15%) scale(0.96, 1.05)', offset: 0.32 },
      { transform: 'scale(1.06, 0.94)', offset: 0.5 },
      { transform: 'translateY(-7%) scale(0.98, 1.02)', offset: 0.68 },
      { transform: 'scale(1.03, 0.97)', offset: 0.84 },
      { transform: 'none', offset: 1 },
    ],
    ombre: [
      { transform: 'none', opacity: 1, offset: 0 },
      { transform: 'scale(0.7)', opacity: 0.55, offset: 0.32 },
      { transform: 'none', opacity: 1, offset: 0.5 },
      { transform: 'scale(0.85)', opacity: 0.75, offset: 0.68 },
      { transform: 'none', opacity: 1, offset: 1 },
    ],
  },
  penche: {
    duree: 1700,
    cadres: [
      { transform: 'none', offset: 0 },
      { transform: 'rotate(-6deg)', offset: 0.22 },
      { transform: 'rotate(-6deg)', offset: 0.45 },
      { transform: 'rotate(4deg)', offset: 0.68 },
      { transform: 'rotate(-1.5deg)', offset: 0.86 },
      { transform: 'none', offset: 1 },
    ],
  },
  etire: {
    duree: 1400,
    cadres: [
      { transform: 'none', offset: 0 },
      { transform: 'scale(1.09, 0.9)', offset: 0.3 },
      { transform: 'scale(0.95, 1.07)', offset: 0.6 },
      { transform: 'scale(1.02, 0.98)', offset: 0.82 },
      { transform: 'none', offset: 1 },
    ],
  },
  regarde: {
    duree: 2000,
    cadres: [
      { transform: 'none', offset: 0 },
      { transform: 'translateX(-3%) rotate(-3.5deg)', offset: 0.2 },
      { transform: 'translateX(-3%) rotate(-3.5deg)', offset: 0.4 },
      { transform: 'translateX(3%) rotate(3.5deg)', offset: 0.6 },
      { transform: 'translateX(3%) rotate(3.5deg)', offset: 0.8 },
      { transform: 'none', offset: 1 },
    ],
  },
  joie: {
    duree: 900,
    cadres: [
      { transform: 'none', offset: 0 },
      { transform: 'scale(1.08, 0.9)', offset: 0.16 },
      { transform: 'translateY(-22%) rotate(-5deg) scale(0.95, 1.07)', offset: 0.42 },
      { transform: 'translateY(-22%) rotate(5deg) scale(0.95, 1.07)', offset: 0.56 },
      { transform: 'scale(1.08, 0.92)', offset: 0.8 },
      { transform: 'none', offset: 1 },
    ],
    ombre: [
      { transform: 'none', opacity: 1, offset: 0 },
      { transform: 'scale(0.6)', opacity: 0.45, offset: 0.5 },
      { transform: 'none', opacity: 1, offset: 1 },
    ],
  },
}

/** Le geste d'après : le suivant dans la liste, pas celui qu'il vient de faire. */
export function gesteSuivant(dernier: Geste | null, liste: Geste[] = GESTES_SEULS): Geste {
  const i = dernier ? liste.indexOf(dernier) : -1
  return liste[(i + 1) % liste.length]
}

/** Combien de temps avant le prochain geste : entre 3,5 et 6,5 s (hasard de 0 à 1). */
export function attenteGeste(hasard: number): number {
  return Math.round(3500 + Math.min(1, Math.max(0, hasard)) * 3000)
}
