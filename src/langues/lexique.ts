// Les mots des courses, langue par langue : les nombres, les emballages, les autres noms d'un même produit. Sert à la page
// (courses.ts) et à Siri (siriLangue.ts, lu par l'iPhone sans page).
import { CATALOGUE, cle, type Lexique } from '../lib/courses'
import type { Langue } from './moteur'

type Mots = { /** ce qui se dit devant */ devant: RegExp; de: RegExp; et: RegExp; nombres: string; unites: string }
// « mot = unité française » ; les nombres : « mot = chiffre »
const MOTS: Record<Exclude<Langue, 'fr'>, Mots> = {
  en: {
    devant: /^(?:some|the|a few|any)\s+/i, de: /^of\s+/i, et: /\s+(?:and|plus|also)\s+/i,
    nombres: 'a=1 an=1 one=1 two=2 three=3 four=4 five=5 six=6 seven=7 eight=8 nine=9 ten=10 eleven=11 twelve=12 fifteen=15 twenty=20',
    unites: 'pack=paquet packet=paquet package=paquet bag=sachet tub=pot jar=bocal carton=brique bottle=bouteille can=boîte tin=boîte box=boîte tray=barquette bunch=botte net=filet tube=tube bar=tablette jug=bidon clove=gousse slice=tranche dozen=douzaine roll=rouleau head=tête loaf=pièce piece=pièce kilo=kg kilogram=kg gram=g liter=l litre=l',
  },
  es: {
    devant: /^(?:unos|unas|el|la|los|las|algo de|un poco de)\s+/i, de: /^de(?:l)?\s+/i, et: /\s+(?:y|e|más|también)\s+/i,
    nombres: 'un=1 una=1 uno=1 dos=2 tres=3 cuatro=4 cinco=5 seis=6 siete=7 ocho=8 nueve=9 diez=10 once=11 doce=12 quince=15 veinte=20',
    unites: 'paquete=paquet bolsa=sachet tarro=pot bote=bocal brik=brique cartón=brique botella=bouteille lata=boîte caja=boîte bandeja=barquette manojo=botte malla=filet tubo=tube tableta=tablette garrafa=bidon diente=gousse loncha=tranche rebanada=tranche docena=douzaine rollo=rouleau cabeza=tête pieza=pièce unidad=pièce kilo=kg gramo=g litro=l',
  },
  pt: {
    devant: /^(?:uns|umas|os|as|o|a|um pouco de)\s+/i, de: /^d(?:e|o|a|os|as)\s+/i, et: /\s+(?:e|mais|também)\s+/i,
    nombres: 'um=1 uma=1 dois=2 duas=2 três=3 tres=3 quatro=4 cinco=5 seis=6 sete=7 oito=8 nove=9 dez=10 onze=11 doze=12 quinze=15 vinte=20',
    unites: 'pacote=paquet saquinho=sachet pote=pot caixinha=brique garrafa=bouteille lata=boîte caixa=boîte bandeja=barquette maço=botte rede=filet tubo=tube barra=tablette galão=bidon dente=gousse fatia=tranche dúzia=douzaine duzia=douzaine rolo=rouleau cabeça=tête unidade=pièce quilo=kg kilo=kg grama=g litro=l saco=sac',
  },
  it: {
    devant: /^(?:(?:il|lo|la|i|gli|le|del|dello|della|dei|degli|delle|un po['’] di)\s+|(?:dell|l)['’]\s*)/i, de: /^(?:di\s+|d['’])/i, et: /\s+(?:e|ed|più|anche)\s+/i,
    nombres: 'un=1 uno=1 una=1 due=2 tre=3 quattro=4 cinque=5 sei=6 sette=7 otto=8 nove=9 dieci=10 undici=11 dodici=12 quindici=15 venti=20',
    unites: 'pacco=paquet pacchi=paquet pacchetto=paquet pacchetti=paquet busta=sachet buste=sachet vasetto=pot vasetti=pot barattolo=bocal barattoli=bocal cartone=brique cartoni=brique bottiglia=bouteille bottiglie=bouteille lattina=canette lattine=canette scatola=boîte scatole=boîte vaschetta=barquette vaschette=barquette mazzo=botte mazzi=botte rete=filet tubetto=tube tubetti=tube tavoletta=tablette tavolette=tablette spicchio=gousse spicchi=gousse fetta=tranche fette=tranche dozzina=douzaine rotolo=rouleau rotoli=rouleau testa=tête pezzo=pièce pezzi=pièce chilo=kg chili=kg grammi=g grammo=g etto=100g etti=100g litro=l litri=l',
  },
  de: {
    devant: /^(?:etwas|ein paar|der|die|das|den)\s+/i, de: /^von\s+/i, et: /\s+(?:und|plus|auch)\s+/i,
    nombres: 'ein=1 eine=1 einen=1 zwei=2 drei=3 vier=4 fünf=5 sechs=6 sieben=7 acht=8 neun=9 zehn=10 elf=11 zwölf=12 fünfzehn=15 zwanzig=20',
    unites: 'packung=paquet packungen=paquet päckchen=paquet paket=paquet pakete=paquet beutel=sachet tüte=sachet tüten=sachet becher=pot glas=bocal gläser=bocal karton=brique kartons=brique flasche=bouteille flaschen=bouteille dose=boîte dosen=boîte schale=barquette schalen=barquette bund=botte netz=filet netze=filet tube=tube tuben=tube tafel=tablette tafeln=tablette kanister=bidon zehe=gousse zehen=gousse scheibe=tranche scheiben=tranche dutzend=douzaine rolle=rouleau rollen=rouleau kopf=tête stück=pièce kilo=kg gramm=g liter=l sack=sac kasten=pack',
  },
}
// D'autres noms du même produit : « nappies » et « diapers », « Klopapier » et « Toilettenpapier ».
const AUSSI: Record<Exclude<Langue, 'fr'>, string> = {
  en: 'persil=Lessive|nappies=Couches|loo roll=Papier toilette|toilet roll=Papier toilette|tp=Papier toilette|washing powder=Lessive|washing liquid=Lessive|detergent=Lessive|washing up liquid=Liquide vaisselle|dishwashing liquid=Liquide vaisselle|kitchen roll=Essuie-tout|kitchen towel=Essuie-tout|bin bags=Sacs poubelle|bin liners=Sacs poubelle|garbage bags=Sacs poubelle|courgette=Courgettes|aubergine=Aubergine|coriander=Coriandre|rocket=Roquette|prawns=Crevettes|mince=Viande hachée|minced meat=Viande hachée|ground beef=Bœuf haché|minced beef=Bœuf haché|icing sugar=Sucre glace|crisps=Chips|potato chips=Chips|french fries=Frites|biscuits=Biscuits|jelly=Confiture|oats=Flocons d’avoine|oatmeal=Flocons d’avoine|scallions=Oignons nouveaux|green onions=Oignons nouveaux|beetroot=Betterave|peppers=Poivron|sweetcorn=Maïs|garbanzo beans=Pois chiches|potatoes=Pommes de terre|spuds=Pommes de terre|soda water=Eau gazeuse|fizzy water=Eau gazeuse|half and half=Crème liquide|heavy cream=Crème liquide|double cream=Crème liquide|whipping cream=Crème liquide|oj=Jus d’orange|pop=Soda|yoghurt=Yaourt|yoghurts=Yaourts|catsup=Ketchup|swiss cheese=Emmental|shredded cheese=Fromage râpé',
  es: 'papel de baño=Papier toilette|pañales para bebé=Couches|jabón para la ropa=Lessive|suavizante=Adoucissant|zumo de naranja=Jus d’orange|jugo de naranja=Jus d’orange|papas=Pommes de terre|papa=Pommes de terre|patatas=Pommes de terre|calabacita=Courgettes|palta=Avocat|durazno=Pêche|frutillas=Fraise|jitomate=Tomate|elote=Maïs|choclo=Maïs|papas fritas=Frites|crema=Crème liquide|manteca=Beurre|frijoles=Haricots rouges|camarones=Crevettes|res molida=Bœuf haché|carne molida=Viande hachée|bolsas de la basura=Sacs poubelle|servilletas de cocina=Essuie-tout|jabón de platos=Liquide vaisselle|queso rallado=Fromage râpé|mantequilla sin sal=Beurre doux',
  pt: 'papel higienico=Papier toilette|sabão em pó=Lessive|sabao em po=Lessive|detergente de louça=Liquide vaisselle|feijão=Haricots rouges|feijao=Haricots rouges|batatas=Pommes de terre|batata=Pommes de terre|refrigerante=Soda|suco de laranja=Jus d’orange|sumo de laranja=Jus d’orange|carne moida=Viande hachée|papel toalha=Essuie-tout|sacos do lixo=Sacs poubelle|queijo ralado=Fromage râpé|pão de forma=Pain de mie|frango=Poulet|camarão=Crevettes|iogurte=Yaourt|fraldas descartáveis=Couches',
  it: 'patate=Pommes de terre|patata=Pommes de terre|carta scottex=Essuie-tout|scottex=Essuie-tout|detersivo lavatrice=Lessive|detersivo per la lavatrice=Lessive|detersivo piatti=Liquide vaisselle|sacchetti immondizia=Sacs poubelle|sacchi immondizia=Sacs poubelle|succo d’arancia=Jus d’orange|carne trita=Viande hachée|macinato=Viande hachée|gamberi=Crevettes|formaggio grattugiato=Fromage râpé|parmigiano=Parmesan|grana=Parmesan|panna=Crème liquide|patatine=Chips|pancarrè=Pain de mie|pan carrè=Pain de mie|yogurt=Yaourt|acqua gassata=Eau gazeuse',
  de: 'persil=Lessive|klopapier=Papier toilette|wc papier=Papier toilette|kartoffeln=Pommes de terre|erdäpfel=Pommes de terre|vollmilch=Lait|h milch=Lait|o saft=Jus d’orange|orangensaft=Jus d’orange|karotten=Carottes|karotte=Carottes|möhren=Carottes|sahne=Crème liquide|schlagobers=Crème liquide|brötchen=Petits pains|semmeln=Petits pains|toast=Pain de mie|toastbrot=Pain de mie|hack=Viande hachée|faschiertes=Viande hachée|hähnchen=Poulet|hühnchen=Poulet|huhn=Poulet|shrimps=Crevettes|küchenpapier=Essuie-tout|küchentücher=Essuie-tout|müllsäcke=Sacs poubelle|müllbeutel=Sacs poubelle|waschpulver=Lessive|spüli=Liquide vaisselle|marmelade=Confiture|konfitüre=Confiture|reibekäse=Fromage râpé|geriebener käse=Fromage râpé|mineralwasser=Eau gazeuse|sprudel=Eau gazeuse|limonade=Limonade|pommes=Frites|joghurt=Yaourt|quark=Fromage blanc|topfen=Fromage blanc',
}
const table = (t: string) => new Map(t.split(' ').map((x) => x.split('=') as [string, string]))
/** Les pluriels réguliers des unités (« bottles », « botellas ») : les autres sont écrits plus haut. */
const sansPluriel = (m: string, l: Langue) => (l === 'en' ? m.replace(/(x|ch|sh|s)es$/, '$1').replace(/([^s])s$/, '$1').replace(/^loave$/, 'loaf') : l === 'es' || l === 'pt' ? m.replace(/([aeiou])s$/, '$1').replace(/des$/, 'd').replace(/ões$/, 'ão') : m)

/** Ce qui sert à comparer deux mots d'une langue : sans accents, sans pluriel. */
export function racine(t: string, l: Langue): string {
  return t.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{M}\p{N} ]+/gu, ' ').trim().split(/\s+/).map((m) => {
    if (m.length < 4) return m
    if (l === 'en') return m.replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/(ch|sh|ss|x)es$/, '$1').replace(/([^s])s$/, '$1')
    if (l === 'es') return m.replace(/ces$/, 'z').replace(/([lnrdj])es$/, '$1').replace(/([aeiou])s$/, '$1')
    if (l === 'pt') return m.replace(/oes$/, 'ao').replace(/ais$/, 'al').replace(/([rz])es$/, '$1').replace(/([aeiou])s$/, '$1')
    if (l === 'it') return m.replace(/(?:ch|gh)([ei])$/, (x) => x[0]).replace(/[aeio]+$/, '')
    return m.length > 4 ? m.replace(/(?:en|er|n|e|s)$/, '') : m
  }).join(' ')
}

