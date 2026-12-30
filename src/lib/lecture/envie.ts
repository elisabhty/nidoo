// Une capture d'écran, une affiche, une fiche produit → une envie : un resto, une sortie, ou un cadeau avec son prix.
import { dArgent } from '../facture'
import { paiementSansJustificatif } from '../paiementCode'
import type { EnvieLue } from '../envies'
import type { EvenementLu } from '../lienImport'
import { evenementAgenda } from '../agendaLu'
import { lignesDe, lignesDuTexte, majuscule, plat, sansCrier, suivies, type Ligne, type Morceau } from './texte'

// (la monnaie telle qu'elle est écrite : une capture d'un site anglais ou suisse donnait « rien », ou perdait le prix ; 28 déc.)
const MONNAIE = '€|eur(?:os?)?\\b|(?:c|ca|a|au|us|r)?\\$|£|chf\\b|usd\\b|gbp\\b|cad\\b|fr\\.(?=\\s?\\d)', NOMBRE = '\\d{1,4}(?:[ .,]\\d{3})*(?:[.,]\\d{2})?(?!\\d)'
const PRIX = new RegExp(`(${MONNAIE})\\s?(${NOMBRE})|(\\d{1,4}\\s?€\\s?\\d{2}\\b)|(${NOMBRE})\\s?(${MONNAIE})`, 'gi')
/** « 1,299.00 » et « 1 299,00 » → « 1299,00 » ; le signe derrière, comme on l'écrit ici. */
function prixDit(m: RegExpMatchArray): string {
  if (m[3]) return `${m[3].replace(/\s/g, '').replace('€', ',')} €`
  const brut = (m[2] ?? m[4]).replace(/ /g, ''), signe = (m[1] ?? m[5]).toUpperCase()
  const net = brut.replace(/[.,](?=\d{3}(?:\D|$))/g, '').replace('.', ',')
  return `${net} ${/^EUR/.test(signe) ? '€' : signe === 'GBP' ? '£' : signe === 'USD' || signe === 'US$' ? '$' : signe === 'FR.' ? 'CHF' : signe}`
}
const BOUTIQUE = /(ajouter au panier|panier|en stock|livraison|livre (?:demain|gratuit)|acheter|reference|\bref\b|avis client|\(\d[\d ]* avis|garantie|taille|coloris|quantite|expedi|add to (?:cart|bag|basket)|in stock|free (?:delivery|shipping)|buy now|in den warenkorb|auf lager|anadir (?:al carrito|a la cesta)|en existencias|adicionar ao carrinho|em estoque|aggiungi al carrello|disponibilita immediata)/
const RESTO = /(restaurant|brunch|cafe\b|coffee|bistrot?|brasserie|pizzeria|creperie|trattoria|boulangerie|patisserie|bar a |rooftop|menu|carte des|pancakes?|burger|sushi|ramen|tapas|cuisine|chef\b|reservation)/
const LIEU = /(musee|parc|jardin|zoo|aquarium|exposition|expo\b|theatre|spectacle|chateau|plage|randonnee|balade|visite|ferme (?:pedagogique|d[eu]s?\b)|accrobranche|piscine|patinoire|bowling|escape|festival|marche de noel|cinema|entree gratuite|horaires d'ouverture|minigolf|activite|concert|ballet|opera\b|cirque|comedie musicale|palais des (?:congres|sports)|zenith|planetarium|karting|laser ?game|trampoline|parc d'attractions|stade\b)/
const RUE = /\b(rue|avenue|av\.|boulevard|bd|place|quai|route|chemin|impasse|all[ée]e|cours|esplanade|square|passage|faubourg)\b/i
const CP = /\b\d{5}\s+\p{Lu}/u
const net = (t: string) => t.replace(/^[\s•·*\-–—:,📍©®>]+|[\s,;:.\-–—]+$/gu, '').replace(/\s+/g, ' ').trim()
const BRUIT = /^(accueil|menu|rechercher|connexion|mon compte|suivre|abonn|j['’]aime|nouveau|promo|vendu par|marque\b|[★*☆ ]+)|>|\bj['’]aime\b|★|[★*☆]{3}|\d[.,]\d\s*\(|\bavis\)|^#|^www|^http|^[£$€]?\s?\d[\d\s:.,%€$£-]*$|suivre$|€|(?:£|\$|chf\s?)\d|^add to |^in stock|^in den waren|^(?:ouvert|ferm[ée](?= (?:à|le|jusqu)|\s*[·•⋅]|$)|itin[ée]raire|appeler|site web|enregistrer|partager|disponible)\b/i

/** Le titre : le plus gros texte, avec sa suite sur les lignes d'après quand elles ont la même taille. */
function titreDe(l: readonly Ligne[], jusqua = l.length): string {
  const c = l.slice(0, jusqua).map((x, i) => ({ x, i })).filter(({ x }) => !BRUIT.test(x.t) && /\p{L}{2}/u.test(x.t) && !RUE.test(x.t) && x.t.length < 90)
  if (!c.length) return ''
  const h = Math.max(...c.map(({ x }) => x.h)), i = c.find(({ x }) => x.h > h * 0.86)!.i, t = [l[i].t], large = Math.max(...l.map((x) => x.x + x.w)) - Math.min(...l.map((x) => x.x))
  // la suite d'un titre trop long : la ligne d'avant allait presque au bord
  for (let k = i + 1; k < jusqua && k < i + 3 && l[k - 1].w > large * 0.6 && Math.abs(l[k].h / l[i].h - 1) < 0.26 && !BRUIT.test(l[k].t) && !RUE.test(l[k].t) && !CP.test(l[k].t) && h > 1.05; k++) t.push(l[k].t)
  return net(sansCrier(t.join(' ')))
}

/** Un événement d'agenda gardé dans les envies : un resto si son titre le dit, sinon une sortie. */
export const envieDeLAgenda = (e: EvenementLu): EnvieLue => ({ genre: /\b(?:resto|restaurant|brunch|brasserie|bistrot?|d[ée]gustation)\b/i.test(e.titre) ? 'resto' : 'lieu', titre: e.titre, adresse: e.lieu, prix: '', image: null, lien: e.lien, site: '' })
export function lireEnvie(source: readonly Morceau[] | string): EnvieLue {
  // le QR code d'une affiche, écrit pour un agenda : son nom et son lieu (« Begin:vevent » devenait le titre)
  const ecrit = typeof source === 'string' ? evenementAgenda(source) : null
  if (ecrit) return envieDeLAgenda(ecrit)
  const l = suivies(typeof source === 'string' ? lignesDuTexte(source) : lignesDe(source)), t = l.map((x) => x.t).join('\n'), p = plat(t)
  const vide: EnvieLue = { genre: 'rien', titre: '', adresse: '', prix: '', image: null, lien: '', site: '' }
  if (paiementSansJustificatif(l.map((x) => x.t))) return vide
  // ce qu'on a déjà payé n'est pas une envie, sauf la table où l'on veut retourner ; un billet de train non plus
  const argent = dArgent(l.map((x) => x.t))
  const tableDejaPayee = argent === 'ticket' && /couverts?\b|\btable\s+(?:n[°o]?\s*)?\d+|\bmenu\b|(?:^|[^e] )restaurant|brasserie|bistrot|pizzeria|creperie/m.test(p)
  if ((argent && !tableDejaPayee) || /\b(?:tgv|sncf|ouigo|embarquement|voiture \d+, places?|tu es invitee?|je fete mes)\b/.test(p)) return vide
  // le prix : le plus gros à l'écran (l'ancien, barré, est plus petit)
  const prix = l.flatMap((x, i) => [...x.t.matchAll(PRIX)].map((m, n) => ({ v: prixDit(m), h: x.h - n * 0.05, i }))).sort((a, b) => b.h - a.h || a.i - b.i)[0]
  const i = l.findIndex((x) => CP.test(x.t) || (RUE.test(x.t) && /\d/.test(x.t))), adr = i < 0 ? '' : net(l[i].t)
  const adresse = adr && !CP.test(adr) && l[i + 1] && CP.test(l[i + 1].t) ? `${adr}, ${net(l[i + 1].t)}` : adr
  const n = { cadeau: (prix ? 2 : 0) + (BOUTIQUE.test(p) ? 3 : 0) - (adresse ? 2 : 0), resto: (p.match(new RegExp(RESTO.source, 'g'))?.length ?? 0) * 1.2 + (adresse ? 1 : 0), lieu: (p.match(new RegExp(LIEU.source, 'g'))?.length ?? 0) * 1.2 + (adresse ? 1 : 0) }
  const genre = tableDejaPayee ? 'resto' : (['cadeau', 'lieu', 'resto'] as const).reduce((a, b) => (n[b] > n[a] ? b : a))
  if (!tableDejaPayee && n[genre] < 1.5) return vide
  // sur Instagram, le nom est celui du compte : « holybelly.paris »
  // (« Le Jardin d'Acclimatation est en mode Noël » : dans la légende d'une photo, un lieu dit mieux son nom que le compte)
  const lieu = genre === 'lieu' && Math.max(...l.map((x) => x.h)) < 1.3 ? t.match(/(?:^|[\s•])((?:(?:Le|La|Les|Au|Aux)\s|L['’])?(?:Parc|Jardins?|Mus[ée]e|Zoo|Aquarium|Ch[âa]teau|Ferme|Cit[ée]|Domaine|Th[ée][âa]tre|[ÎI]le|Plage|For[êe]t|Espace|Palais|Fondation|Grotte|Halle|Maison|Bo[iî]s|Mar[ch]h[ée])\s[^.,!\n:;()]{3,44}?)(?=\s(?:est|a|vous|t['’]|propose|ouvre|pour|avec|en|jusqu|dès|et|ce)\s|[.,!\n:;()]|$)/u)?.[1] : undefined
  const table = genre === 'resto' && Math.max(...l.map((x) => x.h)) < 1.3 ? t.match(/(?:^|[^\p{L}])((?:Chez|Le|La|Les|Au|Aux)\s\p{Lu}[\p{L}'’ -]{2,34}?|L['’]\p{Lu}[\p{L}'’ -]{2,34}?)\s?(?::|!|,|\sest\s|\sc['’]est)/u)?.[1] : undefined
  const compte = genre !== 'cadeau' && !lieu && !table && t.match(/^@?([a-z0-9][a-z0-9._]{2,28})\b(?=[^\n]*(?:[Ss]uivre|·|•)|\s*$)/m)?.[1]
  const titre = table ? net(table) : lieu ? net(lieu).replace(/^(?:Au|Aux)\s/, '') : compte ? majuscule(compte.replace(/[._](?:paris|france|official|officiel|fr|resto|restaurant)\b/gi, '').replace(/[._]+/g, ' ').trim()) : titreDe(l, genre === 'cadeau' && prix && prix.i > 0 ? prix.i : l.length)
  if (!titre) return vide
  return { ...vide, genre, titre: titre.slice(0, 60).replace(/\s+\S*$/, (x) => (titre.length > 60 ? '' : x)), adresse: genre === 'cadeau' ? '' : adresse.slice(0, 160), prix: genre === 'cadeau' && prix ? prix.v : '' }
}
