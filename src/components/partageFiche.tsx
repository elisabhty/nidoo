// « Partager la fiche de Noé » (Elisa, 25 déc.) : la confier à quelqu'un qui n'est pas sur Nidoo, avec ou sans planning de
// garde. À qui, quoi, combien de temps ; puis le lien d'un côté, le code de l'autre. Et la liste des accès encore ouverts.
import { MochiVide } from './mochiVide'
import { Baby, CalendarDays, Check, ChevronRight, Clock, Eye, Heart, KeyRound, Link2, Lock, Pause, MoreHorizontal, Plus, RefreshCw, School, Send, UserRound, Users } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { cleContact, type FicheAllergies, ficheVisible, peutGererAllergies } from '../lib/allergies'
import { listeDeNoms } from '../lib/cours'
import { persoDe } from '../lib/deuxMaisons'
import { colle } from '../lib/deuxMots'
import { animationsCalmes } from '../lib/fete'
import { nomAllergie, useCuisine } from '../lib/cuisine'
import { elideDe } from '../lib/elision'
import { HistoriqueSheet } from './historiquePartage'
import { direHabitude, useHabitudes } from '../lib/habitudes'
import { DEMO_LOOKS, encodeLook, lookOf } from '../lib/look'
import { PERSOS } from '../lib/persos'
import { errorText } from '../lib/util'
import { select, success, tap, warn } from '../lib/haptic'
import { aSante, direHeure, dureesPossibles, finDe, heureProposee, jourDit, jusqua, prendFin, lectureDe, messagePartage, resteDit, type ClesPartage, type Duree, type GenrePartage, type Lecture, type Partage, type Rubrique, type SaisiePartage } from '../lib/partages'
import { PUCE_CHOISIE } from '../lib/puces'
import { partagerTexte } from '../lib/share'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { Pastille, Tete, Titre, type Suggestion } from './allergies'
import { FicheLecture } from './ficheLecture'
import { HabitudesSheet } from './habitudes'
import { Avatar, Btn, choisir, confirmer, Etage, Sheet } from './ui'

const GENRES: { k: GenrePartage; label: string; icone: ReactNode; exemple: string }[] = [
  { k: 'parent', label: 'L’autre parent', icone: <UserRound />, exemple: 'Papa, Maman…' },
  { k: 'proche', label: 'Un proche', icone: <Users />, exemple: 'Mamie, Tonton Karim…' },
  { k: 'garde', label: 'Nounou ou baby-sitter', icone: <Baby />, exemple: 'Chloé, Nounou…' },
  { k: 'ecole', label: 'École ou centre de loisirs', icone: <School />, exemple: 'École, Centre de loisirs…' },
  { k: 'autre', label: 'Autre', icone: <Plus />, exemple: 'Son prénom' },
]

const ouvrirChoix = (e: MouseEvent<HTMLInputElement>) => { try { e.currentTarget.showPicker?.() } catch { /* déjà ouvert */ } }

