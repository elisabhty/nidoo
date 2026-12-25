// L'image d'une de nos adresses, devinée à son nom : « École » a son cartable, « Bureau de Papa » sa mallette,
// « Chez Mamie » un cœur. Personne n'a d'icône à choisir : on écrit le nom, l'image suit.
import { Baby, Backpack, Briefcase, Heart, House, MapPin, Music, ShoppingBasket, Stethoscope, TrainFront, Trees, Volleyball, Video, type LucideIcon } from 'lucide-react'
import { endroitNomme, genreEndroit, nomDuLieu, type GenreEndroit } from '../lib/endroits'
import { lieuCourt, lieuDansListe, lieuSousTitre } from '../lib/lieuEvenement'
import { routeEvenement } from '../lib/allerEvenement'
import { lienDuLieu } from '../lib/liensNotes'
import { ouvrirAdresse, suivreRoute } from '../lib/plans'
import { nomVisio, visioMontree } from '../lib/visio'
import { tap } from '../lib/haptic'
import type { Endroit, FamEvent } from '../lib/types'
import { Pancarte } from './gestesEvenement'

const IMAGES: Record<GenreEndroit, { Icone: LucideIcon; fond: string; trait: string }> = {
  maison: { Icone: House, fond: 'bg-teinte-doux', trait: 'text-teinte-fonce' },
  ecole: { Icone: Backpack, fond: 'bg-[#E3F1FD]', trait: 'text-[#2F7FD0]' },
  creche: { Icone: Baby, fond: 'bg-[#FDE8F1]', trait: 'text-[#D4578C]' },
  travail: { Icone: Briefcase, fond: 'bg-[#E9EAF4]', trait: 'text-[#565B8C]' },
  sport: { Icone: Volleyball, fond: 'bg-peche-doux', trait: 'text-peche-fonce' },
  musique: { Icone: Music, fond: 'bg-teinte-doux', trait: 'text-teinte-fonce' },
  sante: { Icone: Stethoscope, fond: 'bg-[#E2F6F3]', trait: 'text-[#1F9485]' },
  courses: { Icone: ShoppingBasket, fond: 'bg-[#FFF3D6]', trait: 'text-[#B5810F]' },
  transport: { Icone: TrainFront, fond: 'bg-[#E9EAF4]', trait: 'text-[#565B8C]' },
  nature: { Icone: Trees, fond: 'bg-[#E4F5E4]', trait: 'text-[#3C9645]' },
  famille: { Icone: Heart, fond: 'bg-[#FDE8F1]', trait: 'text-[#D4578C]' },
  autre: { Icone: MapPin, fond: 'bg-[#E3F1FD]', trait: 'text-[#2F7FD0]' },
}

/** L'icône seule, à glisser dans une ligne de texte (elle prend la couleur de son genre, sauf `sobre`). */
export function IconeEndroit({ nom, size = 14, sobre = false, className = '' }: { nom: string; size?: number; sobre?: boolean; className?: string }) {
  const { Icone, trait } = IMAGES[genreEndroit(nom)]
  return <Icone size={size} strokeWidth={2.4} className={`shrink-0 ${sobre ? '' : trait} ${className}`} aria-hidden="true" />
}

/** La tuile d'une adresse : l'icône sur son fond doux, aux coins arrondis (Elisa, 2 déc., d'après l'interface qu'elle
 *  a envoyée) — plus un rond : les ronds sont les personnes, et sur la page « Où sont mes proches ? » un lieu ne se
 *  confond plus avec un proche. `vivante` : elle saute quand l'image change (on tape le nom). */
export function PastilleEndroit({ nom, size = 44, vivante = false }: { nom: string; size?: number; vivante?: boolean }) {
  const genre = genreEndroit(nom)
  const { Icone, fond, trait } = IMAGES[genre]
  return (
    <span key={vivante ? genre : undefined} className={`flex shrink-0 items-center justify-center ${vivante ? 'anim-pop' : ''} ${fond} ${trait}`} style={{ width: size, height: size, borderRadius: Math.round(size * 0.32) }} aria-hidden="true">
      <Icone size={Math.round(size * 0.48)} strokeWidth={2.3} />
    </span>
  )
}

/** Le lieu d'un événement dans une liste : une de nos adresses par son nom (« École »), sinon le texte. Quand on sait où c'est, il se
 *  touche et on y va (Elisa, 17 déc. : « on peut pas aller facilement sur Maps »). Les mots en gris, et en violet seulement l'icône
 *  qui agit, celle de l'accueil (Elisa, 25 déc. : « ici peut-être les couleurs ça fait trop ? »). En visio, elle passe avant
 *  l'adresse. La ligne autour ouvre la fiche : le lieu est posé à côté de son bouton, jamais dedans. */
export function LieuSobre({ ev, endroits }: { ev: Pick<FamEvent, 'title' | 'lieu' | 'description' | 'visio'>; endroits: readonly Endroit[] }) {
  const visio = visioMontree(ev)
  if (visio) return (
    <button type="button" onClick={() => (tap(), ouvrirAdresse(visio))} aria-label={`Rejoindre la réunion sur ${nomVisio(visio)}`} className="presse doigt agir-sobre"><Video size={17} strokeWidth={2.2} fill="currentColor" aria-hidden="true" /><span>En visio</span></button>
  )
  if (!ev.lieu) return null
  const route = routeEvenement(ev, endroits), colle = lienDuLieu(ev.lieu), e = endroitNomme(nomDuLieu(ev.lieu), endroits)
  const texte = e ? e.nom : colle ? colle.reste || colle.lien.nom : lieuDansListe(lieuSousTitre(ev.lieu, ev.title)) || (route ? 'Y aller' : lieuCourt(ev.lieu))
  if (!route) return <span className="agir-sobre" data-lu="">{e ? <IconeEndroit nom={e.nom} size={17} sobre /> : <MapPin size={17} strokeWidth={2.2} aria-hidden="true" />}<span>{texte}</span></span>
  return (
    <button type="button" onClick={() => (tap(), suivreRoute(route))} aria-label={'lien' in route ? `Ouvrir ${route.lien.nom}` : `Itinéraire vers ${e?.nom ?? lieuCourt(ev.lieu)}`} className="presse doigt agir-sobre"><Pancarte size={23} /><span>{texte}</span></button>
  )
}
