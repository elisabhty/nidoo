// « On installe la maison » (Elisa, 17 déc.) : les questions qui la remplissent pour de vrai, dès qu'on y entre pour la
// première fois. Une question par page, dans le même ciel et avec la même barre de lumière que la création
// (components/parcours.tsx) ; un seul bouton en bas, dont le texte suit la réponse : tant que rien n'est dit, il est en
// contour et passe la page. Tout s'enregistre au fur et à mesure dans la maison :
// fermer l'appli ne perd rien, on reprend à la même page. Les règles (quelles pages, qui remplit quel emploi du temps)
// sont dans lib/installation.ts.
//
// Les notifications et la position passent par la question d'iOS : notre page dit à quoi ça sert, puis un seul bouton,
// sans « Plus tard » à côté (Apple refuse une page qui détourne de sa question : on répond non là où il la pose).
import {
  Baby, Backpack, BellRing, BookOpen, Briefcase, CalendarPlus, CalendarSync, Check, ChevronRight, CookingPot, Globe, GraduationCap, Heart, House, ListChecks, MapPin, Phone, Plus, School, Send,
  Smartphone, Smile, Sun, UserRoundPlus, Users, X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AgendaTelephoneSheet } from '../components/agendaTelephone'
import { aDesCours, AjoutCoursSheet, DemanderCours, enfantsDe, useCours } from '../components/cours'
import { ReponsesCuisine } from '../components/cuisinePrefs'
import { GarderEnvieSheet } from '../components/boiteEnvies'
import { usePartager } from '../components/ouEst'
import { Parcours, Titre, type Pied } from '../components/parcours'
import { Personnalisation } from '../components/personnalisation'
import { nouvelEleve, PetitSheet, petitDe } from '../components/petit'
import { EventSheet } from '../components/sheets'
import { Avatar, Btn, Sheet, Switch } from '../components/ui'
import { ContactsUrgenceSheet, repertoire } from '../components/urgences'
import { agendaPossible, lireSync } from '../lib/agendaTelephone'
import { ecrireContacts, enregistrerContact, lireContacts, manqueContact, type ContactUrgence } from '../lib/contactsUrgence'
import { partagerAuWidgetUrgences } from '../lib/urgencesWidget'
import { ALLERGENES, REGIMES_MAISON, useCuisine, type PrefsCuisine } from '../lib/cuisine'
import { petille } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import {
  aUnPlanning, finirInstallation, garderInstallation, garderJournees, installationVide, jeSuisEnCours, libelleNiveau, lireInstallation, lireJournees, monEmploiDuTemps, pagesDe, pageVoisine, pourcentage, resumeInstallation, suspendreInstallation, telephoneParDefaut,
  type Attendu, type Installation as Donnees, type Journee, type Niveau, type Page,
} from '../lib/installation'
import { autorisation, type Autorisation } from '../lib/localisation'
import { encodeLook, lookOf, randomLook } from '../lib/look'
import { demanderNotifications, reponseNotifications } from '../lib/notifications'
import { dansLePays, garderPays, paysConfirme, paysDuTelephone } from '../lib/pays'
import { PERSOS } from '../lib/persos'
import { NATIF_IOS } from '../lib/pont'
import { enCours as partageEnCours } from '../lib/positions'
import { rappelParDefaut, reglerRappelParDefaut } from '../lib/rappelsEvenements'
import { shareInvite } from '../lib/share'
import { useHome } from '../lib/store'
import { PAYS, type Pays } from '../lib/telephone'
import type { Member } from '../lib/types'
import { isoJour, plusJours } from '../lib/cours'

const TITRES: Record<Page, { titre: string; sous: string }> = {
  famille: { titre: 'Qui vit avec toi ?', sous: 'Ajoute les enfants maintenant, ou laisse-⁠les arriver plus tard avec leur téléphone.' },
  moi: { titre: 'À quoi ressemblent tes journées ?', sous: 'Pour que Nidoo s’adapte à ton quotidien. Plusieurs réponses possibles.' },
  plannings: { titre: 'Chacun son rythme', sous: 'Ajoute ton emploi du temps ou celui d’un proche pour faciliter l’organisation de toute la famille.' },
  allergies: { titre: 'Des allergies à la maison ?', sous: 'On les écarte complètement des menus. Vérifie toujours les étiquettes : les marques varient.' },
  gouts: { titre: 'Et à table ?', sous: 'Vos régimes, et ce que vous n’aimez pas : Nidoo ne le proposera pas.' },
  notifs: { titre: 'Nidoo te prévient au bon moment', sous: 'Rien d’inutile : seulement ce que tu as demandé.' },
  position: { titre: 'Où es-tu ?', sous: 'Ton pays, et si tu veux, ta place sur la carte de la famille.' },
  contacts: { titre: 'Qui prévenir en cas d’urgence ?', sous: 'Un proche à appeler d’un toucher. Nidoo ne voit que la personne que tu choisis, pas le reste de tes contacts.' },
  debut: { titre: 'On commence ?', sous: 'Ajoute une première chose, ou entre tout de suite.' },
}

/** Un dessin au milieu, quand la page a de la place (sinon ses réponses la prennent toute). */
const IMAGES: Partial<Record<Page, string>> = { moi: 'picto-activite', plannings: 'organiser', allergies: 'picto-repas', notifs: 'picto-cloche', position: 'picto-lieu', contacts: 'geste-calin', debut: 'picto-missions' }

// ───────── Les petites pièces ─────────

/** Une réponse à cocher : son icône, son nom et, s'il le faut, ce que ça change. */
function Choix({ on, icone, label, aide, onClick }: { on: boolean; icone: ReactNode; label: string; aide?: string; onClick: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} onClick={() => (select(), onClick())}
      className={`presse choix-pop flex w-full items-center gap-3 rounded-[18px] bg-carte px-4 py-2.5 text-left transition-shadow duration-200 ${aide ? 'min-h-[64px]' : 'min-h-[56px]'} ${on ? 'shadow-[inset_0_0_0_2px_var(--color-teinte)]' : 'shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.1)]'}`}>
      <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center [&>svg]:h-[22px] [&>svg]:w-[22px] ${on ? 'text-teinte' : 'text-encre'}`}>{icone}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16.5px] font-bold leading-snug">{label}</span>
        {aide && <span className="mt-0.5 block text-note leading-snug text-brume">{aide}</span>}
      </span>
      <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-200 ${on ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.25)]'}`}>
        {on && <Check size={14} strokeWidth={3.2} />}
      </span>
    </button>
  )
}