/** Une information à partager : une ligne à cocher, et ce qu'elle ouvre dessous. */
function Information({ on, titre, dit, vide, ajouter, dernier, onClick, children }: { on: boolean; titre: string; dit: string; /** rien à partager là */ vide?: boolean; /** rien encore, mais on peut le noter d'ici */ ajouter?: boolean; dernier?: boolean; onClick: () => void; children?: ReactNode }) {
  return (
    <div className="pl-4">
      <div className={dernier ? '' : 'border-b border-trait'}>
        <button type="button" {...(ajouter ? {} : { role: 'checkbox', 'aria-checked': on })} disabled={vide} onClick={() => (select(), onClick())} className="presse-ligne presse-gauche flex min-h-[58px] w-full items-center gap-3 py-2 pr-4 text-left disabled:opacity-55">
          <span className="min-w-0 flex-1"><span className="block text-corps font-semibold leading-snug">{titre}</span><span className="block truncate text-note text-brume">{dit}</span></span>
          {ajouter ? <span className="flex shrink-0 items-center gap-1 text-note font-semibold text-teinte-fonce" aria-hidden="true"><Plus size={15} strokeWidth={2.8} />Ajouter</span> : <span className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[9px] transition-[background-color,box-shadow] duration-200 ${on ? PUCE_CHOISIE : 'bg-carte shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.28)]'}`} aria-hidden="true">{on && <Check size={16} strokeWidth={3.2} className="anim-pop" />}</span>}
        </button>
        {children && <Etage ouvert={on}><div className="pb-3.5 pr-4">{children}</div></Etage>}
      </div>
    </div>
  )
}

export function PartageSheet({ membre, partage, prolonger = false, onClose, onChange }: { membre: Member; /** un accès à modifier */ partage?: Partage; /** seulement sa durée */ prolonger?: boolean; onClose: () => void; onChange: () => void }) {
  const { state, api } = useHome()
  const { fiches, connue } = useCuisine(api, state.family.id)
  const fiche = fiches.find((x) => x.membre === membre.id && !x.masquee) as FicheAllergies | undefined
  // (elles se lisent à part : tant qu'on ne sait pas, on ne propose pas de les écrire, ce serait par-dessus celles qui existent)
  const { de: habitudesDe, gardee, charge: habitudesLues } = useHabitudes(api, state.family.id)
  const habitudes = habitudesDe(membre.id)
  const nom = membre.display_name
  const [genre, setGenre] = useState<GenrePartage | null>(partage?.genre ?? null)
  const [qui, setQui] = useState(partage?.nom ?? '')
  const aAllergies = !!fiche && fiche.statut !== 'inconnu', aSavoir = !!fiche?.consigne
  // rien de coché d'avance (Elisa, 25 déc.) : le parent choisit, une par une, ce qu'il transmet
  const [coche, setCoche] = useState<Rubrique[]>(partage?.quoi ?? [])
  const [parContact, setParContact] = useState(!!partage?.contacts.length)
  const [choisis, setChoisis] = useState<string[]>(partage?.contacts ?? [])
  const [noter, setNoter] = useState(false)
  const [duree, setDuree] = useState<Duree | null>(null)
  const [heure, setHeure] = useState(heureProposee)
  const [date, setDate] = useState('')
  const [apercu, setApercu] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [souci, setSouci] = useState<string | null>(null)
  const [cles, setCles] = useState<ClesPartage | null>(null)
  const ids = useId()

  const fin = useMemo(() => (duree ? finDe(duree, { heure, date }) : partage && !prolonger && Date.parse(partage.fin) > Date.now() ? new Date(partage.fin) : null), [duree, heure, date, partage, prolonger])
  const basculer = (k: Rubrique) => setCoche((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]))
  const listeContacts = (fiche?.prevenir ?? []).flatMap((c) => {
    const m = 'm' in c ? state.members.find((x) => x.id === c.m) : undefined
    return 'm' in c && !m ? [] : [{ k: cleContact(c), m, nom: m?.display_name ?? ('nom' in c ? c.nom : '') }]
  })
  // ce qui était coché, et qui existe toujours : une rubrique vidée depuis, un contact retiré de la fiche ou parti de la maison ne
  // compte plus (28 déc.). Ses habitudes gardées par l'autre parent restent sur l'accès où il les a mises.
  const quoi = coche.filter((k) => (k === 'allergies' ? aAllergies : k === 'savoir' ? aSavoir : !!habitudes || (!!gardee(membre.id) && !!partage?.quoi.includes(k))))
  const contacts = parContact ? choisis.filter((k) => listeContacts.some((c) => c.k === k)) : []
  const saisie: SaisiePartage | null = genre && fin ? { nom: qui.trim(), genre, fin: fin.toISOString(), contacts, quoi } : null
  const rien = !quoi.length && !contacts.length
  // (on prolonge un accès qui ne montre plus rien : il faut d'abord choisir quoi)
  const court = prolonger && !rien
  const manque = !genre ? 'à qui tu la partages' : !qui.trim() ? 'son prénom' : !fin ? 'la durée' : rien ? 'une information' : null
  const par = partage?.par ?? state.me.id
  const lecture = lectureDe(membre.id, fiche, habitudes && ficheVisible(habitudes, par) ? habitudes : undefined, { quoi, contacts, fin: (fin ?? new Date()).toISOString() }, state.members, par)
  // (dit seulement quand il a commencé à choisir)
  const severes = (fiche?.liste ?? []).filter((x) => x.gravite === 'severe').map((x) => nomAllergie(x.k))
  const severeCachee = (quoi.length > 0 || parContact) && !quoi.includes('allergies') && severes.length > 0

  // (deux appuis d'affilée : un seul lien, un seul code)
  const occupe = useRef(false)
  const enregistrer = async () => {
    if (!saisie || occupe.current) return
    // « 24 heures » se compte à partir de maintenant, pas du moment où on l'a choisi ; « 18 h » reste 18 h, tant qu'il en reste
    const f = duree === 'jour' || duree === 'semaine' || duree === 'mois' ? finDe(duree, { heure, date }) ?? new Date(saisie.fin) : new Date(saisie.fin)
    if (f.getTime() < Date.now() + 5.5 * 60e3) {
      warn()
      setDuree(null)
      return setSouci('L’heure choisie est presque passée. Choisis-en une autre.')
    }
    occupe.current = true
    setSouci(null)
    setEnvoi(true)
    try {
      const c = await api.partagerFiche(partage?.id ?? null, membre.id, { ...saisie, fin: f.toISOString() })
      success()
      onChange()
      if (c.jeton) setCles(c)
      else onClose()
    } catch (e) {
      warn()
      setSouci(errorText(e))
    } finally {
      occupe.current = false
      setEnvoi(false)
    }
  }
  if (!fiche && !habitudes) return null
  if (cles?.code && saisie) return <PretSheet membre={membre} id={cles.id} saisie={saisie} jeton={cles.jeton} code={cles.code} onClose={onClose} />

  const aujourdHui = new Date(), jourIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const dansUnAn = new Date(aujourdHui.getFullYear() + 1, aujourdHui.getMonth(), aujourdHui.getDate())
  return (
    <Sheet title={prolonger ? `Prolonger le partage` : partage ? `L’accès ${elideDe(partage.nom)}` : `Partager la fiche ${elideDe(nom)}`}  onClose={onClose} tall={!court} footer={
      <>
        {souci && <p role="alert" className="mb-2 px-1 text-center text-note font-semibold text-peche-fonce">{souci}</p>}
        <div className="flex gap-2">
          {!court && <Btn kind="teinte" className="w-auto! flex-none" onClick={() => (tap(), setApercu(true))}><Eye size={18} strokeWidth={2.4} aria-hidden="true" /> Aperçu</Btn>}
          <Btn className="flex-1" manque={manque} disabled={envoi} onClick={() => void enregistrer()}>{prolonger ? 'Prolonger' : partage ? 'Enregistrer' : <><Link2 size={19} strokeWidth={2.4} aria-hidden="true" /> Créer le lien</>}</Btn>
        </div>
      </>
    }>
      {!partage && <p className="mb-5 px-1 text-sous leading-snug text-brume">Choisis les informations à transmettre à une personne de confiance. Elle pourra les consulter même sans compte Nidoo.</p>}

      {!court && <><section>
        <Titre question icone={<UserRound strokeWidth={2.4} />}>Avec qui {colle('souhaites-tu')} la partager ?</Titre>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Avec qui">
          {GENRES.map((g) => <Pastille key={g.k} role="radio" on={genre === g.k} onClick={() => setGenre(g.k)}><span className="-ml-1 [&>svg]:h-[17px] [&>svg]:w-[17px]" aria-hidden="true">{g.icone}</span>{g.label}</Pastille>)}
        </div>
        <Etage ouvert={!!genre}>
          <div className="pt-3">
            <input value={qui} onChange={(e) => setQui(e.target.value)} maxLength={30} autoComplete="off" enterKeyHint="done" aria-label={genre === 'ecole' ? 'Son nom' : 'Son prénom'} placeholder={GENRES.find((g) => g.k === genre)?.exemple}
              className="h-[52px] w-full rounded-[18px] bg-carte px-4 text-[16px] font-semibold shadow-[inset_0_0_0_1px_var(--color-trait)] outline-hidden placeholder:font-medium placeholder:text-pale focus:shadow-[inset_0_0_0_1.5px_var(--color-teinte)]" />
            {genre === 'ecole' && <p className="mt-2 px-1 text-note leading-snug text-brume">Cette fiche ne remplace pas le PAI signé avec l’école.</p>}
          </div>
        </Etage>
      </section>

      <section className="mt-6">
        <Titre question icone={<Check strokeWidth={2.8} />}>Que {colle('souhaites-tu')} partager ?</Titre>
        <div className="groupe shadow-carte">
          <Information on={quoi.includes('allergies')} vide={!aAllergies} titre="Allergies" dit={!connue ? 'Un instant…' : !aAllergies ? 'Pas encore renseignées' : fiche!.statut === 'aucune' ? 'Aucune connue' : `${fiche!.liste.length} allergie${fiche!.liste.length > 1 ? 's' : ''} renseignée${fiche!.liste.length > 1 ? 's' : ''}`} onClick={() => basculer('allergies')} />
          <Information on={quoi.includes('savoir')} vide={!aSavoir} titre="Bon à savoir" dit={fiche?.consigne || (connue ? 'Rien de noté' : 'Un instant…')} onClick={() => basculer('savoir')} />
          <Information on={parContact} vide={!listeContacts.length} titre="Personnes à prévenir" dit={!listeContacts.length ? 'Personne de noté' : parContact ? 'Sélectionne les contacts à partager' : 'Leur numéro reste caché'} onClick={() => setParContact((v) => !v)}>
            <div className="flex flex-wrap gap-2 pt-1.5" role="group" aria-label="Contacts à montrer">
              {listeContacts.map((c) => <Pastille key={c.k} serre on={contacts.includes(c.k)} onClick={() => setChoisis((l) => (l.includes(c.k) ? l.filter((x) => x !== c.k) : [...l, c.k]))}><Tete m={c.m} nom={c.nom} taille={30} /><span className="truncate">{c.nom}</span></Pastille>)}
            </div>
          </Information>
          <Information dernier on={quoi.includes('habitudes')} ajouter={habitudesLues && !habitudes && !gardee(membre.id)} vide={!habitudes && (!habitudesLues || !!gardee(membre.id))} titre="Ses petites habitudes" dit={!habitudesLues ? 'Un instant…' : gardee(membre.id) ? 'Notées par un proche, pas partagées avec toi' : habitudes ? listeDeNoms(habitudes.liste.map((h, i) => (i ? direHabitude(h.k).replace(/^./, (x) => x.toLowerCase()) : direHabitude(h.k)))) : 'Le coucher, son doudou…'} onClick={() => (habitudes ? basculer('habitudes') : setNoter(true))} />
        </div>
        {/* l'oubli qui peut faire du mal : on le voit, et un toucher le répare (28 déc.) */}
        <Etage ouvert={severeCachee}><div role="status" className="mt-3 flex items-center gap-3 rounded-[20px] bg-[#FFF3F1] py-3 pl-3.5 pr-3 shadow-[inset_0_0_0_1px_rgba(214,73,60,0.17)]">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-[#F9D3CD] text-[#B03A2E]" aria-hidden="true"><Heart size={18} strokeWidth={2.4} fill="currentColor" /></span>
          <span className="min-w-0 flex-1"><b className="block text-sous font-bold leading-snug text-[#B03A2E] wrap-anywhere">{listeDeNoms(severes)}</b><span className="block text-note leading-snug">Une allergie sévère ne sera pas sur cette fiche.</span></span>
          <button type="button" onClick={() => (select(), basculer('allergies'))} className="presse min-h-11 shrink-0 rounded-full bg-white px-4 text-note font-bold text-[#B03A2E] shadow-[inset_0_0_0_1px_rgba(214,73,60,0.2)]">L’ajouter</button>
        </div></Etage>
      </section>

      </>}
      <section className={court ? '' : 'mt-6'}>
        <Titre question icone={<Clock strokeWidth={2.4} />}>Pour combien de temps ?</Titre>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Pour combien de temps">
          {dureesPossibles().map((d) => <Pastille key={d.k} role="radio" on={duree === d.k} onClick={() => setDuree(d.k)}>{d.label}</Pastille>)}
        </div>
        <Etage ouvert={duree === 'heures' || duree === 'date'}>
          <label htmlFor={`${ids}-f`} className="relative mt-3 flex min-h-[52px] items-center gap-3 rounded-[18px] bg-carte px-4 shadow-[inset_0_0_0_1px_var(--color-trait)]">
            {duree === 'heures' ? <Clock size={18} strokeWidth={2.4} className="text-teinte-fonce" aria-hidden="true" /> : <CalendarDays size={18} strokeWidth={2.4} className="text-teinte-fonce" aria-hidden="true" />}
            <span className="flex-1 text-corps font-semibold">{duree === 'heures' ? 'Jusqu’à' : 'Jusqu’au'}</span>
            <b className="text-corps font-bold text-teinte-fonce">{duree === 'heures' ? direHeure(new Date(`2026-01-01T${heure}`)) : date ? new Date(`${date}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Choisir'}</b>
            {duree === 'heures'
              ? <input id={`${ids}-f`} type="time" value={heure} onChange={(e) => e.target.value && setHeure(e.target.value)} onClick={ouvrirChoix} className="absolute inset-0 h-full w-full opacity-0" />
              : <input id={`${ids}-f`} type="date" value={date} min={jourIso(aujourdHui)} max={jourIso(dansUnAn)} onChange={(e) => setDate(e.target.value)} onClick={ouvrirChoix} className="absolute inset-0 h-full w-full opacity-0" />}
          </label>
        </Etage>
        {fin && <p key={fin.toISOString()} className="anim-fondu mt-2.5 px-1 text-note leading-snug text-brume">L’accès prendra fin automatiquement {prendFin(fin)}.</p>}
      </section>

      {/* notées d'ici : elles se cochent toutes seules, c'est pour ça qu'on les écrit */}
      {noter && <HabitudesSheet membre={membre} onFait={(l) => l.length && setCoche((q) => [...new Set<Rubrique>([...q, 'habitudes'])])} onClose={() => setNoter(false)} />}
      {apercu && lecture && <ApercuSheet titre="Ce que verra la personne" l={lecture} onClose={() => setApercu(false)} />}
    </Sheet>
  )
}

/** La fiche, exactement comme la lit la personne à qui on l'a confiée. */
const ApercuSheet = ({ titre, l, onClose }: { titre: string; l: Lecture; onClose: () => void }) => (
  <Sheet title={titre} onClose={onClose} tall>
    <div className="rounded-[28px] bg-[linear-gradient(#e9e0fb,#f6f2fe_220px,#faf8fe)] px-3.5 pb-6 pt-6 shadow-[inset_0_0_0_1px_rgba(150,122,235,0.18)]"><FicheLecture l={l} apercu signaler={<p className="mt-3 text-[15.5px] font-semibold text-teinte-fonce">Suggérer une correction</p>} /></div>
  </Sheet>
)

/** « La fiche est prête à être partagée » : le lien d'un côté, le code de l'autre, deux gestes séparés. Sans `jeton`, seulement un nouveau code
 *  (le lien déjà envoyé reste le même). Le code attend caché qu'on le touche : il ne s'affiche qu'une fois. */
function PretSheet({ membre, id, saisie, jeton: jeton0, code: premier, onClose }: { membre: Member; id: string; saisie: SaisiePartage; jeton?: string; code: string; onClose: () => void }) {
  const { api } = useHome()
  const [etat, setEtat] = useState<'' | 'partage' | 'copie'>('')
  const [code, setCode] = useState(premier)
  const [jeton, setJeton] = useState(jeton0)
  const [vu, setVu] = useState(false)
  const [fini, setFini] = useState(false)
  const [change, setChange] = useState(false)
  const [souci, setSouci] = useState<string | null>(null)
  const nom = saisie.nom
  const envoyer = async () => {
    if (!jeton) return
    const r = await partagerTexte(messagePartage(jeton))
    if (r !== 'annule') (success(), setEtat(r))
  }
  // (deux appuis d'affilée faisaient deux codes : celui qui s'affichait n'était pas toujours le bon)
  const occupe = useRef(false)
  const refaire = async (nouveau: 'code' | 'lien' = 'code') => {
    if (occupe.current) return
    occupe.current = true
    try {
      const c = await api.partagerFiche(id, membre.id, { ...saisie, nouveau })
      if (!c.code) return
      success()
      setCode(c.code)
      setChange(true)
      // le lien refait : on l'envoie d'abord, le code attend son tour
      if (c.jeton) (setJeton(c.jeton), setEtat(''))
      setVu(!c.jeton)
      setSouci(null)
    } catch (e) {
      warn()
      setSouci(errorText(e))
    } finally {
      occupe.current = false
    }
  }
  const montrer = () => (select(), setVu(true))
  /** Partir sans avoir envoyé le lien ou vu le code : on le dit d'abord (Elisa, 25 déc. : « un rappel avant la fermeture »),
   *  ni l'un ni l'autre ne s'affichera une deuxième fois. */
  const peutPartir = async () => {
    const lien = !!jeton && !etat
    if (vu && !lien) return true
    const i = await choisir({
      title: lien && !vu ? 'Tu as oublié le lien et le code ?' : lien ? 'Tu as oublié le lien ?' : 'Tu as oublié le code ?',
      message: `${nom} en aura besoin pour ouvrir la fiche. Si tu fermes maintenant, tu pourras ${lien && !vu ? 'les recréer' : 'en créer un nouveau'} depuis « Gérer les partages ».`,
      actions: [{ label: lien ? 'Envoyer le lien' : 'Afficher le code' }, { label: 'Fermer quand même' }],
      confirmation: { icone: lien ? <Send /> : <KeyRound />, second: true },
    })
    if (i === 0) (lien ? void envoyer() : montrer())
    return i === 1
  }
  const fermer = () => { if (!fini) void peutPartir().then((ok) => ok && onClose()) }
  const terminer = async () => {
    if (fini || !(await peutPartir())) return
    success()
    setFini(true)
    window.setTimeout(onClose, animationsCalmes() ? 350 : 980)
  }
  const num = 'grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teinte-doux font-rond text-sous font-extrabold text-teinte-fonce'
  return (
    <Sheet title={jeton ? `Partager la fiche ${elideDe(membre.display_name)}` : 'Nouveau code'} onClose={fermer} tall>
      <div className="flex flex-col items-center pb-5 text-center">
        <Heart size={34} strokeWidth={2} fill="currentColor" className="anim-pop text-[#8f6be8]" aria-hidden="true" />
        {jeton && <h3 className="mt-2.5 font-rond text-[23px] font-extrabold leading-[1.15] tracking-[-0.01em]" style={{ textWrap: 'balance' }}>La fiche est prête à être partagée</h3>}
        <p className="mt-2 text-corps leading-snug text-brume" style={{ textWrap: 'balance' }}><b className="font-bold text-encre">{nom}</b> pourra consulter la fiche {elideDe(membre.display_name)} {jusqua(saisie.fin)}.</p>
      </div>
      {jeton && (
        <div className="groupe mb-3 p-4 shadow-carte">
          <div className="flex items-center gap-3"><span className={num} aria-hidden="true">1</span><h3 className="text-corps font-bold">Envoie le lien</h3></div>
          <p className="mb-3 mt-1.5 text-sous leading-snug text-brume">Par SMS, WhatsApp ou e-mail.</p>
          <Btn kind={etat ? 'teinte' : 'plein'} onClick={() => void envoyer()}>{etat ? <><Check size={18} strokeWidth={3} className="anim-pop" aria-hidden="true" /> {etat === 'copie' ? 'Lien copié' : 'Lien envoyé'}</> : <><Send size={18} strokeWidth={2.4} aria-hidden="true" /> Envoyer le lien</>}</Btn>
        </div>
      )}
      <div className="groupe p-4 shadow-carte">
        <div className="flex items-center gap-3">{jeton && <span className={num} aria-hidden="true">2</span>}<h3 className="text-corps font-bold">Transmets le code</h3></div>
        <p className="mt-1.5 text-sous leading-snug text-brume">Communique ces 6 chiffres à {nom} séparément du lien, de préférence de vive voix.</p>
        <button type="button" disabled={vu} onClick={montrer} aria-label={vu ? `Le code : ${[...code].join(' ')}` : 'Afficher le code'} className="presse mt-3 flex w-full flex-col items-center rounded-[18px] bg-[linear-gradient(180deg,#f5f1fe,#eee7fc)] pb-3.5 pt-4 shadow-[inset_0_0_0_1px_rgba(150,122,235,0.16)]">
          <span className="flex items-center gap-1.5 font-rond text-[32px] font-extrabold leading-none tabular-nums text-teinte-fonce" aria-hidden="true">
            {[...code].map((c, i) => <span key={`${code}${vu}${i}`} className={`grid h-9 w-7 place-items-center ${i === 3 ? 'ml-3' : ''} ${vu ? 'anim-pop' : ''}`} style={vu ? { animationDelay: `${i * 45}ms` } : undefined}>{vu ? c : <i className="h-2.5 w-2.5 rounded-full bg-[#b6a2ea]" />}</span>)}
          </span>
          {!vu && <span className="mt-2.5 flex items-center gap-1.5 text-note font-bold text-teinte-fonce"><Eye size={15} strokeWidth={2.5} aria-hidden="true" />Afficher le code</span>}
        </button>
        <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-note leading-snug text-brume"><Lock size={13} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />{change ? 'Nouveau code : l’ancien ne marche plus.' : 'Le code ne sera visible qu’une seule fois.'}</p>
        {souci && <p role="alert" className="mt-2 text-center text-note font-semibold text-peche-fonce">{souci}</p>}
        {vu && <button type="button" onClick={() => void refaire()} className="presse mx-auto mt-1 flex min-h-10 items-center gap-1.5 rounded-full px-3 text-note font-bold text-teinte-fonce"><RefreshCw size={14} strokeWidth={2.6} aria-hidden="true" />Générer un nouveau code</button>}
      </div>
      {/* le bouton se resserre en petite pilule, et sa coche se dessine (Elisa, 25 déc.) */}
      {!jeton && <button type="button" onClick={() => (tap(), void refaire('lien'))} className="presse mx-auto mt-2 flex min-h-11 items-center gap-1.5 rounded-full px-3 text-note font-semibold text-brume"><Link2 size={15} strokeWidth={2.4} aria-hidden="true" />Lien perdu ? En créer un autre</button>}
      <div className="flex justify-center pb-3 pt-5">
        <button type="button" onClick={() => void terminer()} className={`presse flex h-[50px] items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full text-corps font-bold transition-[width,height,color,background-color] duration-[420ms] ease-[var(--ease-ressort)] motion-reduce:transition-none ${fini ? 'verre-vert h-11 w-[142px] text-vert-fonce' : 'w-full bg-teinte-doux text-teinte-fonce'}`}>{fini ? <><CocheTracee /><span className="anim-fondu">C’est fait</span></> : 'Terminé'}</button>
      </div>
    </Sheet>
  )
}
/** Une coche qui se dessine d'un trait. */
const CocheTracee = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true"><path d="M4.5 12.8 9.6 18 19.5 7" pathLength={1} className="coche-tracee" style={{ animationDelay: '0.22s' }} /></svg>
)

