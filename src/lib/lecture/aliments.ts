// Ce qui se mange, dans une phrase : « j'ajoute l'escalope de poulet, l'ail râpé » → escalope de poulet, ail. Les noms sont ceux des
// rayons de la liste de courses (src/lib/courses.ts) : un aliment reconnu ici l'est aussi dans la liste.
import { CATALOGUE, cle, fiche } from '../courses'
import { ABREGES, ALIAS, ALIAS_PLUS } from '../coursesDonnees'
import { majuscule, plat } from './texte'
import { gestesAccentues } from './verbes'

const RAYONS = new Set(['fruits', 'boulangerie', 'boucherie', 'cremerie', 'epicerie', 'sucre', 'boissons', 'surgeles'])
/** Un plat fini (« une tarte », « des crêpes »), ou un mot qui veut dire autre chose en cuisine (« le blanc », « une boule »). */
const PAS_UN_INGREDIENT = /^(?:tarte|quiche|pizza|crepe|gateau|cake|gaufre|soupe|veloute|salade (?:compose|de)|gratin|lasagne|flan|mousse|glace|glacon|sauce|marinade|farce|pate|gouter|repas|dessert|biscuit|cookie|brownie|muffin|pancake|bouchee|rouleau|roule|boule|boulette|baton|batonnet|cornet|cone|bol|verre|plat|plaque|moule|ficelle|flute|couronne|batard|palmier|navette|chausson|carre|barre|bar|sole|raie|loup|vive|sabre|julienne|poele|purée|puree|burger|sandwich|tacos|wrap|panini|croque|bonbon|sucette|tablette|the|cafe|infusion|jus|sirop|soda|boisson|cocktail|tartare|haché|hache|roti|fleur|feuille|graine|poudre|bouillie|compote|confiserie|fruit|pain perdu|omelette|galette|beignet|donut|scone|charlotte|nature|bleu|onglet|plancha|roulade|saucier|fondue|raclette party|bouillon|epice|herbe|condiment|conserve|aromate|eau|meringue|tempura|chantilly|pain de|torti|risotto|paella|couscous garni|tajine|chili|curry de|brochette|merveilleux|cornichon frais|chapelure maison|poche|orge|lieu|bio|creme dessert|petit dejeuner|minute|plume|croute|pavot fr|palet|colorant)$/
/** Ces mots-là sont bien des ingrédients, même s'ils ressemblent à un plat, ou s'ils ne se rangent dans aucun rayon ; et ceux-ci n'en sont pas. */
const EN_PLUS = ['pâte à pizza', 'pâte feuilletée', 'pâte brisée', 'pâte sablée', 'fromage râpé', 'fromage frais', 'fromage blanc', 'fromage', 'bouillon', 'cube de bouillon', 'bouillon de volaille', 'bouillon de légumes', 'viande hachée', 'viande', 'colorant', 'colorant alimentaire', 'raclette', 'chantilly', 'jus de citron', "jus d'orange", 'épices', 'herbes de provence', "fleur d'oranger", 'graines de sésame', 'sésame', 'oignons frits',
  'levure de bière', 'levure boulangère', 'levure de boulanger', 'levure sèche', 'levure fraîche', 'sucre vanillé', 'sucre blanc', 'vermicelles de riz', 'crème de marrons', 'beurre de cacahuète', 'pépites de chocolat', 'piment', 'piment doux', 'concentré de tomate', 'coulis de tomate', 'sauce tomate', 'sauce soja', 'sauce huître', 'crème liquide', 'crème fraîche', 'crème', "poudre d'amande", 'poudre de noisette', 'galettes de riz', 'feuilles de brick', 'feuilles de riz', 'feuille de laurier',
  'laurier', 'pâte à tartiner', 'thé matcha', 'matcha', 'café', 'blanc de poulet', "blancs d'œufs", "jaunes d'œufs", "jaune d'œuf", 'escalope de poulet', 'escalope', 'cuisses de poulet', 'pilons de poulet', 'nouilles', 'pain burger', 'pain de mie', 'tortilla', 'wrap', 'légumes', 'poisson', 'sirop d’érable', 'chapelure', 'lait de coco', 'pâte de curry', 'purée de tomate', 'vinaigre blanc', 'persil séché', 'ail en poudre', 'oignon en poudre', 'paprika fumé', 'noix de muscade', 'cassonade', 'yaourt', 'pain dur', 'bicarbonate', 'pâtes', 'galette wrap', 'lasagnes', 'feuilles de lasagnes', 'béchamel', 'caramel', 'cacao', 'extrait de vanille', 'fromage à raclette', 'crème de coco', 'sauce nuoc nam', 'pilons', 'aubergines']
