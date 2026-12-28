// L'emploi du temps en photo → les cours de la semaine. Deux façons de l'imprimer : un tableau (chaque ligne dit son horaire), ou une
// grille d'heures comme Pronote (chaque cours est posé à la hauteur de son heure). Les jours donnent les colonnes.
import './ancien'
import type { CoursLu, SemaineCours } from '../cours'
import { majuscule, milieu, plat, redresser, type Morceau } from './texte'

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
// Les jours d'ailleurs (l'audit international du 28 déc. : une feuille en anglais ne donnait aucun cours) : en entier, et comme on les abrège.
// Les photos se lisent en lettres latines ; les autres écritures, dans un PDF qui a du vrai texte.
const AILLEURS = [
  'monday mon lunes segunda segunda-feira seg lunedi montag mo maandag ma poniedzialek pon mandag mandagen pazartesi luni 月 月曜 月曜日 周一 週一 星期一 월 월요일 الاثنين الإثنين सोमवार',
  'tuesday tue tues martes terca terca-feira ter martedi dienstag di dinsdag wtorek tirsdag tisdag sali marti 火 火曜 火曜日 周二 週二 星期二 화 화요일 الثلاثاء मंगलवार',
  'wednesday wed miercoles mie quarta quarta-feira qua mercoledi mittwoch mi woensdag wo sroda onsdag carsamba miercuri 水 水曜 水曜日 周三 週三 星期三 수 수요일 الأربعاء الاربعاء बुधवार',
  'thursday thu thur thurs jueves jue quinta quinta-feira qui giovedi gio donnerstag do donderdag czwartek torsdag persembe joi 木 木曜 木曜日 周四 週四 星期四 목 목요일 الخميس गुरुवार',
  'friday fri viernes vie sexta sexta-feira sex venerdi freitag fr vrijdag vr piatek fredag cuma vineri 金 金曜 金曜日 周五 週五 星期五 금 금요일 الجمعة शुक्रवार',
  'saturday sat sabado sab sabato samstag sonnabend sa zaterdag za sobota lordag lordagen cumartesi sambata 土 土曜 土曜日 周六 週六 星期六 토 토요일 السبت शनिवार',
  'sunday sun domingo dom domenica sonntag so zondag zo niedziela sondag pazar duminica 日 日曜 日曜日 周日 週日 星期日 星期天 일 일요일 الأحد الاحد रविवार',
].map((l) => new Set(l.split(' ')))
const jourAilleurs = (t: string) => { const x = plat(t).normalize('NFC').replace(/ł/g, 'l').replace(/[().,:*]/g, '').trim(); return x ? AILLEURS.findIndex((l) => l.has(x) || l.has(t.normalize('NFC').trim())) : -1 }
const jourDe = (t: string) => {
  const p = plat(t).replace(/[^a-z]/g, '')
  const ici = p.length < 3 || p.length > 9 ? -1 : JOURS.findIndex((j) => p === j || (p.length <= 4 && j.startsWith(p)))
  if (ici >= 0) return ici
  const la = jourAilleurs(t)
  // (mal lu, « LUNDl » : seulement s'il ne veut rien dire ailleurs, « lunedi » est un lundi)
  return la >= 0 || p.length < 5 || p.length > 9 ? la : JOURS.findIndex((j) => ecart(p, j) < 2)
}
/** Écrit en français (« Mar », « Mer » et « Ven » le sont aussi en italien : la rangée entière décide). */
const jourIci = (t: string) => { const p = plat(t).replace(/[^a-z]/g, ''); return p.length > 2 && JOURS.some((j) => j.startsWith(p) || (p.length > 4 && ecart(p, j) < 2)) && !(p.length > 4 && jourAilleurs(t.replace(/\s*\d.*$/, '')) >= 0) }
/** combien de lettres diffèrent (un jour mal lu : « LUNDl ») */
const ecart = (a: string, b: string) => { let n = Math.abs(a.length - b.length); for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) n++; return n }
const HEURE = /(?<!\d)([01]?\d|2[0-3])(?:\s?[hH:.時点]\s?([0-5]\d)?)?\s?(?:([aApP])\.?\s?[mM]\b\.?)?(?!\d)/g
/** Les heures d'un morceau, en minutes. « 2:00 PM » : 14 h ; « 1:15 », sans rien : 13 h 15 (aucune école ne commence à une heure du matin). */
const heuresDe = (t: string) => [...t.matchAll(HEURE)].filter((m) => m[3] || /[hH:.時点]/.test(m[0])).map((m) => {
  const h = Number(m[1]), apres = m[3]?.toLowerCase() === 'p'
  return ((m[3] ? (h % 12) + (apres ? 12 : 0) : h >= 1 && h <= 5 ? h + 12 : h) * 60) + Number(m[2] ?? 0)
}).filter((x) => x >= 6 * 60 && x <= 21 * 60)
const hm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(Math.round(n % 60)).padStart(2, '0')}`
const PAUSE = /^(recreation|recre|cantine|repas|dejeuner|pause|demi-pension|dp|interclasse|midi|lunch|recess|break|snack|passing(?: period)?|recreo|almuerzo|comida|intervalo|almoco|ricreazione|intervallo|pranzo|mensa|pausa|mittagspause|grosse pause|mittagessen|pauze)\b|^(?:昼休み|休み時間|給食|점심|쉬는|午休|午餐|休息|استراحة|فسحة)/
const PROF = /^(?:M\.\s?|M\s|(?:Mme|Mlle|Mr|Mrs|Ms|Miss|MM|Mmes|Prof|Sr|Sra|Herr|Frau|Hr|Fr|Sig|Dr)\.?\s?)\p{Lu}|^\p{Lu}{2,}\s\p{Lu}\.$/u
const SALLE = /^(?:(?:salle|room|rm|raum|aula|sala|lokaal|zimmer)\.?\s*)?(?:[A-Z]{0,3}[ -]?\d{1,4}[A-Z]?|labo.*|gymnase.*|gym\.?|cdi|amphi.*|stade.*|piscine.*|mus|t\d|perm\w*)$/i
// « LABO 1 - Mme SOW » : la salle et le professeur sur la même ligne
const DETAIL = /\s?[-–|]\s*(?:M\.?|Mme|Mlle)\s?\p{Lu}|^(?:M\.?|Mme|Mlle)\s?\p{Lu}.*\s[-–|]\s/u
const NOMS: [RegExp, string][] = [[/^(?:math|mathematique)/, 'Maths'], [/^francais|^franc\.?$/, 'Français'], [/^(?:hist|h\.?-?g)/, 'Histoire-géo'], [/^(?:ed\.? ?phys|eps|e\.p\.s|sport|education physique)/, 'EPS'], [/^(?:sc.*vie|svt|s\.v\.t)/, 'SVT'], [/^(?:physique|phys)/, 'Physique-chimie'], [/^techno/, 'Technologie'], [/^(?:arts? pla|a\.? ?plas)/, 'Arts plastiques'], [/^(?:ed.*music|musique|education music)/, 'Musique'], [/^anglais|^ang\b/, 'Anglais'], [/^espagnol|^esp\b/, 'Espagnol'], [/^allemand|^all\b/, 'Allemand'], [/^emc|^enseignement moral/, 'EMC'], [/^latin/, 'Latin'], [/^(?:vie de classe|hvc|heure de vie)/, 'Vie de classe'], [/^sciences?\b(?!.*(?:eco|numer))/, 'Sciences']]
const SIGLES = /^(?:SES|NSI|SNT|AP|EMC|LCA|LLCE|HLP|HGGSP|HGG|DNL|EPI|AED|TPE|STMG|SI|LV[123]|DEVOIRS FAITS)$/
/** `dici` : une feuille en français ; ailleurs, la matière garde ses mots (« Physics » n'est pas « Physique-chimie »). */
const matiere = (t: string, dici: boolean) => { const p = plat(t); return !dici ? majuscule(/\p{Ll}/u.test(t) || t.length < 5 || !/\p{Lu}/u.test(t) ? t : t.toLowerCase()).slice(0, 60) : SIGLES.test(t.trim()) ? t.trim() : NOMS.find(([r]) => r.test(p))?.[1] ?? majuscule(/[a-zà-ÿ]/.test(t) ? t : t.toLowerCase()).slice(0, 60) }
const semaineDe = (t: string): SemaineCours | null => { const m = plat(t).match(/\b(?:sem(?:aine)?\.?\s?|s)([ab])\b|\(([ab])\)|^\[?([ab])\]?$/); return m ? ((m[1] ?? m[2] ?? m[3]).toUpperCase() as 'A' | 'B') : null }

/** Ce qu'il y a dans une case : la matière (sur une ou deux lignes), la salle, la semaine ; le nom du professeur ne se garde pas. */
function caseDe(l: readonly Morceau[], dici: boolean): { titre: string; salle: string; semaine: SemaineCours } | null {
  let salle = '', semaine: SemaineCours = 'toutes'
  const nom: string[] = []
  for (const m of l) {
    for (const t of m.t.split(DETAIL.test(m.t) ? /\s{2,}|\s?[|–-]\s*(?=(?:M\.?|Mme|Mlle)\s?\p{Lu})|\s[|–-]\s/u : /\s{2,}| \| /)) {
      const s = semaineDe(t), net = t.replace(/\(?\b(?:sem(?:aine)?\.?\s?[AB])\b\)?|\([AB]\)|^\[?[AB]\]?$/gi, '').trim()
      if (s) semaine = s
      if (!net) continue
      if (PROF.test(net)) continue
      if (SALLE.test(net) && nom.length) salle ||= net.replace(/^(?:salle|room|rm|raum|aula|sala|lokaal|zimmer)\b\.?\s*/i, '')
      else if (!salle && nom.length < 3 && !/^\d/.test(net)) nom.push(net)
    }
  }
  const t = nom.join(' ').replace(/- /g, '-').replace(/[.\s]+$/, '').trim()
  return t.length > 1 && !PAUSE.test(plat(t)) ? { titre: matiere(t, dici), salle: salle.slice(0, 40), semaine } : null
}

/** Les heures écrites dans la marge ; « 10h15 - » au-dessus de « 10h45 » ne font qu'une ligne du tableau. */
function heuresDeMarge(l: readonly Morceau[], haut: number): { y: number; h: number[] }[] {
  const m = l.map((x) => ({ y: x.y, t: x.t, h: heuresDe(x.t) })).filter((x) => x.h.length).sort((a, b) => a.y - b.y), r: { y: number; h: number[] }[] = []
  const ecarts = m.slice(1).map((x, i) => x.y - m[i].y), serre = ecarts.length > 2 && ecarts.length % 2 === 1 && ecarts.every((e, i) => i % 2 === 1 || (e < haut * 2.6 && e < 0.7 * Math.min(ecarts[i - 1] ?? Infinity, ecarts[i + 1] ?? Infinity)))
  for (let i = 0; i < m.length; i++) {
    const a = m[i], b = m[i + 1]
    if (a.h.length === 1 && b?.h.length === 1 && b.h[0] > a.h[0] && b.y - a.y < haut * 3 && (/[-–—àa/]\s*$/.test(a.t) || /^\s*[-–—à/]/.test(b.t) || serre)) (r.push({ y: (a.y + b.y) / 2, h: [a.h[0], b.h[0]] }), i++)
    else r.push(a)
  }
  return r
}

/** L'heure ronde la plus proche : à la demie ou au quart plutôt qu'aux cinq minutes, et ce qu'il en coûte. */
function rond(t: number): { t: number; cout: number } {
  const c = [[30, 0], [15, 0.4], [5, 2.2]].map(([g, p]) => { const r = Math.round(t / g) * g; return { t: r, cout: Math.abs(r - t) + p } })
  return c.sort((a, b) => a.cout - b.cout)[0]
}

/** Une image, en pixels (RGBA) : de quoi trouver où s'arrête une case. */
export type Vue = { w: number; h: number; d: ArrayLike<number> }
/** Le haut et le bas de la case autour d'un texte : là où sa couleur s'arrête, près de ses deux côtés (le texte est au milieu). */
function bords(v: Vue, cx: number, pas: number, y0: number, y1: number, haut: number): { haut: number; bas: number } | null {
  const lire = (x: number, y: number) => { const i = (Math.round(y) * v.w + Math.round(x)) * 4; return [v.d[i], v.d[i + 1], v.d[i + 2]] }
  const hauts: number[] = [], bas: number[] = []
  for (const f of [-0.44, -0.42, -0.4, -0.38, -0.35, -0.32, 0.32, 0.35, 0.38, 0.4, 0.42, 0.44]) {
    const x = cx + pas * f
    if (x < 1 || x > v.w - 2) continue
    const y = Math.max(0, Math.min(v.h - 1, (y0 + y1) / 2)), fond = lire(x, y), autre = (yy: number) => { const c = lire(x, yy); return Math.abs(c[0] - fond[0]) + Math.abs(c[1] - fond[1]) + Math.abs(c[2] - fond[2]) > 30 }
    let a = y, b = y
    while (a > 0 && !autre(a)) a--
    while (b < v.h - 1 && !autre(b)) b++
    if (a > 0 && a < y0) hauts.push(a)
    if (b < v.h - 1 && b > y1) bas.push(b)
  }
  // les bords se retrouvent d'un point à l'autre ; ce qui arrête un seul point est une lettre, une ombre : on prend l'endroit
  // où le plus de points sont d'accord (trois au moins)
  const accord = (l: number[], loin: number) => l.map((x) => ({ x, n: l.filter((y) => Math.abs(y - x) < haut * 0.3).length })).filter((x) => x.n > 2).sort((p, q) => q.n - p.n || (q.x - p.x) * loin)[0]?.x
  const h = accord(hauts, -1), b = accord(bas, 1)
  return h === undefined || b === undefined ? null : { haut: h, bas: b }
}

/** [] : ce n'est pas un emploi du temps. `vue` : la même image que celle qu'on a lue, pour savoir où s'arrête chaque cours. */
export function lireEmploi(morceaux: readonly Morceau[], vue?: Vue): CoursLu[] {
  const l = redresser(morceaux.filter((m) => (m.page ?? 0) === (morceaux[0]?.page ?? 0))), haut = milieu(l.map((m) => m.h)) || 1
  // l'en-tête : la rangée où l'on lit le plus de jours (parfois plusieurs dans un même morceau)
  const jours = l.flatMap((m) => {
    const mots = m.t.split(/\s+/), un = jourDe(m.t.replace(/\s*\d.*$/, ''))
    if (un >= 0) return [{ jour: un, x: m.x + m.w / 2, y: m.y, dici: jourIci(m.t) }]
    return mots.length > 1 && mots.every((w) => jourDe(w) >= 0) ? mots.map((w, i) => ({ jour: jourDe(w), x: m.x + (m.w * (i + 0.5)) / mots.length, y: m.y, dici: jourIci(w) })) : []
  })
  const tete = jours.map((j) => jours.filter((k) => Math.abs(k.y - j.y) < haut * 2.2)).sort((a, b) => b.length - a.length)[0] ?? []
  const colonnes = [...new Map(tete.map((j) => [j.jour, j])).values()].sort((a, b) => a.x - b.x)
  if (colonnes.length < 3) return []
  const dici = tete.filter((j) => j.dici).length >= tete.length / 2
  // une feuille photographiée de travers : la rangée des jours dit comment la page penche
  const mx = colonnes.reduce((s, c) => s + c.x, 0) / colonnes.length, cy = colonnes.reduce((s, c) => s + c.y, 0) / colonnes.length
  const penche = colonnes.reduce((s, c) => s + (c.x - mx) * (c.y - cy), 0) / colonnes.reduce((s, c) => s + (c.x - mx) ** 2, 0)
  const droit = (x: number, y: number) => y - (x - mx) * penche
  const yTete = cy, pas = milieu(colonnes.slice(1).map((c, i) => c.x - colonnes[i].x)), gauche = colonnes[0].x - pas * 0.55
  const corps = l.map((m) => ({ ...m, y: droit(m.x, m.y) })).filter((m) => m.y > yTete + haut * 0.6)
  // (de droite à gauche, en arabe : les heures sont au bout, après le dernier jour)
  const bout = colonnes[colonnes.length - 1].x + pas * 0.55, aGauche = heuresDeMarge(corps.filter((m) => m.x + m.w / 2 < gauche), haut), aDroite = heuresDeMarge(corps.filter((m) => m.x + m.w / 2 > bout), haut)
  const marge = aDroite.length > aGauche.length ? aDroite : aGauche
  const colonne = (m: Morceau) => { const c = colonnes.map((k) => ({ k, d: Math.abs(m.x + Math.min(m.w, pas) / 2 - k.x) })).sort((a, b) => a.d - b.d)[0]; return c.d < pas * 0.62 ? c.k : null }
  const cours: CoursLu[] = []
  const poser = (jour: number, debut: number, fin: number, c: ReturnType<typeof caseDe>) => { if (c && fin > debut) cours.push({ jour: jour + 1, debut: hm(debut), fin: hm(fin), ...c }) }

  if (marge.filter((m) => m.h.length > 1).length >= 2) {
    // un tableau : chaque ligne dit de quand à quand
    const lignes = marge.filter((m) => m.h.length > 1).sort((a, b) => a.y - b.y)
    lignes.forEach((r, i) => {
      const de = i ? (lignes[i - 1].y + r.y) / 2 : -Infinity, a = lignes[i + 1] ? (r.y + lignes[i + 1].y) / 2 : r.y + (i ? (r.y - lignes[i - 1].y) * 0.7 : haut * 4)
      for (const c of colonnes) {
        const dans = corps.filter((m) => m.x + m.w / 2 >= gauche && m.y > de && m.y <= a && colonne(m) === c).sort((x, y) => x.y - y.y)
        if (dans.length) poser(c.jour, r.h[0], r.h[1], caseDe(dans, dici))
      }
    })
  } else if (marge.length >= 3) {
    // une grille : l'heure se lit à la hauteur (une droite passe par toutes les heures de la marge)
    const n = marge.length, my = marge.reduce((s, m) => s + m.y, 0) / n, mt = marge.reduce((s, m) => s + m.h[0], 0) / n
    const k = marge.reduce((s, m) => s + (m.y - my) * (m.h[0] - mt), 0) / marge.reduce((s, m) => s + (m.y - my) ** 2, 0), heure = (y: number) => mt + (y - my) * k
    if (!(k > 0)) return []
    // (sur une feuille photographiée de travers, les bords ne se suivent pas à la verticale : on s'en passe)
    const droite = vue && Math.abs(penche) < 0.006 && Math.abs(milieu(morceaux.filter((m) => m.w > m.h * 3).map((m) => m.a ?? 0))) < 0.006 ? vue : undefined
    const poses = colonnes.flatMap((c) => {
      const dans: (Morceau & { bas?: number })[] = corps.filter((m) => m.x + m.w / 2 >= gauche && colonne(m) === c).sort((a, b) => a.y - b.y), blocs: (typeof dans)[] = []
      // une case étroite coupe « B2 - Mme » et « Roy » : le nom rejoint son titre
      for (let i = 0; i < dans.length - 1; i++) if (/(?:^|[\s-])(?:M\.?|Mme|Mlle)$|[-–]$/.test(dans[i].t) && dans[i + 1].y - dans[i].y < haut * 2.2) dans.splice(i, 2, { ...dans[i], t: `${dans[i].t}${/^\p{L}+[-–]$/u.test(dans[i].t) ? '' : ' '}${dans[i + 1].t}`, bas: dans[i + 1].y }), i--
      for (const m of dans) {
        const b = blocs[blocs.length - 1], avant = b?.[b.length - 1]
        // une nouvelle case : après une salle ou un professeur, ou après un blanc
        const fini = b && b.some((x) => PROF.test(x.t) || SALLE.test(x.t) || DETAIL.test(x.t)) && !PROF.test(m.t) && !SALLE.test(m.t) && !DETAIL.test(m.t)
        if (!b || fini || m.y - (avant.bas ?? avant.y) > haut * 2) blocs.push([m])
        else b.push(m)
      }
      return blocs.map((b) => {
        // les bords de la case, dans l'image ; à défaut, le texte commence juste sous le bord du haut
        const [y0, y1] = [b[0].y + (c.x - mx) * penche, (b[b.length - 1].bas ?? b[b.length - 1].y) + (c.x - mx) * penche], v = droite ? bords(droite, c.x, pas, y0, y1, haut) : null
        return { c, b, haut: heure(v ? v.haut - (c.x - mx) * penche : b[0].y - b[0].h * 0.75), bas: v ? heure(v.bas - (c.x - mx) * penche) : null, vu: !!v }
      })
    })
    // le nom de l'heure est écrit un peu au-dessus ou au-dessous de son trait : les cours, eux, commencent à l'heure, à la demie, au quart
    const decalageDe = (l: number[]) => {
      let mieux = Infinity, r = 0
      for (let d = -12; d <= 12; d++) {
        const e = l.reduce((s, t) => s + rond(t - d).cout, 0) + Math.abs(d) * 0.12 * l.length
        if (e < mieux) (mieux = e), (r = d)
      }
      return r
    }
    // (le bas d'une case s'arrête un peu avant l'heure : un filet blanc la sépare de la suivante)
    const decalages = [false, true].map((vu) => decalageDe(poses.filter((x) => x.vu === vu).map((x) => x.haut))), dessous = decalageDe(poses.flatMap((x) => (x.bas === null ? [] : [x.bas])))
    // et tous aux mêmes heures : la colonne la plus proche de la marge, la moins déformée, le dit aux autres
    const connus: number[] = [], accorder = (t: number, pris: number[]) => { const c = connus.filter((x) => Math.abs(x - t) <= 14 && !pris.includes(x)).sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0]; if (c === undefined) connus.push(t); return c ?? t }
    for (const c of colonnes) {
      const ici = poses.filter((x) => x.c === c), debuts: number[] = []
      for (const x of ici) debuts.push(accorder(rond(x.haut - decalages[x.vu ? 1 : 0]).t, debuts))
      ici.forEach((x, i) => {
        // la fin : le bas de la case ; sans lui, une heure (l'appli fait vérifier), et jamais plus loin que le cours d'après
        const suivant = debuts[i + 1] ?? Infinity, bas = x.bas === null ? 0 : rond(x.bas - dessous).t
        poser(c.jour, debuts[i], Math.min(bas - debuts[i] >= 20 && bas - debuts[i] <= 300 ? bas : debuts[i] + 60, suivant), caseDe(x.b, dici))
      })
    }
  }
  return cours.sort((a, b) => a.jour - b.jour || a.debut.localeCompare(b.debut)).slice(0, 80)
}
