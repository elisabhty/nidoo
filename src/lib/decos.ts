// Les décos de « Notre maison », saison par saison (Elisa, 28 déc. : « est-ce que je peux changer la déco sans TestFlight ? », puis
// « encore plusieurs décos pour chaque saison, et raccord avec le fond dans l'appli »). Une seule description pour les deux : l'accueil
// (components/House.tsx, DecoMaison.tsx) et le widget (lib/decoWidget.ts la donne à l'iPhone, ios/App/Partage/Decos.swift la pose).
// Changer une déco, ou en ajouter une : une ligne ici, ses images dans public/art/decos, et c'est en ligne partout, sans TestFlight.
import { paques } from './joursSpeciaux'

export type Chute = 'neige' | 'petales' | 'feuilles' | 'papillons' | 'coeurs' | 'confettis'
export type Deco = {
  id: string
  /** du premier au dernier jour, chaque année (« 12-01 » → « 01-06 ») ; ou en jours autour de Pâques */
  du: string | number
  au: string | number
  /** une saison (pas une fête) : six mois plus tard au sud de l'équateur */
  saison?: true
  /** l'herbe, en haut et en bas de la colline ; `nuit` : la nuit, quand elle ne s'en déduit pas (la neige reste claire) */
  sol: [string, string]
  nuit?: [string, string]
  chute: Chute
  /** la neige sur le toit */
  toit?: true
  /** accrochée au-dessus de la porte */
  guirlande?: string
  /** l'arbre du jardin (celui qu'on a acheté change de saison lui aussi), et les petits, au loin */
  arbre: string
  loin?: string
  /** dans le coin du jardin, et à côté de la porte */
  coin: string
  seuil?: string
  /** dans le petit widget, l'objet qu'on voit devant, à côté de la famille ; sinon celui du coin */
  petit?: string
  /** un anniversaire : des ballons de chaque côté de la maison ; dans le widget, à gauche, à la place de l'arbre */
  ballons?: string
}

const NEIGE = { sol: ['#FFFFFF', '#DEE6F6'], nuit: ['#B4BEEC', '#7F88C8'] } satisfies Pick<Deco, 'sol' | 'nuit'>
/** Dans l'ordre : une fête passe devant la saison qui l'entoure, dans les deux hémisphères. */
export const DECOS: readonly Deco[] = [
  // ── les fêtes d'abord
  { id: 'nouvel-an', du: '12-31', au: '01-01', ...NEIGE, chute: 'confettis', toit: true, guirlande: 'g-etoiles', arbre: 'noel-sapin', loin: 'sapin-neige', coin: 'bonhomme', seuil: 'cadeau' },
  { id: 'noel', du: '12-01', au: '01-06', ...NEIGE, chute: 'neige', toit: true, guirlande: 'noel-guirlande', arbre: 'noel-sapin', loin: 'noel-sapin', coin: 'bonhomme', seuil: 'cadeau', petit: 'cadeau' },
  { id: 'amour', du: '02-07', au: '02-14', sol: ['#F9E1EA', '#EFC3D5'], nuit: ['#A880B4', '#876199'], chute: 'coeurs', guirlande: 'g-coeurs', arbre: 'arbre-coeurs', loin: 'arbre-coeurs', coin: 'fleurs', seuil: 'bouquet', petit: 'bouquet' },
  { id: 'paques', du: -14, au: 1, sol: ['#D5EFC6', '#ACDCA2'], chute: 'petales', guirlande: 'g-oeufs', arbre: 'cerisier', loin: 'cerisier', coin: 'oeufs', seuil: 'fleurs' },
  { id: 'halloween', du: '10-18', au: '11-02', sol: ['#CBE3A6', '#9FC47B'], chute: 'feuilles', guirlande: 'g-citrouilles', arbre: 'arbre-automne', loin: 'arbre-automne', coin: 'citrouille', seuil: 'citrouille' },
  // ── l'hiver
  { id: 'hiver', du: '12-01', au: '03-19', saison: true, ...NEIGE, chute: 'neige', toit: true, arbre: 'sapin-neige', loin: 'sapin-neige', coin: 'bonhomme', seuil: 'buches' },
  // ── le printemps
  { id: 'cerisiers', du: '03-20', au: '04-30', saison: true, sol: ['#D8F0CB', '#B3DFAA'], chute: 'petales', guirlande: 'g-fleurs', arbre: 'cerisier', loin: 'cerisier', coin: 'fleurs', seuil: 'herisson' },
  { id: 'jardin', du: '05-01', au: '06-20', saison: true, sol: ['#CDEDB9', '#A0D990'], chute: 'papillons', guirlande: 'g-fanions', arbre: 'oranger', coin: 'fleurs', seuil: 'arrosoir', petit: 'arrosoir' },
  // ── l'été
  { id: 'bal', du: '07-10', au: '07-20', saison: true, sol: ['#DDEDA6', '#B9DA80'], chute: 'confettis', guirlande: 'g-lampions', arbre: 'oranger', loin: 'tournesols', coin: 'tournesols', seuil: 'guitare', petit: 'guitare' },
  { id: 'ete', du: '06-21', au: '07-31', saison: true, sol: ['#DDEDA6', '#B9DA80'], chute: 'papillons', arbre: 'oranger', loin: 'tournesols', coin: 'tournesols', seuil: 'arrosoir' },
  { id: 'plage', du: '08-01', au: '08-31', saison: true, sol: ['#FAE9C6', '#EFD29A'], chute: 'papillons', arbre: 'palmier', loin: 'palmier', coin: 'parasol', seuil: 'chateau' },
  { id: 'rentree', du: '09-01', au: '09-21', saison: true, sol: ['#DCE8AE', '#BACF86'], chute: 'feuilles', guirlande: 'g-fanions', arbre: 'oranger', coin: 'pommes' },
  // (la rentrée sans cartable devant la porte : Elisa, 29 déc.)
  // ── l'automne (sur du vert, pas du beige : Elisa, 29 déc.)
  { id: 'automne', du: '09-22', au: '11-02', saison: true, sol: ['#D2E8AC', '#A9CC80'], chute: 'feuilles', guirlande: 'g-feuilles', arbre: 'arbre-automne', loin: 'arbre-automne', coin: 'foin', seuil: 'feuilles' },
  { id: 'foret', du: '11-03', au: '11-30', saison: true, sol: ['#C3DDA0', '#94BB74'], chute: 'feuilles', guirlande: 'g-feuilles', arbre: 'arbre-automne', loin: 'arbre-automne', coin: 'champignons', seuil: 'herisson' },
]

