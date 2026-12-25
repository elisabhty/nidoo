import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Capacitor } from '@capacitor/core'
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Hand, Lock, MessageCircleHeart, RotateCcw, Send, Sparkle, Sparkles } from 'lucide-react'
import {
  BILLETS, carnetBiscuits, cleBiscuit, cleCarnet, DEBUT_FIL, dernierBiscuit, messageBiscuit,
  msAvantMinuit, ouvrirBiscuit, preparerBoite, texteFilBiscuit, type Billet, type BiscuitOuvert,
} from '../lib/biscuits'
import { choc, select, success, tap } from '../lib/haptic'
import { partagerTexte } from '../lib/share'
import { jouer, sonBiscuit } from '../lib/sons'
import { useStore } from '../lib/store'
import { todayKey } from '../lib/util'
import { accompagnerDepli, montrerDans, Sheet } from './ui'
import './biscuits.css'

const ENTIER = './art/jeu-biscuit.webp'
const OUVERT = './art/jeu-biscuit-ouvert.webp'
// en grand, l'ombre est dans l'image (scripts/biscuits_ombre.py)
const GRAND = './art/jeu-biscuit-ombre.webp'
const FENDU = './art/jeu-biscuit-fendu-ombre.webp'
const GAUCHE = './art/jeu-biscuit-gauche-ombre.webp'
const DROITE = './art/jeu-biscuit-droite-ombre.webp'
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

/** Le biscuit du jour, pour le Rituel familial de Maison : ouvert ou non, et son billet. */
export function useBiscuitDuJour(memberId: string) {
  const { ouvert } = useRituel(memberId)
  return { billet: ouvert ? BILLETS[ouvert.fortuneIndex] : null }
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

/** Des étincelles qui jaillissent quand le biscuit s'ouvre. */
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
function Carnet({ memberId, actuel }: { memberId: string; actuel: number }) {
  const carnet = carnetBiscuits(memberId)
  const vus = new Set(carnet.vus)
  const [ouvert, setOuvert] = useState(false)
  const [lu, setLu] = useState<number | null>(null)
  const part = Math.round((vus.size / BILLETS.length) * 100)
  const boite = useRef<HTMLDivElement>(null)
  const relu = useRef<HTMLParagraphElement>(null)
  // il se déplie : la page descend avec lui, les mots sont visibles tout de suite (Elisa, 22 déc.)
  useLayoutEffect(() => (ouvert ? accompagnerDepli(boite.current) : undefined), [ouvert])
  // un mot touché sur un petit iPhone : son message, sous les mots, vient à l'écran
  useEffect(() => { if (lu !== null) montrerDans(relu.current) }, [lu])
  return (
    <div ref={boite} className="biscuit-carnet">
      <button type="button" className="presse biscuit-carnet-tete" aria-expanded={ouvert}
        onClick={() => { tap(); setOuvert(o => !o); setLu(null) }}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><BookOpen size={19} aria-hidden /></span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block font-rond text-sous font-extrabold text-encre">Mon carnet de messages</span>
          <span className="biscuit-jauge" aria-hidden><i style={{ width: `${Math.max(part, 4)}%` }} /></span>
          <span className="block text-mini font-semibold text-brume">{vus.size} sur {BILLETS.length} découverts</span>
        </span>
        <ChevronDown size={18} aria-hidden className={`shrink-0 text-brume transition-transform ${ouvert ? 'rotate-180' : ''}`} />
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
          <p ref={relu} className="biscuit-relu" aria-live="polite">
            {lu !== null ? `« ${BILLETS[lu].texte} »` : 'Touche un mot pour relire son message.'}
          </p>
        </div>
      )}
    </div>
  )
}

