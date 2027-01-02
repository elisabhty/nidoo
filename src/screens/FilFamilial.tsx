// Le fil réunit les publications de la maison et les ajouts aux albums, du plus récent au plus ancien.
import { MochiLa } from '../components/mochiVide'
import { locale } from '../langues/parole'
import { ArrowUp, BookmarkPlus, BookOpen, Camera, Link2, HandHelping, Pencil, PenLine, Laugh, Lightbulb, Video, ChartNoAxesColumn, Check, ChevronRight, Ellipsis, EyeOff, Heart, Images, MessageCircle, Mic, Plus, PartyPopper, Reply, Search, SlidersHorizontal, Smartphone, Smile, SmilePlus, Sparkles, Sun, UtensilsCrossed, X, House } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { formeDe, nomDePhoto, retenirForme, type Forme } from '../lib/formePhoto'
import { ouvrirChoixPhoto } from '../lib/phototheque'
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { filmerVideo, prendrePhoto } from '../components/appareil'
import { photoBlob } from '../components/folderSouvenirs'
import { PhotoEditeur } from '../components/photoEditeur'
import { PhotoEnGrand } from '../components/photoEnGrand'
import { DessinSurPapier } from '../components/dessinPapier'
import { QuestionSheet } from '../components/defis'
import { MotPage } from '../components/motmystere'
import { ComposeSheet } from '../components/sheets'
import { challengeOfDay, questionOfDay } from '../lib/data'
import { COULEURS_MOT, lireGrilleMot, sorteDeDefi, sortePourTous, type SorteDefi } from '../lib/defisFil'
import { grilleDuJour, motFini } from '../lib/parties'
import { StickerImg, StickerTray } from '../components/stickers'
import { Dictee, ecrireEnParlant, entendu, type Reconnaissance } from '../lib/dictee'
import { Art, Avatar, Btn, choisir, clavierRange, confirmer, Etage, focusSansDefiler, nomDuRetour, Page, type Retour, Rond, Screen, SearchField, Sheet, Switch, useHauteurQuiTient, montrerDans, Eclat, Nombre, Volet } from '../components/ui'
import { GuideMaison } from '../components/guideMaison'
import { QuiAReagi, ReactionImg, ToutesReactions, useReagir } from '../components/reactions'
import { ApercuVideo, CoupeVideo, useVideoAPreparer, VideoDuFil } from '../components/videos'
import { dureeEnMots, VIDEO_FIL_MAX_S } from '../lib/video'
import { estEmoji, lesPlusDonnees, motDe, RAPIDES, reaction } from '../lib/reactions'
import { choc, select, success, tap } from '../lib/haptic'
import { finDuPli, useRetraits } from '../lib/repentirs'
import { retirerConfirme, retirerSurPlace } from '../lib/retirer'
import { LigneRetiree, Repli } from '../components/gestes'
import { animationsCalmes, bravo } from '../lib/fete'
import { finirEntrees } from '../lib/mouvement'
import { ajusterChampCommentaire } from '../lib/champCommentaire'
import { useHome } from '../lib/store'
import { chargerLesEmojis, cleSticker, PERSO } from '../lib/stickers'
import { choisirSurWidgets, surWidgets } from '../lib/surWidgets'
import { apercuBrouillon, effacerBrouillon, garderBrouillon, lireBrouillons, surBrouillons, type Brouillon } from '../lib/brouillons'
import { apercuMedia, apercuPersonnalise, amorceLien, NOTES_LIEN, extraireLienMedia, liensMedia, masqueLienActuel, texteSansLien } from '../lib/lienMedia'
import { ApercuLienCompose, CarteLienFil } from '../components/CarteLienFil'
import { CarteVerdictFil } from '../components/carteVerdictFil'
import { lireVerdict } from '../lib/verdictFil'
import { CarteEnvieFil } from '../components/partagerEnvie'
import { lireEnvieFil } from '../lib/envieFil'
import { photosDe, type FamilyState, type Folder, type FolderItem, type Member, type Moment } from '../lib/types'
import { Ago, ago, compressImage, familyLabel, todayKey, uid } from '../lib/util'
import { AlbumsListe, FolderView, NewFolderSheet } from './Folders'
import { peutSupprimer } from '../lib/droits'
import { devinerUnivers, UNIVERS } from '../lib/envies'
import { GarderEnvieSheet } from '../components/boiteEnvies'
import { useDemandeAlbum } from '../lib/demandes'
import { accesAlbum } from '../lib/accesAlbums'
import { MarqueReserve } from '../components/accesAlbum'
import { BordRetour } from '../components/bordRetour'
import { insecable, Sondage, SondageCompose, Texte, Vocal, type NouvelEnvoi } from './Moments'
import { CompteurEtoiles } from '../components/stars'
import { DrawSheet } from '../components/planche'

// ═════════════════════════ L'onglet : le fil, la liste des albums, un album ═════════════════════════

type Vue = { k: 'fil' } | { k: 'albums' } | { k: 'album'; id: string; depuis: 'fil' | 'albums' | 'evenement' }
type RaccourciFil = { id: string; retour?: string; onClose: () => void; onFil: () => void }
const NIVEAU = { fil: 0, albums: 1, album: 2 }
const cleVue = (v: Vue) => (v.k === 'album' ? `album:${v.id}` : v.k)

export default function FilFamilial({ raccourci, retour }: { raccourci?: RaccourciFil; /** un album ouvert depuis son événement : où ramène son bouton */ retour?: Retour }) {
  const { state } = useHome()
  const [vue, setVue] = useState<Vue>({ k: 'fil' })
  const album = vue.k === 'album' && state.folders.some((f) => f.id === vue.id) ? vue : null
  const liste = vue.k === 'albums' || album?.depuis === 'albums'
  // les albums, puis un album : des pages qui se poussent et se retirent, comme partout sur iPhone (21 déc. : ils
  // remplaçaient le fil d'un coup). Celle qu'on quitte reste là le temps de s'en aller.
  const [quitte, setQuitte] = useState<{ vue: Vue; sens: 'pousse' | 'retire' } | null>(null)
  const finQuitte = useRef(0)
  useEffect(() => () => window.clearTimeout(finQuitte.current), [])
  const aller = (v: Vue) => {
    const d: Vue = vue.k === 'album' && !album ? { k: 'fil' } : vue
    if (cleVue(v) !== cleVue(d) && !animationsCalmes()) {
      setQuitte({ vue: d, sens: NIVEAU[v.k] > NIVEAU[d.k] ? 'pousse' : 'retire' })
      window.clearTimeout(finQuitte.current)
      finQuitte.current = window.setTimeout(() => setQuitte(null), 400)
    }
    setVue(v)
  }
  // la page qui arrive est là tout de suite, entière : ses cartes ne rejouent pas leur entrée pendant qu'elle glisse
  const vues = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = quitte && vues.current?.querySelector(':scope > .onglet-arrive')
    if (el) [...el.children].forEach(finirEntrees)
  }, [quitte])
  const ouvrirAlbum = (id: string) => {
    if (raccourci) setVue({ k: 'album', id, depuis: 'fil' })
    else aller({ k: 'album', id, depuis: 'fil' })
    raccourci?.onFil()
  }
  // l'album d'un événement, demandé depuis sa fiche ; celui qu'on regarde déjà garde son chemin de retour
  useDemandeAlbum((id) => setVue((v) => (v.k === 'album' && v.id === id ? v : { k: 'album', id, depuis: 'evenement' })))
  // revenir à l'événement, tant qu'on n'est pas reparti par la barre du bas ; sinon au fil
  const versEvenement = album?.depuis === 'evenement' ? retour : undefined
  const quitterAlbum = () => {
    if (!versEvenement) return aller(album?.depuis === 'albums' ? { k: 'albums' } : { k: 'fil' })
    versEvenement.aller()
    // l'album reste là pendant que sa page glisse dehors
    window.setTimeout(() => setVue((v) => (v.k === 'album' && v.id === album!.id ? { k: 'fil' } : v)), 420)
  }
  const vueRaccourci = raccourci ? {
    ...raccourci,
    onFil: () => {
      setVue({ k: 'fil' })
      raccourci.onFil()
    },
  } : undefined
  // toucher l'onglet Fil quand on y est déjà : on revient au fil (comme sur l'iPhone)
  const allerAuFil = useRef(() => {})
  allerAuFil.current = () => aller({ k: 'fil' })
  useEffect(() => {
    const f = (e: Event) => (e as CustomEvent<string>).detail === 'fil' && allerAuFil.current()
    window.addEventListener('nidoo:onglet', f)
    return () => window.removeEventListener('nidoo:onglet', f)
  }, [])
  // le fil (et la liste des albums) restent là, cachés, pendant qu'on regarde un album : au retour, on retrouve
  // l'endroit où l'on était
  const passe = raccourci ? null : quitte
  const ici = raccourci || (vue.k === 'album' && !album) ? 'fil' : cleVue(vue)
  const part = passe ? cleVue(passe.vue) : null
  const classe = (k: string) => `h-full ${!passe ? '' : k === ici ? 'onglet-arrive' : k === part ? 'onglet-part' : ''}`
  const cachee = (k: string) => k !== ici && k !== part
  const avantIci = album?.depuis === 'albums' ? 'albums' : 'fil'
  const vueDe = (k: string) => vues.current?.querySelector<HTMLElement>(`:scope > [data-vue="${k}"]`)
  // (l'album qu'on quitte : le même, s'il existe encore)
  const albums = [album, passe?.vue.k === 'album' && state.folders.some((f) => f.id === (passe.vue as { id: string }).id) ? passe.vue : null]
    .filter((a, i, l): a is Extract<Vue, { k: 'album' }> => !!a && l.findIndex((x) => x?.id === a.id) === i)
  return (
    <div ref={vues} className="nidoo-vues relative h-full" data-sens={passe?.sens} data-sans-place="ici">
      <div data-vue="fil" className={classe('fil')} hidden={cachee('fil')}>
        <Fil onAlbum={ouvrirAlbum} onAlbums={() => aller({ k: 'albums' })} raccourci={vueRaccourci} />
      </div>
      {(liste || part === 'albums') && (
        <div key="albums" data-vue="albums" className={classe('albums')} hidden={cachee('albums')}>
          <AlbumsListe onOpen={(id) => aller({ k: 'album', id, depuis: 'albums' })} onBack={() => aller({ k: 'fil' })} />
        </div>
      )}
      {albums.map((a) => (
        <div key={cleVue(a)} data-vue={cleVue(a)} className={classe(cleVue(a))} hidden={cachee(cleVue(a))}>
          <FolderView id={a.id} retour={versEvenement ? nomDuRetour(versEvenement) : a.depuis === 'albums' ? 'Albums' : 'Le fil'} onBack={quitterAlbum} />
        </div>
      ))}
      {/* revenir en glissant depuis le bord gauche, d'un album ou de la liste des albums */}
      {!raccourci && !passe && ici !== 'fil' && !versEvenement && (
        <BordRetour page={() => vueDe(ici)} dessous={() => vueDe(avantIci)} onRetour={() => setVue(avantIci === 'albums' ? { k: 'albums' } : { k: 'fil' })} />
      )}
    </div>
  )
}

// ═════════════════════════ Ce que montre le fil ═════════════════════════

/** Ce qu'on a mis dans un album un même jour, par une ou plusieurs personnes : une seule carte (21 déc. : trois cartes
 *  « Surprise pour Mamie » à la suite, une par petit mot, remplissaient le fil). `auteurs` : du plus récent au plus ancien. */
type Ajout = { id: string; folder: Folder; auteurs: Member[]; items: FolderItem[]; at: string }
type Entree = { k: 'post'; id: string; at: string; mo: Moment } | { k: 'album'; id: string; at: string; a: Ajout }
type Filtre = 'tout' | 'photos' | 'videos' | 'sondages' | 'defis' | 'albums'

function ajoutsAlbums(items: FolderItem[], folders: Folder[], members: Member[]): Ajout[] {
  const tries = [...items].sort((a, b) => b.created_at.localeCompare(a.created_at))
  const ajouts: Ajout[] = []
  for (const i of tries) {
    const folder = folders.find((f) => f.id === i.folder_id)
    // une photo du fil gardée dans un album est déjà dans le fil : on ne la montre pas deux fois
    if (!folder || i.source_moment_id) continue
    const auteur = members.find((m) => m.id === i.author_id)
    const deja = ajouts.find((a) => a.folder.id === i.folder_id && todayKey(new Date(a.at)) === todayKey(new Date(i.created_at)))
    if (deja) {
      deja.items.push(i)
      if (auteur && !deja.auteurs.some((m) => m.id === auteur.id)) deja.auteurs.push(auteur)
    } else ajouts.push({ id: `album-${i.id}`, folder, auteurs: auteur ? [auteur] : [], items: [i], at: i.created_at })
  }
  return ajouts
}

const sansAccents = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** « a ajouté 3 photos à », « a écrit une note dans »… */
function ceQuIlAFait(items: FolderItem[]) {
  const n = items.length
  const sortes = new Set(items.map((i) => i.kind))
  if (sortes.size > 1) return `a ajouté ${n} souvenirs à`
  const k = items[0].kind
  if (k === 'photo') return n > 1 ? `a ajouté ${n} photos à` : 'a ajouté une photo à'
  if (k === 'note') return n > 1 ? `a écrit ${n} notes dans` : 'a écrit une note dans'
  if (k === 'dessin') return n > 1 ? `a dessiné ${n} notes dans` : 'a dessiné une note dans'
  if (k === 'audio') return n > 1 ? `a ajouté ${n} vocaux à` : 'a ajouté un vocal à'
  if (k === 'video') return n > 1 ? `a ajouté ${n} vidéos à` : 'a ajouté une vidéo à'
  return 'a écrit dans'
}

// ═════════════════════════ Le fil ═════════════════════════

