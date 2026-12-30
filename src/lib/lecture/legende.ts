// La légende d'une vidéo (TikTok, Instagram), la description YouTube → des lignes, comme si on les avait écrites sur une feuille. TikTok
// colle tout sur une seule ligne : « Ingrédients : - 200g de farine - 3 œufs 👉 Mélanger… » ; ici, chaque ingrédient et chaque geste
// retrouvent la leur. Testé dans tests/liensLus.test.mjs, sur les façons d'écrire qu'on a vues.
import './ancien'
import { alimentsDans } from './aliments'
import { platNet } from './texte'
import { verbeDe } from './verbes'

const NOMBRE = String.raw`(?:\d+(?:[.,]\d+)?(?:\s?\/\s?\d+|\s?(?:à|-)\s?\d+)?|[½¼¾⅓⅔]|une?)`
const MESURE = String.raw`(?:kilos?|kg|grammes?|gr?|millilitres?|ml|cl|dl|litres?|l|cas|cac|c[àa]s|c[àa]c|cs|cc|c\s?\.?\s?(?:[àa]\s?\.?\s?)?(?:s|c)(?:oupe|af[ée])?|cuill?\S*|pinc[ée]es?|sachets?|gousses?|tranches?|bottes?|bouquets?|verres?|tasses?|pots?|bo[îi]tes?|briques?|filets?|poign[ée]es?|branches?|feuilles?|morceaux?|boules?|paquets?|brins?|cubes?|noix|noisettes?|petite?s?|grosse?s?|grande?s?|gros|belles?|beaux?|demie?|bonnes?)`
/** « 200g de farine », « 2 œufs », « 1/2 litre » ; pas « 20 min », « 180 degrés », « 4 personnes ». */
const PAS_COMPTE = String.raw`(?!\s?(?:min|mn|h\b|heures?|secondes?|s\b|degr|°|%|€|euros?|pers|parts?\b|portions?|fois|jours?|cm\b|mm\b|ingr[ée]d|[ée]tapes?|recettes?|x\b|er\b|[èe]me|ans?\b|mois|\d|[.)/]))`
const QUANTITE = new RegExp(`(?<![\\p{L}\\d.,/+])${NOMBRE}(?:\\s?${MESURE}(?![\\p{L}])|${PAS_COMPTE}(?=\\s?\\p{L}{2}))`, 'giu')
const FIN_OUVERTE = /(?:^|[\s'’(])(?:de|du|des|d['’]|la|le|les|l['’]|au|aux|à|a|et|ou|en|un|une|avec|dans|sur|pour|par|sans|chez|\+|,|\d|\d\s?(?:cs|cc|cas|cac|càs|càc|g|kg|ml|cl|l))$/i
const TITRES = /\s*((?:les |la |liste des |vos )?(?:ingr[ée]dients?(?:\s+(?:de la recette|n[ée]cessaires?))?(?:\s*(?:&|et)\s*[ée]tapes?)?|pr[ée]paration|[ée]tapes?|instructions?|r[ée]alisation|m[ée]thode)(?:\s*\(?\s*(?:pour|environ)\s[^:\n\d]{0,20}\d[^:\n]{0,28}?|\s+\(?\d+\s*(?:à|-)?\s*\d*\s*(?:pers\p{L}*|parts?|portions?)\)?)?\s*[^\p{L}\d\n(]{0,8}?:|(?<!\d\s?)(?:les |la |nos |vos )?(?:ingr[ée]dients?|pr[ée]paration|[ée]tapes?|instructions?|r[ée]alisation)(?=\s*(?:\p{Extended_Pictographic}|\n|$)))/giu

/** Un émoji (mais ni un chiffre, ni « © »). */
const EMOJI = /(?:[\p{Extended_Pictographic}](?<![©®™\d])[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}\p{Extended_Pictographic}]*|[\u{1F1E6}-\u{1F1FF}]{2})/gu
export const sansEmojis = (t: string) => t.replace(EMOJI, ' ').replace(/[\uFE0F\u200D]/g, '').replace(/\s+/g, ' ').trim()
export const sansHashtags = (t: string) => t.replace(/(^|\s)#[\p{L}\p{M}\p{N}_.·🍕-🧿]+/gu, '$1')

const NOMS_AUSSI = /^(?:beurre|farine|sucre|sale|poivre|huile|coupe|glace|marinade|monte|passe|forme)$/i
const FILS = String.raw`(?:(?:puis|ensuite|enfin|et|bien|alors|maintenant|pour finir|pour commencer|pour terminer|commence[rz]? par|n'oubliez pas de|il (?:vous |te )?(?:suffit|faut) (?:de )?|vous (?:pouvez|allez)|tu (?:peux|vas))[\s,]+)*`
/** Le geste par lequel commence ce bout de texte : « Déposer les boulettes », « Puis ajoutez », « Dans un bol, battez ». */
const commenceParUnGeste = (t: string) => {
  const u = t.replace(/^(?:\d{1,2}\s?[.)/:-]\s?|[ée]tape \d+\s?:?\s?)/i, ''), m = u.match(new RegExp(`^${FILS}(?:(?:les?|la|y|en)\\s|l'\\s?)?([\\p{L}-]+)`, 'iu'))
  // (« Enfournez », « Laissez » : le début du mot n'est ni « en » ni « la »)
  if (m && verbeDe(m[1]) && !NOMS_AUSSI.test(m[1])) return true
  // « Dans un grand bol, battez les œufs », « Une fois cuit, sortez… », « Dans le cookeo : faire rissoler »
  const d = u.match(/^(?:dans|sur|[àa]|avec|pendant|une fois|apr[èe]s|au bout|quand|en|c[ôo]t[ée]|[àa] part)\s[^.]{2,70}?(?:[\s,:]+([\p{L}-]{2,}ez)|[,:]\s*([\p{L}-]{3,}(?:er|re|ir)))(?![\p{L}])/iu)
  return !!d && !!verbeDe(d[1] ?? d[2])
}
/** Où couper une ligne qui ne contient que des ingrédients à la suite : devant chaque quantité. */
function parQuantites(t: string): string[] {
  const dedans = (i: number) => (t.slice(0, i).match(/\(/g)?.length ?? 0) > (t.slice(0, i).match(/\)/g)?.length ?? 0)
  const ou = [...t.matchAll(QUANTITE)].filter((m) => !dedans(m.index!) && !/(?:\bou |\bà |-|\bsur |\benviron |\bet demie?|\bde |d['’])$/i.test(t.slice(0, m.index!))).map((m) => m.index!)
  if (!ou.length || (ou.length < 2 && ou[0] === 0)) return [t]
  const bouts = [t.slice(0, ou[0]), ...ou.map((i, k) => t.slice(i, ou[k + 1]))]
  return bouts.map((x) => x.replace(/[\s,;+]+$|\s(?:et|puis|avec)\s*$/i, '').trim()).filter(Boolean)
}
/** « Coriandre / citron » : deux choses à acheter, une ligne chacune (Elisa, 27 déc.). « Beurre / margarine », « lait / crème » : l'un ou
 *  l'autre, on laisse ; « 1/2 », « 6/8 olives » aussi. */
const L_UN_OU_L_AUTRE = [/^(?:beurre|margarine|huile|ghee)/, /^(?:lait|creme|yaourt|fromage blanc|boisson)/, /^(?:sucre|miel|sirop|cassonade|edulcorant)/, /^(?:maizena|fecule|farine)/, /^(?:poulet|dinde|boeuf|porc|agneau|veau|viande)/, /^(?:persil|coriandre|basilic|ciboulette)/, /^(?:bouillon|cube)/, /^(?:parmesan|emmental|gruyere|comte|mozzarella|cheddar|fromage)/]
export const barres = (t: string): string => {
  const l = t.split(/\s*\/\s*/)
  if (l.length < 2 || l.length > 5 || l.some((x) => !/^\p{L}/u.test(x.trim()) || /\d$/.test(x.trim())) || !l.every((x) => alimentsDans(x).length > 0)) return t
  const p = l.map((x) => platNet(x)), meme = p.some((x, i) => i > 0 && (x.split(' ')[0] === p[i - 1].split(' ')[0] || L_UN_OU_L_AUTRE.some((r) => r.test(x) && r.test(p[i - 1]))))
  return meme ? t : l.join(', ')
}
/** « sel, poivre, ail » ou « sel poivre » : un ingrédient chacun ; ce qui est entre parenthèses ne se coupe pas. */
const MANIERE = /^(?:coup[ée]|hach|[ée]minc|r[âa]p|fondu|mou|[àa] temp|bien (?:froid|chaud|m[ûu]r)|pel[ée]|[ée]pluch|cuit|en (?:d[ée]s|morceaux|cubes|poudre$)|au choix|ou |de pr[ée]f|finement|pr[ée]alable|[ée]goutt|lav[ée]|ramolli|tamis|d[ée]coup|selon|environ|facultatif|si )/i
const alaSuite = (t: string): string[] => {
  const u = barres(t.replace(/\bsel\s*[/ ]\s*poivre\b/i, 'sel, poivre').replace(/\bpoivre\s*[/ ]\s*sel\b/i, 'poivre, sel'))
  // « épices : sel, poivre » ; « 80 g de beurre, coupé en morceaux » : la fin raconte, elle ne s'achète pas
  const e = u.match(/^[\p{L} ]{3,22}\s?:\s(.*,.*)$/u)
  if (e) return alaSuite(e[1])
  return (/,(?!\d)/.test(u) ? u.split(/\s*,(?!\d)\s*(?![^(]*\))|\s+(?:et|&)\s+(?![^(]*\))/) : /^sel et poivre/i.test(u) ? ['sel', 'poivre'] : [u]).map((x) => x.trim()).filter(Boolean).reduce<string[]>((a, x) => { if (a.length && MANIERE.test(x)) return a; a.push(x); return a }, [])
}

/** « 1L5 », « 300 grs », « 2 cuill à soupe » : les façons pressées d'écrire une mesure. */
export const mesuresEcrites = (t: string) => t.replace(/(\d)\s?[lL]\s?(\d{1,2})(?=\s)/g, '$1,$2 l').replace(/(\d)\s?grs?(?=[\s.])/gi, '$1 g').replace(/\bcuil+\.?\s?(?=[àa]\s)/gi, 'c. ').replace(/(c\.? ?[àa] ?\S+|c[àa][sc]|cuill\S* [àa] \S+)\s(?:bien )?(?:rases?|bomb[ée]es?|pleines?)(?!\p{L})/giu, '$1').replace(/\bla moiti[ée] d['’]une?\s/gi, '½ ')
  // « du sel, environ 1 cuillère à café »
  .replace(/\b(?:du |de la |des )(\p{L}+)\s+environ\s+(\d+\s(?:c\S*(?:\s[àa]\s\S+)?|demi-?\s?\S+|\S+))/giu, '$2 de $1')

export type Legende = { tete: string[]; ingredients: string[]; etapes: string[]; /** « Cuisson : 15 min à 200 degrés » */ infos: string[]; /** les ingrédients de plusieurs parties explicites s’additionnent */ multiParties?: true }
const FINI = /^(?:bon app|bonne d[ée]gust|r[ée]gale[zr]?|abonne|sauvegarde|le r[ée]sultat\b|team\b|enregistre|suive?[zs]?[- ]|partage|like|n'h[ée]site[sz]? pas (?:à|a) (?:me|vous|t|partag|enregis|comment|aim|lik)|[àa] bient[ôo]t|dites|dis[- ]moi|collab|partenariat|merci|facebook|instagram|tiktok|www|source|cr[ée]dit|pour ne rien|retrouve|bisous?|et voil[àa]|voil[àa]|tada|c'est pr[êe]t|savoure|recette (?:compl[èe]te|[ée]crite)|ps\s?:|astuce|conseil|pour un repas|valeurs? nutri|macros?|calories|\d+ ?kcal)/i
/** « 10-12 crêpes », « 6 à 8 feuilletés » : ce que la recette donne, pas ce qu'elle demande. */
const DONNE = /^(?:pour )?(?:environ )?\d+\s?(?:-|à|\/)?\s?\d*\s(?:grandes? |petite?s? |beaux |belles )?(?:cr[êe]pes?|pancakes?|cookies?|gaufres?|muffins?|biscuits?|parts?|portions?|pers\p{L}*|pi[èe]ces?|boulettes?|feuillet[ée]s?|cupcakes?|beignets?|donuts?|brioches?|pains?|burgers?|wraps?|verrines?|sabl[ée]s?|madeleines?|cannel[ée]s?|macarons?|galettes?|nems?|samoussas?)$/iu
const INFO = /^(?:temps (?:de |total)?|pr[ée]paration|cuisson|repos|(?:au )?four|air ?fryer)\s?\S*\s?:?\s*(?=.*\d)/i

/** La légende, une ligne par chose écrite : TikTok colle souvent tout sur une seule. `plusieurs` : elle avait les siennes. */
export function lignesDeLegende(brute: string): { texte: string; plusieurs: boolean } {
  let t = sansHashtags(mesuresEcrites(brute).replace(/^\s*r[ée]ponse [àa] @?\S+/i, '').replace(/\r/g, '').replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/[’`´]/g, "'").replace(/(\d)\uFE0F?\u20E3/g, '\n$1. ')).replace(/#+\S*/g, ' ')
    // « 40' », « 210 C », « 6/8 olives »
    .replace(/(\d)\s?'(?=[\s,.)]|$)/g, '$1 min').replace(/(\d{3})\s?[°•]?\s?[cC](?=[\s,.)]|$)/g, '$1 °C')
    .replace(/(?<![\d/])(\d)\s?\/\s?(\d)(?=\s(?!pots|tasses|verres|litres|sachets|cuill)\p{Ll}{4,}s(?!\p{L}))/gu, (m, a: string, b: string) => (Number(b) - Number(a) > 0 && Number(b) - Number(a) < 3 && Number(a) > 1 ? `${a} à ${b}` : m))
    // « 1 + 1/2 brique », « 1 et 1/2 »
    .replace(/(\d)\s*(?:\+|et)\s*1\s?\/\s?2\b/g, '$1,5').replace(/\b1\s?\/\s?2\s?(?=\p{L})/gu, '½ ').replace(/\b1\s?\/\s?4\s?(?=\p{L})/gu, '¼ ').replace(/\b3\s?\/\s?4\s?(?=\p{L})/gu, '¾ ')
    .replace(/(^|\s)@[\w.]+/g, '$1').replace(/\bdec?(?=levure)/gi, 'de ')
    .replace(/https?:\/\/\S+/g, ' ')
    // une longue parenthèse raconte ; « 250/300 ml » : de 250 à 300
    .replace(/\s*\([^()]{44,}\)/g, '').replace(/(\d)\s?\/\s?(\d{2,})\s?(?=ml|g\b|cl)/g, '$1 à $2 ')
  const lignes = (t.match(/\n/g)?.length ?? 0) > 5
  t = t.replace(TITRES, '\n$1\n').replace(/(?:^|(?<=[.!?\n]))\s*([^\n.!?:]{0,40}\bil (?:vous |te )?fau(?:t|dra)\s*:)/gi, '\n$1\n').replace(/(?<=[\s.,)])(\d{1,2}\))\s?(?=\p{L}{2})/gu, '\n$1 ')
  // une puce, un émoji, deux blancs : TikTok y avait une fin de ligne
  t = t.replace(EMOJI, '\n').replace(/[\uFE0F\u200D]/g, '').replace(/\s[•●▪▫◦∙·✓✔➤➜►▶→]\s?/g, '\n- ').replace(/(^|\n)\s*[•●▪▫◦∙·✓✔➤➜►▶→*]\s*/g, '$1- ')
  if (!lignes) {
    t = t.replace(/\s[-–—*]\s?(?=[\d½¼¾\p{L}])/gu, '\n- ').replace(/_{3,}|-{3,}|—{2,}/g, '\n')
      .replace(/([^\n]*?)(\s{2,})(?=\S)/g, (_, a: string) => (FIN_OUVERTE.test(a.trim()) ? `${a} ` : `${a}\n`))
      // « … hachée. 2. Ajouter », « 1) Verser »
      .replace(/(?<=[\s.!])(\d{1,2}\s?[.)/])\s?(?=\p{Lu}\p{Ll})/gu, '\n$1 ')
  }
  return { texte: t, plusieurs: lignes }
}
/** La légende rangée : ce qui la commence, les ingrédients, les gestes. */
export function lireLegende(brute: string): Legende {
  const { texte: t, plusieurs: lignes } = lignesDeLegende(brute)
  const r: Legende = { tete: [], ingredients: [], etapes: [], infos: [] }
  let zone: 'tete' | 'ing' | 'pas' | 'fin' = 'tete', libre = true
  for (const brut of t.split('\n')) {
    const l = brut.replace(/\s+/g, ' ').replace(/^[\s,;.]+/, '').trim(), puce = /^-/.test(l), nu = l.replace(/^[-\s]+/, ''), p = platNet(nu)
    if (!/\p{L}{2}/u.test(nu)) continue
    if (/^(?:les |la |liste des |vos )?ingredient(?:e?s)?\b/.test(p) && nu.length < 90 && (/:\s*$/.test(nu) || nu.split(' ').length < 9)) { zone = 'ing'; r.infos.push(nu); continue }
    if (/^(?:la |les )?(?:preparation|etapes?|instructions?|realisation|methode|deroule)\b/.test(p) && nu.length < 40 && !/\d/.test(p)) { zone = 'pas'; continue }
    if (/\bil (?:vous |te )?fau/.test(p)) r.infos.push(nu)
    if (/\b(?:il (?:vous |te )?(?:faut|faudra)|besoin de|voici les ingredients|liste des courses)\s*:?$/.test(p)) { zone = 'ing'; continue }
    if (FINI.test(p) || FINI.test(nu)) { if (zone === 'pas' || (zone === 'ing' && r.ingredients.length > 1)) zone = zone === 'pas' ? 'fin' : zone; continue }
    if (INFO.test(nu) && nu.length < 60 && /\d\s?(?:min|mn|h\b|heure|°|deg)/i.test(nu)) { r.infos.push(nu); continue }
    if (DONNE.test(nu)) { r.infos.push(`pour ${nu}`); continue }
    // « Farce pour les boulettes : », « Pour la sauce : » : un sous-titre, et ce qui suit se compte encore
    if (/:\s*$/.test(nu) && nu.split(' ').length < 9 && !commenceParUnGeste(nu)) { if (zone === 'tete' || /^(?:pour|farce|sauce|pate|garniture|marinade|creme|glacage|appareil|la |le |les )/.test(p)) { zone = zone === 'pas' && !/^(?:pour|farce|garniture)/.test(p) ? 'pas' : 'ing' } continue }
    // des phrases à la suite : une par ligne, et un geste qui commence sans point (« … haute pression Puis ajouter »)
    // « beurre doux : 60 g », « farine 600 g » : la quantité passe devant
    const tourne = nu.match(/^(\p{L}[^\d:]{2,42}?)\s?:?\s(\d+(?:[.,]\d+)?|[½¼¾])\s?(kg|g|gr|ml|cl|l|c\.\s?à\s?[sc]\.?|cas|cac|pcs?|pi[èe]ces?|tranches?|gousses?)\.?$/iu)
    if (tourne && !commenceParUnGeste(nu) && zone !== 'pas') { zone = 'ing'; r.ingredients.push(/^p(?:c|i)/i.test(tourne[3]) ? `${tourne[2]} ${tourne[1]}` : `${tourne[2]} ${tourne[3]} de ${tourne[1]}`); continue }
    const phrases = nu.split(/(?<=[\p{L})\d°]\s?[.!?]+)(?<!(?:^|\s)\d{1,2}\.)\s+(?=[\p{Lu}\d-])/u).flatMap((x) => x.split(/(?<=[\p{Ll})\d])\s+(?=\p{Lu}\p{Ll}+)/u).reduce<string[]>((a, y) => { if (a.length && !commenceParUnGeste(y)) a[a.length - 1] += ` ${y}`; else a.push(y); return a }, []))
    // quatre quantités à la suite : la liste, où qu'elle soit ; ce qu'on croyait des gestes n'était que l'introduction
    if (phrases.length === 1 && zone === 'pas') {
      const tas = parQuantites(nu.replace(/^pour \d+ (?:pers\p{L}*|parts?)\s?:?\s*/iu, (x) => { r.infos.push(x); return '' }))
      if (tas.length > 4) { if (r.ingredients.length < 2) { r.tete.push(...r.etapes); r.etapes = [] } r.ingredients.push(...tas.flatMap(alaSuite)); zone = 'ing'; continue }
    }
    phrases.forEach((ph, i) => {
      const geste = commenceParUnGeste(ph), avant = r.etapes[r.etapes.length - 1]
      if (i && FINI.test(ph)) return
      if (geste) {
        zone = 'pas'; libre = true
        // « … l'ail et mélanger » : la fin du geste d'avant
        if (avant && /^(?:et|puis)\s/.test(ph) && !/[.!]$/.test(avant)) r.etapes[r.etapes.length - 1] += ` ${ph}`
        else r.etapes.push(ph.replace(/^\d{1,2}\s?[.)/:-]\s?/, ''))
        return
      }
      if (zone === 'pas' && /^[\d½¼¾]/.test(ph) && ph.length < 48 && (lignes || puce) && !!ph.match(QUANTITE) && !(avant && FIN_OUVERTE.test(avant))) return void r.ingredients.push(...parQuantites(ph))
      if (zone === 'pas') {
        // la suite du geste d'avant, ou une phrase à part ; un numéro commence toujours une étape
        if (/^\d{1,2}\s?[.)/-]\s/.test(ph)) r.etapes.push(ph.replace(/^\d{1,2}\s?[.)/-]\s?/, ''))
        else if (avant && libre && (/^\p{Ll}|^\d/u.test(ph) || FIN_OUVERTE.test(avant)) && avant.length < 260) r.etapes[r.etapes.length - 1] += `${/[.!,:]$/.test(avant) || /^(?:et|ou|de|du|des|à|au|avec|pour|dans|sur|en)\s/.test(ph) ? ' ' : ', '}${ph}`
        // des ingrédients qui reviennent, bien comptés (« Pour la sauce : 20 cl de crème »)
        else if (puce && /^[\d½¼¾]/.test(ph) && ph.length < 50) r.ingredients.push(...parQuantites(ph))
        else if (ph.split(' ').length > 3) r.etapes.push(ph)
        return
      }
      if (zone === 'fin') return
      const chiffres = ph.match(/(?<![\p{L}\d])\d/gu)?.length ?? 0, q = zone === 'tete' && chiffres < 2 ? [ph] : parQuantites(ph.replace(/^[^:\d]{3,40}:\s?(?=\d)/, '')), compte = /^(?:[\d½¼¾]|une?\s)/i.test(ph) && !!ph.match(QUANTITE)
      if (q.length > 1 && (zone === 'ing' || q.length > 2 || /^\d/.test(ph))) {
        const [un, ...reste] = q
        if (!/^(?:[\d½¼¾]|une?\s)/i.test(un)) { if (zone === 'ing') r.ingredients.push(...alaSuite(un)); else r.tete.push(un) } else r.ingredients.push(un)
        // le dernier peut traîner ce qui n'a pas de quantité : « 30 g de rhum, vanille »
        r.ingredients.push(...reste.flatMap((x) => alaSuite(x)))
        zone = 'ing'
        return
      }
      if (zone === 'ing') { if (ph.length < 75 || puce || (/,.*,.*,/.test(ph) && alimentsDans(ph).length > 2) || /^la moiti[ée] d/i.test(ph)) r.ingredients.push(...parQuantites(ph.replace(/\s+(?:et|\+|,)\s+(?=\d)/g, ' ')).flatMap(alaSuite)); else r.tete.push(ph); return }
      if ((compte && /^[\d½¼¾]/.test(ph)) || (puce && ph.length < 50)) { zone = 'ing'; r.ingredients.push(...alaSuite(ph)); return }
      r.tete.push(ph)
    })
  }
  // « Galette wrap / Thon / Fromage frais / Tomate cerise » : une liste sans une seule quantité
  if (r.ingredients.length < 2) { const l = r.tete.filter((x, i) => i > 0 && x.split(' ').length < 5 && alimentsDans(x).length > 0); if (l.length > 2) { r.ingredients = l; r.tete = r.tete.filter((x) => !l.includes(x)) } }
  return r
}
