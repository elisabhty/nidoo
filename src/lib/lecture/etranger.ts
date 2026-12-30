// Une recette écrite dans une autre langue que le téléphone (Elisa, 27 déc. : « c'est en anglais, on peut traduire dans la langue de l'user ? ») :
// ses ingrédients prennent leur nom français, celui de toute la maison, que chaque téléphone relit dans sa langue. L'anglais a son propre
// traducteur (anglais.ts) ; l'espagnol, le portugais, l'italien et l'allemand se servent des produits que l'appli sait déjà dire dans ces
// langues. Ce qu'on ne connaît pas reste écrit comme dans la vidéo : rien ne s'invente.
import './ancien'
import type { IngredientEcrit } from '../types'
import { lignesAnglaises, mesureAnglaise, mesureDite, platAnglais, titreAnglais, type Mesure } from './anglais'
import { lignesDeLegende, sansEmojis, sansHashtags, type Legende } from './legende'
import { ingredientDe } from './recette'
import { majuscule } from './texte'

export type LangueLue = 'fr' | 'en' | 'es' | 'pt' | 'it' | 'de'
type Reglage = {
  /** la langue de l'appli, sur ce téléphone */ langue: LangueLue
  /** un nom français, dans cette langue ; null : l'appli ne sait pas le dire */ dit: (fr: string) => string | null
  /** un produit dit dans une autre langue → son nom français (src/langues/lectureLangue.ts) */ mots: Partial<Record<LangueLue, (nom: string) => string | null>>
}
let R: Reglage = { langue: 'fr', dit: (x) => x, mots: {} }
/** La langue de l'appli, sur ce téléphone. */
export const langueIci = (): LangueLue => R.langue
export const reglerLecture = (r: Partial<Reglage>) => { R = { ...R, ...r, mots: { ...R.mots, ...r.mots } } }

