// « Dis Siri, ajoute une mangue dans NIDOO » (Elisa, 23 déc.) : ce qu'on peut dire, montré en vrai (la phrase se dit, l'article
// se pose dans la liste), l'autorisation d'Apple, et la phrase la plus courte. Ouvert depuis Réglages et depuis Courses.
import { ChevronDown, Mic, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { agendaPossible, useEtatAgenda } from '../lib/agendaTelephone'
import { isoJour } from '../lib/cours'
import { useCuisine } from '../lib/cuisine'
import { choc, select, success, tap } from '../lib/haptic'
import { lookOf } from '../lib/look'
import { useMaintenant } from '../lib/maintenant'
import { pont, pontSait } from '../lib/pont'
import { activerRappels, noterRappels, ramasserRappels, rappelsActifs, rappelsCoupes, rappelsPossibles } from '../lib/rappels'
import { reprisesDe } from '../lib/rythmeCourses'
import { apprendreSiri, instruireSiri, ramasserSiri, siriPossible } from '../lib/siri'
import { useHome } from '../lib/store'
import { useTablee } from '../lib/useTablee'
import { Demo } from './demo'
import { allerAuDebut } from '../lib/suivreDepli'
import { useAilleurs } from './fuseau'
import { IconeArticle } from './iconeArticle'
import { Btn, Sheet, Switch, Volet } from './ui'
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
        const relire = async () => {
          await reload()
          await new Promise((r) => window.setTimeout(r, 60))
          return vu.current
        }
        const perdu = (nom: string) => toast(`Siri n’a pas pu noter « ${nom} ». Ajoute-le ici.`, 'err')
        const noms = [...(await ramasserSiri(api, vu.current, { relire, perdu })), ...(await ramasserRappels(api, vu.current).catch(() => []))]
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
  // pour combien on cuisine : « Pour combien de personnes ? D'habitude, c'est 2. »
  const cuisine = useCuisine(api, fid)
  const tablee = useTablee(cuisine.prefs, useMemo(() => state.members.map((m) => ({ m, age: lookOf(m.avatar, m.user_id ?? m.id).a })), [state.members]))
  // et ce qui change la réponse (Elisa, 27 déc.) : qui n'est pas là, les allergies (sans dire de qui : Siri parle tout haut), les
  // courses qui reviennent. Les allergies ne partent que si on les connaît vraiment.
  const jour = isoJour(useMaintenant())
  const pourSiri = useMemo(() => {
    const { repas, prive } = tablee.aVenir(new Date(`${jour}T12:00`), 21)
    return {
      personnes: Math.max(1, tablee.tous.length), ages: tablee.tous,
      ...(Object.keys(repas).length ? { tablee: repas, planPrive: prive } : {}),
      ...(cuisine.connue && tablee.prefs.allergies.length ? { allergies: tablee.prefs.allergies } : {}),
      reprises: reprisesDe(fid, state.items).filter((r) => r.fin >= jour).slice(0, 12),
    }
  }, [tablee, cuisine.connue, jour, fid, state.items])
  // les prénoms, les lieux, l'agenda, où est la maison : Siri les apprend au calme, une fois la maison affichée
  const loin = useAilleurs()
  const voyage = !!loin
  useEffect(() => {
    const t = window.setTimeout(() => instruireSiri(state, pourSiri), 1500)
    return () => window.clearTimeout(t)
  }, [state, pourSiri, voyage])
  return null
}

/** Une chose qu'on peut dire à Siri : son image, la phrase, et ce qui arrive dans Nidoo. */
type Ligne = { nom: string; detail: string; /** une course : son icône d'article */ article?: boolean; /** une autre image que celle de la tuile */ art?: string }
type Exemple = { cle: string; titre: string; art: string; dit: string; siri?: string; suite?: string; ligne: Ligne }
/** Tout ce que Siri sait ajouter (Elisa, 23 déc. : « regarde dans l'application, fais un emoji pour voir ce qui peut être
 *  ajouté par Siri »). Les mêmes phrases que dans l'iPhone (ios/App/App/SiriRaccourcis.swift). `proche` : quelqu'un qui a
 *  l'appli, pour le câlin. */
