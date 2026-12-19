// « Suppressions récentes » (Elisa, 27 novembre : une corbeille de 30 jours, comme dans Photos sur l'iPhone ; 30 nov. :
// les mots d'iOS, « Restaurer », « Supprimer définitivement », « 30 jours restants »). Ce que j'ai supprimé du fil ou
// des albums reste ici 30 jours : je peux le restaurer, ou le supprimer définitivement. Personne d'autre ne le voit
// (la base ne montre un élément supprimé qu'à la personne qui l'a supprimé : deleted_by).
import { BookImage, Check, ChevronLeft, FileText, MessageSquareQuote, PenLine, Trash2, Video } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { choisir, confirmer, Rond, Screen } from '../components/ui'
import { select, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Backend, Contenu, FamilyState, Folder, FolderItem, Jetable, Moment } from '../lib/types'

const JOUR = 86400000

type Ligne = {
  cle: string
  table: Jetable
  id: string
  at: string
  titre: string
  detail: string
  /** « cet album », « cette photo »… pour les questions ; « l'album », « la photo »… pour « Restaurer » */
  ce: string
  le: string
  /** la phrase de la suppression définitive */
  adieu: string
  image?: string | null
  icone: ReactNode
  /** remis : « Remis dans le fil », « Remis dans l'album »… */
  remis: string
  effacer: (api: Backend) => Promise<void>
}

const extrait = (t: string, n = 60) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t)

const pluriel = (n: number, un: string, des = `${un}s`) => `${n} ${n > 1 ? des : un}`
/** « 12 photos, 1 vidéo et 2 notes » ; rien s'il est vide */
export function ceQuIlContient(c?: Contenu) {
  if (!c) return ''
  const l = [c.photos && pluriel(c.photos, 'photo'), c.videos && pluriel(c.videos, 'vidéo'), c.notes && pluriel(c.notes, 'note')].filter(Boolean) as string[]
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : (l[0] ?? '')
}
const genreSouvenir = (k: FolderItem['kind']) =>
  k === 'photo' ? { ce: 'cette photo', le: 'la photo', f: true } : k === 'video' ? { ce: 'cette vidéo', le: 'la vidéo', f: true } : k === 'note' ? { ce: 'cette note', le: 'la note', f: true } : k === 'dessin' ? { ce: 'ce dessin', le: 'le dessin', f: false } : { ce: 'ce souvenir', le: 'le souvenir', f: false }

function lignes(st: FamilyState): { publications: Ligne[]; albums: Ligne[]; souvenirs: Ligne[] } {
  const j = st.jetes ?? { moments: [], folderItems: [], folders: [] }
  const nomAlbum = (id: string) => [...st.folders, ...j.folders].find((f) => f.id === id)?.name
  const publications = j.moments.map((m: Moment): Ligne => ({
    cle: `m-${m.id}`,
    table: 'moments',
    id: m.id,
    at: m.deleted_at!,
    titre: m.body?.trim() ? extrait(m.body.trim()) : m.video_path ? 'Une vidéo' : m.image_path ? 'Une photo' : m.sticker ? 'Un sticker' : 'Une publication',
    detail: m.poll_options?.length ? 'Sondage du fil' : 'Publication du fil',
    image: m.image_url ?? m.poster_url,
    icone: m.video_path ? <Video size={20} /> : <MessageSquareQuote size={20} />,
    ce: 'cette publication',
    le: 'la publication',
    adieu: 'Cette publication et ses commentaires seront définitivement supprimés.',
    remis: 'Publication restaurée',
    effacer: (api) => api.deleteMoment(m),
  }))
  const albums = j.folders.map((f: Folder): Ligne => ({
    cle: `f-${f.id}`,
    table: 'folders',
    id: f.id,
    at: f.deleted_at!,
    titre: f.name,
    detail: ceQuIlContient(f.contenu) || 'Album vide',
    image: f.cover_url,
    icone: <BookImage size={20} />,
    ce: 'cet album',
    le: 'l’album',
    adieu: ceQuIlContient(f.contenu) ? `Cet album et son contenu (${ceQuIlContient(f.contenu)}) seront définitivement supprimés.` : 'Cet album sera définitivement supprimé.',
    remis: 'Album restauré',
    effacer: (api) => api.deleteFolder(f),
  }))
  const souvenirs = j.folderItems.map((i: FolderItem): Ligne => ({
    ...(() => {
      const g = genreSouvenir(i.kind)
      return { ce: g.ce, le: g.le, adieu: `${g.ce[0].toUpperCase()}${g.ce.slice(1)} sera définitivement supprimé${g.f ? 'e' : ''}.` }
    })(),
    cle: `i-${i.id}`,
    table: 'folder_items',
    id: i.id,
    at: i.deleted_at!,
    titre: i.title?.trim() || (i.body?.trim() ? extrait(i.body.trim()) : i.kind === 'photo' ? 'Une photo' : i.kind === 'video' ? 'Une vidéo' : i.kind === 'dessin' ? 'Un dessin' : i.kind === 'note' ? 'Une note' : 'Un souvenir'),
    detail: nomAlbum(i.folder_id) ? `Dans « ${nomAlbum(i.folder_id)} »` : 'Dans un album',
    image: i.image_url,
    icone: i.kind === 'video' ? <Video size={20} /> : i.kind === 'note' ? <FileText size={20} /> : i.kind === 'dessin' ? <PenLine size={20} /> : <MessageSquareQuote size={20} />,
    remis: 'Restauré dans l’album',
    effacer: (api) => api.deleteFolderItem(i),
  }))
  const tri = (l: Ligne[]) => l.sort((a, b) => b.at.localeCompare(a.at))
  return { publications: tri(publications), albums: tri(albums), souvenirs: tri(souvenirs) }
}

