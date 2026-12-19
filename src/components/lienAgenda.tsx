// « Colle un lien » (Elisa, 11 déc. : « le mécanisme de coller le lien, c'est incroyable, mets-le autre part ») : la même
// barre partout où un lien peut devenir quelque chose — une envie, un événement de l'agenda, une recette, des courses.
// Elle se lit comme un champ ; la toucher ouvre la feuille qui lit le lien.
//
// Dans l'agenda : un billet, un concert, une expo, une réservation → l'événement pré-rempli (son nom, sa date, son heure,
// son lieu), qu'on vérifie dans la fiche « Nouvel événement » avant de l'ajouter.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarCheck, ClipboardPaste, Link, RotateCcw, Sparkles, type LucideIcon } from 'lucide-react'
import { Art, Btn, Sheet } from './ui'
import { useHome } from '../lib/store'
import { lienEnvie } from '../lib/envies'
import { estLienCarte, lienDans, lienDuCode, type DocumentALire, type EvenementLu } from '../lib/lienImport'
import { preparerDocument, SOUCIS_DOCUMENT } from '../lib/documentALire'
import { SourcesDocument } from './sourcesDocument'
import type { BilletALier, EventKind, FamEvent } from '../lib/types'
import { billetDuFichier } from './billets'
import { tap } from '../lib/haptic'

/** La barre « Colle un lien… » : un champ à toucher, et ce qu'elle fera (« Ranger », « Planifier », « Importer »). */
export function BarreLien({ texte, action, onClick, className = '', icone: Icone = Link }: { texte: string; action: string; onClick: () => void; className?: string; icone?: LucideIcon }) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className={`presse flex min-h-12 w-full items-center gap-2.5 rounded-full bg-carte pl-4 pr-1.5 text-left shadow-carte ${className}`}>
      <Icone size={18} strokeWidth={2.2} className="shrink-0 text-brume" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-sous text-brume">{texte}</span>
      <span className="flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce">
        <Sparkles size={14} strokeWidth={2.4} aria-hidden="true" /> {action}
      </span>
    </button>
  )
}

const SOUCIS: Record<string, string> = {
  lien: 'Ce lien ne s’ouvre pas. Vérifie-le, ou crée l’événement à la main.',
  page: 'Cette page ne se laisse pas lire. Crée l’événement à la main, c’est rapide.',
  limite: 'Beaucoup de liens lus aujourd’hui : crée l’événement à la main, ça marche aussi.',
}

/** Le samedi qui vient, à une heure donnée : quand le lien ne dit pas la date. */
function samediProchain(heure: number) {
  const d = new Date()
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7))
  d.setHours(heure, 0, 0, 0)
  return d
}

/** L'événement à vérifier dans « Nouvel événement », d'après ce que le lien dit (ce qu'il ne dit pas reste à choisir). */
export function evenementDepuisLien(l: EvenementLu, familyId: string): FamEvent {
  const kind: EventKind = l.genre === 'rien' ? 'sortie' : l.genre
  // une expo « jusqu'au 4 mai » : pas de début écrit, on la met samedi (et elle dure jusqu'à sa fin si c'est plus tard)
  const jour = l.date || ''
  let debut: Date
  if (jour) {
    const [a, m, j] = jour.split('-').map(Number)
    const [h, mi] = (l.heure || '00:00').split(':').map(Number)
    debut = new Date(a, m - 1, j, h, mi)
  } else debut = samediProchain(l.heure ? Number(l.heure.slice(0, 2)) : 15)
  const journee = !l.heure && !!jour
  const fin = l.date_fin && l.date_fin > (jour || '') ? l.date_fin : null
  return {
    id: '',
    family_id: familyId,
    title: l.titre.slice(0, 80),
    kind,
    starts_at: debut.toISOString(),
    all_day: journee || (!!fin && !l.heure),
    yearly: false,
    created_by: null,
    lieu: l.lieu || null,
    description: [l.note, l.lien].filter(Boolean).join('\n') || null,
    members: [],
    ends_on: fin,
  }
}

type Lecture = { e: 'rien' } | { e: 'lecture'; quoi: Quoi } | { e: 'souci'; texte: string } | { e: 'vide' }
type Quoi = 'lien' | 'photo' | 'pdf' | 'texte'
const LIT: Record<Quoi, string> = {
  lien: 'Je regarde le lien… je cherche la date, l’heure et le lieu.',
  photo: 'Je regarde la photo… je cherche la date, l’heure et le lieu.',
  pdf: 'Je lis le document… je cherche la date, l’heure et le lieu.',
  texte: 'Je lis le texte… je cherche la date, l’heure et le lieu.',
}

/**
 * « Importer un événement » dans l'agenda (Elisa, 11 déc. : « le billet, ça peut être une photo, un document, un QR
 * code ») : on colle un lien ou le texte d'un e-mail de confirmation, ou on donne une photo, une capture, un PDF, un QR
 * code. Nidoo le lit, puis la fiche « Nouvel événement » s'ouvre déjà remplie. Rien d'un événement : on le dit, et on
 * peut le créer quand même.
 */
