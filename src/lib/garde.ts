// Un enfant, deux maisons (Elisa, 24 déc. : « faire mieux que 2houses ») : chez qui dort-il ce soir, quand change-t-il de
// maison, et quelles nuits échanger. Un seul calcul, partagé par l'appli, la page de l'autre parent (enfant.html) et
// l'agenda auquel il s'abonne (supabase/functions/agenda-enfant) : personne ne voit jamais deux calendriers différents.
// Sans dépendance (ni React, ni la base). Les jours sont écrits « AAAA-MM-JJ » ; « la nuit du 5 » va du 5 au soir au 6 au matin.

/** a : la maison qui a relié l'enfant ; b : l'autre maison. */
export type Cote = 'a' | 'b'
export const autreCote = (c: Cote): Cote => (c === 'a' ? 'b' : 'a')
/** `debut` : le premier jour sans classe ; `fin` : le jour de la reprise. */
export type Vacance = { nom: string; debut: string; fin: string }
/** L'école de l'enfant, telle que les deux parents l'ont acceptée avec le planning (Elisa, 28 déc. : « il ne faut surtout pas que le
 *  système scolaire français soit la référence obligatoire »). Sans elle : un planning d'avant, à l'école en France. */
export type Ecole = {
  pays: string; region?: string
  /** « 09-01 » : le mois et le jour où commence l'année scolaire (« 04-01 » au Japon) */
  debut?: string
  /** les jours d'école, « 12345 » du lundi au vendredi, « 71234 » du dimanche au jeudi */
  jours?: string
  /** les vacances et les jours sans école, figés : l'école peut changer les siens, pas ceux-là */
  periodes?: Vacance[]
}
export type Modele = 'semaine' | '223' | '2255' | 'weekend' | 'perso'
export type Rythme = {
  modele: Modele
  /** deux semaines, du lundi au dimanche : chez qui il dort, 14 lettres « a » ou « b » */
  cycle: string
  /** le lundi où ces deux semaines commencent */
  ref: string
  /** l'heure du passage, « 18:00 » */
  heure: string
  /** où il se fait les jours de classe */
  lieu: 'ecole' | 'maison'
  /** où il se fait les jours sans école (tous les jours si `lieu` n'est pas l'école) : chez l'un, chez l'autre, ou ailleurs */
  ou?: Cote | 'autre'
  /** « autre » : l'endroit, avec leurs mots */
  adresse?: string
  /** les vacances d'au moins dix nuits : moitié chacun, ou le rythme continue */
  vacances: 'moitie' | 'rythme'
  /** la première moitié, l'année scolaire `annee` (2026 pour 2026-2027) ; l'année d'après, on inverse */
  premiere: Cote
  annee: number
  ecole?: Ecole
  /** l'heure du relais est celle de ce pays (« America/Toronto ») */
  fuseau?: string
}
/** Une nuit prise à l'autre (`prend`), et celle qu'on lui rend (null : rien en retour). */
export type Echange = { pour: Cote; prend: string; rend: string | null }
export type Garde = { rythme: Rythme; vacances: Vacance[]; echanges: Echange[]
  /** les plannings remplacés, du plus ancien au plus récent ; `au` : le premier jour du suivant. Une nuit passée reste celle d'alors. */
  passes?: { au: string; garde: Garde }[] }
/** Ce que la base garde d'un planning remplacé (deux_maisons.passes). */
export type Passe = { au: string; rythme: Rythme; vacances: Vacance[] }
/** Les mêmes, prêts pour le calcul, avec les nuits choisies une par une dans chacun et les changements acceptés. */
export const gardesPassees = (passes: Passe[] | null | undefined, echanges: Echange[]): Garde['passes'] => (passes?.length ? [...passes].sort((x, y) => x.au.localeCompare(y.au)).map(({ au, rythme, vacances }) => ({
  au, garde: { rythme, vacances: rythme.ecole?.periodes ?? vacances, echanges: [...(['a', 'b'] as const).flatMap((c) => ((rythme as { dates?: Partial<Record<Cote, string[]>> }).dates?.[c] ?? []).map((j) => ({ pour: c, prend: j, rend: null }))), ...echanges.filter((e) => !(e as { planning?: boolean }).planning)] },
})) : undefined)
/** Le planning qui valait ce jour-là. */
const alors = (g: Garde, j: string): Garde => g.passes?.find((p) => j < p.au)?.garde ?? g
export type Passage = { jour: string; de: Cote; vers: Cote; heure: string; lieu: 'ecole' | 'maison'; motif: 'rythme' | 'vacances' | 'echange' }

