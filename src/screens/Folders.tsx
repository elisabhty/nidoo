import { ActionModifier } from '../components/ActionModifier'
import { ProgressiveList } from '../components/listNavigation'
import {
  Check, Crop, ChevronLeft, ChevronRight, Ellipsis, FolderPlus, ImagePlus, Lock, Mic, Minus, NotebookPen, Plus, Video, Trash2, UsersRound, X,
} from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { PhotoEditeur } from '../components/photoEditeur'
import { LecteurVideo } from '../components/videos'
import { BoutonDiaporama } from '../components/diaporama'
import { Cadrage, imageCadree, type Cadre } from '../components/cadrage'
import { PhotosDuFil, SouvenirMedia } from '../components/folderSouvenirs'
import { FolderCover, MemberStack } from '../components/folder'
import { ChoixEvenement, EvenementDeLAlbum } from '../components/evenementLie'
import { useLiensEvenements } from '../lib/useLiensEvenements'
import { ditAcces, MarqueReserve, PastilleAcces, QuiVoitAlbum } from '../components/accesAlbum'
import { ChoixAcces } from '../components/choixAcces'
import { accesEnvoye, peutQuitterAlbum, quiVoitAlbum, useAlbumsPrives } from '../lib/accesAlbums'
import type { Acces } from '../lib/accesTaches'
import { DessinSurPapier } from '../components/dessinPapier'
import { Art, Avatar, Btn, choisir, confirmer, Rond, Screen, SearchField, Sheet, Vide, ChampRequis, CHAMP_REQUIS, apresClavier, useFocusPose } from '../components/ui'
import { contentLine, folderStats, membersOf, subtreeIds, whoText } from '../lib/folders'
import { choc, select, success, tap } from '../lib/haptic'
import { apresFeuille, enGlissant } from '../lib/mouvement'
import { retirerConfirme } from '../lib/retirer'
import { reprendre, retirerPlusTard, retraits, useRetraits } from '../lib/repentirs'
import { useGlisserPourFermer } from '../lib/glisserFermer'
import { useHome } from '../lib/store'
import { peutModifier, peutSupprimer, peutGererAlbum } from '../lib/droits'
import type { FamilyState, Folder, FolderItem } from '../lib/types'
import { Ago, ago, compressImage, errorText } from '../lib/util'

// Les albums (photos, notes, vocaux, vidéos), avec les proches de son choix. Ils vivent dans le fil depuis que le fil
// est devenu un fil d'actualité (Elisa, 27 novembre : « fusionner souvenirs et le fil ») : une bande d'albums en
// haut du fil, ce qu'on y ajoute dans le fil, et cette liste complète derrière « Tout voir ».

// ═════════════════════════ Tous les albums ═════════════════════════

export function AlbumsListe({ onOpen, onBack, onCorbeille }: { onOpen: (id: string) => void; onBack: () => void; onCorbeille?: () => void }) {
  const { state, api } = useHome()
  const prives = useAlbumsPrives(api, state.folders)
  const nbJetes = (state.jetes?.moments.length ?? 0) + (state.jetes?.folderItems.length ?? 0) + (state.jetes?.folders.length ?? 0)
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [idAlbumARenommer, setIdAlbumARenommer] = useState<string | null>(null)
  const albumARenommer = state.folders.find(f => f.id === idAlbumARenommer)

  const roots = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.folders
      .map((f) => ({ f, s: folderStats(state.folders, state.folderItems, f) }))
      .filter(({ f }) => !q || f.name.toLowerCase().includes(q))
      .sort((a, b) => b.s.last - a.s.last)
  }, [state.folders, state.folderItems, query])
  const total = state.folders.length

  return (
    <>
      <Screen
        title="Albums"
        leading={
          <button onClick={() => { tap(); onBack() }} className="presse verre flex h-11 items-center gap-0.5 rounded-full pl-1.5 pr-3.5 text-appel font-semibold" aria-label="Retour au fil">
            <ChevronLeft size={22} strokeWidth={2.4} className="shrink-0" />
            Le fil
          </button>
        }
        trailing={<Rond label="Nouvel album" tint onClick={() => setCreating(true)}><FolderPlus size={19} /></Rond>}
      >
        <p className="-mt-1 mb-4 px-5 text-sous text-brume">Photos, notes, dessins et vidéos, pour toute la maison{prives ? ' ou pour qui tu veux' : ''}.</p>

        {total === 0 ? (
          <Vide art="picto-cadeau" title="Votre premier souvenir commence ici" text={`Un album rassemble les souvenirs que tu choisis. Toute la maison le voit${prives ? ', ou seulement les proches de ton choix' : ''}.`}>
            <Btn onClick={() => setCreating(true)}>Créer un album</Btn>
          </Vide>
        ) : (
          <>
            <SearchField value={query} onChange={setQuery} placeholder="Rechercher un album" label="Rechercher un album" />
            <div className="mx-5 mb-4 flex items-center justify-between"><h2 className="font-rond text-titre2">{query ? 'Résultats' : 'Tous les albums'}</h2><span key={roots.length} className="chiffre-monte inline-block text-note text-brume">{roots.length} album{roots.length > 1 ? 's' : ''}</span></div>
            {roots.length === 0 ? (
              <p className="anim-fondu px-8 py-10 text-center text-sous text-brume">Aucun album ne correspond à « {query.trim()} ».</p>
            ) : (
              // en cherchant, les albums qui restent ne bougent pas ; ceux qui reviennent arrivent en glissant
              <ProgressiveList items={roots} size={6}>{(pageRoots) => <div className="cascade space-y-3 px-4">
                {pageRoots.map(({ f, s }) => (
                  <FolderCard key={f.id} folder={f} cover={s.cover} line={contentLine(s)} last={s.last} onOpen={() => onOpen(f.id)} onEdit={peutGererAlbum(f, state.folders, state.me) ? () => setIdAlbumARenommer(f.id) : undefined} />
                ))}

              </div>}</ProgressiveList>
            )}
          </>
        )}

        {/* comme dans Photos sur l'iPhone : ce qu'on a supprimé, gardé 30 jours */}
        {state.corbeille && onCorbeille && (
          <button onClick={() => { tap(); onCorbeille() }} className="presse ligne-glisse mx-4 mt-6 flex min-h-[60px] w-[calc(100%-2rem)] items-center gap-3 rounded-groupe bg-carte px-4 py-2.5 text-left shadow-carte">
            <span className="vignette flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce">
              <Trash2 size={19} strokeWidth={2.3} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-semibold">Suppressions récentes</span>
              {/* sur une ligne (« Conservés 30 jours, puis définitivement effacés » passait sur deux) */}
              <span className="block text-note text-brume">Gardés 30 jours, puis effacés</span>
            </span>
            {nbJetes > 0 && <span className="text-sous font-semibold tabular-nums text-brume">{nbJetes}</span>}
            <ChevronRight size={18} strokeWidth={2.4} className="fleche shrink-0 text-pale" />
          </button>
        )}
      </Screen>
      {albumARenommer && peutGererAlbum(albumARenommer, state.folders, state.me) && <RenameSheet folder={albumARenommer} onClose={() => setIdAlbumARenommer(null)} />}
      {creating && <NewFolderSheet onClose={() => setCreating(false)} onCreated={onOpen} />}
    </>
  )
}

