// La maison vit (Elisa, 26 déc. 2026 : « les personnages et compagnons n'ont pas vraiment de vie, ils sont trop statiques » ;
// « sur l'accueil tout le monde bouge, l'animal aussi, tout le monde vit et ça fait vrai »). Avant, chacun faisait un geste
// à sa place, puis attendait. Maintenant quelqu'un va voir quelqu'un, caresse l'animal, court avec lui, se penche sur les
// fleurs, fait signe de loin ; de temps en temps, tout le monde danse. Rien n'imite une vraie attention (pas de cœur, pas
// de câlin envoyé) : ce qu'on reçoit de ses proches garde son sens. Ici, qui peut faire quoi ; components/vieMaison.tsx le joue.
import type { NomGeste } from './gestesPersos'

/** x, y : sa place dans le décor, en % ; k : sa taille là-bas. */
export type Lieu = { x: number; y: number; k: number }
export type Acteur = Lieu & {
  id: string; /** au premier rang, ou juste derrière, au pied de la maison */ ou: 'jardin' | 'maison'; moi: boolean; /** un enfant, un bébé */ petit: boolean; bebe: boolean
  /** une humeur lourde : on ne le fait pas danser, on va plutôt le voir */ triste: boolean
  /** on doit pouvoir le toucher là où il est (il a une attention pour moi), ou il dort ailleurs */ retenu: boolean
  /** sa hauteur, en % du décor, à la taille 1 */ h?: number
}
type Paire = [lui: NomGeste | null, autre: NomGeste | null]
export type Idee = {
  quoi: 'visite' | /** de loin, chacun de sa place */ 'signe' | 'caresse' | 'course' | 'fleurs' | /** quelques pas, pour rien */ 'balade' | 'danse'
  /** qui se déplace (danse : personne en particulier) */ qui: string; avec: string | null; vers: Lieu
  /** de quel côté est l'autre, vu de celui qui arrive */ cote: 1 | -1
  /** leurs gestes, l'un après l'autre, une fois arrivé */ temps: Paire[]
  poids: number
  /** à quel point c'est à lui de bouger (moi, un peu moins : on me touche pour dire son humeur) */ tour: number
  /** ceux qui le suivent, à la file */ suite?: { qui: string; vers: Lieu }[]
  /** là où va l'animal (% du décor) : il court devant, ou il fait un bout du chemin quand quelqu'un est entre eux deux */ animalVers?: number
}

/** À quelle vitesse on marche, en % du décor par seconde ; en courant. */
const MARCHE = 13, COURSE = 24
/** Le temps du trajet : on marche toujours à la même allure. 0 : il est déjà là (il se tourne, sans marcher sur place). */
export const trajet = (de: Lieu, vers: Lieu, court = false) => {
  const d = Math.hypot(vers.x - de.x, (vers.y - de.y) * 1.4)
  return d < 0.4 ? 0 : Math.max(0.6, Math.min(4.4, d / (court ? COURSE : MARCHE)))
}

/** Son rang dans le décor, selon où sont ses pieds : plus bas à l'écran, plus devant. La maison est à 4 :
 *  tout ce qui marche passe devant. L'animal est à 10, les fleurs à 9. */
export const profondeur = (y: number) => (y <= 2 ? 8 : y <= 6 ? 7 : y <= 18 ? 6 : 5)

// ── Personne ne traverse personne (Elisa, 27 déc., au soir : « les personnages se rentrent dedans, et une est même passée derrière
// la fenêtre ; je ne veux pas qu'ils soient comme des fantômes à se marcher dessus »). Contourner par derrière ne suffisait pas : la
// scène n'a presque pas de profondeur, les corps se recouvraient quand même. Alors on ne se déplace que si la voie est libre, du
// départ à l'arrivée, et chacun réserve son bout de jardin jusqu'à ce qu'il soit rentré. On va voir son voisin, pas celui d'après.
/** À moins de tant de % d'un milieu à l'autre, deux corps se touchent. */
export const LARGE = 9
/** Un bout de jardin : là où quelqu'un marche, du départ à l'arrivée. */
export type Bande = [number, number]
export const bande = (de: { x: number }, vers: { x: number }): Bande => [Math.min(de.x, vers.x), Math.max(de.x, vers.x)]
/** la hauteur d'un adulte, quand on ne la connaît pas */
const HAUT = 30
/** ce qu'on accepte de voir passer devant : rien au premier rang ; les pieds (l'animal qui trotte) au pied de la maison */
const DEVANT = { jardin: 2, maison: 5 }

