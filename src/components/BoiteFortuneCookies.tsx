import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Capacitor } from '@capacitor/core'
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Flame, Hand, Lock, MessageCircleHeart, RotateCcw, Share2, Sparkle, Star } from 'lucide-react'
import {
  BILLETS, carnetBiscuits, cleBiscuit, cleCarnet, DEBUT_FIL, decompteBiscuit, dernierBiscuit, messageBiscuit,
  msAvantMinuit, ouvrirBiscuit, preparerBoite, serieBiscuits, texteFilBiscuit, type Billet, type BiscuitOuvert,
} from '../lib/biscuits'
import { choc, select, success, tap } from '../lib/haptic'
import { partagerTexte } from '../lib/share'
import { jouer, sonBiscuit } from '../lib/sons'
import { useStore } from '../lib/store'
import { todayKey } from '../lib/util'
import { Sheet } from './ui'
import './biscuits.css'

const ENTIER = './art/jeu-biscuit.webp'
const FENDU = './art/jeu-biscuit-fendu.webp'
const OUVERT = './art/jeu-biscuit-ouvert.webp'
const CHANGEMENT = 'nidoo-biscuit'
const ANGLES = [-8, 4, -15, 13, -5, 9]
const CONSIGNES = ['Trois petits coups pour l’ouvrir', 'Il se fissure… encore !', 'Dernier coup, vas-y !', 'Il s’ouvre…']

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
      if (!e.key || e.key === cleBiscuit(memberId) || e.key === cleCarnet(memberId)) actualiser()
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
  const { ouvert, jour } = useRituel(memberId)
  const serie = serieBiscuits(carnetBiscuits(memberId).jours, jour)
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
      {serie > 1 && (
        <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-white/80 px-2 py-0.5 text-mini font-extrabold text-[#d9480f]"
          aria-label={`${serie} jours d’affilée`}><Flame size={13} fill="currentColor" aria-hidden />{serie}</span>
      )}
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
    <p className="flex items-center justify-center gap-1.5 text-note text-[#7a4a5e]">
      <Clock size={15} aria-hidden />
      <span>Prochain biscuit dans <strong className="whitespace-nowrap tabular-nums text-[#43142f]">{temps}</strong></span>
    </p>
  )
}

/** Des étincelles qui jaillissent quand le billet sort du biscuit. */
function Etincelles() {
  return (
    <span aria-hidden className="biscuit-etincelles">
      {Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2 + (i % 2) * 0.2
        const loin = 70 + (i * 37 % 60)
        return <i key={i} style={{ '--x': `${Math.cos(angle) * loin}px`, '--y': `${Math.sin(angle) * loin * 0.8}px`, '--d': `${(i % 4) * 40}ms` } as CSSProperties} />
      })}
    </span>
  )
}

/** Le carnet : chaque message découvert, les autres encore cachés. */
function Carnet({ memberId, jour, actuel }: { memberId: string; jour: string; actuel: number }) {
  const carnet = carnetBiscuits(memberId)
  const serie = serieBiscuits(carnet.jours, jour)
  const vus = new Set(carnet.vus)
  const [ouvert, setOuvert] = useState(false)
  const [lu, setLu] = useState<number | null>(null)
  const part = Math.round((vus.size / BILLETS.length) * 100)
  return (
    <div className="biscuit-carnet">
      <button type="button" className="presse biscuit-carnet-tete" aria-expanded={ouvert}
        onClick={() => { tap(); setOuvert(o => !o); setLu(null) }}>
        <BookOpen size={20} aria-hidden className="shrink-0 text-[#b3263b]" />
        <span className="min-w-0 flex-1 text-left">
          <span className="block font-rond text-sous font-extrabold">Mon carnet de messages</span>
          <span className="biscuit-jauge" aria-hidden><i style={{ width: `${Math.max(part, 4)}%` }} /></span>
          <span className="block text-mini font-semibold text-[#7a4a5e]">{vus.size} sur {BILLETS.length} découverts</span>
        </span>
        {serie > 1 && (
          <span className="biscuit-serie" aria-label={`${serie} jours d’affilée`}>
            <Flame size={14} aria-hidden fill="currentColor" />{serie}
          </span>
        )}
        <ChevronDown size={18} aria-hidden className={`shrink-0 transition-transform ${ouvert ? 'rotate-180' : ''}`} />
      </button>
      {ouvert && (
        <div className="biscuit-carnet-corps">
          <div className="biscuit-cases" role="list">
            {BILLETS.map((b, i) => vus.has(i) ? (
              <button key={i} type="button" role="listitem" aria-pressed={lu === i}
                className={`biscuit-case vu ${lu === i ? 'choisie' : ''} ${i === actuel ? 'du-jour' : ''}`}
                onClick={() => { select(); setLu(l => l === i ? null : i) }}>{b.motCle}</button>
            ) : (
              <span key={i} role="listitem" className="biscuit-case" aria-label="Message pas encore découvert">
                <Lock size={12} aria-hidden />
              </span>
            ))}
          </div>
          <p className="biscuit-relu" aria-live="polite">
            {lu !== null ? `« ${BILLETS[lu].texte} »` : 'Touche un mot pour relire son message. Un nouveau biscuit chaque jour.'}
          </p>
        </div>
      )}
    </div>
  )
}