// ───── Les jours ─────
const J = 86400000
const num = (j: string) => Date.UTC(+j.slice(0, 4), +j.slice(5, 7) - 1, +j.slice(8, 10)) / J
const deNum = (n: number) => new Date(n * J).toISOString().slice(0, 10)
export const plus = (j: string, n: number) => deNum(num(j) + n)
/** de a à b, en jours */
export const ecart = (a: string, b: string) => num(b) - num(a)
/** 0 : lundi … 6 : dimanche */
export const jourSemaine = (j: string) => (((num(j) + 3) % 7) + 7) % 7
export const lundiDe = (j: string) => plus(j, -jourSemaine(j))
/** Le prochain soir de week-end : ce soir si on est vendredi ou samedi, sinon le vendredi qui vient. */
export const vendrediDe = (j: string) => { const s = jourSemaine(j); return s === 4 || s === 5 ? j : plus(j, (4 - s + 7) % 7) }
export const estJour = (j: unknown): j is string => typeof j === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(j) && deNum(num(j)) === j
export const jourDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** 2026 pour 2026-2027. (La même règle que private.annee_ecole.) */
export const anneeScolaire = (j: string, debut = '09-01') => +j.slice(0, 4) - (j.slice(5) < debut ? 1 : 0)
const anneeDe = (r: Pick<Rythme, 'ecole'>, j: string) => anneeScolaire(j, r.ecole?.debut)

// ───── Les rythmes ─────
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
/** Les deux semaines d'un modèle. `jour` : le jour du passage (une semaine sur deux) ; `principal` : chez qui il est la
 *  semaine (un week-end sur deux) ; `mardi` : et le mardi soir, jusqu'au mercredi ; `nuit` : ou un autre soir (0 : lundi …
 *  3 : jeudi), `chaque` semaine ou une sur deux. */
export function cycleDe(modele: Modele, o: { jour?: number; principal?: Cote; mardi?: boolean; nuit?: number | null; chaque?: boolean } = {}): string {
  const inverse = (s: string) => [...s].map((c) => (c === 'a' ? 'b' : 'a')).join('')
  if (modele === '223') return 'aabbaaa' + 'bbaabbb'
  if (modele === '2255') return 'aabbaaa' + 'aabbbbb'
  if (modele === 'weekend') {
    const n = o.nuit ?? (o.mardi ? 1 : null), c = [...'aaaabbaaaaaaaa']
    // (une semaine sur deux : celle où il ne passe pas le week-end là-bas)
    if (n != null) { c[7 + n] = 'b'; if (o.chaque ?? true) c[n] = 'b' }
    const s = c.join('')
    return o.principal === 'b' ? inverse(s) : s
  }
  const d = o.jour ?? 4
  return Array.from({ length: 14 }, (_, i) => ((((i - d) % 14) + 14) % 14 < 7 ? 'b' : 'a')).join('')
}
/** Cale le rythme sur ce qui est vrai ce soir (« ce soir, il dort chez Papa »), sans changer ce qui a été dit : une
 *  semaine de décalage d'abord ; si ça ne suffit pas (2-2-5-5 : le lundi est toujours chez le même), on échange les deux. */
