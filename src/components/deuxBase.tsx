// Les petites pièces communes à l'appli et à la page du lien (enfant.html) : sans le magasin de la maison, pour que la page
// de l'autre parent s'ouvre vite, même en 4G.
import type { FicheEcole } from '../lib/calendrierScolaire'
import { TEINTES, verre } from '../lib/deuxTeintes'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronRight, LoaderCircle } from 'lucide-react'
import { autreCote, type Cote, type Garde } from '../lib/garde'
import { direCode } from '../lib/codeAcces'
import { aConfirmer, aRepondre, enReponseA, type Demande, type Deux, type FicheEnfant, type Historique, type Piece } from '../lib/deuxMaisons'
import { direProposition } from '../lib/deuxMots'
import { COLORS } from '../lib/data'
import { success, tap, warn } from '../lib/haptic'
import { lookOf } from '../lib/look'
import { Character } from './Character'
import './deux.css'

export type Perso = { avatar: string; color: string }
/** Celui qui regarde : l'appli (ma maison en lilas, l'autre en vert), ou la page du lien (l'inverse : la sienne est la verte). */
export type Regard = {
  x: Deux
  g: Garde | null
  auj: string
  maintenant: Date
  /** l'image de ma maison, puis celle de l'autre */
  maisons: [string, string]
  moi: Perso | null
  lui: Perso | null
  invite?: boolean
  /** ses frères et sœurs, avec le même autre parent : on décide pour eux du même geste */
  fratrie: Deux[]
  /** tous les enfants reliés de ma maison, même avec un autre parent (une famille recomposée) : deux relais à la même heure se voient */
  tous?: Deux[]
  /** ranger le calendrier scolaire de l'enfant dans ma maison (absent : la page de l'autre parent, il part avec la proposition) */
  garderEcole?: (enfant: string, f: FicheEcole) => Promise<void>
  /** `pour` : l'enfant relié (Deux.id) ; lui, sinon */
  agir: (action: 'proposer' | 'repondre', x: Record<string, unknown>, pour?: string) => Promise<void>
  /** l'autre n'a pas l'appli : un message prêt à lui envoyer */
  prevenir?: (texte: string) => void
  /** tout l'historique, depuis le début (null : la base ne sait pas encore le donner) */
  historique: () => Promise<Historique | null>
  /** un document à télécharger, avec sa référence (null : la base ne sait pas encore) */
  document: (du: string | null, au: string | null) => Promise<Piece | null>
  /** mon prénom dans l'appli */
  monPrenom?: string
}
export const lautre = (r: Pick<Regard, 'x'>): Cote => autreCote(r.x.cote)
export const chez = (r: Pick<Regard, 'x'>, c: Cote) => (c === r.x.cote ? 'chez toi' : `chez ${r.x.autre}`)
export const Maj = (s: string) => s[0].toUpperCase() + s.slice(1)

export const Img = ({ n, size, className = '' }: { n: string; size?: number; className?: string }) => <img src={`./art/${n}.webp`} alt="" width={size} height={size} draggable={false} className={`select-none object-contain ${className}`} style={size ? { width: size, height: size } : undefined} />
export function Tete({ m, size = 44, ring }: { m: Perso; size?: number; ring?: boolean }) {
  const c = COLORS[m.color] ?? COLORS.lavande, look = useMemo(() => lookOf(m.avatar), [m.avatar])
  return <span className="block shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size, background: `linear-gradient(160deg, ${c.bg}, ${c.deep})`, boxShadow: ring ? `0 0 0 2.5px #fff, 0 0 0 5px ${c.ring}` : 'inset 0 0 0 .5px rgba(29,26,43,.06)' }}><Character look={look} bust recul={1.22} still className="block h-full w-full" /></span>
}
/** L'autre parent : son personnage si on le connaît, sinon sa maison. */
export const TeteDe = ({ m, maison, size = 44, ring }: { m: Perso | null; maison: string; size?: number; ring?: boolean }) =>
  m ? <Tete m={m} size={size} ring={ring} /> : <span className="grid shrink-0 place-items-center rounded-full bg-white" style={{ width: size, height: size, boxShadow: ring ? '0 0 0 5px #d9ece0' : 'inset 0 0 0 1px #e4def0' }}><Img n={maison} size={size * .74} /></span>

