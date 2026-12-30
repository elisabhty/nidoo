// Un lien (TikTok, Instagram, YouTube, un site) → une recette, une liste de courses, une envie ou un événement, dans le téléphone et sans
// aucune IA (Elisa, 26 déc. : « on peut aussi éviter Gemini pour les TikTok, Insta, YouTube »). Le serveur (lire-lien, mode « texte ») ne
// rapporte que ce que la page dit d'elle-même ; ce qui n'y est pas n'est pas inventé.
import './ancien'
import { accentuer as accentsDesLieux } from '../accents'
import { corrigerArticle, fiche, memeArticle } from '../courses'
import type { EnvieLue } from '../envies'
import type { EvenementLu, LectureLien, VersLien, PourLien } from '../lienImport'
import type { IngredientEcrit, RecetteEcrite } from '../types'
import { accentsCuisine, alimentsDans, pasUnAliment } from './aliments'
import { ingredientAnglais, ingredientsAnglais } from './anglais'
import { compteCite, compteNomme, endroitsDans, nomDit, nomCroise, nomDuCompte, nomDuPseudo, nomParDiese, sansCredits, GUIDE, villeDans, type Endroit } from './endroits'
import { endroitsDesPhotos, type EndroitPhoto } from './diaporama'
import { lireEvenement } from './evenement'
import { lignesDeLegende, lireLegende, mesuresEcrites, sansEmojis, sansHashtags, type Legende } from './legende'
import { ingredientsEtrangers, legendeDansMaLangue, langueEtrangere, langueLue, legendeEtrangere, platDit, platPour, titrePour, type LangueLue } from './etranger'
import { lireParoles } from './paroles'
import { annonceRepas, collectionRepas, platsDeVideo, platsDe, type PlatLu } from './plats'
import { auTutoiement, duree, finirRecette, ingredientDe, pave, vraiesEtapes } from './recette'
import { majuscule, plat, sansCrier } from './texte'
import { verbeDe } from './verbes'

export type TexteLien = {
  site: string; lien: string; titre: string; auteur: string; image: string | null
  legende: string; paroles: string; /** les photos d'un diaporama TikTok (leurs adresses), et ce que le téléphone y a lu */ photos?: string[]; surPhotos?: string[]; lieu: { nom: string; adresse: string } | null; page: string; /** une adresse écrite dans la page, et les lignes juste au-dessus */ adresse: string
  recette: { nom: string; ingredients: string[]; etapes: string[]; parts: string; minutes: number; minutesEstimees?: boolean } | null
  produit: { nom: string; prix: string } | null
  catalogue?: boolean; guide?: boolean
  menu?: { nom: string; jour?: number; repas?: 'midi' | 'soir' }[]
  endroit: { nom: string; adresse: string; genre: 'resto' | 'lieu' } | null
  evenement: { nom: string; debut: string; fin: string; lieu: string; genre: string } | null
}
const accentuer = (t: string) => accentsCuisine(accentsDesLieux(t))
/** Un lieu partagé depuis Google Maps ou Plans : le serveur l'a déjà retrouvé sur la carte. */
export type LienLu = TexteLien | { carte: EnvieLue }
/** Ce qu'on ajoute quand la vidéo ne dit que les ingrédients : on ne devine pas la suite. */
export const VOIR_LA_VIDEO = 'Suis la vidéo pour la préparation.'

