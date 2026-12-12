import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Capacitor } from '@capacitor/core'
import { Check, ChevronLeft, ChevronRight, Clock, RotateCcw, Share2, Sparkle, Star } from 'lucide-react'
import {
  BILLETS, cleBiscuit, decompteBiscuit, dernierBiscuit, messageBiscuit,
  msAvantMinuit, ouvrirBiscuit, preparerBoite, type Billet, type BiscuitOuvert,
} from '../lib/biscuits'
import { choc, select, success, tap } from '../lib/haptic'
import { partagerTexte } from '../lib/share'
import { sonBiscuit } from '../lib/sons'
import { todayKey } from '../lib/util'
import { Sheet } from './ui'
import './biscuits.css'

const ENTIER = './art/jeu-biscuit.webp'
const FENDU = './art/jeu-biscuit-fendu.webp'
const OUVERT = './art/jeu-biscuit-ouvert.webp'
const CHANGEMENT = 'nidoo-biscuit'
const ANGLES = [-8, 4, -15, 13, -5, 9]
const CONSIGNES = ['Touche le biscuit trois fois', 'Il se fissure…', 'Encore un coup…']

/** La carte et la boîte suivent le même jour local, même en revenant d'une mise en veille. */
function useRituel(memberId: string) {
  const [etat, setEtat] = useState(() => ({ jour: todayKey(), dernier: dernierBiscuit(memberId) }))
  useEffect(() => {
    let timer: number
    const actualiser = () => {
      setEtat({ jour: todayKey(), dernier: dernierBiscuit(memberId) })
      window.clearTimeout(timer)
      timer = window.setTimeout(actualiser, msAvantMinuit())
    }
    const autreOnglet = (e: StorageEvent) => {
      if (!e.key || e.key === cleBiscuit(memberId)) actualiser()
    }
    actualiser()
    window.addEventListener('storage', autreOnglet)
    window.addEventListener(CHANGEMENT, actualiser)
    window.addEventListener('focus', actualiser)
    document.addEventListener('visibilitychange', actualiser)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('storage', autreOnglet)
      window.removeEventListener(CHANGEMENT, actualiser)
      window.removeEventListener('focus', actualiser)
      document.removeEventListener('visibilitychange', actualiser)
    }
  }, [memberId])
  return { ...etat, ouvert: etat.dernier?.date === etat.jour ? etat.dernier : null }
}

export function CarteBiscuits({ memberId, onOpen }: { memberId: string; onOpen: () => void }) {
  const { ouvert } = useRituel(memberId)
  return (
    <button type="button" onClick={() => { tap(); onOpen() }}
      className="presse mx-4 mt-3 flex w-[calc(100%-2rem)] items-center gap-3 rounded-[26px] bg-[linear-gradient(145deg,#fff5d9,#ffe8dc)] p-3.5 text-left shadow-carte">
      <span className="relative grid h-14 w-14 shrink-0 place-items-center">
        <img src={ouvert ? OUVERT : ENTIER} className="-rotate-12 drop-shadow-md" alt="" />
        <Sparkle className="absolute -top-0.5 right-0 fill-amber-300 text-amber-500" size={14} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-rond text-titre3 text-encre">Biscuits porte-bonheur</span>
        <span className={`block text-note ${ouvert ? 'text-brume' : 'font-semibold text-teinte'}`}>
          {ouvert ? 'Relire ton message du jour' : 'Choisis ton biscuit du jour'}
        </span>
      </span>
      <ChevronRight className="shrink-0 text-brume" size={18} aria-hidden />
    </button>
  )
}

function Miettes({ etape }: { etape: number }) {
  return (
    <span aria-hidden className="biscuit-miettes">
      {Array.from({ length: 4 + etape * 4 }, (_, i) => (
        <i key={i} style={{
          '--x': `${(i % 2 ? 1 : -1) * (18 + i * 31 % 101)}px`,
          '--y': `${-24 - i * 13 % 44}px`,
          '--sol': `${24 + i * 29 % 45}px`,
        } as CSSProperties} />
      ))}
    </span>
  )
}

