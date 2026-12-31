// Les mots de « Deux maisons » (Elisa, 24 déc. : naturels et rassurants, moins enfantins ; « dodo » est gardé pour une vue
// d'enfant ; puis sa relecture du film, écran par écran). On dit : le planning, l'invitation, les arrivées et les départs,
// encore 11 nuits. « Le relais » : le moment où il passe d'une maison à l'autre. « Un changement » : une date qu'on propose de
// modifier. Jamais « échange », « contre », « en retour » : ce sont des enfants, pas des transactions (Elisa, 24 déc. au soir).
import { lookOf } from './look'
import { persoOf } from './persos'
import { autreCote, direDate, direHeure, direJour, direPassages, direRythme, ecart, jourDecole, jourDuPassage, jourSemaine, nuit, passages, plus, repriseSansRelais, soirEnPlus, vacancesDuJour, type Cote, type Echange, type Garde, type Passage, type Ecole, type Rythme, type Sejour, type Vacance } from './garde'
import { nomRegion } from './calendrierScolaire'
import { fuseauConnu, heuresDifferentes, iciPour } from './heureLa'
import { fuseauDici } from './nuits'
import { villeDite } from './fuseau'
import { datesDe, suites, type Planning } from './gardeDates'
import { heureLocale, langueDite } from '../langues/dates'

type Fiche = { prenom: string; avatar: string }
/** « il », « elle », d'après son personnage ; null pour un bébé : on répète alors son prénom. */
export function pronom(f: Fiche): 'il' | 'elle' | null {
  const g = persoOf(lookOf(f.avatar)).g
  return g === 'fille' || g === 'femme' ? 'elle' : g === 'garcon' || g === 'homme' ? 'il' : null
}
export const sujet = (f: Fiche) => pronom(f) ?? f.prenom
/** Le début de la phrase d'après : « Il », « Elle », « Lou », « Ils », « Elles ». */
export function Sujet(l: Fiche[]): string {
  if (l.length > 1) return l.every((f) => pronom(f) === 'elle') ? 'Elles' : 'Ils'
  const s = sujet(l[0])
  return s[0].toUpperCase() + s.slice(1)
}
/** « Noé partage-t-il », « Zoé t'appelle-t-elle », « Noé pourrait-il » (pas de t de plus après un t) ; pour un bébé, sans inversion. */
export const inverse = (f: Fiche, verbe: string) => { const p = pronom(f); return p ? colle(`${verbe}-${/[td]$/.test(verbe) ? '' : 't-'}${p}`) : verbe }
/** Un mot à traits d'union qui ne se coupe pas en fin de ligne (« aimerais-tu »). */
export const colle = (s: string) => s.replace(/-/g, '\u2060-\u2060')
const lie = (s: string) => s.replace(/ /g, '\u00a0')
/** « 18 h » toute seule : une heure, dans la langue (sans « à » devant, le traducteur y lirait une durée). */
const heureSeule = (h: string) => heureLocale(Number(h.slice(0, 2)), Number(h.slice(3, 5))) ?? lie(direHeure(h))

/** « demain à 18 h », « samedi 13 février à 10 h » */
export const direQuand = (p: Pick<Passage, 'jour' | 'heure'>, aujourdhui: string) => `${ecart(aujourdhui, p.jour) === 1 ? 'demain' : direJour(p.jour)} à\u00a0${lie(direHeure(p.heure))}`
/** « Encore 11 nuits ensemble », « Plus qu'une nuit avant son retour » */
export function direNuits(n: number, ici: boolean, plusieurs = false): string {
  if (n <= 0) return 'C’est aujourd’hui'
  return `${n === 1 ? 'Plus qu’une nuit' : `Encore ${n} nuits`} ${ici ? 'ensemble' : `avant ${plusieurs ? 'leur' : 'son'} retour`}`
}
/** Le jour même : « Départ dans 2 h », « Arrivée dans 20 min » (le titre dit déjà « aujourd'hui »). */
export function direAttente(minutes: number, arrive: boolean): string {
  const quoi = arrive ? 'Arrivée' : 'Départ'
  const heures = Math.floor(minutes / 60), reste = minutes % 60
  return minutes < 2 ? 'C’est maintenant' : minutes < 60 ? `${quoi} dans ${minutes}\u00a0min` : reste ? `${quoi} dans ${heures}\u00a0h\u00a0${String(reste).padStart(2, '0')}` : `${quoi} dans ${heures}\u00a0h`
}
/** « du 6 au 7 février » : une nuit va d'un jour au lendemain. */
export function direNuit(j: string): string {
  const k = plus(j, 1)
  return j.slice(5, 7) === k.slice(5, 7) ? `du ${direDate(j).replace(/ .*/, '')} au ${direDate(k)}` : `du ${direDate(j)} au ${direDate(k)}`
}
/** Le message qui part avec l'invitation. */
export const messageInvitation = (noms: string, elide: (s: string) => string) => `Je t’invite à partager le planning ${elide(noms)}. Rien à installer, il suffit d’ouvrir ce lien :`
/** Et celui de l'autre parent, quand il a ouvert le lien : son code, pour qu'on le reconnaisse. */
export const messageCode = (noms: string, code: string, elide: (s: string) => string) => `C’est moi qui ai ouvert ton lien pour le planning ${elide(noms)}. Mon code : ${code}. Écris-le dans Nidoo pour valider mon accès.`

