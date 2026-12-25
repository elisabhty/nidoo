// Ce qu'on peut faire d'un rendez-vous sans ouvrir sa fiche (Elisa, 25 déc. : « une icône caméra s'il y a un lien », ses
// albums, comme les boutons du widget « Prochaines dates ») : rejoindre la visio, y aller, voir ses photos. Le jour même,
// le bouton est en violet plein ; avant, il est là, en clair.
import { ChevronRight, Images, Video } from 'lucide-react'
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

export type Geste = { cle: 'visio' | 'route'; mot: string; jourJ: string; dit: string; icone: (size: number) => ReactNode; agir: () => void }
export type AlbumLie = { id: string; nom: string; n: number; photos: string[] }

/** La visio d'abord, comme dans le widget, puis l'itinéraire. */
export function gestesDe(ev: FamEvent, endroits: readonly Endroit[]): Geste[] {
  const visio = visioDe(ev), dansLieu = visioDuLieu(ev.lieu)
  const route = routeEvenement(dansLieu ? { ...ev, lieu: dansLieu.reste || null } : ev, endroits)
  return [
    ...(visio ? [{ cle: 'visio' as const, mot: nomVisio(visio), jourJ: 'Rejoindre', dit: `Rejoindre la réunion sur ${nomVisio(visio)}`, icone: (s: number) => <Video size={s} strokeWidth={2.2} fill="currentColor" className="shrink-0" aria-hidden="true" />, agir: () => ouvrirAdresse(visio) }] : []),
    ...(route ? [{ cle: 'route' as const, mot: 'Itinéraire', jourJ: 'Y aller', dit: `Itinéraire pour ${ev.title}`, icone: (s: number) => <Pancarte size={s + 2} />, agir: () => suivreRoute(route) }] : []),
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

/** Deux photos l'une sur l'autre, qui s'ouvrent en éventail ; sans photo, l'icône des albums. */
function Eventail({ album, rang }: { album: AlbumLie; rang: number }) {
  if (!album.photos.length) return <Images size={16} strokeWidth={2.3} className="shrink-0" aria-hidden="true" />
  return (
    <span className="eventail" style={{ '--i': rang } as React.CSSProperties} aria-hidden="true">
      {[...album.photos].reverse().map((u) => <img key={u} src={u} alt="" draggable={false} />)}
    </span>
  )
}

const dire = (a: AlbumLie) => `Voir l’album ${a.nom}${a.n ? `, ${a.n} photo${a.n > 1 ? 's' : ''}` : ''}`
const voir = (a: AlbumLie) => { tap(); demanderAlbum(a.id) }

/** Sous le prochain rendez-vous : ses boutons, écrits. */
export function BoutonsEvenement({ gestes, album, jourJ, presse }: { gestes: Geste[]; album: AlbumLie | null; /** c'est aujourd'hui, et ce n'est pas passé */ jourJ: boolean; /** dans moins d'une heure, ou en cours */ presse: boolean }) {
  if (!gestes.length && !album) return null
  const [premier, ...autres] = gestes
  return (
    <div className="flex items-center gap-2 px-3 pb-3">
      {premier && (
        <button type="button" onClick={() => (tap(), premier.agir())} aria-label={premier.dit} data-presse={(jourJ && presse) || undefined} className={`geste-pilule presse min-w-0 flex-1 ${jourJ ? 'geste-plein' : ''}`}>
          {premier.icone(17)} <span className="truncate">{jourJ ? premier.jourJ : premier.mot}</span>
        </button>
      )}
      {autres.map((g) => <button key={g.cle} type="button" onClick={() => (tap(), g.agir())} aria-label={g.dit} className="geste-pilule geste-seul presse">{g.icone(17)}</button>)}
      {album && (
        <button type="button" onClick={() => voir(album)} aria-label={dire(album)} className={`geste-pilule presse ${premier ? 'shrink-0' : 'min-w-0 flex-1'}`}>
          <Eventail album={album} rang={0} /> <span className="truncate">{album.n ? `${album.n} photo${album.n > 1 ? 's' : ''}` : 'Album'}</span>
        </button>
      )}
    </div>
  )
}

/** Au bout des lignes suivantes : les mêmes, en ronds. Rien à faire : la flèche qui mène à la fiche, à la même place. */
export function RondsEvenement({ gestes, album, jourJ, rang }: { gestes: Geste[]; album: AlbumLie | null; jourJ: boolean; rang: number }) {
  const g = gestes[0]
  if (!g && !album) return <span className="grid w-[34px] shrink-0 place-items-center text-brume" aria-hidden="true"><ChevronRight size={17} /></span>
  return (
    <>
      {g && <button type="button" onClick={() => (tap(), g.agir())} aria-label={g.dit} className={`geste-rond presse ${jourJ ? 'geste-plein' : ''}`}>{g.icone(16)}</button>}
      {album && <button type="button" onClick={() => voir(album)} aria-label={dire(album)} className={`geste-rond presse ${album.photos.length ? 'geste-photos' : ''}`}><Eventail album={album} rang={rang} /></button>}
    </>
  )
}