// ───── Les ingrédients ─────
const FACON = /\s(?:(?:très |bien |finement |grossièrement |préalablement |déjà )*(?:hach|[ée]minc|r[âa]p|coup|[ée]pluch|cisel|press|[ée]cras|d[ée]coup|pel|lav|[ée]goutt|cuit|battu|fondu|tamis|d[ée]cong|concass|rinc|d[ée]noyaut|vid)\p{L}*(?:\s(?:en|à|au|finement|fin|très|et|dans)\b.*)?|mou|molle|tiède|froid|froide|ramollie?|en (?:dés|cubes|morceaux|rondelles|lamelles|lanières|tranches|poudre fine)|fine?ment|à température ambiante|bien (?:froid|chaud|mûre?)e?s?)$/iu
const TAILLE = /\s(?:bien|moyen|petit|gros|grand|beau|bon|entier|entière|fra[iî]s|fra[iî]che|bio|mûr|environ|au choix|facultatif|optionnel|selon (?:vos |les |votre |ton )?go[ûu]ts?|ici|pour la d[ée]co(?:ration)?|si besoin|à votre convenance)(?:ne|te|se|e)?s?$/iu
const CONTENANT = /^(?:petite?s? |grande?s? |grosse?s? |gros |bonnes? )?(?:t[êe]tes?|quelques gouttes|gouttes?|flacons?|bouquets?|verres?|quelques|poign[ée]+e?s?|poignets?|briques?|bo[îi]tes?|pots?|morceaux?|bocal|bocaux|paquets?|sachets?|barquettes?|portions?|filets?|restes?|cubes?|dosettes?|b[ûu]ches?|plaquettes?|belles?|beaux?|petite?s?|grosse?s?|gros|grande?s?|bonnes?)\s(?:de |d['’]|du |des )?/iu
/** Le nom d'un ingrédient, comme sur une liste de courses : « échalotes finement haché » → « Échalotes » ; « viande hachée » reste. */
function nomCourt(nom: string): string {
  let n = accentuer(nom.replace(/\bvg\b\.?/gi, 'végétal').replace(/^(concentr[ée]|coulis|pur[ée]e) (?=tomates?\b)/i, '$1 de ').replace(/[^\p{Script=Latin}\d\s'’().,%&/-]/gu, '').replace(/\s*\([^)]*\)?/g, '').replace(/\s+(?:ou \p{L}+ .*|ou \d.*|pour (?:la|le|les) .*|(?:pr[ée]paration|instructions?|[ée]tapes?)(?!\p{L}).*)$/iu, '').replace(/\s+(?:ou|et|avec|pour)$/i, '').replace(/\s+/g, ' ').trim())
  if (!connu(n)) { const x = n.replace(CONTENANT, ''); if (x !== n && alimentsDans(x)[0]?.de === 0) n = x }
  for (let k = 0; k < 4 && !connu(n); k++) {
    const x = n.replace(TAILLE, '').replace(FACON, '').trim()
    if (x === n || x.length < 2) break
    n = x
  }
  if (!connu(n) && !/\s/.test(n)) n = corrigerArticle(n)
  return majuscule(connu(n) ? n.toLowerCase() : n).slice(0, 60)
}
const connu = (n: string) => { const a = alimentsDans(n); return a.length === 1 && a[0].de === 0 && a[0].a === n.length }

/** Une ligne d'ingrédient, parfois deux : « rhum vanille », « sel poivre ». */
function ingredientsDe(ligne: string): IngredientEcrit[] {
  const i = ingredientDe(accentuer(mesuresEcrites(ligne))), brut = i.nom
  // « 1ère préparation : 15 g de farine »
  if (/^\d+\s?(?:g|kg|ml|cl|l)\b/.test(brut)) return ingredientsDe(brut)
  if (/\p{L}{2}/u.test(brut) === false || /^(?:et|ou|pour|recette|cuisson|pr[ée]paration)\b/i.test(brut) || /\bje\b|\bj'/i.test(brut)) return []
  if (!i.qty && /^(?:fondu|fondue|fondus|fondues|hach[ée]e?s?|r[âa]p[ée]e?s?|tamis[ée]e?s?|ramolli[e]?s?|[ée]minc[ée]e?s?|coup[ée]e?s?)$/i.test(brut) && !/^fondue$/i.test(brut)) return []
  // ce qui n'est ni compté, ni un aliment connu, ne s'achète pas : « Les quantités sont à adapter », « 0 charge mentale »
  const connus = alimentsDans(brut)
  if ((!connus.length && ((!i.qty && brut.split(' ').length > 2) || /^0\s/.test(ligne) || /\b(?:semaines?|jours?|menus?|recettes?|ustensiles?|minutes?|charge|offre)\b/i.test(brut))) || pasUnAliment(brut)) return []
  if (brut.split(' ').length > 7) { const f = alimentsDans(brut)[0]; return f ? [{ ...i, nom: f.nom }] : [] }
  const nom = nomCourt(brut), a = alimentsDans(nom)
  // « rhum vanille », « paprika fumé poivre et sel » : plusieurs, à la suite
  if (a.length > 1 && !/végétal/i.test(nom) && a[0].de === 0 && a[a.length - 1].a === nom.length && a.every((x, k) => !k || /^\s(?:et\s)?$/.test(nom.slice(a[k - 1].a, x.de)))) return a.map((x, k) => (k ? { ...ingredientDe(x.nom), nom: majuscule(x.nom) } : { ...i, nom: majuscule(x.nom) }))
  return nom.length > 1 ? [{ ...i, nom }] : []
}

/** La fiche d'un site : une ligne qu'on ne comprend pas en entier garde au moins son aliment (« bob's red mill flour » : farine). */
const deLaFiche = (ligne: string, lus: IngredientEcrit[]): IngredientEcrit[] => { const x = ingredientsAnglais(ligne) ? null : ingredientAnglais(ligne); return x ? [ingredientDe(x)] : lus }

// ───── Les étapes ─────
/** « … paprika persil mélanger et laisser cuire » : le geste qui commence sans virgule en prend une ; pas « pour bien mélanger », ni « laisser la sauce épaissir ». */
const respirer = (t: string) => t.replace(/([^\s,.;:!?()]+)\s(\p{Ll}{3,}(?:er|ir|ez|mettre|faire|cuire|battre|prendre|fondre))(?=[\s,.]|$)/gu, (m, a: string, v: string, i: number) => {
  if (!/[\p{L}\d]/u.test(a)) return m
  const avant = plat(t.slice(Math.max(0, i - 34), i + a.length + 1)).split(/[,.;:!?]/).pop()!
  return !verbeDe(v) || /(?:^|[\s'])(?:pour|sans|avant|afin|fais|faire|faites|faite|laisse|laisser|laissez|viens|venir|venez|commence\S*|continue\S*|peux|pouvez|peut|faut|faudra|suffit|allez|vas|va|dois|devez|evite\S*|hesite\S*|penser?|pensez|oublie\S*|temps|plat|preferable|qu'a)\s(?:\S+\s){0,4}$/.test(avant) || /^(?:et|ou|puis|a|à|de|d|le|la|les|l|un|une|des|du|au|aux|en|y|ne|se|me|te|lui|bien|ensuite|enfin|alors|encore|tout|aussi|vous|nous|tu|je|on|delicatement|legerement|simplement|rapidement|doucement|egalement|maintenant|soigneusement|vivement|avec|par|dans|sur|plus|jamais|pas|directement|d'abord|cotes?)$/.test(plat(a).replace(/'$/, '')) ? m : `${a}, ${v}`
})
/** « Puis ajoutez », « Et mélanger », « Vous n'avez plus qu'à dresser », « Bien malaxer » : l'étape commence par son geste. */
const parLeGeste = (t: string) => t.replace(/^[\s,.-]+/, '').replace(/^n'h[ée]site[sz]? (?:surtout )?pas [àa] /i, '').replace(/^(?:(?:et|puis|ensuite|enfin|alors)[\s,]+)+(?=\p{L}+(?:er|ir|ez|re)(?!\p{L}))/iu, '').replace(/^(?:il (?:vous |te )?(?:suffit|faut) (?:juste )?(?:de |d')?|(?:vous n'avez |tu n'as |y'?a |il (?:ne )?(?:vous |te )?reste |il n'y a )?plus qu'[àa] |n'oubliez pas de |commence[rz]? par |vous (?:pouvez|allez) (?!(?:aussi|[ée]galement|toujours|bien|encore|tout)\s)|tu (?:peux |vas )(?!(?:aussi|[ée]galement|toujours|bien|encore|tout)\s))/i, '').replace(/^bien (\p{L}+(?:er|ir|ez))(?!\p{L})/iu, '$1 bien')
const mesures = (t: string) => t.replace(/°(?=\p{Ll})/gu, '° ').replace(/(\d)\s?\/\s?(\d+)\s?(?=min|mn|h\b)/g, '$1 à $2 ').replace(/\s=\s(?=\d+\s?(?:h|min))/g, ' pendant ').replace(/(\d)\s?(?:minutes?|mn|min)\b/gi, '$1 min').replace(/(\d)\s?(?:degr[ée]s?|°\s?C?)(?!\p{L})/giu, '$1 °C').replace(/(?<=\s)à (1[0-9]0|2[0-5]0)(?=[\s.,)]|$)(?!\s?(?:°|g\b|ml|cl|min))/gi, 'à $1 °C').replace(/(\d)\s?(g|kg|ml|cl)\b/g, '$1 $2').replace(/(\d)\s?(?:cs|cas|càs|c\.?\s?à\.?\s?s\.?)(?=\s|$)/gi, '$1 c. à soupe').replace(/(\d)\s?(?:cc|cac|càc|c\.?\s?à\.?\s?c\.?)(?=\s|$)/gi, '$1 c. à café')
/** « SHORTBREAD », au milieu d'un texte : un mot crié se dit normalement. */
const baisser = (t: string) => ((t.match(/\p{Lu}/gu)?.length ?? 0) > (t.match(/\p{L}/gu)?.length ?? 1) * 0.6 && t.length > 4 ? majuscule(t.toLowerCase()) : t).replace(/(?<!\p{L})\p{Lu}{4,}(?!\p{L})/gu, (m, i: number) => (i ? m.toLowerCase() : majuscule(m.toLowerCase())))
const ANGLAIS = /\b(?:the|with|and|until|into|add|cup|cups|bowl|then|heat|bake)\b/gi
export const enAnglais = (t: string) => (t.match(ANGLAIS)?.length ?? 0) > t.split(/\s+/).length * 0.09
const commenceBien = (t: string) => { const m = parLeGeste(t).match(/^[\p{L}-]+/u); return !!m && !!verbeDe(m[0]) }
export const enEtape = (t: string): string => {
  if (enAnglais(t)) return t.trim()
  const net = baisser(mesures(accentuer(sansEmojis(t).replace(/[«»]\s?/g, '')))).replace(/\s+/g, ' ').replace(/\s*[!]?\s*(?:bon app[ée]tit|bonne d[ée]gustation|r[ée]galez[- ]vous).*$/i, '').trim()
  // « j'ai formé 20 boules, puis je les ai aplaties » : raconté, pas demandé
  if (/^(?:j'|je |on |nous |moi )/i.test(net)) return lireParoles(net).etapes.join(' ')
  if (/(?:^|[\s'’])(?:je|j|ma|mon|mes|moi|abonn\S*|commande\S*|remise|investissement|prix|compte client|ma cha[îi]ne)(?=[\s'’])/i.test(net) && !commenceBien(net)) return ''
  const x = auTutoiement(respirer(parLeGeste(net))).replace(/\s+([,.])/g, '$1')
    // « Remets les brochettes et laisser mijoter » : le deuxième geste suit le premier ; pas « pour lier et cuire »
    .replace(/(\s(?:et|puis)|,)\s(\p{Ll}+(?:er|ir|re))(?=\s)/gu, (m, a: string, v: string, i: number, tout: string) => { const g = verbeDe(v); return g?.forme === 'infinitif' && !/(?:^|[\s'])(?:pour|sans|afin d\S*|avant d\S*|faire|fais|laisse|à|de)\s[^,.]{0,40}$/i.test(tout.slice(0, i)) ? `${a} ${g.tu}` : m })
  return !x ? '' : /[.!…]$/.test(x) ? x : `${x}.`
}
/** « Cuisson : 15 min à 200 degrés » : tout ce qu'on sait de la cuisson. */
const cuisson = (l: Legende) => l.infos.map((x) => mesures(x).match(/^(?:temps de )?(?:cuisson|(?:au )?four|cuire)\s*:?\s*(?:pendant |de |environ )*((?:au four |air ?fryer )?\d.*)$/i)?.[1]).filter(Boolean).map((x) => `Fais cuire ${x}.`)

// ───── Le nom du plat ─────
/** Le titre d'un article de cuisine, réduit au plat : « Quiche lorraine : une recette onctueuse », « Le plat viral… : les pâtes à la feta (la
 *  recette pour 4) », « Cuisine : Comment préparer une quiche ? » → « Quiche lorraine », « Pâtes à la feta », « Quiche ». */
function nomDePage(titre: string): string {
  const plats = new RegExp(`(?:^|[^\\p{L}])(?:${PLATS}|p[âa]tes|poulet|salade|curry|risotto|riz|gnocchis?|burger|wok|po[êe]l[ée]e)(?![\\p{L}])`, 'iu')
  const l = accentuer(sansEmojis(titre)).replace(/\s*\([^)]*\)/g, '').split(/\s+[|–—-]\s+|\s*:\s+/).map((x) => x.replace(/[«»"!?…]/g, '').replace(/,\s.*$/, '').replace(/^\s*(?:comment\s+(?:faire|pr[ée]parer|r[ée]aliser|r[ée]ussir|cuisiner)\s+)/i, '').replace(DEBUT_NOM, '').replace(/^(?:une?|des|les?|la|mes|ma|mon|nos|ces|cette)\s+/i, '').trim()).filter((x) => x.length > 3)
  const nom = l.find((x) => plats.test(x) && !/^(?:recettes?|cuisine|la recette)$/i.test(x)) ?? l[0] ?? ''
  return couper(majuscule(sansCrier(nom)))
}
const PLATS = 'gâteaux?|cake|tarte|tartelettes?|quiche|cookies?|cupcakes?|biscuits?|sablés?|crêpes?|pancakes?|gaufres?|mousse|moelleux|fondant|brownie|muffins?|madeleines?|brioche|tiramisu|crumble|clafoutis|flan|cheesecake|pizza|lasagnes?|gratin|soupe|velouté|salade|risotto|curry|dahl|tajine|couscous|burgers?|tacos|wraps?|sandwich|croque-monsieur|omelette|poke bowl|buddha bowl|nouilles|ramen|pad thaï|poulet|saumon|boulettes?|chili|ratatouille|houmous|guacamole|pains?|naans?|focaccia|fajitas|enchiladas|parmentier|blanquette|bourguignon|carbonara|bolognaise|pâtes|gnocchis?|riz|raclette|fondue|tartiflette|granola|energy balls|porridge|smoothie|citronnade|limonade|compote|confiture|glace|sorbet|shortbread|panna cotta|crème brûlée|riz au lait|samoussas?|nems?|falafels?|beignets?|donuts?|churros|éclairs?|choux|macarons?|meringues?|galette|bûche|tourte|cordon bleu|nuggets|frites|purée|kebabs?|koft[eaëé]s?|kefta|baklavas?|msemen|harira|shakshuka|chakchouka|bruschettas?|croquettes?|gyozas?|bao|onigiris?|sushis?|corn dogs?|saumon gravlax|pâte à [\\p{L}]+(?: [\\p{L}]+)?|feuilletés?|roulés?|pommes d.amour'
const VAGUE = /^(?:la |ma |une |cette |ta |voici |id[ée]e |recettes? )*(?:recettes?|ingr[ée]dients?|r[ée]ponse|enregistre|save|id[ée]es? (?:repas|recette|d[îi]ner|d[ée]jeuner|go[ûu]ter|rapide)|repas|astuce|pov|nouveau|nouvelle|partie|part|[ée]pisode|jour \d|en description|full|today|on en a|regarde|qui |quand |si tu|si vous|vous |tu |je |j'|elle est|il est|c'est|trop |tout le monde|avec (?:juste|seulement)|elle |l'essayer|marre|un (?:d[ée]lice|vrai|r[ée]gal|plat)|simple|facile|rapide|-? ?youtube|tr[èe]s facile|pr[ée]parez|le meilleur|la meilleure recette)/i
const DEBUT_NOM = /^(?:(?:la |ma |une )?(?:vraie |meilleure |fameuse |bonne )?recettes?\s*(?:facile|rapide|simple|inratable|express)?\s*(?:du |de la |des |de l['’]|de |d['’]|:|-)?\s*(?:mon |ma |mes )?|(?:le|la|les) (?=\p{Lu}))/iu
function nomDuPlat(l: Legende | null, t: TexteLien, ing: readonly IngredientEcrit[]): string {
  const net = (x: string) => majuscule(baisser(accentuer(sansEmojis(sansHashtags(x)).replace(/\s*[|•·–—].*$/, '').replace(DEBUT_NOM, '').replace(/\s*(?:[!?.:…]+|\(.*)$/, '').trim()))).replace(/\s+que (?:tu|vous|on)\s+(?:vas?|allez|voudras?|voulez|va)\b.*$/i, '').replace(/,?\s+en (?:seulement )?\d.*$/i, '').replace(/\s+(?:un d[ée]lice|un r[ée]gal|inratables?|trop bons?|facile et rapide|de la f[êe]te foraine)\b.*$/i, '').replace(/\s+pour (?:ce soir|le (?:go[ûu]ter|soir|midi|d[îi]ner)|les enfants)$/i, '').replace(/^(?:une?|mes|ma|mon|la|le|les) (?=\p{Ll}|\p{Lu}\p{Ll})/iu, '').replace(/\s+(?:de|du|des|et|à|au|aux|avec|la|le|les)$/i, '').replace(/[\s,;:!-]+$/, '').replace(/^\p{Ll}/u, (c) => c.toUpperCase())
  const plats = new RegExp(`(?:^|[^\\p{L}])((?:${PLATS}))(?![\\p{L}])`, 'iu')
  const candidats = [t.titre.replace(/#\S+/g, '').replace(/^\s*-?\s*YouTube\s*$|\s+-\s+YouTube$/i, ''), ...(l?.tete ?? []).flatMap((x) => x.split(/(?<=[!?.:])\s+/))].map(net).filter((x) => x.length > 3 && x.length < 64 && !/^et |ingr[ée]dient/i.test(x) && !VAGUE.test(x) && !/^(?:@|moule\b|plat (?:à|au)\b|four\b)/i.test(x))
  // Une introduction de recette peut donner son vrai nom dans une phrase longue.
  const annonce = sansEmojis(sansHashtags(t.legende)).slice(0, 250).match(/\brecette\s+d(?:u|e la|e l['’]|e)\s*((?:g[âa]teau|cake|tarte|soupe|salade|gratin|poulet|citronnade)[\p{L}\s'’-]{1,60}?)(?=\s+(?:tout|pour|qui|que|avec les|et voici|aujourd'hui)\b|[.!?:,]|\s+\d|$)/iu)
  if (annonce) return couper(net(annonce[1]))
  // une première ligne courte est un titre : « KOFTË », « Pâte à tout faire »
  const avec = candidats.find((x) => plats.test(x) && x.split(' ').length < 10) ?? candidats.slice(0, 2).find((x) => x.split(' ').length < 4 && !/vid[ée]o/i.test(x)) ?? candidats.find((x) => alimentsDans(x).length && x.split(' ').length < 9 && x.split(' ').length > 1)
  if (avec) return couper(avec)
  // « … un gratin de pommes de terre ultra crémeuse au poulet », dans la légende puis dans ce qui est dit
  for (const x of [...(l?.tete ?? []), t.paroles]) {
    const m = accentuer(x).match(new RegExp(`(?:^|[^\\p{L}])(?:un|une|des|mes|ma|mon|cette|ces|ce|notre|nos|recette d[eu]s?|recette de la|sortes? de|la|les|le)\\s(?<!(?:ajout\\S*|de) (?:la|les|le)\\s)((?:premi[èe]re? |1[èe]re? |1er |petite?s? |mini |vraie? |bonne?s? )*(?:${PLATS})(?:\\s(?:(?:de|du|des|au|aux|à la)(?=\\s)|à l['’]|d['’]|crémeux|moelleux|léger|sucré|salé|façon|sans)\\s?[\\p{L}'’]+(?:\\s(?:de|du|au|aux|à la|et(?= à| au| aux)|terre|d['’])\\s?[\\p{L}'’]*)*)?)`, 'iu'))
    if (m) return couper(net(m[1].replace(/^(?:(?:premi[èe]re?|1[èe]re?|1er|vraie?|bonne?s?)\s)+/i, '')))
  }
  // « #crepes #recette »
  const mot = [...`${t.titre} ${t.legende}`.matchAll(/#([\p{L}]+)/gu)].map((m) => plat(m[1])).map((h) => PLATS.split('|').find((p) => plat(p.replace('?', '')) === h || plat(p.replace('s?', 's')) === h)).find(Boolean)
  if (mot) return majuscule(mot.replace('s?', 's'))
  // sans nom nulle part : ce qu'il y a dedans (« Pommes de terre, lardons et raclette »)
  const dedans = ing.filter((i) => !i.placard && !/^(?:oeufs?|laits?|beurre|eau|ail|oignons?|persil|creme|fromage rape|jaunes?|blancs?|citron|aromes?)\b/.test(plat(i.nom)) && i.nom.length < 24).map((i) => i.nom).slice(0, 3)
  if (dedans.length > 1) return couper(dedans.map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(', ').replace(/, ([^,]*)$/, ' et $1'))
  if (candidats[0] && candidats[0].split(' ').length < 9 && !/vid[ée]o/i.test(candidats[0])) return couper(candidats[0])
  return t.auteur ? couper(`Recette de ${baisser(sansEmojis(t.auteur))}`) : 'Ma recette'
}
/** Le nom d'une recette écrite dans une autre langue, dans celle du téléphone quand on sait le dire en entier. */
const ACCROCHE = /^(?:recipe|save|follow|pov|day \d|part \d|episode|this|these|that|if you|when|i |i'|we |my |you|how|comment|sometimes|let|not |it|here|ingredients?|full|receta|guarda|esta|este|ricetta|salva|questa|rezept|speicher|receita)\b/i
function nomEtranger(l: Legende | null, t: TexteLien, ing: readonly IngredientEcrit[], langueDite: LangueLue): { nom: string; brut?: string } {
  const debut = sansEmojis(sansHashtags(t.titre || t.legende)).slice(0, 250)
  // Un accompagnement décrit seul ne devient pas le plat complet annoncé dans la vidéo.
  if (langueDite === 'en' && /\b(?:cream(?:y|ed)|cheesy)\s+(?:cheesy\s+)?spinach\b/i.test(debut) && ing.some((i) => /[ée]pinard/i.test(i.nom)) && !ing.some((i) => /poulet|chicken|pomme de terre|potato/i.test(i.nom))) return { nom: 'Épinards à la crème' }
  if (langueDite === 'es' && (/\bsopa(?:\s+casera)?\s+de\s+pollo\b/i.test(t.legende) || /#sopadepollo\b/i.test(t.legende))) return { nom: 'Sopa de pollo', brut: 'Sopa de pollo' }
  const net = (x: string) => sansEmojis(sansHashtags(x)).replace(/\s*[|•·–—].*$/, '').replace(/^(?:the (?:best|ultimate|perfect) |(?:easy|quick) recipe\s*:?\s*)/i, '').replace(/\s*(?:[!?.:…]+|\(.*)$/, '').trim()
  // Un vrai intitulé détaché par un emoji, un saut ou deux espaces avant le texte.
  // Une rubrique d'ingrédients (« Seasonings » / « Persil ») ne doit pas lui voler la place.
  const premier = t.legende.trim().match(/^([^\n\p{Extended_Pictographic}]{5,90}?)(?=\s*\p{Extended_Pictographic}|\n|\s{2,}(?=\p{Lu})|[!?]\s)/u)?.[1]?.replace(/[.!?:…]+$/,'').trim()
  if (langueDite === 'en' && premier && !ACCROCHE.test(premier) && premier.split(/\s+/).length <= 12 && /\b(?:pasta|orzo|burrito|potatoes|chicken|salmon|risotto|salad|cake|soup|stew|curry|tacos?|bowl|noodles?|pork|beef|sausage|cookies?|pie|toast|pizza|bread)\b/i.test(premier) && !/\d|#|https?:|follow|save|recipe below|my favourite|\b(?:au|aux|avec|de la|du|à la)\b/i.test(premier)) {
    const fr = platPour(premier, langueDite)
    return { nom: couper(sansCrier(fr)), ...(fr === majuscule(premier) ? { brut: premier } : {}) }
  }
  const c = [t.titre.replace(/\s+-\s+YouTube$/i, ''), ...(l?.tete ?? []).flatMap((x) => x.split(/(?<=[!?.:])\s+/))].map(net).filter((x) => x.length > 3 && x.length < 90 && x.split(' ').length < 13)
  const dit = c.map((x) => ({ x, fr: platPour(x, langueDite) })), sur = dit.find(({ x, fr }) => fr !== majuscule(x)) ?? dit.find(({ x }) => !ACCROCHE.test(x) && x.split(' ').length < 9)
  if (sur) return { nom: couper(sansCrier(sur.fr)), ...(sur.fr === majuscule(sur.x) ? { brut: sur.x } : {}) }
  const dedans = ing.filter((i) => !i.placard).slice(0, 3).map((i, k) => (k ? i.nom.charAt(0).toLowerCase() + i.nom.slice(1) : i.nom))
  return { nom: dedans.length > 1 ? couper(dedans.join(', ').replace(/, ([^,]*)$/, ' et $1')) : t.auteur ? couper(`Recette de ${baisser(sansEmojis(t.auteur))}`) : 'Ma recette' }
}
const couper = (x: string) => (x.length <= 50 ? x : x.slice(0, 51).replace(/\s+\S*$/, '').replace(/\s+(?:de|du|des|et|à|au|aux|avec|la|le|les|&)$/i, ''))

/** « Pour 4 personnes » compte des gens ; « 24 cookies », des pièces : trois chacun (un seul burger). Sans rien, 4. */
function partsDe(t: string, defaut = 4): number {
  const combien = (mots: string) => Number(t.match(new RegExp(String.raw`(?<![\d,.])(\d{1,2})\s*(?:(?:à|-|\/)\s*\d+\s*)?(?:petite?s? |grande?s? |grosses? |beaux |belles )?(?:${mots})`, 'i'))?.[1] ?? 0)
  const gens = combien('pers|part|portion|por[cç][oõ]es|porci[oó]n|raci[oó]n|porzion|convive|gourmand') || combien('burger|wrap|sandwich|muffin|cupcake|naan|panini|bagel'), pieces = combien('cr[êe]pe|pancake|cookie|gaufre|galette|biscuit|sabl[ée]|boulette|koft|beignet|nem|samoussa|pi[èe]ce|bouch[ée]e|truffe')
  const n = gens || (pieces ? Math.max(1, Math.round(pieces / 3)) : 0) || Number(t.match(/pour\s+(?:environ\s+)?(\d{1,2})\b(?!\s*(?:min|h\b|g\b|°|euros?|€))/i)?.[1] ?? 0)
  return n || defaut
}

/** On y parle de cuisine à refaire, pas d'un restaurant ni d'un concert. */
function parleDeCuisine(t: TexteLien): boolean {
  if (t.recette) return true
  if (t.surPhotos?.length && !endroitsDans(t.legende).length && t.surPhotos.some((x) => /^\W*(?:ingr[ée]dients?|il te faut|il vous faut|pour \d+ personnes?)\b/im.test(x))) return true
  const p = plat(`${t.titre} ${t.legende}`), l = lireLegende(t.legende || t.page), comptes = l.ingredients.flatMap(ingredientsDe).filter((i) => i.qty && alimentsDans(i.nom).length).length
  if (comptes > 2 && !endroitsDans(t.legende).length) return true
  // une recette d'ailleurs (« - roasted sweet potato - grated parmesan… ») : autant d'aliments à la suite, ce n'est pas un restaurant
  const ici = langueLue(`${t.titre} ${t.legende}`)
  if (!endroitsDans(t.legende).length && (ici === 'fr' ? l.ingredients.flatMap(ingredientsDe).filter((i) => connu(i.nom)).length > 3 : (() => { const x = legendeEtrangere(t.legende, ici), n = x.ingredients.flatMap((y) => ingredientsEtrangers(y, ici)); return n.length > 3 || (n.length > 1 && x.etapes.length > 1) })())) return true
  return /\b(?:recett\w*|recipe\w*|ingredients?|cuisson|prechauff\w*|cookeo|airfryer|thermomix|batch ?cooking|cuisinefacile|faitmaison|ideerepas|ideerecette)\b/.test(p) && !endroitsDans(t.legende).length
}
// ───── La page d'un blog, sans fiche de recette ─────
const QUANTIFIE = /^(?:\d|[½¼¾⅓⅔]|une?\s|des\s|du\s|quelques?\s|deux\s|trois\s|quatre\s|(?:sel|poivre|beurre|huile|noix de muscade)\b)/i
const COUPURE = /^(?:la suite apr[èe]s|publicit[ée]|lire aussi|[àa] lire aussi|voir la vid[ée]o)/i
/** Là où la recette est finie : les conseils, les autres articles, la boutique, le pied de page. */
const APRES = /^(?:(?:[àa] )?(?:lire|voir) aussi|ceci devrait|vous aimerez|notre s[ée]lection|commentaires?|newsletter|partage[rz]|articles? |b\.?a\.?\s?ba|astuces?|(?:les |nos |mes )?(?:astuces?|conseils?|variantes?|questions?)\b|vin (?:pour|et)|suivez|cet article|inscri|mon panier|recevoir nos|au sujet de|[àa] propos|plus de recettes|recettes? (?:similaires|du m[êe]me|li[ée]es)|nutrition|valeurs nutri|tags?\b|cat[ée]gorie|les meilleurs|cours\b|facebook|whatsapp|imprimer|noter|not[ée]\b|avis\b|autres? |tips\b|d[ée]couvre)/i
/** Ce qu'il y a à cuisiner dans le texte d'une page : sa liste d'ingrédients, puis ses gestes ; le menu du site, la boutique et les autres
 *  articles restent dehors (Elisa, 27 déc. : essayé sur de vraies pages, un blog sur deux ne donnait rien). '' : pas de liste. */
export function recetteDansPage(page: string): string {
  const l = page.split('\n').map((x) => x.trim()).filter(Boolean), puce = (x: string) => x.replace(/^[-–•*·]\s*/, '')
  const courte = (x: string) => { const p = puce(x).replace(/\s*\([^)]*\)/g, ''); return p.length < 130 && !/[.!?]$/.test(p.replace(/\bcl\.|\bg\./g, '')) && !/^\d+\s?[.)]\s/.test(p) && !/€|\bavis\b|^\d+\s*(?:min|h\b)/i.test(p) }
  const gestesApres = (de: number): string[] => {
    const gestes: string[] = []
    for (let k = de, rien = 0; k < l.length && gestes.length < 40; k++) {
      const x = puce(l[k]).replace(/^\d+\s?[.)]\s*/, '')
      if (COUPURE.test(x)) continue
      if (APRES.test(x)) break
      // (« Moule à tarte », « Poêle » : le matériel)
      if (!gestes.length && x.length < 28 && !/[.!]$/.test(x)) continue
      const geste = x.split(/(?<=[.!])\s+/).some((y) => commenceBien(y)) || /^\d+\s?[.)]\s/.test(puce(l[k]))
      if (geste) { gestes.push(puce(l[k])); rien = 0 } else if (gestes.length && x.length > 25 && /[.!,]$/.test(x) && rien < 1) { gestes.push(puce(l[k])); rien++ } else if (gestes.length && ++rien > 2) break
    }
    return gestes
  }
  // la première liste suivie de ses gestes (une page donne parfois trois variantes) ; sinon la plus complète
  let mieux = { note: 0, de: 0, a: 0, gestes: [] as string[] }
  for (let i = 0; i < l.length; i++) {
    if (!(/ingr[ée]dients?\b/i.test(l[i]) && l[i].length < 110) && !/(?:besoin de|lardons|suivants?|faut|liste)?\s*:$/.test(l[i])) continue
    let k = i + 1, comptes = 0, vides = 0
    for (; k < l.length && k < i + 40; k++) {
      if (COUPURE.test(l[k])) continue
      // (une fiche mise en virgules : « 250 g de farine, »)
      const x = l[k].replace(/,$/, '')
      if (/:$/.test(x)) { if (x.length > 60) break; continue }
      if (!courte(x) && !(QUANTIFIE.test(puce(x)) && x.length < 60)) break
      if (QUANTIFIE.test(puce(x))) { comptes++; vides = 0 } else if (++vides > 2 || puce(x).split(' ').length > 7) break
    }
    // (« Matériel nécessaire » après la liste : pas des ingrédients)
    k -= vides
    const note = comptes + (/ingr[ée]dients/i.test(l[i]) ? 1.5 : 0)
    if (comptes < 3 || note <= mieux.note) continue
    const gestes = gestesApres(k)
    mieux = { note, de: i, a: k, gestes }
    if (gestes.length > 1 && comptes > 3) break
  }
  if (!mieux.note) return ''
  const m = l.slice(Math.max(0, mieux.de - 26), mieux.de + 1).join('\n').match(/(?:pour|portions?|personnes?|parts?)\s*:?\s*(\d{1,2}|deux|trois|quatre|cinq|six|huit|dix)\s*(?:personnes?|parts?|portions?|convives?|\)|$|[-–⏲])|(\d{1,2})\s*(?:personnes|parts|portions)/im), n = m?.[1] ?? m?.[2] ?? ''
  const combien = Number(n) || { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, huit: 8, dix: 10 }[n.toLowerCase()]
  return [combien ? `Pour ${combien} personnes` : '', 'Ingrédients', ...l.slice(mieux.de + 1, mieux.a).filter((x) => !COUPURE.test(x) && !/:$/.test(x)).map((x) => x.replace(/,$/, '')), 'Préparation', ...mieux.gestes].filter(Boolean).join('\n')
}

/** La recette d'un lien, ou null : il n'y a pas de quoi cuisiner (ni liste, ni geste). */
/** Faut-il lire les photos ? Oui, sauf si la légende donne déjà la recette, ou les adresses. */
// Une vidéo qui annonce un menu de la semaine reste un menu, même quand les noms ne sont que sur les photos.
const diapoRepas = (t: TexteLien) => !!t.photos?.length && !t.recette && !t.produit && /tiktok|insta/.test(t.site) && annonceRepas(`${t.titre} ${t.legende}`) && !endroitsDans(t.legende).some((e) => e.adresse)
export const photosALire = (t: TexteLien) => !!t.photos?.length && !platsDuLien(t).length && (diapoRepas(t) || (!(endroitsDans(t.legende).filter((e) => e.titre && e.adresse).length > (t.photos.length > 4 ? 1 : 0)) && !(parleDeCuisine(t) && recetteDuLien(t))))
/** « Idées de recettes pour la semaine » : des repas à mettre au menu, pas les ingrédients d'un seul (Elisa, 27 déc.). */
const videoMenu = (t: TexteLien) => !t.recette && !t.produit && /youtu/.test(t.site) && collectionRepas(t.titre)
const menuLu = (t:TexteLien):PlatLu[] => {
  const langue=langueLue(t.titre+' '+(t.menu??[]).map(x=>x.nom).join(' '))
  return (t.menu??[]).map(p=>{const nom=platDit(p.nom,langue);return {...nom,nom:nom.nom.slice(0,80),...(p.jour===undefined?{}:{jour:p.jour}),...(p.repas?{repas:p.repas}:{})}})
}
export const platsDuLien = (t: TexteLien): PlatLu[] => (t.menu?.length && !t.recette && !t.produit && !t.endroit ? menuLu(t) : videoMenu(t) ? platsDeVideo(t.titre, t.legende) : t.recette || t.produit || !/tiktok|insta|youtu|facebook|pinterest/.test(t.site) || endroitsDans(t.legende).length ? [] : platsDe({ titre: t.titre, legende: t.legende, photos: t.surPhotos }))
/** La recette d'un lien ; celle d'un diaporama est parfois écrite sur ses photos. */
export function recetteDuLien(t: TexteLien): RecetteEcrite | null {
  if (platsDuLien(t).length || videoMenu(t) || t.catalogue || t.guide || t.evenement && !t.recette) return null
  // « 📍 14 rue Saint-Maur, 75011 Paris » : l'adresse d'un restaurant n'est pas une liste d'ingrédients
  const lue = recetteDite(t)
  if (lue && !t.recette && lue.ingredients.filter((i) => alimentsDans(i.nom).length).length < 2 && endroitsDans(t.legende).length) return null
  return lue ?? recetteDesPhotos(t)
}
function recetteDesPhotos(t: TexteLien): RecetteEcrite | null {
  if (!t.surPhotos?.length) return null
  const [un, ...suite] = t.surPhotos
  return recetteDite({ ...t, surPhotos: undefined, legende: [t.titre || un.split('\n')[0], ...(t.titre ? [un] : []), ...suite, sansHashtags(t.legende)].filter(Boolean).join('\n') })
}
function recetteDite(t: TexteLien): RecetteEcrite | null {
  const reseau = /tiktok|insta|youtu/.test(t.site), page = !reseau && !t.recette && t.page ? recetteDansPage(t.page) : ''
  // écrite dans une autre langue : ses ingrédients prennent leur nom d'ici ; ses gestes restent dans ses mots
  const texte = legendeDansMaLangue(page || t.legende || t.page), ici = t.recette ? langueLue(`${t.recette.nom} ${t.recette.ingredients.join(' ')} ${t.recette.etapes.join(' ')}`) : langueLue(`${t.titre} ${texte}`), ailleurs = ici !== 'fr'
  const l = texte ? (ailleurs && !t.recette ? legendeEtrangere(texte, ici) : lireLegende(texte)) : null
  let ingredients: IngredientEcrit[] = [], etapes: string[] = []
  if (t.recette) {
    // (« 1 cup plain flour » : en anglais, aliment par aliment)
    const anglais = ici === 'en' || enAnglais(t.recette.etapes.join(' ')) || /\b(?:cups?|tbsp|tsp|flour|sugar|butter|chopped|large eggs?)\b/i.test(t.recette.ingredients.join(' '))
    ingredients = anglais ? t.recette.ingredients.flatMap((x) => deLaFiche(x, ingredientsEtrangers(x, 'en',true))) : ailleurs ? t.recette.ingredients.flatMap((x) => ingredientsEtrangers(x, ici,true)) : t.recette.ingredients.flatMap(ingredientsDe)
    // (« Étaler la pâte dans un moule, » puis « la piquer à la fourchette » ; « Préchauffer le four » puis « à 190 °C » : un seul geste, coupé en deux par le site)
    etapes = ailleurs ? t.recette.etapes.map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean) : t.recette.etapes.reduce<string[]>((a, x) => { const d = a[a.length - 1]; if (d && (/[,;]\s*$/.test(d) || (!/[.!?:]\s*$/.test(d) && /^\s*\p{Ll}/u.test(x)))) a[a.length - 1] = `${d.trim()} ${x.trim()}`; else a.push(x); return a }, []).flatMap(pave).map(enEtape)
  }
  if (l) {
    if (ingredients.length < 2) ingredients = ailleurs ? l.ingredients.flatMap((x) => ingredientsEtrangers(x, ici)) : l.ingredients.flatMap(ingredientsDe)
    if (!etapes.length) etapes = ailleurs ? l.etapes.map((x) => majuscule(/[.!…]$/.test(x) ? x : `${x}.`)).filter((x) => x.length > 8) : vraiesEtapes(l.etapes.flatMap(pave).map(enEtape))
  }
  // tout est dans les gestes : « Faire revenir 4 carottes, 1 oignon… »
  if (!ailleurs && ingredients.length < 2 && etapes.length > 1) ingredients = lireParoles(etapes.join(' ')).ingredients
  // (ce qui est dit en anglais ne se lit pas comme du français)
  const paroles = t.paroles && langueLue(t.paroles) === 'fr' ? t.paroles : ''
  if (paroles && (ingredients.length < 2 || !etapes.length)) {
    const dit = lireParoles(paroles)
    if (ingredients.length < 2) ingredients = dit.ingredients
    if (!etapes.length) etapes = dit.etapes
  }
  if (ingredients.length < 2) return null
  // « Thon », dans la légende ; « une boîte de thon », dans la vidéo
  if (paroles && !ailleurs && ingredients.every((i) => !i.qty)) { const dit = lireParoles(paroles).ingredients; ingredients = ingredients.map((i) => { const d = dit.find((x) => x.qty && memeArticle(x.nom, i.nom)); return d ? { ...i, qty: d.qty, unit: d.unit } : i }) }
  if (!etapes.length && l && !ailleurs) etapes = cuisson(l)
  if (!etapes.length || (!t.recette && etapes.length === 1 && /^Fais cuire \d/.test(etapes[0]))) { if (/tiktok|insta|youtu/.test(t.site)) etapes.unshift(VOIR_LA_VIDEO); else return null }
  const infos = `${t.recette?.parts ?? ''}\n${l?.infos.join('\n') ?? ''}\n${l?.tete.join('\n') ?? ''}`
  const totalDit=(t.legende||t.page).match(/(?:temps total|dur[ée]e totale|total time|tempo total|tiempo total)\s*:?\s*(\d+\s*(?:h(?:eures?)?|hours?|min(?:utes?)?)\s*(?:\d+\s*(?:min(?:utes?)?))?)/i)
  const minutesLues=t.recette?.minutes|| (totalDit?duree(totalDit[1]):0)
  const minutes = minutesLues || 15 + etapes.reduce((s, x) => s + duree(x), 0)
  const partsTexte=t.recette?.parts && /^\s*\d+\s*(?:portions?|por[cç][oõ]es|porciones|pessoas|personas|persone|portionen|servings?|people|parts?)?\s*$/i.test(t.recette.parts) ? `${parseInt(t.recette.parts,10)} parts` : infos
  const partsLues=partsDe(partsTexte,0)
  // Dans une liste explicitement découpée (poulet, sauce, accompagnement), le beurre de la sauce
  // et celui des pommes de terre comptent tous les deux. Additionner seulement les mesures compatibles.
  const uniques = t.recette ? ingredients : l?.multiParties ? ingredients.reduce<IngredientEcrit[]>((a, x) => {
    const i = a.findIndex((y) => plat(y.nom) === plat(x.nom) && y.unit === x.unit && !!y.qty === !!x.qty)
    if (i < 0) a.push({ ...x })
    else if (x.qty) a[i].qty = Math.round((a[i].qty + x.qty) * 100) / 100
    return a
  }, []) : ingredients.filter((x, i) => ingredients.findIndex((y) => plat(y.nom) === plat(x.nom) && y.qty === x.qty && y.unit === x.unit) === i)
  const titre = !ailleurs ? null : t.recette?.nom ? platDit(sansCrier(t.recette.nom.replace(/\s+recipe$/i, '')), ici) : nomEtranger(l, t, uniques, ici)
  const nom = titre ? couper(titre.nom) : page && t.titre && nomDePage(t.titre) ? nomDePage(t.titre) : t.recette?.nom ? couper(majuscule(sansCrier(t.recette.nom)).replace(/\s+:\s+(?:la (?:meilleure|vraie|recette)|recette|facile|rapide|une? )\S*.*$/i, '')) : nomDuPlat(l, t, uniques)
  // ce qui n'est pas dans la langue du téléphone : l'iPhone peut le traduire (src/lib/traduction.ts)
  const autre = langueEtrangere(t.recette ? `${t.recette.nom} ${t.recette.ingredients.join(' ')} ${t.recette.etapes.join(' ')}` : `${t.titre} ${texte} ${t.paroles}`), nomBrut = titre ? titre.brut : nom
  return { ...finirRecette(nom, uniques.slice(0, 60), etapes, partsLues||4, minutes), site: t.site,
    ...(!partsLues ? {partsEstimees:true} : {}), ...(!minutesLues || t.recette?.minutesEstimees ? {minutesEstimees:true} : {}),
    ...(autre ? { langue: autre, ...(nomBrut ? { nomBrut } : {}), etapesBrutes: etapes.some((x) => x !== VOIR_LA_VIDEO) } : {}) }
}

// ───── Une envie : un resto, un lieu, un cadeau ─────
const compter = (t: string, r: RegExp) => new Set(t.match(new RegExp(r.source, 'g')) ?? []).size
const RESTO = /\b(?:restos?|restaurants?|restaurantparis|restoparis|brunch\w*|cafes?|coffee\w*|coffeeshop|bistrots?|brasseries?|pizzerias?|creperies?|trattoria|boulangeries?|patisseries?|glaciers?|salon de the|rooftops?|burgers?|sushis?|ramen|tapas|tacos|foodtok|\w*foodguide|\w*foodie|foodporn|parisfood|menus?|carte|chef|plats?|desserts?|cocktails?|bars?|street ?food|food ?truck|manger\w*|diner|dejeuner|halal|formule|table|addition|copieux|gourmand\w*|bouillon|cuisine|degustation|serveurs?)\b/
const LIEU = /\b(?:musees?|parcs?|jardins?|zoos?|aquariums?|expositions?|expos?|retrospective|theatres?|spectacles?|chateaux?|plages?|randonnees?|rando|balades?|visites?|visiter|fermes?|accrobranche|piscines?|patinoires?|bowlings?|escape game|festivals?|marches? de noel|marchedenoel|village de noel|cinemas?|entree gratuite|minigolf|mini golf|activites?|activite\w*|sorties?|sortie\w*|maneges?|trampolines?|laser game|karting|attractions?|hotels?|spa|hammam|week-?end\w*|sejour|vacances|voyage|roadtrip|cascades?|lacs?|foret|grotte|village|poney|jeux pour enfants|enfants? pourront|parcours|immersi\w*|gite|camping|vue|decouvrir|animaux|grande roue|luge)\b/
const CADEAU = /\b(?:produits?|achete\w*|achat\w*|makeup|maquillage|beauty\w*|skincare|haul|unboxing|ootd|outfit|code promo|lien en bio|amazon\w*|amazonfinds|shein|vinted|temu|sephora|primark|action|zara|taille s|taille m|teinte|coloris|livraison|commande\w*|panier|en stock|rapport qualite prix|je vous recommande ce|je teste|idee cadeau|ideecadeau|gadget\w*|must have|musthave|wishlist|parfum\w*|bijou\w*|jouets?)\b/
/** Ce qui s'achète et se porte, s'offre, se branche : le nom d'un cadeau commence par là. */
const OBJET = /(?<![\p{L}])(poudre|fond de teint|blush|mascara|rouge à lèvres|gloss|palette|sérum|crème(?: hydratante| solaire| visage)?|parfum|shampoing|masque|brume|legging|jean|robe|veste|manteau|doudoune|pull|sweat|t-shirt|chemise|jupe|pantalon|ensemble|pyjama|sac(?: à main| à dos)?|baskets|chaussures|bottes|bottines|sandales|chaussons|montre|collier|bracelet|bague|boucles d'oreilles|bijou|lunettes|casquette|bonnet|écharpe|casque|écouteurs|enceinte|aspirateur|airfryer|air fryer|friteuse|robot|machine à café|cafetière|lampe|veilleuse|bougie|diffuseur|plaid|coussin|couette|tapis|miroir|étagère|jouet|peluche|poupée|poussette|trottinette|vélo|draisienne|lego|puzzle|jeu de société|jeu|livre|roman|coffret|trousse|gourde|mug|tasse|valise|appareil photo|tablette|console|manette|clavier|vernis|lisseur|sèche-cheveux|brosse|boîte|kit|calendrier de l'avent)(?:s|x)?(?![\p{L}])/iu
const GENERAL = /^(?:fyp\S*|pourtoi\S*|foryou\S*|foru|viral\S*|explore\S*|tiktok\S*|tendance\S*|trend\S*|haul|ootd|outfit\S*|makeup\S*|maquillage|beauty\S*|beaute\S*|skincare\S*|mode|fashion\S*|shopping|unboxing|test|avis|bonplan\S*|promo\S*|cadeau\S*|ideecadeau\S*|noel\S*|christmas\S*|france|paris|video\S*|capcut|ugc\S*|new|nouveau\S*|pub|collab\S*|lifestyle|sport\S*|fitness|gym\S*|maman|bebe|enfant\S*|maison|deco\S*|cuisine|hacks?|hiver|ete|automne|printemps|amazonfinds)$/
const sansEspaces = (x: string) => plat(x).replace(/[^a-z0-9]/g, '')
/** « #poudrehudabeauty », marque et objet dits à des moments différents : on recoupe le mot-dièse avec
 * les mots effectivement lus/entendus, sans déduire une marque inconnue du seul hashtag. */
function objetCroise(t: TexteLien): string {
  const sources = [t.titre, sansHashtags(t.legende), t.paroles, ...(t.surPhotos ?? [])].join('\n')
  const dieses = [...new Set([...t.legende.matchAll(/#([\p{L}\d_]+)/gu)].map((m) => sansEspaces(m[1])))].filter(Boolean)
  const objets = [...new Set([...sources.matchAll(new RegExp(OBJET.source, 'giu'))].map((m) => m[0].toLowerCase()))]
  if (!dieses.length || !objets.length) return ''
  // Retrouver la graphie réelle de la marque, par exemple « Huda Beauty » ou « La Roche-Posay ».
  const marques = new Map<string, string>()
  for (const nom of sources.matchAll(/(?<![\p{L}\d])(?=(\p{Lu}[\p{L}\d'’&.-]*(?:[ \t]+[\p{L}\d'’&.-]+){0,3}))/gu)) {
    const mots = nom[1].split(/\s+/)
    for (let k = 1; k <= mots.length; k++) {
      const m = mots.slice(0, k).join(' ').replace(/[.]+$/, ''), cle = sansEspaces(m)
      if (cle.length >= 3 && cle.length <= 35 && !GENERAL.test(plat(m)) && !OBJET.test(m)) marques.set(cle, m)
    }
  }
  const trouves = new Map<string, string>()
  for (const objet of objets) {
    // Une poudre de cacao, une crème de dessert : les mots de cuisine ne suffisent pas à nommer une envie.
    if (/^(?:poudre|creme)$/.test(plat(objet)) && /\b(?:cuire|farine|oeufs?|cacao|amandes?|chocolat|gateau|recette|ingredients?)\b/.test(plat(sources)) && !/\b(?:beauty|maquillage|makeup|skincare|visage|peau|poudrer|packaging)\b/.test(plat(sources))) continue
    const cle = sansEspaces(objet)
    for (const h of dieses) {
      // Deux indices concordants sont nécessaires. Pour un hashtag générique « #poudrevisage », aucun
      // nom de marque prononcé ne correspond, donc on ne fabrique pas un titre.
      const suite = h.startsWith(cle) ? h.slice(cle.length) : h.endsWith(cle) ? h.slice(0, -cle.length) : ''
      const marque = marques.get(suite)
      if (marque) trouves.set(cle + suite, majuscule(objet + ' ' + marque).slice(0, 60))
    }
  }
  return trouves.size === 1 ? [...trouves.values()][0] : ''
}
/** « Je teste la poudre @Huda Beauty » → « Poudre Huda Beauty » ; « #calzedonia #legging » → « Legging Calzedonia ». */
function objetDe(t: TexteLien): string {
  const l = t.legende.replace(/’/g, "'"), sans = accentsDesLieux(l), dieses = [...l.matchAll(/#([\p{L}\d_]+)/gu)].map((m) => m[1])
  const ecrit = sans.replace(/#\S+/g, ' ').match(OBJET), m = ecrit ?? dieses.map((h) => h.match(new RegExp(`^${OBJET.source}$`, 'iu'))).find(Boolean) ?? t.paroles.match(OBJET)
  // la marque : celle qu'on cite avec @, sinon le premier mot-dièse qui n'est pas un mot de tout le monde
  const marque = l.match(/@\s?(\p{Lu}[\p{L}\d&'.]*(?:\s\p{Lu}[\p{L}\d&']*){0,2})/u)?.[1] ?? l.match(/@([\w.]{3,30})/)?.[1]?.replace(/[._]?(?:officiel|official|france|fr|paris)$/i, '').replace(/[._]/g, ' ')
    ?? dieses.find((h) => !GENERAL.test(plat(h)) && !OBJET.test(h) && h.length > 2)
  if (m) {
    const apres = !ecrit ? undefined : sans.replace(/#\S+/g, ' ').slice((m.index ?? 0) + m[0].length).match(/^\s(\p{Lu}[\p{L}\d'&-]*(?:\s(?:\p{Lu}|\d)[\p{L}\d'&-]*){0,3})/u)?.[1]
    return majuscule(`${m[0].toLowerCase()} ${apres ?? (marque ? majuscule(marque) : '')}`.trim()).slice(0, 60)
  }
  return marque ? majuscule(marque).slice(0, 60) : ''
}
/** « 29,99 € », écrit ou dit, juste après l'objet ; plusieurs prix : on ne choisit pas. */
const prixDans = (t: string) => { const l = [...new Set([...t.replace(/€\s?(\d+(?:[.,]\d{2})?)/g, '$1 €').matchAll(/(\d{1,4}(?:[.,]\d{2})?)\s?(?:€|euros?\b)(?!\s?(?:de r[ée]duc|offert|par mois))/gi)].map((m) => m[1].replace('.', ',')))]; return l.length === 1 ? `${l[0]} €` : '' }

const TYPE_DE_SORTIE: [RegExp, string][] = [[/march[ée]s? de no[ëe]l/i, 'Marché de Noël'], [/village de no[ëe]l/i, 'Village de Noël'], [/f[êe]te foraine/i, 'Fête foraine'], [/patinoire/i, 'Patinoire']]
/** Le nom d'un site, sans sa réclame : « Bouillon Pigalle, les grands classiques… » → « Bouillon Pigalle ». */
/** Une page qui ne montre pas ce qu'on cherchait : l'article retiré renvoie au catalogue, le réseau social à sa connexion. */
export const PORTE_FERMEE = /^(?:tous nos produits|nos produits|accueil|boutique|catalogue|page (?:introuvable|non trouv[ée]e|not found)|erreur|error|404|oups|connexion|se connecter|inscription|log ?in|sign (?:in|up)|access denied|acc[èe]s refus[ée]|just a moment|un instant|robot|captcha|v[ée]rification|are you (?:a )?(?:human|robot)|attention required)(?![\p{L}])/iu
const nomDuTitre = (t: string) => PORTE_FERMEE.test(t.trim()) ? '' : majuscule(accentsDesLieux(sansEmojis(t)).split(/\s*[|·–—:]\s*|\s-\s|,\s/)[0].trim()).slice(0, 60)
const villeDe = (a: string) => a.replace(/,?\s*(?:Île-de-France|France)\b/gi, '').replace(/^[\s,]+|[\s,]+$/g, '')

/** Un article de blog se dit parfois « produit » pour montrer ses étoiles : sans prix, dans un blog ou sur une recette, rien n'est à vendre. */
// Les pages déjà en cache peuvent avoir un produit sans offre structurée : ne retenir qu'un prix actuel explicite et unique.
const prixProduit = (t: TexteLien): string => {
  if (t.produit?.prix) return t.produit.prix
  if (!t.produit?.nom || /[?&](?:[^&=]*_)?(?:style|sku|variant|variantid|variation|mpn|color|colour|colorway|colourway|coloris)=/i.test(t.lien)) return ''
  const prix = [...new Set([...t.page.matchAll(/\b(?:prix actuel|prix de vente)\s*:?\s*(\d{1,5}(?:[.,]\d{2})?)\s*€/gi)].map(m => m[1].replace('.', ',')))]
  return prix.length === 1 ? `${prix[0]} €` : ''
}
const aVendre = (t: TexteLien) => !!t.produit?.nom && (!!t.produit.prix || !/\/blog\/|recettes?|recipes?/i.test(t.lien))
// le titre d'un diaporama photo TikTok (« 5 restos à tester à Paris ») dit souvent tout, quand la légende n'a que des mots-dièse
const TITRE_RESTO = /\b(?:restos?|restaurants?|brunchs?|bruncher|cafes|coffee ?shops?|bistrots?|brasseries?|pizzerias?|creperies?|rooftops?|ou (?:manger|diner|dejeuner|bruncher))\b/
const TITRE_LIEU = /\b(?:sorties?|musees?|parcs?|expos?|expositions?|activites?|balades?|randonnees?|visiter|que faire|plages?|marches? de noel|spectacles?|escape games?|parcs? d'attractions?)\b/
/** L'envie d'un lien : un resto, un lieu à faire ou un cadeau ; `recette` : c'est une recette, l'appli propose de l'ajouter aux recettes. */
export function envieDuLien(t: TexteLien): EnvieLue & { recette?: boolean } {
  const vide: EnvieLue = { genre: 'rien', titre: '', adresse: '', prix: '', image: t.image, lien: t.lien, site: t.site }
  // (la description d'une vidéo YouTube finit en liens et en listes : son début et ses mots-dièse suffisent)
  const reseau = /tiktok|insta|youtu/.test(t.site), debut = /youtu/.test(t.site) ? `${t.legende.split('\n').slice(0, 4).join(' ')} ${(t.legende.match(/#\S+/g) ?? []).join(' ')}` : t.legende
  const p = plat(`${t.titre} ${debut}`), dit = plat(t.paroles)
  if (t.catalogue) return vide
  if (t.guide) return { ...vide, genre:'lieu', titre:couper(t.titre), adresse:villeDans(t.titre) }
  if (t.evenement && !t.recette && !t.produit) return { ...vide, genre:/Food|Restaurant/.test(t.evenement.genre)?'resto':'lieu', titre:couper(t.evenement.nom || t.titre), adresse:t.evenement.lieu }
  if (videoMenu(t)) return vide
  if (!reseau && !t.endroit && !t.produit && !t.recette && (t.menu?.length || annonceRepas(t.titre) && /menu[s]? (?:de la )?semaine|weekly meal plan|men[uú] (?:semanal|de la semana)/i.test(t.titre))) return vide
  if (t.recette && t.recette.ingredients.length > 1) return { ...vide, recette: true }
  if (t.produit && aVendre(t) && !t.endroit) return { ...vide, genre: 'cadeau', titre: t.produit.nom.slice(0, 60), prix: prixProduit(t) }
  const vrai = t.lieu && /\d/.test(t.lieu.adresse) && !/^\d{5}\s[\p{L} '-]+(?:,|$)/u.test(t.lieu.adresse) ? { titre: accentsDesLieux(t.lieu.nom).replace(/(?<=\s)(?:De|Des|Du|La|Les|Et|Aux?)(?=\s)/g, (m) => m.toLowerCase()).replace(/\s(?:Paris|Lyon|France)$/, ''), adresse: villeDe(t.lieu.adresse) } : null
  let l: (Endroit | { titre: string; adresse: string })[] = reseau ? endroitsDans(t.legende) : endroitsDans(t.adresse).filter((e) => /\d/.test(e.adresse)).slice(0, 1)
  if (!reseau && l.length === 1 && /^(?:acc[eè]s|contact|adresse|horaires?|tarifs?|renseignements?|information(?:s pratiques)?)$/i.test(l[0].titre)) {
    const titre = nomDuTitre(t.titre)
    if (titre) l = [{ ...l[0], titre }]
  }
  // « le panozzo chez @amoremio » : à manger, chez quelqu'un
  const chezQui = reseau && /chez\s@/i.test(t.legende) && /\b(?:pizzas?|sandwich\w*|pates|pasta|burgers?|smash|glaces?|cookies?|croissants?|gaufres?|crepes?|kebabs?|ramen|matcha|italian ?food|patisserie|tiramisu|poke|bagels?)\b/.test(p) ? 1.5 : 0
  // les noms écrits sur les photos, quand la légende n'en dit rien
  const surPhotos: EndroitPhoto[] = l.length < 2 && t.surPhotos?.length ? endroitsDesPhotos(t.surPhotos, `${t.titre}\n${t.legende}`) : []
  // (un guide d'Amsterdam tagué « Amsterdam City Center » : la liste des photos en dit plus)
  if (surPhotos.length > (l.length || vrai ? 2 : 0)) return { ...vide, genre: surPhotos[0].genre, titre: surPhotos[0].titre, adresse: surPhotos[0].adresse, ...(surPhotos.length > 1 ? { liste: surPhotos.map(({ genre, titre, adresse }) => ({ genre, titre: titre.slice(0, 60), adresse: adresse.slice(0, 160) })) } : {}) }
  const n = { resto: chezQui + compter(p, RESTO) * 1.5 + compter(dit, RESTO) * 0.5, lieu: compter(p, LIEU) * 1.5 + compter(dit, LIEU) * 0.5, cadeau: compter(p, CADEAU) * 1.5 + compter(dit, CADEAU) * 0.5 + (OBJET.test(p) ? 1 : 0) - (l.length || vrai ? 4 : 0) }
  const l0 = l.length || vrai || t.endroit
  if (!reseau && !t.endroit && (/ingr[ée]dients/i.test(t.page) && recetteDuLien(t) || /recettes?\b|recipes?\b/i.test(t.lien))) return { ...vide, recette: true }
  const phrase = sansEmojis(sansHashtags(t.legende)).split(/\n|(?<=[!?.])\s/)[0].replace(/[\s!.:↓👇]+$/u, '').trim(), annoncee = /^(?:les?|mes|nos|top|\d+|o[ùu])\s/i.test(phrase) && phrase.length < 61 ? phrase : ''
  const annonce = reseau && !/youtu/.test(t.site) ? couper(majuscule((/tiktok/.test(t.site) && sansEmojis(sansHashtags(t.titre))) || annoncee)) : '', dans = plat(annonce)
  if (!l0 && reseau) {
    if (parleDeCuisine(t) && (recetteDuLien(t) || /\b(?:recettes?|recipes?)\b/.test(p))) return { ...vide, recette: true }
    // Le mot-dièse et la transcription se confirment : même sans prix ou légende rédigée, c'est bien le produit.
    const croise = !/youtu/.test(t.site) && !parleDeCuisine(t) ? objetCroise(t) : ''
    if (croise) return { ...vide, genre: 'cadeau', titre: croise, prix: prixDans(t.legende) || prixDans(t.paroles) }
    const achat = compter(p, CADEAU) > 0 || /idees? cadeaux?/.test(dans) || OBJET.test(sansHashtags(t.legende)) || !!prixDans(t.legende)
    if (/idees? cadeaux?/.test(dans) || achat && !/youtu/.test(t.site) && n.cadeau > Math.max(n.resto, n.lieu) || (n.cadeau >= 1.5 && n.cadeau > Math.max(n.resto, n.lieu) - 1.5 && OBJET.test(/youtu/.test(t.site) ? t.titre : t.legende))) {
      // « 5 idées cadeaux pour enfant » : une liste, pas un objet
      const idees = accentsDesLieux(sansEmojis(sansHashtags(`${annonce}\n${t.legende}`.trim()))).match(/^\W*(\d{1,2} (?:id[ée]es?|cadeaux|produits?|jouets?|trouvailles?|indispensables?|livres?)[^.!?\n]{0,60})/i)?.[1]
      if (idees) return { ...vide, genre: 'cadeau', titre: couper(majuscule(idees.replace(/\s(?:[àa] moins de|chez|pour moins).*$/i, '').trim())) }
      const titre = objetDe(t)
      if (titre) return { ...vide, genre: 'cadeau', titre, prix: prixDans(t.legende) || prixDans(t.paroles) }
    }
  }
  // la page d'accueil d'un restaurant (« chezjanou.com ») : son nom, et une page qui parle de carte, de cuisine, de terrasse
  const accueil = !reseau && !l0 && /^https?:\/\/[^/]+\/?(?:fr\/?)?(?:[?#].*)?$/.test(t.lien) && compter(plat(t.page.slice(0, 1200)), RESTO) > 1 ? nomDuTitre(t.titre) : ''
  if (accueil && n.lieu < 3) return { ...vide, genre: 'resto', titre: accueil, adresse: villeDans(t.page.slice(0, 600)) }
  // « 5 restos à tester à Paris » : ni nom ni adresse, mais on sait où ça se range
  if (!l0 && annonce && (TITRE_RESTO.test(dans) || TITRE_LIEU.test(dans)) && !nomParDiese(t.legende) && !nomDit(t.legende)) return { ...vide, genre: TITRE_RESTO.test(dans) ? 'resto' : 'lieu', titre: annonce, adresse: villeDans(`${annonce} ${sansHashtags(t.legende)}`) }
  const lieuCulturel = !reseau && /\b(?:philharmonie|auditorium|conservatoire|planetarium)\b/i.test(plat(t.titre))
  const genre: 'resto' | 'lieu' = t.endroit?.genre ?? (lieuCulturel || n.lieu > n.resto ? 'lieu' : 'resto')
  if (!l0 && Math.max(n.resto, n.lieu) < 1.5) return vide
  if (t.endroit) return { ...vide, genre, titre: accentsDesLieux(t.endroit.nom).slice(0, 60), adresse: t.endroit.adresse }
  if (l.length === 1 && vrai && (!l[0].titre || plat(vrai.titre).startsWith(plat(l[0].titre)))) l = [{ titre: vrai.titre, adresse: l[0].adresse && /\d/.test(l[0].adresse) ? l[0].adresse : vrai.adresse }]
  if (!l.length && vrai) l = [vrai]
  const ville = villeDans(`${t.lieu?.nom ?? ''} ${t.legende.replace(/#\S+/g, ' ')} ${t.titre}`) || (t.lieu ? villeDans(t.lieu.adresse) || villeDe(t.lieu.nom) : '') || (/#\S*paris/i.test(t.legende) ? 'Paris' : '')
  // sans adresse : le nom quand il est dit, et la ville
  if (!l.length) { const titre = (reseau ? (/youtu/.test(t.site) ? '' : nomCroise(t.legende, t.auteur)) : nomDuTitre(t.titre)) || nomParDiese(t.legende) || nomDit(t.legende) || nomDit(t.paroles) || compteCite(t.legende) || [...sansCredits(t.legende).matchAll(/@([A-Za-z][\w.]{3,30})(?=\s|$|[!,.])/g)].map((m) => nomDuPseudo(m[1], t.legende)).pop() || ''; if (!titre) return vide; l = [{ titre, adresse: ville }] }
  const auteur = sansEmojis(t.auteur)
  // un seul endroit : on croise les indices de toute la légende
  if (reseau && !/youtu/.test(t.site) && l.length === 1 && !('sur' in l[0] && l[0].sur && !/^(?:Resto|Sortie) à/.test(l[0].titre) && l[0].titre)) { const n = nomCroise(t.legende, t.auteur, l[0].titre); if (n && n !== l[0].titre && !plat(annonce).startsWith(plat(n))) l = [{ ...l[0], titre: n }] }
  const liste = l.map((e, k) => {
    let titre = e.titre || (l.length === 1 ? nomParDiese(t.legende) || (vrai?.titre ?? '') || compteNomme(t.legende) || nomDit(t.paroles) || compteCite(t.legende) : '') || (reseau ? (l.length === 1 ? annonce : '') : k ? '' : nomDuTitre(t.titre))
    // le compte d'un restaurant parle de lui
    if (!titre && /restaurant|resto|caf[ée]|brunch|pizz|burger|bistro|mus[ée]e|parc|h[ôo]tel/i.test(auteur) && !GUIDE.test(auteur)) titre = auteur
    const sortie = genre === 'lieu' && l.length === 1 ? TYPE_DE_SORTIE.find(([r]) => r.test(t.legende.slice(0, 160)))?.[1] : undefined
    return { genre, titre: (sortie && !plat(titre).includes(plat(sortie)) ? `${sortie}${titre ? `, ${titre.split(', ').pop()}` : ''}` : titre || (k ? '' : genre === 'resto' ? 'Resto à tester' : 'Sortie à faire')).slice(0, 60), adresse: (e.adresse || ville).slice(0, 160) }
  }).filter((e) => e.titre)
  return { ...vide, genre, titre: liste[0].titre, adresse: liste[0].adresse, ...(liste.length > 1 ? { liste: liste.slice(0, 8) } : {}) }
}

// ───── Les courses et les cadeaux (« Depuis un lien ») ─────
const UNITE_ECRITE: Record<string, string> = { cas: 'c. à soupe', cac: 'c. à café', pce: '',boite:'boîte',sachet:'sachet',paquet:'paquet',barquette:'barquette',bouteille:'bouteille',pincee:'pincée' }
/** Ce qu'on montre d'une vidéo ou d'une page qu'on n'a pas su ranger : son titre, sans mots-dièse. */
function titreVu(t: TexteLien): string {
  const x = sansEmojis(sansHashtags(t.titre || t.legende)).replace(/^[\s.,;:!#-]+/, ''), nom = nomDuTitre(x)
  return nom && /tiktok|insta|youtu/.test(t.site) ? majuscule(couper(x.split('\n')[0])) : nom
}
/** Une liste de repas dans une autre langue : la sienne, et son titre s'il reste à traduire. */
const enAutreLangue = (t: TexteLien) => { const l = langueEtrangere(`${t.titre} ${t.legende}`), brut = l && enTete(t); return l ? { langue: l, ...(brut && titreDeListe(t) !== brut ? {} : brut ? { titreBrut: brut } : {}) } : {} }
/** « IDÉES DE RECETTES POUR LA SEMAINE » : ce que la vidéo dit d'elle-même, avant ses plats. */
const enTete = (t: TexteLien) => { const l = lignesDeLegende(t.titre || t.legende).texte.split('\n').map((x) => x.trim()).find((x) => /\p{L}{3}/u.test(x) && !/^-/.test(x)) ?? ''; return couper(majuscule(sansCrier(accentsDesLieux(sansEmojis(sansHashtags(l))))).replace(/[\s:.!…]+$/, '').replace(/\bla semaines\b/i, 'la semaine')) }
const titreDeListe = (t: TexteLien) => t.menu?.length && /menu[s]? (?:de la )?semaine/i.test(t.titre) ? 'Menu de la semaine' : titrePour(enTete(t), langueLue(`${t.titre} ${t.legende}`)) || enTete(t) || sansEmojis(t.auteur)
/** Ni ingrédients ni produit (Elisa, 27 déc. : une vidéo de resto partagée finissait en « Aucun ingrédient ni produit ») :
 *  un concert avec sa date va dans l'agenda, un resto ou une sortie dans les envies. */
function versDuLien(t: TexteLien, e: EnvieLue, maintenant: Date): VersLien | undefined {
  if (e.recette) return 'recette'
  const evt = e.genre === 'resto' && !t.evenement ? null : evenementDuLien(t, maintenant)
  if (evt?.date && evt.genre !== 'rien' && (evt.date_fin || evt.date) >= jourIso(maintenant)) return 'evenement'
  return e.genre === 'resto' || e.genre === 'lieu' ? e.genre : undefined
}
const jourIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** « Patate douce rôtie » : au magasin, c'est une patate douce. */
const aAcheter = (nom: string) => { const x = nom.replace(/\s(?:rôti|grillé|sauté|cuit|poêlé|frit|écrasé|fondu)e?s?$/i, ''); return x !== nom && fiche(x)?.rayon === 'fruits' ? x : nom }
/** Les ingrédients pour la liste, ou le cadeau pour la wishlist. */
export function lectureDuLien(t: TexteLien, prefere: PourLien, maintenant = new Date()): LectureLien {
  const base = { site: t.site, lien: t.lien, image: t.image, via: 'page' as const, articles: [], cadeaux: [] }
  if(t.catalogue) return { ...base, pour:'rien', titre:titreVu(t) }
  if(t.guide) return { ...base, pour:'rien', titre:couper(t.titre), vers:'lieu' }
  const r = t.produit && !t.recette && prefere === 'wishlist' ? null : recetteDuLien(t)
  const plats = prefere === 'courses' ? platsDuLien(t) : []
  if (plats.length) return { ...base, pour: 'rien', titre: titreDeListe(t), vers: 'plats', plats, ...enAutreLangue(t) }
  // Aucun nom déchiffré : laisser l’utilisateur choisir, plutôt que ranger son supermarché dans les restaurants
  // ou transformer le diaporama en une seule recette inventée.
  if (diapoRepas(t) || videoMenu(t)) return { ...base, pour: 'rien', titre: titreDeListe(t), repasIllisibles: true, ...enAutreLangue(t) }
  const recette = r && parleDeCuisine(t)
  if (recette && !(prefere === 'wishlist' && t.produit)) return { ...base, pour: 'courses', titre: r.nom, nbEtapes: r.etapes.filter((e) => e !== VOIR_LA_VIDEO).length, articles: r.ingredients.filter((i) => !/^eau\b/i.test(i.nom)).map((i) => ({ nom: aAcheter(i.nom), qte: i.qty ? `${String(i.qty).replace('.', ',')} ${UNITE_ECRITE[i.unit] ?? i.unit}`.trim() : '', ...(i.brut ? { brut: i.brut } : {}) })), ...(r.langue ? { langue: r.langue, ...(r.nomBrut ? { titreBrut: r.nomBrut } : {}) } : {}) }
  if (t.produit && aVendre(t)) return { ...base, pour: 'wishlist', titre: t.produit.nom, cadeaux: [{ nom: t.produit.nom, prix: prixProduit(t) }] }
  const e = envieDuLien(t)
  // un spa, un resto, dans une liste de cadeaux : son nom
  if (prefere === 'wishlist' && e.titre) return { ...base, pour: 'wishlist', titre: e.titre, cadeaux: [{ nom: e.titre, prix: e.prix }] }
  if (e.genre === 'cadeau') return { ...base, pour: 'wishlist', titre: e.titre, cadeaux: [{ nom: e.titre, prix: e.prix }] }
  if (prefere === 'wishlist' && t.titre && !/tiktok|insta|youtu/.test(t.site)) { const nom = nomDuTitre(t.titre); if (nom) return { ...base, pour: 'wishlist', titre: nom, cadeaux: [{ nom, prix: prixDans(t.legende) }] } }
  return { ...base, pour: 'rien', titre: e.titre || titreVu(t) || sansEmojis(t.auteur), vers: versDuLien(t, e, maintenant) }
}

// ───── Un événement ─────
const jourHeure = (s: string) => ({ date: /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '', heure: /T\d{2}:\d{2}/.test(s) && !/T00:00/.test(s) ? s.slice(11, 16) : '' })
const GENRE_SITE: [RegExp, EvenementLu['genre']][] = [[/Food|Restaurant/, 'repas'], [/Lodging/, 'vacances'], [/Education|Course|Sports?ActivityLocation/, 'activite'], [/Social|Business|Sale/, 'evenement']]
const jours = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86400000
/** L'événement d'un lien : ce que le site range, sinon ce que dit la légende ; une expo ouverte des semaines n'a que sa fin. */
export function evenementDuLien(t: TexteLien, maintenant = new Date()): EvenementLu {
  const base = { image: t.image, lien: t.lien, site: t.site }
  if(t.catalogue || t.guide) return { ...base, genre:'rien', titre:'', date:'', heure:'', date_fin:'', heure_fin:'', lieu:'', note:'' }
  if (t.evenement?.debut) {
    const d = jourHeure(t.evenement.debut), f = jourHeure(t.evenement.fin), nom = couper(sansEmojis(sansHashtags(t.evenement.nom))), long = d.date && f.date && jours(d.date, f.date) > 14
    return { ...base, genre: GENRE_SITE.find(([r]) => r.test(t.evenement!.genre))?.[1] ?? 'sortie', titre: nom, date: long ? '' : d.date, heure: long ? '' : d.heure, date_fin: f.date && f.date !== d.date ? f.date : '', heure_fin: long ? '' : f.heure, lieu: t.evenement.lieu, note: '' }
  }
  const lignes = sansHashtags(`${t.titre}\n${t.legende || t.page}`).replace(/[\p{Extended_Pictographic}](?<![\d©®™])\uFE0F?/gu, '\n').replace(/\s{3,}/g, '\n'), e = lireEvenement(lignes, maintenant)
  // « jusqu'au 27 décembre », « du 16 décembre au 3 janvier » : on choisit son jour, la fiche dit la fin
  const m = plat(lignes).match(/jusqu'au ((?:\w+ )?\d{1,2}(?:er)? \w+(?: 20\d\d)?)/), fin = m ? lireEvenement(`Sortie le ${m[1]}`, maintenant).date : ''
  // « jeux d'eau : du 2 juillet au 31 août » : un horaire du parc, pas une sortie de passage
  const horaire = /(?:horaires?|jeux d'eau|saison|fermeture|ferme)\s*:?[^.!?]{0,24}(?:du|de) \d{1,2} \w+ au \d/.test(plat(lignes)) && !/expo|marche|festival|immersi|ephemere|spectacle|patinoire|foraine/.test(plat(lignes))
  if (horaire) Object.assign(e, { date: '', date_fin: '', heure: '', heure_fin: '' })
  else if (fin && (!e.date || e.date >= fin || jours(e.date, fin) > 14)) Object.assign(e, { date: '', heure: '', heure_fin: '', date_fin: fin })
  else if (e.date && e.date_fin && jours(e.date, e.date_fin) > 14) Object.assign(e, { date: '', heure: '', heure_fin: '' })
  // sans jour, une heure n'est que celle de l'ouverture
  if (!e.date) Object.assign(e, { heure: '', heure_fin: '' })
  const v = envieDuLien({ ...t, recette: null, produit: null }), ou = v.genre === 'resto' || v.genre === 'lieu'
  if (!e.date && !e.date_fin && !ou) return { ...e, ...base, genre: 'rien', titre: '' }
  const lieu = ou && v.titre && !/^(?:Resto à tester|Sortie à faire)$/.test(v.titre) ? [v.titre.replace(/^(?:Marché|Village) de Noël, /, ''), v.adresse].filter(Boolean).join(', ') : v.adresse || e.lieu
  // « à Saint-Prouant en Vendée », « à la Salle Pleyel »
  const la = [...accentsDesLieux(sansHashtags(t.legende)).matchAll(/\s(?:à|À)\s(?:la\s|l['’])?(\p{Lu}[\p{L}'’-]*\p{Ll}(?:\s\p{Lu}[\p{L}'’-]+)*)/gu)][0]?.[1] ?? ''
  const scene = /tiktok|insta|youtu/.test(t.site) ? null : surScene(t.titre)
  if (scene && e.date) return { ...e, ...base, genre: 'sortie', titre: scene.titre, lieu: scene.lieu || e.lieu }
  return { ...e, ...base, genre: e.genre === 'rien' || e.genre === 'evenement' ? (v.genre === 'resto' ? 'repas' : 'sortie') : e.genre, titre: titreDeSortie(t, v.titre) || e.titre, lieu: lieu || e.lieu || la }
}
/** Le titre d'une billetterie : « Carpenter Brut en concert à Paris Zénith le 13 mars 2027 » → « Concert de Carpenter Brut », « Zénith, Paris ». */
function surScene(titre: string): { titre: string; lieu: string } | null {
  const m = sansEmojis(titre).replace(/’/g, "'").match(/^(.{2,40}?)\s+en\s+(concert|spectacle)\b(?:\s+(?:à|au|aux)\s+(?:la\s|le\s|l')?(.+?))?(?:\s+(?:(?:le|les|du|en|dès)\s+)?\d.*|\s+[-|–:].*)?$/iu)
  if (!m) return null
  const qui = m[1].trim(), ou = (m[3] ?? '').replace(/,.*$|\s+(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)$/i, '').trim(), ville = villeDans(ou), salle = ville ? ou.replace(new RegExp(`(?:^|\\s(?:de\\s|à\\s)?)${ville}(?=\\s|$)`, 'i'), ' ').replace(/^[\s,]+|[\s,]+$/g, '').replace(/\s+/g, ' ') : ou
  const de = m[2].toLowerCase() === 'spectacle' ? 'Spectacle' : 'Concert'
  // (« Concert des Lucioles », « Spectacle du Roi des neiges »)
  const deQui = /^les\s/i.test(qui) ? `des ${qui.slice(4)}` : /^le\s/i.test(qui) ? `du ${qui.slice(3)}` : `${/^[aeiouyhéèêâ]/i.test(qui) ? 'd’' : 'de '}${qui}`
  return { titre: `${de} ${deQui}`.slice(0, 60), lieu: [salle, ville].filter(Boolean).join(', ') }
}
/** « Expo Madeleine de Sinéty », « Marché de Noël, La Villette », sinon le nom de l'endroit. */
function titreDeSortie(t: TexteLien, endroit: string): string {
  const x = accentsDesLieux(t.legende.replace(/’/g, "'").replace(/#\S+/g, ' '))
  // « Nouvelle date le 9 avril, ouverture de la billetterie » : c'est l'artiste qui poste, ou celui qu'on cite d'abord
  if (/billetterie|tourn[ée]e|world tour|nouvelle date|en concert|prochain concert|complet !/i.test(x) && !/festival|salon\b/i.test(x)) {
    const cite = t.legende.match(/^.{0,40}?@([\p{L}\d_.]{3,30})/u)?.[1], qui = cite ? majuscule(nomDuCompte(cite).toLowerCase()) : sansEmojis(t.auteur)
    if (qui && qui.length < 34) return `Concert ${/^[aeiouyhéèê]/i.test(qui) ? 'd’' : 'de '}${qui}`
  }
  // « Madeleine de Sinéty. Un nom qui ne vous dit peut-être rien… sa première grande rétrospective »
  const un = sansEmojis(x.split(/[.!?\n]/)[0]).trim()
  if (/r[ée]trospective|exposition|\bexpo\b/i.test(x) && /^\p{Lu}/u.test(un) && un.length > 3 && un.length < 34 && !/\b(?:expos?|exposition|nouvelle?|la|une|plus|cette|voici)\b/i.test(un)) return `Expo ${un}`
  const dit = x.match(/([Ee]xposition|EXPOSITION|[Ee]xpo|EXPO|[Cc]oncert|[Ss]pectacle|[Ff]estival|[Cc]om[ée]die musicale)\s(?:immersive\s|gratuite\s|exceptionnelle\s|événement\s)?(?:de\s|d'|:\s?|«\s?|"\s?|sur\s)?((?:(?:Le|La|Les|L')\s?)?\p{Lu}[\p{L}\d'&-]*(?:\s(?:(?:de|du|des|la|le|les|et|à|en|d')\s?)?\p{Lu}[\p{L}\d'&-]*){0,4}(?:\s(?:de l'|de la |du |des |d')\p{Ll}+)?)/u)
  if (dit) return `${majuscule(dit[1].toLowerCase()).replace('Exposition', 'Expo')} ${dit[2]}`.slice(0, 50)
  return endroit && !/^(?:Resto à tester|Sortie à faire)$/.test(endroit) ? endroit.slice(0, 50) : ''
}

// ───── Ce que l'appli demande ─────
const VIDE: TexteLien = { site: '', lien: '', titre: '', auteur: '', image: null, legende: '', paroles: '', lieu: null, page: '', adresse: '', recette: null, produit: null, endroit: null, evenement: null }
export const envieDe = (l: LienLu) => ('carte' in l ? l.carte : envieDuLien(l))
/** Erreur « pas-assez » : la recette n'est ni écrite, ni dite. `texte` : ce qu'on a collé en plus. */
export function recetteDe(l: LienLu, texte = ''): RecetteEcrite {
  const t = 'carte' in l ? VIDE : l, r = recetteDuLien(texte ? { ...t, legende: `${t.legende}\n${texte}`.trim() } : t)
  if (!r) throw new Error('pas-assez')
  return r
}
export function lectureDe(l: LienLu, pour: PourLien): LectureLien {
  if (!('carte' in l)) return lectureDuLien(l, pour)
  const { titre, image, lien, site } = l.carte, voulu = pour === 'wishlist' && !!titre
  return { pour: voulu ? 'wishlist' : 'rien', titre, site, lien, image, articles: [], cadeaux: voulu ? [{ nom: titre, prix: '' }] : [], via: 'page', ...(voulu ? {} : { vers: l.carte.genre === 'resto' ? 'resto' as const : 'lieu' as const }) }
}
export function evenementDe(l: LienLu, maintenant = new Date()): EvenementLu {
  if (!('carte' in l)) return evenementDuLien(l, maintenant)
  const { genre, titre, adresse, image, lien, site } = l.carte
  return { genre: genre === 'resto' ? 'repas' : 'sortie', titre, date: '', heure: '', date_fin: '', heure_fin: '', lieu: [titre, adresse].filter(Boolean).join(', '), note: '', image, lien, site }
}
