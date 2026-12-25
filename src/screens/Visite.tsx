// « Découvrir Nidoo » (Elisa, 25 déc. : « éviter que l'utilisateur quitte l'application pendant l'attente ») : la maison de
// démonstration, la vraie appli avec une famille inventée. Une bannière le dit, toujours là. Rien ne sort d'ici (lib/visite.ts).
// On peut y jouer, et y refaire son personnage : il nous suit devant la porte, puis dans la maison (lib/persoAttente.ts). À la
// place de « Compte », l'onglet « Ma demande » ramène devant la porte ; si on m'ouvre pendant la visite, la bannière l'annonce,
// la nuit tombe doucement, et ma vraie maison prend la place toute seule.
import { CalendarDays, Gift, House, KeyRound, MessageCircleHeart } from 'lucide-react'
import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { PersonnageSheet } from '../components/monPersonnage'
import { Incoming } from '../components/sheets'
import { demanderPhoto } from '../lib/demandes'
import { animationsCalmes, coeurs } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import { note } from '../lib/sons'
import { StoreVisite, useHome } from '../lib/store'
import type { HouseType, Member } from '../lib/types'
import { DIRE_EN_VISITE, direEnVisite, surAcceptation } from '../lib/visite'
import FilFamilial from './FilFamilial'
import Home from './Home'
import Organize from './Organize'
import Wishlist from './Wishlist'
import './visite.css'

type Onglet = 'maison' | 'fil' | 'organiser' | 'envies'
const ONGLETS: { key: Onglet; label: string; icon: typeof House }[] = [
  { key: 'maison', label: 'Maison', icon: House },
  { key: 'fil', label: 'Fil', icon: MessageCircleHeart },
  { key: 'organiser', label: 'Organiser', icon: CalendarDays },
  { key: 'envies', label: 'Wishlist', icon: Gift },
]
const PLUS_TARD = 'Tu auras ça dans ta vraie maison'

export default function Visite({ moi, maison, reponse, onPerso, onRetour }: {
  moi: { displayName: string; avatar: string; color: string }
  /** la même que celle devant laquelle on attend */ maison: HouseType
  /** ma demande a reçu une réponse (elle n'est pas acceptée) : l'onglet le signale */ reponse: boolean
  /** j'ai refait mon personnage ici */ onPerso: (m: Member) => void
  onRetour: () => void
}) {
  return <Filet onRetour={onRetour}><StoreVisite moi={moi} maison={maison} onPerso={onPerso}><Pieces maison={maison} reponse={reponse} onRetour={onRetour} /></StoreVisite></Filet>
}

/** Un écran de la visite qui se casse ne bloque personne : on revient devant la porte. */
class Filet extends Component<{ onRetour: () => void; children: ReactNode }, { casse: boolean }> {
  state = { casse: false }
  static getDerivedStateFromError() { return { casse: true } }
  componentDidCatch() { this.props.onRetour() }
  render() { return this.state.casse ? null : this.props.children }
}

