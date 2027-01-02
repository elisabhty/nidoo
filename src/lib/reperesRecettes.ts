// Les repères d'une recette (Elisa, 14 déc. : « le niveau de difficulté à filtrer, le temps de préparation, le nombre
// de calories, g de protéines, glucides, lipides, le prix moyen par personne ») : calculés à partir des ingrédients,
// pour une part d'adulte. Rien n'est écrit à la main recette par recette : chaque ingrédient a ses valeurs pour 100 g
// (ou 100 ml), tirées des valeurs moyennes de la table Ciqual (Anses), et un prix moyen en grande surface (2026).
// Ce sont des repères indicatifs, comme les étiquettes de régime. Les prix d'ici sont ceux de France ; ailleurs, ils s'affichent dans la monnaie de
// la maison, au niveau des prix du pays (change.ts, Elisa, 27 déc.).
//
// Une ligne : nom | kcal | protéines | glucides | lipides (pour 100 g ou 100 ml, tel qu'on le pèse dans la recette :
// sec pour les pâtes et le riz, égoutté pour les conserves, avec les os pour un poulet entier) | prix au kilo (ou au
// litre) | poids d'une pièce, d'une tranche, d'une gousse, d'une botte, d'un rouleau, d'une boule ou d'un pot (g)

import { plafondIci, prixIci } from './change'
import { devise, prix } from './devise'
import { cle, fiche } from './courses'
import { preparationDe, tempsDe } from './etapes'
import type { Ingredient, Recette } from './recettes'

