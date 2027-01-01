// Ajouter une recette (Elisa, 9 déc. : « une recette TikTok ou Instagram, gardée dans un filtre à part ») : on colle
// le lien, on donne une photo ou un PDF (15 déc. : la page d'un livre, la fiche de Mamie), ou le texte ; on relit ce qui a été compris (le nom, pour combien, les ingrédients, les
// étapes), on corrige d'un toucher, et elle rejoint « Ajoutées par nous », pour toute la famille.
import { ArrowDown, ArrowUp, Camera, ClipboardPaste, ExternalLink, FileText, Images, Link2, Minus, Plus, QrCode, Sparkles, Trash2, X } from 'lucide-react'
import { useLecteurPret } from '../lib/lecture/preparer'
import { elideDe } from '../lib/elision'
import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { preparerDocument } from '../lib/documentALire'
import { choc, select, success, tap, warn } from '../lib/haptic'
import { couleurPuce } from '../lib/puces'
import { lienDans, lienDuCode, nomDuSite, type VersLien } from '../lib/lienImport'
import { decouperPlat } from '../lib/photoDuPlat'
import { ouvrirChoixPhoto } from '../lib/phototheque'
import { type Recette } from '../lib/recettes'
import { ecrireQuantite, enRecette, quantiteDuBrouillon, useRecettesAjoutees } from '../lib/recettesAjoutees'
import { useHome } from '../lib/store'
import { exact } from '../langues/parole'
import type { RecetteAjoutee, RecetteEcrite } from '../lib/types'
import { photoDuLien } from './importerLien'
import { prendrePhoto } from './appareil'
import { ScanQr } from './scanQr'
import { useTraduction } from '../lib/traduction'
import { LigneTraduction } from './traduite'
import { Btn, Sheet, Etage, montrerDans } from './ui'
import { Ronds } from './ronds'

type Brouillon = {
  nom: string; emoji: string; cat: RecetteEcrite['cat']; plat: boolean; parts: number; minutes: number; partsEstimees?: boolean; minutesEstimees?: boolean; difficulte: RecetteEcrite['difficulte']
  ingredients: { cle: number; nom: string; qte: string; placard: boolean; brut?: string; /** ce qui est écrit à l'écran, dans la langue du téléphone, et ce qu'il veut dire */ vrai?: { nom: string; qte: string; ditNom: string; ditQte: string; qty: number; unit: string } }[]
  etapes: { cle: number; texte: string; vrai?: { texte: string; dit: string } }[]
  site: string; image: string | null; lien: string
  /** ce qui est resté dans la langue de la vidéo, et que l'iPhone peut traduire */ langue?: string; nomBrut?: string; etapesBrutes?: boolean
}
type Souci = 'verrou' | 'lien' | 'page' | 'pas-assez' | 'photo' | 'document' | 'gros' | 'limite' | 'indisponible' | 'reseau'
/** Une page donnée à lire : une photo (réduite sur le téléphone) ou un PDF. */
type Page = { cle: number; fichier: { type: string; donnees: string }; apercu: string | null; nom: string }
/** Une recette tient sur une page ou deux ; quatre au plus. */
const PAGES_MAX = 4
type Etape = { k: 'saisie' } | { k: 'lecture' } | { k: 'souci'; s: Souci } | { k: 'revue' }

const MOTS: Record<Souci, string> = {
  lien: 'Ce lien ne semble pas valide.',
  page: 'Impossible d’ouvrir ce lien. Fais une capture de la recette : Nidoo la lira.',
  'pas-assez': 'La recette n’est ni écrite ni dite ici. Si elle s’affiche dans la vidéo, fais une capture : Nidoo la lira.',
  photo: 'La photo doit montrer les ingrédients et les étapes. Ajoute la page manquante ou reprends la photo de plus près.',
  document: 'Impossible de lire ce fichier. Essaie avec une photo de la recette.',
  gros: 'Ce fichier dépasse 7 Mo. Essaie avec des photos des pages.',
  verrou: 'Ce PDF est fermé par un mot de passe. Essaie avec une capture.',
  limite: 'Limite d’import atteinte. Réessaie plus tard.',
  indisponible: 'L’import des recettes est indisponible pour le moment. Réessaie plus tard.',
  reseau: 'Vérifie ta connexion et réessaie.',
}
const souciDe = (e: unknown): Souci => {
  const m = e instanceof Error ? e.message : String(e)
  return (['lien', 'page', 'pas-assez', 'document', 'gros', 'verrou', 'limite', 'indisponible'] as const).find((k) => k === m) ?? 'reseau'
}
const ATTENTE = ['Ouverture de la recette…', 'Lecture des ingrédients…', 'Préparation des étapes et des minuteurs…', 'Presque prête…']
const GENRES: { key: RecetteEcrite['cat']; label: string }[] = [
  { key: 'quotidien', label: 'Du quotidien' },
  { key: 'weekend', label: 'Du week-end' },
  { key: 'entree', label: 'Entrée, apéro' },
  { key: 'dessert', label: 'Dessert, goûter' },
  { key: 'fete', label: 'De fête' },
]