const enCours = (p: Partage) => Date.parse(p.fin) > Date.now()
// les grands-parents ont des cheveux blancs
const aine = (g: 'femme' | 'homme') => ({ avatar: encodeLook({ ...lookOf(DEMO_LOOKS['Mamie Jo']), k: PERSOS.findIndex((x) => x.s && !x.v && x.g === g) + 1 }), color: 'peche' })
const AINES = [{ re: /^(mamie|mamy|mami|mémé|grand[- ]?mère|nana)/i, m: aine('femme') }, { re: /^(papi|papy|pépé|grand[- ]?père)/i, m: aine('homme') }]
/** Quelqu'un qui n'est pas dans la maison : la figurine de son petit nom (Papa, Mamie…), sinon son initiale. */
const TeteDehors = ({ p, taille }: { p: Partage; taille: number }) => {
  const m = p.genre === 'ecole' ? null : AINES.find((x) => x.re.test(p.nom.trim()))?.m ?? persoDe(p.nom)
  return m ? <Avatar m={m} size={taille} /> : <Tete nom={p.nom} taille={taille} />
}
const vuDit = (p: Partage) => (p.pause ? 'Accès suspendu' : p.bloque ? 'Code bloqué' : !p.ouvert_le ? 'Pas encore consultée' : `Consultée ${jourDit(p.vu_le ?? p.ouvert_le)}`)
/** Un point clair cerclé, vert une fois consultée, orangé sinon ; la phrase à côté le dit aussi. */
const PointStatut = ({ p }: { p: Partage }) => <i className={`mr-1.5 inline-block h-[9px] w-[9px] rounded-full align-[0px] ${p.pause ? 'bg-[#efedf4] shadow-[inset_0_0_0_1.6px_#a9a3b8]' : p.ouvert_le && !p.bloque ? 'bg-[#d9f2e4] shadow-[inset_0_0_0_1.6px_#6fbb92]' : 'bg-[#fdeacb] shadow-[inset_0_0_0_1.6px_#e79a3c]'}`} aria-hidden="true" />
// « Plus tard » : la suggestion se range sur la ligne de la personne, avec sa pastille (sur ce téléphone seulement)
const PLUS_TARD = 'nidoo.suggestions.plus-tard'
const cleSuggestion = (p: Partage) => `${p.id}:${p.signale_le ?? ''}`
const lirePlusTard = (): string[] => { try { return JSON.parse(localStorage.getItem(PLUS_TARD) ?? '[]') as string[] } catch { return [] } }