function ProchainBiscuit() {
  const [temps, setTemps] = useState(decompteBiscuit)
  useEffect(() => {
    const timer = window.setInterval(() => setTemps(decompteBiscuit()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <p className="flex items-center justify-center gap-1.5 text-note">
      <Clock size={16} aria-hidden />
      <span>Prochain biscuit dans <strong className="whitespace-nowrap tabular-nums">{temps}</strong></span>
    </p>
  )
}

function Resultat({ billet, memberName, anime, rejouer }: {
  billet: Billet; memberName?: string; anime: boolean; rejouer?: () => void
}) {
  const [copie, setCopie] = useState(false)
  const [manuel, setManuel] = useState(false)
  const texte = messageBiscuit(billet, memberName)
  const ticket = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (anime) ticket.current?.focus({ preventScroll: true })
  }, [anime])
  useEffect(() => {
    if (!copie) return
    const timer = window.setTimeout(() => setCopie(false), 2500)
    return () => window.clearTimeout(timer)
  }, [copie])
  const partager = async () => {
    tap()
    const resultat = await partagerTexte(texte)
    setCopie(resultat === 'copie')
    setManuel(resultat === 'annule' && !Capacitor.isNativePlatform() && !navigator.share)
  }
  return (
    <div className={`biscuit-resultat ${anime ? 'biscuit-revele' : ''}`}>
      <div className="biscuit-ouvert" aria-hidden>
        <img src={OUVERT} alt="" />
        <img src={OUVERT} alt="" />
        {anime && <Miettes etape={3} />}
      </div>
      <div ref={ticket} tabIndex={-1} className="biscuit-ticket outline-none" role="group"
        aria-label={`Ton message du jour. ${billet.motCle}. ${billet.texte} Numéros porte-bonheur, ${billet.numeros.join(', ')}`}>
        <h3 className="flex items-center justify-center gap-3 font-rond text-titre2 font-extrabold text-[#b3263b]">
          <Star size={15} fill="currentColor" aria-hidden />{billet.motCle}<Star size={15} fill="currentColor" aria-hidden />
        </h3>
        <p className="select-text text-balance font-rond text-titre3 font-extrabold">«&nbsp;{billet.texte}&nbsp;»</p>
        <div className="biscuit-numeros">
          <span className="sr-only">Numéros porte-bonheur</span>
          {billet.numeros.map(n => <span className="biscuit-numero" key={n}>{n}</span>)}
        </div>
      </div>
      {manuel ? (
        <label className="w-full text-note font-semibold">
          Copie ce texte pour le partager
          <textarea readOnly autoFocus value={texte} rows={4} onFocus={e => e.currentTarget.select()}
            className="mt-1 w-full select-text rounded-2xl bg-carte p-3 text-encre" />
        </label>
      ) : (
        <button type="button" className="presse biscuit-action" onClick={() => void partager()} aria-live="polite">
          {copie ? <Check size={21} aria-hidden /> : <Share2 size={20} aria-hidden />}
          {copie ? 'Message copié !' : 'Partager à la famille'}
        </button>
      )}
      <ProchainBiscuit />
      {rejouer && (
        <button type="button" className="presse flex items-center gap-1 text-mini font-semibold text-brume"
          onClick={rejouer}><RotateCcw size={13} aria-hidden />Rejouer en démo</button>
      )}
    </div>
  )
}

function Partie({ memberId, memberName, jour, dernier, simulation, rejouer }: {
  memberId: string; memberName?: string; jour: string; dernier: BiscuitOuvert | null; simulation: boolean
  rejouer?: () => void
}) {
  const [boite] = useState(() => preparerBoite(dernier?.fortuneIndex))
  const [choix, setChoix] = useState<number | null>(null)
  const [etape, setEtape] = useState<0 | 1 | 2>(0)
  const [demo, setDemo] = useState<number | null>(null)
  const zone = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const selection = useRef<number | null>(null)
  const index = simulation ? demo : dernier?.date === jour ? dernier.fortuneIndex : null
  const termine = index != null

  useEffect(() => {
    zone.current?.closest('.nidoo-sheet-scroll')?.scrollTo(0, 0)
    if (selection.current !== null && !termine) bouton.current?.focus({ preventScroll: true })
  }, [choix, termine])

  const choisir = (i: number) => {
    select()
    selection.current = i
    setChoix(i)
  }
  const craquer = () => {
    if (choix === null || termine) return
    if (todayKey() !== jour) {
      window.dispatchEvent(new Event(CHANGEMENT))
      return
    }
    const coup = etape === 0 ? 1 : etape === 1 ? 2 : 3
    sonBiscuit(coup)
    if (coup !== 3) {
      if (coup === 1) tap()
      else choc()
      setEtape(coup)
      return
    }
    success()
    if (simulation) setDemo(boite[choix])
    else {
      ouvrirBiscuit(memberId, choix, boite[choix], jour)
      window.dispatchEvent(new Event(CHANGEMENT))
    }
  }

  return (
    <div className="biscuit-jeu" ref={zone}>
      <div className="biscuit-etoiles" aria-hidden>
        <Star fill="currentColor" /><Sparkle /><Sparkle /><Star fill="currentColor" /><Sparkle /><Sparkle />
      </div>
      {termine ? (
        <Resultat billet={BILLETS[index]} memberName={memberName} anime={choix !== null} rejouer={rejouer} />
      ) : choix === null ? (
        <div className="biscuit-choix">
          <h3 className="biscuit-titre">Biscuits<br />porte-bonheur</h3>
          <p className="max-w-[19em] text-balance text-corps font-medium">Choisis un biscuit pour découvrir ton message du jour.</p>
          <div className="biscuit-coffret">
            <img className="biscuit-panda" src="./art/jeu-biscuit-panda.webp" alt="" />
            <div className="biscuit-ruban" aria-hidden>Maison Nidoo</div>
            <div className="biscuit-boite">
              {boite.map((numero, i) => (
                <button key={numero} type="button" aria-label={`Choisir le biscuit n° ${i + 1}`}
                  ref={i === selection.current ? bouton : undefined} onClick={() => choisir(i)}>
                  <img src={ENTIER} alt="" style={{ rotate: `${ANGLES[i]}deg` }} />
                  <span>N° {i + 1}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="flex items-center justify-center gap-2 text-note font-semibold"><Clock size={17} aria-hidden />Un biscuit par jour</p>
        </div>
      ) : (
        <div className="biscuit-craquage">
          <div className="flex w-full items-center justify-between gap-2">
            <button type="button" className="presse flex min-h-11 items-center gap-1 text-sous font-bold"
              onClick={() => { tap(); setChoix(null); setEtape(0) }}>
              <ChevronLeft size={18} aria-hidden />Changer de biscuit
            </button>
            <span className="flex gap-1.5" aria-hidden>
              {[1, 2, 3].map(n => <i key={n} className={`h-3 w-3 rounded-full ${etape >= n ? 'bg-teinte' : 'bg-teinte/20'}`} />)}
            </span>
          </div>
          <h3 className="biscuit-titre">Biscuit n° {choix + 1}</h3>
          <button type="button" ref={bouton} className="biscuit-grand" onClick={craquer}
            aria-label={`Craquer le biscuit n° ${choix + 1}, coup ${etape + 1} sur 3`}>
            <span className="biscuit-coque" key={etape}>
              <img src={etape === 2 ? FENDU : ENTIER} alt="" />
              {etape === 1 && (
                <svg className="absolute inset-0 w-full" viewBox="0 0 300 215" aria-hidden>
                  <path d="M151 12l6 18-7 11 14 12-5 15 14 9-6 17 10 18" fill="none" stroke="#833308" strokeWidth="3" strokeLinejoin="round" />
                </svg>
              )}
              {etape > 0 && <Miettes etape={etape} />}
            </span>
          </button>
          <div className="flex w-full flex-col items-center gap-4">
            <p aria-live="polite" className="font-rond text-titre3 font-extrabold">{CONSIGNES[etape]}</p>
            <button type="button" className="presse biscuit-action" onClick={craquer}>Craquer le biscuit</button>
            <p className="text-note font-semibold">Étape {etape} sur 3</p>
          </div>
        </div>
      )}
    </div>
  )
}

export function BoiteFortuneCookies({ memberId = 'famille', memberName, onClose }: {
  memberId?: string; memberName?: string; onClose?: () => void
}) {
  const { jour, dernier } = useRituel(memberId)
  const [essai, setEssai] = useState(0)
  const jeu = (
    <Partie key={`${memberId}-${jour}-${essai}`} memberId={memberId} memberName={memberName}
      jour={jour} dernier={dernier} simulation={essai > 0}
      rejouer={import.meta.env.MODE === 'demo' ? () => setEssai(e => e + 1) : undefined} />
  )
  return onClose ? <Sheet title="Rituel du jour" tall onClose={onClose}>{jeu}</Sheet> : jeu
}