const exemples = (proche: string | null): Exemple[] => (pontSait('rappels') || import.meta.env.MODE === 'demo' ? NEUFS(proche) : AVANT)
/** Cette appli sait-elle répondre, déplacer, et faire sonner une tâche ? (à partir du 26 déc. au soir) */
const saitRepondre = () => pontSait('siriRepond') || import.meta.env.MODE === 'demo'
const NEUFS = (proche: string | null): Exemple[] => [
  // Une seule phrase chaque fois, essayées avec Siri sur iOS 26.2 les 25 et 26 déc. « Ajoute dentiste demain… » et « … au menu »
  // partent dans le Calendrier d'Apple ; « rappelle-moi… » et « à ma liste de… » arrivent dans Nidoo, même s'il entend « Niloo ».
  { cle: 'course', titre: 'Course', art: 'courses/mangue', dit: 'ajoute une mangue à ma liste de courses dans Nidoo', ligne: { nom: 'Mangue', detail: 'Liste de courses', article: true } },
  { cle: 'rdv', titre: 'Rendez-vous', art: 'picto-rdv', dit: 'rappelle-moi le dentiste demain à 14 heures dans Nidoo', ligne: { nom: 'Dentiste', detail: 'Agenda · demain à 14 h' } },
  { cle: 'tache', titre: 'Tâche', art: 'picto-missions', ...(saitRepondre() ? { dit: 'rappelle-moi demain à 18 heures de sortir les poubelles dans Nidoo', ligne: { nom: 'Sortir les poubelles', detail: 'Ton iPhone sonne demain à 18 h' } } : { dit: 'rappelle-moi de sortir les poubelles demain dans Nidoo', ligne: { nom: 'Sortir les poubelles', detail: 'À faire · demain' } }) },
  { cle: 'envie', titre: 'Wishlist', art: 'picto-cadeau', dit: 'ajoute un casque à ma wishlist dans Nidoo', ligne: { nom: 'Casque', detail: 'Ta wishlist' } },
  { cle: 'lieu', titre: 'Resto, sortie', art: 'picto-sortie', dit: 'ajoute Chez Marcel à ma liste de restos dans Nidoo', ligne: { nom: 'Chez Marcel', detail: 'Tes restos' } },
  { cle: 'repas', titre: 'Repas', art: 'picto-repas', dit: 'ajoute des lasagnes samedi soir à ma liste de repas dans Nidoo', ligne: { nom: 'Lasagnes bolognaise', detail: 'Repas · samedi soir' } },
  { cle: 'mot', titre: 'Message à la famille', art: 'geste-mot', dit: 'note pour la famille je rentre tard dans Nidoo', ligne: { nom: 'Je rentre tard', detail: 'Fil de la famille' } },
  ...(proche ? [{ cle: 'calin', titre: 'Câlin', art: 'geste-calin', dit: `envoie un câlin à ${proche} dans Nidoo`, ligne: { nom: `Un câlin à ${proche}`, detail: 'Ses attentions' } }] : []),
  { cle: 'tout', titre: 'Tout-en-un', art: 'picto-etoile', dit: 'note dans Nidoo', siri: 'Je t’écoute.', suite: pontSait('siriCerveau') ? 'Est-ce que tu peux m’ajouter du lait et des œufs' : 'Du lait et des œufs', ligne: { nom: 'Lait et œufs', detail: 'Liste de courses', art: 'picto-courses' } },
]
/** Ce que Siri sait répondre et changer (Elisa, 26 déc. : « prends en compte et améliore notre système ») : seulement dans une appli
 *  qui le sait. */