function Fil({ onAlbum, onAlbums, raccourci }: { onAlbum: (id: string) => void; onAlbums: () => void; raccourci?: RaccourciFil }) {
  const { state, run } = useHome()
  const { me, members, moments, folders, folderItems, folderMembers } = state
  const peutCommenter = !!state.commentaires
  const [filtre, setFiltre] = useState<Filtre>('tout')
  const [discussion, setDiscussion] = useState<string | null>(null)
  const [chercher, setChercher] = useState(false)
  const [recherche, setRecherche] = useState('')
  const [compose, setCompose] = useState<null | { fichier?: File; video?: File; brouillon?: Brouillon; outil?: 'lien' | 'sticker'; dicter?: boolean }>(null)
  // les brouillons de cette personne (gardés sur ce téléphone), en haut du fil
  const [brouillons, setBrouillons] = useState<Brouillon[]>([])
  useEffect(() => {
    let vivant = true
    const lire = () => void lireBrouillons(state.family.id, state.me.id).then((b) => vivant && setBrouillons(b))
    lire()
    const fin = surBrouillons(lire)
    // les émojis du tiroir, chargés d'avance : ils sont là dès qu'on l'ouvre
    const t = window.setTimeout(() => chargerLesEmojis(), 1200)
    return () => {
      vivant = false
      fin()
      window.clearTimeout(t)
    }
  }, [state.family.id, state.me.id])
  const reprendreBrouillon = async () => {
    tap()
    if (brouillons.length === 1) return setCompose({ brouillon: brouillons[0] })
    const liste = brouillons.slice(0, 8)
    const i = await choisir({ title: 'Tes brouillons', message: 'Tes brouillons restent sur cet appareil. Ils sont visibles uniquement par toi.', actions: liste.map((b) => ({ label: `${apercuBrouillon(b)} · ${ago(new Date(b.at).toISOString())}` })) })
    if (i >= 0 && liste[i]) setCompose({ brouillon: liste[i] })
  }
  // depuis : ouvert depuis une nouvelle publication, qui attend dessous (fermer le sondage y ramène)
  const [sondage, setSondage] = useState<{ question: string; photo?: Blob; masque?: string | null; depuis?: boolean } | null>(null)
  const [commentaires, setCommentaires] = useState<{ id: string; ecrire: boolean; repondre?: string } | null>(null)
  // un défi du jour ouvert depuis le fil (« À toi » sur la carte d'un proche)
  const [defi, setDefi] = useState<SorteDefi | null>(null)
  // la photo en grand, et ses voisines (une publication de plusieurs photos : on glisse de l'une à l'autre)
  const [plein, setPleinEtat] = useState<{ urls: string[]; i: number } | null>(null)
  const setPlein = (url: string, toutes?: string[]) => setPleinEtat({ urls: toutes?.length ? toutes : [url], i: Math.max(0, (toutes ?? [url]).indexOf(url)) })
  // les feuilles des réactions (toutes les réactions, qui a réagi) : au niveau de l'écran, pas dans la carte
  const [reactionsDe, setReactionsDe] = useState<string | null>(null)
  const [quiDe, setQuiDe] = useState<string | null>(null)
  const reagirSur = useReagir()
  // un nouvel album ; avec la photo d'une publication à y garder, quand on le crée depuis « Garder »
  const [nouvelAlbum, setNouvelAlbum] = useState<null | { garder?: Moment }>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const filmerInput = useRef<HTMLInputElement>(null)

  // les commentaires, sous leur publication (du plus ancien au plus récent)
  // (celui qu'on vient de supprimer n'y est déjà plus ; dans la discussion, « Annuler » peut encore le rendre)
  const retraits = useRetraits()
  const coms = useMemo(() => {
    const par = new Map<string, Moment[]>()
    for (const m of moments) if (m.reply_to && !retraits.has(`commentaire:${m.id}`)) par.set(m.reply_to, [...(par.get(m.reply_to) ?? []), m])
    for (const l of par.values()) l.sort((a, b) => a.created_at.localeCompare(b.created_at))
    return par
  }, [moments, retraits])
  const entrees = useMemo<Entree[]>(() => {
    // (un défi gardé dans le défi du jour n'y paraît pas)
    const posts: Entree[] = moments.filter((m) => !m.reply_to && !m.hors_fil).map((mo) => ({ k: 'post', id: mo.id, at: mo.created_at, mo }))
    // ce que je mets dans un album privé n'est pas une nouvelle à me montrer : il ne passe pas par le fil
    const aPartager = folders.filter((f) => accesAlbum(f, folderMembers, members).visibilite !== 'prive')
    const albums: Entree[] = ajoutsAlbums(folderItems, aPartager, members).map((a) => ({ k: 'album', id: a.id, at: a.at, a }))
    return [...posts, ...albums].sort((x, y) => y.at.localeCompare(x.at))
  }, [moments, folderItems, folders, folderMembers, members])

  const passe = (e: Entree, f: Filtre) =>
    f === 'tout' ||
    (e.k === 'post'
      ? f === 'photos' ? photosDe(e.mo).length > 0 : f === 'videos' ? !!e.mo.video_path : f === 'sondages' ? !!e.mo.poll_options?.length : f === 'defis' ? !!sorteDeDefi(e.mo.challenge) : false
      : f === 'albums' || (f === 'photos' && e.a.items.some((i) => i.kind === 'photo')) || (f === 'videos' && e.a.items.some((i) => i.kind === 'video')))
  const q = sansAccents(recherche.trim())
  const nomDe = (id: string | null | undefined) => members.find((m) => m.id === id)?.display_name ?? ''
  const trouve = (e: Entree) => {
    if (!q) return true
    const textes =
      e.k === 'post'
        ? [e.mo.body, e.mo.challenge, nomDe(e.mo.member_id), ...(coms.get(e.mo.id) ?? []).flatMap((c) => [c, ...(coms.get(c.id) ?? [])]).map((c) => c.body)]
        : [e.a.folder.name, ...e.a.auteurs.map((m) => m.display_name), ...e.a.items.flatMap((i) => [i.title, i.body])]
    return textes.some((t) => sansAccents(t ?? '').includes(q))
  }
  const visibles = entrees.filter((e) => (chercher ? !!q && trouve(e) : passe(e, filtre)))
  // les filtres : « Tout », puis seulement ce que le fil contient (et celui qu'on regarde). Plus de « Vocaux » : on
  // ne peut plus en publier depuis le 27 novembre (Elisa, 29 nov.) ; ceux d'avant s'écoutent toujours dans « Tout »
  const filtres = ([
    ['tout', 'Tout le fil'],
    ['photos', 'Photos'],
    ['videos', 'Vidéos'],
    ['sondages', 'Sondages'],
    // les défis partagés : défi photo, question du jour, mot mystère (Elisa, 4 déc.)
    ['defis', 'Défis'],
    ['albums', 'Ajouts aux albums'],
  ] as const).filter(([k]) => k === 'tout' || k === filtre || entrees.some((e) => passe(e, k)))

  const labelFiltre = filtres.find(([k]) => k === filtre)?.[1]
  const choisirFiltre = async () => {
    tap()
    const choix = await choisir({
      title: 'Afficher dans le fil',
      actions: filtres.map(([k, label]) => ({ label: k === filtre ? `${label} · affiché` : label })),
    })
    const selection = filtres[choix]?.[0]
    if (selection && selection !== filtre) setFiltre(selection)
  }

  // ── de nouvelles publications pendant qu'on lit plus bas : une pastille pour remonter
  const racine = useRef<HTMLDivElement>(null)
  const rechercheBouton = useRef<HTMLDivElement>(null)
  const connues = useRef<Set<string> | null>(null)
  if (!connues.current) connues.current = new Set(entrees.map((e) => e.id))
  const [nouvelles, setNouvelles] = useState(0)
  const boite = () => racine.current?.closest('.overflow-y-auto') as HTMLElement | null
  useEffect(() => {
    if (attendue.current && Date.now() - attendue.current < 20000) {
      const mienne = entrees.find((e) => e.k === 'post' && e.mo.member_id === me.id && !connues.current!.has(e.id))
      if (mienne) {
        attendue.current = 0
        setArrivee(mienne.id)
        setMasquee(mienne.id)
      }
    }
    const neuves = entrees.filter((e) => !connues.current!.has(e.id) && (e.k === 'post' ? e.mo.member_id !== me.id : !e.a.items.every((i) => i.author_id === me.id)))
    entrees.forEach((e) => connues.current!.add(e.id))
    if (!neuves.length) return
    if ((boite()?.scrollTop ?? 0) > 320) setNouvelles((n) => n + neuves.length)
  }, [entrees, me.id])
  useEffect(() => {
    const b = boite()
    if (!b) return
    const f = () => b.scrollTop < 120 && setNouvelles(0)
    b.addEventListener('scroll', f, { passive: true })
    return () => b.removeEventListener('scroll', f)
  }, [])
  const enHaut = () => {
    tap()
    setNouvelles(0)
    boite()?.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  // la publication qu'on vient d'envoyer : on la reconnaît à son arrivée, pour qu'elle se pose avec un halo
  // elle reste cachée tant que la feuille est ouverte, puis se déplie en haut du fil une fois la feuille redescendue
  const attendue = useRef(0)
  const [arrivee, setArrivee] = useState<string | null>(null)
  const [masquee, setMasquee] = useState<string | null>(null)
  useEffect(() => {
    if (!arrivee || masquee) return
    const t = window.setTimeout(() => setArrivee(null), 3000)
    return () => window.clearTimeout(t)
  }, [arrivee, masquee])
  const devoiler = () => {
    setMasquee(null)
    // le fil ne remonte plus tout en haut : la publication elle-même l'amène jusqu'à elle (voir Publication)
    setFiltre('tout')
    setRecherche('')
    setChercher(false)
  }

  // ── une photo : la prendre (l'appareil de Nidoo) ou la choisir, puis l'écrire
  const ajouterPhoto = async () => {
    tap()
    const i = await choisir({ title: 'Une photo', actions: [{ label: 'Prendre une photo' }, { label: 'Choisir dans la photothèque', fichier: photoInput }] })
    if (i === 1) return photoInput.current?.click()
    if (i !== 0) return
    const r = await prendrePhoto({ titre: 'Une photo pour le fil', galerie: true })
    if (r instanceof File) setCompose({ fichier: r })
    else if (r === 'galerie') ouvrirChoixPhoto(photoInput.current)
    else if (r === 'natif') photoInput.current?.click()
  }

  // ── une vidéo : la filmer (l'appareil de Nidoo) ou la choisir ; elle est préparée pendant qu'on écrit
  const ajouterVideo = async () => {
    tap()
    const i = await choisir({ title: 'Une vidéo', message: `${dureeEnMots(VIDEO_FIL_MAX_S)} au plus : tu choisis le passage à garder.`, actions: [{ label: 'Filmer une vidéo' }, { label: 'Choisir dans la photothèque', fichier: videoInput }] })
    if (i === 1) return videoInput.current?.click()
    if (i !== 0) return
    const r = await filmerVideo({ titre: 'Une vidéo pour le fil', galerie: true, maxS: VIDEO_FIL_MAX_S })
    if (r instanceof File) setCompose({ video: r })
    else if (r === 'galerie') videoInput.current?.click()
    else if (r === 'natif') filmerInput.current?.click()
  }

  const commentairesDe = commentaires ? moments.find((m) => m.id === commentaires.id && !m.reply_to) : undefined
  const publicationVisee = raccourci && moments.find((m) => m.id === raccourci.id && !m.reply_to && !m.hors_fil && members.some((membre) => membre.id === m.member_id))
  const auteurVise = publicationVisee && publicationVisee.member_id !== me.id ? members.find((m) => m.id === publicationVisee.member_id) : undefined
  const [repondreA, setRepondreA] = useState<string | null>(null)
  const cartePublication = (mo: Moment, depuisMaison = false) => {
    const commentaires = coms.get(mo.id) ?? []
    return (
      <Publication
        key={mo.id}
        arrivee={!depuisMaison && arrivee === mo.id}
        entiere={depuisMaison || (chercher && !!q)}
        mo={mo}
        coms={commentaires}
        nbReponses={commentaires.reduce((n, c) => n + (coms.get(c.id)?.length ?? 0), 0)}
        peutCommenter={peutCommenter}
        discussionOuverte={discussion === mo.id}
        onDiscussion={(ouverte) => setDiscussion(ouverte ? mo.id : null)}
        onPhoto={setPlein}
        onCommentaires={(repondre) => setCommentaires({ id: mo.id, ecrire: !!repondre, repondre })}
        onNouvelAlbum={() => setNouvelAlbum({ garder: mo })}
        onToutes={() => setReactionsDe(mo.id)}
        onQui={() => setQuiDe(mo.id)}
        onDefi={setDefi}
      />
    )
  }
  const fermerRecherche = () => {
    setChercher(false)
    setRecherche('')
    requestAnimationFrame(() => rechercheBouton.current?.querySelector('button')?.focus({ preventScroll: true }))
  }

  const ouvrirRaccourciRecherche = (cible: 'photos' | 'sondages' | 'albums') => {
    tap()
    racine.current?.querySelector<HTMLInputElement>('input[type="search"]')?.blur()
    setChercher(false)
    setRecherche('')
    if (cible === 'albums') onAlbums()
    else setFiltre(cible)
    boite()?.scrollTo({ top: 0 })
  }

  // les feuilles vont après l'écran, pas dedans : dans la zone qui défile, elles se décaleraient avec le fil
  return (
    <>
    <div className="fil-principal h-full" hidden={!!raccourci}>
    <Screen
      principal
      title="Le fil"
      // (trois boutons à droite : sur un tout petit écran ou en texte agrandi, le titre se réduit au lieu de passer dessous)
      titreClasse="pr-[190px]! max-[359px]:pr-[182px]!"
      // aligné à gauche, là où est le grand titre : jamais coupé par les boutons, même sur un petit iPhone
      barreClasse="left-5 right-[190px] text-left!"
      // les étoiles de la maison : écrire dans le fil en rapporte, elles y volent (Elisa, 19 déc.)
      trailing={<>
        <CompteurEtoiles />
        <div ref={rechercheBouton}>
          <Rond label="Rechercher dans le fil" onClick={() => {
            tap()
            racine.current?.closest('.overflow-y-auto')?.scrollTo({ top: 0 })
            setChercher(true)
            racine.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus()
          }}><Search size={20} /></Rond>
        </div>
        <GuideMaison sujet="fil" />
      </>}
    >
      <div ref={racine}>
        <input
          ref={photoInput}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) setCompose({ fichier: f })
          }}
        />
        {[videoInput, filmerInput].map((ref, k) => (
          <input
            key={k}
            ref={ref}
            type="file"
            accept="video/*"
            {...(k ? { capture: 'environment' as const } : {})}
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) setCompose({ video: f })
            }}
          />
        ))}
        {chercher && <>
          <SearchField
            autoFocus
            value={recherche}
            onChange={setRecherche}
            placeholder="Un mot, un album…"
            label="Rechercher dans le fil"
            onAnnuler={fermerRecherche}
          />
          <p role="status" className="-mt-2 px-5 text-note font-semibold text-brume">
            {q ? `${visibles.length} résultat${visibles.length > 1 ? 's' : ''} dans le fil` : 'Recherche dans les publications, les commentaires et les ajouts aux albums.'}
          </p>
          {!q && (
            <section className="mx-5 mt-5 space-y-2" aria-label="Raccourcis de recherche">
              <h2 className="text-note font-semibold text-brume">Raccourcis</h2>
              <div className="flex flex-wrap gap-2">
                {([
                  ['photos', 'Photos', Images],
                  ['sondages', 'Sondages', ChartNoAxesColumn],
                  ['albums', 'Albums', BookOpen],
                ] as const).map(([cible, label, Icone]) => (
                  <button key={cible} type="button" onClick={() => ouvrirRaccourciRecherche(cible)} className="presse inline-flex min-h-11 items-center gap-1.5 rounded-full bg-carte px-3.5 py-2 text-sous font-semibold text-encre shadow-carte">
                    <Icone size={17} strokeWidth={2.2} className="shrink-0 text-teinte-fonce" aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>
            </section>
          )}
        </>}

        {/* publier : « Qu'as-tu envie de partager ? » (Elisa, 30 nov. : court, sur une ligne même sur un petit écran), et
            les raccourcis */}
        {!chercher && (
          <section className="fil-carte mx-4 p-4" aria-label="Publier">
            {/* tout sur une ligne, même sur un petit écran. Le micro est dans le champ, au bout (Elisa, 14 déc.) : un seul
                bloc « écrire ou dicter », comme dans une messagerie, et la phrase a plus de place. Deux boutons côte à
                côte dans le même cadre (pas l'un dans l'autre) : toucher la phrase ouvre l'écriture, le micro la dictée. */}
            <div className="flex items-center gap-2.5">
              <span className="shrink-0 max-[360px]:hidden"><Avatar m={me} size={36} /></span>
              <div className="fil-champ flex min-h-12 min-w-0 flex-1 items-center rounded-full border border-trait bg-carte pr-1">
                <button
                  type="button"
                  onClick={() => (tap(), setCompose({}))}
                  className="fil-champ-texte flex min-h-12 min-w-0 flex-1 items-center rounded-l-full py-2 pl-4 pr-1 text-left text-[clamp(13px,3.7vw,15.5px)] text-brume"
                >
                  <span className="fil-invite min-w-0 truncate">Qu’as-tu envie de partager{'\u00A0'}?</span>
                </button>
                {/* dicter sa publication (Elisa, 30 nov. : le micro des courses, « à ce niveau » aussi). La zone à toucher
                    garde 44 px ; la pastille dessinée est plus petite pour tenir dans le champ. */}
                <button type="button" onClick={() => (tap(), setCompose({ dicter: true }))} aria-label="Dicter une publication" className="fil-micro flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-teinte-fonce">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teinte-doux"><Mic size={18} strokeWidth={2.4} /></span>
                </button>
              </div>
            </div>
            <div className={`mt-1 grid gap-1 pt-1 ${state.videos ? 'grid-cols-5' : 'grid-cols-4'}`}>
              <Raccourci teinte="vert" icone={<Images size={18} strokeWidth={2.3} />} label="Photo" onClick={() => void ajouterPhoto()} />
              {state.videos && <Raccourci teinte="corail" icone={<Video size={19} strokeWidth={2.3} />} label="Vidéo" onClick={() => void ajouterVideo()} />}
              <Raccourci teinte="miel" icone={<Smile size={19} />} label="Sticker" onClick={() => (tap(), setCompose({ outil: 'sticker' }))} />
              <Raccourci teinte="violet" icone={<Link2 size={19} />} label="Lien" onClick={() => (tap(), setCompose({ outil: 'lien' }))} />
              <Raccourci teinte="rose" icone={<ChartNoAxesColumn size={17} strokeWidth={2.6} />} label="Sondage" onClick={() => { tap(); setSondage({ question: '' }) }} />
            </div>
            {/* une publication pas finie : on la retrouve ici, on la reprend. Un vrai bloc, avec sa photo (Elisa, 16 déc. :
                « il manque un truc » : un trait en haut qui s'arrondissait puis s'arrêtait, comme un cadre pas fini) */}
            {brouillons.length > 0 && (
              <button
                type="button"
                onClick={() => void reprendreBrouillon()}
                className="presse anim-entre mt-2.5 flex min-h-12 w-full items-center gap-2.5 rounded-[14px] bg-doux py-1.5 pl-1.5 pr-3.5 text-left text-note"
                aria-label={brouillons.length > 1 ? `${brouillons.length} brouillons. Reprendre` : `Brouillon : ${apercuBrouillon(brouillons[0])}. Reprendre`}
              >
                <VignetteBrouillon key={brouillons[0].id + brouillons[0].at} photo={brouillons[0].photos[0]} video={!!brouillons[0].video} />
                {/* sur deux lignes : le début du texte a la place de se lire, même sur un petit écran */}
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate font-bold text-encre">{brouillons.length > 1 ? `${brouillons.length} brouillons` : 'Brouillon'}</span>
                  <span className="mt-0.5 block truncate text-brume">{brouillons.length > 1 ? 'À publier' : apercuBrouillon(brouillons[0])}</span>
                </span>
                <span className="shrink-0 font-bold text-teinte-fonce">Reprendre</span>
              </button>
            )}
          </section>
        )}

        {!chercher && (
          <div className="mx-4 mt-3 flex flex-wrap items-baseline justify-between gap-x-2">
            {/* « En famille » : « Publications » redisait « Le fil » (Elisa, 1er déc.) */}
            <h2 className="pl-1 font-rond text-titre3">{filtre === 'tout' ? 'En famille' : labelFiltre}</h2>
            <div className="flex flex-wrap gap-1" role="group" aria-label="Outils du fil">
              {filtres.length > 1 && (
                <button type="button" onClick={() => void choisirFiltre()} aria-haspopup="dialog" aria-label={filtre !== 'tout' ? `Filtrer les publications : ${labelFiltre}` : 'Filtrer les publications'} className={`fil-outil presse ${filtre !== 'tout' ? 'bg-teinte-doux' : ''}`}>
                  <SlidersHorizontal size={17} aria-hidden="true" /> Filtrer
                </button>
              )}
              <button type="button" onClick={() => (tap(), onAlbums())} className="fil-outil presse">
                <BookOpen size={17} aria-hidden="true" /> Albums
              </button>
            </div>
          </div>
        )}

        {!chercher && nouvelles > 0 && (
          <div className="pointer-events-none sticky top-[60px] z-10 flex h-0 justify-center overflow-visible">
            <button onClick={enHaut} className="presse anim-pop pointer-events-auto flex h-10 items-center gap-1.5 rounded-full bg-teinte px-4 text-sous font-bold text-white shadow-[0_8px_22px_-6px_rgba(102,70,204,0.6)]">
              <ArrowUp size={17} strokeWidth={2.6} /> {nouvelles > 1 ? 'Nouvelles publications' : 'Nouvelle publication'}
            </button>
          </div>
        )}

        {/* le fil */}
        {(!chercher || q) && <section className="cascade mx-4 mt-2 space-y-3" aria-label={chercher ? 'Résultats de recherche' : 'Publications'}>
          {visibles.length === 0 &&
            (entrees.length === 0 && !q && filtre === 'tout' ? (
              <div className="flex flex-col items-center px-8 pb-6 pt-8 text-center">
                <MochiLa pose="photo" />
                <p className="font-rond text-titre2">À toi de lancer le fil</p>
                <p className="mt-1 max-w-[290px] text-sous text-brume">Une photo, une nouvelle ou une pensée à partager avec toute la maison.</p>
                <Btn className="mt-5 max-w-[240px]" onClick={() => setCompose({})}>Créer une publication</Btn>
              </div>
            ) : (
              <div key={chercher ? 'recherche' : filtre} className="flex flex-col items-center px-8 pb-8 pt-6 text-center">
                <MochiLa pose={chercher ? 'cherche' : 'ici'} />
                <h2 className="font-rond text-titre2">{chercher ? 'Aucun résultat' : 'Aucune publication ici'}</h2>
                <p className="mt-1 text-sous text-brume">{chercher ? 'Essaie un autre mot ou le prénom d’un proche.' : 'Rien dans cette catégorie pour le moment.'}</p>
                <button type="button" onClick={chercher ? fermerRecherche : () => setFiltre('tout')} className="presse mt-3 min-h-11 text-sous font-semibold text-teinte-fonce">Revenir au fil</button>
              </div>
            ))}
          <ParPaquets items={masquee ? visibles.filter((e) => e.id !== masquee) : visibles} cle={chercher ? 'recherche:' + q : filtre}>
            {(e) =>
              e.k === 'post' ? cartePublication(e.mo) : (
                <AjoutAlbum key={e.id} a={e.a} onAlbum={() => onAlbum(e.a.folder.id)} onPhoto={setPlein} />
              )
            }
          </ParPaquets>
        </section>}
      </div>
    </Screen>
    </div>

      {raccourci && (
        <Page title="Dans le fil" back={raccourci.retour ?? "Maison"} onClose={raccourci.onClose}>
          <div className="px-4">
            {publicationVisee ? cartePublication(publicationVisee, true) : (
              <p role="status" className="groupe p-4 text-sous text-brume">Cette publication n’est plus disponible.</p>
            )}
            {/* lui répondre, à lui seul, comme pour une attention (Elisa, 27 déc. : « la page de réponse à la personne ») */}
            {auteurVise && raccourci.retour !== 'Organiser' && (
              <Btn className="mt-4" onClick={() => (tap(), setRepondreA(auteurVise.id))}>
                <Pencil size={17} strokeWidth={2.4} /> Répondre à {auteurVise.display_name}
              </Btn>
            )}
            <Btn kind="gris" className={auteurVise && raccourci.retour !== 'Organiser' ? 'mt-2.5' : 'mt-4'} onClick={raccourci.onFil}>Ouvrir le fil</Btn>
          </div>
        </Page>
      )}
      {repondreA && <DrawSheet to={repondreA} onClose={() => setRepondreA(null)} />}

      {compose && (
        // pendant le sondage, la publication reste là, cachée, avec son texte et sa photo : fermer le sondage
        // y ramène (Elisa, 28 nov. : « on peut pas repartir en arrière pour annuler »)
        <div className={sondage?.depuis ? 'hidden' : 'contents'}>
          <NouvellePublication
            fichier={compose.fichier}
            video={compose.video}
            brouillon={compose.brouillon}
            outil={compose.outil}
            dicter={compose.dicter}
            onSondage={(q) => setSondage({ ...q, depuis: true })}
            onDepart={() => (attendue.current = Date.now())}
            onClose={(ok) => {
              setCompose(null)
              if (ok) devoiler()
            }}
          />
        </div>
      )}
      {sondage !== null && (
        <SondageCompose
          question0={sondage.question}
          photo0={sondage.photo}
          masque0={sondage.masque}
          onClose={(publie) => {
            if (publie && sondage.depuis) setCompose(null)
            setSondage(null)
            if (publie) devoiler()
          }}
          envoyer={async (m: NouvelEnvoi) => {
            attendue.current = Date.now()
            const ok = await run((api) => api.postMoment(state.family.id, me.id, m))
            if (ok) success()
            return ok
          }}
        />
      )}
      {defi === 'question' && <QuestionSheet onClose={() => setDefi(null)} />}
      {defi === 'photo' && <ComposeSheet challenge={challengeOfDay()} onClose={() => setDefi(null)} />}
      {defi === 'mot' && <MotPage onClose={() => setDefi(null)} />}
      {commentairesDe && <FeuilleCommentaires post={commentairesDe} ecrire={commentaires!.ecrire} repondre={commentaires!.repondre} onPhoto={setPlein} onClose={() => setCommentaires(null)} />}
      {nouvelAlbum && (
        <NewFolderSheet
          onClose={() => setNouvelAlbum(null)}
          onCreated={(id) => {
            const mo = nouvelAlbum.garder
            setNouvelAlbum(null)
            onAlbum(id)
            if (!mo?.image_url && !mo?.video_url) return
            const t = new Date().toISOString()
            const album: Folder = { id, family_id: state.family.id, parent_id: null, root_id: id, owner_id: me.id, name: '', cover_path: null, created_at: t, updated_at: t }
            void run(
              async (api) => {
                for (const g of await aGarder(mo)) await api.addFolderItem(album, me.id, g.kind === 'photo' ? { kind: 'photo', blob: g.blob, body: mo.body ?? undefined, sourceMomentId: mo.id } : { kind: 'video', blob: g.blob, title: mo.body?.slice(0, 80) || undefined, sourceMomentId: mo.id })
              },
              undefined,
              (st: FamilyState) => ({ ...st, folderItems: [...enAttendant(mo, album, me.id), ...st.folderItems] }),
            )
          }}
        />
      )}
      {reactionsDe && (() => {
        const mo = moments.find((m) => m.id === reactionsDe)
        if (!mo) return null
        return (
          <ToutesReactions
            ma={state.reactions.find((r) => r.moment_id === mo.id && r.member_id === me.id)?.emoji}
            onChoix={(cle) => {
              setReactionsDe(null)
              reagirSur(mo, cle)
            }}
            onClose={() => setReactionsDe(null)}
          />
        )
      })()}
      {quiDe && <QuiAReagi momentId={quiDe} onClose={() => setQuiDe(null)} />}
      {plein && <PhotoEnGrand urls={plein.urls} depart={plein.i} onClose={() => setPleinEtat(null)} />}
    </>
  )
}

/** Le fil se montre par paquets de 8 : « Voir plus » en bas pour la suite. */
function ParPaquets<T>({ items, cle, children }: { items: T[]; cle: string; children: (x: T) => ReactNode }) {
  const [n, setN] = useState(8)
  useEffect(() => setN(8), [cle])
  return (
    <>
      {items.slice(0, n).map(children)}
      {items.length > n && (
        <button onClick={() => { tap(); setN((x) => x + 8) }} className="presse mx-auto mt-1 block min-h-11 rounded-full bg-teinte-doux px-5 text-note font-semibold text-teinte-fonce">
          Voir les publications plus anciennes
        </button>
      )}
    </>
  )
}

/** Chaque geste a sa couleur (2 déc. : moins de violet) : la photo en vert, la vidéo en corail, le sticker en miel,
 *  le sondage en rose. Le violet reste au bouton principal et à ce qui est choisi. */
const PICTO = {
  vert: 'bg-[#E3F4EA] text-[#1F8A57]',
  corail: 'bg-[#FDE9E1] text-[#D9603A]',
  miel: 'bg-[#FDF0D5] text-[#B9770E]',
  rose: 'bg-[#FBE7F0] text-[#B04377]',
  violet: 'bg-teinte-doux text-teinte-fonce',
} as const
/** Ce qu'on avait commencé, en petit : sa photo, sinon un crayon (ou la caméra). */
function VignetteBrouillon({ photo, video }: { photo?: Blob; video: boolean }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!photo) return
    const u = URL.createObjectURL(photo)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [photo])
  return (
    <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-carte text-teinte" aria-hidden="true">
      {url ? <img src={url} alt="" draggable={false} className="anim-fondu size-full object-cover" onError={() => setUrl(null)} />
        : video ? <Video size={17} strokeWidth={2.4} /> : <PenLine size={16} strokeWidth={2.4} />}
    </span>
  )
}
function Raccourci({ icone, label, onClick, teinte }: { icone: ReactNode; label: string; onClick: () => void; teinte: keyof typeof PICTO }) {
  return (
    <button onClick={onClick} className="presse fil-geste flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-[14px] text-xs font-semibold text-encre">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${PICTO[teinte]}`}>{icone}</span>
      {label}
    </button>
  )
}

/** La barre du bas masque une partie du fil sur mobile. La barre latérale ne masque pas le contenu. */
function hautDeLaBarreDuBas(zone: DOMRect, el: Element) {
  const barre = el.closest('.app-frame')?.querySelector('nav.ios-tabbar:not(.barre-cachee)')
  if (!barre || getComputedStyle(barre).visibility === 'hidden') return zone.bottom
  const r = barre.getBoundingClientRect()
  return r.left < zone.right && r.right > zone.left && r.top > zone.top ? r.top : zone.bottom
}

// ═════════════════════════ Une publication ═════════════════════════

/** Ce qu'on garde d'une publication dans un album : sa photo, ou sa vidéo. */
/** Ce qu'on garde d'une publication dans un album : toutes ses photos, ou sa vidéo. */
/** Ce que l'album montre tout de suite, le temps que la copie parte (Elisa, 29 nov. : « ça a montré pendant 2 secondes
 *  qu'il n'y avait pas de photo ») : les photos ou la vidéo de la publication, déjà chargées dans le fil. */
function enAttendant(mo: Moment, album: Pick<Folder, 'id' | 'root_id' | 'family_id'>, auteur: string): FolderItem[] {
  const t = new Date().toISOString()
  const base = { folder_id: album.id, root_id: album.root_id, family_id: album.family_id, author_id: auteur, title: null, body: mo.body ?? null, image_path: null, source_moment_id: mo.id, created_at: t, updated_at: t }
  const urls = photosDe(mo)
  if (urls.length) return urls.map((u, k) => ({ ...base, id: `envoi-${mo.id}-${k}`, kind: 'photo' as const, image_url: u }))
  if (mo.video_url) return [{ ...base, id: `envoi-${mo.id}-v`, kind: 'video' as const, title: mo.body?.slice(0, 80) || null, body: null, media_url: mo.video_url }]
  return []
}

async function aGarder(mo: Moment): Promise<{ kind: 'photo' | 'video'; blob: Blob }[]> {
  const urls = photosDe(mo)
  if (urls.length) return Promise.all(urls.map(async (u) => ({ kind: 'photo' as const, blob: await photoBlob(u) })))
  if (mo.video_url) {
    const r = await fetch(mo.video_url)
    if (!r.ok) throw new Error('VIDEO_INACCESSIBLE')
    const b = await r.blob()
    const type = b.type.startsWith('video/') ? b.type.split(';')[0] : mo.video_path?.endsWith('.mov') ? 'video/quicktime' : 'video/mp4'
    return [{ kind: 'video', blob: b.type === type ? b : new Blob([b], { type }) }]
  }
  return []
}

/** « Toi et 2 autres », « Léa et Papa », « Léa, Papa et 3 autres » */
function quiAReagi(ids: string[], me: string, members: Member[]) {
  const noms = ids.filter((id) => id !== me).map((id) => members.find((m) => m.id === id)?.display_name).filter((x): x is string => !!x)
  const moi = ids.includes(me)
  if (moi) return noms.length ? `Toi et ${noms.length > 1 ? `${noms.length} autres` : noms[0]}` : 'Toi'
  if (noms.length <= 2) return noms.join(' et ')
  return `${noms[0]}, ${noms[1]} et ${noms.length - 2} autre${noms.length > 3 ? 's' : ''}`
}

function Publication({
  mo, coms, nbReponses = 0, peutCommenter, discussionOuverte, onDiscussion, onPhoto, onCommentaires, onNouvelAlbum, onToutes, onQui, onDefi, arrivee = false, entiere = false,
}: {
  mo: Moment
  coms: Moment[]
  /** les réponses aux commentaires, comptées avec eux */
  nbReponses?: number
  peutCommenter: boolean
  discussionOuverte: boolean
  onDiscussion: (ouverte: boolean) => void
  onPhoto: (url: string, toutes?: string[]) => void
  /** repondre : l'id du commentaire auquel on répond */
  onCommentaires: (repondre?: string) => void
  onNouvelAlbum: () => void
  onToutes: () => void
  onQui: () => void
  /** ouvrir le défi du jour (depuis la carte d'un proche qui l'a partagé) */
  onDefi?: (d: SorteDefi) => void
  arrivee?: boolean
  /** son texte en entier, sans « Voir plus » : la publication ouverte seule depuis l'accueil, ou trouvée en cherchant
   *  (le mot cherché peut être dans la suite) */
  entiere?: boolean
}) {
  // La publication qu'on vient de publier (Elisa, 29 nov. : « elle descend pas jusqu'à la publication » ; « pas assez
  // ouf ») : le fil glisse d'abord jusqu'à sa place, pour qu'on la voie en entier ; puis elle s'y pose d'un ressort,
  // un reflet passe dessus, une coche verte sur le portrait dit « publié », des cœurs s'envolent, un halo et des
  // étincelles. Chaque geste dure moins d'une seconde ; avec « Réduire les animations », elle apparaît simplement.
  const art = useRef<HTMLElement>(null)
  const [pose, setPose] = useState(false)
  useEffect(() => {
    if (!pose) return
    const t = window.setTimeout(() => setPose(false), 2700)
    return () => window.clearTimeout(t)
  }, [pose])
  useLayoutEffect(() => {
    const el = art.current
    if (!arrivee || !el) return
    const boite = el.closest('.overflow-y-auto') as HTMLElement | null
    // où l'amener : sous la barre du haut, au-dessus des onglets, entière si elle tient (sinon son haut)
    const viser = (h: number) => {
      if (!boite) return null
      const b = boite.getBoundingClientRect()
      const haut = Math.max(b.top, document.querySelector('[data-tab]:not([hidden]) .ios-topbar')?.getBoundingClientRect().bottom ?? b.top + 90) + 12
      const bas = Math.min(b.bottom, hautDeLaBarreDuBas(b, el)) - 12
      const place = bas - haut
      const debut = el.getBoundingClientRect().top
      const voulu = h <= place ? haut + (place - h) / 2 : haut
      const max = Math.max(0, boite.scrollHeight - boite.clientHeight)
      return Math.min(max, Math.max(0, boite.scrollTop + debut - voulu))
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const y = viser(el.offsetHeight)
      if (boite && y !== null) boite.scrollTop = y
      return void setPose(true)
    }
    let fini = false
    el.style.height = '0px'
    el.style.opacity = '0'
    el.style.overflow = 'hidden'
    const imgs = [...el.querySelectorAll('img')]
    imgs.forEach((i) => (i.loading = 'eager'))
    const enAttente = imgs.filter((i) => !i.complete)
    const attendre = (ms: number) => new Promise((ok) => window.setTimeout(ok, ms))
    void Promise.race([
      Promise.all(enAttente.map((i) => new Promise((ok) => { i.addEventListener('load', ok, { once: true }); i.addEventListener('error', ok, { once: true }) }))),
      attendre(1600),
    ])
      .then(async () => {
        if (fini) return
        // sa taille, une fois dépliée (mesurée sans être vue)
        el.style.height = ''
        const h = el.offsetHeight
        el.style.height = '0px'
        // 1. le fil glisse jusqu'à elle
        const y = viser(h)
        if (boite && y !== null && Math.abs(y - boite.scrollTop) > 8) {
          boite.scrollTo({ top: y, behavior: 'smooth' })
          await attendre(Math.min(520, 240 + Math.abs(y - boite.scrollTop) / 4))
        }
        if (fini) return
        // 2. elle se pose, d'un ressort
        el.style.height = ''
        el.style.opacity = ''
        const a = el.animate(
          [
            { height: '0px', opacity: 0, transform: 'translateY(28px) scale(0.9)' },
            { height: `${h}px`, opacity: 1, transform: 'translateY(-6px) scale(1.02)', offset: 0.62 },
            { height: `${h}px`, opacity: 1, transform: 'translateY(2px) scale(0.995)', offset: 0.82 },
            { height: `${h}px`, opacity: 1, transform: 'none' },
          ],
          { duration: 680, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' },
        )
        // l'instant où elle touche sa place : un petit choc, et des confettis jaillissent du milieu de ce qu'on en
        // voit (Elisa, 14 déc. : « quand on crée une publication, je veux des confettis, pas des cœurs »)
        window.setTimeout(() => {
          if (fini) return
          tap()
          const r = el.getBoundingClientRect()
          const b = boite?.getBoundingClientRect()
          const haut = Math.max(r.top, b?.top ?? 0), bas = Math.min(r.bottom, b?.bottom ?? window.innerHeight)
          bravo({ left: r.left, width: r.width, top: haut, height: Math.max(0, bas - haut) })
        }, 420)
        a.onfinish = () => {
          el.style.overflow = ''
          setPose(true)
        }
      })
    return () => {
      fini = true
      el.style.height = ''
      el.style.opacity = ''
      el.style.overflow = ''
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const { state, run, api } = useHome()
  const { me, members, reactions, folders, folderItems, family } = state
  const auteur = members.find((m) => m.id === mo.member_id)
  const mien = mo.member_id === me.id
  // les réactions qu'on sait afficher (une version plus récente de Nidoo peut en avoir d'autres)
  const rs = reactions.filter((r) => r.moment_id === mo.id && reaction(r.emoji))
  const ma = rs.find((r) => r.member_id === me.id)?.emoji
  const sortes = lesPlusDonnees(rs.map((r) => r.emoji)).slice(0, 3)
  const gardee = folderItems.some((i) => i.source_moment_id === mo.id)
  const sondage = !!mo.poll_options?.length
  const lien = apercuMedia(mo.body ?? '', mo.apercu_lien_masque)
  const metaLien = apercuPersonnalise(lien, mo.apercu_lien)
  const vignetteLien = !!metaLien?.vignette && !!mo.image_url && photosDe(mo).length <= 1
  // la wishlist (Elisa, 8 déc. : « wishlist au lieu de envie ») ; rien en haut de l'écran : le bouton dit ce qui s'est
  // passé, sur place, deux secondes et demie
  const [etatLien, setEtatLien] = useState<{ texte: string; ok: boolean; n: number } | null>(null)
  useEffect(() => {
    if (!etatLien) return
    const t = window.setTimeout(() => setEtatLien(null), 2600)
    return () => window.clearTimeout(t)
  }, [etatLien])
  const direLien = (texte: string, ok = true) => setEtatLien((x) => ({ texte, ok, n: (x?.n ?? 0) + 1 }))
  // « + Restos », « + Sorties », « + Cadeaux » sous un lien du Fil (Elisa, 9 déc. : « la pastille intelligente ») : une
  // première idée d'après le titre et le message, sans rien demander ; la vraie lecture se fait au toucher
  const [garderLien, setGarderLien] = useState(false)
  // « Copier le lien » est retiré (Elisa, 9 déc. : « dans le fil, mais pas copier le lien ») : le lien s'ouvre d'un toucher
  const texteBrut = texteSansLien(mo.body ?? '', lien)
  // « À tester : », « Coup de cœur : »… choisis sous le lien en publiant : une pastille de couleur au-dessus de la carte
  // plutôt que du texte (Elisa, 9 déc.), et un indice pour ranger le lien (« À faire » : une sortie)
  const tagLien = lien ? NOTES_LIEN.find((t) => texteBrut === t || texteBrut.startsWith(t + ' :')) : undefined
  const texteAffiche = tagLien ? texteBrut.slice(tagLien.length).replace(/^\s*:\s*/, '') : texteBrut
  const universLien = lien ? devinerUnivers(metaLien?.titre, texteAffiche, lien.url) ?? (tagLien === 'À faire' ? 'lieu' : tagLien === 'À tester' ? 'resto' : null) : null
  const stickerSeul = !!mo.sticker && !mo.image_url && !mo.video_path && !mo.audio_path && !mo.body
  // rien que des émojis, publiés seuls (« ❤️ », « 😂😂 ») : un peu plus grands ; les mots, eux, sont tous à la même
  // taille (Elisa, 2 déc. : « trop grands, les caractères » — un texte court s'écrivait en 22 px demi-gras)
  const emojisSeuls = !!mo.body && !mo.image_url && !mo.video_path && !mo.audio_path && !sondage && estEmoji(mo.body.trim())
  // une photo ou une vidéo : on peut la garder dans un album
  const gardable = !!mo.image_url || !!mo.video_url
  const aDesOptions = gardable || (!!mo.body && !sondage) || peutSupprimer(mo.member_id, me, state.family)
  const toutesPhotos = photosDe(mo)
  // un défi du jour partagé : la question au-dessus de la réponse, la grille du mot mystère ; et, si c'est le défi
  // d'aujourd'hui et que je ne l'ai pas encore fait, « À toi » pour le faire à mon tour
  const sorte = sorteDeDefi(mo.challenge)
  const pourTous = sortePourTous(mo.challenge)
  const grille = sorte === 'mot' ? lireGrilleMot(mo.body) : null
  // le verdict d'un resto ou d'une sortie (« 😍 Pépite : … ») : une carte avec la photo, l'adresse et l'avis
  const verdictFil = !sorte && !sondage ? lireVerdict(mo.body) : null
  // une envie de la Wishlist partagée (« 🎟️ Sortie à faire : … ») : sa carte aussi (Elisa, 17 déc.) ; avec plusieurs
  // photos, elles se montrent dessous, toutes
  const envieFil = !sorte && !sondage && !verdictFil ? lireEnvieFil(mo.body) : null
  const duJour = !!sorte && todayKey(new Date(mo.created_at)) === todayKey()
  const aFaire =
    !mien && duJour && !!onDefi &&
    (sorte === 'question'
      ? mo.challenge === questionOfDay().text && !state.answers.some((a) => a.member_id === me.id)
      : sorte === 'photo'
        ? mo.challenge === challengeOfDay() && !state.moments.some((m) => m.member_id === me.id && !m.reply_to && m.challenge === mo.challenge && todayKey(new Date(m.created_at)) === todayKey())
        : !motFini(grilleDuJour(state.mot)))
  // sa réponse (ou sa photo du défi) reste floue tant que je n'ai pas fait le défi moi-même : « réponds à ton tour pour
  // voir sa réponse » (Elisa, 4 déc.) ; sur mes propres publications, rien n'est flou
  const voilee = (sorte === 'question' || sorte === 'photo') && aFaire
  const [choix, setChoix] = useState(false)
  // « Gardée dans un album », « Texte copié » : dit sur la carte, là où on l'a fait (plus de bannière)
  const [pastille, montrer] = usePastille()
  const reagirSur = useReagir()
  const reagir = (cle: string | null) => {
    setChoix(false)
    reagirSur(mo, cle)
  }

  const garder = async () => {
    tap()
    // les albums où elle n'est pas encore
    const albums = folders.filter((f) => !f.parent_id && !folderItems.some((x) => x.folder_id === f.id && x.source_moment_id === mo.id))
    if (!folders.some((f) => !f.parent_id)) return onNouvelAlbum()
    const i = await choisir({ title: mo.video_url ? 'Garder la vidéo dans un album' : toutesPhotos.length > 1 ? `Garder les ${toutesPhotos.length} photos dans un album` : 'Garder la photo dans un album', message: gardee ? 'Elle est déjà dans un album.' : undefined, actions: [...albums.map((f) => ({ label: f.name })), { label: 'Nouvel album' }] })
    if (i === albums.length) return onNouvelAlbum()
    const album = albums[i]
    if (!album || !gardable) return
    if (
      await run(
        async (api) => {
          for (const g of await aGarder(mo)) await api.addFolderItem(album, me.id, g.kind === 'photo' ? { kind: 'photo', blob: g.blob, body: mo.body ?? undefined, sourceMomentId: mo.id } : { kind: 'video', blob: g.blob, title: mo.body?.slice(0, 80) || undefined, sourceMomentId: mo.id })
        },
        undefined,
        (st: FamilyState) => ({ ...st, folderItems: [...enAttendant(mo, album, me.id), ...st.folderItems] }),
      )
    ) {
      success()
      montrer(`Dans « ${album.name} »`)
    }
  }

  const options = async () => {
    tap()
    const actions: { label: string; destructive?: boolean; go: () => void }[] = [
      ...(gardable ? [{ label: gardee ? 'Ajouter à un autre album' : 'Ajouter à un album', go: () => void garder() }] : []),
      ...(mo.body && !sondage && !voilee ? [{ label: 'Copier le texte', go: () => void navigator.clipboard?.writeText(mo.body!).then(() => (tap(), montrer('Texte copié'))).catch(() => undefined) }] : []),
      ...(peutSupprimer(mo.member_id, me, state.family) ? [{ label: 'Supprimer la publication', destructive: true, go: async () => {
        // plus de corbeille (Elisa, 19 déc.) : c'est pour de bon, la fenêtre le dit simplement
        const message = `Elle disparaît du fil pour toute la famille${coms.length ? ', avec ses commentaires' : ''}. Elle ne pourra pas être récupérée.`
        if (!(await confirmer({ title: 'Supprimer cette publication ?', message, confirm: 'Supprimer', destructive: true }))) return
        choc()
        // elle se replie dans le fil (Elisa, 17 déc. : « c'est brutal »)
        void retirerConfirme(`publication:${mo.id}`, () => run((api) => api.deleteMoment(mo)))
      } }] : []),
    ]
    const i = await choisir({ actions })
    if (i >= 0) actions[i].go()
  }

  // Écrire un commentaire sans quitter le fil (Elisa, 29 nov. : « le mettre directement quand on clique sur la zone,
  // ne pas ouvrir une page ») : on touche le champ (ou « Commenter »), le clavier monte, on écrit, on envoie
  const champ = useRef<HTMLTextAreaElement>(null)
  const panneau = useId()
  const [mot, setMot] = useState('')
  useLayoutEffect(() => {
    const z = champ.current
    if (!z) return
    ajusterChampCommentaire(z, 40)
  }, [mot, discussionOuverte])
  const commenter = () => {
    tap()
    if (discussionOuverte || coms.length > 0) onDiscussion(!discussionOuverte)
    else {
      flushSync(() => onDiscussion(true))
      champ.current?.focus()
    }
  }
  // le commentaire qu'on vient d'envoyer (Elisa, 6 déc. : « il faut qu'on nous passe direct dessus ») : une fois le
  // clavier rangé, le fil l'amène sous les yeux, et il s'éclaire un instant
  const [envoye, setEnvoye] = useState<string | null>(null)
  useEffect(() => {
    if (!envoye) return
    const t = window.setTimeout(() => setEnvoye(null), 2400)
    return () => window.clearTimeout(t)
  }, [envoye])
  const envoyerCommentaire = async () => {
    const t = mot.trim().slice(0, 1000)
    if (!t) return
    setMot('')
    champ.current?.blur()
    const provisoire: Moment = { id: `envoi-${uid()}`, family_id: family.id, member_id: me.id, image_path: null, body: t, challenge: null, created_at: new Date().toISOString(), reply_to: mo.id }
    setEnvoye(provisoire.id)
    window.setTimeout(() => montrerDans(art.current?.querySelector(`[data-com="${provisoire.id}"]`), 'center'), 380)
    const ok = await run((api) => api.postMoment(family.id, me.id, { body: t, replyTo: mo.id }), undefined, (st: FamilyState) => ({ ...st, moments: [provisoire, ...st.moments] }))
    if (ok) success()
    else {
      setEnvoye(null)
      setMot((x) => x || t)
    }
  }
  const derniers = enFils(coms, state.moments, members).tetes.slice(-2)
  const total = coms.length + nbReponses
  const nbCommentaires = `${total} commentaire${total > 1 ? 's' : ''}`
  if (!auteur) return null
  return (
    <article ref={art} data-retire={`publication:${mo.id}`} className={`fil-carte relative ${pose ? 'anim-halo' : ''}`} aria-label={`Publication ${elideDe(auteur.display_name)}`}>
      {pose && <Etincelles />}
      {/* un reflet passe sur la publication posée, comme sur une photo qu'on vient de tirer */}
      {pose && <span aria-hidden="true" className="reflet-carte" />}
      {/* qui, quand */}
      <header className="flex items-center gap-2.5 px-3.5 pt-2">
        <span className="relative shrink-0">
          <Avatar m={auteur} size={38} />
          {/* « publié » : une coche verte se pose sur le portrait, puis s'efface */}
          {pose && (
            <span aria-hidden="true" className="coche-publiee absolute -bottom-1 -right-1 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-vert text-white ring-[2.5px] ring-carte">
              <Check size={13} strokeWidth={3.4} />
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-corps font-bold leading-tight">{auteur.display_name}</p>
          <p className="truncate text-note tracking-normal text-brume">
            {Ago(mo.created_at)}{sondage ? ' · a lancé un sondage' : verdictFil ? (verdictFil.genre === 'lieu' ? ' · a fait une sortie' : ' · a testé un resto') : envieFil ? ' · partage une envie' : pourTous ? ` · ${{ photo: 'une photo', dessin: 'un dessin', carte: 'une carte' }[pourTous]} pour tous` : ''}
            {/* « À tester », « Coup de cœur »… : un mot à côté de l'heure, plus une pastille au-dessus du lien */}
            {tagLien && <> · <span className="font-semibold" style={{ color: COULEURS_NOTE[tagLien].encre }}><span aria-hidden="true">{COULEURS_NOTE[tagLien].emoji} </span>{tagLien}</span></>}
          </p>
        </div>
        <Pastille p={pastille} />
        {aDesOptions && (
          <button type="button" onClick={() => void options()} className="presse -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-brume" aria-label="Plus d’options">
            <Ellipsis size={21} aria-hidden="true" />
          </button>
        )}
      </header>

      {/* ce qu'on publie */}
      {/* les rubriques (Elisa, 11 déc.) : le même format pour toutes — le nom de la rubrique en gros, puis la question
          (ou le défi) du jour, puis la réponse ; seul le sujet change d'un jour à l'autre */}
      {sorte === 'photo' && <Rubrique art="picto-photo" nom="Défi du jour" sujet={mo.challenge!} />}
      {sorte === 'question' && (
        <Rubrique art="picto-bulle" nom="Question du jour" sujet={mo.challenge!}>
          {!voilee && mo.body?.trim() && (
            <p className={`relative mt-3 border-t border-teinte/12 pt-3 whitespace-pre-wrap wrap-break-word font-rond leading-snug text-encre ${mo.body.length > 120 ? 'text-titre3' : 'text-titre2'}`}>
              <span className="mr-0.5 font-serif text-teinte/40" aria-hidden="true">“</span>{insecable(mo.body.trim())}<span className="ml-0.5 font-serif text-teinte/40" aria-hidden="true">”</span>
            </p>
          )}
        </Rubrique>
      )}
      {sorte === 'mot' && grille && (
        <Rubrique art="jeu-mot-carre" nom="Mot mystère">
          <div className="mt-3 flex items-center gap-3.5 border-t border-teinte/12 pt-3">
            <span className="grid shrink-0 gap-[3px] rounded-[10px] bg-carte p-2" role="img" aria-label={`La grille : ${grille.lignes.length} essai${grille.lignes.length > 1 ? 's' : ''}, sans les lettres`}>
              {grille.lignes.map((l, k) => (
                <span key={k} className="flex gap-[3px]">
                  {[...l].map((c, j) => (
                    <span key={j} data-signe={c} className="block h-[13px] w-[13px] rounded-[3.5px] text-[9px]" style={{ background: COULEURS_MOT[c], color: c === '0' ? '#6B6780' : '#fff' }} />
                  ))}
                </span>
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-rond text-titre3 text-encre">{grille.titre}</span>
              {aFaire && (
                <button type="button" onClick={() => (tap(), onDefi!('mot'))} className="presse -ml-1 mt-1 flex min-h-10 items-center gap-0.5 rounded-full px-1 text-sous font-bold text-teinte-fonce">
                  Jouer au mot du jour <ChevronRight size={16} strokeWidth={2.6} aria-hidden="true" />
                </button>
              )}
            </span>
          </div>
        </Rubrique>
      )}
      {/* sa réponse ou sa photo, floue tant que je n'ai pas fait le défi à mon tour */}
      {voilee && (
        <div className={`relative mx-3.5 mt-2 overflow-hidden rounded-[18px] bg-remplissage ${mo.image_url ? 'h-[260px]' : 'min-h-[136px]'}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
            {mo.image_url ? (
              <img src={mo.image_url} alt="" loading="lazy" className="block h-full w-full scale-110 object-cover blur-[22px]" />
            ) : (
              mo.body && <p className="line-clamp-4 wrap-break-word px-3.5 py-3 text-corps blur-[7px]">{mo.body}</p>
            )}
          </div>
          <div className={`relative flex flex-col items-center justify-center px-4 ${mo.image_url ? 'h-full' : 'min-h-[136px]'}`}>
            <div className="flex max-w-[280px] flex-col items-center gap-2.5 rounded-groupe bg-carte/90 px-4 py-3.5 text-center shadow-carte">
              <p className="text-sous font-semibold text-encre" style={{ textWrap: 'balance' }}>
                {sorte === 'photo' ? 'Relève le défi à ton tour pour voir sa photo' : 'Réponds à ton tour pour voir sa réponse'}
              </p>
              <button type="button" onClick={() => (tap(), onDefi!(sorte!))} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-teinte px-4 text-sous font-semibold text-white">
                {sorte === 'photo' ? (
                  <>
                    <Camera size={16} strokeWidth={2.4} aria-hidden="true" /> Relever le défi
                  </>
                ) : (
                  'Répondre à la question'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {verdictFil && <CarteVerdictFil v={verdictFil} photo={mo.image_url} lien={lien?.url} onPhoto={(u) => onPhoto(u)} />}
      {envieFil && <CarteEnvieFil e={envieFil} photo={toutesPhotos.length < 2 ? mo.image_url : null} lien={lien?.url} onPhoto={(u) => onPhoto(u)} />}
      {mo.body && !sondage && !voilee && !grille && sorte !== 'question' && !verdictFil && !envieFil && (
        <div className="px-3.5 pt-1">
          {texteAffiche && <Texte body={texteAffiche} mine={false} emojis={emojisSeuls} repli={!entiere} />}
          {lien && <>
            <CarteLienFil
              key={lien.url} lien={lien} titre={metaLien?.titre} image={vignetteLien ? mo.image_url : undefined}
              // « + Restos » n'est plus une pastille sous la carte : un rond dans la carte, aux couleurs de l'univers deviné
              action={sondage ? undefined : (
                <button
                  type="button"
                  onClick={() => { tap(); setGarderLien(true) }}
                  aria-label={`Garder dans ${universLien === 'resto' ? 'vos restos à tester' : universLien === 'lieu' ? 'vos sorties à faire' : 'vos envies'}`}
                  className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors duration-300"
                  style={etatLien?.ok ? { background: 'var(--color-vert-doux)', color: 'var(--color-vert-fonce)' } : { background: UNIVERS[universLien ?? 'cadeau'].fond, color: UNIVERS[universLien ?? 'cadeau'].encre }}
                >
                  {etatLien?.ok ? <Check key="ok" size={19} strokeWidth={3} className="anim-pop" aria-hidden="true" /> : <BookmarkPlus key="garder" size={19} strokeWidth={2.4} aria-hidden="true" />}
                </button>
              )}
            />
            {/* ce qui s'est passé, sur place, le temps de le lire ; sinon rien sous la carte */}
            {etatLien && <p key={etatLien.n} role="status" className={`anim-entre mt-1.5 px-1 text-note font-bold ${etatLien.ok ? 'text-vert-fonce' : 'text-peche-fonce'}`}>{etatLien.texte}</p>}
            {garderLien && <GarderEnvieSheet lien={lien.url} genre={universLien ?? undefined} momentId={mo.id} onClose={() => setGarderLien(false)} onGarde={(u) => { setGarderLien(false); direLien(u === 'cadeau' ? 'Dans ta wishlist' : u === 'resto' ? 'Dans vos restos à tester' : 'Dans vos sorties à faire') }} />}
          </>}
        </div>
      )}
      {sondage && !mo.image_url && !mo.video_path && (
        <div className="px-3.5 pt-2">
          <Sondage mo={mo} mine={false} pleine />
        </div>
      )}
      {/* un sondage sur une photo ou une vidéo : la question, la photo (ou la vidéo), puis les réponses */}
      {sondage && (mo.image_url || mo.video_path) && (
        <div className="px-3.5 pt-1.5">
          <div className="font-semibold"><Texte body={texteAffiche} mine={false} taille="text-titre3" />{lien && <CarteLienFil key={lien.url} lien={lien} />}</div>
        </div>
      )}
      {stickerSeul && (
        <div className="px-3.5 pt-1.5">
          <StickerImg cle={mo.sticker!} className="block h-[128px] w-[128px] object-contain" />
        </div>
      )}
      {mo.video_path && <div className="fil-media [&>div]:mt-0"><VideoDuFil mo={mo} /></div>}
      {mo.image_path && !mo.image_url && !mo.photos?.length && !voilee && !metaLien?.vignette && !verdictFil && !envieFil && (
        <div className="fil-media fil-image-seule" style={styleDeForme(formeDe(mo.image_path))} aria-hidden="true" />
      )}
      {mo.image_url && toutesPhotos.length < 2 && !voilee && !vignetteLien && !verdictFil && !envieFil && (
        <PhotoSeule src={mo.image_url} alt={mo.body ?? `Photo ${elideDe(auteur.display_name)}`} label="Voir la photo en grand" onClick={() => onPhoto(mo.image_url!)} />
      )}
      {/* plusieurs photos : la mosaïque, « +N » sur la quatrième ; toucher l'une l'ouvre, on glisse vers les autres */}
      {toutesPhotos.length > 1 && !voilee && !verdictFil && (
        <Mosaique photos={toutesPhotos.map((url, k) => ({ id: `${mo.id}-${k}`, url }))} onPhoto={(k) => onPhoto(toutesPhotos[k], toutesPhotos)} />
      )}
      {sondage && (mo.image_url || mo.video_path) && (
        <div className="px-3.5 pt-2.5">
          <Sondage mo={mo} mine={false} pleine sansQuestion />
        </div>
      )}
      {mo.audio_path && (
        <div className="mx-3.5 mt-2.5 rounded-[18px] bg-teinte-doux px-3 py-1.5">
          {mo.audio_url ? <Vocal mo={mo} mine={false} /> : <p className="py-2 text-sous text-brume">Vocal indisponible</p>}
        </div>
      )}

      <div className="fil-actions fil-trait relative mx-3.5 mt-1.5 flex flex-wrap items-center gap-x-1 border-t">
        {/* ma réaction et le nombre dans une seule pastille (« 🦊 Trop drôle · 1 », Elisa, 30 nov. : la mascotte n'est
            plus répétée) ; à côté, seulement les autres réactions de la famille */}
        <BoutonReaction ma={ma} n={rs.length} onOuvrir={() => { select(); setChoix(true) }} onQui={rs.length > 1 ? () => (tap(), onQui()) : undefined} />
        {(() => {
          // quand j'ai réagi, le nombre de ma pastille ouvre déjà qui a réagi : rien à répéter à côté
          const autres = ma ? [] : sortes
          if (!rs.length || !autres.length) return null
          return (
            <button type="button" onClick={() => (tap(), onQui())} className="presse flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-1.5 text-note font-bold text-brume" aria-label={`Voir ${rs.length} réaction${rs.length > 1 ? 's' : ''} : ${quiAReagi(rs.map((r) => r.member_id), me.id, members)}`}>
              <span className="flex shrink-0 -space-x-1" aria-hidden="true">
                {autres.slice(0, 2).map((r) => <span key={r.cle} className="grid h-5 w-5 place-items-center rounded-full bg-white"><ReactionImg r={r} size={16} /></span>)}
              </span>
              {rs.length}
            </button>
          )
        })()}
        {peutCommenter && (
          <button
            type="button"
            onClick={commenter}
            aria-expanded={discussionOuverte}
            aria-controls={discussionOuverte ? panneau : undefined}
            aria-label={discussionOuverte ? 'Masquer les commentaires' : total > 0 ? `${nbCommentaires}. Commenter` : 'Commenter'}
            className="presse ml-auto flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-note font-bold text-brume"
          >
            {discussionOuverte
              ? <EyeOff size={18} strokeWidth={2.2} aria-hidden="true" />
              : <MessageCircle size={18} strokeWidth={2.2} aria-hidden="true" />}
            {discussionOuverte ? 'Masquer' : total > 0 ? nbCommentaires : 'Commenter'}
          </button>
        )}
        {choix && <ChoixReaction ma={ma} onChoix={reagir} onPlus={() => { tap(); setChoix(false); onToutes() }} onClose={() => setChoix(false)} />}
      </div>

      {/* (posé et retiré en entier : il se déplie sous la publication, et la suite du fil descend avec lui) */}
      {peutCommenter && discussionOuverte && (
        <div id={panneau} data-vit className="fil-discussion px-3.5 pb-2.5 pt-1.5" role="group" aria-label={`Commentaires de la publication ${elideDe(auteur.display_name)}`}>
          <>
            {derniers.map((c) => (
              <div key={cleCommentaire(c)} data-com={cleCommentaire(c)} className={`flex items-start gap-2 py-1 ${envoye === cleCommentaire(c) ? 'com-arrive -mx-2 rounded-[14px] px-2' : ''}`}>
                <Avatar m={members.find((m) => m.id === c.member_id) ?? auteur} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="wrap-break-word text-note font-bold">{nomCourt(members, c.member_id)}</p>
                  <p className="line-clamp-3 whitespace-pre-wrap wrap-break-word text-sous">{c.body}</p>
                  {/* Même place avant et après l'ID serveur : aucun saut pendant l'envoi. */}
                  <button type="button" onClick={() => (tap(), onCommentaires(c.id))} disabled={c.id.startsWith('envoi-')} className="presse -ml-1 flex min-h-7 items-center rounded-md px-1 text-note font-semibold text-brume disabled:invisible">
                    Répondre
                  </button>
                </div>
              </div>
            ))}
            {coms.length > 0 && (
              <button type="button" onClick={() => (tap(), onCommentaires())} className="presse mb-0.5 flex min-h-10 items-center gap-1 rounded-lg text-note font-bold text-teinte-fonce">
                Voir toute la discussion <ChevronRight size={15} aria-hidden="true" />
              </button>
            )}
            <div className="flex w-full items-end gap-2">
              <span className="shrink-0 pb-[5px]">
                <Avatar m={me} size={30} />
              </span>
              <div className="relative min-w-0 flex-1">
                <textarea data-sans-ok
                  ref={champ}
                  rows={1}
                  value={mot}
                  maxLength={1000}
                  onChange={(e) => setMot(e.target.value)}
                  onFocus={(e) => {
                    // sans clavier à l'écran (ordinateur), la barre d'onglets reste : le champ ne doit pas rester dessous
                    const el = e.currentTarget
                    window.setTimeout(() => {
                      const boite = el.closest<HTMLElement>('.nidoo-screen-scroll')
                      if (!boite || document.activeElement !== el) return
                      const zone = boite.getBoundingClientRect()
                      const delta = el.getBoundingClientRect().bottom - (hautDeLaBarreDuBas(zone, el) - 8)
                      // Seulement la distance nécessaire, pas un second recentrage après le clavier.
                      if (delta > 0) boite.scrollTo({ top: boite.scrollTop + delta, behavior: 'auto' })
                    }, 420)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) {
                      e.preventDefault()
                      void envoyerCommentaire()
                    }
                  }}
                  placeholder="Écrire un commentaire…"
                  aria-label={`Commenter la publication ${elideDe(auteur.display_name)}`}
                  className="block min-h-[40px] w-full resize-none overflow-y-auto rounded-groupe bg-remplissage py-[9px] pl-3.5 pr-11 text-corps leading-(--l-corps) text-encre outline-hidden placeholder:text-brume focus:ring-2 focus:ring-teinte/25"
                />
                {/* la flèche paraît dès qu'il y a un mot ; sa place est gardée : le texte ne bouge pas */}
                <button
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => void envoyerCommentaire()}
                  disabled={!mot.trim()}
                  tabIndex={mot.trim() ? 0 : -1}
                  aria-label="Publier le commentaire"
                  className={`presse ios-primary absolute bottom-[2px] right-[2px] flex h-9 w-9 items-center justify-center rounded-full text-white transition-[opacity,transform,scale] duration-200 ${mot.trim() ? 'scale-100 opacity-100' : 'pointer-events-none scale-75 opacity-0'}`}
                >
                  <ArrowUp size={18} strokeWidth={2.6} />
                </button>
              </div>
            </div>
          </>
        </div>
      )}
    </article>
  )
}

