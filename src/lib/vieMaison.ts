// La maison vit (Elisa, 26 déc. 2026 : « les personnages et compagnons n'ont pas vraiment de vie, ils sont trop statiques » ;
// « sur l'accueil tout le monde bouge, l'animal aussi, tout le monde vit et ça fait vrai »). Avant, chacun faisait un geste
// à sa place, puis attendait. Maintenant quelqu'un va voir quelqu'un, caresse l'animal, court avec lui, se penche sur les
// fleurs, fait signe à la fenêtre ; de temps en temps, tout le monde danse. Rien n'imite une vraie attention (pas de cœur, pas
// de câlin envoyé) : ce qu'on reçoit de ses proches garde son sens. Ici, qui peut faire quoi ; components/vieMaison.tsx le joue.
import type { NomGeste } from './gestesPersos'

/** x, y : sa place dans le décor, en % ; k : sa taille là-bas ; z : son rang, quand le couloir le décide (chemin). */
export type Lieu = { x: number; y: number; k: number; z?: number }
export type Acteur = Lieu & {
  id: string; ou: 'jardin' | 'porte' | 'fenetre'; moi: boolean; /** un enfant, un bébé */ petit: boolean; bebe: boolean
  /** une humeur lourde : on ne le fait pas danser, on va plutôt le voir */ triste: boolean
  /** on doit pouvoir le toucher là où il est (il a une attention pour moi), ou il dort ailleurs */ retenu: boolean
}
type Paire = [lui: NomGeste | null, autre: NomGeste | null]
export type Idee = {
  quoi: 'visite' | 'caresse' | 'course' | 'fenetre' | 'fleurs' | 'danse'
  /** qui se déplace (danse : personne en particulier) */ qui: string; avec: string | null; vers: Lieu
  /** de quel côté est l'autre, vu de celui qui arrive */ cote: 1 | -1
  /** leurs gestes, l'un après l'autre, une fois arrivé */ temps: Paire[]
  poids: number
  /** à quel point c'est à lui de bouger (moi, un peu moins : on me touche pour dire son humeur) */ tour: number
}

/** À quelle vitesse on marche, en % du décor par seconde ; en courant. */
const MARCHE = 13, COURSE = 24
/** Le temps du trajet, détours compris (chemin) : on marche toujours à la même allure. */
export const trajet = (de: Lieu, vers: Lieu, court = false, via: Lieu[] = []) => {
  const points = [de, ...via, vers]
  let long = 0
  for (let n = 1; n < points.length; n++) long += Math.hypot(points[n].x - points[n - 1].x, (points[n].y - points[n - 1].y) * 1.4)
  return Math.max(0.6, Math.min(via.length ? 5.6 : 4.4, long / (court ? COURSE : MARCHE)))
}

/** Son rang dans le décor, selon où sont ses pieds : plus bas à l'écran, plus devant. La maison est à 4, les fenêtres
 *  et le pas de la porte à 5, le jardin devant les fleurs et l'animal (9 et 10). Avant, tout le monde au jardin était
 *  au même rang et celui qui marchait aussi : l'ordre de la page décidait, on passait devant ou derrière au hasard,
 *  comme un fantôme (Elisa, 27 déc. : « ils se marchent dessus… se passent devant comme des fantômes »). */
export const profondeur = (y: number) => (y <= 2 ? 8 : y <= 6 ? 7 : y <= 17 ? 6 : 5)

/** Le chemin pour aller là-bas sans marcher sur personne : rien si la ligne droite est libre, sinon un détour par un
 *  couloir derrière les gens du jardin, puis on redescend à sa place. Vers la droite on passe par le couloir du
 *  devant (rang 6), vers la gauche par celui du fond (rang 5) : deux qui se croisent ne se traversent pas non plus.
 *  `obstacles` : là où sont les autres (à leur place, ou là où ils sont allés), et l'animal quand on ne va pas vers lui.
 *  Avant, seule la destination était vérifiée (libre) : le trajet, lui, traversait tout le monde en ligne droite. */
