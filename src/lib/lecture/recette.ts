// La page d'un livre de cuisine, la fiche de Mamie, une capture d'écran → une vraie recette de l'appli : ses ingrédients, ses étapes au
// tutoiement (« Épluchez », « Éplucher » → « Épluche »), son temps. Rien ne s'invente : ce qui n'est pas écrit n'y est pas.
import './ancien'
import { verbeDe } from './verbes'
import { corrigerArticle } from '../courses'
import { dArgent } from '../facture'
import type { IngredientEcrit, RecetteEcrite } from '../types'
import { lignesDe, lignesDuTexte, majuscule, plat, sansCrier, sansPossessif, suivies, type Ligne, type Morceau } from './texte'

const UNITE: [RegExp, string][] = [
  [/^(?:kilos?|kilogrammes?|kgs?)\b/i, 'kg'], [/^(?:grammes?|gr?)\b\.?/i, 'g'], [/^(?:millilitres?|ml)\b/i, 'ml'], [/^(?:centilitres?|cl)\b/i, 'cl'], [/^(?:litres?|l)\b/i, 'l'],
  [/^(?:c(?:uill[èe]res?|uil)?\.?\s*(?:(?:à|a)\.?\s*s(?:oupe)?|soupe)\.?|c\.\s?s\.?|cs|càs|cas)(?=\s|$)/i, 'cas'], [/^(?:c(?:uill[èe]res?|uil)?\.?\s*(?:à|a)?\.?\s*c(?:af[ée])?\.?|cc|càc|cac)(?=\s|$)/i, 'cac'],
  [/^gousses?\b/i, 'gousse'], [/^tranches?\b/i, 'tranche'], [/^(?:bottes?|bouquets?)\b/i, 'botte'], [/^rouleaux?\b/i, 'rouleau'], [/^boules?\b/i, 'boule'], [/^pots?\b/i, 'pot'], [/^bo[îi]tes?\b/i,'boite'], [/^sachets?\b/i,'sachet'], [/^paquets?\b/i,'paquet'], [/^barquettes?\b/i,'barquette'], [/^bouteilles?\b/i,'bouteille'], [/^pinc[ée]es?\b/i,'pincee'],
]
const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 0.33, '⅔': 0.67, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875, '⅕': 0.2, '⅙': 0.17 }
const PLACARD = /\b(?:sel|poivre|huile|sucre|farine|levure|vinaigre|cannelle|cumin|paprika|curry|curcuma|muscade|epices?|herbes de provence|bicarbonate|maizena|gingembre|vanille)\b/
const PUCE = /^[\s•·*\-–—▢☐□○●▪►✓]+/
const QUANTITE = /^(?:(\d+(?:[.,]\d+)?)(?!\d*\/\d)\s*)?([½¼¾⅓⅔⅛⅜⅝⅞⅕⅙]|\d\/\d)?\s*(?:(?:à|-)\s*\d+(?:[.,]\d+)?\s*)?/

/** « un demi-litre de lait », « 1/4 de litre de crème », « 1 l et demi d'eau » → des chiffres et une unité ; « un peu d'eau », « quelques
 *  feuilles de basilic » : on en a, sans compter (Elisa, 27 déc., sur de vraies pages : « 0,25 Litre de lait », « 1 Peu d'eau »). */
