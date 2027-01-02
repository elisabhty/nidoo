// Les régimes et les objectifs nutritionnels des recettes (Elisa, 1ᵉʳ déc. : « recette végétarienne, vegan, bébé,
// adaptée à un rééquilibrage alimentaire, diversification, sans gluten, low carb, sans lactose, cétogène » ; et « un
// filtre distinct Objectif nutritionnel : léger, riche en protéines, riche en fibres, équilibré, sans sucres ajoutés »).
//
// Ce qui se lit dans les ingrédients se déduit d'eux, pour toutes les recettes d'un coup, et prudemment (un doute :
// la recette n'a pas l'étiquette) : végétarien, vegan, sans gluten, sans lactose, sans sucres ajoutés. Le reste se
// donne recette par recette (une colonne de plus dans les données) : bébé, diversification (avec l'âge),
// rééquilibrage, low carb, cétogène, léger, riche en protéines, riche en fibres, équilibré.
//
// Repères (pour donner ces étiquettes) :
// - sans gluten : ni blé, seigle, orge, avoine (non certifiée), épeautre, ni ce qui en contient souvent (sauce soja,
//   bouillon en cube, chapelure, bière, gochujang, miso) — le tamari remplace la sauce soja ;
// - sans lactose : aucun produit laitier (lait, crème, beurre, fromages, yaourts) ;
// - low carb : environ 20 g de glucides nets par portion au plus ; cétogène : une dizaine au plus, riche en graisses ;
// - rééquilibrage : l'assiette du PNNS (Manger Bouger) : des légumes, une protéine, un féculent complet ou des légumes
//   secs, peu de matières grasses saturées, fait maison ;
// - léger : un plat autour de 450 kcal par portion au plus (une entrée, un dessert : bien moins) ;
// - riche en protéines : au moins 20 % de l'énergie apportée par les protéines (règlement européen 1924/2006) ;
// - riche en fibres : au moins 6 g pour 100 g ou 3 g pour 100 kcal (même règlement), ici une portion de légumes secs,
//   de céréales complètes ou beaucoup de légumes ;
// - équilibré : un plat complet (légumes, protéines, féculents) dans les proportions du PNNS ;
// - sans sucres ajoutés : ni sucre, ni miel, ni sirop, ni rien qui sucre (dattes, chocolat, confiture…).
// Bébé et diversification : les repères de Santé publique France (2021) : de 4 à 6 mois révolus pour commencer, des
// purées lisses puis des morceaux fondants, 10 g de viande, de poisson ou d'œuf par jour de 6 mois à 1 an (puis 20 à
// 30 g), une cuillère à café d'huile (colza) par repas, ni sel ni sucre ajoutés, pas de miel avant 1 an, tout bien cuit.

import { cle } from './courses'

export type Regime = 'vegetarien' | 'vegan' | 'pescetarien' | 'sansporc' | 'bebe' | 'diversification' | 'reequilibrage' | 'sansgluten' | 'lowcarb' | 'sanslactose' | 'keto' | 'grossesse' | 'brunch'
export type Objectif = 'leger' | 'proteines' | 'fibres' | 'equilibre' | 'sanssucre' | 'antiinflammatoire'

/** Dans l'ordre où Elisa les a demandés (pescétarien et sans porc : la revue du 1er déc.). */
export const REGIMES: { key: Regime; label: string; emoji: string }[] = [
  { key: 'vegetarien', label: 'Végétarien', emoji: '🥕' },
  { key: 'vegan', label: 'Vegan', emoji: '🌱' },
  { key: 'pescetarien', label: 'Pescétarien', emoji: '🐟' },
  { key: 'sansporc', label: 'Sans porc', emoji: '🚫' },
  { key: 'bebe', label: 'Bébé', emoji: '🧸' },
  { key: 'reequilibrage', label: 'Rééquilibrage', emoji: '⚖️' },
  { key: 'diversification', label: 'Diversification', emoji: '🥄' },
  { key: 'sansgluten', label: 'Sans gluten', emoji: '🌾' },
  { key: 'lowcarb', label: 'Low carb', emoji: '🥩' },
  { key: 'sanslactose', label: 'Sans lactose', emoji: '🥛' },
  { key: 'keto', label: 'Cétogène', emoji: '🥑' },
  { key: 'grossesse', label: 'Grossesse', emoji: '🤰' },
  { key: 'brunch', label: 'Brunch', emoji: '🥞' },
]
export const OBJECTIFS: { key: Objectif; label: string; emoji: string }[] = [
  { key: 'leger', label: 'Léger', emoji: '🪶' },
  { key: 'proteines', label: 'Riche en protéines', emoji: '💪' },
  { key: 'fibres', label: 'Riche en fibres', emoji: '🫘' },
  { key: 'equilibre', label: 'Équilibré', emoji: '🍽️' },
  { key: 'sanssucre', label: 'Sans sucres ajoutés', emoji: '🍎' },
  { key: 'antiinflammatoire', label: 'Anti-inflammatoire', emoji: '🫚' },
]