const DEMANDES: Exemple[] = [
  { cle: 'agenda', titre: 'Agenda', art: 'picto-agenda', dit: 'qu’est-ce qu’on a demain dans Nidoo', ligne: { nom: 'Dentiste à 14 h', detail: 'Siri te répond' } },
  { cle: 'menu', titre: 'Menu', art: 'picto-repas', dit: 'on mange quoi ce soir dans Nidoo', ligne: { nom: 'Lasagnes', detail: 'Siri te répond' } },
  { cle: 'changer', titre: 'Changer', art: 'picto-rdv', dit: 'demande à Nidoo', siri: 'Je t’écoute.', suite: 'Déplace le dentiste à jeudi', ligne: { nom: 'Dentiste', detail: 'Agenda · jeudi à 14 h' } },
]
/** Une appli installée avant le 26 déc. ne comprend pas encore ces rendez-vous, ces repas et ces câlins en une phrase. */
const AVANT: Exemple[] = [
  { cle: 'course', titre: 'Course', art: 'courses/mangue', dit: 'ajoute une mangue à ma liste de courses dans\u00a0Nidoo', ligne: { nom: 'Mangue', detail: 'Liste de courses', article: true } },
  { cle: 'tache', titre: 'Tâche', art: 'picto-missions', dit: 'ajoute sortir les poubelles à ma liste de tâches dans\u00a0Nidoo', ligne: { nom: 'Sortir les poubelles', detail: 'À faire' } },
  { cle: 'envie', titre: 'Wishlist', art: 'picto-cadeau', dit: 'ajoute un casque à ma wishlist dans\u00a0Nidoo', ligne: { nom: 'Casque', detail: 'Ta wishlist' } },
  { cle: 'lieu', titre: 'Resto, sortie', art: 'picto-sortie', dit: 'ajoute Chez Marcel à ma liste de restos dans\u00a0Nidoo', ligne: { nom: 'Chez Marcel', detail: 'Tes restos' } },
  { cle: 'mot', titre: 'Message à la famille', art: 'geste-mot', dit: 'écris à ma famille dans\u00a0Nidoo', siri: 'Qu’est-ce que tu veux leur dire ?', suite: 'Je rentre tard', ligne: { nom: 'Je rentre tard', detail: 'Fil de la famille' } },
  { cle: 'rdv', titre: 'Tout-en-un', art: 'picto-etoile', dit: 'note dans\u00a0Nidoo', siri: 'Je t’écoute.', suite: 'Dentiste demain à 14\u00a0heures', ligne: { nom: 'Dentiste', detail: 'Agenda · demain à 14\u00a0h', art: 'picto-rdv' } },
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

/** Une ligne qui se déplie ; ce qu'elle contient n'est monté qu'en l'ouvrant (son film repart du début), et reste le temps de
 *  se replier. */
function Repli({ titre, ouvert, onOuvrir, children }: { titre: string; ouvert: boolean; onOuvrir: (oui: boolean) => void; children: ReactNode }) {
  const [vu, setVu] = useState(0)
  return (
    <div className="mt-3 overflow-hidden rounded-[20px] bg-carte shadow-carte first-of-type:mt-4">
      <button type="button" data-au-debut="" aria-expanded={ouvert} onClick={(e) => { select(); onOuvrir(!ouvert); if (!ouvert) { setVu((x) => x + 1); allerAuDebut(e.currentTarget) } }} className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left active:bg-doux">
        <span className="min-w-0 flex-1 text-corps font-semibold text-encre">{titre}</span>
        <ChevronDown size={18} className={`shrink-0 text-brume transition-transform duration-300 ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <Volet ouvert={ouvert}><div key={vu} className="px-4">{vu > 0 && children}</div></Volet>
    </div>
  )
}

/** « … à ma liste de courses », sans « dans Nidoo » : Siri écrit dans les Rappels d'Apple ; Nidoo y reprend la liste « Courses »
 *  si on le veut (Elisa, 26 déc. ; lib/rappels.ts). */
function RappelsCourses() {
  const { state, api, reload, toast } = useHome()
  const fid = state.family.id, moi = state.me.id
  const [actif, setActif] = useState(() => rappelsActifs(fid, moi))
  const [attend, setAttend] = useState(false)
  const [souci, setSouci] = useState<'refuse' | 'liste' | null>(null)
  // activé ici, mais l'accès retiré depuis dans les Réglages de l'iPhone : l'interrupteur restait allumé, et rien n'arrivait
  useEffect(() => {
    if (!rappelsActifs(fid, moi)) return
    let la = true
    void rappelsCoupes().then((x) => { if (la && x) (setActif(false), setSouci('refuse')) })
    return () => void (la = false)
  }, [fid, moi])
  const changer = async (oui: boolean) => {
    setSouci(null)
    if (!oui) return (noterRappels(fid, moi, false), setActif(false))
    setAttend(true)
    try {
      const r = await activerRappels(fid, moi)
      setActif(r.etat === 'oui')
      if (r.etat !== 'oui') return setSouci('refuse')
      if (!r.nom) return setSouci('liste')
      success()
      const noms = await ramasserRappels(api, state)
      if (noms.length) (await reload(), toast(noms.length > 1 ? `${noms.length} articles repris des Rappels` : `« ${noms[0]} » repris des Rappels`, 'info'))
    } catch {
      toast('Je n’ai pas pu ouvrir les Rappels. Réessaie dans un instant.')
    } finally {
      setAttend(false)
    }
  }
  return (
    <div className="pb-3">
      <div className="flex min-h-[64px] items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-sous font-semibold leading-snug text-encre">« Dis Siri, ajoute un avocat à ma liste de courses »</span>
          <span className="mt-0.5 block text-note leading-snug text-brume">Siri ajoute les articles dans Rappels. À l’ouverture de Nidoo, ils sont importés puis cochés dans Rappels.</span>
        </span>
        <Switch on={actif} disabled={attend} onChange={(v) => void changer(v)} label="Reprendre ma liste Courses des Rappels" />
      </div>
      {souci === 'refuse' && <p className="mt-2 text-note leading-snug text-brume">Nidoo n’a pas accès à tes Rappels. <a href="app-settings:" onClick={() => tap()} className="font-semibold text-teinte-fonce">Ouvrir les réglages</a></p>}
      {souci === 'liste' && <p className="mt-2 text-note leading-snug text-brume">Crée une liste « Courses Nidoo » dans l’app Rappels, et c’est prêt.</p>}
    </div>
  )
}

export function SiriSheet({ onClose, onAgenda }: { onClose: () => void; /** ouvrir « Synchroniser mon agenda » */ onAgenda?: () => void }) {
  const { state } = useHome()
  const etatAgenda = useEtatAgenda(state.family.id, state.me.id)
  const AJOUTS = useMemo(() => exemples(state.members.find((m) => m.user_id && m.id !== state.me.id)?.display_name.split(' ')[0] ?? null), [state.members, state.me.id])
  const EXEMPLES = useMemo(() => (saitRepondre() ? [...DEMANDES, ...AJOUTS] : AJOUTS), [AJOUTS])
  // (la démonstration commence par une course, le plus courant)
  const debut = EXEMPLES.length - AJOUTS.length
  const [n, setN] = useState(debut)
  const [tour, setTour] = useState(0)
  const [seul, setSeul] = useState(true)
  const [etat, setEtat] = useState<'oui' | 'non' | 'demander' | null>(null)
  const [attend, setAttend] = useState(false)
  const scene = useRef<HTMLDivElement>(null)
  /** la ligne ouverte tout en bas : une seule à la fois, on en voit le début (Elisa, 27 déc.) */
  const [deplie, setDeplie] = useState<'sans' | 'phrase' | null>(null)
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
      <p className="mt-1 text-sous text-brume">Touche une image pour découvrir ce que tu peux demander à Siri.</p>
      <div ref={scene} className="mt-4 flex min-h-[256px] scroll-mt-3 flex-col rounded-[24px] bg-teinte-doux p-4" role="img" aria-label={`Exemple : « Dis Siri, ${EXEMPLES[n].dit} »`}>
        <Scene key={`${n}-${tour}`} e={EXEMPLES[n]} onFini={suivant} main={!seul} />
      </div>
      {([['Demander', EXEMPLES.slice(0, debut), 0], ['Ajouter', AJOUTS, debut]] as const).filter(([, l]) => l.length).map(([nom, l, d]) => (
        <div key={nom} className="mt-4" role="group" aria-label={nom === 'Ajouter' ? 'Ce que Siri sait ajouter' : 'Ce que Siri sait répondre et changer'}>
          {debut > 0 && <h4 className="mb-2 px-1 text-sous font-bold text-encre">{nom}</h4>}
          <div className="grid grid-cols-3 gap-2">
            {l.map((e, i) => (
              <button key={e.cle} type="button" aria-pressed={d + i === n} aria-label={`${e.titre} : « Dis Siri, ${e.dit} »`} onClick={() => montrer(d + i)}
                className={`presse flex min-h-[86px] flex-col items-center justify-center gap-1.5 rounded-[18px] px-1 pb-2 pt-2.5 text-center text-[13px] font-semibold leading-tight transition-[background-color,box-shadow] duration-200 ${d + i === n ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_2px_var(--color-teinte)]' : 'bg-carte text-encre shadow-carte'}`}>
                <img src={`./art/${e.art}.webp`} alt="" draggable={false} className={`h-10 w-10 object-contain ${d + i === n ? 'siri-hop' : ''}`} />
                {e.titre}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="mt-4 text-note leading-snug text-brume">Finis bien par « dans Nidoo », sinon l’iPhone ouvre Plans, ses Rappels ou son Calendrier. La première fois, touche « Activer ».</p>
      {etat === 'non' && (
        <p className="mt-2 text-note leading-snug text-brume">Siri n’est pas autorisé pour Nidoo. <a href="app-settings:" onClick={() => tap()} className="font-semibold text-teinte-fonce">Ouvrir les réglages</a></p>
      )}
      {rappelsPossibles() && (
        <Repli titre="Sans dire « Nidoo »" ouvert={deplie === 'sans'} onOuvrir={(oui) => setDeplie(oui ? 'sans' : null)}>
          <RappelsCourses />
          {onAgenda && agendaPossible() && (
            <button type="button" onClick={() => (select(), onAgenda())} className="flex min-h-[64px] w-full items-center gap-3 border-t border-trait py-3 text-left active:opacity-70">
              <span className="min-w-0 flex-1">
                <span className="block text-sous font-semibold leading-snug text-encre">« Dis Siri, ajoute dentiste demain à 14 h »</span>
                <span className="mt-0.5 block text-note leading-snug text-brume">Siri ajoute le rendez-vous dans Calendrier. Nidoo l’importe ensuite.</span>
              </span>
              <span className="shrink-0 text-sous font-semibold text-teinte-fonce">{etatAgenda ?? 'Activer'}</span>
            </button>
          )}
        </Repli>
      )}
      <Repli titre="Ma phrase à moi" ouvert={deplie === 'phrase'} onOuvrir={(oui) => setDeplie(oui ? 'phrase' : null)}>
        <div style={{ ['--demo-h' as string]: 'clamp(200px, 36vh, 340px)' }}><Demo nom="siri-raccourci" /></div>
        <p className="mt-3 text-sous text-encre">Ensuite, dis juste « Dis Siri, note maison ».</p>
        <a href="shortcuts://" onClick={() => tap()} className="presse mb-4 mt-3.5 inline-flex min-h-11 items-center rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">Ouvrir Raccourcis</a>
      </Repli>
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
          <span className="block text-sous font-bold tracking-[-0.25px] text-encre">« Dis Siri, ajoute une mangue à ma liste de courses dans Nidoo »</span>
          <span className="block text-note text-teinte-fonce">Sans ouvrir l’appli</span>
        </span>
      </button>
      <button type="button" onClick={() => (tap(), onFermer())} aria-label="Fermer" className="presse grid h-11 w-11 shrink-0 place-items-center text-brume"><X size={17} strokeWidth={2.6} /></button>
    </div>
  )
}
