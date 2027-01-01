// « Importer un événement » (Elisa, 11 déc. : « le billet, ça peut être une photo, un document, un QR code » ; 26 déc. :
// « améliore avec un expert UI/UX »). Une seule scène, du début à la fin : ce qu'on donne à gauche, l'événement que Mochi écrit à
// droite. D'abord un exemple, qui dit sans mode d'emploi ce qu'on peut donner ; puis la vraie photo, la date, l'heure et le lieu qui
// s'écrivent ; et la fiche s'ouvre remplie. Rien trouvé : un conseil et le geste d'après, pas une impasse.
import { heureLocale } from '../langues/dates'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarDays, Clock, ClipboardPaste, FileText, Globe, Images, Mail, MapPin, PartyPopper, QrCode, Ticket, type LucideIcon } from 'lucide-react'
import './importerEvenement.css'
import { surEcran } from './surEcran'
import { billetDuFichier } from './billets'
import { ScanQr } from './scanQr'
import { Sheet } from './ui'
import { choisirPhotoNidoo } from './choisirPhotoNidoo'
import { useLecteurPret } from '../lib/lecture/preparer'
import { useHome } from '../lib/store'
import { animationsCalmes } from '../lib/fete'
import { lienEnvie } from '../lib/envies'
import { evenementLu, MOCHI_LIT, RIEN, SOUCI, SOUCIS, type AVerifier, type Source } from '../lib/evenementLu'
import { estLienCarte, lienDans, lienDuCode, type DocumentALire, type EvenementLu } from '../lib/lienImport'
import { lieuCourt } from '../lib/lieuEvenement'
import { preparerDocument } from '../lib/documentALire'
import { success, tap, warn } from '../lib/haptic'
import type { BilletALier, FamEvent } from '../lib/types'

type Etape = { e: 'choix' } | { e: 'champ' } | { e: 'qr' } | { e: 'lit' } | { e: 'trouve'; lu: EvenementLu } | { e: 'rate'; titre: string; conseil: string; limite?: boolean; /** le réseau, ou la lecture en pause : le même geste, plus tard */ refaire?: boolean }
/** Ce qu'on a donné, montré à gauche : la photo elle-même, le nom du site ou du fichier, les premiers mots du texte. */
type Piece = { source: Source; image?: string | null; nom?: string; texte?: string }

const heure = (h: string) => heureLocale(+h.slice(0, 2), +h.slice(3, 5)) ?? `${Number(h.slice(0, 2))}h${h.slice(3, 5)}`
const casier = (d: Date) => ({ jour: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''), n: d.getDate() })
const dans = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d }
const court = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
const EXEMPLES: { I: LucideIcon; genre: string; nom: string; dans: number; heure: string; lieu: string }[] = [
  { I: Ticket, genre: 'Billet', nom: 'Concert', dans: 16, heure: '20h30', lieu: 'Le Zénith' },
  { I: PartyPopper, genre: 'Invitation', nom: 'Noé a 7 ans', dans: 9, heure: '15h00', lieu: 'Chez Mamie' },
  { I: Mail, genre: 'E-mail', nom: 'Ton train', dans: 24, heure: '8h12', lieu: 'Gare de Lyon' },
]

const Evenement = ({ date, titre, quand, lieu }: { date: Date | null; titre: string; quand: string; lieu: string }) => (
  <span className="imp-evt">
    <span className="imp-date" data-vide={date ? undefined : ''} data-k="" style={{ '--k': 0 } as React.CSSProperties}>
      {date ? <><b>{casier(date).jour}</b><i>{casier(date).n}</i></> : <i>?</i>}
    </span>
    <span className="imp-quoi">
      <strong data-k="" style={{ '--k': 1 } as React.CSSProperties}>{titre}</strong>
      <span data-k="" style={{ '--k': 2 } as React.CSSProperties}><Clock strokeWidth={2.3} aria-hidden="true" /><em>{quand}</em></span>
      {lieu && <span data-k="" style={{ '--k': 3 } as React.CSSProperties}><MapPin strokeWidth={2.3} aria-hidden="true" /><em>{lieu}</em></span>}
    </span>
  </span>
)