/** Sans la ligne, dans les listes de la corbeille. */
const sans = (st: FamilyState, l: Ligne): FamilyState => {
  const j = st.jetes ?? { moments: [], folderItems: [], folders: [] }
  return {
    ...st,
    jetes: {
      moments: l.table === 'moments' ? j.moments.filter((x) => x.id !== l.id) : j.moments,
      folders: l.table === 'folders' ? j.folders.filter((x) => x.id !== l.id) : j.folders,
      folderItems: l.table === 'folder_items' ? j.folderItems.filter((x) => x.id !== l.id) : j.folderItems,
    },
  }
}

/** Remise à sa place, tout de suite à l'écran (la base suit). */
const remise = (st: FamilyState, l: Ligne): FamilyState => {
  const j = st.jetes ?? { moments: [], folderItems: [], folders: [] }
  const s = sans(st, l)
  if (l.table === 'moments') {
    const m = j.moments.find((x) => x.id === l.id)
    return m ? { ...s, moments: [{ ...m, deleted_at: null, deleted_by: null }, ...s.moments].sort((a, b) => b.created_at.localeCompare(a.created_at)) } : s
  }
  if (l.table === 'folder_items') {
    const i = j.folderItems.find((x) => x.id === l.id)
    return i && s.folders.some((f) => f.id === i.folder_id) ? { ...s, folderItems: [...s.folderItems, { ...i, deleted_at: null, deleted_by: null }] } : s
  }
  const f = j.folders.find((x) => x.id === l.id)
  return f ? { ...s, folders: [...s.folders, { ...f, deleted_at: null, deleted_by: null }] } : s
}

const IRREVERSIBLE = 'Cette action est irréversible.'