function Pieces({ maison, reponse, onRetour }: { maison: HouseType; reponse: boolean; onRetour: () => void }) {
  const { state } = useHome()
  const [onglet, setOnglet] = useState<Onglet>('maison')
  const [vus, setVus] = useState<Onglet[]>(['maison'])
  const [publication, setPublication] = useState<string | null>(null)
  const [recus, setRecus] = useState(false)
  const [perso, setPerso] = useState(false)
  const pieces = useRef<HTMLDivElement>(null)
  const aller = (o: Onglet) => {
    // le même onglet : on remonte en haut
    if (o === onglet) [...pieces.current?.querySelectorAll<HTMLElement>(`[data-tab="${o}"] .no-bar`) ?? []].find((e) => e.scrollTop > 0)?.scrollTo({ top: 0, behavior: 'smooth' })
    setPublication(null)
    setVus((v) => (v.includes(o) ? v : [...v, o]))
    setOnglet(o)
  }
  // la bannière, toujours là ; un mot prend la place de sa phrase un instant, quand quelque chose ne peut pas partir d'ici
  const [mot, setMot] = useState<string | null>(null)
  useEffect(() => {
    let t = 0
    const dire = (e: Event) => {
      setMot((e as CustomEvent<string>).detail)
      window.clearTimeout(t)
      t = window.setTimeout(() => setMot(null), 3200)
    }
    window.addEventListener(DIRE_EN_VISITE, dire)
    return () => { window.removeEventListener(DIRE_EN_VISITE, dire); window.clearTimeout(t) }
  }, [])
  // on m'ouvre : la bannière devient dorée, puis la nuit tombe sur la maison de démonstration, et la porte s'ouvre
  const [ouvre, setOuvre] = useState<'non' | 'oui' | 'nuit'>('non')
  const banniere = useRef<HTMLDivElement>(null)
  useEffect(() => surAcceptation(async () => {
    const calme = animationsCalmes()
    success()
    for (const [i, d] of [4, 7, 9].entries()) note(d, i * 0.12, 0.08)
    setOuvre('oui')
    coeurs(banniere.current, 10)
    await new Promise((f) => window.setTimeout(f, calme ? 1200 : 1500))
    if (calme) return
    setOuvre('nuit')
    await new Promise((f) => window.setTimeout(f, 720))
  }), [])
  const ouvrirPublication = (id: string) => {
    if (state.moments.some((m) => m.id === id && m.hors_fil && m.challenge)) return aller('maison'), demanderPhoto({ k: 'defi', id })
    aller('fil')
    setPublication(id)
  }
  const cache = (o: Onglet) => onglet !== o
  return (
    <div className="visite" data-visite="" data-ouvre={ouvre === 'non' ? undefined : ouvre}>
      <div ref={banniere} className="visite-banniere" role="status" data-bande={ouvre === 'non' ? '#f3ecff' : ouvre === 'oui' ? '#fff0c9' : '#231560'}>
        <img src={`./art/maison-${maison}.webp`} alt="" draggable={false} />
        <p key={ouvre === 'non' ? 'demo' : 'ouvre'} className="anim-fondu">
          <b>{ouvre === 'non' ? 'Maison de démonstration' : 'Ta demande est acceptée ! 💜'}</b>
          <span key={mot ?? ''} className={mot ? 'anim-fondu' : undefined}>{ouvre !== 'non' ? 'Mochi t’attend devant la porte.' : mot ?? 'Explore Nidoo en attendant de rejoindre tes proches.'}</span>
        </p>
      </div>
      <div ref={pieces} data-sans-place="ici" className="nidoo-panes">
        <div data-tab="maison" hidden={cache('maison')} className="h-full">
          <Home active={!cache('maison')} ouvrirPublication={ouvrirPublication} onInstaller={() => direEnVisite(PLUS_TARD)}
            go={(g) => (g === 'recus' ? setRecus(true) : g === 'famille' ? setPerso(true) : aller(g))} />
        </div>
        {vus.includes('fil') && <div data-tab="fil" hidden={cache('fil')} className="h-full"><FilFamilial raccourci={publication ? { id: publication, onClose: () => aller('maison'), onFil: () => setPublication(null) } : undefined} /></div>}
        {vus.includes('organiser') && <div data-tab="organiser" hidden={cache('organiser')} className="h-full"><Organize /></div>}
        {vus.includes('envies') && <div data-tab="envies" hidden={cache('envies')} className="h-full"><Wishlist /></div>}
      </div>
      <div className="nav-voile" aria-hidden="true" />
      <nav className="ios-tabbar absolute inset-x-5 z-30 flex h-[66px] items-center rounded-full p-1.5" style={{ bottom: 'var(--nidoo-nav-bottom)' }} aria-label="Visite de Nidoo">
        <span aria-hidden="true" className="ios-tab-selection" style={{ width: `calc((100% - 12px) / ${ONGLETS.length + 1})`, transform: `translateX(${ONGLETS.findIndex((o) => o.key === onglet) * 100}%)` }} />
        {ONGLETS.map((o) => {
          const on = o.key === onglet
          return (
            <button key={o.key} type="button" aria-current={on ? 'page' : undefined} onClick={() => (select(), aller(o.key))} className={`nidoo-nav-bouton relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-full transition-colors duration-200 ${on ? 'text-teinte-fonce' : 'text-encre/75'}`}>
              <span key={on ? `${o.key}-on` : o.key} className={on ? 'onglet-saut' : 'inline-flex'}><o.icon size={23} strokeWidth={on ? 2.4 : 2} fill={on ? 'currentColor' : 'none'} fillOpacity={on ? 0.18 : 0} /></span>
              <span className={`onglet-nom text-[11.5px] leading-none tracking-normal ${on ? 'font-semibold' : 'font-medium'}`}>{o.label}</span>
            </button>
          )
        })}
        <button type="button" aria-label={reponse ? 'Ma demande : tu as une réponse' : 'Ma demande, en attente'} onClick={() => (tap(), onRetour())} className="nidoo-nav-bouton relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-full text-encre/75">
          <KeyRound size={23} strokeWidth={2} />
          <span className="onglet-nom text-[11.5px] font-medium leading-none tracking-normal">Demande</span>
          <span aria-hidden="true" className="visite-signal" data-reponse={reponse || undefined} />
        </button>
      </nav>
      {recus && <Incoming onClose={() => setRecus(false)} />}
      {perso && <PersonnageSheet onClose={() => setPerso(false)} onSaved={() => direEnVisite('Ton personnage entrera avec toi')} />}
      <span className="visite-nuit" aria-hidden="true" />
    </div>
  )
}
