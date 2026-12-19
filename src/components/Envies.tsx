import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronRight, ExternalLink, Eye, EyeOff, Gift, Heart, Trash2, ImagePlus, Images, Link, LockKeyhole, MessageCircleHeart, MoreHorizontal, Pencil, Plus, RotateCcw, ScanBarcode, Search, Tag, X, type LucideIcon } from 'lucide-react'
import { Art, AuDessus, Avatar, Btn, confirmer, Sheet } from './ui'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { apresGeste, enregistrerEnvie, nomsEnsemble, partDeChacun, type GesteReservation, ICONES_LISTE, iconeListe, OCCASIONS_PROPOSEES, autresListes, listesDe, listesMasquees, listeFixe, listeVisible, occasionDuMoment, labelOccasion, delaiEnvie, lienEnvie, cleLienEnvie, titreDepuisLienEnvie, formaterPrixEnvie, occasionPersonnalisee, prochainNoel, type Envie, type Envies, type ListeEnvie, type NouvelleEnvie } from '../lib/envies'
import { anniversaireDe } from '../lib/naissance'
import { blobToDataUrl, compressImage, errorText, joursAvantDate, nextOccurrence } from '../lib/util'
import { coupDeCoeur, petille } from '../lib/fete'
import { choc, select, tap, success } from '../lib/haptic'
import { PLI_MS, useRetraits } from '../lib/repentirs'
import { retirerSurPlace } from '../lib/retirer'
import { LigneRetiree, Repli } from './gestes'
import { enGlissant, passerContenu } from '../lib/mouvement'
import { PartagerEnvieSheet, publierEnvie, type EnvieAPartager } from './partagerEnvie'
import { useDemandeEnvies } from '../lib/demandes'
import { photoDuLien } from './importerLien'
import { useApercu } from './CarteLienFil'
import { photoDApercu, titreCourt } from '../lib/apercuLien'
import { ScanQr } from './scanQr'
import { preparerDocument, SOUCIS_DOCUMENT } from '../lib/documentALire'
import { lienDans } from '../lib/lienImport'
import { liensMedia } from '../lib/lienMedia'
import { CarteEnvieVide, CarteListeFinie, IllustrationEnvie, TitreDeja } from './CarteEnvieVide'
import { PartagerFil, RetirerEnvie, ValiderEnvie } from './champsEnvie'
import { CommentReserver, Reservation, SecretReservations } from './reserverCadeau'
import { PastilleEvenement } from './evenementLie'
import { signalerLiens } from '../lib/useLiensEvenements'
import { nouveauPetit, PetitSheet } from './petit'

/** La liste porte le nom de l'événement (coupé à 38 caractères dans sa clé) : la pastille ne le répète pas. */
const memeNom = (titre: string, liste: string) => titre.trim().toLowerCase().startsWith(liste.trim().toLowerCase())

const sceneOccasion = (o: string): 'noel' | 'anniversaire' | 'cadeau' => o === 'noel' || o === 'anniversaire' ? o : 'cadeau'
/** L'image d'une liste : celle qu'on lui a choisie, sinon celle de son occasion (Noël, anniversaire, cadeau). */
function ImageListe({ cle, className = '' }: { cle: string; className?: string }) {
  const icone = iconeListe(cle)
  return icone
    ? <img src={`./art/${icone.art}.webp`} alt="" draggable={false} className={`select-none object-contain p-[3px] ${className}`} />
    : <IllustrationEnvie scene={sceneOccasion(cle)} className={`object-cover ${className}`} />
}
/** Le choix de l'image d'une liste : une grille de vignettes, celle choisie entourée. */
function ChoixIconeListe({ valeur, choisir, disabled }: { valeur: string; choisir: (k: string) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Image de la liste" className="grid grid-cols-6 gap-1.5">
      {ICONES_LISTE.map((x) => {
        const on = x.k === valeur
        return (
          <button key={x.k} type="button" role="radio" aria-checked={on} aria-label={x.label} disabled={disabled} onClick={() => { select(); choisir(x.k) }}
            className={`presse grid aspect-square place-items-center rounded-[14px] transition-[background-color,box-shadow] duration-200 ${on ? 'bg-teinte-doux shadow-[inset_0_0_0_2px_#6840CC]' : 'bg-carte shadow-carte'}`}>
            <img src={`./art/${x.art}.webp`} alt="" draggable={false} className={`size-[78%] select-none object-contain ${on ? 'anim-pop' : ''}`} />
          </button>
        )
      })}
    </div>
  )
}
/**
 * Choisir une liste (Elisa, 14 déc., devant les trois grandes cases illustrées : « je n'aime pas la DA ») : toutes les
 * listes de la même façon, en lignes dans une seule carte — son image, son nom, ce qu'elle contient déjà — la liste en
 * cours cochée, et « Nouvelle liste » en dernière ligne. Plus de menu « Autres listes » à part : elles sont là.
 */
function ChoixOccasion({ valeur, choisir, autres: connues, disabled, nouvelle, compte, masquees = [], modifier, reafficher }: {
  valeur: string; choisir: (cle: string) => void; autres: string[]; disabled?: boolean
  /** Noël ou Anniversaire masquées : plus proposées (sauf si c'est la liste en cours) */
  masquees?: string[]
  /** le crayon au bout de chaque ligne (Elisa, 15 déc. : « on ne peut modifier qu'une liste ») : modifier n'importe
   *  quelle liste sans l'ouvrir d'abord */
  modifier?: (cle: string) => void
  /** les listes masquées, sous la carte, avec « Afficher » */
  reafficher?: (cle: string) => void
  /** la ligne « Nouvelle liste » : ce qu'elle ouvre, et si on est en train de créer */
  nouvelle?: { ouvrir: () => void; active?: boolean }
  /** combien d'envies dans chaque liste (écrit sous son nom) */
  compte?: (cle: string) => number
}) {
  const proposees: string[] = OCCASIONS_PROPOSEES.map((o) => o.key as string).filter((cle) => cle === valeur || !masquees.includes(cle))
  const cachees = masquees.filter((cle) => cle !== valeur)
  // la liste en cours y figure toujours, même sans envie encore (« Toute l'année » d'avant, une liste à peine créée)
  // … et « Toute l'année », qui n'est plus proposée, ne reste que pour qui y a encore des envies
  const autres = (!proposees.includes(valeur) && !connues.includes(valeur) ? [valeur, ...connues] : connues)
    .filter((cle) => cle !== 'quotidien' || cle === valeur || (compte?.(cle) ?? 1) > 0)
  return (<>
    <div role="radiogroup" aria-label="Liste" className="overflow-hidden rounded-[20px] bg-carte shadow-carte">
      {[...proposees, ...autres].map((cle, i) => {
        const choisi = cle === valeur && !nouvelle?.active
        const n = compte?.(cle)
        return (
          <div key={cle} className={`flex items-center transition-colors duration-200 ${i ? 'border-t border-trait' : ''} ${choisi ? 'bg-teinte-doux' : ''}`}>
            <button type="button" role="radio" aria-checked={choisi} disabled={disabled} onClick={() => { select(); choisir(cle) }}
              className={`presse flex min-h-[58px] min-w-0 flex-1 items-center gap-3 py-1.5 pl-3 text-left ${modifier ? 'pr-1' : 'pr-3'}`}>
              <ImageListe cle={cle} className="size-10 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-corps font-bold ${choisi ? 'text-teinte-fonce' : 'text-encre'}`}>{labelOccasion(cle)}</span>
                {n !== undefined && <span className="block text-note text-brume">{n ? `${n} envie${n > 1 ? 's' : ''}` : 'Aucune envie'}</span>}
              </span>
              {choisi && <span className="anim-pop grid size-6 shrink-0 place-items-center rounded-full bg-teinte text-white"><Check size={14} strokeWidth={3.2} aria-hidden="true" /></span>}
            </button>
            {modifier && <button type="button" disabled={disabled} onClick={() => { tap(); modifier(cle) }} aria-label={`Modifier la liste ${labelOccasion(cle)}`}
              className="presse mr-1.5 grid size-11 shrink-0 place-items-center rounded-full text-teinte">
              <Pencil size={17} strokeWidth={2.4} aria-hidden="true" />
            </button>}
          </div>
        )
      })}
      {nouvelle && (
        <button type="button" aria-pressed={!!nouvelle.active} disabled={disabled} onClick={() => { tap(); nouvelle.ouvrir() }}
          className={`presse flex min-h-[58px] w-full items-center gap-3 border-t border-trait px-3 py-1.5 text-left text-corps font-bold text-teinte-fonce transition-colors duration-200 ${nouvelle.active ? 'bg-teinte-doux' : ''}`}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte"><Plus size={20} strokeWidth={2.6} aria-hidden="true" /></span>
          Nouvelle liste
        </button>
      )}
    </div>
    {reafficher && cachees.length > 0 && <div className="anim-fondu mt-4">
      <p className="mb-1.5 px-1 text-note font-bold text-brume">Masquées</p>
      <div className="overflow-hidden rounded-[20px] bg-carte shadow-carte">
        {cachees.map((cle, i) => {
          const n = compte?.(cle)
          return <div key={cle} className={`flex min-h-[58px] items-center gap-3 px-3 py-1.5 ${i ? 'border-t border-trait' : ''}`}>
            <ImageListe cle={cle} className="size-10 shrink-0 opacity-45 grayscale" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-corps font-bold text-brume">{labelOccasion(cle)}</span>
              {n !== undefined && <span className="block text-note text-brume">{n ? `${n} envie${n > 1 ? 's' : ''} gardée${n > 1 ? 's' : ''}` : 'Aucune envie'}</span>}
            </span>
            <button type="button" disabled={disabled} onClick={() => { tap(); reafficher(cle) }} aria-label={`Afficher la liste ${labelOccasion(cle)}`}
              className="presse flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce">
              <Eye size={15} strokeWidth={2.4} aria-hidden="true" /> Afficher
            </button>
          </div>
        })}
      </div>
    </div>}
  </>)
}

/** « Modifier la liste » : son nom, son image, et « Supprimer la liste » (ses envies partent avec, après confirmation).
 *  Noël et Anniversaire reviennent chaque année : on les masque ou on les vide (Elisa, 15 déc.), sans les renommer. */
function ModifierListeSheet({ cle, n, busy, onClose, onEnregistrer, onSupprimer, onVider, onMasquer }: {
  cle: string; n: number; busy: boolean; onClose: () => void; onEnregistrer: (nom: string, icone: string) => void; onSupprimer: () => void
  onVider: () => void; onMasquer: () => void
}) {
  const formId = useId()
  const [nom, setNom] = useState(labelOccasion(cle))
  const [icone, setIcone] = useState<string>(iconeListe(cle)?.k ?? 'a')
  if (listeFixe(cle)) return (
    <Sheet title="Modifier la liste" onClose={onClose}>
      <div className="space-y-4 pt-1 pb-2">
        <div className="flex flex-col items-center text-center">
          <ImageListe cle={cle} className="size-20 [@media(max-height:520px)]:hidden" />
          <p className="mt-1 font-rond text-titre2">{labelOccasion(cle)}</p>
          <p className="text-note text-brume">{n ? `${n} envie${n > 1 ? 's' : ''}` : 'Aucune envie'} · revient chaque année</p>
        </div>
        <div className="overflow-hidden rounded-[20px] bg-carte shadow-carte">
          <button type="button" disabled={busy} onClick={() => { tap(); onMasquer() }} className="presse flex min-h-[62px] w-full items-center gap-3 px-3 py-2 text-left disabled:opacity-50">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte"><EyeOff size={19} strokeWidth={2.4} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-bold text-encre">Masquer la liste</span>
              <span className="block text-note text-brume">{n ? 'Ses envies restent gardées, tu peux la réafficher' : 'Tu peux la réafficher'}</span>
            </span>
          </button>
          <button type="button" disabled={busy || !n} onClick={() => { tap(); onVider() }} className="presse flex min-h-[62px] w-full items-center gap-3 border-t border-trait px-3 py-2 text-left disabled:opacity-45">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#FBE9E7] text-[#C0392B]"><Trash2 size={18} strokeWidth={2.4} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-bold text-[#C0392B]">Vider la liste</span>
              <span className="block text-note text-brume">{n ? `Retirer ${n > 1 ? `ses ${n} envies` : 'son envie'}` : 'Elle est déjà vide'}</span>
            </span>
          </button>
        </div>
      </div>
    </Sheet>
  )
  return (
    <Sheet title="Modifier la liste" onClose={onClose}
      footer={<ValiderEnvie form={formId} disabled={!nom.trim() || busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</ValiderEnvie>}>
      <form id={formId} data-ok className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); if (nom.trim()) onEnregistrer(nom, icone) }}>
        <ImageListe key={icone} cle={occasionPersonnalisee('x', icone)} className="anim-pop mx-auto size-20 [@media(max-height:520px)]:hidden" />
        <label className="block text-sous font-bold">Nom de la liste
          <input enterKeyHint="done" className="champ mt-1.5" value={nom} maxLength={38} disabled={busy} onChange={(e) => setNom(e.target.value)} required />
        </label>
        <div>
          <p className="mb-1.5 text-sous font-bold">Son image</p>
          <ChoixIconeListe valeur={icone} choisir={setIcone} disabled={busy} />
        </div>
        <button type="button" disabled={busy} onClick={() => { tap(); onSupprimer() }} className="presse mx-auto flex min-h-11 items-center gap-2 px-4 text-sous font-bold text-[#C0392B] disabled:opacity-50">
          <Trash2 size={17} strokeWidth={2.4} aria-hidden="true" /> Supprimer la liste
        </button>
      </form>
    </Sheet>
  )
}

