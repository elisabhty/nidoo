// Il joue pour de vrai (Elisa, 26 déc. 2026 : « regarde comment le compagnon bouge quand on lui donne un jouet, pourquoi pas
// le nôtre ») : le jouet arrive en l'air, roule dans l'herbe ; il se lève, court après, tape dedans, le jouet repart, puis il
// saute de joie et revient à sa place. Ses pas viennent de sa vidéo (components/clipCompagnon.tsx) ; ici, où il va dans la
// prairie et où va le jouet, calés image par image sur ce que montre la vidéo de chacun (de quel côté il regarde, quand il
// saute). Que des calculs : components/jeuCompagnon.tsx les joue, tests/jeuCompagnon.test.mjs les vérifie.

/** De 0 (là où il s'assoit) vers la gauche (−) ou la droite (+), en largeurs de lui ; en secondes de sa vidéo. */
type Point = [t: number, x: number]
/** Le jouet part à `t`, arrive à `x` `duree` secondes plus tard ; `haut` : lancé en l'air (en largeurs de lui), sinon il roule. */
type Coup = { t: number; x: number; duree: number; haut?: number }
export type Partie = { /** là où le jouet tombe en arrivant */ arrive: number; lui: Point[]; coups: Coup[]; /** son grand saut : il quitte le sol, il est tout en haut, il retombe */ saut: [number, number, number]; /** la vidéo finit plus près que son dessin : de combien la réduire et la remonter pendant le saut, pour qu'ils se fondent sans double */ fin?: { e: number; x: number; y: number } }