/** Un anniversaire dans la maison (Elisa, 30 déc. : « pareil, widget + écran »). La saison reste là (la neige, l'herbe, les arbres) : la
 *  fête s'installe par-dessus. */
export const enFete = (d: Deco): Deco => ({ ...d, id: 'anniversaire', chute: 'confettis', guirlande: 'g-anniversaire', coin: 'gateau', seuil: 'cadeaux', petit: 'gateau', ballons: 'ballons' })

export const decoNommee = (id: string) => DECOS.find((d) => d.id === id)
export const jourDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export type Datee = Deco & { debut: string; fin: string }
/** Une déco, à ses dates de cette année-là. */
function datee(d: Deco, an: number, sud: boolean): Datee {
  if (typeof d.du === 'number' || typeof d.au === 'number') {
    const p = paques(an), a = (n: number) => jourDe(new Date(p.getFullYear(), p.getMonth(), p.getDate() + n))
    return { ...d, debut: a(Number(d.du)), fin: a(Number(d.au)) }
  }
  const quand = (md: string, y: number) => {
    const [m, j] = md.split('-').map(Number), dec = sud && d.saison ? 6 : 0
    // (le dernier jour d'un mois reste le dernier jour : « 08-31 » devient le 28 février, « 11-30 » le 31 mai)
    const dernier = (k: number) => new Date(y, k + 1, 0).getDate()
    return jourDe(new Date(y, m - 1 + dec, j >= dernier(m - 1) ? dernier(m - 1 + dec) : Math.min(j, dernier(m - 1 + dec))))
  }
  return { ...d, debut: quand(d.du, an), fin: quand(d.au, d.au < d.du ? an + 1 : an) }
}

/** Celles du jour et de ce qui vient, dans l'ordre : la première qui a ce jour-là est la bonne. */
export function decosAutour(d: Date, apres: number, sud = false): Datee[] {
  const ici = jourDe(d), bientot = jourDe(new Date(d.getFullYear(), d.getMonth(), d.getDate() + apres)), an = d.getFullYear()
  return DECOS.flatMap((x) => [an - 1, an, an + 1].map((a) => datee(x, a, sud)).filter((y) => y.fin >= ici && y.debut <= bientot))
}
export const decoDuJour = (d: Date, sud = false, fete = false): Deco | null => {
  const x = decosAutour(d, 0, sud)[0]
  return x ? (fete ? enFete(x) : x) : null
}

