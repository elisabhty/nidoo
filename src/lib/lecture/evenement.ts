// Un billet, une affiche, une convocation, un SMS → l'événement de l'agenda, déjà rempli (rien ne
// s'invente ; une date, une heure ou un lieu qui ne sont pas écrits restent vides).
import './ancien'
import type { EvenementLu } from '../lienImport'
import { evenementAgenda } from '../agendaLu'
import { dArgent, paiementTermine } from '../facture'
import { paiementSansJustificatif } from '../paiementCode'
import { devise, prix } from '../devise'
import { langueDite } from '../../langues/dates'
import { lireTicket } from '../ticket'
import type { LangueTicket } from '../ticketLangues'
import { enNom, lignesDe, lignesDuTexte, majuscule, plat, sansCrier, suivies, type Ligne, type Morceau } from './texte'

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const J = '(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi|dim|lun|mar|mer|jeu|ven|sam)\\.?'
const MOIS = ['janv', 'fevr', 'mars', 'avr', 'mai', 'juin', 'juil', 'aou', 'sept', 'oct', 'nov', 'dec']
const M = '(janvier|janv|fevrier|fevr|fev|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|octobre|oct|novembre|nov|decembre|dec)\\.?'
const moisDe = (m: string) => MOIS.findIndex((x) => m.startsWith(x) || (x === 'fevr' && m.startsWith('fev')))
const deux = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
const vraie = (a: number, m: number, j: number) => { const d = new Date(a, m, j); return d.getMonth() === m && d.getDate() === j ? d : null }

type DateLue = { jour: string; fin: string; de: number; a: number; note: number; passee: boolean }
/** Une date dite pour autre chose que l'événement : l'achat, l'envoi, la réponse à donner, l'annulation, une naissance. */
const AUTRE_DATE = /(achet|command|reserve le|emis|edite|imprim|envoye|recu le|publi|valable|expir|annul|avant le|au plus tard|rsvp|reponse|repondre|nee? le|naissance|facture|paye|a compter du|depuis|jusqu'au|billetterie|prevente|mise en vente|ouverture des ventes|vente generale|mise? a jour)[^.;]{0,28}$/
function dates(t: string, maintenant: Date): DateLue[] {
  const auj = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate()), l: DateLue[] = []
  const bientot = (m: number, j: number, a?: string) => {
    if (a) return vraie(a.length === 2 ? 2000 + Number(a) : Number(a), m, j)
    const d = vraie(auj.getFullYear(), m, j)
    return d && d >= auj ? d : vraie(auj.getFullYear() + 1, m, j) ?? d
  }
  const libre = (de: number, a: number) => !l.some((x) => de < x.a && a > x.de)
  const poser = (m: RegExpMatchArray, d: Date | null, fin: Date | null, jourDit: string | undefined, sur: number) => {
    const de = m.index!, a = de + m[0].length
    if (!d || !libre(de, a)) return
    const avant = t.slice(Math.max(0, de - 60), de), apres = t.slice(a, a + 60)
    let note = sur
    if (jourDit) note += JOURS[d.getDay()].startsWith(jourDit.slice(0, 3)) ? 4 : 1
    if (AUTRE_DATE.test(avant)) note -= 9
    // « Corbeil, le 18 décembre 2026 » : le jour où la lettre est écrite
    if (/^[^\n]{0,40}, (?:le )?$/.test(avant.slice(avant.lastIndexOf('\n') + 1)) && /^\s*(\n|$)/.test(apres) && !jourDit) note -= 6
    if (/(rendez-vous|rdv|aura lieu|se tiendra|tiendra|le|arrivee|date|celebre|prevu|debut|depart)\s*:?\s*(du |le )?$/.test(avant)) note += 2
    if (/^[^\n]{0,14}\d{1,2}\s?[h:]\s?\d{0,2}|^[\s-]*(de|a|des)\s\d{1,2}\s?[h:]/.test(apres)) note += 2
    if (fin) note += 2
    const passee = (fin ?? d) < auj
    l.push({ jour: iso(d), fin: fin ? iso(fin) : '', de, a, note: note - (passee ? 7 : 0) - l.length * 0.1, passee })
  }
  for (const m of t.matchAll(new RegExp(`\\bdu (?:${J} )?(\\d{1,2})(?:er)?(?: ${M})?(?: (20\\d\\d))? (?:au|jusqu'au) (?:${J} )?(\\d{1,2})(?:er)? ${M}(?: (20\\d\\d))?`, 'g'))) {
    const mf = moisDe(m[7]), md = m[3] ? moisDe(m[3]) : mf, fin = bientot(mf, Number(m[6]), m[8]), d = fin && vraie(m[4] ? Number(m[4]) : fin.getFullYear() - (md > mf ? 1 : 0), md, Number(m[2]))
    poser(m, d, fin, undefined, 6)
  }
  for (const m of t.matchAll(/\bdu (\d{1,2})[/.](\d{1,2})(?:[/.](\d{4}|\d{2}))? au (\d{1,2})[/.](\d{1,2})(?:[/.](\d{4}|\d{2}))?/g)) {
    const fin = bientot(Number(m[5]) - 1, Number(m[4]), m[6]), d = fin && vraie(fin.getFullYear() - (Number(m[2]) > Number(m[5]) ? 1 : 0), Number(m[2]) - 1, Number(m[1]))
    poser(m, d, fin, undefined, 6)
  }
  for (const m of t.matchAll(new RegExp(`(?:\\b${J},? (?:le )?)?\\b(\\d{1,2}|1er|premier) ${M}(?:,? (20\\d\\d))?(?![a-z])`, 'g'))) poser(m, bientot(moisDe(m[3]), /^(1er|premier)$/.test(m[2]) ? 1 : Number(m[2]), m[4]), null, m[1], 4 + (m[4] ? 1 : 0))
  for (const m of t.matchAll(new RegExp(`(?:\\b${J},? (?:le )?)?(?<![\\d/.,-])(\\d{1,2})[/.-](\\d{1,2})(?:[/.-](20\\d\\d|\\d{2}))?(?![\\d/%€]|[.,]\\d)`, 'g'))) {
    const mm = Number(m[3])
    if (mm < 1 || mm > 12 || (!m[1] && !m[4] && !/(le|rdv|date)\s*:?\s*$/.test(t.slice(Math.max(0, m.index! - 8), m.index)))) continue
    poser(m, bientot(mm - 1, Number(m[2]), m[4]), null, m[1], 3 + (m[4] ? 1 : 0))
  }
  for (const m of t.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g)) poser(m, vraie(+m[1], +m[2] - 1, +m[3]), null, undefined, 4)
  return l
}