// Les mots qui trahissent un ingrédient (sur la forme comparable : minuscules, sans accents ni pluriel).
export const re = (mots: string) => new RegExp(`(?:^| )(?:${mots})(?: |$)`)
const VIANDE = re(
  'viande|boeuf|veau|porc|agneau|mouton|poulet|dinde|canard|lapin|jambon|lardon|bacon|lard|saucisse|saucisses de [a-z ]+|merguez|chorizo|saucisson|rosette|steak|rumsteck|roti|filet mignon|gigot|epaule d agneau|plat de cote|o a moelle|travers|escalope|cuisse|magret|foie gra|chapon|chair a saucisse|confit de canard|poitrine|chipolata|fond de veau|bouillon de volaille|bouillon de boeuf|gelatine|bourguignon|blanquette|kefta|haut de cuisse|blanc de poulet|blanc de dinde|gyoza',
)
const POISSON = re(
  'poisson|saumon|thon|cabillaud|colin|lieu|merlu|sardine|maquereau|truite|crevette|moule|huitre|saint jacque|noix de saint jacque|encornet|calamar|poulpe|anchoi|surimi|crabe|homard|langoustine|haddock|dorade|daurade|bar|sole|tilapia|tarama|nuoc mam|sauce poisson|oeuf de lump',
)
// le porc, et ce qui en contient presque toujours (charcuterie, saucisses, gélatine) ; la merguez, le jambon de dinde, non
export const PORC = re(
  'porc|jambon|jambon cru|lardon|bacon|lard|saucisson|rosette|chorizo|chipolata|saucisse|chair a saucisse|travers|filet mignon|poitrine|rillette|knacki|gelatine|plat de cote de porc|roti de porc|cervela|boudin|andouille|gyoza',
)
export const PAS_PORC = re('jambon de dinde|jambon de poulet|saucisse de volaille|merguez')
export const LAITIER = re(
  'lait|creme fraiche|creme liquide|creme chantilly|beurre|fromage|fromage frai|fromage rape|parmesan|mozzarella|comte|emmental|gruyere|chevre|feta|mascarpone|ricotta|reblochon|cheddar|raclette|fondue|yaourt|yaourt nature|yaourt grec|skyr|cottage cheese|petit suisse|ghee|glace a la vanille|pate feuilletee|pate brisee|brioche|croissant|pain de mie|blini|gnocchi|chocolat au lait|lait concentre|creme de marron|biscuit cuillere|lait infantile|lait de croissance',
)
// ce qui porte « lait » ou « crème » sans en être
export const PAS_LAITIER = re('lait de coco|lait d amande|lait d avoine|lait de soja|lait de riz|lait sans lactose|creme de coco|creme de soja|creme d avoine|yaourt au soja|yaourt sans lactose|beurre de cacahuete')
const OEUF = re('oeuf|mayonnaise')
const MIEL = re('miel')
export const GLUTEN = re(
  // les saucisses en contiennent souvent (liants) : prudence
  'saucisse|merguez|chipolata|chair a saucisse|pate|spaghetti|lasagne|cannelloni|coquillette|pate alphabet|vermicelle|farine|pain|baguette|chapelure|semoule|couscou|boulgour|frik|ble|seigle|orge|epeautre|avoine|flocon d avoine|biscuit|biscuit cuillere|brioche|croissant|blini|gnocchi|tortilla|pate a pizza|pate brisee|pate feuilletee|feuille de brick|sauce soja|sauce teriyaki|biere|bouillon|bouillon de legume|bouillon de volaille|bouillon de boeuf|fond de veau|gochujang|pate miso|nouille soba|nouille udon|pain d epice|cereale|cereale infantile|seitan|crouton|speculoo|speculoos|petit beurre|cheveu d ange|cheveux d ange|kadaif|gyoza',
)
export const SANS_GLUTEN_SUR = re('pate de curry|pate d arachide|pate de noix de palme|pate de datte|nouille de riz|vermicelle de riz|galette de riz|farine de sarrasin|farine de pois chiche|farine de riz|farine de mai|pate sans gluten|pain sans gluten|pate a tartiner')
const SUCRE = re(
  'sucre|sucre vanille|sucre glace|sucre perle|cassonade|miel|sirop|sirop d erable|sirop de liege|confiture|chocolat|chocolat patissier|pepite de chocolat|oeuf en chocolat|ketchup|sauce barbecue|biscuit|bonbon|creme de marron|lait concentre|glace a la vanille|pain d epice|fruit confit|datte|creme chantilly|cereale|pain de mie|pain burger|brioche|confit d oignon|sauce teriyaki|amaretto|rhum|kirsch|compote|speculoo|speculoos|petit beurre|creme de pistache',
)
const SANS_SUCRE_SUR = re('compote sans sucre|compote bebe')

