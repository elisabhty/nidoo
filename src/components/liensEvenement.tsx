import { ChevronRight, Gift, Images, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { titreCalendrier } from '../lib/calendrier'
import { demanderAlbum, demanderEnvies } from '../lib/demandes'
import { peutGererAlbum } from '../lib/droits'
import { labelOccasion, listesDe } from '../lib/envies'
import { contentLine, folderStats } from '../lib/folders'
import { success, tap } from '../lib/haptic'
import { aDesCadeaux, aDesPhotos, aQuiLaListe, listeDOffice, listePourEvenement, memeListe } from '../lib/liensEvenements'
import { useHome } from '../lib/store'
import type { FamEvent, Folder, Member } from '../lib/types'
import { signalerLiens, useLiensEvenements } from '../lib/useLiensEvenements'
import { errorText } from '../lib/util'
import { FolderCover } from './folder'
import { choisir, Sheet } from './ui'

/** Dans la fiche d'un événement, sous ses billets : sa wishlist et son album (Elisa, 15 déc.). Reliés, on les ouvre
 *  d'ici ; sinon on les crée à son nom, ou on relie ceux qu'on a déjà. */
export function LiensEvenement({ ev, fete, passe, onPartir }: { ev: FamEvent; /** l'anniversaire de ce proche */ fete?: Member; passe: boolean; /** la fiche se ferme : on va ailleurs */ onPartir: () => void }) {
  const { state, api, run, toast } = useHome()
  const { me, members, family, folders } = state
  const { connu, listes } = useLiensEvenements()
  const [occupe, setOccupe] = useState<'liste' | 'album' | null>(null)
  const enCours = useRef(false)
  const [choix, setChoix] = useState(false)

  // « Anniversaire de Léa », « Mariage de Sofia » : le nom de l'album qu'on crée d'ici (40 caractères dans la base)
  const nomAlbum = titreCalendrier(ev).trim().slice(0, 40).trim()
  const office = listeDOffice(ev, fete, me.id)
  const reliees = listes.filter((l) => l.event_id === ev.id && members.some((m) => m.id === l.owner_id))
  const proprietaire = aQuiLaListe(ev, members, me.id)
  const nouvelleListe = connu && !office && !passe && !!proprietaire && aDesCadeaux(ev) && !reliees.some((l) => l.owner_id === proprietaire)
  const albums = folders.filter((f) => f.event_id === ev.id)
  // (l'album ne dépend pas des listes : sa ligne est là dès l'ouverture, rien ne saute)
  const nouvelAlbum = !albums.length && aDesPhotos(ev)
  // les albums que je gère, pas encore reliés à un autre événement
  const libres = folders.filter((f) => !f.parent_id && (!f.event_id || !state.events.some((e) => e.id === f.event_id)) && peutGererAlbum(f, folders, me))

  const ouvrirListe = (membre: string, occasion: string) => {
    tap()
    onPartir()
    demanderEnvies({ membre, occasion })
  }
  const ouvrirAlbum = (id: string) => {
    tap()
    onPartir()
    demanderAlbum(id)
  }
  const seulAFaire = async (quoi: 'liste' | 'album', f: () => Promise<void>) => {
    if (enCours.current) return
    enCours.current = true
    setOccupe(quoi)
    try {
      await f()
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      enCours.current = false
      setOccupe(null)
    }
  }

  const ajouterListe = () => seulAFaire('liste', async () => {
    if (!proprietaire) return
    tap()
    const neuve = listePourEvenement(ev)
    const siennes = listesDe(await api.envies(family.id), proprietaire).filter((c) => c !== 'quotidien' && !listes.some((l) => l.owner_id === proprietaire && l.cle === c))
    // une liste du même nom, faite avant ce lien : c'est elle
    let cle = siennes.find((c) => memeListe(c, neuve)) ?? neuve
    const autres = siennes.filter((c) => c !== cle).slice(0, 6)
    if (autres.length) {
      const i = await choisir({ title: `La wishlist de « ${ev.title} »`, actions: [{ label: cle === neuve ? 'Nouvelle wishlist' : `« ${labelOccasion(cle)} »` }, ...autres.map((c) => ({ label: `« ${labelOccasion(c)} »` }))] })
      if (i < 0) return
      if (i > 0) cle = autres[i - 1]
    }
    await api.lierListe(family.id, proprietaire, cle, ev.id)
    signalerLiens()
    success()
    ouvrirListe(proprietaire, cle)
  })

  const relierAlbum = async (id: string) => {
    if (!await run((a) => a.lierAlbum(id, ev.id), undefined, (s) => ({ ...s, folders: s.folders.map((f) => (f.id === id ? { ...f, event_id: ev.id } : f)) }))) return
    success()
    setChoix(false)
  }
  const ajouterAlbum = () => seulAFaire('album', async () => {
    tap()
    if (libres.length) {
      const i = await choisir({ title: `L’album de « ${titreCalendrier(ev)} »`, actions: [{ label: 'Nouvel album' }, { label: 'Choisir un de mes albums' }] })
      if (i < 0) return
      if (i === 1) return setChoix(true)
    }
    let id = ''
    const ok = await run(async (a) => {
      id = await a.createFolder(family.id, { name: nomAlbum, parentId: null, memberIds: members.filter((m) => m.id !== me.id).map((m) => m.id) })
      await a.lierAlbum(id, ev.id)
    })
    if (!id) return
    // créé mais pas relié : l'erreur est dite, l'album se relie d'un toucher depuis sa page
    if (ok) success()
    ouvrirAlbum(id)
  })

  const lignes: { cle: string; art: React.ReactNode; titre: string; detail?: string; plus?: boolean; agir: () => void; occupe?: boolean }[] = []
  const cadeau = <Gift size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
  if (office) {
    const mienne = office.membre === me.id
    lignes.push({ cle: 'office', art: cadeau, titre: office.occasion === 'noel' ? 'Ma wishlist de Noël' : mienne ? 'Ma wishlist' : `La wishlist de ${fete!.display_name}`, agir: () => ouvrirListe(office.membre, office.occasion) })
  }
  for (const l of reliees) {
    const nom = members.find((m) => m.id === l.owner_id)!.display_name
    const label = labelOccasion(l.cle)
    lignes.push({ cle: l.owner_id + l.cle, art: cadeau, titre: l.owner_id === me.id ? 'Ma wishlist' : `La wishlist de ${nom}`, detail: label === ev.title ? undefined : label, agir: () => ouvrirListe(l.owner_id, l.cle) })
  }
  if (nouvelleListe) lignes.push({ cle: 'liste+', art: cadeau, titre: proprietaire === me.id ? 'Ajouter une wishlist' : `Ajouter une wishlist pour ${members.find((m) => m.id === proprietaire)!.display_name}`, plus: true, agir: () => void ajouterListe(), occupe: occupe === 'liste' })
  for (const f of albums) {
    const s = folderStats(folders, state.folderItems, f)
    lignes.push({ cle: f.id, art: <MiniCouverture folder={f} cover={s.cover} />, titre: f.name === nomAlbum ? 'L’album' : f.name, detail: contentLine(s), agir: () => ouvrirAlbum(f.id) })
  }
  if (nouvelAlbum) lignes.push({ cle: 'album+', art: <Images size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" />, titre: 'Ajouter un album', plus: true, agir: () => void ajouterAlbum(), occupe: occupe === 'album' })
  if (!lignes.length) return null

  return (
    <>
      <div className="groupe mt-3">
        {lignes.map((l, i) => (
          <button key={l.cle} type="button" disabled={!!occupe} onClick={l.agir} className={`presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3.5 py-2 text-left ${l.occupe ? 'opacity-60' : ''} ${i ? 'border-t border-trait' : ''}`}>
            {l.art}
            <span className="min-w-0 flex-1">
              <span className="block wrap-break-word text-corps">{l.titre}</span>
              {l.detail && <span className="block wrap-break-word text-note text-brume">{l.detail}</span>}
            </span>
            {l.plus ? <Plus size={19} className="shrink-0 text-teinte-fonce" aria-hidden="true" /> : <ChevronRight size={17} className="shrink-0 text-pale" aria-hidden="true" />}
          </button>
        ))}
      </div>
      {choix && (
        <Sheet title="Quel album ?" onClose={() => setChoix(false)}>
          <div className="overflow-hidden rounded-[20px] bg-carte shadow-carte">
            {libres.map((f, i) => {
              const s = folderStats(folders, state.folderItems, f)
              return (
                <button key={f.id} type="button" onClick={() => (tap(), void relierAlbum(f.id))} className={`presse-ligne flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2 text-left ${i ? 'border-t border-trait' : ''}`}>
                  <MiniCouverture folder={f} cover={s.cover} grande />
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-break-word text-corps font-semibold">{f.name}</span>
                    <span className="block text-note text-brume">{contentLine(s)}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </Sheet>
      )}
    </>
  )
}

function MiniCouverture({ folder, cover, grande }: { folder: Folder; cover: string | null; grande?: boolean }) {
  return (
    <span className={`relative shrink-0 overflow-hidden ${grande ? 'size-11 rounded-[12px]' : '-ml-1 size-7 rounded-[8px]'}`} aria-hidden="true">
      <FolderCover folder={folder} url={cover} size="sm" />
    </span>
  )
}
