// Les plannings scolaires dans Organiser (Elisa, 10 déc. : sa maquette « Organiser · Plannings scolaires ») :
// - la vue « Emplois du temps » de l'agenda (autrefois « 🎒 Cours ») : l'emploi du temps de chaque enfant, jour par jour ou toute la semaine, semaines A
//   et B, vacances de la zone, cours annulés lus dans Pronote ;
// - dans « À venir », une carte par enfant : son prochain jour de classe, et ce qu'il faut glisser dans le sac (coché
//   par n'importe qui de la maison, vu par tous) ;
// - le + : une photo de l'emploi du temps (lue dans le téléphone, vérifiée avant de garder), le lien Pronote ou ÉcoleDirecte
//   (ou, si le site de l'école refuse le serveur, le fichier .ics téléchargé), une journée type d'école primaire, ou un cours.
// Sans notification (Elisa, 10 déc. : « enlève la partie notification pour cours annulé et tout ») : un cours annulé se
// voit ici, rien n'est envoyé.
// L'emploi du temps d'un élève qui a son compte est à lui (Elisa, 11 déc.) : privé au départ, il choisit qui le voit
// (« Qui voit mon emploi du temps ? ») ; les autres le lisent et cochent le sac, sans rien modifier. Celui d'un enfant
// sans téléphone reste à toute la maison. Les règles sont dans la base (20261211120000_cours_partage.sql) : ici, on
// n'affiche que ce qu'elle laisse voir, et on cache ce qu'elle refuserait.
// « Emplois du temps » (Elisa, 19 déc.) : un espace pour toute la famille, plus seulement l'école. En haut, les avatars
// (Moi d'abord, puis chacun, et ⊕ pour un enfant sans compte) ; jamais « es-tu parent, étudiant ou enfant ? » : la
// personne choisie et ses droits de partage disent ce qu'on voit et ce qu'on change. Un enfant qui a plus tard son
// téléphone garde le même emploi du temps, rien n'est ressaisi. Dans l'agenda, « Afficher les emplois du temps » glisse
// les horaires choisis entre les rendez-vous (éteint au départ) : pour voir qui est libre avant de prendre un rendez-vous.
import { lireLienEcole, type LectureLien } from '../../supabase/functions/sync-ical/liens'
import { MochiVide } from './mochiVide'
import { prendrePhoto } from './appareil'
import { ouvrirChoixPhoto } from '../lib/phototheque'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { locale, sens } from '../langues/parole'
import { enBase64 } from '../lib/documentALire'
import { useLecteurPret } from '../lib/lecture/preparer'
import { elideDe, placePrenom } from '../lib/elision'
import { ailleurs, aLaMaison, aVille } from '../lib/fuseau'
import { verifierPlannings, synchroniserPlanning } from '../lib/synchroCours'
import { deuxHeures, autreHoraire } from '../lib/heuresEcole'
import { useAilleurs } from './fuseau'
import { ArrowLeftRight, CalendarClock, CalendarDays, CalendarSync, Backpack, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, ClipboardPaste, FileUp, House, Link, Link2, List, Lock, Pencil, PenLine, Plus, RefreshCw, RotateCcw, Rows3, ScanQrCode, School, Search, Send, SlidersHorizontal, TreePalm, Trash2, Users, X, type LucideIcon, Link2Off } from 'lucide-react'
import { Art, Avatar, Btn, choisir, confirmer, Segments, Sheet, Switch, Volet } from './ui'
import { Ronds, type GesteRond } from './ronds'
import { Rangee } from './rangee'
import { CarteOrganiser } from './CarteOrganiser'
import { cleLigne, ListeEcrite } from './listeEcrite'
import { ScanQr } from './scanQr'
import { nouvelEleve, PetitSheet } from './petit'
import { conflitsHoraires } from '../lib/conflitsAgenda'
import { useHome } from '../lib/store'
import { lookOf } from '../lib/look'
import { persoOf } from '../lib/persos'
import { choc, select, success, tap, warn } from '../lib/haptic'
import { couleurPuce } from '../lib/puces'
import { petille } from '../lib/fete'
import { retirerConfirme } from '../lib/retirer'
import { apresFeuille, enGlissant, passerContenu } from '../lib/mouvement'
import { photoEnJpeg } from '../lib/photoPersonnage'
import { ficheDe, type FicheEcole } from '../lib/calendrierScolaire'
import { direEcole } from '../lib/deuxMots'
import { vacancesDeLaZone } from '../lib/vacances'
import { relireCalendriers, VacancesEcole } from './vacancesEcole'
import { agendaPossible, mesCalendriers, type Calendrier } from '../lib/agendaTelephone'
import { calendrierDe, garderCalendrier, lireCalendrierEcole } from '../lib/calendrierEcole'
import { paysConfirme, paysReconnu } from '../lib/pays'
import { feriesFrancais, joursAffiches, joursEcole, paysMaison, premierJour, septJours } from '../lib/semainePays'
import { paysDuFuseau, paysEcole, PAYS_ECOLE, PLATEFORMES, plateformesDe, type Moyen, type Plateforme } from '../lib/plateformesEcole'
import {
  ailleursCeJour, apparence, bornes, chevauche, COULEURS, creneauxDuJour, depuisLecture, dureeDite, enCeMoment, fermee, GENRES, heureDite, inverserSemaines, isoJour, JOURS, JOURS_COURTS, joursOccupes, jourSemaine, journeesDuJour, journeeType, listeDeNoms, lundi, plusJours,
  partageDit, peutModifierCours, preparatifsSuggeres, prochainJourDecole, resume, semaineDe, semaineDite, signeDuJour, vacancesDu,
  type Cours, type CoursLu, type CoursNouveau, type Creneau, type DonneesCours, type ExceptionCours, type Genre, type ModePartage, type PartageCours, type Seance, type SemaineCours, type Vacances, type Zone,
} from '../lib/cours'
import { jeSuisEnCours, lireJournees } from '../lib/installation'
import type { Member } from '../lib/types'

const EVT = 'nidoo-cours'
/** Un cours ajouté, changé ou retiré ici : la journée relue glisse en douceur (une carte qui grandit d'une rangée « à
 *  glisser dans le sac » pousse les suivantes sans les faire sauter, Elisa, 19 déc.). */
let glisserProchaine = false
export const signalerCours = (glisser?: unknown, pose?: { membre: string; jour: number }) => {
  if (glisser === true) glisserProchaine = true
  window.dispatchEvent(new CustomEvent(EVT, { detail: pose }))
}

/** Les enfants de la maison (les figurines « fille » et « garçon »), dans l'ordre de la famille. */
export function enfantsDe(members: Member[]): Member[] {
  return members.filter((m) => ['fille', 'garcon'].includes(persoOf(lookOf(m.avatar, m.user_id ?? m.id)).g))
}

/** Ceux qui vont en classe (les cartes « L'école » d'« À venir », avec le sac à préparer) : les enfants de la maison, et
 *  moi si j'ai dit que j'étudie ou que je me forme. Des horaires de travail n'y ont pas leur carte. */
export function elevesDe(members: Member[], moi: Member): Member[] {
  const enfants = enfantsDe(members)
  const enCours = jeSuisEnCours(lireJournees(moi.id))
  return [...(enCours && !enfants.some((m) => m.id === moi.id) ? [moi] : []), ...enfants]
}

/** Toute la famille, dans l'ordre des avatars d'« Emplois du temps » : moi d'abord (c'est le mien que je viens voir), puis
 *  les enfants, puis les autres. */
export function membresCours(members: Member[], moi: Member): Member[] {
  const enfants = enfantsDe(members).filter((m) => m.id !== moi.id)
  const moiIci = members.find((m) => m.id === moi.id) ?? moi
  return [moiIci, ...enfants, ...members.filter((m) => m.id !== moi.id && !enfants.includes(m))]
}
const estEnfant = (m: Member) => enfantsDe([m]).length > 0
/** Les vacances scolaires mettent l'école en pause, pas une formation ni la fac : un adulte n'en a pas ici. */
const AUCUNES_VACANCES: Vacances[] = []
/** Le calendrier scolaire d'un enfant : le sien, sinon l'ancienne zone de la maison (en France seulement, jamais ailleurs). */
const ficheEnfant = (d: DonneesCours | null, m: Member | undefined): (FicheEcole & { maj_at?: string }) | null => (d && m && estEnfant(m) ? ficheDe(d.calendriers, m.id, d.zone, paysMaison()) : null)

// Ce que l'en-tête d'Organiser dit du lien avec l'école (maquette d'Elisa, 14 déc. : « Sync calendrier actif ») : le
// dernier état lu par useCours, sans rien recharger de plus. Un fichier .ics importé ne compte pas (il ne se relit pas).
export type LienScolaire = { nom: string; ok: boolean } | null
let lienScolaire: LienScolaire = null
let lecteurLien = ''
const ecoutesLien = new Set<() => void>()
function retenirLien(lecteur: string, d: DonneesCours) {
  const lies = d.enfants.filter((e) => e.ical_nom && !e.ical_fichier)
  const suivant: LienScolaire = lies.length ? { nom: lies[0].ical_nom!, ok: lies.every((e) => !e.ical_erreur) } : null
  if (lecteurLien === lecteur && suivant?.nom === lienScolaire?.nom && suivant?.ok === lienScolaire?.ok) return
  lecteurLien = lecteur
  lienScolaire = suivant
  for (const f of ecoutesLien) f()
}
export const useLienScolaire = (lecteur: string) => useSyncExternalStore((f) => (ecoutesLien.add(f), () => void ecoutesLien.delete(f)), () => lecteurLien === lecteur ? lienScolaire : null)

/** Les plannings de la maison : relus toutes les 20 s et au retour dans l'appli ; liens relus après 15 minutes. */
const coursLus = new Map<string, DonneesCours>()
const vacancesLues = new Map<string, Vacances[]>()
/** Les vacances de chaque enfant : la seule source pour ses jours de classe, le sac à préparer, l'agenda et les créneaux qui se croisent. */
export type VacancesDe = (m: Member | undefined) => Vacances[]
export function useCours(lectureSeule = false) {
  const { state, api } = useHome()
  const lecteur = state.me.id
  const fid = state.family.id
  // ce qu'on a déjà lu : en revenant sur un onglet (le calendrier, l'agenda), tout est là tout de suite, au lieu d'arriver
  // une fois relu et de pousser la page (Elisa, 21 déc. : « quand on passe d'onglet en onglet ça saute »)
  const cle = `${fid}|${lecteur}`
  const [donnees, setDonnees] = useState<DonneesCours | null>(() => coursLus.get(cle) ?? null)
  const [erreur, setErreur] = useState(false)
  // l'ancienne zone de la maison, pour ses enfants qui n'ont pas encore leur calendrier
  const [vacancesZone, setVacancesZone] = useState<Vacances[]>(() => vacancesLues.get(coursLus.get(cle)?.zone ?? '') ?? [])
  useEffect(() => {
    if (donnees) coursLus.set(cle, donnees)
  }, [cle, donnees])
  const req = useRef(0)
  const recharger = useCallback(async () => {
    const v = ++req.current
    try {
      const d = await api.cours(fid)
      if (v !== req.current) return
      const liste = !lectureSeule && glisserProchaine ? document.querySelector<HTMLElement>('[data-liste-cours]') : null
      if (!lectureSeule) glisserProchaine = false
      if (liste) enGlissant(liste, () => setDonnees(d))
      else setDonnees(d)
      retenirLien(lecteur, d)
      setErreur(false)
      if (lectureSeule) return
      // les dates publiques de chaque enfant, une fois par semaine
      if (d.calendriers?.length) void relireCalendriers(api, fid, d, state.members, state.me).then((c) => { if (c) void recharger() })
      void verifierPlannings(api, fid, d).then(lu => { if (lu && v === req.current) void recharger() })
    } catch {
      if (v === req.current) {
        coursLus.delete(cle)
        setErreur(true)
        setDonnees(null)
        retenirLien(lecteur, { cours: [], enfants: [], seances: [], prets: [], zone: null })
      }
    }
  }, [api, fid, lecteur, lectureSeule, cle]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    void recharger()
    const t = window.setInterval(() => { if (!document.hidden) void recharger() }, 20000)
    const ici = () => void recharger()
    window.addEventListener(EVT, ici)
    document.addEventListener('visibilitychange', ici)
    return () => { window.clearInterval(t); window.removeEventListener(EVT, ici); document.removeEventListener('visibilitychange', ici); req.current++ }
  }, [recharger])
  const zone = donnees?.zone ?? null
  useEffect(() => {
    if (!zone) return setVacancesZone([])
    let vivant = true
    const deja = vacancesLues.get(zone)
    if (deja) setVacancesZone(deja)
    void vacancesDeLaZone(zone).then((l) => {
      vacancesLues.set(zone, l)
      if (vivant) setVacancesZone(l)
    })
    return () => { vivant = false }
  }, [zone])
  const vacancesDe = useCallback<VacancesDe>((m) => { const f = ficheEnfant(donnees, m); return !f ? AUCUNES_VACANCES : f.maj_at ? f.periodes : vacancesZone }, [donnees, vacancesZone])
  return { donnees, setDonnees, erreur, recharger, vacancesDe }
}

// ───────── Dans l'agenda : « Afficher les emplois du temps » ─────────

const cleHoraires = (fid: string, moi: string) => `nidoo.agenda.horaires.${fid}.${moi}`
export type HoraireAgenda = { m: Member; c: Creneau }
/** L'heure qu'il est à l'école : celle de la maison, même vue de l'autre bout du monde (Elisa, 26 déc.). */
const alEcole = () => aLaMaison(new Date())
/** En voyage, pour comparer un rendez-vous à un emploi du temps (lib/conflitsAgenda.ts). */
export const maisonLoin = () => { const loin = ailleurs(); return loin ? { lire: (d: Date) => aLaMaison(d, loin), ou: aVille(loin.maison) } : undefined }

/** Les emplois du temps qu'on a choisi de voir dans l'agenda (Elisa, 19 déc. : éteint au départ ; une maman regarde si
 *  elle est libre avant de prendre rendez-vous chez le dentiste pour son fils). Le choix reste sur ce téléphone. Un cours
 *  annulé n'y est pas : ce temps-là est libre. */
export function useHorairesAgenda() {
  const { state } = useHome()
  const fid = state.family.id
  const { donnees, vacancesDe } = useCours()
  const cle = cleHoraires(fid, state.me.id)
  const [choix, setChoix] = useState<{ cle: string; ids: string[] } | null>(null)
  const choisis = useMemo(() => {
    if (choix?.cle === cle) return choix.ids
    try {
      const v: unknown = JSON.parse(localStorage.getItem(cle) ?? '[]')
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
    } catch { return [] }
  }, [cle, choix])
  const membres = useMemo(() => (donnees ? membresCours(state.members, state.me).filter((m) => aDesCours(donnees, m.id)) : []), [donnees, state.members, state.me])
  const actifs = membres.filter((m) => choisis.includes(m.id))
  const choisir = (ids: string[]) => {
    select()
    setChoix({ cle, ids })
    try { localStorage.setItem(cle, JSON.stringify(ids)) } catch { /* pour cette visite */ }
  }
  const basculer = (id: string) => choisir(choisis.includes(id) ? choisis.filter(x => x !== id) : [...choisis, id])
  const tous = actifs.length === membres.length
  const basculerTous = () => choisir(tous ? [] : membres.map(m => m.id))
  const du = (jour: Date): HoraireAgenda[] =>
    !donnees ? [] : actifs
      .flatMap((m) => (vacancesDu(jour, vacancesDe(m)) ? [] : creneauxDuJour(donnees, m.id, jour).filter((c) => !c.annule).map((c) => ({ m, c }))))
      .sort((a, b) => a.c.debut.localeCompare(b.c.debut))
  return { membres, actifs, basculer, tous, basculerTous, du }
}
export type HorairesAgenda = ReturnType<typeof useHorairesAgenda>

/** Au-dessus des jours (Semaine, Mois) : « Afficher les emplois du temps », et sa feuille où l'on coche le mien, celui de
 *  Lucas, d'Emma… Rien tant que personne n'a d'emploi du temps. */