export function Corbeille({ onBack, retour = 'Albums' }: { onBack: () => void; retour?: string }) {
  const { state, run } = useHome()
  const { publications, albums, souvenirs } = lignes(state)
  const toutes = [...publications, ...albums, ...souvenirs]
  // choisir plusieurs éléments pour les restaurer ou les supprimer d'un coup
  const [choix, setChoix] = useState<Set<string> | null>(null)
  const choisies = toutes.filter((l) => choix?.has(l.cle))
  useEffect(() => {
    if (choix && toutes.length === 0) setChoix(null)
  }, [choix, toutes.length])
  // une page secondaire : la barre des onglets se range (et laisse la place à la barre de la sélection)
  useEffect(() => {
    document.documentElement.classList.add('sans-onglets')
    return () => document.documentElement.classList.remove('sans-onglets')
  }, [])

  const remettre = (l: Ligne) => {
    tap()
    void run((api) => api.restaurer(l.table, l.id), l.remis, (st: FamilyState) => remise(st, l))
  }
  const effacer = async (l: Ligne) => {
    if (!(await confirmer({ title: `Supprimer définitivement ${l.ce} ?`, message: `${l.adieu} ${IRREVERSIBLE}`, confirm: 'Supprimer définitivement', destructive: true }))) return
    void run((api) => l.effacer(api), undefined, (st: FamilyState) => sans(st, l))
  }
  const options = async (l: Ligne) => {
    tap()
    const i = await choisir({ title: `Que souhaites-tu faire de ${l.ce} ?`, actions: [{ label: `Restaurer ${l.le}` }, { label: 'Supprimer définitivement', destructive: true }] })
    if (i === 0) remettre(l)
    else if (i === 1) void effacer(l)
  }
  /** Ce que dit la confirmation : 1 élément, ou ces N éléments, et les albums qui partent avec leur contenu. */
  const phrase = (l: Ligne[]) => {
    const albumsDedans = l.filter((x) => x.table === 'folders').length
    const base = l.length === 1 ? l[0].adieu : `Ces ${l.length} éléments seront définitivement supprimés.`
    return `${base}${l.length > 1 && albumsDedans ? ` ${albumsDedans > 1 ? 'Les albums partent' : 'L’album part'} avec tout son contenu.` : ''} ${IRREVERSIBLE}`
  }
  const effacerTout = async (l: Ligne[], tout: boolean) => {
    tap()
    if (!l.length) return
    const titre = tout ? 'Supprimer définitivement tous les éléments ?' : l.length === 1 ? `Supprimer définitivement ${l[0].ce} ?` : `Supprimer définitivement ces ${l.length} éléments ?`
    if (!(await confirmer({ title: titre, message: phrase(l), confirm: tout ? 'Tout supprimer' : 'Supprimer définitivement', destructive: true }))) return
    setChoix(null)
    void run(
      async (api) => {
        for (const x of l) await x.effacer(api)
      },
      undefined,
      (st: FamilyState) => l.reduce((acc, x) => sans(acc, x), st),
    )
  }
  const remettreChoisies = () => {
    tap()
    const l = choisies
    setChoix(null)
    void run(
      async (api) => {
        for (const x of l) await api.restaurer(x.table, x.id)
      },
      l.length === 1 ? l[0].remis : `${l.length} éléments restaurés`,
      (st: FamilyState) => l.reduce((acc, x) => remise(acc, x), st),
    )
  }
  const basculer = (l: Ligne) => {
    select()
    setChoix((c) => {
      const n = new Set(c ?? [])
      if (n.has(l.cle)) n.delete(l.cle)
      else n.add(l.cle)
      return n
    })
  }

  const jours = (at: string) => Math.max(1, 30 - Math.floor((Date.now() - Date.parse(at)) / JOUR))
  const partie = (titre: string, l: Ligne[]) =>
    l.length > 0 && (
      <section className="mt-5 first:mt-0">
        <div className="mb-2 flex items-baseline justify-between px-5">
          <h2 className="text-note font-semibold uppercase tracking-wide text-brume">{titre}</h2>
          <span className="text-note text-brume">{titre === 'Albums' ? pluriel(l.length, 'album') : pluriel(l.length, 'élément')}</span>
        </div>
        <div className="mx-4 overflow-hidden rounded-groupe bg-carte shadow-carte">
          {l.map((x, k) => {
            const j = jours(x.at)
            const coche = !!choix?.has(x.cle)
            return (
              <div key={x.cle} className={`flex min-h-[72px] items-center gap-3 pl-3 pr-2 ${k ? 'border-t border-trait' : ''}`}>
                <button
                  onClick={() => (choix ? basculer(x) : void options(x))}
                  className="presse flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left"
                  aria-pressed={choix ? coche : undefined}
                >
                  {choix && (
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors ${coche ? 'bg-teinte text-white' : 'ring-2 ring-inset ring-pale'}`} aria-hidden="true">
                      {coche && <Check size={14} strokeWidth={3.2} />}
                    </span>
                  )}
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-teinte-doux text-teinte-fonce">
                    {x.image ? <img src={x.image} alt="" className="h-full w-full object-cover" /> : x.icone}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-corps font-semibold">{x.titre}</span>
                    {/* les derniers jours, en orange (le nombre est écrit : pas seulement la couleur) */}
                    <span className="block truncate text-note text-brume">
                      <span className={j < 7 ? 'font-semibold text-[#B4530A]' : ''}>{j <= 1 ? 'Dernier jour' : `${j} jours restants`}</span> · {x.detail}
                    </span>
                  </span>
                </button>
                {!choix && (
                  <button onClick={() => remettre(x)} className="presse flex h-11 shrink-0 items-center rounded-full bg-teinte-doux px-3.5 text-note font-bold text-teinte-fonce">
                    Restaurer
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </section>
    )

  return (
    <Screen
      title="Suppressions récentes"
      barreClasse="inset-x-[118px]"
      leading={
        <button onClick={() => { tap(); onBack() }} className="presse verre flex h-11 items-center gap-0.5 rounded-full pl-1.5 pr-3.5 text-appel font-semibold" aria-label={`Retour : ${retour}`}>
          <ChevronLeft size={22} strokeWidth={2.4} className="shrink-0" />
          {retour}
        </button>
      }
      trailing={
        toutes.length > 0 ? (
          <div className="flex items-center gap-2">
            <button onClick={() => { tap(); setChoix(choix ? null : new Set()) }} className="presse verre flex h-11 items-center rounded-full px-4 text-sous font-semibold text-teinte-fonce">
              {choix ? 'OK' : 'Sélectionner'}
            </button>
            {!choix && <Rond label="Tout supprimer définitivement" onClick={() => void effacerTout(toutes, true)}><Trash2 size={18} /></Rond>}
          </div>
        ) : undefined
      }
    >
      <p className="-mt-1 mb-5 px-5 text-sous text-brume">Ce que tu supprimes (publications, photos, albums) est conservé 30 jours avant d’être définitivement effacé. Il n’y a que toi qui peux le voir.</p>
      {toutes.length === 0 ? (
        <div className="flex flex-col items-center px-8 pt-8 text-center">
          <img src="./art/stickers/panda-serein.webp" alt="" className="anim-flotte h-24 w-24 object-contain" />
          <p className="mt-3 font-rond text-titre3">Rien à restaurer</p>
          <p className="mt-1 max-w-[290px] text-sous text-brume">Une publication, un souvenir ou un album supprimé t’attend ici pendant 30 jours.</p>
        </div>
      ) : (
        <div className={choix ? 'pb-28' : ''}>
          {partie('Publications', publications)}
          {partie('Albums', albums)}
          {partie('Dans les albums', souvenirs)}
        </div>
      )}
      {/* la sélection : restaurer ou supprimer définitivement ce qu'on a coché */}
      {choix && (
        <div className="anim-monte fixed inset-x-4 z-30 flex flex-col gap-2 rounded-[24px] bg-carte p-2 shadow-[0_12px_40px_-12px_rgba(36,16,110,0.35)]" style={{ bottom: 'calc(var(--sab) + 12px)' }} role="toolbar" aria-label="Ce qu’on a sélectionné">
          <div className="flex items-center justify-between px-2 pt-1">
            <span className="text-note font-semibold text-brume" aria-live="polite">{choisies.length ? `${pluriel(choisies.length, 'élément')} sélectionné${choisies.length > 1 ? 's' : ''}` : 'Touche les éléments à choisir'}</span>
            <button onClick={() => { select(); setChoix(choisies.length === toutes.length ? new Set() : new Set(toutes.map((l) => l.cle))) }} className="presse min-h-11 px-2 text-note font-semibold text-teinte-fonce">
              {choisies.length === toutes.length ? 'Tout désélectionner' : 'Tout sélectionner'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button disabled={!choisies.length} onClick={remettreChoisies} className="presse min-h-12 rounded-full bg-teinte-doux px-3 text-sous font-bold text-teinte-fonce disabled:opacity-40">
              Restaurer{choisies.length ? ` (${choisies.length})` : ''}
            </button>
            <button disabled={!choisies.length} onClick={() => void effacerTout(choisies, false)} className="presse min-h-12 rounded-full bg-[#FDECEE] px-3 text-sous font-bold text-rouge disabled:opacity-40">
              Supprimer{choisies.length ? ` (${choisies.length})` : ''}
            </button>
          </div>
        </div>
      )}
    </Screen>
  )
}