const enChiffres = (t: string) => t
  .replace(/^(?:une?\s+)?demi[- ]?(?=(?:litre|kilo|sachet|cuill|citron|oignon|baguette|verre|tasse))/i, '1/2 ').replace(/^(?:un|1)\s+quart\s+(?=de?\b|d['’])/i, '1/4 ').replace(/^(?:trois|3)\s+quarts?\s+(?=de?\b|d['’])/i, '3/4 ')
  .replace(/^(\d\/\d|[½¼¾⅓⅔⅛⅜⅝⅞⅕⅙])\s+de\s+(?=(?:litre|kilo))/i, '$1 ').replace(/^(\d+)\s*(l|litres?|kg|kilos?)\s+et\s+demie?\s+/i, '$1,5 $2 ')
  .replace(/^(?:une?\s+|1\s+)?(dizaine|douzaine|quinzaine|vingtaine|trentaine)\s+(?:de\s+|d['’]\s?)/i, (_, n: string) => `${{ dizaine: 10, douzaine: 12, quinzaine: 15, vingtaine: 20, trentaine: 30 }[n.toLowerCase() as 'dizaine']} `)
  .replace(/^(?:un|1)\s+peu\s+(?:de\s+|d['’]\s?)/i, '').replace(/^quelques?\s+(?:(?:feuille|brin|goutte|tige|branche|pluche|morceau|grain)[sx]?\s+(?:de\s+|d['’]\s?))?/i, '')
/** « 1,2 kg de pommes de terre » → 1,2 · kg · Pommes de terre. */
export function ingredientDe(ligne: string): IngredientEcrit {
  // (« 3 pommes   1,20 € » : ce qu'elles ont coûté n'est pas dans leur nom ; « farine (sans gluten) », si : c'est ce qui compte)
  let t = enChiffres(ligne.replace(PUCE, '').replace(/\b(soupe|caf[ée])(?=de\s|d['’])/gi,'$1 ').trim()).replace(/^une?\s+(?=\S)/i, '1 ').replace(/\s*[-–:]?\s+\d+(?:[.,]\d{1,2})?\s?€\s*$/, '').replace(/\s*\(\s*(sans (?:gluten|lactose|sucre|sel|lait|[œo]eufs?|alcool)(?: ajout[ée])?|v[ée]g[ée]tale?s?|demi-sel)\s*\)/iu, ' $1'), qty = 0, unit = ''
  const m = t.match(QUANTITE)
  if (m && (m[1] || m[2])) {
    const f = m[2] ? FRACTIONS[m[2]] ?? Number(m[2][0]) / (Number(m[2][2]) || 1) : 0
    qty = Math.round(((m[1] ? Number(m[1].replace(',', '.')) : 0) + f) * 100) / 100
    t = t.slice(m[0].length)
    // (« ⅛ l de lait » : 125 ml, pas 0,13 l)
    const huitieme = ((m[1] ? Number(m[1].replace(',', '.')) : 0) + f) * 1000
    if (huitieme % 10 && huitieme % 125 === 0 && /^(?:litres?|l)\b/i.test(t)) { qty = huitieme; t = t.replace(/^(?:litres?|l)\b/i, 'ml') }
  }
  // « 1 boîte de tomates concassées (400 g) » : le poids dit plus que la boîte
  const poids = t.match(/\((\d+(?:[.,]\d+)?)\s*(kg|g|cl|ml|l)\b[^)]*\)/i)
  if (qty && poids && /^(?:bo[îi]tes?|bocal|sachets?|briques?|paquets?|barquettes?|conserves?)\b/i.test(t)) return { nom: majuscule(court(sansArticle(t.replace(/^\S+\s+/, '').replace(poids[0], '')))), qty: Math.round(qty * Number(poids[1].replace(',', '.')) * 100) / 100, unit: poids[2].toLowerCase(), placard: false }
  if (qty) for (const [r, u] of UNITE) if (r.test(t)) { unit = u; t = t.replace(r, ''); break }
  // une pincée, un filet, un sachet de levure : on en a, sans compter
  const peu = /^(?:pinc[ée]es?|poign[ée]es?|blocs?|filets?(?=\s+d['’]huile|\s+de (?:citron|vinaigre|sauce|miel))|noix|noisettes?|sachets?|brins?|branches?|feuilles?|bo[îi]tes?|briques?|paquets?|zestes?|morceaux?)\s+(?:de |d['’])/i
  if (qty && !unit && peu.test(t)) { if (/^(?:pinc|poign|filet|noi|zeste)/i.test(t)) qty = 0; t = t.replace(peu, '') }
  if (qty && !unit) unit = 'pce'
  // (« Œuts », mal lu : le catalogue des courses connaît le bon mot)
  // (« beurre non salé, ramolli » : le geste n'est pas dans le nom)
  const lu = court(sansArticle(t.replace(/\s*\([^)]*\)/g, '').replace(/,\s+(?:(?:bien|finement|grossièrement|très)\s+)?(?:\p{L}+(?:és?|ées?|is?|ies?|us?|ues?|ites?)(?![\p{L}])|en\s|à\s(?:température|soupe)|au goût|pour\s).*$/iu, ''))), nom = majuscule(/\s/.test(lu) ? lu : corrigerArticle(lu))
  return { nom, qty, unit, placard: PLACARD.test(plat(nom)) && !/^(?:g|kg)$/.test(unit) || /^(?:sel|poivre|huile|sucre|farine|levure)/.test(plat(nom)) }
}
/** Soixante lettres au plus, sans couper un mot. */
const court = (t: string) => (t.length <= 60 ? t : t.slice(0, 61).replace(/\s+\S*$/, '').replace(/[\s,;:.]+$/, ''))
const sansArticle = (t: string) => t.trim().replace(/^(?:de la |de l['’]|du |des |de |d['’]|la |le |les |l['’])\s*/i, '').replace(/[\s,;:.]+$/, '').trim()

// ───── « Épluchez », « Éplucher » → « Épluche » ─────
const IRREGULIERS: Record<string, string> = { refaire: 'refais', refaites: 'refais', lier: 'lie', liez: 'lie', oter: 'ôte', otez: 'ôte', maintenir: 'maintiens', retenir: 'retiens', tenir: 'tiens', repandre: 'répands', suspendre: 'suspends', fendre: 'fends', detendre: 'détends', rendre: 'rends', rabattre: 'rabats', reprendre: 'reprends', reprenez: 'reprends', confire: 'confis', confisez: 'confis', faire: 'fais', faites: 'fais', faite: 'fais', mettre: 'mets', mettez: 'mets', battre: 'bats', battez: 'bats', cuire: 'fais cuire', cuisez: 'fais cuire', fondre: 'fais fondre', bouillir: 'fais bouillir', prendre: 'prends', prenez: 'prends', servir: 'sers', servez: 'sers', reduire: 'réduis', reduisez: 'réduis', petrir: 'pétris', petrissez: 'pétris', finir: 'finis', finissez: 'finis', remplir: 'remplis', remplissez: 'remplis', aplatir: 'aplatis', aplatissez: 'aplatis', degarnir: 'dégarnis', sortir: 'sors', sortez: 'sors', prevoir: 'prévois', prevoyez: 'prévois', ouvrir: 'ouvre', ouvrez: 'ouvre', couvrir: 'couvre', couvrez: 'couvre', recouvrir: 'recouvre', recouvrez: 'recouvre', remettre: 'remets', remettez: 'remets', etendre: 'étends', etendez: 'étends', repartir: 'répartis', garnir: 'garnis', refroidir: 'laisse refroidir', tiedir: 'laisse tiédir', epaissir: 'laisse épaissir', farcir: 'farcis', rotir: 'fais rôtir', blanchir: 'blanchis', attendre: 'attends', attendez: 'attends', poursuivre: 'poursuis', poursuivez: 'poursuis', suivre: 'suis', dissoudre: 'fais dissoudre', disposer: 'dispose', obtenir: 'obtiens', peler: 'pèle', pelez: 'pèle', emietter: 'émiette', peser: 'pèse', pesez: 'pèse', jeter: 'jette', jetez: 'jette', lever: 'lève', enlever: 'enlève', enlevez: 'enlève', relever: 'relève', relevez: 'relève', prelever: 'prélève', prelevez: 'prélève', recuperer: 'récupère', recuperez: 'récupère', refrigerer: 'réfrigère', refrigerez: 'réfrigère', parsemer: 'parsème', parsemez: 'parsème', prechauffer: 'préchauffe', amener: 'amène', amenez: 'amène', achever: 'achève', achevez: 'achève', secher: 'sèche', sechez: 'sèche', regler: 'règle', reglez: 'règle', incorporer: 'incorpore', enduire: 'enduis', saisir: 'saisis', saisissez: 'saisis', garnissez: 'garnis', repartissez: 'répartis', farcissez: 'farcis', blanchissez: 'blanchis', elargir: 'élargis', cueillir: 'cueille', mixer: 'mixe' }
const CLITIQUE = /^(.+?)-(le|la|les|en|y)$/i
/** Le verbe au tutoiement, ou null si ce n'en est pas un. */
export function tutoyer(mot: string): string | null {
  const c = mot.match(CLITIQUE), v = c ? c[1] : mot, p = plat(v), ir = IRREGULIERS[p]
  let r: string | null = ir ?? null
  if (!r && p.length > 4 && /(ez|er)$/.test(p) && !/^(hiver|cuiller|quartier|panier|dernier|premier|entier|laurier|assez|chez|papier|poivrier|saladier|beurrier|leger|boulanger|verger|fraisier|tablier|mortier)$/.test(p)) {
    // « choisissez » → « choisis », « remplissez » → « remplis » ; « glissez », lui, reste « glisse »
    // (« laissez », « baissez », « tapissez » sont des verbes en -er : « lais mijoter », lu dans une vraie recette le 27 déc.)
    const dire = (x: string) => (c ? `${x}-${c[2]}` : x)
    if (/issez$/.test(p) && !/[aeo]issez$|^(?:gl|pl|l|h|v|dev|rev|t|p|cr|tap|rat|coul|esqu|met)issez$/.test(p)) return dire(`${v.slice(0, -4)}s`)
    // « étendez » → « étends », « maintenez » → « maintiens », « rabattez » → « rabats », « produisez » → « produis »
    if (/(?:tend|fend|pend|vend|scend|pand|rend|tord|mord|fond|perd)ez$/.test(p)) return dire(`${v.slice(0, -2)}s`)
    if (/[tv]enez$/.test(p)) return dire(`${v.slice(0, -4)}iens`)
    if (/(?:batt|mett)ez$/.test(p)) return dire(`${v.slice(0, -3)}s`)
    if (/duisez$/.test(p)) return dire(`${v.slice(0, -2)}`)
    r = v.slice(0, -2)
    // « plongez » → « plonge », « commencez » → « commence »
    r += 'e'
    r = r.replace(/([oa])ye$/, '$1ie').replace(/uye$/, 'uie').replace(/ç(?=e$)/, 'c').replace(/gee$/, 'ge')
    // « répétez » → « répète », « levez » → « lève », « rappelez » → « rappelle »
    if (/(?:app|fic|ruiss|amonc)ele$|(?:^|re|pro)jete$|(?:feuill|paqu|épouss|étiqu)ete$/.test(r)) r = r.replace(/([lt])e$/, '$1$1e')
    else r = r.replace(/[eé]((?:[bcdfgpt][lr]|ch|gn|gu|qu|[bcdfglmnprstvz])e)$/, 'è$1')
  }
  if (!r) return null
  return c ? `${r}-${c[2]}` : r
}
const UNE_FOIS = /(^|[.;:!]\s+|,\s+(?:puis\s+|et\s+)?|\s(?:puis|et|ou)\s+)([\p{L}]+(?:-(?:le|la|les|en|y))?)(?=[\s,.;:!]|$)/giu
/** « Les faire revenir » → « Faire-les revenir », « et les couper » → « et couper-les » : le pronom passe derrière, le verbe se tutoie ensuite. */
const pronoms = (t: string) => t.replace(/(^|[.;:!]\s+|,\s+|\s(?:puis|et|ou)\s+)((?:les|le|la|y)\s+|l['’]\s?)(\p{Ll}{2,}(?:er|ir|re))(?=[\s,.;:!]|$)/giu, (tout, avant: string, q: string, v: string) => { const p = q.trim(); return tutoyer(v) ? `${avant}${/^\p{Lu}/u.test(p) ? majuscule(v) : v}-${/^l['’]$/i.test(p) ? 'le' : p.toLowerCase()}` : tout })
const VOUS: Record<string, string> = { pouvez: 'peux', voulez: 'veux', avez: 'as', devez: 'dois', etes: 'es', allez: 'vas', faites: 'fais', dites: 'dis', aurez: 'auras', verrez: 'verras', pourrez: 'pourras', obtenez: 'obtiens', servez: 'sers', mettez: 'mets', savez: 'sais', voyez: 'vois', prenez: 'prends', tenez: 'tiens' }
/** « si vous souhaitez » → « si tu souhaites », « vous n'avez » → « tu n'as », « je vous conseille » → « je te conseille », « munissez-vous » → « munis-toi ». */
const enTu = (t: string) => t.replace(/\b([Vv])ous (ne |n['’]|en |y |les |le |la |l['’])?(\p{L}+(?:ez|tes))(?!\p{L})/gu, (_, v: string, x: string | undefined, m: string) => `${v === 'V' ? 'Tu' : 'tu'} ${x ?? ''}${VOUS[plat(m)] ?? m.replace(/ez$/, 'es')}`)
  .replace(/\b([Mm])unissez-vous\b/g, '$1unis-toi').replace(/(\p{L}+ez)-vous\b/gu, (m, v: string) => (tutoyer(v) ? `${tutoyer(v)}-toi` : m)).replace(/\b(je|on|nous|pour|de|il|elle|cela|ça) vous (?=\p{L})/giu, '$1 te ')
export function auTutoiement(brute: string): string {
  const phrase = pronoms(enTu(brute)), t = phrase.replace(UNE_FOIS, (tout, avant: string, mot: string, ou: number) => {
    // « faites cuire », « laisser mijoter » : le deuxième verbe reste à l'infinitif ; un infinitif au milieu (« pour lier et cuire ») aussi
    const infinitif = /(er|ir|re)$/i.test(mot), debut = ou === 0 || /[.;:!]/.test(avant)
    if (infinitif && !debut && !/^\s*(?:[\p{L}-]*(?:er|ir|re)|lorsque?|quand|une fois|des|pendant|pour (?:une?|la|le|les)|apres|dans|sur|a|au|en|ensuite|enfin|puis|avec)\b/iu.test(plat(phrase))) return tout
    const v = tutoyer(mot)
    return v ? avant + (/^\p{Lu}/u.test(mot) ? majuscule(v) : v) : tout
  })
  return majuscule(sansPossessif(t, true).replace(/\b[Ee]nfourne (?:pour |pendant |environ )*(\d+\s*(?:h|heures?|min(?:utes?)?|mn)(?:\s*\d+)?(?:\s*min)?)/g, 'fais cuire $1 au four').replace(/^E(?=(?:minc|pluch|cras|goutt|tal|queut|paissi|vid|mietti|cum|bouillant)e)/, 'É').replace(/\bune? (?=1 \p{L})/gu, '').replace(/\bne (\p{L}+er) pas\b/gu, (m, v: string) => (tutoyer(v) ? `ne ${tutoyer(v)} pas` : m)).replace(/\bvotre\b/g, 'ton').replace(/\bvos\b/g, 'tes').replace(/\bvous (aid|assur|serv|munis)(?=ant\b|sant\b)/g, (_, v: string) => `${/^a/.test(v) ? "t'" : 'te '}${v}`).replace(/\ben vous (?=\p{L}+ant\b)/gu, 'en te ').replace(/\bvous\b/g, 'tu').replace(/(\d+)\s*(?:minutes?|mn|min\.)(?![\p{L}])/giu, '$1 min').replace(/\b(\d+)\s*heures?\b/gi, '$1 h').replace(/\b(\d+)\s?h\s(\d{2})\b/g, '$1h$2').replace(/(\d)\s?°\s?C?(?!\p{L})/gu, '$1 °C').replace(/(\d{2,3})\s?C(?![\p{L}\d])/gu, '$1 °C').replace(/°C(?=\d)/g, '°C, ').replace(/(^|[.!]\s)[Ff]our (?:à )?(\d+ °C),? /g, '$1Fais cuire au four à $2, ')).trim()
}

/** « Gateau », « Creme » : l'accent que l'écriture à la main perd. */
const accents = (t: string) => t.replace(/\bGateau/g, 'Gâteau').replace(/\bgateau/g, 'gâteau').replace(/\b([Cc])repe/g, '$1rêpe').replace(/\b([Cc])reme/g, '$1rème').replace(/\b([Pp])ates\b/g, '$1âtes')
const EN_CUISINE = /melang|\bajout(?!\S* au panier)|\bvers(?:e|er|ez)\b|\bcui(?:re|s|t|sson|sez)\b|\bfour\b|enfourn|\bmix(?:e|er|ez)\b|fouett|mijot|\bserv(?:ir|ez)\b|petri|incorpor/
const ING = /^(?:les )?ingr[ée]dients?\b|^(?:ce qu['’])?il (?:vous |te |nous )?faut\b|^liste des ingr/i
const PREP = /^(?:la )?(?:comment (?:faire|on fait|proc[ée]der)|c['’]est parti|on y va|[àa] (?:toi|vous) de jouer|en cuisine|pr[ée]paration|recette|[ée]tapes?|r[ée]alisation|instructions?|m[ée]thode|progression|d[ée]roul[ée])\b(?!\s*:?\s*\d+\s*(?:min|h))/i
const FIN = /^(?:conseils?|astuces?|le conseil|bon app[ée]tit|note[sz]?\b|le petit plus|variantes?|valeurs? nutri|imprimer|partager|commentaires?|vous aimerez)/i
const INFOS = /\b(?:pour \d+|\d+\s*pers|personnes?|parts?\b|\d\s?portions?\b|pr[ée]paration\s*:|cuisson\s*:|repos\s*:|temps|difficult|facile|moyen|co[ûu]t)\b/i
const compte = (t: string) => { const m = PUCE.exec(t); const x = m ? t.slice(m[0].length) : t; return /^(?:\d|[½¼¾⅓⅔⅛⅜⅝⅞⅕⅙]|une? )/i.test(x) && x.length < 70 && !/^\d+\s*[.)]\s/.test(x) && !/^\d+\s*(?:min|h\b|pers|parts?\b|portions?\b)/i.test(x) && !/€|^\d{1,3}\s+[–—-]\s|\b\d{5}\b/.test(x) && !/[.!]$/.test(x) && !debutEtape(x) }
const etapeNo = (t: string) => /^(?:[ée]tape\s*)?\d{1,2}\s*[.)°:/-]?\s*$/i.test(t) || /^[ée]tape\s*\d+/i.test(t)
// « 1. Éplucher », « 2) Verser », et « 1 Éplucher et émincer » (le chiffre est en gras, sans point)
const debutEtape = (t: string) => /^\d{1,2}\s*[.)-]\s*[^\d\s]/.test(t) || (/^\d{1,2}\s+\p{Lu}/u.test(t) && verbe(t.replace(/^\d{1,2}\s+/, '')))
// ce qui est déjà au tutoiement (« Mélange le beurre ») : aucun de ces mots ne commence un ingrédient
const DEJA = /^(?:ajoute|assaisonne|bats|beurre|coupe|couvre|cuis|decoupe|deglace|depose|dispose|dresse|ecrase|egoutte|eminc?e|enfourne|enrobe|epluche|etale|etends|fais|farine|faconne|fixe|forme|fouette|garnis|huile|incorpore|laisse|lave|mange|mele|melange|mets|mixe|mouille|nappe|passe|pele|petris|place|poele|porte|pose|poursuis|prechauffe|prends|prepare|presse|rape|realise|reduis|reserve|retourne|rince|roule|sale|saupoudre|sers|sors|taille|tranche|transvase|trempe|verse|hache|chauffe|remue|recouvre|repartis|separe|creuse|rajoute|arrose|parseme|decore|deguste|monte|plonge|ouvre|retire|tapisse|travaille)$/
/** Une étape d'un seul mot : « Mixe », « Sale. » */
const COURTE = new RegExp(`${DEJA.source.replace(/\$$/, '')}[.!]?$`)
/** « 3. Mixez. » « 4. Salez. » : un mot, mais une vraie étape (28 déc. : elles tombaient, et la purée n'était ni mixée ni salée). Elles se
 *  disent à la suite de celle d'avant ; ce qui n'est ni un verbe ni une phrase s'en va. */
export const vraiesEtapes = (l: readonly string[]): string[] => l.filter((x) => x.length > 7 || COURTE.test(plat(x)) || !!verbeDe(x.replace(/[.!?…]+$/, ''))).map((x) => (/[.!…]$/.test(x) ? x : `${x}.`))
  .reduce<string[]>((r, x) => { const d = r[r.length - 1]; if (d && x.length < 10 && d.length < 200) r[r.length - 1] = `${d} ${x}`; else r.push(x); return r }, [])
const verbe = (t: string) => { const m = t.replace(PUCE, '').match(/^[\p{L}-]+/u); return !!m && (tutoyer(m[0]) !== null || (DEJA.test(plat(m[0]).replace(/-(?:le|la|les|en|y)$/, '')) && t.trim().split(' ').length > 2)) }

/** « 1 h 20 » → 80 (minutes). */
export function duree(t: string): number {
  const h = t.match(/(\d+)\s*(?:h|heures?)\s*(\d{1,2})?/i), m = t.match(/(\d+)\s*(?:min|mn|')/i)
  return h ? Number(h[1]) * 60 + Number(h[2] ?? (m && t.indexOf(m[0]) > t.indexOf(h[0]) ? m[1] : 0)) : m ? Number(m[1]) : 0
}

/** « lait de COCO » : un mot crié au milieu d'une phrase. */
export const sansCris = (t: string) => (/\p{Ll}{3}/u.test(t) ? t.replace(/(?<=\p{Ll}[\s'’,]+)\p{Lu}{4,}\b/gu, (v) => v.toLowerCase()) : t)
/** Un pavé de plus de 260 lettres : une étape par phrase ou deux. */
export const pave = (t: string) => {
  if (t.length <= 260) return [t]
  const r: string[] = []
  for (const p of t.split(/(?<=[.!])\s+(?=\p{Lu})/u)) { const d = r[r.length - 1]; if (d && d.length + p.length < 120) r[r.length - 1] = `${d} ${p}`; else r.push(p) }
  return r
}

const EMOJIS: [RegExp, string][] = [[/gateau|cake|moelleux|fondant/, '🍰'], [/tarte|quiche|clafoutis/, '🥧'], [/cookie|biscuit|sable/, '🍪'], [/crepe|pancake/, '🥞'], [/gaufre/, '🧇'], [/chocolat|mousse/, '🍫'], [/glace|sorbet/, '🍨'], [/soupe|veloute|potage/, '🍲'], [/salade/, '🥗'], [/pizza/, '🍕'], [/pates|spaghetti|lasagne|tagliatelle|carbonara/, '🍝'], [/riz|risotto/, '🍚'], [/curry|dahl/, '🍛'], [/poulet|volaille/, '🍗'], [/boeuf|steak|bourguignon|veau|agneau/, '🥩'], [/poisson|saumon|cabillaud|thon/, '🐟'], [/crevette/, '🍤'], [/oeuf|omelette/, '🍳'], [/pain|brioche/, '🍞'], [/burger/, '🍔'], [/gratin|pommes? de terre|puree|frites/, '🥔'], [/couscous|tajine/, '🍲'], [/pomme/, '🍎'], [/fraise/, '🍓'], [/citron/, '🍋'], [/confiture/, '🍯']]

/** « 430 g de farine, 1/4 c. à café de levure, 345 ml d'eau tiède. » : des ingrédients à la suite, un par ligne. */
const EN_LIGNE = /(?:^|[,;:]\s+)(?:\d+(?:[.,]\d+)?|\d\/\d|[½¼¾⅓⅔⅛⅜⅝⅞⅕⅙])\s?(?:k?g|[mc]?l|c(?:uil(?:l[èe]res?)?)?\.|pinc|œuf|\p{L}{3,})/giu
function listes(l: Ligne[]): Ligne[] {
  const s = suivies(l)
  if (!s.some((x) => (x.t.match(EN_LIGNE)?.length ?? 0) > 2)) return l
  return s.flatMap((x) => ((x.t.match(EN_LIGNE)?.length ?? 0) < 3 ? [x] : x.t.replace(/^(?:ingr[ée]dients?|il faut)\s*:\s*/i, '').replace(/\.$/, '').split(/[,;]\s+(?=\p{L}|\d|[½¼¾⅓⅔⅛⅜⅝⅞⅕⅙])/u).map((t) => ({ ...x, t }))))
}
/** Une ligne qui continue l'ingrédient d'avant : « d'olive », « (200 g) », « râpé finement », ou la fin d'un « de ». */
const SUITE = /^(?:\(|de |d['’]|du |des |à |au |aux |en |et |ou |pour |avec |sans |très |bien |coup[ée]|hach[ée]|râp[ée]|fondu|mou|frais|fra[îi]che|tiède|froid|chaud|moulu|cuit|s[èe]che?)/i
const ATTEND = /(?:^|\s)(?:de|du|des|d['’]|à|au|aux|en|et|ou|la|le|les|pour|avec)$|,$/i

/** Le bas d'une page web n'est pas une étape : cookies, abonnement, droits. */
const PIED = /\b(?:cookies? (?:mais|et|pour|sont|grace|contribu)|nos cookies|vos donnees|publicites|centres d'interet|tous droits reserves|newsletter|abonne|cppap|mentions legales|politique de confidentialite|partage\S* (?:cette|la) recette|commentaires?)\b/
function sansPied(etapes: string[]): string[] {
  const k = etapes.findIndex((x, i) => i > 0 && PIED.test(plat(x)))
  if (k < 0) return etapes
  // la dernière vraie phrase peut être collée au pied de page
  const reste = etapes[k].split(/(?<=[.!?])\s+/), j = reste.findIndex((x) => PIED.test(plat(x)))
  return [...etapes.slice(0, k), ...(j > 0 ? [reste.slice(0, j).join(' ')] : [])]
}
/** Au plus seize étapes, sans en perdre une : les plus courtes se rejoignent (avant, la quinzième, « Enfourne 15 min », tombait). */
function regrouper(etapes: string[]): string[] {
  const l = [...etapes]
  while (l.length > 16) {
    let k = 0
    for (let i = 1; i < l.length - 1; i++) if (l[i].length + l[i + 1].length < l[k].length + l[k + 1].length) k = i
    l.splice(k, 2, `${l[k]} ${l[k + 1]}`)
  }
  return l
}
/** Le nom dit le reste : l'émoji, le genre, un plat entier ou des assiettes. */
export function finirRecette(nom: string, ingredients: IngredientEcrit[], etapes: string[], pers: number, minutes: number): RecetteEcrite {
  const q = plat(nom)
  const dessert = /gateau|cake|tarte (?:aux? (?:pomme|fraise|citron|chocolat|poire|abricot|prune)|tatin)|cookie|biscuit|crepe|gaufre|mousse|glace|compote|clafoutis|flan|creme (?:brulee|caramel|dessert)|yaourt|brownie|muffin|madeleine|sable|brioche|moelleux|fondant|tiramisu|crumble|pancake/.test(q)
  return {
    nom, emoji: EMOJIS.find(([r]) => r.test(q))?.[1] ?? '🍽️',
    cat: dessert ? 'dessert' : /soupe|veloute|salade|potage|entree|tapenade|houmous|aperitif|verrine/.test(q) ? 'entree' : minutes >= 90 ? 'weekend' : 'quotidien',
    plat: /gateau|cake|tarte|quiche|pizza|lasagne|clafoutis|gratin|brownie|tourte|crumble|parmentier|flan|tiramisu|brioche/.test(q),
    parts: Math.max(1, Math.min(24, pers)), minutes: Math.max(5, Math.min(1440, minutes)), difficulte: etapes.length > 8 || minutes > 120 ? 'moyen' : 'facile',
    ingredients, etapes: regrouper(sansPied(etapes)), site: '',
  }
}

/** null : il n'y a pas de quoi cuisiner (pas d'ingrédients, ou pas de façon de faire). */
export function lireRecette(source: readonly Morceau[] | string): RecetteEcrite | null {
  const l: Ligne[] = listes(typeof source === 'string' ? lignesDuTexte(source) : lignesDe(source, true)), t = l.map((x) => x.t).join('\n')
  // où l'on est : l'en-tête, les ingrédients, la préparation. Sans titre, une ligne qui commence par une quantité est un ingrédient.
  if (dArgent(l.map((x) => x.t))) return null
  let dite = false
  let ou: 'debut' | 'ingredients' | 'etapes' | 'fin' = 'debut'
  const ing: string[] = [], pas: string[] = [], tete: Ligne[] = []
  // un blanc plus grand que d'habitude entre deux lignes : un nouveau paragraphe
  const ecarts = l.slice(1).map((x, i) => (x.page === l[i].page ? x.y - l[i].y : 0)).filter((e) => e > 0).sort((a, b) => a - b), serre = ecarts[Math.floor(ecarts.length / 4)] ?? 0
  let neuve = true
  l.forEach((x, i) => {
    const s = x.t.trim(), nu = s.replace(PUCE, '')
    if (ING.test(nu) && nu.length < 60) return void ((ou = 'ingredients'), (dite = true))
    if (PREP.test(nu) && nu.length < 34 && !etapeNo(nu)) return void ((ou = 'etapes'), (neuve = true))
    if (FIN.test(nu) && ou === 'etapes') return void (ou = 'fin')
    if (etapeNo(nu) && (ou === 'etapes' || pas.length || ing.length > 1)) return void ((ou = 'etapes'), (neuve = true))
    if (ou === 'debut' && compte(s) && !INFOS.test(nu)) ou = 'ingredients'
    else if (ou === 'ingredients' && !compte(s) && !PUCE.test(s) && ing.length > 1 && (debutEtape(nu) || (verbe(nu) && nu.split(' ').length > 2) || (nu.split(' ').length > 7 && nu.split(/[\s,]+/).some((w) => /(?:ez|er)$/.test(w) && tutoyer(w))))) (ou = 'etapes'), (neuve = true)
    // (« 112 – Plats d'été » : le bas de la page du livre)
    if (/^\d{1,3}\s*[–—-]\s+\p{L}/u.test(nu) && nu.length < 40 && (ou === 'ingredients' || i > l.length - 3) && !debutEtape(nu)) return
    if (ou === 'debut') return void tete.push(x)
    if (ou === 'ingredients') {
      if (INFOS.test(nu) && !compte(s)) return void tete.push(x)
      // « Pour la pâte : », un sous-titre
      if (/:$/.test(nu) || nu.length < 2) return
      // la suite d'une ligne trop longue commence par une minuscule, sans puce ni quantité
      const suite = ing.length && !compte(s) && !PUCE.test(s) && /^[\p{Ll}(]/u.test(nu) && (SUITE.test(nu) || ATTEND.test(ing[ing.length - 1]) || nu.split(' ').length > 3)
      if (suite) ing[ing.length - 1] += ` ${nu}`
      // « 20 cl crème + 20 cl lait »
      // (deux colonnes d'ingrédients : « 1 oignon   20 g de gingembre »)
      else for (const y of compte(s) ? nu.split(/\s\+\s(?=\d)|\s{2,}(?=(?:\d|[½¼¾⅓⅔⅛⅜⅝⅞⅕⅙]|une? )\S*\s?\S)/) : nu.split(/,\s+(?=\p{L})/u)) ing.push(y)
      return
    }
    if (ou === 'etapes') {
      const no = debutEtape(nu), texte = no ? nu.replace(/^\d{1,2}\s*[.)/-]?\s*/, '') : nu, avant = pas[pas.length - 1]
      const nouvelle = neuve || no || PUCE.test(s) || !avant || (/[.!]$/.test(avant) && serre > 0 && x.y - l[i - 1].y > serre * 1.35) || (/[.!]$/.test(avant) && verbe(nu) && /^\p{Lu}/u.test(nu)) || (!/[.,;:]$/.test(avant) && verbe(nu) && /^\p{Lu}/u.test(nu))
      if (nouvelle) pas.push(texte)
      else pas[pas.length - 1] += ` ${texte}`
      neuve = false
    }
  })
  const ingredients = ing.map(ingredientDe).filter((x) => x.nom.length > 1 && !/^(?:et|ou|pour)\b/i.test(x.nom)).slice(0, 60)
  // une étape longue de plusieurs phrases reste entière (« c'est ainsi que la recette l'a écrite »), sauf si c'est tout un pavé
  const etapes = vraiesEtapes(pas.flatMap(pave).map((x) => auTutoiement(sansCris(x.replace(/\s+/g, ' ').trim()))))
  // (une lettre, une page de boutique : rien n'y dit « ingrédients », et personne n'y coupe ni n'y mélange quoi que ce soit)
  if (ingredients.length < 2 || !etapes.length || (!dite && !pas.some((x) => verbe(x) || EN_CUISINE.test(plat(x))))) return null
  // (« Curry de pois chiches » puis « express », aussi gros : c'est la suite du titre, pas un pseudo)
  const suiteDuTitre = (x: Ligne, i: number) => i > 0 && x.h > 1.15 && Math.abs(x.h / tete[i - 1].h - 1) < 0.2 && /^\p{Ll}{3,}$/u.test(x.t)
  const candidats = tete.filter((x, i) => suiteDuTitre(x, i) || (!(INFOS.test(x.t) && /\d|:|^\S+$/.test(x.t)) && !/^@?[a-z0-9]+(?:[._][a-z0-9]+)*$|^[a-z0-9._]{7,}$/.test(x.t) && /\p{L}{3}/u.test(x.t) && x.t.length < 80)), h = Math.max(0, ...candidats.map((x) => x.h))
  const k = candidats.findIndex((x) => x.h > h * 0.85), titre: string[] = k < 0 ? [] : [candidats[k].t]
  if (k >= 0 && candidats[k + 1] && candidats[k + 1].y - candidats[k].y < candidats[k].c * candidats[k].h * 2.4 && Math.abs(candidats[k + 1].h / candidats[k].h - 1) < (/^\p{Ll}/u.test(candidats[k + 1].t) || ATTEND.test(candidats[k].t) ? 0.4 : 0.15) && h > 1.15) titre.push(candidats[k + 1].t)
  const nom = accents(majuscule(sansCrier(sansCris(titre.join(' ')).replace(PUCE, '').replace(/^recette\s*(?:du |de la |des |de |d['’]|:)?\s*/i, '').trim())).slice(0, 50)) || 'Ma recette'
  const dites = Number(t.match(/(\d{1,2})\s*(?:à \d+\s*)?(?:pers|personnes|parts|portions|convives|gourmands)/i)?.[1] ?? t.match(/pour\s+(\d{1,2})\b(?!\s+\p{L}{4})/iu)?.[1] ?? 4)
  // (« 👥 4 personnes » lu « 24 » : 800 g de pois chiches n'en nourrissent pas tant)
  const poids = ingredients.reduce((x, i) => x + (i.unit === 'g' || i.unit === 'ml' ? i.qty : i.unit === 'kg' || i.unit === 'l' ? i.qty * 1000 : i.unit === 'cl' ? i.qty * 10 : 0), 0)
  const pers = dites > 12 && dites % 10 > 0 && poids > 0 && poids / dites < 110 && poids / (dites % 10) < 1200 ? dites % 10 : dites
  const dit = (r: RegExp) => { const m = t.match(r); return m ? duree(m[0].replace(/^[^\d]*/, '')) : 0 }
  // (« poursuis la cuisson 5 min », dans une étape, n'est pas le temps de la recette)
  const annonce = dit(/temps total\s*:?\s*[\dh min]+/i) || dit(/pr[ée]p(?:aration)?\.?\s*:\s*\d[\dh min]*/i) + dit(/cuisson\s*:\s*\d[\dh min]*/i) + dit(/repos\s*:\s*\d[\dh min]*/i) ||
    // « 20 min de préparation • 1 h de cuisson »
    [...tete.map((x) => x.t).join(' · ').matchAll(/\d+\s*(?:h|min|mn)(?:\s*\d+)?(?:\s*min)?/gi)].reduce((s, m) => s + duree(m[0]), 0)
  const minutes = annonce || 15 + etapes.reduce((s, x) => s + duree(x), 0)
  return finirRecette(nom, ingredients, etapes, pers, minutes)
}
