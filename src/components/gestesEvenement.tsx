// Ce qu'on peut faire d'un rendez-vous sans ouvrir sa fiche (Elisa, 25 déc. : « une icône caméra s'il y a un lien », ses
// albums, comme les boutons du widget « Prochaines dates ») : rejoindre la visio, y aller, voir ses photos. Les mêmes petits
// boutons pour tous (Elisa, 25 déc. au soir : « harmoniser les boutons Itinéraire entre les événements ») : le mot est écrit,
// une flèche seule ne disait pas où elle menait. Le jour même, celui du prochain est en violet plein.
import { Images, Video } from 'lucide-react'
import type { ReactNode } from 'react'
import { routeEvenement } from '../lib/allerEvenement'
import { demanderAlbum } from '../lib/demandes'
import { subtreeIds } from '../lib/folders'
import { tap } from '../lib/haptic'
import { ouvrirAdresse, suivreRoute } from '../lib/plans'
import type { Endroit, FamEvent, Folder, FolderItem } from '../lib/types'
import { nomVisio, visioDe, visioDuLieu } from '../lib/visio'

/** La pancarte « y aller » (la même que dans le widget) : un losange, et la flèche en creux. */
const Pancarte = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
    <rect x="4.1" y="4.1" width="15.8" height="15.8" rx="3.4" transform="rotate(45 12 12)" fill="currentColor" />
    <path d="M9 15.4v-2.7a1.9 1.9 0 0 1 1.9-1.9h4.3M13 8.3l2.5 2.5-2.5 2.5" fill="none" stroke="var(--creux)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export type Geste = { cle: 'visio' | 'route'; mot: string; dit: string; icone: (size: number) => ReactNode; agir: () => void }
export type AlbumLie = { id: string; nom: string; n: number; photos: string[] }

/** La visio d'abord, comme dans le widget, puis l'itinéraire. */
export function gestesDe(ev: FamEvent, endroits: readonly Endroit[]): Geste[] {
  const visio = visioDe(ev), dansLieu = visioDuLieu(ev.lieu)
  const route = routeEvenement(dansLieu ? { ...ev, lieu: dansLieu.reste || null } : ev, endroits)
  return [
    ...(visio ? [{ cle: 'visio' as const, mot: 'Rejoindre', dit: `Rejoindre la réunion sur ${nomVisio(visio)}`, icone: (s: number) => <Video size={s} strokeWidth={2.2} fill="currentColor" className="shrink-0" aria-hidden="true" />, agir: () => ouvrirAdresse(visio) }] : []),
    ...(route ? [{ cle: 'route' as const, mot: 'Y aller', dit: `Itinéraire pour ${ev.title}`, icone: (s: number) => <Pancarte size={s + 2} />, agir: () => suivreRoute(route) }] : []),
  ]
}

/** L'album de cet événement, ses dernières photos d'abord. */
export function albumDe(ev: FamEvent, folders: Folder[], items: FolderItem[]): AlbumLie | null {
  const f = folders.find((x) => x.event_id === ev.id)
  if (!f) return null
  const dedans = subtreeIds(folders, f.id)
  const photos = items.filter((i) => i.kind === 'photo' && dedans.has(i.folder_id)).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const images = [f.cover_url, ...photos.map((i) => i.image_url)].filter((u): u is string => !!u)
  return { id: f.id, nom: f.name, n: photos.length, photos: [...new Set(images)].slice(0, 2) }
}

/** Deux photos l'une sur l'autre, qui s'ouvrent en éventail. */
function Eventail({ album, rang }: { album: AlbumLie; rang: number }) {
  return (
    <span className="eventail" style={{ '--i': rang } as React.CSSProperties} aria-hidden="true">
      {[...album.photos].reverse().map((u) => <img key={u} src={u} alt="" draggable={false} />)}
    </span>
  )
}

const dire = (a: AlbumLie) => `Voir l’album ${a.nom}${a.n ? `, ${a.n} photo${a.n > 1 ? 's' : ''}` : ''}`

/** Au bout de la seconde ligne d'un rendez-vous : le premier geste avec son mot, le second en rond, puis l'album. Un album
 *  encore vide attend dans la fiche : rien à voir ici (Elisa, 25 déc.). */
export function ActionsEvenement({ gestes, album, plein, rang, court = false }: { gestes: Geste[]; album: AlbumLie | null; /** le prochain rendez-vous, le jour même */ plein: boolean; rang: number; /** les jours d'avant : le signe seul, en rond */ court?: boolean }) {
  const photos = album?.n || album?.photos.length ? album : null
  if (!gestes.length && !photos) return null
  return (
    <span className="rdv-gestes">
      {gestes.map((g, k) => (
        <button key={g.cle} type="button" onClick={() => (tap(), g.agir())} aria-label={g.dit} className={`geste presse ${k || court ? 'geste-rond' : ''} ${plein && !k ? 'geste-plein' : ''}`}>
          {g.icone(court ? 17 : 15)}{!k && !court && <span>{g.mot}</span>}
        </button>
      ))}
      {photos && (
        <button type="button" onClick={() => (tap(), demanderAlbum(photos.id))} aria-label={dire(photos)} className={`geste geste-rond presse ${photos.photos.length ? 'geste-photos' : ''}`}>
          {photos.photos.length ? <Eventail album={photos} rang={rang} /> : <Images size={15} strokeWidth={2.3} aria-hidden="true" />}
        </button>
      )}
    </span>
  )
}