// Anti-inflammatoire (Elisa, 2 déc.) : proche du régime méditerranéen — des poissons gras (oméga-3), des légumes
// (verts, crucifères, tomates), des légumes secs, des céréales complètes, des fruits rouges, des noix et des graines,
// les huiles d'olive, de colza ou de noix, le curcuma et le gingembre ; et ni charcuterie, ni viande rouge, ni sucre,
// ni friture, ni produit transformé, ni beurre ou crème ; les herbes, l'ail et les produits fermentés (yaourt, skyr,
// miso) comptent aussi. Un repère, déduit des ingrédients : au moins trois points
// (le poisson gras en vaut deux) et rien de ce qu'on évite.
const ANTI_INFLA: [RegExp, number][] = [
  [re('saumon|maquereau|sardine|hareng|truite|thon frai|anchoi'), 2],
  [re('lentille|lentille corail|lentille verte|poi chiche|haricot rouge|haricot blanc|haricot noir|flageolet|edamame|feve'), 1],
  [re('quinoa|riz complet|sarrasin|farine de sarrasin|flocon d avoine|boulgour|riz brun|frik'), 1],
  [re('epinard|epinard frai|brocoli|chou|chou vert|chou rouge|chou fleur|chou kale|pak choi|tomate|tomate cerise|tomate concassee|courgette|poivron|aubergine|patate douce|butternut|potiron|carotte|betterave|avocat|concombre|salade|poireau|fenouil|artichaut|champignon|haricot vert|petit poi|pousse de soja|oignon rouge|algue nori'), 1],
  [re('fruit rouge|myrtille|framboise|fraise|cerise|grenade|kiwi|orange|citron|citron vert|mangue|pomme|poire'), 1],
  [re('ail|persil|coriandre|menthe|basilic|origan|thym|romarin|aneth|ciboulette|herbe de provence'), 1],
  [re('yaourt|yaourt nature|yaourt grec|skyr|kefir|pate miso'), 1],
  [re('noix|amande|poudre d amande|noisette|graine de chia|graine de lin|graine de sesame|graine de courge|tahini'), 1],
  [re('huile d olive|huile de colza|huile de noix'), 1],
  [re('curcuma|gingembre|curry|garam masala'), 1],
]
const PRO_INFLA = re(
  'lardon|bacon|lard|jambon|jambon cru|saucisse|saucisses de [a-z ]+|saucisson|rosette|chorizo|merguez|chair a saucisse|poitrine|chipolata|boeuf|veau|agneau|epaule d agneau|gigot|steak|steak hache|viande hachee|rumsteck|roti de boeuf|plat de cote|o a moelle|bourguignon|bœuf a fondue|foie gra|confit de canard|magret|frite|chip|pate feuilletee|pate brisee|pain de mie|pain burger|ketchup|mayonnaise|sauce barbecue|creme fraiche|creme liquide|creme chantilly|fromage rape|cheddar|raclette|reblochon|mascarpone|beurre|huile de tournesol|huile de palme|pate de noix de palme|cube de bouillon|biscuit|glace a la vanille',
)
const antiInflammatoire = (noms: string[]) => {
  if (contient(noms, PRO_INFLA) || contient(noms, SUCRE, SANS_SUCRE_SUR)) return false
  const points = ANTI_INFLA.reduce((s, [mots, p]) => s + (contient(noms, mots) ? p : 0), 0)
  return points >= 3
}

