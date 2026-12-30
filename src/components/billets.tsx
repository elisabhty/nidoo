// Pièces jointes de l'agenda. Le nom interne « billet » reste compatible avec les fichiers
// déjà enregistrés, les règles de partage et les raccourcis des iPhone.
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { surEcran } from './surEcran'
import { ChevronRight, FileText, Plus, Paperclip, Trash2, X } from 'lucide-react'
import { lirePieces, piecesConnues, type Pieces } from '../lib/ficheEvenement'
import { nomPiece } from '../lib/piecesAgenda'
import { confirmer, Volet } from './ui'
import { useHome } from '../lib/store'
import { compressImage, errorText } from '../lib/util'
import type { Billet, BilletALier } from '../lib/types'
import { choc, success, tap } from '../lib/haptic'
import { apresFeuille } from '../lib/mouvement'

/** Un fichier choisi devient un billet à envoyer : une photo réduite à 2000 px (le QR code reste net), un PDF tel quel. */
export async function billetDuFichier(f: File): Promise<BilletALier> {
  const nom = (f.name || '').replace(/\.[a-z0-9]+$/i, '').slice(0, 120)
  if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
    if (f.size > 8_000_000) throw new Error('Ce PDF est trop lourd (8 Mo au plus).')
    return { blob: f, type: 'application/pdf', nom, apercu: null }
  }
  const blob = await compressImage(f, 2000, 0.88)
  return { blob, type: 'image/jpeg', nom, apercu: URL.createObjectURL(blob) }
}

/** Une image en grand sur fond blanc, y compris les captures de QR codes. */
function VoirBillet({ billet, onClose, onRetirer }: { billet: Billet; onClose: () => void; onRetirer?: () => void }) {
  // une image que l'iPhone ne sait pas lire (ou un lien expiré) : on le dit, plutôt qu'un écran blanc
  const [illisible, setIllisible] = useState(false)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  // dans le cadre de l'appli, sous la fenêtre « Retirer cette pièce jointe ? » (z-60) : posée sur la page à z-80, elle
  // la cachait, et la corbeille semblait ne rien faire (Elisa, 20 déc.)
  return surEcran(
    <div data-sortie="fondu" role="dialog" aria-modal="true" aria-label={nomPiece(billet)} className="anim-fondu absolute inset-0 z-[55] flex flex-col bg-white" style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }}>
      <div className="flex items-center justify-between px-4 py-2">
        <button type="button" onClick={() => (tap(), onClose())} className="presse flex h-11 w-11 items-center justify-center rounded-full bg-doux" aria-label="Fermer"><X size={22} /></button>
        <p className="min-w-0 flex-1 truncate px-3 text-center text-sous font-semibold text-brume">{nomPiece(billet)}</p>
        {onRetirer ? (
          <button type="button" onClick={() => (tap(), onRetirer())} className="presse flex h-11 w-11 items-center justify-center rounded-full bg-doux text-rouge" aria-label="Retirer cette pièce jointe"><Trash2 size={20} /></button>
        ) : <span className="w-11" />}
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-3">
        {billet.url && !illisible ? <img src={billet.url} alt={nomPiece(billet)} onError={() => setIllisible(true)} className="max-h-full max-w-full object-contain" /> : <p className="px-6 text-center text-brume">Impossible d’afficher cette pièce jointe.</p>}
      </div>
    </div>,
  )
}

const EVT_BILLETS = 'nidoo-billets'
const signalerBillets = () => window.dispatchEvent(new Event(EVT_BILLETS))

// Ce qu'on sait déjà, pour que la fiche d'un événement s'ouvre à sa vraie taille (Elisa, 18 déc. : « quand on ouvre
// cette page ça saute » : le billet arrivait après coup et poussait tout le reste) : les billets d'un événement déjà
// ouvert (le temps que leurs adresses signées restent bonnes), et combien en a chaque événement (lib/ficheEvenement.ts, lu à l'ouverture de l'appli et par l'agenda).
const billetsVus = new Map<string, { l: Billet[]; le: number }>()
const FRAIS_MS = 40 * 60_000

