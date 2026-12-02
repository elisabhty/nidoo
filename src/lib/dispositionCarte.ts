// La carte de « Où sont mes proches ? » sans chevauchements (Elisa, 2 déc. : « améliore la partie où est ma famille,
// UI UX, pratique »). Deux têtes trop proches à l'écran — toute la famille à la maison, le soir — se réunissent dans
// un même repère, au lieu de se cacher l'une derrière l'autre. Chaque étiquette se pose sous sa tête ; sinon
// au-dessus ; sinon raccourcie (le prénom seul) ; sinon pas du tout : jamais sur une autre tête ni sur une autre
// étiquette, jamais coupée par le bord de la carte, jamais sous ses boutons. Rien de natif ici : des rectangles à
// l'écran, calculés depuis les positions que la carte projette.

/** Une tête à l'écran : la pointe de son repère (en pixels, depuis le coin haut gauche de la carte). */
export type TeteCarte = { id: string; x: number; y: number }
/** Où se pose l'étiquette d'un repère : dessous, dessus, raccourcie (dessous ou dessus), ou pas du tout. */
export type Etiquette = 'bas' | 'haut' | 'bas-court' | 'haut-court' | 'aucune'
/** Un repère sur la carte : une tête seule, ou plusieurs réunies (la première porte le repère). */
export type GroupeCarte = { ids: string[]; etiquette: Etiquette }
export type Boite = { x0: number; y0: number; x1: number; y1: number }
/** Les largeurs d'un repère (px) : sa tête (ou sa gélule), son étiquette entière, et raccourcie. */
export type Mesure = { tete: number; plein: number; court: number }

/** La hauteur d'un repère (la goutte, pointe comprise) et celle d'une étiquette. */
export const HAUTEUR_REPERE = 58
const HAUTEUR_ETIQUETTE = 22
/** L'écart entre la pointe et l'étiquette du dessous ; entre le haut de la tête et l'étiquette du dessus. */
const SOUS = 3
const SUR = 3
/** Deux têtes se réunissent quand leurs pointes sont plus proches que ça (une goutte fait 50 × 58)… */
const SEUIL = { x: 46, y: 44 }
/** … et ne se séparent qu'un peu plus loin : en zoomant doucement, le repère ne clignote pas entre un et deux. */
const COLLE = 10

const seTouchent = (a: Boite, b: Boite, marge = 2) => a.x0 < b.x1 + marge && b.x0 < a.x1 + marge && a.y0 < b.y1 + marge && b.y0 < a.y1 + marge

/** Les têtes réunies : chacune rejoint le premier repère assez proche d'elle (dans l'ordre donné : le premier d'un
 *  groupe le porte). `avant` : les groupes d'avant, pour ne pas séparer au moindre pixel ceux qui étaient ensemble. */
export function regrouper(tetes: readonly TeteCarte[], avant: readonly (readonly string[])[] = []): string[][] {
  const groupeAvant = new Map<string, number>()
  avant.forEach((g, k) => g.forEach((id) => groupeAvant.set(id, k)))
  const groupes: { x: number; y: number; ids: string[] }[] = []
  for (const t of tetes) {
    const g = groupes.find((x) => {
      const ensemble = groupeAvant.has(t.id) && groupeAvant.get(t.id) === groupeAvant.get(x.ids[0])
      const plus = ensemble ? COLLE : 0
      return Math.abs(x.x - t.x) < SEUIL.x + plus && Math.abs(x.y - t.y) < SEUIL.y + plus
    })
    if (g) g.ids.push(t.id)
    else groupes.push({ x: t.x, y: t.y, ids: [t.id] })
  }
  return groupes.map((g) => g.ids)
}

const boiteTete = (x: number, y: number, largeur: number): Boite => ({ x0: x - largeur / 2, y0: y - HAUTEUR_REPERE, x1: x + largeur / 2, y1: y })
const boiteEtiquette = (x: number, y: number, largeur: number, ou: 'bas' | 'haut'): Boite =>
  ou === 'bas'
    ? { x0: x - largeur / 2, y0: y + SOUS, x1: x + largeur / 2, y1: y + SOUS + HAUTEUR_ETIQUETTE }
    : { x0: x - largeur / 2, y0: y - HAUTEUR_REPERE - SUR - HAUTEUR_ETIQUETTE, x1: x + largeur / 2, y1: y - HAUTEUR_REPERE - SUR }

/**
 * Tout ce que la carte doit savoir pour se dessiner proprement : les têtes réunies, où se pose chaque étiquette, et
 * les noms de nos lieux qu'il vaut mieux taire (ils tomberaient sur une tête ou sur une étiquette).
 * - `mesure` : les largeurs d'un repère, selon ceux qu'il réunit ;
 * - `premier` : la tête choisie (son étiquette passe avant les autres) ; `dernier` : la mienne (elle passe après) ;
 * - `cadre` : la taille de la carte (une étiquette n'en sort pas) ; `obstacles` : ses boutons.
 */