// ce qu'on a déjà lu : en revenant sur « Cadeaux », la liste est là tout de suite (et se met à jour derrière)
const enviesLues = new Map<string, Envies>()
/** Où est chaque cadeau : quand ça change, la liste se réarrange en glissant. */
const plan = (d: Envies) => d.wishes.map((w) => `${w.id}${w.occasion}${w.received}${w.favorite}`).join()
/** `vue` : c'est l'onglet qu'on regarde (il reste en place derrière les autres : volets.tsx). `ajoutee` : un cadeau vient
 *  d'être rangé dans cette liste, on la montre. `onDemande` : l'agenda demande la liste de quelqu'un. */
export function ListesEnvies({ vue, ajoutee, onDemande }: { vue: boolean; ajoutee?: { occasion?: string }; onDemande: () => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id, me = state.me.id
  const [ownerId, setOwnerId] = useState(me)
  const owner = state.members.find(m => m.id === ownerId) ?? state.me
  // sa propre liste, ou celle d'un proche sans téléphone : toute la maison peut la remplir (Elisa, 14 déc. : « le père
  // aussi : que tout le monde voie la liste et ajoute »), plus seulement le parent qui a créé son profil
  const editable = owner.id === me || !owner.user_id
  const [occasion, setOccasion] = useState(() => occasionDuMoment())
  // la liste demandée (depuis l'agenda…) s'ouvre même masquée ; celle choisie d'office, non
  const demandee = useRef('')
  useEffect(() => {
    if (!ajoutee) return
    setOwnerId(me)
    if (!ajoutee.occasion) return
    demandee.current = ajoutee.occasion
    setOccasion(ajoutee.occasion)
  }, [ajoutee, me])
  // « Sa wishlist » sur un anniversaire de l'agenda : ce proche, à cette liste
  useDemandeEnvies((d) => {
    onDemande()
    if (!state.members.some((m) => m.id === d.membre)) return
    setOwnerId(d.membre)
    setOccasion(d.occasion)
    demandee.current = d.occasion
    document.querySelector('#nidoo-tab-envies .nidoo-screen-scroll')?.scrollTo({ top: 0 })
  })
  const [choixOuvert, setChoixOuvert] = useState(false)
  const [custom, setCustom] = useState(false)
  // le « + » en haut à droite de la Wishlist : une envie pour moi (ou pour l'enfant sans téléphone qu'on regarde) ; sur la
  // liste d'un proche qui a son compte, on revient à la mienne pour ajouter
  useEffect(() => {
    if (!vue) return
    const ouvrir = () => {
      const o = state.members.find((m) => m.id === ownerId)
      if (o && o.id !== me && o.user_id) setOwnerId(me)
      setColle(undefined)
      setAdding(true)
    }
    window.addEventListener('nidoo-envie-ajouter', ouvrir)
    return () => window.removeEventListener('nidoo-envie-ajouter', ouvrir)
  }, [vue, ownerId, me, state.members])
  const occasionId = useId()
  const [customTitle, setCustomTitle] = useState('')
  const [customIcone, setCustomIcone] = useState('a')
  // les listes créées pendant cette visite, avant que la base les renvoie
  const [extra, setExtra] = useState<ListeEnvie[]>([])
  const [data, setData] = useState<Envies | null>(() => enviesLues.get(fid + me) ?? null)
  const courantes = useRef(data)
  courantes.current = data
  useEffect(() => {
    if (data) enviesLues.set(fid + me, data)
  }, [fid, me, data])
  // toute la page (ses cartes glissent à leur place), la rangée des proches et le titre de la liste (ce qui est dessous
  // s'efface et arrive quand on change de proche ou de liste)
  const racine = useRef<HTMLDivElement>(null)
  const rangee = useRef<HTMLDivElement>(null)
  const entete = useRef<HTMLDivElement>(null)
  // la tête de la personne qu'on regarde se voit toujours dans la rangée (une liste ouverte depuis l'agenda : la sienne
  // peut être plus loin que le bord de l'écran)
  useEffect(() => {
    const r = rangee.current, t = r?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!r || !t) return
    const a = t.getBoundingClientRect(), b = r.getBoundingClientRect()
    if (a.left < b.left || a.right > b.right) r.scrollTo({ left: r.scrollLeft + a.left - b.left - (b.width - a.width) / 2 })
  }, [ownerId])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<Envie | null>(null)
  const [aPartager, setAPartager] = useState<EnvieAPartager | null>(null)
  const [adding, setAdding] = useState(false)
  const [colle, setColle] = useState<BrouillonCadeau>()
  const req = useRef(0)
  const current = useRef(true)
  useEffect(() => { current.current = true; return () => { current.current = false; req.current++ } }, [])
  const reload = useCallback(async () => {
    const version = ++req.current
    try {
      const next = await api.envies(fid)
      if (version !== req.current || !current.current) return
      const poser = () => { setData(next); setError('') }
      if (courantes.current && plan(courantes.current) !== plan(next)) enGlissant(racine.current, poser)
      else poser()
    } catch (e) {
      if (version === req.current && current.current) setError(errorText(e))
    }
  }, [api, fid])
  // lue tout de suite, même derrière un autre onglet (elle sera prête), et quand une envie s'ajoute
  useEffect(() => {
    void reload()
    const ajoute = () => void reload()
    window.addEventListener('nidoo-envies', ajoute)
    return () => window.removeEventListener('nidoo-envies', ajoute)
  }, [reload])
  // tenue à jour tant qu'on la regarde ; en revenant dessus, relue une fois le passage fini
  const derriere = useRef(false)
  useEffect(() => {
    if (!vue) return void (derriere.current = true)
    const t = derriere.current ? window.setTimeout(() => void reload(), 350) : 0
    derriere.current = false
    const ici = () => { if (!document.hidden) void reload() }
    const interval = window.setInterval(ici, 12000)
    document.addEventListener('visibilitychange', ici)
    return () => { window.clearTimeout(t); window.clearInterval(interval); document.removeEventListener('visibilitychange', ici) }
  }, [reload, vue])
  // « Je l'ai reçu » (Elisa, 15 déc., devant « ✓ Reçu » puis « ✓ Remettre » : « on comprend pas l'état ») : le cadeau
  // quitte la liste pour « Déjà reçus », qui s'ouvre pour montrer où il est parti ; « Remettre dans la liste » le ramène.
  // Tout de suite sous le doigt, sans attendre le serveur ; un échec le remet comme avant.
  const [recusOuverts, setRecusOuverts] = useState<Record<string, boolean>>({})
  const basculerRecu = async (w: Envie, bouton: Element) => {
    if (busy) return
    const oui = !w.received
    if (oui) { success(); petille(bouton) } else tap()
    req.current++ // une lecture déjà partie ne le remettrait pas à son ancienne place
    enGlissant(racine.current, () => {
      if (oui) setRecusOuverts((o) => ({ ...o, [w.owner_id + w.occasion]: true }))
      setData((d) => d && { ...d, wishes: d.wishes.map((x) => (x.id === w.id ? { ...x, received: oui } : x)) })
      setBusy(true)
    })
    try {
      await api.modifierEnvie(fid, w.id, { received: oui })
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      await reload()
      if (current.current) setBusy(false)
    }
  }
  // Réserver, seul ou à plusieurs, ou se retirer, tout de suite sous le doigt : la carte le dit aussitôt (plus de
  // bandeau). Un autre a été plus rapide : le serveur refuse, on le dit, et la carte montre qui s'en occupe.
  const reserver = async (w: Envie, geste: GesteReservation, bouton: Element) => {
    if (busy) return
    const dejaMoi = !!data?.reservations.some((x) => x.wish_id === w.id && x.member_id === me)
    if (geste === 'retirer') tap()
    else { success(); petille(bouton) }
    req.current++
    enGlissant(racine.current, () => {
      setData((d) => d && { ...d, reservations: apresGeste(d.reservations, w, me, geste) ?? d.reservations })
      setBusy(true)
    })
    try {
      await api.reserverEnvie(fid, w.id, me, geste, dejaMoi)
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      await reload()
      if (current.current) setBusy(false)
    }
  }
  /** `fermer` : la feuille d'où l'on vient s'en va d'abord, puis la liste bouge sous les yeux. */
  const change = async (operation: () => Promise<void>, message?: string, element?: Element | null, fermer?: () => void) => {
    if (busy) return false
    setBusy(true)
    try {
      await operation()
      if (fermer) {
        fermer()
        await new Promise((ok) => window.setTimeout(ok, 240))
      }
      await reload()
      success()
      if (element) petille(element)
      if (message) toast(message)
      return true
    } catch (e) {
      toast(errorText(e), 'err')
      await reload()
      return false
    } finally { if (current.current) setBusy(false) }
  }
  // les listes de la personne qu'on regarde (créées, même vides, ou avec des envies), et ses grandes listes masquées
  const customs = [...new Set([...listesDe(data, owner.id), ...extra.filter((l) => l.owner_id === owner.id).map((l) => l.cle)])]
  const masquees = listesMasquees(data, owner.id)
  // pour la feuille d'ajout, où l'on peut choisir pour qui : les listes de toute la maison, comme avant
  const toutesListes = [...new Set([...autresListes([...(data?.wishes ?? []), ...(data?.listes ?? []).filter((l) => !l.masquee).map((l) => ({ occasion: l.cle }))]), ...extra.map((l) => l.cle)])]
  // la liste en cours vient d'être masquée (ici ou sur un autre téléphone) : on passe à une liste qu'on voit
  useEffect(() => {
    if (masquees.includes(occasion) && occasion !== demandee.current) setOccasion(listeVisible(masquees, customs))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masquees.join('|'), occasion])
  const birthday = anniversaireDe(owner, state.events)
  // une liste faite pour un événement de l'agenda (Elisa, 15 déc.) : elle prend sa date, et sa pastille y ramène
  const lien = (data?.listes ?? []).find((l) => l.owner_id === owner.id && l.cle === occasion)?.event_id
  const evenement = lien ? state.events.find((e) => e.id === lien) : undefined
  const date = evenement ? nextOccurrence(evenement) : occasion === 'noel' ? prochainNoel() : occasion === 'anniversaire' && birthday ? nextOccurrence(birthday) : null
  const days = date ? joursAvantDate(date) : null
  const retraits = useRetraits()
  const retraitDe = (w: Envie) => retraits.get(`envie:${w.id}`)
  const deLaListe = (data?.wishes ?? []).filter(w => w.owner_id === owner.id && w.occasion === occasion).sort((a,b) => Number(b.favorite)-Number(a.favorite) || b.created_at.localeCompare(a.created_at))
  const wishes = deLaListe.filter(w => !w.received)
  const recus = deLaListe.filter(w => w.received)
  // plus rien à offrir : « Déjà reçus » est ouvert d'office ; tant qu'il reste des envies, il est replié
  const toutRecu = wishes.length === 0 && recus.length > 0
  const recusOuvert = recusOuverts[owner.id + occasion] ?? toutRecu
  // sur la liste d'un proche : combien sont déjà pris (la mienne : la base ne me le dit pas)
  const restent = wishes.filter((w) => !retraitDe(w))
  const reservees = owner.id === me ? 0 : restent.filter((w) => data?.reservations.some((x) => x.wish_id === w.id)).length
  // « Ce que j'offre » : tout ce que j'ai réservé, toutes listes confondues, sur ma page et pour moi seul
  const jOffre = (data?.reservations ?? []).filter((x) => x.member_id === me).flatMap((x) => {
    const w = data?.wishes.find((y) => y.id === x.wish_id)
    const pour = w && state.members.find((m) => m.id === w.owner_id)
    const n = data!.reservations.filter((y) => y.wish_id === x.wish_id).length
    return w && pour && !w.received ? [{ w, pour, n, aPlusieurs: !!x.a_plusieurs }] : []
  }).sort((a, b) => a.pour.display_name.localeCompare(b.pour.display_name) || a.w.occasion.localeCompare(b.w.occasion))
  // replié en arrivant : quelqu'un peut regarder par-dessus mon épaule
  const [offreOuvert, setOffreOuvert] = useState(false)
  const [comment, setComment] = useState(false)
  const selectOwner = (id: string) => {
    if (id === ownerId) return
    tap()
    passerContenu(rangee.current, () => setOwnerId(id))
  }
  const choisirListe = (cle: string) => {
    setChoixOuvert(false)
    if (cle !== occasion) passerContenu(entete.current, () => setOccasion(cle), { incluse: true })
  }
  // Le coup de cœur (Elisa, 14 déc. : « micro-interaction quand on met coup de cœur ») : le cœur se remplit sous le
  // doigt et des petits cœurs s'envolent, sans attendre la réponse du serveur ; un échec le remet comme avant.
  const [coeursPoses, setCoeursPoses] = useState<Record<string, boolean>>({})
  const basculerCoeur = async (w: Envie, bouton: Element) => {
    if (busy) return
    const oui = !(coeursPoses[w.id] ?? w.favorite)
    setCoeursPoses((c) => ({ ...c, [w.id]: oui }))
    if (oui) { success(); coupDeCoeur(bouton) } else tap()
    setBusy(true)
    try {
      await api.modifierEnvie(fid, w.id, { favorite: oui })
      await reload()
    } catch (e) {
      toast(errorText(e), 'err')
      await reload()
    } finally {
      if (current.current) { setBusy(false); setCoeursPoses(({ [w.id]: _fait, ...reste }) => reste) }
    }
  }
  // plus de « Retirer de la wishlist ? » : la carte se barre à sa place, et « Annuler » la rend (Elisa, 17 déc.)
  const retirer = (envie: Envie) => {
    choc()
    setEditing(null)
    // la feuille redescend d'abord, puis la carte se tasse autour de son nom (voir surPlace)
    void retirerSurPlace({
      cle: `envie:${envie.id}`,
      nom: envie.title,
      feuille: true,
      faire: async () => {
        await new Promise((ok) => window.setTimeout(ok, PLI_MS))
        try {
          await api.retirerEnvie(fid, envie.id)
        } catch (e) {
          toast(errorText(e), 'err')
        }
        await reload()
      },
    })
  }
  const ajouterEnvie = () => { setColle(undefined); setAdding(true) }
  const proches = state.members.filter(m => m.id !== me)
  const perso = owner.id === me
  // personne d'autre n'a encore Nidoo dans la maison : personne ne peut réserver
  const seul = !proches.some((m) => m.user_id)
  const delai = delaiEnvie(days)
  // « Modifier la liste » (Elisa, 14 déc. : « pouvoir changer l'icône de la liste et supprimer les listes » ; 15 déc. :
  // « on ne peut modifier qu'une liste ») : toutes les listes, depuis leur titre ou le crayon de « Quelle liste ? ». Les
  // listes créées : leur nom, leur image, les supprimer ; Noël et Anniversaire : les masquer ou les vider. Pas sur la
  // liste d'un proche qu'on ne gère pas.
  const [listeEnModif, setListeEnModif] = useState<string | null>(null)
  const sesEnvies = (cle: string) => (data?.wishes ?? []).filter((w) => w.owner_id === owner.id && w.occasion === cle)
  const oublierExtra = (cle: string) => setExtra((v) => v.filter((l) => l.owner_id !== owner.id || l.cle !== cle))
  const enregistrerListe = async (cle: string, nom: string, icone: string) => {
    const nouvelle = occasionPersonnalisee(nom, icone)
    if (nouvelle === cle) return void setListeEnModif(null)
    const egal = (o: string) => labelOccasion(o).trim().toLowerCase() === labelOccasion(nouvelle).trim().toLowerCase()
    if ([...OCCASIONS_PROPOSEES.map((o) => o.key as string), ...customs].some((o) => o !== cle && egal(o))) return void toast('Une liste porte déjà ce nom', 'err')
    // ses envies passent à la nouvelle clé, et la liste gardée aussi (une liste vide, à peine créée, n'a qu'elle)
    const lesSiennes = sesEnvies(cle)
    // … et son événement, si elle en a un
    const evt = (data?.listes ?? []).find((l) => l.owner_id === owner.id && l.cle === cle)?.event_id
    const ok = await change(async () => {
      for (const w of lesSiennes) await api.modifierEnvie(fid, w.id, { occasion: nouvelle })
      await api.ecrireListeEnvie(fid, owner.id, nouvelle, { masquee: false })
      if (evt) await api.lierListe(fid, owner.id, nouvelle, evt)
      await api.ecrireListeEnvie(fid, owner.id, cle, null)
    })
    if (!ok) return
    if (evt) signalerLiens()
    setExtra((v) => [...v.filter((l) => l.owner_id !== owner.id || l.cle !== cle), { owner_id: owner.id, cle: nouvelle, masquee: false }])
    if (cle === occasion) setOccasion(nouvelle)
    setListeEnModif(null)
  }
  const supprimerListe = async (cle: string) => {
    const lesSiennes = sesEnvies(cle)
    const n = lesSiennes.length
    if (!await confirmer({ title: `Supprimer « ${labelOccasion(cle)} » ?`, message: n > 1 ? `Ses ${n} envies seront retirées, pour toute la famille.` : n ? 'Son envie sera retirée, pour toute la famille.' : 'Cette liste est vide.', confirm: 'Supprimer', destructive: true })) return
    const ok = await change(async () => {
      for (const w of lesSiennes) await api.retirerEnvie(fid, w.id)
      await api.ecrireListeEnvie(fid, owner.id, cle, null)
    })
    if (!ok) return
    oublierExtra(cle)
    signalerLiens()
    setListeEnModif(null)
    if (cle === occasion) setOccasion(listeVisible(masquees, customs.filter((o) => o !== cle)))
  }
  // Noël et Anniversaire : on enlève toutes ses envies, la liste reste (on voit « Aucune envie » dans la feuille)
  const viderListe = async (cle: string) => {
    const lesSiennes = sesEnvies(cle)
    const n = lesSiennes.length
    if (!n || !await confirmer({ title: `Vider « ${labelOccasion(cle)} » ?`, message: n > 1 ? `Ses ${n} envies seront retirées, pour toute la famille.` : 'Son envie sera retirée, pour toute la famille.', confirm: 'Vider', destructive: true })) return
    await change(async () => { for (const w of lesSiennes) await api.retirerEnvie(fid, w.id) })
  }
  const masquerListe = async (cle: string) => {
    if (!await change(() => api.ecrireListeEnvie(fid, owner.id, cle, { masquee: true }), `${labelOccasion(cle)} masquée · « Quelle liste ? » pour la réafficher`)) return
    setListeEnModif(null)
    if (cle === occasion) { demandee.current = ''; setOccasion(listeVisible([...masquees, cle], customs)) }
  }
  const reafficherListe = async (cle: string) => {
    if (!await change(() => api.ecrireListeEnvie(fid, owner.id, cle, null))) return
    setOccasion(cle)
    setChoixOuvert(false)
  }
  return <div ref={racine} className="mx-4 pb-5">
    {proches.length > 0 && <div ref={rangee} className="no-bar -mx-1 mt-4 flex gap-3 overflow-x-auto px-1 py-1" role="group" aria-label="Choisir la liste d’un proche">
      {[state.me, ...proches].map(m => <button key={m.id} type="button" onClick={() => selectOwner(m.id)} aria-pressed={owner.id === m.id} className="presse flex w-[62px] shrink-0 flex-col items-center gap-1">
        <span className={`rounded-full p-0.5 transition-shadow duration-200 ${owner.id === m.id ? 'ring-2 ring-teinte' : 'ring-1 ring-transparent'}`}><Avatar m={m} size={44}/></span>
        <span className={`max-w-full truncate text-note ${owner.id === m.id ? 'font-bold text-teinte-fonce' : 'text-brume'}`}>{m.id === me ? 'Moi' : m.display_name}</span>
      </button>)}
    </div>}
    <div ref={entete} className="my-3 flex items-center justify-between gap-2">
      <button type="button" onClick={() => { tap(); setChoixOuvert(true) }} aria-label={`Changer d’occasion, ${labelOccasion(occasion)} ${delai}`.trim()} className="presse flex min-h-11 min-w-0 items-center gap-2 rounded-2xl px-1 text-left">
        <ImageListe key={occasion} cle={occasion} className="anim-pop size-8 shrink-0" />
        {/* la flèche juste après le nom, et le délai dessous (Elisa, 17 déc. : « pourquoi la flèche est très loin ? » : quand
            « dans 25 jours » passait à la ligne, la case gardait toute la largeur et la flèche restait au bout) */}
        <span className="min-w-0">
          <span className="block font-rond text-titre2 leading-tight wrap-anywhere">{labelOccasion(occasion)}<ChevronDown size={18} strokeWidth={2.7} className="ml-1 inline-block -translate-y-px align-middle text-teinte" aria-hidden="true"/></span>
          {/* faite pour un événement : sa pastille, dessous, dit la date et dans combien de jours */}
          {delai && !evenement && <span className="block text-note font-medium text-brume">{delai}</span>}
        </span>
      </button>
      {editable && <button type="button" onClick={() => { tap(); setListeEnModif(occasion) }} aria-label={`Modifier la liste ${labelOccasion(occasion)}`} className="presse flex min-h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-carte px-3 text-note font-bold text-teinte-fonce shadow-carte max-[359px]:px-0">
        {/* sur un petit écran, le crayon seul : « Anniversaire » garde sa ligne */}
        <Pencil size={14} strokeWidth={2.5} aria-hidden="true"/> <span className="max-[359px]:hidden">Modifier</span>
      </button>}
    </div>
    {evenement && <PastilleEvenement key={evenement.id} ev={evenement} titre={!memeNom(evenement.title, labelOccasion(occasion))} delai={delai} className="mb-3 -mt-1" />}
    {error && <div className="groupe p-4 text-sous text-brume" role="alert">Impossible de charger la wishlist.<button className="ml-2 font-bold text-teinte" onClick={() => void reload()}>Réessayer</button></div>}
    {!data && !error && <div role="status" aria-label="Chargement de la wishlist" className="space-y-2">{[0,1].map(n=><div key={n} className="groupe flex items-center gap-3 p-4 shadow-carte" aria-hidden="true"><div className="h-[66px] w-[66px] shrink-0 animate-pulse rounded-2xl bg-teinte-doux motion-reduce:animate-none"/><div className="flex-1 space-y-3"><div className="h-4 w-3/4 animate-pulse rounded-full bg-teinte-doux motion-reduce:animate-none"/><div className="h-3 w-1/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none"/></div></div>)}</div>}
    {data && deLaListe.length === 0 && <div data-glisse="vide"><CarteEnvieVide
      scene={sceneOccasion(occasion)}
      art={iconeListe(occasion)?.art}
      titre={perso ? 'Qu’est-ce qui te ferait plaisir ?' : editable ? `Qu’est-ce qui ferait plaisir à ${owner.display_name} ?` : `${owner.display_name} n’a pas encore ajouté d’envie`}
      description={perso ? 'Partage tes envies avec tes proches et laisse-leur le plaisir de te surprendre.' : editable ? 'Partage quelques idées de cadeaux avec tes proches.' : 'Ses idées de cadeaux apparaîtront ici.'}
      ajout={editable ? { libelle: perso ? 'Ajouter ma première envie' : 'Ajouter une envie', ouvrir: ajouterEnvie } : undefined}
    /></div>}
    {toutRecu && <div data-glisse="finie"><CarteListeFinie
      titre={perso ? 'Tu as tout reçu\u202F!' : `${owner.display_name} a tout reçu\u202F!`}
      description={editable ? 'Une nouvelle envie à partager\u202F?' : 'Ses prochaines idées de cadeaux apparaîtront ici.'}
      ajout={editable ? { libelle: 'Ajouter une envie', ouvrir: ajouterEnvie } : undefined}
    /></div>}
    {/* (la dernière vient d'être retirée : sa ligne se replie avec elle, rien ne saute) */}
    {wishes.length > 0 && <p data-glisse="compte" className={`mb-2 px-1 text-note font-medium text-brume transition-opacity duration-300 ${restent.length ? '' : 'opacity-0'}`}>
      {restent.length || 1} {restent.length > 1 ? 'envies' : 'envie'}{!perso && <span className="wrap-anywhere"> pour {owner.display_name}</span>}{reservees > 0 && ` · ${reservees === restent.length ? (reservees > 1 ? 'toutes réservées' : 'réservée') : `${reservees} réservée${reservees > 1 ? 's' : ''}`}`}
    </p>}
    <div key={owner.id + occasion} className="space-y-2">
      {wishes.map((w, index) => {
        const retrait = retraitDe(w)
        if (retrait) return <Repli key={w.id} glisse={w.id} retire={retrait.cle} ferme={retrait.phase === 'part'}><LigneRetiree nom={w.title} retrait={retrait} className="groupe min-h-[60px] py-2 pl-4 pr-3 shadow-carte" /></Repli>
        const favori = coeursPoses[w.id] ?? w.favorite
        return <article key={w.id} data-glisse={w.id} data-retire={`envie:${w.id}`} className="groupe agenda-entre overflow-hidden p-4 shadow-carte" style={{ animationDelay: Math.min(index * 40, 220) + 'ms' }}>
          <div className="flex items-start gap-3">
            {w.photo || !lienEnvie(w.link) ? <VignetteEnvie key={w.photo ?? "vide"} photo={w.photo}/> : <VignetteDuLien url={lienEnvie(w.link)!} envie={w} reparer={editable ? (patch) => void api.modifierEnvie(fid, w.id, patch).then(reload, () => undefined) : undefined}/>}
            <div className="min-w-0 flex-1">
              <p title={w.title} data-nom="" className="line-clamp-2 wrap-break-word text-sous font-semibold leading-snug">{w.title}</p>
              {w.price && <p className="text-legende font-medium tabular-nums text-brume">{w.price}</p>}
              {favori && <p className={`mt-0.5 w-fit text-note font-semibold text-[#B04B73] ${w.id in coeursPoses ? 'pret-arrive' : ''}`}><Art name="picto-coeur" size={14} className="picto-texte inline-block" /> Coup de cœur</p>}
              {w.link && lienEnvie(w.link) && <a href={lienEnvie(w.link)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 whitespace-nowrap text-note font-semibold text-teinte"><Link size={13}/> Voir le cadeau <ChevronRight size={13}/></a>}
            </div>
            {editable && <button onClick={(e) => void basculerCoeur(w, e.currentTarget)} disabled={busy && !(w.id in coeursPoses)} aria-label={favori ? 'Retirer le coup de cœur' : 'Ajouter un coup de cœur'} aria-pressed={favori} className={`presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#B04B73] transition-colors duration-300 ${favori ? 'bg-[#FBE7EE]' : 'bg-doux'}`}><CoeurEnvie size={21} active={favori}/></button>}
          </div>
          {/* le bas de la carte (Elisa, 18 déc. : « améliore l'UI UX en bas, avec les textes boutons ») : réserver sur toute
              la largeur, puis une barre de trois gestes pareils, collée au bas de la carte, comme les boutons d'une
              alerte d'iOS (avant : deux liens, une pastille à bord, et des lignes qui se décalaient) */}
          {owner.id !== me && <div className="mt-3.5">
            <Reservation reservations={(data?.reservations ?? []).filter((x) => x.wish_id === w.id)} prix={w.price} moi={me} busy={busy}
              ensemble={state.members.some((m) => m.user_id && m.id !== me && m.id !== owner.id)} agir={(geste, bouton) => void reserver(w, geste, bouton)} />
          </div>}
          {editable && <div className="-mx-4 -mb-4 mt-3.5 flex border-t border-trait">
            <GesteEnvie icone={Pencil} label="Modifier" disabled={busy} onClick={() => { tap(); setEditing(w) }} />
            {/* dans le Fil, quand on veut (Elisa, 17 déc.) : la bulle du Fil */}
            <GesteEnvie icone={MessageCircleHeart} label="Partager" aria={`Partager ${w.title} dans le fil`} disabled={busy} onClick={() => { tap(); setAPartager(envieAPartager(w, owner, me)) }} />
            {/* un paquet et une phrase, pas une coche : c'est un geste à faire, pas un état (Elisa, 15 déc.) */}
            <GesteEnvie icone={Gift} label="C’est reçu" aria={perso ? `J’ai reçu ${w.title}` : `${w.title} : c’est reçu`} disabled={busy} onClick={(e) => void basculerRecu(w, e.currentTarget)} />
          </div>}
        </article>
      })}
    </div>
    {/* le secret des réservations, juste sous la liste */}
    {wishes.length > 0 && <div data-glisse="secret">{perso
      ? <SecretReservations seul={seul} ouvrir={() => setComment(true)} />
      : <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-note text-brume"><LockKeyhole size={15} className="shrink-0" aria-hidden="true"/> <span className="min-w-0 wrap-anywhere">{owner.display_name} ne voit pas qui réserve.</span></p>}</div>}
    {recus.length > 0 && <section className="mt-5" aria-label="Déjà reçus">
      <div data-glisse="recus"><TitreDeja titre="Déjà reçus" nombre={recus.length} ouvert={recusOuvert} basculer={() => { tap(); enGlissant(racine.current, () => setRecusOuverts((o) => ({ ...o, [owner.id + occasion]: !recusOuvert }))) }} /></div>
      {recusOuvert && <div className="anim-fondu">
        {/* à quoi ça sert, dit une fois */}
        {perso && <p data-glisse="recus-mot" className="px-1 text-note text-brume">Tes proches le voient, pour ne pas te les offrir deux fois.</p>}
        <div className="mt-2 space-y-2">
          {recus.map((w) => retraitDe(w) ? <Repli key={w.id} glisse={w.id} retire={retraitDe(w)!.cle} ferme={retraitDe(w)!.phase === 'part'}><LigneRetiree nom={w.title} retrait={retraitDe(w)!} className="groupe min-h-[60px] py-2 pl-4 pr-3 shadow-carte" /></Repli> : <article key={w.id} data-glisse={w.id} data-retire={`envie:${w.id}`} className="groupe agenda-entre p-3 shadow-carte">
            <div className="flex items-center gap-3">
              {w.photo || !lienEnvie(w.link) ? <VignetteEnvie key={w.photo ?? 'vide'} photo={w.photo}/> : <VignetteDuLien url={lienEnvie(w.link)} envie={w}/>}
              <p title={w.title} data-nom="" className="line-clamp-2 min-w-0 flex-1 wrap-break-word text-sous font-semibold leading-snug">{w.title}</p>
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-vert-doux px-2.5 py-0.5 text-note font-bold text-vert-fonce"><Check size={13} strokeWidth={3} aria-hidden="true"/>Reçu</span>
            </div>
            {editable && <div className="mt-2.5 flex items-center justify-end gap-1 border-t border-trait pt-1.5 text-note">
              <button type="button" disabled={busy} onClick={(e) => void basculerRecu(w, e.currentTarget)} aria-label={`Remettre ${w.title} dans la liste`} className="presse flex min-h-10 items-center gap-1.5 px-1.5 font-bold text-teinte-fonce">
                <RotateCcw size={14} strokeWidth={2.4} aria-hidden="true"/> Remettre dans la liste
              </button>
              <button type="button" disabled={busy} onClick={() => { tap(); setEditing(w) }} aria-label={`Modifier ${w.title}`} className="presse -mr-1.5 grid size-10 place-items-center rounded-full text-brume"><MoreHorizontal size={18} aria-hidden="true"/></button>
            </div>}
          </article>)}
        </div>
      </div>}
    </section>}
    {/* tout ce que j'ai réservé pour les autres : où l'acheter, pour qui */}
    {perso && jOffre.length > 0 && <section className="mt-5" aria-label="Ce que j’offre">
      <div data-glisse="offre"><TitreDeja titre="Ce que j’offre" nombre={jOffre.length} ouvert={offreOuvert} basculer={() => { tap(); enGlissant(racine.current, () => setOffreOuvert((o) => !o)) }} /></div>
      {offreOuvert && <div data-glisse="offre-liste" className="groupe anim-fondu mt-1 shadow-carte">
        {jOffre.map(({ w, pour, n, aPlusieurs }, i) => <div key={w.id} className={`flex items-center gap-1 pr-2 ${i ? 'border-t border-trait' : ''}`}>
          <button type="button" onClick={() => { tap(); passerContenu(rangee.current, () => { setOwnerId(pour.id); demandee.current = w.occasion; setOccasion(w.occasion); document.querySelector('#nidoo-tab-envies .nidoo-screen-scroll')?.scrollTo({ top: 0 }) }) }} className="presse flex min-h-[60px] min-w-0 flex-1 items-center gap-3 py-2 pl-3.5 text-left" aria-label={`${w.title}, pour ${pour.display_name}, ${labelOccasion(w.occasion)}. Voir sa liste`}>
            <Avatar m={pour} size={36} />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 wrap-break-word text-sous font-semibold leading-snug">{w.title}</span>
              <span className="line-clamp-2 text-note text-brume">Pour {pour.display_name} · {labelOccasion(w.occasion)}{aPlusieurs && n > 1 ? ` · à ${n}${partDeChacun(w.price, n) ? ` · ≈\u00A0${partDeChacun(w.price, n)}\u00A0€ chacun` : ''}` : `${w.price && ` · ${w.price}`}${aPlusieurs ? ' · à plusieurs' : ''}`}</span>
            </span>
          </button>
          {lienEnvie(w.link) && <a href={lienEnvie(w.link)} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir le lien de ${w.title}`} className="presse grid size-11 shrink-0 place-items-center rounded-full text-teinte"><ExternalLink size={18} strokeWidth={2.3} aria-hidden="true"/></a>}
        </div>)}
      </div>}
    </section>}
    {comment && deLaListe[0] && <CommentReserver titre={deLaListe[0].title} seul={seul} proche={proches.find((m) => m.user_id)} onClose={() => setComment(false)}
      vignette={deLaListe[0].photo || !lienEnvie(deLaListe[0].link) ? <VignetteEnvie photo={deLaListe[0].photo}/> : <VignetteDuLien url={lienEnvie(deLaListe[0].link)} envie={deLaListe[0]}/>} />}
    {choixOuvert && <Sheet title="Quelle liste ?" onClose={() => setChoixOuvert(false)}>
      <div className="pt-1">
        {/* créer une liste passe par la dernière ligne (le bouton du bas faisait doublon) ; sur la liste d'un proche
            qu'on ne gère pas, il n'y a rien à créer */}
        <ChoixOccasion valeur={occasion} autres={customs} choisir={choisirListe} masquees={masquees} disabled={busy}
          modifier={editable ? (cle) => { setChoixOuvert(false); setListeEnModif(cle) } : undefined}
          reafficher={editable ? (cle) => void reafficherListe(cle) : undefined}
          compte={(cle) => (data?.wishes ?? []).filter((w) => w.owner_id === owner.id && w.occasion === cle && !w.received).length}
          nouvelle={editable ? { ouvrir: () => { setCustomTitle(''); setCustomIcone('a'); setChoixOuvert(false); setCustom(true) } } : undefined} />
      </div>
    </Sheet>}
    {listeEnModif && <ModifierListeSheet key={listeEnModif} cle={listeEnModif} n={sesEnvies(listeEnModif).length} busy={busy} onClose={() => setListeEnModif(null)}
      onEnregistrer={(nom, icone) => void enregistrerListe(listeEnModif, nom, icone)} onSupprimer={() => void supprimerListe(listeEnModif)}
      onVider={() => void viderListe(listeEnModif)} onMasquer={() => void masquerListe(listeEnModif)} />}
    {custom && <Sheet title="Nouvelle wishlist" onClose={() => setCustom(false)}
      footer={<ValiderEnvie form={occasionId} disabled={!customTitle.trim()}>Créer la wishlist</ValiderEnvie>}>
      <form id={occasionId} data-ok className="-mb-5 space-y-3 pt-1" onSubmit={(e) => {
        e.preventDefault()
        if (!customTitle.trim()) return
        const id = occasionPersonnalisee(customTitle, customIcone)
        setExtra((v) => [...v.filter((l) => l.owner_id !== owner.id || l.cle !== id), { owner_id: owner.id, cle: id, masquee: false }])
        // gardée tout de suite, même vide : elle est encore là au prochain lancement, et chez les autres
        void api.ecrireListeEnvie(fid, owner.id, id, { masquee: false }).then(reload, () => undefined)
        setOccasion(id)
        setCustom(false)
        if (editable) setAdding(true)
      }}>
        <ImageListe key={customIcone} cle={occasionPersonnalisee('x', customIcone)} className="anim-pop mx-auto size-20 [@media(max-height:520px)]:hidden" />
        <label className="block text-sous font-bold">Nom de la wishlist
          <input enterKeyHint="done" className="champ mt-1.5" placeholder="Ex. Crémaillère" value={customTitle} maxLength={38} onChange={(e) => setCustomTitle(e.target.value)} required />
        </label>
        <div>
          <p className="mb-1.5 text-sous font-bold">Son image</p>
          <ChoixIconeListe valeur={customIcone} choisir={setCustomIcone} />
        </div>
      </form>
    </Sheet>}
    {aPartager && <PartagerEnvieSheet envie={aPartager} onClose={() => setAPartager(null)} />}
    {(editing || adding) && <EnvieSheet initial={editing} brouillon={editing ? undefined : colle} ownerId={owner.id} occasion={occasion} autresOccasions={toutesListes} listes={data?.listes} wishes={data?.wishes ?? []} busy={busy} onClose={() => { setEditing(null); setAdding(false) }} onRemove={editing ? () => retirer(editing) : undefined} onSave={async (wish, partager, mot) => {
      let addedId = ''
      // passé dans une autre liste, ou à quelqu'un d'autre : on l'y suit, et il pétille là où il est arrivé (sans bandeau)
      const deplace = !!editing && (wish.owner_id !== editing.owner_id || wish.occasion !== editing.occasion)
      let arrive = ''
      const ok = await change(async () => {
        if (editing) {
          arrive = await enregistrerEnvie(api, fid, editing, wish)
          if (deplace) await garderListe(api, fid, wish)
        } else {
          addedId = await api.ajouterEnvie(fid, wish)
          await garderListe(api, fid, wish)
        }
      }, editing && !deplace ? 'Modifié' : undefined, null, () => {
        if (deplace) {
          setOwnerId(wish.owner_id)
          if (editing?.received) setRecusOuverts((o) => ({ ...o, [wish.owner_id + wish.occasion]: true }))
        }
        setOccasion(wish.occasion); setAdding(false); setEditing(null)
      })
      if (ok && deplace) window.setTimeout(() => {
        const carte = racine.current?.querySelector(`[data-glisse="${arrive}"]`)
        carte?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        petille(carte)
      }, 320)
      if (ok) {
        if (addedId) {
          // ajoutée pour un enfant depuis sa propre liste : on passe sur la liste de l'enfant, où elle vient d'arriver
          const pourQui = state.members.find((m) => m.id === wish.owner_id) ?? owner
          if (pourQui.id !== owner.id) setOwnerId(pourQui.id)
          // (la feuille est déjà fermée : la publication part derrière)
          if (partager) void publierEnvie(api, fid, me, { ...envieAPartager(wish, pourQui, me), mot }).then(() => toast('Envie ajoutée à la wishlist et partagée dans le fil'), () => toast('Envie enregistrée. Le partage dans le fil a échoué.', 'err'))
          else toast(pourQui.id === me ? 'Envie ajoutée' : 'Envie ajoutée pour ' + pourQui.display_name)
        }
      }
    }}/>}
  </div>
}

function CoeurEnvie({ active, size }: { active: boolean; size: number }) {
  const avant = useRef(active)
  const coeur = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (active && !avant.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // il se serre, bondit, puis se pose (Elisa, 14 déc. : le battement d'avant ne se voyait pas)
      coeur.current?.animate?.([{transform:'scale(1)'},{transform:'scale(.7)', offset:.18},{transform:'scale(1.42)', offset:.55},{transform:'scale(.94)', offset:.8},{transform:'scale(1)'}], {duration:520,easing:'ease-out'})
    } else if (!active && avant.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      coeur.current?.animate?.([{transform:'scale(1)'},{transform:'scale(.8)', offset:.45},{transform:'scale(1)'}], {duration:220,easing:'ease-in-out'})
    }
    avant.current = active
  }, [active])
  return <Heart ref={coeur} size={size} fill={active?'currentColor':'none'}/>
}

function VignetteEnvie({ photo }: { photo: string | null }) {
  const source = photo && /^data:image\/jpeg;base64,/.test(photo) ? photo : null
  const [etat, setEtat] = useState<'charge'|'pret'|'echec'>('charge')
  useEffect(() => setEtat('charge'), [source])
  return <div className="relative flex h-[66px] w-[66px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-doux">
    {!source || etat === 'echec' ? <Gift size={24} strokeWidth={1.8} className="text-brume" aria-hidden="true"/> : <>
      {etat === 'charge' && <span className="absolute inset-0 animate-pulse bg-teinte-doux motion-reduce:animate-none" aria-hidden="true"/>}
      <img src={source} alt="" className={`absolute inset-0 h-full w-full object-contain p-1 transition-opacity duration-200 motion-reduce:transition-none ${etat==='pret'?'opacity-100':'opacity-0'}`} ref={(el)=>{if(el?.complete&&el.naturalWidth)setEtat('pret')}} onLoad={()=>setEtat('pret')} onError={()=>setEtat('echec')}/>
    </>}
  </div>
}

/** Un cadeau sans photo mais avec un lien : l'image de la page (Elisa, 9 déc. : « pareil, on n'a pas d'aperçu »). */
function VignetteDuLien({ url, envie, reparer }: { url: string; envie: Envie; reparer?: (patch: Partial<Pick<Envie, 'title' | 'photo'>>) => void }) {
  const ici = useRef<HTMLDivElement>(null)
  const apercu = useApercu(url, true, ici)
  // un cadeau ajouté sans aperçu (« Vidéo ou lien TikTok », pas de photo) : sa propriétaire le complète une fois, pour
  // toute la famille
  const repare = useRef(false)
  useEffect(() => {
    if (!apercu || !reparer || repare.current) return
    const patch: Partial<Pick<Envie, 'title' | 'photo'>> = {}
    if (apercu.titre && envie.title === liensMedia(url)[0]?.sousTitre) patch.title = titreCourt(apercu.titre).slice(0, 100)
    const photo = photoDApercu(apercu.image)
    if (!envie.photo && photo) patch.photo = photo
    if (Object.keys(patch).length) (repare.current = true, reparer(patch))
  }, [apercu]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ici} className="shrink-0"><VignetteEnvie key={apercu?.image ?? 'vide'} photo={apercu?.image ?? null}/></div>
}

/** Un cadeau, tel qu'il se raconte dans le Fil : pour qui (si ce n'est pas pour soi), quelle liste, quel prix. */
const envieAPartager = (w: Pick<Envie, 'title' | 'price' | 'link' | 'photo' | 'occasion'>, pour: Member, moi: string): EnvieAPartager => ({
  genre: 'cadeau', titre: w.title, lien: lienEnvie(w.link), photo: w.photo,
  detail: [pour.id !== moi && `Pour ${pour.display_name}`, labelOccasion(w.occasion), w.price].filter(Boolean).join(' · '),
})

/** Le site d'un lien, lisible : « ikea.com ». */
const hoteDe = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }
/** Un titre de page sans le nom du site au bout (« KALLAX Étagère, blanc - IKEA » → « KALLAX Étagère, blanc »). */
const sansSite = (t: string) => t.replace(/\s+[-–—|·:]\s+[^-–—|·:]{2,30}$/, '').trim() || t

/** Ce qu'on sait déjà d'un cadeau (lu depuis un lien, une capture, un texte), pour préremplir la feuille. */
export type BrouillonCadeau = { link?: string; title?: string; price?: string; photo?: string | null }

/** Un cadeau reconnu depuis le fil, les restos ou les sorties reprend le même formulaire. */
export function AjouterCadeauSheet({ brouillon, onClose, onAjoute }: { brouillon?: BrouillonCadeau; onClose: () => void; onAjoute: (titre: string, occasion: string) => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const [data, setData] = useState<Envies | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { void api.envies(fid).then(setData).catch(() => undefined) }, [api, fid])
  const autres = autresListes([...(data?.wishes ?? []), ...(data?.listes ?? []).filter((l) => !l.masquee).map((l) => ({ occasion: l.cle }))])
  return <AuDessus>
    <EnvieSheet initial={null} brouillon={brouillon} ownerId={state.me.id} occasion={occasionDuMoment()} autresOccasions={autres} listes={data?.listes} wishes={data?.wishes ?? []} busy={busy} onClose={onClose} onSave={async (wish, partager, mot) => {
      if (busy) return
      setBusy(true)
      try {
        await api.ajouterEnvie(fid, wish)
        await garderListe(api, fid, wish)
        success()
        // pas de bandeau : des étoiles là où on a touché « Ajouter » (Elisa, 12 déc.)
        const pourQui = wish.owner_id === state.me.id ? null : state.members.find((m) => m.id === wish.owner_id)
        const partagee = partager && await publierEnvie(api, fid, state.me.id, { ...envieAPartager(wish, pourQui ?? state.me, state.me.id), mot }).then(() => true, () => (toast('Envie enregistrée. Le partage dans le fil a échoué.', 'err'), false))
        if (partagee) toast('Envie ajoutée à la wishlist et partagée dans le fil')
        else if (!partager) toast(pourQui ? `Ajouté pour ${pourQui.display_name} · ${labelOccasion(wish.occasion)}` : 'Ajouté à ta wishlist ' + labelOccasion(wish.occasion))
        onAjoute(wish.title, wish.occasion)
      } catch (e) {
        toast(errorText(e), 'err')
        setBusy(false)
      }
    }} />
  </AuDessus>
}

/** Une envie ajoutée dans une liste qu'on a créée : la liste est gardée pour elle-même, et ne disparaît plus quand on en
 *  retire la dernière envie. Sans réponse de la base, l'envie est quand même ajoutée. */
async function garderListe(api: { ecrireListeEnvie: (fid: string, owner: string, cle: string, etat: { masquee: boolean } | null) => Promise<void> }, fid: string, wish: NouvelleEnvie) {
  if (wish.occasion.startsWith('autre:')) await api.ecrireListeEnvie(fid, wish.owner_id, wish.occasion, { masquee: false }).catch(() => undefined)
}

function EnvieSheet({ initial, brouillon, ownerId, occasion, autresOccasions, listes, wishes, busy, onClose, onRemove, onSave }: { initial: Envie | null; brouillon?: BrouillonCadeau; ownerId: string; occasion: string; autresOccasions: string[]; listes?: ListeEnvie[]; wishes: Envie[]; busy: boolean; onClose: () => void; onRemove?: () => void; /** `partager` : et dans le fil, avec ce message */ onSave: (wish: NouvelleEnvie, partager: boolean, mot: string) => void }) {
  // « Pour qui ? » (Elisa, 14 déc. : « mettre l'icône de la personne… un enfant sans téléphone, pouvoir le choisir ») :
  // soi, ou un proche sans téléphone de la maison (la même règle que pour remplir sa liste). Une envie déjà créée aussi
  // change de personne et de liste (Elisa, 16 déc. : « on peut pas modifier Pour ni Noël »).
  const { state } = useHome()
  const moi = state.me.id
  const personnes = [state.me, ...state.members.filter((m) => m.id !== moi && !m.user_id)]
  const [pour, setPour] = useState(() => initial?.owner_id ?? (personnes.some((m) => m.id === ownerId) ? ownerId : moi))
  const destinataire = state.members.find((m) => m.id === pour) ?? state.me
  // ceux qui ont l'appli remplissent leur propre liste : on le dit sous les personnes, plutôt que de ne rien ouvrir
  const avecCompte = state.members.filter((m) => m.id !== moi && m.user_id)
  // « + Un enfant », sans quitter la fiche : à peine ajouté, c'est pour lui
  const [petit, setPetit] = useState(false)
  const connus = useRef<string[] | null>(null)
  useEffect(() => {
    const arrive = connus.current && state.members.find((m) => !m.user_id && !connus.current!.includes(m.id))
    if (!arrive) return
    connus.current = null
    setPour(arrive.id)
    setOuvert('')
  }, [state.members])
  const [title, setTitle] = useState(initial?.title ?? brouillon?.title?.slice(0, 100) ?? '')
  const [price, setPrice] = useState(initial?.price ?? (brouillon?.price ? formaterPrixEnvie(brouillon.price) ?? brouillon.price : ''))
  const [link, setLink] = useState(initial?.link ?? brouillon?.link ?? '')
  const [destination, setDestination] = useState(initial?.occasion ?? occasion)
  // Noël ou Anniversaire masquée par cette personne : plus proposée ; si c'était la liste d'office, on en prend une visible
  const masquees = listesMasquees({ listes }, pour)
  const destinationTouchee = useRef(false)
  useEffect(() => {
    if ((!initial || pour !== initial.owner_id) && !destinationTouchee.current && masquees.includes(destination)) setDestination(listeVisible(masquees, autresOccasions))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masquees.join('|'), destination])
  // « + Nouvelle liste » : son nom se tape sous les cases, et la liste existe dès que l'envie y est ajoutée
  // la ligne « Pour · liste » : ce qu'un toucher a ouvert pour changer (rien, les personnes, ou les listes)
  const [ouvert, setOuvert] = useState<'' | 'pour' | 'liste'>('')
  const [creation, setCreation] = useState(false)
  const [nomListe, setNomListe] = useState('')
  const [creees, setCreees] = useState<string[]>([])
  const creerListe = () => {
    const nom = nomListe.trim()
    if (!nom) return ''
    // un nom déjà pris (« Noël », une liste existante) : on prend cette liste-là
    const egal = (a: string) => a.trim().toLocaleLowerCase('fr') === nom.toLocaleLowerCase('fr')
    const cle = OCCASIONS_PROPOSEES.find((o) => egal(o.label))?.key ?? [...autresOccasions, ...creees].find((o) => egal(labelOccasion(o))) ?? occasionPersonnalisee(nom)
    if (cle.startsWith('autre:') && ![...autresOccasions, ...creees].includes(cle)) setCreees((l) => [...l, cle])
    destinationTouchee.current = true
    setDestination(cle)
    setCreation(false)
    setOuvert('')
    setNomListe('')
    success()
    return cle
  }
  const [photo, setPhoto] = useState(initial?.photo ?? (brouillon?.photo?.startsWith('data:') ? brouillon.photo : null))
  const [favorite, setFavorite] = useState(initial?.favorite ?? false)
  const [partager, setPartager] = useState(false)
  const [message, setMessage] = useState('')
  const [loadingPhoto, setLoadingPhoto] = useState(false)
  // la photo d'un brouillon (l'image d'une page, une capture) : gardée chez nous, comme une photo choisie
  useEffect(() => {
    const source = brouillon?.photo
    if (!source || source.startsWith('data:')) return
    let encore = true
    setLoadingPhoto(true)
    void photoDuLien(source).then((ph) => { if (encore && ph) setPhoto((x) => x ?? ph) }).finally(() => { if (encore) setLoadingPhoto(false) })
    return () => { encore = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [error, setError] = useState('')
  const [prixTouche, setPrixTouche] = useState(false)
  // un lien collé (Elisa, 9 déc. : « Depuis un lien ») : la page est lue, et la fiche se remplit toute seule — le nom,
  // le prix, la photo ; depuis le 14 déc., ce qu'elle trouve remplace ce qu'on avait écrit (la photo choisie reste)
  const { api } = useHome()
  const [lecture, setLecture] = useState(false)
  const [echec, setEchec] = useState(false)
  const [remplis, setRemplis] = useState<string[]>(() => brouillon?.link && lienEnvie(brouillon.link) ? [brouillon.title && 'le nom', brouillon.price && 'le prix', brouillon.photo && 'la photo'].filter((x): x is string => !!x) : [])
  const ajouterRemplis = (x: string[]) => { if (x.length) setRemplis((r) => [...new Set([...r, ...x])]) }
  // Le prix, cherché sur internet (Elisa, 14 déc. : « on peut chercher sur internet le prix ? ») : un bouton dans le
  // champ, quand il est vide et qu'on connaît le nom du cadeau. Le prix trouvé se pose dans le champ (on peut le
  // corriger), avec le site où il a été vu ; rien de trouvé : on le dit, sans rien inventer.
  const [recherchePrix, setRecherchePrix] = useState(false)
  const [prixDit, setPrixDit] = useState<{ texte: string; ok: boolean } | null>(null)
  const chercherLePrix = async () => {
    const nom = title.trim()
    if (recherchePrix || nom.length < 3) return
    tap()
    setRecherchePrix(true)
    setPrixDit(null)
    setStatutImport('')
    try {
      const r = await api.chercherPrix(nom)
      if (r) {
        // (un prix tapé pendant la recherche reste celui de la personne)
        setPrice((deja) => deja.trim() ? deja : formaterPrixEnvie(r.prix) ?? r.prix)
        setPrixTouche(false)
        ajouterRemplis(['le prix'])
        success()
        setPrixDit({ texte: r.marchand ? `Prix trouvé chez ${r.marchand}. Pense à le vérifier.` : 'Prix trouvé en ligne. Pense à le vérifier.', ok: true })
      } else setPrixDit({ texte: 'Aucun prix fiable trouvé. Tu peux saisir le prix toi-même.', ok: false })
    } catch (e) {
      const raison = e instanceof Error ? e.message : ''
      setPrixDit({ texte: raison === 'limite' ? 'Trop de recherches pour l’instant. Réessaie dans un moment.' : 'La recherche n’a pas abouti. Réessaie plus tard.', ok: false })
    } finally {
      setRecherchePrix(false)
    }
  }
  // « Il a trouvé » (Elisa, 14 déc. : « micro-interaction quand on ajoute le lien et qu'il trouve ») : pendant la
  // lecture, un reflet passe sur ce qui va se remplir ; à la fin, la coche se pose d'un petit rebond, des étoiles
  // partent de la photo trouvée (ou de la coche) et le téléphone répond. Une fois par lien lu.
  const [trouve, setTrouve] = useState(0)
  const coeurBascule = useRef<HTMLSpanElement>(null)
  const vignette = useRef<HTMLButtonElement>(null)
  const ligneLue = useRef<HTMLParagraphElement>(null)
  const lisait = useRef(false)
  const feter = (vibre: boolean) => {
    setTrouve((n) => n + 1)
    if (vibre) success()
    return window.setTimeout(() => petille(actuel.current.photo ? vignette.current : ligneLue.current?.firstElementChild), 160)
  }
  useEffect(() => {
    if (lecture) { lisait.current = true; return }
    if (!lisait.current) return
    lisait.current = false
    if (!remplis.length) return
    const t = feter(true)
    return () => window.clearTimeout(t)
  }, [lecture]) // eslint-disable-line react-hooks/exhaustive-deps
  // une fiche qui s'ouvre déjà remplie (le lien a été lu juste avant) : les étoiles l'accueillent, une fois posée
  useEffect(() => {
    if (initial || !remplis.length) return
    let fete = 0
    const t = window.setTimeout(() => { fete = feter(false) }, 420)
    return () => { window.clearTimeout(t); window.clearTimeout(fete) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // ce que l'aperçu a mis : la lecture complète (plus lente) peut le remplacer par mieux
  const carteLien = useRef<HTMLDivElement>(null)
  const [photoBroken, setPhotoBroken] = useState(false)
  const [urlPhotoOuverte, setUrlPhotoOuverte] = useState(false)
  const [urlPhoto, setUrlPhoto] = useState('')
  const auto = useRef<{ title?: string; price?: string; photo?: string }>({})
  // ce qu'on avait écrit à la main et que la lecture du lien a remplacé (pour le rendre si on retire le lien)
  const tape = useRef<{ title?: string; price?: string }>({})
  const choixPhoto = useRef(0)
  useEffect(() => setPhotoBroken(false), [photo])
  // un brouillon déjà lu (la feuille « Ajouter une envie » a lu le lien) : on ne relit pas le même lien
  const luPour = useRef(initial ? lienEnvie(initial.link) : brouillon?.title ? lienEnvie(brouillon.link ?? '') : '')
  const actuel = useRef({ title, price, photo })
  actuel.current = { title, price, photo }
  const input = useRef<HTMLInputElement>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const [optionsPhoto, setOptionsPhoto] = useState(false)
  const prixInput = useRef<HTMLInputElement>(null)
  const [importation, setImportation] = useState(false)
  const [statutImport, setStatutImport] = useState('')
  // Une pièce jointe à analyser est un choix explicite. Une simple photo du cadeau reste une photo.
  const importer = async (source: File | string) => {
    if (busy || importation || loadingPhoto) return
    setImportation(true)
    setStatutImport('Lecture en cours…')
    const photoAuDepart = choixPhoto.current
    try {
      const fichier = typeof source !== 'string' ? await preparerDocument(source) : null
      const texte = typeof source === 'string' ? source : fichier?.qr ?? ''
      const lien = lienEnvie(lienDans(texte) ?? texte)
      if (lien) {
        setLink(lien)
        setStatutImport('')
        return
      }
      const lu = await api.lireEnvieDocument(fichier?.doc ?? { texte })
      const prix = formaterPrixEnvie(lu.prix ?? '')
      if (typeof source === 'string') setLink('')
      // ce qui a été lu remplace ce qu'on avait écrit, comme pour un lien ; la même petite fête aussi
      const faits: string[] = []
      if (lu.titre) { setTitle(lu.titre.slice(0, 100)); faits.push('le nom') }
      if (prix) { setPrice(prix); setPrixTouche(false); setPrixDit(null); faits.push('le prix') }
      if (fichier?.apercu && !actuel.current.photo && choixPhoto.current === photoAuDepart) { setPhoto(fichier.apercu); faits.push('la photo') }
      ajouterRemplis(faits)
      if (lu.titre || prix) feter(true)
      setStatutImport(lu.titre || prix ? 'Vérifie les informations du cadeau.' : 'Saisis le nom du cadeau.')
    } catch (e) {
      setStatutImport(SOUCIS_DOCUMENT[e instanceof Error ? e.message : ''] ?? 'Impossible de lire ce fichier. Tu peux saisir les informations du cadeau.')
    } finally { setImportation(false) }
  }
  // Le code-barres d'un article scanné en boutique (Elisa, 14 déc.) : son nom, son prix et sa photo se posent dans la
  // fiche, comme pour un lien ; un code inconnu : on le dit, et le nom s'écrit à la main.
  const [rechercheCode, setRechercheCode] = useState(false)
  const importerCode = async (code: string) => {
    if (busy || importation || loadingPhoto) return
    setImportation(true)
    setRechercheCode(true)
    setStatutImport('Recherche de l’article…')
    // le scanner était en bas de la fiche : on remonte vers les champs qui vont se remplir
    titleInput.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const photoAuDepart = choixPhoto.current
    try {
      const a = await api.chercherArticle(code)
      if (!a) { setStatutImport(`Code ${code} non reconnu. Saisis le nom du cadeau.`); return }
      const faits: string[] = []
      // l'article reconnu remplace ce qu'on avait écrit, comme pour un lien
      setTitle(a.nom.slice(0, 100)); faits.push('le nom')
      const prix = a.prix ? formaterPrixEnvie(a.prix) : null
      if (prix) { setPrice(prix); setPrixTouche(false); setPrixDit(null); faits.push('le prix') }
      if (a.image && !actuel.current.photo && choixPhoto.current === photoAuDepart) {
        const ph = await photoDuLien(a.image)
        if (ph && !actuel.current.photo && choixPhoto.current === photoAuDepart) { setPhoto(ph); faits.push('la photo') }
      }
      ajouterRemplis(faits)
      setStatutImport(prix && a.marchand ? `Prix vu chez ${a.marchand} : vérifie les informations.` : 'Vérifie les informations du cadeau.')
      if (faits.length) feter(true)
    } catch (e) {
      const raison = e instanceof Error ? e.message : ''
      setStatutImport(raison === 'limite' ? 'Trop de recherches pour l’instant. Réessaie dans un moment.' : 'Aucun résultat. Saisis le nom du cadeau.')
    } finally { setImportation(false); setRechercheCode(false) }
  }
  const photoFile = async (file?: File) => {
    if (!file) return
    choixPhoto.current++
    setLoadingPhoto(true); setError('')
    try { const data = await blobToDataUrl(await compressImage(file, 480, 0.65)); if (data.length > 220000) throw new Error('Photo trop volumineuse'); setPhoto(data); setOptionsPhoto(false); setUrlPhotoOuverte(false); setUrlPhoto('') }
    catch { setError('Impossible d’ajouter cette photo. Essaie une autre image.') }
    finally { setLoadingPhoto(false) }
  }
  const chargerPhotoUrl = async () => {
    const source = lienEnvie(urlPhoto)
    if (!source) { setError('Vérifie le lien de l’image.'); return }
    choixPhoto.current++
    setLoadingPhoto(true); setError('')
    try {
      const ph = await photoDuLien(source)
      if (!ph) { setError('Impossible de charger cette image. Essaie une photo de ton téléphone.'); return }
      setPhoto(ph); setPhotoBroken(false); setUrlPhoto(''); setUrlPhotoOuverte(false); setOptionsPhoto(false)
    } finally { setLoadingPhoto(false) }
  }
  const url = lienEnvie(link)
  const nouveau = !!url && url !== (initial ? lienEnvie(initial.link) : '')
  // l'aperçu du lien (1 à 3 s) : la carte, puis le nom et la photo s'ils sont vides
  const apercu = useApercu(url ?? '', !!url, carteLien)
  const suggestion = !lecture && !remplis.length && apercu === null ? titreDepuisLienEnvie(link) : ''
  useEffect(() => {
    if (url === luPour.current) return
    // Quand le lien change (notamment de coloris) ou s'en va, ce qu'il avait rempli s'en va avec lui, et ce qu'on
    // avait écrit avant qu'il ne le remplace revient ; une correction faite après la lecture, elle, ne bouge pas.
    const precedents = auto.current
    if (precedents.title && actuel.current.title === precedents.title) setTitle(tape.current.title ?? '')
    if (precedents.price && actuel.current.price === precedents.price) setPrice(tape.current.price ?? '')
    if (precedents.photo && actuel.current.photo === precedents.photo) setPhoto(null)
    auto.current = {}
    tape.current = {}
    setLecture(false); setEchec(false); setRemplis([])
    if (!url) { luPour.current = ''; return }
    let encore = true
    const t = window.setTimeout(async () => {
      luPour.current = url
      const photoAuDepart = choixPhoto.current
      setLecture(true)
      try {
        const l = await api.lireLien(url, 'wishlist')
        if (!encore) return
        const c = l.cadeaux[0]
        const remplis: string[] = []
        if (c) {
          // Ce que le lien trouve remplace ce qu'on avait écrit (Elisa, 14 déc. : « ça écrase ce qu'on a écrit s'il
          // trouve quelque chose ») ; ce qu'il ne trouve pas reste tel quel. On garde de côté ce qu'on remplace.
          const nom = actuel.current.title
          const t = c.nom.trim().slice(0, 100)
          if (t) {
            if (nom.trim() && nom !== titreDepuisLienEnvie(url) && nom !== auto.current.title) tape.current.title = nom
            auto.current.title = t; setTitle(t); remplis.push('le nom')
          }
          const p = c.prix ? formaterPrixEnvie(c.prix) : null
          if (p) {
            const avant = actuel.current.price
            if (avant.trim() && avant !== auto.current.price) tape.current.price = avant
            auto.current.price = p; setPrice(p); setPrixTouche(false); setPrixDit(null); remplis.push('le prix')
          }
          if (!actuel.current.photo && l.image && choixPhoto.current === photoAuDepart) {
            const ph = await photoDuLien(l.image)
            if (!encore) return
            if (ph && !actuel.current.photo && choixPhoto.current === photoAuDepart) { auto.current.photo = ph; setPhoto(ph); remplis.push('la photo') }
          }
        }
        setLecture(false)
        setEchec(!c)
        ajouterRemplis(remplis)
      } catch {
        if (encore) { setLecture(false); setEchec(true) }
      }
    }, 450)
    return () => {
      encore = false
      window.clearTimeout(t)
    }
  }, [url]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!apercu || !url || !nouveau) return
    const fait: string[] = []
    const t = sansSite(apercu.titre).slice(0, 100)
    if (t && (!actuel.current.title.trim() || actuel.current.title === titreDepuisLienEnvie(url))) (setTitle(t), (auto.current.title = t), fait.push('le nom'))
    ajouterRemplis(fait)
  }, [apercu]) // eslint-disable-line react-hooks/exhaustive-deps
  const dire = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(', ')} et ${x[x.length - 1]}` : x[0])
  const duplicate = !!url && wishes.some(w => w.id !== initial?.id && w.owner_id === pour && w.occasion === destination && cleLienEnvie(w.link) === cleLienEnvie(url))
  const formId = useId()
  const occupe = busy || loadingPhoto || importation
  const prixInvalide = prixTouche && price !== initial?.price && formaterPrixEnvie(price) === null
  const photoValide = photo && !photoBroken
  // ── La fiche d'ajout, refaite (Elisa, 14 déc. : « c'est vraiment pas top niveau UI/UX la partie ajout ») ──
  // Avant : six blocs empilés (pour qui, trois grandes cases, autres listes, nom, détails, « remplir automatiquement »),
  // et le plus rapide — coller un lien, scanner — tout en bas. Maintenant, dans l'ordre où on s'en sert :
  //  1. une ligne « Pour · liste », déjà réglée sur la liste d'où l'on vient (un toucher l'ouvre pour changer) ;
  //  2. trois façons de ne rien taper : coller un lien, scanner, une photo ou un PDF ;
  //  3. le nom et sa photo, puis le prix et le coup de cœur, sur deux lignes alignées.
  // Un seul champ de texte : le lien n'a plus le sien (collé dans le nom, il devient la source, affichée en carte).
  const [scan, setScan] = useState(false)
  const fichier = useRef<HTMLInputElement>(null)
  const lecteur = useRef<HTMLDivElement>(null)
  useEffect(() => { if (scan) lecteur.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [scan])
  // ce qu'on tape dans le champ du lien, tant que ce n'est pas encore un lien
  const [lienTape, setLienTape] = useState('')
  const poserLien = (lien: string) => { setLink(lien.slice(0, 2000)); setStatutImport(''); setScan(false) }
  const estUnLien = (t: string) => /^(https?:\/\/|www\.)\S+$/i.test(t.trim()) && !!lienEnvie(t.trim())
  /** Ce qu'on colle : un lien devient la source ; une annonce copiée (un long texte) est lue ; quelques mots font le nom. */
  const recevoir = (texte: string): boolean => {
    const t = texte.trim()
    const lien = lienDans(t) || (estUnLien(t) ? lienEnvie(t) : '')
    if (lien) { poserLien(lien); return true }
    if (!t || initial) return false
    if (t.length > 60 || t.includes('\n')) { void importer(t); return true }
    if (actuel.current.title.trim()) return false
    setTitle(t.slice(0, 100))
    return true
  }
  const collerLien = async () => {
    try {
      const t = await navigator.clipboard?.readText()
      if (t?.trim() && recevoir(t)) return
      setStatutImport('Rien à coller pour l’instant : copie d’abord le lien du cadeau.')
    } catch {
      // le presse-papiers refusé : on colle à la main, dans le champ du nom
      setStatutImport('Colle le lien dans « Nom du cadeau ».')
      titleInput.current?.focus()
    }
  }
  const pastille = 'flex min-h-10 min-w-0 items-center gap-1.5 rounded-full bg-carte py-1 pl-1.5 pr-3 text-note font-bold text-encre shadow-carte'
  const ouvrable = 'presse pr-2 transition-colors duration-200 aria-expanded:bg-teinte-doux aria-expanded:text-teinte-fonce aria-expanded:ring-2 aria-expanded:ring-inset aria-expanded:ring-teinte'
  const nomPour = pour === moi ? 'Moi' : destinataire.display_name
  const sources = !initial && !url && (remplis.length === 0 || !title.trim())
  return <Sheet title={initial ? 'Modifier le cadeau' : 'Nouvelle envie'} onClose={onClose} footer={
    <ValiderEnvie form={formId} disabled={occupe || lecture || !title.trim()}>
      {busy ? 'Enregistrement…' : lecture || importation ? 'Lecture en cours…' : initial ? 'Enregistrer' : 'Ajouter à la wishlist'}
    </ValiderEnvie>
  }>
    <form id={formId} noValidate data-ok className="-mb-5 space-y-3 pt-1" onSubmit={(e) => {
      e.preventDefault()
      if (occupe || lecture) return
      if (!title.trim()) { titleInput.current?.focus(); return }
      // un nom de liste tapé mais pas encore validé : il compte
      const liste = (creation && creerListe()) || destination
      const montant = price === initial?.price ? price : formaterPrixEnvie(price)
      if (montant === null) { setPrixTouche(true); prixInput.current?.focus(); return }
      setError('')
      onSave({ owner_id: pour, occasion: liste, title: title.trim(), price: montant, link: url, photo: photoBroken ? null : photo, favorite }, !initial && partager, message)
    }}>
      {/* 1. Pour qui, dans quelle liste : une ligne, et un toucher pour changer, à l'ajout comme après. */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sous font-bold">Pour</span>
        <button type="button" disabled={busy} aria-expanded={ouvert === 'pour'} aria-label={`Pour ${nomPour}, changer`} onClick={() => { tap(); setOuvert(ouvert === 'pour' ? '' : 'pour') }} className={`${pastille} ${ouvrable}`}>
          <span key={pour} className="anim-pop flex"><Avatar m={destinataire} size={28} /></span>
          <span className="max-w-28 truncate">{nomPour}</span>
          <ChevronDown size={15} strokeWidth={2.6} className={`shrink-0 text-teinte transition-transform duration-200 ${ouvert === 'pour' ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <button type="button" disabled={busy} aria-expanded={ouvert === 'liste'} aria-label={`Liste ${labelOccasion(destination)}, changer`} onClick={() => { tap(); setCreation(false); setOuvert(ouvert === 'liste' ? '' : 'liste') }} className={`${pastille} ${ouvrable}`}>
          <ImageListe key={destination} cle={destination} className="anim-pop size-7 shrink-0" />
          <span className="min-w-0 truncate">{labelOccasion(destination)}</span>
          <ChevronDown size={15} strokeWidth={2.6} className={`shrink-0 text-teinte transition-transform duration-200 ${ouvert === 'liste' ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </div>
      {/* le secret tient : on ne dit pas si quelqu'un l'avait réservé, seulement ce qui se passe dans ce cas */}
      {initial && pour !== initial.owner_id && avecCompte.length > 0 && <p role="status" className="anim-fondu px-1 text-note text-brume">Si ce cadeau était réservé, sa réservation sera annulée.</p>}
      {ouvert === 'pour' && <div className="anim-fondu">
        <div role="radiogroup" aria-label="Pour qui ?" className="no-bar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
          {personnes.map((m) => {
            const choisi = m.id === pour
            return <button key={m.id} type="button" role="radio" aria-checked={choisi} disabled={busy} onClick={() => { select(); setPour(m.id); setOuvert('') }}
              className={`presse flex min-h-11 shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-note font-bold transition-colors duration-200 ${choisi ? 'bg-teinte-doux text-teinte-fonce ring-2 ring-inset ring-teinte' : 'bg-carte text-brume shadow-carte'}`}>
              <Avatar m={m} size={32} />
              <span className="max-w-36 truncate">{m.id === moi ? 'Moi' : m.display_name}</span>
            </button>
          })}
          <button type="button" disabled={busy} onClick={() => { tap(); connus.current = state.members.map((m) => m.id); setPetit(true) }} aria-label="Ajouter un enfant à la maison"
            className="presse flex min-h-11 shrink-0 items-center gap-1.5 rounded-full py-1 pl-3 pr-3.5 text-note font-bold text-teinte-fonce shadow-[inset_0_0_0_1.5px_#CFC4EC]">
            <Plus size={16} strokeWidth={2.6} className="text-teinte" aria-hidden="true" /> Un enfant
          </button>
        </div>
        <p className="mt-1 px-1 text-note text-brume">{avecCompte.length === 0 ? 'Un proche qui a l’appli remplit sa propre liste.'
          : `${nomsEnsemble(avecCompte.map((m) => m.display_name))} ${avecCompte.length > 1 ? 'remplissent leur' : 'remplit sa'} propre liste.`}</p>
      </div>}
      {ouvert === 'liste' && (
        <div className="anim-fondu">
          <ChoixOccasion valeur={destination} choisir={(cle) => { destinationTouchee.current = true; setDestination(cle); setCreation(false); setOuvert('') }} autres={[...autresOccasions, ...creees]} disabled={busy} masquees={masquees}
            compte={(cle) => wishes.filter((w) => w.owner_id === pour && w.occasion === cle && !w.received).length}
            nouvelle={{ active: creation, ouvrir: () => setCreation(true) }} />
          {creation && <div className="anim-fondu mt-2 flex min-h-12 items-center gap-2 rounded-2xl bg-carte pl-3 pr-1.5 shadow-carte ring-2 ring-inset ring-teinte">
            <Gift size={18} className="shrink-0 text-teinte" aria-hidden="true" />
            <input autoFocus aria-label="Nom de la wishlist" value={nomListe} maxLength={40} placeholder="Nom de la wishlist" enterKeyHint="done"
              onChange={(e) => setNomListe(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); creerListe() } }}
              className="min-h-11 min-w-0 flex-1 bg-transparent text-corps text-encre outline-hidden placeholder:text-pale" />
            <button type="button" disabled={!nomListe.trim()} onClick={() => creerListe()} className="presse min-h-9 shrink-0 rounded-xl bg-teinte px-3 text-note font-bold text-white disabled:bg-teinte-doux disabled:text-teinte-fonce">Créer</button>
          </div>}
        </div>
      )}

      {/* 2. Sans rien taper : un lien copié, le code-barres ou le QR code de l'article, une photo ou un PDF */}
      {sources && <div ref={lecteur}>
        {/* le lien d'abord, en haut (Elisa, 14 déc. : « partir en priorité sur le lien, pas le texte ») : un vrai champ où
            le coller, et « Coller » qui lit le presse-papiers ; puis, en plus petit, le scan et la photo ou le PDF */}
        <div className="flex min-h-[52px] items-center gap-2 rounded-2xl bg-carte pl-3.5 pr-1.5 shadow-[inset_0_0_0_1.5px_#CFC4EC] focus-within:shadow-[inset_0_0_0_1.5px_#6840CC]">
          <Link size={18} strokeWidth={2.2} className="shrink-0 text-teinte" aria-hidden="true" />
          <input enterKeyHint="done" type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} disabled={occupe} aria-label="Lien TikTok, Instagram ou d’une boutique" placeholder="Lien TikTok, Insta, site…"
            value={lienTape}
            onChange={(e) => { const v = e.target.value; if (estUnLien(v.trim())) { setLienTape(''); poserLien(lienEnvie(v.trim())) } else setLienTape(v) }}
            // (« Partager » de TikTok ou d'Instagram copie parfois une phrase autour du lien)
            onPaste={(e) => { const v = e.clipboardData.getData('text').trim(); const lien = lienDans(v) || (estUnLien(v) ? lienEnvie(v) : ''); if (lien) { e.preventDefault(); setLienTape(''); poserLien(lien) } }}
            className="min-h-11 min-w-0 flex-1 bg-transparent text-corps text-encre outline-hidden placeholder:text-pale" />
          <button type="button" disabled={occupe} onClick={() => { tap(); void collerLien() }} className="presse flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-teinte px-3.5 text-note font-bold text-white disabled:opacity-50">
            Coller
          </button>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {([
            { cle: 'scan', Icone: scan ? X : ScanBarcode, libelle: scan ? 'Fermer' : 'Scanner', action: () => setScan(!scan) },
            { cle: 'fichier', Icone: Images, libelle: 'Photo ou PDF', action: () => fichier.current?.click() },
          ] as const).map(({ cle, Icone, libelle, action }) => (
            <button key={cle} type="button" disabled={occupe} aria-pressed={cle === 'scan' ? scan : undefined} onClick={() => { tap(); action() }}
              className="presse flex min-h-11 items-center justify-center gap-2 rounded-full bg-carte px-2 text-note font-bold text-encre shadow-carte transition-colors duration-200 aria-pressed:bg-teinte-doux aria-pressed:text-teinte-fonce disabled:opacity-50">
              <Icone size={17} strokeWidth={2.2} className="shrink-0 text-teinte" aria-hidden="true" />
              {libelle}
            </button>
          ))}
        </div>
        <input ref={fichier} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importer(f) }} />
        {scan && !occupe && <div className="anim-fondu mt-3">
          <ScanQr codes consigne="Vise le code-barres de l’article, ou un QR code." onLu={(t, genre) => { setScan(false); void (genre === 'code' ? importerCode(t) : importer(t)) }} />
        </div>}
      </div>}

      {/* 3. Le cadeau : son nom et sa photo, puis son prix et le coup de cœur */}
      <div>
        <div className="flex items-center gap-2">
          <input enterKeyHint="done" id={formId + '-nom'} ref={titleInput} required value={title} readOnly={busy} aria-label="Nom du cadeau"
            onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder={sources ? 'Ou écris le nom du cadeau' : 'Nom du cadeau'}
            onPaste={(e) => {
              // un lien collé ici devient la source (le nom, lui, se remplira tout seul)
              const lien = lienDans(e.clipboardData.getData('text'))
              if (lien) { e.preventDefault(); poserLien(lien) }
            }}
            onBlur={() => { if (estUnLien(title)) { poserLien(lienEnvie(title.trim())); setTitle('') } }}
            className={`champ min-w-0 flex-1 ${(lecture || rechercheCode) && !title.trim() ? 'champ-cherche' : remplis.includes('le nom') ? 'champ-rempli' : ''}`} />
          <button ref={vignette} type="button" aria-label={photoValide ? 'Modifier la photo du cadeau' : 'Ajouter une photo du cadeau'}
            aria-expanded={optionsPhoto} disabled={occupe} onClick={() => setOptionsPhoto((v) => !v)}
            className={`presse relative grid size-12 shrink-0 place-items-center rounded-[14px] bg-carte text-teinte-fonce shadow-carte aria-expanded:bg-teinte-doux aria-expanded:ring-2 aria-expanded:ring-teinte ${(lecture || rechercheCode) && !photoValide && !loadingPhoto ? 'champ-cherche' : ''}`}>
            {loadingPhoto ? <span className="size-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" role="status" aria-label="Préparation de la photo" />
              : photoValide ? <>
                <img src={photo} alt="Aperçu du cadeau" className={`${remplis.includes('la photo') ? 'photo-trouvee' : 'anim-fondu'} size-12 rounded-[14px] object-contain p-1`} onError={() => setPhotoBroken(true)} />
                <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-carte shadow-carte"><Pencil size={12} aria-hidden="true" /></span>
              </> : <ImagePlus size={21} aria-hidden="true" />}
          </button>
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { void photoFile(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        {optionsPhoto && <div className="anim-fondu mt-2 rounded-2xl bg-carte px-3 shadow-carte">
          <div className="flex flex-wrap items-center justify-between gap-x-3 text-note font-semibold text-teinte-fonce">
            <button type="button" disabled={occupe} onClick={() => input.current?.click()} className="presse min-h-11">{photoValide ? 'Changer la photo' : 'Choisir une photo'}</button>
            <button type="button" disabled={occupe} aria-expanded={urlPhotoOuverte} onClick={() => setUrlPhotoOuverte((v) => !v)} className="presse min-h-11">À partir d’un lien</button>
            {photo && <button type="button" aria-label="Retirer la photo" disabled={occupe} className="presse min-h-11 text-[#A53F65]" onClick={() => {
              choixPhoto.current++
              setPhoto(null)
              setOptionsPhoto(false)
              setPhotoBroken(false)
            }}>Retirer</button>}
          </div>
          {urlPhotoOuverte && <div className="flex items-center gap-2 border-t border-trait py-1">
            <input enterKeyHint="go" aria-label="Lien de l’image" value={urlPhoto} onChange={(e) => setUrlPhoto(e.target.value)} inputMode="url" autoCapitalize="none" autoCorrect="off" maxLength={2000}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (!occupe) void chargerPhotoUrl() } }}
              placeholder="Lien de l’image" className="min-h-12 min-w-0 flex-1 bg-transparent text-corps" />
            <button type="button" disabled={occupe || !lienEnvie(urlPhoto)} onClick={() => void chargerPhotoUrl()} className="presse min-h-11 shrink-0 rounded-xl bg-teinte-doux px-3 text-note font-bold text-teinte-fonce disabled:opacity-50">Valider</button>
          </div>}
        </div>}
        {error && <p role="alert" className="mt-1 text-note text-[#A53F65]">{error}</p>}
        {suggestion && suggestion.toLowerCase() !== title.trim().toLowerCase() && <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-teinte-doux px-3 py-2 text-note text-teinte-fonce">
          <span className="min-w-0 wrap-anywhere">{suggestion}</span>
          <button type="button" className="presse shrink-0 rounded-lg bg-carte px-2 py-1.5 font-bold" onClick={() => setTitle(suggestion)}>Utiliser</button>
        </div>}
      </div>

      <div>
        <div className="flex items-stretch gap-2">
          <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-carte pl-3.5 pr-3 text-brume shadow-carte focus-within:text-teinte focus-within:ring-2 focus-within:ring-teinte/40">
            <Tag size={18} className="shrink-0" aria-hidden="true" />
            <input ref={prixInput} aria-label="Prix indicatif" inputMode="decimal" value={price} onChange={(e) => { setPrice(e.target.value); setPrixTouche(false); setPrixDit(null) }}
              onBlur={() => { setPrixTouche(true); const val = formaterPrixEnvie(price); if (val !== null) setPrice(val) }} maxLength={40} placeholder={!price.trim() && title.trim().length >= 3 ? 'Prix' : 'Prix indicatif'}
              aria-invalid={prixInvalide} aria-describedby={prixInvalide ? formId + '-prix' : undefined}
              className={`min-h-12 min-w-0 flex-1 rounded-xl bg-transparent text-corps text-encre tabular-nums outline-hidden placeholder:text-pale ${(lecture || rechercheCode) && !price.trim() ? 'champ-cherche' : remplis.includes('le prix') ? 'champ-rempli champ-rempli-2' : ''}`} />
            {/* le prix manque et on connaît le nom : on peut le chercher sur internet */}
            {!price.trim() && title.trim().length >= 3 && (
              <button type="button" disabled={recherchePrix} onClick={(e) => (e.preventDefault(), void chercherLePrix())} aria-label="Chercher le prix sur internet" className="presse flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-teinte-doux pl-2.5 pr-3 text-note font-bold text-teinte-fonce disabled:opacity-70 max-[359px]:px-2.5">
                {recherchePrix
                  ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-teinte/30 border-t-teinte motion-reduce:animate-none" aria-hidden="true" /><span className="max-[359px]:hidden">Recherche…</span></>
                  : <><Search size={14} strokeWidth={2.8} aria-hidden="true" /><span className="max-[359px]:hidden">Chercher</span></>}
              </button>
            )}
            {!price.includes('€') && <span className="text-corps font-semibold" aria-hidden="true">€</span>}
          </label>
          {/* le coup de cœur : un cœur à toucher, aligné sous la photo (le même que sur les cartes de la liste) */}
          <button type="button" role="switch" aria-checked={favorite} aria-label="Coup de cœur" disabled={busy}
            onClick={() => { tap(); const v = !favorite; setFavorite(v); if (v) coupDeCoeur(coeurBascule.current) }}
            className={`presse grid size-12 shrink-0 place-items-center rounded-[14px] shadow-carte transition-colors duration-200 ${favorite ? 'bg-[#FBE7EE] text-[#B04B73]' : 'bg-carte text-brume'}`}>
            <span ref={coeurBascule} className="flex"><CoeurEnvie size={21} active={favorite} /></span>
          </button>
        </div>
        {favorite && <p className="pret-arrive mt-1.5 ml-auto w-fit text-note font-semibold text-[#B04B73]"><Art name="picto-coeur" size={14} className="picto-texte inline-block" /> Coup de cœur</p>}
        {prixDit && <p role="status" className={`mt-1.5 px-1 text-note ${prixDit.ok ? 'text-[#1E7A4C]' : 'text-brume'}`}>{prixDit.texte}</p>}
        {prixInvalide && <p role="alert" id={formId + '-prix'} className="mt-1.5 px-1 text-note text-[#A53F65]">Indique un prix comme 35,90 € ou laisse ce champ vide.</p>}
      </div>

      {/* la source : le lien qu'on a donné, en carte (on l'ouvre, on le retire) ; puis ce que la lecture a trouvé */}
      {(url || statutImport || lecture || remplis.length > 0 || echec || duplicate || (initial && !url)) && <div>
        {url && apercu !== null && <div ref={carteLien} key={url} className="anim-fondu flex items-center rounded-2xl bg-carte pl-3 shadow-carte">
            <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir ${apercu?.titre || hoteDe(url)}`} className="presse flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                {apercu === undefined ? <span className="block space-y-2" aria-hidden="true"><span className="block h-3.5 w-4/5 animate-pulse rounded-full bg-teinte-doux motion-reduce:animate-none"/><span className="block h-3 w-1/3 animate-pulse rounded-full bg-teinte-doux motion-reduce:animate-none"/></span>
                  : <><span className="anim-fondu line-clamp-2 text-sous font-semibold leading-snug text-encre wrap-anywhere">{sansSite(apercu.titre) || hoteDe(url)}</span>
                    <span className="block truncate text-legende font-medium text-brume">{hoteDe(url)}</span></>}
              </span>
              <ExternalLink size={16} className="shrink-0 text-teinte" aria-hidden="true" />
            </a>
          <button type="button" disabled={busy || importation} aria-label="Retirer le lien" className="presse grid size-11 shrink-0 place-items-center text-brume" onClick={() => poserLien('')}><X size={17} /></button>
        </div>}
        {url && apercu === null && <div className="flex items-center gap-1 rounded-2xl bg-carte pl-3 shadow-carte">
          <a href={url} target="_blank" rel="noopener noreferrer" className="presse flex min-h-12 min-w-0 flex-1 items-center gap-2 text-note font-semibold text-teinte-fonce"><Link size={16} className="shrink-0" aria-hidden="true" /><span className="truncate">{hoteDe(url)}</span><ExternalLink size={14} className="shrink-0" aria-hidden="true" /></a>
          <button type="button" disabled={busy || importation} aria-label="Retirer le lien" className="presse grid size-11 shrink-0 place-items-center text-brume" onClick={() => poserLien('')}><X size={17} /></button>
        </div>}
        {initial && !url && <button type="button" disabled={occupe} onClick={() => { tap(); void collerLien() }} className="presse flex min-h-11 items-center gap-1.5 px-1 text-note font-bold text-teinte-fonce"><Link size={16} aria-hidden="true" /> Coller le lien du cadeau</button>}
        {statutImport && <p role="status" className="mt-1 px-1 text-note text-brume">{statutImport}</p>}
        {(lecture || remplis.length > 0) && <p ref={ligneLue} key={trouve} role="status" className={`mt-1 flex min-h-8 items-center gap-1.5 px-1 text-note font-semibold ${trouve ? '' : 'anim-fondu'} ${remplis.length ? 'text-vert-fonce' : 'text-brume'}`}>
          {remplis.length ? <><span className={`grid size-[18px] shrink-0 place-items-center rounded-full bg-vert-doux ${trouve ? 'coche-trouvee' : ''}`}><Check size={12} strokeWidth={3.4} aria-hidden="true"/></span><span className={trouve ? 'pret-arrive' : ''}>Champs remplis · {dire(['le nom', 'le prix', 'la photo'].filter((x) => remplis.includes(x)).map((x) => x.replace(/^(le|la) /, '')))}</span></> : 'Lecture du lien…'}
          {lecture && <span className="ml-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent opacity-70 motion-safe:animate-spin" aria-hidden="true"/>}
        </p>}
        {echec && <p role="status" className="mt-1 px-1 text-note text-brume">Impossible de récupérer les informations de ce lien. Tu peux décrire le cadeau toi-même.</p>}
        {duplicate && <p role="status" className="mt-1 rounded-xl bg-peche-doux px-3 py-2 text-note text-peche-fonce">Ce lien figure déjà dans cette liste.</p>}
      </div>}
      {/* la même bascule que pour un resto ou une sortie (Elisa, 17 déc.) ; après coup, c'est « Partager » sur la carte */}
      {!initial && <div className="rounded-2xl bg-carte px-3.5 shadow-carte [&>button]:border-t-0">
        <PartagerFil active={partager} onChange={setPartager} message={message} onMessage={setMessage} disabled={busy} />
      </div>}
      {onRemove && <RetirerEnvie disabled={occupe} onClick={onRemove} />}
    </form>
    {petit && <PetitSheet depart={nouveauPetit()} onClose={() => setPetit(false)} />}
  </Sheet>
}

/** Un geste du bas d'une carte de cadeau : une icône et son mot, en violet, sur un tiers de la largeur. */
function GesteEnvie({ icone: Icone, label, aria, disabled, onClick }: { icone: LucideIcon; label: string; aria?: string; disabled?: boolean; onClick: (e: React.MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} aria-label={aria} className="presse-ligne flex min-h-[46px] min-w-0 flex-1 items-center justify-center gap-1.5 px-1.5 text-note font-semibold text-teinte-fonce [&+&]:border-l [&+&]:border-trait">
      {/* sur un petit écran, les mots seuls : « C’est reçu » tient en entier */}
      <Icone size={16} strokeWidth={2.3} className="shrink-0 max-[359px]:hidden" aria-hidden="true" />
      <span className="min-w-0 truncate">{label}</span>
    </button>
  )
}
