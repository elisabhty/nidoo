// Une recette seulement dite dans la vidéo (Elisa, 26 déc. : « on peut aussi éviter Gemini pour les TikTok ») : TikTok a déjà écrit ce qui est
// dit. « Alors ici j'ai mis 2 oignons émincés à revenir 2 minutes » → « Mets 2 oignons émincés à revenir 2 min. » Rien ne s'invente : un
// ingrédient est un aliment dit, une étape un geste dit ; la quantité reste vide quand elle n'est pas dite.
import './ancien'
import { memeArticle } from '../courses'
import type { IngredientEcrit } from '../types'
import { alimentsDans } from './aliments'
import { ingredientDe } from './recette'
import { majuscule, plat, platNet, sansPossessif } from './texte'
import { estInfinitif, verbeDe, type Forme } from './verbes'

// ───── Les nombres dits : « cent-quatre-vingts degrés » → 180 °C, « deux cents grammes » → 200 g, « 5minutes » → 5 min ─────
const N: Record<string, number> = { zero: 0, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, cents: 100, mille: 1000 }
const MOT_N = Object.keys(N).join('|')
function enChiffres(t: string): string {
  return t.replace(new RegExp(`(?<![\\p{L}-])(?:${MOT_N})(?:(?:[\\s-]+|[\\s-]et[\\s-])(?:${MOT_N}|une?)(?![\\p{L}]))*(?![\\p{L}])`, 'giu'), (m) => {
    let total = 0, ici = 0
    for (const w of plat(m).split(/[\s-]+/)) {
      if (w === 'et') continue
      const v = w === 'un' || w === 'une' ? 1 : N[w]
      if (v === 100) ici = (ici || 1) * 100
      else if (v === 1000) (total += (ici || 1) * 1000), (ici = 0)
      else if (v === 20 && ici % 100 === 4) ici += 76
      else ici += v
    }
    return String(total + ici)
  })
}
const UN = '(?:un|1)'
/** Ce qui est dit, propre : les tics de langage partent, les mesures s'écrivent comme dans une recette. */
export function nettoyer(t: string): string {
  return enChiffres(t.replace(/[’`´]/g, "'").replace(/\bimmers[ée](e?s?)\b/gi, 'émincé$1'))
    .replace(/[\s,]*\b(?:et )?voilà(?=[\s,.!?]|$)/gi, '. ').replace(/\s*\b(?:pour ma part|de mon côté|ou comme moi|comme moi)\b/gi, '').replace(/\s(?:auquel|auxquels|à laquelle|auxquelles|dans lequel|dans laquelle)\s(?=on|je|j'|tu|vous)/gi, '. ')
    .replace(/\bça (?:va )?part(?:ir)?(?: directement)? (?:au|dans le) (four|frais|frigo|congélateur|réfrigérateur)/gi, 'on met au $1').replace(/\b(?:direction|go|hop) (?:le |au |dans le )?(four|frais|frigo|congélateur)\b/gi, 'on met au $1').replace(/\bça (?:va )?(?:part(?:ir)?|cuit|cuire) (?:pour|pendant) (?=\d)/gi, 'on laisse cuire ')
    .replace(/\b(p)'?tite?(s?)\b/gi, (m) => (/te/i.test(m) ? 'petite' : 'petit') + (/s$/i.test(m) ? 's' : '')).replace(/\bJ'(?=\p{L})/gu, "j'")
    .replace(/(?<=^|[\s,])(?:euh+|hein|bah|ben|hop|du coup|en fait|genre|quoi|bref|bon|donc|alors|ok|eh bien|tout simplement|tranquillement|vraiment|carrément|évidemment|bien évidemment|justement|surtout|comme ça|hmm+|ouh là|waouh|oh|ah|franchement|clairement)(?=[\s,.!?]|$),?/giu, ' ')
    .replace(new RegExp(`\\b${UN} (tout |petit |tout petit )?peu\\b`, 'gi'), (_, x: string) => `un ${x ?? ''}peu`).replace(/\b1 fois\b/g, 'une fois').replace(/\b1 (dizaine|quinzaine|vingtaine|douzaine|pincée|poignée|casserole|poêle|noix|noisette|cuillère|gousse|tranche|boule|couche|grande|petite)\b/g, 'une $1').replace(/\b1 (filet|peu|plat|bol|saladier|petit|grand|gros|morceau|verre|sachet|bouillon)\b/g, 'un $1')
    .replace(/(\d)-(?=heures?|minutes?|°|degr)/gi, '$1 ').replace(/(\d)\s?(?:minutes?|mn)\b/gi, '$1 min').replace(/(\d)\s?secondes?\b/gi, '$1 s').replace(/(\d)\s?heures?\b/gi, '$1 h').replace(/(\d)\s?(?:degr[ée]s?|°C?)(?:\s?celsius)?/gi, '$1 °C')
    .replace(/(?<=^|\s)à (1[0-9]0|2[0-5]0)(?![\d]|\s?(?:g|kg|ml|cl|°|min|grammes?)\b)/gi, 'à $1 °C').replace(/(\d)\s?(?:grammes?|gr)\b/gi, '$1 g').replace(/(\d)\s?(?:kilos?|kilogrammes?)\b/gi, '$1 kg').replace(/(\d)\s?millilitres?\b/gi, '$1 ml').replace(/(\d)\s?centilitres?\b/gi, '$1 cl').replace(/(\d)\s?litres?\b/gi, '$1 l').replace(/(\d)(g|kg|ml|cl)\b/g, '$1 $2')
    // « vous mettez la farine, venir faire un creux » : une façon de parler
    .replace(/(?<!(?:^|\s)(?:vais|vas|va|allez|allons|vont|peux|peut|pouvez|faut|faire|laisse[rz]?|de|pour|à|bien|et|puis))\svenir (?=(?:bien |tout )?(\p{L}+(?:er|ir|re))(?!\p{L}))/gu, (m, v: string) => (verbeDe(v) ? ' et ' : m))
    .replace(/€\s?(\d+)/g, '$1 €').replace(/\bcuill[èe]res? à (soupe|café)(?!\p{L})/giu, 'cuil à $1').replace(/\b(de|les|la|le|dans|dans la|dans le|des|un|une|et)\s+\1\b/gi, '$1').replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').replace(/(?:,\s*){2,}/g, ', ').replace(/\.[\s,.]*\./g, '.').trim()
}

const USTENSILE = /\b(?:four|poele|casserole|bol|saladier|plat|moule|moules|frigo|refrigerateur|congelateur|frais|feu|pate|sauce|creme|eau|papier|plaque|robot|mixeur|blender|fouet|couvercle|wok|cocotte|cookeo|airfryer|air fryer|cuiseur|passoire|marmite|faitout|grill|barbecue|preparation|appareil|melange|garniture|farce|boules?|boulettes?|rouleau|rouleaux|cercle|rectangles?|carres?|couche|grumeaux|bords?|dessus|fond|caramel|sirop|glacage|marinade|vinaigrette|crepes?|pancakes?|gaufres?|galettes?|gateau|biscuits?|cookies?|min|°c)\b/
/** Ces verbes-là se disent de tout : il faut qu'on parle de cuisine. */
const VAGUES = new Set(['mettre', 'remettre', 'prendre', 'faire', 'refaire', 'passer', 'laisser', 'finir', 'terminer', 'continuer', 'lancer', 'monter', 'baisser', 'augmenter', 'attendre', 'retourner', 'vider', 'casser', 'fermer', 'ouvrir', 'rentrer', 'goûter', 'vérifier', 'surveiller', 'préparer', 'enlever', 'retirer', 'poser', 'placer', 'glisser', 'essuyer', 'recommencer', 'répéter', 'compléter', 'ajuster', 'dessiner', 'former', 'servir', 'laver', 'sécher', 'chauffer', 'filmer', 'lisser', 'pincer', 'sauter', 'peser', 'déchirer', 'plonger', 'dresser'])
const PAS_UN_GESTE = /\b(?:commentaires?|abonn|like[rz]?|partage|description|video|lien|recette ecrite|insta|tiktok|suivez|astuces?|secret|conseil|envie de|flemme|hate|degust|regale|regalez|adore|aime|savais?|connais|pense[sz]?|dites|dis moi|dis-moi|goutez|recettes?|idee)\b/
const SUJET = `(?:j'|je|tu|t'|on|nous|vous|il faut|faut|il suffit(?: juste)? de|suffit(?: juste)? de|n'oublie[sz]? pas de|n'hesite[sz]? pas a|(?:tu |t')as plus qu'a|(?:il )?(?:te |vous |ne )?(?:te |vous )?reste plus qu'a|plus qu'a|c'est de|ca va etre de|commence[rz]? par)`
const AIDE = `(?:vais|vas|va|allons|allez|viens|vient|venons|venez|venir|peux|peut|pouvez|pourrez|pourras|pouvoir|dois|doit|devez|devoir|faut|commence|commencer|commencez|a|par|de|d'|bien|encore|juste|maintenant|directement|ensuite|aussi|d'abord|meme|tout|toujours|simplement|legerement|delicatement|rapidement|doucement|mettez|ai|as|avons|avez)`
const CLITIQUE = `(?:l'|les|le|la|y|en|me|m'|te|t'|se|s'|vous|nous|lui)`

type Geste = { v: Forme; de: number; suite: number; obj: string }
/** Les gestes d'une phrase, dans l'ordre : où commence le sujet, où finit le verbe, et le pronom qu'il y avait. */
function gestes(t: string): Geste[] {
  const p = platNet(t), r: Geste[] = []
  const mots = [...p.matchAll(/[\p{L}]+(?:-(?:le|la|les|en|y)(?!\p{L}))?'?/gu)]
  for (let i = 0; i < mots.length; i++) {
    const m = mots[i], mot = t.slice(m.index!, m.index! + m[0].length).replace(/'$/, ''), avant = p.slice(0, m.index!)
    // (« j'ai coupé », pas « commencer à couper »)
    const avoir = /(?:^|[\s'])(?:ai|as|a|avons|avez)\s(?:bien |tout |juste |déjà |aussi |ensuite |encore )*$/i.test(t.slice(0, m.index!)), v = verbeDe(mot, avoir)
    if (!v) continue
    // le sujet et ses aides, juste devant : « on va venir les », « vous allez pouvoir »
    const s = avant.match(new RegExp(`(?:^|[\\s,.])(${SUJET})\\s?(?:(?:${AIDE}|${CLITIQUE})\\s?)*$`)), debut = /(?:^|[.,;:!?\n]\s*|\s(?:et|puis|ou)\s)(?:(?:bien|ensuite|puis|et|enfin|maintenant|la|apres)\s)*$/.test(avant) || (estInfinitif(mot) && r.length > 0 && /\s(?:et|puis)\s(?:les|le|la|l'|y|en)\s?$/.test(avant))
    // « sel, poivre noir » : un nom, tant qu'on ne dit pas qui poivre
    if (!s && !debut || (/^(?:poivrer|saler|sucrer|beurrer|huiler|fariner)$/.test(v.inf) && (!s || /\s(?:la|le|les|de|du|d')\s?$/.test(avant)))) continue
    if (/(?:^|\s)(?:pour|sans|avant de|afin de|au lieu de|evite[rz]? de|eviter de|que|qui|quand|si|lorsque|une fois que?|ne|n')\s?(?:(?:tu|on|vous|j'|je|bien|les|le|la|l'|en|y)\s?)*$/.test(avant)) continue
    if (!s && estInfinitif(mot) && !/(?:^|[.!?\n]\s*)$/.test(avant) && !r.length) continue
    // « faire fondre », « laisse cuire » : un seul geste
    const suivant = mots[i + 1], cSuit = suivant && /^(?:faire|laisser)$/.test(v.inf) && estInfinitif(suivant[0]) && suivant.index! - (m.index! + m[0].length) < 2
    const q = (s ? avant.slice(s.index!) : avant.slice(-6)).match(new RegExp(`(?:^|\\s)(l'|les|le|la|en|y)\\s?$`))
    r.push({ v: cSuit ? { ...v, tu: `${v.tu} ${suivant[0]}` } : v, de: s ? s.index! + (s[0].length - s[0].trimStart().length) : m.index!, suite: cSuit ? suivant.index! + suivant[0].length : m.index! + m[0].length, obj: q?.[1] ?? '' })
    if (cSuit) i++
  }
  return r
}

/** Ce qui traîne au bout d'un geste : « … et », « … une fois que c'est fait », « … ensuite ». */
const BOUT = /[\s,;:-]+(?:et|puis|ensuite|enfin|après|apres|donc|là|la|ici|maintenant|une fois (?:que )?(?:c'est fait|cuits?|prêts?|que)|pour (?:commencer|finir|la suite|ça|terminer)|en attendant|pendant ce temps(?:-là)?|moi|dedans|dessus|parce que|car|mais|quand|que|qui|comme|où|ou|les|le|moins|avec|dans|de|d'|à|en|par|aussi|encore|tu|on|je|j'|il|ça|c'est|c'est prêt|quand c'est prêt|et quand c'est prêt|de toute façon|d'ailleurs)$/i
/** Un geste devient une étape : « Ajoute le Boursin et mélange. » */
function etapeDe(g: Geste, texte: string): string {
  let suite = sansPossessif(texte.slice(g.suite).replace(/^[\s,]+/, ' '))
  suite = suite.replace(/\bde le\b/g, 'du').replace(/\bde les\b/g, 'des').replace(/\bà le\b/g, 'au').replace(/\b(le|la) (?=[aeiouyhéèêâîôû])/gi, (m, _a, i: number) => (/^(?:haricot|hachis|homard|huit|onze|oui)/i.test(suite.slice(i + m.length)) ? m : "l'"))
  for (let k = 0; k < 6; k++) suite = suite.replace(/[\s,;:.!?-]+$/, '').replace(BOUT, '')
  // « on les coupe » : le pronom passe derrière ; « l'étaler » : on ne sait pas si c'est « le » ou « la », le geste suffit
  const pronom = g.obj === 'les' && !/^\s(?:les|des|du|de|le|la|l'|un|une|\d)/.test(suite) ? '-les' : g.obj === 'y' ? '-y' : ''
  const [un, ...reste] = (/^fais fais /.test(`${g.v.tu} `) ? g.v.tu.slice(5) : g.v.tu).split(' '), verbe = `${un}${pronom && !reste.length ? (pronom === '-y' && /[ae]$/.test(un) ? 's-y' : pronom) : ''}${reste.length ? ` ${reste.join(' ')}` : ''}`
  return `${verbe}${suite.replace(/\s+/g, ' ')}`.trim()
}

/** L'objet d'un geste s'arrête où commence autre chose : une autre personne qui parle, une raison, une remarque. */
function couperLaSuite(t: string, de: number, encore: boolean): string {
  // un autre geste suit : « … une fois que c'est fait », « … quand c'est doré », et un deuxième endroit sont à lui
  if (encore) {
    const s = t.slice(de), q = s.search(/[\s,]+(?:une fois|quand|dès que|lorsqu|pendant ce temps|en attendant|pour la suite|pour finir|pour éviter)\b/i)
    if (q > 6) t = t.slice(0, de + q)
    const ici = t.slice(de), deux = ici.match(/^(.*\s(?:dans|sur)\s.{4,}?)[\s,]+(?:dans|sur) (?:un|une|1|le|la|l'|ton|ta|mon|ma)\s?[\p{L} ]{3,24}$/iu)
    if (deux) t = t.slice(0, de) + deux[1]
  }
  const suite = t.slice(de)
  const m = suite.match(/[\s,]+(?:parce qu|car |mais |sinon|et comme |d'ailleurs|pour ceux|vu qu|(?:juste )?histoire de|enfin (?:c|il|j)|(?:et |donc )?(?:là )?(?:je |j'|tu |t'|on |vous |nous |ça |c'est|y a |il y a |il faut |ils? |elles? )|qu(?:e |')(?:je |j'|tu |t'|on |vous |il |elle )|(?:le|la|les|mon|ma|mes|l')\s?[\p{L}]+ (?:est|sont|va|vont|commence(?:nt)?|a|ont) |dont |ce qui |qui |et (?:des|les|un|une) (?:petits?|petites?|belles?|beaux?|magnifiques?|super)\b)/iu)
  if (!m) return t
  // « quand ça devient homogène », « jusqu'à ce qu'il soit doré » : ça, c'est utile
  const avant = suite.slice(0, m.index!)
  if (/(?:quand|lorsqu|jusqu'à ce que?|jusqu'à|dès que|lorsque|tant que|pour que|une fois que?|si|où)$/i.test(avant) || /^\s*(?:pour que|jusqu)/i.test(m[0])) {
    const loin = suite.slice(m.index! + m[0].length).search(/[,.]|\s(?:et |donc |là )?(?:je |j'|tu |on |vous |ça |c'est)/i)
    const fin = loin < 0 ? t : t.slice(0, de + m.index! + m[0].length + loin), mots = fin.slice(de + m.index! + m[0].length).split(' ')
    return mots.length > 8 ? fin.slice(0, fin.length - mots.slice(6).join(' ').length - 1) : fin
  }
  return t.slice(0, de + m.index!)
}

/** Les sous-titres écrivent « 1 pâte bien lisse », « 1 nouvelle fois » : un article, pas une quantité (« 1 œuf », lui, compte). */
const FEMININ = /^(?:bo[îi]te|brique|tasse|botte|branche|gousse|tranche|cuill[èe]re|casserole|po[êe]le|pinc[ée]e|dose|part|moiti[ée]|nouvelle|belle|bonne|autre|p[âa]te|poche|plaque|feuille|fourchette|spatule|sauce|cr[èe]me|fois|heure|louche|assiette|planche|grille|maryse|passoire|serviette|texture|mousse|ganache|farce|garniture|galette|cr[êe]pe|tresse|corne|bande|ligne|cocotte|marmite|sauteuse|\p{L}+(?:tion|ette|elle|esse|[ée]e|ille|onne|ure|ance|ade|aine|erie))$/iu
const article = (t: string) => t.replace(/(?<![\d.,/]\s?)\b1 (?!(?:h|min|mn|kg|g|ml|cl|l|c\.|cuil)\b)([\p{L}]+)/gu, (m, w: string, i: number) => (alimentsDans(t.slice(i + 2, i + 30))[0]?.de === 0 && !/^p[âa]te\b/i.test(w) ? m : `${FEMININ.test(w) ? 'une' : 'un'} ${w}`))
export type Dit = { ingredients: IngredientEcrit[]; etapes: string[] }
/** Les ingrédients et les étapes de ce qui est dit. */
export function lireParoles(paroles: string): Dit {
  const etapes: string[] = [], vus: { nom: string; qte: string }[] = []
  // une nouvelle ligne n'est qu'une respiration ; les points, quand il y en a, coupent
  const t = nettoyer(paroles.replace(/\n(?=\p{Ll})/gu, ' ').replace(/\n/g, '. ').replace(/\.\s*\./g, '.')), phrases = t.split(/(?<=[.!?])\s+/)
  for (const ph of phrases) {
    if (/\?$/.test(ph)) continue
    // « il te faut 2 bananes et de la farine »
    if (/\b(?:il (?:te |vous |nous )?faut|besoin d|vous avez|tu as|t'as|ingr[ée]dients?|j'ai (?:pris|utilisé)|on a)\b/i.test(ph) || /^\d/.test(ph)) recolter(ph, vus, true)
    const l = gestes(ph)
    // (tout ce qui est nommé dans une phrase qui donne un geste, ou dans une phrase sans verbe : « Huile, beurre. »)
    const nue = !l.length && ph.split(' ').length < 9 && !/\b(?:c'est|est|sont|a|ai|fait)\b/i.test(ph)
    if (nue) recolter(ph, vus)
    const pas: string[] = []
    l.forEach((g, k) => {
      const bout = couperLaSuite(ph.slice(0, l[k + 1]?.de ?? ph.length), g.suite, !!l[k + 1]), apres = plat(bout.slice(g.suite))
      const mange = alimentsDans(bout.slice(g.suite))
      if (PAS_UN_GESTE.test(apres.slice(0, 60)) || (VAGUES.has(g.v.inf) && !mange.length && !USTENSILE.test(apres) && !/cuire|fondre|revenir|mijoter|dorer|reposer|refroidir|gratiner|bouillir|durcir|lever/.test(plat(bout.slice(g.de))))) return
      if (/\b(?:pas|jamais|plus) (?:de |d')?\b/.test(plat(bout.slice(g.de, g.suite)))) return
      recolter(bout.slice(g.suite), vus)
      // « on fait des crêpes », « je te fais ça » : pas un geste ; « fais un creux », « fais des boules », si
      if (/^(?:re)?faire$/.test(g.v.inf) && !/ /.test(g.v.tu) && !/\b(?:creux|trous?|puits|boules?|boulettes?|rouleaux?|incisions?|fentes?|croix|quadrillage|caramel|roux|bechamel|marinade|glacage)\b/.test(apres.slice(0, 40))) return
      // « dans une casserole, tu vas mettre 100 g de sucre » : l'endroit passe derrière
      const ou = ph.slice(l[k - 1]?.suite ?? 0, g.de).match(/(?:^|[\s,])((?:dans|sur) (?:un|une|le|la|l'|les|mon|ma|ton|ta|votre|1|cette|ce)\s?(?:même |petite? |grande? |autre )?[\p{L}-]+(?: (?:à|en|bien|sulfurisé|antiadhésive|chaude) ?\p{L}*)?)[\s,]*$/iu)?.[1]
      const e = etapeDe(g, ou && USTENSILE.test(plat(ou)) && !USTENSILE.test(apres) ? `${bout.replace(/[\s,;:.]+$|\s(?:dedans|dessus)\b/g, '')} ${ou.charAt(0).toLowerCase()}${ou.slice(1)}` : bout)
      if (/^r?ajoute \S+ment$/i.test(e)) return
      if (e.split(' ').length < 2 && (!pas.length || pas[pas.length - 1].split(/[ ,]/)[0].toLowerCase() === e.toLowerCase())) return
      pas.push(e)
    })
    // des gestes courts d'une même phrase vont ensemble : « Mélange, puis laisse cuire 2 min »
    for (const e of pas) {
      const d = etapes[etapes.length - 1]
      if (d && pas.indexOf(e) > 0 && (d.length < 34 || e.length < 26) && d.length + e.length < 120 && !/, puis /.test(d)) etapes[etapes.length - 1] = `${d}, puis ${e}`
      else etapes.push(e)
    }
  }
  return {
    ingredients: vus.map(({ nom, qte }) => { const i = ingredientDe(qte ? `${qte.replace('cuil ', 'c. ')} ${/^[aeiouyhéèêâîôûœ]/i.test(nom) ? "d'" : 'de '}${nom}` : nom); return { ...i, nom: majuscule(nom), qty: qte ? i.qty : 0, unit: qte ? i.unit : '' } }).slice(0, 30),
    etapes: etapes.map((e) => `${majuscule(article(e).replace(/\s+([,.])/g, '$1').replace(/\bcuil à/g, 'c. à'))}.`).filter((e) => e.length > 9),
  }
}

const QTE_AVANT = /(\d+(?:[.,]\d+)?|\d\/\d|une?|quelques)\s?(kg|g|ml|cl|l|cuil à (?:soupe|café)|(?:petite?s?\s|grande?s?\s|bonnes?\s)?(?:gousses?|tranches?|sachets?|pots?|boules?|bottes?|verres?|pincées?|filets?|briques?|boîtes?|poignées?|morceaux|cubes?|brins?|feuilles?))?\s?(?:de |d'|du |des |de la |de l')?(?:\p{L}+\s)?$/iu
function recolter(t: string, vus: { nom: string; qte: string }[], compte = false) {
  for (const a of alimentsDans(t)) {
    const avant = t.slice(Math.max(0, a.de - 42), a.de)
    if (compte && !/(?:\d|\bune?|\b(?:du|de la|de l'|des|quelques))\s?(?:[^.,]{0,20}\s(?:de |d'))?$/i.test(avant)) continue
    if (/\b(?:sans|pas de|au lieu d[eu]|comme|ou bien|façon|type|couleur|goût|en forme de|plutôt que)\s(?:la |le |les |du |des |de la |l')?$/i.test(avant)) continue
    // « ajoute la dinde aux légumes » : ceux d'avant
    if (/^(?:l[ée]gumes?|viandes?|poissons?|fromages?|[ée]pices?)$/i.test(a.nom) && vus.length > 2 && !/\b(?:des|du|quelques|\d+)\s$/i.test(avant)) continue
    const q = avant.match(QTE_AVANT), qte = !q ? '' : /^(?:une?|quelques)$/i.test(q[1]) && !q[2] ? '' : `${/^une?$/i.test(q[1]) ? 1 : /^quelques$/i.test(q[1]) ? '' : q[1]} ${(q[2] ?? '').replace(/^(?:petite?s?|grande?s?|bonnes?)\s/i, '')}`.trim()
    const deja = vus.find((v) => memeArticle(v.nom, a.nom) || (plat(a.nom).startsWith(plat(v.nom)) && plat(a.nom)[v.nom.length] === ' ') || (plat(v.nom).startsWith(plat(a.nom)) && plat(v.nom)[a.nom.length] === ' '))
    if (deja) { deja.qte ||= qte; if (a.nom.length > deja.nom.length && plat(a.nom).startsWith(plat(deja.nom))) deja.nom = a.nom; continue }
    vus.push({ nom: a.nom, qte })
  }
}