const DONNEES = `
Oignons|40|1.2|7.5|0.2|2|100
Œufs|140|12.5|0.5|9.8|5.5|60
Beurre|745|0.7|0.6|82|11|
Ail|130|6|25|0.5|8|5
Farine|350|10|73|1.2|1.2|
Carottes|36|0.8|7|0.3|1.6|125
Huile d’olive|820|0|0|91|11|
Pommes de terre|80|2|17|0.1|1.3|150
Lait|46|3.3|4.8|1.6|1|
Huile|820|0|0|91|3|
Riz|350|7|78|0.6|2.2|
Sucre|400|0|100|0|1.1|
Fromage râpé|380|27|1|30|11|
Tomates|19|0.9|3|0.2|2.8|120
Citrons|30|0.7|3|0.3|3|100
Crème fraîche|300|2.2|3|30|5.5|
Poivrons|25|0.9|4.5|0.3|3.5|160
Persil|40|3|3|0.6|30|30
Viande hachée|200|19|0|14|11|
Tomates concassées|25|1.2|4|0.2|2.5|
Courgettes|17|1.2|2|0.3|2.2|250
Salade|15|1.3|1.5|0.2|6|
Blanc de poulet|110|24|0|1.5|13|
Cuisses de poulet|190|18|0|13|5.5|200
Chocolat pâtissier|540|6|45|35|11|
Échalotes|70|2.5|14|0.1|5|30
Huile de tournesol|820|0|0|91|2.5|
Jambon|115|20|1|3.5|14|40
Vin blanc|70|0.1|0.6|0|6|
Concombre|12|0.6|2|0.1|2.5|350
Coriandre|30|2|3|0.5|30|30
Parmesan|400|35|0|29|22|
Pâtes|355|12.5|70|1.5|1.8|
Lardons|280|15|0.5|24|11|
Chapelure|380|12|72|4|4|
Chair à saucisse|280|14|1|25|9|
Baguette|270|9|56|1.2|4.4|250
Pâte feuilletée|400|5.5|38|25|6|230
Frites|150|2.5|22|5|2.5|
Pois chiches|140|7.5|18|2.5|3.5|
Pommes|54|0.3|12|0.3|2.5|150
Crème liquide|250|2|3|25|5.5|
Tomates cerises|20|0.9|3|0.2|7|
Champignons|25|3|1.5|0.3|5|
Tamari|70|10|6|0|15|
Pain de mie|280|8.5|50|4.5|4|25
Champignons de Paris|25|3|1.5|0.3|4.5|
Lait de coco|180|1.8|3|18|5|
Saumon|200|20|0|13|25|130
Cassonade|390|0|98|0|2.5|
Cacao|380|20|15|21|12|
Avocat|160|1.8|2|15|7|150
Citron vert|30|0.7|3|0.3|6|60
Épinards frais|25|2.9|1.5|0.4|8|
Patate douce|86|1.6|19|0.1|3|300
Bananes|90|1.1|20|0.3|2|120
Pâte brisée|430|6|42|26|5.5|230
Ciboulette|30|3|2|0.7|40|25
Petits pois surgelés|70|5|9|0.5|3|
Poireaux|30|1.5|5|0.3|3|200
Olives|160|1|1|16|12|
Menthe|45|3.5|5|0.7|40|25
Oignon rouge|40|1.2|7.5|0.2|3|120
Cornichons|15|0.6|2|0.2|7|
Aubergines|20|1|3|0.2|3|300
Flocons d’avoine|370|13|58|7|3|
Curry|330|13|25|14|40|
Maïs|85|3|15|1.5|4|
Semoule|355|12|70|1.5|2|
Ketchup|110|1.5|25|0.2|4|
Bœuf bourguignon|150|21|0|7|15|
Riz rond|350|7|78|0.6|2.5|
Crevettes|95|20|0|1.5|18|
Poudre d’amande|600|21|6|52|16|
Fruits rouges|45|1|8|0.4|9|
Chips|540|6|50|34|10|
Mayonnaise|700|1.2|2|77|6|
Miel|320|0.4|80|0|12|
Lentilles corail|340|24|50|1.5|4|
Basilic|25|3|1|0.6|60|20
Épaule d’agneau|230|18|0|17|16|
Cabillaud|80|18|0|0.7|22|150
Brocoli|34|3|4|0.4|3.5|400
Riz basmati|355|8|78|0.8|3|
Colin|80|17|0|1|15|
Thon|110|25|0|1|14|
Tortillas|300|8|50|7|7|40
Cheddar|400|25|0.5|33|14|20
Mozzarella|250|18|1|19|10|125
Merguez|300|15|1|26|11|50
Navets|20|0.9|3.5|0.2|2.5|150
Saucisses de Strasbourg|270|12|2|24|9|35
Yaourt nature|60|4|5|2.5|2.5|125
Mascarpone|420|5|3|43|10|
Biscuits cuillère|390|8|80|4|9|6
Marrons|160|2.5|35|1.5|12|
Comté|410|28|0|34|19|
Mangue|65|0.7|14|0.4|5|300
Feuilles de brick|300|8|60|2|20|12
Pousses de soja|30|3|4|0.2|8|
Eau|0|0|0|0|0|
Graines de chia|480|17|8|31|16|
Haricots rouges|110|8|14|0.5|3|
Lasagnes|355|12.5|70|1.5|3|
Haricots verts|30|2|4|0.2|4|
Fromage frais|200|7|4|18|9|
Lentilles|340|24|50|1.5|3|
Saucisses de Toulouse|280|15|1|24|10|100
Vin rouge|70|0.1|0.5|0|6|
Jambon cru|250|27|0.5|16|25|15
Moules|25|3.6|1|0.6|5|
Chorizo|450|24|2|38|16|
Haricots blancs|110|7|15|0.5|3|
Confit de canard|300|20|0|24|24|250
Pépites de chocolat|500|5|60|27|12|
Pain|260|9|52|1.5|4|35
Croissant|410|8|45|21|12|50
Jus d’orange|45|0.7|9.5|0.2|2|
Houmous|300|7|12|25|10|
Pain d’épices|330|3|75|1.5|7|
Saumon fumé|180|22|0|10|35|
Noix|690|15|7|65|20|
Escalope de dinde|105|24|0|1.5|13|120
Chou-fleur|25|2|3|0.3|3|800
Coulis de tomate|30|1.3|5|0.2|2.5|
Dinde|110|23|0|2|12|
Poires|55|0.4|12|0.2|3|150
Clémentines|45|0.8|10|0.2|3|60
Céleri|18|0.7|2|0.2|3|300
Amandes|600|21|6|52|16|
Steak|150|21|0|7|20|130
Bière|40|0.4|3|0|3|
Saucisses|280|14|1|25|9|70
Attiéké|160|1|38|0.5|6|
Bananes plantains|120|1.3|30|0.3|3|250
Concentré de tomate|80|4|13|0.5|6|
Chou|25|1.3|4|0.2|2|1000
Pâte d’arachide|600|25|15|50|10|
Vermicelles de riz|360|6|82|0.6|8|
Cacahuètes|600|25|13|49|10|
Nouilles de riz|360|6|82|0.6|7|
Lait infantile|67|1.3|7.5|3.4|4|
Feta|260|16|1|21|14|
Vinaigre de riz|20|0|5|0|6|
Quinoa|370|14|64|6|7|
Farine de pois chiche|360|21|50|6|5|
Pain pita|270|9|55|1|6|60
Tofu|125|13|1|7.5|9|
Oignons nouveaux|30|1.8|5|0.2|8|25
Butternut|45|1|9|0.1|2.5|1000
Lentilles vertes|340|24|50|1.5|4|
Edamame|120|11|8|5|8|
Spaghetti|355|12.5|70|1.5|1.8|
Poulet entier|140|13|0|9|7|1500
Riz arborio|350|7|78|0.6|4.5|
Potiron|26|1|5|0.1|2.5|
Pains burger|280|9|50|5|5|60
Steak haché|220|18|0|16|12|100
Pâte à pizza|270|7|50|4|5|260
Sauce tomate|45|1.5|7|1.2|3|
Endives|17|1|2.5|0.1|3.5|125
Dés de jambon|115|20|1|3.5|12|
Farine de sarrasin|340|12|70|3|4|
Citron confit|30|0.5|3|0.5|12|60
Veau blanquette|160|19|0|9|17|
Plat de côtes|270|17|0|22|12|
Os à moelle|150|1.5|0|16|6|150
Reblochon|330|21|0|27|16|450
Fromage à raclette|350|25|0|28|15|
Rosette|400|24|1|33|20|
Fromage à fondue|400|27|0|32|18|
Choucroute|25|1.3|3|0.3|4|
Saucisses de Montbéliard|300|15|1|26|14|150
Lard|400|12|0|40|12|
Encornets|80|16|1|1.5|12|
Poitrine de porc|350|15|0|32|10|
Vanille|0|0|0|0|650|3
Cerises|60|1|13|0.3|8|
Chapon|160|14|0|12|14|
Gigot d’agneau|200|19|0|14|19|
Flageolets|100|7|13|0.6|4|
Bacon|150|20|1|8|18|12
Saucisson|420|26|2|34|18|
Bonbons|350|3|85|0|12|
Jus de fruits|45|0.5|10|0.1|2|
Raisin|70|0.6|16|0.2|4|
Foie gras|500|7|2|50|80|
Confit d’oignons|230|1|55|0.3|15|
Huîtres|70|8|4|2|50|15
Pain de seigle|230|7|45|1.5|6|30
Blinis|230|6|40|5|10|15
Tarama|500|8|5|50|20|
Chèvre|300|18|1|25|18|
Gnocchis|160|4|33|0.5|4|
Pesto|450|5|5|45|20|
Cannellonis|355|12.5|70|1.5|4|
Saucisses fumées|300|15|1|26|12|100
Rôti de bœuf|140|22|0|5.5|25|
Chou vert|25|1.3|4|0.2|2|1000
Filet mignon de porc|120|21|0|3.5|14|
Magret de canard|300|20|0|24|25|350
Noix de Saint-Jacques|70|15|2|0.5|60|
Bœuf à fondue|130|22|0|4|25|
Cidre|40|0|5|0|3|
Crème de marrons|270|1.5|60|1.5|10|
Crème chantilly|340|2|9|32|8|
Fruits confits|320|0.5|80|0.2|15|
Levure boulangère|100|12|10|1.5|12|42
Ananas|50|0.5|11|0.2|3.5|700
Kiwis|60|1|12|0.5|5|80
Fruit de la passion|95|2|13|0.7|20|40
Glace à la vanille|110|2|13|5.5|6|
Fraises|33|0.7|6|0.3|8|
Œufs en chocolat|540|7|55|32|15|
Vermicelles|355|12|70|1.5|3|
Frik|340|12|68|2|8|
Petits pois|70|5|9|0.5|4|
Sirop de Liège|270|1.5|65|0.5|10|
Thon frais|130|25|0|3|25|
Pâte de noix de palme|600|2|5|60|10|
Feuilles de manioc|50|4|7|1|12|
Poisson fumé|200|30|0|8|20|
Huile de palme|820|0|0|91|6|
Bar|50|9.5|0|1.2|20|400
Riz brisé|350|7|78|0.6|2|
Travers de porc|300|17|0|25|9|
Sauce barbecue|170|1|40|0.5|6|
Haricots noirs|110|7.5|15|0.5|4|
Rôti de porc|160|22|0|8|11|
Oranges|47|0.9|10|0.2|2.2|200
Galettes de riz|380|8|80|3|12|9
Yaourts|60|4|5|2.5|2.5|125
Pâte de tamarin|240|2.8|60|0.5|12|
Chipolatas|280|15|1|24|10|50
Brochettes|180|20|1|10|18|120
Céréales|380|8|80|3|6|
Biscuits|470|6|70|18|8|
Compote|70|0.3|16|0.2|3|100
Jus de pomme|45|0.1|10|0|2|
Chou rouge|30|1.4|5|0.2|2|1000
Tahini|600|17|10|54|14|
Pois chiches secs|340|20|46|5|4|
Ricotta|150|10|3|11|10|
Cottage cheese|100|11|3|4.5|7|
Gochujang|230|5|45|2|15|
Pâte miso|200|12|25|6|15|
Lait d’avoine|45|0.5|7|1.5|2|
Dattes|290|2.5|65|0.4|9|
Noix de coco râpée|650|6|7|63|12|
Pâte de curry|120|2|10|8|20|
Yaourt grec|120|4|4|10|5|
Tomates séchées|250|5|20|16|20|
Rumsteck|130|22|0|4.5|25|
Riz complet|350|7.5|74|2.5|3|
Skyr|60|10|4|0.2|5|
Nouilles soba|340|14|70|1|9|
Pak choï|13|1.5|2|0.2|6|150
Pâtes alphabet|355|12|70|1.5|3|
Feuilles de nori|300|35|40|3|250|3
Crème de pistache|560|9|45|38|35|
Cheveux d’ange|360|12|72|2|4|
Croûtons|450|11|60|17|9|
Spéculoos|480|6|70|20|7|
Fromage ail et fines herbes|400|7|3|40|17|
Pain de campagne|255|9|51|1.5|5|50
Gyozas|200|8|24|7.5|13|20
Sauce burger|400|1|12|38|6|
Riz à sushi|350|7|78|0.6|4|
Chocolat au lait|540|7|57|31|10|
Croissants|410|8|46|21|12|50
Sirop d’érable|260|0|67|0|22|
Café moulu|25|1.5|3|0.2|14|
Thé vert|0|0|0|0|40|
Thé noir|0|0|0|0|35|
Thé matcha|300|30|38|5|180|
Caramel liquide|310|0.5|76|0.3|8|
Glaçons|0|0|0|0|0.5|20
Guimauves|330|3|79|0.2|10|5
`