/** (Le violet plein est au seul bouton qui valide, chez les deux parents ; le vert de l'autre maison n'est plus qu'un contour :
 *  Elisa, 25 déc.) */
/** Le bouton : il attend la réponse (le petit rond qui tourne) et ne se touche pas deux fois. `fait` : c'est lui qui dit que
 *  c'est fait, d'une coche, là où est le doigt, puis il reprend son texte (Elisa, 27 déc. : « j'aime pas les notifs du genre
 *  lien prêt, je préfère une micro-interaction »). `avant` : une question à poser d'abord ; non : rien ne bouge. */
export function Bouton({ children, onClick, genre = 'plein', vert, desactive, className = '', fait, avant, ariaLabel }: { children: ReactNode; onClick: () => unknown; ariaLabel?: string; genre?: 'plein' | 'doux' | 'texte'; vert?: boolean; desactive?: boolean; className?: string; fait?: string; avant?: () => Promise<boolean> }) {
  const [etat, setEtat] = useState<'attend' | 'fait' | null>(null)
  const la = useRef(true), minuterie = useRef(0)
  useEffect(() => { la.current = true; return () => { la.current = false; window.clearTimeout(minuterie.current) } }, [])
  const style = genre === 'texte' ? 'min-h-11 text-brume text-[16px] font-semibold' : genre === 'doux' ? (vert ? 'verre-vert text-vert-fonce' : 'bg-teinte-doux text-teinte-fonce') : 'ios-primary text-white'
  const toucher = async () => {
    tap()
    if (avant && !(await avant())) return
    const p = onClick()
    if (!(p instanceof Promise)) return
    setEtat('attend')
    // (assez longtemps pour qu'on voie qu'il se passe quelque chose)
    const [oui] = await Promise.all([p.then((x) => x !== false, () => false), fait ? new Promise((ok) => window.setTimeout(ok, 520)) : null])
    if (!la.current) return
    if (!fait || !oui) return setEtat(null)
    success(); setEtat('fait')
    minuterie.current = window.setTimeout(() => setEtat(null), 2300)
  }
  return (
    <button
      type="button" aria-label={ariaLabel} disabled={desactive || etat === 'attend'} aria-busy={etat === 'attend' || undefined} data-fait={etat === 'fait' || undefined}
      onClick={() => { if (etat !== 'fait') void toucher() }}
      className={`dbtn presse flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-center leading-tight disabled:opacity-55 aria-busy:opacity-100 ${genre === 'texte' ? '' : 'min-h-[52px] text-[17px] font-bold'} ${style} ${className}`}
    >{etat === 'attend' ? <LoaderCircle size={21} strokeWidth={2.6} className="animate-spin" aria-label="Un instant" /> : etat === 'fait' ? <span key="fait" role="status" className="dbtn-fait"><i><Check size={15} strokeWidth={3.8} /></i>{fait}</span> : fait ? <span key="dit" className="dbtn-dit">{children}</span> : children}</button>
  )
}
export const Titre3 = ({ children, droite }: { children: ReactNode; droite?: ReactNode }) => <div className="mx-5 mb-1.5 mt-6 flex items-baseline justify-between gap-3"><h2 className="font-rond text-[20px] font-extrabold leading-tight">{children}</h2>{droite}</div>
export const Carte = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`mx-4 rounded-[24px] bg-white shadow-(--shadow-carte) ${className}`}>{children}</div>
/** « 1 », « 2 » : des demandes attendent ma réponse (Elisa, 24 déc.). */
export const Nombre = ({ n }: { n: number }) => (n > 0 ? <b className="grid h-[23px] min-w-[23px] flex-none place-items-center rounded-full bg-rouge px-1.5 text-[13.5px] font-bold leading-none tabular-nums text-white">{n}</b> : null)
/** Une ligne qui mène quelque part. */
export function Entree({ icone, titre, dit, onClick, vert, nombre = 0 }: { icone: ReactNode; titre: string; dit?: ReactNode; onClick: () => void; vert?: boolean; nombre?: number }) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className="deux-entree presse flex w-full items-center gap-3 px-4 py-2.5 text-left">
      <span className="grid h-10 w-10 flex-none place-items-center rounded-[13px]" style={vert ? verre(TEINTES.b) : { background: '#f3eefb', color: 'var(--color-teinte-fonce)' }}>{icone}</span>
      <span className="min-w-0 flex-1"><span className="block text-[16.5px] font-bold leading-tight">{titre}</span>{dit && <span className="mt-0.5 block text-[14.5px] leading-snug text-brume">{dit}</span>}</span>
      <Nombre n={nombre} />
      <ChevronRight size={18} strokeWidth={2.4} className="flex-none text-[#3b3450]" aria-hidden="true" />
    </button>
  )
}
/** La demande de l'autre, en haut de la page : ce qu'il propose, et « Voir ». La même chez les deux parents. */
export const Bandeau = ({ x, d, lui, maison, dit, onClick }: { x: Deux; d: Demande; lui: Perso | null; maison: string; dit: string; onClick: () => void }) => (
  <button type="button" onClick={() => (tap(), onClick())} className="presse mx-4 mb-3 flex w-[calc(100%-32px)] items-center gap-3 rounded-[24px] bg-[#fff3db] p-3.5 text-left text-[#5b4210]">
    <TeteDe m={lui} maison={maison} size={46} />
    <span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">{direProposition(d, x.autre, { reponse: !!enReponseA(x.demandes, d), premier: !x.rythme })}</b><span className="mt-0.5 block text-[14.5px] leading-snug">{dit}</span></span>
    <span className="flex-none rounded-full bg-[#5b4210] px-4 py-2.5 text-[15px] font-bold text-white">Voir</span>
  </button>
)
const CASE = 'grid h-[58px] w-[48px] place-items-center rounded-[15px] font-rond text-[33px] font-extrabold leading-none text-encre transition-[background-color,box-shadow] duration-200'
/** Elle écrit le code que l'autre parent lit sur son téléphone (Elisa, 24 déc. : « c'est mieux si elle rentre le code ») :
 *  impossible d'autoriser quelqu'un sans lui avoir parlé. `bons` : les codes des téléphones qui attendent. */
