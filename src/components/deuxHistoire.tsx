// « Comment ça fonctionne » : l'histoire animée des deux maisons (Elisa, 24 déc. : « mets des explications animées »). Une idée
// par scène, qui se raconte toute seule ; toucher à droite avance, à gauche recule, garder le doigt la met en pause. Sans
// animation (réglage de l'iPhone), les mêmes images, et « Suivant ». L'appli et la page du lien montrent la même.
import { initialesJours } from '../langues/parole'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, Check, Link2, Lock, RefreshCw } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { persoDe, type FicheEnfant } from '../lib/deuxMaisons'
import { sujet } from '../lib/deuxMots'
import { select } from '../lib/haptic'
import { lookOf } from '../lib/look'
import { Character } from './Character'
import { Bouton, Tete, TeteDe, type Perso } from './deuxBase'
import { cq } from '../lib/vieilIphone'

export type PourHistoire = {
  enfant: FicheEnfant
  /** « Papa » : l'autre parent, vu de celui qui regarde */
  autre: string
  /** mon personnage, et le sien s'il est connu */
  moi: Perso | null
  lui?: Perso | null
  /** la page du lien : c'est l'autre parent qui regarde */
  invite?: boolean
  /** à l'arrivée : l'essentiel seulement */
  court?: boolean
  maisons: [string, string]
}
type Scene = { k: 'deux' | 'lien' | 'page' | 'echange' | 'agenda'; titre: string; texte: string; ms: number }

const scenesDe = ({ enfant, autre, invite, court }: PourHistoire): Scene[] => {
  const p = enfant.prenom, lui = autre || 'L’autre parent'
  // les textes d'Elisa (24 déc., puis sa relecture du film : l'essentiel d'abord, l'agenda et le détail plus tard)
  const deux: Scene = { k: 'deux', titre: 'Deux maisons, un même planning', texte: `Retrouve où ${p} dort ce soir et quand ${sujet(enfant)} change de maison.`, ms: 6800 }
  // celui qui reçoit la proposition ; un prénom ne dit pas « il » ou « elle »
  const qui = /^(papa|papounet|p[eè]re|papi|tonton)/i.test(autre.trim()) ? 'Il' : /^(maman|m[eè]re|mamie|tata)/i.test(autre.trim()) ? 'Elle' : null
  const echange: Scene = { k: 'echange', titre: invite ? 'La date ne te convient pas ? Tu peux en proposer une autre.' : qui ? `La date ne lui convient pas ? ${qui} peut en proposer une autre.` : 'La date ne convient pas ? Chacun peut en proposer une autre.', texte: 'Nidoo vous aide à réorganiser le planning en douceur, tout en respectant le rythme de votre enfant.', ms: 6200 }
  const agenda: Scene = { k: 'agenda', titre: 'Les relais dans ton agenda', texte: `Si tu le souhaites, ajoute les arrivées et les départs ${elideDe(p)} à ton calendrier Apple ou Google.`, ms: 7600 }
  const espace: Scene = { k: 'lien', titre: 'Chacun garde son espace', texte: `Le planning ${elideDe(p)} est privé : vous êtes deux à le voir, sauf si tu le montres à ta maison. Tes photos, tes messages et ta position restent chez toi.`, ms: 7600 }
  if (invite) return court ? [deux, echange] : [deux, echange, agenda]
  if (court) return [deux, { ...espace, titre: 'Un lien suffit', texte: `${lui} répond sans installer Nidoo, une fois son accès validé. Tes photos, tes messages et ta position restent privés.` }, echange]
  return [deux, espace, { k: 'page', titre: 'Un lien suffit', texte: `${lui} peut répondre sans installer Nidoo. Tu valides son accès avant que le planning s’affiche.`, ms: 6800 }, echange, agenda]
}
const calme = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Dessin({ s, o }: { s: Scene['k']; o: PourHistoire }) {
  const [m1, m2] = o.maisons
  const Lui = <Character look={lookOf(o.enfant.avatar)} still className="block h-auto w-full" />
  const sol = <svg className="dh-sol" viewBox="0 0 260 44" preserveAspectRatio="none" aria-hidden="true"><path d="M4 6 C60 44 200 44 256 6" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeDasharray=".1 13" vectorEffect="non-scaling-stroke" /></svg>
  const ciel = <><span className="dh-nuage" style={{ left: '12%', top: '14%' }} /><span className="dh-nuage" style={{ right: '13%', top: '27%', scale: '.72' }} /></>
  const maisons = <><img className="dh-m1" src={`./art/${m1}.webp`} alt="" /><img className="dh-m2" src={`./art/${m2}.webp`} alt="" /></>
  if (s === 'deux') return <>{ciel}<span className="dh-nuit" />{sol}{maisons}<span className="dh-lunes"><span>{[0, 1, 2].map((i) => <img key={i} src="./art/stickers/lune.webp" alt="" style={{ ['--i' as string]: i }} />)}</span><b>Encore 3 nuits</b></span><span className="dh-lui"><span className="block">{Lui}</span></span></>
  if (s === 'lien') return <>{ciel}{sol}{maisons}<span className="dh-lui"><span className="block">{Lui}</span></span><span className="dh-lien"><Link2 size={26} strokeWidth={2.6} /></span><span className="dh-cadenas"><Lock size={20} strokeWidth={2.8} /></span></>
  if (s === 'page') return (
    <>
      <span className="dh-tel"><span className="mx-auto block w-fit"><Tete m={o.enfant} size={46} /></span><b>{o.enfant.prenom} arrive vendredi</b><u style={{ width: '74%' }} /><u style={{ width: '56%' }} /><span className="dh-oui"><span>Accepter</span><span><Check size={16} strokeWidth={3.4} />Accepté</span></span><i className="dh-mini">{[...'bbbbaaaaaabbbb'].map((c, i) => <i key={i} data-c={c === 'a' ? 'ici' : 'la'} style={{ ['--i' as string]: i }} />)}</i></span>
      <span className="dh-doigt" />
      <img className="dh-arrive" src={`./art/${m2}.webp`} alt="" style={{ right: '3%', bottom: '21%', width: cq('min(27cqw, 40cqh)') }} />
      <span className="dh-arrive" style={{ right: '5%', bottom: '9%', width: cq('min(13cqw, 19cqh)') }}>{Lui}</span>
    </>
  )
  if (s === 'echange') {
    // la nuit du mardi et celle du samedi changent de maison : les couleurs s'échangent, les jours ne bougent pas
    const lui = o.lui ?? persoDe(o.autre)
    return (
      <span className="dh-pile">
        <span className="dh-pastille"><ArrowLeftRight size={16} strokeWidth={2.6} />D’accord tous les deux</span>
        <span className="dh-semaine">{initialesJours().map((l, i) => <span key={i}><i data-c={i < 4 ? 'ici' : 'la'} data-x={i === 1 ? '4' : i === 5 ? '-4' : undefined} /><b>{l}</b></span>)}</span>
        <span className="flex gap-7">{[o.moi, lui].map((m, i) => <span key={i} className="dh-tete"><TeteDe m={m} maison={o.maisons[i]} size={66} ring /><em style={{ ['--i' as string]: i }}><Check size={16} strokeWidth={3.6} /></em></span>)}</span>
      </span>
    )
  }
  return (
    <span className="dh-pile">
      <span className="dh-agendas flex justify-center gap-2">{['Apple', 'Google'].map((x, i) => <span key={x} className="dh-pastille dh-choix" style={{ ['--i' as string]: i }}>{x}</span>)}</span>
      <span className="dh-agenda"><header><span>{o.invite ? 'Mon calendrier' : 'Ton calendrier'}</span><RefreshCw size={17} strokeWidth={2.6} color="#5fb585" /></header>
        {([['ici', `${o.enfant.prenom} arrive · ven. 18 h`], ['la', `${o.enfant.prenom} part · ven. 18 h`], ['ici', `${o.enfant.prenom} arrive · sam. 10 h`]] as const).map(([c, t], i) => <p key={i} data-c={c} style={{ ['--i' as string]: i }}>{t}</p>)}</span>
    </span>
  )
}