type Valeurs = { kcal: number; p: number; g: number; l: number; prix: number; piece?: number }
const REPERES = new Map<string, Valeurs>()
for (const ligne of DONNEES.trim().split('\n')) {
  const [nom, kcal, p, g, l, prix, piece] = ligne.split('|')
  REPERES.set(cle(nom), { kcal: +kcal, p: +p, g: +g, l: +l, prix: +prix, piece: piece ? +piece : undefined })
}

// Un ingrédient que la table ne connaît pas (une recette ajoutée depuis un lien) : d'après son nom, sinon son rayon.
const PAR_MOT: [RegExp, Valeurs][] = [
  [/huile/, { kcal: 820, p: 0, g: 0, l: 91, prix: 5 }],
  [/beurre|margarine/, { kcal: 740, p: 0.7, g: 0.6, l: 82, prix: 11 }],
  [/creme/, { kcal: 280, p: 2.2, g: 3, l: 28, prix: 5.5 }],
  [/fromage|emmental|gruyere|camembert|brie|roquefort|cantal|gouda/, { kcal: 360, p: 24, g: 1, l: 29, prix: 15 }],
  [/yaourt|skyr|fromage blanc|petit suisse/, { kcal: 70, p: 5, g: 5, l: 3, prix: 3 }],
  [/lait/, { kcal: 46, p: 3.3, g: 4.8, l: 1.6, prix: 1.1 }],
  [/oeuf/, { kcal: 140, p: 12.5, g: 0.5, l: 9.8, prix: 5.5, piece: 60 }],
  [/poulet|dinde|volaille|canard|pintade/, { kcal: 150, p: 21, g: 0, l: 7, prix: 12 }],
  [/boeuf|veau|steak|bavette|entrecote/, { kcal: 170, p: 21, g: 0, l: 9, prix: 20 }],
  [/porc|jambon|saucisse|lard|chorizo|bacon/, { kcal: 250, p: 17, g: 1, l: 20, prix: 12 }],
  [/agneau|mouton/, { kcal: 220, p: 18, g: 0, l: 16, prix: 18 }],
  [/saumon|thon|truite|maquereau|sardine/, { kcal: 180, p: 21, g: 0, l: 11, prix: 22 }],
  [/poisson|cabillaud|colin|merlu|lieu|sole|dorade|bar|crevette|calamar|moule/, { kcal: 90, p: 18, g: 0, l: 1.5, prix: 18 }],
  [/pate|spaghetti|tagliatelle|penne|macaroni|nouille|vermicelle/, { kcal: 355, p: 12.5, g: 70, l: 1.5, prix: 2.5 }],
  [/riz|semoule|boulgour|quinoa|polenta/, { kcal: 350, p: 8, g: 75, l: 1, prix: 3 }],
  [/farine|maizena|fecule/, { kcal: 350, p: 9, g: 74, l: 1, prix: 1.5 }],
  [/sucre|sirop|miel|confiture/, { kcal: 380, p: 0, g: 95, l: 0, prix: 3 }],
  [/chocolat|cacao|nutella/, { kcal: 530, p: 6, g: 50, l: 32, prix: 11 }],
  [/pain|brioche|baguette|tortilla|wrap/, { kcal: 270, p: 9, g: 52, l: 3, prix: 5, piece: 60 }],
  [/lentille|haricot|pois chiche|feve|flageolet/, { kcal: 120, p: 8, g: 16, l: 0.7, prix: 3.5 }],
  [/amande|noisette|noix|cajou|pistache|cacahuete|graine/, { kcal: 600, p: 20, g: 10, l: 50, prix: 18 }],
  [/vin|biere|cidre|alcool|rhum|cognac/, { kcal: 70, p: 0, g: 2, l: 0, prix: 7 }],
  [/sauce|ketchup|moutarde|pesto|vinaigre/, { kcal: 150, p: 2, g: 15, l: 9, prix: 6 }],
  [/eau|bouillon/, { kcal: 0, p: 0, g: 0, l: 0, prix: 0 }],
]
const PAR_RAYON: Record<string, Valeurs> = {
  fruits: { kcal: 40, p: 1, g: 7, l: 0.3, prix: 3.5, piece: 150 },
  boucherie: { kcal: 180, p: 19, g: 0, l: 11, prix: 15 },
  cremerie: { kcal: 250, p: 12, g: 4, l: 20, prix: 9 },
  boulangerie: { kcal: 270, p: 9, g: 52, l: 3, prix: 5, piece: 60 },
  epicerie: { kcal: 300, p: 8, g: 50, l: 7, prix: 5 },
  sucre: { kcal: 420, p: 5, g: 70, l: 14, prix: 8 },
  traiteur: { kcal: 200, p: 9, g: 15, l: 11, prix: 12 },
  surgeles: { kcal: 90, p: 4, g: 12, l: 3, prix: 6 },
  boissons: { kcal: 40, p: 0, g: 9, l: 0, prix: 2 },
}
function valeursDe(nom: string): Valeurs | null {
  const k = cle(nom)
  const connu = REPERES.get(k)
  if (connu) return connu
  const f = fiche(nom)
  if (f && REPERES.has(cle(f.nom))) return REPERES.get(cle(f.nom))!
  const mot = PAR_MOT.find(([re]) => re.test(` ${k} `))
  if (mot) return mot[1]
  return f ? (PAR_RAYON[f.rayon] ?? null) : null
}

