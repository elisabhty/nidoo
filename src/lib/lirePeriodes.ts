// Les vacances écrites par l'école, d'où qu'elles viennent (Elisa, 28 déc. : « l'import depuis un calendrier compatible, un fichier ICS ou un
// document scolaire, avec validation avant enregistrement ») : le texte d'un PDF ou d'une photo, un fichier .ics, le calendrier du téléphone.
// Ici, on lit ; rien ne s'enregistre avant que le parent ait relu (src/components/vacancesEcole.tsx).
import { genreDe } from '../../supabase/functions/sync-ical/genres'
import { ecart, estJour, plus } from './garde'
import type { Periode } from './calendrierScolaire'

/** `sur` : c'est bien un congé (coché d'avance) ; sinon une date du calendrier de l'école qui n'en est peut-être pas un. */
export type PeriodeLue = Omit<Periode, 'de'> & { sur: boolean }

/** Sans accents ni majuscules, lettre pour lettre : une place dans l'un est la même dans l'autre. */
const plat = (t: string) => t.split('').map((c) => (/[’‘`´]/.test(c) ? "'" : /[\u00a0\u202f\u2009]/.test(c) ? ' ' : /[–—−～]/.test(c) ? '-' : c < '\u0700' ? c.normalize('NFD')[0]?.toLowerCase()[0] ?? c : c)).join('')
const chiffres = (t: string) => t.replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xff10))
/** Les douze mois, en français, anglais, espagnol, portugais, italien, allemand, néerlandais, puis en arabe (celui du Maroc aussi). */
const MOIS: string[][] = [
  ['janvier', 'janv', 'january', 'jan', 'enero', 'ene', 'janeiro', 'gennaio', 'gen', 'januar', 'jänner', 'januari', 'يناير', 'كانون الثاني'],
  ['fevrier', 'fevr', 'fev', 'february', 'feb', 'febrero', 'fevereiro', 'febbraio', 'februar', 'februari', 'فبراير', 'شباط'],
  ['mars', 'march', 'mar', 'marzo', 'marco', 'marz', 'maart', 'mrt', 'مارس', 'اذار'],
  ['avril', 'avr', 'april', 'apr', 'abril', 'abr', 'aprile', 'ابريل', 'نيسان'],
  ['mai', 'may', 'mayo', 'maio', 'maggio', 'mag', 'mei', 'ماي', 'مايو', 'ايار'],
  ['juin', 'june', 'jun', 'junio', 'junho', 'giugno', 'giu', 'juni', 'يونيو', 'حزيران'],
  ['juillet', 'juil', 'july', 'jul', 'julio', 'julho', 'luglio', 'lug', 'juli', 'يوليوز', 'يوليو', 'تموز'],
  ['aout', 'august', 'aug', 'agosto', 'ago', 'augustus', 'غشت', 'اغسطس', 'اب'],
  ['septembre', 'sept', 'september', 'sep', 'septiembre', 'setiembre', 'setembro', 'set', 'settembre', 'شتنبر', 'سبتمبر', 'ايلول'],
  ['octobre', 'oct', 'october', 'octubre', 'outubro', 'out', 'ottobre', 'ott', 'oktober', 'okt', 'اكتوبر', 'تشرين الاول'],
  ['novembre', 'nov', 'november', 'noviembre', 'novembro', 'نونبر', 'نوفمبر', 'تشرين الثاني'],
  ['decembre', 'dec', 'december', 'diciembre', 'dic', 'dezembro', 'dez', 'dicembre', 'dezember', 'دجنبر', 'ديسمبر', 'كانون الاول'],
].map((l) => l.map(plat))
const NOM_MOIS = MOIS.flat().sort((a, b) => b.length - a.length).join('|')
const moisDe = (t: string) => MOIS.findIndex((l) => l.includes(t.replace(/\.$/, ''))) + 1

type Date_ = { j: number; m: number; a: number | null; i: number; n: number }
const JM = `(\\d{1,2})(?:er|st|nd|rd|th|o|a|º|ª|\\.)?`
/** « 19 - 23 décembre 2026 », « 19 décembre 2026 », « December 19, 2026 », « 2026-12-19 », « 19/12/2026 », « 21.12. », « 2026年12月19日 » */
function dates(ligne: string, moisDabord: boolean, seules = true): Date_[] {
  const r: Date_[] = [], pris: [number, number][] = [], libre = (i: number, n: number) => !pris.some(([x, y]) => i < y && x < i + n)
  const poser = (i: number, n: number, l: Omit<Date_, 'i' | 'n'>[]) => {
    if (!libre(i, n) || l.some((d) => d.m < 1 || d.m > 12 || d.j < 1 || d.j > 31)) return
    // (l'expression a pu prendre la lettre d'avant)
    const saut = /^[^\p{L}\d]*/u.exec(ligne.slice(i, i + n))![0].length
    pris.push([i + saut, i + n]); l.forEach((d, k) => r.push({ ...d, i: i + saut + k, n: n - saut }))
  }
  const an = (t: string | undefined) => (t ? (t.length === 2 ? 2000 + +t : +t) : null)
  for (const m of ligne.matchAll(/(\d{4})\s?年\s?(\d{1,2})\s?月\s?(\d{1,2})\s?日?|(\d{4})\s?년\s?(\d{1,2})\s?월\s?(\d{1,2})\s?일?/g)) poser(m.index!, m[0].length, [{ a: +(m[1] ?? m[4]), m: +(m[2] ?? m[5]), j: +(m[3] ?? m[6]) }])
  for (const m of ligne.matchAll(/(\d{1,2})\s?[月월]\s?(\d{1,2})\s?[日일]?/g)) poser(m.index!, m[0].length, [{ a: null, m: +m[1], j: +m[2] }])
  for (const m of ligne.matchAll(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/g)) poser(m.index!, m[0].length, [{ a: +m[1], m: +m[2], j: +m[3] }])
  for (const m of ligne.matchAll(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)/g)) poser(m.index!, m[0].length, [moisDabord ? { a: an(m[3]), m: +m[1], j: +m[2] } : { a: an(m[3]), m: +m[2], j: +m[1] }])
  // « du 19 au 23 décembre », « 21.-31. Dezember », « 12-16 octubre »
  for (const m of ligne.matchAll(new RegExp(`(?:^|[^\\d/.:-])${JM}\\s?(?:-|/|au|to|al|a|bis|t/m|tot|e|et|und|and|y)\\s?(?:[a-z]+\\.?\\s)?(?:le |el |il |o |dem |den )?${JM}\\s?(?:de |of |d')?(${NOM_MOIS})\\.?(?![a-z])(?:,?\\s?(?:de |del )?(\\d{4}))?`, 'g'))) poser(m.index!, m[0].length, [{ a: an(m[4]), m: moisDe(m[3]), j: +m[1] }, { a: an(m[4]), m: moisDe(m[3]), j: +m[2] }])
  // « December 21-31, 2026 »
  for (const m of ligne.matchAll(new RegExp(`(?:^|[^a-z])(${NOM_MOIS})\\.?\\s${JM}\\s?(?:-|to|through|thru|and|&)\\s?${JM}(?![\\d/])(?:,?\\s(\\d{4}))?`, 'g'))) poser(m.index!, m[0].length, [{ a: an(m[4]), m: moisDe(m[1]), j: +m[2] }, { a: an(m[4]), m: moisDe(m[1]), j: +m[3] }])
  for (const m of ligne.matchAll(new RegExp(`(?:^|[^\\d])${JM}\\s?(?:de |of |d')?(${NOM_MOIS})\\.?(?![a-z])(?:,?\\s?(?:de |del )?(\\d{4}))?`, 'g'))) poser(m.index!, m[0].length, [{ a: an(m[3]), m: moisDe(m[2]), j: +m[1] }])
  for (const m of ligne.matchAll(new RegExp(`(?:^|[^a-z])(${NOM_MOIS})\\.?\\s${JM}(?![\\d/:])(?:,?\\s(\\d{4}))?`, 'g'))) poser(m.index!, m[0].length, [{ a: an(m[3]), m: moisDe(m[1]), j: +m[2] }])
  if (seules) for (const m of ligne.matchAll(/(?:^|[^\d:h])(\d{1,2})[/.](\d{1,2})\.?(?![\d:])/g)) poser(m.index!, m[0].length, [moisDabord ? { a: null, m: +m[1], j: +m[2] } : { a: null, m: +m[2], j: +m[1] }])
  return r.sort((a, b) => a.i - b.i)
}

/** Le jour écrit est celui où l'école reprend, pas le dernier jour de congé. */
const REPRISE = /reprise|reprennent|retour|rentree|return|resume|reopen|back to school|classes begin|reanud|regreso|vuelta|retorno|regresso|reinicio|rientro|ripresa|wiederbeginn|schulbeginn|unterrichtsbeginn|hervat|开学|開学|登校/
/** … et celui où elle finit, le soir, pas le premier jour de congé. */
const FIN_DES_COURS = /fin des (?:cours|classes)|apres la classe|dernier jour|last day|after school|dismissal|ultimo dia|ultimo giorno|letzter schultag|laatste schooldag/
const PETITS = "du|au|le|la|les|l|from|to|until|through|del|al|el|dal|vom|dem|den|bis|von|van|tot|am|on|em|a|de|el dia|das|matin|soir|inclus|inclusive|included|(?:lun|mar|mercre|jeu|vendre|same)di|dimanche|(?:mon|tues|wednes|thurs|fri|satur|sun)day|mon|tue|wed|thu|fri|sat|sun|lunes|martes|miercoles|jueves|viernes|sabado|domingo|(?:segunda|terca|quarta|quinta|sexta)(?:-feira)?|(?:lune|marte|mercole|giove|vener)di|domenica|(?:mon|diens|donners|frei|sams|sonn)tag|mittwoch|(?:maan|dins|woens|donder|vrij|zater|zon)dag|من|الى|يوم"
/** Ce qui touche aux dates (« : du samedi … », « … (reprise le matin) ») n'est pas dans le nom. */
const AVANT_DATE = new RegExp(`(?:^|[\\s|:;,.(\\[•·*/-])(?:${PETITS})?[\\s|:;,.(\\[•·*/-]*$`, 'i'), APRES_DATE = new RegExp(`^[\\s|:;,.)\\]•·*/-]*(?:(?:${PETITS})(?=[\\s|:;,.)\\]•·*/-]|$))?[\\s|:;,.)\\]•·*/-]*`, 'i')
/** Les mots des congés que `genreDe` ne connaît pas seuls : « Toussaint », « Relâche ». */
const CONGE = /conge|automne|toussaint|noel|hiver|printemps|paques|carnaval|ascension|pentecote|(?:^|\s)ete(?:\s|$)|relache|fetes|christmas|easter|winter|spring|summer|autumn|fall|thanksgiving|memorial|labor day|navidad|semana santa|verano|natal|pascoa|natale|pasqua|weihnacht|ostern|pfingst|herbst|(?:^|\s)(?:aid|eid)(?:\s|$)|عيد|عطلة|休み|연휴/
/** Du temps d'école, pas des vacances : « Term 1 », « 2e trimestre », « Rentrée ». */
const ECOLE = /(?:^|[^a-z-])(?:term|trimester|semester|quarter|trimestre|semestre|halbjahr|session|periode)\s?(?:\d|[ivx]+(?![a-z]))|(?:\d|first|second|third|fourth|1er|2e|3e)(?:st|nd|rd|th|e|er)?\s(?:term|trimester|semester|quarter|trimestre|semestre|periode)|(?:first|last|premier|dernier) (?:day|jour)|day of school|rentree|semester begins|classes begin|学期|학기/

/** Le texte d'un document de l'école : une ligne, des vacances. `aujourdhui` et `debut` (le début de l'année scolaire) donnent l'année quand elle
 *  n'est pas écrite ; `pays` : au États-Unis, « 12/19 » est le 19 décembre. */
export function lirePeriodes(texte: string, o: { aujourdhui: string; debut?: string; pays?: string }): PeriodeLue[] {
  const lignes = chiffres(texte.normalize('NFC')).split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean), tout = plat(lignes.join('\n'))
  // « 2026-2027 », « année 2026/27 » : l'année scolaire du document
  const annee = /(20\d{2})\s?[-/]\s?(20\d{2}|\d{2})(?![-/.\d])/.exec(tout), depart = annee && (+annee[2] % 100) === (+annee[1] + 1) % 100 ? +annee[1] : null
  // jour ou mois d'abord ? un nombre au-dessus de douze le dit ; sinon, l'habitude du pays
  const paires = [...tout.matchAll(/(?:^|[^\d])(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?(?!\d)/g)]
  const moisDabord = paires.some((m) => +m[2] > 12) ? true : paires.some((m) => +m[1] > 12) ? false : ['US', 'PH'].includes(o.pays ?? '')
  const deb = o.debut ?? '09-01', md = (d: Date_) => `${String(d.m).padStart(2, '0')}-${String(d.j).padStart(2, '0')}`
  const jour = (d: Date_, apres?: string): string | null => {
    const ecrit = (a: number) => { const j = `${a}-${md(d)}`; return estJour(j) ? j : null }
    if (d.a) return ecrit(d.a)
    if (apres) { const j = ecrit(+apres.slice(0, 4)); return j && j >= apres ? j : ecrit(+apres.slice(0, 4) + 1) }
    if (depart) return ecrit(md(d) >= deb ? depart : depart + 1)
    const ici = +o.aujourdhui.slice(0, 4), l = [ici - 1, ici, ici + 1].map(ecrit).filter((j): j is string => !!j)
    return l.sort((a, b) => Math.abs(ecart(o.aujourdhui, a) - 110) - Math.abs(ecart(o.aujourdhui, b) - 110))[0] ?? null
  }
  const r: PeriodeLue[] = [], termes: { du: string; au: string }[] = []
  let titre = '', colonnes = { soir: false, reprise: false }
  for (const brute of lignes) {
    const l = plat(brute), d = dates(l, moisDabord)
    if (!d.length) {
      // l'en-tête d'un tableau (« Fin des cours | Reprise des cours ») vaut pour les lignes d'après
      if (REPRISE.test(l) || FIN_DES_COURS.test(l)) colonnes = { soir: FIN_DES_COURS.test(l), reprise: REPRISE.test(l) }
      titre = brute.length <= 70 && !/https?:|@/.test(brute) ? brute : ''
      continue
    }
    const un = d[0], deux = d.length > 1 ? d[d.length === 3 && d[2].i - d[1].i > 40 ? 1 : d.length - 1] : null
    // (« 19 décembre au 4 janvier 2027 » : l'année écrite à la fin est celle de la fin)
    let fin = deux && deux.a ? jour(deux) : null
    let debut = !un.a && fin ? jour({ ...un, a: +fin.slice(0, 4) }) : jour(un)
    if (debut && fin && debut > fin) debut = jour({ ...un, a: +fin.slice(0, 4) - 1 })
    if (deux && !fin && debut) fin = jour(deux, debut)
    if (!debut) continue
    const avant = l.slice(0, un.i), entre = deux ? l.slice(un.i + un.n, Math.max(un.i + un.n, deux.i)) : ''
    const reprise = deux ? REPRISE.test(entre) || REPRISE.test(l.slice(deux.i + deux.n)) || (colonnes.reprise && !/(?:^|\s)(?:au|to|al|bis|until|through)(?:\s|$)|-/.test(entre)) : REPRISE.test(l)
    const soir = FIN_DES_COURS.test(avant) || (colonnes.soir && !!deux && reprise)
    if (!deux && (reprise || soir || FIN_DES_COURS.test(l))) { titre = ''; continue } // « Rentrée des élèves : 1er septembre »
    const du = soir ? plus(debut, 1) : debut, au = !fin || fin < du ? plus(du, 1) : reprise ? (fin > du ? fin : plus(du, 1)) : plus(fin, 1)
    if (ecart(du, au) > 150) continue
    // le nom est devant les dates, sinon derrière, sinon sur la ligne d'avant
    let a = brute.slice(0, un.i), b = brute.slice((deux ?? un).i + (deux ?? un).n)
    for (let x = ''; x !== a;) { x = a; a = coupe(a, AVANT_DATE) }
    b = b.replace(/\([^)]*\)/g, ' ')
    for (let x = ''; x !== b;) { x = b; b = coupe(b, APRES_DATE) }
    const lettres = (t: string) => (t.match(/\p{L}/gu) ?? []).length
    let nom = [a, b].map((t) => t.replace(/^[\s|:;,.•·*/-]+|[\s|:;,.•·*/([-]+$/g, '').replace(/\s+/g, ' ')).filter((t) => lettres(t) >= 2 && !REPRISE.test(plat(t)) && !FIN_DES_COURS.test(plat(t))).join(', ')
    if (lettres(nom) < 2) nom = titre
    titre = ''
    nom = nom.slice(0, 80).trim()
    if (ECOLE.test(plat(nom))) { if (deux) termes.push({ du, au }); continue }
    const g = genreDe(nom || brute, true), long = ecart(du, au), sur = g === 'vacances' || g === 'ferme' || CONGE.test(plat(nom))
    const genre = long >= 5 ? 'vacances' : 'ferme'
    r.push({ nom: nom || (genre === 'vacances' ? 'Vacances' : 'Jour sans école'), debut: du, fin: au, genre, sur })
  }
  // un calendrier qui ne donne que ses trimestres : les vacances sont entre les deux
  termes.sort((x, y) => x.du.localeCompare(y.du))
  if (!r.some((p) => p.genre === 'vacances')) termes.slice(1).forEach((t, i) => { const n = ecart(termes[i].au, t.du); if (n >= 5 && n <= 80) r.push({ nom: 'Vacances', debut: termes[i].au, fin: t.du, genre: 'vacances', sur: true }) })
  return ranger(r)
}
const coupe = (t: string, x: RegExp) => { const m = x.exec(plat(t)); return !m ? t : m.index ? t.slice(0, m.index) : m[0].length === t.length ? '' : x === APRES_DATE ? t.slice(m[0].length) : t }
const ranger = (l: PeriodeLue[]) => l.sort((a, b) => a.debut.localeCompare(b.debut)).filter((p, i) => !l.some((x, k) => k < i && x.debut === p.debut && x.fin === p.fin)).slice(0, 120)

/** Un fichier .ics, lu par le même moteur que les emplois du temps : ses journées entières, sur deux ans. */
export async function lirePeriodesIcs(ics: string, maintenant = new Date()): Promise<PeriodeLue[]> {
  if (!ics.includes('BEGIN:VCALENDAR')) throw new Error('pas-calendrier')
  const { lireCalendrier } = await import('../../supabase/functions/sync-ical/ical')
  const J = 86400000, l = lireCalendrier(ics, new Date(maintenant.getTime() - 200 * J), new Date(maintenant.getTime() + 720 * J), { max: 4000 }).filter((s) => s.journee && !s.annule)
  // une école qui écrit chaque jour de vacances à part : les jours qui se suivent n'en font qu'une
  const r: PeriodeLue[] = []
  for (const s of l) {
    const debut = s.debut.slice(0, 10), fin = plus(s.fin.slice(0, 10), 1), d = r.find((p) => p.nom === s.titre.slice(0, 80) && ecart(p.fin, debut) >= -1 && ecart(p.fin, debut) <= 2)
    if (d && fin > d.fin) { d.fin = fin; continue }
    const long = ecart(debut, fin)
    r.push({ nom: s.titre.slice(0, 80), debut, fin, genre: s.genre === 'vacances' || (s.genre === 'ferme' && long >= 5) ? 'vacances' : 'ferme', sur: s.genre === 'vacances' || s.genre === 'ferme' })
  }
  return ranger(r.map((p) => ({ ...p, genre: p.sur && ecart(p.debut, p.fin) >= 5 ? 'vacances' : p.genre })))
}