/** Peut-il aller de là à là sans passer devant ni derrière quelqu'un (`gens`), ni par le bout de jardin d'un autre (`prises`) ?
 *  `h` : sa hauteur, en % du décor. Le voisin derrière lui ne le gêne pas. */
export function voieLibre(de: Lieu, vers: Lieu, h: number, gens: Acteur[], prises: Bande[] = []): boolean {
  const sens = Math.sign(vers.x - de.x), [a, b] = bande(de, vers)
  const bas = Math.min(de.y, vers.y), haut = Math.max(de.y + h * de.k, vers.y + h * vers.k)
  const g = a - (sens < 0 ? LARGE : 8), d = b + (sens > 0 ? LARGE : 8)
  return !gens.some((q) => q.x > g && q.x < d && Math.min(haut, q.y + (q.h ?? HAUT) * q.k) - Math.max(bas, q.y) > DEVANT[q.ou]) && !prises.some(([c, e]) => e > g && c < d)
}

/** le milieu de la porte, en % */
const PORTE = 48.5
const borne = (x: number) => Math.max(9, Math.min(91, x))

/** Un objet qu'on ne cache pas, et derrière lequel on ne s'arrête pas : sa niche, la boîte aux lettres. `l` : à moins de tant de %. */
export type Objet = { x: number; y: number; l: number }
const cache = (v: Lieu, objets: Objet[]) => objets.some((o) => Math.abs(v.x - o.x) < o.l && Math.abs(v.y - o.y) < 10)

/** L'animal, dans le décor (tout en %) : où il est, sa largeur, par où il passe et où il se pose. `fixe` : quelqu'un s'en occupe
 *  déjà, il ne bouge plus de là. */
export type Animal = { x: number; large: number; zone?: [number, number]; arrets?: [number, number]; fixe?: boolean }
/** la place qu'il prend, pour ceux qui ne vont pas vers lui */
export const place = (a: { x: number; large: number }): Bande => { const r = Math.max(0, a.large / 2 - 4.5); return [a.x - r, a.x + r] }
/** à quelle vitesse il trotte, en largeurs de lui par seconde (lib/vieLibre.ts, trot) */
const TROT = 1.4

/** Aller près de lui, de ce côté-ci. Quelqu'un est entre eux deux (au pied de la maison) : on s'arrête avant, et
 *  c'est lui qui vient. null : d'ici, on ne peut pas. */
function versLui(a: Acteur, animal: Animal, loin: number, gens: Acteur[], prises: Bande[], objets: Objet[], court: boolean): { vers: Lieu; cote: 1 | -1; animalVers?: number } | null {
  const cote: 1 | -1 = animal.x > a.x ? 1 : -1, h = a.h ?? HAUT
  const la = (x: number): Lieu => ({ x: borne(x), y: 2, k: Math.min(1, a.k + 0.04) })
  const pres = la(animal.x - cote * loin)
  if ((court || !cache(pres, objets)) && voieLibre(a, pres, h, gens, prises)) return { vers: pres, cote }
  const z = animal.zone
  if (!z || animal.fixe) return null
  for (let x = pres.x - cote / 2; (x - a.x) * cote > 2; x -= cote / 2) {
    const v = la(x), lui = x + cote * loin
    if (lui < z[0] || lui > z[1]) return null
    if (!cache(v, objets) && voieLibre(a, v, h, gens, prises) && voieLibre({ x: animal.x, y: 1.5, k: 1 }, { x: lui, y: 1.5, k: 1 }, 17, gens, prises)) return { vers: v, cote, animalVers: lui }
  }
  return null
}