/** Le poids d'une pièce (d'une tranche, d'une boule…) d'un ingrédient, s'il est connu. */
export const poidsPiece = (nom: string): number | null => valeursDe(nom)?.piece ?? null

/** Le poids de ce qu'on met pour une part (en grammes, ou en millilitres pour un liquide). */
function grammes(i: Ingredient, v: Valeurs | null): number | null {
  if (i.qty === undefined || !i.unit) return null
  const q = i.qty
  switch (i.unit) {
    case 'g': return q
    case 'kg': return q * 1000
    case 'ml': return q
    case 'cl': return q * 10
    case 'l': return q * 1000
    case 'cas': return q * 15
    case 'cac': return q * 5
    case 'tranche': return q * (v?.piece ?? 30)
    case 'gousse': return q * (v?.piece ?? 5)
    case 'botte': return q * (v?.piece ?? 30)
    case 'rouleau': return q * (v?.piece ?? 230)
    case 'boule': return q * (v?.piece ?? 125)
    case 'pot': return q * (v?.piece ?? 125)
    default: return q * (v?.piece ?? 100)
  }
}

export type Reperes = {
  /** pour une part d'adulte */
  kcal: number
  proteines: number
  glucides: number
  lipides: number
  /** en euros, par personne */
  prix: number
  /** la part (en poids) des ingrédients dont on connaît les valeurs exactes : en dessous de 0,7, on ne montre rien */
  fiabilite: number
}