/** Le message, ses partages et le carnet, sous le biscuit ouvert (qui, lui, ne bouge pas). */
function Message({ billet, index, memberId, memberName, jour, anime, rejouer, apresPartage }: {
  billet: Billet; index: number; memberId: string; memberName?: string; jour: string; anime: boolean; rejouer?: () => void
  /** partagé dans le fil : la feuille peut partir */
  apresPartage?: () => void
}) {
  const { state, run } = useStore()
  const [copie, setCopie] = useState(false)
  const [manuel, setManuel] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  // partagé à l'instant : le bouton le dit tout de suite (« Partagé dans le fil »), puis la feuille s'en va (Elisa,
  // 14 déc. : « je veux qu'elle quitte : c'est bon, on passe à autre chose »)
  const [partage, setPartage] = useState(false)
  const depart = useRef(0)
  useEffect(() => () => window.clearTimeout(depart.current), [])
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
    if (!ok) return
    success()
    setPartage(true)
    // le temps de lire la coche, puis on passe à autre chose
    if (apresPartage) depart.current = window.setTimeout(apresPartage, 750)
  }
  return (
    <div className={`biscuit-message ${anime ? 'biscuit-revele' : ''}`}>
      <div ref={ticket} tabIndex={-1} className="biscuit-ticket outline-none" role="group"
        aria-label={`Ton message. ${billet.motCle}. ${billet.texte}`}>
        <span className="biscuit-motcle"><Sparkle size={13} aria-hidden className="fill-current" />{billet.motCle}</span>
        <p className="select-text text-balance font-rond text-titre3 font-extrabold text-encre">«&nbsp;{billet.texte}&nbsp;»</p>
      </div>
      {/* côte à côte (maquette d'Elisa, 18 déc.) : partager dans le fil, ou l'envoyer à quelqu'un */}
      <div className="biscuit-cote">
        {state && (
          <button type="button" className="presse ios-primary btn-desactive biscuit-partager" onClick={() => void publier()} disabled={envoi || dansLeFil || partage}
            aria-label={dansLeFil || partage ? 'Partagé dans le fil' : 'Partager dans le fil'}>
            {dansLeFil || partage ? <Check size={20} aria-hidden className={partage ? 'icone-saute' : ''} /> : <MessageCircleHeart size={20} aria-hidden />}
            <span aria-live="polite">{dansLeFil || partage ? 'Partagé' : envoi ? 'Envoi…' : 'Partager'}</span>
          </button>
        )}
        <button type="button" className={`presse biscuit-envoyer ${state ? '' : 'seul'}`} onClick={() => void envoyer()} aria-label={copie ? 'Message copié' : 'Envoyer par message'}>
          {copie ? <Check size={19} aria-hidden /> : <Send size={19} aria-hidden />}
          <span aria-live="polite">{copie ? 'Copié !' : 'Envoyer'}</span>
        </button>
      </div>
      {manuel && (
        <label className="w-full text-left text-note font-semibold">
          Copie ce texte pour l’envoyer
          <textarea readOnly autoFocus value={texte} rows={4} onFocus={e => e.currentTarget.select()}
            className="mt-1 w-full select-text rounded-2xl bg-carte p-3 text-encre" />
        </label>
      )}
      <Carnet memberId={memberId} actuel={index} />
      {rejouer && (
        <button type="button" className="presse flex min-h-11 items-center gap-1 text-mini font-semibold text-brume"
          onClick={rejouer}><RotateCcw size={13} aria-hidden />Rejouer en démo</button>
      )}
    </div>
  )
}

const calme = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Le biscuit du jour (Elisa, 12 déc. : « pas assez DA Nidoo », « l'écran d'entrée », « des sauts, des moments où l'on
 * ne voit plus le gâteau »). Deux écrans seulement : le choix, puis une scène où le biscuit reste à la même place du
 * premier coup jusqu'au message. Entier, puis fendu (les deux images posées l'une sur l'autre, en fondu : rien ne
 * se recharge), puis ses deux moitiés qui s'écartent là où il était ; le message sort dessous.
 */