export function SaisirCode({ bons, titre, faux: dit, onCode }: { bons: string[]; titre: string; faux: string; onCode: (code: string | null) => void }) {
  const [v, setV] = useState('')
  const [faux, setFaux] = useState(false)
  const champ = useRef<HTMLInputElement>(null), cases = useRef<HTMLLabelElement>(null)
  const bon = v.length === 3 && bons.includes(v)
  const ecrire = (t: string) => {
    // un message collé (« Mon code : 949. ») : on n'en garde que le code
    const n = /(?:^|\D)(\d{3})(?!\d)/.exec(t)?.[1] ?? t.replace(/\D/g, '').slice(0, 3)
    setV(n)
    if (n.length < 3) { if (n) setFaux(false); return onCode(null) }
    if (bons.includes(n)) { setFaux(false); success(); onCode(n); champ.current?.blur(); return }
    warn(); setFaux(true); onCode(null)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) cases.current?.animate?.([0, -7, 7, -6, 5, -2, 0].map((d) => ({ transform: `translateX(${d}px)` })), { duration: 400, easing: 'ease-out' })
    window.setTimeout(() => setV((x) => (x === n ? '' : x)), 900)
  }
  return (
    <div className="rounded-[22px] bg-[#fff3db] px-4 pb-3 pt-3 text-center text-[#5b4210]">
      <span className="block text-[14.5px] font-semibold leading-snug" aria-hidden="true">{titre}</span>
      <label ref={cases} className="group relative mx-auto mt-2 flex w-fit justify-center gap-2">
        {[0, 1, 2].map((i) => <b key={i} aria-hidden="true" className={`${CASE} ${bon ? 'verre-vert' : faux && v ? 'bg-white shadow-[inset_0_0_0_2px_#e5484d]' : `bg-white shadow-[inset_0_0_0_1.5px_#e8d3a4] ${i === v.length ? 'group-focus-within:shadow-[inset_0_0_0_2.5px_#a58ce8]' : ''}`}`}>{v[i] ?? ''}</b>)}
        <input ref={champ} value={v} onChange={(e) => ecrire(e.target.value)} inputMode="numeric" autoComplete="off" enterKeyHint="done" aria-label={titre} className="absolute inset-0 h-full w-full cursor-pointer bg-transparent text-[16px] text-transparent caret-transparent opacity-0 outline-hidden" />
      </label>
      <p role="alert" className={`mt-2 flex h-[22px] items-center justify-center text-[14.5px] font-semibold leading-none ${bon ? 'text-vert-fonce' : 'text-[#b3261e]'}`}>{bon ? <span className="inline-flex items-center gap-1.5"><Check size={16} strokeWidth={3.2} />C’est le bon code</span> : faux ? dit : ''}</p>
    </div>
  )
}
/** Le code de vérification, à lire sur son téléphone. */
export const Code = ({ code, titre, className = '' }: { code: string; titre: string; className?: string }) => (
  <div className={`rounded-[22px] bg-[#fff3db] px-4 pb-4 pt-3 text-center text-[#5b4210] ${className}`} role="group" aria-label={`${titre} : ${direCode(code)}`}>
    <span className="block text-[14.5px] font-semibold leading-snug" aria-hidden="true">{titre}</span>
    <span className="mt-2 flex justify-center gap-2" aria-hidden="true">{[...code].map((c, i) => <b key={i} className="grid h-[58px] w-[48px] place-items-center rounded-[15px] bg-white font-rond text-[33px] font-extrabold leading-none text-encre shadow-[0_2px_8px_-3px_rgba(90,65,16,.35)]">{c}</b>)}</span>
  </div>
)
/** Les deux maisons, et l'enfant sur le chemin entre les deux. */
export const Paysage = ({ fiche, maisons, h = 190, children }: { fiche: FicheEnfant; maisons: [string, string]; h?: number; children?: ReactNode }) => (
  <div className="dpay" style={{ ['--h' as string]: `${h}px` }}>
    <img className="dpay-g" src={`./art/${maisons[0]}.webp`} alt="" /><img className="dpay-d" src={`./art/${maisons[1]}.webp`} alt="" />
    <svg className="dpay-chemin" viewBox="0 0 266 40" preserveAspectRatio="none" aria-hidden="true"><path d="M4 6 C50 40 216 40 262 6" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeDasharray=".1 13" vectorEffect="non-scaling-stroke" /></svg>
    <span className="dpay-lui"><Character look={lookOf(fiche.avatar)} still className="block h-auto w-full" /></span>
    {children}
  </div>
)
/** Passer d'un enfant à l'autre. */
export function Lequel({ liste, v, onChange, className = '' }: { liste: Deux[]; v: string; onChange: (id: string) => void; className?: string }) {
  if (liste.length < 2) return null
  return (
    <div role="radiogroup" aria-label="Quel enfant" className={`no-bar flex gap-2 overflow-x-auto px-4 pb-3 pt-0.5 ${className}`}>
      {liste.map((y) => <button key={y.id} type="button" role="radio" aria-checked={v === y.id} onClick={() => (tap(), onChange(y.id))} className="presse flex min-h-12 flex-none items-center gap-2 rounded-full py-1 pl-1.5 pr-4 text-[16px] font-bold transition-[background-color,box-shadow] duration-200" style={v === y.id ? { background: 'var(--ici-doux)', boxShadow: 'inset 0 0 0 2px var(--ici-vif)' } : { background: '#fff', boxShadow: 'inset 0 0 0 1.5px #e2daf1' }}><span className="relative"><Tete m={y.fiche} size={36} />{v !== y.id && (aRepondre(y) || aConfirmer(y)) && <i className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-[#e5484d] shadow-[0_0_0_2.5px_#fff]"><span className="sr-only">attend ta réponse</span></i>}</span>{y.fiche.prenom}</button>)}
    </div>
  )
}
const Coche = ({ oui }: { oui: boolean }) => <span className={`grid h-7 w-7 flex-none place-items-center rounded-full transition-colors duration-200 ${oui ? '' : 'shadow-[inset_0_0_0_2px_#c3bad8]'}`} style={oui ? { background: 'var(--ici)', color: 'var(--ici-encre)', boxShadow: 'inset 0 0 0 1.6px var(--ici-vif)' } : undefined}>{oui && <Check size={16} strokeWidth={3.4} />}</span>
/** « Pour qui ? » : l'enfant de cette page, et ses frères et sœurs à ajouter d'une touche. Jamais cochés d'avance (Elisa,
 *  24 déc. : « laisser le parent choisir explicitement »). */
export function PourQui({ lui, liste, avec, onChange, titre }: { lui: FicheEnfant; liste: Deux[]; avec: string[]; onChange: (avec: string[]) => void; titre: string }) {
  if (!liste.length) return null
  return (
    <div className="mt-5">
      <h3 className="mx-5 mb-2 text-[16.5px] font-bold">{titre}</h3>
      <Carte className="px-3.5 py-1">
        <div className="flex min-h-[56px] items-center gap-3 py-2"><Tete m={lui} size={38} /><b className="min-w-0 flex-1 text-[16.5px]">{lui.prenom}</b><Coche oui /></div>
        {liste.map((y) => { const oui = avec.includes(y.id); return <button key={y.id} type="button" role="checkbox" aria-checked={oui} aria-label={`Ajouter ${y.fiche.prenom}`} onClick={() => (tap(), onChange(oui ? avec.filter((z) => z !== y.id) : [...avec, y.id]))} className="presse flex min-h-[56px] w-full items-center gap-3 border-t border-trait py-2 text-left"><Tete m={y.fiche} size={38} /><span className="min-w-0 flex-1 text-[16.5px] font-bold">{oui ? y.fiche.prenom : `Ajouter ${y.fiche.prenom}`}</span><Coche oui={oui} /></button> })}
      </Carte>
    </div>
  )
}
/** Un réglage qu'on allume ou qu'on éteint. */
export const Bascule = ({ icone, titre, dit, oui, onChange, vert }: { icone: ReactNode; titre: string; dit?: string; oui: boolean; onChange: (v: boolean) => void; vert?: boolean }) => (
  <button type="button" role="switch" aria-checked={oui} onClick={() => (tap(), onChange(!oui))} className="deux-entree presse flex w-full items-center gap-3 px-4 py-2.5 text-left">
    <span className="grid h-10 w-10 flex-none place-items-center rounded-[13px]" style={vert ? verre(TEINTES.b) : { background: '#f3eefb', color: 'var(--color-teinte-fonce)' }}>{icone}</span>
    <span className="min-w-0 flex-1"><span className="block text-[16.5px] font-bold leading-tight">{titre}</span>{dit && <span className="mt-0.5 block text-[14.5px] leading-snug text-brume">{dit}</span>}</span>
    <span className="relative h-[31px] w-[51px] flex-none rounded-full transition-colors duration-200" style={{ background: oui ? 'var(--color-teinte)' : '#dcd6e8' }}><i className="absolute left-[2px] top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_5px_rgba(40,30,80,.25)] transition-transform duration-200" style={oui ? { transform: 'translateX(20px)' } : undefined} /></span>
  </button>
)
// Le décompte des nuits peut peser à l'un des deux parents : chacun le garde ou l'enlève, sur son appareil. La date reste.
const CLE_DECOMPTE = 'nidoo.decompte', ecoutes = new Set<() => void>()
export function useDecompte(): [boolean, (v: boolean) => void] {
  const lu = () => { try { return localStorage.getItem(CLE_DECOMPTE) !== 'non' } catch { return true } }
  const [v, setV] = useState(lu)
  useEffect(() => { const f = () => setV(lu()); ecoutes.add(f); return () => void ecoutes.delete(f) }, [])
  return [v, (n) => { try { if (n) localStorage.removeItem(CLE_DECOMPTE); else localStorage.setItem(CLE_DECOMPTE, 'non') } catch { /* navigation privée */ } setV(n); for (const f of ecoutes) f() }]
}
/** Des choix côte à côte, une seule réponse. */
export function Choix<T extends string>({ v, options, onChange, vert, label }: { v: T | null; options: { k: T; t: string; dit?: string }[]; onChange: (k: T) => void; vert?: boolean; label: string }) {
  const c = vert ? ['#f0faf5', '#8ccba8'] : ['#f6f2ff', '#b7a0ee']
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => <button key={o.k} type="button" role="radio" aria-checked={v === o.k} aria-label={o.dit} onClick={() => (tap(), onChange(o.k))} className="presse min-h-11 rounded-full px-4 py-2 text-[15.5px] font-bold leading-tight transition-[background-color,box-shadow] duration-200" style={v === o.k ? { background: c[0], boxShadow: `inset 0 0 0 2px ${c[1]}` } : { background: '#fff', boxShadow: 'inset 0 0 0 1.5px #e2daf1' }}>{o.t}</button>)}
    </div>
  )
}