export const PARTIES: Record<string, Partie> = {
  // il file à gauche, se retourne d'un coup vers la droite, revient en courant
  chien: {
    arrive: -0.8, saut: [3.1, 3.5, 4.1],
    lui: [[0.45, 0], [0.95, -0.2], [1.1, -0.2], [1.45, -0.34], [1.85, -0.34], [2.3, 0.12], [2.45, 0.12], [2.95, -0.18], [3.1, -0.18], [4.1, 0]],
    coups: [{ t: 0.95, x: -0.95, duree: 0.45 }, { t: 1.82, x: 0.6, duree: 0.46, haut: 0.72 }, { t: 2.3, x: -0.7, duree: 0.5, haut: 0.72 }, { t: 3.15, x: 0.62, duree: 0.8, haut: 0.85 }],
  },
  // il se tapit, il guette, il bondit dessus
  renard: {
    arrive: -0.76, saut: [3.05, 3.45, 3.95],
    lui: [[0.6, 0], [1.1, -0.14], [2.3, -0.16], [2.65, -0.38], [2.95, -0.38], [3.95, 0]],
    coups: [{ t: 1.35, x: -0.9, duree: 0.4 }, { t: 1.85, x: -0.78, duree: 0.4 }, { t: 2.62, x: -0.98, duree: 0.35 }, { t: 3.05, x: 0.64, duree: 0.8, haut: 0.8 }],
  },
  // les pattes en avant, la queue en l'air, il tapote ; puis il saute
  chat: {
    arrive: 0.76, saut: [3.5, 3.9, 4.25],
    lui: [[0.45, 0], [0.95, 0.12], [2.05, 0.14], [2.6, 0.32], [3.45, 0.32], [4.25, 0]],
    coups: [{ t: 1.15, x: 0.92, duree: 0.4 }, { t: 1.6, x: 0.8, duree: 0.4 }, { t: 2.05, x: 0.96, duree: 0.4 }, { t: 2.65, x: 1, duree: 0.35 }, { t: 3.5, x: -0.62, duree: 0.75, haut: 0.85 }],
  },
  // il danse vers lui, tourne sur lui-même, et hop
  lapin: {
    arrive: 0.7, saut: [3.65, 4.05, 4.5],
    lui: [[1.1, 0], [1.5, 0.1], [2, 0.2], [2.5, 0.26], [2.65, 0.26], [3.2, -0.14], [3.6, -0.14], [4.5, 0]],
    coups: [{ t: 2.05, x: 0.84, duree: 0.35 }, { t: 2.62, x: -0.6, duree: 0.52, haut: 0.95 }, { t: 3.2, x: -0.84, duree: 0.35 }, { t: 3.7, x: 0.62, duree: 0.7, haut: 0.85 }],
  },
  // il trottine d'un côté, de l'autre, et encore
  panda: {
    arrive: -0.72, saut: [3.35, 3.75, 4.2],
    lui: [[0.65, 0], [1.1, -0.2], [1.25, -0.2], [1.7, 0.2], [1.8, 0.2], [2.25, -0.18], [2.35, -0.18], [2.75, 0.18], [3.3, 0.16], [4.2, 0]],
    coups: [{ t: 1.12, x: 0.64, duree: 0.5, haut: 0.76 }, { t: 1.7, x: -0.62, duree: 0.48, haut: 0.76 }, { t: 2.24, x: 0.64, duree: 0.48, haut: 0.76 }, { t: 2.78, x: 0.88, duree: 0.35 }, { t: 3.4, x: -0.62, duree: 0.75, haut: 0.85 }],
  },
  // debout, il lui donne des petits coups de patte
  koala: {
    arrive: -0.74, saut: [3.65, 4.05, 4.55],
    lui: [[1.6, 0], [2.1, -0.16], [2.45, -0.16], [2.85, -0.28], [3.6, -0.28], [4.55, 0]],
    coups: [{ t: 2.12, x: -0.86, duree: 0.35 }, { t: 2.85, x: -0.97, duree: 0.35 }, { t: 3.7, x: 0.62, duree: 0.75, haut: 0.85 }],
  },
  // il se dandine jusqu'à lui, puis de l'autre côté
  pingouin: {
    arrive: -0.7, saut: [3.5, 3.95, 4.4], fin: { e: 0.87, x: -0.013, y: -0.07 },
    lui: [[1.05, 0], [1.75, -0.22], [1.95, -0.22], [2.9, 0.22], [3.45, 0.2], [4.4, 0]],
    coups: [{ t: 1.76, x: 0.66, duree: 0.58, haut: 0.9 }, { t: 2.9, x: 0.88, duree: 0.35 }, { t: 3.55, x: -0.62, duree: 0.75, haut: 0.85 }],
  },
  // il penche la tête pour le regarder, puis il vole après
  hibou: {
    arrive: 0.74, saut: [3.4, 3.85, 4.35],
    lui: [[1.7, 0], [2.2, 0.24], [2.35, 0.24], [3.05, -0.22], [3.35, -0.22], [4.35, 0]],
    coups: [{ t: 2.18, x: -0.66, duree: 0.58, haut: 0.95 }, { t: 3.05, x: -0.86, duree: 0.35 }, { t: 3.45, x: 0.62, duree: 0.75, haut: 0.85 }],
  },
}
export const partieDe = (espece: string): Partie => PARTIES[espece] ?? PARTIES.chat

/** Comment bouge chaque jouet. rond : il roule ; court : il file sans décoller ; tenu : au bout de son bâton, en l'air. */
export type Jouet = { /** son image, en largeurs de lui */ taille: number; /** son milieu et son bas, dans son image */ cx: number; cy: number; bas: number; allure: 'rond' | 'vole' | 'court' | 'tenu'; /** son rayon, en largeurs de lui (celui qui roule) */ rayon: number }
export const JOUETS: Record<string, Jouet> = {
  'jeu:balle': { taille: 0.34, cx: 0.492, cy: 0.495, bas: 0.923, allure: 'rond', rayon: 0.146 },
  'jeu:pelote': { taille: 0.43, cx: 0.37, cy: 0.592, bas: 0.93, allure: 'rond', rayon: 0.142 },
  'jeu:os': { taille: 0.4, cx: 0.484, cy: 0.676, bas: 0.92, allure: 'vole', rayon: 0 },
  'jeu:souris': { taille: 0.4, cx: 0.5, cy: 0.68, bas: 0.95, allure: 'court', rayon: 0 },
  'jeu:plumeau': { taille: 0.6, cx: 0.06, cy: 0.93, bas: 0.97, allure: 'tenu', rayon: 0 },
}
export const jouetDe = (cle: string | undefined): Jouet => JOUETS[cle ?? ''] ?? JOUETS['jeu:balle']