export function disposerCarte(
  tetes: readonly TeteCarte[],
  o: {
    mesure: (ids: string[]) => Mesure
    avant?: readonly (readonly string[])[]
    premier?: string | null
    dernier?: string | null
    lieux?: readonly { id: string; x: number; y: number; largeur: number }[]
    cadre?: { w: number; h: number }
    obstacles?: readonly Boite[]
  },
): { groupes: GroupeCarte[]; lieuxCaches: string[] } {
  const parId = new Map(tetes.map((t) => [t.id, t]))
  // une gélule est plus large qu'une tête : elle avale aussi la tête (ou la gélule) qu'elle recouvrirait
  const groupes = regrouper(tetes, o.avant)
  for (let encore = true; encore; ) {
    encore = false
    fusion: for (let a = 0; a < groupes.length; a++) {
      for (let b = a + 1; b < groupes.length; b++) {
        const pa = parId.get(groupes[a][0])!
        const pb = parId.get(groupes[b][0])!
        if (Math.abs(pa.y - pb.y) >= SEUIL.y || Math.abs(pa.x - pb.x) >= (o.mesure(groupes[a]).tete + o.mesure(groupes[b]).tete) / 2 - 2) continue
        groupes[a] = [...groupes[a], ...groupes[b]]
        groupes.splice(b, 1)
        encore = true
        break fusion
      }
    }
  }
  const reperes = groupes.map((ids) => ({ ids, pointe: parId.get(ids[0])!, mesure: o.mesure(ids), etiquette: 'aucune' as Etiquette }))
  // ce qui est déjà posé : toutes les têtes (elles restent toujours visibles) et les boutons, puis chaque étiquette
  const poses: { boite: Boite; de: number }[] = reperes.map((r, k) => ({ boite: boiteTete(r.pointe.x, r.pointe.y, r.mesure.tete), de: k }))
  for (const b of o.obstacles ?? []) poses.push({ boite: b, de: -1 })
  const dedans = (b: Boite) => !o.cadre || (b.x0 >= 2 && b.x1 <= o.cadre.w - 2 && b.y0 >= 2 && b.y1 <= o.cadre.h - 2)
  const libre = (b: Boite, de: number) => dedans(b) && !poses.some((p) => p.de !== de && seTouchent(b, p.boite))
  const rang = (r: (typeof reperes)[number]) => (o.premier && r.ids.includes(o.premier) ? 0 : o.dernier && r.ids.includes(o.dernier) ? 2 : 1)
  const ordre = reperes.map((r, k) => ({ r, k })).sort((a, b) => rang(a.r) - rang(b.r) || a.k - b.k)
  for (const { r, k } of ordre) {
    const essais: [Etiquette, number, 'bas' | 'haut'][] = [
      ['bas', r.mesure.plein, 'bas'],
      ['haut', r.mesure.plein, 'haut'],
      ['bas-court', r.mesure.court, 'bas'],
      ['haut-court', r.mesure.court, 'haut'],
    ]
    for (const [nom, largeur, ou] of essais) {
      // raccourcie, elle ne sert que si elle est vraiment plus étroite
      if (nom.endsWith('court') && r.mesure.court >= r.mesure.plein) continue
      const b = boiteEtiquette(r.pointe.x, r.pointe.y, largeur, ou)
      if (!libre(b, k)) continue
      r.etiquette = nom
      poses.push({ boite: b, de: k })
      break
    }
  }
  // le nom de nos lieux (là où il n'y a personne), sous leur point : seulement s'il a toute la place
  const lieuxCaches: string[] = []
  ;(o.lieux ?? []).forEach((l, n) => {
    const b: Boite = { x0: l.x - l.largeur / 2, y0: l.y + 5, x1: l.x + l.largeur / 2, y1: l.y + 5 + HAUTEUR_ETIQUETTE }
    // (un numéro à lui, sous zéro : deux noms de lieux ne se recouvrent pas non plus)
    if (libre(b, -10 - n)) poses.push({ boite: b, de: -10 - n })
    else lieuxCaches.push(l.id)
  })
  return { groupes: reperes.map((r) => ({ ids: r.ids, etiquette: r.etiquette })), lieuxCaches }
}

/** La même disposition ? (pour ne redessiner que quand quelque chose change vraiment) */
export const signatureDisposition = (d: { groupes: GroupeCarte[]; lieuxCaches: string[] }) =>
  `${d.groupes.map((g) => `${g.ids.join('+')}:${g.etiquette}`).join('|')}#${[...d.lieuxCaches].sort().join(',')}`