function usePartages(membre: Member) {
  const { state, api } = useHome()
  const { fiches } = useCuisine(api, state.family.id)
  const { de } = useHabitudes(api, state.family.id)
  const possible = (fiches.some((x) => x.membre === membre.id && !x.masquee) || !!de(membre.id)) && peutGererAllergies(membre, state.me)
  const [liste, setListe] = useState<Partage[] | null>(null)
  const relire = useCallback(() => { if (possible) void api.partages(state.family.id).then((l) => setListe(l.filter((p) => p.membre === membre.id)), () => undefined) }, [api, possible, state.family.id, membre.id])
  useEffect(relire, [relire])
  // (ses habitudes : seulement si la personne qui a confié la fiche les voit, comme sur la page)
  const lectureDuPartage = (p: Partage) => { const h = de(membre.id); return lectureDe(membre.id, fiches.find((x) => x.membre === membre.id && !x.masquee), h && ficheVisible(h, p.par) ? h : undefined, p, state.members, p.par) }
  return { api, possible, liste, relire, lectureDuPartage }
}

/** Sur le profil : une seule ligne, avec les visages. Tout le reste est dans « Gérer les partages » (Elisa, 25 déc. : « le profil
 *  de Noé resterait avant tout dédié à sa personnalité, à ses humeurs et à sa vie de famille »). */