const CACHE = new Map<string, Reperes | null>()
/** Les calories, les macros et le prix moyen d'une part ; `null` pour une liste de courses (pas un plat). */
export function reperesDe(r: Recette): Reperes | null {
  if (CACHE.has(r.id) && !r.id.startsWith('ajout-')) return CACHE.get(r.id)!
  let res: Reperes | null = null
  if (r.cat !== 'liste') {
    // un plat entier (gâteau, quiche) : les quantités sont pour le plat, qui fait r.parts parts
    const diviseur = r.parts ? Math.max(1, r.parts) : 1
    let kcal = 0, p = 0, g = 0, l = 0, prix = 0, total = 0, sur = 0
    for (const i of r.ingredients) {
      const v = valeursDe(i.nom)
      const poids = grammes(i, v)
      if (poids === null) continue
      const part = poids / diviseur
      total += part
      if (!v) continue
      if (REPERES.has(cle(i.nom)) || REPERES.has(cle(fiche(i.nom)?.nom ?? ''))) sur += part
      else sur += part * 0.6
      kcal += (part * v.kcal) / 100
      p += (part * v.p) / 100
      g += (part * v.g) / 100
      l += (part * v.l) / 100
      prix += (part * v.prix) / 1000
    }
    res = total > 0 ? { kcal: Math.round(kcal), proteines: Math.round(p), glucides: Math.round(g), lipides: Math.round(l), prix: Math.round(prix * 100) / 100, fiabilite: sur / total } : null
  }
  CACHE.set(r.id, res)
  return res
}
/** Des repères assez sûrs pour être montrés. */
export const reperesSurs = (r: Recette) => {
  const x = reperesDe(r)
  return x && x.fiabilite >= 0.7 ? x : null
}