/** Une ligne qui ouvre quelque chose ; faite, elle le dit (et se touche encore). */
function Ligne({ icone, titre, detail, fait, onClick, dernier = false }: { icone: ReactNode; titre: string; detail?: string; fait?: string | null; onClick: () => void; dernier?: boolean }) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className={`presse-ligne flex min-h-[66px] w-full items-center gap-3 px-3.5 py-2.5 text-left ${dernier ? '' : 'border-b border-trait'}`}>
      <span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center rounded-[13px] transition-colors duration-300 [&>svg]:h-5 [&>svg]:w-5 ${fait ? 'bg-vert-doux text-vert-fonce' : 'bg-teinte-doux text-teinte-fonce'}`}>
        {fait ? <Check key="ok" strokeWidth={3} className="anim-pop" /> : icone}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-corps font-semibold">{titre}</span>
        {(fait || detail) && <span className={`block wrap-break-word text-note ${fait ? 'font-semibold text-vert-fonce' : 'text-brume'}`}>{fait || detail}</span>}
      </span>
      {!fait && <ChevronRight size={18} strokeWidth={2.4} className="shrink-0 text-pale" aria-hidden="true" />}
    </button>
  )
}

const Puce = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={() => (select(), onClick())} className={`presse btn-fondu choix-pop min-h-11 rounded-full px-4 text-sous font-semibold ${on ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.13)]'}`}>{children}</button>
)

// ───────── Ajouter un enfant ─────────

type Age = 'bebe' | 'enfant' | 'ado'
const CLASSES: Record<Age, Niveau[]> = { bebe: ['bebe'], enfant: ['maternelle', 'primaire'], ado: ['college', 'lycee'] }
const figurinesDe = (n: Niveau) => PERSOS.filter((p) => !p.v && (n === 'bebe' ? p.g === 'bebe' : (p.g === 'fille' || p.g === 'garcon') && p.a === (n === 'college' || n === 'lycee' ? 1 : 2)))
const avatarDe = (id: string) => {
  const i = PERSOS.findIndex((p) => p.id === id)
  return encodeLook({ ...randomLook(), k: i + 1, a: PERSOS[i].a, p: 0, q: 0, v: 0, m: 0, l: 0 })
}
const COULEURS = ['rose', 'ciel', 'menthe', 'peche', 'lavande']

