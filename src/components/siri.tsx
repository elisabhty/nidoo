// « Dis Siri, ajoute une mangue dans NIDOO » (Elisa, 23 déc.) : ce qu'on peut dire, montré en vrai (la phrase se dit, l'article
// se pose dans la liste), l'autorisation d'Apple, et la phrase la plus courte. Ouvert depuis Réglages et depuis Courses.
import { ChevronDown, Mic, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { choc, select, success, tap } from '../lib/haptic'
import { pont, pontSait } from '../lib/pont'
import { apprendreSiri, instruireSiri, ramasserSiri, siriPossible } from '../lib/siri'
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
  useEffect(() => {
    const t = window.setTimeout(() => void apprendreSiri().catch(() => undefined), 4000)
    return () => window.clearTimeout(t)
  }, [])
  // les prénoms, les lieux, l'agenda : Siri les apprend au calme, une fois la maison affichée
  useEffect(() => {
    const t = window.setTimeout(() => instruireSiri(state), 1500)
    return () => window.clearTimeout(t)
  }, [state])
  return null
}

/** Une chose qu'on peut dire à Siri : son image, la phrase, et ce qui arrive dans Nidoo. */
type Ligne = { nom: string; detail: string; /** une course : son icône d'article */ article?: boolean; /** une autre image que celle de la tuile */ art?: string }
type Exemple = { cle: string; titre: string; art: string; dit: string; siri?: string; suite?: string; ligne: Ligne }
/** Tout ce que Siri sait ajouter (Elisa, 23 déc. : « regarde dans l'application, fais un emoji pour voir ce qui peut être
 *  ajouté par Siri »). Les mêmes phrases que dans l'iPhone (ios/App/App/SiriRaccourcis.swift). `proche` : quelqu'un qui a
 *  l'appli, pour le câlin. */
const exemples = (proche: string | null): Exemple[] => [
  { cle: 'course', titre: 'Course', art: 'courses/mangue', dit: 'ajoute une mangue dans Nidoo', ligne: { nom: 'Mangue', detail: 'Liste de courses', article: true } },
  // (« ajoute un rendez-vous… » peut ouvrir le Calendrier d'Apple : « note dans Nidoo » marche à chaque fois)
  { cle: 'rdv', titre: 'Rendez-vous', art: 'picto-rdv', dit: 'note dans Nidoo', siri: 'Je t’écoute.', suite: 'Coiffeur samedi à 10 heures', ligne: { nom: 'Coiffeur', detail: 'Agenda · samedi à 10 h' } },
  { cle: 'tache', titre: 'Tâche', art: 'picto-missions', dit: 'ajoute une tâche dans Nidoo', siri: 'Qu’est-ce qu’il y a à faire ?', suite: 'Sortir les poubelles demain', ligne: { nom: 'Sortir les poubelles', detail: 'À faire · demain' } },
  { cle: 'envie', titre: 'Wishlist', art: 'picto-cadeau', dit: 'ajoute un cadeau dans Nidoo', siri: 'Qu’est-ce qui te ferait plaisir ?', suite: 'Un casque', ligne: { nom: 'Casque', detail: 'Ta wishlist' } },
  { cle: 'lieu', titre: 'Resto, sortie', art: 'picto-sortie', dit: 'ajoute un resto dans Nidoo', siri: 'Quel resto, ou quelle sortie ?', suite: 'Chez Marcel à Lyon', ligne: { nom: 'Chez Marcel', detail: 'Tes restos · Lyon' } },
  { cle: 'repas', titre: 'Repas', art: 'picto-repas', dit: 'ajoute un repas dans Nidoo', siri: 'Quel plat, et pour quand ?', suite: 'Des lasagnes samedi soir', ligne: { nom: 'Lasagnes bolognaise', detail: 'Repas · samedi soir' } },
  { cle: 'mot', titre: 'Mot au fil', art: 'geste-mot', dit: 'écris à ma famille dans Nidoo', siri: 'Qu’est-ce que tu veux leur dire ?', suite: 'Je rentre un peu plus tard', ligne: { nom: 'Je rentre un peu plus tard', detail: 'Fil de la famille' } },
  ...(proche ? [{ cle: 'calin', titre: 'Câlin', art: 'geste-calin', dit: `envoie un câlin à ${proche} dans Nidoo`, ligne: { nom: `Un câlin à ${proche}`, detail: 'Ses attentions' } }] : []),
  { cle: 'tout', titre: 'Tout-en-un', art: 'picto-etoile', dit: 'note dans Nidoo', siri: 'Je t’écoute.', suite: pontSait('siriCerveau') ? 'Est-ce que tu peux m’ajouter du lait et des œufs' : 'Du lait et des œufs', ligne: { nom: 'Lait et œufs', detail: 'Liste de courses', art: 'picto-courses' } },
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
      ...(main ? [...e.dit.split(' ').map((_, i) => window.setTimeout(select, 250 + i * PAR_MOT)), ...(e.suite ?? '').split(' ').filter(Boolean).map((_, i) => window.setTimeout(select, debutSuite + 200 + i * PAR_MOT)), window.setTimeout(choc, finTout + 640)] : []),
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
      <div className="mt-auto pt-3">
        <div className="siri-pose flex min-h-[56px] items-center gap-3 rounded-[16px] bg-carte px-3 py-2 shadow-carte" style={{ animationDelay: `${finTout + 350}ms` }}>
          {e.ligne.article ? <IconeArticle nom={e.ligne.nom} taille={38} /> : <img src={`./art/${e.ligne.art ?? e.art}.webp`} alt="" draggable={false} className="h-[38px] w-[38px] shrink-0 object-contain" />}
          <span className="min-w-0 flex-1">
            <span className="block text-corps font-semibold leading-tight text-encre">{e.ligne.nom}</span>
            <span className="mt-0.5 block text-note text-brume">{e.ligne.detail}</span>
          </span>
          {/* un exemple, pas un ajout : la coche verte attend une vraie confirmation (audit du 25 déc.) */}
          <span className="shrink-0 rounded-full bg-remplissage px-2.5 py-1 text-[12px] font-bold text-brume">Exemple</span>
        </div>
      </div>
    </>
  )
}