export function LignePartages({ membre, onOuvrir, compact = false }: { membre: Member; onOuvrir: (quoi: 'gerer' | 'nouveau') => void; compact?: boolean }) {
  const { possible, liste } = usePartages(membre)
  if (!possible || !liste) return null
  const l = liste.filter(enCours)
  const attente = liste.filter((p) => p.signale).length, neuf = !attente && liste.some((p) => p.annonce)
  return (
    <section className={`groupe ${compact ? 'mt-2' : 'mt-3'} shadow-carte`}>
      <button type="button" onClick={() => (select(), onOuvrir(liste.length ? 'gerer' : 'nouveau'))} className={`presse-ligne ligne-glisse flex ${compact ? 'min-h-[54px] py-2' : 'min-h-[62px] py-2.5'} w-full items-center gap-3 pl-4 pr-3.5 text-left`}>
        <span className="vignette relative grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-teinte-doux text-teinte-fonce" aria-hidden="true"><Link2 size={18} strokeWidth={2.3} />{attente > 0 ? <b className="anim-pop absolute -right-1.5 -top-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-teinte px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white">{attente}</b> : neuf && <i className="anim-pop absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-teinte ring-2 ring-white" />}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-corps font-semibold">{l.length ? 'Fiche partagée' : 'Partager sa fiche'}</span>
          <span className="block truncate text-note leading-snug text-brume">{l.length ? listeDeNoms(l.map((p) => p.nom)) : 'Nounou, école, proche… même sans Nidoo'}{(attente > 0 || neuf) && <span className="sr-only">, {attente ? `${attente} modification${attente > 1 ? 's' : ''} à vérifier` : 'du nouveau'}</span>}</span>
        </span>
        {l.length > 0 && <span className="flex shrink-0 -space-x-2.5" aria-hidden="true">{l.slice(0, 3).map((p, i) => <span key={p.id} className="anim-pop rounded-full ring-2 ring-white" style={{ animationDelay: `${120 + i * 90}ms` }}><TeteDehors p={p} taille={30} /></span>)}</span>}
        <ChevronRight size={18} strokeWidth={2.5} className="fleche shrink-0 text-brume" aria-hidden="true" />
      </button>
    </section>
  )
}