/** Son prénom, sa classe, et qui tient son emploi du temps : moi (il n'a pas de téléphone), ou lui quand il arrivera. */
function EnfantSheet({ age, onClose, onAjoute, onAttendu }: { age: Age; onClose: () => void; onAjoute: (prenom: string, niveau: Niveau) => void; onAttendu: (a: Attendu) => void }) {
  const { state, run } = useHome()
  const [prenom, setPrenom] = useState('')
  const [niveau, setNiveau] = useState<Niveau>(CLASSES[age][0])
  const [telephone, setTelephone] = useState(() => telephoneParDefaut(CLASSES[age][0]))
  const choisies = useMemo(() => {
    const l = figurinesDe(niveau)
    // filles et garçons en alternance : les deux se voient sans faire défiler
    const f = l.filter((p) => p.g === 'fille'), g = l.filter((p) => p.g === 'garcon')
    return f.length ? f.flatMap((p, i) => (g[i] ? [p, g[i]] : [p])) : l
  }, [niveau])
  const [figurine, setFigurine] = useState<string | null>(null)
  const perso = choisies.find((p) => p.id === figurine) ?? choisies[0]
  const [envoi, setEnvoi] = useState(false)
  const nom = prenom.trim()
  const ajouter = async () => {
    if (envoi || !nom) return
    if (telephone) {
      success()
      onAttendu({ id: `a${Date.now().toString(36)}`, prenom: nom, niveau })
      return onClose()
    }
    setEnvoi(true)
    const ok = await run((a) => a.addChild(state.family.id, { displayName: nom, avatar: avatarDe(perso.id), color: COULEURS[state.members.length % COULEURS.length] }))
    setEnvoi(false)
    if (!ok) return
    success()
    onAjoute(nom, niveau)
    onClose()
  }
  return (
    <Sheet title={age === 'bebe' ? 'Un bébé' : age === 'enfant' ? 'Un enfant' : 'Un ado'} onClose={onClose}
      footer={<Btn disabled={envoi} manque={nom ? null : 'son prénom'} onClick={() => void ajouter()}>{envoi ? 'Un instant…' : nom ? `Ajouter ${nom}` : 'Ajouter'}</Btn>}>
      <label className="mb-1.5 block px-1 text-sous font-semibold" htmlFor="enfant-prenom">Son prénom</label>
      <input id="enfant-prenom" className="champ w-full" maxLength={24} autoComplete="off" autoCapitalize="words" enterKeyHint="done" placeholder="Prénom" value={prenom} onChange={(e) => setPrenom(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur() }} />
      {age !== 'bebe' && (
        <>
          <p className="mb-1.5 mt-4 px-1 text-sous font-semibold">Sa classe</p>
          <div className="flex gap-2" role="group" aria-label="Sa classe">
            {CLASSES[age].map((n) => <Puce key={n} on={n === niveau} onClick={() => setNiveau(n)}>{libelleNiveau(n)}</Puce>)}
          </div>
          <p className="mb-1.5 mt-4 px-1 text-sous font-semibold">Son emploi du temps</p>
          <div className="groupe bg-fond" role="radiogroup" aria-label="Qui remplit son emploi du temps">
            {([[false, <UserRoundPlus key="m" />, 'Je m’en occupe', 'Pas encore de téléphone'], [true, <Smartphone key="t" />, 'Depuis son téléphone', 'Dès son arrivée, grâce à ton invitation']] as const).map(([v, icone, t, d], i) => (
              <button key={t} type="button" role="radio" aria-checked={telephone === v} onClick={() => (select(), setTelephone(v))} className={`presse-ligne flex min-h-[62px] w-full items-center gap-3 px-3.5 py-2 text-left ${i ? '' : 'border-b border-trait'}`}>
                <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center [&>svg]:h-[21px] [&>svg]:w-[21px] ${telephone === v ? 'text-teinte' : 'text-encre'}`}>{icone}</span>
                <span className="min-w-0 flex-1"><span className="block text-corps font-semibold">{t}</span><span className="block text-note text-brume">{d}</span></span>
                <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-200 ${telephone === v ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.25)]'}`}>{telephone === v && <Check size={14} strokeWidth={3.2} />}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {!telephone && (
        <>
          <p className="mb-1.5 mt-4 px-1 text-sous font-semibold">Son personnage</p>
          <div className="no-bar -mx-5 flex gap-2.5 overflow-x-auto px-5 py-1.5" role="radiogroup" aria-label="Son personnage">
            {choisies.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={p.id === perso.id} aria-label={`${p.g === 'fille' ? 'Fille' : p.g === 'garcon' ? 'Garçon' : 'Bébé'}, ${p.label.toLowerCase()}`} onClick={() => (select(), setFigurine(p.id))}
                className={`presse choix-pop shrink-0 rounded-full p-[3px] transition-shadow duration-200 ${p.id === perso.id ? 'shadow-[0_0_0_3px_var(--color-teinte)]' : ''}`}>
                <Avatar m={{ avatar: avatarDe(p.id), color: 'lavande' }} size={58} />
              </button>
            ))}
          </div>
          <p className="mt-1.5 px-1 text-note text-brume">Tu pourras l’habiller et le changer dans « Notre famille ».</p>
        </>
      )}
    </Sheet>
  )
}

// ───────── Le pays ─────────

function PaysSheet({ pays, onChoisir, onClose }: { pays: Pays; onChoisir: (p: Pays) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const net = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const l = PAYS.filter((p) => net(p.nom).includes(net(q.trim())))
  return (
    <Sheet title="Ton pays" onClose={onClose} tall>
      <input className="champ mb-3 w-full" placeholder="Chercher un pays" aria-label="Chercher un pays" enterKeyHint="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="groupe bg-fond" role="radiogroup" aria-label="Ton pays">
        {l.map((p, i) => (
          <button key={p.code} type="button" role="radio" aria-checked={p.code === pays.code} onClick={() => (select(), onChoisir(p), onClose())} className={`presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3.5 text-left ${i < l.length - 1 ? 'border-b border-trait' : ''}`}>
            <span aria-hidden="true" className="text-[22px]">{p.drapeau}</span>
            <span className="min-w-0 flex-1 text-corps font-semibold">{p.nom}</span>
            {p.code === pays.code && <Check size={19} strokeWidth={3} className="text-teinte" aria-hidden="true" />}
          </button>
        ))}
      </div>
      {!l.length && <p className="py-6 text-center text-sous text-brume">Ce pays n’est pas dans la liste. Choisis le plus proche.</p>}
    </Sheet>
  )
}

// ───────── Une première tâche ─────────

const IDEES = ['Appeler le dentiste', 'Payer la cantine', 'Sortir les poubelles']

function TacheSheet({ onClose, onFait }: { onClose: () => void; onFait: (titre: string) => void }) {
  const { state, run } = useHome()
  const [titre, setTitre] = useState('')
  const [jour, setJour] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const auj = new Date()
  const jours: [string | null, string][] = [[null, 'Sans date'], [isoJour(auj), 'Aujourd’hui'], [isoJour(plusJours(auj, 1)), 'Demain']]
  const ajouter = async () => {
    const t = titre.trim()
    if (!t || envoi) return
    setEnvoi(true)
    const ok = await run((a) => a.addItem(state.family.id, state.me.id, 'tache', t, null, null, undefined, jour))
    setEnvoi(false)
    if (!ok) return
    success()
    onFait(t)
    onClose()
  }
  return (
    <Sheet title="Une première tâche" onClose={onClose} footer={<Btn disabled={envoi} manque={titre.trim() ? null : 'ce qu’il y a à faire'} onClick={() => void ajouter()}>{envoi ? 'Un instant…' : 'Ajouter la tâche'}</Btn>}>
      <input className="champ w-full" aria-label="Ce qu’il y a à faire" placeholder="Qu’y a-t-il à faire ?" maxLength={80} enterKeyHint="done" autoComplete="off" value={titre} onChange={(e) => setTitre(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur() }} />
      <div className="mt-2.5 flex flex-wrap gap-2">
        {IDEES.map((x) => <button key={x} type="button" onClick={() => (select(), setTitre(x))} className="presse min-h-10 rounded-full bg-teinte-doux px-3.5 text-note font-bold text-teinte-fonce">{x}</button>)}
      </div>
      <p className="mb-1.5 mt-5 px-1 text-sous font-semibold">Pour quand ?</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Pour quand">
        {jours.map(([j, t]) => <Puce key={t} on={jour === j} onClick={() => setJour(j)}>{t}</Puce>)}
      </div>
      <p className="mt-3 px-1 text-note text-brume">Toute la famille la voit, et peut la cocher.</p>
    </Sheet>
  )
}

// ───────── L'écran ─────────

type Feuille =
  | { k: 'enfant'; age: Age } | { k: 'modifier'; m: Member } | { k: 'cours'; m: Member; mode: 'type' | 'menu' } | { k: 'pays' } | { k: 'contacts' }
  | { k: 'tache' } | { k: 'envie' } | { k: 'evenement' } | { k: 'agenda' }

const AVIS = [
  { icone: <CookingPot />, fond: '#FFE9DC', encre: '#C2410C', titre: 'Les pâtes sont prêtes', texte: 'Mode cuisine · ton minuteur a sonné', quand: 'maintenant' },
  { icone: <ListChecks />, fond: '#E2F0E7', encre: '#236345', titre: 'Appeler le dentiste', texte: 'Rappel de tâche · à faire aujourd’hui', quand: '9:00' },
  { icone: <CalendarPlus />, fond: '#EDE6F7', encre: '#6840CC', titre: 'Réunion à l’école', texte: 'Rappel d’événement · dans 1 h', quand: '16:30' },
] as const

// les mots d'Elisa (19 déc.) : six réponses, sans phrase dessous ; « Je m'occupe d'un ou plusieurs enfants » dit qui
// tient les horaires des enfants
const JOURNEES_ADULTE: { key: Journee; icone: ReactNode; label: string; aide?: string }[] = [
  { key: 'travail', icone: <Briefcase />, label: 'Je travaille' },
  { key: 'etudes', icone: <GraduationCap />, label: 'Je suis des cours ou des études' },
  { key: 'reconversion', icone: <BookOpen />, label: 'Je suis en formation' },
  { key: 'maison', icone: <House />, label: 'Je suis à la maison' },
  { key: 'retraite', icone: <Sun />, label: 'Je suis à la retraite' },
  { key: 'enfants', icone: <Users />, label: 'Je m’occupe d’un ou plusieurs enfants' },
]
const JOURNEES_ENFANT: { key: Journee; icone: ReactNode; label: string; aide?: string }[] = [
  { key: 'primaire', icone: <Smile />, label: 'À l’école', aide: 'Maternelle ou primaire' },
  { key: 'college', icone: <School />, label: 'Au collège', aide: 'Ton emploi du temps, juste après' },
  { key: 'lycee', icone: <Backpack />, label: 'Au lycée', aide: 'Ton emploi du temps, juste après' },
  { key: 'etudes', icone: <GraduationCap />, label: 'En études', aide: 'Fac, BTS, école, alternance…' },
]

export default function Installation({ onFini, nid = false, aLaSuite = false }: { /** juste après la création : le ciel est déjà là, pas de fondu */ aLaSuite?: boolean; /** Panda ouvre la porte juste après (« Découvrir mon nid ») */ nid?: boolean; /** termine : l'écran se retire ; `fini` : il ne reviendra pas */ onFini: () => void }) {
  const { state, api, toast, reload } = useHome()
  const fid = state.family.id
  const moi = state.me
  const [d, setD] = useState<Donnees>(() => ({ ...(lireInstallation(fid) ?? installationVide('cree')), ...(lireJournees(moi.id).length ? { journees: lireJournees(moi.id) } : {}) }))
  const changer = (f: (x: Donnees) => Donnees) => setD((x) => { const y = f(x); garderInstallation(fid, y); return y })
  // « On personnalise ton expérience » avant les questions (une seule fois : en reprenant, on revient à la question), et
  // à la fin, avec ce qu'on a réglé
  const [phase, setPhase] = useState<'depart' | 'questions' | 'fin'>(() => (d.commence ? 'questions' : 'depart'))
  const [pret, setPret] = useState(false)
  // l'affiche du film qui suit : prête avant qu'on y arrive
  useEffect(() => { if (nid && phase === 'fin') new Image().src = './video/nid-porte.jpg' }, [nid, phase])
  const [arrive, setArrive] = useState(false)
  const ecritures = useRef<Promise<unknown>>(Promise.resolve())
  const [sens, setSens] = useState<1 | -1>(1)
  const [feuille, setFeuille] = useState<Feuille | null>(null)
  const fermer = () => setFeuille(null)

  // la famille
  const enfantsFigurines = enfantsDe(state.members)
  const jeSuisEnfant = enfantsFigurines.some((m) => m.id === moi.id)
  const petits = state.members.filter((m) => !m.user_id && (enfantsFigurines.includes(m) || lookOf(m.avatar, m.id).a === 3))
  // un enfant attendu qui est arrivé avec son téléphone n'est plus attendu
  const attendus = d.attendus.filter((a) => !state.members.some((m) => m.display_name.trim().toLowerCase() === a.prenom.toLowerCase()))

  // la classe d'un enfant qu'on vient d'ajouter : rangée dès qu'il est arrivé dans la maison (son numéro vient du serveur)
  const [aClasser, setAClasser] = useState<{ prenom: string; niveau: Niveau }[]>([])
  useEffect(() => {
    for (const n of aClasser) {
      const m = [...state.members].reverse().find((x) => !x.user_id && !d.niveaux[x.id] && x.display_name === n.prenom)
      if (!m) continue
      setAClasser((l) => l.filter((x) => x !== n))
      changer((x) => ({ ...x, niveaux: { ...x.niveaux, [m.id]: n.niveau } }))
      return
    }
  }, [aClasser, state.members, d.niveaux]) // eslint-disable-line react-hooks/exhaustive-deps

  // les emplois du temps, d'après les journées (Elisa, 19 déc.) : le mien si je travaille ou si je suis des cours, ceux
  // des enfants si je m'en occupe ; sans réponse, ceux des enfants qu'on vient d'ajouter. À la retraite, ou à la maison
  // sans enfant : rien à proposer, la page passe.
  const { donnees } = useCours()
  const pourMoi = jeSuisEnfant ? jeSuisEnCours(d.journees) : !!monEmploiDuTemps(d.journees)
  const enfantsMaison = petits.filter((m) => enfantsFigurines.includes(m) && m.id !== moi.id && aUnPlanning(d.niveaux[m.id]))
  const comptesEnfants = enfantsFigurines.filter((m) => m.user_id && m.id !== moi.id)
  const sesEnfants = !jeSuisEnfant && (d.journees.includes('enfants') || (!d.journees.length && d.role === 'cree' && enfantsMaison.length + comptesEnfants.length + attendus.length > 0))
  const aRemplir = [...(pourMoi ? [moi] : []), ...(sesEnfants ? enfantsMaison : [])]
  const leursComptes = sesEnfants ? comptesEnfants : []
  const attendusIci = sesEnfants ? attendus : []
  const [nouvelEnfant, setNouvelEnfant] = useState(false)
  const rempli = (m: Member) => !!donnees && (aDesCours(donnees, m.id) || donnees.enfants.some((e) => e.member_id === m.id && !!e.ical_nom))

  // la cuisine : déjà remplie quand on est entré (une autre personne de la maison l'a fait) : pas reposée
  const cuisine = useCuisine(api, fid)
  const [prefs, setPrefs] = useState<PrefsCuisine | null>(null)
  const [cuisineFaite, setCuisineFaite] = useState<boolean | null>(null)
  useEffect(() => {
    if (cuisineFaite === null && cuisine.charge) setCuisineFaite(cuisine.prefs.fait)
  }, [cuisine.charge, cuisine.prefs.fait, cuisineFaite])
  const p = prefs ?? cuisine.prefs
  const changerPrefs = (f: (x: PrefsCuisine) => PrefsCuisine) => setPrefs((x) => f(x ?? cuisine.prefs))

  const [notifsFaites] = useState(() => reponseNotifications() === 'oui' || reponseNotifications() === 'non')
  const pages = pagesDe({ role: d.role, enfant: jeSuisEnfant, plannings: pourMoi || sesEnfants, cuisineFaite: cuisineFaite === true, notifsFaites })
  const page = pages.includes(d.page) ? d.page : pageVoisine(pages, d.page, 1) ?? 'debut'
  const rang = pages.indexOf(page)

  // où je suis
  const [pays, setPays] = useState<Pays>(() => paysConfirme() ?? paysDuTelephone())
  const [paysOk, setPaysOk] = useState(() => !!paysConfirme())
  const confirmerPays = (x: Pays) => (setPays(x), garderPays(x), setPaysOk(true))
  const { partager, arreter, occupe, erreur } = usePartager()
  const jePartage = state.positions.some((x) => x.member_id === moi.id && partageEnCours(x))
  const [acces, setAcces] = useState<Autorisation | null>(null)
  useEffect(() => {
    if (page !== 'position') return
    const lire = () => void autorisation().then(setAcces)
    lire()
    // au retour des Réglages de l'iPhone, « Toujours » se voit aussitôt
    document.addEventListener('visibilitychange', lire)
    return () => document.removeEventListener('visibilitychange', lire)
  }, [page, jePartage, occupe])

  // les contacts d'urgence
  const [contacts, setContacts] = useState<ContactUrgence[]>(lireContacts)
  const choisir = repertoire()
  const ajouterContact = async () => {
    if (!choisir) return setFeuille({ k: 'contacts' })
    tap()
    const c = await choisir().catch(() => null)
    if (!c) return
    const manque = manqueContact(c.nom, c.numero ?? '', contacts)
    if (manque) return void toast(manque === 'un autre numéro' ? 'Ce contact est déjà dans ta liste.' : `Il manque ${manque} : choisis un autre contact.`, 'info')
    const l = enregistrerContact(contacts, { id: `c${Date.now().toString(36)}`, nom: c.nom, numero: c.numero ?? '' }, !contacts.length)
    success()
    ecrireContacts(l)
    partagerAuWidgetUrgences(l)
    setContacts(l)
  }

  // les premières choses : ce qui vient d'être ajouté ici (la tâche de l'accueil compte déjà)
  const [faits, setFaits] = useState<{ tache?: string; envie?: string; evenement?: string; agenda?: string }>(() => ({
    tache: state.items.find((x) => x.kind === 'tache' && x.created_by === moi.id)?.title,
    evenement: state.events.find((x) => x.created_by === moi.id && x.kind !== 'anniversaire')?.title,
    agenda: lireSync(fid, moi.id) ? 'Il suit tes calendriers' : undefined,
  }))
  const nbEvenements = useRef(state.events.length)
  useEffect(() => {
    // l'événement créé dans sa feuille : il arrive dans la maison, la ligne se coche
    if (state.events.length > nbEvenements.current && feuille?.k === 'evenement') {
      const dernier = [...state.events].filter((x) => x.created_by === moi.id).pop()
      setFaits((x) => ({ ...x, evenement: dernier?.title ?? 'Ajouté' }))
    }
    nbEvenements.current = state.events.length
  }, [state.events, feuille, moi.id])

  // la page change : on la voit du haut (son titre est lu par VoiceOver : components/parcours.tsx)
  const corps = useRef<HTMLDivElement>(null)
  useEffect(() => { corps.current?.scrollTo({ top: 0 }) }, [page, phase])

  const aller = (s: 1 | -1) => {
    const suite = pageVoisine(pages, page, s)
    if (!suite) {
      if (s === 1) {
        tap()
        finirInstallation(fid)
        setPhase('fin')
        // les 100 % attendent pour de vrai : la cuisine enregistrée, la maison relue (6 s au plus, sans réseau)
        const attendre = new Promise((r) => window.setTimeout(r, 6000))
        void Promise.race([Promise.allSettled([ecritures.current, reload()]), attendre]).then(() => setPret(true))
        return
      }
      suspendreInstallation(fid)
      return onFini()
    }
    tap()
    setSens(s)
    changer((x) => ({ ...x, page: suite }))
  }
  const [attente, setAttente] = useState(false)
  const continuer = async () => {
    if (attente) return
    if (page === 'moi') garderJournees(moi.id, d.journees)
    // des enfants viennent d'être ajoutés : « Je m'occupe d'un ou plusieurs enfants » est déjà coché (on peut l'ôter)
    if (page === 'famille' && !jeSuisEnfant && !d.journees.length && !lireJournees(moi.id).length && petits.length + attendus.length > 0) changer((x) => ({ ...x, journees: ['enfants'] }))
    // les allergies s'enregistrent tout de suite : « Plus tard » à la page d'après ne doit pas les perdre
    if (page === 'allergies') ecritures.current = cuisine.garder({ ...p, fait: false }).catch(() => toast('Pas de réseau : les allergies ne sont pas enregistrées.', 'err'))
    if (page === 'gouts') {
      // pour combien on cuisine : la famille qu'on vient de décrire (un bébé ne compte pas encore à table)
      const bebes = petits.filter((m) => lookOf(m.avatar, m.id).a === 3).length
      const jeunes = petits.filter((m) => ['maternelle', 'primaire'].includes(d.niveaux[m.id] ?? '') || lookOf(m.avatar, m.id).a === 2).length
      ecritures.current = cuisine.garder({ ...p, adultes: Math.max(1, state.members.length - bebes - jeunes), enfants: jeunes, fait: true }).catch(() => toast('Pas de réseau : tu retrouveras ces questions dans « Repas ».', 'err'))
    }
    if (page === 'position' && !paysOk) confirmerPays(pays)
    if (page === 'notifs' && NATIF_IOS) {
      setAttente(true)
      const r = await demanderNotifications()
      setAttente(false)
      // « rappel des événements » : vrai pour les prochains, une heure avant, sauf choix contraire
      if (r === 'oui' && !rappelParDefaut()) reglerRappelParDefaut('avant')
    }
    aller(1)
  }
  const passer = () => {
    // « Plus tard » ne garde pas une réponse à moitié donnée
    if (page === 'allergies' || page === 'gouts') setPrefs(null)
    if (page === 'moi') changer((x) => ({ ...x, journees: lireJournees(moi.id) }))
    aller(1)
  }
  // Un seul bouton. Tant que rien n'est dit, il est en contour et passe la question ; « Plus tard » ne vient dessous que
  // là où le bouton fait autre chose (dire « aucune allergie », choisir un contact).
  const plusTard = { label: 'Plus tard', go: passer }
  const pied: Pied = ((): Pied => {
    switch (page) {
      case 'famille':
        return petits.length + attendus.length ? { label: 'Continuer', go: () => void continuer() } : { label: 'Pas d’enfant à ajouter', contour: true, go: () => void continuer() }
      case 'moi':
        return d.journees.length ? { label: 'Continuer', go: () => void continuer() } : { ...plusTard, contour: true }
      case 'plannings':
        // rien de rempli : « Plus tard », en contour (Elisa, 19 déc.) ; tout reste à portée dans Organiser
        return [...aRemplir, ...leursComptes].some(rempli) ? { label: 'Continuer', go: () => void continuer() } : { ...plusTard, contour: true }
      case 'allergies':
        return { label: p.allergies.length ? 'Continuer' : 'Aucune allergie', go: () => void continuer(), second: plusTard }
      case 'gouts':
        return { label: p.regimes.length + p.eviter.length ? 'Continuer' : 'On mange de tout', go: () => void continuer(), second: plusTard }
      case 'notifs':
        return { label: attente ? 'Un instant…' : 'Continuer', attente, go: () => void continuer() }
      case 'position':
        return { label: 'Continuer', ok: !occupe, go: () => void continuer() }
      case 'contacts':
        return contacts.length
          ? { label: 'Continuer', go: () => void continuer() }
          : { label: choisir ? 'Choisir dans mes contacts' : 'Ajouter un contact', icone: <UserRoundPlus aria-hidden="true" />, go: () => void ajouterContact(), second: plusTard }
      case 'debut':
        return { label: 'Terminer', go: () => void continuer() }
    }
  })()

  // le ciel et la barre continuent là où la création les a laissés
  const depart = d.role === 'cree' ? 14 : 8
  const commun = { parDessus: aLaSuite ? 'direct' : 'fondu', label: 'Installer la maison', corps } as const
  const plusTardTout = () => (tap(), suspendreInstallation(fid), onFini())

  if (phase === 'depart') {
    const cuisineAFaire = pages.includes('gouts')
    return (
      <Parcours {...commun} liste etape="depart" pas={depart} part={pourcentage(d.role, pages.length, 0) / 100} retour={plusTardTout} retourLabel="Finir plus tard" retourIcone={<X aria-hidden="true" />}
        pied={{ label: 'C’est parti', go: () => (tap(), changer((x) => ({ ...x, commence: true })), setPhase('questions')) }}>
        <Personnalisation moi={moi} jusqua={pourcentage(d.role, pages.length, 0)} duree={1900} onFini={() => select()}
          titre="On personnalise ton expérience" sous="Le début est fait. Quelques questions courtes, et Nidoo vous ressemblera."
          lignes={[
            { texte: 'Ton profil et ton personnage', fait: true },
            ...(d.role === 'cree' ? [{ texte: 'Ta maison', fait: true }, { texte: 'Ta famille et les emplois du temps', fait: false }] : [{ texte: jeSuisEnfant ? 'Ton emploi du temps' : 'Tes journées', fait: false }]),
            ...(cuisineAFaire ? [{ texte: 'Vos repas et vos allergies', fait: false }] : []),
            { texte: notifsFaites ? 'Ton pays et ta position' : 'Tes rappels et ta position', fait: false },
          ]} />
      </Parcours>
    )
  }

  if (phase === 'fin') {
    const noms = (cles: readonly string[], l: readonly { key: string; label: string }[]) => cles.map((k) => l.find((x) => x.key === k)?.label ?? '').filter(Boolean)
    const lignes = resumeInstallation({
      proches: state.members.filter((m) => m.id !== moi.id).map((m) => m.display_name),
      attendus: attendus.map((a) => a.prenom),
      plannings: [...aRemplir, ...leursComptes].filter(rempli).length,
      repas: cuisine.prefs.fait || cuisine.prefs.allergies.length ? { allergies: noms(cuisine.prefs.allergies, ALLERGENES), regimes: noms(cuisine.prefs.regimes, REGIMES_MAISON), evites: cuisine.prefs.eviter.length } : null,
      notifs: reponseNotifications() === 'oui', position: jePartage, contact: contacts[0]?.nom ?? null,
    })
    return (
      <Parcours {...commun} liste etape="fin" pas={depart + pages.length + 1} part={null} pied={arrive ? { label: nid ? 'Continuer' : 'Entrer dans la maison', go: () => (tap(), onFini()) } : null}>
        <Personnalisation moi={moi} jusqua={100} duree={3600} retenu={!pret} lignes={lignes.map((texte) => ({ texte, fait: true }))}
          onFini={() => { setArrive(true); success(); petille(document.querySelector('.anneau')) }}
          titre={arrive ? `C’est prêt, ${moi.display_name.split(' ')[0]} !` : 'On personnalise ton expérience…'}
          sous={arrive ? 'Tout se change quand tu veux, dans « Notre famille ».' : 'Nidoo se règle avec tes réponses.'} />
      </Parcours>
    )
  }

  const image = IMAGES[page]
  return (
    <Parcours {...commun} liste etape={page} pas={depart + rang + 1} part={pourcentage(d.role, pages.length, rang) / 100} partTexte={`Question ${rang + 1} sur ${pages.length}`} sens={sens === 1 ? 'suite' : 'retour'}
      retour={() => aller(-1)} retourLabel={rang <= 0 ? 'Finir plus tard' : 'Question précédente'} retourIcone={rang <= 0 ? <X aria-hidden="true" /> : undefined} pied={pied}
      feuilles={<>
        {feuille?.k === 'enfant' && (
          <EnfantSheet age={feuille.age} onClose={fermer} onAttendu={(a) => changer((x) => ({ ...x, attendus: [...x.attendus, a] }))} onAjoute={(prenom, niveau) => setAClasser((l) => [...l, { prenom, niveau }])} />
        )}
        {feuille?.k === 'modifier' && <PetitSheet depart={petitDe(feuille.m)} onClose={fermer} />}
        {feuille?.k === 'cours' && <AjoutCoursSheet enfant0={feuille.m.id} mode0={feuille.mode} onClose={fermer} />}
        {nouvelEnfant && <PetitSheet depart={nouvelEleve()} onClose={() => setNouvelEnfant(false)} />}
        {feuille?.k === 'pays' && <PaysSheet pays={pays} onChoisir={confirmerPays} onClose={fermer} />}
        {feuille?.k === 'contacts' && <ContactsUrgenceSheet onClose={fermer} onChange={() => setContacts(lireContacts())} />}
        {feuille?.k === 'tache' && <TacheSheet onClose={fermer} onFait={(t) => setFaits((x) => ({ ...x, tache: t }))} />}
        {feuille?.k === 'envie' && <GarderEnvieSheet onClose={fermer} onGarde={() => setFaits((x) => ({ ...x, envie: 'Elle est dans la Wishlist' }))} />}
        {feuille?.k === 'evenement' && <EventSheet onClose={fermer} />}
        {feuille?.k === 'agenda' && <AgendaTelephoneSheet onClose={fermer} onFait={() => setFaits((x) => ({ ...x, agenda: 'Il suit tes calendriers' }))} />}
      </>}>
      <Titre sous={page === 'moi' && jeSuisEnfant ? 'Nidoo prépare ce qui te sert : tes cours, et quoi mettre dans ton sac.' : page === 'plannings' && jeSuisEnfant ? 'Il reste privé tant que tu ne le partages pas.' : TITRES[page].sous}>
        {page === 'plannings' && jeSuisEnfant ? 'Ton emploi du temps' : TITRES[page].titre}
      </Titre>
      {page === 'famille'
        ? <div className="pc-scene" data-dessin aria-hidden="true"><div className="pc-trio"><i className="pc-halo" />{['gi4', 'b1', 'fa4'].map((x) => <img key={x} src={`./art/persos/${x}.webp`} alt="" draggable={false} />)}</div></div>
        : image && <div className="pc-scene" data-dessin aria-hidden="true"><span className="pc-dessin"><i className="pc-halo" /><img src={`./art/${image}.webp`} alt="" draggable={false} /></span></div>}
      <div className="pc-contenu">

          {page === 'famille' && (
            <div className="mt-6">
              {petits.length + attendus.length > 0 && (
                <div className="groupe mb-4 shadow-carte" aria-live="polite">
                  {petits.map((m, i) => (
                    <button key={m.id} type="button" onClick={() => (tap(), setFeuille({ k: 'modifier', m }))} className={`presse-ligne anim-pop flex min-h-[62px] w-full items-center gap-3 px-3.5 text-left ${i < petits.length + attendus.length - 1 ? 'border-b border-trait' : ''}`}>
                      <Avatar m={m} size={42} />
                      <span className="min-w-0 flex-1"><span className="block truncate text-corps font-semibold">{m.display_name}</span><span className="block text-note text-brume">{libelleNiveau(d.niveaux[m.id]) || 'Sans téléphone'}</span></span>
                      <ChevronRight size={18} strokeWidth={2.4} className="shrink-0 text-pale" aria-hidden="true" />
                    </button>
                  ))}
                  {attendus.map((a, i) => (
                    <div key={a.id} className={`anim-pop flex min-h-[62px] items-center gap-3 pl-3.5 pr-1.5 ${i < attendus.length - 1 ? 'border-b border-trait' : ''}`}>
                      <span aria-hidden="true" className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-neutre text-brume"><Smartphone size={20} strokeWidth={2.2} /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-corps font-semibold">{a.prenom}</span><span className="block text-note text-brume">{libelleNiveau(a.niveau)} · arrivera avec son téléphone</span></span>
                      <button type="button" aria-label={`Retirer ${a.prenom}`} onClick={() => (select(), changer((x) => ({ ...x, attendus: x.attendus.filter((y) => y.id !== a.id) })))} className="presse grid h-11 w-11 shrink-0 place-items-center text-pale"><X size={18} strokeWidth={2.5} /></button>
                    </div>
                  ))}
                </div>
              )}
              <div className="groupe shadow-carte">
                <Ligne icone={<Baby />} titre="Un bébé" detail="Vous suivrez ses nuits à plusieurs" onClick={() => setFeuille({ k: 'enfant', age: 'bebe' })} />
                <Ligne icone={<Smile />} titre="Un enfant" detail="Maternelle ou primaire" onClick={() => setFeuille({ k: 'enfant', age: 'enfant' })} />
                <Ligne icone={<Backpack />} titre="Un ado" detail="Collège ou lycée" onClick={() => setFeuille({ k: 'enfant', age: 'ado' })} dernier />
              </div>
              <p className="mt-3 px-1 text-note leading-snug text-brume">Les grands arrivent avec ton invitation, depuis leur téléphone.</p>
            </div>
          )}

          {page === 'moi' && (
            <div className="mt-6 space-y-2.5" role="group" aria-label="Tes journées">
              {(jeSuisEnfant ? JOURNEES_ENFANT : JOURNEES_ADULTE).map((j) => (
                <Choix key={j.key} on={d.journees.includes(j.key)} icone={j.icone} label={j.label} aide={j.aide}
                  onClick={() => changer((x) => ({ ...x, journees: x.journees.includes(j.key) ? x.journees.filter((y) => y !== j.key) : jeSuisEnfant ? [j.key] : [...x.journees, j.key] }))} />
              ))}
            </div>
          )}

          {page === 'plannings' && (
            <div className="mt-6 space-y-3">
              {/* une ligne par emploi du temps proposé ; les façons d'importer viennent après « + Ajouter », selon la
                  personne (pas un mot de Pronote ici : Elisa, 19 déc.) */}
              {aRemplir.map((m) => {
                const ok = rempli(m)
                const mien = m.id === moi.id ? (jeSuisEnfant ? { titre: 'Mon emploi du temps', detail: 'Cours, activités, horaires…' } : monEmploiDuTemps(d.journees)) : null
                return (
                  <button key={m.id} type="button" onClick={() => (tap(), setFeuille({ k: 'cours', m, mode: 'menu' }))} className="presse flex min-h-[74px] w-full items-center gap-3 rounded-[20px] bg-carte px-3.5 py-3 text-left shadow-carte">
                    <Avatar m={m} size={46} />
                    <span className="min-w-0 flex-1">
                      <span className="block wrap-break-word text-corps font-bold leading-snug">{mien ? mien.titre : `L’emploi du temps de ${m.display_name}`}</span>
                      <span className={`block text-note leading-snug ${ok ? 'font-semibold text-vert-fonce' : 'text-brume'}`}>{ok ? 'C’est rempli' : mien ? mien.detail : 'École, activités, horaires…'}</span>
                    </span>
                    {ok ? <span className="anim-pop grid h-8 w-8 shrink-0 place-items-center rounded-full bg-vert-doux text-vert-fonce" aria-hidden="true"><Check size={17} strokeWidth={3} /></span>
                      // sur un petit iPhone, le + seul : le titre garde sa place
                      : <span className="flex min-h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce max-[359px]:w-9 max-[359px]:px-0"><Plus size={15} strokeWidth={2.8} aria-hidden="true" /><span className="max-[359px]:sr-only">Ajouter</span></span>}
                  </button>
                )
              })}
              {leursComptes.map((m) => (
                <div key={m.id} className="rounded-[20px] bg-carte p-3.5 shadow-carte">
                  <div className="flex items-center gap-3">
                    <Avatar m={m} size={46} />
                    <span className="min-w-0 flex-1"><span className="block wrap-break-word text-corps font-bold leading-snug">L’emploi du temps de {m.display_name}</span><span className="block text-note leading-snug text-brume">{rempli(m) ? 'Il est là' : 'Le remplit depuis son téléphone'}</span></span>
                  </div>
                  {!rempli(m) && <div className="mt-3"><DemanderCours eleve={m} /></div>}
                </div>
              ))}
              {attendusIci.length > 0 && <Attendus attendus={attendusIci} />}
              {!jeSuisEnfant && (
                <button type="button" onClick={() => {
                  tap()
                  // un enfant ajouté ici : c'est qu'on s'en occupe, sa ligne vient se mettre au-dessus
                  if (!d.journees.includes('enfants')) changer((x) => { const y = { ...x, journees: [...x.journees, 'enfants' as const] }; garderJournees(moi.id, y.journees); return y })
                  setNouvelEnfant(true)
                }} className="presse flex min-h-[58px] w-full items-center gap-3 rounded-[20px] px-3.5 text-left text-corps font-semibold text-teinte-fonce shadow-[inset_0_0_0_1.5px_rgba(112,80,213,0.28)]">
                  <span aria-hidden="true" className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-teinte-doux"><Plus size={22} strokeWidth={2.6} /></span>
                  Ajouter un autre membre
                </button>
              )}
            </div>
          )}

          {page === 'allergies' && <div className="mt-6"><ReponsesCuisine etape="allergies" p={p} setP={changerPrefs} /></div>}

          {page === 'gouts' && (
            <>
              <h2 className="mb-2.5 mt-6 px-1 font-rond text-titre3">Vos régimes</h2>
              <ReponsesCuisine etape="regimes" compact p={p} setP={changerPrefs} />
              <h2 className="mb-2.5 mt-6 px-1 font-rond text-titre3">Ce que vous n’aimez pas</h2>
              <ReponsesCuisine etape="eviter" p={p} setP={changerPrefs} />
            </>
          )}

          {page === 'notifs' && (
            <>
              <ul className="installation-avis mt-7 space-y-2.5">
                {AVIS.map((a, i) => (
                  <li key={a.titre} style={{ animationDelay: `${180 + i * 260}ms` }} className="flex items-center gap-3 rounded-[20px] bg-carte px-3.5 py-3 shadow-carte">
                    <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-[13px] [&>svg]:h-[22px] [&>svg]:w-[22px]" style={{ background: a.fond, color: a.encre }}>{a.icone}</span>
                    <span className="min-w-0 flex-1"><span className="block text-corps font-bold leading-snug">{a.titre}</span><span className="block text-note leading-snug text-brume">{a.texte}</span></span>
                    <span className="shrink-0 self-start pt-0.5 text-mini tabular-nums text-pale">{a.quand}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 flex gap-2.5 px-1 text-note leading-snug text-brume">
                <BellRing size={17} strokeWidth={2.3} className="mt-px shrink-0" aria-hidden="true" />
                <span>{NATIF_IOS ? 'Ton iPhone va te demander ton accord. Tu pourras tout régler dans « Notre famille ».' : 'Les notifications arrivent dans l’appli Nidoo de l’iPhone : elle te demandera ton accord.'}</span>
              </p>
            </>
          )}

          {page === 'position' && (
            <div className="mt-6 space-y-3">
              <section className="rounded-[20px] bg-carte p-4 shadow-carte" aria-label="Ton pays">
                <div className="flex items-center gap-3.5">
                  <span aria-hidden="true" className="text-[34px] leading-none">{pays.drapeau}</span>
                  <p className="min-w-0 flex-1 text-[17px] font-bold leading-snug">{paysOk ? `Tu es ${dansLePays(pays)}.` : `Tu es ${dansLePays(pays)}, c’est bien ça ?`}</p>
                  {paysOk && <button type="button" onClick={() => (tap(), setFeuille({ k: 'pays' }))} className="presse -mr-2 min-h-11 shrink-0 px-2 text-sous font-semibold text-teinte-fonce">Modifier</button>}
                </div>
                {!paysOk && (
                  <div className="mt-3.5 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => (success(), confirmerPays(pays))} className="presse flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-teinte text-sous font-bold text-white"><Check size={17} strokeWidth={3} aria-hidden="true" /> C’est ça</button>
                    <button type="button" onClick={() => (tap(), setFeuille({ k: 'pays' }))} className="presse flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-teinte-doux text-sous font-bold text-teinte-fonce"><Globe size={17} strokeWidth={2.4} aria-hidden="true" /> Modifier</button>
                  </div>
                )}
                <p className="mt-3 text-note leading-snug text-brume">Pour l’indicatif des numéros et les numéros d’urgence.</p>
              </section>
              <section className="rounded-[20px] bg-carte p-4 shadow-carte" aria-label="Ma position">
                <div className="flex items-center gap-3.5">
                  <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-[13px] bg-teinte-doux text-teinte-fonce"><MapPin size={22} strokeWidth={2.3} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-snug">Partager ma position</span><span className="block text-note leading-snug text-brume">Ta famille te voit sur la carte</span></span>
                  <Switch on={jePartage || occupe} disabled={occupe} label="Partager ma position avec la famille" onChange={(v) => void (v ? partager(true) : arreter())} />
                </div>
                <p className="mt-3 text-note leading-snug text-brume" role="status">
                  {occupe ? 'On cherche où tu es…'
                    : erreur && !jePartage ? <span className="font-semibold text-peche-fonce">{erreur.texte}</span>
                    : jePartage && NATIF_IOS && acces === 'active' ? <>Choisis <strong>Toujours</strong> pour que ta famille te voie même l’appli fermée, et pour « Bien arrivé ! ». <a href="app-settings:" onClick={() => tap()} className="font-bold text-teinte-fonce underline underline-offset-2">Ouvrir les Réglages</a></>
                    : jePartage && NATIF_IOS && acces === 'toujours' ? 'C’est réglé sur Toujours : ta position suit, même l’appli fermée.'
                    : jePartage ? 'C’est fait. Tu peux arrêter quand tu veux, depuis la carte.'
                    : NATIF_IOS ? <>Ton iPhone te posera la question : accepte, puis choisis <strong>Toujours</strong> pour que ça marche l’appli fermée. Tu peux arrêter quand tu veux.</>
                    : 'Seulement ta famille, et seulement tant que tu le veux.'}
                </p>
              </section>
            </div>
          )}

          {page === 'contacts' && (
            <div className="mt-6">
              {contacts.length > 0 ? (
                <div className="groupe shadow-carte">
                  {contacts.map((c, i) => (
                    <div key={c.id} className={`anim-pop flex min-h-[62px] items-center gap-3 px-3.5 ${i < contacts.length - 1 ? 'border-b border-trait' : ''}`}>
                      <span aria-hidden="true" className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-teinte-doux font-rond text-[18px] font-bold text-teinte-fonce">{c.nom.trim().charAt(0).toUpperCase()}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-corps font-semibold">{c.nom}</span><span className="block text-note text-brume">{i ? 'Contact d’urgence' : 'Contact principal'}</span></span>
                      <Check size={19} strokeWidth={3} className="shrink-0 text-vert-fonce" aria-hidden="true" />
                    </div>
                  ))}
                  <button type="button" onClick={() => (choisir ? void ajouterContact() : (tap(), setFeuille({ k: 'contacts' })))} className="presse-ligne flex min-h-[54px] w-full items-center gap-3 border-t border-trait px-3.5 text-left text-corps font-semibold text-teinte-fonce"><Plus size={20} strokeWidth={2.5} aria-hidden="true" /> En ajouter un autre</button>
                </div>
              ) : (
                <div className="rounded-[20px] bg-carte px-4 py-5 shadow-carte">
                  <ul className="space-y-3.5">
                    {([[<Phone key="p" />, 'L’appeler d’un toucher, depuis « Urgences » ou le widget'], [<MapPin key="m" />, 'Lui envoyer ta position en cas de souci'], [<Heart key="h" />, 'Un parent, un voisin, la nounou : qui tu veux']] as const).map(([icone, t]) => (
                      <li key={t} className="flex items-center gap-3 text-sous font-medium"><span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce [&>svg]:h-[18px] [&>svg]:w-[18px]">{icone}</span>{t}</li>
                    ))}
                  </ul>
                  {choisir && <button type="button" onClick={() => (tap(), setFeuille({ k: 'contacts' }))} className="presse mt-3 min-h-11 text-sous font-semibold text-teinte-fonce">Écrire le numéro moi-même</button>}
                </div>
              )}
              <p className="mt-3 px-1 text-note leading-snug text-brume">Tes contacts d’urgence restent sur ce téléphone.</p>
            </div>
          )}

          {page === 'debut' && (
            <div className="mt-6">
              <div className="groupe shadow-carte">
                <Ligne icone={<ListChecks />} titre="Une première tâche" detail="À faire toi-même, ou à plusieurs" fait={faits.tache} onClick={() => setFeuille({ k: 'tache' })} />
                <Ligne icone={<Heart />} titre="Une envie, avec un lien" detail="Un cadeau, un resto, une sortie : colle le lien" fait={faits.envie} onClick={() => setFeuille({ k: 'envie' })} />
                <Ligne icone={<CalendarPlus />} titre="Un premier événement" detail="Un rendez-vous, un repas, un anniversaire" fait={faits.evenement} onClick={() => setFeuille({ k: 'evenement' })} dernier={!agendaPossible()} />
                {agendaPossible() && <Ligne icone={<CalendarSync />} titre="Synchroniser mon agenda" detail="Google Agenda, iCloud, Outlook…" fait={faits.agenda} onClick={() => setFeuille({ k: 'agenda' })} dernier />}
              </div>
            </div>
          )}
      </div>
    </Parcours>
  )
}

/** « Tom mettra le sien depuis son téléphone » : et l'invitation, à lui envoyer d'ici. */
function Attendus({ attendus }: { attendus: Attendu[] }) {
  const { state } = useHome()
  const [copie, setCopie] = useState(false)
  const noms = attendus.map((a) => a.prenom)
  const liste = noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}` : noms[0]
  return (
    <div className="rounded-[20px] bg-carte p-3.5 shadow-carte">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-neutre text-brume"><Smartphone size={22} strokeWidth={2.2} /></span>
        <span className="min-w-0 flex-1">
          <span className="block wrap-break-word text-corps font-bold">{liste}</span>
          <span className="block text-note leading-snug text-brume">{noms.length > 1 ? 'Nidoo leur demandera leur emploi du temps à leur arrivée' : 'Nidoo lui demandera son emploi du temps à son arrivée'}</span>
        </span>
      </div>
      <Btn kind="teinte" className="mt-3" onClick={() => {
        tap()
        void shareInvite(state.family.name, state.family.invite_code, state.me.display_name).then((r) => r === 'copie' && (success(), setCopie(true)))
      }}>
        {copie ? <Check size={18} strokeWidth={3} className="anim-pop" aria-hidden="true" /> : <Send size={17} strokeWidth={2.4} aria-hidden="true" />}
        <span aria-live="polite">{copie ? 'Invitation copiée' : noms.length > 1 ? 'Envoyer l’invitation' : `Inviter ${noms[0]}`}</span>
      </Btn>
    </div>
  )
}