/** `fin` : le bouton de la dernière scène. `passer` : on l'a déjà vue, ou on est pressé. */
export function Histoire({ pour, fin, onFin, onPasser }: { pour: PourHistoire; fin: string; onFin: () => unknown; onPasser?: () => void }) {
  const scenes = scenesDe(pour)
  const [i, setI] = useState(0)
  const [pause, setPause] = useState(false)
  const fixe = useRef(calme())
  const appui = useRef(0)
  const s = scenes[i], derniere = i === scenes.length - 1
  const reste = useRef(s.ms)
  useEffect(() => { reste.current = s.ms }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (pause || fixe.current || derniere) return
    const depart = performance.now()
    const t = window.setTimeout(() => setI((n) => Math.min(n + 1, scenes.length - 1)), reste.current)
    return () => { window.clearTimeout(t); reste.current = Math.max(400, reste.current - (performance.now() - depart)) }
  }, [i, pause]) // eslint-disable-line react-hooks/exhaustive-deps
  const aller = (n: number) => { if (n < 0 || n >= scenes.length || n === i) return; select(); setI(n) }
  return (
    <div className="deux dh" data-invite={pour.invite || undefined} data-pause={pause || undefined}>
      <div className="dh-barres" aria-hidden="true">{scenes.map((x, n) => <span key={`${x.k}${n === i}`} data-vu={n < i || (n === i && fixe.current) || undefined} data-la={(n === i && !fixe.current) || undefined} style={{ ['--t' as string]: `${x.ms}ms` }}><i /></span>)}</div>
      <div
        className="dh-scene" data-s={s.k} key={s.k} role="img" aria-label={`${s.titre}. ${s.texte}`}
        onPointerDown={() => { appui.current = performance.now(); setPause(true) }}
        onPointerUp={(e) => {
          setPause(false)
          if (performance.now() - appui.current > 320) return
          const r = e.currentTarget.getBoundingClientRect()
          aller(e.clientX < r.left + r.width * .32 ? i - 1 : i + 1)
        }}
        onPointerCancel={() => setPause(false)} onPointerLeave={() => setPause(false)}
      ><Dessin s={s.k} o={pour} /></div>
      <div className="dh-texte" key={`t${s.k}`} aria-live="polite"><h2 className={s.titre.length > 40 ? 'dh-long' : undefined}>{s.titre.replace(' ?', '\u00a0?')}</h2><p>{s.texte}</p></div>
      <div className="mt-auto pt-3">
        <Bouton vert={pour.invite} onClick={() => (derniere ? onFin() : aller(i + 1))}>{derniere ? fin : 'Suivant'}</Bouton>
        {onPasser && <button type="button" onClick={onPasser} className={`presse mx-auto mt-1 flex min-h-11 items-center px-5 text-[16px] font-semibold text-brume transition-opacity ${derniere ? 'pointer-events-none opacity-0' : ''}`} aria-hidden={derniere || undefined}>Passer</button>}
      </div>
    </div>
  )
}