let cles = 0
const brouillonDe = (r: RecetteEcrite, image: string | null, lien: string): Brouillon => ({
  nom: r.nom, emoji: r.emoji, cat: r.cat, plat: r.plat, parts: r.parts, minutes: r.minutes, partsEstimees:r.partsEstimees, minutesEstimees:r.minutesEstimees, difficulte: r.difficulte, site: r.site, image, lien, langue: r.langue, nomBrut: r.nomBrut, etapesBrutes: r.etapesBrutes,
  // (« Œufs », « 2 c. à soupe » : dans la langue de l'appli ; le nom français, celui de toute la maison, revient à l'enregistrement)
  ingredients: r.ingredients.map((i) => { const qte = ecrireQuantite(i.qty, i.unit), ditNom = exact(i.nom) ?? i.nom, ditQte = exact(qte) ?? qte; return { cle: ++cles, nom: ditNom, qte: ditQte, placard: i.placard, brut: i.brut, vrai: { nom: i.nom, qte, ditNom, ditQte, qty:i.qty, unit:i.unit } } }),
  etapes: r.etapes.map((texte) => { const dit = exact(texte) ?? texte; return { cle: ++cles, texte: dit, vrai: { texte, dit } } }),
})
const recetteDe = (b: Brouillon): RecetteEcrite => ({
  nom: b.nom.trim().slice(0, 60),
  emoji: b.emoji,
  cat: b.cat,
  plat: b.plat,
  parts: b.parts,
  minutes: b.minutes,
  ...(b.partsEstimees?{partsEstimees:true}:{}), ...(b.minutesEstimees?{minutesEstimees:true}:{}),
  difficulte: b.difficulte,
  site: b.site,
  ingredients: b.ingredients.filter((i) => i.nom.trim()).map((i) => ({ nom: (i.nom === i.vrai?.ditNom ? i.vrai.nom : i.nom).trim().slice(0, 60), ...(quantiteDuBrouillon(i) ?? { qty: 0, unit: '' }), placard: i.placard })),
  etapes: b.etapes.map((e) => (e.texte === e.vrai?.dit ? e.vrai.texte : e.texte).replace(/\s+/g, ' ').trim()).filter(Boolean),
})

/** Un champ de texte qui grandit avec ce qu'on écrit (une étape sur deux ou trois lignes). */
function Zone({ value, onChange, label, placeholder, autoFocus, max = 400, style = 'text-corps leading-snug' }: { max?: number; style?: string; value: string; onChange: (v: string) => void; label: string; placeholder?: string; autoFocus?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const t = ref.current
    if (!t) return
    t.style.height = 'auto'
    t.style.height = `${t.scrollHeight}px`
  }, [value])
  return <textarea enterKeyHint="done" ref={ref} rows={1} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder={placeholder} autoFocus={autoFocus} maxLength={max} className={`block w-full resize-none overflow-hidden bg-transparent outline-hidden placeholder:text-brume ${style}`} />
}

function Pas({ valeur, moins, plus, label, unite }: { valeur: string; moins: () => void; plus: () => void; label: string; unite: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-[16px] bg-carte py-1.5 pl-3.5 pr-1.5 shadow-carte">
      <span className="min-w-0 text-note font-semibold text-brume">{label}</span>
      <span className="flex shrink-0 items-center" role="group" aria-label={label}>
        <button type="button" onClick={moins} aria-label={`${label} : moins`} className="presse grid h-9 w-9 place-items-center rounded-full bg-remplissage text-encre">
          <Minus size={15} strokeWidth={3} />
        </button>
        <span key={valeur} className="anim-pop min-w-[64px] text-center text-sous font-bold tabular-nums">
          {valeur} <span className="text-note font-semibold text-brume">{unite}</span>
        </span>
        <button type="button" onClick={plus} aria-label={`${label} : plus`} className="presse grid h-9 w-9 place-items-center rounded-full bg-remplissage text-encre">
          <Plus size={15} strokeWidth={3} />
        </button>
      </span>
    </div>
  )
}