export function calerCeSoir(r: Rythme, ceSoir: string, chez: Cote): Rythme {
  const inverse = [...r.cycle].map((c) => (c === 'a' ? 'b' : 'a')).join('')
  const essais: Rythme[] = [r, { ...r, ref: plus(r.ref, 7) }, { ...r, cycle: inverse }, { ...r, cycle: inverse, ref: plus(r.ref, 7) }]
  // un week-end sur deux : « ce soir » ne dit rien de plus, sauf si on est justement le week-end de l'autre
  const garde = r.modele === 'weekend' ? essais.slice(0, 2) : essais
  return garde.find((x) => duCycle(x, ceSoir) === chez) ?? r
}
export function rythmeDeDepart(aujourdhui: string, o: Partial<Rythme> = {}): Rythme {
  return { modele: 'semaine', cycle: cycleDe('semaine'), ref: lundiDe(aujourdhui), heure: '18:00', lieu: 'ecole', vacances: 'moitie', premiere: 'b', annee: anneeScolaire(aujourdhui, o.ecole?.debut), ...o }
}
/** « Qui commence cette année ? » : la réponse d'une autre année scolaire, remise à celle-ci (on inverse chaque année). */
export function cetteAnnee<R extends Rythme>(r: R, aujourdhui: string): R {
  const annee = anneeDe(r, aujourdhui)
  return annee === r.annee ? r : { ...r, annee, premiere: (annee - r.annee) % 2 === 0 ? r.premiere : autreCote(r.premiere) }
}
const H = /^([01]\d|2[0-3]):[0-5]\d$/
const vacancesValables = (l: unknown) => Array.isArray(l) && l.length <= 60 && l.every((v: Vacance) => estJour(v?.debut) && estJour(v?.fin) && v.fin > v.debut && ecart(v.debut, v.fin) <= 150)
const ecoleValable = (e: unknown) => e === undefined || (!!e && typeof e === 'object' && /^[A-Z]{2}$/.test((e as Ecole).pays) && /^\d{2}-\d{2}$/.test((e as Ecole).debut ?? '09-01') && /^[1-7]{1,7}$/.test((e as Ecole).jours ?? '12345') && vacancesValables((e as Ecole).periodes ?? []))
export const rythmeValable = (r: unknown): r is Rythme => {
  const x = r as Rythme | null
  return !!x && typeof x === 'object' && /^[ab]{14}$/.test(x.cycle) && /a/.test(x.cycle) && /b/.test(x.cycle) && estJour(x.ref) && H.test(x.heure)
    && (x.lieu === 'ecole' || x.lieu === 'maison') && (x.vacances === 'moitie' || x.vacances === 'rythme') && (x.premiere === 'a' || x.premiere === 'b') && Number.isInteger(x.annee)
    && (x.ou === undefined || x.ou === 'a' || x.ou === 'b' || x.ou === 'autre') && (x.adresse === undefined || (typeof x.adresse === 'string' && x.adresse.length <= 60)) && ecoleValable(x.ecole)
}

// ───── Chez qui dort-il ? ─────
const duCycle = (r: Rythme, j: string): Cote => r.cycle[(((ecart(r.ref, j) % 14) + 14) % 14)] as Cote
/** Les nuits de vacances vont du dernier soir de classe à l'avant-dernier : la veille de la reprise, il dort là où le
 *  rythme l'attend le lendemain. En dessous de dix nuits (un pont), le rythme continue. */
function nuitsDeVacances(v: Vacance) {
  const debut = plus(v.debut, -1), n = ecart(debut, plus(v.fin, -1))
  return { debut, n }
}
export function vacancesDuJour(tout: Garde, j: string): { v: Vacance; moitie: Cote } | null {
  const g = alors(tout, j)
  if (g.rythme.vacances !== 'moitie') return null
  for (const v of g.vacances) {
    const { debut, n } = nuitsDeVacances(v), i = ecart(debut, j)
    if (n < 10 || i < 0 || i >= n) continue
    const premiere = (anneeDe(g.rythme, v.debut) - g.rythme.annee) % 2 === 0 ? g.rythme.premiere : autreCote(g.rythme.premiere)
    return { v, moitie: i < Math.floor(n / 2) ? premiere : autreCote(premiere) }
  }
  return null
}
/** Des vacances partagées : qui les commence, combien de nuits chacun, et le soir où le rythme reprend. */
export function moities(g: Garde, v: Vacance): { premiere: Cote; du: string; nuits: [number, number]; milieu: string; reprise: string } | null {
  const { debut, n } = nuitsDeVacances(v), x = vacancesDuJour(g, debut)
  if (!x || x.v !== v) return null
  const un = Math.floor(n / 2)
  return { premiere: x.moitie, du: debut, nuits: [un, n - un], milieu: plus(debut, un), reprise: plus(debut, n) }
}
const echangeDuJour = (g: Garde, j: string): Cote | null => {
  for (let i = g.echanges.length - 1; i >= 0; i--) {
    const e = g.echanges[i]
    if (e.prend === j) return e.pour
    if (e.rend === j) return autreCote(e.pour)
  }
  return null
}
export const nuit = (tout: Garde, j: string): Cote => { const g = alors(tout, j); return echangeDuJour(g, j) ?? vacancesDuJour(g, j)?.moitie ?? duCycle(g.rythme, j) }
/** Un jour férié, partout en France : l'école est fermée, on ne s'y retrouve pas (25 déc. : « à l'école » un 1er janvier, et un
 *  lundi de Pâques). Les fêtes qui bougent se comptent à partir de Pâques. */