/** Les étincelles qui s'échappent de la publication qui vient de se poser : petits cœurs et éclats, en couronne. */
const ETINCELLES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1)
  const d = 70 + (i % 3) * 30
  return { dx: Math.cos(angle) * d * 1.6, dy: Math.sin(angle) * d * 0.75 - 6, r: (i % 2 ? 1 : -1) * (40 + i * 9), coeur: i % 3 === 0, couleur: ['#7A5AE0', '#F0609C', '#F5B700', '#9B85E8'][i % 4], t: (i % 4) * 0.04, taille: 16 + (i % 3) * 5 }
})
function Etincelles() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-visible">
      {ETINCELLES.map((e, i) => (
        <span key={i} className="etincelle" style={{ '--dx': `${e.dx}px`, '--dy': `${e.dy}px`, '--r': `${e.r}deg`, '--t': `${e.t}s` } as CSSProperties}>
          {e.coeur ? <Heart size={e.taille} fill={e.couleur} strokeWidth={0} /> : <Sparkles size={e.taille} fill={e.couleur} color={e.couleur} strokeWidth={1.5} />}
        </span>
      ))}
    </span>
  )
}

const nomCourt = (members: Member[], id: string) => members.find((m) => m.id === id)?.display_name ?? 'Un proche'

/** Les commentaires d'une publication, rangés en fils (Elisa, 29 nov. : « une hiérarchie des commentaires, qu'ils ne
 *  soient pas tous au même niveau »). Une vraie réponse désigne son commentaire (reply_to) ; tant que la base ne sait pas
 *  les garder, une réponse part en commentaire qui commence par « @Prénom » : elle se range sous le dernier commentaire
 *  de cette personne (ou sous le fil où ce commentaire se trouve). */
