import { useJourLocal } from '../lib/useJourLocal'
import { MochiVide } from '../components/mochiVide'
import { ActionModifier, IndiceModifier } from '../components/ActionModifier'
import { elideDe } from '../lib/elision'
import { CarteAllergies, UrgenceSheet, type Suggestion } from '../components/allergies'
import { BloquerMembreSheet } from '../components/bloquerMembre'
import { CarteHabitudes, HabitudesSheet } from '../components/habitudes'
import { Nounours } from '../components/habitudesIcones'
import { EspacePartages, LignePartages } from '../components/partageFiche'
import { ALargeSmall, Flag, Globe, Palette, Baby, Bell, BellOff, Cake, CalendarSync, House as HouseIcon, PawPrint, Sparkles, Check, ChevronRight, CircleHelp, Clock, Coins, Copy, Heart, HeartPulse, History, Info, KeyRound, LayoutGrid, LogOut, MessageCircle, Mic, Phone, Plus, Pointer, RefreshCw, Share, ShieldCheck, Smartphone, Smile, Trash2, UserCog, UserRound, UserRoundPlus, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import House from '../components/House'
import { DrawingsSheet } from '../components/drawing'
import { DrawSheet } from '../components/planche'
import { MoodSheet } from '../components/sheets'
import { DemandesSheet, nomsDemandes } from '../components/requests'
import { SecuriteMaisonSheet, useRole } from '../components/securiteMaison'
import { Art, Avatar, Btn, choisir, confirmer, nuance, Nombre, BoutonRetour, type Retour, Row, Screen, SearchField, Segments, Sheet, Switch, ChampRequis, CHAMP_REQUIS, Volet } from '../components/ui'
import { DECOS, HOUSES, moodOf, PLAN_LIMITS } from '../lib/data'
import { petille } from '../lib/fete'
import { garderDernier, lireDernier, oublierDernier, oublierMaison } from '../lib/dernierCompte'
import { select, success, tap, warn } from '../lib/haptic'
import { activerSons, activerTouches, jouer, memeEnSilencieux, passerLeSilencieux, silencieuxAuChoix, touche, touchesActives } from '../lib/sons'
import { useSons } from '../components/boutonSon'
import { shareInvite } from '../lib/share'
import { accepteDemandes, codeExpire, codeValable, voitLeCode } from '../lib/invitation'
import { useHome } from '../lib/store'
import { WIDGETS } from '../lib/widgets'
import { NOMS } from '../lib/connexionRegles'
import type { Compte, Drawing, HouseType, Member, ReglagesNotifications } from '../lib/types'
import { reglagesPushVisibles } from '../lib/push'
import { AGES, lookOf } from '../lib/look'
import { Ago, errorText, familyLabel, isToday } from '../lib/util'
import { MaisonSheet } from '../components/notreMaison'
import { PersonnageSheet, WidgetsSheet } from '../components/monPersonnage'
import { MonAnniversaireSheet } from '../components/monAnniversaire'
import { MonNumeroSheet } from '../components/appeler'
import { CatalogueWidgets, NOMBRE_WIDGETS } from '../components/catalogueWidgets'
import { DecorPage } from '../components/decor'
import { useLieux } from '../components/lieux'
import { BoutonUrgences, ContactsUrgenceSheet } from '../components/urgences'
import { CompteSheet } from '../components/compteSheet'
import { ConfidentialiteSheet } from '../components/confidentialite'
import { NosLieux } from '../components/nosLieux'
import { lireContacts } from '../lib/contactsUrgence'
import { numeroAvecDrapeau } from '../lib/telephone'
import { jourMois, monAnniversaire } from '../lib/naissance'
import { dateVersion, etatMaj, mettreAJour, VERSION_APPLI } from '../lib/majDistance'
import Onboarding from './Onboarding'
import Waiting from './Waiting'
import { LettresCode, useCopie } from '../components/copie'
import { estGrand, nouveauProche, petitDe, PetitSheet, type Petit } from '../components/petit'
import { DeuxPage, direDeux, direSoir, HistoriquesDeux, useCopiesDeux } from '../components/deuxMaisons'
import { nomsDe } from '../lib/deuxMaisons'
import { useDeux } from '../lib/useDeux'
import { useNuits } from '../components/nuits'
import { demanderUrgences, useAvantWidget, useDemandeInviter } from '../lib/demandes'
import { useInvitationRecue } from '../lib/invitationRecue'
import { autoActif, connaitLeDirect, etatDirectConnu, prevoirRendezVous, reglerAuto, retirerRendezVous, useEtatDirect } from '../lib/direct'
import { reglerGrandTexte, useConfort } from '../lib/confort'
import { HEURE_QUESTION, reglerRituel, rituelActif } from '../lib/rituels'
import { AgendaTelephoneSheet } from '../components/agendaTelephone'
import { ExporterSheet } from '../components/exporter'
import { agendaPossible, useEtatAgenda } from '../lib/agendaTelephone'
import { SiriSheet } from '../components/siri'
import { PartagerVersNidooSheet } from '../components/partagerVers'
import { siriPossible } from '../lib/siri'
import { planifierRappelsMaisons, rappelsMaisonsActifs, reglerRappelsMaisons } from '../lib/rappelsMaisons'
import { planifierRappelsTaches, rappelsTachesActifs, reglerRappelsTaches } from '../lib/rappelsTaches'
import { demanderNotifications, premiereNotification, useNotifications } from '../lib/notifications'
import { oublierPerso } from '../lib/perso'
import { rangerRappels } from '../lib/rangerRappels'
import { partagerAuWidgetUrgences } from '../lib/urgencesWidget'
import { Capacitor } from '@capacitor/core'
import { LangueSheet, nomLangue, PaysSheet, revenirAuxReglages, revientAuxReglages } from '../components/langueSheet'
import { garderPays, paysConfirme, paysDuTelephone } from '../lib/pays'
import { MaMonnaie, MonnaieSheet } from '../components/monnaie'

type Open = 'langue' | 'pays' | 'monnaie' | 'exporter' | null | 'agenda' | 'siri' | 'profil' | 'maison' | 'plus' | 'compte' | 'ajouter' | 'widgets' | 'catalogue' | 'anniversaire' | 'invitation' | 'demandes' | 'securite' | 'numero' | 'gestion' | 'contacts' | 'confidentialite' | 'notifications' | 'apropos' | 'partagerLien'
/** Le style de la maison, tel qu'on le choisit (Mes maisons › Personnalisation). */
// le même nom que sur les cartes du choix (« Le Refuge », pas « Chalet »)
const STYLE_MAISON = Object.fromEntries(HOUSES.map((h) => [h.key, h.label])) as Record<HouseType, string>
const texteRecherche = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Taille des widgets iOS : petit 158 × 158, moyen 338 × 158, grand 338 × 354. */
export default function Family({ onGuide, retour }: { onGuide: () => void; /** ouvert depuis la Maison (mon avatar) */ retour?: Retour }) {
  const { state, run, api, circles, open, requests } = useHome()
  const { family, me, members } = state
  useJourLocal() // Rafraîchir les humeurs à minuit, même si la fiche reste ouverte.
  const [sheet, setSheet] = useState<Open>(null)
  const [attente, setAttente] = useState<string | null>(null)
  // Réglages : mes contacts d'urgence (sur ce téléphone), 
  const [nbContacts, setNbContacts] = useState(() => lireContacts().length)
  // Mes maisons › Personnalisation : la boutique de la maison, et les pages du compagnon
  const [decor, setDecor] = useState(false)
  const lieux = useLieux()
  // depuis l'accueil, « Faire venir tes proches » : l'invitation, tout de suite
  useInvitationRecue(() => setSheet('ajouter'))
  useAvantWidget(() => setSheet((s) => s === 'invitation' ? null : s))
  useDemandeInviter(() => {
    setSection('proches')
    setSheet('invitation')
  })
  const [dessin, setDessin] = useState<{ to: string | null } | null>(null)
  const [dessins, setDessins] = useState<Drawing | null>(null)
  // « Notre maison » (components/notreMaison.tsx) : enregistrer se voit (Elisa, 3 déc. : « il n'y a pas de
  // micro-interaction ») — le bouton dit « Enregistré », la feuille redescend, puis la vignette de la maison fait un petit bond (et pétille si le style a changé)
  const [hopMaison, setHopMaison] = useState(0)
  const vignette = useRef<HTMLSpanElement>(null)
  // à quoi mon compte est relié (Apple, Google) : components/compteSheet.tsx
  const [compte, setCompte] = useState<Compte | null>(null)
  // Mon compte, sans bannière (la relecture du 6 déc.) : le compte supprimé, un souci, tout se dit dans la feuille
  const [compteSupprime, setCompteSupprime] = useState(false)
  const [souciCompte, setSouciCompte] = useState<{ texte: string; n: number } | null>(null)
  const direSouci = (e: unknown) => (warn(), setSouciCompte((x) => ({ texte: errorText(e), n: (x?.n ?? 0) + 1 })))
  const fermerCompte = () => (setSheet(null), setSouciCompte(null))
  const [period, setPeriod] = useState<'an' | 'mois'>('an')
  const sansTelephone = members.filter((m) => !m.user_id).length
  const places = Math.max(0, PLAN_LIMITS[family.plan] - (members.length - sansTelephone))
  const allDecos = state.houseItems.length >= DECOS.length

  useEffect(() => {
    api.compte().then((c) => {
      setCompte(c)
      // relié avant que ce téléphone sache s'en souvenir
      if (c.fournisseur && lireDernier()?.chez !== c.fournisseur) garderDernier({ chez: c.fournisseur, prenom: me.display_name, avatar: me.avatar, maison: family.name, type: family.house_type, responsable: me.role === 'responsable' })
    }).catch(() => undefined)
  }, [api]) // eslint-disable-line react-hooks/exhaustive-deps
  const admin = me.role === 'responsable', reponds = accepteDemandes(me, family, members)

  const [pays, setPays] = useState(() => paysConfirme() ?? paysDuTelephone())
  const [section, setSectionEtat] = useState<'proches' | 'maison' | 'reglages'>(revientAuxReglages() ? 'reglages' : 'proches')
  // changer d'onglet (la relecture du 6 déc.) : la page arrive du côté de l'onglet touché, en glissant
  const [sens, setSens] = useState<'avance' | 'recule' | null>(null)
  const ORDRE_SECTIONS = ['proches', 'maison', 'reglages'] as const
  const setSection = (s: 'proches' | 'maison' | 'reglages') => {
    if (s === section) return
    setSens(ORDRE_SECTIONS.indexOf(s) > ORDRE_SECTIONS.indexOf(section) ? 'avance' : 'recule')
    setSectionEtat(s)
  }
  // la notification « Quelqu'un frappe à la porte ! » (Elisa, 21 déc.) : Réglages, et les demandes en attente
  // ouvertes d'office, pour accepter ou refuser d'un toucher (App.tsx relit d'abord les demandes)
  useEffect(() => {
    const ouvrirDemandes = () => {
      let cle: string | null = null
      try {
        cle = sessionStorage.getItem('nidoo.ouvrir-demandes')
        sessionStorage.removeItem('nidoo.ouvrir-demandes')
      } catch { /* rien */ }
      if (!cle) return
      setSens(null)
      setSectionEtat('reglages')
      if (reponds) setSheet('demandes')
    }
    ouvrirDemandes()
    window.addEventListener('nidoo-ouvrir-demandes', ouvrirDemandes)
    return () => window.removeEventListener('nidoo-ouvrir-demandes', ouvrirDemandes)
  }, [reponds])
  // un proche qui vient d'arriver (un enfant ajouté, une demande acceptée) : sa ligne s'allume un instant
  // (une autre maison qu'on ouvre : ses membres ne « viennent » pas d'arriver)
  const connus = useRef({ maison: family.id, ids: new Set(members.map((m) => m.id)) })
  const [arrives, setArrives] = useState<string[]>([])
  useEffect(() => {
    if (connus.current.maison !== family.id) {
      connus.current = { maison: family.id, ids: new Set(members.map((m) => m.id)) }
      return
    }
    const nouveaux = members.filter((m) => !connus.current.ids.has(m.id)).map((m) => m.id)
    for (const m of members) connus.current.ids.add(m.id)
    if (!nouveaux.length) return
    setArrives((a) => [...a, ...nouveaux])
    window.setTimeout(() => setArrives((a) => a.filter((id) => !nouveaux.includes(id))), 1800)
  }, [members, family.id])
  const [petit, setPetit] = useState<Petit | null>(null)
  const [humeurDe, setHumeurDe] = useState<Member | null>(null)
  const [allergiesDe, setAllergiesDe] = useState<Member | null>(null)
  const [habitudesDe, setHabitudesDe] = useState<Member | null>(null)
  // ce que propose quelqu'un à qui la fiche est confiée : on la vérifie, puis on revient à « Gérer les partages »
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
  const apresFiche = (m: Member) => { if (suggestion) (setSuggestion(null), setPartage({ de: m, quoi: 'gerer' })); else if (m.id !== me.id) setProcheId(m.id) }
  const [partage, setPartage] = useState<{ de: Member; quoi: 'gerer' | 'nouveau' } | null>(null)
  // la notification « Papa a ouvert la fiche » : « Gérer les partages » de cet enfant
  useEffect(() => {
    const f = () => {
      let id: string | null = null
      try { id = sessionStorage.getItem('nidoo.ouvrir-partages'); sessionStorage.removeItem('nidoo.ouvrir-partages') } catch { /* rien */ }
      const de = id && state.members.find((m) => m.id === id)
      if (de) (setProcheId(null), setPartage({ de, quoi: 'gerer' }))
    }
    f()
    window.addEventListener('nidoo-ouvrir-partages', f)
    return () => window.removeEventListener('nidoo-ouvrir-partages', f)
  }, [state.members])

  const [procheId, setProcheId] = useState<string | null>(null)
  const [aBloquer, setABloquer] = useState<Member | null>(null)
  // un enfant qui a une autre maison (Elisa, 24 déc.) : seulement si la base sait relier
  const deux = useDeux()
  const [deuxId, setDeux] = useState<string | null>(null)
  const copiesDeux = useCopiesDeux(), [historiques, setHistoriques] = useState(false)
  // (un autre parent de la maison garde le planning de cet enfant pour lui : rien ne s'affiche)
  const relierPossible = (m: Member) => deux.possible && !estGrand(m) && !deux.caches.includes(m.id)
  // « Garde alternée », dans Mes maisons : la page n'était qu'au fond de la fiche de l'enfant (regard UI UX, 26 déc.)
  const [quelEnfant, setQuelEnfant] = useState(false)
  const petits = members.filter((m) => !m.user_id && relierPossible(m)), relies = petits.filter((m) => deux.liste.some((x) => x.enfant === m.id)), autres = petits.filter((m) => !relies.includes(m))
  const [recherche, setRecherche] = useState('')
  const proche = members.find((m) => m.id === procheId)
  const q = texteRecherche(recherche)
  const visibles = [me, ...members.filter((m) => m.id !== me.id)].filter((m) => texteRecherche(m.display_name).includes(q))

  const retirerPetit = async (m: Member) => {
    if (!(admin || m.managed_by === me.id)) return
    const ok = await confirmer({ title: `Retirer ${m.display_name} de la maison ?`, message: 'Son personnage quittera le jardin.', confirm: 'Retirer', destructive: true })
    if (ok) void run((a) => a.removeMember(m.id))
  }

  const changerRole = useRole()
  const manage = async (m: Member) => {
    if (!admin || !m.user_id || m.id === me.id) return
    const boss = m.role === 'responsable'
    const i = await choisir({
      title: m.display_name,
      message: boss ? 'Un responsable gère les invitations et les demandes pour rejoindre la maison.' : 'Membre de la maison.',
      // (Elisa, 27 déc. : « pouvoir retirer et bloquer aussi ») : ceux qui répondent aux demandes ; jamais la personne qui l'a créée
      actions: [{ label: boss ? 'Retirer le rôle de responsable' : 'Donner le rôle de responsable' }, { label: 'Retirer de la maison', destructive: true },
        ...(reponds && m.user_id !== family.created_by ? [{ label: 'Retirer et bloquer', destructive: true }] : [])],
    })
    if (i === 2) (setProcheId(null), setABloquer(m))
    if (i === 0) void changerRole(m)
    if (i === 1) {
      const ok = await confirmer({
        title: `Retirer ${m.display_name} de la maison ?`,
        message: 'Cette personne ne verra plus rien de la maison, et ses photos et messages seront retirés. Pour revenir, elle devra refaire une demande.',
        confirm: 'Retirer',
        destructive: true,
      })
      if (ok) void run((a) => a.removeMember(m.id))
    }
  }

  const vue = sens ? `vue-${sens}` : ''

  // ma demande pour une autre maison : le même écran d'attente qu'à l'arrivée (Elisa, 25 déc.)
  if (attente) return <div className="absolute inset-0 z-40"><Waiting id={attente} retour={() => setAttente(null)} /></div>
  if (sheet === 'ajouter') {
    return (
      <div className="absolute inset-0 z-40">
        <Onboarding onCancel={() => setSheet(null)} />
      </div>
    )
  }

  return (
    <>
      <Screen
        principal
        title="Compte"
        leading={retour && <BoutonRetour retour={retour} />}
        trailing={<BoutonUrgences onClick={() => demanderUrgences('appeler')} />}
        // le titre de la barre à côté de « ‹ Accueil », pas dessous (sur un petit écran ils se chevauchaient)
        barreClasse={retour ? 'left-[126px] right-[126px]' : 'left-5 right-[140px] text-left!'}
        pose={false}
        tete={<div className="mx-4 mt-1.5"><Segments passage value={section} onChange={setSection} options={[{key:'proches',label:'Mes proches'},{key:'maison',label:'Mes maisons'},{key:'reglages',label:'Réglages'}]} /></div>}
      >
        {/* (dans Réglages, la ligne « Demandes en attente » le dit déjà : pas deux fois de suite) */}
        {reponds && section !== 'reglages' && state.requests.length > 0 && (
          <div className="mx-4 mb-3">
            <button type="button" onClick={() => (select(), setSheet('demandes'))} aria-haspopup="dialog" className="presse flex min-h-14 w-full items-center gap-3 rounded-[18px] bg-[#fbefdb] px-3 py-2 text-left text-[#60451f]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/80" aria-hidden="true"><UserRoundPlus size={19} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sous font-extrabold">{state.requests.length === 1 ? '1 demande en attente' : `${state.requests.length} demandes en attente`}</span>
                <span className="block wrap-break-word text-note">{state.requests.length === 1 ? `${state.requests[0].display_name} aimerait rejoindre la maison` : nomsDemandes(state.requests)}</span>
              </span>
              <ChevronRight size={18} className="shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}
        {section === 'proches' && <div className={vue}>
        {/* une carte blanche, qui se détache du fond (Elisa, 3 déc.) ; ses deux boutons en gris neutre, texte violet */}
        <section className="mx-4 mb-3 rounded-groupe bg-carte p-4 shadow-carte" aria-labelledby="famille-active">
          <div className="flex items-center gap-3">
            <div className="h-[54px] w-[70px] shrink-0 overflow-hidden rounded-[12px]">
              <House type={family.house_type} items={[]} className="h-full aspect-auto!" bare />
            </div>
            <div className="min-w-0 flex-1">
              <h2 id="famille-active" className="wrap-break-word font-rond text-titre3 leading-tight">{familyLabel(family.name)}</h2>
              <p className="mt-1 text-note text-brume"><Nombre n={members.length} /> membre{members.length > 1 ? 's' : ''}{sansTelephone ? <>, dont <Nombre n={sansTelephone} /> sans téléphone</> : ''}</p>
            </div>
          </div>
          {/* les deux façons d'agrandir la famille, au même endroit (Elisa, 3 déc. : « Mes proches », plus pratique) :
              avant, « Ajouter un enfant ou un bébé » attendait tout en bas de la liste */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => (select(), setSheet('invitation'))} className="presse fil-outil flex min-h-12 items-center justify-center gap-1.5 rounded-[14px] bg-neutre px-2 py-2 text-center text-sous font-bold leading-tight text-teinte-fonce">
              <UserRoundPlus size={18} className="shrink-0" aria-hidden="true" />
              {/* deux lignes chacun, l'icône contre les mots (27 déc.) : « Proche sans téléphone » ne tenait pas sur une */}
              <span className="min-w-0 text-left">{admin ? <>Inviter<br />un proche</> : <>Comment inviter<br />un proche ?</>}</span>
            </button>
            <button type="button" onClick={() => (select(), setPetit(nouveauProche()))} className="presse fil-outil flex min-h-12 items-center justify-center gap-1.5 rounded-[14px] bg-neutre px-2 py-2 text-center text-sous font-bold leading-tight text-teinte-fonce">
              <Baby size={18} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 text-left">Proche sans<br />téléphone</span>
            </button>
          </div>
        </section>

        <section className="mx-4 mt-4" aria-labelledby="membres-famille">
          <h2 id="membres-famille" className="mb-2 px-1 font-rond text-titre3">Membres de la maison</h2>
          {(members.length >= 9 || q) && (
            <div className="-mx-4 -mb-2.5"><SearchField value={recherche} onChange={setRecherche} placeholder="Rechercher un proche" /></div>
          )}
          {visibles.length > 0 ? (
            // les membres arrivent l'un après l'autre ; un proche tout juste ajouté s'allume un instant
            <div className="cascade groupe shadow-carte">
              {visibles.map((m, index) => (
                <div key={m.id} className={`flex items-center ${index < visibles.length - 1 ? 'border-b border-trait' : ''}`}>
                <button
                  type="button"
                  onClick={() => {
                    select()
                    if (m.id === me.id) setSheet('profil')
                    else setProcheId(m.id)
                  }}
                  className={`presse-ligne ligne-glisse flex min-w-0 flex-1 items-center gap-3 pl-3.5 text-left ${arrives.includes(m.id) ? 'membre-arrive' : ''}`}
                  aria-label={m.id === me.id ? 'Modifier mon profil' : `Ouvrir la fiche ${elideDe(m.display_name)}`}
                >
                  <span className="vignette flex shrink-0"><Avatar m={m} size={42} mood /></span>
                  {/* toutes les lignes ont la même hauteur, une ligne d'infos ou pas (Elisa, 4 déc. : « l'écart entre les
                      membres n'est pas le même pour tous ») ; seul un mot d'humeur qui passe à la ligne l'allonge */}
                  <span className={`flex min-h-[66px] min-w-0 flex-1 items-center gap-2 py-2.5 pr-2`}>
                    <span className="min-w-0 flex-1">
                      <span className="block wrap-break-word text-corps font-semibold">{m.display_name}{m.id === me.id && <span className="font-normal text-brume"> (toi)</span>}</span>
                      <InfosMembre membre={m} soir={direSoir(deux.liste.find((x) => x.enfant === m.id))} />
                    </span>
                    {m.id === me.id && <IndiceModifier />}
                    {m.id !== me.id && m.user_id && <ChevronRight size={17} strokeWidth={2.5} className="fleche shrink-0 text-brume" aria-hidden="true" />}
                  </span>
                </button>
                {m.id !== me.id && !m.user_id && <div className="pr-3"><ActionModifier nom={m.display_name} onClick={() => setPetit(petitDe(m))} /></div>}
                </div>
              ))}
            </div>
          ) : <MochiVide className="groupe" petit pose="cherche" texte="Aucun proche ne correspond à cette recherche." />}
        </section>

        </div>}
        {section === 'maison' && <div className={vue}>
        {/* « Mes maisons » (Elisa, 3 déc. : « l'onglet mélange la gestion des maisons, l'abonnement et le catalogue des
            widgets ») : les maisons, puis la personnalisation, puis Famille+, en petit ; les widgets ont leur page */}
        <h2 className="sr-only">Mes maisons</h2>
        <div className="groupe mx-4 shadow-carte">
          {circles.map((c) => {
            const active = c.family.id === family.id
            return (
              <button
                key={c.family.id}
                type="button"
                onClick={() => {
                  select()
                  if (active) setSheet('maison')
                  else void open(c.family.id)
                }}
                aria-label={active ? `${familyLabel(c.family.name)}, maison active, ${members.length} membre${members.length > 1 ? 's' : ''} : la modifier` : `Ouvrir ${familyLabel(c.family.name)}`}
                className="presse-ligne ligne-glisse flex w-full items-center gap-3 pl-3.5 text-left"
              >
                <span
                  key={active ? `v${hopMaison}` : 'v'}
                  ref={active ? vignette : undefined}
                  className={`vignette h-[44px] w-[58px] shrink-0 overflow-hidden rounded-[12px] ${active && hopMaison ? 'maison-hop' : ''}`}
                  aria-hidden="true"
                >
                  <House type={c.family.house_type} items={[]} className="h-full aspect-auto!" bare />
                </span>
                <span className="flex min-h-[64px] min-w-0 flex-1 items-center gap-2 border-b border-trait py-2.5 pr-3">
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-break-word text-corps font-semibold">{familyLabel(c.family.name)}</span>
                    {active ? (
                      <span className="block text-note">
                        <span className="flex items-center gap-1 font-semibold text-vert-fonce"><Check size={14} strokeWidth={3} aria-hidden="true" /> Maison active</span>
                        <span className="block text-brume">{members.length} membre{members.length > 1 ? 's' : ''}</span>
                      </span>
                    ) : (
                      <span className="block text-note text-brume">Ouvrir cette maison</span>
                    )}
                  </span>
                  {active ? (
                    // sous le doigt, le crayon se penche, comme pour écrire
                    <IndiceModifier />
                  ) : (
                    <ChevronRight size={17} strokeWidth={2.5} className="fleche shrink-0 text-pale" aria-hidden="true" />
                  )}
                </span>
              </button>
            )
          })}
          {requests.map((r) => (
            <Row
              key={r.id}
              icon={<Clock size={17} strokeWidth={2.4} />}
              tint={r.status === 'refusee' ? '#FF3B30' : '#8E8E93'}
              label={familyLabel(r.family_name)}
              value={r.status === 'refusee' ? 'Refusée' : 'En attente'}
              onClick={() => (tap(), setAttente(r.id))}
            />
          ))}
          <Row icon={<Plus size={18} strokeWidth={2.6} />} tint="#7A5AE0" label="Ajouter une maison" hint="Un espace familial indépendant" onClick={() => setSheet('ajouter')} last />
        </div>

        {petits.length > 0 && (
          <GroupeReglages titre="Garde alternée">
            {relies.map((m, i) => <Row key={m.id} icon={<HouseIcon size={17} strokeWidth={2.4} />} tint="#4F9A73" label={`Les deux maisons ${elideDe(m.display_name)}`} hint={direDeux(deux.liste.find((x) => x.enfant === m.id), m.display_name)} onClick={() => setDeux(m.id)} last={!autres.length && i === relies.length - 1} />)}
            {autres.length > 0 && <Row icon={<HouseIcon size={17} strokeWidth={2.4} />} tint="#4F9A73" label={relies.length ? 'Ajouter un enfant' : autres.length === 1 ? `${autres[0].display_name} a deux maisons ?` : 'Un enfant a deux maisons ?'} hint="Son planning, partagé avec l’autre parent" onClick={() => (autres.length === 1 ? setDeux(autres[0].id) : setQuelEnfant(true))} last />}
          </GroupeReglages>
        )}

        <GroupeReglages titre="Personnalisation">
          <Row icon={<Sparkles size={17} strokeWidth={2.4} />} tint="#F58B5C" label="Décorer la maison et le jardin" onClick={() => setDecor(true)} />
          <Row icon={<HouseIcon size={17} strokeWidth={2.4} />} tint="#7A5AE0" label="Le style de la maison" hint={STYLE_MAISON[family.house_type]} onClick={() => setSheet('maison')} />
          <Row icon={<PawPrint size={17} strokeWidth={2.4} />} tint="#E77BA0" label="Notre compagnon" onClick={() => lieux.open({ k: 'compagnon' })} />
          <Row icon={<LayoutGrid size={16} strokeWidth={2.4} />} tint="#3FA58A" label="Mes widgets" value={String(NOMBRE_WIDGETS)} onClick={() => setSheet('catalogue')} last />
        </GroupeReglages>

        <NosLieux />

        {/* Famille+ : une carte compacte, sous la maison et sa personnalisation (avant : un grand bandeau tout en haut) */}
        <button type="button" onClick={() => (tap(), setSheet('plus'))} className="presse ligne-glisse mx-4 mt-4 flex w-[calc(100%-2rem)] items-center gap-3 rounded-groupe bg-carte p-3 text-left shadow-carte">
          <span className="vignette flex shrink-0"><Art name="picto-couronne" size={40} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-corps font-bold">Nidoo Famille+</span>
            <span className="block text-note text-brume">Jusqu’à 15 membres et plus de possibilités</span>
          </span>
          <span className="flex h-9 shrink-0 items-center rounded-full bg-teinte px-3.5 text-sous font-bold text-white">{family.plan === 'free' ? 'Découvrir' : 'Voir'}</span>
        </button>
        </div>}
        {section === 'reglages' && <div className={vue}>
        {/* (Elisa, 3 déc. : « certaines catégories mélangent des fonctionnalités qui n'ont pas le même objectif ») :
            mon profil, la sécurité, l'apparence, les notifications, mon compte, l'aide ; chaque groupe, un seul but.
            Pour les responsables, en premier : les demandes pour rejoindre la maison (où mène la notification) */}
        {admin && (
          <GroupeReglages titre="Ma maison">
            {reponds && <Row icon={<UserRoundPlus size={17} strokeWidth={2.4} />} tint="#E0892B" label="Demandes en attente" value={state.requests.length ? String(state.requests.length) : 'Aucune'} onClick={() => setSheet('demandes')} />}
            <Row icon={<ShieldCheck size={17} strokeWidth={2.4} />} tint="#7A5AE0" label="Confidentialité et sécurité" hint="Rôles, invitations et demandes d’accès" onClick={() => setSheet('securite')} last />
          </GroupeReglages>
        )}
        <GroupeReglages titre="Mon profil">
          <Row icon={<UserRound size={17} strokeWidth={2.4} />} label="Mon personnage" value={me.display_name} onClick={() => setSheet('profil')} />
          <MonAnniversaireRow onClick={() => setSheet('anniversaire')} />
          <Row icon={<Nounours size={17} strokeWidth={2.2} />} tint="#E0892B" label="Mes petites habitudes" onClick={() => setHabitudesDe(me)} />
          <Row icon={<Phone size={16} strokeWidth={2.4} />} tint="#34C759" label="Mon numéro" value={me.telephone ? numeroAvecDrapeau(me.telephone) : 'Ajouter'} onClick={() => setSheet('numero')} last />
        </GroupeReglages>
        <GroupeReglages titre="Langue et pays">
          <Row icon={<Globe size={17} strokeWidth={2.4} />} tint="#3B82C4" label="Langue" value={<span translate="no">{nomLangue()}</span>} onClick={() => setSheet('langue')} />
          <Row icon={<Flag size={16} strokeWidth={2.4} />} tint="#4F9A73" label="Pays" value={pays.nom} onClick={() => setSheet('pays')} last={!admin} />
          {admin && <Row icon={<Coins size={17} strokeWidth={2.4} />} tint="#C98A1B" label="Monnaie" value={<MaMonnaie />} onClick={() => setSheet('monnaie')} last />}
        </GroupeReglages>
        <GroupeReglages titre="Urgences et données">
          <Row icon={<HeartPulse size={17} strokeWidth={2.4} />} tint="#E5484D" label="Contacts d’urgence" value={nbContacts ? String(nbContacts) : 'Ajouter'} onClick={() => setSheet('contacts')} />
          {copiesDeux.copies.length > 0 && <Row icon={<History size={17} strokeWidth={2.4} />} tint="#4F9A73" label={copiesDeux.copies.length > 1 ? 'Historiques de garde' : 'Historique de garde'} hint="D’un planning partagé supprimé" onClick={() => setHistoriques(true)} />}
          <Row icon={<Share size={17} strokeWidth={2.4} />} tint="#F0764A" label="Exporter mes données" hint="L’agenda, les courses, les tâches" onClick={() => setSheet('exporter')} />
          <Row icon={<ShieldCheck size={17} strokeWidth={2.4} />} tint="#7A5AE0" label="Confidentialité" onClick={() => setSheet('confidentialite')} last />
        </GroupeReglages>
        <GroupeReglages titre="Apparence et accessibilité">
          <ConfortRows />
          <SonsRow />
        </GroupeReglages>
        <GroupeReglages titre="Notifications et rappels">
          <NotificationsRow onClick={() => setSheet('notifications')} />
          <RappelRow />
          {agendaPossible() && <AgendaRow onClick={() => setSheet('agenda')} />}
          <DirectRow />
          {WIDGETS && <Row icon={<LayoutGrid size={16} strokeWidth={2.4} />} tint="#8E6FF0" label="Widgets" hint="Ta famille sur l’écran d’accueil" onClick={() => setSheet('widgets')} />}
          {siriPossible() && <Row icon={<Mic size={17} strokeWidth={2.4} />} tint="#C2569B" label="Dis Siri" hint="Ajouter en parlant, sans ouvrir Nidoo" onClick={() => setSheet('siri')} />}
        </GroupeReglages>
        {/* « Gestion du compte » ouvre une fenêtre : quitter la maison, supprimer son compte */}
        <GroupeReglages titre="Mon compte">
          {api.mode === 'supabase' && <Row icon={<KeyRound size={16} strokeWidth={2.4} />} tint="#7A5AE0" label="Sauvegarder mon compte" value={compte?.fournisseur ? NOMS[compte.fournisseur] : undefined} onClick={() => setSheet('compte')} />}
          <Row icon={<UserCog size={17} strokeWidth={2.4} />} tint="#8E8AA3" label="Gestion du compte" onClick={() => setSheet('gestion')} last />
        </GroupeReglages>
        <GroupeReglages titre="Aide et informations">
          <Row icon={<CircleHelp size={17} strokeWidth={2.4} />} tint="#F58B5C" label="Comment ça marche" onClick={onGuide} />
          <Row icon={<Share size={17} strokeWidth={2.4} />} tint="#7A5AE0" label="Partager un lien vers Nidoo" onClick={() => setSheet('partagerLien')} />
          <MiseAJourRow />
          <Row icon={<Info size={17} strokeWidth={2.4} />} tint="#8E8AA3" label="À propos de Nidoo" onClick={() => setSheet('apropos')} last />
        </GroupeReglages>
        {api.mode === 'local' && (
          <div className="mx-4 mb-3 mt-5 rounded-[16px] bg-peche-doux px-4 py-3">
            <p className="text-note">
              <span className="font-semibold">Mode démo.</span> Cette maison vit uniquement sur cet appareil, avec des proches fictifs pour essayer.
            </p>
            {api.demoDecos && (
              <button
                onClick={() => run((a) => a.demoDecos!(family.id, !allDecos)).then((ok) => ok && success())}
                className="presse mt-2.5 min-h-11 rounded-full bg-white px-4 text-sous font-semibold text-peche-fonce"
              >
                {allDecos ? 'Remettre la maison à zéro' : 'Débloquer toutes les décorations'}
              </button>
            )}
          </div>
        )}

        <VersionNidoo />
        </div>}
      </Screen>

      {sheet === 'invitation' && <InvitationFamille places={places} onClose={() => setSheet(null)} onContacter={(id) => {
        setSheet(null)
        setDessin({ to: id })
      }} />}
      {sheet === 'demandes' && reponds && <DemandesSheet places={places} onClose={() => setSheet(null)} onBienvenue={(id) => (setSheet(null), setDessin({ to: id }))} />}
      {sheet === 'securite' && admin && <SecuriteMaisonSheet onClose={() => setSheet(null)} onCode={() => setSheet('invitation')} />}
      {proche && (
        <Sheet title={proche.display_name} basCompact onClose={() => setProcheId(null)}
          footer={!proche.user_id && (admin || proche.managed_by === me.id) ? (
            <button type="button" className="presse flex min-h-11 w-full items-center justify-center gap-2 rounded-[16px] bg-[#FDECEB] px-3 py-2 text-center text-sous font-semibold text-[#B3261E]"
              onClick={() => { tap(); void retirerPetit(proche) }}>
              <Trash2 size={19} strokeWidth={2.3} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 wrap-break-word">{`Retirer ${proche.display_name} de la maison`}</span>
            </button>
          ) : undefined}>
          {/* la fiche d'un proche (Elisa, 21 déc. : « de manière plus ui ux ») : son personnage en grand, puis son humeur du
              jour, en une vraie phrase. Pas de téléphone ici (Elisa : « on est dans l'app, le téléphone c'est juste pour
              les contacts d'urgence ; nous, c'est attention ») */}
          <FicheProche membre={proche} />
          <CarteHabitudes compact membre={proche} onModifier={() => (setProcheId(null), setHabitudesDe(proche))} />
          <CarteAllergies compact membre={proche} onModifier={() => (setProcheId(null), setAllergiesDe(proche))} />
          <LignePartages compact membre={proche} onOuvrir={(quoi) => (setProcheId(null), setPartage({ de: proche, quoi }))} />
          {proche.user_id && <Btn className="mt-4" onClick={() => (setProcheId(null), setDessin({ to: proche.id }))}>
            <Heart size={18} aria-hidden="true" /> Lui envoyer une petite attention
          </Btn>}
          {!proche.user_id && (
            <>
            <div className="groupe mt-2 shadow-carte">
              {relierPossible(proche) && <Row icon={<HouseIcon size={17} strokeWidth={2.4} />} label="Ses deux maisons" hint={deux.liste.some((x) => x.enfant === proche.id) ? direDeux(deux.liste.find((x) => x.enfant === proche.id), proche.display_name) : 'Gérer son planning de garde'} onClick={() => (setProcheId(null), setDeux(proche.id))} />}
              <Row icon={<Smile size={17} strokeWidth={2.4} />} tint="#E3A008" label="Partager son humeur" onClick={() => (setProcheId(null), setHumeurDe(proche))} />
              <Row icon={<Palette size={17} strokeWidth={2.4} />} tint="#E77BA0" label="Personnaliser son personnage" onClick={() => (setProcheId(null), setPetit(petitDe(proche)))} last />
            </div>
            </>
          )}
          {admin && proche.user_id && <Btn kind="gris" className="mt-2" onClick={() => void manage(proche)}>Gérer sa place dans la maison</Btn>}
        </Sheet>
      )}
      {aBloquer && <BloquerMembreSheet membre={aBloquer} onClose={() => setABloquer(null)} />}
      {quelEnfant && (
        <Sheet title="Quel enfant ?" onClose={() => setQuelEnfant(false)}>
          <div className="groupe shadow-carte">
            {autres.map((m, i) => (
              <button key={m.id} type="button" onClick={() => (tap(), setQuelEnfant(false), setDeux(m.id))} className="presse-ligne flex w-full items-center gap-3 pl-3.5 text-left">
                <Avatar m={m} size={40} />
                <span className={`flex min-h-[60px] min-w-0 flex-1 items-center gap-2 pr-3.5 ${i < autres.length - 1 ? 'border-b border-trait' : ''}`}><span className="min-w-0 flex-1 text-corps font-semibold">{m.display_name}</span><ChevronRight size={17} strokeWidth={2.5} className="shrink-0 text-pale" aria-hidden="true" /></span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {deuxId && <DeuxPage enfant={deuxId} onClose={() => setDeux(null)} />}
      {historiques && <HistoriquesDeux {...copiesDeux} onClose={() => setHistoriques(false)} />}
      {sheet === 'profil' && <PersonnageSheet onClose={() => setSheet(null)} />}
      {sheet === 'anniversaire' && <MonAnniversaireSheet onClose={() => setSheet(null)} />}
      {sheet === 'langue' && <LangueSheet onClose={() => setSheet(null)} change={revenirAuxReglages} />}
      {sheet === 'pays' && <PaysSheet pays={pays} onChoisir={(p) => (garderPays(p), setPays(p))} onClose={() => setSheet(null)} />}
      {sheet === 'monnaie' && <MonnaieSheet onClose={() => setSheet(null)} />}
      {sheet === 'numero' && <MonNumeroSheet onClose={() => setSheet(null)} />}

      {sheet === 'maison' && <MaisonSheet onClose={() => setSheet(null)} onSaved={(nouveauStyle) => {
        setHopMaison((n) => n + 1)
        if (nouveauStyle) window.setTimeout(() => petille(vignette.current), 120)
      }} />}

      {sheet === 'plus' && (
        <Sheet title="Famille+" onClose={() => setSheet(null)}>
          <div className="flex flex-col items-center text-center">
            <Art name="picto-couronne" size={84} />
            <p className="mt-2 font-rond text-titre1">Nidoo Famille+</p>
            <p className="mt-1 max-w-[280px] text-sous text-brume">Une personne s’abonne, toute la maison en profite.</p>
          </div>
          <div className="groupe mt-4">
            {['Jusqu’à 15 membres dans la maison', 'Tous les widgets : À venir, À faire, Attention reçue', 'Plusieurs maisons familiales'].map((f, i, all) => (
              <div key={f} className="flex items-center gap-3 pl-4">
                <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-teinte text-white"><Check size={13} strokeWidth={3.4} /></span>
                <span className={`flex-1 py-3 pr-4 text-appel ${i < all.length - 1 ? 'border-b border-trait' : ''}`}>{f}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {([['an', 'Annuel', '29,99 €', 'soit 2,50 € par mois'], ['mois', 'Mensuel', '3,99 €', 'pour tout le foyer']] as const).map(([k, label, price, hint]) => (
              <button
                key={k}
                onClick={() => {
                  select()
                  setPeriod(k)
                }}
                aria-pressed={period === k}
                className={`presse relative rounded-groupe bg-carte px-3 py-3.5 text-center ${period === k ? 'ring-2 ring-teinte' : ''}`}
              >
                {k === 'an' && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-teinte px-2.5 py-0.5 text-mini font-semibold text-white">Le plus avantageux</span>}
                <p className="text-note font-medium text-brume">{label}</p>
                <p className="font-rond text-titre2">{price}</p>
                <p className="text-legende text-brume">{hint}</p>
              </button>
            ))}
          </div>
          <Btn className="mt-4" disabled>Bientôt disponible sur l’App Store</Btn>
          <p className="mt-2.5 text-center text-legende text-brume">Sans publicité, sans revente des données familiales.</p>
        </Sheet>
      )}

      {sheet === 'widgets' && <WidgetsSheet onClose={() => setSheet(null)} />}
      {sheet === 'catalogue' && <CatalogueWidgets onClose={() => setSheet(null)} />}
      {decor && <DecorPage onClose={() => setDecor(false)} />}
      {lieux.node}
      {sheet === 'contacts' && <ContactsUrgenceSheet onChange={setNbContacts} onClose={() => setSheet(null)} />}
      {sheet === 'exporter' && <ExporterSheet onClose={() => setSheet(null)} />}
      {sheet === 'confidentialite' && <ConfidentialiteSheet onClose={() => setSheet(null)} />}
      {sheet === 'notifications' && <NotificationsSheet onClose={() => setSheet(null)} />}
      {sheet === 'agenda' && <AgendaTelephoneSheet onClose={() => setSheet(null)} />}
      {sheet === 'siri' && <SiriSheet onClose={() => setSheet(null)} onAgenda={() => setSheet('agenda')} />}
      {sheet === 'apropos' && <AProposSheet onClose={() => setSheet(null)} />}
      {sheet === 'partagerLien' && <PartagerVersNidooSheet onClose={() => setSheet(null)} />}

      {sheet === 'gestion' && (
        <Sheet title="Gestion du compte" onClose={fermerCompte}>
          <div className="groupe carte-evt">
              <Row
                icon={<LogOut size={16} strokeWidth={2.4} />}
                danger
                label="Quitter cette maison"
                chevron={false}
                onClick={async () =>
                  (await confirmer({ title: `Quitter « ${familyLabel(family.name)} » ?`, message: 'Tes photos et tes messages y seront retirés.', confirm: 'Quitter la maison', destructive: true })) && run((a) => a.leave(me.id)).then((ok) => { if (ok) oublierMaison() })
                }
              />
              <Row
                icon={compteSupprime ? <Check size={16} strokeWidth={3} className="anim-pop" /> : <Trash2 size={16} strokeWidth={2.4} />}
                danger={!compteSupprime}
                tint="#34C759"
                label={compteSupprime ? 'Compte supprimé · à bientôt' : 'Supprimer mon compte'}
                chevron={false}
                last
                onClick={async () => {
                  if (compteSupprime) return
                  setSouciCompte(null)
                  const ok = await confirmer({
                    title: 'Supprimer ton compte ?',
                    message: 'Ton personnage, tes messages, tes photos et tes vocaux seront effacés de toutes tes maisons. Une maison où personne d’autre n’a l’appli sera supprimée avec. C’est définitif.',
                    confirm: 'Supprimer définitivement',
                    destructive: true,
                  })
                  if (!ok) return
                  try {
                    await api.deleteAccount()
                    oublierDernier()
                    // rien de moi ne reste sur ce téléphone : ni rappels, ni anniversaire, ni contacts d'urgence
                    await rangerRappels([])
                    oublierPerso()
                    partagerAuWidgetUrgences()
                    success()
                    setCompteSupprime(true)
                    window.setTimeout(() => window.location.reload(), 1400) // on repart sur l'écran d'accueil
                  } catch (e) {
                    direSouci(e)
                  }
                }}
              />
          </div>
          {souciCompte ? (
            <p key={souciCompte.n} role="alert" className="secoue mt-2.5 px-1 text-note font-semibold text-peche-fonce">{souciCompte.texte}</p>
          ) : (
            <p className="mt-2.5 px-1 text-note text-brume">Nidoo te demandera de confirmer ton choix.</p>
          )}
        </Sheet>
      )}
      {sheet === 'compte' && <CompteSheet compte={compte} relie={setCompte} onClose={() => setSheet(null)} />}
      {dessin && <DrawSheet to={dessin.to} onClose={() => setDessin(null)} />}
      {dessins && (
        <DrawingsSheet
          start={dessins}
          onClose={() => setDessins(null)}
          onDraw={(to) => {
            setDessins(null)
            setDessin({ to })
          }}
        />
      )}
      {petit && <PetitSheet depart={petit} onClose={() => setPetit(null)} />}
      {partage && <EspacePartages membre={partage.de} depart={partage.quoi} onFiche={(s, habitudes) => (setSuggestion(s), (habitudes ? setHabitudesDe : setAllergiesDe)(partage.de), setPartage(null))} onClose={() => (setProcheId(partage.de.id), setPartage(null))} />}
      {allergiesDe && <UrgenceSheet membre={allergiesDe} suggestion={suggestion ?? undefined} onClose={() => (apresFiche(allergiesDe), setAllergiesDe(null))} />}
      {habitudesDe && <HabitudesSheet membre={habitudesDe} suggestion={suggestion ?? undefined} onClose={() => (apresFiche(habitudesDe), setHabitudesDe(null))} />}
      {humeurDe && <MoodSheet member={humeurDe} onClose={() => setHumeurDe(null)} />}
    </>
  )
}

/** Le haut de la fiche d'un proche : son personnage, son rôle, puis son « Humeur du jour ». */
function FicheProche({ membre }: { membre: Member }) {
  const humeur = isToday(membre.mood_at) ? moodOf(membre.mood) : null
  return (
    <>
      <div className="flex items-center gap-3 px-1 py-0.5">
        <Avatar m={membre} size={48} mood />
        <p className="min-w-0 flex-1 text-sous leading-snug text-brume">
          {!membre.user_id ? (
            `${AGES[lookOf(membre.avatar, membre.id).a]} · Profil géré par un adulte`
          ) : membre.role === 'responsable' ? (
            <span className="font-semibold text-teinte-fonce"><ShieldCheck size={15} className="-mt-0.5 mr-1 inline align-middle" aria-hidden="true" />Responsable de la maison</span>
          ) : (
            'Membre de la maison'
          )}
        </p>
      </div>
      {humeur ? (
        // son humeur en grand, et le petit mot qui l'accompagne dans une bulle, comme si son visage le disait (Elisa, 27 déc. :
        // « on doit voir aussi si la personne a mis un p'tit mot sur son humeur »). Avant, il était collé derrière l'humeur, en gris.
        <section className="groupe mt-2 px-4 py-2 shadow-carte">
          <div className="flex items-center gap-3">
            <Art name={`humeur-${humeur.key}`} size={40} />
            <div className="min-w-0 flex-1">
              <h3 className="text-note text-brume">{membre.user_id ? 'Humeur du jour' : 'Son humeur du jour'}</h3>
              <p className="wrap-break-word text-titre3 font-bold leading-tight text-encre">{humeur.label}</p>
            </div>
            {membre.mood_at && <span className="shrink-0 self-start whitespace-nowrap pt-0.5 text-note text-brume">{Ago(membre.mood_at)}</span>}
          </div>
          {membre.mood_note && (
            <div className="relative mt-3 rounded-[18px] px-4 py-3" style={{ background: nuance(humeur.color, 0.84) }}>
              <span className="absolute left-[17px] top-[-6px] h-4 w-4 rotate-45 rounded-[4px]" style={{ background: nuance(humeur.color, 0.84) }} aria-hidden="true" />
              <p translate="no" className="relative wrap-break-word text-corps leading-snug text-encre">« {membre.mood_note} »</p>
            </div>
          )}
        </section>
      ) : (
        <div className="groupe mt-2 shadow-carte">
          <LigneFiche titre={membre.user_id ? 'Humeur du jour' : 'Son humeur du jour'} teinte="#E3A008" icone={<Smile size={19} strokeWidth={2.3} />} last>
            Pas encore d’humeur aujourd’hui
          </LigneFiche>
        </div>
      )}
    </>
  )
}

function LigneFiche({ titre, teinte, icone, last, children }: { titre: string; teinte: string; icone: ReactNode; last?: boolean; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 pl-4">
      <span className="mt-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]" style={{ background: nuance(teinte, 0.82), color: nuance(teinte, -0.25) }} aria-hidden="true">
        {icone}
      </span>
      <div className={`min-w-0 flex-1 py-2 pr-4 ${last ? '' : 'border-b border-trait'}`}>
        <h3 className="text-sous font-bold text-encre">{titre}</h3>
        <p className="mt-0.5 wrap-break-word text-sous leading-snug text-brume">{children}</p>
      </div>
    </div>
  )
}

function InfosMembre({ membre, fiche = false, soir }: { membre: Member; fiche?: boolean; /** un enfant qui a deux maisons : où il dort ce soir */ soir?: string | null }) {
  const humeur = isToday(membre.mood_at) ? moodOf(membre.mood) : null
  if (!fiche && membre.user_id && membre.role !== 'responsable' && !humeur) return null
  return (
    // (le point reste au bout de la ligne : il ne commence jamais la suivante)
    // une seule ligne de texte, plus de pastilles (Elisa, 11 déc. : « deux badges, ça fait trop ») : « Responsable » en
    // violet avec son bouclier, « Enfant · sans téléphone » en gris, puis l'humeur
    <span className="mt-0.5 block text-note leading-snug text-brume wrap-break-word">
      {membre.role === 'responsable' && membre.user_id && <span className="font-semibold text-teinte-fonce"><ShieldCheck size={13} className="-mt-0.5 mr-0.5 inline align-middle" aria-hidden="true" />Responsable</span>}
      {!membre.user_id && <span>{AGES[lookOf(membre.avatar, membre.id).a]}{'\u00a0'}· {soir ?? 'sans téléphone'}</span>}
      {(humeur || fiche) && (membre.role === 'responsable' && membre.user_id || !membre.user_id) && '\u00a0· '}
      {humeur ? `${humeur.label}${membre.mood_note ? `\u00a0· ${membre.mood_note}` : ''}` : fiche && 'Pas d’humeur partagée aujourd’hui'}
    </span>
  )
}

function InvitationFamille({ places, onClose, onContacter }: { places: number; onClose: () => void; onContacter: (id: string) => void }) {
  const { state, api, reload, run } = useHome()
  const { family, me, members } = state
  const admin = voitLeCode(me, family), responsable = me.role === 'responsable'
  // rien ne s'affiche en haut de l'écran (la relecture du 6 déc.) : l'invitation copiée se dit sur son bouton, un souci
  // juste dessous, en une phrase
  const [lienCopie, setLienCopie] = useState(0)
  useEffect(() => {
    if (!lienCopie) return
    const t = window.setTimeout(() => setLienCopie(0), 2200)
    return () => window.clearTimeout(t)
  }, [lienCopie])
  const [souci, setSouci] = useState<{ texte: string; n: number } | null>(null)
  const dire = (texte: string) => (warn(), setSouci((x) => ({ texte, n: (x?.n ?? 0) + 1 })))
  const responsables = members.filter((m) => m.id !== me.id && m.role === 'responsable')
  const { copie: codeCopie, vague, copier } = useCopie()
  // le code renouvelé (Elisa, 2 déc.) : ses lettres font la vague, et la ligne dessous le dit quelques secondes
  const [renouvele, setRenouvele] = useState(0)
  // le code renouvelé se dit là où on regarde (Elisa, 3 déc. : « pas de notification en haut », puis « pas de messages
  // verts ») : ses lettres font la vague, et « Nouveau code » devant l'échéance
  useEffect(() => {
    if (!renouvele) return
    const t = window.setTimeout(() => setRenouvele(0), 3200)
    return () => window.clearTimeout(t)
  }, [renouvele])
  const [action, setAction] = useState<'lien' | 'code' | null>(null)
  const enCours = useRef(false)
  const expire = codeExpire(family)
  // « 9 déc. » : court, sur la même ligne que « Renouveler »
  const echeance = new Date(family.invite_expires_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

  async function utiliserCode(mode: 'lien' | 'code') {
    if (!admin || !places || enCours.current) return
    enCours.current = true
    setAction(mode)
    setSouci(null)
    try {
      const f = await codeValable(api, family, admin, true)
      if (!f) return dire('Le code n’a pas pu être chargé. Réessaie dans un instant.')
      if (f.invite_code !== family.invite_code || f.invite_expires_at !== family.invite_expires_at) void reload().catch(() => undefined)
      if (mode === 'lien' && (await shareInvite(family.name, f.invite_code, me.display_name)) === 'copie') (success(), setLienCopie((n) => n + 1))
    } finally {
      enCours.current = false
      setAction(null)
    }
  }

  // Renouveler (Elisa, 3 déc. : « éviter la superposition de deux fenêtres ») : la question se pose dans la carte du
  // code, pas dans une fenêtre de plus par-dessus la feuille. Rien ne se grise derrière (2 déc. : « les deux boutons
  // restent appuyés ») ; pendant le renouvellement, la flèche tourne.
  const [demande, setDemande] = useState(false)
  const question = useRef<HTMLParagraphElement>(null)
  const [renouvellement, setRenouvellement] = useState(false)
  const demander = () => {
    tap()
    setDemande(true)
    window.setTimeout(() => question.current?.focus({ preventScroll: true }), 60)
  }
  async function renouveler() {
    if (enCours.current) return
    enCours.current = true
    setDemande(false)
    setRenouvellement(true)
    try {
      if (await run((a) => a.renewInvite(family.id))) {
        success()
        setRenouvele((n) => n + 1)
      }
    } finally {
      enCours.current = false
      setRenouvellement(false)
    }
  }

  return (
    // (Elisa, 2 déc., d'après la maquette qu'elle a envoyée : la maison et ses places, « Partager l'invitation », « ou »,
    // le code dans sa carte — copier à côté de lui, l'échéance et « Renouveler » dessous —, puis une seule phrase)
    <Sheet title="Inviter un proche" onClose={onClose}>
      <div className="flex items-center gap-3 rounded-groupe bg-teinte-doux p-3.5">
        <Art name={`maison-${family.house_type}`} size={48} />
        <div className="min-w-0">
          <h3 className="wrap-break-word font-rond text-titre3">{familyLabel(family.name)}</h3>
          <p className="mt-0.5 text-sous font-semibold text-teinte-fonce">
            {places ? `${places} place${places > 1 ? 's' : ''} disponible${places > 1 ? 's' : ''}` : 'Plus de place disponible'}
          </p>
        </div>
      </div>
      {!places ? (
        <p className="mt-3 rounded-[16px] bg-peche-doux px-3.5 py-3 text-sous text-peche-fonce">Une place doit se libérer avant de pouvoir accueillir un nouveau proche.</p>
      ) : admin ? (
        <>
          <Btn className="mt-4" disabled={action === 'lien'} onClick={() => void utiliserCode('lien')}>
            {/* les deux états, l'un sur l'autre : ils se fondent l'un dans l'autre, à l'aller comme au retour (Elisa, 6 déc. :
                « la transition est trop brutale ») */}
            <span className="bascule" data-on={lienCopie > 0}>
              <span className="bascule-off inline-flex items-center gap-2" aria-hidden={lienCopie > 0}><Share size={18} aria-hidden="true" /> {action === 'lien' ? 'Préparation du lien…' : 'Partager l’invitation'}</span>
              <span className="bascule-on inline-flex items-center gap-2" aria-hidden="true"><Check size={19} strokeWidth={3} /> Invitation copiée</span>
            </span>
          </Btn>
          <div aria-live="polite" className="sr-only">{lienCopie ? 'Invitation copiée' : ''}</div>
          {souci && <p key={souci.n} role="alert" className="secoue mt-2 px-1 text-center text-note font-semibold text-peche-fonce">{souci.texte}</p>}
          <div className="my-3 flex items-center gap-3 px-1" aria-hidden="true">
            <span className="h-px flex-1 bg-trait" />
            <span className="text-note text-brume">ou</span>
            <span className="h-px flex-1 bg-trait" />
          </div>
          <section className="groupe carte-evt px-4 pb-2 pt-3.5" aria-labelledby="code-famille">
            <h3 id="code-famille" className="text-note text-brume">Code d’invitation</h3>
            <div className="mt-1 flex items-center gap-3">
              <span className="relative min-w-0 flex-1">
                <LettresCode
                  code={family.invite_code}
                  vague={vague || (renouvele ? 1000 + renouvele : 0)}
                  className={`block break-all font-rond text-[30px] font-extrabold leading-[38px] tracking-[0.22em] ${expire ? 'text-pale line-through decoration-2' : ''}`}
                />
                <span className="sr-only">{expire ? `${family.invite_code}, expiré` : family.invite_code}</span>
              </span>
              {!expire && (
                <span className="relative shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      const bouton = e.currentTarget
                      setSouci(null)
                      void copier(family.invite_code, bouton).then((ok) => { if (!ok) dire('Copie impossible. Note le code pour le transmettre.') })
                    }}
                    aria-label={codeCopie ? 'Code copié' : 'Copier le code'}
                    // copié : le bouton se remplit de violet, la coche se pose (la relecture du 6 déc. : « Copié ✓ » sur place)
                    // les deux icônes l'une sur l'autre : la coche tourne et se pose, puis rend doucement la place à l'icône de copie
                    // pendant que le violet s'éclaircit (Elisa, 6 déc. : « la transition est trop brutale »)
                    className={`presse btn-fondu bascule bascule-icone h-12 w-12 rounded-[16px] ${codeCopie ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`}
                    data-on={codeCopie}
                  >
                    <Copy size={20} strokeWidth={2.3} className="bascule-off" aria-hidden="true" />
                    <Check size={21} strokeWidth={2.8} className="bascule-on" aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>
            <div aria-live="polite" className="sr-only">{codeCopie ? 'Code d’invitation copié' : ''}</div>
            {/* l'échéance, et « Renouveler » (le code renouvelé : ses lettres font la vague, « Nouveau code » devant la
                date qui change ; copié : l'icône devient une coche. Pas de bulle verte, Elisa, 3 déc.) */}
            <div className="mt-1 flex min-h-11 items-center gap-2">
              {/* « Copié » vient se poser à la place de l'échéance, puis lui rend la place en glissant : les deux sont l'une
                  sur l'autre, la ligne ne bouge pas (Elisa, 6 déc.) */}
              <p className={`bascule bascule-ligne min-w-0 flex-1 text-note ${expire ? 'font-semibold text-peche-fonce' : 'text-brume'}`} data-on={!expire && codeCopie}>
                <span className="bascule-off" aria-live="polite">
                  {expire ? 'Ce code a expiré' : renouvele ? <><span key={renouvele} className="anim-entre font-semibold text-encre">Nouveau code</span> · expire le <span key={`d${renouvele}`} className="anim-entre inline-block">{echeance}</span></> : <>Expire le {echeance}</>}
                </span>
                <span className="bascule-on inline-flex items-center gap-1 font-semibold text-teinte-fonce" aria-hidden="true">
                  <Check size={14} strokeWidth={3} /> Code copié
                </span>
              </p>
              {expire ? (
                <button type="button" className="presse -mr-1.5 flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-1.5 text-sous font-bold text-teinte-fonce" disabled={action === 'code'} onClick={() => void utiliserCode('code')}>
                  <RefreshCw size={16} aria-hidden="true" className={action === 'code' ? 'animate-spin' : ''} /> {action === 'code' ? 'Un instant…' : 'Nouveau code'}
                </button>
              ) : responsable && (
                <button
                  type="button"
                  className={`presse -mr-1.5 flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-1.5 text-sous font-bold text-teinte-fonce transition-opacity duration-200 ${demande ? 'pointer-events-none opacity-0' : 'delay-150'}`}
                  onClick={demander}
                  aria-expanded={demande}
                  aria-label={renouvellement ? 'Renouvellement du code' : 'Renouveler le code'}
                >
                  <RefreshCw size={16} aria-hidden="true" className={renouvellement ? 'animate-spin' : ''} /> Renouveler
                </button>
              )}
            </div>
            {/* la question, dans la carte (une seule fenêtre à l'écran) */}
            <Volet ouvert={demande && !expire} guider="contenu">
              <div className="mb-2.5 rounded-[18px] bg-doux px-3.5 pb-3 pt-2.5">
                <p ref={question} tabIndex={-1} className="text-sous font-bold outline-hidden">Renouveler le code ?</p>
                <p className="mt-0.5 text-note text-brume">Le code actuel ne sera plus valide. Le nouveau expirera dans 7 jours.</p>
                <div className="mt-2.5 flex gap-2">
                  <button type="button" onClick={() => (tap(), setDemande(false))} className="presse min-h-11 flex-1 rounded-full bg-carte text-sous font-semibold text-brume">
                    Annuler
                  </button>
                  <button type="button" onClick={() => void renouveler()} style={{ boxShadow: 'none' }} className="presse ios-primary min-h-11 flex-1 rounded-full text-sous font-bold text-white">
                    Renouveler
                  </button>
                </div>
              </div>
            </Volet>
          </section>
          {/* (l'icône dans la phrase : sur deux lignes, elle reste devant le premier mot) */}
          <p className="mt-3 px-2 text-center text-note text-brume">
            <ShieldCheck size={16} strokeWidth={2.3} className="mr-1.5 inline-block -translate-y-px align-middle" aria-hidden="true" />
            Chaque nouveau membre doit être accepté par un responsable.
          </p>
        </>
      ) : (
        <>
          <p className="mt-3 px-1 text-sous text-brume">Un responsable peut partager une invitation et accepter les demandes d’accès.</p>
          {responsables.length > 0 && (
            <div className="groupe mt-3">
              {responsables.map((m, i) => (
                <Row key={m.id} label={`Contacter ${m.display_name}`} last={i === responsables.length - 1} onClick={() => onContacter(m.id)} />
              ))}
            </div>
          )}
        </>
      )}
    </Sheet>
  )
}

function GroupeReglages({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      <h2 className="mx-5 mb-2 font-rond text-titre3">{titre}</h2>
      <div className="groupe mx-4 shadow-carte">{children}</div>
    </section>
  )
}

/** Une icône de réglage qui fait un petit bond quand on bascule son interrupteur (rien au premier affichage). */
function useSaut() {
  const [n, setN] = useState(0)
  return [n, () => setN((x) => x + 1)] as const
}
function Saute({ n, children }: { n: number; children: ReactNode }) {
  return <span key={n} className={`inline-flex ${n ? 'icone-saute' : ''}`}>{children}</span>
}

/** Le confort de lecture (réunion UX du 29 novembre) : tout en plus gros. */
function ConfortRows() {
  const { grand } = useConfort()
  const [sautGrand, sauterGrand] = useSaut()
  return (
    <>
      <Row
        icon={<Saute n={sautGrand}><ALargeSmall size={18} strokeWidth={2.4} /></Saute>}
        tint="#E0892B"
        label="Texte agrandi"
        hint="Plus facile à lire"
        value={<Switch on={grand} label="Texte agrandi" onChange={(v) => (sauterGrand(), reglerGrandTexte(v))} />}
      />
    </>
  )
}

/** Le rappel du soir pour la question du jour (appli iPhone, notifications autorisées). */
/** Mon anniversaire : le jour, et s'il est dans l'agenda de la famille (mon accord). */
function MonAnniversaireRow({ onClick, last }: { onClick: () => void; last?: boolean }) {
  const { state } = useHome()
  const a = monAnniversaire(state.me, state.events)
  return (
    <Row
      icon={<Cake size={17} strokeWidth={2.4} />}
      tint="#F58B5C"
      label="Mon anniversaire"
      hint={a ? (a.e ? 'Dans l’agenda de la famille' : 'Rien que pour toi') : undefined}
      value={a ? jourMois(a.mmjj) : 'Ajouter'}
      onClick={onClick}
      last={last}
    />
  )
}

function RappelRow() {
  const { state } = useHome()
  const [on, setOn] = useState(rituelActif)
  const [saut, sauter] = useSaut()
  const notifs = useNotifications()
  if (!Capacitor.isNativePlatform() || notifs !== 'oui') return null
  return (
    <Row
      icon={<Saute n={saut}><MessageCircle size={17} strokeWidth={2.4} /></Saute>}
      tint="#7A5AE0"
      label="Question du jour"
      hint={`Tous les jours à ${HEURE_QUESTION} h`}
      value={
        <Switch
          on={on}
          label="Rappel de la question du jour"
          onChange={(v) => {
            sauter()
            setOn(v)
            reglerRituel(v, state.answers.some((a) => a.member_id === state.me.id))
          }}
        />
      }
    />
  )
}

/** Les sons de la maison (gestes, compagnon, jardin) et ceux des boutons : on peut tout couper, ou seulement les boutons. */
function SonsRow() {
  const on = useSons()
  const [boutons, setBoutons] = useState(touchesActives)
  const [muet, setMuet] = useState(memeEnSilencieux)
  const [saut, sauter] = useSaut()
  return (
    <>
    <Row
      icon={<Saute n={saut}>{on ? <Volume2 size={17} strokeWidth={2.4} /> : <VolumeX size={17} strokeWidth={2.4} />}</Saute>}
      tint="#E77BA0"
      label="Sons"
      hint="Câlins, compagnon, jardin"
      value={
        <Switch
          on={on}
          label="Sons de la maison"
          onChange={(v) => {
            sauter()
            activerSons(v)
            setMuet(memeEnSilencieux())
            if (v) jouer('geste-coeur')
          }}
        />
      }
    />
    {on && (
      <Row
        icon={<Pointer size={17} strokeWidth={2.4} />}
        tint="#7050D5"
        label="Sons des boutons"
        hint="Un petit son sous le doigt"
        value={
          <Switch
            on={boutons}
            label="Sons des boutons"
            onChange={(v) => {
              activerTouches(v)
              setBoutons(v)
              if (v) touche('violet')
            }}
          />
        }
      />
    )}
    {on && silencieuxAuChoix() && (
      <Row
        icon={<BellOff size={17} strokeWidth={2.4} />}
        tint="#6D83C9"
        label="Même en mode silencieux"
        hint="Met ta musique en pause"
        value={
          <Switch
            on={muet}
            label="Même en mode silencieux"
            onChange={(v) => {
              passerLeSilencieux(v)
              setMuet(v)
              if (v) jouer('geste-coeur')
            }}
          />
        }
      />
    )}
    </>
  )
}

/** « Activé » tant que l'iPhone laisse lire le calendrier : l'accès retiré dans ses Réglages, plus rien n'arrive, et la ligne le dit
 *  (en la touchant, la feuille explique comment le redonner). */
function AgendaRow({ onClick }: { onClick: () => void }) {
  const { state } = useHome()
  const etat = useEtatAgenda(state.family.id, state.me.id)
  return <Row icon={<CalendarSync size={17} strokeWidth={2.4} />} tint="#E77BA0" label="Synchroniser mon agenda" hint={etat === 'Désactivé' ? 'À autoriser sur ton iPhone' : undefined} value={etat} onClick={onClick} />
}

/** L'activité en direct (appli iPhone, si iOS le permet) : le prochain rendez-vous s'affiche tout seul sur l'écran
 *  verrouillé et dans l'île dynamique, deux heures avant. On peut le couper ; depuis la fiche d'un événement,
 *  on peut toujours l'afficher à la main. */
function DirectRow() {
  const { state } = useHome()
  // (coupées dans les Réglages de l'iPhone, la ligne disparaissait : plus rien ne prévenait d'un événement, et rien ne le disait)
  const { possible } = useEtatDirect()
  const lu = etatDirectConnu()
  const [on, setOn] = useState(autoActif)
  const [saut, sauter] = useSaut()
  if (!lu || (!possible && !connaitLeDirect())) return null
  if (!possible) return <Row icon={<Smartphone size={17} strokeWidth={2.4} />} tint="#8E6FF0" label="Écran verrouillé" hint="À autoriser sur ton iPhone" value="Désactivé" onClick={() => { tap(); window.location.href = 'app-settings:' }} />
  return (
    <Row
      icon={<Saute n={saut}><Smartphone size={17} strokeWidth={2.4} /></Saute>}
      tint="#8E6FF0"
      label="Écran verrouillé"
      hint="Tes événements, 2 h avant"
      value={
        <Switch
          on={on}
          label="Afficher le prochain rendez-vous sur l’écran verrouillé"
          onChange={(v) => {
            sauter()
            reglerAuto(v)
            setOn(v)
            if (!v) void retirerRendezVous()
            void prevoirRendezVous(state.events, state.members, state.me.id, state.endroits)
          }}
        />
      }
    />
  )
}

/** Les notifications : autorisées ou non, et ce que NIDOO envoie (tout part de ce téléphone). */
function useEtatNotifications(): 'oui' | 'non' | 'a-demander' | 'web' {
  const r = useNotifications()
  if (!Capacitor.isNativePlatform()) return 'web'
  return r === 'oui' ? 'oui' : r === 'non' ? 'non' : 'a-demander'
}

function NotificationsRow({ onClick }: { onClick: () => void }) {
  const e = useEtatNotifications()
  return (
    <Row
      icon={<Bell size={17} strokeWidth={2.4} />}
      tint="#F5A623"
      label="Notifications"
      value={e === 'oui' ? 'Activées' : e === 'non' ? 'Désactivées' : e === 'a-demander' ? 'À activer' : undefined}
      onClick={onClick}
    />
  )
}

function NotificationsSheet({ onClose }: { onClose: () => void }) {
  const { state, api } = useHome()
  const { possible: compteAuto } = useEtatDirect()
  const compteCoupe = Capacitor.isNativePlatform() && !!etatDirectConnu() && connaitLeDirect() && (!compteAuto || !autoActif())
  const e = useEtatNotifications()
  // les notifications des proches (Elisa, 4 déc.) : ce que je veux recevoir ; null tant que la base ne les connaît pas
  const [proches, setProches] = useState<ReglagesNotifications | null>(null)
  useEffect(() => {
    if (!reglagesPushVisibles()) return
    let vivant = true
    void api.reglagesNotifications().then((r) => vivant && setProches(r)).catch(() => undefined)
    return () => {
      vivant = false
    }
  }, [api])
  const regler = (r: ReglagesNotifications) => {
    select()
    setProches(r)
    void api.reglerNotifications(r).catch(() => undefined)
  }
  const prenom = state.me.display_name
  const [rappelsTaches, setRappelsTaches] = useState(rappelsTachesActifs)
  // un enfant qui a deux maisons, un bébé dont on partage les nuits (à deux : seul, il n'y a ni tour ni relais) : ces lignes n'existent que pour ses parents
  const { liste: deux } = useDeux()
  const miens = deux.filter((x) => x.decide)
  const [maisons, setMaisons] = useState(rappelsMaisonsActifs)
  const { nuits } = useNuits()
  const bebes = (nuits?.reglages ?? []).filter((r) => r.parents.length > 1).flatMap((r) => state.members.find((m) => m.id === r.bebe_id)?.display_name ?? [])
  const enfants: { cle: string; titre: string; detail: string; on: boolean; changer: (v: boolean) => void }[] = [
    ...(proches?.cours !== undefined ? [{ cle: 'cours', titre: 'Emplois du temps', detail: 'Cours annulé, horaire ou salle modifiés', on: proches.cours, changer: (v: boolean) => regler({ ...proches, cours: v }) }] : []),
    ...(miens.length ? [{
      cle: 'maisons', titre: 'Ses deux maisons', on: maisons && proches?.maisons !== false,
      detail: `La veille d’une arrivée ou d’un départ, les vacances, et les demandes de ${[...new Set(miens.map((x) => x.autre))].join(' et ')}`,
      changer: (v: boolean) => { select(); setMaisons(v); reglerRappelsMaisons(v); void planifierRappelsMaisons(state.family.id, deux); if (proches?.maisons !== undefined) regler({ ...proches, maisons: v }) },
    }] : []),
    ...(bebes.length && proches?.nuits !== undefined ? [
      { cle: 'nuits', titre: `Les nuits ${elideDe(nomsDe(bebes.map((prenom) => ({ prenom }))))}`, detail: 'Le soir, qui veille en premier, et quand vos tours ou vos heures changent', on: proches.nuits, changer: (v: boolean) => regler({ ...proches, nuits: v }) },
      ...(proches.nuits ? [{ cle: 'relais', titre: 'Au moment du relais', detail: 'Ton iPhone sonne la nuit, quand c’est ton tour', on: !!proches.relais, changer: (v: boolean) => regler({ ...proches, relais: v }) }] : []),
    ] : []),
  ]
  const ce: { titre: string; detail: string }[] = [
    { titre: 'Question du jour', detail: `Tous les jours à ${HEURE_QUESTION} h, si tu l’as gardée` },
    { titre: 'Minuteurs de recette', detail: 'Quand c’est l’heure de sortir le plat' },
    { titre: 'Rappels de tâches', detail: 'À 9 h, le jour limite des tâches qui te reviennent' },
  ]
  return (
    <Sheet title="Gérer tes notifications" onClose={onClose}>
      <div className="groupe flex items-start gap-3 p-4 shadow-carte">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${e === 'oui' ? 'bg-vert-doux text-vert-fonce' : 'bg-[#FFF1DA] text-[#A86B08]'}`} aria-hidden="true">
          {e === 'oui' ? <Check size={20} strokeWidth={3} /> : e === 'non' ? <BellOff size={19} strokeWidth={2.4} /> : <Bell size={19} strokeWidth={2.4} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-corps font-bold">
            {/* les textes d'Elisa (26 déc.) */}
            {e === 'oui' ? 'Notifications activées' : e === 'non' ? 'Notifications désactivées' : e === 'a-demander' ? 'Notifications à activer' : 'Dans l’appli iPhone'}
          </p>
          <p className="mt-0.5 text-note text-brume">
            {e === 'non' ? 'Pour ne rien manquer de la vie de ta maison, réactive les notifications dans les réglages de ton iPhone.' : e === 'web' ? 'Tu recevras les notifications dans l’app Nidoo sur iPhone.' : 'Tu peux les désactiver à tout moment dans les réglages de ton iPhone.'}
          </p>
          {e === 'non' && (
            <a href="app-settings:" onClick={() => tap()} className="presse mt-2.5 inline-flex min-h-11 items-center rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce">Ouvrir les réglages</a>
          )}
          {e === 'a-demander' && (
            <button
              type="button"
              onClick={async () => {
                tap()
                const r = await demanderNotifications()
                if (r === 'oui') (success(), void premiereNotification(prenom))
              }}
              className="presse mt-2.5 inline-flex min-h-11 items-center rounded-full bg-teinte px-4 text-sous font-bold text-white"
            >
              Activer les notifications
            </button>
          )}
        </div>
      </div>
      <h3 className="mb-2 mt-5 px-1 font-rond text-titre3">Ce que Nidoo t’envoie</h3>
      <div className="groupe shadow-carte">
        {ce.map((c, i) => (
          <div key={c.titre} className={`flex items-center gap-3 px-4 py-3 ${i < ce.length - 1 ? 'border-b border-trait' : ''}`}>
            <div className="min-w-0 flex-1">
              <p className="text-corps font-semibold">{c.titre}</p>
              <p className="text-note text-brume">{c.detail}</p>
            </div>
            {c.titre === 'Rappels de tâches' && (
              <Switch on={rappelsTaches} label="Rappels de tâches" onChange={(v) => { setRappelsTaches(v); reglerRappelsTaches(v); void planifierRappelsTaches(state.family.id, state.items, state.me.id) }} />
            )}
          </div>
        ))}
      </div>
      {proches && (
        <>
          <h3 className="mb-2 mt-5 px-1 font-rond text-titre3">Quand un proche…</h3>
          <div className="groupe shadow-carte">
            <div className="flex items-center gap-3 border-b border-trait px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-corps font-semibold">Te confie une tâche</p>
                <p className="text-note text-brume">La tâche s’affiche sur ton iPhone, même l’appli fermée</p>
              </div>
              <Switch on={proches.taches} label="Quand un proche te confie une tâche" onChange={(v) => regler({ ...proches, taches: v })} />
            </div>
            {proches.gestes !== undefined && (
              <div className="flex items-center gap-3 border-b border-trait px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-corps font-semibold">Te fait un câlin</p>
                  <p className="text-note text-brume">Un câlin, un bisou, un petit mot, une photo pour toi</p>
                </div>
                <Switch on={proches.gestes} label="Quand un proche te fait un câlin" onChange={(v) => regler({ ...proches, gestes: v })} />
              </div>
            )}
            <div className={`flex items-center gap-3 px-4 py-3 ${proches.jeux !== undefined ? 'border-b border-trait' : ''}`}>
              <div className="min-w-0 flex-1">
                <p className="text-corps font-semibold">Te répond</p>
                <p className="text-note text-brume">Un commentaire sur ta publication, une réponse à ton commentaire</p>
              </div>
              <Switch on={proches.reponses} label="Quand un proche te répond" onChange={(v) => regler({ ...proches, reponses: v })} />
            </div>
            {/* les jeux, chacun son réglage (26 déc.) : une partie en direct attend tout de suite ; le mot mystère revient plusieurs fois par jour */}
            {proches.jeux !== undefined && (
              <>
                <div className="flex items-center gap-3 border-b border-trait px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-corps font-semibold">T’invite à jouer</p>
                    <p className="text-note text-brume">Une partie en direct, à rejoindre tout de suite</p>
                  </div>
                  <Switch on={proches.jeux} label="Quand un proche t’invite à jouer" onChange={(v) => regler({ ...proches, jeux: v })} />
                </div>
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-corps font-semibold">Joue au mot mystère</p>
                    <p className="text-note text-brume">Le premier mot du jour, puis à chaque essai</p>
                  </div>
                  <Switch on={proches.mot !== false} label="Quand un proche joue au mot mystère" onChange={(v) => regler({ ...proches, mot: v })} />
                </div>
              </>
            )}
          </div>
        </>
      )}
      {enfants.length > 0 && (
        <>
          <h3 className="mb-2 mt-5 px-1 font-rond text-titre3">Pour les parents</h3>
          <div className="groupe shadow-carte">
            {enfants.map((x, i) => (
              <div key={x.cle} className={`flex items-center gap-3 px-4 py-3 ${i < enfants.length - 1 ? 'border-b border-trait' : ''}`}>
                <div className="min-w-0 flex-1">
                  <p className="text-corps font-semibold">{x.titre}</p>
                  <p className="text-note text-brume">{x.detail}</p>
                </div>
                <Switch on={x.on} label={x.titre} onChange={x.changer} />
              </div>
            ))}
          </div>
        </>
      )}
      <p className="mt-2 px-1 text-note text-brume">{compteCoupe ? 'Un événement n’envoie pas de notification, et son compte à rebours est désactivé\u00a0: rien ne te préviendra. Réactive «\u00a0Écran verrouillé\u00a0» dans tes réglages. ' : 'Un événement n’envoie pas de notification : son compte à rebours s’affiche sur l’écran verrouillé, 2\u00a0h avant. '}{proches ? `Le reste des nouvelles (${proches.gestes === undefined ? 'câlins, humeurs, photos' : 'humeurs, publications du fil'}) se découvre en ouvrant l’appli.` : 'Les nouvelles de la famille (messages, câlins, tâches) se découvrent en ouvrant l’appli.'}</p>
    </Sheet>
  )
}

/** « Mettre Nidoo à jour » (Elisa, 14 déc. : « un bouton pour récupérer la dernière version à chaque fois ») : un
 *  toucher cherche la dernière version, la télécharge et l'installe tout de suite ; la ligne dit où on en est, et
 *  de quand date la version qu'on a. */
function MiseAJourRow() {
  const [etape, setEtape] = useState<'repos' | 'cherche' | 'installe'>('repos')
  const [dit, setDit] = useState('')
  const e = etatMaj()
  const DIRE: Record<string, string> = {
    ajour: 'C’est déjà la dernière version.',
    appli: 'La nouvelle version demande une appli plus récente (TestFlight).',
    horsligne: 'Pas de réseau pour l’instant.',
    rate: 'Impossible de joindre le site pour l’instant. Réessaie dans un moment.',
  }
  return (
    <Row
      icon={<RefreshCw size={16} strokeWidth={2.5} className={etape === 'repos' ? '' : 'animate-spin motion-reduce:animate-none'} />}
      tint="#5BB98C"
      label={etape === 'cherche' ? 'Recherche de la dernière version…' : etape === 'installe' ? 'Installation…' : 'Mettre Nidoo à jour'}
      hint={dit || `Ta version : celle du ${dateVersion(e.version).replace(' ', ' à ')}`}
      chevron={false}
      onClick={async () => {
        if (etape !== 'repos') return
        tap()
        setDit('')
        setEtape('cherche')
        const r = await mettreAJour((x) => setEtape(x))
        // installée : la page se recharge sur la nouvelle version, la ligne reste sur « Installation… »
        if (r === 'installe') return
        if (r === 'ajour') success()
        setEtape('repos')
        setDit(DIRE[r] ?? '')
      }}
    />
  )
}

/** Le mode développeur : la version technique (date, commit), seulement pour qui la cherche. */
const CLE_DEV = 'nidoo.dev'
const modeDev = () => {
  try {
    return localStorage.getItem(CLE_DEV) === '1'
  } catch {
    return false
  }
}

/** À propos de NIDOO : la version ; « Chercher une mise à jour » (appli iPhone) ; cinq touchers sur la version
 *  montrent le détail technique (le mode développeur). */
function AProposSheet({ onClose }: { onClose: () => void }) {
  const [e, setE] = useState(etatMaj)
  const [cherche, setCherche] = useState(false)
  const [dit, setDit] = useState('')
  const [dev, setDev] = useState(modeDev)
  const touchers = useRef(0)
  const DIRE: Record<string, string> = {
    'à jour': 'C’est la dernière version.',
    prête: 'Installation de la mise à jour…',
    'appli à mettre à jour': 'La nouvelle version demande une appli plus récente (TestFlight).',
    'vérification ratée': 'Impossible de joindre le site pour l’instant.',
    'hors ligne': 'Pas de réseau pour l’instant.',
  }
  const basculerDev = () => {
    touchers.current += 1
    if (touchers.current < 5) return
    touchers.current = 0
    const oui = !dev
    try {
      if (oui) localStorage.setItem(CLE_DEV, '1')
      else localStorage.removeItem(CLE_DEV)
    } catch {
      /* pour cette fois */
    }
    success()
    setDev(oui)
  }
  return (
    <Sheet title="À propos de Nidoo" onClose={onClose}>
      <div className="flex flex-col items-center pb-2 pt-1 text-center">
        <img src="./icon-512.png" alt="" width={72} height={72} className="h-[72px] w-[72px] rounded-[18px] shadow-carte" draggable={false} />
        <p className="mt-3 font-rond text-titre2">Nidoo</p>
        <button type="button" onClick={basculerDev} className="mt-0.5 min-h-8 px-3 text-sous text-brume">Version {VERSION_APPLI}</button>
        <p className="mt-1 text-note text-brume">Sans publicité, sans revente de données</p>
      </div>
      {e.branchee && (
        <div className="groupe mt-3 shadow-carte">
          <button
            type="button"
            disabled={cherche}
            onClick={async () => {
              tap()
              setCherche(true)
              // comme « Mettre Nidoo à jour » dans les réglages : trouvée, elle s'installe tout de suite
              const m = await mettreAJour()
              if (m === 'installe') return setDit(DIRE['prête'])
              const r = m === 'ajour' ? 'à jour' : m === 'appli' ? 'appli à mettre à jour' : m === 'horsligne' ? 'hors ligne' : 'vérification ratée'
              setE(etatMaj())
              setDit(DIRE[r] ?? '')
              setCherche(false)
            }}
            className="presse-ligne flex min-h-[52px] w-full items-center gap-3 px-4 text-left"
          >
            <RefreshCw size={18} strokeWidth={2.4} className={`shrink-0 text-teinte ${cherche ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
            <span className="min-w-0 flex-1 text-corps">{cherche ? 'Recherche…' : 'Chercher une mise à jour'}</span>
          </button>
        </div>
      )}
      {dit && <p role="status" className="mt-2 px-1 text-center text-note text-brume">{dit}</p>}
      {dev && (
        <p className="anim-entre mt-4 px-1 text-center text-legende text-brume">
          Mode développeur · version du {dateVersion(e.version)} · {e.commit}
          {e.prete ? ` · celle du ${dateVersion(e.prete)} s’installera au prochain lancement` : ''}
        </p>
      )}
    </Sheet>
  )
}

/** En bas des réglages : simple ; le détail technique est dans « À propos de NIDOO ». */
function VersionNidoo() {
  return (
    <div className="mt-6 pb-2 text-center text-legende text-brume">
      <p>Nidoo · Sans publicité, sans revente de données</p>
      <p className="mt-1">Version {VERSION_APPLI}</p>
    </div>
  )
}