export function ferie(j: string): boolean {
  if (['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'].includes(j.slice(5))) return true
  const an = +j.slice(0, 4), e = Math.floor
  const a = an % 19, b = e(an / 100), c = an % 100, h = (19 * a + b - e(b / 4) - e((b - e((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * e(c / 4) - h - (c % 4)) % 7, m = h + l - 7 * e((a + 11 * h + 22 * l) / 451) + 114
  const paques = `${an}-${String(e(m / 31)).padStart(2, '0')}-${String((m % 31) + 1).padStart(2, '0')}`
  return [1, 39, 50].includes(ecart(paques, j))
}
const joursDe = (r: Pick<Rythme, 'ecole'>) => r.ecole?.jours ?? '12345'
/** Un jour de la semaine où il a école (0 : lundi). Les jours fériés de la France ne comptent que pour une école française : ailleurs, ils
 *  sont dans le calendrier de l'enfant, comme le reste. */
export const jourDecole = (r: Pick<Rythme, 'ecole'>, semaine: number) => joursDe(r).includes(String(semaine + 1))
export function classe(tout: Garde, j: string): boolean {
  const g = alors(tout, j), r = g.rythme
  return jourDecole(r, jourSemaine(j)) && !((r.ecole?.pays ?? 'FR') === 'FR' && ferie(j)) && !g.vacances.some((v) => j >= v.debut && j < v.fin)
}

/** Les passages, du jour `du` au jour `au` compris. */
export function passages(g: Garde, du: string, au: string): Passage[] {
  const res: Passage[] = []
  for (let j = du; j <= au; j = plus(j, 1)) {
    const de = nuit(g, plus(j, -1)), vers = nuit(g, j)
    if (de === vers) continue
    const motif = echangeDuJour(g, j) || echangeDuJour(g, plus(j, -1)) ? 'echange' : vacancesDuJour(g, j) || vacancesDuJour(g, plus(j, -1)) ? 'vacances' : 'rythme'
    const ecole = classe(g, j), r = alors(g, j).rythme
    // la veille de la première journée d'école de la semaine : le dimanche soir, ou le samedi là où l'école reprend le dimanche
    const heure = ecole || motif === 'rythme' ? r.heure : jourSemaine(j) === (+joursDe(r)[0] + 5) % 7 && classe(g, plus(j, 1)) ? '18:00' : '10:00'
    res.push({ jour: j, de, vers, heure, lieu: ecole && r.lieu === 'ecole' ? 'ecole' : 'maison', motif })
  }
  return res
}
/** Un séjour des vacances partagées, d'un relais à l'autre : la moitié des vacances, et les nuits du rythme habituel qui la
 *  touchent dans la même maison (Elisa, audit du 25 déc. : 13 nuits au total, dont 8 de vacances : le parent ne doit pas avoir
 *  à refaire le calcul). `au` : le jour où il change de maison ; `change` : une date modifiée tombe dans le séjour. */
export type Sejour = { c: Cote; du: string; au: string; avant: number; vacances: number; apres: number; change: boolean; relais: Passage | null }
export function sejoursDesVacances(g: Garde, v: Vacance): Sejour[] {
  const m = moities(g, v)
  if (!m) return []
  // d'un relais à l'autre : deux moitiés d'habitude, davantage si des dates ont été changées
  const l: { c: Cote; du: string; n: number }[] = []
  for (let j = m.du; j < m.reprise; j = plus(j, 1)) { const c = nuit(g, j), d = l[l.length - 1]; if (d?.c === c) d.n++; else l.push({ c, du: j, n: 1 }) }
  return l.map(({ c, du, n }) => {
    let avant = 0, apres = 0
    while (avant < 60 && nuit(g, plus(du, -avant - 1)) === c) avant++
    while (apres < 60 && nuit(g, plus(du, n + apres)) === c) apres++
    const de = plus(du, -avant), au = plus(du, n + apres)
    const change = g.echanges.some((e) => [e.prend, e.rend].some((j) => !!j && j >= de && j < au))
    return { c, du: de, au, avant, vacances: n, apres, change, relais: passages(g, au, au)[0] ?? null }
  })
}
/** Le jour où le rythme habituel reprend sans changement de maison : rien ne bouge, mais ce n'est plus les vacances. */
export function repriseSansRelais(g: Garde, j: string): boolean {
  if (g.rythme.vacances !== 'moitie' || nuit(g, plus(j, -1)) !== nuit(g, j)) return false
  return g.vacances.some((v) => moities(g, v)?.reprise === j)
}
/** Où il en est, à cet instant : là où il est, le prochain passage, et le nombre de dodos d'ici là. */
export function ouEnEst(g: Garde, maintenant: Date): { ici: Cote; ceSoir: Cote; prochain: Passage | null; dodos: number } {
  // à 2 h du matin, c'est encore la nuit d'hier
  const jour = jourDe(new Date(maintenant.getTime() - (maintenant.getHours() < 5 ? 5 * 3600000 : 0)))
  const heure = `${String(maintenant.getHours()).padStart(2, '0')}:${String(maintenant.getMinutes()).padStart(2, '0')}`
  const suite = passages(g, jour, plus(jour, 75))
  const auj = suite[0]?.jour === jour ? suite[0] : null
  const avant = !!auj && jour === jourDe(maintenant) && heure < auj.heure
  const prochain = avant ? auj : suite.find((p) => p.jour > jour) ?? null
  return { ici: avant ? auj!.de : nuit(g, jour), ceSoir: nuit(g, jour), prochain, dodos: prochain ? ecart(jour, prochain.jour) : 0 }
}

// ───── Échanger une nuit ─────
/** Combien de trajets en plus pour l'enfant (0 : aucun ; négatif : il en fait moins). Seuls les jours autour des deux
 *  nuits peuvent changer : on ne recompte qu'eux. */
export function trajetsEnPlus(g: Garde, e: Echange, aujourdhui: string): number {
  const jours = [...new Set([e.prend, e.rend].flatMap((x) => (x ? [x, plus(x, 1)] : [])))].filter((x) => x > aujourdhui)
  const compte = (x: Garde) => jours.filter((x_) => nuit(x, plus(x_, -1)) !== nuit(x, x_)).length
  return compte({ ...g, echanges: [...g.echanges, e] }) - compte(g)
}
/** Les nuits à rendre : la plus simple pour l'enfant d'abord (le moins de trajets, puis la plus proche), et deux autres,
 *  dans d'autres semaines. */
export function nuitsARendre(g: Garde, pour: Cote, prend: string, aujourdhui: string, combien = 3): { jour: string; trajets: number }[] {
  const dejaVues = new Set(g.echanges.flatMap((e) => [e.prend, e.rend]))
  const liste: { jour: string; trajets: number }[] = []
  for (let i = 1; i <= 60; i++) {
    const jour = plus(aujourdhui, i)
    if (jour === prend || nuit(g, jour) !== pour || dejaVues.has(jour)) continue
    liste.push({ jour, trajets: trajetsEnPlus(g, { pour, prend, rend: jour }, aujourdhui) })
  }
  liste.sort((a, b) => a.trajets - b.trajets || Math.abs(ecart(prend, a.jour)) - Math.abs(ecart(prend, b.jour)))
  const choix: typeof liste = []
  for (const x of liste) if (choix.length < combien && !choix.some((c) => lundiDe(c.jour) === lundiDe(x.jour))) choix.push(x)
  return choix
}
/** Peut-on demander cette nuit ? Une nuit à venir, chez l'autre, pas déjà échangée. */
export const nuitDemandable = (g: Garde, pour: Cote, j: string, aujourdhui: string) =>
  j >= aujourdhui && ecart(aujourdhui, j) <= 180 && nuit(g, j) !== pour && !g.echanges.some((e) => e.prend === j || e.rend === j)
/** Ce qui bouge si on dit oui : les passages retirés et les nouveaux, deux par deux. */
export function ceQuiBouge(g: Garde, e: Echange): { avant: Passage | null; apres: Passage | null }[] {
  const jours = [e.prend, e.rend].filter((x): x is string => !!x).sort()
  const du = plus(jours[0], -1), au = plus(jours[jours.length - 1], 2)
  const cle = (p: Passage) => `${p.jour} ${p.vers} ${p.heure}`
  const av = passages(g, du, au), ap = passages({ ...g, echanges: [...g.echanges, e] }, du, au)
  const partis = av.filter((p) => !ap.some((x) => cle(x) === cle(p))), neufs = ap.filter((p) => !av.some((x) => cle(x) === cle(p)))
  const res: { avant: Passage | null; apres: Passage | null }[] = []
  for (const p of partis) {
    const i = neufs.findIndex((x) => x.vers === p.vers && Math.abs(ecart(p.jour, x.jour)) <= 3)
    res.push({ avant: p, apres: i >= 0 ? neufs.splice(i, 1)[0] : null })
  }
  return [...res, ...neufs.map((apres) => ({ avant: null, apres }))].sort((a, b) => (a.apres ?? a.avant)!.jour.localeCompare((b.apres ?? b.avant)!.jour))
}

// ───── « Une semaine sur deux, on change le vendredi après l'école » ─────
export type PhraseLue = { modele?: Modele; jour?: number; heure?: string; lieu?: 'ecole' | 'maison'; vacances?: 'moitie' | 'rythme'; principal?: Cote; mardi?: boolean; /** « et le jeudi soir » : un autre soir que le mardi */ nuit?: number; /** l'heure n'a pas été dite : on l'a supposée */ heureSupposee?: boolean; heureInvalide?: boolean; ceSoir?: Cote }
/** Ce que dit une phrase, écrite ou dictée. Vide : on n'a rien compris (l'écran propose alors les modèles). */
export function lirePhrase(phrase: string, nomAutre = ''): PhraseLue {
  const t = ` ${phrase.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ')} `
  const autre = nomAutre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
  const r: PhraseLue = {}
  if (/2 ?[-/, ] ?2 ?[-/, ] ?5 ?[-/, ] ?5|deux[- ,]+deux[- ,]+cinq[- ,]+cinq/.test(t)) r.modele = '2255'
  else if (/2 ?[-/, ] ?2 ?[-/, ] ?3|deux[- ,]+deux[- ,]+trois/.test(t)) r.modele = '223'
  else if (/(un|1) ?(week[- ]?end|we|wk) ?(sur|\/) ?(deux|2)|week[- ]?ends? (alternes?|sur deux)|droit de visite/.test(t)) r.modele = 'weekend'
  else if (/(une|1) semaines? ?(sur|\/) ?(deux|2|1|une)|semaines? (alternees?|sur deux)|garde alternee|residence alternee|(une|1) semaine chacun|une semaine chez/.test(t)) r.modele = 'semaine'
  // le jour du passage : « on change le vendredi », « du vendredi au vendredi », « le dimanche soir » ; pas le mercredi d'un week-end sur deux
  const jours = [...t.matchAll(/\b(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)s?\b/g)].map((m) => JOURS.indexOf(m[1]))
  const change = /(?:chang\w*|passage|passe|echange|relais|depose|recup\w*|bascule|transition)[^.;,]*?\b(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)/.exec(t)
  const joursPositifs = t.replace(/\b(?:sans|pas(?: de)?|ni|sauf)\s+(?:(?:le|les|de|du|un)\s+)?(?:lundi|mardi|mercredi|jeudi)s?\b(?:\s+soir)?/g, ' ')
  const soir = /\b(lundi|mercredi|jeudi)s? soir/.exec(joursPositifs)
  if (r.modele === 'weekend') { r.mardi = !soir && /mardi soir|mercredi/.test(joursPositifs); if (soir) r.nuit = JOURS.indexOf(soir[1]) }
  else if (change) r.jour = JOURS.indexOf(change[1])
  else if (jours.length) r.jour = jours[0]
  const h = /\b(\d{1,2})\s*(h(?:eures?)?|:)(?![a-z])(?:\s*(\d+))?/.exec(t)
  if (h) {
    if (+h[1] < 24 && (h[3] ? h[3].length <= 2 && +h[3] < 60 : h[2] !== ':')) r.heure = `${h[1].padStart(2, '0')}:${(h[3] ?? '0').padStart(2, '0')}`
    else r.heureInvalide = true
  }
  if (/ecole|classe|college|garderie|creche|periscolaire/.test(t)) {
    r.lieu = 'ecole'
    if (!r.heure) { r.heure = /garderie|periscolaire/.test(t) ? '18:00' : '16:30'; r.heureSupposee = true }
  } else if (/a la maison|chez (lui|elle|moi|l'autre)|en bas|devant la porte|sur le palier/.test(t) && r.modele !== 'weekend') r.lieu = 'maison'
  if (/vacances/.test(t)) r.vacances = /pareil|comme d'habitude|normal|meme rythme|continue|(?:sans|pas de|ne partage pas)\s+(?:partage(?:r)?\s+)?(?:des?\s+|les\s+)?vacances|vacances[^.;,]*?(?:non partagees|pas partagees)/.test(t) ? 'rythme' : 'moitie'
  const ici = "(?:chez moi|avec moi|chez nous)", la = autre ? `(?:chez|avec) (?:son |sa |le |la )?${autre.replace(/[^a-z0-9 -]/g, '')}` : '(?:chez|avec) (?:son pere|sa mere|papa|maman|l\'autre)'
  if (r.modele === 'weekend') {
    if (new RegExp(`(?:semaine|habite|vit|reste)[^.;,]*${la}`).test(t) || new RegExp(`week[- ]?end[^.;,]*${ici}`).test(t)) r.principal = 'b'
    else r.principal = 'a'
  }
  if (new RegExp(`(?:ce soir|cette semaine|en ce moment|la)[^.;,]*${ici}`).test(t)) r.ceSoir = 'a'
  else if (new RegExp(`(?:ce soir|cette semaine|en ce moment)[^.;,]*${la}`).test(t)) r.ceSoir = 'b'
  return r
}
/** La phrase, posée sur le rythme en cours. */
export function appliquerPhrase(r: Rythme, p: PhraseLue): Rythme {
  const modele = p.modele ?? r.modele
  const cycle = p.modele || p.jour != null ? cycleDe(modele, { jour: p.jour ?? jourDuPassage(r) ?? 4, principal: p.principal, mardi: p.mardi, nuit: p.nuit }) : r.cycle
  return { ...r, modele, cycle, heure: p.heure ?? r.heure, lieu: p.lieu ?? r.lieu, vacances: p.vacances ?? r.vacances }
}

// ───── Les mots ─────
/** Le jour où l'on change, s'il est toujours le même (une semaine sur deux). */
export function jourDuPassage(r: Pick<Rythme, 'cycle'>): number | null {
  const c = [...Array(14).keys()].filter((i) => r.cycle[i] !== r.cycle[(i + 13) % 14]).map((i) => i % 7)
  return c.length === 2 && c[0] === c[1] ? c[0] : null
}
export const NOMS_MODELES: Record<Modele, string> = { semaine: 'Une semaine sur deux', '223': 'Deux nuits, deux nuits, puis trois', '2255': 'Jours fixes et week-ends alternés', weekend: 'Un week-end sur deux', perso: 'Planning personnalisé' }
/** Le soir de semaine en plus d'un week-end sur deux : lequel, et s'il revient chaque semaine. */
export function soirEnPlus(cycle: string): { nuit: number; chaque: boolean } | null {
  const principal = [...cycle].filter((c) => c === 'a').length >= 7 ? 'a' : 'b'
  const l = [0, 1, 2, 3, 7, 8, 9, 10].filter((i) => cycle[i] !== principal).map((i) => i % 7)
  return l.length === 1 ? { nuit: l[0], chaque: false } : l.length === 2 && l[0] === l[1] ? { nuit: l[0], chaque: true } : null
}
export const direRythme = (r: Pick<Rythme, 'modele' | 'cycle'>) => {
  const s = r.modele === 'weekend' ? soirEnPlus(r.cycle) : null
  return s ? `Un week-end sur deux, et ${s.chaque ? `le ${JOURS[s.nuit]} soir` : `un ${JOURS[s.nuit]} soir sur deux`}` : NOMS_MODELES[r.modele]
}
export const direHeure = (h: string) => `${+h.slice(0, 2)} h${h.slice(3) === '00' ? '' : ` ${h.slice(3)}`}`
export function direPassages(r: Rythme): string {
  const j = jourDuPassage(r)
  const ou = r.lieu === 'ecole' ? ', à l’école' : ''
  return j == null ? `À ${direHeure(r.heure)}${ou}` : `Le ${JOURS[j]} à ${direHeure(r.heure)}${jourDecole(r, j) ? ou : ''}`
}
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o })
const F = { long: fmt({ weekday: 'long', day: 'numeric', month: 'long' }), jm: fmt({ day: 'numeric', month: 'long' }), court: fmt({ weekday: 'short', day: 'numeric' }), mois: fmt({ month: 'long', year: 'numeric' }), j: fmt({ weekday: 'long' }) }
const d = (j: string) => new Date(num(j) * J)
const premier = (s: string) => s.replace(/\b1 (?=[a-zéû])/, '1er ')
/** « vendredi 5 février » */
export const direJour = (j: string) => premier(F.long.format(d(j)))
/** « 5 février » */
export const direDate = (j: string) => premier(F.jm.format(d(j)))
/** « ven. 5 » */
export const direCourt = (j: string) => F.court.format(d(j))
export const direMois = (j: string) => { const s = F.mois.format(d(j)); return s[0].toUpperCase() + s.slice(1) }
/** « demain », « vendredi », « vendredi 12 » : sans ambiguïté, vu d'aujourd'hui */
export function quand(j: string, aujourdhui: string): string {
  const n = ecart(aujourdhui, j)
  return n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n > 1 && n < 7 ? F.j.format(d(j)) : n >= 7 && n < 21 ? `${F.j.format(d(j))} ${+j.slice(8)}` : `le ${direDate(j)}`
}

// ───── L'agenda auquel on s'abonne (iPhone, Google, Outlook…) ─────
/** L'heure de Paris, en temps universel, pour un fichier iCalendar. */
export function heureUtc(j: string, h: string, fuseau = 'Europe/Paris'): Date {
  const naif = Date.UTC(+j.slice(0, 4), +j.slice(5, 7) - 1, +j.slice(8, 10), +h.slice(0, 2), +h.slice(3, 5))
  const f = new Intl.DateTimeFormat('en-US', { timeZone: fuseau, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
  const decalage = (t: number) => {
    const p = Object.fromEntries(f.formatToParts(new Date(t)).map((x) => [x.type, +x.value]))
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t
  }
  const t = naif - decalage(naif)
  return new Date(naif - decalage(t))
}
/** « Noé arrive », « Noé part » : rien d'autre (ni adresse, ni nom de l'autre parent). `lien` : la page où demander un changement. */
export function agendaIcs(g: Garde, o: { prenom: string; cote: Cote; id: string; maintenant: Date; lien?: string }): string {
  const z = (x: Date) => x.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const t = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n')
  // une ligne fait 75 octets au plus : la suite commence par une espace
  const plie = (l: string) => { const out: string[] = []; let c = '', n = 0; for (const ch of l) { const k = new TextEncoder().encode(ch).length; if (n + k > 73) { out.push(c); c = ' '; n = 1 } c += ch; n += k } out.push(c); return out.join('\r\n') }
  const auj = jourDe(o.maintenant)
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nidoo//Deux maisons//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${t(o.prenom)}`, 'X-WR-TIMEZONE:Europe/Paris', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H']
  for (const p of passages(g, plus(auj, -14), plus(auj, 270))) {
    const debut = heureUtc(p.jour, p.heure)
    L.push('BEGIN:VEVENT', `UID:${o.id}-${p.jour}@nidoo`, `DTSTAMP:${z(o.maintenant)}`, `DTSTART:${z(debut)}`, `DTEND:${z(new Date(debut.getTime() + 1800000))}`,
      `SUMMARY:${t(p.vers === o.cote ? `${o.prenom} arrive` : `${o.prenom} part`)}`, ...(p.lieu === 'ecole' ? ['LOCATION:À l’école'] : []),
      ...(o.lien ? [`DESCRIPTION:${t(`Pour demander un changement : ${o.lien}`)}`, `URL:${o.lien}`] : []), 'TRANSP:TRANSPARENT',
      // la veille, à la même heure : le rappel du parent qui n'a pas Nidoo (Elisa, 24 déc.)
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t(p.vers === o.cote ? `Demain, ${o.prenom} arrive` : `Demain, ${o.prenom} part`)}`, 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT')
  }
  return [...L, 'END:VCALENDAR'].map(plie).join('\r\n') + '\r\n'
}