export function enFils(coms: Moment[], tous: Moment[], members: Member[]) {
  const parDate = (a: Moment, b: Moment) => a.created_at.localeCompare(b.created_at)
  const ordre = [...coms].sort(parDate)
  const noms = members.map((m) => ({ id: m.id, nom: m.display_name.toLowerCase() })).filter((n) => n.nom).sort((a, b) => b.nom.length - a.nom.length)
  const tete = new Map<string, string>()
  const mention = new Map<string, string>()
  ordre.forEach((c, i) => {
    const b = (c.body ?? '').trimStart()
    if (!b.startsWith('@')) return
    const qui = noms.find((n) => b.slice(1).toLowerCase().startsWith(n.nom) && /^(\s|$|[,:])/.test(b.slice(1 + n.nom.length)))
    if (!qui) return
    const avant = ordre.slice(0, i).reverse().find((x) => x.member_id === qui.id)
    if (!avant) return
    const t = tete.get(avant.id) ?? avant.id
    tete.set(c.id, t)
    mention.set(c.id, qui.id)
  })
  const tetes = ordre.filter((c) => !tete.has(c.id))
  const reponsesDe = (c: Moment) => [...tous.filter((m) => m.reply_to === c.id), ...ordre.filter((x) => tete.get(x.id) === c.id)].sort(parDate)
  /** À qui répond une réponse (Elisa, 12 déc. : « comment comprendre à qui on répond ? ») : la personne du « @Prénom »
   *  du début, sinon l'auteur du commentaire qui porte le fil. Le « @Prénom » quitte le texte : l'en-tête de la bulle
   *  le dit (« Papa › Mamie Jo »). */
  const destinataire = (c: Moment, t: Moment): { vers: string; texte: string | null } => {
    const b = (c.body ?? '').trimStart()
    const qui = mention.get(c.id) ?? (b.startsWith('@') ? noms.find((n) => b.slice(1).toLowerCase().startsWith(n.nom) && /^(\s|$|[,:])/.test(b.slice(1 + n.nom.length)))?.id : undefined)
    if (!qui) return { vers: t.member_id, texte: c.body }
    const nom = members.find((m) => m.id === qui)?.display_name ?? ''
    return { vers: qui, texte: b.slice(1 + nom.length).replace(/^[\s,:]+/, '') }
  }
  return { tetes, reponsesDe, destinataire }
}

/** « Réagir » en bas de la publication (Elisa, 28 nov.) : toucher ouvre les réactions, plus besoin de deviner
 *  l'appui long. Une fois qu'on a réagi, le bouton montre sa réaction ; le retoucher permet d'en changer ou de la retirer. */
