// « La semaine de la famille » (réunion UX du 29 novembre) : le dimanche, ce que la maison a vécu en 7 jours — les photos,
// les petits mots, les câlins, qui a donné des nouvelles. (Les autres pages de la carte : bilanSemaine.ts.)
// Rien d'inventé : seulement ce qui est vraiment arrivé (ce module reste sans dépendance, pour ses tests).

type M = { hors_fil?: boolean | null; challenge?: string | null; id: string; member_id: string; created_at: string; image_path?: string | null; image_url?: string | null; photos?: string[] | null; photo_urls?: (string | null)[]; video_path?: string | null; body?: string | null; reply_to?: string | null; audio_path?: string | null; poll_options?: string[] | null }
type I = { author_id: string | null; created_at: string; kind: string; source_moment_id?: string | null; image_url?: string | null }
type T = { from_member: string; created_at: string }
type D = { from_member: string; created_at: string }

export type Semaine = {
  photos: number
  nouvelles: number
  calins: number
  dessins: number
  /** les proches qui ont donné signe de vie, du plus actif au moins actif */
  actifs: string[]
  /** quelques photos de la semaine (les plus récentes) */
  images: string[]
  total: number
}

/** « Notre semaine », sur l'accueil : tout le dimanche, jusqu'à 23 h 59, même quand on l'a déjà regardée (Elisa, 27 déc. : fermée
 *  à 18 h 04, on ne la retrouvait plus). Le lundi, jusqu'à midi, seulement pour qui ne l'a pas encore vue. */
export function semaineALAccueil(vue: boolean, now = new Date()): boolean {
  return now.getDay() === 0 || (now.getDay() === 1 && now.getHours() < 12 && !vue)
}

/** La clé de la semaine qu'on regarde (le lundi qui l'ouvre), pour ne la montrer qu'une fois. */
export function cleSemaine(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  // le lundi matin regarde encore la semaine d'avant
  const recul = now.getDay() === 0 ? 6 : now.getDay() === 1 ? 7 : now.getDay() - 1
  d.setDate(d.getDate() - recul)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function laSemaine(s: { moments: M[]; folderItems: I[]; thoughts: T[]; drawings: D[] }, now = new Date()): Semaine {
  const depuis = now.getTime() - 7 * 86400000
  const dedans = (iso: string) => {
    const t = new Date(iso).getTime()
    return Number.isFinite(t) && t >= depuis && t <= now.getTime()
  }
  const qui = new Map<string, number>()
  const compte = (id: string | null | undefined) => id && qui.set(id, (qui.get(id) ?? 0) + 1)
  const publications = s.moments.filter((m) => !m.reply_to && (!m.hors_fil || !!m.challenge) && !/ pour toute la famille$/.test(m.challenge ?? '') && dedans(m.created_at)) // (l'attention est comptée plus bas)
  const avecImage = publications.filter((m) => m.image_path || m.image_url || m.video_path)
  const albums = s.folderItems.filter((i) => !i.source_moment_id && (i.kind === 'photo' || i.kind === 'video') && dedans(i.created_at))
  const calins = s.thoughts.filter((t) => dedans(t.created_at))
  const dessins = s.drawings.filter((d) => dedans(d.created_at))
  publications.forEach((m) => compte(m.member_id))
  albums.forEach((i) => compte(i.author_id))
  calins.forEach((t) => compte(t.from_member))
  dessins.forEach((d) => compte(d.from_member))
  const images = [
    ...avecImage.flatMap((m) => [m.image_url, ...(m.photo_urls ?? [])].filter((u): u is string => !!u).map((u) => ({ u, t: m.created_at }))),
    ...albums.filter((i) => i.image_url).map((i) => ({ u: i.image_url!, t: i.created_at })),
  ]
    .sort((a, b) => b.t.localeCompare(a.t))
    .map((x) => x.u)
  const photos = avecImage.reduce((n, m) => n + 1 + (m.photos?.length ?? 0), 0) + albums.length
  const nouvelles = publications.length - avecImage.length
  return {
    photos,
    nouvelles,
    calins: calins.length,
    dessins: dessins.length,
    actifs: [...qui.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id),
    images: [...new Set(images)].slice(0, 4),
    total: photos + nouvelles + calins.length + dessins.length,
  }
}

/** « 12 photos · 8 câlins · 3 nouvelles » (seulement ce qui a eu lieu). */
export function resumeSemaine(s: Semaine): string {
  const p = (n: number, un: string, des: string) => (n ? `${n} ${n > 1 ? des : un}` : '')
  return [p(s.photos, 'photo', 'photos'), p(s.calins, 'câlin', 'câlins'), p(s.nouvelles, 'nouvelle', 'nouvelles'), p(s.dessins, 'dessin', 'dessins')].filter(Boolean).join(' · ')
}
