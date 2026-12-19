// Les billets d'un événement (Elisa, 12 déc. : « garder le billet dans l'événement ») : la photo, la capture ou le PDF
// du billet, gardé avec l'événement. Le jour J, on ouvre la fiche, on touche le billet : il s'affiche en grand sur fond
// blanc (le QR code se scanne mieux), ou le PDF s'ouvre. Seules les personnes qui voient la date peuvent les lire et en ajouter.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { FileText, Plus, Ticket, Trash2, X } from 'lucide-react'
import { confirmer } from './ui'
import { useHome } from '../lib/store'
import { compressImage, errorText } from '../lib/util'
import type { Billet, BilletALier } from '../lib/types'
import { choc, success, tap } from '../lib/haptic'
import { apresFeuille } from '../lib/mouvement'

/** Un fichier choisi devient un billet à envoyer : une photo réduite à 2000 px (le QR code reste net), un PDF tel quel. */
export async function billetDuFichier(f: File): Promise<BilletALier> {
  const nom = (f.name || 'Billet').replace(/\.[a-z0-9]+$/i, '').slice(0, 120)
  if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
    if (f.size > 8_000_000) throw new Error('Ce PDF est trop lourd (8 Mo au plus).')
    return { blob: f, type: 'application/pdf', nom, apercu: null }
  }
  const blob = await compressImage(f, 2000, 0.88)
  return { blob, type: 'image/jpeg', nom, apercu: URL.createObjectURL(blob) }
}

/** Le billet en grand, sur fond blanc, pour le montrer à l'entrée. */
function VoirBillet({ billet, onClose, onRetirer }: { billet: Billet; onClose: () => void; onRetirer?: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Billet" className="anim-fondu fixed inset-0 z-[80] flex flex-col bg-white" style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }}>
      <div className="flex items-center justify-between px-4 py-2">
        <button type="button" onClick={() => (tap(), onClose())} className="presse flex h-11 w-11 items-center justify-center rounded-full bg-doux" aria-label="Fermer"><X size={22} /></button>
        <p className="min-w-0 flex-1 truncate px-3 text-center text-sous font-semibold text-brume">Monte la luminosité</p>
        {onRetirer ? (
          <button type="button" onClick={() => (tap(), onRetirer())} className="presse flex h-11 w-11 items-center justify-center rounded-full bg-doux text-rouge" aria-label="Retirer ce billet"><Trash2 size={20} /></button>
        ) : <span className="w-11" />}
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-3">
        {billet.url ? <img src={billet.url} alt={billet.nom || 'Billet'} className="max-h-full max-w-full object-contain" /> : <p className="text-brume">Ce billet ne se charge pas.</p>}
      </div>
    </div>,
    document.body,
  )
}

/** Le nom d'un fichier, lisible sur sa vignette : sans son extension, ses « _ » (et « %20 ») en espaces.
 *  « CV_Elisa_Blanchart_DQA.pdf » → « CV Elisa Blanchart DQA ». */
export function nomLisible(nom: string | null | undefined): string {
  const n = (nom || '').replace(/\.(pdf|jpe?g|png|heic|webp)$/i, '').replace(/%20/g, ' ').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim()
  return n || 'PDF'
}

const EVT_BILLETS = 'nidoo-billets'
const signalerBillets = () => window.dispatchEvent(new Event(EVT_BILLETS))

// Ce qu'on sait déjà, pour que la fiche d'un événement s'ouvre à sa vraie taille (Elisa, 18 déc. : « quand on ouvre
// cette page ça saute » : le billet arrivait après coup et poussait tout le reste) : les billets d'un événement déjà
// ouvert (le temps que leurs adresses signées restent bonnes), et combien en a chaque événement (lu par l'agenda).
const billetsVus = new Map<string, { l: Billet[]; le: number }>()
const FRAIS_MS = 40 * 60_000
let combienParEvenement: { fid: string; moi: string; n: Map<string, number> } | null = null

/** Les événements qui ont un billet (maquette d'Elisa, 14 déc. : « Voir QR » sur la carte) : combien, et si c'est une
 *  seule photo (elle s'ouvre alors en grand d'un toucher). Relu quand un billet est ajouté ou retiré, et au retour. */