export const contient = (noms: string[], mots: RegExp, sauf?: RegExp) => noms.some((n) => mots.test(n) && !(sauf && sauf.test(n)))

/** Ce qui se déduit des ingrédients (tous comptent, ceux du placard aussi). */
export function regimesDeduits(ingredients: { nom: string }[]): { regimes: Regime[]; objectifs: Objectif[] } {
  const noms = ingredients.map((i) => cle(i.nom))
  const regimes: Regime[] = []
  const vege = !contient(noms, VIANDE) && !contient(noms, POISSON)
  const laitier = contient(noms, LAITIER, PAS_LAITIER)
  if (vege) regimes.push('vegetarien')
  if (vege && !laitier && !contient(noms, OEUF) && !contient(noms, MIEL)) regimes.push('vegan')
  // pas de viande, du poisson : pescétarien (les plats végétariens aussi)
  if (!contient(noms, VIANDE)) regimes.push('pescetarien')
  if (!contient(noms, PORC, PAS_PORC)) regimes.push('sansporc')
  if (!contient(noms, GLUTEN, SANS_GLUTEN_SUR)) regimes.push('sansgluten')
  if (!laitier) regimes.push('sanslactose')
  const objectifs: Objectif[] = contient(noms, SUCRE, SANS_SUCRE_SUR) ? [] : ['sanssucre']
  if (antiInflammatoire(noms)) objectifs.push('antiinflammatoire')
  return { regimes, objectifs }
}

/** Les étiquettes données à la main (« bebe age:6 fibres ») : régimes, objectifs, et l'âge (en mois) pour bébé. */
export function etiquettes(texte: string): { regimes: Regime[]; objectifs: Objectif[]; age: number | null } {
  const mots = texte.split(/[\s,]+/).filter(Boolean)
  const age = mots.find((m) => m.startsWith('age:'))
  return {
    regimes: mots.filter((m): m is Regime => REGIMES.some((r) => r.key === m)),
    objectifs: mots.filter((m): m is Objectif => OBJECTIFS.some((o) => o.key === m)),
    age: age ? Number(age.slice(4)) : null,
  }
}

/** Une recette qui a tout ce qu'on a choisi (chaque régime et chaque objectif). */
export function convient(r: { regimes: Regime[]; objectifs: Objectif[] }, regimes: Regime[], objectifs: Objectif[]): boolean {
  return regimes.every((x) => r.regimes.includes(x)) && objectifs.every((x) => r.objectifs.includes(x))
}

/** « 4–6 mois », « 9 mois et + », « 12 mois et + » (la revue du 1er déc. : plus court que « Dès 4 à 6 mois »). */
export function desAge(mois: number): string {
  if (mois <= 4) return '4–6 mois'
  return `${mois} mois et +`
}

/** Les pastilles d'une recette, sans redites : vegan dit déjà végétarien, sans lactose, sans porc ; végétarien dit
 *  déjà pescétarien et sans porc ; pour bébé, l'âge (dans le sous-titre) dit déjà bébé et diversification. */
export function pastillesDe(r: { regimes: Regime[] }): Regime[] {
  const a = new Set(r.regimes)
  const sans = new Set<Regime>(['bebe', 'diversification'])
  if (a.has('vegan')) ['vegetarien', 'pescetarien', 'sansporc', 'sanslactose'].forEach((x) => sans.add(x as Regime))
  if (a.has('vegetarien')) ['pescetarien', 'sansporc'].forEach((x) => sans.add(x as Regime))
  if (a.has('pescetarien')) sans.add('sansporc')
  if (a.has('keto')) sans.add('lowcarb')
  // grossesse : un filtre, pas une pastille sur chaque fiche
  sans.add('grossesse')
  sans.add('brunch')
  return REGIMES.map((x) => x.key).filter((k) => a.has(k) && !sans.has(k))
}

/** Les pastilles de la fiche d'une recette, dans l'ordre où on les lit (Elisa, 2 déc. : « en premier ceux qu'on a
 *  sélectionnés ») : d'abord les filtres choisis que la recette respecte — tels qu'on les a choisis, même ceux qu'une
 *  autre pastille dit déjà (« Végétarien » devant « Vegan ») et ceux qui ne sont d'ordinaire que des filtres
 *  (grossesse, brunch, sans sucres ajoutés) —, puis ses autres régimes et objectifs, sans redites. */
