import { aussiMaison } from './fuseau'
import { timeLabel } from './util'
import { elideDe } from './elision'
import { endroitNomme, nomDuLieu } from './endroits'
import { lieuDansListe, lieuSousTitre } from './lieuEvenement'
import type { Endroit, FamEvent, FamilyState, Member, Moment } from './types'
import { visioDuLieu } from './visio'

/** Ce que la maison raconte à partir des événements réellement enregistrés par la famille. */
export type HomeStory = {
  id: string
  kind: 'evenement' | 'photo' | 'message' | 'invitation'
  /** la petite ligne du haut : quand, et qui (« Aujourd’hui · 18:00 », « Léa · il y a 5 min ») */
  label: string
  title: string
  detail: string
  /** un événement : le détail dit vraiment quelque chose (son lieu, qui sera là), pas une phrase pour remplir */
  precis?: boolean
  target: 'fil' | 'organiser' | 'famille'
  publicationId?: string
  event?: FamEvent
  /** la date de l'événement (pour la petite pastille calendrier) */
  at?: Date
  /** qui en parle (pour son portrait) */
  member?: Member
  /** la photo elle-même */
  image?: string | null
  /** un vocal (pour l'icône) */
  vocal?: boolean
}

/** `endroits` : nos adresses, pour lire « École » au lieu de l'adresse complète (Elisa, 26 novembre). */
type Sources = Pick<FamilyState, 'members' | 'moments'> & { endroits?: readonly Endroit[] }
type NextEvent = { e: FamEvent; at: Date } | null

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
const dayDifference = (a: Date, b: Date) => Math.round((dayStart(a) - dayStart(b)) / 86400000)
const recent = (date: string, now: Date, days: number) => {
  const age = now.getTime() - new Date(date).getTime()
  return Number.isFinite(age) && age >= 0 && age <= days * 86400000
}
const extrait = (t: string, n = 70) => {
  const s = t.replace(/\s+/g, ' ').trim()
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s
}
/** « à l’instant », « il y a 5 min », « hier »… (comme ago() dans util.ts ; ce module reste sans dépendance pour ses tests) */
const ago = (iso: string, now: Date) => {
  const s = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'à l’instant'
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`
  const d = dayDifference(now, new Date(iso))
  return d === 1 ? 'hier' : `il y a ${d} j`
}
const duree = (s?: number | null) => (s ? `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}` : '')

export function homeStories(state: Sources, meId: string, next: NextEvent, now = new Date()): HomeStory[] {
  const result: HomeStory[] = []
  const byId = new Map(state.members.map((m) => [m.id, m]))
  const hasOthers = state.members.some((m) => m.id !== meId)
  const qui = (m: Moment) => (m.member_id === meId ? 'Toi' : byId.get(m.member_id)?.display_name ?? 'Un proche')

  if (next) {
    const delta = dayDifference(next.at, now)
    if (delta <= 14) {
      const quand = delta < 0 ? 'En ce moment' : delta === 0 ? 'Aujourd’hui' : delta === 1 ? 'Demain' : next.at.toLocaleDateString('fr-FR', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase())
      const heure = next.e.all_day ? '' : timeLabel(next.at) + aussiMaison(next.at, next.e.fuseau)
      // qui sera là, vu de moi : jamais mon propre prénom (« Avec Maëlle, Manman et 1 autre », lu par Maëlle), ni celui que
      // le titre dit déjà (« Anniversaire de Tata Bénédicte · Avec Tata Bénédicte ») ; les 20 familles, 22 déc.
      const invites = next.e.members ?? []
      const avec = invites.filter((id) => id !== meId).map((id) => byId.get(id)?.display_name).filter((n): n is string => !!n && !next.e.title.includes(n))
      const pourMoi = invites.length === 1 && invites[0] === meId
      // un lieu qui porte le nom de l'événement (« Suis-je ») : sa ville, plutôt que deux fois le même nom (Elisa, 25 déc.)
      // (un lien de visio collé dans le lieu n'est pas un lieu : « https://mee… » ; Elisa, 25 déc.)
      const lieu = visioDuLieu(next.e.lieu)?.reste ?? next.e.lieu
      const ou = lieu ? endroitNomme(nomDuLieu(lieu), state.endroits ?? [])?.nom ?? lieuDansListe(lieuSousTitre(lieu, next.e.title)) : ''
      result.push({
        id: 'event:' + next.e.id,
        kind: 'evenement',
        label: [quand, heure].filter(Boolean).join(' · '),
        title: next.e.title,
        detail:
          ou ||
          (avec.length ? `Avec ${avec.length > 3 ? `${avec.slice(0, 2).join(', ')} et ${avec.length - 2} autres` : [avec.slice(0, -1).join(', '), avec[avec.length - 1]].filter(Boolean).join(' et ')}` : pourMoi && hasOthers ? 'Pour toi' : '') ||
          (next.e.kind === 'anniversaire' ? 'Pense à lui faire une surprise' : next.e.all_day ? 'Toute la journée, toute la maison' : 'Toute la maison'),
        precis: !!ou || !!avec.length || (pourMoi && hasOthers),
        target: 'organiser',
        event: next.e,
        at: next.at,
      })
    }
  }

  // Ce que les proches ont posté dans le fil cette semaine ; ses propres messages seulement s'il n'y a rien d'autre.
  const semaine = state.moments.filter((m) => !m.reply_to && !m.hors_fil && recent(m.created_at, now, 7)).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const dAbord = (l: Moment[]) => [...l.filter((m) => m.member_id !== meId), ...l.filter((m) => m.member_id === meId)]
  // une photo, ou une vidéo (son affiche) : ce qu'on a envie de voir en premier
  const visuel = (m: Moment) => !!m.image_path || !!m.image_url || !!m.video_path
  const photo = dAbord(semaine.filter(visuel))[0]
  if (photo) {
    const moi = photo.member_id === meId
    const video = !photo.image_path && !photo.image_url
    const autres = semaine.filter((m) => visuel(m) && m.id !== photo.id).length
    result.push({
      id: 'photo:' + photo.id,
      kind: 'photo',
      label: `${qui(photo)} · ${ago(photo.created_at, now)}`,
      title: photo.body?.trim() ? `« ${extrait(photo.body, 50)} »` : moi ? (video ? 'Ta vidéo est dans le fil' : 'Ta photo est dans le fil') : video ? `Une vidéo ${elideDe(qui(photo))}` : `Une photo ${elideDe(qui(photo))}`,
      detail: autres ? `Et ${autres} autre${autres > 1 ? 's' : ''} photo${autres > 1 ? 's' : ''} ou vidéo${autres > 1 ? 's' : ''} cette semaine` : moi ? 'Toute la famille peut la voir' : video ? 'Touche pour la regarder' : 'Touche pour la voir en grand',
      target: 'fil',
      publicationId: photo.id,
      member: byId.get(photo.member_id),
      image: photo.image_url ?? photo.poster_url ?? null,
    })
  }

  const message = dAbord(semaine.filter((m) => m.id !== photo?.id && !visuel(m) && (!!m.body?.trim() || !!m.audio_path)))[0]
  if (message) {
    const moi = message.member_id === meId
    const autres = semaine.filter((m) => m.member_id !== meId && m.id !== message.id && m.id !== photo?.id).length
    result.push({
      id: 'message:' + message.id,
      kind: 'message',
      label: `${qui(message)} · ${ago(message.created_at, now)}`,
      title: message.audio_path ? `Un message vocal${message.duree ? ` de ${duree(message.duree)}` : ''}` : `« ${extrait(message.body ?? '')} »`,
      detail: moi ? 'Ton dernier message dans le fil' : autres ? `Et ${autres} autre${autres > 1 ? 's' : ''} message${autres > 1 ? 's' : ''} à lire` : `Réponds à ${qui(message)} dans le fil`,
      target: 'fil',
      publicationId: message.id,
      member: byId.get(message.member_id),
      vocal: !!message.audio_path,
    })
  }

  // les humeurs du jour ne sont plus une nouvelle ici : chaque proche a la sienne sous son prénom, juste en dessous
  // (et sur la maison), elles n'étaient que redites (Elisa, 26 novembre : « améliore les redondances »)
  const humeurs = state.members.some((m) => m.id !== meId && !!m.mood && !!m.mood_at && dayDifference(new Date(m.mood_at), now) === 0)

  // rien de neuf : un mot pour en donner (pas quand un proche a déjà donné son humeur aujourd'hui : ce n'est pas
  // « rien de neuf »). Seul dans la maison, rien du tout : l'accueil invite déjà ses proches juste en dessous
  // (Elisa, 26 novembre : « répétition »)
  if (!result.length && hasOthers && !humeurs) {
    result.push({
      id: 'invitation',
      kind: 'invitation',
      label: 'Rien de neuf cette semaine',
      title: 'Donne des nouvelles à la famille',
      detail: 'Une photo ou un petit mot dans le fil',
      target: 'fil',
    })
  }
  return result.slice(0, 3)
}