const douxEntree = (k: number) => k * k * (3 - 2 * k)
const ralentit = (k: number) => 1 - (1 - k) ** 2.4
const borne = (k: number) => Math.max(0, Math.min(1, k))

/** Où il est à l'instant t : il accélère, ralentit, s'arrête. */
export function luiA(p: Partie, t: number): number {
  const l = p.lui
  if (t <= l[0][0]) return l[0][1]
  for (let i = 1; i < l.length; i++) if (t <= l[i][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * douxEntree((t - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))
  return l[l.length - 1][1]
}

/** Où est le jouet à l'instant t (x), et à quelle hauteur (h) : lancé, il retombe, rebondit une fois plus petit, puis roule un peu. */
export function jouetA(p: Partie, t: number): { x: number; h: number } {
  let x = p.arrive
  for (let i = 0; i < p.coups.length; i++) {
    const c = p.coups[i]
    if (t < c.t) return { x, h: 0 }
    // un coup de patte peut le reprendre avant qu'il ait fini de rebondir
    const fin = p.coups[i + 1]?.t ?? Infinity
    const de = x, s = Math.sign(c.x - de) || 1
    const vol = (u: number): { x: number; h: number } => {
      if (!c.haut) return { x: de + (c.x - de) * ralentit(borne(u / c.duree)), h: 0 }
      // il touche le sol un peu avant d'arriver, rebondit, puis finit en roulant
      const d1 = c.duree, d2 = 0.1 + c.haut * 0.2, d3 = 0.4
      const x1 = c.x - s * 0.02, x2 = c.x + s * 0.05, x3 = c.x + s * 0.1
      if (u < d1) { const k = u / d1; return { x: de + (x1 - de) * k, h: 4 * c.haut * k * (1 - k) } }
      if (u < d1 + d2) { const k = (u - d1) / d2; return { x: x1 + (x2 - x1) * k, h: 4 * c.haut * 0.2 * k * (1 - k) } }
      return { x: x2 + (x3 - x2) * ralentit(borne((u - d1 - d2) / d3)), h: 0 }
    }
    if (t < fin) return vol(t - c.t)
    x = vol(fin - c.t).x
  }
  return { x, h: 0 }
}

/** Le jouet qu'on lui lance : il part du bas de l'écran (sous l'herbe), monte et retombe à `arrive`, puis rebondit deux fois. */
export const LANCE = 0.85
/** d'où il part, sur le chemin de `arrive` : à côté de lui, jamais derrière */
const DEPART = 0.86
export function lanceA(p: Partie, t: number): { x: number; h: number; e: number } {
  const x0 = p.arrive * DEPART, d1 = 0.48, d2 = 0.22, d3 = 0.15
  if (t < d1) {
    const k = Math.max(0, t / d1)
    // plus gros en partant (il vient de nous), à sa taille en arrivant
    return { x: x0 + (p.arrive * 0.9 - x0) * k + p.arrive * 0.12 * 4 * k * (1 - k), h: -0.55 * (1 - k) + 4 * 0.62 * k * (1 - k), e: 1 + 0.45 * (1 - k) }
  }
  if (t < d1 + d2) { const k = (t - d1) / d2; return { x: p.arrive * (0.9 + 0.07 * k), h: 4 * 0.13 * k * (1 - k), e: 1 } }
  const k = borne((t - d1 - d2) / d3)
  return { x: p.arrive * (0.97 + 0.03 * k), h: 4 * 0.035 * k * (1 - k), e: 1 }
}

export type Pose = { /** 0 à 1 */ o: number; x: number; h: number; /** degrés */ a: number; /** 1 ou −1 : tourné vers la gauche (son dessin) ou la droite */ sens: number; e: number }

/** Toutes les poses du jouet : quand on le lance (`lance`), puis pendant la partie, qui dure `duree` secondes. */
export function posesJouet(espece: string, cle: string | undefined, quand: 'lance' | 'partie', duree: number, pas = 1 / 30): Pose[] {
  const p = partieDe(espece), j = jouetDe(cle)
  const total = quand === 'lance' ? LANCE : duree
  const n = Math.max(2, Math.round(total / pas))
  const poses: Pose[] = []
  // ce qu'il a déjà tourné en arrivant, pour ne pas se redresser d'un coup quand la partie commence
  const roule = (x: number, x0: number) => ((x - x0) / j.rayon) * (180 / Math.PI)
  let a = quand === 'partie' && j.allure === 'rond' ? roule(p.arrive, p.arrive * DEPART) : 0
  let avant = quand === 'lance' ? lanceA(p, 0) : { ...jouetA(p, 0), e: 1 }
  let sens = p.arrive < 0 ? 1 : -1
  let tours = 0
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * total
    const q = quand === 'lance' ? lanceA(p, t) : { ...jouetA(p, t), e: 1 }
    const dx = q.x - avant.x
    let { x, h } = q
    if (j.allure === 'rond') a += roule(q.x, avant.x)
    else if (j.allure === 'vole') {
      // l'os tourne en l'air et retombe à plat : un tour entier à chaque lancer
      const c = quand === 'lance' ? (t < 0.48 ? { t: 0, duree: 0.48, x: p.arrive } : null) : p.coups.find((k) => k.haut && t >= k.t && t < k.t + k.duree)
      if (c) a = tours * 360 + 360 * Math.sign(c.x || 1) * ((t - c.t) / c.duree)
      else {
        tours = Math.round(a / 360)
        a = tours * 360
      }
    } else if (j.allure === 'court') {
      // la souris ne vole pas : elle détale, par petits bonds, le nez devant
      if (quand === 'partie' && Math.abs(dx) > 0.002) sens = dx < 0 ? 1 : -1
      const v = Math.min(1, Math.abs(dx) / pas / 1.2)
      h = quand === 'lance' ? q.h : Math.min(q.h, 0.05) + Math.abs(Math.sin(t * 24)) * 0.035 * v
      a = Math.sin(t * 24) * 6 * v
    } else {
      // la canne à plumes : tenue en l'air, à côté de lui, elle se balance et monte quand il saute
      const y = quand === 'lance' ? 0.22 * douxEntree(borne(t / total)) - 0.55 * (1 - douxEntree(borne(t / total))) : 0.22 + q.h * 0.95
      sens = x < 0 ? 1 : -1
      a = Math.sin(t * 7.5) * 7 * sens - Math.max(-14, Math.min(14, (dx / pas) * 9))
      h = y + Math.sin(t * 7.5 + 1) * 0.02
    }
    poses.push({ o: i / n, x, h, a, sens, e: j.allure === 'tenu' ? 1 : q.e })
    avant = q
  }
  return poses
}

/** Quand sa vidéo ne peut pas jouer (ou pas encore) : son dessin fait le même chemin, par petits bonds, puis le grand saut.
 *  x et y en largeurs de lui, a en degrés. */
export function bonds(espece: string, duree: number, pas = 1 / 30): { o: number; x: number; y: number; a: number; sx: number; sy: number }[] {
  const p = partieDe(espece)
  const n = Math.round(duree / pas)
  const [s0, , s1] = p.saut
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * duree, x = luiA(p, t)
    if (t > s0 && t < s1) {
      const k = (t - s0) / (s1 - s0), y = 4 * 0.42 * k * (1 - k), e = Math.sin(k * Math.PI)
      return { o: i / n, x, y, a: Math.sin(k * Math.PI * 2) * 7, sx: 1 - 0.05 * e, sy: 1 + 0.07 * e }
    }
    // un bond par petit bout de chemin
    for (let k = 1; k < p.lui.length; k++) {
      const [a, xa] = p.lui[k - 1], [b, xb] = p.lui[k]
      if (t < a || t > b || Math.abs(xb - xa) < 0.05) continue
      const nb = Math.max(1, Math.round((b - a) / 0.26)), f = (((t - a) / (b - a)) * nb) % 1, y = 4 * f * (1 - f)
      return { o: i / n, x, y: 0.13 * y, a: Math.sign(xb - xa) * 5 * y, sx: 1.05 - 0.09 * y, sy: 0.95 + 0.09 * y }
    }
    return { o: i / n, x, y: 0, a: 0, sx: 1, sy: 1 }
  })
}
