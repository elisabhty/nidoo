// Le compagnon, quand on ne lui demande rien (Elisa, 26 déc. 2026) : il se promène, trotte d'un coin à l'autre, court après un
// papillon, et reste là où il s'est arrêté. Que des calculs, en largeurs de lui ; components/vieLibre.tsx les joue.
import { jouetA, luiA, partieDe } from './jeuCompagnon'

const S = (k: number) => { const u = Math.max(0, Math.min(1, k)); return u * u * (3 - 2 * u) }

/** Une sortie : il part de `de`, arrive à `vers` ; `sens` −1 : tourné de l'autre côté ; `ampleur` : ses allers et retours, plus
 *  larges sur l'accueil où il est tout petit ; `zone` : il n'en sort pas. */
export type Sortie = { de: number; vers: number; sens: 1 | -1; ampleur: number; zone: [number, number] }

/** Où il est, à l'instant t de sa vidéo. */
export function sortieA(espece: string, s: Sortie, t: number): number {
  const p = partieDe(espece), t0 = p.lui[0][0], t1 = p.saut[2]
  const d = s.de + (s.vers - s.de) * S((t - t0) / (t1 - t0)), va = s.ampleur * s.sens * luiA(p, t)
  // près d'un bord, ses allers et retours sont plus courts
  const place = Math.max(0, (va < 0 ? d - s.zone[0] : s.zone[1] - d) + 0.12)
  return d + Math.sign(va) * Math.min(Math.abs(va), place)
}

/** Le papillon : il arrive d'en haut, vole devant son nez, passe au-dessus de sa tête, s'échappe quand il saute.
 *  h : sa hauteur ; o : on le voit (0 à 1). */
export function papillonA(espece: string, s: Sortie, t: number): { x: number; h: number; o: number } {
  const p = partieDe(espece), q = jouetA(p, t)
  const vol = { x: sortieA(espece, s, t) + s.sens * (q.x - luiA(p, t)) * 0.92, h: 0.46 + q.h * 0.95 + Math.sin(t * 9) * 0.05 + Math.sin(t * 4.3 + 1) * 0.05 }
  const e = 1 - S(t / 1.1)
  const f = S((t - p.saut[1] + 0.15) / 1.25)
  const cote = Math.sign(p.arrive) * s.sens
  // il reste dans l'écran tant qu'on le poursuit
  const x = Math.max(s.zone[0] - 0.5, Math.min(s.zone[1] + 0.5, vol.x))
  return { x: x + cote * 0.9 * e - cote * 1.1 * f, h: vol.h + 1.1 * e + 1.35 * f, o: Math.min(S(t / 0.4), 1 - S((t - p.saut[1] - 0.35) / 0.55)) }
}

/** Il trotte jusqu'à `vers`, par petits bonds de `pas` ; rend chaque pose et la durée. */
export function trot(de: number, vers: number, pas = 0.2): { duree: number; poses: { o: number; x: number; y: number; a: number; sx: number; sy: number }[] } {
  const d = vers - de, n = Math.max(1, Math.round(Math.abs(d) / pas)), duree = n * 0.3, m = n * 9
  return {
    duree,
    poses: Array.from({ length: m + 1 }, (_, i) => {
      const o = i / m, f = (o * n) % 1, y = i === m ? 0 : 4 * f * (1 - f)
      // en l'air, il avance ; au sol, il s'écrase un instant
      return { o, x: de + d * ((Math.floor(o * n + 1e-6) + (i === m ? 0 : S(f))) / n), y: 0.15 * y, a: Math.sign(d) * 5 * y, sx: i === 0 || i === m ? 1 : 1.05 - 0.09 * y, sy: i === 0 || i === m ? 1 : 0.95 + 0.09 * y }
    }),
  }
}

export type Envie = 'papillon' | 'balade' | 'trotte'
/** Ce qu'il a envie de faire : jamais deux fois de suite la même chose. */
export function envie(avant: Envie | null, hasard: number): Envie {
  const l = (['trotte', 'papillon', 'balade'] as Envie[]).filter((e) => e !== avant)
  return l[Math.min(l.length - 1, Math.floor(hasard * l.length))]
}
/** Où il va, dans sa zone : au moins à `loin` de là où il est. */
export function ou(de: number, zone: [number, number], hasard: number, loin = 0.28): number {
  const [a, b] = zone, large = b - a
  const g = Math.max(0, de - loin - a), d = Math.max(0, b - (de + loin))
  if (g + d <= 0) return Math.abs(de - a) > Math.abs(b - de) ? a : b
  const r = hasard * (g + d)
  return large <= 0 ? a : r < g ? a + r : de + loin + (r - g)
}