export function pastillesFiche(
  r: { regimes: Regime[]; objectifs: Objectif[]; cat?: string },
  choisis: { regimes: readonly Regime[]; objectifs: readonly Objectif[] } = { regimes: [], objectifs: [] },
): { key: Regime | Objectif; choisi: boolean }[] {
  const mesRegimes = REGIMES.map((x) => x.key).filter((k) => choisis.regimes.includes(k) && r.regimes.includes(k))
  const mesObjectifs = OBJECTIFS.map((x) => x.key).filter((k) => choisis.objectifs.includes(k) && r.objectifs.includes(k))
  const autresRegimes = pastillesDe(r).filter((k) => !mesRegimes.includes(k))
  // « sans sucres ajoutés » : presque tous les plats salés (un filtre, pas une pastille) ; pour bébé, « équilibré » va de soi
  const autresObjectifs = OBJECTIFS.map((x) => x.key).filter((k) => r.objectifs.includes(k) && !mesObjectifs.includes(k) && k !== 'sanssucre' && (k !== 'equilibre' || r.cat !== 'bebe'))
  return [
    ...[...mesRegimes, ...mesObjectifs].map((key) => ({ key, choisi: true })),
    ...[...autresRegimes, ...autresObjectifs].map((key) => ({ key, choisi: false })),
  ]
}

/** L'âge de bébé, pour choisir ses recettes : celles qu'il peut manger à cet âge (les plus proches d'abord). */
export const AGES_BEBE: { key: string; label: string; max: number }[] = [
  { key: '4-6', label: '4–6 mois', max: 6 },
  { key: '6-8', label: '6–8 mois', max: 8 },
  { key: '9-11', label: '9–11 mois', max: 11 },
  { key: '12+', label: '12 mois et +', max: 36 },
]
export function pourAge(r: { age: number | null }, cle: string | null): boolean {
  if (!cle) return true
  const a = AGES_BEBE.find((x) => x.key === cle)
  return !!a && r.age !== null && r.age <= a.max
}
/** Ce qui ne se donne pas à un bébé : les objectifs de poids et les régimes « adultes ». */
export const PAS_POUR_BEBE: (Regime | Objectif)[] = ['leger', 'lowcarb', 'keto', 'reequilibrage', 'antiinflammatoire', 'grossesse']