export function SiriSheet({ onClose }: { onClose: () => void }) {
  const { state } = useHome()
  const EXEMPLES = useMemo(() => exemples(state.members.find((m) => m.user_id && m.id !== state.me.id)?.display_name.split(' ')[0] ?? null), [state.members, state.me.id])
  const [n, setN] = useState(0)
  const [tour, setTour] = useState(0)
  const [seul, setSeul] = useState(true)
  const [etat, setEtat] = useState<'oui' | 'non' | 'demander' | null>(null)
  const [attend, setAttend] = useState(false)
  const [court, setCourt] = useState(false)
  const scene = useRef<HTMLDivElement>(null)
  const montrer = (i: number) => {
    select()
    setSeul(false)
    setN(i)
    setTour((x) => x + 1)
    // sur un petit écran, la scène a pu défiler plus haut : elle revient sous les yeux
    scene.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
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
  }, [seul, EXEMPLES.length])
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
      <h3 className="font-rond text-titre3">Exemples à dire à Siri</h3>
      <p className="mt-1 text-sous text-brume">Touche une image pour voir quoi dire. S’il y a deux phrases, attends que Siri réponde entre les deux.</p>
      <div ref={scene} className="mt-4 flex min-h-[256px] scroll-mt-3 flex-col rounded-[24px] bg-teinte-doux p-4" role="img" aria-label={`Exemple : « Dis Siri, ${EXEMPLES[n].dit} »`}>
        <Scene key={`${n}-${tour}`} e={EXEMPLES[n]} onFini={suivant} main={!seul} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Ce que Siri sait ajouter">
        {EXEMPLES.map((e, i) => (
          <button key={e.cle} type="button" aria-pressed={i === n} aria-label={`${e.titre} : « Dis Siri, ${e.dit} »`} onClick={() => montrer(i)}
            className={`presse flex min-h-[86px] flex-col items-center justify-center gap-1.5 rounded-[18px] px-1 pb-2 pt-2.5 text-center text-[13px] font-semibold leading-tight transition-[background-color,box-shadow] duration-200 ${i === n ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_2px_var(--color-teinte)]' : 'bg-carte text-encre shadow-carte'}`}>
            <img src={`./art/${e.art}.webp`} alt="" draggable={false} className={`h-10 w-10 object-contain ${i === n ? 'siri-hop' : ''}`} />
            {e.titre}
          </button>
        ))}
      </div>
      <p className="mt-4 text-note leading-snug text-brume">Dis bien « dans Nidoo », sinon l’iPhone ouvre Plans, ses Rappels ou son Calendrier. La première fois, touche « Activer ».</p>
      {etat === 'non' && (
        <p className="mt-2 text-note leading-snug text-brume">Siri n’est pas autorisé pour Nidoo. <a href="app-settings:" onClick={() => tap()} className="font-semibold text-teinte-fonce">Ouvrir les Réglages</a></p>
      )}
      <div className="mt-4 overflow-hidden rounded-[20px] bg-carte shadow-carte">
        <button type="button" aria-expanded={court} onClick={() => (select(), setCourt((x) => !x))} className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left active:bg-doux">
          <span className="min-w-0 flex-1 text-corps font-semibold text-encre">Sans dire « Nidoo »</span>
          <ChevronDown size={18} className={`shrink-0 text-brume transition-transform duration-300 ${court ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <Volet ouvert={court} guider="contenu">
          <div className="px-4 pb-4">
            <ol className="space-y-2.5">
              {['Dans l’appli Raccourcis, touche le + en haut.', 'Cherche Nidoo et choisis « Noter dans Nidoo ».', 'Appelle le raccourci « Note maison », puis touche OK.'].map((t, i) => (
                <li key={t} className="flex gap-3 text-sous text-encre">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teinte-doux text-note font-bold text-teinte-fonce" aria-hidden="true">{i + 1}</span>
                  <span className="min-w-0 flex-1 pt-0.5">{t}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sous text-encre">Ensuite, dis juste « Dis Siri, note maison ».</p>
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