function Resultat({ billet, index, memberId, memberName, jour, anime, rejouer }: {
  billet: Billet; index: number; memberId: string; memberName?: string; jour: string; anime: boolean; rejouer?: () => void
}) {
  const { state, run } = useStore()
  const [copie, setCopie] = useState(false)
  const [manuel, setManuel] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const texte = messageBiscuit(billet, memberName)
  const ticket = useRef<HTMLDivElement>(null)
  const dansLeFil = !!state?.moments.some(m => m.member_id === memberId && !m.reply_to && !!m.body?.startsWith(DEBUT_FIL)
    && m.body.includes(billet.texte) && todayKey(new Date(m.created_at)) === jour)
  useEffect(() => {
    if (anime) ticket.current?.focus({ preventScroll: true })
  }, [anime])
  useEffect(() => {
    if (!copie) return
    const timer = window.setTimeout(() => setCopie(false), 2500)
    return () => window.clearTimeout(timer)
  }, [copie])
  const envoyer = async () => {
    tap()
    const resultat = await partagerTexte(texte)
    setCopie(resultat === 'copie')
    setManuel(resultat === 'annule' && !Capacitor.isNativePlatform() && !navigator.share)
  }
  const publier = async () => {
    if (!state || envoi || dansLeFil) return
    tap()
    setEnvoi(true)
    const ok = await run(a => a.postMoment(state.family.id, memberId, { body: texteFilBiscuit(billet) }), 'Ton biscuit est dans le fil')
    setEnvoi(false)
    if (ok) success()
  }
  return (
    <div className={`biscuit-resultat ${anime ? 'biscuit-revele' : ''}`}>
      <p className="biscuit-surtitre">Ton message du jour</p>
      <div className="biscuit-ouvert" aria-hidden>
        <img src={OUVERT} alt="" />
        <img src={OUVERT} alt="" />
        {anime && <Etincelles />}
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
          {billet.numeros.map((n, i) => <span className="biscuit-numero" key={n} style={{ '--i': i } as CSSProperties}>{n}</span>)}
        </div>
      </div>
      <div className="biscuit-actions">
        {state && (
          <button type="button" className="presse biscuit-action" onClick={() => void publier()}
            disabled={envoi || dansLeFil} aria-live="polite">
            {dansLeFil ? <Check size={21} aria-hidden /> : <MessageCircleHeart size={21} aria-hidden />}
            {dansLeFil ? 'Partagé dans le fil' : envoi ? 'Envoi…' : 'Partager dans le fil'}
          </button>
        )}
        {manuel ? (
          <label className="w-full text-note font-semibold">
            Copie ce texte pour l’envoyer
            <textarea readOnly autoFocus value={texte} rows={4} onFocus={e => e.currentTarget.select()}
              className="mt-1 w-full select-text rounded-2xl bg-carte p-3 text-encre" />
          </label>
        ) : (
          <button type="button" className={`presse ${state ? 'biscuit-action-douce' : 'biscuit-action'}`}
            onClick={() => void envoyer()} aria-live="polite">
            {copie ? <Check size={18} aria-hidden /> : <Share2 size={18} aria-hidden />}
            {copie ? 'Message copié !' : 'Envoyer par message'}
          </button>
        )}
      </div>
      <Carnet memberId={memberId} jour={jour} actuel={index} />
      <ProchainBiscuit />
      {rejouer && (
        <button type="button" className="presse flex min-h-11 items-center gap-1 text-mini font-semibold text-brume"
          onClick={rejouer}><RotateCcw size={13} aria-hidden />Rejouer en démo</button>
      )}
    </div>
  )
}