/** Un seul résumé pour les cartes et pour la grille de la fiche. */
export function useBilletsMaison(actif: boolean) {
  const { state, api } = useHome()
  const fid = state.family.id
  const moi = state.me.id
  const [resume, setResume] = useState<Pieces | null>(piecesConnues)
  useEffect(() => {
    if (!actif) return
    let vivant = true
    let demande = 0
    const lire = async () => {
      const n = ++demande
      const lues = await lirePieces(api, fid, moi)
      if (vivant && n === demande && lues) setResume(lues)
    }
    const retour = () => { if (!document.hidden) lire() }
    lire()
    window.addEventListener(EVT_BILLETS, lire)
    document.addEventListener('visibilitychange', retour)
    return () => { vivant = false; window.removeEventListener(EVT_BILLETS, lire); document.removeEventListener('visibilitychange', retour) }
  }, [api, fid, moi, actif])
  return resume?.moi === moi ? resume.pieces : undefined
}

/** Une image seule s'ouvre en grand. Pour les autres formats, on retrouve la grille dans la fiche. */
export function BilletDirect({ eventId, onClose, onFiche }: { eventId: string; onClose: () => void; onFiche: () => void }) {
  const { state, api } = useHome()
  const [billet, setBillet] = useState<Billet | null>(null)
  const fiche = useRef(onFiche)
  fiche.current = onFiche
  useEffect(() => {
    let vivant = true
    api.billets(state.family.id, eventId).then(
      (l) => {
        if (!vivant) return
        if (l.length === 1 && l[0].type.startsWith('image/') && l[0].url) setBillet(l[0])
        else fiche.current()
      },
      () => vivant && fiche.current(),
    )
    return () => { vivant = false }
  }, [api, state.family.id, eventId])
  return billet ? <VoirBillet billet={billet} onClose={onClose} /> : null
}

