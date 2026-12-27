// « Pendant ton absence » (Elisa, 25 déc. : « à chaque fois qu'on va sur l'application, il nous ouvre ce que vous avez reçu
// pendant votre absence […] si par exemple la personne n'a pas activé les notifs ») : ce qui est arrivé pour moi depuis ma
// dernière visite. Les calculs sont ici ; quand l'ouvrir, et la fenêtre : components/absence.tsx.
import { attentionsEnAttente } from './attentions'
import { MOT_DEFI, sorteDeDefi, sortePourTous } from './defisFil'
import { GAMES, jeuConnu } from './jeux'
import { aMoi, PANDA, PARTIES, partieVisible } from './parties'
import { photosDe, type Drawing, type FamilyState, type Moment, type ThoughtKind } from './types'

/** Jusqu'où j'ai vu, en millisecondes : les attentions (`a`, elles attendent qu'on les découvre) et tout le reste (`b`). */
export type Marques = { a: number; b: number }

export type Ou =
  | { k: 'attentions'; dessin?: string }
  | { k: 'publication'; id: string }
  | { k: 'defi' }
  | { k: 'album'; id: string }
  | { k: 'taches' }
  | { k: 'jeu'; id: string }

/** Une ligne du récap : « Mamie | t'a fait un câlin », ce que c'est dessous, et une image à droite. */
export type Recu = {
  id: string
  quand: number
  /** les proches, du plus récent au plus ancien */
  de: string[]
  dit: string
  detail?: string
  art?: string
  image?: string
  dessin?: Drawing
  /** combien d'images derrière celle qu'on montre */
  plus?: number
  ou: Ou
}

type Etat = Pick<FamilyState, 'me' | 'thoughts' | 'moments' | 'folders' | 'folderItems' | 'items' | 'games' | 'parties'>

const ms = (iso: string | null | undefined) => (iso ? Date.parse(iso) || 0 : 0)
const max = (dates: (string | null | undefined)[]) => dates.reduce((m, d) => Math.max(m, ms(d)), 0)

/** Tout ce que la maison contient à cet instant est vu. */
export function marquesDe(s: Etat, dessins: Drawing[]): Marques {
  return {
    a: max(attentionsEnAttente(s.thoughts, dessins, s.me.id).map((x) => x.item.created_at)),
    b: Math.max(max(s.moments.map((m) => m.created_at)), max(s.folderItems.map((i) => i.created_at)), max(s.items.map((i) => i.created_at)), max(s.games.map((g) => g.updated_at)), max(s.parties.map((p) => p.updated_at))),
  }
}

const GESTE: Record<ThoughtKind, { dit: string; un: string; des: string }> = {
  coeur: { dit: 'pense à toi', un: 'une pensée', des: 'pensées' },
  calin: { dit: 't’a fait un câlin', un: 'un câlin', des: 'câlins' },
  bisou: { dit: 't’a fait un bisou', un: 'un bisou', des: 'bisous' },
  courage: { dit: 't’encourage', un: 'un encouragement', des: 'encouragements' },
  mot: { dit: 't’a écrit un petit mot', un: 'un petit mot', des: 'petits mots' },
}
const QUOI = { photo: { un: 'une photo', des: 'photos' }, dessin: { un: 'un dessin', des: 'dessins' } }

