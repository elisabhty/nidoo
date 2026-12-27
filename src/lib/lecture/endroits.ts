// Les endroits d'une légende : « 📍Immersion - 106 rue Montmartre 75002 », « 📍 @bonhomieparis », « 📝Nom du restaurant : Kafkaf ». Un nom et
// une adresse, seulement s'ils sont écrits, dits, ou tagués par la personne qui a posté.
import './ancien'
import { accentuer } from '../accents'
import { sansEmojis, sansHashtags } from './legende'
import { enNom, majuscule, plat } from './texte'

export type Endroit = { titre: string; adresse: string; ou: number }
const VOIE = `(?:${'rue|r\\.|avenue|av\\.?|ave\\.?|boulevard|boul\\.?|bd\\.?|blvd|place|pl\\.|quai|route|rte|chemin|ch\\.|impasse|all[ée]es?|all\\.|cours|esplanade|square|passage|pass\\.|faubourg|fbg|rond-point|sentier|villa|cit[ée]|porte|dr[èe]ve|galerie|parvis|promenade|mail|voie|carrefour'.split('|').map((v) => `[${v[0].toUpperCase()}${v[0]}]${v.slice(1)}`).join('|')})`
/** « 106 rue Montmartre », « 30 bis, avenue X, 75019 Paris », « 1 Place de la Concorde - Paris 1er ». */
const ADRESSE = new RegExp(String.raw`(?<![\d€.,])(\d{1,4}(?:\s?[-/]\s?\d{1,4})?\s?(?:bis|ter|[A-D](?=[\s,]))?,?\s{1,2}${VOIE}\s[^\n📍|#@(]{2,60}?)(?=\s*(?:,|\s[-–—•]\s|\s\d{5}(?!\d)|\n|$|[|#@(!?]|\.\s|\.$|\p{Extended_Pictographic}|(?<!\s(?:de|du|d'|la|le|des))\s(?:Paris|Lyon|Lille|Marseille|Bordeaux|Nantes|Toulouse|Nice|Rennes|Strasbourg|Montpellier)(?!\p{L})))(?:[\s,•–—-]*(\d{5})(?!\d))?(?:[^\S\n,•–—-]*[,•–—-]?[^\S\n]*(?:à\s)?((?!France)(?:(?:Le|La|Les|Saint|Sainte|St|L')\s?)?\p{Lu}[\p{L}'-]+(?:\s(?:sur|sous|en|le|la|les|l[eè]s|de|du)\s\p{Lu}[\p{L}'-]+)?(?:\s\d{1,2}(?!\.\s|\d|\s?[)/]\s)\s?(?:er|e|[èe]me|ᵉ)?(?!\d))?))?`, 'gu')
const VILLES = /(?:^|[^\p{L}])(Paris(?:\s\d{1,2}(?:\s?(?:er|e|[èe]me))?(?!\d))?|Lyon(?:\s\d(?:er|e|[èe]me)?)?|Marseille|Bordeaux|Lille|Nantes|Toulouse|Nice|Rennes|Strasbourg|Montpellier|Grenoble|Rouen|Annecy|Dijon|Reims|Tours|Angers|Nancy|Metz|Le Havre|Saint-Malo|Biarritz|Avignon|Versailles|Cannes|Aix-en-Provence|Londres|Bruxelles|Barcelone|Rome|Lisbonne|Madrid|Amsterdam|Berlin|Marrakech|Dubaï|New York)(?!\p{L})/u
export const villeDans = (t: string) => t.match(VILLES)?.[1] ?? ''
const SUFFIXE_COMPTE = /[._]?(?:paris\d*|lyon|marseille|bordeaux|lille|nantes|toulouse|nice|france|fr|officiel|official|off|resto|restaurant|restaurants|cafe|coffee|brunch|food|shop)$/i
/** « @bonhomieparis » → « Bonhomie », « il.etait.un_burger » → « Il etait un burger ». */
export function nomDuCompte(c: string): string {
  let n = c.replace(/^@/, '').replace(/[._]+$/, '')
  for (let k = 0; k < 2; k++) { const x = n.replace(SUFFIXE_COMPTE, ''); if (x.length < 3 || x === n) break; n = x }
  return majuscule(n.replace(/[._]+/g, ' ').trim())
}
const net = (t: string) => sansEmojis(sansHashtags(t)).replace(/^(?:adresse|lieu|o[ùu]|address|nom du (?:restaurant|lieu|resto)|restaurant|resto)\s*:\s*/i, '').replace(/^[\s\-–—:,;.|•*]+|[\s\-–—:,;.…|•*(]+$/g, '').replace(/\s+/g, ' ')
const PAS_UN_NOM = /^(?:adresse|adresses|lieu|o[ùu]|ici|paris|france|au|[àa]|et|une?|le|la|les|dans|r[ée]servation|m[ée]tro|infos?|horaires?|tarifs?|prix|ouvert|collab.*|invitation|partenariat|\d.*|plusieurs adresses?|nouvelle adresse|[àa] tester|bonne adresse|situ[ée]e?|on se retrouve|rdv|direction)$/i
const bonNom = (n: string) => n.length > 1 && n.length < 52 && /\p{L}{2}/u.test(n) && !PAS_UN_NOM.test(n) && n.split(' ').length < 9 && !/[!?]|https?:/.test(n)
/** Un nom crié (« LAZY DAY BRUNCH ») s'écrit comme un nom ; un nom écrit normalement reste. */
const enseigne = (n: string) => { const x = accentuer(n); return (x === x.toUpperCase() ? enNom(x) : majuscule(x)).replace(/^(?:le resto|le restaurant|restaurant|chez)\s(?=\p{Lu}\p{L}+\s?$)/iu, (m) => (/^chez/i.test(m) ? m : '')).replace(/\s(?:à|a)\s\p{Lu}[\p{L}'-]+$/u, '').replace(/(?<=\s)(?:De|Des|Du|La|Le|Les|Et|Aux?|D'|L')(?=\s|\p{Lu})/gu, (m) => m.toLowerCase()) }

/** « Jeu de Paume », pas « Possibilité de réserver » : ses mots ont leur majuscule. */
const enNoms = (t: string) => { const m = t.split(/[\s'’-]+/).filter((x) => x.length > 3), g = m.filter((x) => /^\p{Lu}/u.test(x)).length; return m.length > 0 && g / m.length >= 0.6 }
/** Le nom d'un endroit, dans le texte qui le précède : « Nom du restaurant : X », « ☕️LAZY DAY BRUNCH Brunch très… », « bienvenue chez Kahio ». */
function nomAvant(t: string): string {
  // « @Braise & Beurre c'est validé 📍 » : le nom du compte, en entier
  const cite = compteNomme(t)
  if (/\s(?:&\s)?\p{Lu}/u.test(cite)) return cite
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
  const compte = [...t.matchAll(/@([\w.]{4,40})/g)].pop()?.[1]
  return compte ? nomDuCompte(compte) : ''
}

/** Tous les endroits d'une légende, dans l'ordre. */
export function endroitsDans(brute: string): Endroit[] {
  const t = brute.replace(/[\u00a0\u202f]/g, ' ').replace(/[’`´]/g, "'"), r: Endroit[] = []
  const pins = [...t.matchAll(/📍|📌|🗺️?|(?:^|\n)\s*(?:adresse|lieu|où)\s*:/giu)].map((m) => m.index! + m[0].length)
  let fait = 0
  const mettre = (nom: string, adresse: string, ou: number) => { if (nom || adresse) r.push({ titre: nom, adresse: (adresse.includes('(') ? adresse : adresse.replace(/\)/g, '')).replace(/\s+/g, ' ').replace(/\s+,/g, ',').trim(), ou }) }
  const lire = (m: RegExpMatchArray) => { const cp = m[2] ?? '', ville = net(m[3] ?? ''); return [net(m[1]), [cp, ville || (/^75/.test(cp) ? 'Paris' : /^69/.test(cp) ? 'Lyon' : '')].filter(Boolean).join(' ')].filter(Boolean).join(', ') }
  for (const [k, i] of pins.entries()) {
    if (i < fait) continue
    const suite = t.slice(i, pins[k + 1] ?? i + 260), debutPin = i
    const bout = suite.split(/\n|\s{3,}|(?=#)|(?=[\p{Extended_Pictographic}](?<![\d©®™]))/u).find((x) => x.trim()) ?? ''
    const a = [...suite.slice(0, Math.max(bout.length + 60, 150)).matchAll(ADRESSE)][0]
    if (a && a.index! < Math.max(bout.length, 90)) {
      const devant = net(suite.slice(0, a.index!).split(/\n/).pop() || suite.slice(0, a.index!)).replace(/\s(?:au|à|situ[ée]e? (?:au|à))$/, '')
      // « 📍 83 Route de la Gare, 44120 Vertou PALOMANO » : le nom vient parfois après
      const derriere = suite.slice(a.index! + a[0].length).match(/^\s+(\p{Lu}{4,}(?:\s\p{Lu}{2,}){0,3})(?=\s|$|[.,!])/u)?.[1] ?? ''
      // « 📍 Paris 4 (5 rue des Fleurs… » : la ville n'est pas le nom
      const ville = devant && villeDans(devant) === devant ? devant : ''
      mettre(bonNom(devant) && !ville ? enseigne(devant) : nomAvant(t.slice(fait, debutPin)) || (bonNom(derriere) ? enseigne(derriere) : ''), ville && !villeDans(lire(a)) ? `${lire(a)}, ${ville}` : lire(a), i)
      fait = i + a.index! + a[0].length
      continue
    }
    // « 📍 @bonhomieparis », « 📍 Kozy, Paris 7e », « 📍 Drève de l'aérodrome de Bondues »
    const compte = bout.match(/^\s*@([\w.]{3,40})/)
    if (compte) { mettre(nomDuCompte(compte[1]), villeDans(bout.slice(compte[0].length)) || majuscule(compte[1].match(/(paris|lyon|marseille|bordeaux|lille|nantes|toulouse)\d*[._]?$/i)?.[1]?.toLowerCase() ?? ''), i); fait = i + bout.length; continue }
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
  if (!r.length) for (const a of t.matchAll(ADRESSE)) { mettre(nomAvant(t.slice(fait, a.index!)), lire(a), a.index!); fait = a.index! + a[0].length }
  // la même adresse, dite deux fois
  return r.filter((x, i) => r.findIndex((y) => (x.adresse && plat(y.adresse).slice(0, 14) === plat(x.adresse).slice(0, 14)) || (!x.adresse && y.titre === x.titre)) === i)
}

/** Le nom dit dans la vidéo : « ça se passe au Wonderland », « ça s'appelle Kahio ». */
export const nomDit = (paroles: string): string => {
  const m = paroles.match(/(?:ça se passe|c'est|rendez-vous|allez|foncez|direction|s'appelle|appelle|chez)\s(?:(?:au|chez|à la|à)\s)?((?:(?:Le|La|Les|L')\s?)?\p{Lu}[\p{L}\d'&-]{2,}(?:\s\p{Lu}[\p{L}\d'&-]+){0,3})/u)
  return m && bonNom(m[1]) && !villeDans(m[1]) ? enseigne(m[1]) : ''
}
/** « wonderlandbrunchy_louvre vient d'ouvrir » : un compte cité sans son @. */
export const compteCite = (t: string) => { const m = t.match(/(?:^|\s)@?([a-z0-9]+(?:[._][a-z0-9]+)+)(?=[\s,!.]|$)/); return m && !/\.(?:com|fr|net|org|eu)$/.test(m[1]) ? nomDuCompte(m[1]) : '' }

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