function BoutonReaction({ ma, n, onOuvrir, onQui }: { ma?: string; n: number; onOuvrir: () => void; onQui?: () => void }) {
  const r = reaction(ma)
  if (!r)
    return (
      <button onClick={onOuvrir} aria-haspopup="true" aria-label="Réagir" className="presse flex min-h-11 select-none items-center gap-1.5 rounded-lg px-1 text-note font-bold text-brume">
        <SmilePlus size={19} strokeWidth={2.2} />
        <span>Réagir</span>
      </button>
    )
  // la pastille : ma réaction (la toucher pour en changer ou la retirer) et combien on est ; le nombre ouvre qui a réagi
  return (
    <span className="flex min-h-11 shrink-0 items-center">
      <span className="flex h-9 items-center rounded-full bg-teinte-doux text-note font-bold text-teinte-fonce">
        <button onClick={onOuvrir} aria-haspopup="true" aria-label={`Ta réaction : ${motDe(r)}. Toucher pour en changer ou la retirer`} className={`presse -my-1 flex h-11 select-none items-center gap-1.5 rounded-full pl-2.5 ${onQui ? 'pr-1' : 'pr-3'}`}>
          <span key={r.cle} className="coeur-touche flex"><ReactionImg r={r} size={19} /></span>
          <span className="max-w-[110px] truncate">{motDe(r)}</span>
          {!onQui && <span aria-hidden="true">· <Nombre n={n} /></span>}
        </button>
        {onQui && (
          <button onClick={onQui} aria-label={`Voir les ${n} réactions`} className="presse -my-1 flex h-11 min-w-9 items-center rounded-full pl-0.5 pr-3">
            <span>· <Nombre n={n} /></span>
          </button>
        )}
      </span>
    </span>
  )
}

/** Ce qu'ouvre « Réagir » : les cinq réactions du panda, la sienne si elle vient d'ailleurs, et « + » pour toutes les
 *  autres. */
function ChoixReaction({ ma, onChoix, onPlus, onClose }: { ma?: string; onChoix: (cle: string | null) => void; onPlus: () => void; onClose: () => void }) {
  const mienne = reaction(ma)
  const liste = mienne && !RAPIDES.some((r) => r.cle === mienne.cle) ? [...RAPIDES, mienne] : RAPIDES
  return (
    <>
      <button className="fixed inset-0 z-60 cursor-default" aria-label="Fermer les réactions" onClick={onClose} />
      <div data-sortie="bulle" className="anim-pop absolute bottom-[calc(100%+6px)] left-1 z-61 flex items-center gap-0.5 rounded-full bg-white p-1.5 shadow-[0_12px_32px_rgba(29,26,43,0.24)]" role="group" aria-label="Choisir une réaction">
        {liste.map((r, i) => (
          <button
            key={r.cle}
            onClick={() => onChoix(ma === r.cle ? null : r.cle)}
            aria-label={r.emoji ? `Réagir avec ${r.emoji}` : r.label}
            aria-pressed={ma === r.cle}
            className={`reaction-choix flex h-11 items-center justify-center rounded-full ${liste.length > 5 ? 'w-[42px]' : 'w-11'} ${ma === r.cle ? 'bg-teinte-doux' : ''}`}
            style={{ animationDelay: `${i * 0.035}s` } as CSSProperties}
          >
            <ReactionImg r={r} size={32} />
          </button>
        ))}
        <button
          onClick={onPlus}
          aria-label="Plus de réactions"
          className="reaction-choix ml-0.5 flex h-11 w-11 items-center justify-center rounded-full"
          style={{ animationDelay: `${liste.length * 0.035}s` } as CSSProperties}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-remplissage text-encre">
            <Plus size={20} strokeWidth={2.6} />
          </span>
        </button>
      </div>
    </>
  )
}

// ═════════════════════════ Ce que quelqu'un a mis dans un album ═════════════════════════

function AjoutAlbum({ a, onAlbum, onPhoto }: { a: Ajout; onAlbum: () => void; onPhoto: (url: string, toutes?: string[]) => void }) {
  const { state } = useHome()
  const { me } = state
  const photos = a.items.filter((i) => (i.kind === 'photo' || i.kind === 'dessin') && i.image_url)
  const autres = a.items.filter((i) => !(i.kind === 'photo' || i.kind === 'dessin'))
  const mots = a.items.filter((i) => i.kind === 'message')
  // ce qui se montre : la première note (ou vocal, ou vidéo), puis les deux derniers petits mots, dans l'ordre où ils ont
  // été écrits ; le reste se compte
  const premier = autres.find((i) => i.kind !== 'message')
  const dits = mots.slice(0, 2).reverse()
  const caches = autres.length - (premier ? 1 : 0) - dits.length
  const plusieurs = a.auteurs.length > 1
  const seulAuteur = a.auteurs[0]
  const moiSeul = !plusieurs && seulAuteur?.id === me.id
  const noms = a.auteurs.map((m) => (m.id === me.id ? 'toi' : m.display_name)).sort((x, y) => Number(x === 'toi') - Number(y === 'toi'))
  const qui = moiSeul ? 'Tu' : plusieurs ? (noms.length > 3 ? `${noms.slice(0, 2).join(', ')} et ${noms.length - 2} autres` : `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`) : seulAuteur?.display_name ?? 'Un proche'
  const phrase = plusieurs
    ? `${a.items.length} souvenirs`
    : ceQuIlAFait(a.items).replace(/^a /, moiSeul ? 'as ' : 'a ').replace(/ à$| dans$/, '')
  const nomAuteur = (id: string | null | undefined) => (id === me.id ? 'Toi' : a.auteurs.find((m) => m.id === id)?.display_name ?? 'Un proche')
  return (
    <article className="fil-carte" aria-label={`Album ${a.folder.name} : ${qui}${plusieurs ? ',' : ''} ${phrase}`}>
      <header className="flex items-center gap-2.5 px-3.5 pt-2">
        {plusieurs ? (
          <span className="relative h-[38px] w-[38px] shrink-0" aria-hidden="true">
            <span className="absolute left-0 top-0"><Avatar m={a.auteurs[1]} size={26} /></span>
            <span className="absolute bottom-0 right-0 rounded-full ring-2 ring-carte"><Avatar m={a.auteurs[0]} size={26} /></span>
          </span>
        ) : seulAuteur ? <Avatar m={seulAuteur} size={38} /> : <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><BookOpen size={18} aria-hidden="true" /></span>}
        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-corps font-bold leading-tight">{a.folder.name}</p>
          <p className="text-note tracking-normal text-brume">{qui}{plusieurs ? ' ·' : ''} {phrase} · {ago(a.at)}</p>
          <MarqueReserve folder={a.folder} className="text-note font-semibold text-teinte-fonce" />
        </div>
      </header>

      {photos.length > 0 && (
        <Mosaique
          photos={photos.map((p) => ({ id: p.id, url: p.image_url!, alt: p.body ?? (p.kind === 'dessin' ? p.title ?? 'Note dessinée' : undefined), dessin: p.kind === 'dessin' }))}
          onPhoto={(k) => onPhoto(photos[k].image_url!, photos.map((p) => p.image_url!))}
        />
      )}
      {(premier || dits.length > 0) && (
        <div className="mx-3.5 mt-2">
          {premier?.kind === 'note' && (
            <div className="rounded-[13px] border border-[#efe5cc] bg-[#fffbef] px-3 py-2.5">
              <p className="font-rond text-corps font-bold">{premier.title || 'Une note'}</p>
              <p className="mt-1 line-clamp-6 whitespace-pre-line wrap-break-word text-sous text-encre/80">{premier.body}</p>
            </div>
          )}
          {premier?.kind === 'audio' && (premier.media_url ? <audio src={premier.media_url} controls preload="metadata" className="w-full" /> : <p className="text-sous text-brume">Un souvenir vocal</p>)}
          {premier?.kind === 'video' && premier.media_url && <video src={premier.media_url} controls playsInline preload="metadata" className="max-h-[340px] w-full rounded-[16px] bg-black" />}
          {dits.map((d, n) => (
            <p key={d.id} className={`line-clamp-6 wrap-break-word text-corps ${n || premier ? 'mt-2' : ''}`}>
              {plusieurs && <span className="font-bold">{nomAuteur(d.author_id)} : </span>}« {d.body} »
            </p>
          ))}
          {caches > 0 && <p className="mt-2 text-note text-brume">Et {caches} autre{caches > 1 ? 's' : ''} souvenir{caches > 1 ? 's' : ''}</p>}
        </div>
      )}
      <div className="fil-trait mx-3.5 mt-1.5 border-t">
        <button type="button" onClick={() => (tap(), onAlbum())} className="presse flex min-h-11 w-full items-center gap-2 rounded-lg px-1 text-left text-note font-bold text-teinte-fonce">
          <BookOpen size={17} aria-hidden="true" /> <span className="flex-1">Ouvrir l’album</span> <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}

type EtatPastille = { texte: string; cle: number; sort: boolean } | null

/** Ce qu'on vient de faire, dit là où on l'a fait (la relecture du 6 déc. : pas de bannière) : une pastille qui
 *  arrive d'un pop, reste un instant, puis s'efface. */
function usePastille(ms = 1700): [EtatPastille, (texte: string) => void] {
  const [p, setP] = useState<EtatPastille>(null)
  const cle = p?.cle
  useEffect(() => {
    if (cle === undefined) return
    const sort = window.setTimeout(() => setP((x) => (x?.cle === cle ? { ...x, sort: true } : x)), ms)
    const fin = window.setTimeout(() => setP((x) => (x?.cle === cle ? null : x)), ms + 300)
    return () => {
      window.clearTimeout(sort)
      window.clearTimeout(fin)
    }
  }, [cle, ms])
  return [p, (texte: string) => setP({ texte, cle: Date.now(), sort: false })]
}

function Pastille({ p, petite = false }: { p: EtatPastille; petite?: boolean }) {
  return (
    <span role="status" aria-live="polite" className="contents">
      {p && (
        <span key={p.cle} className={`flex shrink-0 items-center gap-1 rounded-full bg-teinte-doux font-bold text-teinte-fonce ${petite ? 'h-6 pl-1.5 pr-2 text-mini' : 'h-7 pl-2 pr-2.5 text-legende'} ${p.sort ? 'anim-efface' : 'anim-pop'}`}>
          <Check size={petite ? 12 : 13} strokeWidth={3.2} aria-hidden="true" className="icone-saute" />
          <span className="max-w-40 truncate">{p.texte}</span>
        </span>
      )}
    </span>
  )
}

/** La place d'une photo seule : sa vraie forme, sans jamais l'agrandir plus que ses pixels. */
const styleDeForme = (f: Forme | null) => (f ? ({ '--forme': String(f[0] / f[1]), '--large': `${f[0]}px` } as CSSProperties) : undefined)

/** Une photo seule, en grand : elle garde sa forme (Elisa, 30 nov. et 28 déc.). Sa place est réservée si ce téléphone l'a déjà
 *  vue ; sinon elle prend sa taille en douceur dès qu'elle arrive. */
function PhotoSeule({ src, alt, label, onClick }: { src: string; alt: string; label: string; onClick: () => void }) {
  const nom = nomDePhoto(src) ?? src
  const [vue, setVue] = useState<{ nom: string; forme: Forme | null } | null>(null)
  const ici = vue?.nom === nom ? vue : null
  return (
    <button type="button" onClick={onClick} className="fil-media fil-image-seule block" data-vue={ici ? '' : undefined} style={styleDeForme(ici?.forme ?? formeDe(src))} aria-label={label}>
      <img
        src={src} alt={alt} loading="lazy" className="block"
        onLoad={(e) => {
          const { naturalWidth: l, naturalHeight: h } = e.currentTarget
          const forme: Forme | null = l && h ? [l, h] : null
          if (forme) retenirForme(src, forme)
          setVue({ nom, forme })
        }}
        onError={() => setVue({ nom, forme: null })}
      />
    </button>
  )
}

/** Trois aperçus au maximum. La dernière tuile signale le reste et la galerie garde toutes les photos. */
function Mosaique({ photos, onPhoto }: { photos: { id: string; url: string; alt?: string; dessin?: boolean }[]; onPhoto: (i: number) => void }) {
  if (photos.length === 0) return null
  // une note dessinée seule : seulement le dessin, au centre d'un papier de la taille d'une mosaïque (Elisa, 6 déc. :
  // la feuille entière faisait un grand rectangle blanc, le trait tout en bas)
  if (photos.length === 1 && photos[0].dessin) {
    return (
      <button type="button" onClick={() => onPhoto(0)} className="fil-media block" aria-label={photos[0].alt ? `${photos[0].alt} : voir le dessin en grand` : 'Voir le dessin en grand'}>
        <DessinSurPapier src={photos[0].url} className="aspect-16/10 w-full rounded-[13px] border border-[#efe5cc]" marge="p-3" />
      </button>
    )
  }
  if (photos.length === 1) {
    return (
      <PhotoSeule src={photos[0].url} alt="" label={photos[0].alt || 'Voir la photo en grand'} onClick={() => onPhoto(0)} />
    )
  }

  const vues = photos.slice(0, 3)
  return (
    <div className="fil-media fil-mosaique" data-photos={vues.length}>
      {vues.map((p, i) => {
        const reste = i === 2 ? photos.length - vues.length : 0
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onPhoto(i)}
            className="relative block min-h-0 min-w-0 overflow-hidden border-0 bg-remplissage p-0"
            aria-label={reste ? `Ouvrir la galerie de ${photos.length} photos` : p.alt || `Photo ${i + 1} sur ${photos.length}`}
          >
            {p.dessin ? <DessinSurPapier src={p.url} className="absolute inset-0" marge="p-2" /> : <img src={p.url} alt="" loading="lazy" className="absolute inset-0 block h-full w-full object-cover" />}
            {reste > 0 && <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-black/55 font-rond text-titre1 font-bold text-white">+{reste}</span>}
          </button>
        )
      })}
    </div>
  )
}

// ═════════════════════════ Les commentaires ═════════════════════════

const AVATAR_COMMENTAIRE = 34