/** `exact` : un nom français, dans cette langue ; null : on ne le connaît pas. */
export function lexiqueDe(l: Exclude<Langue, 'fr'>, exact: (t: string) => string | null): Lexique {
  const { devant, de, et, nombres, unites } = MOTS[l], NB = table(nombres), U = table(`${unites} g=g kg=kg l=l cl=cl ml=ml`)
  let tout: { telQuel: Map<string, string>; court: Map<string, string>; connus: Set<string> } | null = null
  // (rien n'est préparé avant la première course)
  const lire = () => {
    if (tout) return tout
    const telQuel = new Map<string, string>(), court = new Map<string, string>(), connus = new Set<string>()
    // les produits de tous les jours d'abord : « Milk » est « Lait », pas « Lait entier bio »
    for (const f of CATALOGUE) {
      const t = exact(f.nom)
      if (!t) continue
      connus.add(cle(f.nom))
      const a = t.toLowerCase(), r = racine(t, l)
      if (!telQuel.has(a)) telQuel.set(a, f.nom)
      if (!court.has(r) || court.get(r)!.length > f.nom.length) court.set(r, f.nom)
    }
    for (const x of AUSSI[l].split('|')) { const [a, f] = x.split('='); if (!exact(f)) continue; telQuel.set(a, f); const r = racine(a, l); if (!court.has(r)) court.set(r, f) }
    return (tout = { telQuel, court, connus })
  }
  const vers = (nom: string) => {
    const { telQuel, court } = lire(), n = nom.trim().toLowerCase(), f = telQuel.get(n) ?? court.get(racine(n, l))
    if (!f) return null
    // « apples » : « Pommes », pas « Pomme »
    if (telQuel.get(n) !== f && !/[sx]$/.test(f)) for (const p of [`${f}s`, `${f}x`]) if (exact(p)?.toLowerCase() === n) return p
    return f
  }
  return {
    vers,
    /** « organic whole milk » : le plus long produit connu qu'il contient */
    dedans: (nom) => {
      const { court } = lire(), m = racine(nom, l).split(' ')
      for (let n = m.length - 1; n > 0; n--) for (let i = m.length - n; i >= 0; i--) { const x = court.get(m.slice(i, i + n).join(' ')); if (x && m.slice(i, i + n).join('').length > 2) return x }
      return null
    },
    connait: (nom) => lire().connus.has(cle(nom)) || exact(nom) !== null,
    dit: (nom) => exact(nom),
    pareil: (a, b) => { const x = racine(a, l), y = racine(b, l); return x === y ? 0 : x.startsWith(y) ? 1 : x.includes(` ${y}`) ? 2 : -1 },
    preparer: (saisie) => {
      let t = saisie.trim()
      const m = /^(\S+)\s+(.+)$/.exec(t), n = m && NB.get(m[1].toLowerCase())
      if (n && !vers(t)) t = `${n} ${m[2]}`
      const q = /^(\d+(?:[.,]\d+)?)?\s*([a-zà-ÿß]+)\.?\s+(.+)$/i.exec(t)
      const u = q && (U.get(q[2].toLowerCase()) ?? U.get(sansPluriel(q[2].toLowerCase(), l)))
      // (« tuna can » n'est pas « 1 boîte », mais « 2 cans of tuna », « a can of tuna », « bottle of milk » si)
      if (u && q && (q[1] || de.test(q[3]))) t = u === '100g' ? `${Number((q[1] ?? '1').replace(',', '.')) * 100} g de ${q[3].replace(de, '')}` : `${q[1] ?? '1'} ${u} de ${q[3].replace(de, '')}`
      else if (!vers(t)) t = t.replace(devant, '')
      return t
    },
    couper: (x) => (vers(x) ? [x] : x.split(et)),
  }
}