/** « Un câlin, 2 petits mots et une photo » */
function enumerer(choses: { un: string; des: string }[]): string {
  const n = new Map<string, { n: number; des: string }>()
  for (const c of choses) n.set(c.un, { n: (n.get(c.un)?.n ?? 0) + 1, des: c.des })
  const mots = [...n].map(([un, x]) => (x.n > 1 ? `${x.n} ${x.des}` : un))
  const t = mots.length > 1 ? `${mots.slice(0, -1).join(', ')} et ${mots[mots.length - 1]}` : mots[0]
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const parGroupe = <T,>(liste: T[], cle: (x: T) => string): T[][] => {
  const g = new Map<string, T[]>()
  for (const x of liste) g.set(cle(x), [...(g.get(cle(x)) ?? []), x])
  return [...g.values()]
}
const recents = (l: Recu[]) => l.sort((x, y) => y.quand - x.quand)
const extrait = (t: string | null | undefined) => t?.replace(/\s+/g, ' ').trim() || undefined
const imageDe = (m: Moment) => photosDe(m)[0] ?? m.poster_url ?? undefined

/** Ce qu'un proche a mis dans le fil. */
function publie(m: Moment): string {
  const photos = photosDe(m).length || (m.image_path ? 1 + (m.photos?.length ?? 0) : 0)
  return m.poll_options?.length ? 'a lancé un sondage' : m.video_path ? 'a partagé une vidéo' : photos > 1 ? `a partagé ${photos} photos` : photos ? 'a partagé une photo' : m.audio_path ? 'a laissé un vocal' : m.sticker ? 'a envoyé un sticker' : 'a écrit à la famille'
}
const maChose = (m: Moment) => (sorteDeDefi(m.challenge) ? 'ton défi' : m.poll_options?.length ? 'ton sondage' : m.video_path ? 'ta vidéo' : photosDe(m).length > 1 ? 'tes photos' : m.image_path ? 'ta photo' : 'ta publication')

/** Tout ce que j'ai reçu, le plus personnel d'abord : les attentions qui attendent, ce qui m'est adressé, puis les nouvelles de
 *  la maison. `dessins` : ceux que je n'ai pas encore vus. */
export function recus(s: Etat, dessins: Drawing[], { b }: Marques): Recu[] {
  const moi = s.me.id
  const neuf = (iso: string) => ms(iso) > b
  const dernier = (l: { created_at: string }[]) => max(l.map((x) => x.created_at))

  // les attentions : une ligne par proche
  const attentions = parGroupe(attentionsEnAttente(s.thoughts, dessins, moi).reverse(), (x) => x.item.from_member).map((l): Recu => {
    const x = l[0]
    const photo = l.find((y) => y.kind === 'dessin')
    const base = { id: `a:${x.item.from_member}`, quand: max(l.map((y) => y.item.created_at)), de: [x.item.from_member], ou: { k: 'attentions' as const } }
    if (l.length > 1)
      return { ...base, dit: 'pense à toi', detail: enumerer(l.map((y) => (y.kind === 'geste' ? GESTE[y.item.kind] : QUOI[y.item.photo_path || y.item.photo_url ? 'photo' : 'dessin']))), ...(photo?.kind === 'dessin' ? { dessin: photo.item } : { art: x.kind === 'geste' ? `geste-${x.item.kind}` : undefined }) }
    if (x.kind === 'geste') return { ...base, dit: GESTE[x.item.kind].dit, art: `geste-${x.item.kind}` }
    const quoi = QUOI[x.item.photo_path || x.item.photo_url ? 'photo' : 'dessin'].un
    return { ...base, dit: x.item.to_member ? `t’a envoyé ${quoi}` : `a envoyé ${quoi} à la famille`, dessin: x.item, ou: { k: 'attentions', dessin: x.item.id } }
  })

  // ce qui m'est adressé : une réponse à ce que j'ai publié, une tâche, une partie où c'est mon tour
  const moments = s.moments.filter((m) => !m.deleted_at)
  const parId = new Map(moments.map((m) => [m.id, m]))
  const reponses = moments.filter((m) => m.reply_to && m.member_id !== moi && neuf(m.created_at) && (parId.get(m.reply_to)?.member_id === moi || (m.vise && parId.get(m.vise)?.member_id === moi)))
  const pourMoi: Recu[] = parGroupe(reponses, (m) => m.reply_to!).flatMap((l): Recu[] => {
    const post = parId.get(l[0].reply_to!)
    if (!post) return []
    const tri = [...l].sort((x, y) => ms(y.created_at) - ms(x.created_at))
    const de = [...new Set(tri.map((m) => m.member_id))]
    return [{
      id: `r:${post.id}`, quand: ms(tri[0].created_at), de, image: imageDe(post), ou: { k: 'publication', id: post.id },
      dit: `${de.length > 1 ? 'ont' : 'a'} ${post.member_id === moi ? `commenté ${maChose(post)}` : 'répondu à ton commentaire'}`,
      detail: tri.length > 1 ? `${tri.length} commentaires` : tri[0].body ? `« ${extrait(tri[0].body)} »` : undefined,
    }]
  })
  for (const l of parGroupe(s.items.filter((i) => i.kind === 'tache' && !i.done && i.created_by && i.created_by !== moi && (i.assigned_to === moi || i.aussi_a?.includes(moi)) && neuf(i.created_at)), (i) => i.created_by!))
    pourMoi.push({ id: `t:${l[0].created_by}`, quand: dernier(l), de: [l[0].created_by!], dit: l.length > 1 ? `t’a confié ${l.length} tâches` : 't’a confié une tâche', detail: l.map((i) => i.title).join(', '), art: 'picto-missions', ou: { k: 'taches' } })
  const partie = (p: { id: string; created_at: string; updated_at: string }, joueurs: string[], jeu: { name: string; art: string }) => {
    const autres = joueurs.filter((j) => j !== moi)
    if (!neuf(p.updated_at) || !autres.length || autres.includes(PANDA)) return
    const defie = neuf(p.created_at) && joueurs[0] !== moi
    pourMoi.push({ id: `j:${p.id}`, quand: ms(p.updated_at), de: [defie ? joueurs[0] : autres[0]], dit: defie ? 'te lance un défi' : 'a joué, à toi !', detail: jeu.name, art: jeu.art, ou: { k: 'jeu', id: p.id } })
  }
  for (const g of s.games) if (jeuConnu(g) && g.status === 'en_cours' && g.turn === moi) partie(g, [g.p1, g.p2], GAMES[g.kind])
  for (const p of s.parties) if (partieVisible(p) && aMoi(p, moi)) partie(p, p.players, PARTIES[p.kind])

  // la maison (ce qu'on m'envoie avec toute la famille est déjà dans les attentions) : les défis relevés, les publications, les photos ajoutées aux albums
  const maison: Recu[] = parGroupe(moments.filter((m) => !m.reply_to && !sortePourTous(m.challenge) && m.member_id !== moi && neuf(m.created_at)).reverse(), (m) => `${m.member_id}:${m.challenge ? sorteDeDefi(m.challenge) : 'fil'}`).map((liste) => {
    const l = [...liste].sort((x, y) => ms(y.created_at) - ms(x.created_at))
    const m = l[0], defi = sorteDeDefi(m.challenge)
    const images = l.flatMap((x) => (imageDe(x) ? [imageDe(x)!] : []))
    const commun = { id: `p:${m.id}`, quand: ms(m.created_at), de: [m.member_id], image: images[0], ...(images.length > 1 ? { plus: images.length - 1 } : {}), ou: (m.hors_fil ? { k: 'defi' } : { k: 'publication', id: m.id }) as Ou }
    if (defi) return { ...commun, dit: defi === 'photo' ? 'a relevé le défi du jour' : defi === 'question' ? 'a répondu à la question du jour' : 'a fait le mot mystère', detail: m.challenge === MOT_DEFI ? undefined : extrait(m.challenge), ...(images.length ? {} : { art: defi === 'photo' ? 'picto-photo' : defi === 'question' ? 'picto-bulle' : 'picto-bravo' }) }
    return { ...commun, dit: l.length > 1 ? `a partagé ${l.length} publications` : publie(m), detail: l.length > 1 ? undefined : extrait(m.body), ...(images.length ? {} : { art: 'picto-message' }) }
  })
  for (const l of parGroupe(s.folderItems.filter((i) => i.author_id && i.author_id !== moi && !i.source_moment_id && !i.deleted_at && neuf(i.created_at)), (i) => `${i.author_id}:${i.folder_id}`)) {
    const album = s.folders.find((f) => f.id === l[0].folder_id && !f.deleted_at)
    if (!album) continue
    const photos = l.every((i) => i.kind === 'photo'), images = l.flatMap((i) => (i.image_url ? [i.image_url] : []))
    maison.push({ id: `f:${l[0].author_id}:${album.id}`, quand: dernier(l), de: [l[0].author_id!], dit: `a ajouté ${photos ? (l.length > 1 ? `${l.length} photos` : 'une photo') : l.length > 1 ? `${l.length} souvenirs` : 'un souvenir'}`, detail: `Album « ${album.name} »`, image: images[0], ...(images.length > 1 ? { plus: images.length - 1 } : images.length ? {} : { art: 'picto-photo' }), ou: { k: 'album', id: album.id } })
  }
  return [...recents(attentions), ...recents(pourMoi), ...recents(maison)]
}

/** Y a-t-il quelque chose de plus récent que ma dernière visite ? Une attention remise à plus tard n'ouvre pas le récap à
 *  chaque fois ; elle y revient avec la prochaine nouvelle. */
export const duNouveau = (lignes: Recu[], m: Marques) => lignes.some((l) => l.quand > (l.ou.k === 'attentions' ? m.a : m.b))
