// Ce qui se touche dans les notes d'un événement (Elisa, 17 déc. : « on peut pas aller facilement sur Maps ni sur tout
// le reste ») : un lien de carte, un site, un numéro, un e-mail. Un lien seul sur sa ligne quitte le texte (son adresse
// n'apprend rien à personne) et devient un bouton ; au milieu d'une phrase, il y reste, sous un nom court.
import { estLienCarte, lienDans, nomDuSite } from './lienImport'
import { liensMedia } from './lienMedia'
import { lienAppel, numeroValable } from './telephone'

export type LienNote = { genre: 'carte' | 'site' | 'tel' | 'mail'; url: string; /** « Google Maps », « fnac.com », « 06 12 34 56 78 » */ nom: string; /** une vidéo (TikTok, Instagram, YouTube) : « Voir la vidéo sur TikTok » */ video?: true }
export type Morceau = string | LienNote
export type NotesLues = {
  /** le texte, ses liens à leur place ; vide quand il n'y avait que des liens */
  morceaux: Morceau[]
  /** les liens seuls sur leur ligne : des boutons */
  seuls: LienNote[]
  /** le lien Google Maps ou Plans, où qu'il soit */
  carte: LienNote | null
  /** le texte d'un bloc, les liens par leur nom */
  texte: string
}

const hote = (url: string) => new URL(url).hostname.toLowerCase()
/** Un lien web, avec le nom qu'on lui donne. */
export function lienNomme(url: string): LienNote {
  if (estLienCarte(url)) return { genre: 'carte', url, nom: /apple/.test(hote(url)) ? 'Plans' : 'Google Maps' }
  const h = hote(url)
  return { genre: 'site', url, nom: nomDuSite(h), ...(VIDEO.test(h.replace(/^(www|m|vm)\./, '')) ? { video: true as const } : {}) }
}
const VIDEO = /(^|\.)(tiktok\.com|instagram\.com|youtube\.com|youtu\.be)$/i
/** « La vidéo : <lien> » (les sorties planifiées depuis la Wishlist avant le 21 déc.) : le lien seul, en bouton */
const ETIQUETTE_VIDEO = /^\s*(?:la\s+)?vid[ée]o\s*:?\s*/i

/** Le lien d'une envie, quand c'est la fiche du lieu dans Google Maps ou Plans. */
export const ficheDe = (lien: string | null | undefined): LienNote | undefined => (lien && estLienCarte(lien) ? lienNomme(lien) : undefined)

type Place = { debut: number; fin: number; lien: LienNote }
const NUMERO = /(?:\+\d{2,3}[\s.\-\u00a0]?(?:\(0\))?|0)[1-9](?:[\s.\-\u00a0]?\d{2}){4}/g
const MAIL = /[a-z\d][\w.+-]*@[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,24}/gi

function trouver(ligne: string): Place[] {
  const places: Place[] = liensMedia(ligne).map((m) => ({ debut: m.debut, fin: m.fin, lien: lienNomme(m.url) }))
  const libre = (d: number, f: number) => places.every((p) => f <= p.debut || d >= p.fin)
  for (const m of ligne.matchAll(MAIL)) if (libre(m.index!, m.index! + m[0].length)) places.push({ debut: m.index!, fin: m.index! + m[0].length, lien: { genre: 'mail', url: `mailto:${m[0]}`, nom: m[0] } })
  for (const m of ligne.matchAll(NUMERO)) {
    const d = m.index!
    const f = d + m[0].length
    // un morceau d'un nombre plus long (le numéro d'un billet) n'est pas un téléphone
    if (/[\d+]/.test(ligne[d - 1] ?? '') || /^[\s.\-]?\d/.test(ligne.slice(f)) || !numeroValable(m[0].replace('(0)', '')) || !libre(d, f)) continue
    places.push({ debut: d, fin: f, lien: { genre: 'tel', url: lienAppel(m[0].replace('(0)', '')), nom: m[0] } })
  }
  return places.sort((a, b) => a.debut - b.debut)
}

export function lireNotes(notes: string | null | undefined): NotesLues {
  const seuls: LienNote[] = []
  const lignes: Morceau[][] = []
  let carte: LienNote | null = null
  for (const ligne of (notes ?? '').trim().split(/\r?\n/)) {
    const places = trouver(ligne)
    carte ??= places.find((p) => p.lien.genre === 'carte')?.lien ?? null
    const morceaux: Morceau[] = []
    let i = 0
    for (const p of places) {
      if (p.debut > i) morceaux.push(ligne.slice(i, p.debut))
      morceaux.push(p.lien)
      i = p.fin
    }
    if (i < ligne.length) morceaux.push(ligne.slice(i))
    // rien d'autre que des liens sur cette ligne (une puce, deux-points ne comptent pas)
    const texteLigne = morceaux.filter((m): m is string => typeof m === 'string').join('')
    const sansEtiquette = places.length && places.every((p) => p.lien.video) ? texteLigne.replace(ETIQUETTE_VIDEO, '') : texteLigne
    if (places.length && !/[\p{L}\p{N}]/u.test(sansEtiquette)) {
      for (const { lien } of places) if (!seuls.some((s) => s.url === lien.url)) seuls.push(lien)
    } else if (ligne.trim() || (lignes.length && lignes[lignes.length - 1].length)) lignes.push(ligne.trim() ? morceaux : [])
  }
  while (lignes.length && !lignes[lignes.length - 1].length) lignes.pop()
  const morceaux = lignes.flatMap((l, k) => (k ? ['\n', ...l] : l))
  return { morceaux, seuls, carte, texte: morceaux.map((m) => (typeof m === 'string' ? m : m.nom)).join('') }
}

/** Un lien collé dans le champ du lieu (une visio, une carte) : le lien, et ce qui était écrit à côté. */
export function lienDuLieu(lieu: string | null | undefined): { lien: LienNote; reste: string } | null {
  const url = lieu ? lienDans(lieu) : null
  if (!lieu || !url) return null
  const reste = lieu.replace(/(?:https?:\/\/|www\.)[^\s<>"']+/i, ' ').replace(/\s+/g, ' ').replace(/^[\s,:·-]+|[\s,:·-]+$/g, '')
  return { lien: lienNomme(url), reste }
}