export function FiltreHoraires({ h, className = '' }: { h: HorairesAgenda; className?: string }) {
  const { state } = useHome()
  const [ouvert, setOuvert] = useState(false)
  // les lignes touchées depuis l'ouverture : leur coche bondit (pas celles déjà cochées, à l'ouverture)
  const [touches, setTouches] = useState<string[]>([])
  if (!h.membres.length) return null
  const actif = h.actifs.length > 0
  const noms = h.actifs.map((m) => (m.id === state.me.id ? 'le mien' : m.display_name))
  return (
    <div className={`flex ${className}`}>
      <button type="button" onClick={() => (tap(), setTouches([]), setOuvert(true))} aria-haspopup="dialog"
        className={`presse flex min-h-11 max-w-full items-center gap-1.5 rounded-full text-note font-semibold ${actif ? 'bg-teinte-doux py-1 pl-1 pr-3 text-teinte-fonce' : 'bg-carte px-3 text-brume shadow-carte'}`}>
        {actif
          ? <span className="flex shrink-0 -space-x-2" aria-hidden="true">{h.actifs.slice(0, 5).map((m) => <span key={m.id} className="rounded-full ring-2 ring-teinte-doux"><Avatar m={m} size={24} /></span>)}</span>
          : <CalendarClock size={15} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />}
        <span className="min-w-0 truncate">{noms.length > 1 ? `${noms.length} emplois du temps` : actif ? `Horaires : ${noms[0]}` : 'Afficher les emplois du temps'}</span>
      </button>
      {ouvert && (
        <Sheet title="Quels horaires afficher ?" onClose={() => setOuvert(false)}
          footer={<Btn onClick={() => setOuvert(false)}>Fermer</Btn>}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-note text-brume">Combine les horaires dans ton calendrier.</p>
            {h.membres.length > 1 && <button type="button" className="presse min-h-11 shrink-0 text-sous font-semibold text-teinte-fonce" onClick={h.basculerTous}>{h.tous ? 'Tout masquer' : 'Tout afficher'}</button>}
          </div>
          <div className="groupe shadow-carte" role="group" aria-label="Les emplois du temps à afficher">
            {h.membres.map((m, i) => {
              const on = h.actifs.includes(m)
              const touche = touches.includes(m.id)
              return (
                <button key={m.id} type="button" role="checkbox" aria-checked={on} onClick={() => { setTouches((t) => (t.includes(m.id) ? t : [...t, m.id])); h.basculer(m.id) }} className={`presse-ligne flex min-h-[58px] w-full items-center gap-3 px-3.5 text-left ${i < h.membres.length - 1 ? 'border-b border-trait' : ''}`}>
                  {/* cochée, la tête fait un petit salut ; la coche se remplit d'un bond */}
                  <span key={touche ? `a-${on}` : 'a-repos'} className={`shrink-0 ${touche && on ? 'saut' : ''}`}><Avatar m={m} size={36} /></span>
                  <span className="min-w-0 flex-1 truncate text-corps font-semibold">{m.id === state.me.id ? 'Le mien' : m.display_name}</span>
                  <span key={touche ? `c-${on}` : 'c-repos'} aria-hidden="true" className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full transition-[background-color,box-shadow] duration-200 ${on ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_2px_#CFCBDA]'} ${touche ? (on ? 'coche-saut' : 'coche-retire') : ''}`}>
                    {on && <Check size={15} strokeWidth={3.2} />}
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-note text-brume"><Lock size={14} className="mt-0.5 shrink-0" />Ces choix ne changent que ton calendrier.</p>
        </Sheet>
      )}
    </div>
  )
}

/** Un créneau d'emploi du temps dans une journée de l'agenda : la tête de la personne, le créneau et ses heures, plus
 *  discret qu'un rendez-vous. Le toucher ouvre son emploi du temps. */
export function LigneHoraire({ h, moi, onVoir, className = '' }: { h: HoraireAgenda; moi: string; onVoir?: () => void; className?: string }) {
  const qui = h.m.id === moi ? 'Moi' : h.m.display_name
  // en voyage : ces heures-là sont celles de la maison
  const double = deuxHeures(h.c), loin = useAilleurs()
  const ou = double ? ` ${double.ecole} · ${double.autre}` : loin && !h.c.instants ? ` ${aVille(loin.maison)}` : ''
  return (
    <button type="button" onClick={() => (tap(), onVoir?.())} className={`presse-ligne presse-gauche flex min-h-[52px] w-full items-center gap-2.5 py-2 pr-2 text-left ${className}`}
      aria-label={`${h.c.titre}, ${qui === 'Moi' ? 'mon emploi du temps' : `emploi du temps ${elideDe(qui)}`}, de ${heureDite(h.c.debut)} à ${heureDite(h.c.fin)}${ou}`}>
      <span className="shrink-0 opacity-90"><Avatar m={h.m} size={30} /></span>
      <span className="min-w-0 flex-1">
        <span className="block wrap-break-word text-sous text-encre/85">{h.c.titre}</span>
        <span className="block text-note text-brume">{heureDite(h.c.debut)} – {heureDite(h.c.fin)}{ou} · {qui}</span>
      </span>
    </button>
  )
}

export const aDesCours = (d: DonneesCours, id: string) => d.cours.some((c) => c.member_id === id) || d.seances.some((s) => s.member_id === id)

// ───────── Une matière : son emoji, sa couleur ─────────

function Pastille({ titre, genre, taille = 40, annule = false, blanche = false }: { titre: string; genre?: Genre; taille?: number; annule?: boolean; /** sur une carte déjà en couleur */ blanche?: boolean }) {
  const a = apparence(titre, genre)
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-[13px] ${annule ? 'grayscale' : ''}`} style={{ width: taille, height: taille, background: annule ? '#F0EFF3' : blanche ? 'rgba(255,255,255,0.8)' : COULEURS[a.couleur].fond, fontSize: Math.round(taille * 0.48) }}>
      {a.emoji}
    </span>
  )
}

/** « À glisser dans le sac » : une puce à cocher, pour ce jour. */
function PucePret({ libelle, pret, onChange }: { libelle: string; pret: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={pret}
      onClick={(e) => (e.stopPropagation(), select(), onChange(!pret))}
      // coché : le violet de l'appli (le vert jurait avec lui, Elisa, 19 déc.)
      className={`presse flex min-h-10 min-w-0 items-center gap-2 rounded-[14px] px-3 py-1.5 text-left text-note font-semibold transition-colors ${pret ? 'bg-carte/70 text-teinte-fonce shadow-[inset_0_0_0_1px_rgba(112,80,213,0.28)]' : 'bg-carte text-encre shadow-carte'}`}
    >
      <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full transition-colors ${pret ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_1.5px_#B9B4C8]'}`}>
        {pret && <Check size={12} strokeWidth={3.2} />}
      </span>
      <span className="min-w-0 wrap-break-word">{libelle}</span>
    </button>
  )
}

function usePrets(donnees: DonneesCours | null, setDonnees: (d: DonneesCours) => void) {
  const { state, api, toast } = useHome()
  const estPret = (memberId: string, jour: string, libelle: string) => !!donnees?.prets.some((p) => p.member_id === memberId && p.jour === jour && p.libelle === libelle)
  const cocher = (memberId: string, jour: string, libelle: string, oui: boolean) => {
    if (!donnees) return
    const prets = donnees.prets.filter((p) => !(p.member_id === memberId && p.jour === jour && p.libelle === libelle))
    if (oui) prets.push({ member_id: memberId, jour, libelle, par: state.me.id })
    setDonnees({ ...donnees, prets })
    api.cocherPret(state.family.id, memberId, jour, libelle, oui).then(signalerCours, () => (toast('Pas de réseau : réessaie dans un instant.', 'err'), signalerCours()))
  }
  return { estPret, cocher }
}

const nomJour = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'long' })
/** « lundi 4 janvier » (pour « Seulement le lundi 4 janvier »). */
const jourEnToutes = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const quandJour = (d: Date) => {
  const auj = alEcole()
  if (isoJour(d) === isoJour(auj)) return 'Aujourd’hui'
  if (isoJour(d) === isoJour(plusJours(auj, 1))) return 'Demain'
  const t = nomJour(d)
  return t.charAt(0).toUpperCase() + t.slice(1)
}

// ───────── « À venir » : la journée de classe de chaque enfant ─────────

type Prochain = NonNullable<ReturnType<typeof prochainJourDecole>>

export function CartesCoursAVenir({ onVoir }: { onVoir: (memberId: string) => void }) {
  const { state } = useHome()
  const { donnees, setDonnees, vacancesDe } = useCours()
  const { estPret, cocher } = usePrets(donnees, setDonnees)
  const [ouvert, setOuvert] = useState<string | null>(null)
  if (!donnees) return null
  const maintenant = alEcole()
  const cartes = elevesDe(state.members, state.me)
    .filter((m) => aDesCours(donnees, m.id))
    .map((m) => ({ m, j: prochainJourDecole(donnees, m.id, maintenant, vacancesDe(m)) }))
    // seulement les jours de classe tout proches (pas pendant les vacances)
    .filter((x): x is { m: Member; j: Prochain } => !!x.j && x.j.jour.getTime() - maintenant.getTime() < 3.5 * 86400000)
  if (!cartes.length) return null
  return (
    <section aria-label="L’école" className="mb-6">
      <h2 className="entete">{cartes.some((c) => estEnfant(c.m)) ? 'L’école' : 'Les cours'}</h2>
      <div className="mx-4 flex flex-col gap-2.5">
        {cartes.map(({ m, j }) => {
          const r = resume(j.creneaux)
          const iso = isoJour(j.jour)
          const faits = r.preparatifs.filter((p) => estPret(m.id, iso, p)).length
          const toutPret = r.preparatifs.length > 0 && faits === r.preparatifs.length
          const deplie = ouvert === m.id
          const auj = iso === isoJour(maintenant)
          return (
            <div key={m.id} className={`groupe agenda-entre shadow-carte transition-shadow ${deplie ? 'ring-1 ring-teinte/30' : ''}`}>
              <button type="button" onClick={() => (tap(), setOuvert(deplie ? null : m.id))} aria-expanded={deplie} className="presse-ligne flex w-full items-start gap-3 p-3.5 text-left">
                {/* la date sur un fond ambre, comme les cours de la maquette d'Elisa (14 déc.) ; aujourd'hui, en violet plein */}
                <span className={`flex h-[48px] w-[44px] shrink-0 flex-col items-center justify-center rounded-[13px] leading-none ${auj ? 'bg-teinte text-white' : 'bg-[#FCF1D9] text-[#7A5410]'}`}>
                  <span className="text-[11px] font-bold uppercase tracking-[0.03em]">{j.jour.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span>
                  <span className="mt-0.5 font-rond text-[19px] font-semibold">{j.jour.getDate()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block wrap-break-word text-corps font-semibold leading-snug">{m.id === state.me.id ? 'Toi' : m.display_name} · {estEnfant(m) ? 'École' : 'Cours'}</span>
                  {/* aujourd'hui : en noir, comme les événements (la date violette le dit déjà ; Elisa, 19 déc. : « trop de
                      couleur ») */}
                  <span className={`mt-0.5 block text-note ${auj ? 'font-semibold text-encre' : 'text-brume'}`}>
                    {[quandJour(j.jour), r.debut && r.fin ? `${heureDite(r.debut)} – ${heureDite(r.fin)}` : '', r.cantine ? 'Cantine' : ''].filter(Boolean).join(' · ')}
                  </span>
                  {/* les cours phares, l'annulé, le cartable : des mots, plus des pastilles (Elisa, 11 déc.). La couleur reste à
                      l'emoji du cours ; seul un cours annulé reste en pêche, c'est ce qu'il faut voir (19 déc.) */}
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    {r.phares.map((c) => {
                      const a = apparence(c.titre)
                      return (
                        <span key={c.cle} className="inline-flex items-center gap-1 text-note font-semibold text-encre/80">
                          <span aria-hidden="true">{a.emoji}</span> {c.titre}
                        </span>
                      )
                    })}
                    {r.annules.length > 0 && (
                      <span className="inline-flex items-center text-note font-semibold text-peche-fonce">
                        {r.annules.length === 1 ? `${r.annules[0].titre} : ${(r.annules[0].motif ?? 'annulé').toLowerCase()}` : `${r.annules.length} cours annulés`}
                      </span>
                    )}
                    {r.preparatifs.length > 0 && (
                      <span className="text-note font-semibold text-brume">
                        {toutPret ? '✓ Tout est prêt' : `🎒 ${faits}/${r.preparatifs.length} à préparer`}
                      </span>
                    )}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-2">
                  <Avatar m={m} size={32} />
                  <ChevronRight size={17} strokeWidth={2.4} className={`text-pale transition-transform duration-200 ${deplie ? 'rotate-90' : ''}`} aria-hidden="true" />
                </span>
              </button>
              <Volet ouvert={deplie} guider="cadre">
                <div className="border-t border-trait px-3.5 pb-3.5 pt-3">
                  {r.preparatifs.length > 0 && (
                    <div className="mb-3 rounded-2xl bg-fond p-2.5">
                      <p className="entete px-1! pb-1.5!">À glisser dans le sac</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {r.preparatifs.map((p) => <PucePret key={p} libelle={p} pret={estPret(m.id, iso, p)} onChange={(v) => (cocher(m.id, iso, p, v), v && r.preparatifs.every((x) => x === p || estPret(m.id, iso, x)) && success())} />)}
                      </div>
                    </div>
                  )}
                  <ul className="flex flex-col gap-1.5">
                    {j.creneaux.map((c) => (
                      <li key={c.cle} className={`flex items-center gap-2.5 text-sous ${c.annule ? 'text-pale' : ''}`}>
                        <span className="w-[44px] shrink-0 text-right text-note tabular-nums text-brume">{heureDite(c.debut)}</span>
                        <Pastille titre={c.titre} taille={26} annule={c.annule} />
                        <span className={`min-w-0 flex-1 wrap-break-word ${c.annule ? 'line-through' : ''}`}>{c.titre}<HeureAilleurs cours={[c]} /></span>
                        {c.annule && <span className="shrink-0 text-note font-semibold text-peche-fonce">{c.motif ?? 'Annulé'}</span>}
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => (tap(), onVoir(m.id))} className="presse mt-3 flex min-h-9 items-center gap-1 text-sous font-semibold text-teinte-fonce">
                    Voir toute la semaine {elideDe(m.display_name)} <ChevronRight size={16} strokeWidth={2.6} aria-hidden="true" />
                  </button>
                </div>
              </Volet>
            </div>
          )
        })}
      </div>
    </section>
  )
}

// ───────── La vue « Emplois du temps » ─────────

const cleEnfant = (fid: string) => `nidoo.cours.enfant.${fid}`

type PropsVue = {
  enfant0?: string | null
  onAjouter: (memberId: string | null, mode?: Mode) => void
  onEnfant?: (memberId: string) => void
  onRaccourci?: (visible: boolean) => void
}

/** La vue, et la feuille « Ajouter un enfant » du ⊕, posée à part : quand le petit arrive, l'écran change sous elle, et
 *  elle finit de se refermer au lieu de disparaître d'un coup. */
export function VueCours(props: PropsVue) {
  const [petit, setPetit] = useState(false)
  return (
    <>
      <CorpsCours {...props} onPetit={() => setPetit(true)} />
      {petit && <PetitSheet depart={nouvelEleve()} onClose={() => setPetit(false)} />}
    </>
  )
}

function CorpsCours({ enfant0, onAjouter, onEnfant, onRaccourci, onPetit }: PropsVue & { onPetit: () => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const { donnees, setDonnees, erreur, recharger, vacancesDe } = useCours()
  const { estPret, cocher } = usePrets(donnees, setDonnees)
  const enfants = membresCours(state.members, state.me)
  const [choisi, setChoisi] = useState<string | null>(() => {
    try {
      return enfant0 ?? localStorage.getItem(cleEnfant(fid))
    } catch {
      return enfant0 ?? null
    }
  })
  // tant que personne n'a d'emploi du temps et qu'on n'a choisi personne : « À chacun son rythme »
  const [touche, setTouche] = useState(() => !!choisi)
  useEffect(() => { if (enfant0) (setChoisi(enfant0), setTouche(true)) }, [enfant0])
  // un enfant qu'on vient d'ajouter avec le ⊕ : c'est le sien qu'on remplit
  const connus = useRef(new Set(state.members.map((m) => m.id)))
  useEffect(() => {
    const nouveau = state.members.find((m) => !connus.current.has(m.id) && !m.user_id)
    for (const m of state.members) connus.current.add(m.id)
    if (nouveau) (setChoisi(nouveau.id), setTouche(true), setArrive(nouveau.id))
  }, [state.members])
  // sa tête arrive dans la rangée (la rangée change de place quand l'écran change : l'arrivée est gardée ici)
  const [arrive, setArrive] = useState<string | null>(null)
  useEffect(() => {
    if (!arrive) return
    const t = window.setTimeout(() => setArrive(null), 4500)
    return () => window.clearTimeout(t)
  }, [arrive])
  const enfant = enfants.find((m) => m.id === choisi) ?? enfants[0]
  const vacances = vacancesDe(enfant)
  // le + d'Organiser ajoute pour l'enfant affiché
  const idEnfant = enfant?.id
  useEffect(() => { if (idEnfant) onEnfant?.(idEnfant) }, [idEnfant, onEnfant])
  // La saisie est déjà dans la carte de départ et un élève avec son compte gère lui-même ses cours.
  const rempli = !!enfant && !!donnees && aDesCours(donnees, enfant.id)
  const raccourci = rempli && peutModifierCours(enfant, state.me)
  useEffect(() => {
    onRaccourci?.(raccourci)
    return () => onRaccourci?.(false)
  }, [raccourci, onRaccourci])
  const [vue, setVue] = useState<'jour' | 'semaine'>('jour')
  // `semaine` : le lundi de la semaine affichée ; `jour` : 1 lundi … 7 dimanche. Là où l'école va du dimanche au jeudi (ou quand la
  // semaine s'ouvre le dimanche), le dimanche passe devant : il est la veille de ce lundi (l'audit du 28 déc.)
  const [pays] = useState(paysMaison)
  const [semaine, setSemaine] = useState(() => lundi(alEcole()))
  const [jour, setJour] = useState(() => { const j = jourSemaine(alEcole()), ecole = joursEcole(pays); return ecole.includes(j) ? j : ecole[ecole.length - 1] })
  const [fiche, setFiche] = useState<{ c: Creneau; date: Date } | null>(null)
  const [relit, setRelit] = useState(false)
  const [vacancesOuvertes, setVacancesOuvertes] = useState(false)
  // compléter, partager, la source, la zone, A ou B : derrière un bouton, elles poussent la journée vers le bas quand on les ouvre
  // (28 déc., avec un œil de designer : deux lignes de puces passaient avant le premier cours)
  const [reglages, setReglages] = useState(false)
  const [partageOuvert, setPartageOuvert] = useState(false)
  // d'où arrive la journée affichée : de droite (le jour d'après), de gauche (celui d'avant) ; rien au premier affichage
  const [sens, setSens] = useState<'g' | 'd' | null>(null)
  const geste = useRef<{ x: number; y: number } | null>(null)
  // « En ce moment » suit l'heure
  const [maintenant, setMaintenant] = useState(alEcole)
  useEffect(() => {
    const t = window.setInterval(() => setMaintenant(alEcole()), 30000)
    return () => window.clearInterval(t)
  }, [])

  // un créneau ajouté, ou passé à un autre jour : on se retrouve sur son jour (26 déc. : ajouté le dimanche, on restait
  // devant un lundi vide)
  const idAffiche = enfant?.id
  useEffect(() => {
    const venir = (ev: Event) => {
      const pose = (ev as CustomEvent<{ membre: string; jour: number } | undefined>).detail
      if (pose && pose.membre === idAffiche) setJour(pose.jour)
    }
    window.addEventListener(EVT, venir)
    return () => window.removeEventListener(EVT, venir)
  }, [idAffiche])

  const ordre = useMemo(() => joursAffiches(donnees && idAffiche ? joursOccupes(donnees, idAffiche) : [], pays), [donnees, idAffiche, pays])
  const avantLundi = useCallback((j: number) => ordre.indexOf(j) >= 0 && ordre.indexOf(j) < ordre.indexOf(1), [ordre])
  /** Le lundi de la semaine où ce jour se montre. */
  const lundiVu = useCallback((d: Date) => plusJours(lundi(d), avantLundi(jourSemaine(d)) ? 7 : 0), [avantLundi])

  // le premier jour qui a cours, si aujourd'hui n'en a pas (le week-end : le premier jour de la semaine d'après)
  const premierAffichage = useRef(true)
  useEffect(() => {
    if (!donnees || !enfant || !premierAffichage.current) return
    premierAffichage.current = false
    const auj = alEcole(), cette = lundiVu(auj), j = prochainJourDecole(donnees, enfant.id, auj, vacances)
    setSemaine(cette)
    if (j && lundiVu(j.jour).getTime() === cette.getTime()) setJour(jourSemaine(j.jour))
    else if (!joursEcole(pays).includes(jourSemaine(auj))) {
      if (!avantLundi(jourSemaine(auj))) setSemaine(plusJours(cette, 7))
      setJour(ordre[0])
    }
  }, [donnees, enfant, vacances, lundiVu, avantLundi, ordre, pays])

  const choisirEnfant = (id: string) => {
    select()
    setTouche(true)
    setChoisi(id)
    try {
      localStorage.setItem(cleEnfant(fid), id)
    } catch {
      /* rien */
    }
  }

  const rangee = <RangeeMembres membres={enfants} choisi={enfant.id} moi={state.me.id} arrive={arrive} onChoisir={choisirEnfant} onAjouter={() => (tap(), onPetit())} />
  if (!donnees) {
    return (
      <div className="pb-4">
        {rangee}
        <p className="mx-5 py-8 text-center text-sous text-brume">{erreur ? 'Pas de réseau pour l’instant.' : 'Un instant…'}</p>
      </div>
    )
  }

  const e = enfant
  const personne = !enfants.some((m) => aDesCours(donnees, m.id))
  // le mien (il est à moi), celui d'un enfant sans téléphone (à la maison), ou celui qu'un élève me montre (lecture)
  const estMoi = e.id === state.me.id
  const modifiable = peutModifierCours(e, state.me)
  const partageTexte = partageDit(donnees.partage, (id) => state.members.find((m) => m.id === id)?.display_name)
  const prive = partageTexte === 'Privé'
  const etat = donnees.enfants.find((x) => x.member_id === e.id)
  // choisi dans le calendrier de ce téléphone : il se relit d'ici, ce n'est pas un vieux fichier
  const duTelephone = etat?.ical_fichier && agendaPossible() ? calendrierDe(fid, e.id) : null
  const lettre = semaineDe(semaine, etat?.semaine_a)
  const alterne = donnees.cours.some((c) => c.member_id === e.id && c.semaine !== 'toutes')
  const dates = ordre.map((j) => plusJours(semaine, avantLundi(j) ? j - 8 : j - 1))
  const rang = Math.max(0, ordre.includes(jour) ? ordre.indexOf(jour) : ordre.length - 1)
  const date = dates[rang]
  const cetteSemaine = lundiVu(alEcole()).getTime() === semaine.getTime()
  const ecole = ficheEnfant(donnees, e)
  const vac = vacancesDu(date, vacances) ?? vacancesDu(plusJours(semaine, 2), vacances)
  const vide = !rempli

  const inverser = async () => {
    select()
    const l = inverserSemaines(semaine, etat?.semaine_a)
    setDonnees({ ...donnees, enfants: [...donnees.enfants.filter((x) => x.member_id !== e.id), { member_id: e.id, semaine_a: l, ical_nom: etat?.ical_nom ?? null, ical_sync: etat?.ical_sync ?? null, ical_erreur: etat?.ical_erreur ?? null, ical_fichier: etat?.ical_fichier }] })
    try {
      await api.reglerSemaineA(fid, e.id, l)
      toast(`Cette semaine est une semaine ${lettre === 'A' ? 'B' : 'A'}`)
    } catch {
      toast('Pas de réseau : réessaie dans un instant.', 'err')
    }
    signalerCours()
  }
  const reglerPartage = async (p: { mode: ModePartage; avec: string[] }) => {
    setPartageOuvert(false)
    const avant = donnees.partage ?? null
    setDonnees({ ...donnees, partage: { member_id: state.me.id, ...p } })
    try {
      await api.reglerPartageCours(fid, p)
      success()
      const noms = p.avec.map((id) => state.members.find((m) => m.id === id)?.display_name).filter((x): x is string => !!x)
      toast(p.mode === 'famille' ? 'Toute la maison voit ton emploi du temps' : p.mode === 'selection' && noms.length ? `${listeDeNoms(noms)} ${noms.length > 1 ? 'voient' : 'voit'} ton emploi du temps` : 'Ton emploi du temps est privé')
    } catch {
      setDonnees({ ...donnees, partage: avant })
      toast('Pas de réseau : réessaie dans un instant.', 'err')
    }
    signalerCours()
  }
  // changer de jour : d'un toucher sur le ruban, ou en glissant la journée (au-delà du dernier jour, la semaine suivante)
  const voirJour = (i: number) => {
    if (i === rang) return
    select()
    setSens(i > rang ? 'g' : 'd')
    setJour(ordre[i])
  }
  const glisser = (pas: 1 | -1) => {
    select()
    setSens(pas > 0 ? 'g' : 'd')
    const i = rang + pas
    if (i < 0) {
      setSemaine((s) => plusJours(s, -7))
      setJour(ordre[ordre.length - 1])
    } else if (i >= ordre.length) {
      setSemaine((s) => plusJours(s, 7))
      setJour(ordre[0])
    } else setJour(ordre[i])
  }
  const changerSemaine = (pas: 1 | -1 | 0) => {
    select()
    setSens(pas > 0 ? 'g' : pas < 0 ? 'd' : null)
    if (pas) return setSemaine((s) => plusJours(s, 7 * pas))
    // « Cette semaine » : la semaine, et aujourd'hui (le week-end, on reste sur le jour choisi)
    const auj = alEcole()
    setSemaine(lundiVu(auj))
    if (ordre.includes(jourSemaine(auj))) setJour(jourSemaine(auj))
  }
  const relire = async () => {
    if (relit) return
    tap()
    setRelit(true)
    try {
      await synchroniserPlanning(api, fid, e.id, !!etat?.ical_fichier)
      await recharger()
      toast(`${etat?.ical_nom ?? 'Calendrier de l’école'} est à jour`)
    } catch (err) {
      toast(texteErreurLien(err, false, etat?.ical_nom?.toLowerCase() !== 'pronote'), 'err')
      void recharger()
    } finally {
      setRelit(false)
    }
  }

  const creneauxDe = (d: Date) => (vacancesDu(d, vacances) ? [] : creneauxDuJour(donnees, e.id, d))
  const signes = dates.map((d) => (vacancesDu(d, vacances) ? null : signeDuJour(creneauxDe(d), journeesDuJour(donnees, e.id, d))))

  return (
    <div data-corps-cours="" className="pb-4">
      {/* toute la famille : moi d'abord, puis chacun, et ⊕ pour un enfant sans compte */}
      {rangee}
      {etat?.ical_nom && (!etat.ical_fichier || duTelephone) && (
        <div className="mx-4 mb-2 flex items-center justify-between gap-2">
          <span className="min-w-0 text-note text-brume" role="status">
            <span className="block truncate font-semibold">{etat.ical_nom}</span>
            {etat.ical_erreur ? 'Synchronisation impossible' : depuisQuand(etat.ical_sync)}
          </span>
          <button type="button" disabled={relit} aria-busy={relit} onClick={() => void relire()}
            className="presse flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-carte px-3 text-note font-semibold text-teinte-fonce shadow-carte">
            <RefreshCw size={15} className={relit ? 'animate-spin' : ''} />
            {relit ? 'En cours…' : 'Synchroniser'}
          </button>
        </div>
      )}

      {vide && !modifiable ? (
        // l'emploi du temps de quelqu'un qui a son compte : vide, ou pas montré (on ne dit pas lequel des deux)
        <CarteOrganiser key={e.id} entete={{
          scene: estEnfant(e) ? 'cours' : 'agenda',
          titre: `L’emploi du temps ${elideDe(e.display_name)}`,
          description: `${e.display_name} choisit avec qui partager son emploi du temps. Tu le verras ici dès que tu y auras accès.`,
        }}>
          <div className="mx-auto max-w-sm"><DemanderCours key={e.id} eleve={e} /></div>
        </CarteOrganiser>
      ) : vide ? (
        <CarteOrganiser key={personne && !touche ? 'tous' : e.id} entete={{
          // le cartable pour un enfant ; le calendrier pour un adulte, et pour toute la famille
          scene: estEnfant(e) && (touche || !personne) ? 'cours' : 'agenda',
          ...(personne && !touche
            ? { titre: 'À chacun son rythme', description: 'Ajoute ton emploi du temps ou celui d’un proche pour mieux vous organiser en famille.' }
            : estMoi
              ? { titre: 'Mon emploi du temps', description: 'Cours, travail, formation ou activités… Organise ta semaine à ton rythme.' }
              : { titre: `L’emploi du temps ${elideDe(e.display_name)}`, description: 'Retrouve ses horaires de la semaine pour faciliter l’organisation du quotidien.' }),
          compact: true,
        }}>
          {/* les quatre façons, tout de suite : pas de bouton qui ouvre un menu */}
          <OptionsAjout onChoisir={(k) => onAjouter(e.id, k)} pour={e} />
        </CarteOrganiser>
      ) : (
        <>
          {/* une seule ligne : ‹ Cette semaine › · les réglages, repliés · jour par jour ou toute la semaine */}
          <div data-glisse="nav" className="mx-4 mb-3 flex items-center gap-1">
            <button type="button" aria-label="Semaine précédente" onClick={() => changerSemaine(-1)} className="presse cible flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-carte text-encre shadow-carte"><ChevronLeft size={18} strokeWidth={2.6} /></button>
            <button
              type="button"
              onClick={() => changerSemaine(0)}
              aria-label={cetteSemaine ? 'Cette semaine' : `Semaine du ${dates[0].toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} : revenir à cette semaine`}
              className="presse min-h-9 min-w-0 flex-1 text-center text-sous font-semibold leading-tight text-balance"
            >
              {semaineDite(dates[0], dates.length, undefined, cetteSemaine)}
              {alterne && <span className="block text-mini font-semibold text-teinte-fonce">Semaine {lettre}</span>}
            </button>
            <button type="button" aria-label="Semaine suivante" onClick={() => changerSemaine(1)} className="presse cible flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-carte text-encre shadow-carte"><ChevronRight size={18} strokeWidth={2.6} /></button>
            <button type="button" aria-label="Réglages de cet emploi du temps" aria-expanded={reglages} aria-controls="reglages-cours" onClick={() => (tap(), setReglages(!reglages))} className={`presse cible ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${reglages ? 'bg-teinte-doux text-teinte-fonce' : 'bg-carte text-encre shadow-carte'}`}><SlidersHorizontal size={17} strokeWidth={2.4} /></button>
            <BasculeVue vue={vue} onChange={setVue} />
          </div>
          {estMoi && (
            <button type="button" aria-haspopup="dialog" onClick={() => (tap(), setPartageOuvert(true))}
              className="presse mx-4 mb-3 flex min-h-11 w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-teinte-doux px-3 text-sous font-semibold text-teinte-fonce">
              <Users size={17} className="shrink-0" />
              <span className="text-left">{prive ? 'Partager mon emploi du temps' : 'Gérer le partage'}</span>
              <span className="ml-auto min-w-0 truncate text-note text-brume">{partageTexte}</span>
              <ChevronRight className="shrink-0" size={16} />
            </button>
          )}
          <Volet id="reglages-cours" ouvert={reglages} deborde={12}>
            <div className="groupe mx-4 mb-3 shadow-carte">
              {[
                // compléter, en haut avec les réglages de cet emploi du temps (Elisa, 19 déc. : « en bas ça fait bizarre ») ; le + d'Organiser fait la même chose
                modifiable && <Reglage key="plus" Icone={Plus} nom={estMoi ? 'Compléter mon emploi du temps' : 'Compléter l’emploi du temps'} onClick={() => (tap(), onAjouter(e.id))} />,
                !estMoi && !modifiable && <Reglage key="qui" Icone={Users} nom={`Partagé par ${e.display_name}`} />,
                // un fichier importé ne se relit pas : toucher mène à l'import d'un plus récent (pour qui peut modifier) ; un lien, lui, se relit
                etat?.ical_nom && etat.ical_fichier && !duTelephone && <Reglage key="source" Icone={FileUp} nom={etat.ical_nom} valeur={`Fichier du ${etat.ical_sync ? new Date(etat.ical_sync).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '…'}`} onClick={modifiable ? () => (tap(), onAjouter(e.id, 'lien')) : undefined} />,
                // son calendrier à lui : un frère, une sœur peuvent être dans une autre école, un autre pays
                estEnfant(e) && (ecole || modifiable) && <Reglage key="vacances" Icone={TreePalm} nom="Vacances scolaires" valeur={ecole ? direEcole(ecole) : 'À choisir'} onClick={modifiable ? () => (tap(), setVacancesOuvertes(true)) : undefined} />,
                alterne && modifiable && <Reglage key="ab" Icone={ArrowLeftRight} nom={`Semaine ${lettre}`} valeur="Inverser" onClick={() => void inverser()} />,
              ].filter(Boolean)}
            </div>
          </Volet>
          {/* ce qui demande qu'on s'en occupe reste visible */}
          {(!ecole && estEnfant(e) && modifiable) && (
            <div data-glisse="reglages" className="mx-4 mb-3 flex flex-wrap items-center gap-1.5">
              {!ecole && estEnfant(e) && modifiable && (
                // tant qu'on ne sait pas où est son école, on le demande : sans ça, pas de vacances dans l'emploi du temps
                <button type="button" onClick={() => (tap(), setVacancesOuvertes(true))} className="presse flex min-h-9 items-center gap-1 rounded-full bg-peche-doux px-3 text-note font-semibold text-peche-fonce">
                  <span aria-hidden="true">🏖️</span> Ajouter ses vacances scolaires
                </button>
              )}

            </div>
          )}

          {vac && (
            <div data-glisse="vacances" className="mx-4 mb-3 flex items-center gap-3 rounded-groupe bg-creme px-3.5 py-3">
              <Art name="picto-vacances" size={40} />
              <p className="min-w-0 flex-1 text-sous">
                <span className="block font-semibold">{vac.nom}</span>
                <span className="text-brume">Reprise le {new Date(vac.fin + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
              </p>
            </div>
          )}

          {vue === 'jour' ? (
            <>
              {/* un seul signe par jour, sous la date : l'école fermée, un examen, une sortie, un cours annulé. Un jour sans école est
                  seulement cerclé : on voit dès lundi que mercredi est libre */}
              <div data-glisse="jours" role="tablist" aria-label="Jours de la semaine" className="mx-4 mb-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))` }}>
                {dates.map((d, i) => {
                  const actif = i === rang, auj = isoJour(d) === isoJour(maintenant), libre = creneauxDe(d).length === 0, signe = signes[i]
                  return (
                    <button
                      key={ordre[i]}
                      type="button"
                      role="tab"
                      aria-selected={actif}
                      aria-label={[`${JOURS[ordre[i] - 1]} ${d.getDate()}`, auj ? 'aujourd’hui' : '', signe ? signe.dit : libre ? 'pas d’école' : ''].filter(Boolean).join(', ')}
                      onClick={(e) => passerContenu(e.currentTarget.parentElement, () => voirJour(i))}
                      className={`presse flex min-h-[54px] min-w-0 flex-col items-center justify-center rounded-[16px] py-1.5 leading-none transition-colors ${actif ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.5px_var(--color-teinte)]' : libre ? 'text-pale shadow-[inset_0_0_0_1px_rgba(60,56,82,0.14)]' : 'bg-carte text-encre shadow-carte'}`}
                    >
                      <span className={`max-w-full truncate font-semibold uppercase ${dates.length > 5 ? 'text-[11px]' : 'text-mini'} ${actif ? '' : auj ? 'text-teinte-fonce' : libre ? '' : 'text-brume'}`}>{auj ? 'Auj.' : JOURS_COURTS[ordre[i] - 1]}</span>
                      <span className="mt-1 font-rond text-[17px] font-semibold tabular-nums">{d.getDate()}</span>
                      {/* la même place sur tous les jours : les dates restent alignées */}
                      {signes.some(Boolean) && <span aria-hidden="true" className="mt-[3px] flex h-[13px] items-center text-[11px] leading-none">{signe ? signe.emoji ?? <X size={13} strokeWidth={3} className="text-peche-fonce" /> : null}</span>}
                    </button>
                  )
                })}
              </div>
              {/* la journée glisse d'un jour à l'autre sous le doigt (comme le mois de l'agenda) */}
              <div
                key={isoJour(date)}
                data-glisse="journee"
                className={sens === 'g' ? 'anim-glisse-g' : sens === 'd' ? 'anim-glisse-d' : ''}
                onTouchStart={(ev) => {
                  const t = ev.touches[0]
                  // pas depuis le bord de l'écran : c'est le geste « retour » de l'iPhone
                  geste.current = t.clientX < 24 ? null : { x: t.clientX, y: t.clientY }
                }}
                onTouchEnd={(ev) => {
                  const g = geste.current
                  geste.current = null
                  if (!g) return
                  const dx = ev.changedTouches[0].clientX - g.x
                  const dy = ev.changedTouches[0].clientY - g.y
                  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) glisser(dx < 0 ? 1 : -1)
                }}
              >
                <ListeDuJour
                  creneaux={creneauxDe(date)}
                  journees={journeesDuJour(donnees, e.id, date)}
                  date={date}
                  maintenant={maintenant}
                  cascade={!sens}
                  vacances={vacancesDu(date, vacances)}
                  prenom={e.display_name}
                  enfant={estEnfant(e)}
                  estPret={(l) => estPret(e.id, isoJour(date), l)}
                  cocher={(l, v) => cocher(e.id, isoJour(date), l, v)}
                  ouvrir={(c) => (tap(), setFiche({ c, date }))}
                />
              </div>
            </>
          ) : (
            <LaSemaine dates={dates} creneauxDe={creneauxDe} journeesDe={(d) => journeesDuJour(donnees, e.id, d)} enVacances={(d) => !!vacancesDu(d, vacances)} ouvrir={(i) => (select(), setSens(null), setJour(ordre[i]), setVue('jour'))} />
          )}

        </>
      )}
      {vacancesOuvertes && <VacancesEcole enfant={e} donnees={donnees} eleves={enfantsDe(state.members)} onClose={() => setVacancesOuvertes(false)} onGarde={(l) => { setDonnees({ ...donnees, calendriers: [...(donnees.calendriers ?? []).filter((c) => !l.some((x) => x.member_id === c.member_id)), ...l] }); signalerCours() }} />}
      {partageOuvert && <PartageSheet partage={donnees.partage ?? null} onGarder={(p) => void reglerPartage(p)} onClose={() => setPartageOuvert(false)} />}
      {fiche && <CoursFiche creneau={fiche.c} date={fiche.date} enfant={e} modifiable={modifiable} estMoi={estMoi} source={etat?.ical_nom ?? 'Calendrier de l’école'} fichier={!!etat?.ical_fichier && !duTelephone} onClose={() => setFiche(null)} estPret={(l) => estPret(e.id, isoJour(fiche.date), l)} cocher={(l, v) => cocher(e.id, isoJour(fiche.date), l, v)} />}
    </div>
  )
}

/** Les avatars d'« Emplois du temps » : un cercle et un prénom (« Moi » pour soi), le choisi cerclé de violet ; ⊕ au bout
 *  ajoute un enfant sans compte. La rangée glisse quand la famille est grande. */
function RangeeMembres({ membres, choisi, moi, arrive: arrivant = null, onChoisir, onAjouter }: { membres: Member[]; choisi: string; moi: string; arrive?: string | null; onChoisir: (id: string) => void; onAjouter: () => void }) {
  const rangee = useRef<HTMLDivElement>(null)
  // un enfant tout juste ajouté arrive dans la rangée (Elisa, 20 déc. : « micro interaction à l'ajout d'un enfant ») :
  // sa tête pousse avec un rebond, un cercle violet s'élargit autour, quelques étincelles ; les autres ne bougent pas
  const [arrive, setArrive] = useState<string | null>(null)
  useEffect(() => {
    const nouveau = arrivant ? membres.find((m) => m.id === arrivant) : undefined
    if (!nouveau) return
    // la feuille « Ajouter un enfant » redescend d'abord : l'arrivée se joue quand on peut la voir (3 s au plus)
    const minuteurs: number[] = []
    const debut = Date.now()
    const jouer = () => {
      if (document.querySelector('[role="dialog"]') && Date.now() - debut < 3000) return void minuteurs.push(window.setTimeout(jouer, 120))
      setArrive(nouveau.id)
      const el = rangee.current?.querySelector<HTMLElement>(`[data-membre="${nouveau.id}"]`)
      minuteurs.push(window.setTimeout(() => petille(el), 260))
      minuteurs.push(window.setTimeout(() => setArrive((x) => (x === nouveau.id ? null : x)), 1600))
    }
    jouer()
    return () => minuteurs.forEach((t) => window.clearTimeout(t))
    // (une fois par arrivée)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrivant])
  return (
    <Rangee boite={rangee} ecart={4} choisi={choisi} role="group" aria-label="De qui voir l’emploi du temps" className="mb-3 px-3 pb-1 pt-0.5">
      {membres.map((m) => {
        const on = m.id === choisi
        return (
          <button key={m.id} type="button" onClick={() => !on && onChoisir(m.id)} aria-pressed={on} aria-label={m.id === moi ? 'Mon emploi du temps' : `L’emploi du temps ${elideDe(m.display_name)}`}
            className={`presse flex shrink-0 flex-col items-center gap-1 rounded-[16px] pb-0.5 pt-1 ${m.id === moi ? 'w-[66px]' : placePrenom(m.display_name, 'w-[66px]', 'w-max min-w-[66px] max-w-[96px]')}`}>
            <span data-membre={m.id} className={`relative grid h-[54px] w-[54px] place-items-center rounded-full transition-shadow duration-200 ${on ? 'shadow-[0_0_0_2.5px_var(--color-teinte)]' : ''} ${arrive === m.id ? 'membre-arrive' : ''}`}>
              <Avatar m={m} size={48} />
            </span>
            <span aria-hidden="true" className={`line-clamp-2 w-full text-center text-note leading-tight wrap-break-word ${on ? 'font-bold text-teinte-fonce' : 'font-medium text-brume'} ${arrive === m.id ? 'anim-pop' : ''}`}>{m.id === moi ? 'Moi' : m.display_name}</span>
          </button>
        )
      })}
      <button type="button" onClick={onAjouter} aria-label="Ajouter un enfant sans compte" className="presse flex w-[66px] shrink-0 flex-col items-center gap-1 rounded-[16px] pb-0.5 pt-1">
        <span className="grid h-[54px] w-[54px] place-items-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><Plus size={22} strokeWidth={2.6} aria-hidden="true" /></span>
        </span>
        <span className="w-full truncate text-center text-note font-semibold leading-tight text-teinte-fonce" aria-hidden="true">Ajouter</span>
      </button>
      <span className="w-1 shrink-0" aria-hidden="true" />
    </Rangee>
  )
}

function depuisQuand(iso: string | null): string {
  if (!iso) return 'jamais lu'
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'Mis à jour à l’instant'
  if (min < 60) return `Mis à jour il y a ${min} min`
  const h = Math.floor(min / 60)
  return h < 24 ? `Mis à jour il y a ${h} h` : `Mis à jour le ${new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`
}

/** Une ligne des réglages repliés : ce que c'est, où on en est. */
function Reglage({ Icone, nom, valeur, tourne = false, onClick }: { Icone: LucideIcon; nom: string; valeur?: string; tourne?: boolean; onClick?: () => void }) {
  const dedans = (
    <>
      <Icone size={17} strokeWidth={2.4} className={`shrink-0 text-teinte-fonce ${tourne ? 'animate-spin' : ''}`} aria-hidden="true" />
      <span className="min-w-0 flex-1 wrap-break-word text-sous font-semibold">{nom}</span>
      {valeur && <span className="max-w-[55%] shrink-0 text-right text-note text-brume">{valeur}</span>}
    </>
  )
  const forme = 'flex min-h-12 w-full items-center gap-3 border-b border-trait px-3.5 py-2 text-left last:border-b-0'
  return onClick ? <button type="button" onClick={onClick} className={`presse-ligne ${forme}`}>{dedans}</button> : <div className={forme}>{dedans}</div>
}

/** Ce qui prend la journée : ce que c'est, dans la langue de l'appli, puis le nom que l'école lui donne. */
function BandeauJournee({ l, className = '' }: { l: Seance[]; className?: string }) {
  if (!l.length) return null
  return (
    <ul className={`flex flex-col gap-2 ${className}`}>
      {l.map((s) => {
        const genre = s.genre && s.genre !== 'cours' ? s.genre : 'evenement', g = GENRES[genre], c = COULEURS[apparence(s.titre, genre).couleur]
        // (le nom de l'école le dit déjà : « Vacances » sur « Vacances de Noël » se répétait)
        const dit = s.annule ? s.motif ?? 'Annulé' : s.titre.toLowerCase().startsWith(g.nom.toLowerCase()) ? null : g.nom
        return (
          <li key={s.id} className="flex items-center gap-3 rounded-groupe px-3 py-2.5" style={s.annule ? { background: '#F7F6FA' } : { background: c.fond, boxShadow: `inset 0 0 0 1px ${c.trait}` }}>
            <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-white/80 text-[18px] ${s.annule ? 'grayscale' : ''}`}>{g.emoji}</span>
            <span className="min-w-0 flex-1">
              {dit && <span className={`block text-note font-bold leading-snug ${s.annule ? 'text-peche-fonce' : ''}`} style={s.annule ? undefined : { color: c.texte }}>{dit}</span>}
              <span className={`block wrap-break-word text-corps font-semibold leading-snug ${s.annule ? 'text-pale line-through' : ''}`}>{s.titre}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function ListeDuJour({ creneaux, journees, date, maintenant, cascade, vacances, prenom, enfant, estPret, cocher, ouvrir }: { creneaux: Creneau[]; journees: Seance[]; date: Date; maintenant: Date; cascade: boolean; vacances: Vacances | null; prenom: string; enfant: boolean; estPret: (l: string) => boolean; cocher: (l: string, v: boolean) => void; ouvrir: (c: Creneau) => void }) {
  if (vacances) return <MochiVide pose="fait" texte={vacances.genre === 'ferme' ? 'Pas d’école ce jour-là.' : 'Pas d’école : c’est les vacances.'} />
  // le bandeau dit déjà que l'école est fermée : Mochi s'en réjouit sans le répéter
  if (!creneaux.length) return <><BandeauJournee l={journees} className="mx-4 mb-3" />{fermee(journees) ? <MochiVide pose="fait" petit /> : <MochiVide pose="repos" texte={<>Pas de cours {nomJour(date)} pour {prenom}.</>} />}</>
  const h = ailleursCeJour(journees) ? null : bornes(creneaux), sac = resume(creneaux).preparatifs
  return (
    <>
    {/* de quand à quand, d'un coup d'œil ; puis ce qu'il faut dans le sac, une fois pour toute la journée */}
    {h && (
      <p className="mx-5 mb-2.5 flex flex-wrap items-baseline gap-x-2.5 leading-tight">
        <span className="font-rond text-titre2 tabular-nums">{h.heures}</span>
        {h.avant && <span className="text-note font-semibold text-peche-fonce">au lieu de {h.avant}</span>}
      </p>
    )}
    {sac.length > 0 && (
      <div className="mx-4 mb-3 flex items-start gap-2.5">
        <span className="flex h-10 w-7 shrink-0 items-center justify-center text-teinte-fonce"><Backpack size={19} strokeWidth={2.3} aria-hidden="true" /><span className="sr-only">{enfant ? 'À glisser dans le sac' : 'À ne pas oublier'}</span></span>
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          {sac.map((p) => <PucePret key={p} libelle={p} pret={estPret(p)} onChange={(v) => cocher(p, v)} />)}
        </div>
      </div>
    )}
    <BandeauJournee l={journees} className="mx-4 mb-2" />
    <ol data-liste-cours="" className="mx-4 flex flex-col gap-2" aria-label={`Les cours ${elideDe(prenom)}, ${nomJour(date)}`}>
      {creneaux.map((c, i) => {
        const coul = COULEURS[apparence(c.titre, c.genre).couleur], actuel = c.instants ? !c.annule && Date.parse(c.instants.debut) <= Date.now() && Date.now() < Date.parse(c.instants.fin) : enCeMoment(c, date, maintenant)
        // la couleur de fond est pour ce qui sort de l'ordinaire ; une matière la garde dans sa pastille
        const fond = c.annule ? '#F7F6FA' : c.genre ? coul.fond : '#FFFFFF'
        const trait = actuel ? `2px ${coul.plein}` : `1px ${c.genre && !c.annule ? coul.trait : 'var(--color-trait)'}`
        const dit = c.annule ? c.motif ?? 'Annulé' : c.genre ? GENRES[c.genre as keyof typeof GENRES].nom : null
        return (
          // les cartes arrivent l'une après l'autre au premier affichage ; d'un jour à l'autre, c'est la journée qui glisse
          <li key={c.cle} data-glisse={c.cle} data-retire={c.cours ? `cours:${c.cours.id}` : undefined} className={`flex gap-2.5 ${cascade ? 'agenda-entre' : ''}`} style={cascade ? { animationDelay: `${Math.min(i * 35, 245)}ms` } : undefined}>
            {/* (« 10:15 AM » est plus long que « 10h15 ») */}
            <span className={`flex shrink-0 flex-col justify-center whitespace-nowrap text-right leading-tight ${/\s/.test(heureDite(c.debut)) ? 'w-[62px]' : 'w-[46px]'} ${c.annule ? 'text-pale' : ''}`}>
              <span className="block text-note font-semibold tabular-nums">{heureDite(c.debut)}</span>
              <span className="block text-mini tabular-nums text-brume">{heureDite(c.fin)}</span>
            </span>
            <button
              type="button"
              aria-current={actuel ? 'time' : undefined}
              onClick={() => ouvrir(c)}
              className="presse flex min-h-[58px] min-w-0 flex-1 items-center gap-3 rounded-groupe px-2.5 py-2 text-left"
              style={{ background: fond, boxShadow: `inset 0 0 0 ${trait}` }}
            >
              <Pastille titre={c.titre} genre={c.genre} taille={38} annule={c.annule} blanche={!!c.genre && !c.annule} />
              <span className="min-w-0 flex-1">
                {dit && <span className={`block text-note font-bold leading-snug ${c.annule ? 'text-peche-fonce' : ''}`} style={c.annule ? undefined : { color: coul.texte }}>{dit}</span>}
                <span className={`block wrap-break-word text-corps font-semibold leading-snug ${c.annule ? 'text-pale line-through' : ''}`}>{c.titre}</span>
                <HeureAilleurs cours={[c]} />
                {(actuel || (c.salle && !c.annule) || (c.cours && c.cours.semaine !== 'toutes')) && (
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-note text-brume">
                    {actuel && (
                      <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold" style={{ color: coul.texte, background: c.genre ? 'rgba(255,255,255,0.8)' : coul.fond }}>
                        <span aria-hidden="true" className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full rounded-full opacity-60 motion-safe:animate-ping" style={{ background: coul.plein }} />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full" style={{ background: coul.plein }} />
                        </span>
                        En ce moment
                      </span>
                    )}
                    {c.salle && !c.annule && <span>{c.salle}</span>}
                    {c.cours && c.cours.semaine !== 'toutes' && <span className="font-semibold text-encre">Sem. {c.cours.semaine}</span>}
                  </span>
                )}
              </span>
              {/* la carte s'ouvre : sa fiche (modifier, retirer, ce qu'il faut dans le sac) */}
              <ChevronRight size={17} strokeWidth={2.4} className="shrink-0 text-pale" aria-hidden="true" />
            </button>
          </li>
        )
      })}
    </ol>
    </>
  )
}

/** Jour par jour ou toute la semaine, en deux icônes (la place d'une ligne entière gagnée en haut de la vue) ; la pastille
 *  blanche glisse comme celle des Segments. */
function BasculeVue({ vue, onChange }: { vue: 'jour' | 'semaine'; onChange: (v: 'jour' | 'semaine') => void }) {
  const choix = [
    { k: 'jour' as const, label: 'Jour par jour', Icone: List },
    { k: 'semaine' as const, label: 'Toute la semaine', Icone: Rows3 },
  ]
  return (
    <div role="tablist" aria-label="Affichage des cours" className="ios-segments relative isolate flex h-9 shrink-0 rounded-full p-[3px]">
      <span
        aria-hidden="true"
        className="absolute bottom-[3px] left-[3px] top-[3px] w-[32px] rounded-full bg-white shadow-[0_2px_6px_rgba(29,26,43,0.08)] transition-transform duration-300"
        style={{ transform: vue === 'semaine' ? 'translateX(100%)' : 'none', transitionTimingFunction: 'var(--ressort)' }}
      />
      {choix.map(({ k, label, Icone }) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={vue === k}
          aria-label={label}
          title={label}
          tabIndex={vue === k ? 0 : -1}
          onClick={(e) => {
            if (vue === k) return
            select()
            passerContenu(e.currentTarget.closest('[role="tablist"]')?.parentElement, () => onChange(k))
          }}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
            e.preventDefault()
            const autre = vue === 'jour' ? 'semaine' : 'jour'
            onChange(autre)
            e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[autre === 'jour' ? 0 : 1]?.focus()
          }}
          className={`cible relative z-10 flex w-[32px] items-center justify-center rounded-full transition-colors ${vue === k ? 'text-teinte-fonce' : 'text-encre/55'}`}
        >
          <Icone size={17} strokeWidth={2.4} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

/** « Qui voit mon emploi du temps ? » : rien que moi, les personnes que je choisis (celles qui ont NIDOO), ou toute la
 *  maison. Ceux qui le voient cochent le sac ; personne d'autre ne le modifie ; le lien Pronote n'est montré à personne. */
function PartageSheet({ partage, onGarder, onClose }: { partage: PartageCours | null; onGarder: (p: { mode: ModePartage; avec: string[] }) => void; onClose: () => void }) {
  const { state } = useHome()
  // seulement ceux qui ont un téléphone : un enfant sans compte n'ouvre jamais l'appli
  const proches = state.members.filter((m) => m.id !== state.me.id && m.user_id)
  const [mode, setMode] = useState<ModePartage>(partage?.mode ?? 'prive')
  const [avec, setAvec] = useState<string[]>(() => (partage?.avec ?? []).filter((id) => proches.some((m) => m.id === id)))
  const choix: { k: ModePartage; titre: string; texte: string; Icone: typeof Lock }[] = [
    { k: 'prive', titre: 'Moi uniquement', texte: 'Ton emploi du temps reste privé', Icone: Lock },
    { k: 'selection', titre: 'Certaines personnes', texte: 'Choisis les proches qui pourront le consulter', Icone: Users },
    { k: 'famille', titre: 'Toute la maison', texte: 'Les membres actuels et futurs de la maison', Icone: House },
  ]
  const personne = mode === 'selection' && avec.length === 0
  return (
    <Sheet
      title="Qui peut le voir ?"
      onClose={onClose}
      footer={<Btn onClick={() => onGarder({ mode, avec: mode === 'selection' ? avec : [] })} disabled={personne}>{personne ? 'Choisis au moins une personne' : 'Enregistrer'}</Btn>}
    >
      <p className="mb-3 text-sous text-brume text-pretty">Tes proches pourront afficher tes horaires dans leur calendrier. Tu gardes la main sur les modifications.</p>
      <div role="radiogroup" aria-label="Qui le voit" className="flex flex-col gap-2">
        {choix.map(({ k, titre, texte, Icone }) => {
          const actif = mode === k
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={actif}
              onClick={() => (select(), setMode(k))}
              className={`presse flex min-h-[60px] w-full items-center gap-3 rounded-groupe px-4 py-3 text-left transition-colors ${actif ? 'bg-teinte-doux shadow-[inset_0_0_0_1.5px_#6840CC]' : 'bg-carte shadow-carte'}`}
            >
              <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${actif ? 'bg-carte text-teinte-fonce' : 'bg-fond text-brume'}`}><Icone size={17} strokeWidth={2.4} /></span>
              <span className="min-w-0 flex-1">
                <span className={`block text-corps font-semibold ${actif ? 'text-teinte-fonce' : 'text-encre'}`}>{titre}</span>
                <span className="mt-0.5 block text-note leading-snug text-brume">{texte}</span>
              </span>
              <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${actif ? 'anim-pop bg-teinte text-white' : 'shadow-[inset_0_0_0_1.5px_#B9B4C8]'}`}>
                {actif && <Check size={14} strokeWidth={3.2} />}
              </span>
            </button>
          )
        })}
      </div>
      {mode === 'selection' && (
        <div className="anim-pop mt-4">
          <p className="entete px-0!">Avec qui ?</p>
          {proches.length ? (
            <div className="groupe shadow-carte">
              {proches.map((m, i) => {
                const oui = avec.includes(m.id)
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="checkbox"
                    aria-checked={oui}
                    onClick={() => (select(), setAvec(oui ? avec.filter((x) => x !== m.id) : [...avec, m.id]))}
                    className={`presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3 py-2 text-left ${i < proches.length - 1 ? 'border-b border-trait' : ''}`}
                  >
                    <Avatar m={m} size={32} />
                    <span className="min-w-0 flex-1 wrap-break-word text-corps font-semibold">{m.display_name}</span>
                    <span aria-hidden="true" className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full ${oui ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_1.5px_#B9B4C8]'}`}>{oui && <Check size={14} strokeWidth={3} />}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="rounded-2xl bg-fond px-3.5 py-3 text-sous text-brume">Invite un proche dans ta maison pour partager ton emploi du temps.</p>
          )}
        </div>
      )}
      <p className="mt-4 text-note text-pale">Le lien du calendrier reste privé.</p>
    </Sheet>
  )
}

/** Toute la semaine, un jour par ligne : de quand à quand, ce qu'il y a, et ce qui sort de l'ordinaire en toutes lettres (28 déc., avec un
 *  œil de designer : cinq colonnes de 60 px coupaient les matières et cachaient l'heure de fin). */
export function HeureAilleurs({ cours }: { cours: Creneau[] }) {
  const double = cours.length === 1 ? deuxHeures(cours[0]) : autreHoraire(cours)
  if (!double) return null
  return <span className="block text-note font-medium tabular-nums text-teinte-fonce">{double.ecole} · {double.autre}</span>
}

function LaSemaine({ dates, creneauxDe, journeesDe, enVacances, ouvrir }: { dates: Date[]; creneauxDe: (d: Date) => Creneau[]; journeesDe: (d: Date) => Seance[]; enVacances: (d: Date) => boolean; ouvrir: (i: number) => void }) {
  const auj = isoJour(alEcole())
  return (
    <div className="groupe mx-4 shadow-carte">
      {dates.map((d, i) => {
        const l = creneauxDe(d), j = enVacances(d) ? [] : journeesDe(d), h = ailleursCeJour(j) ? null : bornes(l), ceJour = isoJour(d) === auj
        const grand = j.find((s) => !s.annule && s.genre && s.genre !== 'cours'), genre = grand?.genre as keyof typeof GENRES | undefined
        const titres = [...new Map([...j.filter((s) => s !== grand || !s.titre.toLowerCase().startsWith(GENRES[genre!].nom.toLowerCase())), ...l].map((x) => [`${x.titre}${x.annule}`, x] as const)).values()]
        const examen = l.some((c) => !c.annule && c.genre === 'examen'), annule = l.some((c) => c.annule)
        return (
          <button key={jourSemaine(d)} type="button" onClick={() => ouvrir(i)} className={`presse-ligne flex min-h-[62px] w-full items-center gap-3 border-b border-trait px-3 py-2.5 text-left last:border-b-0 ${ceJour ? 'bg-teinte-doux/50' : ''}`}>
            <span className={`w-[50px] shrink-0 text-center leading-none ${ceJour ? 'text-teinte-fonce' : ''}`}>
              <span className={`block whitespace-nowrap text-[12px] font-semibold uppercase ${ceJour ? '' : 'text-brume'}`}>{ceJour ? 'Auj.' : JOURS_COURTS[jourSemaine(d) - 1]}</span>
              <span className="mt-1 block font-rond text-[17px] font-semibold tabular-nums">{d.getDate()}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {grand && genre ? <span className="text-corps font-semibold leading-snug" style={{ color: COULEURS[apparence('', genre).couleur].texte }}><span aria-hidden="true">{GENRES[genre].emoji} </span>{GENRES[genre].nom}</span>
                  : h ? <span className="text-corps font-semibold leading-snug tabular-nums">{h.heures}</span>
                  : <span className="text-sous text-brume">{enVacances(d) ? 'Vacances' : l.length ? 'Annulé' : 'Pas de cours'}</span>}
                {examen && <span className="rounded-full px-2 py-0.5 text-mini font-semibold" style={{ background: COULEURS.miel.fond, color: COULEURS.miel.texte, boxShadow: `inset 0 0 0 1px ${COULEURS.miel.trait}` }}><span aria-hidden="true">📝 </span>Examen</span>}
                {annule && h && <span className="rounded-full bg-peche-doux px-2 py-0.5 text-mini font-semibold text-peche-fonce">Annulé</span>}
              </span>
              {h && <HeureAilleurs cours={l} />}
              {titres.length > 0 && <span className="mt-0.5 line-clamp-2 text-note leading-snug text-brume">{titres.map((x, k) => <span key={k}><span className={x.annule ? 'line-through' : ''}>{x.titre}</span>{k < titres.length - 1 && '\u00a0· '}</span>)}</span>}
            </span>
            <ChevronRight size={17} strokeWidth={2.4} className="shrink-0 text-pale" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}

// ───────── La fiche d'un cours ─────────

function CoursFiche({ creneau, date, enfant, modifiable, estMoi, source, fichier, onClose, estPret, cocher }: { creneau: Creneau; date: Date; enfant: Member; modifiable: boolean; estMoi: boolean; source: string; fichier: boolean; onClose: () => void; estPret: (l: string) => boolean; cocher: (l: string, v: boolean) => void }) {
  const { state, api, toast } = useHome()
  const [edition, setEdition] = useState(false)
  const c = creneau
  const a = apparence(c.titre, c.genre)
  if (edition && c.cours && modifiable) {
    return <FormulaireCours titreFeuille={estEnfant(enfant) ? 'Modifier le cours' : 'Modifier le créneau'} enfant={enfant} depart={c.cours} ceJour={{ date, creneau: c }} onClose={onClose} onRetour={() => setEdition(false)} />
  }
  // un cours de la semaine : changé ou retiré pour ce jour-là seulement, ou pour toutes les semaines (Elisa, 19 déc.)
  const leJour = jourEnToutes(date)
  const jourIso = isoJour(date)
  const retablir = async () => {
    if (!c.cours) return
    tap()
    try {
      await api.retablirCoursCeJour(state.family.id, c.cours.id, jourIso)
      success()
      signalerCours(true)
      onClose()
    } catch {
      toast('Pas de réseau : réessaie dans un instant.', 'err')
    }
  }
  const retirer = async () => {
    if (!c.cours) return
    const lui = estMoi ? 'de ton emploi du temps' : `de l’emploi du temps ${elideDe(enfant.display_name)}`
    // déjà retiré ce jour-là : il ne reste qu'à le retirer de toutes les semaines
    const i = c.exception?.annule
      ? ((await confirmer({ title: `Retirer « ${c.titre} » ?`, message: `Le cours du ${JOURS[c.cours.jour - 1].toLowerCase()} ${heureDite(c.cours.debut)} disparaît ${lui}, toutes les semaines.`, confirm: 'Retirer', destructive: true })) ? 1 : -1)
      : await choisir({ title: `Retirer « ${c.titre} »`, actions: [{ label: `Seulement le ${leJour}`, destructive: true }, { label: 'Toutes les semaines', destructive: true }] })
    if (i < 0) return
    if (i === 0) {
      choc()
      onClose()
      try {
        await api.changerCoursCeJour(state.family.id, { cours_id: c.cours.id, member_id: c.cours.member_id, jour: jourIso, annule: true, debut: null, fin: null, titre: null, salle: null, preparatifs: null })
        signalerCours(true)
      } catch {
        toast('Pas de réseau : réessaie dans un instant.', 'err')
      }
      return
    }
    // la fiche redescend, puis le cours se replie dans la journée (Elisa, 17 déc. : « c'est brutal »)
    const id = c.cours.id
    choc()
    onClose()
    try {
      await retirerConfirme(`cours:${id}`, () => api.retirerCours(state.family.id, [id]))
      signalerCours()
    } catch {
      toast('Pas de réseau : réessaie dans un instant.', 'err')
    }
  }
  const gestes: GesteRond[] = !modifiable || !c.cours ? [] : [
      c.exception?.annule
        ? { icone: RotateCcw, mot: `Remettre le ${leJour}`, dit: `Remettre ce ${estEnfant(enfant) ? 'cours' : 'créneau'} le ${leJour}`, genre: 'plein', onClick: () => void retablir() }
        : { icone: PenLine, mot: 'Modifier', dit: estEnfant(enfant) ? 'Modifier le cours' : 'Modifier le créneau', onClick: () => setEdition(true) },
      ...(c.exception && !c.exception.annule ? [{ icone: RotateCcw, mot: 'Comme les autres semaines', onClick: () => void retablir() }] : []),
      { icone: Trash2, mot: 'Retirer', dit: estEnfant(enfant) ? 'Retirer ce cours' : 'Retirer ce créneau', genre: 'retirer', onClick: () => void retirer() },
    ]
  // Modifier et Retirer, à droite de l'horaire (Elisa, 29 déc.) ; avec un troisième geste ou de longs mots, dessous
  const surLaLigne = gestes.length === 2 && !c.exception
  return (
    <Sheet title={c.titre} onClose={onClose}>
      <div className="avec-ronds">
        <div className="flex items-center gap-3">
          <Pastille titre={c.titre} genre={c.genre} taille={56} annule={c.annule} />
          <div className="min-w-0 flex-1">
            <p className="text-corps font-semibold" style={{ color: c.annule ? undefined : COULEURS[a.couleur].texte }}><span className="suite-de-mots"><span>{quandJour(date)}</span><span className="whitespace-nowrap">{heureDite(c.debut)} – {heureDite(c.fin)}</span></span></p>
            <HeureAilleurs cours={[c]} />
            <p className="text-sous text-brume">{[c.annule ? '' : dureeDite(c.debut, c.fin), c.salle, c.cours && c.cours.semaine !== 'toutes' ? `Semaine ${c.cours.semaine} seulement` : '', c.pronote ? (fichier ? 'Fichier importé' : `Lu dans ${source}`) : ''].filter(Boolean).join(' · ') || enfant.display_name}</p>
          </div>
        </div>
        {surLaLigne && <Ronds serre gestes={gestes} />}
      </div>
      {c.annule && (
        <p className="mt-4 rounded-2xl bg-peche-doux px-3.5 py-3 text-sous text-peche-fonce">
          <span className="font-semibold">{c.motif ?? 'Cours annulé'}</span> : ce cours n’a pas lieu {quandJour(date).toLowerCase() === 'aujourd’hui' ? 'aujourd’hui' : `ce ${nomJour(date)}`}.
        </p>
      )}
      {c.exception && !c.exception.annule && (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-teinte-doux px-3.5 py-3 text-sous text-teinte-fonce">
          <CalendarClock size={16} strokeWidth={2.4} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>Changé rien que pour le {leJour}. Les autres semaines, {heureDite(c.cours!.debut)} – {heureDite(c.cours!.fin)}{c.cours!.titre !== c.titre ? ` · ${c.cours!.titre}` : ''}.</span>
        </p>
      )}
      {c.preparatifs.length > 0 && !c.annule && (
        <div className="mt-4">
          <p className="entete px-0!">{estEnfant(enfant) ? 'À glisser dans le sac' : 'À ne pas oublier'}</p>
          <div className="flex flex-wrap gap-1.5">
            {c.preparatifs.map((p) => <PucePret key={p} libelle={p} pret={estPret(p)} onChange={(v) => cocher(p, v)} />)}
          </div>
        </div>
      )}
      {!modifiable ? (
        // l'emploi du temps d'un autre élève, qu'il nous montre : on coche le sac, on ne change rien
        <p className="mt-5 flex items-start gap-2 text-note text-brume">
          <Lock size={14} strokeWidth={2.6} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>C’est {enfant.display_name} qui tient son emploi du temps{c.preparatifs.length > 0 && !c.annule ? ' : tu peux cocher ce qu’il faut dans le sac.' : '.'}{c.pronote ? ` Ce cours vient de ${source}.` : ''}</span>
        </p>
      ) : c.cours ? (
        !surLaLigne && <Ronds className="mt-6" gestes={gestes} />
      ) : (
        <p className="mt-5 text-note text-brume">
          {fichier
            ? `Ce cours vient du fichier ${source} importé : il ne bouge plus. Importe un nouveau fichier quand l’école change l’emploi du temps.`
            : `Ce cours vient de ${source} : il se met à jour tout seul quand l’école le change.`}
        </p>
      )}
    </Sheet>
  )
}

// ───────── Ajouter : une photo, un calendrier, une semaine type, un créneau ─────────

export type Mode = 'menu' | 'photo' | 'document' | 'lien' | 'plateforme' | 'calendrier' | 'type' | 'cours'
type Facon = Exclude<Mode, 'menu'>

// « Relier un emploi du temps » (la maquette d'Elisa, 28 déc. : une école japonaise, sénégalaise ou américaine s'y retrouve autant qu'une
// française) : cinq façons de le faire venir, puis deux pour le remplir soi-même.
type Option = { k: Facon; icone: LucideIcon; titre: string; texte: string }
const RELIER: Option[] = [
  { k: 'lien', icone: Link2, titre: 'Coller un lien de calendrier', texte: 'iCal, ICS ou lien de ton établissement' },
  { k: 'plateforme', icone: School, titre: 'Trouver ma plateforme scolaire', texte: 'Selon ton pays et ton établissement' },
  { k: 'calendrier', icone: CalendarSync, titre: 'Depuis mon calendrier', texte: 'Apple, Google ou Outlook' },
  { k: 'document', icone: FileUp, titre: 'Importer un document', texte: 'PDF, capture d’écran ou fichier ICS' },
  { k: 'photo', icone: Camera, titre: 'Photographier l’emploi du temps', texte: 'Même sur une feuille de papier' },
]
const REMPLIR: Option[] = [
  { k: 'type', icone: CalendarDays, titre: 'Créer une semaine type', texte: 'Pour les horaires qui se répètent chaque semaine.' },
  { k: 'cours', icone: Pencil, titre: 'Ajouter un créneau', texte: 'Un cours, une activité ou un horaire de travail.' },
]
/** Un adulte n'a pas Pronote : le calendrier de son école, de sa formation ou de son travail (ADE, Hyperplanning…). Un tout-petit n'a ni
 *  l'un, ni l'autre (Elisa, 24 déc.) : sa crèche, sa nounou. */
const pourLui = (o: Option, m: Member): Option | null => (estEnfant(m) ? o
  : estBebe(m) ? (o.k === 'plateforme' ? null : o.k === 'lien' ? { ...o, texte: 'Celui de sa crèche ou de son école' } : o.k === 'cours' ? { ...o, texte: 'La crèche, la nounou ou une activité.' } : o)
  : o.k === 'lien' ? { ...o, texte: 'Celui de ton école, de ta formation ou de ton travail' } : o.k === 'plateforme' ? { ...o, titre: 'Trouver ma plateforme' } : o)
const estBebe = (m: Member) => !m.user_id && !estEnfant(m)

function Facons({ options, onChoisir }: { options: Option[]; onChoisir: (k: Facon) => void }) {
  return (
    <div className="groupe shadow-carte">
      {options.map((o, i) => (
        <button key={o.k} type="button" onClick={() => (tap(), onChoisir(o.k))} className={`presse-ligne flex min-h-[64px] w-full items-center gap-3 px-3.5 py-2.5 text-left ${i < options.length - 1 ? 'border-b border-trait' : ''}`}>
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-teinte-doux text-teinte-fonce"><o.icone size={20} strokeWidth={2.3} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-corps font-semibold leading-snug">{o.titre}</span>
            <span className="mt-0.5 block text-note leading-snug text-brume">{o.texte}</span>
          </span>
          <ChevronRight size={18} strokeWidth={2.4} className="shrink-0 text-pale" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
/** Toutes les façons d'avoir un emploi du temps : dans la feuille du +, et tout de suite sur l'écran vide. */
function OptionsAjout({ onChoisir, pour }: { onChoisir: (k: Facon) => void; pour: Member }) {
  const siennes = (l: Option[]) => l.map((o) => pourLui(o, pour)).filter((o): o is Option => !!o)
  return (
    <>
      <Facons options={siennes(RELIER)} onChoisir={onChoisir} />
      {estEnfant(pour) && <p className="mt-2.5 px-3 text-center text-note leading-snug text-brume text-balance">Ton établissement n’est pas dans la liste ? Tu peux quand même importer ton planning.</p>}
      <p className="entete mt-5 px-1! text-left">Ou remplis-le toi-même</p>
      <Facons options={siennes(REMPLIR)} onChoisir={onChoisir} />
    </>
  )
}

const cleDemande = (eleve: string) => `nidoo.cours.demande.${eleve}`

/** Quelqu'un qui a son compte tient son emploi du temps : on ne le remplit pas à sa place, on le lui demande (un mot,
 *  qu'il reçoit comme une attention). Une fois par jour, pour ne pas le harceler. */
export function DemanderCours({ eleve }: { eleve: Member }) {
  const { state, run } = useHome()
  const [fait, setFait] = useState(() => {
    try {
      return localStorage.getItem(cleDemande(eleve.id)) === isoJour(new Date())
    } catch {
      return false
    }
  })
  const [envoi, setEnvoi] = useState(false)
  const demander = async () => {
    if (fait || envoi) return
    tap()
    setEnvoi(true)
    // (sur la lettre du widget : 60 caractères, lib/petitMot.ts)
    const mot = 'Tu me montres ton emploi du temps dans Nidoo ? 🎒'
    const ok = await run((a) => a.sendThought(state.family.id, state.me.id, eleve.id, 'mot', mot), 'Demandé')
    setEnvoi(false)
    if (!ok) return
    success()
    setFait(true)
    try {
      localStorage.setItem(cleDemande(eleve.id), isoJour(new Date()))
    } catch {
      /* rien */
    }
  }
  return (
    <Btn kind={fait ? 'blanc' : 'plein'} disabled={envoi} aria-disabled={fait || undefined} onClick={() => void demander()}>
      {fait ? <Check size={18} strokeWidth={2.6} aria-hidden="true" /> : <Send size={18} strokeWidth={2.4} aria-hidden="true" />}
      <span aria-live="polite">{fait ? `Demandé à ${eleve.display_name}` : envoi ? 'Envoi…' : `Le demander à ${eleve.display_name}`}</span>
    </Btn>
  )
}

export function AjoutCoursSheet({ enfant0, mode0 = 'menu', onClose }: { enfant0?: string | null; mode0?: Mode; onClose: () => void }) {
  const { state } = useHome()
  // ceux que je peux remplir : le mien, et ceux de la famille qui n'ont pas de compte (qui a son compte remplit le sien)
  const enfants = membresCours(state.members, state.me).filter((m) => peutModifierCours(m, state.me))
  const demande = state.members.find((m) => m.id === enfant0)
  const [enfantId, setEnfantId] = useState(enfant0 ?? enfants[0]?.id ?? null)
  const enfant = enfants.find((m) => m.id === enfantId) ?? enfants[0]
  const [mode, setMode] = useState<Mode>(mode0)
  // la plateforme touchée dans le répertoire : ses étapes à elle, au-dessus du champ
  const [choisie, setChoisie] = useState<Plateforme | null>(null)
  const [pays, setPays] = useState(paysIci)
  if (demande && !peutModifierCours(demande, state.me)) {
    return (
      <Sheet title="Emploi du temps" onClose={onClose}>
        <p className="text-sous text-brume text-pretty">{demande.display_name} remplit son emploi du temps depuis son téléphone, et choisit qui le voit.</p>
        <div className="mt-4"><DemanderCours eleve={demande} /></div>
      </Sheet>
    )
  }
  const retour = () => (choisie ? (setChoisie(null), setMode('plateforme')) : setMode('menu'))
  if (mode === 'photo' || mode === 'document') return <AjoutPhoto key={mode} document={mode === 'document'} enfant={enfant} onClose={onClose} onRetour={retour} />
  if (mode === 'lien') return <AjoutLien key={choisie?.id ?? ''} plateforme={choisie} enfant={enfant} onClose={onClose} onRetour={retour} onCapture={() => setMode('document')} />
  if (mode === 'calendrier') return <AjoutCalendrier enfant={enfant} onClose={onClose} onRetour={retour} onLien={(p) => (setChoisie(p), setMode('lien'))} />
  if (mode === 'plateforme') return choisie
    ? <FichePlateforme plateforme={choisie} onClose={onClose} onRetour={() => setChoisie(null)} onChoisir={setMode} />
    : <ChoixPlateforme pays={pays} onPays={setPays} onClose={onClose} onRetour={() => setMode('menu')} onChoisir={(p) => (setChoisie(p), p.moyen === 'lien' && setMode('lien'))} onAutre={setMode} />
  if (mode === 'type') return estEnfant(enfant) ? <AjoutJourneeType enfant={enfant} onClose={onClose} onRetour={() => setMode('menu')} /> : <SemaineType membre={enfant} onClose={onClose} onRetour={() => setMode('menu')} />
  if (mode === 'cours') return <FormulaireCours titreFeuille="Ajouter un créneau" enfant={enfant} onClose={onClose} onRetour={() => setMode('menu')} />
  return (
    <Sheet title="Relier un emploi du temps" onClose={onClose}>
      <p className="-mt-1 mb-4 px-2 text-center text-sous leading-snug text-brume text-balance">{estEnfant(enfant) ? 'Retrouve les cours et les événements de ton établissement directement dans Nidoo.' : 'Retrouve les horaires de la semaine directement dans Nidoo.'}</p>
      {enfants.length > 1 && (
        <>
          <p className="mb-1.5 text-sous font-semibold">Pour qui ?</p>
          <Rangee ecart={8} choisi={enfant.id} className="-mx-5 mb-4 px-5 py-1">
            {enfants.map((m) => (
              <button key={m.id} type="button" onClick={() => (select(), setEnfantId(m.id))} aria-pressed={m.id === enfant.id} className={`presse flex min-h-11 shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-sous font-semibold ${m.id === enfant.id ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.5px_#7050D5]' : 'bg-fond text-encre'}`}>
                <Avatar m={m} size={32} /> {m.id === state.me.id ? 'Moi' : m.display_name}
              </button>
            ))}
          </Rangee>
        </>
      )}
      <OptionsAjout onChoisir={setMode} pour={enfant} />
    </Sheet>
  )
}

async function verifierHoraires(state: ReturnType<typeof useHome>['state'], membre: Member, nouveaux: CoursNouveau[], donnees: DonneesCours, ignorer: string[], date?: Date, remplacer = false) {
  const f = ficheEnfant(donnees, membre), vacances = !f ? [] : f.maj_at ? f.periodes : donnees.zone ? await vacancesDeLaZone(donnees.zone) : []
  const conflit = conflitsHoraires({ membre, moi: state.me.id, nouveaux, donnees, events: state.events, vacances, ignorer, date, maison: maisonLoin() })
  const retrait = remplacer && ignorer.length > 0
  if (!conflit && !retrait) return true
  const info = retrait ? (ignorer.length === 1 ? 'Un créneau existant sera remplacé.' : `${ignorer.length} créneaux existants seront remplacés.`) : ''
  warn()
  return confirmer({
    title: conflit?.titre ?? 'Remplacer les horaires qui se chevauchent ?',
    message: [...(conflit?.details ?? []), info].filter(Boolean).join('\n'),
    confirm: retrait ? 'Remplacer' : 'Enregistrer quand même',
    destructive: retrait,
  })
}

/** Ne retirer que les créneaux du membre concerné, après confirmation et ajout réussi. */
async function garder(api: ReturnType<typeof useHome>['api'], state: ReturnType<typeof useHome>['state'], membre: Member, nouveaux: CoursNouveau[], remplacer: boolean) {
  const fid = state.family.id
  const d = await api.cours(fid)
  const vieux = remplacer ? d.cours.filter(c => c.member_id === membre.id && nouveaux.some(n => chevauche(c, n))).map(c => c.id) : []
  if (!await verifierHoraires(state, membre, nouveaux, d, vieux, undefined, remplacer)) return false
  await api.ajouterCours(fid, nouveaux)
  if (vieux.length) await api.retirerCours(fid, vieux)
  signalerCours()
  return true
}

const ERREURS_PHOTO: Record<string, string> = {
  'pas-emploi': 'Aucun emploi du temps détecté. Reprends la photo de plus près, bien à plat et sans reflet.',
  photo: 'Impossible de lire cette image. Essaie une autre photo.',
  document: 'Impossible de lire ce fichier. Essaie une photo ou une capture d’écran.',
  gros: 'Ce PDF dépasse 7 Mo. Essaie une capture d’écran.',
  verrou: 'Ce PDF est fermé par un mot de passe. Fais une capture d’écran.',
  indisponible: 'Import de photos indisponible. Réessaie plus tard ou ajoute les cours manuellement.',
}

/** `document` : un PDF, une capture d'écran ou le fichier .ics de l'école ; sinon, l'appareil photo. */
function AjoutPhoto({ enfant, document: unDocument, onClose, onRetour }: { enfant: Member; document: boolean; onClose: () => void; onRetour: () => void }) {
  const { state, api, toast } = useHome()
  const champ = useRef<HTMLInputElement>(null), galerie = useRef<HTMLInputElement>(null)
  const [lit, setLit] = useState(false)
  useLecteurPret('mots')
  const [erreur, setErreur] = useState<string | null>(null)
  const [lus, setLus] = useState<(CoursLu & { garde: boolean })[] | null>(null)
  const [remplacer, setRemplacer] = useState(true)
  const [enCours, setEnCours] = useState(false)
  const lire = async (f: File | undefined) => {
    if (!f) return
    setErreur(null)
    // le fichier .ics de l'école : lu par le serveur, comme un lien
    if (/\.ics$/i.test(f.name) || f.type === 'text/calendar') {
      if (f.size > 3_000_000) return setErreur(texteErreurFichier(new Error('trop-gros')))
      setLit(true)
      try {
        const ics = await f.text()
        if (!ics.includes('BEGIN:VCALENDAR')) throw new Error('pas-calendrier')
        await api.synchroniserCours(state.family.id, enfant.id, { ics })
        garderCalendrier(state.family.id, enfant.id, null)
        success()
        signalerCours()
        toast(`${enfant.id === state.me.id ? 'Ton emploi du temps' : `L’emploi du temps ${elideDe(enfant.display_name)}`} est importé`)
        onClose()
      } catch (e) {
        setErreur(texteErreurFichier(e, !estEnfant(enfant) || !enFrance()))
      } finally {
        setLit(false)
      }
      return
    }
    setLit(true)
    try {
      const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
      if (pdf && f.size > 7_000_000) throw new Error('gros')
      const image = pdf ? `data:application/pdf;base64,${await enBase64(f)}` : await photoEnJpeg(f, 1600)
      const l = await api.lireEmploiDuTemps(image)
      success()
      setLus(l.map((x) => ({ ...x, garde: true })))
    } catch (e) {
      const k = e instanceof Error ? e.message : ''
      setErreur(ERREURS_PHOTO[k] ?? 'Pas de réseau : réessaie dans un instant.')
    } finally {
      setLit(false)
    }
  }
  const photographier = async () => {
    const r = await prendrePhoto({ titre: 'Photographier l’emploi du temps', consigne: 'Pose la feuille bien à plat, avec toute la semaine dans la photo.', galerie: true, document: true })
    if (r instanceof File) await lire(r)
    else if (r === 'galerie') ouvrirChoixPhoto(galerie.current)
    else if (r === 'natif') champ.current?.click()
  }
  const gardes = (lus ?? []).filter((x) => x.garde)
  const valider = async () => {
    setEnCours(true)
    try {
      if (!await garder(api, state, enfant, depuisLecture(gardes, enfant.id), remplacer)) return
      success()
      toast(`${gardes.length} ${estEnfant(enfant) ? 'cours rangés' : 'créneaux rangés'} pour ${enfant.id === state.me.id ? 'toi' : enfant.display_name}`)
      onClose()
    } catch {
      toast('Pas de réseau : réessaie dans un instant.', 'err')
    } finally {
      setEnCours(false)
    }
  }
  const dejaDesCours = useRef<boolean | null>(null)
  useEffect(() => {
    void api.cours(state.family.id).then((d) => {
      dejaDesCours.current = d.cours.some((c) => c.member_id === enfant.id)
      setRemplacer(dejaDesCours.current)
    }, () => undefined)
  }, [api, state.family.id, enfant.id])

  if (lus) {
    const parJour = septJours(premierJour()).map((n) => ({ nom: JOURS[n - 1], l: lus.map((x, k) => ({ x, k })).filter(({ x }) => x.jour === n) })).filter((j) => j.l.length)
    return (
      <Sheet title="Vérifie avant de garder" onClose={onClose} retour={() => setLus(null)} tall footer={
        <Btn onClick={() => void valider()} disabled={!gardes.length || enCours}>{enCours ? 'Un instant…' : `Garder ${gardes.length} cours`}</Btn>
      }>
        <p className="mb-3 text-sous text-brume">Voici ce qu’on a lu pour {enfant.display_name}. Décoche ce qui ne va pas : tu pourras tout modifier ensuite.</p>
        {parJour.map((j) => (
          <div key={j.nom} className="mb-3">
            <p className="entete px-0! pb-1!">{j.nom}</p>
            <div className="groupe shadow-carte">
              {j.l.map(({ x, k }, i) => (
                <button key={k} type="button" aria-pressed={x.garde} onClick={() => (select(), setLus(lus.map((y, n) => (n === k ? { ...y, garde: !y.garde } : y))))} className={`presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3 py-2 text-left ${i < j.l.length - 1 ? 'border-b border-trait' : ''} ${x.garde ? '' : 'opacity-50'}`}>
                  <span className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full ${x.garde ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_1.5px_#B9B4C8]'}`}>{x.garde && <Check size={14} strokeWidth={3} />}</span>
                  <Pastille titre={x.titre} taille={30} />
                  <span className="min-w-0 flex-1">
                    <span className={`block wrap-break-word text-sous font-semibold ${x.garde ? '' : 'line-through'}`}>{x.titre}</span>
                    <span className="block text-note text-brume">{[`${heureDite(x.debut)} – ${heureDite(x.fin)}`, x.salle, x.semaine !== 'toutes' ? `Semaine ${x.semaine}` : ''].filter(Boolean).join(' · ')}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
        {dejaDesCours.current && (
          <div className="mt-2 flex items-center gap-3 rounded-2xl bg-fond px-3.5 py-3">
            <span className="min-w-0 flex-1 text-sous">Remplacer les cours déjà saisis aux mêmes heures</span>
            <Switch on={remplacer} onChange={setRemplacer} label="Remplacer les cours déjà saisis aux mêmes heures" />
          </div>
        )}
      </Sheet>
    )
  }
  return (
    <Sheet title={unDocument ? 'Importer un document' : 'Photographier l’emploi du temps'} onClose={onClose} retour={onRetour}>
      <div className="flex flex-col items-center text-center">
        <Art name={unDocument ? 'picto-ecole' : 'picto-photo'} size={84} className={lit ? 'animate-pulse' : 'anim-pop'} />
        <p className="mt-3 max-w-[320px] text-sous text-brume text-pretty">
          {lit ? (enfant.id === state.me.id ? 'On lit ton emploi du temps…' : `On lit l’emploi du temps ${elideDe(enfant.display_name)}…`)
            : unDocument ? 'Le PDF de l’école, une capture d’écran de son site, ou un fichier de calendrier (.ics).'
            : 'Pose la feuille bien à plat, avec toute la semaine dans la photo.'}
        </p>
        {erreur && <p role="alert" className="mt-3 rounded-2xl bg-peche-doux px-3.5 py-2.5 text-sous text-peche-fonce">{erreur}</p>}
        <div className="mt-5 w-full">
          <Btn onClick={() => (tap(), unDocument ? champ.current?.click() : void photographier())} disabled={lit}>{unDocument ? <FileUp size={18} strokeWidth={2.4} /> : <Camera size={18} strokeWidth={2.4} />} {lit ? 'Lecture…' : unDocument ? (erreur ? 'Un autre fichier' : 'Choisir le document') : erreur ? 'Une autre photo' : 'Prendre la photo'}</Btn>
          {!unDocument && !lit && <button type="button" onClick={() => (tap(), ouvrirChoixPhoto(galerie.current))} className="presse mt-1.5 flex min-h-11 w-full items-center justify-center text-sous font-semibold text-teinte-fonce">Choisir une photo déjà prise</button>}
        </div>
        <p className="mt-3 text-note text-pale text-balance">Une photo ou un PDF reste sur ton téléphone : on n’y lit que les horaires.</p>
        <input ref={champ} type="file" accept={unDocument ? '.ics,text/calendar,application/pdf,image/*' : 'image/*'} {...(unDocument ? {} : { capture: 'environment' as const })} hidden onChange={(e) => (void lire(e.target.files?.[0]), (e.target.value = ''))} />
        <input ref={galerie} type="file" accept="image/*" hidden onChange={(e) => (void lire(e.target.files?.[0]), (e.target.value = ''))} />
      </div>
    </Sheet>
  )
}

/** Le message d'une erreur de sync-ical ; « ici » : dans la feuille « Relier Pronote », où le fichier .ics est juste dessous. */
function texteErreurLien(e: unknown, ici = false, sansPronote = false): string {
  const k = e instanceof Error ? e.message : ''
  const fichier = ici ? ' Sinon, importe le fichier .ics juste en dessous.' : ''
  // un adulte ou un tout-petit : on ne lui parle ni d'école ni de Pronote (Elisa, 24 déc.)
  const autres: Record<string, string> = {
    injoignable: `Ce site ne répond pas. Réessaie dans un instant.${fichier}`,
    perime: 'Ce lien ne marche plus. Copie le nouveau depuis ton espace habituel.',
    refuse: `Ce site refuse ce lien. Recopie-le en entier.${fichier}`,
    'pas-calendrier': 'Ce lien ne mène pas à un calendrier. Dans ton espace, copie celui de « Exporter » ou « Synchroniser mon calendrier ».',
    'autre-enfant': 'Ce lien est déjà relié à quelqu’un d’autre de la maison.',
  }
  if (sansPronote && autres[k]) return autres[k]
  return (
    {
    'patiente': 'Réessaie dans une minute.',
    'en-cours': 'Synchronisation déjà en cours.',
      vide: 'Aucun créneau à venir dans ce calendrier. Vérifie les dates choisies lors de l’export.',
      lien: 'Ce lien ne ressemble pas à un lien de calendrier. Copie le lien entier (il commence par https:// ou webcal://).',
      injoignable: `Le site de l’école ne répond pas. Réessaie dans un instant.${fichier}`,
      perime: 'Ce lien ne marche plus : l’école l’a sans doute changé. Copie le nouveau lien dans Pronote.',
      refuse: `Le site de l’école refuse ce lien. Recopie-le en entier depuis Pronote (le lien change quand le mot de passe change).${fichier}`,
      'pas-calendrier': 'Ce lien ne mène pas à un calendrier. Dans Pronote, copie l’adresse de « Export au format iCal ».',
      'trop-gros': 'Ce calendrier est trop gros pour être lu.',
      'pas-de-lien': 'Aucun lien n’est relié pour l’instant.',
      proprietaire: 'Cet emploi du temps est tenu par l’élève lui-même, depuis son téléphone.',
      'autre-enfant': 'Ce lien est déjà celui d’un autre enfant de la maison. Dans Pronote, choisis le bon enfant dans « Données à récupérer » : le lien et le QR code changent.',
    }[k] ?? 'Pas de réseau : réessaie dans un instant.'
  )
}

function texteErreurFichier(e: unknown, sansPronote = false): string {
  const k = e instanceof Error ? e.message : ''
  if (sansPronote && k === 'pas-calendrier') return 'Ce fichier n’est pas un calendrier. Choisis le fichier .ics téléchargé dans ton espace.'
  if (sansPronote && k === 'vide') return 'Ce fichier n’a aucun créneau à venir : télécharge-le à nouveau.'
  return (
    {
      'pas-calendrier': 'Ce fichier n’est pas un calendrier. Choisis le fichier .ics téléchargé dans Pronote ou ÉcoleDirecte.',
      'trop-gros': 'Ce fichier est trop gros pour être lu.',
      vide: 'Ce fichier n’a aucun cours à venir : télécharge-le à nouveau depuis Pronote ou ÉcoleDirecte.',
    }[k] ?? 'Pas de réseau : réessaie dans un instant.'
  )
}

/** Les espaces à citer, selon qui (Elisa, 20 déc.) : PRONOTE d'abord, pour les familles ; à la fac, ADE et
 *  Hyperplanning (qui devient PRONOTE Campus en 2026) ; en alternance, NetYParéo ; au travail, Outlook et Google Agenda. */
const ESPACES_ENFANT = 'PRONOTE, ÉcoleDirecte, ENT…'
const ESPACES_MONDE = 'WebUntis, ManageBac, Canvas, Google Agenda…'
const ESPACES_ADULTE = 'ADE, Hyperplanning, NetYParéo, Outlook, Google Agenda…'
const ESPACES_BEBE = 'celui de la crèche, Google Agenda, Outlook…'

function AjoutLien({ enfant, plateforme, onClose, onRetour, onCapture }: { enfant: Member; plateforme?: Plateforme | null; onClose: () => void; onRetour: () => void; onCapture: () => void }) {
  const { state, api, toast } = useHome()
  // l'élève relie le sien depuis son propre compte Pronote : pas d'enfant à choisir dans « Données à récupérer »
  const moi = enfant.id === state.me.id
  // études, formation, reconversion (Elisa, 17 déc.) : le lien vient de l'école ou du centre, pas de Pronote
  const adulte = !estEnfant(enfant)
  const pronote = plateforme?.id === 'pronote'
  const occupe = useRef(false)
  const sonEmploi = moi ? 'Ton emploi du temps' : `L’emploi du temps ${elideDe(enfant.display_name)}`
  const [url, setUrl] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [relie, setRelie] = useState<{ nom: string; fichier: boolean } | null | undefined>(undefined)
  const [scan, setScan] = useState(false)
  const champFichier = useRef<HTMLInputElement>(null)
  useEffect(() => {
    void api.cours(state.family.id).then((d) => {
      const e = d.enfants.find((x) => x.member_id === enfant.id)
      setRelie(e?.ical_nom ? { nom: e.ical_nom, fichier: !!e.ical_fichier } : null)
    }, () => undefined)
  }, [api, state.family.id, enfant.id])
  const lecture = useMemo(() => lireLienEcole(url), [url])
  const probleme = (code: Extract<LectureLien, { erreur: string }>['erreur']) => {
    if (code === 'plusieurs') return 'Plusieurs liens trouvés. Colle uniquement celui de l’emploi du temps.'
    if (code === 'appli') return 'Ce lien sert à te connecter. Copie plutôt le lien d’abonnement iCal.'
    if (code === 'page') return 'C’est une page à consulter. Cherche « S’abonner » ou « Exporter » et copie le lien iCal.'
    if (code === 'long') return 'Ce lien est trop long. Importe le fichier .ics.'
    return texteErreurLien(new Error('lien'), true, true)
  }
  const relier = async (lu = lecture) => {
    if (occupe.current) return
    if ('erreur' in lu) return setErreur(probleme(lu.erreur))
    occupe.current = true
    setErreur(null)
    setEnCours(true)
    try {
      const nom = lu.source ?? plateforme?.nom
      await api.synchroniserCours(state.family.id, enfant.id, { url: lu.lien, ...(nom ? { nom } : {}) })
      garderCalendrier(state.family.id, enfant.id, null)
      success()
      signalerCours()
      toast(`${sonEmploi} est relié`)
      onClose()
    } catch (e) {
      setErreur(texteErreurLien(e, true, (lu.source ?? plateforme?.nom)?.toLowerCase() !== 'pronote'))
    } finally {
      occupe.current = false
      setEnCours(false)
    }
  }
  const recevoir = (t: string) => {
    if (occupe.current) return
    const lu = lireLienEcole(t)
    if ('erreur' in lu) {
      warn()
      setUrl('')
      setErreur(probleme(lu.erreur))
      return
    }
    setErreur(null)
    setUrl(lu.lien)
    // Un lien opaque peut être un abonnement. Le laisser vérifier avant de l’envoyer.
    if (lu.direct && relie === null) void relier(lu)
  }
  // le secours : le fichier .ics téléchargé dans Pronote ou ÉcoleDirecte, lu par le serveur comme le lien
  const importer = async (f: File | undefined) => {
    if (!f) return
    setErreur(null)
    if (f.size > 3_000_000) return setErreur(texteErreurFichier(new Error('trop-gros')))
    setEnCours(true)
    try {
      const ics = await f.text()
      if (!ics.includes('BEGIN:VCALENDAR')) throw new Error('pas-calendrier')
      await api.synchroniserCours(state.family.id, enfant.id, { ics })
      garderCalendrier(state.family.id, enfant.id, null)
      success()
      signalerCours()
      toast(`${sonEmploi} est importé`)
      onClose()
    } catch (e) {
      setErreur(texteErreurFichier(e, !pronote))
    } finally {
      setEnCours(false)
    }
  }
  const qrLu = (texte: string) => {
    setScan(false)
    recevoir(texte)
  }
  const coller = async () => {
    try {
      const t = await navigator.clipboard.readText()
      if (t.trim()) recevoir(t)
    } catch {
      document.getElementById('cours-lien')?.focus()
    }
  }
  const oublier = async () => {
    if (!relie) return
    const titre = relie.fichier ? `Retirer le fichier ${relie.nom} ?` : `Délier ${relie.nom} ?`
    if (!(await confirmer({ title: titre, message: `Les cours lus dans ${relie.nom} disparaissent ${moi ? 'de ton emploi du temps' : `de l’emploi du temps ${elideDe(enfant.display_name)}`}. Les cours ajoutés à la main restent.`, confirm: relie.fichier ? 'Retirer' : 'Délier', destructive: true }))) return
    try {
      await api.synchroniserCours(state.family.id, enfant.id, { oublier: true })
      garderCalendrier(state.family.id, enfant.id, null)
      signalerCours()
      onClose()
    } catch (e) {
      setErreur(texteErreurLien(e, false, !pronote))
    }
  }
  if (scan) {
    return (
      <Sheet title="Scanner le QR code" onClose={onClose} retour={() => setScan(false)}>
        <ScanQr consigne={!pronote ? 'Vise le QR code d’abonnement au calendrier de ton établissement.' : moi ? 'Sur l’ordinateur, dans Pronote : Mes données › Compte › « Export au format iCal ». Vise le QR code dans le cadre.' : `Sur l’ordinateur, dans Pronote : Informations personnelles › Compte › « Export au format iCal », ${enfant.display_name} dans « Données à récupérer ». Vise le QR code dans le cadre.`} onLu={qrLu} />
      </Sheet>
    )
  }
  return (
    <Sheet title={plateforme ? plateforme.nom : 'Coller un lien de calendrier'} onClose={onClose} retour={onRetour}>
      <p className="-mt-1 mb-4 text-center text-sous text-brume">{moi ? 'Pour ton emploi du temps' : `Pour l’emploi du temps ${elideDe(enfant.display_name)}`}</p>
      {/* trois étapes, les mêmes pour tous (Elisa, 20 déc. : « je simplifierais ainsi ») ; les espaces cités suivent qui */}
      <ol className="mb-4 flex flex-col gap-2.5 text-sous">
        {(plateforme?.etapes ? [...(pronote && moi ? [
          'Sur PRONOTE, ouvre « Mes données › Compte ».',
          'Dans « Export au format iCal », coche « Votre emploi du temps ».',
        ] : plateforme.etapes), 'Copie le lien et colle-le ici.'] : [
          `Ouvre ton espace habituel (${estBebe(enfant) ? ESPACES_BEBE : adulte ? ESPACES_ADULTE : enFrance() ? ESPACES_ENFANT : ESPACES_MONDE}).`,
          'Recherche «\u00a0Exporter\u00a0» ou «\u00a0Synchroniser mon calendrier\u00a0».',
          'Copie le lien et colle-le ici.',
        ]).map((x, i) => (
          <li key={i} className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teinte-doux text-note font-semibold text-teinte-fonce">{i + 1}</span>
            <span className="min-w-0 flex-1">
              {x}
              {/* PRONOTE 2026 : l'export n'est plus dans l'emploi du temps (vu sur la démo d'Index Éducation) */}
              {i === 1 && !adulte && !plateforme && enFrance() && <span className="mt-0.5 block text-note text-brume">Sur PRONOTE : {moi ? 'Mes données' : 'Informations personnelles'} › Compte › « Export au format iCal »{moi ? '' : `, puis ${enfant.display_name}`}.</span>}
            </span>
          </li>
        ))}
      </ol>
      {(plateforme?.datesSeulement || ('source' in lecture && PLATEFORMES.some(p => p.datesSeulement && p.nom === lecture.source))) && <p className="mb-4 rounded-2xl bg-teinte-doux/60 px-3.5 py-2.5 text-sous leading-snug text-encre text-pretty">Ce lien donne surtout les devoirs, les examens et les événements. Pour les heures de cours, ajoute une photo ou un PDF.</p>}
      <p className="mb-1.5 text-note font-semibold text-brume">Lien du calendrier</p>
      <div className="flex items-center gap-2">
        <input enterKeyHint="done" id="cours-lien" className="champ min-w-0 flex-1" aria-label="Lien du calendrier" dir="ltr" inputMode="url" disabled={enCours} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="https://…" value={url}
          onChange={e => { setErreur(null); setUrl(e.target.value) }}
          onPaste={e => { const t = e.clipboardData.getData('text'); if (t) { e.preventDefault(); recevoir(t) } }} />
        <button type="button" disabled={enCours} aria-label="Coller le lien" onClick={() => void coller()} className="presse flex h-[48px] shrink-0 items-center gap-1.5 rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce"><ClipboardPaste size={16} strokeWidth={2.4} aria-hidden="true" /> Coller</button>
      </div>
      {url && 'lien' in lecture && !erreur && <p className="mt-2 text-note text-teinte-fonce" role="status">
        <bdi translate="no">{lecture.source ?? new URL(lecture.lien).hostname}</bdi>
        {!enCours && <> · <span>{relie ? 'Ce lien remplacera le calendrier actuel.' : 'Touche « Relier » pour vérifier ce lien.'}</span></>}
      </p>}
      {erreur && <p role="alert" className="mt-3 rounded-2xl bg-peche-doux px-3.5 py-2.5 text-sous text-peche-fonce">{erreur}</p>}
      <div className="groupe mt-3 shadow-carte">
        {/* si le site refuse les serveurs : le fichier .ics, téléchargé au même endroit */}
        <button type="button" onClick={() => (tap(), champFichier.current?.click())} disabled={enCours} className="presse-ligne flex min-h-[56px] w-full items-center gap-3 border-b border-trait px-3.5 py-2 text-left disabled:opacity-50">
          <FileUp size={18} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-sous font-semibold text-teinte-fonce">Importer un fichier .ics</span>
            <span className="block text-note text-brume">Il ne se met pas à jour tout seul.</span>
          </span>
        </button>
        <button type="button" onClick={() => (tap(), setErreur(null), setScan(true))} disabled={enCours} className="presse-ligne flex min-h-[56px] w-full items-center gap-3 px-3.5 py-2 text-left disabled:opacity-50">
          <ScanQrCode size={18} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-sous font-semibold text-teinte-fonce">Scanner le QR code</span>
            <span className="block text-note text-brume">{pronote ? 'PRONOTE ouvert sur un ordinateur.' : 'QR code d’abonnement au calendrier'}</span>
          </span>
        </button>
      </div>
      <input ref={champFichier} type="file" accept=".ics,text/calendar" hidden onChange={(e) => (void importer(e.target.files?.[0]), (e.target.value = ''))} />
      {/* pas d'export possible : la capture d'écran, plus simple pour les parents et les ados (Elisa, 20 déc.) */}
      <div className="mt-4 rounded-2xl bg-teinte-doux/60 px-3.5 py-3">
        <p className="text-sous text-encre text-pretty">Certains établissements ne permettent pas l’export de l’emploi du temps{pronote ? ', notamment sur PRONOTE' : ''}.</p>
        <button type="button" onClick={() => (tap(), onCapture())} className="presse mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-carte px-4 text-sous font-semibold text-teinte-fonce shadow-carte">
          <Camera size={17} strokeWidth={2.4} aria-hidden="true" /> Importer depuis une capture d’écran
        </button>
      </div>
      <p className="mt-3 text-note text-pale">Nidoo conserve le lien sur son serveur. Tes proches ne le voient pas.</p>
      <div className="mt-4">
        <Btn kind="teinte" onClick={() => void relier()} disabled={!url.trim() || enCours}><Link size={17} strokeWidth={2.4} /> {enCours ? 'Lecture du calendrier…' : 'Relier'}</Btn>
      </div>
      {relie && (
        <Ronds className="mt-5" gestes={[{ icone: relie.fichier ? Trash2 : Link2Off, mot: relie.fichier ? `Retirer le fichier ${relie.nom}` : `Délier ${relie.nom}`, genre: 'retirer', onClick: () => void oublier() }]} />
      )}
    </Sheet>
  )
}

// ───────── La plateforme de l'école, dans le monde ─────────

/** Le pays de la maison : celui confirmé à l'accueil, sinon celui du téléphone. */
const paysIci = () => paysConfirme()?.code ?? paysDuFuseau(Intl.DateTimeFormat().resolvedOptions().timeZone) ?? paysReconnu(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language)?.code ?? /[-_]([A-Z]{2})\b/.exec(navigator.language)?.[1] ?? 'FR'
const enFrance = () => paysEcole(paysIci()) === 'FR'
const nomPays = (code: string) => { try { return new Intl.DisplayNames([locale()], { type: 'region' }).of(code) ?? code } catch { return code } }
const drapeau = (code: string) => String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
const MOYENS: Record<Moyen, { t: string; style: string }> = {
  lien: { t: 'Suivi automatique', style: 'bg-vert-doux text-vert-fonce' },
  agenda: { t: 'Par ton calendrier', style: 'bg-teinte-doux text-teinte-fonce' },
  document: { t: 'Photo ou PDF', style: 'bg-fond text-brume' },
}

/** « Trouver ma plateforme scolaire » : celles du pays, puis celles qu'on trouve partout ; on dit d'avance ce que chacune permet. */
function ChoixPlateforme({ pays, onPays, onClose, onRetour, onChoisir, onAutre }: { pays: string; onPays: (c: string) => void; onClose: () => void; onRetour: () => void; onChoisir: (p: Plateforme) => void; onAutre: (m: Mode) => void }) {
  const [q, setQ] = useState('')
  const { ici, partout } = plateformesDe(pays, q)
  const codes = useMemo(() => [...new Set([paysIci(), ...PAYS_ECOLE])].sort((a, b) => nomPays(a).localeCompare(nomPays(b), locale())), [])
  const groupe = (titre: string, l: Plateforme[]) => !!l.length && (
    <section className="mt-4" aria-label={titre}>
      {titre && <h3 className="mb-1.5 px-1 text-note font-semibold text-brume">{titre}</h3>}
      <div className="groupe shadow-carte">
        {l.map((p, i) => (
          <button key={p.id} type="button" onClick={() => (tap(), onChoisir(p))} className={`presse-ligne flex min-h-[56px] w-full items-center gap-2.5 px-3.5 py-2 text-left ${i < l.length - 1 ? 'border-b border-trait' : ''}`}>
            {/* (sur un petit écran, ce qu'elle permet passe dessous : son nom ne se coupe pas) */}
            <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-corps font-semibold leading-snug">{p.nom}</span>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-mini font-semibold ${MOYENS[p.moyen].style}`}>{p.moyen === 'lien' && p.datesSeulement ? 'Dates et devoirs' : MOYENS[p.moyen].t}</span>
            </span>
            <ChevronRight size={17} strokeWidth={2.4} className="shrink-0 text-pale" aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  )
  return (
    <Sheet title="Trouver ma plateforme scolaire" onClose={onClose} retour={onRetour} tall>
      <div className="flex items-center gap-2">
        <label className="relative flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-[14px] bg-carte px-3.5 shadow-carte">
          <Search size={17} strokeWidth={2.4} className="shrink-0 text-brume" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Une plateforme" aria-label="Chercher une plateforme" className="min-w-0 flex-1 bg-transparent text-corps outline-hidden placeholder:text-brume" />
        </label>
        <label className="presse relative flex min-h-12 max-w-[48%] shrink-0 items-center gap-1.5 rounded-[14px] bg-teinte-doux px-3 text-sous font-semibold text-teinte-fonce">
          <span aria-hidden="true">{drapeau(pays)}</span><span className="min-w-0 truncate">{nomPays(pays)}</span><ChevronDown size={15} strokeWidth={2.6} className="shrink-0" aria-hidden="true" />
          <select aria-label="Le pays de l’école" value={pays} onChange={(e) => (select(), setQ(''), onPays(e.target.value))} className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-[16px] opacity-0">
            {codes.map((c) => <option key={c} value={c}>{`${drapeau(c)} ${nomPays(c)}`}</option>)}
          </select>
        </label>
      </div>
      {groupe('', ici)}
      {!ici.length && <p className="mt-4 rounded-2xl bg-teinte-doux/60 px-3.5 py-3 text-sous leading-snug text-encre text-pretty">{q.trim() ? 'On ne connaît pas encore cette plateforme. Si elle donne un lien de calendrier, il marchera quand même.' : 'On ne connaît pas encore la plateforme de ce pays. Regarde celles qu’on trouve partout.'}</p>}
      {groupe('Partout dans le monde', partout)}
      <p className="mt-5 px-2 text-center text-note leading-snug text-brume text-balance">Ton établissement n’est pas dans la liste ? Tu peux quand même importer ton planning.</p>
      <div className="mt-2.5 grid grid-cols-[2fr_3fr] gap-2">
        <Btn kind="teinte" onClick={() => (tap(), onAutre('lien'))}><Link2 size={17} strokeWidth={2.4} aria-hidden="true" /> Un lien</Btn>
        <Btn kind="teinte" onClick={() => (tap(), onAutre('document'))}><FileUp size={17} strokeWidth={2.4} aria-hidden="true" /> Un document</Btn>
      </div>
    </Sheet>
  )
}

/** Une plateforme qui ne donne pas de lien : on le dit, et on montre ce qui marche. */
function FichePlateforme({ plateforme: p, onClose, onRetour, onChoisir }: { plateforme: Plateforme; onClose: () => void; onRetour: () => void; onChoisir: (m: Mode) => void }) {
  const agenda = p.moyen === 'agenda'
  const etapes = [...(p.etapes ?? ['Ouvre l’emploi du temps et fais une capture d’écran, ou télécharge le PDF.']), agenda ? 'Reviens ici et choisis ce calendrier.' : 'Reviens ici et importe-le.']
  return (
    <Sheet title={p.nom} onClose={onClose} retour={onRetour}>
      <p className="mb-4 text-sous leading-snug text-brume text-pretty">{agenda ? 'Cette appli range ses dates dans le calendrier de ton téléphone : Nidoo les lit là.' : 'On n’a pas trouvé de lien de calendrier pour les parents sur cette plateforme. L’école peut parfois t’en donner un : demande-lui.'}</p>
      <ol className="flex flex-col gap-2.5 text-sous">
        {etapes.map((x, i) => (
          <li key={i} className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teinte-doux text-note font-semibold text-teinte-fonce">{i + 1}</span>
            <span className="min-w-0 flex-1">{x}</span>
          </li>
        ))}
      </ol>
      {p.autreEcriture && <p className="mt-4 rounded-2xl bg-peche-doux px-3.5 py-2.5 text-sous leading-snug text-peche-fonce text-pretty">Nidoo ne lit pas encore une photo dans cette écriture. Un PDF dont on peut copier le texte marche ; sinon, crée une semaine type.</p>}
      <div className="mt-5 flex flex-col gap-2">
        <Btn onClick={() => (tap(), onChoisir(agenda ? 'calendrier' : 'document'))}>{agenda ? <CalendarSync size={18} strokeWidth={2.4} aria-hidden="true" /> : <FileUp size={18} strokeWidth={2.4} aria-hidden="true" />} {agenda ? 'Choisir mon calendrier' : 'Importer le document'}</Btn>
        {p.autreEcriture
          ? <Btn kind="teinte" onClick={() => (tap(), onChoisir('type'))}><CalendarDays size={17} strokeWidth={2.4} aria-hidden="true" /> Créer une semaine type</Btn>
          : <Btn kind="teinte" onClick={() => (tap(), onChoisir('lien'))}><Link2 size={17} strokeWidth={2.4} aria-hidden="true" /> J’ai un lien</Btn>}
      </div>
    </Sheet>
  )
}

/** « Depuis mon calendrier » : l'emploi du temps est déjà dans le téléphone. Un seul calendrier, relu à chaque visite. */
function AjoutCalendrier({ enfant, onClose, onRetour, onLien }: { enfant: Member; onClose: () => void; onRetour: () => void; onLien: (p: Plateforme) => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const [etat, setEtat] = useState<'lecture' | 'choix' | 'refuse' | 'envoi'>('lecture')
  const [liste, setListe] = useState<Calendrier[]>([])
  const [choix, setChoix] = useState<string | null>(() => calendrierDe(fid, enfant.id)?.id ?? null)
  const [erreur, setErreur] = useState<string | null>(null)
  const possible = agendaPossible()
  useEffect(() => {
    if (possible) mesCalendriers().then((r) => (setListe(r.liste), setEtat(r.refuse ? 'refuse' : 'choix')), () => setEtat('refuse'))
  }, [possible])
  const relier = async () => {
    const c = liste.find((x) => x.id === choix)
    if (!c || etat !== 'choix') return
    setErreur(null)
    setEtat('envoi')
    try {
      await lireCalendrierEcole(api, fid, enfant.id, c)
      success()
      signalerCours()
      toast(`${enfant.id === state.me.id ? 'Ton emploi du temps' : `L’emploi du temps ${elideDe(enfant.display_name)}`} est relié`)
      onClose()
    } catch (e) {
      setErreur((e as Error)?.message === 'vide' ? 'Ce calendrier n’a aucun cours à venir. Choisis-en un autre.' : 'Pas de réseau : réessaie dans un instant.')
      setEtat('choix')
    }
  }
  if (!possible) {
    // sur le site, ou une appli d'avant : le lien de Google ou d'Outlook fait la même chose
    return (
      <Sheet title="Depuis mon calendrier" onClose={onClose} retour={onRetour}>
        <p className="mb-4 text-sous leading-snug text-brume text-pretty">Dans l’appli sur ton iPhone, Nidoo lit les calendriers déjà dans ton téléphone. Ici, passe par le lien du calendrier.</p>
        <div className="groupe shadow-carte">
          {PLATEFORMES.filter((p) => p.id === 'google' || p.id === 'outlook').map((p, i) => (
            <button key={p.id} type="button" onClick={() => (tap(), onLien(p))} className={`presse-ligne flex min-h-[56px] w-full items-center gap-3 px-3.5 text-left ${i ? '' : 'border-b border-trait'}`}>
              <span className="min-w-0 flex-1 text-corps font-semibold">{p.nom}</span><ChevronRight size={17} strokeWidth={2.4} className="shrink-0 text-pale" aria-hidden="true" />
            </button>
          ))}
        </div>
      </Sheet>
    )
  }
  return (
    <Sheet title="Depuis mon calendrier" onClose={onClose} retour={onRetour} footer={etat === 'refuse' ? undefined : <Btn disabled={!choix || etat !== 'choix'} onClick={() => void relier()}>{etat === 'envoi' ? 'Lecture du calendrier…' : 'Relier ce calendrier'}</Btn>}>
      {etat === 'refuse' ? (
        <>
          <p className="text-sous text-brume">Nidoo n’a pas accès à ton calendrier. Dans ses réglages, touche Calendriers et choisis « Accès complet ».</p>
          <a href="app-settings:" onClick={() => tap()} className="presse mt-3 inline-flex min-h-11 items-center rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">Ouvrir les réglages</a>
        </>
      ) : (
        <>
          <p className="text-sous leading-snug text-brume text-pretty">Choisis le calendrier de l’école. Nidoo le relit sur ce téléphone, et n’y écrit rien.</p>
          {erreur && <p role="alert" className="mt-3 rounded-2xl bg-peche-doux px-3.5 py-2.5 text-sous text-peche-fonce">{erreur}</p>}
          {etat === 'lecture' && <p className="py-8 text-center text-sous text-brume" role="status">Lecture de tes calendriers…</p>}
          <div role="radiogroup" aria-label="Le calendrier de l’école">
            {[...new Set(liste.map((c) => c.compte))].map((compte) => (
              <section key={compte} className="mt-4" aria-label={compte}>
                <h3 className="mb-1.5 px-1 text-note font-semibold text-brume">{compte || 'Sur cet iPhone'}</h3>
                <div className="groupe shadow-carte">
                  {liste.filter((c) => c.compte === compte).map((c, i, l) => (
                    <button key={c.id} type="button" role="radio" aria-checked={choix === c.id} onClick={() => (select(), setErreur(null), setChoix(c.id))} className={`presse-ligne flex min-h-[54px] w-full items-center gap-3 px-3.5 text-left ${i < l.length - 1 ? 'border-b border-trait' : ''}`}>
                      <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ background: c.couleur }} />
                      <span className="min-w-0 flex-1 wrap-break-word text-corps font-semibold">{c.nom}</span>
                      <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${choix === c.id ? 'anim-pop bg-teinte text-white' : 'shadow-[inset_0_0_0_1.5px_#B9B4C8]'}`}>{choix === c.id && <Check size={14} strokeWidth={3.2} />}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </Sheet>
  )
}

function AjoutJourneeType({ enfant, onClose, onRetour }: { enfant: Member; onClose: () => void; onRetour: () => void }) {
  const { state, api, toast } = useHome()
  // le mercredi, souvent le matin seulement, est une habitude de la France ; ailleurs, l'école va du lundi au vendredi, ou du dimanche au jeudi
  const [pays] = useState(paysMaison), france = feriesFrancais(pays), ecole = useMemo(() => joursEcole(pays), [pays])
  const [mercredi, setMercredi] = useState(true)
  const [cantine, setCantine] = useState(true)
  const [garderie, setGarderie] = useState(false)
  const [sport, setSport] = useState<number | null>(2)
  const [entree, setEntree] = useState('08:30')
  const [sortie, setSortie] = useState('16:30')
  const [enCours, setEnCours] = useState(false)
  const nouveaux = useMemo(() => journeeType({ jours: ecole.filter((j) => j !== 3 || !france || mercredi), mercrediCourt: france, matin: true, cantine, apresMidi: true, garderie, sportJour: sport, entree, sortie }, enfant.id), [ecole, france, mercredi, cantine, garderie, sport, entree, sortie, enfant.id])
  const creer = async () => {
    setEnCours(true)
    try {
      if (!await garder(api, state, enfant, nouveaux, true)) return
      success()
      toast(`La semaine ${elideDe(enfant.display_name)} est prête`)
      onClose()
    } catch {
      toast('Pas de réseau : réessaie dans un instant.', 'err')
    } finally {
      setEnCours(false)
    }
  }
  const ligne = 'flex min-h-[52px] items-center gap-3 px-3.5 py-2'
  return (
    <Sheet title="Créer une semaine type" onClose={onClose} retour={onRetour} footer={<Btn onClick={() => void creer()} disabled={enCours}>{enCours ? 'Un instant…' : 'Créer la semaine'}</Btn>}>
      <p className="mb-3 text-sous text-brume">{ecole[0] === 7 ? 'La même journée d’école du dimanche au jeudi ; tu pourras changer un jour ensuite.' : 'La même journée d’école du lundi au vendredi ; tu pourras changer un jour ensuite.'}</p>
      <div className="groupe mb-3 shadow-carte">
        <label className={`${ligne} border-b border-trait`}>
          <span className="min-w-0 flex-1 text-corps">Entrée en classe</span>
          <input type="time" className="rounded-[10px] bg-carte px-2.5 py-1.5 text-corps shadow-carte" value={entree} onChange={(e) => e.target.value && setEntree(e.target.value)} />
        </label>
        <label className={ligne}>
          <span className="min-w-0 flex-1 text-corps">{sens('Sortie', 'cours')}</span>
          <input type="time" className="rounded-[10px] bg-carte px-2.5 py-1.5 text-corps shadow-carte" value={sortie} onChange={(e) => e.target.value && setSortie(e.target.value)} />
        </label>
      </div>
      <div className="groupe mb-3 shadow-carte">
        {(
          [
            ...(france ? [['Classe le mercredi matin', mercredi, setMercredi] as const] : []),
            ['Cantine le midi', cantine, setCantine],
            ['Garderie après la classe', garderie, setGarderie],
          ] as const
        ).map(([t, on, set]) => (
          <div key={t} className={`${ligne} border-b border-trait last:border-b-0`}>
            <span className="min-w-0 flex-1 text-corps">{t}</span>
            <Switch on={on} onChange={set} label={t} />
          </div>
        ))}
      </div>
      <p className="mb-1.5 text-sous font-semibold">Le sport (baskets et gourde à préparer)</p>
      <div className={`grid gap-1.5 ${france ? 'grid-cols-5' : 'grid-cols-3'}`}>
        {[null, ...ecole.filter((j) => !france || j !== 3)].map((j) => (
          <button key={String(j)} type="button" aria-pressed={sport === j} aria-label={j === null ? 'Pas de sport' : JOURS[j - 1]} onClick={() => (select(), setSport(j))} className={`presse min-h-10 rounded-[12px] text-note font-semibold ${couleurPuce(sport === j, true)}`}>
            {j === null ? 'Aucun' : JOURS_COURTS[j - 1]}
          </button>
        ))}
      </div>
    </Sheet>
  )
}

/** Une semaine type pour tout le monde (Elisa, 19 déc. : « pour les horaires qui se répètent chaque semaine ») : quoi,
 *  quels jours, de quelle heure à quelle heure, et la pause du midi si on veut. L'école d'un enfant garde la sienne
 *  (classe, cantine, garderie : AjoutJourneeType). */
function SemaineType({ membre, onClose, onRetour }: { membre: Member; onClose: () => void; onRetour: () => void }) {
  const { state, api, toast } = useHome()
  const estMoi = membre.id === state.me.id
  // le nom qui va de soi, d'après mes journées (on peut le changer)
  const [titre, setTitre] = useState(() => {
    const j = estMoi ? lireJournees(membre.id) : []
    return j.includes('travail') ? 'Travail' : j.includes('reconversion') ? 'Formation' : j.includes('etudes') ? 'Cours' : lookOf(membre.avatar, membre.id).a === 3 ? 'Crèche' : ''
  })
  const [jours, setJours] = useState<number[]>(() => joursEcole())
  const [debut, setDebut] = useState('09:00')
  const [fin, setFin] = useState('17:30')
  const [pause, setPause] = useState(false)
  const [pauseDebut, setPauseDebut] = useState('12:30')
  const [pauseFin, setPauseFin] = useState('13:30')
  const [enCours, setEnCours] = useState(false)
  // une pause qui ne tient pas dans la journée est ignorée (le créneau reste entier)
  const coupe = pause && pauseDebut > debut && pauseFin > pauseDebut && pauseFin < fin
  const nouveaux = useMemo<CoursNouveau[]>(() => {
    const base = { member_id: membre.id, titre: titre.trim().slice(0, 60), salle: null, semaine: 'toutes' as const, preparatifs: [] }
    const morceaux: [string, string][] = coupe ? [[debut, pauseDebut], [pauseFin, fin]] : [[debut, fin]]
    return [...jours].sort((a, b) => a - b).flatMap((jour) => morceaux.map(([d, f]) => ({ ...base, jour, debut: d, fin: f })))
  }, [titre, jours, debut, fin, coupe, pauseDebut, pauseFin, membre.id])
  const manque = !titre.trim() ? 'ce que c’est (Travail, Cours…)' : !jours.length ? 'au moins un jour' : fin <= debut ? 'une heure de fin après le début' : null
  const creer = async () => {
    if (manque) return
    setEnCours(true)
    try {
      if (!await garder(api, state, membre, nouveaux, true)) return
      success()
      toast(estMoi ? 'Ta semaine est prête' : `La semaine ${elideDe(membre.display_name)} est prête`)
      onClose()
    } catch {
      toast('Pas de réseau : réessaie dans un instant.', 'err')
    } finally {
      setEnCours(false)
    }
  }
  const ligne = 'flex min-h-[52px] items-center gap-3 px-3.5 py-2'
  const heure = 'rounded-[10px] bg-carte px-2.5 py-1.5 text-corps shadow-carte'
  return (
    <Sheet title="Créer une semaine type" onClose={onClose} retour={onRetour} cacherBasAuClavier footer={<Btn onClick={() => void creer()} manque={manque} disabled={enCours}>{enCours ? 'Un instant…' : 'Créer la semaine'}</Btn>}>
      <p className="mb-3 text-sous text-brume">Les mêmes horaires chaque semaine ; tu pourras changer un jour ensuite.</p>
      <label className="mb-3.5 block text-sous font-semibold">C’est quoi ?
        <input enterKeyHint="done" className="champ mt-1" value={titre} maxLength={60} placeholder="Ex. Travail, Cours, Formation" onChange={(e) => setTitre(e.target.value)} />
      </label>
      <p className="mb-1.5 text-sous font-semibold">Quels jours ?</p>
      <div className="mb-3.5 grid grid-cols-7 gap-1" role="group" aria-label="Quels jours">
        {septJours(premierJour()).map((n) => {
          const on = jours.includes(n), j = JOURS_COURTS[n - 1]
          return (
            <button key={j} type="button" aria-pressed={on} aria-label={JOURS[n - 1]} onClick={() => (select(), setJours(on ? jours.filter((x) => x !== n) : [...jours, n]))} className={`presse min-h-10 rounded-[12px] text-note font-semibold transition-[background-color,color,box-shadow] ${couleurPuce(on, true)}`}>{j}</button>
          )
        })}
      </div>
      <div className="groupe mb-3 shadow-carte">
        <label className={`${ligne} border-b border-trait`}>
          <span className="min-w-0 flex-1 text-corps">Début</span>
          <input type="time" className={heure} value={debut} onChange={(e) => e.target.value && setDebut(e.target.value)} />
        </label>
        <label className={ligne}>
          <span className="min-w-0 flex-1 text-corps">Fin</span>
          <input type="time" className={heure} value={fin} onChange={(e) => e.target.value && setFin(e.target.value)} />
        </label>
      </div>
      <div className="groupe shadow-carte">
        <div className={ligne}>
          <span className="min-w-0 flex-1 text-corps">Une pause le midi</span>
          <Switch on={pause} onChange={setPause} label="Une pause le midi" />
        </div>
        <Volet ouvert={pause}>
          <label className={`${ligne} border-t border-trait`}>
            <span className="min-w-0 flex-1 text-corps">Début de la pause</span>
            <input type="time" className={heure} value={pauseDebut} onChange={(e) => e.target.value && setPauseDebut(e.target.value)} />
          </label>
          <label className={`${ligne} border-t border-trait`}>
            <span className="min-w-0 flex-1 text-corps">Fin de la pause</span>
            <input type="time" className={heure} value={pauseFin} onChange={(e) => e.target.value && setPauseFin(e.target.value)} />
          </label>
        </Volet>
      </div>
    </Sheet>
  )
}

function FormulaireCours({ titreFeuille, enfant, depart, ceJour, onClose, onRetour }: {
  titreFeuille: string; enfant: Member; depart?: Cours
  /** ouvert depuis un jour de l'emploi du temps : on part de ce qu'il est ce jour-là, et on demande en enregistrant si le
   *  changement vaut pour ce jour-là seulement ou pour toutes les semaines */
  ceJour?: { date: Date; creneau: Creneau }
  onClose: () => void; onRetour: () => void
}) {
  const { state, api, toast } = useHome()
  const ici = ceJour?.creneau
  const [titre, setTitre] = useState(ici?.titre ?? depart?.titre ?? '')
  const [jour, setJour] = useState(depart?.jour ?? 1)
  const [debut, setDebut] = useState(ici?.debut ?? depart?.debut ?? '14:00')
  const [fin, setFin] = useState(ici?.fin ?? depart?.fin ?? '15:00')
  const [salle, setSalle] = useState(ici?.salle ?? depart?.salle ?? '')
  const [semaine, setSemaine] = useState<SemaineCours>(depart?.semaine ?? 'toutes')
  const [preparatifs, setPreparatifs] = useState<string[]>(ici?.preparatifs ?? depart?.preparatifs ?? [])
  // ce qui s'écrit encore dans la liste au moment d'enregistrer : gardé aussi
  const prepEnAttente = useRef('')
  const [enCours, setEnCours] = useState(false)
  const propositions = preparatifsSuggeres(titre).filter((p) => !preparatifs.some((x) => cleLigne(x) === cleLigne(p)))
  // un adulte : un créneau (cours, travail, activité) et ce qu'il ne faut pas oublier, plutôt que le sac
  const ecole = estEnfant(enfant)
  const bebe = estBebe(enfant)
  const manque = !titre.trim() ? (ecole ? 'le nom du cours' : 'le nom du créneau') : fin <= debut ? 'une heure de fin après le début' : null
  const valider = async () => {
    if (manque) return
    const c = { jour, debut, fin, titre: titre.trim().slice(0, 60), salle: salle.trim().slice(0, 40) || null, semaine, preparatifs: [...preparatifs, prepEnAttente.current].map((x) => x.trim()).filter(Boolean).slice(0, 6) }
    // ce jour-là seulement, ou toutes les semaines ? (un autre jour de la semaine, d'autres semaines : toutes)
    let seulementCeJour = false
    if (depart && ceJour && jour === depart.jour && semaine === depart.semaine) {
      const i = await choisir({ title: 'Enregistrer ce changement', actions: [{ label: `Seulement le ${jourEnToutes(ceJour.date)}` }, { label: 'Toutes les semaines' }] })
      if (i < 0) return
      seulementCeJour = i === 0
    }
    setEnCours(true)
    try {
      const d = await api.cours(state.family.id)
      if (!await verifierHoraires(state, enfant, [{ ...c, member_id: enfant.id }], d, depart ? [depart.id] : [], seulementCeJour ? ceJour?.date : undefined)) return
      if (depart && ceJour && seulementCeJour) {
        // ce qui change par rapport aux autres semaines (le reste : comme d'habitude)
        const autre = <T,>(v: T, d: T) => (JSON.stringify(v) === JSON.stringify(d) ? null : v)
        const e: ExceptionCours = {
          cours_id: depart.id, member_id: depart.member_id, jour: isoJour(ceJour.date), annule: false,
          debut: autre(c.debut, depart.debut), fin: autre(c.fin, depart.fin), titre: autre(c.titre, depart.titre),
          salle: (c.salle ?? '') === (depart.salle ?? '') ? null : (c.salle ?? ''), preparatifs: autre(c.preparatifs, depart.preparatifs),
        }
        if (e.debut === null && e.fin === null && e.titre === null && e.salle === null && e.preparatifs === null) await api.retablirCoursCeJour(state.family.id, depart.id, e.jour)
        else await api.changerCoursCeJour(state.family.id, e)
      } else if (depart) {
        await api.modifierCours(state.family.id, depart.id, c)
        // toutes les semaines : ce jour-là suit, lui aussi
        if (ceJour?.creneau.exception) await api.retablirCoursCeJour(state.family.id, depart.id, isoJour(ceJour.date))
      } else await api.ajouterCours(state.family.id, [{ ...c, member_id: enfant.id }])
      success()
      signalerCours(true, depart && (seulementCeJour || depart.jour === c.jour) ? undefined : { membre: enfant.id, jour: c.jour })
      toast(depart ? (seulementCeJour && ceJour ? `Changé pour le ${jourEnToutes(ceJour.date)}` : ecole ? 'Cours modifié' : 'Créneau modifié') : `${c.titre} ajouté pour ${enfant.id === state.me.id ? 'toi' : enfant.display_name}`)
      onClose()
    } catch {
      toast('Pas de réseau : réessaie dans un instant.', 'err')
    } finally {
      setEnCours(false)
    }
  }
  return (
    <Sheet title={titreFeuille} onClose={onClose} retour={onRetour} cacherBasAuClavier footer={<Btn onClick={() => void valider()} manque={manque} disabled={enCours}>{depart ? 'Enregistrer' : 'Ajouter'}</Btn>}>
      <div className="flex flex-col gap-3.5">
        <label className="block text-sous font-semibold">{ecole ? 'Cours ou activité' : bebe ? 'Crèche, nounou ou activité' : 'Cours, travail ou activité'}
          <input enterKeyHint="done" className="champ mt-1" value={titre} maxLength={60} placeholder={ecole ? 'Ex. Piscine, Anglais, Danse' : bebe ? 'Ex. Crèche, Nounou' : 'Ex. Travail, Anglais, Yoga'} onChange={(e) => setTitre(e.target.value)} />
        </label>
        <div>
          <p className="mb-1.5 text-sous font-semibold">Le jour</p>
          <div className="grid grid-cols-7 gap-1">
            {septJours(premierJour()).map((n) => (
              <button key={n} type="button" aria-pressed={jour === n} aria-label={JOURS[n - 1]} onClick={() => (select(), setJour(n))} className={`presse min-h-10 rounded-[12px] text-note font-semibold ${couleurPuce(jour === n, true)}`}>{JOURS_COURTS[n - 1]}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <label className="block min-w-0 text-sous font-semibold">Début<input type="time" className="champ mt-1 min-w-0 px-3" value={debut} onChange={(e) => e.target.value && setDebut(e.target.value)} /></label>
          <label className="block min-w-0 text-sous font-semibold">Fin<input type="time" className="champ mt-1 min-w-0 px-3" value={fin} onChange={(e) => e.target.value && setFin(e.target.value)} /></label>
        </div>
        <label className="block text-sous font-semibold">Salle ou lieu
          <input enterKeyHint="done" className="champ mt-1" value={salle} maxLength={40} placeholder="Facultatif" onChange={(e) => setSalle(e.target.value)} />
        </label>
        <div>
          <p className="mb-1.5 text-sous font-semibold">Quelles semaines ?</p>
          <Segments value={semaine} onChange={setSemaine} options={[{ key: 'toutes', label: 'Toutes' }, { key: 'A', label: 'Semaine A' }, { key: 'B', label: 'Semaine B' }]} />
        </div>
        <div>
          <p className="mb-1.5 text-sous font-semibold">{ecole ? 'À glisser dans le sac' : 'À ne pas oublier'}</p>
          <div className="rounded-[18px] bg-carte px-4 py-1">
            <ListeEcrite lignes={preparatifs} onChange={setPreparatifs} idees={propositions} enAttente={prepEnAttente} max={40} maxi={6}
              nom={ecole ? 'Flûte, cahier de chant…' : bebe ? 'Doudou, couches…' : 'Badge, ordinateur…'} dit={ecole ? 'Une chose à glisser dans le sac' : 'Une chose à ne pas oublier'} />
          </div>
        </div>
      </div>
    </Sheet>
  )
}