export function useBilletsMaison(actif: boolean): Map<string, { n: number; photo: boolean }> {
  const { state, api } = useHome()
  const fid = state.family.id
  const moi = state.me.id
  const [lignes, setLignes] = useState<{ event_id: string; type: string }[]>([])
  useEffect(() => {
    if (!actif) return
    let vivant = true
    const lire = () => void api.billetsDeLaMaison(fid).then((l) => {
      const n = new Map<string, number>()
      for (const x of l) n.set(x.event_id, (n.get(x.event_id) ?? 0) + 1)
      combienParEvenement = { fid, moi, n }
      if (vivant) setLignes(l)
    }, () => undefined)
    const retour = () => { if (!document.hidden) lire() }
    lire()
    window.addEventListener(EVT_BILLETS, lire)
    document.addEventListener('visibilitychange', retour)
    return () => { vivant = false; window.removeEventListener(EVT_BILLETS, lire); document.removeEventListener('visibilitychange', retour) }
  }, [api, fid, moi, actif])
  return useMemo(() => {
    const m = new Map<string, { n: number; photo: boolean }>()
    for (const l of lignes) {
      const x = m.get(l.event_id)
      m.set(l.event_id, { n: (x?.n ?? 0) + 1, photo: !x && l.type !== 'application/pdf' })
    }
    return m
  }, [lignes])
}

/** Depuis la carte de l'agenda : le billet en grand tout de suite (une seule photo). Sinon (un PDF, plusieurs billets,
 *  ou la photo ne se charge pas) : la fiche de l'événement, où ils sont tous. */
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
        if (l.length === 1 && l[0].type !== 'application/pdf' && l[0].url) setBillet(l[0])
        else fiche.current()
      },
      () => vivant && fiche.current(),
    )
    return () => { vivant = false }
  }, [api, state.family.id, eventId])
  return billet ? <VoirBillet billet={billet} onClose={onClose} /> : null
}