/** Les pièces jointes de la fiche événement. */
export function BilletsEvenement({ eventId, createur }: { eventId: string; createur: string | null }) {
  const { state, api, toast } = useHome()
  const cle = `${state.me.id}:${eventId}`
  const [liste, setListe] = useState<Billet[] | null>(() => {
    const vu = billetsVus.get(cle)
    return vu && Date.now() - vu.le < FRAIS_MS ? vu.l : null
  })
  // (sans réseau : « rien » ne se garde pas, on ne sait pas s'il y en a)
  const [panne, setPanne] = useState(false)
  useEffect(() => {
    if (liste && !(panne && !liste.length)) billetsVus.set(cle, { l: liste, le: Date.now() })
  }, [cle, liste, panne])
  const connues = piecesConnues()
  // pas encore lus : combien on en attend (0 si on ne sait pas : la ligne « Ajouter un billet », le cas le plus courant)
  const attendus = liste ? liste.length : (connues?.moi === state.me.id && connues.pieces.get(eventId)?.nombre) || 0
  const [vu, setVu] = useState<Billet | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [ouvert, setOuvert] = useState(true)
  // ceux qu'on vient d'ajouter : ils arrivent d'un petit rebond (Elisa, 19 déc. : « pas de micro-interaction »)
  const [arrives, setArrives] = useState<string[]>([])
  // les images qui ne se chargent pas : leur vignette montre l'icône et le nom, au lieu d'une case vide qu'on ne
  // reconnaît pas (Elisa, 20 déc. : « impossible de cliquer sur l'image », une case grise sans rien dedans)
  const [illisibles, setIllisibles] = useState<string[]>([])
  const champ = useRef<HTMLInputElement>(null)
  const vivant = useRef(true)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])
  // une panne n'efface pas ceux qu'on voyait (28 déc. : un billet disparaissait de sa fiche dans le métro), et le retour du réseau relit
  const enAttente = useRef(attendus)
  enAttente.current = attendus
  useEffect(() => {
    let ici = true
    const lire = () => void api.billets(state.family.id, eventId).then(
      (l) => { if (ici) (setPanne(false), setListe(l)) },
      () => { if (ici) (setPanne(true), setListe((l) => l ?? (enAttente.current ? null : []))) },
    )
    lire()
    window.addEventListener('online', lire)
    return () => { ici = false; window.removeEventListener('online', lire) }
  }, [api, state.family.id, eventId])

  const ajouter = async (f: File | undefined) => {
    if (!f) return
    setEnvoi(true)
    try {
      const b = await api.ajouterBillet(state.family.id, state.me.id, eventId, await billetDuFichier(f))
      if (!vivant.current) return
      setArrives((a) => [...a, b.id])
      setListe((l) => [...(l ?? []), b])
      setOuvert(false)
      signalerBillets()
      success()
      toast('Gardé avec l’événement')
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      if (vivant.current) setEnvoi(false)
    }
  }
  const ouvrir = (b: Billet) => {
    tap()
    if (b.type === 'application/pdf') {
      if (b.url) window.open(b.url, '_blank', 'noopener')
      else toast('Impossible d’ouvrir cette pièce jointe', 'err')
    } else setVu(b)
  }
  const peutRetirer = (b: Billet) => b.ajoute_par === state.me.id || createur === state.me.id
  // Retirer un billet de la grille (Elisa, 19 déc. : « quand on supprime un billet, ça fait très bizarre » : sa case
  // se tassait en hauteur et restait vide le temps de l'envoi, puis tout sautait d'un coup). Maintenant : son image en
  // grand se ferme, la vignette s'efface sur place, et les suivantes glissent jusqu'à leur nouvelle place (le « + »
  // avec elles) ; le compte « Billets · n » suit. Si l'envoi échoue, il revient à sa place.
  const grille = useRef<HTMLDivElement>(null)
  const retirer = async (b: Billet) => {
    const ok = await confirmer({ title: 'Retirer cette pièce jointe ?', message: 'Elle sera retirée de l’événement pour toutes les personnes qui y ont accès.', confirm: 'Retirer', destructive: true })
    if (!ok) return
    choc()
    setVu(null)
    await apresFeuille()
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const tuile = grille.current?.querySelector<HTMLElement>(`[data-retire="billet:${b.id}"]`)
    if (tuile && !calme) await tuile.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.8)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => undefined)
    // les places d'avant, puis la grille sans lui, puis chacun glisse de l'ancienne à la nouvelle
    const avant = new Map([...(grille.current?.children ?? [])].map((el) => [el as HTMLElement, el.getBoundingClientRect()]))
    const hauteur = grille.current?.offsetHeight ?? 0
    const rang = (liste ?? []).findIndex((x) => x.id === b.id)
    flushSync(() => setListe((l) => (l ?? []).filter((x) => x.id !== b.id)))
    // une rangée de moins : la grille se resserre en douceur, ce qui suit dans la fiche remonte avec elle
    const g = grille.current
    if (g && !calme && attendus > 1 && g.offsetHeight !== hauteur) g.animate([{ height: `${hauteur}px` }, { height: `${g.offsetHeight}px` }], { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' })
    if (!calme)
      for (const [el, r] of avant) {
        if (!el.isConnected) continue
        const n = el.getBoundingClientRect()
        const dx = r.left - n.left
        const dy = r.top - n.top
        if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' })
      }
    try {
      await api.retirerBillet(state.family.id, b)
      signalerBillets()
    } catch (e) {
      if (vivant.current) setListe((l) => { const x = [...(l ?? [])]; x.splice(rang < 0 ? x.length : rang, 0, b); return x })
      toast(errorText(e), 'err')
    }
  }

  const fichier = <input ref={champ} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void ajouter(f) }} />
  // Un même en-tête, vide ou rempli. Après un import réussi, la liste se plie sans changer le reste de la fiche ;
  // elle reste accessible par la flèche et le nombre dit ce qui est dedans.
  return (
    <section className="groupe mt-3 px-3.5" aria-label="Pièces jointes">
      <button type="button" disabled={envoi && !attendus} aria-expanded={attendus ? ouvert : undefined}
        onClick={() => { tap(); if (attendus) setOuvert((v) => !v); else champ.current?.click() }}
        className="presse-ligne presse-large flex min-h-[52px] w-full items-center gap-2 text-left disabled:opacity-60">
        <Paperclip size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
        <span className="min-w-0 flex-1 text-corps font-semibold">{attendus ? attendus > 1 ? `Pièces jointes · ${attendus}` : 'Pièce jointe' : envoi ? 'Envoi…' : 'Ajouter une pièce jointe'}</span>
        {attendus ? <ChevronRight size={18} className={`shrink-0 text-brume transition-transform ${ouvert ? 'rotate-90' : ''}`} aria-hidden="true" /> : <Plus size={19} className="shrink-0 text-teinte-fonce" aria-hidden="true" />}
      </button>
      <Volet ouvert={!!attendus && ouvert} deborde={6}>
      {/* rangés en grille, trois par ligne : tous visibles, aucun coupé au bord (Elisa, 18 déc. : « optimiser la mise des
          fichiers, car c'est coupé » ; avant, une rangée qu'on faisait glisser, coupée au bord de la carte) */}
      <div ref={grille} className="grid grid-cols-3 gap-2.5 pb-3.5">
        {/* le temps de les lire : leurs places, à leur taille */}
        {!liste && Array.from({ length: attendus }, (_, i) => <span key={i} aria-hidden="true" className={`block aspect-square w-full ${panne ? '' : 'animate-pulse'} rounded-2xl bg-doux ring-1 ring-trait motion-reduce:animate-none`} />)}
        {(liste ?? []).map((b) => (
          <div key={b.id} data-retire={`billet:${b.id}`} className={`relative min-w-0 ${arrives.includes(b.id) ? 'anim-pop' : ''}`}>
          <button type="button" onClick={() => ouvrir(b)} className="presse relative flex aspect-square w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl bg-doux ring-1 ring-trait" aria-label={`Ouvrir ${nomPiece(b)}`}>
            {b.type !== 'application/pdf' && b.url && !illisibles.includes(b.id) ? (
              // la photo du billet en entier, comme un aperçu de Fichiers sur iPhone (Elisa, 13 déc. : « version Apple ») :
              // posée au milieu de la vignette, à son format, coins arrondis, fin contour et petite ombre
              <span className="flex h-full w-full items-center justify-center p-2.5">
                <img src={b.url} alt="" onError={() => setIllisibles((l) => (l.includes(b.id) ? l : [...l, b.id]))} className="block h-auto max-h-full w-auto max-w-full rounded-[7px] bg-white shadow-[0_0_0_0.5px_rgba(29,26,43,0.14),0_3px_8px_-2px_rgba(29,26,43,0.28)]" />
              </span>
            ) : (
              <>
                <FileText size={26} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
                {/* le nom, lisible : ses « _ » deviennent des espaces, il passe à la ligne entre les mots (plus « Résiliation
                    con / trat ») ; un mot trop long pour la vignette se coupe quand même, sans en sortir */}
                <span className="line-clamp-2 w-full px-2 text-center text-[11.5px] font-semibold leading-tight [overflow-wrap:anywhere]">{nomPiece(b)}</span>
              </>
            )}
          </button>
          {/* un PDF s'ouvre ailleurs : on le retire d'ici */}
          {b.type === 'application/pdf' && peutRetirer(b) && (
            <button type="button" onClick={() => (tap(), void retirer(b))} aria-label={`Retirer ${b.nom || 'ce PDF'}`} className="presse absolute right-0.5 top-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-carte text-rouge shadow-carte"><Trash2 size={15} strokeWidth={2.2} aria-hidden="true" /></button>
          )}
          </div>
        ))}
        <button type="button" disabled={envoi} onClick={() => (tap(), champ.current?.click())} className="presse flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-teinte/35 text-note font-bold text-teinte-fonce disabled:opacity-60">
          <Plus size={22} aria-hidden="true" />
          {envoi ? 'Envoi…' : 'Ajouter'}
        </button>
      </div>
      </Volet>
      {panne && <p role="status" className="pb-2.5 text-note leading-snug text-brume">Pas de connexion : ce que tu vois peut avoir changé</p>}
      {fichier}
      {vu && <VoirBillet billet={vu} onClose={() => setVu(null)} onRetirer={peutRetirer(vu) ? () => void retirer(vu) : undefined} />}
    </section>
  )
}