const JAMAIS = ["pomme d'amour", "pommes d'amour", 'papier sulfurisé', 'chinois', 'glaçage', 'nappage', 'papier', 'sable', 'plat', 'petit', 'vinaigrette', 'four', 'crème pâtissière', 'rouge', 'blanc', 'rosé', 'blanche', 'noir', 'vert', 'fond', 'robot', 'moule', 'moules à gâteau']
/** Les autres noms des articles (« levure », « maïzena »), et l'article qu'ils veulent dire. */
const autresNoms = () => `${ALIAS}\n${ALIAS_PLUS}\n${ABREGES}`.split('\n').flatMap((l) => { const [g, d] = l.split('='), f = d && fiche(d.trim()); return f ? g.split(',').map((x) => [cle(x), f] as const) : [] })
let noms: Set<string> | null = null, jamais: Set<string> | null = null
function connus(): Set<string> {
  if (noms) return noms
  jamais = new Set(JAMAIS.map(cle))
  noms = new Set()
  for (const [k, f] of [...CATALOGUE.map((f) => [cle(f.nom), f] as const), ...autresNoms()]) if (k.length > 1 && RAYONS.has(f.rayon) && !PAS_UN_INGREDIENT.test(k)) noms.add(k)
  for (const v of EN_PLUS) noms.add(cle(v))
  for (const k of jamais) noms.add(k)
  return noms
}
export type Aliment = { nom: string; de: number; a: number }
/** Les aliments d'un texte, tels qu'il les nomme, avec leur place ; le nom le plus long gagne (« lait de coco » avant « lait »). */
export function alimentsDans(texte: string): Aliment[] {
  const c = connus(), mots = [...texte.matchAll(/[\p{L}\d]+/gu)].map((m) => ({ de: m.index!, a: m.index! + m[0].length })), r: Aliment[] = []
  for (let i = 0; i < mots.length; i++) {
    for (let n = Math.min(5, mots.length - i); n > 0; n--) {
      const s = texte.slice(mots[i].de, mots[i + n - 1].a), k = cle(s)
      if ((n > 1 && /[.,;:!?\n()]/.test(s)) || !c.has(k)) continue
      // « mais » n'est pas du maïs, « la pâte » n'est pas des pâtes, « le blé » se dit avec son accent
      const faux = (n === 1 && /^mais$/i.test(s)) || (n === 1 && plat(s) === 'pate')
      if (!faux && !jamais!.has(k)) r.push({ nom: majuscule(s.replace(/\s+/g, ' ')), de: mots[i].de, a: mots[i + n - 1].a })
      i += n - 1
      break
    }
  }
  return r
}
let accents: Map<string, string> | null = null
/** Les accents qu'on ne met pas en écrivant vite : « creme fraiche », « prechauffez », « tres finement ». Un mot qui existe aussi sans accent reste. */
export function accentsCuisine(t: string): string {
  if (!accents) {
    const vus = new Map<string, Set<string>>()
    const mots = [...CATALOGUE.map((f) => f.nom), ...EN_PLUS, ...gestesAccentues(), 'très', 'après', 'étape', 'étapes', 'bientôt', 'mélange', 'dés', 'côté', 'côtés', 'légèrement', 'délicatement', 'préparation', 'température', 'réfrigérateur', 'congélateur', 'épaisse', 'épais', 'poêle', 'pâte', 'tiède', 'épaisseur', 'gâteau', 'gâteaux', 'déco', 'émincé', 'émincés', 'émincée', 'dorée', 'dorées', 'séparément', 'œuf', 'œufs', 'entière', 'entières', 'lamelles', 'reste', 'coupe', 'des', 'cote', 'sale', 'sales', 'casse', 'monte', 'beurre', 'beurré', 'peche', 'passe', 'mais', 'the', 'ces', 'eclair', 'gene', 'genes', 'melange', 'depose', 'cree', 'prepare', 'separe', 'epaule', 'mure', 'mures', 'ananas', 'cafe']
    for (const m of mots) for (const w of m.split(/[^\p{L}]+/u)) if (w.length > 2) { const k = plat(w); vus.set(k, (vus.get(k) ?? new Set()).add(w.toLowerCase())) }
    accents = new Map([...vus].filter(([k, x]) => x.size === 1 && !x.has(k)).map(([k, x]) => [k, [...x][0]]))
    for (const [k, v] of [['pate', 'pâte'], ['pates', 'pâtes'], ['rapes', 'râpés'], ['rapee', 'râpée'], ['hache', 'haché'], ['oeuf', 'œuf'], ['oeufs', 'œufs'], ['creme', 'crème'], ['a cafe', 'à café']]) accents.set(k, v)
  }
  return t.replace(/[\p{L}]+/gu, (w) => { const x = /^[a-z]+$/i.test(w) ? accents!.get(w.toLowerCase()) : undefined; return !x ? w : w === w.toUpperCase() && w.length > 1 ? x.toUpperCase() : /^[A-Z]/.test(w) ? majuscule(x) : x })
}
/** Un mot de cuisine qui ne s'achète pas : « plat », « four », « robot ». */
export const pasUnAliment = (nom: string) => { connus(); return jamais!.has(cle(nom)) }
/** Est-ce le nom d'un aliment connu ? */
export const estAliment = (nom: string) => connus().has(cle(nom)) || !!fiche(nom)