/** « Gérer les partages » : ceux en cours, ceux qui sont finis ; prolonger, modifier, refaire un code, interrompre. */
export function EspacePartages({ membre, depart, onClose, onFiche }: { membre: Member; depart: 'gerer' | 'nouveau'; onClose: () => void; /** vérifier la fiche, avec la suggestion sous les yeux */ onFiche: (s: Suggestion, habitudes: boolean) => void }) {
  const { api, liste, relire, lectureDuPartage } = usePartages(membre)
  const [forme, setForme] = useState<{ p?: Partage; prolonger?: boolean } | null>(depart === 'nouveau' ? {} : null)
  const [neuf, setNeuf] = useState<{ p: Partage; code: string; jeton?: string } | null>(null)
  const [voir, setVoir] = useState<Partage | null>(null)
  const [histoire, setHistoire] = useState<Partage | null>(null)
  const [souci, setSouci] = useState<string | null>(null)
  // « Papa a ouvert la fiche » : dit une fois, ici ; il n'est plus annoncé ensuite
  const [annonces, setAnnonces] = useState<Partage[]>([])
  useEffect(() => {
    const l = (liste ?? []).filter((p) => p.annonce)
    if (!l.length) return
    // (s'il propose une modification, on sait bien qu'il l'a ouverte)
    setAnnonces(l.filter((p) => !p.signale))
    void api.partagesVus(membre.id).catch(() => undefined)
  }, [liste, api, membre.id])
  const [plusTard, setPlusTard] = useState(lirePlusTard)
  const ranger = (p: Partage) => { const l = [...plusTard.filter((k) => !k.startsWith(p.id)), cleSuggestion(p)].slice(-20); tap(); setPlusTard(l); try { localStorage.setItem(PLUS_TARD, JSON.stringify(l)) } catch { /* rien */ } }
  const verifier = (p: Partage) => onFiche({ id: p.id, de: p.nom, texte: p.signale ?? '', tete: <TeteDehors p={p} taille={30} /> }, !aSante(p))
  const nom = membre.display_name
  const occupe = useRef(false)
  if (depart === 'nouveau' && forme) return <PartageSheet membre={membre} onClose={onClose} onChange={relire} />
  const faire = async (f: () => Promise<unknown>) => {
    if (occupe.current) return
    occupe.current = true
    try {
      await f()
      setSouci(null)
      success()
      relire()
    } catch (e) {
      warn()
      setSouci(errorText(e))
    } finally {
      occupe.current = false
    }
  }
  const refaire = (p: Partage, nouveau: 'code' | 'lien') => faire(async () => {
    const c = await api.partagerFiche(p.id, membre.id, { nom: p.nom, genre: p.genre, quoi: p.quoi, contacts: p.contacts, fin: p.fin, nouveau })
    if (c.code) setNeuf({ p, code: c.code, jeton: c.jeton })
  })
  const ouvrir = async (p: Partage) => {
    tap()
    type Action = { label: string; destructive?: boolean; faire: () => unknown }
    const prolonger: Action = { label: 'Prolonger le partage', faire: () => setForme({ p, prolonger: true }) }
    const historique: Action = { label: 'Consulter l’historique des accès', faire: () => setHistoire(p) }
    // (Elisa, 25 déc. au soir : l'ordre et les mots du menu « … »)
    const actions: Action[] = !enCours(p) ? [prolonger, historique, { label: 'Effacer de la liste', destructive: true, faire: () => faire(() => api.retirerPartage(p.id)) }] : [
      ...(p.signale ? [{ label: 'Voir sa suggestion', faire: () => verifier(p) }] : []),
      { label: 'Voir les informations partagées', faire: () => setVoir(p) },
      { label: 'Modifier les informations accessibles', faire: () => setForme({ p }) },
      prolonger,
      { label: 'Générer un nouveau code', faire: async () => { if (!p.ouvert_le || await confirmer({ title: `Un nouveau code pour ${p.nom} ?`, message: 'L’ancien ne marchera plus, et la fiche se fermera sur son téléphone jusqu’à ce qu’il soit saisi.', confirm: 'Nouveau code', icone: <KeyRound /> })) await refaire(p, 'code') } },
      historique,
      p.pause
        ? { label: 'Rétablir l’accès', faire: () => faire(() => api.suspendrePartage(p.id, false)) }
        : { label: 'Suspendre temporairement l’accès', faire: async () => { if (await confirmer({ title: `Suspendre l’accès ${elideDe(p.nom)} ?`, message: 'La fiche ne s’ouvrira plus, dès maintenant, jusqu’à ce que tu le rétablisses. Son lien et son code restent les mêmes.', confirm: 'Suspendre', icone: <Pause /> })) await faire(() => api.suspendrePartage(p.id, true)) } },
      { label: 'Arrêter le partage', destructive: true, faire: async () => { if (await confirmer({ title: `Arrêter le partage avec ${p.nom} ?`, message: 'La fiche ne s’ouvrira plus, dès maintenant. Son lien, son code et son historique sont effacés.', confirm: 'Arrêter', destructive: true })) await faire(() => api.retirerPartage(p.id)) } },
    ]
    const i = await choisir({ title: p.nom, message: enCours(p) ? `${vuDit(p)} · ${resteDit(p.fin)}` : `Partage terminé ${jourDit(p.fin)}`, actions: actions.map(({ label, destructive }) => ({ label, destructive })) })
    void actions[i]?.faire()
  }
  const ligne = (p: Partage, i: number, n: number) => (
    <button key={p.id} type="button" onClick={() => void ouvrir(p)} aria-label={`${p.nom}, ${enCours(p) ? `${vuDit(p)}, ${resteDit(p.fin)}` : `terminé ${jourDit(p.fin)}`}${p.signale ? ', une modification à vérifier' : ''} : gérer`} className="presse-ligne flex w-full items-center gap-3 pl-3.5 text-left">
      <span className={`anim-pop relative ${!enCours(p) ? 'opacity-60 grayscale' : p.pause ? 'opacity-55' : ''}`} style={{ animationDelay: `${80 + i * 80}ms` }}><TeteDehors p={p} taille={42} />{p.signale && <i className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-teinte ring-2 ring-white" aria-hidden="true" />}</span>
      <span className={`flex min-h-[66px] min-w-0 flex-1 items-center gap-1 py-2 pr-3 ${i < n - 1 ? 'border-b border-trait' : ''}`}>
        <span className="min-w-0 flex-1"><span className="block truncate text-corps font-semibold">{p.nom}</span>
          <span className="block text-note leading-snug text-brume">{enCours(p) ? <span className="suite-de-mots"><span className={p.bloque ? 'font-semibold text-[#8A5A08]' : ''}><PointStatut p={p} />{vuDit(p)}</span><span>{resteDit(p.fin)}</span></span> : `Terminé ${jourDit(p.fin)}`}</span>
          {p.signale && plusTard.includes(cleSuggestion(p)) && <span className="block text-note font-semibold leading-snug text-teinte-fonce">Une modification à vérifier</span>}</span>
        <span className="-mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-doux text-teinte-fonce" aria-hidden="true"><MoreHorizontal size={18} strokeWidth={2.4} /></span>
      </span>
    </button>
  )
  const actifs = (liste ?? []).filter(enCours), finis = (liste ?? []).filter((p) => !enCours(p)).sort((a, b) => b.fin.localeCompare(a.fin)), suggestions = (liste ?? []).filter((p) => p.signale && !plusTard.includes(cleSuggestion(p)))
  return (
    <Sheet title="Gérer les partages" onClose={onClose} tall footer={<Btn onClick={() => (tap(), setForme({}))}><Plus size={18} strokeWidth={2.8} aria-hidden="true" /> Partager avec quelqu’un d’autre</Btn>}>
      <p className="mb-4 px-1 text-center text-sous leading-snug text-brume">Qui peut consulter la fiche {elideDe(nom)}</p>
      {souci && <p role="alert" className="mb-3 px-1 text-center text-note font-semibold text-peche-fonce">{souci}</p>}
      {annonces.map((p) => (
        <p key={`a${p.id}`} role="status" className="anim-entre mb-3 flex items-center gap-3 rounded-[20px] bg-[linear-gradient(180deg,#f7f3fe,#f1ebfd)] px-3.5 py-3 text-sous font-semibold leading-snug shadow-[inset_0_0_0_1px_rgba(150,122,235,0.18)]"><TeteDehors p={p} taille={34} /><span className="min-w-0 flex-1">{p.nom} a ouvert la fiche {elideDe(nom)}.</span><Check size={17} strokeWidth={3} className="anim-pop shrink-0 text-teinte-fonce" aria-hidden="true" /></p>
      ))}
      {suggestions.map((p) => (
        <div key={`c${p.id}`} className="groupe anim-entre mb-3 p-4 shadow-carte">
          <p className="flex items-center gap-2.5 text-corps font-bold"><TeteDehors p={p} taille={34} />{p.nom} propose une modification</p>
          <p className="mt-2 whitespace-pre-line text-corps leading-snug wrap-anywhere">{p.signale}</p>
          <div className="mt-3.5 flex gap-2"><Btn kind="gris" className="flex-1" onClick={() => ranger(p)}>Plus tard</Btn><Btn kind="teinte" className="flex-1" onClick={() => (tap(), verifier(p))}>Vérifier la fiche</Btn></div>
        </div>
      ))}
      {actifs.length > 0 && <><h3 className="mb-2 mt-1 px-1 font-rond text-titre3">En cours</h3><div className="groupe shadow-carte">{actifs.map((p, i) => ligne(p, i, actifs.length))}</div></>}
      {finis.length > 0 && <><h3 className="mb-2 mt-6 px-1 font-rond text-titre3">Anciens partages</h3><div className="groupe shadow-carte">{finis.map((p, i) => ligne(p, i, finis.length))}</div><p className="mt-2 px-1 text-note leading-snug text-brume">Ils disparaissent d’ici au bout de 30 jours.</p></>}
      {liste && !liste.length && <MochiVide className="groupe shadow-carte" petit pose="lettre" texte="La fiche n’est partagée avec personne en ce moment." />}
      {forme && <PartageSheet key={forme.p?.id ?? 'neuf'} membre={membre} partage={forme.p} prolonger={forme.prolonger} onClose={() => setForme(null)} onChange={relire} />}
      {voir && lectureDuPartage(voir) && <ApercuSheet titre={`Ce que voit ${voir.nom}`} l={lectureDuPartage(voir)!} onClose={() => setVoir(null)} />}
      {histoire && <HistoriqueSheet p={histoire} onClose={() => setHistoire(null)} />}
      {neuf && <PretSheet membre={membre} id={neuf.p.id} saisie={{ nom: neuf.p.nom, genre: neuf.p.genre, quoi: neuf.p.quoi, contacts: neuf.p.contacts, fin: neuf.p.fin }} jeton={neuf.jeton} code={neuf.code} onClose={() => (setNeuf(null), relire())} />}
    </Sheet>
  )
}
