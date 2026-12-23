// « Dis Siri, ajoute une mangue dans NIDOO » (Elisa, 23 déc.) : ce qu'on peut dire, montré en vrai (la phrase se dit, l'article
// se pose dans la liste), l'autorisation d'Apple, et la phrase la plus courte. Ouvert depuis Réglages et depuis Courses.
import { Check, ChevronDown, Mic, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { choc, select, success, tap } from '../lib/haptic'
import { pont } from '../lib/pont'
import { instruireSiri, ramasserSiri, siriPossible } from '../lib/siri'
import { useHome } from '../lib/store'
import { IconeArticle } from './iconeArticle'
import { Btn, Sheet, Volet } from './ui'
import './siri.css'

/** Rien à l'écran : ce qui a été dit à Siri sans réseau entre dans la liste à l'ouverture et au retour dans l'appli. */
export function SuiviSiri() {
  const { state, api, reload, toast } = useHome()
  const fid = state.family.id
  const vu = useRef(state)
  vu.current = state
  useEffect(() => {
    if (!siriPossible()) return
    const relire = async () => {
      if (document.visibilityState !== 'visible' || vu.current.family.id !== fid) return
      try {
        const noms = await ramasserSiri(api, vu.current)
        if (!noms.length) return
        await reload()
        toast(noms.length > 1 ? `Siri a noté ${noms.length} choses pour toi` : `Siri a noté « ${noms[0]} »`, 'info')
      } catch {
        /* pas de réseau : les mots restent dans l'iPhone jusqu'à la prochaine ouverture */
      }
    }
    void relire()
    const retour = () => void relire()
    document.addEventListener('visibilitychange', retour)
    return () => document.removeEventListener('visibilitychange', retour)
  }, [fid, api, reload, toast])
  // les prénoms, les lieux, l'agenda : Siri les apprend au calme, une fois la maison affichée
  useEffect(() => {
    const t = window.setTimeout(() => instruireSiri(state), 1500)
    return () => window.clearTimeout(t)
  }, [state])
  return null
}

type Exemple = { titre: string; dit: string; siri?: string; suite?: string; articles: { nom: string; qte?: string }[] }
const EXEMPLES: Exemple[] = [
  { titre: 'Un article', dit: 'ajoute une mangue dans Nidoo', articles: [{ nom: 'Mangue' }] },
  { titre: 'Plusieurs', dit: 'ajoute du lait et six œufs à ma liste de courses dans Nidoo', articles: [{ nom: 'Lait' }, { nom: 'Œufs', qte: '6' }] },
  { titre: 'Siri te demande', dit: 'courses Nidoo', siri: 'Qu’est-ce qu’il faut acheter ?', suite: 'Deux kilos de pommes', articles: [{ nom: 'Pommes', qte: '2 kg' }] },
]
const PAR_MOT = 130

const Mots = ({ texte, depart }: { texte: string; depart: number }) => (
  <>
    {texte.split(' ').map((m, i, tous) => (
      <span key={i} className="siri-mot" style={{ animationDelay: `${depart + i * PAR_MOT}ms` }}>{m}{i < tous.length - 1 ? ' ' : ''}</span>
    ))}
  </>
)

/** La scène : la phrase se dit, Siri répond, l'article se pose. */
function Scene({ e, onFini, main }: { e: Exemple; onFini: () => void; /** choisi du doigt : la phrase se sent dans la main */ main: boolean }) {
  const dire = (t: string) => t.split(' ').length * PAR_MOT
  const finDit = 250 + dire(e.dit)
  const debutSuite = finDit + 900
  const finTout = e.suite ? debutSuite + 350 + dire(e.suite) : finDit
  const [parle, setParle] = useState(true)
  useEffect(() => {
    const t = [
      window.setTimeout(() => setParle(false), finDit),
      ...(e.suite ? [window.setTimeout(() => setParle(true), debutSuite), window.setTimeout(() => setParle(false), finTout)] : []),
      ...(main ? [...e.dit.split(' ').map((_, i) => window.setTimeout(select, 250 + i * PAR_MOT)), ...(e.suite ?? '').split(' ').filter(Boolean).map((_, i) => window.setTimeout(select, debutSuite + 200 + i * PAR_MOT)), ...e.articles.map((_, i) => window.setTimeout(choc, finTout + 640 + i * 160))] : []),
      window.setTimeout(onFini, finTout + 3400),
    ]
    return () => t.forEach((x) => window.clearTimeout(x))
  }, [e, finDit, debutSuite, finTout, onFini, main])
  return (
    <>
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teinte text-white" aria-hidden="true">
          <span className="siri-voix flex items-center gap-[3px]" data-parle={parle ? '' : undefined}><i /><i /><i /><i /><i /></span>
        </span>
        <p className="min-w-0 flex-1 pt-1.5 text-[19px] font-bold leading-[1.3] text-encre"><span className="text-teinte-fonce">Dis Siri, </span><Mots texte={e.dit} depart={250} /></p>
      </div>
      {e.siri && (
        <div className="mt-2.5 space-y-1.5 pl-[50px]">
          <p className="siri-pose text-sous font-semibold text-brume" style={{ animationDelay: `${finDit + 250}ms` }}>{e.siri}</p>
          <p className="text-corps font-bold text-encre"><Mots texte={e.suite!} depart={debutSuite + 200} /></p>
        </div>
      )}
      <ul className="mt-auto space-y-1.5 pt-3">
        {e.articles.map((a, i) => (
          <li key={a.nom} className="siri-pose flex min-h-[52px] items-center gap-3 rounded-[16px] bg-carte px-3 shadow-carte" style={{ animationDelay: `${finTout + 350 + i * 160}ms` }}>
            <IconeArticle nom={a.nom} taille={36} />
            <span className="min-w-0 flex-1 text-corps font-semibold text-encre">{a.nom}{a.qte && <span className="ml-1.5 text-sous font-semibold text-brume">{a.qte}</span>}</span>
            <span className="siri-coche grid h-6 w-6 place-items-center rounded-full bg-[#2F9E62] text-white" style={{ animationDelay: `${finTout + 640 + i * 160}ms` }} aria-hidden="true"><Check size={14} strokeWidth={3.4} /></span>
          </li>
        ))}
      </ul>
    </>
  )
}

export function SiriSheet({ onClose }: { onClose: () => void }) {
  const [n, setN] = useState(0)
  const [tour, setTour] = useState(0)
  const [seul, setSeul] = useState(true)
  const [etat, setEtat] = useState<'oui' | 'non' | 'demander' | null>(null)
  const [attend, setAttend] = useState(false)
  const [court, setCourt] = useState(false)
  useEffect(() => {
    const lire = () => void pont?.siri({ demander: false }).then((r) => setEtat(r.etat), () => undefined)
    lire()
    // (on revient des Réglages de l'iPhone : l'autorisation a pu changer)
    document.addEventListener('visibilitychange', lire)
    return () => document.removeEventListener('visibilitychange', lire)
  }, [])
  // tant qu'on n'a rien touché, les exemples se suivent ; sinon celui qu'on a choisi reste posé
  const suivant = useCallback(() => {
    if (!seul || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setN((x) => (x + 1) % EXEMPLES.length)
    setTour((x) => x + 1)
  }, [seul])
  const autoriser = async () => {
    tap()
    setAttend(true)
    try {
      const r = await pont!.siri({ demander: true })
      setEtat(r.etat)
      if (r.etat === 'oui') success()
    } catch {
      /* la question d'Apple n'a pas pu s'ouvrir : le bouton reste */
    } finally {
      setAttend(false)
    }
  }
  return (
    <Sheet title="Dis Siri" onClose={onClose} footer={etat === 'demander' ? <Btn disabled={attend} onClick={() => void autoriser()}>Autoriser Siri</Btn> : <Btn onClick={onClose}>{etat === 'oui' ? 'C’est prêt' : 'Compris'}</Btn>}>
      <p className="text-sous text-brume">Ajoute à la liste sans ouvrir Nidoo : en cuisine, en voiture, les mains prises.</p>
      <div className="mt-4 flex min-h-[236px] flex-col rounded-[24px] bg-teinte-doux p-4" role="img" aria-label={`Exemple : « Dis Siri, ${EXEMPLES[n].dit} »`}>
        <Scene key={`${n}-${tour}`} e={EXEMPLES[n]} onFini={suivant} main={!seul} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5" role="group" aria-label="Exemples">
        {EXEMPLES.map((e, i) => (
          <button key={e.titre} type="button" aria-pressed={i === n} onClick={() => (select(), setSeul(false), setN(i), setTour((x) => x + 1))}
            className={`presse flex min-h-11 items-center justify-center rounded-[14px] px-1.5 text-center text-[13px] font-semibold leading-tight transition-colors duration-200 ${i === n ? 'bg-teinte text-white' : 'bg-neutre text-encre'}`}>
            {e.titre}
          </button>
        ))}
      </div>
      <p className="mt-4 text-note leading-snug text-brume">Dis bien « dans Nidoo » : sans ce mot, l’iPhone range l’article dans ses Rappels.</p>
      {etat === 'non' && (
        <p className="mt-2 text-note leading-snug text-brume">Siri n’est pas autorisé pour Nidoo. <a href="app-settings:" onClick={() => tap()} className="font-semibold text-teinte-fonce">Ouvrir les Réglages</a></p>
      )}
      <div className="mt-4 overflow-hidden rounded-[20px] bg-carte shadow-carte">
        <button type="button" aria-expanded={court} onClick={() => (select(), setCourt((x) => !x))} className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left active:bg-doux">
          <span className="min-w-0 flex-1 text-corps font-semibold text-encre">Dire seulement « Dis Siri, courses »</span>
          <ChevronDown size={18} className={`shrink-0 text-brume transition-transform duration-300 ${court ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <Volet ouvert={court} guider="contenu">
          <div className="px-4 pb-4">
            <ol className="space-y-2.5">
              {['Dans l’appli Raccourcis, touche le + en haut.', 'Cherche Nidoo et choisis « Ajouter aux courses ».', 'Appelle le raccourci « Courses », puis touche OK.'].map((t, i) => (
                <li key={t} className="flex gap-3 text-sous text-encre">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teinte-doux text-note font-bold text-teinte-fonce" aria-hidden="true">{i + 1}</span>
                  <span className="min-w-0 flex-1 pt-0.5">{t}</span>
                </li>
              ))}
            </ol>
            <a href="shortcuts://" onClick={() => tap()} className="presse mt-3.5 inline-flex min-h-11 items-center rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">Ouvrir Raccourcis</a>
          </div>
        </Volet>
      </div>
    </Sheet>
  )
}

/** Dans Courses, une fois : l'idée, d'un toucher ; elle s'en va dès qu'on l'a ouverte ou fermée. */
export function IdeeSiri({ onOuvrir, onFermer }: { onOuvrir: () => void; onFermer: () => void }) {
  return (
    <div className="mt-2.5 flex items-center rounded-[18px] bg-teinte-doux">
      <button type="button" onClick={() => (select(), onOuvrir())} className="presse flex min-h-[60px] min-w-0 flex-1 items-center gap-3 py-2 pl-3 text-left">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teinte text-white" aria-hidden="true"><Mic size={19} strokeWidth={2.4} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sous font-bold text-encre">« Dis Siri, ajoute une mangue dans Nidoo »</span>
          <span className="block text-note text-teinte-fonce">Sans ouvrir l’appli</span>
        </span>
      </button>
      <button type="button" onClick={() => (tap(), onFermer())} aria-label="Fermer" className="presse grid h-11 w-11 shrink-0 place-items-center text-brume"><X size={17} strokeWidth={2.6} /></button>
    </div>
  )
}