/** L'exemple : un billet, une invitation, un e-mail, l'un après l'autre, une seule fois. */
function Exemple() {
  const [k, setK] = useState(0)
  const calme = animationsCalmes()
  useEffect(() => {
    if (calme || k >= EXEMPLES.length - 1) return
    const t = window.setTimeout(() => setK(k + 1), 3400)
    return () => window.clearTimeout(t)
  }, [k, calme])
  const x = EXEMPLES[k], d = dans(x.dans)
  return (
    <div className="imp-scene" data-etat="exemple" data-anime="" aria-hidden="true">
      <span key={`p${k}`} className="imp-papier">
        <span className="imp-genre"><x.I strokeWidth={2.6} />{x.genre}</span>
        <span className="imp-nom">{x.nom}</span>
        {[court(d), x.heure, x.lieu].map((m, i) => <span key={m} className="imp-mot" style={{ '--k': i } as React.CSSProperties}>{m}</span>)}
        <span className="imp-lueur" />
      </span>
      <span className="imp-mochi"><img src="./art/accueil/mochi-crayon.webp" alt="" draggable={false} /></span>
      <Evenement key={`e${k}`} date={d} titre={x.nom} quand={x.heure} lieu={x.lieu} />
    </div>
  )
}

function Papier({ p, lit }: { p: Piece; lit: boolean }) {
  const [casse, setCasse] = useState(false)
  const I = p.source === 'pdf' ? FileText : p.source === 'qr' ? QrCode : Globe
  return (
    <span className="imp-papier" data-vrai="">
      {p.image && !casse ? <img src={p.image} alt="" onError={() => setCasse(true)} /> : p.texte ? <span className="pt block">{p.texte}</span> : <span className="pi">{p.source === 'photo' ? <Images strokeWidth={2} /> : <I strokeWidth={2} />}{p.nom && <span>{p.nom}</span>}</span>}
      {lit && <span className="imp-lueur" />}
    </span>
  )
}

/** La même scène, avec la vraie photo : l'événement encore flou, puis écrit. */
function Lecture({ p, etape }: { p: Piece; etape: Extract<Etape, { e: 'lit' | 'trouve' | 'rate' }> }) {
  const rate = etape.e === 'rate', lu = etape.e === 'trouve' ? etape.lu : null
  return (
    <div className="imp-scene" data-etat={etape.e} aria-hidden={rate ? undefined : 'true'}>
      <Papier p={p} lit={etape.e === 'lit'} />
      <span className="imp-mochi" key={rate ? 'non' : 'oui'}><img src={`./art/accueil/mochi-${rate ? 'perplexe' : 'crayon'}.webp`} alt="" draggable={false} style={rate ? { top: -6 } : undefined} /></span>
      {etape.e === 'rate' ? (
        <span className="imp-evt" role="status"><span className="imp-quoi"><strong>{etape.titre}</strong><span className="block! text-pretty">{etape.conseil}</span></span></span>
      ) : lu ? (
        <Evenement date={lu.date ? new Date(`${lu.date}T12:00`) : null} titre={lu.titre || 'Ton événement'} quand={lu.heure ? heure(lu.heure) : lu.date ? 'Toute la journée' : 'Date à choisir'} lieu={lieuCourt(lu.lieu)} />
      ) : (
        <span className="imp-evt">
          <span className="imp-date"><CalendarDays size={20} strokeWidth={2} className="text-teinte/45" /></span>
          <span className="imp-quoi">{['86%', '52%', '68%'].map((w, i) => <span key={w} className="imp-flou block!" style={{ width: w, '--k': i, ...(i ? {} : { marginTop: 0 }) } as React.CSSProperties} />)}</span>
        </span>
      )}
    </div>
  )
}