// ───────── Difficulté et temps ─────────

export type Difficulte = 'facile' | 'moyen' | 'difficile'
export const DIFFICULTES: { key: Difficulte; label: string }[] = [
  { key: 'facile', label: 'Facile' },
  { key: 'moyen', label: 'Moyen' },
  { key: 'difficile', label: 'Difficile' },
]
/** Trois niveaux : « facile » tel que la recette le dit ; parmi les autres, « difficile » quand il faut longtemps
 *  avoir les mains dans la recette (au moins 45 min) ou beaucoup d'étapes et un long temps en tout. */
export function difficulteDe(r: Recette): Difficulte | null {
  const prep = preparationDe(r.id)
  if (!prep) return null
  if (prep.difficulte === 'facile') return 'facile'
  const t = tempsDe(prep)
  return t.actif >= 45 || (prep.etapes.length >= 6 && prep.minutes >= 120) ? 'difficile' : 'moyen'
}
/** Le temps total (préparation et cuisson), en minutes. */
export const minutesDe = (r: Recette): number | null => preparationDe(r.id)?.minutes ?? null

export type Temps = 15 | 30 | 60
export const TEMPS: { key: Temps; label: string }[] = [
  { key: 15, label: '15 min max' },
  { key: 30, label: '30 min max' },
  { key: 60, label: '1 h max' },
]
export type Budget = 'petit' | 'moyen' | 'plaisir'
export const BUDGETS: { key: Budget; label: string; max: number }[] = [
  { key: 'petit', label: 'Petit budget', max: 2 },
  { key: 'moyen', get label() { return moinsDe(4) }, max: 4 },
  { key: 'plaisir', label: 'Pour se faire plaisir', max: Infinity },
]
/** Le budget d'une part : petit (moins de 2 €), moyen (moins de 4 €), plaisir. */
export function budgetDe(r: Recette): Budget | null {
  const x = reperesSurs(r)
  if (!x) return null
  return x.prix < 2 ? 'petit' : x.prix < 4 ? 'moyen' : 'plaisir'
}

/** « 2,40 € » ; ailleurs, ce que ça coûte là-bas : « £1.95 », « 1 100 F CFA ». `rond` : une semaine de courses, sans les centimes. */
export const euros = (n: number, rond = false) => { const c = prixIci(n); return prix(c, rond || (devise() !== 'EUR' && c >= 10000)) }
/** « Moins de 2 € », « Moins de 900 F CFA » */
export const moinsDe = (n: number) => { const c = plafondIci(n); return `Moins de ${prix(c, c % 100 === 0)}` }