export function EvenementDepuisLienSheet({ onClose, onLu }: { onClose: () => void; onLu: (modele: FamEvent, billet: BilletALier | null) => void }) {
  const { state, api, toast } = useHome()
  const [url, setUrl] = useState('')
  const [lecture, setLecture] = useState<Lecture>({ e: 'rien' })
  const [lu, setLu] = useState<EvenementLu | null>(null)
  const [apercu, setApercu] = useState<{ image: string | null; nom: string } | null>(null)
  // Une photo ou un PDF peut rester joint, même si on complète la date à la main.
  const billet = useRef<BilletALier | null>(null)
  const vivant = useRef(true)
  const tour = useRef(0)
  // d'où venait la dernière lecture : « Réessayer » rouvre le QR code s'il venait de là
  const [parQr, setParQr] = useState(false)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])

  const fini = (n: number, r: EvenementLu) => {
    if (n !== tour.current || !vivant.current) return
    setLu(r)
    if (r.genre === 'rien' && !r.date) return setLecture({ e: 'vide' })
    onLu(evenementDepuisLien(r, state.family.id), billet.current)
  }
  const rate = (n: number, e: unknown, quoi: Quoi) => {
    if (n !== tour.current || !vivant.current) return
    const m = e instanceof Error ? e.message : ''
    setLecture({ e: 'souci', texte: (quoi === 'lien' ? SOUCIS[m] : SOUCIS_DOCUMENT[m]) ?? 'Je n’ai pas pu le lire : crée l’événement à la main, c’est rapide.' })
  }
  const lireLien = async (l: string, piece: BilletALier | null = null) => {
    const n = ++tour.current
    setUrl(l)
    setApercu(null)
    billet.current = piece
    setLu(null)
    setLecture({ e: 'lecture', quoi: 'lien' })
    try {
      // un lieu de Google Maps ou de Plans : pas de date, mais le nom et l'adresse (la page, elle, est vide)
      if (estLienCarte(l)) {
        const r = await api.lireEnvie(l)
        return fini(n, { genre: r.genre === 'resto' ? 'repas' : 'sortie', titre: r.titre, date: '', heure: '', date_fin: '', heure_fin: '', lieu: [r.titre, r.adresse].filter(Boolean).join(', '), note: '', image: null, lien: l, site: r.site })
      }
      fini(n, await api.lireEvenement(l))
    } catch (e) {
      rate(n, e, 'lien')
    }
  }
  const lireDocument = async (doc: DocumentALire, quoi: Quoi) => {
    const n = ++tour.current
    setLecture({ e: 'lecture', quoi })
    try {
      fini(n, await api.lireEvenementDocument(doc))
    } catch (e) {
      rate(n, e, quoi)
    }
  }
  /** Ce qui est collé ou tapé : un lien s'il y en a un, sinon le texte (un e-mail de confirmation). */
  const lire = (brut: string) => {
    billet.current = null
    setLu(null)
    const t = brut.trim()
    const l = lienDans(t) ?? lienEnvie(t)
    if (l && (t.length < 300 || !/\s/.test(t))) return void lireLien(l)
    if (t.length >= 8) {
      setApercu(null)
      return void lireDocument({ texte: t }, 'texte')
    }
    setLecture({ e: 'souci', texte: SOUCIS.lien })
  }
  const fichier = async (f: File) => {
    const n = ++tour.current
    billet.current = null
    setLu(null)
    setUrl('')
    setLecture({ e: 'lecture', quoi: /pdf/i.test(f.type) ? 'pdf' : 'photo' })
    try {
      // L'analyse peut échouer alors que le fichier peut tout de même être joint.
      const [lectureDoc, piece] = await Promise.allSettled([preparerDocument(f), billetDuFichier(f)])
      if (n !== tour.current || !vivant.current) return
      billet.current = piece.status === 'fulfilled' ? piece.value : null
      if (lectureDoc.status === 'rejected') throw lectureDoc.reason
      const d = lectureDoc.value
      setApercu({ image: d.apercu, nom: d.nom })
      // un QR code qui mène à une page (l'affiche d'un concert) : la page en dit plus que la photo
      const l = d.qr ? lienEnvie(lienDuCode(d.qr)) : ''
      if (l) return void lireLien(l, billet.current)
      void lireDocument(d.doc, d.pdf ? 'pdf' : 'photo')
    } catch (e) {
      rate(n, e, 'photo')
    }
  }
  const qr = (t: string) => {
    setParQr(true)
    setLu(null)
    setUrl('')
    const l = lienEnvie(lienDuCode(t))
    billet.current = null
    if (l) return void lireLien(l)
    setApercu(null)
    void lireDocument({ texte: t }, 'texte')
  }
  const coller = async () => {
    try {
      const t = (await navigator.clipboard.readText()).trim()
      if (t) (setUrl(t.length > 200 ? `${t.slice(0, 200)}…` : t), lire(t))
      else toast('Rien à coller pour l’instant', 'info')
    } catch {
      toast('Colle dans le champ', 'info')
    }
  }
  const aLaMain = () => onLu(lu ? evenementDepuisLien(lu, state.family.id) : evenementDepuisLien({ genre: 'sortie', titre: '', date: '', heure: '', date_fin: '', heure_fin: '', lieu: '', note: '', image: null, lien: lienEnvie(url.trim()) ?? '', site: '' }, state.family.id), billet.current)
  const lit = lecture.e === 'lecture'
  // rien trouvé (ou pas pu lire) : la réponse prend la place de la lecture, au même endroit, avec de quoi repartir ; les
  // sources (et la caméra du QR code) ne reviennent qu'avec « Réessayer » (Elisa, 19 déc. : « c'est brutal », et il
  // fallait faire défiler sous la caméra pour voir qu'il n'avait rien trouvé)
  const rate_ = lecture.e === 'souci' || lecture.e === 'vide'
  const reessayer = () => {
    tap()
    tour.current++
    setLu(null)
    setApercu(null)
    billet.current = null
    setLecture({ e: 'rien' })
  }

  return createPortal(
    <Sheet title="Importer un événement" onClose={onClose}>
      <form className="space-y-4 pb-3" onSubmit={(e) => (e.preventDefault(), lire(url))}>
        <p className="text-sous text-brume">Nidoo cherche la date, l’heure et le lieu. Tu pourras les vérifier avant d’ajouter l’événement.</p>
        <div className="flex gap-2">
          <label htmlFor="evt-lien" className="sr-only">Lien ou texte de l’événement</label>
          <input enterKeyHint="go"
            id="evt-lien"
            className="champ min-w-0 flex-1"
            autoComplete="off"
            autoCapitalize="none"
            placeholder="Lien ou texte"
            value={url}
            disabled={lit}
            onChange={(e) => setUrl(e.target.value)}
            onPaste={(e) => {
              const t = e.clipboardData.getData('text').trim()
              if (/^https?:\/\//.test(t) || t.length > 60) (e.preventDefault(), setUrl(t.length > 200 ? `${t.slice(0, 200)}…` : t), lire(t))
            }}
          />
          {url.trim() ? (
            <button type="submit" disabled={lit} className="presse min-h-12 shrink-0 rounded-2xl bg-teinte px-4 text-sous font-bold text-white disabled:opacity-60">Lire</button>
          ) : (
            <button type="button" onClick={() => void coller()} aria-label="Coller" className="presse flex min-h-12 shrink-0 items-center gap-1.5 rounded-2xl bg-teinte-doux px-3 text-sous font-bold text-teinte-fonce">
              <ClipboardPaste size={17} aria-hidden="true" /> Coller
            </button>
          )}
        </div>
        {!lit && !rate_ && <SourcesDocument scan0={parQr} onFichier={(f) => (setParQr(false), void fichier(f))} onQr={qr} consigneQr="Cadre le QR code pour lire les informations de l’événement." />}
        {lit && (
          <div role="status" className="anim-fondu flex items-center gap-3 rounded-groupe bg-teinte-doux p-3">
            {apercu?.image ? (
              <img src={apercu.image} alt="" className="h-[52px] w-[52px] shrink-0 animate-pulse rounded-xl object-cover motion-reduce:animate-none" />
            ) : (
              // la mascotte de Nidoo, le panda roux, les yeux qui brillent : il cherche
              <Art name="humeur-motive" size={46} className="shrink-0 animate-pulse motion-reduce:animate-none" />
            )}
            <p className="text-sous font-semibold text-teinte-fonce">{LIT[lecture.quoi]}</p>
          </div>
        )}
        {rate_ && (
          <div role="status" className="anim-fondu rounded-groupe bg-doux p-3">
            <div className="flex items-center gap-3">
              <Art name="humeur-bof" size={46} className="shrink-0" />
              <p className="text-sous font-semibold text-encre/80">{lecture.e === 'vide' ? 'Je n’ai pas trouvé d’événement là‑dedans : pas de date, pas de lieu.' : lecture.texte}</p>
            </div>
            {billet.current && <p className="mt-2 text-note text-brume">Si tu crées l’événement à la main, le fichier restera joint.</p>}
            {/* (sur un petit écran : l'un sous l'autre, « Créer à la main » en premier) */}
            <div className="mt-3 flex gap-2 max-[359px]:flex-col-reverse">
              <button type="button" onClick={reessayer} className="presse flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-carte px-3 text-sous font-semibold text-teinte-fonce shadow-carte">
                <RotateCcw size={16} strokeWidth={2.4} aria-hidden="true" /> Réessayer
              </button>
              <button type="button" onClick={aLaMain} className="presse flex min-h-11 flex-[1.5] items-center justify-center gap-1.5 rounded-full bg-teinte px-3 text-sous font-bold text-white">
                <CalendarCheck size={17} aria-hidden="true" /> Créer à la main
              </button>
            </div>
          </div>
        )}
      </form>
    </Sheet>,
    document.body,
  )
}