export function ImporterEvenementSheet({ lien: lienDepart, onClose, onLu }: { /** un lien partagé depuis une autre appli : on le lit tout de suite */ lien?: string; onClose: () => void; onLu: (modele: FamEvent, billet: BilletALier | null, aVerifier: AVerifier) => void }) {
  const { state, api } = useHome()
  const [etape, setEtape] = useState<Etape>(lienDepart ? { e: 'lit' } : { e: 'choix' })
  const [piece, setPiece] = useState<Piece>({ source: lienDepart ? 'lien' : 'photo' })
  const [texte, setTexte] = useState('')
  // rien dans le presse-papiers : le bouton le dit lui-même, un instant
  const [rien, setRien] = useState(false)
  const [long, setLong] = useState(false)
  // Une photo ou un PDF peut rester joint, même si on complète la date à la main.
  const billet = useRef<BilletALier | null>(null)
  const partiel = useRef<EvenementLu | null>(null)
  const tour = useRef(0)
  const encore = useRef<() => void>(() => undefined)
  const photo = useRef<HTMLInputElement>(null), pdf = useRef<HTMLInputElement>(null), champ = useRef<HTMLInputElement>(null)
  const ouvrir = useRef(onLu)
  ouvrir.current = onLu
  useEffect(() => () => { tour.current = -1 }, [])
  useLecteurPret('mots')
  useEffect(() => {
    if (!rien) return
    const t = window.setTimeout(() => setRien(false), 2600)
    return () => window.clearTimeout(t)
  }, [rien])
  // une page lente : Mochi le dit, plutôt qu'une lumière qui tourne sans fin
  useEffect(() => {
    setLong(false)
    if (etape.e !== 'lit') return
    const t = window.setTimeout(() => setLong(true), 7000)
    return () => window.clearTimeout(t)
  }, [etape])

  const donner = (lu: Partial<EvenementLu>) => { const { modele, aVerifier } = evenementLu(lu, state.family.id); ouvrir.current(modele, billet.current, aVerifier) }
  const commencer = (p: Piece, garde = false) => {
    if (!garde) billet.current = null
    partiel.current = null
    setPiece(p)
    setEtape({ e: 'lit' })
    return ++tour.current
  }
  const fini = (n: number, r: EvenementLu, source: Source) => {
    if (n !== tour.current) return
    partiel.current = r
    if (r.genre === 'rien' && !r.date) {
      warn()
      return setEtape(r.argent ? { e: 'rate', titre: r.argent === 'facture' ? 'C’est une facture' : 'C’est un ticket de caisse', conseil: r.argent === 'facture' ? 'Ajoute-la dans Budget, Mochi lira le montant.' : 'Ajoute-le dans Budget, Mochi lira le montant.' } : { e: 'rate', titre: 'Mochi n’a pas trouvé d’événement', conseil: RIEN[source].conseil })
    }
    success()
    if (r.image) setPiece((p) => (p.image ? p : { ...p, image: r.image }))
    setEtape({ e: 'trouve', lu: r })
    // le temps de voir la date, l'heure et le lieu s'écrire ; puis la fiche, déjà remplie
    window.setTimeout(() => { if (n === tour.current) donner(r) }, animationsCalmes() ? 700 : 1250)
  }
  const rater = (n: number, e: unknown) => {
    if (n !== tour.current) return
    warn()
    const m = navigator.onLine === false ? 'reseau' : e instanceof Error ? e.message : ''
    setEtape({ e: 'rate', ...(SOUCIS[m] ?? SOUCI), limite: m === 'limite', refaire: m === 'reseau' || m === 'indisponible' })
  }
  const lireLien = async (l: string, p?: Piece) => {
    encore.current = () => void lireLien(l, p)
    let site = l
    try { site = new URL(l).hostname.replace(/^www\./, '') } catch { /* tel quel */ }
    const q = p ?? { source: 'lien' as const, nom: site }, n = commencer(q, !!p)
    try {
      // un lieu de Google Maps ou de Plans : pas de date, mais le nom et l'adresse (la page, elle, est vide)
      if (estLienCarte(l)) {
        const r = await api.lireEnvie(l)
        return fini(n, { genre: r.genre === 'resto' ? 'repas' : 'sortie', titre: r.titre, date: '', heure: '', date_fin: '', heure_fin: '', lieu: [r.titre, r.adresse].filter(Boolean).join(', '), note: '', image: null, lien: l, site: r.site }, q.source)
      }
      fini(n, await api.lireEvenement(l), q.source)
    } catch (e) {
      rater(n, e)
    }
  }
  const lireDocument = async (n: number, doc: DocumentALire, source: Source) => {
    try {
      fini(n, await api.lireEvenementDocument(doc), source)
    } catch (e) {
      rater(n, e)
    }
  }
  /** Ce qui est collé : un lien s'il y en a un, sinon le texte (un e-mail de confirmation, un message). */
  const lire = (brut: string) => {
    const t = brut.trim()
    if (!t) return
    const l = lienDans(t) ?? lienEnvie(t)
    if (l && (t.length < 300 || !/\s/.test(t))) return void lireLien(l)
    encore.current = () => lire(t)
    const n = commencer({ source: 'texte', texte: t.slice(0, 190) })
    if (t.length < 8) return fini(n, { genre: 'rien', titre: '', date: '', heure: '', date_fin: '', heure_fin: '', lieu: '', note: '', image: null, lien: '', site: '' }, 'texte')
    void lireDocument(n, { texte: t }, 'texte')
  }
  const fichier = async (f: File) => {
    encore.current = () => void fichier(f)
    const estPdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name), source: Source = estPdf ? 'pdf' : 'photo'
    // la photo s'affiche tout de suite ; le vrai aperçu, réduit, prend sa place
    const vue = estPdf ? null : URL.createObjectURL(f)
    const n = commencer({ source, image: vue, nom: estPdf ? f.name.replace(/\.pdf$/i, '') : undefined })
    try {
      // L'analyse peut échouer alors que le fichier peut tout de même être joint.
      const [doc, joint] = await Promise.allSettled([preparerDocument(f), billetDuFichier(f)])
      if (n !== tour.current) return
      billet.current = joint.status === 'fulfilled' ? joint.value : null
      if (doc.status === 'rejected') throw doc.reason
      const d = doc.value, p: Piece = { source, image: d.apercu, nom: estPdf ? d.nom.replace(/\.pdf$/i, '') : undefined }
      setPiece(p)
      // un QR code qui mène à une page (l'affiche d'un concert) : la page en dit plus que la photo
      const l = d.qr ? lienEnvie(lienDuCode(d.qr)) : ''
      if (l) return void lireLien(l, p)
      await lireDocument(n, d.doc, source)
    } catch (e) {
      rater(n, e)
    } finally {
      if (vue) window.setTimeout(() => URL.revokeObjectURL(vue), 1000)
    }
  }
  const qr = (t: string) => {
    const l = lienEnvie(lienDuCode(t)), p: Piece = { source: 'qr', nom: 'QR code' }
    billet.current = null
    if (l) return void lireLien(l, p)
    encore.current = () => qr(t)
    void lireDocument(commencer(p), { texte: t }, 'qr')
  }
  useEffect(() => {
    if (!lienDepart) return
    const t = window.setTimeout(() => void lireLien(lienDepart), 0)
    return () => window.clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const coller = async () => {
    tap()
    try {
      const t = (await navigator.clipboard.readText()).trim()
      if (t) return lire(t)
      warn()
      setRien(true)
    } catch {
      // l'iPhone n'a pas laissé lire le presse-papiers : un champ prend la place du bouton, prêt à recevoir
      setEtape({ e: 'champ' })
      window.setTimeout(() => champ.current?.focus(), 60)
    }
  }
  const choisir = (r: 'photo' | 'pdf' | 'qr') => (tap(), r === 'qr' ? setEtape({ e: 'qr' }) : r === 'pdf' ? pdf.current?.click() : void choisirPhotoNidoo(photo, { document: true }))
  const revenir = () => { tap(); tour.current++; billet.current = null; setTexte(''); setEtape({ e: 'choix' }) }
  const choisi = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void fichier(f) }

  const { e } = etape, choix = e === 'choix' || e === 'champ', suite = RIEN[piece.source]
  const Etape_ = ({ ici, className = '', children }: { ici: boolean; className?: string; children: ReactNode }) => <div className="imp-etape" {...(ici ? {} : { inert: '' })}><div><div className={className}>{children}</div></div></div>
  return surEcran(
    <Sheet title={e === 'qr' ? 'QR code' : window.innerWidth < 360 ? 'Importer' : 'Importer un événement'} onClose={onClose} retour={e === 'qr' ? revenir : undefined}>
      {e === 'qr' ? <div className="imp-entre pt-1"><ScanQr consigne="Vise le QR code du billet ou de l’affiche." onLu={qr} /></div> : (
        <>
          {choix ? <Exemple /> : <Lecture p={piece} etape={etape as Extract<Etape, { e: 'lit' | 'trouve' | 'rate' }>} />}
          <div className="mt-3">
            {Etape_({ ici: choix, children: (
              <>
                <p className="mb-3 text-balance text-center text-sous text-brume">Montre un billet ou une invitation à Mochi.</p>
                {e === 'champ' ? (
                  <form className="flex gap-2" onSubmit={(x) => (x.preventDefault(), lire(texte))}>
                    <label htmlFor="evt-lien" className="sr-only">Lien ou texte de l’événement</label>
                    <input ref={champ} id="evt-lien" enterKeyHint="go" className="champ min-h-[60px]! min-w-0 flex-1" autoComplete="off" autoCapitalize="none" placeholder="Colle ici" value={texte} onChange={(x) => setTexte(x.target.value)}
                      onPaste={(x) => { const t = x.clipboardData.getData('text').trim(); if (t) (x.preventDefault(), lire(t)) }} />
                    <button type="submit" disabled={!texte.trim()} className="presse min-h-[60px] shrink-0 rounded-[20px] bg-teinte px-5 text-sous font-bold text-white disabled:opacity-40">Lire</button>
                  </form>
                ) : (
                  <button type="button" onClick={() => void coller()} data-rien={rien ? '' : undefined} className="imp-coller presse">
                    <span className="imp-rond"><ClipboardPaste size={21} strokeWidth={2.2} aria-hidden="true" /></span>
                    <span aria-live="polite">{rien ? 'Copie d’abord un lien ou un texte' : 'Coller un lien ou un texte'}</span>
                  </button>
                )}
                <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                  {([['photo', Images, 'Photo'], ['pdf', FileText, 'PDF'], ['qr', QrCode, 'QR code']] as const).map(([k, I, mot]) => (
                    <button key={k} type="button" onClick={() => choisir(k)} aria-label={k === 'photo' ? 'Photo ou capture d’écran' : undefined} className="imp-tuile presse"><I size={24} strokeWidth={2} aria-hidden="true" />{mot}</button>
                  ))}
                </div>
              </>
            ) })}
            {Etape_({ ici: e === 'lit' || e === 'trouve', className: 'flex flex-col items-center gap-1 pt-2 text-center', children: (
              <>
                <p role="status" className="font-rond text-titre3">{etape.e === 'trouve' ? (etape.lu.date ? 'C’est trouvé !' : 'Il ne manque que la date') : long ? 'Encore un petit instant…' : MOCHI_LIT[piece.source]}</p>
                <button type="button" onClick={revenir} className={`presse min-h-11 rounded-full px-5 text-sous font-semibold text-teinte-fonce transition-opacity ${e === 'trouve' ? 'pointer-events-none opacity-0' : ''}`}>Annuler</button>
              </>
            ) })}
            {Etape_({ ici: e === 'rate', className: 'flex flex-col gap-2.5 pt-3', children: (
              <>
                {!(etape.e === 'rate' && etape.limite) && <button type="button" onClick={() => (etape.e === 'rate' && etape.refaire ? (tap(), encore.current()) : choisir(suite.reprise))} className="presse min-h-[52px] rounded-full bg-teinte-doux px-4 text-corps font-bold text-teinte-fonce">{etape.e === 'rate' && etape.refaire ? 'Réessayer' : suite.bouton}</button>}
                <button type="button" onClick={() => (tap(), donner(partiel.current ?? (lienDepart ? { lien: lienDepart } : {})))} className="presse min-h-[52px] rounded-full bg-carte px-4 text-corps font-semibold text-encre ring-1 ring-trait">Le créer à la main</button>
                {billet.current ? <p className="text-center text-note text-brume">Ton fichier restera joint.</p> : <button type="button" onClick={revenir} className="presse min-h-11 text-sous font-semibold text-teinte-fonce">Revenir au début</button>}
              </>
            ) })}
          </div>
          <input ref={photo} type="file" accept="image/*" className="hidden" onChange={choisi} />
          <input ref={pdf} type="file" accept="application/pdf" className="hidden" onChange={choisi} />
        </>
      )}
    </Sheet>,
  )
}
