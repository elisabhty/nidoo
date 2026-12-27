import { MochiVide } from './mochiVide'
import { CalendarDays, Check, ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { titreCalendrier } from '../lib/calendrier'
import { lierAlbum } from '../lib/gererAlbum'
import { success, tap } from '../lib/haptic'
import { dateDeLEvenement, evenementsPourAlbum } from '../lib/liensEvenements'
import { useHome } from '../lib/store'
import type { FamEvent, Folder } from '../lib/types'
import { EventDetailSheet, EventIcon } from './sheets'
import { ProgressiveList } from './listNavigation'
import { SearchField, Sheet, useVientDeChanger } from './ui'

/** L'événement d'un album ou d'une wishlist : sa pastille, qui ouvre sa fiche par-dessus. */
export function PastilleEvenement({ ev, titre = true, delai = '', className = '' }: { ev: FamEvent; /** faux : sa date seule (son nom est déjà écrit) */ titre?: boolean; /** « dans 4 jours », après la date */ delai?: string; className?: string }) {
  const [ouvert, setOuvert] = useState(false)
  const quand = dateDeLEvenement(ev)
  // à côté de son nom, la date sans le jour de la semaine (« 23 déc. ») : c'est le nom qu'on veut lire en entier
  const quandCourt = quand.replace(/^\p{Lu}\p{Ll}+ (?=\d)/u, '')
  return (
    <>
      <button type="button" onClick={() => (tap(), setOuvert(true))} aria-label={`${titreCalendrier(ev)}, ${quand}${delai ? `, ${delai}` : ''}. Voir l’événement`} className={`presse cible flex min-h-9 max-w-full items-center gap-2 rounded-full bg-carte py-1 pl-2 pr-2.5 text-left text-note shadow-carte ${className}`}>
        {/* un autre événement : son contenu passe en fondu, sur la même ligne (Elisa, 19 déc. : rien ne saute) */}
        <span key={ev.id} className="anim-fondu flex min-w-0 items-center gap-2">
          <EventIcon event={ev} size={20} className="shrink-0" />
          {/* toujours sur une ligne : un nom long se raccourcit, la date reste entière */}
          <span className="flex min-w-0 items-baseline whitespace-nowrap">
            {titre && <span className="min-w-0 truncate font-semibold">{titreCalendrier(ev)}</span>}
            {/* son nom et son délai, ou sa date et son délai : les trois ne tiennent pas sur une ligne */}
            {titre ? <span className="shrink-0 whitespace-pre text-brume"> · {delai || quandCourt}</span> : <span className="min-w-0 truncate font-semibold">{quand}</span>}
            {!titre && delai && <span className="shrink-0 whitespace-pre text-brume"> · {delai}</span>}
          </span>
        </span>
        <ChevronRight size={15} className="-ml-1 shrink-0 text-pale" aria-hidden="true" />
      </button>
      {ouvert && <EventDetailSheet event={ev} onClose={() => setOuvert(false)} />}
    </>
  )
}

/** Sous la couverture d'un album : l'événement dont il est l'album, ou « Lier à un événement » pour qui le gère. */
export function EvenementDeLAlbum({ folder, gere, choisir, className = '' }: { folder: Folder; gere: boolean; choisir: () => void; className?: string }) {
  const { state } = useHome()
  const ev = folder.event_id ? state.events.find((e) => e.id === folder.event_id) : undefined
  const change = useVientDeChanger(folder.event_id ?? '')
  if (ev) return <PastilleEvenement ev={ev} titre={titreCalendrier(ev).trim().slice(0, 40).trim() !== folder.name} className={`${change} ${className}`} />
  if (!gere) return null
  return (
    <button type="button" onClick={() => (tap(), choisir())} className={`presse cible ${change || 'anim-fondu'} flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-teinte-doux px-3 text-note font-semibold text-teinte-fonce ${className}`}>
      <CalendarDays size={15} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> <span className="min-w-0 truncate">Lier à un événement</span>
    </button>
  )
}

/** « Quel événement ? » : ceux qui portent le nom de l'album, les derniers passés, puis ceux à venir. */
export function ChoixEvenement({ folder, onClose }: { folder: Folder; onClose: () => void }) {
  const { state, run } = useHome()
  const [cherche, setCherche] = useState('')
  const { memeNom, passes, aVenir } = evenementsPourAlbum(state.events, folder)
  const plat = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const q = plat(cherche.trim())
  const garder = (l: typeof passes) => (q ? l.filter(({ e }) => plat(titreCalendrier(e)).includes(q)) : l)
  const groupes: [string, typeof passes][] = ([[memeNom.length > 1 ? 'Suggestions' : 'Suggestion', garder(memeNom)], ['Passés', garder(passes)], ['À venir', garder(aVenir)]] as [string, typeof passes][]).filter(([, l]) => l.length)
  const total = memeNom.length + passes.length + aVenir.length

  const relier = (id: string | null) => {
    if (id === (folder.event_id ?? null)) return onClose()
    // la feuille se range aussitôt, la pastille change sous les yeux
    success()
    onClose()
    void lierAlbum(run, folder, id)
  }
  const ligne = (e: FamEvent, i: number): ReactNode => (
    <button key={e.id} type="button" onClick={() => (tap(), relier(e.id))} className={`presse-ligne flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2 text-left ${i ? 'border-t border-trait' : ''}`}>
      <EventIcon event={e} size={30} className="shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block wrap-break-word text-corps font-semibold">{titreCalendrier(e)}</span>
        <span className="block text-note text-brume">{dateDeLEvenement(e)}</span>
      </span>
      {e.id === folder.event_id && <span className="grid size-6 shrink-0 place-items-center rounded-full bg-teinte text-white"><Check size={14} strokeWidth={3.2} aria-hidden="true" /></span>}
    </button>
  )
  return (
    <Sheet title="Quel événement ?" onClose={onClose}>
      {total > 8 && <div className="-mx-4 mb-1"><SearchField value={cherche} onChange={setCherche} placeholder="Rechercher un événement" label="Rechercher un événement" /></div>}
      {!total && <MochiVide petit pose="idee" texte="Aucun événement dans l’agenda pour l’instant. Ajoute-le d’abord, puis reviens ici." />}
      {!!total && !groupes.length && <MochiVide petit pose="cherche" texte={<>Aucun événement ne correspond à « {cherche.trim()} ».</>} />}
      {groupes.map(([nom, l]) => (
        <section key={nom} className="mb-5">
          <h3 className="mb-1.5 px-1 text-note font-bold text-brume">{nom}</h3>
          <ProgressiveList key={nom + q} items={l} size={8}>{(page) => <div className="overflow-hidden rounded-[20px] bg-carte shadow-carte">{page.map(({ e }, i) => ligne(e, i))}</div>}</ProgressiveList>
        </section>
      ))}
      {folder.event_id && (
        <button type="button" onClick={() => (tap(), relier(null))} className="presse mx-auto flex min-h-11 items-center px-4 text-sous font-bold text-[#C0392B]">Retirer le lien</button>
      )}
    </Sheet>
  )
}