function FolderCard({ folder, cover, line, last, onOpen, onEdit }: { folder: Folder; cover: string | null; line: string; last: number; onOpen: () => void; onEdit?: () => void }) {
  return (
    <div className="relative">
    <button
      onClick={() => {
        tap()
        onOpen()
      }}
      className="presse relative block h-[180px] w-full overflow-hidden rounded-[24px] text-left shadow-carte"
    >
      <FolderCover folder={folder} url={cover} size="wide" />
      {/* une photo chargée (une capture d'écran) ou très claire : le bas se floute et s'assombrit, le nom ne se mêle
          plus à ce qu'il y a dessous (Elisa, 6 déc. : « Vacance » sur une capture, « Okk » blanc sur blanc) */}
      {cover && <span className="album-flou absolute inset-x-0 bottom-0 h-[58%]" />}
      {cover && <span className="absolute inset-x-0 bottom-0 h-[72%] bg-linear-to-t from-black/75 via-black/30 to-transparent" />}
      <span className={`absolute left-4 bottom-4 ${cover ? 'right-4 text-white' : 'right-[40%] text-encre'}`}>
        <span className="line-clamp-2 font-rond text-titre2" style={cover ? { textShadow: '0 1px 10px rgba(0,0,0,0.35)' } : undefined}>{folder.name}</span>
        <MarqueReserve folder={folder} className={`my-0.5 rounded-full px-2 py-0.5 text-mini font-semibold ${cover ? 'bg-white/25 text-white' : 'bg-white/70 text-encre'}`} />
        <span className={`block truncate text-legende ${cover ? 'text-white/85' : 'text-encre/65'}`}>{line}</span>
        <span className={`block truncate text-mini ${cover ? 'text-white/80' : 'text-encre/65'}`}>{Ago(new Date(last).toISOString())}</span>
      </span>
    </button>
    {/* « Renommer » sur une petite pastille claire : posé à même l'image, son violet se mêlait au dessin (le tour du 19 déc.) */}
    {onEdit && <div className="absolute right-2.5 top-1.5 [&_button>span]:rounded-full [&_button>span]:bg-white/85 [&_button>span]:px-2.5 [&_button>span]:py-1 [&_button>span]:shadow-[0_1px_4px_rgba(29,26,43,0.12)] [&_button>span]:backdrop-blur-sm"><ActionModifier label="Renommer" nom={folder.name} onClick={onEdit} /></div>}
    </div>
  )
}

// ═════════════════════════ Intérieur d'un dossier ═════════════════════════

type Open =
  | null
  | { k: 'note'; note?: FolderItem }
  | { k: 'membres' }
  | { k: 'renommer' }
  | { k: 'couverture' }
  | { k: 'evenement' }
  | { k: 'acces' }
  | { k: 'photos' }
  | { k: 'media'; kind: 'audio' | 'video' }

/** La couverture d'un album : entre la carte de la liste et le haut de l'album. */
export const RATIO_COUVERTURE = 16 / 10

const IL_RESTE = ' Tu pourras le restaurer pendant 30 jours : Albums › Suppressions récentes.'

/** Retirer un souvenir d'un album : à la corbeille quand la base la connaît (30 jours pour le remettre), sinon effacé. */
function useRetirer() {
  const { state, run } = useHome()
  const corbeille = !!state.corbeille
  // pas de bannière (la relecture du 6 déc.) : le souvenir quitte la liste sous les yeux, ça suffit à le dire
  const jeter = (item: FolderItem) =>
    corbeille
      ? run(
          (api) => api.jeter('folder_items', item.id),
          undefined,
          (st: FamilyState) => ({
            ...st,
            folderItems: st.folderItems.filter((x) => x.id !== item.id),
            jetes: { moments: st.jetes?.moments ?? [], folders: st.jetes?.folders ?? [], folderItems: [{ ...item, deleted_at: new Date().toISOString(), deleted_by: st.me.id }, ...(st.jetes?.folderItems ?? [])] },
          }),
        )
      : run((api) => api.deleteFolderItem(item))
  // l'écran revient, puis le souvenir s'en va sous les yeux (Elisa, 17 déc. : « c'est brutal ») : une note se replie, les
  // photos d'après glissent pour prendre la place de la sienne
  const retirer = async (item: FolderItem) => {
    choc()
    if (item.kind !== 'photo') return retirerConfirme(`souvenir:${item.id}`, () => jeter(item))
    await apresFeuille()
    let fait: Promise<boolean> = Promise.resolve(false)
    enGlissant(document.querySelector<HTMLElement>('[data-photos-album]'), () => { fait = jeter(item) })
    return fait
  }
  // retirer d'un toucher (Elisa, 19 déc. : « ne mets pas de corbeille, supprime tout de suite quand on clique sur
  // retirer ») : plus de fenêtre à confirmer. La photo s'efface sur place, les autres glissent prendre sa place, et
  // « Annuler » (avec son petit chrono) la rend pendant 5 secondes. Elle n'est retirée pour de bon qu'ensuite (et part
  // alors dans « Suppressions récentes », comme avant).
  // plusieurs coup sur coup : un seul bandeau (« 3 photos ») et un seul « Annuler » qui les rend toutes, son chrono
  // repart à chaque nouvelle
  const retirerVite = (item: FolderItem, depuis?: Element | null) => {
    choc()
    // tout l'album suit : la dernière photo partie, son bloc s'efface et les notes remontent en glissant
    const racine = () => (depuis?.isConnected ? depuis.closest<HTMLElement>('[data-glisse-racine]') : null) ?? document.querySelector<HTMLElement>('[data-glisse-racine]')
    const avant = lotSouvenirs && retraits().get(lotSouvenirs.cle)?.phase === 'attend' ? lotSouvenirs : null
    const items = [...(avant?.items ?? []), item]
    const lot = { cle: `souvenir:${items.map((x) => x.id).join(',')}`, items, fondu: false }
    enGlissant(racine(), () => {
      if (avant) {
        avant.fondu = true
        reprendre(avant.cle)
      }
      lotSouvenirs = lot
      retirerPlusTard({
        cle: lot.cle,
        faire: async () => {
          for (const x of items) await jeter(x)
        },
        bandeau: items.length === 1 ? nomSouvenir(item) : items.every((x) => x.kind === 'photo') ? `${items.length} photos` : `${items.length} souvenirs`,
        // « Annuler » : elles reviennent à leur place, les autres se poussent en glissant
        annule: () => {
          if (!lot.fondu) enGlissant(racine(), () => undefined)
        },
      })
    })
  }
  return { retirer, retirerVite, apres: corbeille ? IL_RESTE : '' }
}

/** Les derniers souvenirs retirés coup sur coup (un seul bandeau pour eux). */
let lotSouvenirs: { cle: string; items: FolderItem[]; fondu: boolean } | null = null

/** Le nom d'un souvenir dans le bandeau « Annuler ». */
const nomSouvenir = (item: FolderItem) =>
  item.kind === 'photo' ? 'Une photo' : item.title || (item.kind === 'video' ? 'Un souvenir vidéo' : item.kind === 'audio' ? 'Un souvenir vocal' : 'Une note')

/** La place d'une photo dans la grille, la même avant et après son envoi : une photo du fil gardée dans l'album s'y
 *  montre tout de suite (« envoi-… ») puis devient la vraie copie, sans que sa case se recrée (plus de flash). */
