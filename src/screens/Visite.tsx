// La maison d'exemple (Elisa, 25 déc. : « Continuer en attendant », « explorer Nidoo sans rester bloqué ») : la vraie appli,
// avec une famille inventée, pendant qu'on attend devant la porte de la sienne. Rien ne sort d'ici (lib/visite.ts). À la place
// de « Compte », l'onglet « Ma demande » ramène devant la porte ; si on m'ouvre pendant la visite, ma vraie maison prend la
// place toute seule (App.tsx).
import { CalendarDays, Gift, House, KeyRound, MessageCircleHeart } from 'lucide-react'
import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { Incoming } from '../components/sheets'
import { demanderPhoto } from '../lib/demandes'
import { select, tap } from '../lib/haptic'
import { StoreVisite, useHome } from '../lib/store'
import type { HouseType } from '../lib/types'
import { DIRE_EN_VISITE, direEnVisite } from '../lib/visite'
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

export default function Visite({ moi, maison, reponse, onRetour }: {
  moi: { displayName: string; avatar: string; color: string }
  /** la même que celle devant laquelle on attend */ maison: HouseType
  /** ma demande a reçu une réponse (elle n'est pas acceptée) : l'onglet le signale */ reponse: boolean
  onRetour: () => void
}) {
  return <Filet onRetour={onRetour}><StoreVisite moi={moi} maison={maison}><Pieces reponse={reponse} onRetour={onRetour} /></StoreVisite></Filet>
}

/** Un écran de la visite qui se casse ne bloque personne : on revient devant la porte. */
class Filet extends Component<{ onRetour: () => void; children: ReactNode }, { casse: boolean }> {
  state = { casse: false }
  static getDerivedStateFromError() { return { casse: true } }
  componentDidCatch() { this.props.onRetour() }
  render() { return this.state.casse ? null : this.props.children }
}

function Pieces({ reponse, onRetour }: { reponse: boolean; onRetour: () => void }) {
  const { state } = useHome()
  const [onglet, setOnglet] = useState<Onglet>('maison')
  const [vus, setVus] = useState<Onglet[]>(['maison'])
  const [publication, setPublication] = useState<string | null>(null)
  const [recus, setRecus] = useState(false)
  const pieces = useRef<HTMLDivElement>(null)
  const aller = (o: Onglet) => {
    // le même onglet : on remonte en haut
    if (o === onglet) [...pieces.current?.querySelectorAll<HTMLElement>(`[data-tab="${o}"] .no-bar`) ?? []].find((e) => e.scrollTop > 0)?.scrollTo({ top: 0, behavior: 'smooth' })
    setPublication(null)
    setVus((v) => (v.includes(o) ? v : [...v, o]))
    setOnglet(o)
  }
  // « Maison d'exemple », toujours là ; un mot prend sa place un instant quand quelque chose ne peut pas partir d'ici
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
  const ouvrirPublication = (id: string) => {
    if (state.moments.some((m) => m.id === id && m.hors_fil && m.challenge)) return aller('maison'), demanderPhoto({ k: 'defi', id })
    aller('fil')
    setPublication(id)
  }
  const cache = (o: Onglet) => onglet !== o
  return (
    <div className="visite relative h-full" data-visite="">
      <div ref={pieces} data-sans-place="ici" className="nidoo-panes relative h-full">
        <div data-tab="maison" hidden={cache('maison')} className="h-full">
          <Home active={!cache('maison')} ouvrirPublication={ouvrirPublication} onInstaller={() => direEnVisite(PLUS_TARD)}
            go={(g) => (g === 'recus' ? setRecus(true) : g === 'famille' ? direEnVisite(PLUS_TARD) : aller(g))} />
        </div>
        {vus.includes('fil') && <div data-tab="fil" hidden={cache('fil')} className="h-full"><FilFamilial raccourci={publication ? { id: publication, onClose: () => aller('maison'), onFil: () => setPublication(null) } : undefined} /></div>}
        {vus.includes('organiser') && <div data-tab="organiser" hidden={cache('organiser')} className="h-full"><Organize /></div>}
        {vus.includes('envies') && <div data-tab="envies" hidden={cache('envies')} className="h-full"><Wishlist /></div>}
      </div>
      <p className="visite-mot" role="status"><span key={mot ?? ''} className="anim-fondu">{mot ?? 'Maison d’exemple'}</span></p>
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
    </div>
  )
}