// ───── Où l'on se retrouve ─────
type Vu = { moi: Cote; autre: string }
/** « Devant la gare », écrit par le téléphone avec sa majuscule, se lit au milieu d'une phrase : « à 18 h, devant la gare ». Un nom
 *  propre garde la sienne (« Mamie Jo », « Gare de Lyon »). */
const sansMaj = (t: string) => (/^(?:devant|derrière|à|au|aux|chez|dans|sur|sous|en|entre|près|face|côté|la|le|les|l['’]|un|une|notre|son|sa)(?![\p{L}])/iu.test(t) ? t[0].toLowerCase() + t.slice(1) : t)
/** L'endroit d'un changement, vu de celui qui regarde : « à l'école », « chez Papa », « devant la gare », ou rien si on ne l'a pas dit. */
export const direLieu = (r: Pick<Rythme, 'ou' | 'adresse'>, lieu: 'ecole' | 'maison', v: Vu) =>
  lieu === 'ecole' ? 'à l’école' : r.ou === 'autre' ? sansMaj(r.adresse?.trim().slice(0, 60) ?? '') : r.ou ? (r.ou === v.moi ? 'chez toi' : `chez ${v.autre}`) : ''
/** « 18 h, à l'école » (il arrive chez toi, et ça se passe chez toi : l'heure suffit) */
export const ouQuand = (p: Pick<Passage, 'heure' | 'lieu' | 'vers'>, r: Pick<Rythme, 'ou' | 'adresse'>, v: Vu) => { const l = direLieu(r, p.lieu, v); return l && !(l === 'chez toi' && p.vers === v.moi) ? `${lie(direHeure(p.heure))}, ${l}` : heureSeule(p.heure) }
/** Pour le parent qui vit dans un autre pays (ou qui voyage) : « heure d'ici : 0 h le lendemain ». null : la même heure. */
export function soitIci(p: Pick<Passage, 'jour' | 'heure'>, la: string | null | undefined, ici = fuseauDici()): string | null {
  if (!fuseauConnu(la) || !fuseauConnu(ici) || la === ici) return null
  const x = iciPour(p.jour, p.heure, la, ici)
  if (x.jour === p.jour && x.heure === p.heure) return null
  const h = heureSeule(x.heure), n = ecart(p.jour, x.jour)
  return n > 0 ? `heure d’ici : ${h} le lendemain` : n < 0 ? `heure d’ici : ${h} la veille` : `heure d’ici : ${h}`
}
/** Le changement habituel : « Le vendredi à 18 h, à l'école » */
export function direHabitude(r: Rythme, v: Vu): string {
  const j = jourDuPassage(r), ecole = r.lieu === 'ecole' && (j == null || jourDecole(r, j)), l = ecole ? 'à l’école' : direLieu(r, 'maison', v)
  return `${direPassages({ ...r, lieu: 'maison' })}${l ? `, ${l}` : ''}`
}
/** « une semaine sur deux, le dimanche à 18 h » */
export const direPlanning = (r: Rythme) => { const t = direRythme(r), j = jourDuPassage(r); return `${t[0].toLowerCase()}${t.slice(1)}${j == null ? '' : `, ${direPassages({ ...r, lieu: 'maison' }).toLowerCase().replace(/à (\d+ h(?: \d\d)?)/, (_, h: string) => `à\u00a0${lie(h)}`)}`}` }

// ───── Le rythme, en toutes lettres ─────
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
/** Ce que le rythme veut dire pour lui, sans le nom technique. */
export function expliquer(r: Rythme, v: Vu, prenom: string): string {
  const ou = (c: string) => (c === v.moi ? 'chez toi' : `chez ${v.autre}`), Ou = (c: string) => ou(c).replace('c', 'C'), c = r.cycle
  if (r.modele === 'semaine') return `${prenom} passe une semaine chez toi, puis une semaine chez ${v.autre}.`
  if (r.modele === 'weekend') {
    const p = [...c].filter((x) => x === 'a').length >= 7 ? 'a' : 'b', s = soirEnPlus(c)
    return `${Ou(p)} la semaine, ${ou(autreCote(p))} un week-end sur deux${s ? ` et ${s.chaque ? `chaque ${JOURS[s.nuit]} soir` : `un ${JOURS[s.nuit]} soir sur deux`}` : ''}.`
  }
  if (r.modele === '2255') return `Lundi et mardi ${ou(c[0])}. Mercredi et jeudi ${ou(c[2])}. Du vendredi au dimanche, vous alternez.`
  if (r.modele === '223') return `Deux nuits ${ou(c[0])}, deux ${ou(c[2])}, puis trois ${ou(c[4])}. La semaine suivante, vous inversez.`
  return `Les nuits ${/^[aeiouyhéèêâîôû]/i.test(prenom) ? 'd’' : 'de '}${prenom} se répètent toutes les deux semaines.`
}
/** « chez lui », « chez elle » ; un prénom : on ne devine pas, on dit « là-bas ». */
const chezLui = (nom: string) => (/^(papa|papounet|p[eè]re|papi|tonton)/i.test(nom.trim()) ? 'chez lui' : /^(maman|m[eè]re|mamie|tata)/i.test(nom.trim()) ? 'chez elle' : 'là-bas')
/** Ce qui se passe un jour donné : le changement s'il y en a un, et où il dort. */
export function direCeJour(g: Garde, j: string, v: Vu, f: Fiche): { quand: string; quoi: string } {
  const p = passages(g, j, j)[0], soir = nuit(g, j), chez = soir === v.moi ? 'chez toi' : `chez ${v.autre}`, J = direJour(j).replace(/^./, (x) => x.toUpperCase())
  // les vacances finissent, mais il ne change pas de maison : on dit les deux
  if (!p) return { quand: J, quoi: repriseSansRelais(g, j) ? `Le planning habituel reprend. ${f.prenom} reste ${chez}.` : `${f.prenom} dort ${chez}.` }
  const l = direLieu(g.rythme, p.lieu, v), ou = l && l !== chez ? ` ${l}` : ''
  return { quand: `${J} à ${lie(direHeure(p.heure))}`, quoi: p.vers === v.moi ? `${f.prenom} te rejoint${ou || ' chez toi'} et dort chez toi ce soir-là.` : `${f.prenom} rejoint ${v.autre}${ou} et dort ${chezLui(v.autre)} ce soir-là.` }
}

const entre = (du: string, au: string) => (du.slice(5, 7) === au.slice(5, 7) ? `du ${direDate(du).replace(/ .*/, '')} au ${direDate(au)}` : `du ${direDate(du)} au ${direDate(au)}`)
const mot = (n: number) => (n === 1 ? 'une' : `${n}`)
const nuitees = (n: number) => `${mot(n)} nuit${n > 1 ? 's' : ''}`
/** Un séjour des vacances, en trois temps (les mots d'Elisa, 27 déc.) : où et de quand à quand, combien de nuits, et le relais qui
 *  le finit. « nuits de vacances » faisait réservation d'hôtel. */
export function direSejour(s: Sejour, g: Garde, v: Vu, f: Fiche): { titre: string; nuits: string; fin: string } {
  const la = s.c === v.moi ? 'chez toi' : `chez ${v.autre}`, reste = s.avant + s.apres, total = s.vacances + reste
  const nuits = !reste ? `${f.prenom} passe ${nuitees(total)} ${la}.`
    : s.change ? `${f.prenom} passe ${nuitees(total)} ${la}, dont ${mot(s.vacances)} pendant les vacances.`
      : `${f.prenom} passe ${nuitees(total)} ${la}, dont ${mot(s.vacances)} pendant les vacances et ${mot(reste)} dans le cadre du planning habituel.`
  const l = s.relais ? direLieu(g.rythme, s.relais.lieu, v) : '', ici = s.relais?.vers === v.moi ? 'chez toi' : `chez ${v.autre}`
  const fin = !s.relais ? '' : `${s.relais.vers === v.moi ? 'Retour' : 'Relais'} le ${direJour(s.relais.jour)} à ${lie(direHeure(s.relais.heure))}${l && l !== ici ? `, ${l}` : ''}.`
  return { titre: `${la.replace('c', 'C')} ${entre(s.du, s.au)}`, nuits, fin }
}

// ───── L'école, et ses vacances ─────
/** « Belgique », dans la langue de l'appli. */
export const nomPays = (code: string) => { try { return new Intl.DisplayNames([langueDite()], { type: 'region' }).of(code) ?? code } catch { return code } }
/** « Belgique, Fédération Wallonie-Bruxelles », « France, zone C », « Japon » */
export const direEcole = (e: Pick<Ecole, 'pays'> & { region?: string | null }): string => { const r = nomRegion(e.pays, e.region, langueDite()); return r ? `${nomPays(e.pays)}, ${r.replace(/^Zone (?=[ABC]$)/, ({ de: 'Zone ', es: 'zona ', it: 'zona ', pt: 'zona ' } as Record<string, string>)[langueDite()] ?? 'zone ')}` : nomPays(e.pays) }
/** « du 19 décembre au 3 janvier » (le dernier jour sans école, pas celui de la reprise), « le 7 mai » */
export const direConge = (v: Pick<Vacance, 'debut' | 'fin'>) => { const d = plus(v.fin, -1); return d <= v.debut ? `le ${direDate(v.debut)}` : entre(v.debut, d) }
/** Les vacances qui se partagent, à partir d'un jour : « Vacances de Noël du 19 décembre au 3 janvier » */
export const partagees = (l: readonly Vacance[], depuis: string, max = 8) => l.filter((v) => v.fin > depuis && ecart(v.debut, v.fin) >= 10).slice(0, max)
const memeNom = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
/** D'un calendrier à l'autre, les vacances à venir qui n'ont plus les mêmes dates. Un nom qui a changé, seul, ne compte pas. */
export function congesChanges(avant: readonly Vacance[], apres: readonly Vacance[], depuis: string): { nom: string; avant: Vacance | null; apres: Vacance | null }[] {
  const long = (v: Vacance) => v.fin > depuis && ecart(v.debut, v.fin) >= 5, a = avant.filter(long), b = apres.filter(long), pareil = (x: Vacance, y: Vacance) => x.debut === y.debut && x.fin === y.fin
  const partis = a.filter((x) => !b.some((y) => pareil(x, y))), neufs = b.filter((y) => !a.some((x) => pareil(x, y))), r: { nom: string; avant: Vacance | null; apres: Vacance | null }[] = []
  for (const x of partis) {
    const i = neufs.findIndex((y) => (memeNom(x.nom, y.nom) && Math.abs(ecart(x.debut, y.debut)) < 120) || (x.debut < y.fin && y.debut < x.fin)), y = i < 0 ? null : neufs.splice(i, 1)[0]
    r.push({ nom: y?.nom || x.nom, avant: x, apres: y })
  }
  for (const y of neufs) r.push({ nom: y.nom, avant: null, apres: y })
  return r.sort((x, y) => (x.apres ?? x.avant)!.debut.localeCompare((y.apres ?? y.avant)!.debut))
}

// ───── Deux propositions, l'une à côté de l'autre ─────
export type Ecart = { quoi: 'rythme' | 'jour' | 'heure' | 'lieu' | 'depart' | 'vacances' | 'premiere' | 'zone' | 'conges' | 'fuseau' | 'dates'; t: string; avant: string; apres: string }
/** Ce qui change d'une proposition à l'autre, avec les mots de celui qui lit. */
export function differences(a: Planning, b: Planning, v: Vu, aujourdhui: string): Ecart[] {
  const l: Ecart[] = [], ou = (c: Cote) => (c === v.moi ? 'Chez toi' : `Chez ${v.autre}`)
  const ja = jourDuPassage(a), jb = jourDuPassage(b), M = (n: number) => JOURS[n].replace(/^./, (x) => x.toUpperCase())
  const memeRythme = direRythme(a) === direRythme(b) && a.modele !== 'perso'
  if (!memeRythme) l.push({ quoi: 'rythme', t: 'Le rythme', avant: direRythme(a), apres: direRythme(b) })
  if (ja != null && jb != null && ja !== jb) l.push({ quoi: 'jour', t: 'Le jour du relais', avant: `${M(ja)} à ${lie(direHeure(a.heure))}`, apres: `${M(jb)} à ${lie(direHeure(b.heure))}` })
  else if (a.heure !== b.heure) l.push({ quoi: 'heure', t: 'L’heure du relais', avant: heureSeule(a.heure), apres: heureSeule(b.heure) })
  // l'endroit : celui du jour où l'on change vraiment (un dimanche, ce n'est plus à l'école)
  const place = (r: Rythme, j: number | null) => (r.lieu === 'ecole' && (j == null || jourDecole(r, j)) ? 'À l’école' : direLieu(r, 'maison', v).replace(/^./, (x) => x.toUpperCase()) || 'À préciser')
  const pa = place(a, ja), pb = place(b, jb)
  if (pa !== pb) l.push({ quoi: 'lieu', t: 'Le lieu', avant: pa, apres: pb })
  // le même rythme, mais pas la même semaine de départ
  if (memeRythme && ja === jb) {
    const j = Array.from({ length: 14 }, (_, i) => plus(aujourdhui, i)).find((x) => duCycle(a, x) !== duCycle(b, x))
    if (j) l.push({ quoi: 'depart', t: `La semaine du ${direDate(plus(j, -jourSemaine(j)))}`, avant: ou(duCycle(a, j)), apres: ou(duCycle(b, j)) })
  }
  if (a.vacances !== b.vacances) l.push({ quoi: 'vacances', t: 'Les vacances', avant: a.vacances === 'moitie' ? 'La moitié des vacances chacun' : 'Comme d’habitude', apres: b.vacances === 'moitie' ? 'La moitié des vacances chacun' : 'Comme d’habitude' })
  else if (a.vacances === 'moitie') {
    const pour = (r: Rythme) => ((b.annee - r.annee) % 2 === 0 ? r.premiere : autreCote(r.premiere))
    if (pour(a) !== b.premiere) l.push({ quoi: 'premiere', t: 'Le début des vacances', avant: ou(pour(a)), apres: ou(b.premiere) })
  }
  // l'école : son pays, sa région, et les vacances qu'elle donne (celles à venir)
  const ea = a.ecole ?? (a.zone ? { pays: 'FR', region: a.zone } : null), eb = b.ecole ?? (b.zone ? { pays: 'FR', region: b.zone } : null)
  if (eb && (ea?.pays !== eb.pays || (ea.region ?? '') !== (eb.region ?? ''))) l.push({ quoi: 'zone', t: 'Le calendrier scolaire', avant: ea ? direEcole(ea) : 'À préciser', apres: direEcole(eb) })
  if (a.ecole?.periodes && b.ecole?.periodes) for (const c of congesChanges(a.ecole.periodes, b.ecole.periodes, aujourdhui).slice(0, 6)) l.push({ quoi: 'conges', t: c.nom, avant: c.avant ? direConge(c.avant).replace(/^./, (x) => x.toUpperCase()) : 'Aucune', apres: c.apres ? direConge(c.apres).replace(/^./, (x) => x.toUpperCase()) : 'Aucune' })
  if (a.fuseau && b.fuseau && heuresDifferentes(a.fuseau, b.fuseau)) l.push({ quoi: 'fuseau', t: 'Le fuseau horaire', avant: villeDite(a.fuseau), apres: villeDite(b.fuseau) })
  // les nuits choisies une par une : seulement celles à venir, qui n'étaient pas dans l'autre proposition
  const da = datesDe(a).filter((x) => x.j >= aujourdhui), db = datesDe(b).filter((x) => x.j >= aujourdhui)
  if (JSON.stringify(da) !== JSON.stringify(db)) l.push({ quoi: 'dates', t: 'Les dates choisies', avant: direDates(da, v) || 'Aucune', apres: direDates(db, v) || 'Aucune' })
  return l
}
/** « Chez toi le 12 janvier, chez Papa du 20 au 22 janvier » : les nuits qui ne suivent pas le rythme. */
export function direDates(l: { j: string; c: Cote }[], v: Vu, max = 4): string {
  const s = suites(l), dit = s.slice(0, max).map((x) => `${x.c === v.moi ? 'chez toi' : `chez ${v.autre}`} ${x.n === 1 ? `le ${direDate(x.du)}` : entre(x.du, x.au)}`)
  if (!dit.length) return ''
  const t = `${dit.join(', ')}${s.length > max ? '…' : ''}`
  return t.replace('c', 'C')
}
const duCycle = (r: Rythme, j: string): Cote => r.cycle[(((ecart(r.ref, j) % 14) + 14) % 14)] as Cote
/** « Papa propose de changer le jour » */
export function direEcarts(l: Ecart[], autre: string): string {
  const un: Record<Ecart['quoi'], string> = { rythme: 'un autre rythme', jour: 'de changer le jour', heure: 'de changer l’heure', lieu: 'de changer le lieu', depart: 'de commencer autrement', vacances: 'de changer les vacances', premiere: 'de changer les vacances', zone: 'un autre calendrier scolaire', conges: 'de mettre à jour les vacances', fuseau: 'un autre fuseau horaire', dates: 'd’autres dates' }
  // (le jour change souvent le lieu avec lui : c'est la même idée)
  const q = [...new Set(l.map((x) => x.quoi))].filter((x) => x !== 'lieu' || !l.some((y) => y.quoi === 'jour'))
  return `${autre} propose ${q.length === 1 ? un[q[0]] : 'quelques changements'}`
}

// ───── Proposer un changement ─────
/** Les nuits qui changeraient, dans l'ordre, et chez qui il dormirait. */
export const nuitsDe = (e: Echange): { j: string; c: Cote }[] => [{ j: e.prend, c: e.pour }, ...(e.rend ? [{ j: e.rend, c: autreCote(e.pour) }] : [])].sort((x, y) => x.j.localeCompare(y.j))
/** « le 6 février » puis « le 13 » : le mois ne se répète pas. */
export const jourCourt = (j: string, apres: string) => (j.slice(0, 7) === apres.slice(0, 7) ? direDate(j).replace(/ .*/, '') : direDate(j))
/** « le 6 février chez Papa et le 13 chez toi » */
export function direChangement(e: Echange, v: Vu): string {
  const ou = (c: Cote) => (c === v.moi ? 'chez toi' : `chez ${v.autre}`), [un, deux] = nuitsDe(e)
  return `le ${direDate(un.j)} ${ou(un.c)}${deux ? ` et le ${jourCourt(deux.j, un.j)} ${ou(deux.c)}` : ''}`
}
/** Ce que l'autre propose, en une ligne : la même phrase sur l'accueil, sur la page de l'enfant et chez l'autre parent. */
export function direProposition(d: { genre: 'rythme' } | { genre: 'echange'; contenu: Echange }, autre: string, o: { reponse: boolean; premier: boolean }): string {
  if (o.reponse) return `${autre} propose ${d.genre === 'rythme' ? 'un autre planning' : d.contenu.rend ? 'd’autres dates' : 'une autre date'}`
  if (d.genre === 'rythme') return `${autre} te propose un ${o.premier ? '' : 'nouveau '}planning de garde`
  return `${autre} propose ${d.contenu.rend ? 'deux changements' : 'un changement'}`
}
/** « 2 relais en plus » : c'est ce que Nidoo compte (pas les kilomètres de chacun). */
export const direChangements = (n: number) => lie(n === 0 ? 'aucun relais en plus' : `${Math.abs(n)} relais en ${n > 0 ? 'plus' : 'moins'}`)
/** Les vacances où tombe un jour, pour expliquer une heure ou un lieu inhabituels. */
export const congeDe = (g: Garde, j: string) => vacancesDuJour(g, j)?.v ?? vacancesDuJour(g, plus(j, -1))?.v ?? null