// ───── Quelle langue ? ─────
const MARQUES: Record<LangueLue, string> = {
  fr: 'le la les des du au aux et avec pour une un dans sur sans plus tres c est recette recettes ingredients preparation oeufs farine beurre poulet boeuf ail oignon sel poivre huile creme fromage lait sucre cuire faire ajouter ajoute ajoutez melanger melange minutes soupe cafe pommes terre pates semaine repas facile rapide idee idees cuillere tranches gousses rape puree legumes saumon carottes voici mes ma mon tes ton ta vous',
  en: 'the with and w of for your you cup cups tbsp tsp tablespoon tablespoons teaspoon oz lb lbs minced chopped sliced grated shredded diced garlic chicken beef butter cheese onion onions salt pepper sugar flour egg eggs milk cream heavy recipe dinner lunch breakfast easy healthy high meal meals sweet potato potatoes tomato tomatoes honey roasted baked creamy crispy bowl bites add heat cook bake mix until then into this these ingredients method what eat week i my in on is best rice bread oil olive cloves boneless ground fresh loaded steak ideas half',
  es: 'el los las con y para una unos receta recetas ingredientes huevos huevo harina mantequilla pollo carne ajo cebolla sal pimienta aceite oliva queso leche azucar cucharada cucharadas cucharadita taza tazas cocinar anade agrega mezcla hornear minutos patatas papas arroz cena facil semana ideas comida del tomate limon preparacion pasos',
  pt: 'os as com e para uma um receita receitas ingredientes ovos ovo farinha manteiga frango carne alho cebola sal pimenta azeite oleo queijo leite acucar colher colheres sopa cha xicara xicaras adicione misture minutos batatas arroz jantar facil semana do da no na tomate limao preparo modo creme gosto',
  it: 'il lo gli con e per una un di ricetta ricette ingredienti uova uovo farina burro pollo carne aglio cipolla sale pepe olio oliva formaggio latte zucchero cucchiaio cucchiai cucchiaino tazza aggiungere aggiungi mescolare minuti patate riso cena facile settimana del della pomodoro limone preparazione procedimento qb parmigiano',
  de: 'der die das mit und fur ein eine einen rezept rezepte zutaten eier ei mehl butter hahnchen rind knoblauch zwiebel zwiebeln salz pfeffer ol olivenol kase milch zucker el tl essloffel teeloffel tasse geben mischen backen minuten kartoffeln reis abendessen einfach woche den dem von zum im tomaten zitrone zubereitung schnell sahne dann',
}
let marques: [LangueLue, Set<string>][] | null = null
const plat = (t: string) => t.toLowerCase().replace(/œ/g, 'oe').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** La langue d'un texte de cuisine ; dans le doute, le français (« one pot rice poulet poivron » est écrit ici). */
export function langueLue(texte: string): LangueLue {
  marques ??= (Object.keys(MARQUES) as LangueLue[]).map((l) => [l, new Set(MARQUES[l].split(' '))])
  const mots = new Set(plat(texte.replace(/[#@]\S+|https?:\S+/g, ' ')).split(/[^a-z]+/).filter(Boolean))
  const n = Object.fromEntries(marques.map(([l, s]) => [l, [...mots].filter((m) => s.has(m)).length])) as Record<LangueLue, number>
  const [l] = (Object.entries(n) as [LangueLue, number][]).filter(([x]) => x !== 'fr').sort((a, b) => b[1] - a[1])[0]
  return n[l] > 2 && n[l] > n.fr * 1.25 ? l : 'fr'
}
/** Écrit dans une autre langue que celle de ce téléphone, sûrement ; `undefined` : non, ou on ne sait pas (trois mots ne disent rien). */
export function langueEtrangere(texte: string): LangueLue | undefined {
  const l = langueLue(texte)
  if (l === R.langue) return undefined
  if (l !== 'fr') return l
  const mots = new Set(plat(texte.replace(/[#@]\S+|https?:\S+/g, ' ')).split(/[^a-z]+/))
  return [...marques!.find(([x]) => x === 'fr')![1]].filter((m) => mots.has(m)).length > 2 ? 'fr' : undefined
}

// ───── Les lignes ─────
const TITRE_ING = /^(?:the |los |le |os |die )?(?:ingredients?|what (?:you|you'll|u) need|you(?:'ll| will)? need|shopping list|ingredientes?|necesitas|vas a necesitar|voc[eê] (?:vai )?precisa(?:r)?|ingredienti|cosa (?:ti )?serve|zutaten|(?:du brauchst|ihr braucht))\b/i
const TITRE_PAS = /^(?:method|instructions?|directions?|steps?|preparation|how to(?: make(?: it)?)?|recipe steps|preparaci[oó]n|elaboraci[oó]n|instrucciones|pasos(?: a seguir)?|modo de (?:preparo|fazer)|preparo|prepara[cç][aã]o|procedimento|preparazione|zubereitung|anleitung|so geht'?s)\b/i
const FINI = /^(?:enjoy|follow|save|like|share|comment|macros?\b|calories|nutrition|per serving|tag\b|dm\b|code\b|use (?:my|code)|notes?\b|tips?\b|link in|full recipe|let me know|recipe (?:in|below|credit)|guarda|s[ií]gue|buen provecho|disfruta|salva|segui|siga|bom apetite|buon appetito|guten appetit|speicher|folg)/i
const NUTRI = /^\d+\s?(?:kcal|cals?\b|calories|calor[ií]as|kalorien)|^\d+\s?g\s(?:of )?(?:protein|carbs?|fats?|fib(?:re|er)|prote[ií]nas?|proteine|eiweiss|eiweiß)\b|^(?:protein|carbs?|fats?|fib(?:re|er)|calories|kcal)\s*:?\s*\d/i
const POUR = /^(?:serves|servings?|makes|yields?|para|porciones|serve|por[cç][oõ]es|dosi|per|f[uü]r|portionen)\s*:?\s*(\d{1,2})\b|^(\d{1,2})\s*(?:servings|people|persons|porciones|personas|por[cç][oõ]es|pessoas|porzioni|persone|portionen|personen)\b/i
const GESTE: Partial<Record<LangueLue, RegExp>> = {
  en: /^(?:(?:then|next|now|finally|first|once|when|while|meanwhile|after|in an?|in the|using|on an?|to an?|to the)\b|(?:pre ?heat|heat|add|mix|cook|bake|season|stir|whisk|combine|place|put|pour|simmer|boil|fry|saut[eé]|roast|grill|slice|chop|dice|cut|serve|top|garnish|drizzle|sprinkle|remove|transfer|let|allow|cover|toss|coat|marinate|blend|spread|fold|roll|melt|bring|reduce|turn|flip|drain|rinse|peel|mash|pat|rub|sear|set|repeat|assemble|layer|air ?fry|beat|knead|shape|form|divide|return|stuff|wrap|make|prepare|cream|cool|chill|refrigerate|freeze|squeeze|scoop|press|line|grease|brush|finish|taste|keep|start|warm|microwave|steam|broil|deglaze|groove|dry|soften|increase|adjust)\b)/i,
  es: /^(?:en un|cuando|luego|despu[eé]s|mientras|a[nñ]ad|agreg|mezcl|cocin|horne|calient|cort|pic[ao]|fr[ií]e|sirv|pon|coloc|dej|bat|remuev|viert|precalient|sofr[ií]|hierv|cubr|lav|pel|tritur|reserv|saltea|incorpor|retir|decor)/i,
  pt: /^(?:em um|numa?|quando|depois|enquanto|adicion|acrescent|mistur|cozinh|ass[ea]|aque[cç]|cort|piqu|frit|sirv|coloqu|deix|bat|mex|despej|pr[eé]-?aque|refog|ferv|cubr|lav|descas|tempere|leve|junte|retire|decore)/i,
  it: /^(?:in una?|quando|poi|dopo|nel frattempo|aggiung|mescol|cuoc|inforn|scald|tagli|trit|frigg|serv|mett|lasci|sbatt|vers|preriscald|soffrigg|un(?:ire|isci|ite)|amalgam|copr|lav|sbucci|impast|stend|condi|togli|decor)/i,
  de: /^(?:in eine[rmn]?|dann|danach|w[aä]hrend|wenn|alles|den? |die |das |geb|gib|misch|koch|back|erhitz|schneid|hack|brat|servier|leg|lass|r[uü]hr|verquirl|gie[sß]|vorheiz|anbrat|w[uü]rz|deck|wasch|sch[aä]l|knet|roll|bestreich|bestreu|verteil)/i,
}

/** Les longues légendes anglaises de TikTok arrivent parfois aplaties (ni saut de ligne ni deux-points).
 *  Un vrai couple Ingredients / Method donne les limites : ne pas traiter le bloc entier comme une
 *  phrase trop longue, et ne jamais prendre un temps de cuisson pour une quantité d'ingrédient. */
const NOMBRE_EN = String.raw`(?:\d+(?:[.,]\d+|\/\d+)?(?:[½¼¾⅓⅔⅛⅜⅝⅞]|\s+\d+\/\d+)?|[½¼¾⅓⅔⅛⅜⅝⅞])`
const COMPTE_EN = new RegExp(`(?<![\\p{L}\\d/.,–—-])${NOMBRE_EN}(?:\\s*(?:-|–|—|to)\\s*${NOMBRE_EN})?\\s*(?=\\p{L})`, 'gu')
const DEBUT_COMPTE_EN = new RegExp(`^${NOMBRE_EN}(?:\\s*(?:-|–|—|to)\\s*${NOMBRE_EN})?\\s*(?=\\p{L})`, 'u')
const BON_ALIMENT_EN = (x: string) => !!lignesAnglaises(x)
function legendeAnglaiseAplatie(brute: string): Legende | null {
  // Les légendes déjà bien rangées et les listes sans méthode gardent leur lecteur habituel.
  if ((brute.match(/\n/g)?.length ?? 0) > 5) return null
  const t = sansHashtags(brute).replace(/\r/g, '').replace(/[\u00a0\u202f\u2009]/g, ' ')
  const m = /(?:^|[\s.!])Ingredients\s*:?\s*([\s\S]+?)\s+(?:Method|Instructions|Directions|Preparation|Steps)\s*:?\s*([\s\S]+)/i.exec(t)
  let tete = m ? t.slice(0, m.index) : '', liste = m?.[1] ?? '', methode = m?.[2] ?? ''
  if (!m) {
    // Une liste de quantités sans en-tête, après un titre de plat clairement détaché.
    // Les sous-titres ou la méthode ne sont jamais interprétés comme des ingrédients.
    const coupure = /^\s*([^\n\p{Extended_Pictographic}]{5,90}?)(?:\s*\p{Extended_Pictographic}+|[!?]\s+|\n+)\s*(?=\d|[½¼¾⅓⅔])/u.exec(t)
    if (coupure && /\b(?:pasta|potatoes|chicken|salmon|risotto|salad|cake|soup|stew|curry|tacos?|bowl|noodles?|pork|beef|sausage|pizza|bread)\b/i.test(coupure[1])) {
      const suite = t.slice(coupure[0].length).trim(), pas = /\s+1[.)]\s+(?=(?:Wash|Cook|Sear|Bake|Boil|Heat|Mix|Whisk|Combine|Add|Preheat|Stir|Pour|Fry|Simmer|Season|Blend|Melt|Place|Put|Chop|Slice|Peel|Toss)\b)/i.exec(suite)
      const bloc = (pas ? suite.slice(0,pas.index) : suite).trim().replace(/\([^()]*\)/g,' ').replace(/\b(?:Garnish|Dipping Sauce|Seasonings|Sauce|For the sides)\s*:\s*/gi, '\n')
      const q = [...bloc.matchAll(COMPTE_EN)]
      if(q.length >= 4) {
        const lignes = q.map((x,k)=>bloc.slice(x.index!,q[k+1]?.index??bloc.length).trim()).filter(Boolean)
        if(lignes.every(x=>x.split(/\s+/).length<=18) && lignes.filter(x=>BON_ALIMENT_EN(x)).length>=4) {
          const ing = lignes.flatMap(x=>x.split(/\n+|\s+(?=(?:Freshly (?:chopped|grated) |Sour cream\b))/).map(y=>y.trim()).filter(Boolean))
          const etapes = pas ? suite.slice(pas.index).trim().split(/(?:^|\s+)\d{1,2}[.)]\s+/).map(x=>x.trim()).filter(Boolean) : []
          return {tete:[coupure[1].trim()],ingredients:ing,etapes,infos:[]}
        }
      }
    }
  }
  if (!m) {
    // Une autre forme très courante : « Recipe 300 g spinach … Soften the onion … ». Pas besoin de
    // deux en-têtes si le premier est explicite et qu'au moins trois quantités précèdent un vrai geste.
    const d = /(?:^|[\s.!])(?:Recipe|Ingredients)\s*:?\s*(?=\d|[½¼¾⅓⅔])/i.exec(t)
    if (!d) return null
    const suite = t.slice(d.index + d[0].length)
    const pas = [...suite.matchAll(/(?:^|\s)(?=(?:Soften|Cook|Sear|Bake|Boil|Heat|Mix|Whisk|Combine|Add|Preheat|Stir|Pour|Fry|Simmer|Season|Blend|Melt|Place|Put|Air fry|Chop|Slice|Peel|Toss)\b)/g)].find((x) => [...suite.slice(0, x.index).matchAll(COMPTE_EN)].length >= 3)
    if (!pas) return null
    tete = t.slice(0, d.index); liste = suite.slice(0, pas.index); methode = suite.slice(pas.index).trim()
  }
  if (/\s[-•]\s/.test(liste) || [...liste.matchAll(COMPTE_EN)].length < 3) return null

  // Les sous-titres du mode opératoire précèdent le premier geste (« Chicken Pat… »). Les retenir permet de
  // reconnaître les mêmes intertitres côté ingrédients, plutôt que d'ajouter « Sauce » au panier.
  const sections: string[] = []
  const gestes = methode.replace(/\s*\([^()]{5,}\)\s*$/, '').trim().split(/\n+|(?<=[.!?])\s+(?=[A-Z])/u)
    .flatMap((brut) => {
      let x = brut.replace(/\s+/g, ' ').replace(/^\s*(?:\d{1,2}[.)]\s*|[-•]\s*)?/, '').trim()
      if (!x || FINI.test(x)) return []
      if (!GESTE.en!.test(x)) {
        const h = /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,4})\s+/.exec(x)
        if (h) {
          const mots = h[1].split(/\s+/)
          for (let k = mots.length; k > 0; k--) {
            const titre = mots.slice(0, k).join(' '), suite = x.slice(titre.length).trim()
            if (GESTE.en!.test(suite)) { sections.push(titre.toLowerCase()); x = suite; break }
          }
        }
      }
      return x.split(/(?<=[.!?])\s+(?=[A-Z])/u).filter((y) => y.trim().split(/\s+/).length > 2 || GESTE.en!.test(y.trim()))
    })
  if (!gestes.length) return null

  const enTete = tete.replace(/[.!?\s]+$/, '').trim()
  let ing = liste.replace(/\s+/g, ' ').trim()
  // Un intertitre récupéré dans la méthode ou un descripteur du même groupe est suivi d'une quantité
  // ou du nom du produit réécrit. Ne pas supprimer un aliment simplement parce qu'il commence par une majuscule.
  ing = ing.replace(/(?<!\S)([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,5})(?=\s|$)/g, (brut, titre: string, off: number, tout: string) => {
    const suite = tout.slice(off + brut.length).trimStart(), bas = titre.toLowerCase()
    const section = sections.some((h) => bas === h || bas.endsWith(' ' + h))
    const mots = bas.split(' '), repete = mots.some((_, k) => k < mots.length - 1 && suite.toLowerCase().startsWith(mots.slice(k).join(' ') + ' '))
    return section && (DEBUT_COMPTE_EN.test(suite) || repete) ? '\n' : brut
  })

  // Les quantités sont des bornes, même sans puces. Garder fractions, décimales et intervalles entiers.
  const ingredientLignes: string[] = []
  for (const bloc of ing.split('\n').map((x) => x.trim()).filter(Boolean)) {
    const positions = [...bloc.matchAll(COMPTE_EN)].map((x) => x.index!)
    const lignes = [bloc.slice(0, positions[0] ?? bloc.length), ...positions.map((i, k) => bloc.slice(i, positions[k + 1]))].map((x) => x.trim()).filter(Boolean)
    for (const ligne of lignes) {
      // « 1 tbsp butter Salt, to taste Parsley chopped » : couper devant un nouveau nom d'ingrédient,
      // seulement si ce qui précède est déjà un produit compréhensible. Dijon/Worcestershire restent dans leur produit.
      let debut = 0
      for (const mot of ligne.matchAll(/\s+(?=[A-Z][a-z])/g)) {
        const i = mot.index!, a = ligne.slice(debut, i).trim(), b = ligne.slice(i).trimStart()
        const candidat = /^(?:Salt\b|Black pepper\b|White pepper\b|Extra\s|Fresh\s|Parsley\b|Cilantro\b|Coriander\b|Chives\b|Thyme\b|Rosemary\b|Basil\b|Oregano\b|Dill\b|Water\b|Ice\b|Oil\b|Butter\b|Lemon\b|Garlic\b|Baby potatoes\b)/.test(b)
        if (a && candidat && BON_ALIMENT_EN(a)) { ingredientLignes.push(a); debut = i }
      }
      const reste = ligne.slice(debut).trim()
      if (reste) ingredientLignes.push(reste)
    }
  }
  if (ingredientLignes.length < 3) return null
  const infos: string[] = []
  const portions = /\b(?:serves|servings?|makes|yields?)\s*:?\s*(\d{1,2})\b/i.exec(enTete)
  if (portions) infos.push(`Pour ${portions[1]} personnes`)
  return { tete: enTete.split(/(?<=[.!?])\s+/), ingredients: ingredientLignes, etapes: gestes, infos, ...(sections.length > 1 ? { multiParties: true } : {}) }
}

/** Une recette bilingue balisée par des drapeaux : une seule version complète, dans la langue du téléphone si possible. */
export function legendeDansMaLangue(texte: string): string {
  const langues: Record<string, LangueLue> = { '🇫🇷': 'fr', '🇺🇸': 'en', '🇬🇧': 'en', '🇪🇸': 'es', '🇵🇹': 'pt', '🇧🇷': 'pt', '🇮🇹': 'it', '🇩🇪': 'de' }
  const bornes = [...texte.matchAll(/🇫🇷|🇺🇸|🇬🇧|🇪🇸|🇵🇹|🇧🇷|🇮🇹|🇩🇪/gu)]
  if (bornes.length < 2) return texte
  const sections = bornes.map((b, i) => ({ langue: langues[b[0]], texte: texte.slice(b.index! + b[0].length, bornes[i + 1]?.index).trim() }))
  const recettes = sections.filter((b) => (/\b(?:ingredients?|ingredientes|ingredienti|zutaten|ingrédients)\b/i.test(b.texte) && /\b(?:method|preparation|préparation|preparaci[oó]n|preparo|preparazione|zubereitung|instructions?|steps)\b/i.test(b.texte)) || (langueLue(b.texte) === b.langue && (b.texte.match(/\d+(?:[.,]\d+)?\s*(?:kg|g|ml|cl|litres?|cups?|tbsp|tsp)\b/gi)?.length ?? 0) >= 3 && /\d+\s*(?:min(?:utes?)?|h(?:eures?|ours?)?)\b/i.test(b.texte)))
  if (new Set(recettes.map((b) => b.langue)).size < 2) return texte
  const choix = recettes.find((b) => b.langue === R.langue) ?? recettes[0]
  return [texte.slice(0, bornes[0].index).trim(), choix.texte].filter(Boolean).join('\n')
}

/** Une liste espagnole aplatie, avec ses deux en-têtes explicites. */
function legendeEspagnoleAplatie(brute: string): Legende | null {
  if ((brute.match(/\n/g)?.length ?? 0) > 5) return null
  const t = sansHashtags(brute)
  // « INGREDIENTES ⬇️ [intro] INGREDIENTES PARA 3-4 PERSONAS... » : la dernière liste avant la méthode.
  const titres = [...t.matchAll(/(?:^|[\s.!])ingredientes(?=\s|:)/gi)]
  const m = titres.reverse().map((h) => /^(?:\s*)ingredientes(?:\s+para\s+(\d{1,2})(?:\s*[-–]\s*\d{1,2})?\s+personas)?\s*:?\s*([\s\S]+?)\s+(?:preparaci[oó]n|elaboraci[oó]n)\s*:?\s*([\s\S]+)/i.exec(t.slice(h.index!))).find((v) => v && [...v[2].matchAll(COMPTE_EN)].length >= 3)
  const debut = m ? titres.find((h) => t.slice(h.index!).startsWith(m[0]))?.index ?? 0 : 0
  if (!m) return null
  const liste = m[2].trim()
  if (/\s[-•]\s/.test(liste)) return null
  const positions = [...liste.matchAll(COMPTE_EN)].map((x) => x.index!)
  if (positions.length < 3) return null
  const ingredients = [liste.slice(0, positions[0]), ...positions.map((i, k) => liste.slice(i, positions[k + 1]))].flatMap((x) => x.trim().split(/\s+(?=sal(?:\s+y\s+pimienta)?\b)/i)).map((x) => x.trim()).filter(Boolean)
  const etapes = m[3].trim().split(/\n+|(?<=[.!?])\s+(?=\p{Lu})/u).map((x) => x.trim()).filter((x) => x && !FINI.test(x))
  if (!etapes.length) return null
  return { tete: [t.slice(0, debut).trim().replace(/^ingr[eé]dientes\s*[⬇️👇: ]*/i, '')].filter(Boolean), ingredients, etapes, infos: m[1] ? [`Pour ${m[1]} personnes`] : [] }
}

/** Une pâte portugaise : ses ingrédients liquides et secs explicitement séparés, même aplatis. */
function legendePortugaiseAplatie(brute: string): Legende | null {
  if ((brute.match(/\n/g)?.length ?? 0) > 5) return null
  const t = sansHashtags(brute)
  const m = /(?:^|\s)(?:massa\s+)?parte\s+l[ií]quida\s*:?\s*([\s\S]+?)\s+parte\s+seca\s*:?\s*([\s\S]+?)\s+modo\s+de\s+preparo\s*:?\s*([\s\S]+)/i.exec(t)
  if (!m) return null
  const ingredients = [m[1], m[2]].map((liste) => {
    const positions = [...liste.matchAll(COMPTE_EN)].map(x => x.index!)
    // Quantités explicites seulement : ne pas traiter le titre ou une publicité comme ingrédient.
    return positions.map((i,k) => liste.slice(i, positions[k+1]).replace(/^[\s+;,•-]+|[\s+;,•-]+$/g,'').trim()).filter(Boolean)
  })
  if (ingredients.some(x => x.length < 3)) return null
  const etapes = m[3].trim().split(/\n+|(?<=[.!?])\s+(?=\p{Lu})/u).map(x => x.trim())
    .filter(x => x && !FINI.test(x) && !/^(?:cupom|compre|link|publicidade|mercado livre|cr[eé]dito)/i.test(x))
  if (!etapes.length) return null
  return { tete: [t.slice(0, m.index).trim()].filter(Boolean), ingredients: ingredients.flat(), etapes, infos: [], multiParties: true }
}

/** La légende d'une recette étrangère, rangée comme les nôtres : ses titres (« Method », « Zubereitung »), ses puces, ses gestes. */
export function legendeEtrangere(brute: string, l: LangueLue): Legende {
  const aplatie = l === 'en' ? legendeAnglaiseAplatie(brute) : l === 'es' ? legendeEspagnoleAplatie(brute) : l === 'pt' ? legendePortugaiseAplatie(brute) : null
  if (aplatie) return aplatie
  // les titres sur leur ligne, même quand tout est à la suite
  // Les assaisonnements séparés par des virgules ont eux aussi leur place dans les ingrédients.
  if(l==='en') brute = brute.replace(/\bSeasonings\s*:\s*([^\n]{3,220}?)(?=\s*(?:[\p{Extended_Pictographic}\uFE0F\u200D]*\s*)?(?:Directions|Instructions|Method|Steps)\s*:)/giu, (_,x:string) => '\nIngredients:\n'+x.replace(/[.\s]+$/,'').split(/,\s*(?:and\s+)?|\s+and\s+/i).map(y=>'- '+y.trim()).join('\n')+'\n')
  const mis = brute.replace(/(^|[\s.!\p{Extended_Pictographic}\uFE0F\u200D])((?:ingredients?|what you(?:'ll)? need|ingredientes|ingredienti|zutaten|method|instructions?|directions?|steps|preparaci[oó]n|elaboraci[oó]n|modo de preparo|preparo|procedimento|preparazione|zubereitung)\s?(?:\([^)\n]{0,30}\)\s?)?:)/giu, '$1\n$2\n').replace(/\s+(?=\d{1,2}[.)]\s+(?:Preheat|Add|Cover|Remove|Optional:|Wash|Cook|Bake|Boil|Mix|Stir|Pour|Place|Put)\b)/g, '\n')
  const { texte } = lignesDeLegende(mis), r: Legende = { tete: [], ingredients: [], etapes: [], infos: [] }, geste = GESTE[l]
  let zone: 'tete' | 'ing' | 'pas' | 'fin' = 'tete', puces = 0
  for (const brut of texte.split('\n')) {
    const x = brut.replace(/\s+/g, ' ').trim(), puce = /^-/.test(x), nu = x.replace(/^[-\s]+/, '').replace(/^[\s,;.]+/, '')
    if (!/\p{L}{2}/u.test(nu)) continue
    if (TITRE_ING.test(nu) && nu.split(' ').length < 8) { zone = 'ing'; r.infos.push(nu); continue }
    if (TITRE_PAS.test(nu) && nu.length < 34 && !/\d/.test(nu)) { zone = 'pas'; continue }
    const p = POUR.exec(nu)
    if (p && nu.length < 40) { r.infos.push(`Pour ${p[1] ?? p[2]} personnes`); continue }
    if (NUTRI.test(nu)) continue
    if (FINI.test(nu)) { if (zone === 'pas') zone = 'fin'; continue }
    if (zone === 'fin') continue
    // « For the sauce: » : un sous-titre
    if (/:\s*$/.test(nu) && nu.split(' ').length < 7) { if (zone === 'tete') zone = 'ing'; continue }
    const num = /^\d{1,2}\s?[.)]\s+/.test(nu), t = nu.replace(/^\d{1,2}\s?[.)]\s+/, ''), mots = t.split(' ').length
    if ((zone === 'pas' || num || mots > 3) && geste?.test(t) && (mots > 2 || zone === 'pas')) { zone = 'pas'; r.etapes.push(t); continue }
    if (zone === 'pas') { if (num || mots > 3 || !r.etapes.length) r.etapes.push(t); else r.etapes[r.etapes.length - 1] += ` ${t}`; continue }
    const compte = /^(?:\d|[½¼¾⅓⅔]|(?:an?|half|one|two|three|una?|dos|tres|due|tre|ein|eine|zwei|drei)\s)/i.test(nu)
    if (zone === 'ing' || puce || compte) {
      // (« Follow me for more dinners », après une liste à puces : ce n'est plus la liste)
      if (mots > 14 || (puces > 1 && !puce && !compte && mots > 3)) { r.tete.push(nu); continue }
      if (puce) puces++
      if (puce || compte || zone === 'ing') zone = 'ing'
      // tout à la suite : « 2 chicken breasts 1 cup cream 3 cloves garlic »
      const bouts = (nu.match(/\d/g)?.length ?? 0) > 2 && !puce ? nu.split(/(?<!\d|\/|-|to|x)\s+(?=\d+(?:[.,/]\d+)?\s?\p{L})/u) : [nu]
      r.ingredients.push(...bouts)
      continue
    }
    r.tete.push(nu)
  }
  return r
}

// ───── Les mesures des quatre autres langues ─────
const UNITES: Partial<Record<LangueLue, [RegExp, string][]>> = {
  es: [[/^(?:cucharadas?(?: soperas?)?|cdas?|cs)\b\.?/i, 'tbsp'], [/^(?:cucharaditas?|cdtas?|cditas?|cc)\b\.?/i, 'tsp'], [/^tazas?\b/i, 'cup'], [/^dientes?\b/i, 'clove'], [/^(?:lonchas?|rebanadas?|rodajas?)\b/i, 'slice'], [/^manojos?\b/i, 'bunch'], [/^(?:pizcas?|pu[nñ]ados?|chorritos?|un poco)\b/i, 'pinch'], [/^latas?\b/i,'can'],[/^paquetes?\b/i,'pack'],[/^botes?\b/i,'jar'],[/^bolsas?\b/i,'bag']],
  pt: [[/^colher(?:es)?\s?(?:\(?(?:de )?sopa\)?|s\.)/i, 'tbsp'], [/^colher(?:es)?\s?\(?(?:de )?(?:ch[aá]|caf[eé])\)?/i, 'tsp'], [/^x[ií]caras?(?: \(?(?:de )?ch[aá]\)?)?/i, 'cup'], [/^dentes?\b/i, 'clove'], [/^fatias?\b/i, 'slice'], [/^ma[cç]os?\b/i, 'bunch'], [/^(?:pitadas?|punhados?|fios?|um pouco)\b/i, 'pinch'], [/^latas?\b/i,'can'],[/^pacotes?\b/i,'pack'],[/^(?:caixinhas?|caixas?)\b/i,'box']],
  it: [[/^(?:cucchiai[oa]?)\b/i, 'tbsp'], [/^cucchiain[oi]\b/i, 'tsp'], [/^tazz[ae]\b/i, 'cup'], [/^spicchi?o?\b/i, 'clove'], [/^fett[ae]\b/i, 'slice'], [/^mazzett[oi]\b/i, 'bunch'], [/^(?:pizzic[oh]i?|filo|manciat[ae]|un po')\b/i, 'pinch'], [/^(?:scatolett?[ae]|lattin[ae]|confezion[ei]|bust[ae]|vasett[oi])\b/i, 'can']],
  de: [[/^(?:EL|Essl[oö]ffel)\b\.?/i, 'tbsp'], [/^(?:TL|Teel[oö]ffel)\b\.?/i, 'tsp'], [/^Tassen?\b/i, 'cup'], [/^(?:Knoblauch)?zehen?\b/i, 'clove'], [/^Scheiben?\b/i, 'slice'], [/^Bund\b/i, 'bunch'], [/^(?:Prisen?|Handvoll|Schuss|etwas)\b/i, 'pinch'], [/^(?:Dosen?|Packung(?:en)?|P[aä]ckchen|Becher|Gl[aä]s(?:er)?|St[uü]ck)\b/i, 'can']],
}
const NOMBRES: Record<string, string> = { un: '1', una: '1', uno: '1', um: '1', uma: '1', ein: '1', eine: '1', einen: '1', dos: '2', duas: '2', dois: '2', due: '2', zwei: '2', tres: '3', três: '3', tre: '3', drei: '3', cuatro: '4', quatro: '4', quattro: '4', vier: '4', medio: '1/2', media: '1/2', meia: '1/2', meio: '1/2', mezzo: '1/2', mezza: '1/2', halbe: '1/2', halber: '1/2', '½': '1/2' }
const LIEN = /^(?:de l[ao]s?|del|de|da|do|dos|das|di|della|dello|degli|delle|dei|d['’]|von)\s*/i
/** Le reste d'un nom, une fois l'aliment reconnu : ce qui le prépare, pas ce qui en fait un autre (« harina de almendras » n'est pas de la farine). */
const FACON = /^(?:grandes?|peque[nñ]\S+|median\S+|pequen\S+|m[eé]di\S+|grand[ei]|piccol[aeio]|medi[aeio]|gro(?:ss|ß)e?[rn]?|klein\S*|fresc\S+|frisch\S*|en|em|a|al|alla|in|y|e|und|o|bien|bem|ben|muy|finamente|fein|cubos|cubitos|dados|cubetti|tiras|rodajas|fette|w[uü]rfel|scheiben|temperatura|ambiente|gusto|gosto|picadinh[ao]s?|sem|pele|sementes|gross[ao]s?|blend|\p{L}+(?:ad|id|at|ut)[oaei]s?|ge\p{L}+(?:t|en)\p{L}*)$/iu
function mesureEtrangere(ligne: string, l: LangueLue): Mesure {
  let t = ligne.replace(/^[\s•·*–—-]+/, '').replace(/\b(colher(?:es)?|x[ií]caras?)\s*\(\s*(?:de\s+)?(sopa|ch[aá]|caf[eé])\s*\)/gi,'$1 $2').replace(/\b(\d+)\s+(?:e|y|and)\s+(\d+\s*\/\s*\d+)/i,'$1 $2').replace(/\s*\([^)]*\)?/g, ' ').replace(/½/g, ' 1/2').replace(/¼/g, ' 1/4').replace(/¾/g, ' 3/4').replace(/\s+/g, ' ').trim().replace(/^(\p{L}+)(?=\s)/u, (m) => NOMBRES[m.toLowerCase()] ?? m)
  const q = /^(\d+(?:[.,]\d+)?(?!\s?[/%]))?\s?(?:(\d)\s?\/\s?(\d+))?\s?(?:[-–]\s?\d+(?:[.,]\d+)?)?\s*/.exec(t)!, n = (Number(q[1]?.replace(',', '.')) || 0) + (q[2] ? Number(q[2]) / Number(q[3]) : 0)
  t = n ? t.slice(q[0].length).replace(/^count\b\s*/i,'') : t
  const metre = /^(kg|kilos?|g|gr|gramos?|gramas?|grammi|gramm|ml|cl|l|litros?|litri|liter)\b\.?\s*/i.exec(t)
  if (n && metre) { const m = metre[1].toLowerCase(), u = /^k/.test(m) ? 'kg' : /^g/.test(m) ? 'g' : /^l/.test(m) ? 'l' : m; return { n: u === 'cl' ? n * 10 : n, u: u === 'cl' ? 'ml' : u, reste: t.slice(metre[0].length).replace(LIEN, '') } }
  if(l==='de') {
    if(/^(?:gro(?:ss|ß)e?[rn]?\s+)?Knoblauchzehe(?:n)?\b/i.test(t))return {n:n||1,u:'clove',reste:'Knoblauch'}
    if(/^Becher\b/i.test(t))return {n:n||1,u:'jar',reste:t.replace(/^Becher\s*/i,'')}
    if(/^Stange(?:\/n)?\s+/i.test(t))return {n:n||1,u:'stalk',reste:t.replace(/^Stange(?:\/n)?\s+/i,'')}
    if(/^Pck\.\s*/i.test(t))return {n:n||1,u:'pack',reste:t.replace(/^Pck\.\s*/i,'')}
  }
  const u = UNITES[l]?.find(([r]) => r.test(t))
  if (u) return { n: n || 1, u: u[1], reste: t.replace(u[0], '').trim().replace(LIEN, '') }
  return { n, u: '', reste: t.replace(/^(?:el|la|los|las|il|lo|i|gli|le|os|as|der|die|das)\s/i, '').replace(LIEN, '') }
}
/** « 2 cucharadas de aceite de oliva » → « Huile d'olive », 2 c. à soupe. */
const ALIAS_ECRITS: Partial<Record<LangueLue,Record<string,string>>> = {
  es: {'cebolleta':'ciboule','caldo de pollo':'bouillon de volaille','pimienta negra molida':'poivre noir moulu','aceite de oliva virgen extra':'huile d’olive vierge extra','tomillo seco':'thym séché','pimiento rojo':'poivron rouge','pimiento verde':'poivron vert','diente de ajo':'gousse d’ail'},
  pt: {'oleo de soja':'huile de soja','oleo':'huile','pimenta dedo de moca':'piment dedo de moça','pimenta do reino':'poivre','pimenta vermelha':'piment rouge','caldo de galinha':'bouillon de volaille','cubo de caldo de galinha':'cube de bouillon de volaille','tablete de caldo de galinha':'cube de bouillon de volaille','fermento em po':'levure chimique','chocolate em po':'chocolat en poudre','leite de vaca':'lait de vache','salsa':'persil','coentro':'coriandre','pimentao verde':'poivron vert','pimentao vermelho':'poivron rouge','frango em pedacos':'poulet en morceaux','azeite de dende':'huile de palme','leite de coco':'lait de coco','farinha de trigo':'farine de blé','manteiga':'beurre','queijo ralado':'fromage râpé'},
  de: {'saure sahne':'crème fraîche','knoblauchzehe':'ail','knoblauchzehen':'ail','sahneschmelzkase':'fromage fondu à la crème','krauterschmelzkase':'fromage fondu aux herbes','lauch':'poireau','majoran':'marjolaine','paprikapulver':'paprika','kase':'fromage'},
}
function produitEtranger(nom: string, l: LangueLue): string | null {
  const vers = R.mots[l], m = nom.replace(/\s*,.*$/, '').replace(/\s+(?:em|en)\s+(?:rodelas|tiras|cubos)(?:\s+(?:grossas|finas|pequenos|grandes))?\s*$/i,'').replace(/\s+sem pele e sem sementes\s*$/i,'').replace(/\s+picadinhas?\s*$/i,'').replace(/\s+ou margarina\s*$/i,'').replace(/\s+(?:al gusto|[aáà] gosto|q\.?\s?b\.?|nach (?:geschmack|belieben))[\s.]*$/i, '').trim().split(/\s+/)
  if (!vers) return null
  for (let n = m.length; n > 0; n--) {
    const cle= m.slice(0,n).join(' '), f = ALIAS_ECRITS[l]?.[plat(cle)] ?? vers(cle)
    if (f && m.slice(n).every((x) => FACON.test(x))) return f
    // (l'allemand met ses adjectifs devant : « rote Zwiebeln », « gehackte Tomaten »)
    const g = l === 'de' ? (ALIAS_ECRITS.de?.[plat(m.slice(m.length-n).join(' '))] ?? vers(m.slice(m.length - n).join(' '))) : null
    if (g && m.slice(0, m.length - n).every((x) => FACON.test(x) || /^\p{Ll}+e[rnsm]?$/u.test(x))) return g
  }
  return null
}

// ───── Dans la langue de la personne ─────
const sait = (fr: string): boolean => { const x = majuscule(fr); return [x, `${x}s`, x.replace(/s$/, '')].some((y) => R.dit(y) !== null) }
/** Ce qui ne change pas ce qu'on achète : « rôtie », « râpé », « 5 % ». */
const FAIT = /^(?:rôti|râpé|grillé|sauté|cuit|poêlé|frais|fraîche|frit|écrasé|fondu|séché|surgelé|haché|cru|tiède|mûr|\d+|%)/
/** Le nom à garder : le français (chaque téléphone le relit dans sa langue), sauf si l'appli ne sait pas le dire ici. */
function nomPour(fr: string, ecrit: string, l: LangueLue): { nom: string; brut?: string } {
  if (R.langue === 'fr' || sait(fr)) return { nom: majuscule(fr) }
  if (l !== R.langue) for (let m = fr.split(' ').slice(0, -1); m.length; m = m.slice(0, -1)) if (!/^(?:de|d’|au|aux|à)$/.test(m[m.length - 1]) && sait(m.join(' '))) {
    // « miel pimenté » : l'appli ne sait dire que « miel » ici ; les mots de la vidéo restent à côté (« Miel (hot honey) »)
    const perdu = fr.split(' ').slice(m.length).some((x) => !FAIT.test(x))
    return { nom: perdu ? `${R.dit(majuscule(m.join(' '))) ?? majuscule(m.join(' '))} (${ecrit.toLowerCase()})` : majuscule(m.join(' ')), ...(perdu ? { brut: ecrit } : {}) }
  }
  return garde(ecrit, l)
}
/** Les mots de la vidéo ; à traduire, s'ils ne sont pas dans la langue du téléphone. */
const garde = (ecrit: string, l: LangueLue): { nom: string; brut?: string } => ({ nom: majuscule(ecrit), ...(l !== R.langue ? { brut: ecrit } : {}) })
const ecritNet = (t: string) => t.replace(/\s*,.*$/, '').replace(/[\s.;:]+$/, '').trim().slice(0, 60)
/** Une ligne d'ingrédient d'une autre langue → un ou deux ingrédients de l'appli. */
export function ingredientsEtrangers(ligne: string, l: LangueLue, fiche = false): IngredientEcrit[] {
  if (l === 'en') {
    const m = mesureAnglaise(ligne), lus = lignesAnglaises(ligne)
    if (lus) return lus.map((x) => { const i = ingredientDe(x.fr); return { ...i, ...nomPour(i.nom, ecritNet(x.en), l) } })
    const nom = ecritNet(sansEmojis(m.reste))
    if (!/\p{L}{2}/u.test(nom) || nom.split(' ').length > 7 && !(fiche && m.n)) return []
    const q = mesureDite(m)
    return [{ ...ingredientDe(q ? (/\d$/.test(q) ? `${q} x` : `${q} de x`) : 'x'), ...garde(nom, l), placard: false }]
  }
  if(l==='es'||l==='pt') {
    const jus=/^(?:suco|zumo|jugo)\s+d[eao]\s+(\d+(?:[.,]\d+)?|(?:um|un|una))\s+(lim[aã]o|lim[oó]n)\b/i.exec(ligne.trim())
    if(jus) return ingredientsEtrangers(jus[1]+' '+jus[2],l)
    if(l==='pt') {
      const diluido=/^(.*?)\s+dilu[ií]d[oa]\s+em\s+(.+[áa]gua)\s*$/i.exec(ligne.trim())
      if(diluido)return [...ingredientsEtrangers(diluido[1],l),...ingredientsEtrangers(diluido[2],l)]
    }
  }
  const m = mesureEtrangere(ligne, l), bouts = m.reste.replace(/\s+(?:al gusto|[aáà] gosto)\s*$/i,'').split(/\s+(?:y|e|ed|und)\s+|\s*\/\s*/)
  const lus = bouts.map((b) => produitEtranger(b, l)), tous = lus.every(Boolean) ? bouts : [m.reste]
  return tous.flatMap((b, k) => {
    const fr = tous.length > 1 ? lus[k] : produitEtranger(b, l), nom = ecritNet(sansEmojis(b))
    if (!/\p{L}{2}/u.test(nom) || nom.split(' ').length > 8 && !(fiche && m.n)) return []
    const q = k ? '' : mesureDite(m, fr ?? '')
    const i = ingredientDe(q ? (/\d$/.test(q) ? `${q} ${fr ?? 'x'}` : `${q} de ${fr ?? 'x'}`) : fr ?? 'x')
    return [{ ...i, ...(fr ? nomPour(fr, nom, l) : garde(nom, l)), placard: fr ? i.placard : false }]
  })
}
/** Le titre d'une liste de repas, dans la langue de la personne ; '' : on ne sait pas le dire. */
export const titrePour = (t: string, l: LangueLue): string => (l === R.langue ? t : l === 'en' && R.langue === 'fr' ? titreAnglais(t) : l === 'fr' ? t : '')
/** Le nom d'un plat, dans la langue de la personne quand on sait le dire en entier ; sinon, tel qu'il est écrit. */
export function platPour(titre: string, l: LangueLue): string {
  const net = titre.replace(/\s+/g, ' ').trim()
  if (l !== 'en' || R.langue !== 'fr') return majuscule(net)
  return platAnglais(net) ?? majuscule(net)
}
/** Le même, et ce qu'il en reste à traduire (`brut`) : rien, s'il est déjà dans la langue du téléphone. */
export const platDit = (titre: string, l: LangueLue): { nom: string; brut?: string } => { const nom = platPour(titre, l); return l !== R.langue && nom === majuscule(titre.replace(/\s+/g, ' ').trim()) ? { nom, brut: nom } : { nom } }