// Les plats qu'on appelle autrement que dans l'appli : « spaghetti bolognese » est nos pâtes bolognaise.
const PLATS: Record<Exclude<Langue, 'fr'>, string> = {
  en: 'spaghetti bolognese=Pâtes bolognaise|spag bol=Pâtes bolognaise|bolognese=Pâtes bolognaise|lasagna=Lasagnes bolognaise|lasagne=Lasagnes bolognaise|spaghetti carbonara=Carbonara|roast chicken=Poulet rôti et pommes de terre|chicken curry=Poulet au curry et riz|chili=Chili con carne|burgers=Burgers maison et frites|hamburgers=Burgers maison et frites|mushroom omelette=Omelette aux champignons|vegetable soup=Soupe de légumes|pumpkin soup=Velouté de potiron|egg fried rice=Riz cantonais|spanish tortilla=Tortilla espagnole|spanish omelette=Tortilla espagnole|cottage pie=Hachis parmentier|tikka masala=Poulet tikka masala|macaroni and cheese=Mac and cheese|chocolate cake=Gâteau au chocolat',
  es: 'espaguetis a la boloñesa=Pâtes bolognaise|espaguetis boloñesa=Pâtes bolognaise|macarrones a la boloñesa=Pâtes bolognaise|lasaña=Lasagnes bolognaise|espaguetis a la carbonara=Carbonara|espaguetis carbonara=Carbonara|tortilla=Tortilla espagnole|tortilla española=Tortilla espagnole|tortilla de patata=Tortilla espagnole|pollo asado=Poulet rôti et pommes de terre|pollo al curry=Poulet au curry et riz|chili=Chili con carne|hamburguesas=Burgers maison et frites|crema de calabaza=Velouté de potiron|sopa de calabaza=Velouté de potiron|tarta de chocolate=Gâteau au chocolat',
  pt: 'espaguete à bolonhesa=Pâtes bolognaise|macarrão à bolonhesa=Pâtes bolognaise|lasanha=Lasagnes bolognaise|espaguete à carbonara=Carbonara|macarrão à carbonara=Carbonara|frango assado=Poulet rôti et pommes de terre|frango ao curry=Poulet au curry et riz|chili=Chili con carne|hambúrguer=Burgers maison et frites|hambúrgueres=Burgers maison et frites|sopa de legumes=Soupe de légumes|sopa de abóbora=Velouté de potiron|bolo de chocolate=Gâteau au chocolat',
  it: 'spaghetti alla bolognese=Pâtes bolognaise|pasta alla bolognese=Pâtes bolognaise|pasta al ragù=Pâtes bolognaise|ragù=Pâtes bolognaise|lasagne=Lasagnes bolognaise|lasagna=Lasagnes bolognaise|spaghetti alla carbonara=Carbonara|pasta alla carbonara=Carbonara|pollo arrosto=Poulet rôti et pommes de terre|pollo al curry=Poulet au curry et riz|chili=Chili con carne|hamburger=Burgers maison et frites|minestrone=Soupe de légumes|vellutata di zucca=Velouté de potiron|spaghetti al pesto=Pâtes au pesto|torta al cioccolato=Gâteau au chocolat',
  de: 'spaghetti bolognese=Pâtes bolognaise|bolognese=Pâtes bolognaise|lasagne=Lasagnes bolognaise|spaghetti carbonara=Carbonara|brathähnchen=Poulet rôti et pommes de terre|hähnchencurry=Poulet au curry et riz|chili=Chili con carne|burger=Burgers maison et frites|hamburger=Burgers maison et frites|gemüsesuppe=Soupe de légumes|kürbissuppe=Velouté de potiron|pfannkuchen=Crêpes|schokokuchen=Gâteau au chocolat|schokoladenkuchen=Gâteau au chocolat',
}
/** Un plat dit dans cette langue → son nom dans l'appli ; null : on ne le connaît pas. `noms` : les plats de l'appli. */
export function platsDe(l: Exclude<Langue, 'fr'>, noms: readonly string[], exact: (t: string) => string | null): (dit: string) => string | null {
  let tous: Map<string, string> | null = null
  return (dit) => {
    if (!tous) {
      tous = new Map(PLATS[l].split('|').map((x) => x.split('=') as [string, string]))
      for (const n of noms) { const x = exact(n) ?? n; for (const y of [x.toLowerCase(), racine(x, l)]) if (!tous.has(y)) tous.set(y, n) }
    }
    const n = dit.trim().toLowerCase().replace(/'/g, '’')
    return tous.get(n) ?? tous.get(racine(n, l)) ?? null
  }
}