function FeuilleCommentaires({ post, ecrire, repondre, onPhoto, onClose }: { post: Moment; ecrire: boolean; repondre?: string; onPhoto: (url: string, toutes?: string[]) => void; onClose: () => void }) {
  const { state, run } = useHome()
  const { me, members, moments, reactions, family } = state
  const parDate = (a: Moment, b: Moment) => a.created_at.localeCompare(b.created_at)
  // les commentaires en fils : chacun, puis ses réponses en retrait (un seul étage, comme Instagram ou Facebook)
  const fils = enFils(moments.filter((m) => m.reply_to === post.id), moments, members)
  const liste = fils.tetes.slice().sort(parDate)
  const reponses = fils.reponsesDe
  const retraits = useRetraits()
  const total = liste.reduce((n, c) => n + [c, ...reponses(c)].filter((x) => !retraits.has(`commentaire:${x.id}`)).length, 0)
  const auteur = members.find((m) => m.id === post.member_id)
  const [texte, setTexte] = useState('')
  // Répondre (Elisa, 29 nov. : « pouvoir répondre aux commentaires également ») : le commentaire auquel on répond
  const [reponse, setReponse] = useState<Moment | null>(() => (repondre ? moments.find((m) => m.id === repondre) ?? null : null))
  // …et, quand on répond à une réponse, celle-là précisément (Elisa, 14 déc. : « comment savoir à qui je réponds, tout
  // est sur la même hiérarchie ») : c'est elle qui est cerclée pendant qu'on écrit, et elle sera citée au-dessus de
  // ce qu'on envoie, comme dans une messagerie. Les réponses restent sur un seul étage.
  const [vise, setVise] = useState<Moment | null>(null)
  // le message cité qu'on est allé revoir : il s'éclaire un instant
  const [revu, setRevu] = useState<string | null>(null)
  useEffect(() => {
    if (!revu) return
    const t = window.setTimeout(() => setRevu(null), 2300)
    return () => window.clearTimeout(t)
  }, [revu])
  // Modifier (Elisa, 2 déc. : « Modifier » et « Supprimer » dans un menu ··· ) : le commentaire qu'on corrige, dans le
  // champ du bas, à la place d'un nouveau commentaire
  const [edition, setEdition] = useState<Moment | null>(null)
  const zone = useRef<HTMLTextAreaElement>(null)
  const fin = useRef<HTMLDivElement>(null)
  const avant = useRef(liste.length)
  // le commentaire ou la réponse qu'on vient d'envoyer (Elisa, 6 déc. : « il faut qu'on nous passe direct dessus ») :
  // la feuille l'amène au milieu, tout de suite (sans attendre le serveur), et il s'éclaire un instant
  const [envoye, setEnvoye] = useState<string | null>(null)
  useEffect(() => {
    if (!envoye) return
    const t = window.setTimeout(() => setEnvoye(null), 2400)
    return () => window.clearTimeout(t)
  }, [envoye])
  const nomDe = (id: string) => members.find((m) => m.id === id)?.display_name ?? 'un proche'
  // un commentaire arrive (le sien, ou celui d'un proche) : on le montre
  useEffect(() => {
    if (liste.length > avant.current && !envoye) montrerDans(fin.current, 'end')
    avant.current = liste.length
  }, [liste.length]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (ecrire) window.setTimeout(() => zone.current?.focus(), 350)
  }, [ecrire])
  // ouverte pour répondre : le commentaire se montre, au-dessus du clavier
  useEffect(() => {
    if (repondre) window.setTimeout(() => montrerDans(document.getElementById(`com-${repondre}`), 'center'), 380)
  }, [repondre])
  // la zone grandit avec le commentaire (jusqu'à 5 lignes)
  useLayoutEffect(() => {
    const z = zone.current
    if (!z) return
    ajusterChampCommentaire(z, 44)
  }, [texte, reponse, edition])

  /** Répondre à c : à un commentaire, ou (pour une réponse) au commentaire qui la porte, en nommant la personne. Un
   *  seul étage de réponses : on ne répond jamais « sous » une réponse (pas de décalage en escalier). */
  const repondreA = (c: Moment, sous?: Moment) => {
    tap()
    const tete = sous ?? (c.reply_to && c.reply_to !== post.id ? moments.find((m) => m.id === c.reply_to) ?? c : c)
    if (edition) {
      setEdition(null)
      setTexte('')
    }
    setReponse(tete)
    // une réponse du fil : c'est elle qu'on vise (plus de « @Prénom » écrit dans le champ : la citation le dira, même
    // quand on se répond à soi-même) ; le commentaire qui porte le fil : rien à citer, on est juste dessous
    setVise(tete.id !== c.id ? c : null)
    zone.current?.focus()
    window.setTimeout(() => montrerDans(dansLaFeuille(c) ?? document.getElementById(`com-${tete.id}`), 'center'), 380)
  }
  /** Un commentaire ou une réponse, dans cette feuille (le même commentaire peut aussi être dans le fil, derrière). */
  const dansLaFeuille = (c: Moment) => fin.current?.closest('.ios-sheet')?.querySelector(`[data-com="${cleCommentaire(c)}"]`)
  /** Toucher une citation : on retrouve le message cité, qui s'éclaire un instant. */
  const revoir = (c: Moment) => {
    tap()
    setRevu(null)
    window.setTimeout(() => setRevu(c.id), 30)
    montrerDans(dansLaFeuille(c), 'center')
  }
  /** Modifier mon commentaire : son texte dans le champ, le curseur à la fin. */
  const modifier = (c: Moment) => {
    setReponse(null)
    setVise(null)
    setEdition(c)
    setTexte(c.body ?? '')
    window.setTimeout(() => {
      const z = zone.current
      if (!z) return
      z.focus()
      z.setSelectionRange(z.value.length, z.value.length)
      montrerDans(document.getElementById(`com-${c.id}`), 'center')
    }, 380)
  }
  /** Ne plus répondre, ne plus modifier : le champ redevient « Écrire un commentaire… ». */
  const annuler = () => {
    tap()
    if (edition) setTexte('')
    setEdition(null)
    setReponse(null)
    setVise(null)
  }
  const enregistrer = async (c: Moment, t: string) => {
    setEdition(null)
    setTexte('')
    if (t === (c.body ?? '').trim()) return
    const ok = await run(
      (api) => api.modifierCommentaire(c, t),
      undefined,
      (st: FamilyState) => ({ ...st, moments: st.moments.map((m) => (m.id === c.id ? { ...m, body: t, modifie_le: new Date().toISOString() } : m)) }),
    )
    if (ok) success()
    else {
      setEdition(c)
      setTexte((x) => x || t)
    }
  }

  const envoyer = async () => {
    const t = texte.trim().slice(0, 1000)
    if (!t) return
    if (edition) return void enregistrer(edition, t)
    const sous = reponse
    const cite = sous ? vise : null
    setTexte('')
    setReponse(null)
    setVise(null)
    const provisoire: Moment = { id: `envoi-${uid()}`, family_id: family.id, member_id: me.id, image_path: null, body: t, challenge: null, created_at: new Date().toISOString(), reply_to: sous?.id ?? post.id, vise: cite?.id ?? null }
    setEnvoye(provisoire.id)
    // (dans la feuille : le même commentaire est aussi dans le fil, derrière)
    window.setTimeout(() => montrerDans(fin.current?.closest('.ios-sheet')?.querySelector(`[data-com="${provisoire.id}"]`), 'center'), 60)
    const ok = await run(
      async (api) => {
        if (!sous) return api.postMoment(family.id, me.id, { body: t, replyTo: post.id })
        try {
          await api.postMoment(family.id, me.id, { body: t, replyTo: sous.id, vise: cite?.id })
        } catch (e) {
          // la base ne sait pas encore garder les réponses : un commentaire qui nomme la personne, en attendant
          if (!/COMMENTAIRE_INVALIDE/.test(String((e as Error)?.message))) throw e
          const nom = `@${nomDe((cite ?? sous).member_id)}`
          await api.postMoment(family.id, me.id, { body: t.startsWith('@') ? t : `${nom} ${t}`, replyTo: post.id })
        }
      },
      undefined,
      (st: FamilyState) => ({ ...st, moments: [provisoire, ...st.moments] }),
    )
    if (ok) success()
    else {
      setEnvoye(null)
      setTexte((x) => x || t)
      setReponse(sous)
      setVise(cite)
    }
  }
  // celui à qui on répond : la réponse visée, sinon le commentaire qui porte le fil
  const aQui = vise ?? reponse

  return (
    <Sheet
      title="Commentaires"
      tall
      onClose={onClose}
      footer={
        // plus de bandeau « Réponse à … » au-dessus du champ (Elisa, 2 déc.) : le champ le dit (« Répondre à Ely… »,
        // « Modifier ton commentaire… »), le commentaire visé est cerclé, et la croix, dans le champ, l'annule
        <div className="flex items-end gap-2">
          <div className="relative min-w-0 flex-1">
            <textarea data-sans-ok
              ref={zone}
              rows={1}
              value={texte}
              maxLength={1000}
              onChange={(e) => setTexte(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) {
                  e.preventDefault()
                  void envoyer()
                }
                if (e.key === 'Escape' && (reponse || edition)) annuler()
              }}
              placeholder={edition ? 'Modifier ton commentaire…' : aQui ? (aQui.member_id === me.id ? 'Ta réponse…' : `Répondre à ${nomDe(aQui.member_id)}…`) : 'Écrire un commentaire…'}
              aria-label={edition ? 'Ton commentaire, à modifier' : aQui ? `Ta réponse à ${aQui.member_id === me.id ? 'ton commentaire' : nomDe(aQui.member_id)}` : 'Ton commentaire'}
              className={`block min-h-11 w-full resize-none overflow-y-auto rounded-groupe bg-carte py-[10px] pl-4 text-corps leading-(--l-corps) shadow-carte outline-hidden placeholder:overflow-hidden placeholder:text-ellipsis placeholder:whitespace-nowrap placeholder:text-brume focus:ring-2 focus:ring-teinte/40 ${reponse || edition ? 'pr-11' : 'pr-4'}`}
            />
            {(reponse || edition) && (
              <button
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={annuler}
                className="anim-pop absolute bottom-[6px] right-[6px] grid h-8 w-8 place-items-center rounded-full bg-neutre text-brume"
                aria-label={edition ? 'Ne plus modifier ce commentaire' : 'Ne plus répondre à ce commentaire'}
              >
                <X size={15} strokeWidth={2.6} />
              </button>
            )}
          </div>
          {/* Comme « Publier » : gris neutre quand il n’y a rien à envoyer, violet dès le premier mot. */}
          <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => void envoyer()} disabled={!texte.trim()} className={`presse btn-fondu flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${texte.trim() ? 'bg-teinte text-white shadow-[0_6px_16px_-8px_rgba(104,64,204,0.75)]' : 'cursor-not-allowed bg-encre/6 text-encre/35'}`} aria-label={edition ? 'Enregistrer la modification' : reponse ? 'Publier la réponse' : 'Publier le commentaire'}>
            {edition ? <Check key="ok" size={21} strokeWidth={2.8} className="anim-pop" /> : <ArrowUp key={String(!!texte.trim())} size={21} strokeWidth={2.6} className={texte.trim() ? 'icone-saute' : ''} />}
          </button>
        </div>
      }
    >
      {/* la publication, en petit : posée sur un fond gris doux, sans ombre, elle ne se confond plus avec les bulles
          blanches des commentaires (la relecture du 6 déc.) ; un trait et le nombre de commentaires les séparent */}
      {auteur && (
        <div className="flex items-start gap-3 rounded-groupe bg-remplissage p-3">
          <Avatar m={auteur} size={36} />
          <div className="min-w-0 flex-1">
            <p className="text-sous font-bold">
              {auteur.display_name} <span className="font-normal text-brume">· {ago(post.created_at)}</span>
            </p>
            {post.body && <p className="mt-0.5 line-clamp-3 whitespace-pre-wrap wrap-break-word text-sous">{post.body}</p>}
            {!post.body && post.audio_path && <p className="mt-0.5 text-sous text-brume">Un vocal</p>}
            {!post.body && post.sticker && <p className="mt-0.5 text-sous text-brume">Un sticker</p>}
            {!post.body && post.video_path && <p className="mt-0.5 text-sous text-brume">Une vidéo</p>}
          </div>
          {!post.image_url && post.poster_url && (
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-black">
              <img src={post.poster_url} alt="" className="h-full w-full object-cover" />
              <Video size={16} className="absolute bottom-1 right-1 text-white drop-shadow-sm" />
            </span>
          )}
          {post.image_url && (
            <button onClick={() => onPhoto(post.image_url!, photosDe(post))} className="h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-remplissage" aria-label="Voir la photo en grand">
              <img src={post.image_url} alt="" className="h-full w-full object-cover" />
            </button>
          )}
        </div>
      )}

      {liste.length > 0 && (
        <div className="mb-3 mt-4 flex items-center gap-3 px-1 text-note font-semibold text-brume">
          <span><Nombre n={total} /> commentaire{total > 1 ? 's' : ''}</span>
          <span className="h-px flex-1 bg-trait" aria-hidden="true" />
        </div>
      )}
      {liste.length === 0 ? (
        <div className="mt-2 flex flex-col items-center px-6 py-6 text-center">
          <MochiLa pose="chut" taille={118} />
          <p className="font-rond text-titre3">Pas encore de commentaire</p>
          <p className="mt-1 text-sous text-brume">Écris le premier : toute la famille le verra.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {liste.map((c) => {
            const rep = reponses(c)
            return (
              <div key={cleCommentaire(c)} id={`com-${c.id}`}>
                <Commentaire c={c} neuf={envoye === cleCommentaire(c) || revu === c.id} aime={reactions.some((r) => r.moment_id === c.id && r.member_id === me.id)} nbAime={reactions.filter((r) => r.moment_id === c.id).length} nbReponses={moments.filter((m) => m.reply_to === c.id).length} cible={(reponse?.id === c.id && !vise) || edition?.id === c.id} repondu={reponse?.id === c.id && !vise} onRepondre={() => repondreA(c)} onModifier={() => modifier(c)} />
                {rep.length > 0 && (
                  // les réponses, en retrait sous le commentaire, reliées à lui par un fin trait : un retrait court
                  // (Elisa, 2 déc.), le trait sous le milieu de son avatar
                  // le même espace partout (Elisa, 8 déc.) : sous un « Répondre », 12 points jusqu'au commentaire suivant,
                  // réponse ou pas
                  <div className="mt-3 space-y-3.5 border-l-2 border-trait pl-3" style={{ marginLeft: (AVATAR_COMMENTAIRE - 2) / 2 }}>
                    {rep.map((r) => {
                      const d = fils.destinataire(r, c)
                      // elle répond à une autre réponse du fil : celle-là est citée au-dessus (et la flèche « › Prénom »
                      // n'a plus rien à dire) ; elle répond au commentaire qui porte le fil : rien, elle est dessous
                      const cite = r.vise ? rep.find((x) => x.id === r.vise) : undefined
                      return <Commentaire key={cleCommentaire(r)} c={r} petit neuf={envoye === cleCommentaire(r) || revu === r.id} aime={reactions.some((x) => x.moment_id === r.id && x.member_id === me.id)} nbAime={reactions.filter((x) => x.moment_id === r.id).length} texte={d.texte} vers={cite ? undefined : d.vers} cite={cite} onCite={cite ? () => revoir(cite) : undefined} cible={edition?.id === r.id || vise?.id === r.id} repondu={vise?.id === r.id} onRepondre={() => repondreA(r, c)} onModifier={() => modifier(r)} />
                    })}
                  </div>
                )}
                <div id={`com-${c.id}-fin`} />
              </div>
            )
          })}
        </div>
      )}
      <div ref={fin} className="h-1" />
    </Sheet>
  )
}

/** Le commentaire qu'on vient d'envoyer garde sa clé quand le vrai arrive du serveur : il ne disparaît pas pour
 *  réapparaître en fondu (le même « saut » que les tâches cochées, Elisa, 4 déc.). Un même texte envoyé deux fois
 *  ne se confond pas : chaque envoi ne sert qu'à un seul commentaire. */
const clesEnvoi = new Map<string, string>()
const clesReelles = new Map<string, string>()
const signatureCom = (m: Moment) => `${m.member_id}|${m.reply_to}|${(m.body ?? '').trim()}`
function cleCommentaire(c: Moment): string {
  if (c.id.startsWith('envoi-')) {
    clesEnvoi.set(signatureCom(c), c.id)
    return c.id
  }
  const deja = clesReelles.get(c.id)
  if (deja) return deja
  const sig = signatureCom(c)
  const envoi = clesEnvoi.get(sig)
  if (!envoi) return c.id
  clesEnvoi.delete(sig)
  clesReelles.set(c.id, envoi)
  return envoi
}

/** Un commentaire (Elisa, 2 déc. : « la ligne d'actions sous chaque commentaire reste trop chargée ») : la bulle,
 *  avec « ··· » en haut à droite (Copier, Modifier, Supprimer : une action qui efface ne se montre plus à côté des
 *  autres) ; dessous, en petit, l'heure, un cœur à la place de « J'aime », et « Répondre ». */
/** On peut corriger son commentaire pendant une minute après l'avoir envoyé (Elisa, 14 déc.). */
const DELAI_MODIFIER = 60_000

function Commentaire({ c, texte, vers, cite, onCite, aime, nbAime, nbReponses = 0, petit = false, cible = false, repondu = false, neuf = false, onRepondre, onModifier }: { c: Moment; texte?: string | null; /** une réponse : la personne à qui elle répond */ vers?: string; /** une réponse à une autre réponse du fil : le message cité au-dessus (on le touche pour le retrouver) */ cite?: Moment; onCite?: () => void; aime: boolean; nbAime: number; nbReponses?: number; petit?: boolean; cible?: boolean; /** c'est à lui qu'on répond (« Répondre » en violet) */ repondu?: boolean; /** on vient de l'envoyer : il s'éclaire un instant */ neuf?: boolean; onRepondre: () => void; onModifier: () => void }) {
  const { state, run } = useHome()
  const { me, members } = state
  const auteur = members.find((m) => m.id === c.member_id)
  const provisoire = c.id.startsWith('envoi-')
  // envoyé d'ici : il s'affiche tout de suite, puis s'éclaire quand le serveur l'a ; pas de second fondu
  const envoyeIci = useRef(provisoire)
  const [eclat, setEclat] = useState(0)
  const [pastille, montrer] = usePastille()
  const mien = c.member_id === me.id
  // « Modifier » : pendant une minute après l'envoi, plus ensuite (Elisa, 14 déc.) ; le menu se met à jour tout seul
  // quand la minute est passée
  const retrait = useRetraits().get(`commentaire:${c.id}`)
  const [, revoirMenu] = useState(0)
  const resteModifier = mien && !provisoire ? DELAI_MODIFIER - (Date.now() - new Date(c.created_at).getTime()) : 0
  const modifiable = resteModifier > 0
  useEffect(() => {
    if (!modifiable) return
    const t = window.setTimeout(() => revoirMenu((n) => n + 1), Math.max(0, DELAI_MODIFIER - (Date.now() - new Date(c.created_at).getTime())) + 60)
    return () => window.clearTimeout(t)
  }, [modifiable, c.created_at])
  if (!auteur) return null
  const extrait = (t?: string | null) => (t ?? '').replace(/\s+/g, ' ').trim() || 'Commentaire'
  const qui = mien ? 'ton commentaire' : `le commentaire ${elideDe(auteur.display_name)}`
  const actions: { label: string; destructive?: boolean; go: () => void }[] = provisoire
    ? []
    : [
        ...(c.body ? [{ label: 'Copier le texte', go: () => void navigator.clipboard?.writeText(c.body!).then(() => (tap(), montrer('Copié'))).catch(() => undefined) }] : []),
        ...(mien && c.body && state.modifiables && modifiable ? [{ label: 'Modifier', go: onModifier }] : []),
        ...(peutSupprimer(c.member_id, me, state.family)
          ? [{
              label: 'Supprimer',
              destructive: true,
              go: async () => {
                const supprimer = () => run((api) => api.deleteMoment(c))
                // des réponses partent avec lui : on demande ; sinon, il se barre et « Annuler » le rend (Elisa, 17 déc.)
                if (!nbReponses) return choc(), void retirerSurPlace({ cle: `commentaire:${c.id}`, nom: extrait(c.body), feuille: true, faire: async () => (await finDuPli(), await supprimer()) })
                const message = nbReponses > 1 ? `Ses ${nbReponses} réponses partent avec lui.` : 'Sa réponse part avec lui.'
                if (await confirmer({ title: 'Supprimer ce commentaire ?', message, confirm: 'Supprimer', destructive: true })) choc(), void retirerConfirme(`commentaire:${c.id}`, supprimer)
              },
            }]
          : []),
      ]
  const menu = async () => {
    tap()
    const i = await choisir({ actions })
    if (i >= 0) actions[i].go()
  }
  const aimer = () => {
    select()
    if (!aime) setEclat(Date.now())
    void run((api) => api.react(c, me.id, aime ? null : 'coeur'), undefined, (st: FamilyState) => ({
      ...st,
      reactions: [...st.reactions.filter((r) => !(r.moment_id === c.id && r.member_id === me.id)), ...(aime ? [] : [{ moment_id: c.id, member_id: me.id, emoji: 'coeur' }])],
    }))
  }
  if (retrait)
    return (
      <Repli retire={retrait.cle} ferme={retrait.phase === 'part'}>
        <div className="flex items-center gap-2.5">
          <span data-reste="tete" className="opacity-50"><Avatar m={auteur} size={petit ? 28 : AVATAR_COMMENTAIRE} /></span>
          <LigneRetiree nom={extrait(c.body)} retrait={retrait} className="flex-1 rounded-[18px] bg-carte py-1.5 pl-3.5 pr-2 shadow-carte" />
        </div>
      </Repli>
    )
  return (
    <div data-com={cleCommentaire(c)} data-retire={`commentaire:${c.id}`} className={`flex items-start gap-2.5 transition-opacity ${provisoire ? 'opacity-60' : envoyeIci.current ? '' : 'anim-fondu'}`}>
      <span data-reste="tete" className="shrink-0"><Avatar m={auteur} size={petit ? 28 : AVATAR_COMMENTAIRE} /></span>
      <div className="min-w-0 flex-1">
        {/* le commentaire auquel on répond (ou qu'on modifie) : un liseré lavande, le temps d'écrire */}
        <div className={`relative rounded-[18px] bg-carte py-2 pl-3.5 shadow-carte transition-shadow duration-200 ${actions.length ? 'pr-10' : 'pr-3.5'} ${cible ? 'ring-2 ring-teinte/35' : ''} ${neuf ? 'com-arrive' : ''}`}>
          {(() => {
            // une réponse dit à qui elle répond, comme une flèche : « Papa › Mamie Jo » (« › toi » quand c'est moi)
            const cibleNom = vers && vers !== c.member_id ? (vers === me.id ? 'toi' : members.find((m) => m.id === vers)?.display_name) : undefined
            return (
              <p className="flex min-w-0 items-center gap-1 text-note font-bold" aria-label={cibleNom ? `${auteur.display_name}, en réponse à ${cibleNom}` : undefined}>
                <span className="truncate">{auteur.display_name}</span>
                {cibleNom && (
                  <>
                    <ChevronRight size={13} strokeWidth={3} className="shrink-0 text-brume" aria-hidden="true" />
                    <span className="truncate font-semibold text-teinte-fonce">{cibleNom}</span>
                  </>
                )}
              </p>
            )
          })()}
          {cite && (() => {
            // le message auquel elle répond, cité comme dans une messagerie : une petite flèche « en réponse à », le
            // prénom, le début du message, dans une pastille lavande à la taille du texte (sans barre : Elisa, 14 déc.)
            const nom = cite.member_id === me.id ? 'Toi' : members.find((m) => m.id === cite.member_id)?.display_name ?? 'Un proche'
            const extrait = (cite.body ?? '').replace(/\s+/g, ' ').trim() || (cite.sticker ? 'Un sticker' : 'Un message')
            return (
              <button type="button" onClick={onCite} className="com-cite presse my-1 flex min-h-7 w-fit max-w-full min-w-0 items-center gap-1.5 rounded-full py-0.5 pl-2 pr-3 text-left text-mini" aria-label={`En réponse à ${nom === 'Toi' ? 'ton message' : nom} : ${extrait.slice(0, 80)}. Revoir ce message`}>
                <Reply size={13} strokeWidth={2.8} className="shrink-0 text-teinte" aria-hidden="true" />
                <span className="max-w-[45%] shrink-0 truncate font-bold text-teinte-fonce">{nom}</span>
                <span className="min-w-0 flex-1 truncate text-brume">{extrait}</span>
              </button>
            )
          })()}
          {(texte ?? c.body) && <p data-nom="" className="whitespace-pre-wrap wrap-break-word text-sous"><AvecMention texte={(texte ?? c.body)!} /></p>}
          {c.sticker && <StickerImg cle={c.sticker} className="mt-1 block h-16 w-16 object-contain" />}
          {actions.length > 0 && (
            <button type="button" onClick={() => void menu()} aria-haspopup="menu" aria-label={`Options pour ${qui}`} className="presse cible absolute right-1.5 top-1 grid h-8 w-8 place-items-center rounded-full text-brume">
              <Ellipsis size={18} strokeWidth={2.4} aria-hidden="true" />
            </button>
          )}
        </div>
        {/* de l'air au-dessus et au-dessous de « Répondre » (Elisa, 8 déc.) : la ligne ne colle plus au commentaire suivant */}
        <div className="mb-1 mt-1.5 flex flex-wrap items-center gap-x-4 pl-2 text-mini text-brume">
          <span>
            {provisoire ? 'Envoi…' : Ago(c.created_at)}
            {c.modifie_le && !provisoire && <> · modifié</>}
          </span>
          {!provisoire && (
            <button type="button" onClick={aimer} aria-pressed={aime} aria-label={`J’aime${nbAime ? ` (${nbAime})` : ''}`} className={`presse cible flex items-center gap-1 font-semibold ${aime ? 'text-[#D23F72]' : ''}`}>
              <span className="relative grid place-items-center">
                <Heart key={String(aime)} size={15} strokeWidth={2.3} fill={aime ? '#D23F72' : 'none'} className={aime ? 'coeur-touche' : ''} aria-hidden="true" />
                <Eclat tour={eclat} couleur="#D23F72" />
              </span>
              {nbAime > 0 && <Nombre n={nbAime} />}
            </button>
          )}
          {!provisoire && (
            <button type="button" onClick={onRepondre} className={`presse cible font-semibold ${repondu ? 'text-teinte-fonce' : ''}`} aria-label={`Répondre à ${mien ? 'ton commentaire' : auteur.display_name}`}>
              Répondre
            </button>
          )}
          <Pastille p={pastille} petite />
        </div>
      </div>
    </div>
  )
}

// ═════════════════════════ Publier ═════════════════════════

