// La maison vit (Elisa, 26 déc. 2026 : « les personnages et compagnons n'ont pas vraiment de vie, ils sont trop statiques » ;
// « sur l'accueil tout le monde bouge, l'animal aussi, tout le monde vit et ça fait vrai »). Avant, chacun faisait un geste
// à sa place, puis attendait. Maintenant quelqu'un va voir quelqu'un, caresse l'animal, court avec lui, se penche sur les
// fleurs, fait signe à la fenêtre ; de temps en temps, tout le monde danse. Rien n'imite une vraie attention (pas de cœur, pas
// de câlin envoyé) : ce qu'on reçoit de ses proches garde son sens. Ici, qui peut faire quoi ; components/vieMaison.tsx le joue.
import type { NomGeste } from './gestesPersos'

/** x, y : sa place dans le décor, en % ; k : sa taille là-bas. */
export type Lieu = { x: number; y: number; k: number }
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
export const trajet = (de: Lieu, vers: Lieu, court = false) => Math.max(0.6, Math.min(4.4, Math.hypot(vers.x - de.x, (vers.y - de.y) * 1.4) / (court ? COURSE : MARCHE)))

const borne = (x: number) => Math.max(9, Math.min(91, x))

/** Tout ce qui pourrait se passer maintenant. `animal` : où il est (null : il n'y en a pas, ou il dort). */
export function idees(acteurs: Acteur[], animal: { x: number } | null, fleurs: number | null): Idee[] {
  const l: Idee[] = []
  // du jardin, ou du pas de la porte
  const marcheurs = acteurs.filter((a) => a.ou !== 'fenetre' && !a.retenu)
  for (const a of marcheurs) {
    // un bébé ne va que vers l'animal, à petits pas
    const tour = a.bebe || (a.moi && marcheurs.length > 1) ? 0.65 : 1
    for (const b of acteurs) {
      if (b.id === a.id || a.bebe) continue
      const c: 1 | -1 = b.x > a.x ? 1 : -1
      if (b.ou === 'fenetre') {
        if (!b.retenu) l.push({ quoi: 'fenetre', qui: a.id, avec: b.id, vers: { x: borne(b.x - c * 3), y: 5, k: 0.92 }, cote: c, temps: [['coucou', 'coucou'], ['joie', 'rire']], poids: 0.7, tour })
        continue
      }
      const pres: Lieu = { x: borne(b.x - c * 11.5), y: b.ou === 'porte' ? Math.max(3, b.y - 5) : b.y, k: b.ou === 'porte' ? 0.9 : b.k }
      l.push({ quoi: 'visite', qui: a.id, avec: b.id, vers: pres, cote: c, temps: b.triste ? [['coucou', 'regarde'], ['applaudit', 'rire']] : a.petit || b.petit ? [['coucou', 'coucou'], ['joie', 'joie']] : [['coucou', 'coucou'], ['rire', 'rire']], poids: (b.triste ? 1.6 : 1), tour })
    }
    if (animal) {
      const c: 1 | -1 = animal.x > a.x ? 1 : -1
      l.push({ quoi: 'caresse', qui: a.id, avec: null, vers: { x: borne(animal.x - c * 11.5), y: 2, k: Math.min(1, a.k + 0.04) }, cote: c, temps: [['calin', null], ['rire', null]], poids: 1.8, tour })
      if (a.petit && !a.bebe) l.push({ quoi: 'course', qui: a.id, avec: null, vers: { x: borne(a.x + (a.x < 50 ? 34 : -34)), y: 1, k: 1 }, cote: a.x < 50 ? 1 : -1, temps: [['joie', null]], poids: 2, tour })
    }
    if (fleurs !== null && !a.bebe) {
      const c: 1 | -1 = fleurs > a.x ? 1 : -1
      l.push({ quoi: 'fleurs', qui: a.id, avec: null, vers: { x: borne(fleurs - c * 10), y: 3, k: 0.96 }, cote: c, temps: [['regarde', null], ['etire', null]], poids: 0.7, tour })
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
export function pourUnCalin(moi: Acteur | undefined, animal: { x: number; large: number }, pris: 1 | -1 | null): Idee | null {
  if (!moi || moi.ou === 'fenetre' || moi.retenu) return null
  let cote: 1 | -1 = animal.x > moi.x ? 1 : -1
  if (pris === cote) cote = -cote as 1 | -1
  const loin = animal.large / 2 + 3.2
  return { quoi: 'caresse', qui: moi.id, avec: null, vers: { x: borne(animal.x - cote * loin), y: 2, k: Math.min(1, moi.k + 0.04) }, cote, temps: [['calin', null]], poids: 1, tour: 1 }
}