/** Il court après l'animal, qui file devant : jamais il ne le rattrape. */
function course(a: Acteur, animal: Animal, gens: Acteur[], prises: Bande[], objets: Objet[]): { vers: Lieu; cote: 1 | -1; animalVers: number } | null {
  if (animal.fixe || !animal.zone || !animal.arrets) return null
  const cote: 1 | -1 = animal.x > a.x ? 1 : -1, loin = animal.large / 2 + 5
  // (à gauche, il s'arrête avant les fleurs)
  const bout = cote > 0 ? animal.arrets[1] : Math.min(animal.arrets[0], animal.zone[0] + 5), file = (bout - animal.x) * cote
  if (file < 3 || !voieLibre({ x: animal.x, y: 1.5, k: 1 }, { x: bout, y: 1.5, k: 1 }, 17, gens, prises)) return null
  for (let x = bout - cote * loin; (x - a.x) * cote >= 7; x -= cote) {
    const v: Lieu = { x: borne(x), y: 1.5, k: 1 }, s = trajet(a, v, true)
    const devant = (t: number) => animal.x + cote * Math.min(file, Math.max(0, t - 0.1) * TROT * animal.large) - (a.x + (v.x - a.x) * Math.min(1, t / s))
    if (!cache(v, objets) && voieLibre(a, v, a.h ?? HAUT, gens, prises) && Array.from({ length: 21 }, (_, n) => devant((n / 20) * s) * cote).every((e) => e >= loin - 1.5)) return { vers: v, cote, animalVers: bout }
  }
  return null
}

/** Tout ce qui pourrait se passer maintenant. `animal` : null s'il n'y en a pas, s'il dort, ou s'il est en train de courir ;
 *  `prises` : les bouts de jardin où quelqu'un marche déjà (et l'animal, quand on ne peut pas aller le voir) ; `objets` : sa niche,
 *  la boîte aux lettres. Personne ne traverse personne, ni ne s'arrête devant ou derrière un objet. */