function Partie({ memberId, memberName, jour, dernier, simulation, rejouer, apresPartage }: {
  memberId: string; memberName?: string; jour: string; dernier: BiscuitOuvert | null; simulation: boolean
  rejouer?: () => void; apresPartage?: () => void
}) {
  const [boite] = useState(() => preparerBoite(dernier?.fortuneIndex))
  const [choix, setChoix] = useState<number | null>(null)
  const [pris, setPris] = useState<number | null>(null)
  const [etape, setEtape] = useState<0 | 1 | 2 | 3>(0)
  const [demo, setDemo] = useState<number | null>(null)
  const zone = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const minuteurs = useRef<number[]>([])
  const index = simulation ? demo : dernier?.date === jour ? dernier.fortuneIndex : null
  const termine = index != null
  // le message est connu dès le choix : il sort du biscuit au dernier coup, sans attendre l'enregistrement
  const billetIndex = index ?? (choix !== null && etape === 3 ? boite[choix] : null)
  const ouvert = billetIndex != null

  useEffect(() => () => minuteurs.current.forEach(t => window.clearTimeout(t)), [])
  // décompressées pendant qu'on choisit : le biscuit est là dès la première image de la scène
  useEffect(() => { for (const src of [GRAND, FENDU, GAUCHE, DROITE]) { const i = new Image(); i.src = src; void i.decode?.().catch(() => undefined) } }, [])
  useEffect(() => {
    if (choix === null) return
    zone.current?.closest('.nidoo-sheet-scroll')?.scrollTo(0, 0)
    bouton.current?.focus({ preventScroll: true })
  }, [choix])
  const plusTard = (fn: () => void, ms: number) => { minuteurs.current.push(window.setTimeout(fn, calme() ? 0 : ms)) }

  const choisir = (i: number) => {
    if (pris !== null) return
    select()
    jouer('choix', 0.4)
    setPris(i)
    plusTard(() => { setChoix(i); setPris(null) }, 380)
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
    success()
    setEtape(3)
    plusTard(() => {
      if (simulation) setDemo(boite[choix])
      else {
        ouvrirBiscuit(memberId, choix, boite[choix], jour)
        window.dispatchEvent(new Event(CHANGEMENT))
      }
    }, 700)
  }

  if (!termine && choix === null)
    return (
      <div className="biscuit-jeu" ref={zone}>
        <div className="biscuit-choix">
          <img className="biscuit-panda" src="./art/jeu-biscuit-panda-ombre.webp" alt="" />
          <div className="biscuit-plateau">
            {/* c'est Panda qui parle (les mots d'Elisa, 25 déc.) ; son étincelle est dessinée, comme celles du biscuit ouvert */}
            <h3 className="text-balance font-rond text-titre2 text-encre">Fais confiance à ton <span className="whitespace-nowrap">intuition <Sparkles size={20} strokeWidth={1.8} className="inline-block -translate-y-[2px] fill-amber-300 text-amber-400" aria-hidden /></span></h3>
            <p className="mt-1.5 text-balance text-sous text-brume">Hihi, j’ai glissé un petit mot dans chaque biscuit… Lequel t’appelle&nbsp;?</p>
            <div className={`biscuit-boite ${pris !== null ? 'a-choisi' : ''}`}>
              {boite.map((numero, i) => (
                <button key={numero} type="button" aria-label={`Choisir le biscuit ${i + 1} sur 6`}
                  className={pris === i ? 'pris' : undefined} style={{ '--i': i } as CSSProperties} onClick={() => choisir(i)}>
                  <img src={ENTIER} alt="" style={{ rotate: `${ANGLES[i]}deg` }} />
                </button>
              ))}
            </div>
          </div>
          <p className="biscuit-puce"><Clock size={15} aria-hidden />Un biscuit par jour</p>
        </div>
      </div>
    )

  const anime = choix !== null
  return (
    <div className="biscuit-jeu" ref={zone}>
      <div className="biscuit-scene-page">
        {/* la même hauteur avant et après : rien ne saute quand le biscuit s'ouvre */}
        <div className="biscuit-haut">
          {ouvert ? (
            <p className="biscuit-surtitre">Ton message</p>
          ) : (
            <button type="button" className="presse flex min-h-11 items-center gap-1 text-sous font-bold text-teinte-fonce disabled:opacity-40"
              disabled={etape > 0} onClick={() => { tap(); setChoix(null); setEtape(0) }}>
              <ChevronLeft size={18} aria-hidden />Changer de biscuit
            </button>
          )}
        </div>
        <button type="button" ref={bouton} disabled={ouvert} onClick={craquer}
          className={`biscuit-scene force-${ouvert ? 3 : etape} ${ouvert ? 'est-ouvert' : ''} ${ouvert && anime ? 'vient-de-souvrir' : ''}`}
          aria-label={ouvert ? 'Biscuit ouvert' : `Craquer le biscuit, coup ${Math.min(etape + 1, 3)} sur 3`}>
          <span className="biscuit-halo" aria-hidden />
          <span className="biscuit-entier" aria-hidden>
            <span className="biscuit-secousse" key={etape}>
              <img src={GRAND} alt="" decoding="sync" />
              <img src={FENDU} alt="" decoding="sync" className="biscuit-fendu" />
              {etape === 1 && (
                <svg className="absolute inset-0 h-full w-full" viewBox="0 0 586 419" preserveAspectRatio="xMidYMid meet" aria-hidden>
                  <path className="biscuit-fissure" d="M295 40l12 36-14 22 28 24-10 30 28 18-12 34 20 36" fill="none" stroke="#833308" strokeWidth="6" strokeLinejoin="round" />
                </svg>
              )}
              {etape > 0 && etape < 3 && <Miettes etape={etape} />}
            </span>
          </span>
          <span className="biscuit-moities" aria-hidden>
            {/* le petit papier, entre les deux moitiés (maquette d'Elisa, 18 déc.) */}
            <span className="biscuit-papier" />
            <img src={GAUCHE} alt="" decoding="sync" />
            <img src={DROITE} alt="" decoding="sync" />
          </span>
          {ouvert && <span className="biscuit-scintille" aria-hidden><i>✦</i><i>✦</i><b /><b /><b /><b /></span>}
          {ouvert && anime && <Etincelles />}
          {ouvert && anime && <Miettes etape={3} />}
          {!ouvert && etape === 0 && <span className="biscuit-onde" aria-hidden />}
        </button>
        {ouvert ? (
          <Message billet={BILLETS[billetIndex]} index={billetIndex} memberId={memberId} memberName={memberName} jour={jour}
            anime={anime} rejouer={termine ? rejouer : undefined} apresPartage={apresPartage} />
        ) : (
          <div className="biscuit-consignes">
            <span className="biscuit-coups" aria-hidden>
              {[1, 2, 3].map(n => <i key={n} className={etape >= n ? 'fait' : ''} />)}
            </span>
            <p aria-live="polite" className="font-rond text-titre3 text-encre">{CONSIGNES[etape]}</p>
            <p className={`biscuit-astuce ${etape > 0 ? 'invisible' : ''}`}><Hand size={16} aria-hidden />Tape directement sur le biscuit</p>
          </div>
        )}
      </div>
    </div>
  )
}

export function BoiteFortuneCookies({ memberId = 'famille', memberName, onClose }: {
  memberId?: string; memberName?: string; onClose?: () => void
}) {
  const { jour, dernier } = useRituel(memberId)
  const [essai, setEssai] = useState(0)
  // le message partagé dans le fil : la feuille redescend en douceur, puis s'en va
  const [ferme, setFerme] = useState(false)
  const depart = useRef(0)
  useEffect(() => () => window.clearTimeout(depart.current), [])
  const partir = onClose ? () => {
    setFerme(true)
    depart.current = window.setTimeout(onClose, 340)
  } : undefined
  const jeu = (
    <Partie key={`${memberId}-${jour}-${essai}`} memberId={memberId} memberName={memberName}
      jour={jour} dernier={dernier} simulation={essai > 0}
      rejouer={import.meta.env.MODE === 'demo' ? () => setEssai(e => e + 1) : undefined} apresPartage={partir} />
  )
  return onClose ? <Sheet title="Biscuit porte-bonheur" tall ferme={ferme} onClose={onClose}>{jeu}</Sheet> : jeu
}