function NouvellePublication({ fichier, video: videoChoisie, brouillon, outil, dicter, onSondage, onDepart, onClose }: { fichier?: File; video?: File; brouillon?: Brouillon; outil?: 'lien' | 'sticker'; dicter?: boolean; onSondage: (q: { question: string; photo?: Blob; masque?: string | null }) => void; onDepart?: () => void; onClose: (publie: boolean) => void }) {
  const { state, run, toast } = useHome()
  // la dictée : sur le site, le texte s'écrit pendant qu'on parle ; dans l'appli, le micro du clavier d'iOS
  const [dictee, setDictee] = useState<'ecoute' | 'clavier' | null>(null)
  const ecoute = useRef<Reconnaissance | null>(null)
  useEffect(() => () => ecoute.current?.stop(), [])
  const { me, family, folders, folderMembers, members } = state
  const [texte, setTexte] = useState(brouillon?.texte ?? '')
  const [masqueLien, setMasqueLien] = useState<string | null>(brouillon?.apercuLienMasque ?? null)
  const [champLien, setChampLien] = useState(outil === 'lien')
  const [saisieLien, setSaisieLien] = useState('')
  const [masqueSaisie, setMasqueSaisie] = useState<string | null>(null)
  const [lecturePressePapier, setLecturePressePapier] = useState(false)
  const lienDetecte = extraireLienMedia(texte)
  const lien = apercuMedia(texte, masqueLien)
  const lienSaisi = extraireLienMedia(saisieLien)
  const lienAvantAjout = apercuMedia(saisieLien, masqueSaisie)
  const [titreLien, setTitreLien] = useState(brouillon?.apercuLien?.titre ?? '')
  const [urlTitreLien, setUrlTitreLien] = useState(brouillon?.apercuLien?.url ?? '')
  const [vignetteUrl, setVignetteUrl] = useState(brouillon?.apercuLien?.vignette ? brouillon.apercuLien.url : '')
  const titreActuel = lien?.url === urlTitreLien ? titreLien : ''
  useEffect(() => { setMasqueLien(m => masqueLienActuel(lienDetecte, m)) }, [lienDetecte?.url])
  useEffect(() => { setMasqueSaisie(m => masqueLienActuel(lienSaisi, m)) }, [lienSaisi?.url])
  const texteAvecLien = (courant: string, url: string) => liensMedia(courant).some((l) => l.url === url) ? courant : [courant, url].filter(Boolean).join('\n')
  const lienTropLong = !!lienSaisi && texteAvecLien(texte.trim(), lienSaisi.url).length > 1000
  const texteRef = useRef(texte)
  texteRef.current = texte
  const ajouterLien = (url: string) => {
    const courant = texteRef.current.trim()
    const suivant = texteAvecLien(courant, url)
    if (suivant.length > 1000) {
      setChampLien(true)
      setSaisieLien(url)
      return
    }
    setTexte(suivant)
    setMasqueLien(masqueSaisie === url && extraireLienMedia(suivant)?.url === url ? url : null)
    setChampLien(false)
    setSaisieLien('')
    setMasqueSaisie(null)
  }
  const ouvrirLien = async () => {
    tap()
    if (lecturePressePapier) return
    if (champLien) { setChampLien(false); return }
    if (lienDetecte && !lien) { setMasqueLien(null); return }
    setLecturePressePapier(true)
    try {
      const copie = await navigator.clipboard?.readText?.()
      const trouve = extraireLienMedia(copie ?? '')
      if (trouve) { ajouterLien(trouve.url); return }
    } catch { /* Safari : le collage manuel reste disponible */ }
    finally { setLecturePressePapier(false) }
    setChampLien(true)
  }

  // le brouillon de cette publication (repris, ou créé au premier « Garder en brouillon »)
  const brouillonId = useRef(brouillon?.id ?? null)
  // la vidéo telle qu'on l'a choisie : c'est elle que garde un brouillon
  const videoSource = useRef<Blob | null>(null)
  // les photos de la publication (jusqu'à 10 quand la base sait les garder) ; la première fait la couverture
  const [photos, setPhotos] = useState<Photo_[]>([])
  const photo = photos[0] ?? null
  const vignetteActive = !!lien && lien.url === vignetteUrl && photos.length === 1
  // la photo passe aussi sur « Photos et dessins », le widget de la famille, comme celle du défi (Elisa, 25 déc. : « qu'il y
  // ait les photos spontanées et tout ») : le même réglage, gardé d'une fois à l'autre
  const [surWidget, setSurWidget] = useState(surWidgets)
  const [sticker, setSticker] = useState<string | null>(brouillon?.sticker ?? null)
  const [tiroir, setTiroir] = useState(outil === 'sticker')
  const tiroirBas = useRef<HTMLDivElement>(null)
  // la photo qu'on décore (sa place dans la publication)
  const [decorer, setDecorer] = useState<{ i: number; file: File } | null>(null)
  const [envoi, setEnvoi] = useState(false)
  // publiée : le bouton le dit, la feuille redescend, puis la publication se déplie dans le fil
  const [partie, setPartie] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const filmerInput = useRef<HTMLInputElement>(null)
  const zone = useRef<HTMLTextAreaElement | null>(null)
  // la carte qu'on écrit est la publication telle que la famille la verra
  const carte = useRef<HTMLDivElement>(null)
  // tout le monde dans la famille voit tout (Elisa, 28 nov.) : une publication va toujours dans le fil
  const album = null as Folder | null
  // une vidéo, préparée pendant qu'on écrit (30 secondes au plus, comme dans le fil)
  const vid = useVideoAPreparer(VIDEO_FIL_MAX_S, (m) => toast(m, 'err'))
  const video = vid.video
  // le fil sait-il garder une vidéo ? (la base à jour) ; un album, toujours
  const videoPossible = !!album || !!state.videos

  // plusieurs photos : seulement si la base sait les garder (sinon, une seule, comme avant)
  const max = state.photos && !album ? MAX_PHOTOS : 1
  const poserPhotos = async (fs: File[], telles = false) => {
    const prises: Photo_[] = []
    for (const f of fs) {
      try {
        // (celles d'un brouillon sont déjà prêtes : on ne les réduit pas une seconde fois)
        const blob = telles ? f : await compressImage(f, 1600, 0.86)
        const url = URL.createObjectURL(blob)
        // sa forme, connue avant de l'afficher : le cadre ne change pas de taille sous les yeux
        const ratio = await new Promise<number>((ok) => {
          const i = new Image()
          i.onload = () => ok(i.naturalWidth && i.naturalHeight ? i.naturalWidth / i.naturalHeight : 4 / 3)
          i.onerror = () => ok(4 / 3)
          i.src = url
        })
        prises.push({ id: uid(), blob, url, ratio })
      } catch {
        toast('Cette photo ne s’ouvre pas. Essaie une autre.', 'err')
      }
    }
    if (!prises.length) return
    setPhotos((x) => {
      const garde = max > 1 ? x : []
      if (max === 1) x.forEach((p) => URL.revokeObjectURL(p.url))
      const place = Math.max(0, max - garde.length)
      if (prises.length > place) toast(`${max} photos au plus dans une publication`, 'err')
      prises.slice(place).forEach((p) => URL.revokeObjectURL(p.url))
      return [...garde, ...prises.slice(0, place)]
    })
    setSticker(null)
    vid.retirer()
    // la nouvelle photo, sous les yeux
    window.setTimeout(() => cadre.ref.current?.scrollTo({ left: cadre.ref.current.scrollWidth, behavior: 'smooth' }), 120)
  }
  const poserPhoto = (f: File) => poserPhotos([f])
  // une photo retirée ne disparaît pas d'un coup : elle se replie et s'efface, puis les autres glissent à leur place
  const [partantes, setPartantes] = useState<string[]>([])
  const avantRetrait = useRef<Map<string, number> | null>(null)
  useLayoutEffect(() => {
    const avant = avantRetrait.current
    avantRetrait.current = null
    if (!avant) return
    for (const el of cadre.ref.current?.querySelectorAll<HTMLElement>('[data-photo]') ?? []) {
      const x = avant.get(el.dataset.photo!)
      const dx = x === undefined ? 0 : x - el.getBoundingClientRect().left
      if (Math.abs(dx) > 1) el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'backwards' })
    }
  }, [photos])
  const retirerPhoto = (id: string) => {
    if (partantes.includes(id)) return
    tap()
    const enlever = () => {
      // où sont les autres photos juste avant : elles glisseront de là jusqu'à leur nouvelle place
      avantRetrait.current = new Map([...(cadre.ref.current?.querySelectorAll<HTMLElement>('[data-photo]') ?? [])].map((el) => [el.dataset.photo!, el.getBoundingClientRect().left]))
      setPartantes((x) => x.filter((y) => y !== id))
      setPhotos((x) => {
        const p = x.find((y) => y.id === id)
        if (p) window.setTimeout(() => URL.revokeObjectURL(p.url), 400)
        return x.filter((y) => y.id !== id)
      })
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return enlever()
    setPartantes((x) => [...x, id])
    window.setTimeout(enlever, 230)
  }
  useEffect(() => {
    // les émojis du tiroir : chargés tout de suite, pour qu'ils soient là au premier toucher sur « Sticker »
    chargerLesEmojis()
    if (brouillon) {
      // un brouillon repris : son texte, ses photos (telles quelles), sa vidéo
      if (brouillon.photos.length) void poserPhotos(brouillon.photos.map((b, k) => new File([b], `photo-${k}.jpg`, { type: b.type || 'image/jpeg' })), true)
      else if (brouillon.video) poserVideo(new File([brouillon.video], 'video.mp4', { type: brouillon.video.type || 'video/mp4' }))
      window.setTimeout(() => {
        const z = zone.current
        if (!z) return
        z.focus()
        z.setSelectionRange(z.value.length, z.value.length)
      }, 350)
    } else if (fichier) void poserPhoto(fichier)
    else if (videoChoisie) void poserVideo(videoChoisie)
    else if (dicter) window.setTimeout(demarrerDictee, 350)
    else if (!outil) window.setTimeout(() => zone.current?.focus(), 350)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  function demarrerDictee() {
    zone.current?.focus({ preventScroll: true })
    const R = Dictee()
    if (!R) return aideClavier()
    try {
      const r = new R()
      r.lang = locale()
      r.continuous = true
      r.interimResults = true
      // (ce qu'on corrige à la main pendant qu'on parle reste : src/lib/ponctuation.ts)
      const s = ecrireEnParlant(zone.current)
      r.onresult = (e) => {
        if (ecoute.current !== r) return
        const dit = s.entendre(entendu(e))
        if (dit !== null) setTexte(dit.slice(0, 1000))
      }
      r.onerror = (e) => {
        if (ecoute.current !== r) return
        // refusée ou impossible (pas de réseau…) : le micro du clavier prend le relais
        if (e.error !== 'aborted' && e.error !== 'no-speech') aideClavier()
      }
      r.onend = () => {
        s.fin()
        if (ecoute.current !== r) return
        ecoute.current = null
        setDictee((d) => (d === 'ecoute' ? null : d))
      }
      ecoute.current = r
      setDictee('ecoute')
      r.start()
    } catch {
      aideClavier()
    }
  }
  /** Le clavier s'ouvre : si tout tient, la fiche revient en haut (le nom et l'avatar ne restent pas sous l'en-tête). */
  function remonter() {
    window.setTimeout(() => {
      const z = zone.current
      const box = z?.closest<HTMLElement>('.overflow-y-auto')
      if (!z || !box || box.scrollTop <= 0) return
      const r = z.getBoundingClientRect()
      const b = box.getBoundingClientRect()
      if (r.bottom + box.scrollTop <= b.bottom - 16) box.scrollTo({ top: 0, behavior: 'smooth' })
    }, 420)
  }
  /** « Touche le micro du clavier » : la première fois seulement (Elisa, 30 nov. : l'aide était trop imposante). */
  function aideClavier() {
    try {
      if (localStorage.getItem(AIDE_DICTEE)) return
      localStorage.setItem(AIDE_DICTEE, '1')
    } catch {
      return
    }
    setDictee('clavier')
  }
  // en partant, les photos qu'on n'a pas publiées libèrent leur place
  const toutes = useRef(photos)
  toutes.current = photos
  useEffect(() => () => toutes.current.forEach((p) => URL.revokeObjectURL(p.url)), [])
  // avec une photo, une vidéo ou un sticker : texte plus court et barre d'ajout compacte, pour que tout tienne
  const joint = !!(photos.length || video || sticker)
  // La place d'une photo : toute la largeur ; à plusieurs, chacune laisse voir le bord de la suivante. La hauteur est
  // celle qui reste (tout tient dans l'écran) ; chaque photo y prend sa forme, sans être rognée.
  const largeurMax = photos.length > 1 ? '78%' : '100%'
  const cadre = useHauteurQuiTient(!!photo && !tiroir, 0.4, 170, [joint, album?.id, photos.length], { x: 48, y: 16 })
  const jointRef = useRef(joint)
  jointRef.current = joint
  const mesurerTexte = useCallback(() => {
    const z = zone.current
    if (!z) return
    // vide, une ligne (les idées juste dessous) ; elle grandit avec ce qu'on écrit (Elisa, 29 nov.), et se resserre en
    // douceur quand un sticker ou une photo arrive
    const avant = z.style.height ? z.offsetHeight : 0
    z.style.transition = 'none'
    z.style.height = 'auto'
    const h = Math.max(jointRef.current ? 0 : 76, Math.min(z.scrollHeight, jointRef.current ? 120 : 260))
    if (avant && avant !== h) {
      z.style.height = `${avant}px`
      void z.offsetHeight
    }
    z.style.transition = ''
    z.style.height = `${h}px`
  }, [])
  useEffect(mesurerTexte, [texte, joint, mesurerTexte])
  // (la feuille se pose d'abord : le champ arrive après, un brouillon a déjà son texte)
  const poserZone = useCallback((el: HTMLTextAreaElement | null) => {
    zone.current = el
    mesurerTexte()
  }, [mesurerTexte])

  const choisirPhoto = async () => {
    tap()
    await clavierRange()
    if (photos.length >= max && max > 1) return toast(`${max} photos au plus dans une publication`, 'err')
    const i = await choisir({ title: photos.length ? 'Une autre photo' : max > 1 ? 'Des photos' : 'Une photo', actions: [{ label: 'Prendre une photo' }, { label: 'Choisir dans la photothèque', fichier: input }] })
    if (i === 1) return input.current?.click()
    if (i !== 0) return
    const r = await prendrePhoto({ titre: album ? album.name : 'Une photo pour le fil', galerie: true })
    if (r instanceof File) void poserPhoto(r)
    else if (r === 'galerie') ouvrirChoixPhoto(input.current)
    else if (r === 'natif') input.current?.click()
  }
  const poserVideo = (f: File) => {
    videoSource.current = f
    setPhotos([])
    setSticker(null)
    setTiroir(false)
    void vid.lancer(f)
  }
  const choisirVideo = async () => {
    tap()
    await clavierRange()
    const i = await choisir({ title: 'Une vidéo', message: `${dureeEnMots(VIDEO_FIL_MAX_S)} au plus : tu choisis le passage à garder.`, actions: [{ label: 'Filmer une vidéo' }, { label: 'Choisir dans la photothèque', fichier: videoInput }] })
    if (i === 1) return videoInput.current?.click()
    if (i !== 0) return
    const r = await filmerVideo({ titre: 'Une vidéo pour le fil', galerie: true, maxS: VIDEO_FIL_MAX_S })
    if (r instanceof File) poserVideo(r)
    else if (r === 'galerie') videoInput.current?.click()
    else if (r === 'natif') filmerInput.current?.click()
  }
  const videoPrete = video?.etat === 'pret' && !!video.prep
  // une vidéo pour le fil alors que la base ne sait pas encore les garder : seulement dans un album
  const videoBloquee = !!video && !videoPossible
  const pret = !!(texte.trim() || photo || sticker || videoPrete) && !vid.enPreparation && !videoBloquee
  const publier = async () => {
    if (!pret || envoi) return
    setEnvoi(true)
    const t = texte.trim().slice(0, 1000)
    let ok: boolean
    if (album) {
      ok = await run(async (api) => {
        if (photo) await api.addFolderItem(album, me.id, { kind: 'photo', blob: photo.blob, body: t || undefined })
        else if (videoPrete) await api.addFolderItem(album, me.id, { kind: 'video', blob: video!.prep!.blob, title: t.slice(0, 80) || undefined })
        else await api.addFolderItem(album, me.id, { kind: 'message', body: t })
      })
    } else {
      const p = videoPrete ? video!.prep! : null
      const m: NouvelEnvoi = { body: t || undefined, apercuLien: lien && (titreActuel.trim() || vignetteActive) ? {url:lien.url, titre:titreActuel.trim() || undefined, vignette:vignetteActive} : null, apercuLienMasque: lienDetecte?.url === masqueLien ? masqueLien : null, blob: photo?.blob, ...(photo && !vignetteActive && surWidget ? { widget: true } : {}), photos: photos.length > 1 ? photos.slice(1).map((x) => x.blob) : undefined, sticker: sticker ?? undefined, video: p ? { blob: p.blob, affiche: p.affiche, duree: p.duree } : undefined }
      onDepart?.()
      ok = await run((api) => api.postMoment(family.id, me.id, m))
    }
    if (ok) {
      success()
      // publiée : son brouillon n'a plus lieu d'être
      if (brouillonId.current) void effacerBrouillon(brouillonId.current)
      brouillonId.current = null
      void clavierRange().then(() => {
        setPartie(true)
        window.setTimeout(() => onClose(true), 340)
      })
    } else setEnvoi(false)
  }
  // ce qu'un brouillon garde : le texte, les photos (décorées comprises), le sticker, la vidéo choisie
  const contenu = () => ({ texte, apercuLienMasque: masqueLien, apercuLien: lien && (titreActuel.trim() || vignetteActive) ? {url:lien.url, titre:titreActuel.trim() || undefined, vignette:vignetteActive} : null, sticker, photos: photos.map((p) => p.blob), video: video ? videoSource.current : null })
  const aGarder = () => !!(texte.trim() || photos.length || video || sticker)
  const enBrouillon = async () => {
    const id = brouillonId.current ?? uid()
    brouillonId.current = id
    return garderBrouillon({ id, famille: family.id, membre: me.id, at: Date.now(), ...contenu() })
  }
  // l'appli part en arrière-plan (un appel, une autre appli) : ce qu'on écrivait est gardé en brouillon, au cas où
  const fraisRef = useRef({ aGarder, enBrouillon })
  fraisRef.current = { aGarder, enBrouillon }
  useEffect(() => {
    const cache = () => {
      if (document.visibilityState === 'hidden' && fraisRef.current.aGarder()) void fraisRef.current.enBrouillon()
    }
    document.addEventListener('visibilitychange', cache)
    return () => document.removeEventListener('visibilitychange', cache)
  }, [])
  // Fermer sans publier (Elisa, 29 nov. : « une partie brouillon… qu'on peut écrire plus tard ») : la garder pour plus
  // tard, ou la supprimer
  const fermer = async () => {
    if (!aGarder()) {
      if (brouillonId.current) void effacerBrouillon(brouillonId.current)
      vid.retirer()
      return onClose(false)
    }
    await clavierRange()
    const i = await choisir({
      title: brouillon ? 'Garder les changements ?' : 'Garder cette publication pour plus tard ?',
      message: 'Elle t’attendra en haut du fil, dans « Brouillon ».',
      actions: [{ label: 'Garder en brouillon' }, { label: brouillon ? 'Supprimer le brouillon' : 'Supprimer', destructive: true }],
    })
    if (i < 0) return
    if (i === 0) {
      if (!(await enBrouillon())) return toast('Ce téléphone n’a pas pu garder le brouillon.', 'err')
      success()
    } else if (brouillonId.current) void effacerBrouillon(brouillonId.current)
    brouillonId.current = null
    vid.retirer()
    onClose(false)
  }


  const seul = !photo && !video && !sticker
  // les mêmes tailles que dans le fil (ce qu'on écrit est exactement ce que la famille verra) : les mots toujours à la
  // même taille — plus de texte court en très grand (Elisa, 2 déc. : « trop grands, les caractères ») —, et rien que
  // des émojis, un peu plus grands
  const tailleTexte = seul && estEmoji(texte.trim()) ? 'text-[22px] leading-[29px]' : 'text-appel leading-[23px]'
  const outils = [
    { cle: 'photo', teinte: 'vert' as const, label: photos.length && max > 1 ? '+ Photo' : 'Photo', icone: <Images size={21} strokeWidth={2.2} />, actif: !!photo, go: () => void choisirPhoto() },
    ...(videoPossible ? [{ cle: 'video', teinte: 'corail' as const, label: 'Vidéo', icone: <Video size={22} strokeWidth={2.2} />, actif: !!video, go: () => void choisirVideo() }] : []),
    ...(!album ? [{ cle: 'sticker', teinte: 'miel' as const, label: 'Sticker', icone: <Smile size={21} strokeWidth={2.2} />, actif: tiroir || !!sticker, go: () => {
      tap()
      // le tiroir monte pendant que le clavier descend, à sa place (avant : la feuille tombait avec le clavier, puis sautait
      // tout en haut pour montrer le tiroir)
      zone.current?.blur()
      setTiroir((t) => !t)
      // (un long texte : le tiroir vient à l'écran)
      if (!tiroir) window.setTimeout(() => montrerDans(tiroirBas.current, 'nearest'), 320)
    } }] : []),
    ...(!album ? [{ cle: 'lien', teinte: 'violet' as const, label: 'Lien', icone: <Link2 size={21} strokeWidth={2.2} />, actif: champLien || !!lien, go: () => void ouvrirLien() }] : []),
    ...(!album && !video ? [{ cle: 'sondage', teinte: 'rose' as const, label: 'Sondage', icone: <ChartNoAxesColumn size={20} strokeWidth={2.4} />, actif: false, go: () => { tap(); if (texte.trim().length > 200) return toast('La question du sondage ne doit pas dépasser 200 caractères.', 'err'); void clavierRange().then(() => onSondage({ question: texte.trim(), photo: photo?.blob, masque: masqueLien })) } }] : []),
  ]
  // une idée choisie reste allumée tant qu'on n'a rien écrit après : on peut en changer, ou la retoucher pour l'enlever
  const amorce = IDEES.find((i) => i.debut === texte)
  const inspirer = seul && !tiroir && !champLien && (!texte || !!amorce)
  const idee = (debut: string) => {
    select()
    const t = amorce?.debut === debut ? '' : debut
    setTexte(t)
    const champ = zone.current
    champ?.focus()
    requestAnimationFrame(() => champ?.setSelectionRange(t.length, t.length))
    // le début de phrase arrive en glissant dans le champ
    if (t && champ && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      champ.animate([{ opacity: 0.25, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'backwards' })
    }
  }

  return (
    <>
      <Sheet
        // (sur un petit écran ou en texte agrandi, le titre long touchait « Publier »)
        title={window.innerWidth < 380 || document.documentElement.classList.contains('grand-texte') ? 'Publication' : 'Nouvelle publication'}
        // une fenêtre à la taille de ce qu'on écrit (Elisa, 6 déc. : « je veux réduire la fenêtre ») ; elle ne prend
        // toute la hauteur que pour une photo (qui s'y adapte)
        tall={!!photo}
        sansFilet
        ferme={partie}
        onClose={() => void fermer()}
        // « Publier » en haut à droite : la place va à ce qu'on écrit (Elisa, 30 nov.)
        action={
          // une pastille grise tant qu'il n'y a rien à publier ; dès qu'il y a un mot, une photo, un sticker ou une
          // vidéo prête, elle passe au violet en douceur et fait un petit saut (la relecture du 6 déc.)
          // pendant l'envoi (une photo ou une vidéo sur un réseau lent), une petite roue tourne à côté d'« Envoi… »
          <button
            onClick={() => void publier()}
            disabled={!pret || envoi}
            aria-busy={envoi && !partie}
            className={`presse btn-fondu flex h-9 items-center gap-1 rounded-full px-3.5 text-sous font-bold max-[359px]:px-2.5 ${pret || partie ? 'bg-teinte text-white shadow-[0_6px_16px_-8px_rgba(102,70,204,0.75)]' : 'bg-encre/6 text-encre/35'}`}
          >
            <span key={partie ? 'publie' : envoi ? 'envoi' : pret ? 'pret' : 'vide'} className={`inline-flex items-center gap-1.5 ${partie || pret ? 'icone-saute' : ''}`}>
              {partie ? (
                <><Check size={16} strokeWidth={3.2} /> Publié</>
              ) : envoi ? (
                <><span className="h-3.5 w-3.5 rounded-full border-2 border-white/35 border-t-white motion-safe:animate-spin" aria-hidden="true" /> Envoi…</>
              ) : album ? 'Ajouter' : 'Publier'}
            </span>
          </button>
        }
        footer={
          <div>
            {/* (la préparation de la vidéo se lit sur la vidéo elle-même, avec sa barre : la redire ici faisait doublon,
                et la ligne passait sur les icônes — Elisa, 14 déc. : « problème de formatage ») */}
            {/* de quoi enrichir la publication : une barre d'icônes discrète, toujours à portée de pouce */}
            <div className="-mx-2 -mt-3 flex">
              {outils.map((o) => (
                <button
                  key={o.cle}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={o.go}
                  aria-pressed={o.actif}
                  className={`presse btn-fondu fil-geste flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] text-legende font-medium ${o.actif ? 'text-teinte-fonce' : 'text-encre/80'}`}
                >
                  {/* sous le doigt l'icône saute ; ajoutée (une photo, le tiroir des stickers), elle se pose d'un rebond */}
                  <span className={`flex h-7 w-10 items-center justify-center rounded-full ${o.actif ? 'bg-teinte-doux text-teinte-fonce' : PICTO[o.teinte]}`}>
                    <span key={String(o.actif)} className={`flex ${o.actif ? 'icone-saute' : ''}`}>{o.icone}</span>
                  </span>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        }
      >
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple={max > 1}
          data-max={Math.max(1, max - photos.length)}
          hidden
          onChange={(e) => {
            const fs = [...(e.target.files ?? [])]
            e.target.value = ''
            if (fs.length) void poserPhotos(fs)
          }}
        />
        {[videoInput, filmerInput].map((ref, k) => (
          <input
            key={k}
            ref={ref}
            type="file"
            accept="video/*"
            {...(k ? { capture: 'environment' as const } : {})}
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) poserVideo(f)
            }}
          />
        ))}

        {/* la publication, telle que la famille la verra dans le fil : on écrit directement dedans */}
        <div ref={carte} className="compose-carte flex flex-col overflow-hidden rounded-[24px] bg-carte shadow-carte">
          <div className="flex items-center gap-3 px-4 pt-4">
            <Avatar m={me} size={44} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-corps font-bold">{me.display_name}</p>
              {/* qui le verra, et dans quelle maison : on le sait avant de toucher « Publier » (l'audit du 25 déc.) */}
              <p className="mt-0.5 flex items-start gap-1.5 text-note leading-snug text-brume"><House size={14} strokeWidth={2.2} className="mt-[2px] shrink-0" aria-hidden="true" /> <span className="min-w-0 wrap-break-word">Pour toute la maison · <b className="font-semibold text-encre">{familyLabel(family.name)}</b></span></p>
            </div>
          </div>

          <textarea
            ref={poserZone}
            value={texte}
            maxLength={1000}
            onChange={(e) => {
              const t = e.target.value
              setTexte(t)
            }}
            placeholder={lien ? 'Ton petit mot sur ce lien…' : photos.length > 1 ? 'Dis quelques mots sur ces photos…' : photo ? 'Dis quelques mots sur cette photo…' : video ? 'Dis quelques mots sur cette vidéo…' : 'Un petit moment à partager\u00A0?'}
            aria-label="Texte de la publication"
            rows={1}
            // on se remet à écrire : le clavier reprend la place du tiroir
            onFocus={() => { setTiroir(false); remonter() }}
            className={`block w-full resize-none bg-transparent px-4 pb-3 pt-2.5 text-encre outline-hidden placeholder:text-brume ${tailleTexte} compose-texte`}
          />

          {/* un étage : le champ s'ouvre au rythme de la feuille (le haut remontait puis redescendait d'un coup) */}
          <Etage ouvert={champLien}>
            <div className="mx-4 mb-3 rounded-[14px] bg-doux p-2">
              <label htmlFor="publication-lien" className="sr-only">Lien TikTok, Instagram, YouTube…</label>
              <div className="flex items-center gap-2">
                <input enterKeyHint="go" id="publication-lien" ref={focusSansDefiler} type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" value={saisieLien} onChange={(e) => setSaisieLien(e.target.value)}
                  placeholder="Lien TikTok, Insta…" className="min-h-11 min-w-0 flex-1 rounded-xl bg-carte px-3 text-appel outline-hidden focus:ring-2 focus:ring-teinte/40"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (lienSaisi && !lienTropLong) ajouterLien(lienSaisi.url) } }} />
                <button type="button" disabled={!lienSaisi || lienTropLong} onClick={() => lienSaisi && ajouterLien(lienSaisi.url)} className="presse min-h-11 shrink-0 rounded-xl bg-teinte px-3 text-note font-bold text-white disabled:bg-encre/6 disabled:text-encre/35">Ajouter</button>
              </div>
              {lienTropLong && <p role="status" className="px-1 pt-2 text-note text-peche-fonce">Le texte et le lien dépassent 1 000 caractères.</p>}
              <ApercuLienCompose lien={lienAvantAjout} onRetirer={() => lienSaisi && setMasqueSaisie(lienSaisi.url)} />
              {lienSaisi && !lienAvantAjout && <button type="button" onClick={() => (tap(), setMasqueSaisie(null))} className="presse min-h-11 px-1 text-left text-note font-bold text-teinte-fonce">Afficher l’aperçu du lien</button>}
            </div>
          </Etage>
          <Etage ouvert={!!lien && !(champLien && lienSaisi)}>
          <ApercuLienCompose className="mx-4" lien={champLien && lienSaisi ? null : lien} onRetirer={() => lien && setMasqueLien(lien.url)} titre={titreActuel} image={vignetteActive ? photo?.url : null}/>
          {lien && !champLien && <div className="mx-4 mb-3 space-y-2">
            <label className="block text-note font-semibold text-brume">Titre du lien (facultatif)<input enterKeyHint="done" value={titreActuel} onChange={e => {setUrlTitreLien(lien.url);setTitreLien(e.target.value)}} maxLength={100} placeholder="Ex. Idée rangement cuisine" className="mt-1 min-h-11 w-full rounded-xl border border-trait bg-carte px-3 text-appel text-encre outline-hidden focus:ring-2 focus:ring-teinte/40"/></label>
            <div className="flex flex-wrap items-center gap-2">
              {!photo && !video && <button type="button" onClick={() => {setVignetteUrl(lien.url);void choisirPhoto()}} className="presse flex min-h-10 items-center gap-1.5 text-note font-bold text-teinte-fonce"><Images size={17}/> Ajouter une photo / capture</button>}
              {photo && photos.length === 1 && <button type="button" aria-pressed={vignetteActive} onClick={() => setVignetteUrl(vignetteActive ? '' : lien.url)} className="presse min-h-10 text-note font-bold text-teinte-fonce">{vignetteActive ? 'Afficher la photo en grand' : 'Utiliser la photo comme aperçu'}</button>}
              {vignetteActive && photo && <button type="button" onClick={() => {retirerPhoto(photo.id);setVignetteUrl('')}} className="presse min-h-10 text-note text-brume">Retirer la photo</button>}
            </div>
            <div className="no-bar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label="Idées de petit mot">{NOTES_LIEN.map(tag => <button key={tag} type="button" aria-pressed={texteSansLien(texte,lien).startsWith(tag+' :')} onClick={() => {select();setTexte(t => amorceLien(t,lien,tag));zone.current?.focus()}} className="presse min-h-9 shrink-0 rounded-full bg-teinte-doux px-3 text-note font-semibold text-teinte-fonce">{tag}</button>)}</div>
          </div>}
          </Etage>
          {lienDetecte && !lien && !(champLien && lienSaisi) && <button type="button" onClick={() => (tap(), setMasqueLien(null))} className="presse mx-4 mb-2 min-h-11 text-left text-note font-bold text-teinte-fonce">Afficher l’aperçu du lien</button>}

          {/* la dictée : on écoute (sur le site), ou on montre le micro du clavier (dans l'appli) */}
          <Etage ouvert={!!dictee}>
            <div className="mx-4 mb-3 flex items-center gap-2.5 rounded-[14px] bg-teinte-doux py-1.5 pl-3 pr-1.5" role="status">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${dictee === 'ecoute' ? 'micro-ecoute bg-rouge text-white' : 'bg-carte text-teinte-fonce'}`} aria-hidden="true">
                <Mic size={16} strokeWidth={2.6} />
              </span>
              <span className="min-w-0 flex-1 text-note font-semibold text-teinte-fonce">
                {dictee === 'ecoute' ? 'J’écoute… parle, ton texte s’écrit tout seul.' : 'Touche le micro du clavier et dis ton message.'}
              </span>
              <button
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => {
                  tap()
                  ecoute.current?.stop()
                  setDictee(null)
                }}
                className="presse flex min-h-9 shrink-0 items-center rounded-full px-2.5 text-note font-bold text-teinte-fonce"
                aria-label={dictee === 'ecoute' ? 'Arrêter la dictée' : 'Fermer l’aide de la dictée'}
              >
                {dictee === 'ecoute' ? 'Arrêter' : <X size={16} strokeWidth={2.6} />}
              </button>
            </div>
          </Etage>

          {/* pas d'idée ? des débuts de phrase, à toucher ; elles se replient en douceur dès qu'on écrit la suite */}
          <Etage ouvert={inspirer}>
            <div data-pas-envol role="group" aria-label="Besoin d’inspiration ?" className="pb-3.5">
              <p className="flex items-center gap-1.5 px-4 text-note text-brume"><Lightbulb size={15} strokeWidth={2.2} className="text-teinte" aria-hidden="true" /> Besoin d’inspiration ?</p>
              <div className="no-bar mt-2 flex gap-2 overflow-x-auto px-4 py-0.5">
                {IDEES.map((i, k) => {
                  const choisie = amorce === i
                  return (
                    <button
                      key={i.label}
                      type="button"
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => idee(i.debut)}
                      aria-pressed={choisie}
                      className={`presse btn-fondu anim-pop flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-note font-semibold ${choisie ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.5px_rgba(102,70,204,0.45)]' : 'bg-[#F2F0F7] text-encre'}`}
                      style={{ animationDelay: `${0.12 + k * 0.05}s` }}
                    >
                      <span key={String(choisie)} className={`flex text-teinte ${choisie ? 'icone-saute' : ''}`} aria-hidden="true">{i.icone}</span> {i.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </Etage>

          {/* ce qu'on joint */}
          {video && <div className="px-3 pb-3"><ApercuVideo v={video} onRetirer={vid.retirer} onCouper={vid.recouper} onAffiche={vid.changerAffiche} /></div>}
          {videoBloquee && <p className="mx-4 mb-3 rounded-[14px] bg-peche-doux px-3 py-2 text-note text-peche-fonce">Les vidéos arrivent bientôt dans le fil. En attendant, choisis un album pour la partager.</p>}
          {/* les photos : une seule, au centre ; plusieurs, côte à côte, qu'on fait glisser. Toucher une photo la décore ; la
              croix la retire. On en ajoute d'un seul endroit, « + Photo » dans la barre du bas (la relecture du 6 déc. :
              plus de « + Photo » en double sous la photo ni au bout de la rangée) */}
          {photo && !vignetteActive && (
            <div className="pb-4">
              <div
                ref={cadre.ref}
                className={`no-bar -mb-7 -mt-2 flex snap-x snap-mandatory items-center gap-2.5 overflow-x-auto px-5 pb-10 pt-2 ${photos.length > 1 ? '' : 'justify-center'}`}
              >
                {/* chaque photo garde sa forme (Elisa, 29 nov. : « ça ne s'adapte pas à la taille de la photo ») : sa largeur
                    suit la hauteur disponible, sans dépasser la place ; sa hauteur suit alors sa largeur. Rien n'est rogné. */}
                {photos.map((p, k) => (
                  <div
                    key={p.id}
                    data-photo={p.id}
                    className={`tirage relative shrink-0 snap-center ${partantes.includes(p.id) ? 'tirage-part' : ''}`}
                    style={{
                      width: cadre.h ? `min(${largeurMax}, ${Math.round((cadre.h - 16) * p.ratio) + 16}px)` : largeurMax,
                      transition: 'width 0.28s cubic-bezier(0.32, 0.72, 0, 1)',
                    }}
                  >
                    <button onClick={() => { tap(); setDecorer({ i: k, file: new File([p.blob], 'photo.jpg', { type: 'image/jpeg' }) }) }} className="block w-full" aria-label={`Décorer la photo ${k + 1}`}>
                      <img
                        src={p.url}
                        alt=""
                        onLoad={(e) => {
                          const im = e.currentTarget
                          const r = im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 0
                          if (r && Math.abs(r - p.ratio) > 0.01) setPhotos((x) => x.map((y) => (y.id === p.id ? { ...y, ratio: r } : y)))
                        }}
                        className="tirage-image block h-auto w-full rounded-[12px] object-cover"
                        style={{ aspectRatio: String(p.ratio) }}
                      />
                    </button>
                    {photos.length > 1 && (
                      <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-black/45 px-2.5 py-1 text-note font-bold text-white backdrop-blur-sm" aria-hidden="true">{k + 1}/{photos.length}</span>
                    )}
                    {/* « Décorer », en petit dans le coin de la photo, et la croix : la même pastille blanche, lisible sur une
                        photo sombre comme sur une claire (Elisa, 17 déc. : le gros bouton mauve sous la photo « n'est pas
                        top »). Toute la photo se touche aussi : la pastille le dit, elle n'est pas un second bouton. */}
                    <span aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 flex h-9 items-center gap-1.5 rounded-full bg-white/92 pl-2.5 pr-3.5 text-note font-bold text-encre shadow-[0_2px_10px_rgba(0,0,0,0.22)]">
                      <Sparkles size={15} strokeWidth={2.5} className="text-teinte" /> Décorer
                    </span>
                    {/* la croix : 44 points, facile à toucher */}
                    <button onClick={() => retirerPhoto(p.id)} className="presse absolute right-3 top-3 grid h-11 w-11 place-items-center" aria-label={`Retirer la photo ${k + 1}`}>
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-white/92 text-encre shadow-[0_2px_10px_rgba(0,0,0,0.22)]" aria-hidden="true"><X size={17} strokeWidth={2.6} /></span>
                    </button>
                  </div>
                ))}
              </div>
              <div className="mx-4 flex items-center gap-2.5 border-t border-trait pt-3">
                <Smartphone size={18} strokeWidth={2.2} className="shrink-0 text-teinte" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sous font-semibold">{photos.length > 1 ? 'La première sur les widgets' : 'Aussi sur les widgets'}</span>
                <Switch on={surWidget} label="Mettre la photo sur les widgets de la famille" disabled={envoi} onChange={(on) => (setSurWidget(on), choisirSurWidgets(on))} />
              </div>
            </div>
          )}
          <Etage ouvert={!!sticker}>
            {sticker && <div className="px-4 pb-4 pt-2">
              <div key={sticker} className="anim-colle relative inline-block">
                <StickerImg cle={sticker} className="block h-[120px] w-[120px] object-contain" />
                <button data-pas-envol onClick={() => { tap(); setSticker(null) }} className="presse absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-carte text-encre shadow-carte" aria-label="Retirer le sticker">
                  <X size={16} />
                </button>
              </div>
            </div>}
          </Etage>
        </div>

        <Etage ouvert={tiroir && !album}>
          <div ref={tiroirBas} className="pb-1 pt-3 [&>div]:mt-0!">
            <StickerTray
              start="emojis"
              onPick={(key, t, c) => {
                setSticker((key === PERSO ? cleSticker({ i: PERSO, t, c }) : key).slice(0, 60))
                setPhotos([])
                vid.retirer()
                setTiroir(false)
              }}
              onClose={() => setTiroir(false)}
            />
          </div>
        </Etage>
      </Sheet>
      {vid.coupe && <CoupeVideo {...vid.coupe} />}
      {decorer && (
        <PhotoEditeur
          file={decorer.file}
          title="Décorer la photo"
          confirmLabel="Garder la photo"
          initialCaption={texte}
          onClose={() => setDecorer(null)}
          onSend={(blob, legende) => {
            const i = decorer.i
            setPhotos((x) =>
              x.map((p, k) => {
                if (k !== i) return p
                URL.revokeObjectURL(p.url)
                return { ...p, id: uid(), blob, url: URL.createObjectURL(blob) }
              }),
            )
            // la légende ne remplace le texte que si on l'a vraiment changée dans l'éditeur : sinon, le texte reste tel
            // qu'on l'a écrit (ses retours à la ligne, l'espace au bout d'une idée « Aujourd'hui, j'ai ▯ »)
            if (legende !== texte.trim()) setTexte(legende)
            setDecorer(null)
          }}
        />
      )}
    </>
  )
}

/** Une photo de la publication qu'on écrit. */
type Photo_ = { id: string; blob: Blob; url: string; ratio: number }
const MAX_PHOTOS = 10

/** Des débuts de phrase pour se lancer, quand la page est blanche. */
const AIDE_DICTEE = 'nidoo.fil.aideDictee'

const IDEES: { label: string; debut: string; icone: ReactNode }[] = [
  // chacune commence la phrase (Elisa, 29 nov.) : on n'a plus qu'à continuer
  { label: 'Ma journée', debut: 'Aujourd’hui, j’ai ', icone: <Sun size={15} strokeWidth={2.4} /> },
  { label: 'Au menu', debut: 'Aujourd’hui, je mange ', icone: <UtensilsCrossed size={14} strokeWidth={2.4} /> },
  { label: 'Bonne nouvelle', debut: 'J’ai une bonne nouvelle à vous annoncer : ', icone: <PartyPopper size={15} strokeWidth={2.4} /> },
  { label: 'Moment drôle', debut: 'Vous ne devinerez jamais ce qui m’est arrivé… ', icone: <Laugh size={15} strokeWidth={2.4} /> },
  { label: 'Une pensée', debut: 'Je pense à vous et ', icone: <Heart size={15} strokeWidth={2.4} /> },
  { label: 'Besoin d’aide', debut: 'J’aurais besoin d’un petit coup de main pour ', icone: <HandHelping size={15} strokeWidth={2.4} /> },
]

/** Un « @Prénom » au début d'un commentaire, en gras : on voit à qui il répond. */
function AvecMention({ texte }: { texte: string }) {
  const m = /^@(\S+(?: \S+)?)/.exec(texte)
  if (!m) return <>{texte}</>
  return <><b className="font-bold text-teinte-fonce">@{m[1].split(' ')[0]}</b>{texte.slice(1 + m[1].split(' ')[0].length)}</>
}

/** Les petits mots sous un lien (« À tester », « Coup de cœur »…), en pastille de couleur dans le Fil */
const COULEURS_NOTE: Record<(typeof NOTES_LIEN)[number], { emoji: string; fond: string; encre: string }> = {
  'À tester': { emoji: '✨', fond: '#EEE9FB', encre: '#5B3FB8' },
  'Coup de cœur': { emoji: '💜', fond: '#FCEAF1', encre: '#A53F65' },
  'Idée': { emoji: '💡', fond: '#FFF2DD', encre: '#8A5A12' },
  'À faire': { emoji: '📍', fond: '#E2F1E4', encre: '#2F6B3F' },
  'Inspiration': { emoji: '🪄', fond: '#FDEAE0', encre: '#9A4B24' },
}

/** Une rubrique du fil (question du jour, défi photo, mot mystère…) : toujours le même format — son nom en gros, le
 *  sujet du jour dessous, puis la réponse (children). */
function Rubrique({ art, nom, sujet, children }: { art: string; nom: string; sujet?: string; children?: ReactNode }) {
  return (
    <section className="histoire-carte relative mx-3.5 mt-2 overflow-hidden rounded-[18px] px-4 pb-4 pt-3" aria-label={nom}>
      <h3 className="flex items-center gap-2 font-rond text-titre3 text-teinte-fonce">
        <Art name={art} size={24} className="shrink-0" /> {nom}
      </h3>
      {sujet && (
        <p className="mt-1.5 text-corps font-semibold text-encre/75">
          {insecable(sujet)}
        </p>
      )}
      {children}
    </section>
  )
}