/** Dans la fiche de l'événement : ses billets, et « Ajouter un billet ». */
export function BilletsEvenement({ eventId, createur }: { eventId: string; createur: string | null }) {
  const { state, api, toast } = useHome()
  const cle = `${state.me.id}:${eventId}`
  const [liste, setListe] = useState<Billet[] | null>(() => {
    const vu = billetsVus.get(cle)
    return vu && Date.now() - vu.le < FRAIS_MS ? vu.l : null
  })
  useEffect(() => {
    if (liste) billetsVus.set(cle, { l: liste, le: Date.now() })
  }, [cle, liste])
  // pas encore lus : combien on en attend (0 si on ne sait pas : la ligne « Ajouter un billet », le cas le plus courant)
  const attendus = liste ? liste.length : combienParEvenement?.fid === state.family.id && combienParEvenement.moi === state.me.id ? (combienParEvenement.n.get(eventId) ?? 0) : 0
  const [vu, setVu] = useState<Billet | null>(null)
  const [envoi, setEnvoi] = useState(false)
  // ceux qu'on vient d'ajouter : ils arrivent d'un petit rebond (Elisa, 19 déc. : « pas de micro-interaction »)
  const [arrives, setArrives] = useState<string[]>([])
  const champ = useRef<HTMLInputElement>(null)
  const vivant = useRef(true)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])
  useEffect(() => {
    void api.billets(state.family.id, eventId).then((l) => vivant.current && setListe(l), () => vivant.current && setListe([]))
  }, [api, state.family.id, eventId])

  const ajouter = async (f: File | undefined) => {
    if (!f) return
    setEnvoi(true)
    try {
      const b = await api.ajouterBillet(state.family.id, state.me.id, eventId, await billetDuFichier(f))
      if (!vivant.current) return
      setArrives((a) => [...a, b.id])
      setListe((l) => [...(l ?? []), b])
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
      else toast('Ce billet ne se charge pas', 'err')
    } else setVu(b)
  }
  const peutRetirer = (b: Billet) => b.ajoute_par === state.me.id || createur === state.me.id
  // Retirer un billet de la grille (Elisa, 19 déc. : « quand on supprime un billet, ça fait très bizarre » : sa case
  // se tassait en hauteur et restait vide le temps de l'envoi, puis tout sautait d'un coup). Maintenant : son image en
  // grand se ferme, la vignette s'efface sur place, et les suivantes glissent jusqu'à leur nouvelle place (le « + »
  // avec elles) ; le compte « Billets · n » suit. Si l'envoi échoue, il revient à sa place.
  const grille = useRef<HTMLDivElement>(null)
  const retirer = async (b: Billet) => {
    const ok = await confirmer({ title: 'Retirer ce billet ?', message: 'Il ne sera plus gardé avec l’événement, pour personne.', confirm: 'Retirer', destructive: true })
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
    if (g && !calme && g.offsetHeight !== hauteur) g.animate([{ height: `${hauteur}px` }, { height: `${g.offsetHeight}px` }], { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
    if (!calme)
      for (const [el, r] of avant) {
        if (!el.isConnected) continue
        const n = el.getBoundingClientRect()
        const dx = r.left - n.left
        const dy = r.top - n.top
        if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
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
  // pas encore de billet : une ligne discrète, pas une carte vide sur chaque anniversaire
  if (!attendus)
    return (
      <>
        <button type="button" disabled={envoi} onClick={() => (tap(), champ.current?.click())} className="presse groupe mt-3 flex min-h-[52px] w-full items-center gap-3 px-3.5 text-left disabled:opacity-60">
          <Ticket size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-corps">{envoi ? 'Envoi…' : 'Ajouter un billet ou un fichier'}</span>
          <Plus size={19} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
        </button>
        {fichier}
      </>
    )
  return (
    <section className={`groupe mt-3 p-3.5 ${arrives.length && liste?.length === arrives.length ? 'anim-entre' : ''}`} aria-label="Billets et fichiers">
      <div className="flex items-center gap-2">
        <Ticket size={20} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
        <h3 className="min-w-0 flex-1 font-rond text-titre3 leading-tight">{attendus > 1 ? `Billets et fichiers · ${attendus}` : 'Billet ou fichier'}</h3>
      </div>
      {/* rangés en grille, trois par ligne : tous visibles, aucun coupé au bord (Elisa, 18 déc. : « optimiser la mise des
          fichiers, car c'est coupé » ; avant, une rangée qu'on faisait glisser, coupée au bord de la carte) */}
      <div ref={grille} className="mt-2.5 grid grid-cols-3 gap-2.5">
        {/* le temps de les lire : leurs places, à leur taille */}
        {!liste && Array.from({ length: attendus }, (_, i) => <span key={i} aria-hidden="true" className="block aspect-square w-full animate-pulse rounded-2xl bg-doux ring-1 ring-trait motion-reduce:animate-none" />)}
        {(liste ?? []).map((b) => (
          <div key={b.id} data-retire={`billet:${b.id}`} className={`relative min-w-0 ${arrives.includes(b.id) ? 'anim-pop' : ''}`}>
          <button type="button" onClick={() => ouvrir(b)} className="presse relative flex aspect-square w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl bg-doux ring-1 ring-trait" aria-label={`Ouvrir ${b.type === 'application/pdf' ? 'le PDF' : 'le billet'}${b.nom ? ` ${b.nom}` : ''}`}>
            {b.type !== 'application/pdf' && b.url ? (
              // la photo du billet en entier, comme un aperçu de Fichiers sur iPhone (Elisa, 13 déc. : « version Apple ») :
              // posée au milieu de la vignette, à son format, coins arrondis, fin contour et petite ombre
              <span className="flex h-full w-full items-center justify-center p-2.5">
                <img src={b.url} alt="" className="block h-auto max-h-full w-auto max-w-full rounded-[7px] bg-white shadow-[0_0_0_0.5px_rgba(29,26,43,0.14),0_3px_8px_-2px_rgba(29,26,43,0.28)]" />
              </span>
            ) : (
              <>
                <FileText size={26} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
                {/* le nom, lisible : ses « _ » deviennent des espaces, il passe à la ligne entre les mots (plus « Résiliation
                    con / trat ») ; un mot trop long pour la vignette se coupe quand même, sans en sortir */}
                <span className="line-clamp-2 w-full px-2 text-center text-[11.5px] font-semibold leading-tight [overflow-wrap:anywhere]">{nomLisible(b.nom)}</span>
              </>
            )}
          </button>
          {/* un PDF s'ouvre ailleurs : on le retire d'ici */}
          {b.type === 'application/pdf' && peutRetirer(b) && (
            <button type="button" onClick={() => (tap(), void retirer(b))} aria-label={`Retirer ${b.nom || 'ce PDF'}`} className="presse absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-carte text-brume shadow-carte"><X size={15} strokeWidth={2.6} /></button>
          )}
          </div>
        ))}
        <button type="button" disabled={envoi} onClick={() => (tap(), champ.current?.click())} className="presse flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-teinte/35 text-note font-bold text-teinte-fonce disabled:opacity-60">
          <Plus size={22} aria-hidden="true" />
          {envoi ? 'Envoi…' : 'Ajouter'}
        </button>
      </div>
      {fichier}
      {vu && <VoirBillet billet={vu} onClose={() => setVu(null)} onRetirer={peutRetirer(vu) ? () => void retirer(vu) : undefined} />}
    </section>
  )
}