export function ImporterRecetteSheet({ depart, lien: lienDepart, onAilleurs, onClose, onGardee }: { depart?: RecetteAjoutee; /** un lien déjà collé ailleurs (le champ de recherche des recettes) : on le lit tout de suite */ lien?: string; /** ce lien n'est pas une recette (un resto, une sortie, des idées de repas) : la suite se passe dans son formulaire ; `false` : non, on le lit quand même */ onAilleurs?: (vers: Exclude<VersLien, 'recette'>, lien: string) => void | false; onClose: () => void; onGardee: (r: Recette) => void }) {
  const { api, state } = useHome()
  const ajoutees = useRecettesAjoutees(api, state.family.id)
  useLecteurPret('mots')
  const [texte, setTexte] = useState(lienDepart ?? '')
  const [colle, setColle] = useState('')
  const [avecTexte, setAvecTexte] = useState(false)
  const [etape, setEtape] = useState<Etape>(depart ? { k: 'revue' } : { k: 'saisie' })
  const [b, setB] = useState<Brouillon | null>(depart ? brouillonDe(depart.recette, depart.image, depart.lien) : null)
  const [mot, setMot] = useState(0)
  const [secousse, setSecousse] = useState(0)
  const [envoi, setEnvoi] = useState<'non' | 'envoi' | 'ferme'>('non')
  const [retrait, setRetrait] = useState(false)
  const [nouvelle, setNouvelle] = useState<number | null>(null)
  const vivant = useRef(true)
  const demande = useRef(0)
  const videoMuette = useRef('')
  const champ = useRef<HTMLInputElement>(null)
  const zoneColle = useRef<HTMLTextAreaElement>(null)
  // les photos ou le PDF donnés ; « ajout » : la prochaine photo complète les pages au lieu de les remplacer
  const [pages, setPages] = useState<Page[]>([])
  const ajout = useRef(false)
  const appareil = useRef<HTMLInputElement>(null)
  const photos = useRef<HTMLInputElement>(null)
  const pdf = useRef<HTMLInputElement>(null)
  const source = useRef<RefObject<HTMLInputElement>>(photos)
  // le QR code d'un livre, d'un magazine ou d'une boîte : il mène à la recette (Elisa, 16 déc.)
  const [scan, setScan] = useState(false)
  // ce qui vient d'être lu, tant qu'on n'y a pas touché : une page de plus le remplace sans rien perdre
  const intact = useRef<Brouillon | null>(null)
  useEffect(() => {
    vivant.current = true
    return () => {
      vivant.current = false
      demande.current++
    }
  }, [])
  const lien = lienDans(texte)
  const peutLire = !!lien || colle.trim().length >= 20 || pages.length > 0
  // arrivée avec un lien : la lecture part d'elle-même
  useEffect(() => {
    if (!lienDepart) return
    const t = window.setTimeout(() => void lire(lienDepart), 0)
    return () => window.clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const lire = async (brut?: string) => {
    const u = lienDans(brut ?? texte)
    const t = colle.trim()
    if (!u && t.length < 20 && !brut && pages.length) return void lirePages([], pages)
    if (!u && t.length < 20) {
      warn()
      setEtape({ k: 'souci', s: 'lien' })
      setSecousse((n) => n + 1)
      return
    }
    tap()
    const n = ++demande.current
    setPages([])
    setEtape({ k: 'lecture' })
    setMot(0)
    try {
      // un resto, une sortie, un cadeau, une liste de repas : on le reconnaît tout seul (Elisa, 27 déc.) ; la page n'est lue qu'une fois
      if (u && !t && onAilleurs) {
        const quoi = await api.lireLien(u, 'courses').catch(() => null)
        if (!vivant.current || n !== demande.current) return
        const vers = quoi?.pour === 'wishlist' ? 'cadeau' : quoi?.pour === 'rien' ? quoi.vers : undefined
        if (vers && vers !== 'recette' && onAilleurs(vers, u) !== false) return select()
      }
      const l = await api.lireRecette(u ?? '', t || undefined)
      if (!vivant.current || n !== demande.current) return
      success()
      const neuf = brouillonDe(l.recette, l.image, l.lien)
      setB(neuf)
      setLue(neuf)
      setEtape({ k: 'revue' })
    } catch (e) {
      if (!vivant.current || n !== demande.current) return
      warn()
      const s = souciDe(e)
      setEtape({ k: 'souci', s })
      setSecousse((x) => x + 1)
      // une vidéo muette : la capture de ses ingrédients garde le lien de la vidéo
      videoMuette.current = u && (s === 'pas-assez' || s === 'page') ? u : ''
    }
  }
  /** Une photo (ou plusieurs : les pages d'une même recette) ou un PDF : lus dès qu'ils sont choisis. `gardees` : les
   *  pages déjà là, qu'on complète. */
  const lirePages = async (fichiers: File[], gardees: Page[]) => {
    const n = ++demande.current
    const fini = () => !vivant.current || n !== demande.current
    setTexte('')
    setColle('')
    setAvecTexte(false)
    setPages(gardees)
    setScan(false)
    setEtape({ k: 'lecture' })
    setMot(0)
    let code = ''
    try {
      const neuves = await Promise.all(
        fichiers.slice(0, PAGES_MAX - gardees.length).map(async (f): Promise<Page> => {
          const d = await preparerDocument(f, 2200)
          if (d.qr) code ||= lienDuCode(d.qr)
          return { cle: ++cles, fichier: d.doc.fichier!, apercu: d.apercu, nom: d.nom }
        }),
      )
      if (fini()) return
      const toutes = [...gardees, ...neuves]
      setPages(toutes)
      if (toutes.reduce((x, p) => x + p.fichier.donnees.length, 0) > 9_300_000) throw new Error('gros')
      const l = await api.lireRecetteDocument(toutes.map((p) => p.fichier))
      const page = l.plat ? toutes[l.plat.page - 1] : undefined
      const image = l.plat && page?.apercu ? await decouperPlat(`data:${page.fichier.type};base64,${page.fichier.donnees}`, l.plat.boite) : null
      if (fini()) return
      success()
      intact.current = brouillonDe(l.recette, image, videoMuette.current)
      setB(intact.current)
      setEtape({ k: 'revue' })
    } catch (e) {
      if (fini()) return
      const s = souciDe(e)
      // la photo ne dit pas la recette, mais son QR code y mène
      if (s === 'pas-assez' && code && !gardees.length) {
        setTexte(code)
        return void lire(code)
      }
      warn()
      setEtape({ k: 'souci', s: s === 'pas-assez' ? 'photo' : s })
      setSecousse((x) => x + 1)
    }
  }
  const donner = (champ: RefObject<HTMLInputElement>, enPlus: boolean) => {
    tap()
    ajout.current = enPlus
    source.current = champ
    if (champ !== appareil) { ouvrirChoixPhoto(champ.current); return }
    setScan(false)
    void (async () => {
      const r = await prendrePhoto({ titre: 'Photographier', consigne: 'La photo doit montrer les ingrédients et les étapes.', galerie: true, document: true })
      if (!vivant.current) return
      if (r instanceof File) await lirePages([r], enPlus ? pages : [])
      else if (r === 'galerie') { source.current = photos; ouvrirChoixPhoto(photos.current) }
      else if (r === 'natif') ouvrirChoixPhoto(appareil.current)
    })()
  }
  const choisis = (e: ChangeEvent<HTMLInputElement>) => {
    const fichiers = [...(e.target.files ?? [])]
    e.target.value = ''
    if (fichiers.length) void lirePages(fichiers, ajout.current ? pages : [])
  }
  // reprendre la même façon de donner une page (l'appareil photo, la photothèque)
  const autrePage = () => donner(source.current, true)
  useEffect(() => {
    if (etape.k !== 'lecture') return
    const ts = [2400, 6000, 11000].map((ms, i) => window.setTimeout(() => setMot(i + 1), ms))
    return () => ts.forEach((t) => window.clearTimeout(t))
  }, [etape.k])

  const coller = async () => {
    tap()
    try {
      const t = (await navigator.clipboard?.readText())?.trim()
      if (t && lienDans(t)) {
        setTexte(t.slice(0, 2000))
        void lire(t)
        return
      }
    } catch {
      /* pas d'accès au presse-papiers : on colle à la main */
    }
    champ.current?.focus()
  }

  const maj = (f: (x: Brouillon) => Brouillon) => setB((x) => (x ? f(x) : x))
  const deplacerEtape = (cle: number, sens: -1 | 1, bouton: HTMLButtonElement) => {
    const ligne = bouton.closest('li')
    select()
    // La ligne garde sa clé et son champ. Mesurer sa nouvelle position après la permutation.
    flushSync(() => maj((x) => {
      const i = x.etapes.findIndex((e) => e.cle === cle)
      const j = i + sens
      if (i < 0 || !x.etapes[j]) return x
      const etapes = [...x.etapes]
      ;[etapes[i], etapes[j]] = [etapes[j], etapes[i]]
      return { ...x, etapes }
    }))
    montrerDans(ligne, 'nearest', false)
  }

  // une recette étrangère : l'iPhone dit le reste dans la langue de l'appli (son nom, ses étapes, un ingrédient inconnu). Ce qu'on a
  // corrigé soi-même pendant ce temps n'est pas touché.
  const [lue, setLue] = useState<Brouillon | null>(null)
  const reste: { ou: string; texte: string; quoi: 'etape' | 'nom' }[] = lue ? [...(lue.nomBrut ? [{ ou: 'nom', texte: lue.nomBrut, quoi: 'nom' as const }] : []), ...lue.ingredients.flatMap((i) => (i.brut ? [{ ou: `i${i.cle}`, texte: i.brut, quoi: 'nom' as const }] : [])), ...(lue.etapesBrutes ? lue.etapes.filter((e) => !e.vrai || e.vrai.dit === e.vrai.texte).map((e) => ({ ou: `e${e.cle}`, texte: e.texte, quoi: 'etape' as const })) : [])] : []
  const traduction = useTraduction(lue?.ingredients[0]?.cle ?? 0, lue?.langue, reste, (dits) => {
    const d = new Map(reste.map((r, k) => [r.ou, dits[k]]))
    maj((x) => ({
      ...x,
      nom: x.nom === lue?.nom ? (d.get('nom') ?? x.nom).slice(0, 60) : x.nom,
      ingredients: x.ingredients.map((i) => { const t = d.get(`i${i.cle}`), avant = lue?.ingredients.find((y) => y.cle === i.cle); return t && i.nom === avant?.nom ? { ...i, nom: t.slice(0, 60), vrai: i.vrai ? {...i.vrai,nom:t.slice(0,60),ditNom:t.slice(0,60)} : undefined } : i }),
      etapes: x.etapes.map((e) => { const t = d.get(`e${e.cle}`), avant = lue?.etapes.find((y) => y.cle === e.cle); return t && e.texte === avant?.texte ? { ...e, texte: t, vrai: undefined } : e }),
    }))
  })
  const final = b ? recetteDe(b) : null
  const quantitesInvalides = new Set(b?.ingredients.filter(i => i.nom.trim() && quantiteDuBrouillon(i) === null).map(i => i.cle))
  const pret = !!final && !!final.nom && final.ingredients.length > 0 && final.etapes.length > 0 && quantitesInvalides.size === 0

  const garder = async () => {
    if (!b || !final || !pret || envoi !== 'non') return
    setEnvoi('envoi')
    try {
      let r: Recette
      if (depart) {
        await ajoutees.corriger(depart.id, final)
        r = enRecette({ ...depart, recette: final })
      } else {
        const image = b.image ? await photoDuLien(b.image) : null
        r = await ajoutees.garder({ recette: final, image, lien: b.lien, added_by: state.me.id })
      }
      if (!vivant.current) return
      success()
      setEnvoi('ferme')
      window.setTimeout(() => vivant.current && onGardee(r), 320)
    } catch {
      if (!vivant.current) return
      warn()
      setEnvoi('non')
      setEtape({ k: 'souci', s: 'reseau' })
      setSecousse((x) => x + 1)
    }
  }
  const retirer = async () => {
    if (!depart) return
    if (!retrait) {
      choc()
      setRetrait(true)
      return
    }
    try {
      await ajoutees.retirer(depart.id)
      if (!vivant.current) return
      success()
      onClose()
    } catch {
      warn()
      setRetrait(false)
    }
  }

  // un souci une fois la recette lue (l'enregistrement, une page de plus) se dit au-dessus d'elle, sans la perdre
  const enRevue = !!b && (etape.k === 'revue' || etape.k === 'souci')
  const sources = [
    // La caméra Nidoo est aussi disponible avec une webcam ; le fichier reste un secours.
    ...(window.matchMedia('(pointer: coarse)').matches || typeof navigator.mediaDevices?.getUserMedia === 'function' ? [{ champ: appareil, Icone: Camera, label: 'Photographier' }] : []),
    { champ: photos, Icone: Images, label: 'Mes photos' },
    { champ: pdf, Icone: FileText, label: 'PDF' },
  ]
  const bouton =
    etape.k === 'lecture' ? (
      <Btn disabled>
        <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true" />
        Lecture de la recette…
      </Btn>
    ) : enRevue ? (
      <Btn disabled={!pret || envoi !== 'non'} onClick={() => void garder()}>
        {envoi === 'envoi' ? 'Enregistrement…' : depart ? 'Enregistrer les changements' : 'Enregistrer la recette'}
      </Btn>
    ) : (
      <Btn disabled={!peutLire} onClick={() => void lire()}>
        <Sparkles size={18} strokeWidth={2.6} aria-hidden="true" /> Lire la recette
      </Btn>
    )

  return (
    <Sheet title={depart ? 'Modifier la recette' : 'Ajouter une recette'} onClose={onClose} tall ferme={envoi === 'ferme'} footer={bouton} sansFilet cacherBasAuClavier={enRevue}>
      <input ref={appareil} type="file" accept="image/*" capture="environment" hidden onChange={choisis} />
      <input ref={photos} type="file" accept="image/*" multiple data-max={PAGES_MAX} hidden onChange={choisis} />
      <input ref={pdf} type="file" accept="application/pdf" hidden onChange={choisis} />
      {!enRevue && (
        <div className="pb-2">
          <label htmlFor="recette-lien" className="sr-only">
            Le lien de la recette
          </label>
          <div className="flex min-h-12 items-center gap-2 rounded-2xl border border-trait bg-carte px-3 focus-within:border-teinte focus-within:ring-2 focus-within:ring-teinte/20">
            <Link2 size={18} className="shrink-0 text-brume" aria-hidden="true" />
            <input
              id="recette-lien"
              ref={champ}
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              enterKeyHint="go"
              value={texte}
              onChange={(e) => {
                setTexte(e.target.value)
                if (etape.k === 'souci' && etape.s === 'lien') setEtape({ k: 'saisie' })
              }}
              onPaste={(e) => {
                const t = e.clipboardData.getData('text')
                if (lienDans(t) && !colle.trim()) window.setTimeout(() => void lire(t), 30)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void lire()
                }
              }}
              maxLength={2000}
              placeholder="Lien TikTok, Insta, site…"
              disabled={etape.k === 'lecture'}
              className="min-w-0 flex-1 bg-transparent py-3 text-corps outline-hidden"
            />
            {texte ? (
              <button type="button" aria-label="Effacer le lien" className="presse grid h-10 w-10 shrink-0 place-items-center text-brume" onClick={() => (setTexte(''), setEtape({ k: 'saisie' }), demande.current++, champ.current?.focus())}>
                <X size={19} />
              </button>
            ) : (
              <button type="button" className="presse min-h-9 shrink-0 rounded-xl bg-teinte-doux px-2.5 text-note font-bold text-teinte-fonce" onClick={() => void coller()}>
                Coller
              </button>
            )}
          </div>

          {etape.k === 'souci' && (
            <div key={secousse} className="secoue mt-4 rounded-[18px] bg-peche-doux px-4 py-3" role="alert">
              <p className="text-sous font-semibold text-peche-fonce">{MOTS[etape.s]}</p>
              {(etape.s === 'limite' || etape.s === 'indisponible' || etape.s === 'reseau') && peutLire && (
                <button type="button" onClick={() => void lire()} className="presse mt-1 min-h-9 text-note font-bold text-peche-fonce underline underline-offset-2">
                  Réessayer
                </button>
              )}
            </div>
          )}

          {/* les pages déjà données, quand la lecture n'a pas abouti : on en ajoute une, ou on en retire */}
          {etape.k === 'souci' && pages.length > 0 && (
            <div className="anim-fondu mt-3 flex gap-2.5" role="group" aria-label="Les pages de la recette">
              {pages.map((p, i) => (
                <span key={p.cle} className="relative block h-[76px] w-[62px] shrink-0">
                  {p.apercu ? (
                    <img src={p.apercu} alt={`Page ${i + 1}`} className="h-full w-full rounded-[14px] object-cover shadow-carte" />
                  ) : (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-[14px] bg-carte text-mini font-bold text-brume shadow-carte">
                      <FileText size={22} strokeWidth={2.1} className="text-teinte-fonce" aria-hidden="true" /> PDF
                    </span>
                  )}
                  <button type="button" onClick={() => (choc(), setPages((l) => l.filter((x) => x.cle !== p.cle)), pages.length === 1 && setEtape({ k: 'saisie' }))} aria-label={`Retirer la page ${i + 1}`} className="presse cible absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-encre text-white ring-2 ring-fond">
                    <X size={13} strokeWidth={3} />
                  </button>
                </span>
              ))}
              {pages.length < PAGES_MAX && (
                <button type="button" onClick={autrePage} className="presse flex h-[76px] w-[62px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[14px] bg-teinte-doux text-mini font-bold text-teinte-fonce">
                  <Plus size={20} strokeWidth={2.8} aria-hidden="true" /> Page
                </button>
              )}
            </div>
          )}

          {/* sans lien : une photo (la page d'un livre, une fiche écrite à la main, une capture) ou un PDF */}
          {etape.k !== 'lecture' && !avecTexte && (!lien || (etape.k === 'souci' && (etape.s === 'pas-assez' || etape.s === 'page'))) && !pages.length && (
            <div className="anim-fondu mt-2.5 grid grid-cols-2 gap-2">
              {sources.map(({ champ: c, Icone, label }) => (
                <button key={label} type="button" onClick={() => donner(c, false)} className="presse flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-carte px-2 text-note font-bold text-encre shadow-carte">
                  <Icone size={19} strokeWidth={2.2} className="shrink-0 text-teinte-fonce" aria-hidden="true" /> {label}
                </button>
              ))}
              <button type="button" aria-pressed={scan} onClick={() => (tap(), setScan(!scan))} className="presse flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-carte px-2 text-note font-bold text-encre shadow-carte transition-colors duration-200 aria-pressed:bg-teinte-doux aria-pressed:text-teinte-fonce">
                {scan ? <X size={19} strokeWidth={2.2} className="shrink-0 text-teinte-fonce" aria-hidden="true" /> : <QrCode size={19} strokeWidth={2.2} className="shrink-0 text-teinte-fonce" aria-hidden="true" />} {scan ? 'Fermer' : 'QR code'}
              </button>
              {/* (l'étage tient sur les deux colonnes, l'interstice de la grille compris) */}
              <div className="col-span-2 -mt-2"><Etage ouvert={scan}>{scan && (
                <div className="mt-3">
                  <ScanQr consigne="Vise le QR code du livre, du magazine ou de la boîte." onLu={(t) => {
                    setScan(false)
                    const l = lienDuCode(t)
                    setTexte(l || t.slice(0, 200))
                    void lire(l || t)
                  }} />
                </div>
              )}</Etage></div>
            </div>
          )}

          {etape.k === 'saisie' && !avecTexte && !scan && (
            <p className="anim-fondu mt-4 px-1 text-sous text-brume">La page d’un livre, la fiche de Mamie, une vidéo : je lis les ingrédients et les étapes, avec les minuteurs. Tu relis, et toute la famille l’a.</p>
          )}

          {/* sans lien ni photo, ou une vidéo muette : le texte de la recette, collé ou tapé */}
          {etape.k !== 'lecture' &&
            (avecTexte ? (
              <div className="anim-entre mt-4">
                <label htmlFor="recette-texte" className="mb-1.5 block px-1 text-note font-bold text-brume">
                  Le texte de la recette
                </label>
                <textarea
                  id="recette-texte"
                  ref={zoneColle}
                  value={colle}
                  onChange={(e) => setColle(e.target.value)}
                  rows={7}
                  maxLength={8000}
                  placeholder={'Les ingrédients, puis les étapes.\nEx. : 400 g de pâtes, 1 Boursin, 20 cl de crème… Fais cuire les pâtes 8 min…'}
                  className="block w-full resize-none rounded-2xl border border-trait bg-carte px-3.5 py-3 text-corps leading-snug outline-hidden placeholder:text-brume focus:border-teinte focus:ring-2 focus:ring-teinte/20"
                />
              </div>
            ) : (
              <button type="button" onClick={() => (tap(), setAvecTexte(true), window.setTimeout(() => zoneColle.current?.focus(), 60))} className="presse mt-2 flex min-h-11 items-center gap-2 px-1 text-note font-bold text-teinte-fonce">
                <ClipboardPaste size={16} strokeWidth={2.4} aria-hidden="true" /> Coller le texte de la recette
              </button>
            ))}

          {etape.k === 'lecture' && (
            <div className="anim-fondu mt-4" role="status" aria-live="polite">
              <div className="overflow-hidden rounded-groupe bg-carte shadow-carte">
                {pages[0]?.apercu ? (
                  <span className="relative block aspect-video w-full overflow-hidden" aria-hidden="true">
                    <img src={pages[0].apercu} alt="" className="block h-full w-full object-cover" />
                    <span className="lien-scintille absolute inset-0 opacity-45" />
                  </span>
                ) : (
                  <span className="lien-scintille block aspect-video w-full" aria-hidden="true" />
                )}
                <span className="flex flex-col gap-2 p-3.5" aria-hidden="true">
                  <span className="lien-scintille h-4 w-3/5 rounded-full" />
                  <span className="lien-scintille h-3 w-2/5 rounded-full" />
                  <span className="lien-scintille mt-2 h-3 w-4/5 rounded-full" />
                  <span className="lien-scintille h-3 w-3/5 rounded-full" />
                </span>
              </div>
              <p key={mot} className="anim-fondu mt-3 flex items-center justify-center gap-2 text-sous font-semibold text-brume">
                <Sparkles size={16} className="text-teinte" aria-hidden="true" />
                {ATTENTE[mot]}
              </p>
            </div>
          )}
        </div>
      )}

      {enRevue && b && (
        <div className="anim-entre pb-4">
          {etape.k === 'souci' && (
            <p key={secousse} className="secoue mb-3 rounded-[18px] bg-peche-doux px-4 py-3 text-sous font-semibold text-peche-fonce" role="alert">
              {MOTS[etape.s]}
            </p>
          )}
          {/* la photo de la vidéo, le nom (à corriger d'un toucher), d'où elle vient */}
          <div className="relative overflow-hidden rounded-[22px] bg-carte shadow-carte">
            {/* la photo du plat, découpée toute seule dans la page : si elle est mal tombée, on la retire */}
            {b.image && pages.length > 0 && (
              <button type="button" onClick={() => (choc(), maj((x) => ({ ...x, image: null })))} aria-label="Retirer la photo" className="presse absolute right-2.5 top-2.5 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white">
                <X size={17} strokeWidth={2.6} />
              </button>
            )}
            {b.image ? (
              <img src={b.image} alt="" onError={() => maj((x) => ({ ...x, image: null }))} className="block aspect-video w-full object-cover" />
            ) : (
              <span className="flex aspect-16/7 w-full items-center justify-center bg-peche-doux text-[52px]" aria-hidden="true">{b.emoji}</span>
            )}
            <div className="px-4 pb-3.5 pt-3">
              {/* un long nom passe à la ligne : on le lit en entier */}
              <Zone value={b.nom} onChange={(v) => maj((x) => ({ ...x, nom: v.replace(/\n/g, ' ') }))} max={60} label="Le nom de la recette" placeholder="Le nom de la recette" style="font-rond text-titre2 leading-tight" />
              {b.lien && (
                <a href={b.lien} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex min-h-8 items-center gap-1 text-note font-semibold text-teinte-fonce">
                  {nomDuSite(b.site)} <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <LigneTraduction etat={traduction.etat} de={lue?.langue} lancer={traduction.lancer} />

          {/* une recette sur deux pages : tant qu'on n'a rien corrigé, une photo de plus et tout est relu ensemble */}
          {b === intact.current && pages.length > 0 && pages.length < PAGES_MAX && pages.every((p) => p.apercu) && (
            <button type="button" onClick={autrePage} className="presse mt-1 flex min-h-11 items-center gap-1.5 px-1 text-note font-bold text-teinte-fonce">
              <Plus size={16} strokeWidth={2.8} aria-hidden="true" /> Il manque une page{'\u202F'}? Ajoute-la
            </button>
          )}

          <div className="mt-3 grid gap-2">
            <Pas
              label={b.partsEstimees ? 'Portions à vérifier' : b.plat ? 'Un plat pour' : 'Les quantités pour'}
              valeur={String(b.parts)}
              unite={b.plat ? 'parts' : b.parts > 1 ? 'pers.' : 'pers.'}
              moins={() => (b.parts > 1 ? (select(), maj((x) => ({ ...x, parts: x.parts - 1, partsEstimees:false }))) : choc())}
              plus={() => (b.parts < 24 ? (select(), maj((x) => ({ ...x, parts: x.parts + 1, partsEstimees:false }))) : choc())}
            />
            <Pas
              label={b.minutesEstimees?'Temps estimé':'Temps total'}
              valeur={b.minutes >= 60 ? `${Math.floor(b.minutes / 60)}h${b.minutes % 60 ? String(b.minutes % 60).padStart(2, '0') : ''}` : String(b.minutes)}
              unite={b.minutes >= 60 ? '' : 'min'}
              moins={() => (b.minutes > 5 ? (select(), maj((x) => ({ ...x, minutes: x.minutes - 5, minutesEstimees:false }))) : choc())}
              plus={() => (select(), maj((x) => ({ ...x, minutes: Math.min(1440, x.minutes + 5), minutesEstimees:false })))}
            />
          </div>
          <div className="no-bar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1" role="group" aria-label="Le genre de recette">
            {GENRES.map((g) => (
              <button key={g.key} type="button" aria-pressed={b.cat === g.key} onClick={() => (select(), maj((x) => ({ ...x, cat: g.key })))} className={`presse choix-pop flex min-h-[36px] shrink-0 items-center rounded-full px-3 text-note font-bold ${couleurPuce(b.cat === g.key, true)}`}>
                {g.label}
              </button>
            ))}
          </div>

          {/* les ingrédients : le nom, la quantité (« 200 g », « 2 c. à soupe »), à retirer d'un toucher */}
          <h3 className="mb-2 mt-6 px-1 text-sous font-bold">
            Ingrédients <span className="font-semibold text-brume">· {b.ingredients.filter((i) => i.nom.trim()).length}</span>
          </h3>
          <div className="grid grid-cols-1 gap-1.5">
            {b.ingredients.map((i) => (
              <div key={i.cle} className="rounded-[16px] bg-carte shadow-carte">
              <div className="flex min-h-[50px] items-center gap-2 pl-3.5 pr-1">
                <span className="min-w-0 flex-1 py-2">
                  <Zone value={i.nom} onChange={(v) => maj((x) => ({ ...x, ingredients: x.ingredients.map((y) => (y.cle === i.cle ? { ...y, nom: v.replace(/\n/g, ' ') } : y)) }))} max={60} label="Ingrédient" placeholder="Ingrédient" autoFocus={nouvelle === i.cle} />
                </span>
                {/* « 1 c. à soupe » tient en entier */}
                <input enterKeyHint="done" value={i.qte} onChange={(e) => maj((x) => ({ ...x, ingredients: x.ingredients.map((y) => (y.cle === i.cle ? { ...y, qte: e.target.value } : y)) }))} maxLength={24} aria-invalid={quantitesInvalides.has(i.cle)} aria-describedby={quantitesInvalides.has(i.cle) ? `quantite-erreur-${i.cle}` : undefined} aria-label={`Quantité ${elideDe(i.nom || 'l’ingrédient')}`} placeholder="Qté" style={{ width: `clamp(92px, ${i.qte.length * 0.58 + 1.4}em, 156px)` }} className="shrink-0 rounded-[10px] bg-remplissage px-2 py-1.5 text-right text-appel font-bold tabular-nums outline-hidden placeholder:font-semibold placeholder:text-brume aria-invalid:ring-1 aria-invalid:ring-peche-fonce" />
                <button type="button" onClick={() => (choc(), maj((x) => ({ ...x, ingredients: x.ingredients.filter((y) => y.cle !== i.cle) })))} aria-label={`Retirer ${i.nom || 'cet ingrédient'}`} className="presse grid h-10 w-10 shrink-0 place-items-center text-brume">
                  <X size={17} strokeWidth={2.4} />
                </button>
              </div>
              {quantitesInvalides.has(i.cle) && (
                <p id={`quantite-erreur-${i.cle}`} className="px-3.5 pb-2 text-note font-semibold text-peche-fonce" role="status">Quantité à vérifier (ex. : 200 g, 2 c. à soupe)</p>
              )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              tap()
              const cle = ++cles
              setNouvelle(cle)
              maj((x) => ({ ...x, ingredients: [...x.ingredients, { cle, nom: '', qte: '', placard: false }] }))
            }}
            className="presse mt-1.5 flex min-h-11 items-center gap-1.5 px-1 text-note font-bold text-teinte-fonce"
          >
            <Plus size={16} strokeWidth={2.8} aria-hidden="true" /> Ajouter un ingrédient
          </button>

          {/* les étapes : une action chacune ; les durées écrites deviennent des minuteurs dans le mode cuisine */}
          <h3 className="mb-2 mt-5 px-1 text-sous font-bold">
            Étapes <span className="font-semibold text-brume">· {b.etapes.filter((e) => e.texte.trim()).length}</span>
          </h3>
          <ol className="grid grid-cols-1 gap-1.5">
            {b.etapes.map((e, n) => (
              <li key={e.cle} className="rounded-[16px] bg-carte py-2.5 pl-3 pr-1 shadow-carte">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teinte-doux text-mini font-bold text-teinte-fonce" aria-hidden="true">
                    {n + 1}
                  </span>
                  <span className="min-w-0 flex-1 pt-px">
                    <Zone value={e.texte} onChange={(v) => maj((x) => ({ ...x, etapes: x.etapes.map((y) => (y.cle === e.cle ? { ...y, texte: v } : y)) }))} label={`Étape ${n + 1}`} max={Math.max(4000,e.texte.length)} placeholder="Ce qu’on fait" autoFocus={nouvelle === e.cle} />
                  </span>
                  <div className="sticky top-1 -my-2 flex shrink-0 items-center">
                    {b.etapes.length > 1 && ([-1, 1] as const).map((sens) => {
                      const Fleche = sens === -1 ? ArrowUp : ArrowDown
                      return (
                        <button
                          key={sens}
                          type="button"
                          data-garde-clavier=""
                          disabled={!b.etapes[n + sens]}
                          aria-label={`${sens === -1 ? 'Monter' : 'Descendre'} l’étape ${n + 1}`}
                          onClick={(ev) => deplacerEtape(e.cle, sens, ev.currentTarget)}
                          className="presse grid size-11 place-items-center text-teinte-fonce disabled:opacity-25"
                        >
                          <Fleche size={18} strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      )
                    })}
                    <button type="button" onClick={() => (choc(), maj((x) => ({ ...x, etapes: x.etapes.filter((y) => y.cle !== e.cle) })))} aria-label={`Retirer l’étape ${n + 1}`} className="presse grid size-11 shrink-0 place-items-center text-brume">
                      <X size={16} strokeWidth={2.4} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => {
              tap()
              const cle = ++cles
              setNouvelle(cle)
              maj((x) => ({ ...x, etapes: [...x.etapes, { cle, texte: '' }] }))
            }}
            className="presse mt-1.5 flex min-h-11 items-center gap-1.5 px-1 text-note font-bold text-teinte-fonce"
          >
            <Plus size={16} strokeWidth={2.8} aria-hidden="true" /> Ajouter une étape
          </button>
          <p className="mt-1 px-1 text-note text-brume">Une durée écrite dans une étape (« laisse mijoter 20 min ») devient un minuteur en cuisinant.</p>

          {depart && (
            <Ronds className="mt-6" gestes={[{ icone: Trash2, cle: 'retirer', mot: retrait ? 'Touche encore pour la retirer' : 'Retirer de nos recettes', genre: 'retirer', appel: retrait, onClick: () => void retirer() }]} />
          )}
        </div>
      )}
    </Sheet>
  )
}