const HEURES_EN_LETTRES = ['minuit', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt', 'vingt et une', 'vingt-deux', 'vingt-trois']
type HeureLue = { h: string; fin: string; de: number; note: number }
function heures(t: string): HeureLue[] {
  const l: HeureLue[] = []
  const H = '([01]?\\d|2[0-3]) ?(?:heures?|h|:) ?([0-5]\\d)?(?!\\d| ?(?:avant|apres|de (?:route|marche|trajet)))'
  for (const m of t.matchAll(new RegExp(`(?<![\\d:/.,+-])(de |entre )?${H}(?:\\s?(a|-|–|—|et|jusqu'a)\\s?${H})?`, 'g'))) {
    if (!/h|:|heure/.test(m[0]) || (/:/.test(m[0]) && !m[3])) continue
    // « à 10h30 et 15h » : deux séances, pas une fin
    const avant = t.slice(Math.max(0, m.index! - 34), m.index), ligne = avant.slice(avant.lastIndexOf('\n') + 1)
    let note = 0
    // les portes, la mise en place, l'heure d'envoi, une durée, les horaires d'un musée : pas l'heure du rendez-vous
    if (/(ouverture|portes?|accueil|envoye|nocturne|jusqu'a|duree|preparation|cuisson|tombola|attendus?|installation|fermeture)[^\n]{0,26}$/.test(ligne)) note -= 4
    // l'heure d'envoi d'un message, seule au bout de sa ligne ou sur la sienne
    if (/^\d\d:\d\d$/.test(m[0]) && /^\s*(\n|$)/.test(t.slice(m.index! + 5)) && (/ {2}$|^$/.test(ligne) || /[h)!.]\s$/.test(ligne))) note -= 1.5
    if (/(billetterie|prevente|vente generale|mise en vente)[^\n]{0,40}$/.test(t.slice(Math.max(0, m.index! - 64), m.index))) note -= 5
    if (/(coup d'envoi)[^\n]{0,10}$/.test(ligne)) note -= 1
    if (/(rdv|rendez-vous|a|des|debut|heure)\s*:?\s*$/.test(ligne)) note += 1
    // la pesée finit, le tournoi commence
    const avantTout = /(pesee|echauffement|enregistrement|pointage)[^\n]{0,12}$/.test(ligne)
    l.push({ h: `${deux(Number(m[2]))}:${m[3] ?? '00'}`, fin: m[5] && !avantTout && (m[4] !== 'et' || m[1] === 'entre ') ? `${deux(Number(m[5]))}:${m[6] ?? '00'}` : '', de: m.index!, note })
  }
  for (const m of t.matchAll(new RegExp(`(?:\\ba |, |^)(${[...HEURES_EN_LETTRES].reverse().join('|')}) heures?(?: (trente|quinze))?`, 'gm'))) l.push({ h: `${deux(HEURES_EN_LETTRES.indexOf(m[1]))}:${m[2] === 'trente' ? '30' : m[2] ? '15' : '00'}`, fin: '', de: m.index!, note: 1 })
  if (/\ba midi\b/.test(t)) l.push({ h: '12:00', fin: '', de: t.search(/\ba midi\b/), note: 0 })
  return l
}

const RUE = /\b(?:\d{1,4}\s?(?:bis|ter)?,?\s+)?(rue|avenue|av\.|boulevard|bd|place|quai|route|chemin|impasse|all[ée]e|cours|cour|esplanade|square|passage|faubourg|rond-point|sentier)\b/i
const CP = /\b(\d{5})\s+([A-ZÀ-Ý][\p{L}' -]{1,40})/u
const PAS_LIEU = /(€|eur\b|n[°o] |command|billet|reserv|confirm|patient|apporte|prevoir|voyageur|personne|classe|tarif|total|www|http|@|\btel\b|invit|bonjour|madame|monsieur|objet|rsvp|merci|etage|place \d|voiture)/
/** Une ligne qui a l'air du nom d'un lieu, pas d'une phrase ni d'une date. */
const nomDeLieu = (t: string) => t.length > 2 && t.length < 60 && !PAS_LIEU.test(plat(t)) && !/\d{1,2}\s?[h:]\s?\d|\d{4}|[!?]$/.test(t) && !/\d\s?h\b|\d\s?min\b/i.test(t) && !new RegExp(`\\b${M} |\\b${J} \\d`).test(plat(t)) && t.split(' ').length < 9
/** Une ligne qui commence par ce qu'elle est : « Théâtre de l'Essaïon », « Salon Les Ciseaux d'Or ». */
const ENSEIGNE = /^(?:(?:petit|grand) )?(?:th[ée][âa]tre|salon|cabinet|clinique|h[ôo]pital|centre|maison de sant[ée]|mus[ée]e|gymnase|stade|piscine|mairie|[ée]glise|salle|auditorium|parc|domaine|ch[âa]teau|cin[ée]ma|m[ée]diath[èe]que|biblioth[èe]que|conservatoire|restaurant|institut|laboratoire|pharmacie|garage|z[ée]nith|op[ée]ra)\s+(?!\d)\S/i
const sansBout = (t: string) => t.replace(/^[\s•·*\-–—:,📍]+|[\s,;:.\-–—]+$/gu, '').replace(/,?\s*france$/i, '').trim()

/** Dans une ligne, l'adresse et ce qui la précède : « C'est chez nous, 8 rue des Lilas à Ris-Orangis (interphone B) ». */
const ADRESSE = /(\d{1,4}\s?(?:bis|ter|[A-C](?=[ ,]))?,?\s+(?:rue|avenue|av\.|boulevard|bd|place|quai|route|chemin|impasse|all[ée]e|cours|cour|esplanade|square|passage|faubourg|rond-point|sentier)\b.*)$/i
/** « C'est chez nous », « Je vous confirme la visite » : une phrase, pas le nom d'un lieu. */
const PHRASE = /\b(c['’]est|je|nous|vous|on|est|sera|rendez|visite|avec|confirme|adresse|studio \d)\b/i
function lieuDe(brutes: readonly Ligne[], titre: string): string {
  const l = suivies(brutes), bon = (x?: string): x is string => !!x && nomDeLieu(x) && plat(x) !== plat(titre) && !PHRASE.test(x)
  const enseigne = l.map((x) => x.t.split('  ')[0]).find((x) => ENSEIGNE.test(x) && bon(x) && x.length < 48)
  // une adresse, et le nom juste au-dessus
  const k = l.findIndex((x) => CP.test(x.t) || ADRESSE.test(x.t))
  const i = k >= 0 ? k : l.findIndex((x) => RUE.test(x.t) && x.t.length < 70 && !/[.!?]$/.test(x.t))
  if (i >= 0) {
    let debut = i, ici = l[i].t, avant = ''
    const m = ici.match(ADRESSE)
    // (la phrase s'arrête au point, à la parenthèse)
    if (m) [avant, ici] = [sansBout(ici.slice(0, m.index).replace(/(?:^|\s)(?:au|à|a)\s*$/i, '')), m[1].replace(/\s*[(;].*$|(?<=\p{L}{3})\.\s.*$/u, '')]
    // « 8 boulevard de Bercy » puis « 75012 PARIS »
    const morceaux = [sansBout(ici)]
    if (!CP.test(ici) && l[i + 1] && CP.test(l[i + 1].t) && l[i + 1].t.length < 50) morceaux.push(sansBout(l[i + 1].t.replace(/(?<=\p{L}{3})\.\s.*$/u, '')))
    else if (CP.test(ici) && !RUE.test(ici) && l[i - 1] && RUE.test(l[i - 1].t)) (debut = i - 1, morceaux.unshift(sansBout(l[i - 1].t)))
    const dessus = l[debut - 1] && sansBout(l[debut - 1].t.replace(/^(?:à la|à l['’]|au|à|dans la|dans le|dans l['’]|chez|lieu\s*:)\s*/i, ''))
    const nom = avant ? (bon(avant) ? majuscule(enNom(avant)) : '') : bon(dessus) && (ENSEIGNE.test(dessus) || !enseigne) ? majuscule(enNom(dessus)) : enseigne ? enNom(sansBout(enseigne)) : ''
    return [nom, ...morceaux.map((x) => enNom(x.replace(/\s[-–—]\s*(?:m[ée]tro|rer|bus|tram|parking)\b.*$/i, '')))].filter(Boolean).join(', ').slice(0, 160)
  }
  if (enseigne) return enNom(sansBout(enseigne))
  // « au stade Robin », « à la mairie de Milly-la-Forêt », « en salle polyvalente », « à l'auditorium Xenakis »
  const t = l.map((x) => x.t).join('\n')
  const m = t.match(/(?:^|[\s,])(?:à la|à l['’]\s?|en l['’]\s?|au|aux|en|dans la|dans le|chez)\s?((?:hall|stade|gymnase|mairie|[ée]glise|salle|auditorium|th[ée][âa]tre|mus[ée]e|parc|piscine|domaine|ch[âa]teau|cin[ée]ma|centre|maison|m[ée]diath[èe]que|biblioth[èe]que|conservatoire|[ée]cole|coll[èe]ge|lyc[ée]e|restaurant|royal kids|complexe|patinoire|bowling|club|foyer|h[ôo]pital|clinique|cabinet)\b[^\n.,;:!()]{0,46})/i)
  if (m && !/^maison$/i.test(sansBout(m[1]))) return majuscule(sansBout(m[1]).replace(/\s+(?:pour|avec|à partir|de \d|le \d).*$/i, ''))
  const v = l.find((x) => /^(?:lieu|où|adresse)\s*:/i.test(x.t))
  return v ? sansBout(v.t.replace(/^[^:]*:/, '')) : ''
}

const BRUIT = /^(e-?ticket|e-?billet|billet|ticket|ticketmaster|fnac|fnac spectacles|sncf connect|doctolib|thefork|booking\.com|airbnb|votre |merci|bonjour|madame|monsieur|cher|chère|rendez-vous confirm|r[ée]servation|confirmation|num[ée]ro|commande|r[ée]f[ée]rence|entr[ée]e|invitation|tu es invit|vous [êe]tes invit|vf\b|vo\b|vost|planity|treatwell|maiia|keldoc|qare|eventbrite|weezevent|shotgun|helloasso|billetweb|digitick|billetreduc|messages?$|rappel de|sms\b|coucou|hello|salut|bonsoir|(?:cours|s[ée]ance|place|activit[ée]) r[ée]serv|c['’]est r[ée]serv|r[ée]serv[ée]e?\b)/i
/** Le plus gros titre du document, sur ses deux ou trois lignes. */
function grosTitre(l: readonly Ligne[], sauf: RegExp = BRUIT): string {
  const c = l.map((x, i) => ({ x, i })).filter(({ x }) => x.t.length > 2 && !sauf.test(x.t) && !/\d{1,2}\s?[h:]\s?\d\d|€|\d{5}/.test(x.t) && !new RegExp(`\\b\\d{1,2} ${M}`).test(plat(x.t)) && /\p{L}{3}/u.test(x.t))
  if (!c.length) return ''
  const h = Math.max(...c.map(({ x }) => x.h)), i = c.find(({ x }) => x.h > h * 0.82)!.i, t = [l[i].t]
  if (h > 1.15) for (let k = i + 1; k < l.length && k < i + 3 && l[k].h > l[i].h * 0.82 && l[k].h < l[i].h * 1.25 && !sauf.test(l[k].t) && !/\d{1,2}\s?[h:]\s?\d\d|\d{4}/.test(l[k].t); k++) t.push(l[k].t)
  return sansCrier(sansBout(t.join(' ')))
}
/** La signature d'une invitation : « Bisous, Manon ». */
const SIGNE = /(?:[Bb]isous?|[Bb]iz|[Àà] bient[ôo]t|[Jj]e t['’]embrasse|[Oo]n t['’]attend)[\s,!:.]*(\p{Lu}\p{Ll}{2,})\s*$/mu
const de = (n: string) => (/^[aeiouyhàâéèêëîïôûü]/i.test(n) ? `d’${n}` : `de ${n}`)
const court = (t: string) => { const x = sansBout(t.replace(/\s+/g, ' ')); return x.length <= 50 ? x : x.slice(0, 51).replace(/\s+\S*$/, '').replace(/[\s,;:–-]+$/, '') }
const nomPropre = enNom

const SOINS: [RegExp, string][] = [[/pediatr/, 'Pédiatre'], [/dentaire|dentiste|dental/, 'Dentiste'], [/orthodon/, 'Orthodontiste'], [/orthophon/, 'Orthophoniste'], [/ophtalm/, 'Ophtalmo'], [/dermato/, 'Dermatologue'], [/gyneco|sage-femme/, 'Gynécologue'], [/osteo/, 'Ostéopathe'], [/kine/, 'Kiné'], [/psych/, 'Psychologue'], [/cardiolog/, 'Cardiologue'], [/\borl\b/, 'ORL'], [/vaccin/, 'Vaccin'], [/radio|irm|scanner|echograph/, 'Radio'], [/laboratoire|prise de sang/, 'Prise de sang'], [/veterinaire/, 'Vétérinaire'], [/medecin|generaliste/, 'Médecin']]

const BEAUTE: [RegExp, string][] = [[/coiff|brushing|barbier|barber|\bcoupe\b|coloration|balayage/, 'Coiffeur'], [/manucure|ongle|semi-permanent|nail/, 'Manucure'], [/epilation|esthetic|institut|soin du visage|\bcils\b/, 'Institut'], [/massage|\bspa\b|hammam/, 'Massage'], [/tatou/, 'Tatoueur']]

type Contexte = { t: string; p: string; l: Ligne[]; h: HeureLue[] }
type Reponse = { genre: EvenementLu['genre']; titre: string; lieu?: string; heure?: string; heure_fin?: string; note?: string }
/** De quel genre de document il s'agit : le plus sûr d'abord. */
function reconnaitre({ t, p, l, h }: Contexte): Reponse | null {
  if (/\b(sncf|tgv|inoui|ouigo|intercites|eurostar|thalys|ter)\b/.test(p) && h.length) {
    // « 14h02 Paris Gare de Lyon », « 16h04 Lyon Part-Dieu »
    const arrets = l.flatMap((x) => { const m = x.t.match(/^(\d{1,2})\s?[h:]\s?(\d\d)\s+(\p{Lu}.{2,40})$/u); return m ? [{ h: `${deux(Number(m[1]))}:${m[2]}`, ou: sansBout(m[3]) }] : [] })
    const trajet = t.match(/(\p{Lu}[\p{L}' -]{2,30}?)\s*(?:→|➔|>|–|—)\s*(\p{Lu}[\p{L}' -]{2,30})/u)
    const [d, a] = arrets.length > 1 ? [arrets[0], arrets[arrets.length - 1]] : [null, null], vers = a?.ou ?? trajet?.[2]
    return { genre: 'vacances', titre: vers ? `Train pour ${sansBout(vers).replace(/\s(?:gare|part-dieu|saint-charles|matabiau|montparnasse|st-jean|saint-jean|ville|tgv|perrache|flandres|europe).*$/i, '')}` : 'Train', lieu: d?.ou ?? trajet?.[1], heure: d?.h, heure_fin: a?.h }
  }
  if (/\b(embarquement|boarding|air france|easyjet|ryanair|transavia|vueling|compagnie aerienne)\b/.test(p)) {
    const arrets = l.flatMap((x) => { const m = x.t.match(/^(\d{1,2})\s?[h:]\s?(\d\d)\s+(\p{Lu}[\p{L}' -]{2,30})/u); return m ? [{ h: `${deux(Number(m[1]))}:${m[2]}`, ou: enNom(sansBout(m[3])) }] : [] })
    if (arrets.length > 1) return { genre: 'vacances', titre: `Avion pour ${arrets[arrets.length - 1].ou}`, lieu: arrets[0].ou, heure: arrets[0].h, heure_fin: arrets[arrets.length - 1].h }
    const v = t.match(/(\p{Lu}[\p{L}' ]{2,30}?)\s*(?:→|➔|>|–|—|-\s|\s-)\s*(\p{Lu}[\p{L}' ]{2,30})/u), a = (r: RegExp) => { const m = p.match(r); return m ? `${deux(Number(m[1]))}:${m[2]}` : undefined }
    return { genre: 'vacances', titre: v ? `Avion pour ${enNom(sansBout(v[2]))}` : 'Avion', lieu: v ? enNom(sansBout(v[1])) : '', heure: a(/depart[^\d\n]{0,12}(\d{1,2})\s?[h:]\s?(\d\d)/), heure_fin: a(/arrivee[^\d\n]{0,12}(\d{1,2})\s?[h:]\s?(\d\d)/) }
  }
  if (/\b(booking|airbnb|abritel|gites?|hotel|camping|nuits?)\b/.test(p) && /\b(arrivee|nuits?|check-?in|sejour|chambre)\b/.test(p)) {
    const n = l.find((x) => /^(h[ôo]tel|camping|g[îi]te|villa|chalet|r[ée]sidence|domaine|appartement)\b/i.test(x.t))
    const ville = t.match(/\b\d{5}\s+(\p{Lu}[\p{L}'-]+(?:[ -]\p{Lu}[\p{L}'-]+)*)/u)?.[1] ?? t.match(/(?:à|a) (\p{Lu}[\p{L}'-]+)(?= est|[\s,.!])/u)?.[1]
    return { genre: 'vacances', titre: ville ? `Séjour à ${ville}` : n ? sansBout(n.t) : 'Séjour' }
  }
  if (/\barrivee\b/.test(p) && /\bdepart\b/.test(p) && /\b(voyageurs?|logement|nuits?|hote|reserve)\b/.test(p)) {
    const ville = t.match(/\b\d{5}\s+(\p{Lu}[\p{L}'-]+(?:[ -]\p{Lu}[\p{L}'-]+)*)/u)?.[1]
    return { genre: 'vacances', titre: ville ? `Séjour à ${enNom(ville)}` : 'Séjour' }
  }
  if (/\b(tribune|virage|ligue [12]\b|premiere ligue|top 14|pro d2|champions league|coupe de france|starligue|betclic)\b/.test(p)) {
    const v = l.find((x) => /^\p{Lu}[^\d]{1,28}(?:\s[-–—]\s?|[-–—]\s|\svs?\.?\s)\p{Lu}[^\d]{1,28}$/u.test(x.t))
    if (v) return { genre: 'sortie', titre: `Match ${enNom(sansBout(v.t))}` }
  }
  const mariage = /\bmariage\b/.test(p) && t.match(/(\p{Lu}[\p{L}-]+)\s*(?:&|et)\s*(\p{Lu}[\p{L}-]+)/u)
  if (mariage) return { genre: 'evenement', titre: `Mariage ${de(nomPropre(mariage[1]))} et ${nomPropre(mariage[2])}` }
  // « je fête mes 7 ans… Bisous, Jade »
  const signe = /\b(?:je fete mes \d|mon anniversaire|mes \d{1,2} ans)\b/.test(p) && SIGNE.exec(t)?.[1]
  if (signe) return { genre: 'evenement', titre: `Anniversaire ${de(nomPropre(signe))}` }
  const fete = t.match(/(\p{Lu}[\p{L}-]+)\s+(?:f[êe]te|va avoir|souffle)\s+(?:ses\s+)?(\d{1,2})/u) ?? t.match(/anniversaire (?:de |d['’])(\p{Lu}[\p{L}-]+)/u)
  if (fete) return { genre: 'evenement', titre: `Anniversaire ${de(nomPropre(fete[1]))}` }
  const dr = t.match(/\b(?:Dr|Docteur|DR)\.?[ \t]+((?:\p{Lu}[\p{L}'-]+[ \t]?){1,3})/u), soin = SOINS.find(([r]) => r.test(p))
  if (/doctolib|consultation|\b(rdv|rendez-vous)\b.*(dr|docteur|cabinet)|(dr|docteur|cabinet).*\b(rdv|rendez-vous)\b/s.test(p) && (dr || soin)) {
    const qui = dr && nomPropre(dr[1].trim()).split(' ').slice(-1)[0]
    return { genre: 'rdv', titre: soin ? `${soin[1]}${qui ? `, Dr ${qui}` : ''}` : `Dr ${qui}` }
  }
  const beaute = !/dr |docteur/.test(p) && BEAUTE.find(([r]) => r.test(p))
  if (beaute && /\b(rdv|rendez-vous|reservation)\b/.test(p)) {
    const chez = l.find((x) => ENSEIGNE.test(x.t))?.t.replace(/^(?:salon|institut)\s+(?:de (?:coiffure|beaut[ée])\s+)?/i, '')
    return { genre: 'rdv', titre: `${beaute[1]}${chez ? `, ${enNom(sansBout(chez))}` : ''}` }
  }
  if (/thefork|lafourchette|\brestaurant\b|\bbrunch\b|\bcouverts?\b|reservation[^\n]*\n(?:.*\n){0,6}?.*\b\d+ personnes?\b/.test(p) && !/spectacle|concert/.test(p)) {
    const i = l.findIndex((x) => RUE.test(x.t) || CP.test(x.t)), n = i > 0 && nomDeLieu(l[i - 1].t) ? sansBout(l[i - 1].t) : grosTitre(l)
    const repas = !h[0] ? 'Repas' : h[0].h >= '17:00' ? 'Dîner' : h[0].h < '11:30' ? 'Brunch' : 'Déjeuner'
    return { genre: 'repas', titre: !n ? 'Restaurant' : /^le /i.test(n) ? `${repas} au ${n.slice(3)}` : /^(la|l['’])/i.test(n) ? `${repas} à ${n[0].toLowerCase()}${n.slice(1)}` : `${repas} chez ${n}` }
  }
  if (/\b(ugc|pathe|gaumont|mk2|kinepolis|cgr|megarama|cinema|cine cite|vostfr|vf - |vo - )/.test(p)) {
    return { genre: 'sortie', titre: `Cinéma : ${grosTitre(l, new RegExp(`${BRUIT.source}|^(ugc|path[ée]|gaumont|mk2|cgr|m[ée]garama|kin[ée]polis|cin[ée]ma|salle|\\d+ place)`, 'i'))}` }
  }
  // un courrier, un e-mail : son objet
  const objet = t.match(/^(?:objet|sujet)\s*:\s*(.+)$/im)?.[1]
  if (objet) {
    const o = sansBout(objet.replace(/^(?:re|tr|fwd?)\s*:\s*/i, '').replace(/^(?:confirmation|rappel|invitation)\s*(?:de|d['’]|à|:|-)?\s*(?:votre\s|la\s|l['’])?/i, '')), q = plat(o)
    return { genre: /reunion|rendez|convocation|entretien|visite medicale|conseil/.test(q) ? 'rdv' : /audition|concert|spectacle|sortie|expo|theatre|gala/.test(q) ? 'sortie' : /stage|atelier|cours|match|tournoi|entrainement/.test(q) ? 'activite' : 'evenement', titre: majuscule(o) }
  }
  if (/\b(match|tournoi|coup d'envoi|adversaire|u\d{1,2}\b|championnat|plateau)\b/.test(p)) {
    const contre = t.match(/adversaire\s*:\s*(.+)/i)?.[1] ?? t.match(/contre\s+(\p{Lu}[^\n,.]{2,30})/u)?.[1]
    const sport = /foot/.test(p) ? 'foot' : /hand/.test(p) ? 'hand' : /basket/.test(p) ? 'basket' : /rugby/.test(p) ? 'rugby' : /volley/.test(p) ? 'volley' : /tennis/.test(p) ? 'tennis' : /judo/.test(p) ? 'judo' : ''
    return { genre: 'activite', titre: `${/tournoi/.test(p) ? 'Tournoi' : /plateau/.test(p) ? 'Plateau' : 'Match'}${contre ? ` contre ${sansBout(contre)}` : sport ? ` de ${sport}` : ` ${grosTitre(l)}`}` }
  }
  if (/\bexpo(sition)?\b/.test(p)) return { genre: 'sortie', titre: `Expo ${grosTitre(l, new RegExp(`${BRUIT.source}|^(mus[ée]e|exposition|expo\\b|du |galerie)`, 'i'))}` }
  if (/ticketmaster|fnac spectacles|\bconcert\b|\btour\b|\btournee\b|ouverture des portes/.test(p)) {
    const a = grosTitre(l)
    // (« Spectacle musical » : son nom suffit ; « Concert de Le Petit Prince » ne se dit pas)
    return { genre: 'sortie', titre: /concert/i.test(a) || !a ? a || 'Concert' : /\bspectacle\b|\btheatre\b|\bcirque\b|\bballet\b/.test(p) && !/\bconcert\b/.test(p) ? nomPropre(a) : /^(?:le|la|les|l['’])\b/i.test(a) ? `Concert : ${nomPropre(a)}` : `Concert ${de(nomPropre(a))}` }
  }
  return null
}

/** « La réunion du conseil syndical est fixée au… », « Les classes iront visiter la Cité des Sciences » : ce que dit la phrase. */
function phrase(t: string): { titre: string; lieu?: string; genre?: EvenementLu['genre'] } | null {
  const v = t.match(/(?:visiter|visite (?=de|du|d['’])|se rendr\S+ |iront |ira |irons |partir(?:ont|a) |sortie (?:scolaire )?(?=[àa]))(?:(?:à|au|aux|de|du|en)\s)?\s*((?:la |le |les |l['’])?\p{Lu}[^.,;:\n(]{2,50}?)(?=\s(?:le|les|ce|du|de \d|à \d|pour|avec|dans|dès)\s|[.,;:\n(]|$)/u)
  if (v) {
    const ou = sansBout(v[1]), nu = ou.replace(/^(?:la |le |les |l['’])/i, '')
    return { titre: /^le /i.test(ou) ? `Visite du ${nu}` : /^les /i.test(ou) ? `Visite des ${nu}` : /^la /i.test(ou) ? `Visite de la ${nu}` : /^l['’]/i.test(ou) ? `Visite de l’${nu}` : `Sortie : ${ou}`, lieu: majuscule(nu), genre: 'sortie' }
  }
  // « Je t'invite à ma pyjama party », et la signature : « Bisous, Manon »
  const i = t.match(/(?:t['’]?\s?|vous\s)invit\S*\s(?:tous?\s|toutes?\s)?(?:à|au|pour)\s(?:mon|ma|notre|la|le|un|une|l['’])?\s?([^\n.,!:]{4,44}?)(?=\s(?:le|ce|du|qui|à \d|chez|samedi|dimanche|vendredi|mercredi)\b|[\n.,!:]|$)/iu)
  if (i && !/anniversaire|mariage|bapt[êe]me/i.test(i[1])) {
    const de = SIGNE.exec(t)?.[1]
    return { titre: majuscule(sansBout(i[1])) + (de ? ` ${/^[aeiouyhàâéèêëîïôûü]/i.test(de) ? 'd’' : 'de '}${de}` : ''), genre: 'evenement' }
  }
  const n = t.match(/(?:^|[\s'’])((?:r[ée]union|f[êe]te|kermesse|spectacle|assembl[ée]e|conseil|go[ûu]ter|repas|match|cours|stage|visite|sortie|concert|entretien|atelier|ap[ée]ro|barbecue|soir[ée]e|anniversaire|d[îi]ner|d[ée]jeuner|brunch|inventaire|formation|r[ée]p[ée]tition|audition|rentr[ée]e|remise|journ[ée]e|c[ée]r[ée]monie|gala|loto|carnaval|bourse|collecte|r[ée]vision|contr[ôo]le technique|livraison|intervention|[ée]tat des lieux|signature|d[ée]m[ée]nagement|ramonage|don du sang|vide-grenier|brocante)\b(?! r[ée]serv)[^.,;:!\n]{0,60}?)(?=\s(?:est|sont|aura|auront|se |sera|seront|qui|que|le \d|du \d|à \d|de \d|d[èe]s|ce|cette|pr[ée]vu|fix[ée]|commence|chez|(?:le |ce )?(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche))|\s?[.,;:!\n(]|$)/iu)
  if (!n) return null
  const q = plat(n[1])
  return { titre: majuscule(sansBout(n[1].replace(/^revision/i, 'révision').replace(/^reunion/i, 'réunion').replace(/^(\S+) (?:de|des) (?:notre|nos|votre|vos)\b/i, '$1'))), genre: /reunion|assemblee|entretien|conseil|formation|revision|controle|livraison|intervention|etat des lieux|signature|ramonage/.test(q) ? 'rdv' : /^(gouter|repas|barbecue|diner|dejeuner|brunch|apero)/.test(q) ? 'repas' : /^(match|cours|stage|atelier|repetition)/.test(q) ? 'activite' : /^(sortie|visite|concert|spectacle)/.test(q) ? 'sortie' : 'evenement' }
}

function noteDe(t: string): string {
  const l = [
    t.match(/(?:dossier|r[ée]servation|confirmation|commande)\s*(?:n[°o]\s*)?:?\s*(?:n[°o]\s*)?([A-Z0-9][A-Z0-9./-]{4,18})\b/i)?.[1],
    t.match(/voiture\s*\d+[^\n]*/i)?.[0], t.match(/\bsalle \d+\b(?!\s*min)/i)?.[0],
    t.match(/^(?:apporte[rz]?|pr[ée]voir|[àa] apporter|n['’]oublie[^\n]*?)\s*:?[^\n]*/im)?.[0],
  ]
  return [l[0] && (/\d/.test(l[0]) || /^[A-Z]{6}$/.test(l[0])) ? `Dossier ${l[0]}` : '', ...l.slice(1)].filter(Boolean).map((x) => sansBout(x as string)).join('. ').slice(0, 200)
}

/** Le genre d'un événement d'agenda, d'après son titre (« Spectacle de Léa » : une sortie). */
export function avecGenre(e: EvenementLu, maintenant = new Date()): EvenementLu {
  const { genre } = lireEvenement(`${e.titre}\n${e.date.split('-').reverse().join('/')} ${e.heure}`, maintenant)
  return { ...e, genre: genre === 'rien' ? 'evenement' : genre }
}
/** L'événement d'un document lu (les mots et leur place), ou d'un texte collé. */
export function lireEvenement(source: readonly Morceau[] | string, maintenant = new Date()): EvenementLu {
  // un événement écrit pour un agenda (le QR code d'une affiche) : tout y est, il ne reste qu'à dire de quel genre il est
  const ecrit = typeof source === 'string' ? evenementAgenda(source) : null
  if (ecrit) return avecGenre(ecrit, maintenant)
  const l = typeof source === 'string' ? lignesDuTexte(source) : lignesDe(source)
  if (paiementSansJustificatif(l.map((x) => x.t))) return { genre: 'rien', titre: '', date: '', heure: '', date_fin: '', heure_fin: '', lieu: '', note: '', image: null, lien: '', site: '' }
  const t = l.map((x) => x.t).join('\n'), p = plat(t), h = heures(p)
  // (une phrase coupée en fin de ligne : « le mercredi 3 / février »)
  const lues = dates(p.replace(/\n/g, ' '), maintenant).length > dates(p, maintenant).length ? dates(p.replace(/\n/g, ' '), maintenant) : dates(p, maintenant)
  const d = [...lues].sort((a, b) => b.note - a.note)[0], bon = d && d.note > -3 ? d : undefined
  const r = reconnaitre({ t, p, l, h })
  // une facture, un ticket (sauf un billet de train ou un séjour, qui sont aussi un moment) : ce qui compte dans l'agenda, c'est le jour où
  // il faut la payer, s'il est encore devant nous
  const auj = iso(maintenant), argent = dArgent(l.map((x) => x.t))
  if (argent && !(r && (r.genre === 'vacances' || r.genre === 'sortie') && bon && bon.jour >= auj)) {
    const lu = lireTicket(source.length && typeof source !== 'string' ? source : l.map((x) => x.t), auj, langueDite() as LangueTicket, devise())
    const payer = argent === 'facture' && lu.papier === 'facture' && !paiementTermine(l.map((x) => x.t)) && lu.total !== 0 && lues.map((x) => ({ x, avant: p.slice(Math.max(0, x.de - 46), x.de).replace(/\n/g, ' ') })).find(({ x, avant }) => x.jour >= auj && (Date.parse(x.jour) - Date.parse(auj)) / 864e5 < 120 && !/(prochain|controle|garantie|valable)/.test(avant) && /(avant le|echeance|prelev|au plus tard|limite|exigible|a (?:regler|payer|verser) (?:le|avant)|due (?:date|by|on))[^.;]{0,30}$/.test(avant))
    if (!payer || !lu.ou) return { genre: 'rien', titre: '', date: '', heure: '', date_fin: '', heure_fin: '', lieu: '', note: '', image: null, lien: '', site: '', argent }
    return { genre: 'evenement', titre: court(`${/prelev/.test(payer.avant) ? 'Prélèvement' : 'Facture'} ${lu.ou}`), date: payer.x.jour, heure: '', date_fin: '', heure_fin: '', lieu: '', note: lu.total && lu.total > 0 ? prix(lu.total, false, lu.devise ?? devise()) : '', image: null, lien: '', site: '', argent }
  }
  let fin = bon?.fin ?? ''
  // une arrivée et un départ : un séjour
  if (bon && !fin && r?.genre === 'vacances' && /\bdepart\b/.test(p) && /\barrivee\b/.test(p) && !r.heure) fin = lues.filter((x) => x.jour > bon.jour && x.note > -3).sort((a, b) => a.de - b.de)[0]?.jour ?? ''
  // l'heure la plus proche de la date, celles qui suivent d'abord
  const horaires = /du (mardi|lundi|mercredi) au|tous les jours|ouvert (du|tous)/.test(p) && fin
  const pres = bon ? [...h].sort((a, b) => (b.note - a.note) * 60 + dist(a.de, bon) - dist(b.de, bon))[0] : h[0]
  const heure = r?.heure ?? (horaires ? '' : pres && pres.note > -4 ? pres.h : '')
  let heureFin = r?.heure_fin ?? (heure && pres?.h === heure ? pres.fin : '')
  let titre = r?.titre ?? ''
  // une lettre, un message : rien n'est écrit en gros, c'est une phrase qui dit de quoi il s'agit
  const dite = !r && Math.max(...l.map((x) => x.h)) < 1.35 ? phrase(suivies(l).map((x) => x.t).join('\n').replace(/([^.!?:\n])\n(?=[\p{Ll}\d])/gu, '$1 ')) : null
  if (dite) titre = dite.titre
  else if (!r) {
    const inv = t.match(/(?:vous invitent?|convie[nt]*|invitation)\s+(?:à|au|a)\s+(?:la |l['’]|le |une? )?([^\n.,!]{4,50})/i)?.[1]
    titre = grosTitre(l) || (inv ?? '')
  }
  const lieu = r?.lieu ?? (lieuDe(l, titre) || (dite?.lieu ?? ''))
  // « départ à 8h30, retour vers 16h45 »
  const retour = !heureFin && !fin && heure ? p.replace(/\n/g, ' ').match(/retour[^.\d]{0,40}(\d{1,2})\s?(?:heures?|h|:)\s?(\d\d)?/) : null
  if (retour && `${deux(Number(retour[1]))}:${retour[2] ?? '00'}` > heure) heureFin = `${deux(Number(retour[1]))}:${retour[2] ?? '00'}`
  const quelque = !!bon || (!!r && !!heure)
  const genre: EvenementLu['genre'] = !quelque ? 'rien' : r?.genre ?? (dite?.genre !== 'evenement' ? dite?.genre : undefined) ?? (/atelier|stage|cours|entrainement|sport/.test(p) ? 'activite' : /reunion|convocation|rendez-vous|rdv/.test(p) ? 'rdv' : /spectacle|concert|theatre|visite|festival|escape|laser|bowling|parc |zoo|aquarium|humour|cirque/.test(p) ? 'sortie' : 'evenement')
  return { genre, titre: genre === 'rien' ? '' : court(titre), date: bon?.jour ?? '', heure, date_fin: fin, heure_fin: heureFin, lieu, note: genre === 'rien' ? '' : noteDe(t), image: null, lien: '', site: '' }
}
const dist = (x: number, d: DateLue) => (x >= d.a ? x - d.a : (d.de - x) * 1.6 + 25)