function clesDesTuiles(photos: FolderItem[]) {
  const cles = new Map<string, string>()
  const groupes = new Map<string, FolderItem[]>()
  for (const p of photos) {
    if (!p.source_moment_id) continue
    const g = groupes.get(p.source_moment_id)
    if (g) g.push(p)
    else groupes.set(p.source_moment_id, [p])
  }
  for (const [source, g] of groupes) {
    g.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
    g.forEach((p, k) => cles.set(p.id, `fil:${source}:${k}`))
  }
  return cles
}

/** Une image qui change d'adresse (la copie qui remplace l'aperçu, un lien renouvelé) : l'ancienne reste affichée
 *  jusqu'à ce que la nouvelle soit prête. Jamais de case vide entre les deux. */
function ImageSansTrou({ src, className }: { src?: string | null; className?: string }) {
  const [vue, setVue] = useState(src ?? null)
  useEffect(() => {
    if (!src || src === vue) return
    if (!vue) return void setVue(src)
    let fini = false
    const img = new Image()
    img.src = src
    void img.decode().catch(() => undefined).then(() => { if (!fini) setVue(src) })
    return () => { fini = true }
  }, [src, vue])
  return vue ? <img src={vue} alt="" loading="lazy" className={className} /> : null
}

export function FolderView({ id, onBack, retour = 'Le fil' }: { id: string; onBack: () => void; retour?: string }) {
  const { retirerVite } = useRetirer()
  const { state, run, toast, api } = useHome()
  const { me, members, folders } = state
  // ce qu'on vient de retirer (« Annuler » le rend) n'est déjà plus là
  const enRetrait = useRetraits()
  const folderItems = useMemo(() => {
    const partis = new Set([...enRetrait.keys()].filter((k) => k.startsWith('souvenir:')).flatMap((k) => k.slice(9).split(',')))
    return partis.size ? state.folderItems.filter((i) => !partis.has(i.id)) : state.folderItems
  }, [state.folderItems, enRetrait])
  const folder = folders.find((f) => f.id === id)!
  const root = folders.find((f) => f.id === folder.root_id) ?? folder
  const admin = peutGererAlbum(folder, folders, me)
  // l'événement de l'agenda dont c'est l'album (Elisa, 15 déc.), si la base sait le garder
  const { connu: peutRelier } = useLiensEvenements()
  // qui le voit : toute la maison, rien que moi, certaines personnes (Elisa, 15 déc.)
  const prives = useAlbumsPrives(api, folders)
  const stats = folderStats(folders, folderItems, folder)

  // pendant qu'on ajoute (la feuille est ouverte), l'album garde ce qu'il montrait : les nouveautés y arrivent une fois
  // la feuille redescendue, en glissant (Elisa, 19 déc. : « l'ajout un peu brutal, pas fluide »)
  const [gel, setGel] = useState<Set<string> | null>(null)
  const own = folderItems.filter((i) => i.folder_id === id && (!gel || gel.has(i.id)))
  const photos = own.filter((i) => i.kind === 'photo').sort((a, b) => b.created_at.localeCompare(a.created_at))
  const notes = own.filter((i) => i.kind === 'note' || i.kind === 'dessin').sort((a, b) => b.updated_at.localeCompare(a.updated_at))

  const [scrolled, setScrolled] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'tout' | 'photos' | 'notes' | 'audio' | 'video'>('tout')
  const [sheet, setSheet] = useState<Open>(null)
  const [viewer, setViewer] = useState<number | null>(null)
  const [drawingViewer, setDrawingViewer] = useState<FolderItem | null>(null)
  const [editor, setEditor] = useState<{ file: File; kind: 'photo' | 'dessin' } | null>(null)
  const [preparing, setPreparing] = useState(false)
  const coverInput = useRef<HTMLInputElement>(null)
  const heroText = useRef<HTMLDivElement>(null)
  // la couverture qu'on cadre (une photo du téléphone, de l'album, ou celle d'aujourd'hui)
  const [aCadrer, setACadrer] = useState<Blob | string | null>(null)

  const openEditor = async () => {
    if (preparing) return
    setPreparing(true)
    try {
      const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 1200
      const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0,0,900,1200)
      const blob = await new Promise<Blob>((resolve,reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Impossible de préparer la feuille.')), 'image/jpeg'))
      setEditor({file:new File([blob],'souvenir.jpg',{type:blob.type}),kind:'dessin'})
    } catch (e) { toast(errorText(e),'err') } finally { setPreparing(false) }
  }
  const ajout = sheet?.k === 'photos' || sheet?.k === 'media'
  const ajoute = useRef(false)
  // la feuille d'ajout s'ouvre : on fige ce que montre l'album
  useLayoutEffect(() => {
    if (ajout) {
      ajoute.current = false
      setGel(new Set(state.folderItems.filter((i) => i.folder_id === id).map((i) => i.id)))
    }
  }, [ajout])
  // elle s'est refermée : ce qui a été ajouté arrive, une fois l'écran revenu
  useEffect(() => {
    if (ajout || !gel) return
    if (!ajoute.current) return void setGel(null)
    let fini = false
    void apresFeuille().then(() => {
      if (fini) return
      enGlissant(document.querySelector<HTMLElement>('[data-glisse-racine]'), () => setGel(null))
    })
    return () => { fini = true }
  }, [ajout, gel])
  const tuiles = useMemo(() => clesDesTuiles(photos), [photos])
  const add = async () => {
    const i = await choisir({ title:`Ajouter dans « ${folder.name} »`, actions:[{label:'Ajouter des photos'},{label:'Note écrite'},{label:'Note dessinée'},{label:'Vidéo souvenir'}] })
    if (i === 0) setSheet({k:'photos'})
    if (i === 1) setSheet({k:'note'})
    if (i === 2) void openEditor()
    if (i === 3) setSheet({k:'media',kind:'video'})
  }

  const remove = async () => {
    const corbeille = !!state.corbeille
    const ok = await confirmer({
      title: `Supprimer « ${folder.name} » ?`,
      message: corbeille ? 'Cet album et tout son contenu disparaissent pour tous les membres. Tu pourras le restaurer pendant 30 jours : Albums › Suppressions récentes.' : 'Cet album et tout son contenu seront supprimés pour tous les membres.',
      confirm: 'Supprimer l’album',
      destructive: true,
    })
    if (!ok) return
    const fait = corbeille
      ? await run(
          (api) => api.jeter('folders', folder.id),
          undefined,
          (st: FamilyState) => ({
            ...st,
            folders: st.folders.filter((d) => d.id !== folder.id && d.root_id !== folder.id),
            folderItems: st.folderItems.filter((x) => x.root_id !== folder.id),
            jetes: { moments: st.jetes?.moments ?? [], folderItems: st.jetes?.folderItems ?? [], folders: [{ ...folder, deleted_at: new Date().toISOString(), deleted_by: st.me.id }, ...(st.jetes?.folders ?? [])] },
          }),
        )
      : await run((api) => api.deleteFolder(folder))
    if (fait) onBack()
  }

  const leave = async () => {
    const ok = await confirmer({ title: `Quitter « ${root.name} » ?`, message: 'Tu ne le verras plus. Son créateur pourra te réinviter.', confirm: 'Quitter l’album', destructive: true })
    if (ok && (await run((api) => api.leaveFolder(root.id, me.id)))) onBack()
  }

  const changeCover = async () => {
    const actions = [...(stats.cover ? [{ label: 'Cadrer la couverture' }] : []), { label: 'Choisir une photo', fichier: coverInput }, ...(stats.photos ? [{ label: 'Parmi les photos de l’album' }] : []), ...(folder.cover_path ? [{ label: 'Retirer la couverture', destructive: true }] : [])]
    const i = await choisir({ title: 'Couverture de l’album', actions })
    const label = actions[i]?.label
    if (label === 'Cadrer la couverture' && stats.cover) setACadrer(stats.cover)
    if (label === 'Choisir une photo') coverInput.current?.click()
    if (label === 'Parmi les photos de l’album') setSheet({ k: 'couverture' })
    if (label === 'Retirer la couverture') void run((api) => api.setFolderCover(folder, null))
  }

  const menu = async () => {
    const actions: { label: string; destructive?: boolean; go: () => void }[] = [
      ...(admin ? [{ label: 'Renommer', go: () => setSheet({ k: 'renommer' }) }, { label: 'Changer la couverture', go: changeCover }, ...(peutRelier ? [{ label: folder.event_id ? 'Changer d’événement' : 'Lier à un événement', go: () => setSheet({ k: 'evenement' }) }] : []), ...(prives ? [{ label: 'Qui le voit', go: () => setSheet({ k: 'acces' }) }] : [])] : []),
      // toute la maison voit un album ordinaire : le quitter ne changerait rien (depuis le 28 nov.)
      ...(peutQuitterAlbum(root, me.id) ? [{ label: 'Quitter l’album', destructive: true, go: leave }] : []),
      ...(admin ? [{ label: 'Supprimer l’album', destructive: true, go: remove }] : []),
    ]
    const i = await choisir({ actions })
    if (i >= 0) actions[i].go()
  }

  const media = own.filter(i => i.kind === 'audio' || i.kind === 'video').sort((a,b) => b.created_at.localeCompare(a.created_at))
  const empty = !photos.length && !notes.length && !media.length
  const normalise = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const q = normalise(query.trim())
  const matches = (...texts: (string | null | undefined)[]) => !q || texts.some(text => normalise(text ?? '').includes(q))
  const visiblePhotos = photos.filter(p => matches(p.body))
  const visibleMedia = media.filter(m => (filter === 'tout' || filter === m.kind) && matches(m.title,m.body))
  const visibleNotes = notes.filter(n => matches(n.title, n.body))
  const showPhotos = filter === 'tout' || filter === 'photos'
  const showNotes = filter === 'tout' || filter === 'notes'
  const hasResults = (showPhotos && visiblePhotos.length > 0) || (showNotes && visibleNotes.length > 0) || visibleMedia.length > 0
  // les filtres : « Tout », puis seulement les sortes de souvenirs que le dossier contient (et celui qu'on regarde).
  // Pas de « Vocaux » : on ne peut plus en ajouter (27 nov.) ; ceux d'avant restent dans « Tout », « À écouter »
  const filtres = ([
    { key: 'tout', label: 'Tout', n: 1 },
    { key: 'photos', label: 'Photos', n: photos.length },
    { key: 'notes', label: 'Notes', n: notes.length },
    { key: 'video', label: 'Vidéos', n: media.filter((m) => m.kind === 'video').length },
  ] as const).filter((t) => t.n > 0 || t.key === filter)
  const addCurrent = () => {
    if (filter === 'photos') setSheet({k:'photos'})
    else if (filter === 'notes') setSheet({ k: 'note' })
    // plus de nouveaux vocaux (27 novembre) : ceux déjà gardés s'écoutent toujours
    else if (filter === 'video') setSheet({k:'media',kind:'video'})
    else void add()
  }

  return (
    <>
      <input
        ref={coverInput}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            // d'abord la cadrer
            setACadrer(await compressImage(f, 2400, 0.9))
          } catch (err) {
            toast(errorText(err), 'err')
          }
        }}
      />

      <div className="relative h-full">
        {/* barre du haut : boutons en verre sur la couverture, puis barre floutée au défilement */}
        <div
          className={`ios-topbar absolute inset-x-0 top-0 z-20 transition-[background-color,backdrop-filter,border-color] duration-200 ${scrolled ? 'ios-toolbar-active' : 'border-b border-transparent'}`}
          style={{ paddingTop: 'var(--sat)' }}
        >
          <div className="relative flex h-[52px] items-center justify-between px-4">
            <button
              onClick={() => {
                tap()
                onBack()
              }}
              className="presse verre flex h-11 max-w-[40%] items-center gap-0.5 rounded-full pl-1.5 pr-3.5 text-appel font-semibold"
              aria-label={`Retour : ${retour}`}
            >
              <ChevronLeft size={22} strokeWidth={2.4} className="shrink-0" />
              <span className="truncate">{retour}</span>
            </button>
            {/* le nom de l'album dans la barre, une fois la couverture passée : entre les boutons, jamais dessous (sur un
                petit écran il chevauchait « Albums » et « ··· ») ; « Ajouter » se replie alors en « + » pour lui laisser
                la place (Elisa, 19 déc. : le tour avant la mise en prod) */}
            <p className={`pointer-events-none absolute inset-x-[118px] truncate text-center text-corps font-semibold transition-opacity duration-200 ${scrolled ? 'opacity-100' : 'opacity-0'}`}>{folder.name}</p>
            <div className="flex items-center gap-2">
              <Rond label="Options de l’album" onClick={menu}><Ellipsis size={20} /></Rond>
              <button onClick={add} aria-label="Ajouter" className={`presse ajout-plus glass-tinted flex min-h-11 min-w-11 items-center justify-center rounded-full text-sous font-semibold text-white transition-[padding] duration-200 ${scrolled ? 'px-2.5' : 'pl-2.5 pr-3.5'}`}>
                <Plus size={19} className="shrink-0" />
                <span aria-hidden="true" className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-200 ${scrolled ? 'ml-0 max-w-0 opacity-0' : 'ml-1 max-w-[80px] opacity-100'}`}>Ajouter</span>
              </button>
            </div>
          </div>
        </div>

        <div className="no-bar h-full overflow-y-auto overscroll-contain pb-[120px]" onScroll={(e) => {
            const y = e.currentTarget.scrollTop
            setScrolled(y > 110)
            if (heroText.current) heroText.current.style.opacity = String(Math.max(0, 1 - y / 100))
          }}>
          {/* couverture : elle descend sous l'arrondi du contenu, sur toute sa hauteur (Elisa, 19 déc. : « l'arrondi, il y a
              comme un pic » : l'arrondi faisait 28 px et la photo ne passait que 20 px dessous ; le bas de l'arrondi
              tombait sur le fond, et la photo s'arrêtait net en pointe de chaque côté) */}
          <div className="relative w-full overflow-hidden" style={{ height: 'calc(var(--sat) + 218px)' }}>
            <FolderCover folder={folder} url={stats.cover} size="lg" />
            {stats.cover && <span className="album-flou absolute inset-x-0 bottom-0 h-[52%]" />}
            {stats.cover && <span className="absolute inset-0 bg-linear-to-t from-black/75 via-black/15 to-black/30" />}
            <div ref={heroText} className={`absolute bottom-9 left-5 ${stats.cover ? 'right-5 text-white' : 'right-[40%] text-encre'}`}>
              <h1 className="wrap-break-word font-rond text-titre1" style={stats.cover ? { textShadow: '0 2px 16px rgba(0,0,0,0.25)' } : undefined}>{folder.name}</h1>
              <p className={`mt-0.5 text-sous ${stats.cover ? 'text-white/85' : 'text-encre/65'}`}>{contentLine({ ...stats, photos: photos.length, notes: notes.length, subfolders: 0, audios: media.filter(m => m.kind === 'audio').length, videos: media.filter(m => m.kind === 'video').length })}</p>
            </div>
          </div>

          <div data-glisse-racine="" className="relative -mt-7 rounded-t-[28px] bg-fond pb-4 pt-3">
            {(peutRelier || prives) && (
              <div className="flex flex-wrap gap-2 px-4 pt-1 empty:hidden">
                {prives && <PastilleAcces folder={folder} gere={admin} changer={() => setSheet({ k: 'acces' })} />}
                {peutRelier && <EvenementDeLAlbum folder={folder} gere={admin} choisir={() => setSheet({ k: 'evenement' })} />}
              </div>
            )}

            {!empty && <>
              <div data-glisse="album-recherche" className="mx-4 mt-4"><SearchField value={query} onChange={setQuery} placeholder="Rechercher dans cet album" /></div>
              {/* les filtres : seulement ce que le dossier contient (le nombre est dit sous son nom, en haut), et
                  aucun s'il n'y a qu'une sorte de souvenirs */}
              {(filtres.length > 2 || filter !== 'tout') && (
                <div data-glisse="album-filtres" className="no-bar mt-3 flex gap-1 overflow-x-auto px-4 pb-1" role="group" aria-label="Afficher le contenu">
                  {filtres.map(t => <button key={t.key} onClick={e => { tap(); setFilter(t.key); e.currentTarget.scrollIntoView({inline:'nearest',block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}) }} aria-pressed={filter === t.key} className={`presse flex min-h-11 shrink-0 items-center rounded-full px-3.5 text-note font-semibold ${filter === t.key ? 'bg-teinte text-white' : 'bg-carte text-encre'}`}>{t.label}</button>)}
                </div>
              )}
            </>}

            {preparing && <p role="status" className="mx-4 mt-3 rounded-[14px] bg-teinte-doux p-3 text-sous text-teinte-fonce">Préparation de l’image…</p>}

            {!hasResults && (q || filter !== 'photos') && <div data-glisse="album-vide" className="px-5 py-7 text-center">
              <Art name={filter === 'notes' ? 'picto-missions' : 'picto-photo'} size={64} className="mx-auto" />
              <h2 className="mt-3 font-rond text-titre2">{q ? 'Aucun résultat' : filter === 'notes' ? 'Ta première note' : filter === 'audio' ? 'Une histoire à écouter' : filter === 'video' ? 'Un moment à regarder' : filter === 'photos' ? 'Vos photos auront leur place ici' : 'Vos souvenirs commencent ici'}</h2>
              <p className="mx-auto mt-2 max-w-[290px] text-sous text-brume">{q ? 'Essaie un autre mot ou retrouve tout le contenu de l’album.' : 'Photos du téléphone ou du fil, notes écrites ou dessinées, vidéos : garde ici ce qui compte.'}</p>
              {q ? <button onClick={() => { setQuery(''); setFilter('tout') }} className="presse mt-4 min-h-11 text-sous font-semibold text-teinte-fonce">Effacer la recherche</button> : <Btn className="mt-5" onClick={addCurrent}>{filter === 'photos' ? 'Ajouter des photos' : filter === 'notes' ? 'Écrire une note' : filter === 'video' ? 'Ajouter une vidéo' : 'Ajouter mon premier souvenir'}</Btn>}
            </div>}

            {/* les photos : dans « Tout », seulement s'il y en a (« Ajouter », en haut, sert à en mettre) */}
            {showPhotos && (visiblePhotos.length > 0 || (filter === 'photos' && !q)) && <Bloc title="Photos" action={<BoutonDiaporama folder={folder} photos={photos} />}>
              {!visiblePhotos.length && <p className="-mt-1 mb-3 px-5 text-note text-brume">Ajoute des photos depuis ton téléphone ou le fil familial.</p>}
              <ProgressiveList key={filter + id + 'photos'} items={visiblePhotos} size={12}>{(pagePhotos) => <div data-photos-album="" className="cascade mx-4 grid grid-cols-3 gap-2">
                {pagePhotos.map(p => <div key={tuiles.get(p.id) ?? p.id} data-glisse={tuiles.get(p.id) ?? p.id} className={`relative aspect-square overflow-hidden rounded-[16px] bg-remplissage transition-opacity duration-300 ${p.id.startsWith('envoi-') ? 'opacity-70' : ''}`}>
                  <button onClick={() => setViewer(photos.indexOf(p))} className="absolute inset-0 h-full w-full" aria-label={p.body ?? 'Ouvrir la photo'}><ImageSansTrou src={p.image_url} className="h-full w-full object-cover" /></button>
                  {peutSupprimer(p.author_id, me, state.family) && !p.id.startsWith('envoi-') && <button onClick={(e) => retirerVite(p, e.currentTarget)} className="presse absolute right-0 top-0 flex h-11 w-11 items-center justify-center" aria-label="Retirer cette photo de l’album"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-rouge shadow-carte"><Minus size={17} /></span></button>}
                </div>)}
                {!q && !visiblePhotos.length && <button onClick={() => setSheet({k:'photos'})} className="presse flex aspect-square flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed border-teinte/30 bg-teinte-doux text-teinte-fonce" aria-label="Ajouter des photos"><Plus size={28} /><span className="text-note font-semibold">Ajouter</span></button>}
              </div>}</ProgressiveList>
            </Bloc>}

            {showNotes && visibleNotes.length > 0 && <Bloc title="Notes">
              <ProgressiveList key={filter + id + 'notes'} items={visibleNotes} size={5}>{(pageNotes) => <div className="cascade space-y-2 px-4">{pageNotes.map(n => {
                const by = members.find(m => m.id === n.author_id)
                return <button key={n.id} data-retire={`souvenir:${n.id}`} onClick={() => { tap(); n.kind === 'dessin' ? setDrawingViewer(n) : setSheet({ k:'note', note:n }) }} className="presse ligne-glisse flex w-full items-start gap-3 rounded-groupe bg-carte p-4 text-left shadow-carte">
                  {/* une note dessinée : son dessin seul, posé sur le même papier crème qu'une note écrite */}
                  <span className="vignette flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[13px] bg-[#FFF5D7] text-[#AD7A13]">{n.kind === 'dessin' && n.image_url ? <DessinSurPapier src={n.image_url} className="h-full w-full" fond="bg-[#FFF5D7]" marge="p-1" /> : <NotebookPen size={20} />}</span>
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 block text-corps font-semibold">{n.title || (n.kind === 'dessin' ? 'Note dessinée' : 'Note sans titre')}</span><span className="mt-1 line-clamp-2 block whitespace-pre-line text-sous text-brume">{n.body}</span><span className="mt-2 flex items-center gap-1.5 text-note text-brume">{by && <Avatar m={by} size={18} />}<span className="truncate">{by?.display_name ?? 'Un proche'} · {ago(n.updated_at)}</span></span></span>
                  <ChevronRight size={16} className="fleche mt-2 shrink-0 text-brume" />
                </button>
              })}</div>}</ProgressiveList>
            </Bloc>}
            {(['audio','video'] as const).map(kind => { const entries = visibleMedia.filter(m => m.kind === kind); return entries.length > 0 && <Bloc key={kind} title={kind === 'audio' ? 'À écouter' : 'Vidéos'}>
              <ProgressiveList key={filter + id + kind} items={entries} size={5}>{(pageMedia) => <div className="cascade space-y-3 px-4">{pageMedia.map(m => <div key={m.id} data-glisse={m.id} data-retire={`souvenir:${m.id}`} className="rounded-groupe bg-carte p-4 shadow-carte">
                <div className="mb-3 flex items-center gap-2.5">{m.kind === 'audio' ? <Mic size={21} className="shrink-0 text-teinte" /> : <Video size={21} className="shrink-0 text-teinte" />}<span className="min-w-0 flex-1 truncate text-corps font-semibold">{m.title || (m.kind === 'audio' ? 'Un souvenir vocal' : 'Un souvenir vidéo')}</span>{peutSupprimer(m.author_id, me, state.family) && !m.id.startsWith('envoi-') && <button onClick={(e) => retirerVite(m, e.currentTarget)} aria-label={`Retirer ${m.title || 'ce souvenir'}`} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-remplissage text-rouge"><Minus size={19} /></button>}</div>
                {m.media_url ? m.kind === 'audio' ? <audio src={m.media_url} controls preload="metadata" className="w-full" /> : <div className="overflow-hidden rounded-[14px]"><LecteurVideo id={m.id} url={m.media_url} poster={null} /></div> : <p className="text-sous text-brume">Ce souvenir ne peut pas être chargé. Réessaie dans un instant.</p>}
                <p className="mt-2 text-note text-brume">Ajouté par {members.find(member => member.id === m.author_id)?.display_name ?? 'un proche'} · {ago(m.created_at)}</p>
              </div>)}</div>}</ProgressiveList>
            </Bloc> })}

          </div>
        </div>

      </div>

      {viewer !== null && photos.length > 0 && (
        <PhotoViewer photos={photos} start={Math.min(viewer, photos.length - 1)} folder={folder} onClose={() => setViewer(null)} />
      )}
      {drawingViewer && <PhotoViewer photos={[drawingViewer]} start={0} folder={folder} onClose={() => setDrawingViewer(null)} />}
      {sheet?.k === 'acces' && <QuiVoitAlbum folder={folder} onClose={() => setSheet(null)} />}
      {sheet?.k === 'evenement' && <ChoixEvenement folder={folder} onClose={() => setSheet(null)} />}
      {sheet?.k === 'photos' && <PhotosDuFil folder={folder} onClose={() => setSheet(null)} onSaved={() => { ajoute.current = true; setQuery(''); if (filter !== 'tout' && filter !== 'photos') setFilter('photos') }} />}
      {sheet?.k === 'media' && <SouvenirMedia folder={folder} kind={sheet.kind} onClose={() => setSheet(null)} onSaved={() => { ajoute.current = true; setQuery(''); if (sheet.k === 'media' && filter !== 'tout' && filter !== sheet.kind) setFilter(sheet.kind) }} />}
      {editor && <PhotoEditeur file={editor.file} initialDrawing={editor.kind === 'dessin'} initialCaption="" title={editor.kind === 'dessin' ? 'Une note dessinée' : 'Décorer la photo'} confirmLabel="Enregistrer dans l’album" onClose={() => setEditor(null)} onSend={async (blob, caption) => {
        const ok = await run(api => api.addFolderItem(folder,me.id,{kind:'dessin',blob,title:caption || 'Note dessinée'}))
        if (!ok) throw new Error('Ton image n’a pas été enregistrée. Réessaie.')
        setQuery(''); setFilter(editor.kind === 'dessin' ? 'notes' : 'photos'); setEditor(null)
      }} />}
      {sheet?.k === 'note' && <NoteSheet folder={folder} note={sheet.note} onClose={() => setSheet(null)} onSaved={() => { setQuery(''); setFilter('notes') }} />}
      {sheet?.k === 'renommer' && <RenameSheet folder={folder} onClose={() => setSheet(null)} />}
      {sheet?.k === 'couverture' && <CoverPicker folder={folder} onChoix={(url) => { setSheet(null); setACadrer(url) }} onClose={() => setSheet(null)} />}
      {aCadrer && (
        <Cadrage
          src={aCadrer}
          ratio={RATIO_COUVERTURE}
          titre="Cadrer la couverture"
          onClose={() => setACadrer(null)}
          onCadre={async (c: Cadre) => {
            try {
              const blob = await imageCadree(aCadrer, RATIO_COUVERTURE, c)
              if (await run((api) => api.setFolderCover(folder, { blob }))) setACadrer(null)
            } catch (err) {
              toast(errorText(err), 'err')
            }
          }}
        />
      )}
    </>
  )
}

/** Une partie du dossier (Photos, Notes…) : son titre seul, le nombre est déjà sous le nom de l’album. */
function Bloc({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section data-glisse={`bloc-${title}`} className="mt-6">
      <div className="mb-2.5 flex items-center gap-2 px-5">
        <h3 className="min-w-0 flex-1 font-rond text-titre3">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

// ═════════════════════════ Visionneuse ═════════════════════════

/** Une photo de l'album en grand. On passe de l'une à l'autre en glissant, comme dans Photos (Elisa, 19 déc. : « quand
 *  on passe de droite à gauche, pas fluide ») : les photos sont posées côte à côte sur un rail qui défile sous le doigt
 *  et s'arrête net sur chacune. Avant, seule la photo touchée suivait le doigt, puis la suivante apparaissait d'un coup
 *  au milieu. Tirer vers le bas la ferme, comme une photo en grand du fil. */
function PhotoViewer({ photos, start, onClose }: { photos: FolderItem[]; start: number; folder: Folder; onClose: () => void }) {
  const { retirerVite } = useRetirer()
  const { state } = useHome()
  const [i, setI] = useState(start)
  const rail = useRef<HTMLDivElement>(null)
  const g = useGlisserPourFermer(onClose)
  const idx = Math.max(0, Math.min(i, photos.length - 1))
  const p = photos[idx]
  // aller à une photo (flèches, clavier) : le rail y glisse
  const aller = (k: number) => {
    const r = rail.current
    if (!r) return
    const n = Math.max(0, Math.min(photos.length - 1, k))
    r.scrollTo({ left: n * r.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  // on ouvre sur la photo touchée, sans glisser jusqu'à elle
  useLayoutEffect(() => {
    const r = rail.current
    if (r) r.scrollLeft = start * r.clientWidth
  }, [start])
  // une photo retirée : on reste où l'on est (la suivante prend sa place), sans dépasser la dernière
  useLayoutEffect(() => {
    const r = rail.current
    if (!r || !r.clientWidth) return
    setI(Math.min(photos.length - 1, Math.round(r.scrollLeft / r.clientWidth)))
  }, [photos.length])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') aller(idx - 1)
      if (e.key === 'ArrowRight') aller(idx + 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  if (!p) return null
  const by = state.members.find((m) => m.id === p.author_id)
  const mine = p.author_id === state.me.id
  // le retirer : son auteur, ou la personne qui a créé la maison
  const retirable = peutSupprimer(p.author_id, state.me, state.family)

  const actions = async () => {
    const list = retirable ? [{ label: 'Retirer de l’album', destructive: true }] : []
    if (!list.length) return
    const k = await choisir({ actions: list })
    const label = list[k]?.label
    // le choix dans le menu suffit : plus de deuxième question (« Annuler », en haut, la rend)
    if (label === 'Retirer de l’album') {
      if (photos.length === 1) onClose()
      retirerVite(p)
    }
  }

  return (
    <div className="anim-fondu absolute inset-0 z-50 flex flex-col text-white" role="dialog" aria-modal="true" aria-label={photos.length > 1 ? `Photo ${idx + 1} sur ${photos.length}` : 'Photo'} {...g.gestes}>
      <div className="absolute inset-0 bg-black" style={g.fond} aria-hidden="true" />
      {/* (en tirant vers le bas, les boutons pâlissent avec le fond : il ne reste que la photo) */}
      <div className="relative flex items-center justify-between px-4" style={{ paddingTop: 'calc(var(--sat) + 8px)', ...g.fond }}>
        {retirable ? (
          <button onClick={actions} className="presse flex h-11 w-11 items-center justify-center rounded-full bg-white/15" aria-label="Options de la photo">
            <Ellipsis size={20} />
          </button>
        ) : (
          <span className="w-11" />
        )}
        <span className="text-sous font-semibold tabular-nums text-white/80">{idx + 1} sur {photos.length}</span>
        <button onClick={onClose} className="presse flex h-11 w-11 items-center justify-center rounded-full bg-white/15" aria-label="Fermer">
          <X size={20} strokeWidth={2.6} />
        </button>
      </div>
      <div
        ref={rail}
        className="no-bar relative flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        style={{ touchAction: 'pan-x', ...g.contenu }}
        onScroll={(e) => {
          const r = e.currentTarget
          const n = Math.round(r.scrollLeft / Math.max(1, r.clientWidth))
          if (n !== idx) setI(n)
        }}
      >
        {photos.map((x, k) => (
          // sa légende glisse avec elle : la photo garde sa taille d'une page à l'autre (rien ne saute en route)
          <div key={x.id} className="flex h-full w-full shrink-0 snap-center snap-always flex-col">
            <div className="relative min-h-0 flex-1">
              {x.image_url && (
                <img
                  src={x.image_url}
                  alt={x.body ?? ''}
                  draggable={false}
                  loading={Math.abs(k - start) <= 1 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="absolute inset-0 h-full w-full select-none object-contain"
                />
              )}
            </div>
            {x.body && <p className="line-clamp-6 shrink-0 px-5 pt-4 text-corps text-white/90">{x.body}</p>}
          </div>
        ))}
      </div>
      <div className="relative flex items-center gap-3 px-5 pt-3" style={{ paddingBottom: 'calc(var(--sab) + 18px)', ...g.fond }}>
        {by && <Avatar m={by} size={36} />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sous font-semibold">{mine ? 'Toi' : (by?.display_name ?? 'Ancien membre')}</p>
          <p className="truncate text-note text-white/65">{Ago(p.created_at)}</p>
        </div>
        {photos.length > 1 && (
          <div className="flex gap-1">
            <button disabled={idx === 0} onClick={() => aller(idx - 1)} className="presse flex h-10 w-10 items-center justify-center rounded-full bg-white/15 disabled:opacity-30" aria-label="Photo précédente">
              <ChevronLeft size={20} />
            </button>
            <button disabled={idx === photos.length - 1} onClick={() => aller(idx + 1)} className="presse flex h-10 w-10 items-center justify-center rounded-full bg-white/15 disabled:opacity-30" aria-label="Photo suivante">
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ═════════════════════════ Feuilles ═════════════════════════

function NoteSheet({ folder, note, onClose, onSaved }: { folder: Folder; note?: FolderItem; onClose: () => void; onSaved: () => void }) {
  const { retirer, apres } = useRetirer()
  const { state, run } = useHome()
  const [title, setTitle] = useState(note?.title ?? '')
  const [body, setBody] = useState(note?.body ?? '')
  const [busy, setBusy] = useState(false)
  const by = note && state.members.find((m) => m.id === note.author_id)
  const changed = title !== (note?.title ?? '') || body !== (note?.body ?? '')
  // toute la famille lit ; seule la personne qui l'a écrite la modifie (Elisa, 29 nov.)
  const modifiable = !note || peutModifier(note.author_id, state.me)
  const supprimable = !!note && peutSupprimer(note.author_id, state.me, state.family)
  // un album réservé : ceux qui le voient, pas toute la famille (15 déc.)
  const rienQueToi = folder.reserve && quiVoitAlbum(folder, state.folderMembers, state.members, state.me.id) === 'Rien que toi'
  const lecteurs = folder.reserve ? `Ceux qui voient l’album ${note ? 'peuvent' : 'pourront'}` : `Toute la famille ${note ? 'peut' : 'pourra'}`

  const save = async () => {
    if (busy || !modifiable || (!title.trim() && !body.trim())) return
    setBusy(true)
    const ok = note
      ? await run((api) => api.updateFolderItem(note.id, { title: title || null, body: body || null }))
      : await run((api) => api.addFolderItem(folder, state.me.id, { kind: 'note', title, body }))
    setBusy(false)
    if (ok) {
      success()
      onSaved()
      onClose()
    }
  }
  const auteur = by ? (by.id === state.me.id ? 'toi' : by.display_name) : 'la personne qui l’a écrite'
  const titreChamp = useFocusPose<HTMLInputElement>(!note)

  return (
    <Sheet
      title={note ? (modifiable ? 'Ta note' : 'Note') : 'Nouvelle note'}
      onClose={() => { if (!busy) onClose() }}
      tall
      footer={modifiable ? <Btn onClick={save} disabled={busy || (!title.trim() && !body.trim()) || (!!note && !changed)}>{busy ? 'Enregistrement…' : note ? 'Enregistrer' : 'Ajouter la note'}</Btn> : undefined}
    >
      <div className="groupe flex flex-col p-4">
        {modifiable ? (
          <>
            <input enterKeyHint="next" ref={titreChamp} className="bg-transparent font-rond text-titre2 outline-hidden placeholder:text-pale" placeholder="Titre" aria-label="Titre de la note" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
            <textarea
              className="mt-2 min-h-[34vh] flex-1 resize-none bg-transparent text-corps leading-[24px] outline-hidden placeholder:text-pale"
              placeholder="Liste, idée, recette, adresse…" aria-label="Contenu de la note"
              maxLength={4000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </>
        ) : (
          // la note d'un proche : à lire (on peut en copier le texte), pas à changer
          <>
            <h2 className="wrap-break-word font-rond text-titre2">{note?.title || 'Note sans titre'}</h2>
            <p className="mt-2 min-h-[34vh] select-text whitespace-pre-wrap wrap-break-word text-corps leading-[24px]">{note?.body}</p>
          </>
        )}
      </div>
      {note && (
        <p className="flex items-center gap-1.5 px-2 pt-2 text-note text-brume">
          {by && <Avatar m={by} size={18} />}
          {by ? (by.id === state.me.id ? 'Écrite par toi' : `Écrite par ${by.display_name}`) : 'Note'} · modifiée {ago(note.updated_at)}
        </p>
      )}
      <p className="px-2 pt-1 text-note text-brume">
        {rienQueToi ? 'L’album est privé : il n’y a que toi qui la vois.' : note ? `${lecteurs} la lire ; il n’y a que ${auteur} qui ${auteur === 'toi' ? 'peux' : 'peut'} la modifier.` : `${lecteurs} la lire ; il n’y a que toi qui pourras la modifier.`}
      </p>
      {supprimable && (
        <Btn
          kind="gris"
          className="mt-2 [&>button]:text-rouge!"
          onClick={async () => {
            const sienne = note!.author_id === state.me.id
            if (!(await confirmer({ title: 'Supprimer cette note ?', message: (sienne ? 'Elle disparaîtra pour tous les membres.' : `C’est la note de ${by?.display_name ?? 'un proche'} : elle disparaîtra pour tous les membres.`) + apres.replace('le restaurer', 'la restaurer'), confirm: 'Supprimer', destructive: true }))) return
            onClose()
            void retirer(note!)
          }}
        >
          <Trash2 size={17} /> Supprimer la note
        </Btn>
      )}
    </Sheet>
  )
}

/** Création d’un dossier indépendant. */
export function NewFolderSheet({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { state, run, toast, api } = useHome()
  const { me, members, family } = state
  const prives = useAlbumsPrives(api, state.folders)
  const [acces, setAcces] = useState<Acces>({ visibilite: 'famille', visible_par: [] })
  const [name, setName] = useState('')
  const nameId = useId()
  const [cover, setCover] = useState<Blob | null>(null)
  // la photo choisie, entière, et son cadrage : on peut la recadrer autant qu'on veut avant de créer l'album
  const [brut, setBrut] = useState<Blob | null>(null)
  const [cadre, setCadre] = useState<Cadre | undefined>(undefined)
  const [cadrer, setCadrer] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const preview = useMemo(() => (cover ? URL.createObjectURL(cover) : null), [cover])
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  const create = async () => {
    if (busy || !name.trim()) return
    setBusy(true)
    let id = ''
    const ok = await run(async (api) => {
      id = await api.createFolder(family.id, { name: name.trim(), parentId: null, ...accesEnvoye(acces, members) })
      if (cover) {
        const now = new Date().toISOString()
        const made: Folder = { id, family_id: family.id, parent_id: null, root_id: id, owner_id: me.id, name, cover_path: null, created_at: now, updated_at: now }
        await api.setFolderCover(made, { blob: cover })
      }
    })
    setBusy(false)
    if (ok && id) {
      success()
      onClose()
      onCreated(id)
    }
  }

  return (
    <Sheet title={'Nouvel album'} onClose={onClose} footer={<Btn onClick={create} disabled={busy} manque={!name.trim() ? 'le nom de l’album' : null} onManque={() => document.querySelector<HTMLInputElement>('[role=dialog] input')?.focus()}>{busy ? 'Création…' : 'Créer l’album'}</Btn>}>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            setBrut(await compressImage(f, 2400, 0.9))
            setCadre(undefined)
            setCadrer(true)
          } catch (err) {
            toast(errorText(err), 'err')
          }
        }}
      />

      <ChampRequis id={nameId} label="Nom de l’album" aide={prives ? undefined : 'Toute la famille le verra et pourra y ajouter des souvenirs.'} className="mb-5">
        <input enterKeyHint="done" id={nameId} required aria-describedby={`${nameId}-aide`} className={CHAMP_REQUIS} placeholder="Ex. : Vacances en famille" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      </ChampRequis>

      {/* la couverture telle qu'elle sera : on la choisit, puis on la cadre (et on peut la recadrer) */}
      <div className="relative w-full overflow-hidden rounded-[22px] shadow-carte" style={{ aspectRatio: String(RATIO_COUVERTURE) }}>
        <button onClick={() => apresClavier(() => input.current?.click())} className="presse absolute inset-0 block text-left" aria-label={cover ? 'Changer la couverture' : 'Ajouter une couverture'}>
          {preview ? <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <FolderCover folder={{ id: name || 'nouveau', name: name || '·' }} url={null} size="md" />}
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/45 to-transparent" />
        </button>
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap gap-2">
          <button onClick={() => apresClavier(() => input.current?.click())} className="presse verre pointer-events-auto flex h-11 items-center gap-1.5 rounded-full px-3.5 text-sous font-semibold text-encre">
            <ImagePlus size={17} strokeWidth={2.3} /> {cover ? 'Changer' : 'Ajouter une couverture'}
          </button>
          {brut && (
            <button onClick={() => { tap(); setCadrer(true) }} className="presse verre pointer-events-auto flex h-11 items-center gap-1.5 rounded-full px-3.5 text-sous font-semibold text-encre">
              <Crop size={17} strokeWidth={2.3} /> Cadrer
            </button>
          )}
        </div>
      </div>
      {prives && (
        <div className="mt-5">
          <p className="mb-1 px-1 text-sous font-bold">Qui le voit ?</p>
          <ChoixAcces album grand acces={acces} onChange={setAcces} members={members} moi={me.id} pour={null} disabled={busy} />
          <p className="mt-2 px-1 text-note text-brume">{ditAcces(acces)}</p>
        </div>
      )}
      {cadrer && brut && (
        <Cadrage
          src={brut}
          ratio={RATIO_COUVERTURE}
          titre="Cadrer la couverture"
          initial={cadre}
          onClose={() => { setCadrer(false); if (!cover) setBrut(null) }}
          onCadre={async (c) => {
            try {
              setCover(await imageCadree(brut, RATIO_COUVERTURE, c))
              setCadre(c)
              setCadrer(false)
            } catch (err) {
              toast(errorText(err), 'err')
            }
          }}
        />
      )}

    </Sheet>
  )
}

function RenameSheet({ folder, onClose }: { folder: Folder; onClose: () => void }) {
  const { run } = useHome()
  const [name, setName] = useState(folder.name)
  const champ = useFocusPose<HTMLInputElement>()
  return (
    <Sheet title="Renommer" onClose={onClose}>
      <ChampRequis id="renommer-dossier" label="Nom de l’album" aide="Les proches qui y ont accès verront le nouveau nom.">
        <input enterKeyHint="done" ref={champ} id="renommer-dossier" required aria-describedby="renommer-dossier-aide" className={CHAMP_REQUIS} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      </ChampRequis>
      <Btn
        className="mt-4"
        disabled={!name.trim() || name.trim() === folder.name}
        onClick={() => {
          // le nouveau nom tout de suite, la feuille se range ; la base suit
          const nom = name.trim()
          onClose()
          void run((api) => api.renameFolder(folder.id, nom), undefined, (st: FamilyState) => ({ ...st, folders: st.folders.map((f) => (f.id === folder.id ? { ...f, name: nom } : f)) }))
        }}
      >
        Enregistrer
      </Btn>
    </Sheet>
  )
}

function CoverPicker({ folder, onChoix, onClose }: { folder: Folder; onChoix: (url: string) => void; onClose: () => void }) {
  const { state } = useHome()
  const ids = subtreeIds(state.folders, folder.id)
  const photos = state.folderItems.filter((i) => i.kind === 'photo' && ids.has(i.folder_id)).sort((a, b) => b.created_at.localeCompare(a.created_at))
  return (
    <Sheet title="Choisir la couverture" onClose={onClose} tall>
      <p className="-mt-1 mb-3 px-1 text-note text-brume">Tu la cadreras juste après.</p>
      <div className="grid grid-cols-3 gap-[3px] overflow-hidden rounded-groupe">
        {photos.map((p) => (
          <button
            key={p.id}
            onClick={() => { tap(); if (p.image_url) onChoix(p.image_url) }}
            className="relative aspect-square bg-remplissage"
            aria-label="Utiliser cette photo"
          >
            {p.image_url && <img src={p.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            {folder.cover_path === p.image_path && (
              <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-teinte text-white ring-2 ring-white">
                <Check size={14} strokeWidth={3.2} />
              </span>
            )}
          </button>
        ))}
      </div>
    </Sheet>
  )
}