// ───────── Les couleurs ─────────

const rvb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
/** Entre deux couleurs : 0, la première ; 1, la seconde. */
export const entre = (a: string, b: string, t: number) => `#${rvb(a).map((v, i) => Math.round(v + (rvb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
/** La même teinte, plus ou moins vive et claire. */
function nuance(h: string, vif: number, clair: number): string {
  const [r, g, b] = rvb(h).map((v) => v / 255), haut = Math.max(r, g, b), bas = Math.min(r, g, b), e = haut - bas
  const t = !e ? 0 : haut === r ? ((g - b) / e + 6) % 6 : haut === g ? (b - r) / e + 2 : (r - g) / e + 4
  const c = (1 - Math.abs(2 * clair - 1)) * vif, x = c * (1 - Math.abs((t % 2) - 1)), m = clair - c / 2
  return `#${[[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(t) % 6].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}
/** L'herbe la nuit : la même teinte, plus profonde, jamais grise (comme le vert de la nuit d'origine). */
export const solDeNuit = ({ sol: [h, b], nuit }: Pick<Deco, 'sol' | 'nuit'>): [string, string] => nuit ?? [nuance(h, 0.3, 0.53), nuance(b, 0.31, 0.4)]

/** Les quatre teintes des collines de l'accueil : celles du fond, puis celle de devant. */
export function collines(d: Pick<Deco, 'sol' | 'nuit'>, nuit: boolean): [string, string, string, string] {
  const [h, b] = nuit ? solDeNuit(d) : d.sol
  return [entre(h, b, 0.18), entre(h, b, 0.62), entre(h, b, 0.36), b]
}

/** Là où le jardin se fond dans la page : la teinte de la colline de devant, tout en bas du décor. */
export const herbeDuBas = (d: Deco, nuit: boolean) => { const c = collines(d, nuit); return entre(c[2], c[3], 0.36) }

// ───────── Le widget ─────────

/** Une image, sa place (Decos.swift explique « ou », x, y, h, l) et ses conditions. */
export type Couche = { i: string; ou: 'fond' | 'maison' | 'sol' | 'devant'; x: number; y: number; h: number; l?: number; t?: 'petit' | 'moyen'; m?: string; max?: number; nuit?: boolean }
/** La neige dépasse un peu du toit (le chalet a déjà la sienne). */
export const TOIT: Record<string, number> = { maison: 1.036, appartement: 1.033 }
/** Au-dessus de la porte, selon la maison ; en part de l'image de la maison : le milieu, le bas, la hauteur. */
export const GUIRLANDE: Record<string, { x: number; y: number; h: number }> = {
  maison: { x: 0.475, y: 0.74, h: 0.19 },
  appartement: { x: 0.55, y: 0.81, h: 0.17 },
  chalet: { x: 0.44, y: 0.74, h: 0.19 },
}
/** À côté de la porte, contre le mur ; du côté de la boîte aux lettres, qui prend cette place dans l'appli quand on l'a. */
export const SEUIL: Record<string, { x: number; y: number; h: number }> = {
  maison: { x: 0.24, y: 1.02, h: 0.27 },
  appartement: { x: 0.27, y: 1.01, h: 0.23 },
  chalet: { x: 0.17, y: 1.02, h: 0.27 },
}
/** Les hauteurs qui ne sont pas les mêmes : un arbre, une fleur, un hérisson. */
export const TAILLE: Record<string, number> = { herisson: 0.62, feuilles: 0.6, buches: 0.62, oeufs: 0.72, bouquet: 1.05, cadeau: 0.86, guitare: 1.08, arrosoir: 0.8, foin: 0.9, parasol: 1.25, tournesols: 1.15, chateau: 0.98, 'g-anniversaire': 0.74, gateau: 1.12, cadeaux: 1.1 }
export const taille = (n: string) => TAILLE[n] ?? 1
/** Dans le petit widget, la famille cache la porte et le coin (Elisa, 29 déc.) : un seul objet, devant, au ras du bord droit. Sa
 *  hauteur, pour qu'il tienne à côté des pieds du dernier. */