// Grossesse (Elisa, 2 déc. : « ajoute filtre grossesse »). Les repères de Santé publique France et de sante.fr
// (listériose, toxoplasmose, salmonellose, zéro alcool) : pas de lait cru ni de fromages au lait cru, à pâte molle ou
// à pâte pressée non cuite (reblochon, raclette, chèvre) — les pâtes pressées cuites (comté, emmental, parmesan)
// vont ; pas de charcuterie crue (jambon cru, saucisson, rosette), de foie gras, de poisson cru ou fumé, de
// coquillages crus, de crustacés décortiqués vendus cuits servis froids, de graines germées crues ; des œufs, de la
// viande et du poisson bien cuits ; et pas d'alcool, même cuit (la cuisson n'en retire pas tout).
// Une recette va, n'y va pas, ou va avec une précaution (« remplace le vin blanc par du bouillon ») qui s'affiche
// dans sa fiche quand le filtre est choisi.
const RISQUE_GROSSESSE: [RegExp, string][] = [
  [re('reblochon|fromage a raclette|chevre|camembert|brie|roquefort|bleu|munster|maroille|morbier|mont d or|lait cru'), 'fromage au lait cru ou à pâte molle'],
  [re('jambon cru|rosette|saucisson|rillette|pate de campagne'), 'charcuterie crue'],
  [re('foie gra'), 'foie gras'],
  [re('saumon fume|truite fumee|tarama'), 'poisson fumé ou cru'],
  [re('huitre'), 'huîtres crues'],
  [re('pousse de soja'), 'graines germées crues'],
]
const NON_GROSSESSE: Record<string, string> = {
  Q02: 'œufs à peine cuits', D08: 'œufs crus', D09: 'œufs crus', D24: 'œufs peu cuits', SG01: 'poisson cru', SG02: 'poisson cru',
  E04: 'crevettes cuites servies froides', F13: 'viande peu cuite', W04: 'vin', FR1: 'vin', BE1: 'bière', W09: 'vin et kirsch',
}
const OEUFS_CUITS = 'fais bien cuire les œufs, jaune compris'
const VIANDE_CUITE = 'fais cuire la viande à cœur, sans la laisser rosée'
const PRECAUTION_GROSSESSE: Record<string, string> = {
  MA3: OEUFS_CUITS, TN1: OEUFS_CUITS, TN2: OEUFS_CUITS, TN3: OEUFS_CUITS, Q29: OEUFS_CUITS, SG03: OEUFS_CUITS, Q07: OEUFS_CUITS, F04: OEUFS_CUITS,
  FR3: VIANDE_CUITE, F03: VIANDE_CUITE, W19: VIANDE_CUITE, F10: VIANDE_CUITE,
  F09: 'fais cuire le filet à cœur, sans le laisser rosé',
  TK01: 'choisis une mozzarella au lait pasteurisé', TK06: VIANDE_CUITE, TK10: OEUFS_CUITS, TK14: OEUFS_CUITS,
  TK19: 'laisse cuire 20 secondes de plus, pour que l’œuf soit cuit à cœur',
  // (Efsa, 2015 : 200 mg de caféine par jour au plus pendant la grossesse ; un expresso en a environ 80)
  ...Object.fromEntries(['BO01', 'BO02', 'BO03', 'BO04', 'BO05', 'BO06', 'BO08', 'BO09', 'BO10'].map((id) => [id, 'café et thé compris, pas plus de 200 mg de caféine par jour, soit environ deux expressos'])),
  Q22: 'râpe toi-même un comté ou un emmental plutôt qu’un fromage râpé en sachet',
}
// l'alcool qu'on peut retirer ou remplacer
const ALCOOL: [RegExp, string][] = [
  [re('vin blanc|vin rouge|vin'), 'remplace le vin par du bouillon'],
  [re('biere|biere brune'), 'remplace la bière par de l’eau pétillante bien froide'],
  [re('rhum'), 'sans le rhum'],
  [re('kirsch'), 'sans le kirsch'],
  [re('amaretto'), 'sans l’amaretto'],
  [re('cidre'), 'remplace le cidre par du jus de pomme'],
]
/** Pendant la grossesse : la recette va-t-elle, et avec quelle précaution ? (ok : false avec la raison, sinon la précaution s'il y en a une) */
export function grossesseDe(r: { id: string; cat: string; ingredients: { nom: string }[] }): { ok: boolean; note: string | null } {
  if (r.cat === 'bebe' || r.cat === 'liste') return { ok: false, note: null }
  const noms = r.ingredients.map((i) => cle(i.nom))
  // le jambon cru du filet mignon en croûte cuit 30 min au four : il ne compte pas
  const risque = RISQUE_GROSSESSE.find(([m], n) => contient(noms, m) && !(r.id === 'F09' && n === 1))
  if (risque) return { ok: false, note: `Pas pendant la grossesse : ${risque[1]}.` }
  if (NON_GROSSESSE[r.id]) return { ok: false, note: `Pas pendant la grossesse : ${NON_GROSSESSE[r.id]}.` }
  const conseils = [...ALCOOL.filter(([m]) => contient(noms, m)).map(([, c]) => c), ...(PRECAUTION_GROSSESSE[r.id] ? [PRECAUTION_GROSSESSE[r.id]] : [])]
  return { ok: true, note: conseils.length ? `Enceinte : ${conseils.join(' ; ')}.` : null }
}

/** Le brunch (Elisa, 2 déc. : « filtre brunch ») : le sucré (crêpes, gaufres, pancakes, brioche, porridge, fruits,
 *  chocolat chaud) et le salé (œufs, quiches, cake salé, croque, saumon fumé, tortilla, chakchouka) qu'on pose sur
 *  la table d'un brunch, et le brunch tout prêt. */
export const BRUNCH = new Set([
  'F04', 'D01', 'D02', 'D04', 'D11', 'D18', 'D19', 'D21', 'D27', 'VG13', 'VG14', 'VG15', 'EQ04', 'BB07',
  'TK10', 'TK14', 'TK18', 'TK20', 'TK21', 'BO02', 'BO03', 'BO04', 'BO09', 'BO12',
  'Q05', 'Q40', 'Q06', 'Q07', 'Q28', 'Q29', 'Q20', 'E03', 'E08', 'ES1', 'TN3', 'KT04', 'KT07',
])