export function idees(acteurs: Acteur[], animal: Animal | null, fleurs: number | null, prises: Bande[] = [], objets: Objet[] = []): Idee[] {
  const l: Idee[] = []
  // derrière les fleurs, ou sous leur arrosoir, on ne le verrait plus
  const dansLesFleurs = (v: Lieu) => fleurs !== null && Math.abs(v.x - fleurs) < 8
  // il y a l'animal, aussi : on ne lui marche pas dessus
  const pris = animal ? [...prises, place(animal)] : prises
  const marcheurs = acteurs.filter((a) => !a.retenu)
  for (const a of marcheurs) {
    const autres = acteurs.filter((g) => g.id !== a.id), h = a.h ?? HAUT, ici: Lieu = { x: a.x, y: a.y, k: a.k }
    // un bébé ne va que vers l'animal, à petits pas
    const tour = a.bebe || (a.moi && marcheurs.length > 1) ? 0.65 : 1
    const premier = (vers: Lieu[]) => vers.find((v) => !cache(v, objets) && !dansLesFleurs(v) && voieLibre(a, v, h, autres, pris))
    for (const b of autres) {
      if (a.bebe) continue
      const c: 1 | -1 = b.x > a.x ? 1 : -1
      // juste à côté : on se tourne l'un vers l'autre ; sinon on va le voir, de ce côté-ci ; et si quelqu'un est entre eux deux, on se
      // fait signe de loin
      const voisins = Math.abs(a.x - b.x) < 13.5 && Math.abs(a.y - b.y) < 13.5
      const la = voisins ? ici : premier([11.5, 14.5, 17.5].map((d) => ({ x: borne(b.x - c * d), y: b.y, k: b.k })))
      if (!la) {
        l.push({ quoi: 'signe', qui: a.id, avec: b.id, vers: ici, cote: c, temps: [['coucou', 'coucou'], ['joie', b.triste ? 'rire' : 'joie']], poids: 0.25, tour })
        continue
      }
      l.push({ quoi: 'visite', qui: a.id, avec: b.id, vers: la, cote: c, temps: b.triste ? [['coucou', 'regarde'], ['applaudit', 'rire']] : a.petit || b.petit ? [['coucou', 'coucou'], ['joie', 'joie']] : [['coucou', 'coucou'], ['rire', 'rire']], poids: b.triste ? 1.6 : la === ici ? 0.5 : 1, tour })
    }
    if (animal) {
      // assis à côté de lui : on tend le bras, sans bouger
      const pres = Math.abs(animal.x - a.x) < 11.5 && a.ou === 'jardin' ? { cote: (animal.x > a.x ? 1 : -1) as 1 | -1, vers: ici } : versLui(a, animal, animal.large / 2 + 3.8, autres, prises, objets, false)
      // (l'appeler jusqu'à soi, moins souvent)
      const loin = pres && 'animalVers' in pres && pres.animalVers !== undefined
      if (pres) l.push({ quoi: 'caresse', qui: a.id, avec: null, ...pres, temps: [['calin', null], ['rire', null]], poids: loin ? 0.7 : 1.8, tour })
      const but = a.petit && !a.bebe ? course(a, animal, autres, prises, objets) : null
      if (but) l.push({ quoi: 'course', qui: a.id, avec: null, ...but, temps: [['joie', null]], poids: 2, tour })
    }
    if (fleurs !== null && !a.bebe) {
      const c: 1 | -1 = fleurs > a.x ? 1 : -1, la = premier([{ x: borne(fleurs - c * 10.5), y: 3, k: 0.96 }])
      if (la) l.push({ quoi: 'fleurs', qui: a.id, avec: null, vers: la, cote: c, temps: [['regarde', null], ['etire', null]], poids: 0.7, tour })
    }
  }
  // quelques pas, tout seul ou à la file (Elisa, 29 déc. : « faut qu'ils bougent un peu »). Ceux des bords n'avaient jamais la place de
  // bouger : ils suivent maintenant leur voisin. Ils partent et reviennent ensemble, et celui de derrière ne va jamais plus loin que
  // celui de devant : l'écart entre eux ne se resserre pas. Jamais devant la porte.
  for (const a of marcheurs) {
    if (a.bebe) continue
    for (const c of [1, -1] as const) {
      const file = [a]
      for (const q of marcheurs.filter((g) => !g.bebe && (g.x - a.x) * c < 0).sort((x, y) => (y.x - x.x) * c)) {
        if (Math.abs(q.x - file[file.length - 1].x) > 15 || file.length > 2) break
        file.push(q)
      }
      for (let n = file.length; n > 0; n--) {
        const groupe = file.slice(0, n), dehors = acteurs.filter((g) => !groupe.includes(g))
        let max = 22
        const pas = groupe.map((g) => {
          const v = [22, 20.5, 19, 16, 13, 10, 7, 5].filter((d) => d <= max).map((d) => ({ d, x: g.x + c * d, y: g.y, k: g.k })).find((q) => q.x === borne(q.x) && Math.abs(q.x - PORTE) > 8 && !cache(q, objets) && !dansLesFleurs(q) && voieLibre(g, q, g.h ?? HAUT, dehors, pris))
          max = v?.d ?? 0
          return v && { x: v.x, y: v.y, k: v.k }
        })
        if (!pas.every((q): q is Lieu => !!q)) continue
        l.push({ quoi: 'balade', qui: a.id, avec: null, vers: pas[0], cote: c, suite: groupe.slice(1).map((g, k) => ({ qui: g.id, vers: pas[k + 1] })), temps: [['regarde', null], ['etire', null]], poids: n * 4, tour: a.moi && marcheurs.length > 1 && n === 1 ? 0.65 : 1 })
      }
    }
  }
  // d'abord ceux qui ont la place de bouger, ou l'animal à côté d'eux : un coucou de loin, c'est bien, mais pas à chaque fois
  const bougent = new Set(l.filter((i) => i.quoi === 'caresse' || trajet(acteurs.find((a) => a.id === i.qui)!, i.vers) > 0).map((i) => i.qui))
  for (const i of l) if (!bougent.has(i.qui)) i.tour *= 0.45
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
 *  main, parfois c'est moi qui viens le voir, qui lui fais un câlin »). Il y court, du côté où il est ; si quelqu'un est entre eux
 *  deux, l'animal vient à lui. null : la voie est prise, ce sera la main. */
export function pourUnCalin(moi: Acteur | undefined, animal: Animal, autres: Acteur[] = [], prises: Bande[] = [], objets: Objet[] = []): Idee | null {
  if (!moi || moi.retenu) return null
  const la = versLui(moi, animal, animal.large / 2 + 3.2, autres.filter((g) => g.id !== moi.id), prises, objets, true)
  return la && { quoi: 'caresse', qui: moi.id, avec: null, ...la, temps: [['calin', null]], poids: 1, tour: 1 }
}

/** Tous ceux qui sont dans ce moment. */
export const ceuxDe = (i: Idee): string[] => [i.qui, i.avec, ...(i.suite ?? []).map((q) => q.qui)].filter((q): q is string => !!q)