export const PETIT: Record<string, number> = { bonhomme: 0.31, cadeau: 0.24, bouquet: 0.27, oeufs: 0.18, citrouille: 0.245, fleurs: 0.24, arrosoir: 0.2, guitare: 0.24, tournesols: 0.27, parasol: 0.27, pommes: 0.25, foin: 0.23, champignons: 0.245, gateau: 0.29 }
const arrondi = (n: number) => Math.round(n * 1000) / 1000

export function couchesDuWidget(d: Deco): Couche[] {
  const l: Couche[] = [
    { i: `c-${d.chute}`, ou: 'fond', x: 0.5, y: 1, h: 1, l: 1, t: 'moyen' },
    { i: `c-${d.chute}-petit`, ou: 'fond', x: 0.5, y: 1, h: 1, l: 1, t: 'petit' },
  ]
  if (d.loin) for (const [x, y, h, t] of [[0.045, 0.79, 0.2, 'moyen'], [0.115, 0.775, 0.15, 'moyen'], [0.895, 0.78, 0.17, 'moyen'], [0.96, 0.8, 0.22, 'moyen'], [0.07, 0.8, 0.2, 'petit'], [0.94, 0.8, 0.16, 'petit']] as const) l.push({ i: d.loin, ou: 'fond', x, y, h, t })
  // (sans arbres au loin, le petit restait vide à quatre : celui du jardin y pousse aussi)
  else for (const [x, h] of [[0.07, 0.2], [0.94, 0.16]]) l.push({ i: d.arbre, ou: 'fond', x, y: 0.8, h, t: 'petit' })
  if (d.toit) for (const [m, h] of Object.entries(TOIT)) l.push({ i: `noel-toit-${m}`, ou: 'maison', x: 0.5, y: 1, h, l: 1, m })
  if (d.guirlande) for (const [m, g] of Object.entries(GUIRLANDE)) l.push({ i: d.guirlande, ou: 'maison', ...g, h: arrondi(g.h * taille(d.guirlande)), m })
  // (les ballons, derrière la maison : on les voit même quand la famille est nombreuse)
  if (d.ballons) l.push({ i: d.ballons, ou: 'fond', x: 0.645, y: 0.72, h: 0.6, t: 'moyen' }, { i: d.ballons, ou: 'fond', x: 0.87, y: 0.86, h: 0.58, t: 'petit' })
  const devant = d.petit ?? d.coin, grand = d.ballons ?? d.arbre
  if (d.seuil) for (const [m, g] of Object.entries(SEUIL)) l.push({ i: d.seuil, ou: 'maison', x: g.x, y: g.y, h: arrondi(g.h * taille(d.seuil)), m, ...(devant === d.seuil ? { t: 'moyen' as const } : {}) })
  l.push(
    { i: grand, ou: 'sol', x: 0.05, y: 1, h: d.ballons ? 0.7 : 0.55, t: 'moyen', max: 4 },
    { i: grand, ou: 'sol', x: 0.06, y: 1, h: d.ballons ? 0.6 : 0.5, t: 'petit', max: 3 },
    { i: d.coin, ou: 'sol', x: 0.95, y: 1.02, h: arrondi(0.36 * taille(d.coin)), t: 'moyen', max: 4 },
    { i: devant, ou: 'devant', x: 0.968, y: 1.035, h: PETIT[devant] ?? 0.24, t: 'petit', max: 4 },
  )
  return l
}

/** Ce que l'iPhone reçoit : la déco du jour et celles des deux mois qui viennent. Elles arrivent et repartent à leur date, même si on
 *  n'ouvre pas Nidoo ce jour-là. */
export const decosDuWidget = (d: Date, sud = false, fetes: readonly { jour: string; maison: string }[] = []) => [
  // les anniversaires passent devant ; `f` : seulement sur le widget de cette maison
  ...fetes.flatMap(({ jour, maison }) => {
    const x = decoDuJour(new Date(`${jour}T12:00`), sud, true)
    return x ? [{ ...pourWidget({ ...x, debut: jour, fin: jour }), f: maison }] : []
  }),
  ...decosAutour(d, 60, sud).map(pourWidget),
]
const pourWidget = (x: Datee) => ({ id: x.id, du: x.debut, au: x.fin, sol: { jour: x.sol, nuit: solDeNuit(x) }, couches: couchesDuWidget(x) })
