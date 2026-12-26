// L'emploi du temps en photo → les cours de la semaine. Deux façons de l'imprimer : un tableau (chaque ligne dit son horaire), ou une
// grille d'heures comme Pronote (chaque cours est posé à la hauteur de son heure). Les jours donnent les colonnes.
import type { CoursLu, SemaineCours } from '../cours'
import { majuscule, milieu, plat, redresser, type Morceau } from './texte'

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const jourDe = (t: string) => { const p = plat(t).replace(/[^a-z]/g, ''); return p.length < 3 || p.length > 9 ? -1 : JOURS.findIndex((j) => p === j || (p.length <= 4 && j.startsWith(p)) || (p.length > 4 && ecart(p, j) < 2)) }
/** combien de lettres diffèrent (un jour mal lu : « LUNDl ») */
const ecart = (a: string, b: string) => { let n = Math.abs(a.length - b.length); for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) n++; return n }
const HEURE = /(?<!\d)([01]?\d|2[0-3])\s?[hH:.]\s?([0-5]\d)?(?!\d)/g
const heuresDe = (t: string) => [...t.matchAll(HEURE)].map((m) => Number(m[1]) * 60 + Number(m[2] ?? 0)).filter((x) => x >= 7 * 60 && x <= 20 * 60)
const hm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(Math.round(n % 60)).padStart(2, '0')}`
const PAUSE = /^(recreation|recre|cantine|repas|dejeuner|pause|demi-pension|dp|interclasse|midi)\b/
const PROF = /^(?:M\.\s?|M\s|(?:Mme|Mlle|Mr|MM|Mmes|Prof)\.?\s?)\p{Lu}|^\p{Lu}{2,}\s\p{Lu}\.$/u
const SALLE = /^(?:salle\s*)?(?:[A-Z]{0,3}[ -]?\d{1,4}[A-Z]?|labo.*|gymnase.*|gym\.?|cdi|amphi.*|stade.*|piscine.*|mus|t\d|perm\w*)$/i
const NOMS: [RegExp, string][] = [[/^(?:math|mathematique)/, 'Maths'], [/^francais|^franc\.?$/, 'Français'], [/^(?:hist|h\.?-?g)/, 'Histoire-géo'], [/^(?:ed\.? ?phys|eps|e\.p\.s|sport|education physique)/, 'EPS'], [/^(?:sc.*vie|svt|s\.v\.t)/, 'SVT'], [/^(?:physique|phys)/, 'Physique-chimie'], [/^techno/, 'Technologie'], [/^(?:arts? pla|a\.? ?plas)/, 'Arts plastiques'], [/^(?:ed.*music|musique|education music)/, 'Musique'], [/^anglais|^ang\b/, 'Anglais'], [/^espagnol|^esp\b/, 'Espagnol'], [/^allemand|^all\b/, 'Allemand'], [/^emc|^enseignement moral/, 'EMC'], [/^latin/, 'Latin'], [/^(?:vie de classe|hvc|heure de vie)/, 'Vie de classe'], [/^sciences?\b(?!.*(?:eco|numer))/, 'Sciences']]
const matiere = (t: string) => { const p = plat(t); return NOMS.find(([r]) => r.test(p))?.[1] ?? majuscule(/[a-zà-ÿ]/.test(t) ? t : t.toLowerCase()).slice(0, 60) }
const semaineDe = (t: string): SemaineCours | null => { const m = plat(t).match(/\b(?:sem(?:aine)?\.?\s?|s)([ab])\b|\(([ab])\)|^\[?([ab])\]?$/); return m ? ((m[1] ?? m[2] ?? m[3]).toUpperCase() as 'A' | 'B') : null }

/** Ce qu'il y a dans une case : la matière (sur une ou deux lignes), la salle, la semaine ; le nom du professeur ne se garde pas. */
function caseDe(l: readonly Morceau[]): { titre: string; salle: string; semaine: SemaineCours } | null {
  let salle = '', semaine: SemaineCours = 'toutes'
  const nom: string[] = []
  for (const m of l) {
    for (const t of m.t.split(/\s{2,}| \| /)) {
      const s = semaineDe(t), net = t.replace(/\(?\b(?:sem(?:aine)?\.?\s?[AB])\b\)?|\([AB]\)|^\[?[AB]\]?$/gi, '').trim()
      if (s) semaine = s
      if (!net) continue
      if (PROF.test(net)) continue
      if (SALLE.test(net) && nom.length) salle ||= net.replace(/^salle\s*/i, '')
      else if (!salle && nom.length < 3 && !/^\d/.test(net)) nom.push(net)
    }
  }
  const t = nom.join(' ').replace(/- /g, '-').replace(/[.\s]+$/, '').trim()
  return t.length > 1 && !PAUSE.test(plat(t)) ? { titre: matiere(t), salle: salle.slice(0, 40), semaine } : null
}

/** [] : ce n'est pas un emploi du temps. */
export function lireEmploi(morceaux: readonly Morceau[]): CoursLu[] {
  const l = redresser(morceaux.filter((m) => (m.page ?? 0) === (morceaux[0]?.page ?? 0))), haut = milieu(l.map((m) => m.h)) || 1
  // l'en-tête : la rangée où l'on lit le plus de jours (parfois plusieurs dans un même morceau)
  const jours = l.flatMap((m) => {
    const mots = m.t.split(/\s+/), un = jourDe(m.t.replace(/\s*\d.*$/, ''))
    if (un >= 0) return [{ jour: un, x: m.x + m.w / 2, y: m.y }]
    return mots.length > 1 && mots.every((w) => jourDe(w) >= 0) ? mots.map((w, i) => ({ jour: jourDe(w), x: m.x + (m.w * (i + 0.5)) / mots.length, y: m.y })) : []
  })
  const tete = jours.map((j) => jours.filter((k) => Math.abs(k.y - j.y) < haut * 2.2)).sort((a, b) => b.length - a.length)[0] ?? []
  const colonnes = [...new Map(tete.map((j) => [j.jour, j])).values()].sort((a, b) => a.x - b.x)
  if (colonnes.length < 3) return []
  // une feuille photographiée de travers : la rangée des jours dit comment la page penche
  const mx = colonnes.reduce((s, c) => s + c.x, 0) / colonnes.length, cy = colonnes.reduce((s, c) => s + c.y, 0) / colonnes.length
  const penche = colonnes.reduce((s, c) => s + (c.x - mx) * (c.y - cy), 0) / colonnes.reduce((s, c) => s + (c.x - mx) ** 2, 0)
  const droit = (x: number, y: number) => y - (x - mx) * penche
  const yTete = cy, pas = milieu(colonnes.slice(1).map((c, i) => c.x - colonnes[i].x)), gauche = colonnes[0].x - pas * 0.55
  const corps = l.map((m) => ({ ...m, y: droit(m.x, m.y) })).filter((m) => m.y > yTete + haut * 0.6)
  const marge = corps.filter((m) => m.x + m.w / 2 < gauche).map((m) => ({ y: m.y, h: heuresDe(m.t) })).filter((m) => m.h.length)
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
        if (dans.length) poser(c.jour, r.h[0], r.h[1], caseDe(dans))
      }
    })
  } else if (marge.length >= 3) {
    // une grille : l'heure se lit à la hauteur (une droite passe par toutes les heures de la marge)
    const n = marge.length, my = marge.reduce((s, m) => s + m.y, 0) / n, mt = marge.reduce((s, m) => s + m.h[0], 0) / n
    const k = marge.reduce((s, m) => s + (m.y - my) * (m.h[0] - mt), 0) / marge.reduce((s, m) => s + (m.y - my) ** 2, 0), heure = (y: number) => mt + (y - my) * k
    if (!(k > 0)) return []
    // le texte d'un cours commence juste sous le bord de sa case
    const cinq = (t: number) => Math.round(t / 5) * 5, debutDe = (m: Morceau) => { const t = heure(m.y - m.h * 0.75); const q = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((x) => Math.floor(t / 60) * 60 + x); return cinq(q.reduce((a, b) => (Math.abs(b - t) - (b % 30 === 0 ? 4 : b % 15 === 0 ? 2 : 0) < Math.abs(a - t) - (a % 30 === 0 ? 4 : a % 15 === 0 ? 2 : 0) ? b : a))) }
    // les cours commencent tous aux mêmes heures : la colonne la plus proche de la marge, la moins déformée, le dit aux autres
    const connus: number[] = [], accorder = (t: number, pris: number[]) => { const c = connus.filter((x) => Math.abs(x - t) <= 18 && !pris.includes(x)).sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0]; if (c === undefined) connus.push(t); return c ?? t }
    for (const c of colonnes) {
      const dans = corps.filter((m) => m.x + m.w / 2 >= gauche && colonne(m) === c).sort((a, b) => a.y - b.y), blocs: Morceau[][] = []
      for (const m of dans) {
        const b = blocs[blocs.length - 1], avant = b?.[b.length - 1]
        // une nouvelle case : après une salle ou un professeur, ou après un blanc
        const fini = b && b.some((x) => PROF.test(x.t) || SALLE.test(x.t)) && !PROF.test(m.t) && !SALLE.test(m.t)
        if (!b || fini || m.y - avant.y > haut * 2) blocs.push([m])
        else b.push(m)
      }
      const debuts: number[] = []
      for (const b of blocs) debuts.push(accorder(debutDe(b[0]), debuts))
      blocs.forEach((b, i) => {
        const debut = debuts[i], suivant = debuts[i + 1] ?? Infinity
        // la fin n'est pas écrite : une heure, ou jusqu'au cours d'après s'il est plus tôt (l'appli la fait vérifier)
        poser(c.jour, debut, Math.min(debut + 60, suivant), caseDe(b))
      })
    }
  }
  return cours.sort((a, b) => a.jour - b.jour || a.debut.localeCompare(b.debut)).slice(0, 80)
}