export function chemin(de: Lieu, vers: Lieu, obstacles: Lieu[]): Lieu[] {
  // à moins de tant l'un de l'autre, on se marche dessus : 8,5 % de côté, ou les pieds à moins de 6 % de profondeur
  const gene = (o: Lieu) => {
    const dx = (vers.x - de.x) / 8.5, dy = (vers.y - de.y) / 6
    const t = Math.max(0, Math.min(1, ((o.x - de.x) / 8.5 * dx + (o.y - de.y) / 6 * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot((de.x + (vers.x - de.x) * t - o.x) / 8.5, (de.y + (vers.y - de.y) * t - o.y) / 6) < 1
  }
  if (!obstacles.some(gene)) return []
  const droite = vers.x >= de.x
  const y = Math.max(droite ? 10.5 : 14, de.y, vers.y)
  const k = Math.min(de.k, vers.k, y >= 15 ? 0.82 : 0.88)
  const z = droite ? 6 : 5
  return [{ x: de.x, y, k, z }, { x: vers.x, y, k, z }].filter((p, n, l) => (p.x !== de.x || p.y !== de.y) && (p.x !== vers.x || p.y !== vers.y) && l.findIndex((q) => q.x === p.x && q.y === p.y) === n)
}

const borne = (x: number) => Math.max(9, Math.min(91, x))

/** Un objet qu'on ne cache pas, et derrière lequel on ne s'arrête pas : sa niche, la boîte aux lettres. `l` : à moins de tant de %. */
export type Objet = { x: number; y: number; l: number }
const cache = (v: Lieu, objets: Objet[]) => objets.some((o) => Math.abs(v.x - o.x) < o.l && Math.abs(v.y - o.y) < 10)
/** À moins de tant de % l'un de l'autre, on se cache. */
const ECART = 8.5
/** Quelqu'un peut-il s'arrêter là sans cacher personne ? (Elisa, 27 déc. : « il faut pas qu'ils se cachent entre eux… l'animal, il
 *  soit bien visible aussi ») `prises` : là où d'autres sont en train d'aller. Plus au fond, on passe derrière l'animal. */
export function libre(v: Lieu, qui: string, acteurs: Acteur[], prises: Lieu[], animal: { x: number } | null): boolean {
  const gene = (q: { x: number; y: number }) => Math.abs(q.x - v.x) < ECART && Math.abs(q.y - v.y) < 14
  // au pied du mur, on ne se met pas non plus devant celui qui est à la fenêtre
  const devant = (b: Acteur) => b.ou === 'fenetre' && v.y >= 10 && Math.abs(b.x - v.x) < 8
  return !acteurs.some((b) => b.id !== qui && (b.ou === 'fenetre' ? devant(b) : gene(b))) && !prises.some(gene) && !(animal && v.y < 10 && Math.abs(animal.x - v.x) < ECART)
}

/** Tout ce qui pourrait se passer maintenant. `animal` : où il est (null : il n'y en a pas, ou il dort) ; `prises` : là où
 *  d'autres sont déjà partis ; `objets` : sa niche, la boîte aux lettres. Personne ne s'arrête devant quelqu'un, ni devant
 *  l'animal, ni devant ou derrière un objet. */
export function idees(acteurs: Acteur[], animal: { x: number; large?: number } | null, fleurs: number | null, prises: Lieu[] = [], objets: Objet[] = []): Idee[] {
  const l: Idee[] = []
  const cotes = (c: 1 | -1): (1 | -1)[] => [c, -c as 1 | -1]
  // derrière les fleurs, un pas plus loin : elles ne lui cachent que les pieds
  const surElever = (v: Lieu): Lieu => (fleurs !== null && v.y < 10 && Math.abs(v.x - fleurs) < 8 ? { ...v, y: 12, k: 0.88 } : v)
  const derriere = (v: Lieu) => cache(v, objets)
  // du jardin, ou du pas de la porte
  const marcheurs = acteurs.filter((a) => a.ou !== 'fenetre' && !a.retenu)
  for (const a of marcheurs) {
    // un bébé ne va que vers l'animal, à petits pas
    const tour = a.bebe || (a.moi && marcheurs.length > 1) ? 0.65 : 1
    for (const b of acteurs) {
      if (b.id === a.id || a.bebe) continue
      const c: 1 | -1 = b.x > a.x ? 1 : -1
      if (b.ou === 'fenetre') {
        // au pied du mur, à côté de la fenêtre et pas devant : l'animal, plus près de nous, ne lui cache que les pieds
        const la = b.retenu ? null : cotes(c).map((q) => ({ cote: q, vers: { x: borne(b.x - q * 9), y: 15.5, k: 0.82 } })).find((q) => !derriere(q.vers) && libre(q.vers, a.id, acteurs, prises, animal))
        if (la) l.push({ quoi: 'fenetre', qui: a.id, avec: b.id, ...la, temps: [['coucou', 'coucou'], ['joie', 'rire']], poids: 0.7, tour })
        continue
      }
      // juste à côté : on se tourne l'un vers l'autre ; sinon on vient de son côté, ou de l'autre s'il y a déjà quelqu'un
      const voisins = b.ou === 'jardin' && a.ou === 'jardin' && Math.abs(a.x - b.x) < 13.5 && Math.abs(a.y - b.y) < 8
      const pres = voisins
        ? { cote: c, vers: { x: a.x, y: a.y, k: a.k } }
        : cotes(c).map((q) => ({ cote: q, vers: b.ou === 'porte' ? { x: borne(b.x - q * 11.5), y: Math.max(3, b.y - 5), k: 0.9 } : surElever({ x: borne(b.x - q * 11.5), y: b.y, k: b.k }) })).find((q) => !derriere(q.vers) && libre(q.vers, a.id, acteurs, prises, animal))
      if (!pres) continue
      l.push({ quoi: 'visite', qui: a.id, avec: b.id, ...pres, temps: b.triste ? [['coucou', 'regarde'], ['applaudit', 'rire']] : a.petit || b.petit ? [['coucou', 'coucou'], ['joie', 'joie']] : [['coucou', 'coucou'], ['rire', 'rire']], poids: (b.triste ? 1.6 : 1), tour })
    }
    if (animal) {
      const c: 1 | -1 = animal.x > a.x ? 1 : -1
      // assis à côté de lui : on tend le bras, sans bouger
      const pres = Math.abs(animal.x - a.x) < 11.5 && a.ou === 'jardin'
        ? { cote: c, vers: { x: a.x, y: a.y, k: a.k } }
        : cotes(c).map((q) => ({ cote: q, vers: { x: borne(animal.x - q * ((animal.large ?? 12) / 2 + 3.8)), y: 2, k: Math.min(1, a.k + 0.04) } })).find((q) => !derriere(q.vers) && libre(q.vers, a.id, acteurs, prises, null))
      if (pres) l.push({ quoi: 'caresse', qui: a.id, avec: null, ...pres, temps: [['calin', null], ['rire', null]], poids: 1.8, tour })
      const sens: 1 | -1 = a.x < 50 ? 1 : -1
      const but = [34, 28, 40, 22].map((d): Lieu => ({ x: borne(a.x + sens * d), y: 1, k: 1 })).find((v) => !derriere(v) && libre(v, a.id, acteurs, prises, null))
      if (a.petit && !a.bebe && but) l.push({ quoi: 'course', qui: a.id, avec: null, vers: but, cote: sens, temps: [['joie', null]], poids: 2, tour })
    }
    if (fleurs !== null && !a.bebe) {
      const c: 1 | -1 = fleurs > a.x ? 1 : -1
      const pres = cotes(c).map((q) => ({ cote: q, vers: { x: borne(fleurs - q * 10.5), y: 3, k: 0.96 } })).find((q) => !derriere(q.vers) && libre(q.vers, a.id, acteurs, prises, animal))
      if (pres) l.push({ quoi: 'fleurs', qui: a.id, avec: null, ...pres, temps: [['regarde', null], ['etire', null]], poids: 0.7, tour })
    }
  }
  const joyeux = acteurs.filter((a) => !a.triste && !a.retenu)
  if (joyeux.length > 1) l.push({ quoi: 'danse', qui: '', avec: null, vers: { x: 50, y: 0, k: 1 }, cote: 1, temps: [['danse', 'danse']], poids: 1, tour: 0.4 })
  return l
}

/** La prochaine : au hasard (de 0 à 1), jamais deux fois la même chose de suite, ni deux fois de suite la même personne si on
 *  peut l'éviter. */
export function choisir(liste: Idee[], avant: Idee | null, hasard: number): Idee | null {
  let l = liste
  if (avant) {
    const autre = l.filter((i) => i.quoi !== avant.quoi)
    if (autre.length) l = autre
    const quelquun = l.filter((i) => i.qui !== avant.qui)
    if (quelquun.length) l = quelquun
  }
  // d'abord qui (chacun son tour, petits et grands ; moi un peu moins), puis quoi
  const parQui = new Map<string, Idee[]>()
  for (const i of l) parQui.set(i.qui, [...(parQui.get(i.qui) ?? []), i])
  const h = Math.max(0, Math.min(0.999999, hasard))
  const gens = [...parQui].map(([qui, ses]): [Idee[], number] => [ses, qui === '' ? 0.4 : ses[0].tour])
  let r = h * gens.reduce((t, g) => t + g[1], 0)
  const [ses, part] = gens.find((g) => (r -= g[1]) < 0) ?? gens[gens.length - 1] ?? [[], 1]
  // le reste du hasard choisit parmi ses idées
  let q = ((r + part) / part) * ses.reduce((t, i) => t + i.poids, 0)
  return ses.find((i) => (q -= i.poids) < 0) ?? ses[ses.length - 1] ?? null
}

/** On touche l'animal : une fois sur deux, c'est mon personnage qui vient lui faire un câlin (Elisa, 27 déc. : « parfois c'est la
 *  main, parfois c'est moi qui viens le voir, qui lui fais un câlin »). Il y court, du côté où il est, ou de l'autre si
 *  quelqu'un y est déjà. `large` : la largeur de l'animal, en % du décor. null : d'où il est, il ne peut pas venir. */
export function pourUnCalin(moi: Acteur | undefined, animal: { x: number; large: number }, autres: Acteur[] = [], prises: Lieu[] = [], objets: Objet[] = []): Idee | null {
  if (!moi || moi.ou === 'fenetre' || moi.retenu) return null
  const loin = animal.large / 2 + 3.2, c: 1 | -1 = animal.x > moi.x ? 1 : -1
  const la = (q: 1 | -1): Lieu => ({ x: borne(animal.x - q * loin), y: 2, k: Math.min(1, moi.k + 0.04) })
  const cote = ([c, -c] as (1 | -1)[]).filter((q) => libre(la(q), moi.id, autres, prises, null)).sort((q, w) => +cache(la(q), objets) - +cache(la(w), objets))[0] ?? c
  return { quoi: 'caresse', qui: moi.id, avec: null, vers: la(cote), cote, temps: [['calin', null]], poids: 1, tour: 1 }
}
