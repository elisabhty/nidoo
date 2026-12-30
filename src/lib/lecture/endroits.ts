// Les endroits d'une légende : « 📍Immersion - 106 rue Montmartre 75002 », « 📍 @bonhomieparis », « 📝Nom du restaurant : Kafkaf ». Un nom et
// une adresse, seulement s'ils sont écrits, dits, ou tagués par la personne qui a posté.
import './ancien'
import { accentuer } from '../accents'
import { sansEmojis, sansHashtags } from './legende'
import { enNom, majuscule, plat } from './texte'

export type Endroit = { titre: string; adresse: string; ou: number; /** écrit entre l'épingle et l'adresse : rien de plus sûr */ sur?: boolean }
const VOIE = `(?:${'rue|r\\.|avenue|av\\.?|ave\\.?|boulevard|boul\\.?|bd\\.?|blvd|place|pl\\.|quai|route|rte|chemin|ch\\.|impasse|all[ée]es?|all\\.|cours|esplanade|square|passage|pass\\.|faubourg|fbg|rond-point|sentier|villa|cit[ée]|porte|dr[èe]ve|galerie|parvis|promenade|mail|voie|carrefour'.split('|').map((v) => `[${v[0].toUpperCase()}${v[0]}]${v.slice(1)}`).join('|')})`
/** « 106 rue Montmartre », « 30 bis, avenue X, 75019 Paris », « 1 Place de la Concorde - Paris 1er ». */
const ADRESSE = new RegExp(String.raw`(?<![\d€.,])(\d{1,4}(?:\s?[-/]\s?\d{1,4})?\s?(?:bis|ter|[A-D](?=[\s,]))?,?\s{1,2}${VOIE}\s[^\n📍|#@(]{2,60}?)(?=\s*(?:,|\s[-–—•]\s|\s\d{5}(?!\d)|\n|$|[|#@(!?]|\.\s|\.$|\p{Extended_Pictographic}|(?<!\s(?:de|du|d'|la|le|des))\s(?:Paris|Lyon|Lille|Marseille|Bordeaux|Nantes|Toulouse|Nice|Rennes|Strasbourg|Montpellier)(?!\p{L})))(?:[\s,•–—-]*(\d{5})(?!\d))?(?:[^\S\n,•–—-]*[,•–—-]?[^\S\n]*(?:à\s)?((?!France)(?:(?:Le|La|Les|Saint|Sainte|St|L')\s?)?\p{Lu}[\p{L}'-]+(?:\s(?:sur|sous|en|le|la|les|l[eè]s|de|du)\s\p{Lu}[\p{L}'-]+)?(?:[^\S\n]\d{1,2}(?!\.\s|\d|\s?[)/]\s)[^\S\n]?(?:er|e|[èe]me|ᵉ)?(?!\d))?))?`, 'gu')
const VILLES = /(?:^|[^\p{L}])(Paris(?:\s\d{1,2}(?:\s?(?:er|e|[èe]me))?(?!\d))?|Lyon(?:\s\d(?:er|e|[èe]me)?)?|Marseille|Bordeaux|Lille|Nantes|Toulouse|Nice|Rennes|Strasbourg|Montpellier|Grenoble|Rouen|Annecy|Dijon|Reims|Tours|Angers|Nancy|Metz|Le Havre|Saint-Malo|Biarritz|Avignon|Versailles|Cannes|Aix-en-Provence|Londres|London|Bruxelles|Brussels|Manchester|Dublin|Barcelone|Rome|Lisbonne|Madrid|Amsterdam|Berlin|Marrakech|Dubaï|New York)(?!\p{L})/u
export const villeDans = (t: string) => t.match(VILLES)?.[1] ?? ''
const SUFFIXE_COMPTE = /[._]?(?:paris\d*|parigi|lyon|marseille|bordeaux|lille|nantes|toulouse|nice|france|fr|officiel|official|off|resto|restaurant|restaurants|cafe|coffee|brunch|food|shop)$/i
/** « @bonhomieparis » → « Bonhomie », « il.etait.un_burger » → « Il etait un burger ». */
export function nomDuCompte(c: string): string {
  let n = c.replace(/^@/, '').replace(/[._]+$/, '')
  for (let k = 0; k < 2; k++) { const x = n.replace(SUFFIXE_COMPTE, ''); if (x.length < 3 || x === n) break; n = x }
  return majuscule(n.replace(/[._]+/g, ' ').trim())
}
// un pseudo tout collé : « lacompagnieducafe », « lepetitcambodge »
const MOTS_COLLES: Record<string, string> = { compagnie: 'Compagnie', cafe: 'Café', coffee: 'Coffee', maison: 'Maison', chez: 'Chez', petit: 'Petit', petite: 'Petite', grand: 'Grand', grande: 'Grande', atelier: 'Atelier', table: 'Table', cuisine: 'Cuisine', cantine: 'Cantine', bistrot: 'Bistrot', bistro: 'Bistro', brasserie: 'Brasserie', boulangerie: 'Boulangerie', patisserie: 'Pâtisserie', creperie: 'Crêperie', pizzeria: 'Pizzeria', pizza: 'Pizza', burger: 'Burger', bakery: 'Bakery', kitchen: 'Kitchen', comptoir: 'Comptoir', musee: 'Musée', jardin: 'Jardin', hotel: 'Hôtel', toit: 'Toit', pain: 'Pain', rooftop: 'Rooftop', trattoria: 'Trattoria', osteria: 'Osteria', taverne: 'Taverne', cave: 'Cave', marche: 'Marché', ferme: 'Ferme', villa: 'Villa', moulin: 'Moulin', jardins: 'Jardins' }
const PETITS_COLLES = ['sur', 'sous', 'les', 'des', 'aux', 'la', 'le', 'du', 'de', 'au']
function decoller(m: string): string[] {
  for (const p of PETITS_COLLES) if (m.startsWith(p)) { const suite = decoller(m.slice(p.length)); if (MOTS_COLLES[plat(suite[0] ?? '')] || (PETITS_COLLES.includes(suite[0]) && suite.length > 1)) return [p, ...suite] }
  for (const c of Object.keys(MOTS_COLLES)) { const i = m.indexOf(c); if (i >= 0 && (i === 0 || i > 2)) { const avant = m.slice(0, i), apres = m.slice(i + c.length); if (apres && apres.length < 3 && !PETITS_COLLES.includes(apres)) continue; const petits: string[] = []; let tete = avant; for (let p; (p = PETITS_COLLES.find((x) => tete.endsWith(x) && tete.length - x.length > 2)); tete = tete.slice(0, -p.length)) petits.unshift(p); return [...(tete ? decoller(tete) : []), ...petits, MOTS_COLLES[c], ...(apres ? decoller(apres) : [])] } }
  return [m]
}
/** Ces lettres-là, écrites en entier dans la légende : « mrtrestaurant » → « Mr. T », « matizza » → « Mat'izza ». */
function nomEcrit(lettres: string, legende: string, minuscule = false): string {
  const entier = plat(lettres).replace(/[^a-z0-9]/g, ''), formes = [entier]
  for (let k = 0; k < 3; k++) { const x = formes[formes.length - 1].replace(SUFFIXE_COMPTE, '').replace(/^(?:restaurant|resto|pizzeria|brasserie)(?=.{4})/, ''); if (x.length < 3 || x === formes[formes.length - 1]) break; formes.push(x) }
  const t = legende.replace(/[’`´]/g, "'").replace(/@[\w.]+/g, (x) => ' '.repeat(x.length)).replace(/#\S+/g, (x) => ' '.repeat(x.length)), mots = [...t.matchAll(/[\p{L}\d'&]+\.?/gu)]
  for (const f of formes) for (let i = 0; i < mots.length; i++) {
    if (!minuscule && !/^\p{Lu}/u.test(mots[i][0])) continue
    let colle = ''
    for (let n = 0; n < 7 && i + n < mots.length; n++) {
      colle += plat(mots[i + n][0]).replace(/[^a-z0-9]/g, '')
      if (colle.length > f.length || !f.startsWith(colle)) break
      const s = t.slice(mots[i].index!, mots[i + n].index! + mots[i + n][0].length)
      if (colle === f && !/\n|, |[!?;]/.test(s) && !COMMUN.test(f)) return enseigne(majuscule(n || mots[i][0].length < 4 ? s.replace(/(?<=\p{Ll}{2})\.$/u, '') : s.replace(/\.$/, '')))
    }
  }
  return ''
}
/** Des mots de tout le monde : ils ne nomment personne. */
const COMMUN = /^(?:pizzas?|pizzeria|burgers?|smash|pasta|pates|brunch\w*|restaurants?|restos?|cafes?|coffee\w*|matcha|terrasses?|rooftops?|bars?|cocktails?|food\w*|paris\d*|lyon|marseille|bordeaux|lille|toulouse|nantes|nice|france|sud|date|gastronomie|bistrot|bistronomie|cuisine\w*|gourmand\w*|halal|vegan|veggie|italien\w*|italie|italian\w*|japonais\w*|libanais\w*|sushis?|ramen|tacos|kebab|desserts?|vin|vins|wine|noel|ete|hiver|automne|printemps|concours|collaboration|invitation|adresses?|bonne\w*|decouverte\w*|menu|dejeuner|diner|gouter|patisserie\w*|boulangerie\w*|chocolat|fromage\w*|viande|poisson|famille|amis|amour|week ?end|musee|expo\w*|parc|sortie\w*|visite\w*|voyage\w*|vacances)$/
/** Le nom derrière un pseudo : celui que la légende écrit en entier (« @mrtrestaurant … Mr. T revisite »), sinon le pseudo décollé. */
export function nomDuPseudo(pseudo: string, legende = ''): string {
  const c = pseudo.replace(/^@/, '').replace(/[._]+$/, ''), ecrit = nomEcrit(c, legende)
  if (ecrit) return ecrit
  const collant = plat(c).split(/[._]+/).map((x) => x.replace(/^(?:paris|lyon)\d*$/, '')).filter(Boolean).join('.'), l = collant.split('.').flatMap(decoller)
  if (l.length > 1 && (l.length > collant.split('.').length || l.some((y) => Object.values(MOTS_COLLES).includes(y)))) {
    const x = l.map((y, i) => (PETITS_COLLES.includes(y) && i ? y : majuscule(y)))
    while (x.length > 1 && (/^(?:Paris\d*|Lyon|France|Officiel|Official|Restaurants?|Resto)$/i.test(x[x.length - 1]))) x.pop()
    if (!PETITS_COLLES.includes(x[x.length - 1].toLowerCase())) return x.join(' ').replace(/(\p{Ll}{3})(?:paris|lyon)$/u, '$1')
  }
  // « @saint_pearl » : deux ou trois mots séparés, chacun sa majuscule
  const n = nomDuCompte(c)
  return /[._]/.test(c.replace(/^[._]+|[._]+$/g, '')) && n.split(' ').length > 1 && n.split(' ').length < 4 && !/(?:^|\s)(?:le|la|les|de|du|des|un|une|il|on|et|au|a|en)(?=\s|$)/i.test(n) ? n.split(' ').map(majuscule).join(' ') : n
}
const net = (t: string) => sansEmojis(sansHashtags(t)).replace(/^\s*[«“"]\s*|\s*[»”"]\s*$/g, '').replace(/^(?:adresse|lieu|o[ùu]|address|nom du (?:restaurant|lieu|resto)|restaurant|resto)\s*:\s*/i, '').replace(/^[\s\-–—:,;.|•*]+|[\s\-–—:,;.…|•*(]+$/g, '').replace(/\s+/g, ' ')
const PAS_UN_NOM = /^(?:adresse|adresses|lieu|o[ùu]|ici|paris|france|au|[àa]|et|une?|le|la|les|dans|r[ée]servation|m[ée]tro|infos?(?: pratiques?)?|p[ée]pites?(?: .*)?|horaires?|tarifs?|prix|ouvert|collab.*|invitation|partenariat|\d.*|plusieurs adresses?|nouvelle adresse|[àa] tester|bonne adresse|situ[ée]e?|on se retrouve|rdv|direction)$/i
const MESSAGE_SOCIAL = /^(?:sauvegarde[rz]?|enregistre[rz]?|partage[rz]?|abonne(?:-toi|z-vous)?|suis|suivez|save|share|follow|guarda|comparte|sígueme|salva|segui)(?:\s|$)/i
const bonNom = (n: string) => !MESSAGE_SOCIAL.test(n) && n.length > 1 && n.length < 52 && /\p{L}{2}/u.test(n) && !PAS_UN_NOM.test(n) && n.split(' ').length < 9 && !/[!?]|https?:|^[([]|^(?:mais|et|ou|puis|aussi|également|avec|pour|par)\s/i.test(n)
/** Un nom d'endroit plausible, pas un mot de tout le monde. */
export const nomPropre = (n: string) => bonNom(n) && !COMMUN.test(plat(n)) && !PAS_LA_LIGNE.test(n) && villeDans(n) !== n
/** Un nom crié (« LAZY DAY BRUNCH ») s'écrit comme un nom ; un nom écrit normalement reste. */
const enseigne = (n: string) => { const x = accentuer(n); return (x === x.toUpperCase() ? enNom(x) : majuscule(x)).replace(/^[«“"]\s*|\s*[»”"]$|\s(?:by|par|x)$|\s*[([]\s*$/g, '').replace(/^(?:le resto|le restaurant|restaurant|chez)\s(?=\p{Lu}\p{L}+\s?$)/iu, (m) => (/^chez/i.test(m) ? m : '')).replace(/\s(?:à|a)\s\p{Lu}[\p{L}'-]+$/u, '').replace(/(?<=\s)(?:De|Des|Du|La|Le|Les|Et|Aux?|D'|L')(?=\s|\p{Lu})/gu, (m) => m.toLowerCase()) }

/** « Jeu de Paume », pas « Possibilité de réserver » : ses mots ont leur majuscule. */
const enNoms = (t: string) => { const m = t.split(/[\s'’-]+/).filter((x) => x.length > 3), g = m.filter((x) => /^\p{Lu}/u.test(x)).length; return m.length > 0 && g / m.length >= 0.6 }
const PAS_LA_LIGNE = /^(?:Adresses?|Infos?|Collab|Plats?|Entr[ée]e|Menu|Tarifs?|Prix|R[ée]serv|Merci|Ouvert|Tous|Du |On |Il |Et |C'est|Vous|Tu |Je |J'|Son |Leur|Save|Abonne|Enregistre|Conseil|Budget|M[ée]tro|Horaires?|Good to|Where|Price|Spot|Entre |De \d|À partir|Environ|Top\b|\d+ (?:adresses?|restos?|spots?|lieux|brunchs?)|Les? meilleure?s?|Mes |Nos |Voici)/iu
/** « 1- La Compagnie du Café », « 🥘Ambassade d'Auvergne @ambassade », « Mr. T ⭐️ » : une ligne qui n'est que le nom, juste au-dessus de son adresse. */
function ligneNom(brute: string): string {
  const numero = /^\W*\d{1,2}\s?(?:[-–—.):/]|️?⃣)\s?/u.test(brute.trim()), n = net(brute.replace(/^\W*\d{1,2}\s?(?:[-–—.):/]|\uFE0F?\u20E3)\s?/u, '').replace(/\s*@[\w.]+.*$/, '')).split(/\s[-–—|]\s|\s?\(/)[0].trim()
  if (!bonNom(n) || /€|\d{3}/.test(n) || !/^[\p{Lu}\d]/u.test(n) || PAS_LA_LIGNE.test(n) || villeDans(n) === n || /[.!?:;,]$/.test(n) && !/\b\p{L}{1,2}\.$/u.test(n) || n.split(' ').length > 6) return ''
  return numero || /@/.test(brute) || n.split(' ').length < 6 ? enseigne(n) : ''
}
/** Un compte cité pour remercier (« 📽️ @x (TikTok) », « crédit : @y ») n'est pas l'endroit. */
export const sansCredits = (t: string) => t.replace(/(?:[📽🎥📸📷🎬🎞]\uFE0F?|cr[ée]dits?|vid[ée]o de|photos? (?:de|by)|via|by|avec|son insta|leur compte)\s*:?\s*@[\w.]+/giu, ' ')
/** Le nom affiché après @ peut contenir des espaces. On ne l'étend que si la légende
 * l'écrit aussi sans @ : ainsi « @Centre Culturel Coréen Une exposition… » n'avale pas la phrase. */
function compteAfficheConfirme(t: string, pseudo?: string): string {
  const sans = plat(t.replace(/@[\p{L}\d._-]+(?:\s+\p{Lu}[\p{L}'-]*){0,4}/gu, ' '))
  for (const m of t.matchAll(/@(\p{Lu}[\p{L}'-]*(?:\s+\p{Lu}[\p{L}'-]*){1,4})/gu)) {
    const mots = m[1].split(/\s+/)
    if (pseudo && plat(mots[0]) !== plat(pseudo)) continue
    for (let n = mots.length; n >= 2; n--) {
      const nom = mots.slice(0,n).join(' '), p = plat(nom)
      if (bonNom(nom) && new RegExp(`(?:^|[^a-z])${p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?:$|[^a-z])`,'i').test(sans)) return enseigne(nom)
    }
  }
  return ''
}

/** Le nom d'un endroit, dans le texte qui le précède : « Nom du restaurant : X », « ☕️LAZY DAY BRUNCH Brunch très… », « bienvenue chez Kahio ». */
function nomAvant(t: string): string {
  // « @Braise & Beurre c'est validé 📍 » : le nom du compte, en entier
  const cite = compteAfficheConfirme(t) || compteNomme(t)
  if (/\s(?:&\s)?\p{Lu}/u.test(cite)) return cite
  // la ligne du dessus : « 1- La Compagnie du Café ⏎ @lacompagnieducafe 📍 », « Kapé - Café philippin @kapeparis ⏎ 📍 »
  const lignes = t.replace(/[📍📌]\s*$/u, '').split('\n').map((x) => x.trim()).filter((x) => /[\p{L}\d@]/u.test(x)), der = lignes[lignes.length - 1] ?? '', seul = der.match(/^\W*@([\w.]{3,40})\W*$/)?.[1]
  if (lignes.length > 1 || /@[\w.]+\s*$/.test(der)) { const n = (seul ? ligneNom(lignes[lignes.length - 2] ?? '') && (/^\W*\d/.test(lignes[lignes.length - 2]) || net(lignes[lignes.length - 2]).split(' ').length < 6) ? ligneNom(lignes[lignes.length - 2]) : '' : /@[\w.]+/.test(der) || lignes.length > 1 && (/\n\s*(?:[📍📌]\s*)?$/u.test(t)) ? ligneNom(der) : ''); if (n) return n; if (seul) return nomDuPseudo(seul, t) }
  // « 👉 Le Train d'Or 📍 Gare du Nord » : le nom est entre la flèche et l'épingle ; « une adresse à Paris : Le Café des Arts ! »
  const fleche = t.match(/(?:👉🏻?|👉\p{EMod}?|➡️?|▶️?|🍽️?|🍴)\s*([^\n👉📍💰]{2,45}?)\s*(?:💰[^\n📍]{0,40})?📍?\s*$/u)?.[1]
  if (fleche && /^\p{Lu}/u.test(net(fleche)) && bonNom(net(fleche))) return enseigne(net(fleche))
  const deuxPoints = t.match(/(?:adresse|restaurant|resto|brasserie|bistrot?|institution|p[ée]pite|spot|endroit|lieu|mus[ée]e|parc)\s[^.!?\n:]{0,60}\s?:\s((?:(?:Le|La|Les|L'|Au|Aux|Chez)\s?)?\p{Lu}[^.!?\n:📍]{2,40}?)\s*(?=[!.\n]|\p{Extended_Pictographic}|$)/u)?.[1]
  if (deuxPoints && bonNom(net(deuxPoints)) && enNoms(net(deuxPoints).replace(/^(?:Le|La|Les|Au|Aux|Chez)\s/, ''))) return enseigne(net(deuxPoints))
  const dit = t.match(/nom\s*(?:du\s\p{L}+)?\s*:\s*([^\n📍•|]{2,50}?)(?=\s{2}|\s*(?:\p{Extended_Pictographic}|\n|$))/iu)?.[1]
  if (dit && bonNom(net(dit))) return enseigne(net(dit))
  // des mots en capitales, à la suite, au début d'un paragraphe
  const cris = [...t.matchAll(/(?<=^|\n|\s{2}|\p{Extended_Pictographic}\uFE0F?\s?|\s)((?:\p{Lu}[\p{Lu}\d'&-]*)(?:\s(?:\p{Lu}[\p{Lu}\d'&-]*|&))*)(?=\s|$|[.,!:])/gu)].map((m) => m[1]).filter((x) => x.replace(/[^\p{L}]/gu, '').length > 3 && !/^(?:SI|LES?|LA|TOP|NOUVEAUX?|\d|MEILLEURS?|UN|UNE|VOICI|J'AI|ON|STOP|ALERTE|WAOUH|OMG|POV|ENFIN|ADRESSE|OUVERT|MENU|BRUNCH|RESTO)\b/.test(x) && !/(?:^|\s)(?:C'EST|[TJ]'\p{Lu}+|THE|TU|JE|O[ÙU]|MANGER|PLUS BEAU|MEILLEURE?S?)(?=\s|$)/u.test(x))
  const chez = [...t.matchAll(/(?:chez|bienvenue (?:chez|au|à)|test[ée](?: chez)?|(?:ça se )?passe (?:au|chez|à)|direction|d[ée]couv\S+|s'appelle|spot,?|restaurant|resto|caf[ée]|brasserie|boulangerie)\s+(?:@\s?)?(?:(?:le|la|les)\s|l')?((?:(?:Le|La|Les|L'|Au|Aux|Chez)\s?)?\p{Lu}[\p{L}\d'&.-]*(?:\s(?:&\s)?(?:\p{Lu}[\p{L}\d'&-]*|du|de|des|la|le|à|d'\p{Lu}\p{L}*)(?!\p{Ll}))*)/gu)].map((m) => m[1].replace(/\s(?:du|de|des|la|le|à)$/, ''))
  // un bout court, juste devant : « L'Île de Tortuga – Boom Boom Villette 📍 », « Jeu de Paume 📍 »
  const juste = net((t.split(/\n|\s{2,}|[\p{Extended_Pictographic}](?<![\d©®™])\uFE0F?|[-–—_]{3,}|(?<=[.!?])\s/u).filter((x) => /\p{L}{2}/u.test(x)).pop() ?? '').split(/\s[–—-]\s/)[0])
  if (bonNom(juste) && /^\p{Lu}|^L'/u.test(juste) && enNoms(juste) && !/ PAS D| (?:À|A) (?:NE|PARIS|TESTER)|^(?:NOUVEAU|LE |LA |LES |TOP|\d)|^(?:Adresse|Infos?|Collab|Plats?|Entr[ée]e|Menu|Tarifs?|Prix|R[ée]serv|Brunch|Resto|Restaurant|Merci|Ouvert|Tous|Du |On |Il |Et |Une? |C'est|Vous|Tu )/iu.test(juste)) return enseigne(juste)
  // « 😋 Les Amis de la Fondue 📍 » : une enseigne qui commence par son article, seule entre un emoji et l'épingle
  if (bonNom(juste) && /^(?:Le|La|Les|L'|Au|Aux|Chez)\s?\p{L}/u.test(juste) && juste.split(' ').length <= 6 && /[\p{Extended_Pictographic}]\uFE0F?\s*[^\p{Extended_Pictographic}\n.!?]+📍?\s*$/u.test(t) && !/(?:^|\s)(?:meilleure?s?|plus|resto|restaurant|adresses?|spots?|endroits?|lieux?|bons?|bonnes?|concept|midi|soir|menus?|prix|plats?|desserts?|tout|est|sont|c'est|que|qui)(?=\s|$)/iu.test(juste)) return enseigne(juste)
  // « Under The Sea, signé Ephemera, c'est LE restaurant… »
  const est = t.match(/(?:^|\n|[.!?]\s|[\p{Extended_Pictographic}]\uFE0F?\s?)((?:(?:Le|La|Les|L')\s?)?\p{Lu}[\p{L}\d'&-]*(?:\s(?:\p{Lu}[\p{L}\d'&-]*|de|du|des|la|le|et)){0,4})(?:,\s[^.!?\n]{2,44})?,?\s(?:c'est|est|vient d')\s?(?:LE|LA|L'|le|la|l'|un|une|ouvrir|désormais)/u)?.[1]
  if (est && bonNom(est) && !/^(?:Ce|Cette|C|Ça|Ca|Cela|Tout|Mon|Ma|On|Il|Elle|Je|Le lieu|La salle)(?!\p{L})/u.test(est)) return enseigne(est)
  const n = net(chez[0] ?? '') || net(cris.filter((x) => !/^PAS |^(?:À|A) /.test(x)).pop() ?? '')
  if (bonNom(n)) return enseigne(n)
  // « le spa le plus insolite : le @beerspaparis »
  const cites = sansCredits(t), compte = cites.match(/(?:adresse de|chez|test[ée]|bienvenue (?:chez|à|au)|\s[àÀ]|\s(?:au|le|la|de))\s@([\w.]{4,40})/u)?.[1] ?? [...cites.matchAll(/@([\w.]{4,40})/g)].pop()?.[1]
  return compte ? nomDuPseudo(compte, t) : ''
}

/** Tous les endroits d'une légende, dans l'ordre. */
export function endroitsDans(brute: string): Endroit[] {
  const t = brute.replace(/[\u00a0\u202f]/g, ' ').replace(/[’`´]/g, "'"), r: Endroit[] = []
  const pins = [...t.matchAll(/📍|📌|🗺️?|(?:^|\n)\s*(?:adresse|lieu|où)\s*:/giu)].map((m) => m.index! + m[0].length)
  let fait = 0
  const mettre = (nom: string, adresse: string, ou: number, sur = false) => { if (nom || adresse) r.push({ titre: nom, adresse: (adresse.includes('(') ? adresse : adresse.replace(/\)/g, '')).replace(/\s+/g, ' ').replace(/\s+,/g, ',').trim(), ou, ...(sur && nom ? { sur } : {}) }) }
  const lire = (m: RegExpMatchArray) => { const cp = m[2] ?? '', ville = net(m[3] ?? ''); return [net(m[1]), [cp, ville || (/^75/.test(cp) ? 'Paris' : /^69/.test(cp) ? 'Lyon' : '')].filter(Boolean).join(' ')].filter(Boolean).join(', ') }
  for (const [k, i] of pins.entries()) {
    if (i < fait) continue
    const suite = t.slice(i, pins[k + 1] ?? i + 260), debutPin = i
    const bout = suite.split(/\n|\s{3,}|(?=#)|(?=[\p{Extended_Pictographic}](?<![\d©®™]))/u).find((x) => x.trim()) ?? ''
    if (MESSAGE_SOCIAL.test(net(bout))) { fait = i + bout.length; continue }
    const a = [...suite.slice(0, Math.max(bout.length + 60, 150)).matchAll(ADRESSE)][0]
    if (a && a.index! < Math.max(bout.length, 90)) {
      const devant = net(suite.slice(0, a.index!).split(/\n/).pop() || suite.slice(0, a.index!)).replace(/\s(?:au|à|situ[ée]e? (?:au|à))$/, '')
      // « 📍@mrtrestaurant 38 rue… », « 📍@chocho by @chef 54 rue… », « 📍 La Table @latable, 3 rue… »
      const pseudo = devant.match(/^@([\w.]{3,40})/)?.[1], nomme = pseudo ? nomDuPseudo(pseudo, t) : devant.replace(/\s*@[\w.]+.*$/, '')
      // « 📍 83 Route de la Gare, 44120 Vertou PALOMANO » : le nom vient parfois après
      const derriere = suite.slice(a.index! + a[0].length).match(/^\s+(\p{Lu}{4,}(?:\s\p{Lu}{2,}){0,3})(?=\s|$|[.,!])/u)?.[1] ?? ''
      // « 📍 Paris 4 (5 rue des Fleurs… » : la ville n'est pas le nom
      const ville = devant && villeDans(devant) === devant ? devant : ''
      mettre(bonNom(nomme) && !ville ? (pseudo ? nomme : enseigne(nomme)) : nomAvant(t.slice(fait, debutPin)) || (bonNom(derriere) ? enseigne(derriere) : ''), ville && !villeDans(lire(a)) ? `${lire(a)}, ${ville}` : lire(a), i, bonNom(nomme) && !ville)
      fait = i + a.index! + a[0].length
      continue
    }
    // « 📍 @bonhomieparis », « 📍 Kozy, Paris 7e », « 📍 Drève de l'aérodrome de Bondues »
    const compte = bout.match(/^\s*@([\w.]{3,40})/)
    if (compte) { mettre(nomDuPseudo(compte[1], t), villeDans(bout.slice(compte[0].length)) || majuscule(compte[1].match(/(paris|lyon|marseille|bordeaux|lille|nantes|toulouse)\d*[._]?$/i)?.[1]?.toLowerCase() ?? ''), i); fait = i + bout.length; continue }
    const x = net(bout.split(/\s{2,}|\s\*|(?<=[a-z\d])\.\s/).filter((y) => y.trim())[0] ?? '')
    if (!x || x.length > 110) continue
    if (new RegExp(`^${VOIE}\\s`, 'iu').test(x)) mettre(nomAvant(t.slice(fait, debutPin)), x, i)
    else {
      const [nom, ...reste] = x.split(/\s*[,|]\s*|\s[-–—:]\s/), ou = reste.join(', ')
      const seul = villeDans(x) === x || /^(?:paris|lyon|france)\b.{0,12}$/i.test(x)
      if (seul) mettre(nomAvant(t.slice(fait, debutPin)), x, i)
      else if (/👉\p{EMod}?\s*[^\n👉📍]{2,60}📍\s*$/u.test(t.slice(fait, debutPin)) && nomAvant(t.slice(fait, debutPin))) mettre(nomAvant(t.slice(fait, debutPin)), x.slice(0, 90), i)
      else if (bonNom(net(nom))) mettre(enseigne(net(nom)), ou.slice(0, 90), i)
    }
    fait = i + bout.length
  }
  // (« Mr. T ⭐️ ⏎ 38 rue de Saintonge 📍 » : l'épingle après l'adresse)
  if (!r.length) fait = 0
  if (!r.length) for (const a of t.matchAll(ADRESSE)) { mettre(nomAvant(t.slice(fait, a.index!)), lire(a), a.index!); fait = a.index! + a[0].length }
  // « 1 @saint_pearl ⏎ 2 @bootcafe », « @toohotelparis - Paris 13e » : une liste de comptes
  if (!r.length) { const l = [...t.matchAll(/(?:^|\n)\W*(?:\d{1,2}\W{0,4}@([\w.]{3,40})[^\S\n]*(?=\n|$)|@([\w.]{3,40})\s?[-–—:]\s?((?:Paris|Lyon|Marseille|Bordeaux|Lille|Nantes|Toulouse|Nice)[^\n]{0,12})(?=\n|$))/g)]; if (l.length > 1) for (const m of l) mettre(nomDuPseudo(m[1] ?? m[2], t), m[3]?.trim() || villeDans(t.replace(/#\S+/g, ' ')) || (/#\S*paris/i.test(t) ? 'Paris' : ''), m.index!) }
  // la même adresse, dite deux fois
  return r.filter((x, i) => r.findIndex((y) => (x.adresse && /\d/.test(x.adresse) && plat(y.adresse).slice(0, 14) === plat(x.adresse).slice(0, 14)) || (y.titre === x.titre && (!x.adresse || y.adresse === x.adresse))) === i)
}

const CREDIT = /(?:[📽🎥📸📷🎬🎞👨👩🧑][^\s@]*|cr[ée]dits?|vid[ée]o|photos?|via|by|par|avec|chef\w*|merci (?:à|aux)?|son insta|follow|suivez?|abonne\S*)\s*(?:de|du|:|à)?\s*$/iu
/** Le nom d'un endroit, quand plusieurs indices se recoupent : le pseudo cité, le nom écrit, le mot-dièse, les guillemets, la première
 *  ligne, celui qui publie. `deja` : ce que la place dans la légende a donné. */
export function nomCroise(brute: string, auteur = '', deja = ''): string {
  const t = brute.replace(/[\u00a0\u202f]/g, ' ').replace(/[’`´]/g, "'"), voix: { nom: string; poids: number }[] = [], cle = (n: string) => plat(n).replace(/^(?:le|la|les|l'|chez|restaurant|resto|pizzeria)\s?/, '').replace(/[^a-z0-9]/g, '')
  const dire = (nom: string, poids: number) => {
    const n = nom.trim(), c = cle(n)
    if (!bonNom(n) || c.length < 2 || COMMUN.test(c) || villeDans(n) === n || PAS_LA_LIGNE.test(n)) return
    const m = voix.find((v) => cle(v.nom) === c || (c.length > 4 && cle(v.nom).startsWith(c)) || (cle(v.nom).length > 4 && c.startsWith(cle(v.nom))))
    // « raclette », déjà dans « Les amis de la raclette » : le même endroit
    const dedans = c.length > 4 && voix.find((v) => cle(v.nom).includes(c))
    if (!m && dedans) return void (dedans.poids += poids / 2)
    if (!m) return void voix.push({ nom: n, poids })
    m.poids += poids
    // le plus complet des deux, sans les capitales criées
    if (n.length > m.nom.length && n.length < 34 && c.startsWith(cle(m.nom))) m.nom = n
  }
  if (deja) dire(deja, 2.5)
  const comptes = [...t.matchAll(/@([\w.]{3,40})/g)].filter((m) => !CREDIT.test(t.slice(Math.max(0, m.index! - 22), m.index!).split('\n').pop()!))
  for (const m of comptes) {
    const avant = t.slice(Math.max(0, m.index! - 24), m.index!), groupe = /@[\w.]+[\s,]*$/.test(avant) || /^[\s,]*@/.test(t.slice(m.index! + m[0].length, m.index! + m[0].length + 4))
    const ecrit = compteAfficheConfirme(t, m[1]) || nomEcrit(m[1], t), lieu = /(?:chez|\bà|\bau|\bdu|\bde|terrasse|adresse|compte\s?:?|insta\s?:?|👉\S*|📲|📍|➡️?)\s*$/iu.test(avant) || /(?:^|\n)\W*$/.test(avant)
    dire(ecrit || nomDuPseudo(m[1], t), (ecrit ? 4 : 1) + (lieu ? 1.5 : 0) + (comptes.length === 1 ? 1 : 0) + (/resto|restaurant|cafe|pizz|bar|bistro|brunch|coffee|hotel|musee|paris|lyon|marseille|bordeaux|lille/i.test(m[1]) ? 1 : 0) - (groupe ? 2.5 : 0))
  }
  for (const m of t.matchAll(/#([\p{L}\d_]{5,40})/gu)) { const e = COMMUN.test(plat(m[1])) ? '' : nomEcrit(m[1].replace(/_/g, ''), t); if (e && (/\s/.test(e) || new RegExp(`[\\p{Ll},]\\s${e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(t))) dire(e, /\s/.test(e) ? 3 : 2) }
  for (const m of t.matchAll(/[«“"]\s*([^»”"\n]{2,40}?)\s*[»”"]/g)) if (/^\p{Lu}|^l[ae]s?\s\p{Lu}/u.test(m[1])) dire(enseigne(m[1]), /restaurant|resto|chez|nouve|table|adresse|ouvert|appelle|bienvenue|direction/i.test(t.slice(Math.max(0, m.index! - 60), m.index!)) ? 3 : 1)
  for (const m of t.matchAll(/(?<!\p{L})([Cc]hez\s(?:(?:le|la|les|l')\s?)?\p{Lu}[\p{L}'-]*(?:\s(?:&\s)?\p{Lu}[\p{L}'-]+){0,3})/gu)) dire(/^C/.test(m[1]) && !/(?:^|\n|[.!?]\s*)$/.test(t.slice(Math.max(0, m.index! - 2), m.index!)) ? enseigne(m[1]) : enseigne(m[1].slice(5)), 2.5)
  const premiere = t.split('\n').map((x) => x.trim()).find((x) => /\p{L}/u.test(x)) ?? '', tete = ligneNom(premiere.split(/\s[-–—|]\s|\s?:\s/)[0])
  if (tete && tete.split(' ').length < 6) dire(tete, 1.5)
  const qui = net(auteur.split(/[|•·]/)[0]).replace(/\s+(?:marseille|paris|lyon|bordeaux|lille|toulouse|nantes|nice|restaurants?|resto|officiel|\d+)(?=\s|$)/giu, '')
  if (qui && !GUIDE.test(auteur)) { if (qui.length > 3 && nomEcrit(qui, t, true)) dire(majuscule(qui), 4); else if (/notre (?:[ée]quipe|restaurant|carte|terrasse|chef|cuisine|menu)|chez nous|nous vous (?:accueill|attend)|(?:on|nous) (?:vous )?(?:attend|ouvre|ouvrons)/i.test(t)) dire(majuscule(qui), 3) }
  // le nom revient dans le texte
  for (const v of voix) { const n = plat(v.nom), fois = plat(t.replace(/[@#]\S+/g, ' ')).split(n).length - 1; if (n.length > 3 && fois > 1) v.poids += 1.5 }
  voix.sort((a, b) => b.poids - a.poids)
  return voix[0] && voix[0].poids >= 2 ? voix[0].nom : deja
}
/** Celui qui publie est un guide, pas l'endroit. */
export const GUIDE = /parisien|guide|food|adresses?|spots?|tasting|media|bons? plans?|manger|(?:^|\s)les paris(?:\s|$)|blog|voyage|travel|carnet|test|avis|resto ?paris|meilleure/i

/** Le nom dit dans la vidéo : « ça se passe au Wonderland », « ça s'appelle Kahio ». */
export const nomDit = (paroles: string): string => {
  const m = paroles.match(/(?:ça se passe|c'est|rendez-vous|allez|foncez|direction|s'appelle|appelle|chez)\s(?:(?:au|chez|à la|à)\s)?((?:(?:Le|La|Les|L')\s?)?\p{Lu}[\p{L}\d'&-]{2,}(?:\s\p{Lu}[\p{L}\d'&-]+){0,3})/u)
  return m && bonNom(m[1]) && !villeDans(m[1]) ? enseigne(m[1]) : ''
}
/** « wonderlandbrunchy_louvre vient d'ouvrir » : un compte cité sans son @. */
export const compteCite = (t: string) => { const m = sansCredits(t).match(/(?:^|\s)@?([a-z0-9]+(?:[._][a-z0-9]+)+)(?=[\s,!.]|$)/); return m && !/\.(?:com|fr|net|org|eu)$/.test(m[1]) ? nomDuPseudo(m[1], t) : '' }

/** « @Bœuf & Beurre c'est validé » : TikTok écrit le nom du compte cité, pas son pseudo. */
export function compteNomme(t: string): string { const m = t.replace(/[’`´]/g, "'").match(/@((?:(?:Le|La|Les|L'|Chez)\s?)?\p{Lu}[\p{L}\d'-]+(?:\s(?:&\s)?[\p{L}\d'-]+){0,4}?)(?=\s*(?:\p{Extended_Pictographic}|[,!.\n#(\[|]|$)|\s{2}|\s(?:c'est|est|vous|je|on|qui|pour|et moi)\s)/u); return m && bonNom(net(m[1])) ? enseigne(net(m[1])) : '' }

/** Un nom propre que ses mots-dièse répètent : « … traiteur halal Maison Dahrène … #maisondahrene ». */
export function nomParDiese(legende: string): string {
  const t = legende.replace(/[’`´]/g, "'"), mots = [...t.replace(/#\S+/g, (x) => ' '.repeat(x.length)).matchAll(/[\p{L}\d'&-]+/gu)]
  for (const m of t.matchAll(/#([\p{L}\d_]{5,40})/gu)) {
    const h = plat(m[1]).replace(/_/g, '').replace(/(?:paris|lyon|lille|marseille|bordeaux|toulouse|nantes|nice)$/, '')
    if (h.length < 5) continue
    for (let i = 0; i < mots.length; i++) for (let n = 1; n < 5 && i + n <= mots.length; n++) {
      const de = mots[i].index!, a = mots[i + n - 1].index! + mots[i + n - 1][0].length, s = t.slice(de, a)
      // « SI T'AIMES LA VIANDE … #viande » : un mot crié parmi d'autres n'est pas une enseigne
      if (n === 1 && s === s.toUpperCase() && [mots[i - 1], mots[i + 1]].some((x) => x && x[0].length > 1 && x[0] === x[0].toUpperCase() && /\p{L}/u.test(x[0]))) continue
      if (/^\p{Lu}/u.test(s) && !/[.,!?\n]/.test(s) && plat(s).replace(/[^a-z0-9]/g, '') === h && (n > 1 || !/^(?:[.!?\n]\s*)?$/.test(t.slice(Math.max(0, de - 2), de))) && bonNom(s) && !villeDans(s) && !/\s(?:des|les|de|du)\s$/.test(t.slice(Math.max(0, de - 5), de))) return enseigne(s)
    }
  }
  return ''
}