const calme = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function Partie({ memberId, memberName, jour, dernier, simulation, rejouer }: {
  memberId: string; memberName?: string; jour: string; dernier: BiscuitOuvert | null; simulation: boolean
  rejouer?: () => void
}) {
  const [boite] = useState(() => preparerBoite(dernier?.fortuneIndex))
  const [choix, setChoix] = useState<number | null>(null)
  const [pris, setPris] = useState<number | null>(null)
  const [etape, setEtape] = useState<0 | 1 | 2 | 3>(0)
  const [demo, setDemo] = useState<number | null>(null)
  const zone = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const selection = useRef<number | null>(null)
  const minuteurs = useRef<number[]>([])
  const index = simulation ? demo : dernier?.date === jour ? dernier.fortuneIndex : null
  const termine = index != null

  useEffect(() => () => minuteurs.current.forEach(t => window.clearTimeout(t)), [])
  useEffect(() => {
    zone.current?.closest('.nidoo-sheet-scroll')?.scrollTo(0, 0)
    if (selection.current !== null && !termine) bouton.current?.focus({ preventScroll: true })
  }, [choix, termine])
  const plusTard = (fn: () => void, ms: number) => { minuteurs.current.push(window.setTimeout(fn, calme() ? 0 : ms)) }

  const choisir = (i: number) => {
    if (pris !== null) return
    select()
    jouer('choix', 0.4)
    selection.current = i
    setPris(i)
    plusTard(() => { setChoix(i); setPris(null) }, 430)
  }
  const craquer = () => {
    if (choix === null || termine || etape === 3) return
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
    choc()
    setEtape(3)
    plusTard(() => {
      success()
      if (simulation) setDemo(boite[choix])
      else {
        ouvrirBiscuit(memberId, choix, boite[choix], jour)
        window.dispatchEvent(new Event(CHANGEMENT))
      }
    }, 520)
  }

  return (
    <div className="biscuit-jeu" ref={zone}>
      <div className="biscuit-etoiles" aria-hidden>
        <Star fill="currentColor" /><Sparkle /><Sparkle /><Star fill="currentColor" /><Sparkle /><Sparkle />
      </div>
      {termine ? (
        <Resultat billet={BILLETS[index]} index={index} memberId={memberId} memberName={memberName} jour={jour}
          anime={choix !== null} rejouer={rejouer} />
      ) : choix === null ? (
        <div className="biscuit-choix">
          <h3 className="biscuit-titre">Biscuits<br />porte-bonheur</h3>
          <p className="max-w-[19em] text-balance text-corps font-medium">Six biscuits, six messages. Fie-toi à ton instinct&nbsp;: lequel t’appelle&nbsp;?</p>
          <div className="biscuit-coffret">
            <img className="biscuit-panda" src="./art/jeu-biscuit-panda.webp" alt="" />
            <div className="biscuit-ruban" aria-hidden>Maison Nidoo</div>
            <div className={`biscuit-boite ${pris !== null ? 'a-choisi' : ''}`}>
              {boite.map((numero, i) => (
                <button key={numero} type="button" aria-label={`Choisir le biscuit n° ${i + 1}`}
                  className={pris === i ? 'pris' : undefined} style={{ '--i': i } as CSSProperties}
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
          <div className="flex w-full items-center justify-start">
            <button type="button" className="presse flex min-h-11 items-center gap-1 text-sous font-bold disabled:opacity-40"
              disabled={etape === 3} onClick={() => { tap(); setChoix(null); setEtape(0) }}>
              <ChevronLeft size={18} aria-hidden />Changer de biscuit
            </button>
          </div>
          <h3 className="biscuit-titre">Biscuit n° {choix + 1}</h3>
          <button type="button" ref={bouton} className={`biscuit-grand force-${etape}`} onClick={craquer}
            aria-label={`Craquer le biscuit n° ${choix + 1}, coup ${Math.min(etape + 1, 3)} sur 3`}>
            <span className="biscuit-coque" key={etape}>
              <img src={etape >= 2 ? FENDU : ENTIER} alt="" />
              {etape === 1 && (
                <svg className="absolute inset-0 w-full" viewBox="0 0 300 215" aria-hidden>
                  <path className="biscuit-fissure" d="M151 12l6 18-7 11 14 12-5 15 14 9-6 17 10 18" fill="none" stroke="#833308" strokeWidth="3" strokeLinejoin="round" />
                </svg>
              )}
              {etape > 0 && <Miettes etape={Math.min(etape, 2)} />}
            </span>
            {etape === 0 && <span className="biscuit-onde" aria-hidden />}
            {etape === 3 && <span className="biscuit-eclat" aria-hidden />}
          </button>
          <div className="flex w-full flex-col items-center gap-3">
            <span className="biscuit-coups" aria-hidden>
              {[1, 2, 3].map(n => <i key={n} className={etape >= n ? 'fait' : ''} />)}
            </span>
            <p aria-live="polite" className="font-rond text-titre3 font-extrabold">{CONSIGNES[etape]}</p>
            <p className={`biscuit-astuce ${etape > 0 ? 'invisible' : ''}`}><Hand size={17} aria-hidden />Tape directement sur le biscuit</p>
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
