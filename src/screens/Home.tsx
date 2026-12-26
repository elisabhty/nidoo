import { CalendarDays, ChevronRight, HeartPlus, Moon, Sun, Sunrise, Sunset, UserRoundPlus, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DefisDuJour, QuestionSheet } from '../components/defis'
import { BoiteFortuneCookies } from '../components/BoiteFortuneCookies'
import { autreMaison, CarteDeux, DeuxPage, RejoindreDeux, useLoin } from '../components/deuxMaisons'
import { oublierEnfant, useEnfantRecu } from '../lib/enfantRecu'
import { MotPage } from '../components/motmystere'
import { pettedToday, useCare, usePet } from '../components/care'
import { DecorPage, GoneSheet, useGone } from '../components/decor'
import { DrawingsSheet, useUnseenDrawings } from '../components/drawing'
import { DrawSheet } from '../components/planche'
import { HousePhotosSheet } from '../components/housePhotos'
import { PetitSheet, type Petit } from '../components/petit'
import { housePhotoSlots, housePhotoSources } from '../lib/housePhotos'
import House, { type HouseScene } from '../components/House'
import { myTurns } from '../components/jeux'
import { useLieux, type Lieu } from '../components/lieux'
import { PetFigure } from '../components/pet'
import { PreparatifsSheet } from '../components/preparatifsEvenement'
import { ComposeSheet, EventDetailSheet, EventIcon, EventSheet, MoodSheet, ThoughtSheet } from '../components/sheets'
import { MonAnniversaireSheet } from '../components/monAnniversaire'
import { anniversaireAujourdhui } from '../lib/feteMaison'
import { naissanceProfil } from '../lib/naissance'
import { CarteDuMoment, type ActionMoment } from '../components/carteDuMoment'
import { BilanSemaine, useArriveeDuDimanche, useBilan } from '../components/bilanSemaine'
import { PersonnageSheet, WidgetsSheet } from '../components/monPersonnage'
import { useConfort, reglerModeSimple } from '../lib/confort'
import { surRituel } from '../lib/rituels'
import { StarsSheet } from '../components/stars'
import { Smiley } from '../components/Smiley'
import { Art, Avatar, choisir, Etoiles, montrerDans } from '../components/ui'
import { LigneUrgences } from '../components/urgences'
import { SceneAccueilPanda } from '../components/scenesAccueil'
import { marquerScene, momentDejaMontre, sceneAccueil, sceneVue, type SceneAccueil } from '../lib/scenesAccueil'
import { challengeOfDay, MOODS, nextStage, petStage } from '../lib/data'
import { demanderUrgences, demanderInviter, demanderOrganiser, useDemandeCompagnon, useDemandeNuits, useDemandePhoto } from '../lib/demandes'
import { attentionsEnAttente } from '../lib/attentions'
import { feel, select, tap } from '../lib/haptic'
import { shareInvite } from '../lib/share'
import { codeValable, voitLeCode } from '../lib/invitation'
import { homeStories } from '../lib/homeStories'
import { progressionParEvenement, textePreparatifs } from '../lib/lienTaches'
import { GAMES } from '../lib/jeux'
import { PARTIES } from '../lib/parties'
import { useHome } from '../lib/store'
import { FeuilleDate, PileMaison } from '../components/pileMaison'
import { autreParent, estAdulte, estBebe, lireNuit, NuitsSheet, prenomBebe, resumeNuits, titreNuits, useAilleurs, useMaintenant, useNuits } from '../components/nuits'
import { direJour } from '../lib/garde'
import { enSolo, etatNuit, parentsPartis } from '../lib/nuits'
import { useSonEnCours } from '../components/sonsNuit'
import { lirePictos, Pictos } from '../components/gains'
import type { Drawing, FamEvent, Member } from '../lib/types'
import { dayPhase, familyLabel, finDe, greeting, isToday, nextOccurrence, season, todayKey } from '../lib/util'
import type { Go } from '../App'
import { SCENES_JOUEES } from '../lib/scenes'

type Open =
  | null
  /** la mienne, ou celle d'un proche sans téléphone (`de`) */
  | { k: 'humeur'; de?: Member }
  | { k: 'pensee'; to?: Member }
  /** photo : l'appareil s'ouvre tout de suite (le widget « Photos et dessins ») */
  | { k: 'dessin'; to?: string | null; carte?: string; tous?: boolean; depuisAccueil?: boolean; photo?: boolean }
  | { k: 'dessins'; start?: Drawing }
  | { k: 'etoiles' }
  | { k: 'decor' }
  | { k: 'question' }
  /** depart : la photo du jour touchée sur le widget */
  | { k: 'defiPhoto'; depart?: string }
  | { k: 'photosMaison'; mode: 'add' | 'replace'; index?: number }
  | { k: 'mot' }
  | { k: 'biscuit' }
  | { k: 'evenement'; e: FamEvent; at?: Date }
  /** ce qu'il reste à préparer pour lui, à cocher */
  | { k: 'preparatifs'; e: FamEvent; at: Date }
  | { k: 'nouvelEvenement' }
  | { k: 'petit'; p: Petit }
  | { k: 'semaine' }
  | { k: 'naissance' }
  | { k: 'perso' }
  | { k: 'widgets' }
  | { k: 'nuits'; bebe: string }
  | { k: 'deux'; enfant: string }
  | { k: 'enfantRecu'; jeton: string }

type TuileLieu = {
  k: Exclude<Lieu['k'], 'avent'>
  label: string
  icon: ReactNode
  /** où il en est, en quelques mots (lu en entier par VoiceOver) */
  etat: string
  /** le même en deux mots : trois cadres se partagent la largeur (Elisa, 23 déc.) */
  court?: string
  /** quelque chose y attend : sa pastille se colore, son image bouge un peu */
  attend: boolean
  action?: string
  game?: string
}

export function upcoming(events: ReturnType<typeof useHome>['state']['events'], limit = 3) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return events
    .map((e) => ({ e, at: nextOccurrence(e) }))
    .filter((x) => finDe(x.e, x.at) >= start) // un week-end commencé hier compte encore
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, limit)
}

const PLAYED = SCENES_JOUEES
type Phase = ReturnType<typeof dayPhase>

/** Le bord du haut du ciel de l'accueil (index.css, .ciel-fondu) : la bande de l'heure de Safari le prolonge, et l'heure
 *  de l'iPhone s'écrit en blanc ou en noir selon lui (src/lib/bandeDuHaut.ts). */
const HAUT_DU_CIEL: Record<string, string> = { matin: '#ffebda', jour: '#b8dafa', soir: '#ffd7b3', nuit: '#2a1a6b' }

export default function Home({ go, ouvrirPublication, onInstaller, active = true }: { /** les questions de la maison, quand on veut */ onInstaller: () => void; go: (t: Go, remonter?: boolean) => void; ouvrirPublication: (id: string) => void; active?: boolean }) {
  const { state, toast, run, api, reload } = useHome()
  const [sheet, setSheet] = useState<Open>(null)
  // la photo qu'on vient de décrocher (elle tombe), puis le cadre « + » qui fait coucou
  const [tombe, setTombe] = useState<{ place: number; src: string } | null>(null)
  const [appel, setAppel] = useState(false)
  const [scene, setScene] = useState<HouseScene | null>(null)
  const houseRef = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  // l'arrivée sur la maison : les blocs montent l'un après l'autre, une seule fois (pas à chaque retour sur l'onglet)
  const [arrivee, setArrivee] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setArrivee(false), 1600)
    return () => window.clearTimeout(t)
  }, [])
  const cascade = (i: number) => (arrivee ? { className: 'accueil-cascade', style: { ['--i' as string]: i } } : { className: '', style: undefined })
  const { family, me, members, houseItems } = state
  const others = members.filter((m) => m.id !== me.id)
  // un bébé dans la maison : ses nuits, à deux (Elisa, 9 déc.)
  const bebes = members.filter(estBebe)
  const loin = useLoin()
  // (le widget d'un enfant qui n'est plus dans cette maison : l'accueil, tout simplement)
  useEnfantRecu((r) => setSheet('jeton' in r ? { k: 'enfantRecu', jeton: r.jeton } : members.some((m) => m.id === r.enfant) ? { k: 'deux', enfant: r.enfant } : null), active)
  const inviter = async () => {
    tap()
    // un code expiré se remplace tout seul avant le partage ; sinon (pas responsable, pas de réseau) : la page Famille
    const f = await codeValable(api, family, voitLeCode(me, family), true)
    if (!f) return go('famille')
    if (f.invite_code !== family.invite_code) void reload().catch(() => undefined)
    if ((await shareInvite(family.name, f.invite_code, me.display_name)) === 'copie') toast('Invitation copiée')
  }
  // la carte du moment : ce qu'elle demande d'ouvrir
  const surMoment = (a: ActionMoment) => {
    if (a.k === 'recus') go('recus')
    else if (a.k === 'carte') setSheet({ k: 'dessin', to: a.to, carte: 'anniversaire' })
    else if (a.k === 'inviter') void inviter()
    else if (a.k === 'installer') onInstaller()
    else setSheet({ k: a.k })
  }
  // un rappel touché (la question du soir, la semaine du dimanche) : on l'ouvre
  useEffect(() => surRituel((r) => setSheet({ k: r })), [])
  // l'étoile du jour, prise toute seule à la première visite de la maison dans la journée : elle monte au compteur, sans
  // rien d'autre (Elisa, 22 déc. : « supprime la série » ; plus de flamme, plus de jours de suite, plus d'écran)
  // l'étoile du jour est réglée (prise, déjà prise, ou pas de réseau) : les autres moments peuvent passer après
  const [jourRegle, setJourRegle] = useState(false)
  // La salutation, la date et le ciel changent ensemble, même si on laisse la Maison ouverte.
  const instant = useMaintenant()
  // le ciel suit le vrai soleil là où on habite, tout seul (Elisa, 15 déc. : plus de « Journée / Crépuscule / Nuit »)
  const phase = dayPhase(instant, state.endroits)
  const jour = todayKey(instant)
  useEffect(() => {
    const cle = `nidoo.jour.${me.id}`
    try {
      if (localStorage.getItem(cle) === jour || sessionStorage.getItem(cle) === jour) return setJourRegle(true)
    } catch {
      /* rien */
    }
    let vivant = true
    const t = window.setTimeout(() => {
      api
        .etoileDuJour(family.id)
        .then(({ gain }) => {
          try {
            localStorage.setItem(cle, jour)
          } catch {
            /* rien */
          }
          if (!vivant) return
          setJourRegle(true)
          if (!gain) return
          void reload().catch(() => undefined)
        })
        // pas de réseau, ou pas encore en place dans la base : on réessaiera au prochain lancement
        .catch(() => {
          try {
            sessionStorage.setItem(cle, jour)
          } catch {
            /* rien */
          }
          if (vivant) setJourRegle(true)
        })
    }, 900)
    return () => {
      vivant = false
      window.clearTimeout(t)
    }
  }, [api, family.id, me.id, jour, reload])
  // les grands moments avec Panda (l'anniversaire du jour, une arrivée dans la maison, Elisa, 6 déc.) : après l'étoile
  // du jour, quand aucune feuille n'est ouverte ; un seul par lancement, et chacun une seule fois
  const [moment, setMoment] = useState<SceneAccueil | null>(null)
  // (`active` : jamais par-dessus la porte qui s'ouvre à l'arrivée ; le gros câlin passait devant)
  useEffect(() => {
    if (!active || !jourRegle || sheet || moment || momentDejaMontre()) return
    const s = sceneAccueil({ me, members: state.members, events: state.events, monMmjj: naissanceProfil(), vues: sceneVue })
    if (!s) return
    marquerScene(s.cle)
    setMoment(s)
  }, [active, jourRegle, sheet, moment, me, state.members, state.events])
  const { simple } = useConfort()
  const actifs = others.filter((m) => !!m.user_id).length
  // les places de la corde : une photo, ou une place libre là où on en a décroché une
  const [souvenirAccroche, setSouvenirAccroche] = useState<string | null>(null)
  const places = housePhotoSlots(housePhotoSources(state), family.house_photo_ids)
  const photos = places.map((p) => p?.url ?? null)
  // toucher une photo de la corde : la remplacer, ou la décrocher (sa place reste libre, elle reste dans le fil)
  const surPhoto = async (i: number) => {
    tap()
    const libres = places.filter((p) => !p).length
    const actions = [{ label: 'Remplacer par une autre photo' }, { label: 'Décrocher (la place reste libre)', destructive: true }]
    if (places.length < 5 && !libres) actions.splice(1, 0, { label: 'Accrocher une photo en plus' })
    const c = await choisir({ title: 'Cette photo de la maison', message: places[i]?.maisonSeulement ? 'Elle reste disponible dans les souvenirs de la maison.' : 'Elle reste dans le fil même si tu la décroches.', actions })
    const choix = c < 0 ? '' : actions[c].label
    if (choix.startsWith('Remplacer')) setSheet({ k: 'photosMaison', mode: 'replace', index: i })
    if (choix.startsWith('Accrocher')) setSheet({ k: 'photosMaison', mode: 'add' })
    if (choix.startsWith('Décrocher')) {
      const ids = places.map((p, j) => (j === i || !p ? '' : p.id))
      const garde = ids.some(Boolean) ? ids : [] // plus aucune photo : la corde redevient vide
      // pas de message (Elisa, 1ᵉʳ déc.) : la photo tombe du fil, les autres se resserrent, le cadre « + » fait coucou
      const src = photos[i]
      if (src) setTombe({ place: i, src })
      select()
      window.setTimeout(() => {
        setTombe(null)
        setAppel(true)
        window.setTimeout(() => setAppel(false), 1900)
      }, 700)
      await run((a) => a.updateFamily(family.id, { house_photo_ids: garde }), undefined, (st) => ({ ...st, family: { ...st.family, house_photo_ids: garde } }))
    }
  }
  // ceux qui pensent à moi (un geste, un dessin pas encore découverts) : dans la maison, un cœur bat au-dessus de
  // leur tête, et les toucher ouvre leur attention (Elisa, 2 déc. : « l'accueil, plus pratique »)
  const recus = useUnseenDrawings(state)
  const pensent = new Set(attentionsEnAttente(state.thoughts, recus, me.id).map((a) => a.item.from_member))
  const petAnimal = usePet()
  const petted = pettedToday(state.starLog, me.id)
  const tours = myTurns(state)
  const partieAttendue = tours.length === 1 ? tours[0] : undefined
  const jeuAttendu = partieAttendue
    ? 'p1' in partieAttendue ? GAMES[partieAttendue.kind] : PARTIES[partieAttendue.kind]
    : undefined
  const prochains = upcoming(state.events, 12)
  const prochain = prochains[0] ?? null
  const histoires = homeStories(state, me.id, prochain)
  const evenementAvenir = histoires.find((h) => h.kind === 'evenement')
  const prepAvenir = evenementAvenir?.event ? progressionParEvenement(state.items).get(evenementAvenir.event.id) : undefined
  const humeurDuJour = isToday(me.mood_at) && me.mood ? MOODS.find((x) => x.key === me.mood) : undefined
  const organiser = (seg: 'agenda' | 'tache', tache?: string, saisir?: boolean) => {
    demanderOrganiser({ seg, tache, saisir })
    go('organiser', !tache)
  }
  const lieux = useLieux()
  // le widget « Notre compagnon » : sa page, à la place de ce qui était ouvert
  useDemandeCompagnon((lieu) => {
    setSheet(null)
    lieux.closeAll()
    lieux.open({ k: lieu })
  })
  // le widget « Les nuits » et l'île dynamique : la feuille de nuit, tout de suite (pas l'accueil, tout blanc à 3 h du matin)
  useDemandeNuits((d) => {
    const b = bebes.find((x) => x.id === d.bebe) ?? bebes[0]
    lieux.closeAll()
    setSheet(b ? { k: 'nuits', bebe: b.id } : null)
  })
  // le widget « Photos et dessins » : le défi du jour, une photo à envoyer, ou celle qu'on m'a envoyée
  useDemandePhoto((d) => {
    lieux.closeAll()
    setSheet(d.k === 'defi' ? { k: 'defiPhoto', depart: d.id }
      : d.k === 'envoyer' ? (d.pour === 'tous' && others.length ? { k: 'dessin', tous: true, photo: true } : { k: 'dessin', to: others.some((m) => m.id === d.pour) ? d.pour : null, photo: true })
      : { k: 'dessins', start: state.drawings.find((x) => x.id === d.id) })
  })
  const care = useCare(() => lieux.open({ k: 'centre', achat: { article: 'croquettes', retour: 'Retour à la maison' } }))
  // les trois lieux de la maison, chacun avec un mot sur ce qui l'attend
  const nourri = state.cares.some((c) => c.item_key === 'compagnon' && c.day === jour)
  // un anniversaire aujourd'hui (de l'agenda, ou le mien) : la maison fait la fête (Elisa, 4 déc.)
  const fete = anniversaireAujourdhui(state.events, naissanceProfil())
  const stade = state.pet ? petStage(state.pet.love) : null
  const suite = state.pet ? nextStage(state.pet.love) : null
  // où en est chaque univers (maquette d'Elisa, 15 déc.) ; « attend » : il y a quelque chose à y faire
  const lieuxMaison: TuileLieu[] = [
    {
      k: 'compagnon',
      label: state.pet?.name ?? 'Compagnon',
      icon: state.pet ? <PetFigure pet={state.pet} className="h-[64px] w-[64px]" /> : <Art name="pet-chat" size={60} />,
      // « À nourrir » : une chose à faire, pas un reproche (Elisa, 3 déc.)
      etat: !state.pet || !stade ? 'À adopter' : !nourri ? 'À nourrir' : suite ? `${stade.label} · ${Math.floor(((state.pet.love - stade.min) / (suite.min - stade.min)) * 100)}${'\u00A0'}%` : stade.label,
      court: !state.pet || !stade ? 'À adopter' : !nourri ? 'À nourrir' : stade.label,
      attend: !!state.pet && !nourri,
    },
    {
      k: 'jeux',
      label: 'Jeux',
      icon: <Art name={jeuAttendu?.art ?? 'jeu-puissance4'} size={58} />,
      etat: jeuAttendu ? `À toi · ${jeuAttendu.name}` : tours.length > 1 ? `${tours.length} parties t’attendent` : 'Lancer une partie',
      court: jeuAttendu ? 'À toi !' : tours.length > 1 ? `${tours.length} parties` : 'Jouer',
      action: jeuAttendu ? `Reprendre ${jeuAttendu.name}` : undefined,
      game: partieAttendue?.id,
      attend: tours.length > 0,
    },
    { k: 'centre', label: 'Boutique', icon: <Art name="centre-commercial" size={68} />, etat: family.stars ? `${family.stars} ★ à dépenser` : 'Faire un tour', court: 'Visiter', attend: false },
  ]
  const gone = useGone()
  // le dimanche soir, en arrivant : la petite carte de la semaine (Elisa, 26 déc.)
  const bilan = useBilan()
  useArriveeDuDimanche({ pret: bilan.pages.length > 0, libre: active && jourRegle && !scene, occupe: !!sheet || !!moment || !!gone || lieux.isOpen, ouvrir: () => setSheet({ k: 'semaine' }) })
  // Un câlin envoyé ou reçu se joue dans le jardin : l'un va voir l'autre et le fait vraiment.
  useEffect(() => {
    if (!active || scene || sheet) return
    let played: string[] = []
    try {
      played = JSON.parse(localStorage.getItem(PLAYED) ?? '[]') as string[]
    } catch {
      /* rien de mémorisé */
    }
    const t = state.thoughts
      .filter((x) => Date.now() - new Date(x.created_at).getTime() < 15 * 60000 && !played.includes(x.id) && (x.from_member === me.id || (x.to_member === me.id && x.seen_at)))
      .sort((a, b) => a.created_at.localeCompare(b.created_at))[0]
    if (!t) return
    try {
      localStorage.setItem(PLAYED, JSON.stringify([...played, t.id].slice(-60)))
    } catch {
      /* tant pis : la scène pourra se rejouer */
    }
    const r = houseRef.current?.getBoundingClientRect()
    if (r && (r.top < 60 || r.bottom > window.innerHeight - 90)) montrerDans(houseRef.current, 'center')
    setScene({ id: t.id, from: t.from_member, to: t.to_member, kind: t.kind })
  }, [state.thoughts, sheet, scene, me.id, active])
  // Le geste se sent (et s'entend) au moment où il se fait, chez les deux.
  // (Avant, ce minuteur vivait dans l'effet du dessus et setScene l'annulait aussitôt.)
  const sceneKind = scene?.kind
  useEffect(() => {
    if (!sceneKind) return
    const v = window.setTimeout(() => feel(sceneKind), 1300)
    return () => window.clearTimeout(v)
  }, [scene?.id, sceneKind])

  const date = instant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const salutation = (
    <>
      {greeting(instant)},{' '}
      <span className="inline-flex max-w-full items-center gap-1 align-bottom">
        <span className="min-w-0">{me.display_name}</span>
        <MomentDuJour ciel={phase} />
      </span>
    </>
  )
  const seul = members.length === 1
  const allerInviter = () => {
    demanderInviter()
    go('famille')
  }

  return (
    <>
      <div className="relative h-full">
        {/* l'en-tête reste en haut : sur le ciel, la salutation ; dès qu'on descend, une barre de verre avec le nom de la
            maison. Mon avatar et les étoiles ne bougent pas (maquette d'Elisa, 15 déc.). */}
        <header className={`nidoo-home-titre ${scrolled ? 'ios-toolbar-active' : ''}`} data-phase={scrolled ? undefined : phase} data-bande={scrolled ? '#F8F7FC' : HAUT_DU_CIEL[phase]}>
          {/* mon avatar mène aussi à Compte : proches, maisons, réglages. La clé dit « réglages » d'un coup d'œil (Elisa,
              11 déc.) ; les demandes à examiner se comptent sur l'onglet Compte (25 déc.). L'humeur du
              jour se partage toujours depuis ma tête, dans la rangée de la famille. */}
          <button type="button" onClick={() => (tap(), go('famille'))} className="nidoo-home-humeur presse relative z-[3] flex h-11 w-11 items-center justify-center rounded-full bg-carte shadow-carte" aria-label="Mon compte et réglages">
            {/* sans le petit panda de l'humeur : il dépassait derrière la clé, et la maison le montre déjà */}
            <Avatar m={me} size={40} />
            {/* la clé des réglages : tout entière dans son rond (Elisa, 12 déc. : « c'était le rond clé aussi »), petit
                pour laisser voir le personnage (15 déc.) */}
            <span aria-hidden="true" className="absolute -bottom-1 -right-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white shadow-[0_1px_4px_rgba(60,40,140,0.32)]">
              <img src="./art/cle-reglages.webp" alt="" width={12} height={12} className="h-3 w-3 object-contain" />
            </span>
          </button>
          <div className="nidoo-home-salut min-w-0">
            <h1 data-long={me.display_name.length > 10 || undefined} className={`nidoo-home-nom font-rond font-extrabold ${scrolled ? 'nidoo-home-parti' : ''}`} aria-label={`${greeting(instant)}, ${me.display_name}. ${familyLabel(family.name)}`}>
              {salutation}
              <time dateTime={jour} className="mt-0.5 block font-sans font-semibold first-letter:uppercase">{date}</time>
            </h1>
            <p className={`nidoo-home-maison font-rond font-extrabold ${scrolled ? '' : 'nidoo-home-parti'}`} aria-hidden="true">{familyLabel(family.name)}</p>
          </div>
          <div className="nidoo-home-etoiles flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => (tap(), setSheet({ k: 'etoiles' }))}
              className="presse flex min-h-11 items-center gap-1 rounded-full font-bold tabular-nums"
              aria-label={`${family.stars} étoiles. Comment en gagner`}
            >
              <Etoiles n={family.stars} />
            </button>
          </div>
        </header>

        <div
          className="nidoo-home-scroll no-bar h-full overflow-y-auto overscroll-contain"
          onScroll={(e) => {
            const y = e.currentTarget.scrollTop
            setScrolled(y > 8)
            e.currentTarget.style.setProperty('--par', String(Math.max(0, Math.min(y, 400))))
          }}
        >
          {/* le ciel commence tout en haut de l'écran, derrière l'en-tête */}
          <div className="nidoo-home-ciel" data-phase={phase}>
            {(Object.keys(HAUT_DU_CIEL) as Phase[]).map((k) => <span key={k} className="ciel-fondu" data-phase={k} style={{ opacity: k === phase ? 1 : 0 }} aria-hidden="true" />)}
            {/* grand texte, petit écran : la salutation passe ici, sous l'en-tête */}
            <p className="nidoo-home-salut-bas" aria-hidden="true">{salutation}<span className="mt-0.5 block text-legende font-semibold opacity-90 first-letter:uppercase">{date}</span></p>
          </div>

          <section aria-label="La maison et les proches">
            <div ref={houseRef} className="maison-scene relative overflow-hidden">
              <House
                // un peu moins haut (Elisa, 3 déc. : « réduire légèrement la hauteur du décor »)
                ratio={17 / 10}
                type={family.house_type}
                items={houseItems}
                photos={photos}
                photoAccrochee={places.find(p => p?.id === souvenirAccroche)?.url}
                tombe={tombe}
                appel={appel}
                onPhoto={(i) => void surPhoto(i)}
                onAddPhoto={(i) => {
                  tap()
                  // une place libre : la photo choisie va à cet endroit ; corde vide : au début
                  setSheet(i < places.length ? { k: 'photosMaison', mode: 'replace', index: i } : { k: 'photosMaison', mode: 'add' })
                }}
                phase={phase}
                season={season(instant)}
                people={members.map((m) => ({ m, mood: isToday(m.mood_at) ? m.mood : null, label: m.id === me.id ? 'Moi' : m.display_name, me: m.id === me.id, attention: pensent.has(m.id), loin: loin.has(m.id) ? autreMaison(family.house_type) : undefined }))}
                onPerson={(m) => (m.id !== me.id && pensent.has(m.id) ? go('recus') : setSheet(m.id === me.id ? { k: 'humeur' } : loin.has(m.id) ? { k: 'deux', enfant: m.id } : m.user_id ? { k: 'dessin', to: m.id } : { k: 'humeur', de: m }))}
                scene={scene}
                onSceneEnd={() => setScene(null)}
                cares={state.cares}
                onCare={care}
                since={state.houseSince}
                petted={petted}
                onPet={petAnimal}
                pet={state.pet}
                gold={state.owned.includes('gamelle:or')}
                fete={fete}
                ciels
                enPause={!active || !!sheet || lieux.isOpen}
                onInviter={seul && !simple ? allerInviter : undefined}
              />
            </div>
            {/* l'herbe se fond dans la page */}
            <div className="maison-fondu" data-phase={phase} aria-hidden="true" />
            <div className={`maison-actions mx-4 ${cascade(1).className}`} style={cascade(1).style}>
              {/* ce qui ne peut pas attendre, tout en haut (Elisa, 2 déc. : « l'accueil, plus pratique ») : un proche pense à
                  toi, un anniversaire aujourd'hui. */}
              <CarteDuMoment place="haut" onAction={surMoment} />
              {/* un enfant et ses deux maisons (Elisa, 24 déc.) : où il dort, et dans combien de dodos ça change */}
              <CarteDeux onOpen={(enfant) => setSheet({ k: 'deux', enfant })} onAttente={(jeton) => setSheet({ k: 'enfantRecu', jeton })} />
              {/* la nuit, la tétée de 3 h ne se cherche pas sous l'agenda : la ligne passe devant (regard UI UX, 26 déc.) */}
              {!simple && bebes.length > 0 && <LignesNuits place="nuit" bebes={bebes} onOpen={(bebe) => setSheet({ k: 'nuits', bebe })} />}
              {simple && actifs === 0 && <LigneMaison titre="Inviter un proche" icone={<UserRoundPlus size={20} />} teinte="lavande" onClick={allerInviter} accueil />}
            </div>
          </section>

          {/* la pile du moment : l'agenda, les tâches, le repas (maquette d'Elisa, 15 déc.) */}
          {!simple && (
            <div className={`pile-place mx-4 ${cascade(2).className}`} style={cascade(2).style}>
              <PileMaison go={go} prochains={prochains} onChangement={(enfant) => setSheet({ k: 'deux', enfant })} onEvenement={(e, at) => setSheet({ k: 'evenement', e, at })} onPreparatifs={(e, at) => setSheet({ k: 'preparatifs', e, at })} onAjouter={() => setSheet({ k: 'nouvelEvenement' })} onAgenda={() => organiser('agenda')} onTaches={(id, saisir) => organiser('tache', id, saisir)} />
            </div>
          )}

          <section className={`maison-pour-toi mx-4 mt-3.5 min-w-0 ${cascade(3).className}`} style={cascade(3).style} aria-label="Pour toi">
            <CarteDuMoment place="bas" onAction={surMoment} bilan={bilan.pages.length > 0} />
            {!simple && bebes.length > 0 && <LignesNuits place="jour" bebes={bebes} onOpen={(bebe) => setSheet({ k: 'nuits', bebe })} />}
            {/* l'humeur : la maison la montre déjà (la mienne, ou « Comment vas-tu ? ») et la touche ouvre la même feuille
                (Elisa, 12 déc. : « fusionne les redondances ») ; la ligne ne reste qu'en mode simple, plus facile à toucher */}
            {simple && (
              <LigneMaison
                titre="Ton humeur du jour"
                detail={humeurDuJour ? humeurDuJour.label : 'Partager mon humeur'}
                accent={!humeurDuJour}
                icone={humeurDuJour && me.mood ? <Smiley mood={me.mood} size={30} /> : <Art name="humeur-heureux" size={32} />}
                teinte="creme"
                onClick={() => setSheet({ k: 'humeur' })}
              />
            )}
            {simple && (
              <LigneMaison
                titre={evenementAvenir?.title ?? 'Agenda'}
                detail={evenementAvenir ? [evenementAvenir.label, prepAvenir ? textePreparatifs(prepAvenir) : ''].filter(Boolean).join(' · ') : 'Voir les dates de la famille'}
                // la date se lit d'un coup d'œil : une petite feuille de calendrier
                icone={evenementAvenir?.at ? <FeuilleDate d={evenementAvenir.at} /> : <CalendarDays size={20} />}
                teinte="peche"
                onClick={() => {
                  if (!evenementAvenir?.event) return organiser('agenda')
                  setSheet({ k: 'evenement', e: evenementAvenir.event, at: evenementAvenir.at })
                }}
              />
            )}
            {/* d'autres proches sont là : « Créer une attention », et au bout un cœur avec un petit + (Elisa, 25 déc. : l'ajout
                d'une personne n'avait rien à faire sur cette ligne ; on invite depuis Compte). Personne n'a encore l'appli :
                l'invitation elle-même (seul dans la maison, sa place l'attend au jardin) */}
            {!simple && actifs > 0 && (
              <LigneMaison titre="Créer une attention" detail="Un câlin, un dessin ou une carte" icone={<Art name="geste-coeur" size={35} />} teinte="creme" onClick={() => setSheet({ k: 'dessin', depuisAccueil: true })} accueil
                fin={<span className="coeur-plus grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true"><HeartPlus size={20} strokeWidth={2.2} /></span>} />
            )}
            {!simple && actifs === 0 && !seul && <LigneMaison titre="Inviter un proche" icone={<UserRoundPlus size={20} />} teinte="lavande" onClick={allerInviter} accueil />}
          </section>

          {/* le rituel de la famille : la question, la photo, le mot (les défis du jour) */}
          {!simple && (
            <div className={`mx-4 mt-6 ${cascade(4).className}`} style={cascade(4).style}>
              <DefisDuJour visible={active && !sheet && !lieux.isOpen} onOpen={(d) => setSheet({ k: d === 'photo' ? 'defiPhoto' : d })} />
            </div>
          )}

          {/* les univers de la maison, chacun avec où il en est (maquette d'Elisa, 15 déc. : les « portails ») */}
          {!simple && (
            <section className={`mx-4 mt-6 ${cascade(5).className}`} style={cascade(5).style} aria-labelledby="home-lieux">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-2 px-1">
                <h2 id="home-lieux" className="font-rond text-titre3">Nos univers</h2>
                {partieAttendue && (
                  <button type="button" onClick={() => (tap(), lieux.open({ k: 'jeux' }))} className="presse -my-2.5 min-h-11 rounded-lg px-1 text-note font-bold text-teinte-fonce">Tous les jeux</button>
                )}
              </div>
              <div className="univers">
                {lieuxMaison.map(({ k, label, icon, etat, court = etat, attend, action, game }) => (
                  <button key={k} type="button" onClick={() => (tap(), lieux.open({ k, game }))} className={`univers-carte maison-lieu-${k} presse ${active && !sheet && !lieux.isOpen && attend ? 'maison-lieu-attend' : ''}`} aria-label={`${action ?? label}. ${lirePictos(etat)}`}>
                    <span className="maison-lieu-image" aria-hidden="true" data-cible={k === 'compagnon' ? 'amour' : undefined}>{icon}</span>
                    <span className="univers-texte">
                      <span className="block truncate font-rond text-[16px] font-bold leading-tight">{label}</span>
                      <span key={court} className={`univers-etat ${attend ? 'anim-pop' : ''}`}><Pictos taille={15}>{court}</Pictos></span>
                    </span>
                    <ChevronRight size={17} strokeWidth={2.4} className="univers-fleche text-brume/70" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {simple ? (
            /* le mode simple : quatre grands boutons, l'essentiel d'un toucher (réunion UX du 29 novembre) */
            <section className={`mx-4 mt-[17px] grid grid-cols-2 gap-3 ${cascade(3).className}`} style={cascade(3).style} aria-label="L’essentiel">
              {[
                ...(actifs ? [{ k: 'bisou', art: 'geste-bisou', label: 'Faire un bisou', go: () => setSheet({ k: 'pensee' }) }] : []),
                { k: 'photos', art: 'picto-photo', label: 'Voir les photos', go: () => go('fil') },
                ...(actifs ? [{ k: 'carte', art: 'picto-cadeau', label: 'Envoyer une carte', go: () => setSheet({ k: 'dessin' }) }] : []),
                { k: 'question', art: 'picto-bulle', label: 'La question du jour', go: () => setSheet({ k: 'question' }) },
              ].map((x) => (
                <button key={x.k} onClick={() => (tap(), x.go())} className="presse flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-[24px] bg-carte p-3 text-center shadow-carte">
                  <Art name={x.art} size={60} />
                  <span className="text-appel font-bold leading-tight">{x.label}</span>
                </button>
              ))}
              <div className="col-span-2 mt-1"><LigneUrgences onClick={() => demanderUrgences('appeler')} /></div>
              {/* on l'a essayé d'un toucher : on en revient d'un toucher */}
              <button type="button" onClick={() => (tap(), reglerModeSimple(false))} className="presse col-span-2 flex min-h-12 items-center justify-center gap-2 text-sous font-bold text-teinte-fonce"><Undo2 size={19} strokeWidth={2.4} aria-hidden="true" /> Revenir à l’affichage habituel</button>
            </section>
          ) : null}

        </div>
      </div>

      {sheet?.k === 'humeur' && <MoodSheet member={sheet.de} onClose={() => setSheet(null)} />}
      {sheet?.k === 'pensee' && <ThoughtSheet to={sheet.to} onClose={() => setSheet(null)} />}
      {sheet?.k === 'dessin' && (
        <DrawSheet
          to={sheet.to}
          carte={sheet.carte}
          pourTous={sheet.tous}
          photo={sheet.photo}
          onClose={() => setSheet(null)}
          onInvite={sheet.depuisAccueil && actifs > 0 && actifs < 3 ? () => (setSheet(null), void inviter()) : undefined}
        />
      )}
      {sheet?.k === 'dessins' && <DrawingsSheet start={sheet.start} onClose={() => setSheet(null)} onDraw={(to) => setSheet({ k: 'dessin', to })} />}
      {sheet?.k === 'etoiles' && (
        <StarsSheet
          onClose={() => setSheet(null)}
          onDecorate={() => setSheet({ k: 'decor' })}
        />
      )}
      {moment && !sheet && (
        <SceneAccueilPanda
          s={moment}
          prenom={me.display_name.split(' ')[0]}
          maison={family.name}
          onCarte={(to) => (tap(), setMoment(null), setSheet({ k: 'dessin', to, carte: 'anniversaire' }))}
          onBisou={(m) => (tap(), setMoment(null), setSheet({ k: 'dessin', to: m.id }))}
          onClose={() => (tap(), setMoment(null))}
        />
      )}
      {sheet?.k === 'question' && <QuestionSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'photosMaison' && <HousePhotosSheet mode={sheet.mode} index={sheet.index} onAttached={setSouvenirAccroche} onClose={() => setSheet(null)} />}
      {sheet?.k === 'defiPhoto' && <ComposeSheet key={sheet.depart} challenge={challengeOfDay()} depart={sheet.depart} onEnvoyer={others.length ? () => setSheet({ k: 'dessin', tous: true, photo: true }) : undefined} onClose={() => setSheet(null)} />}
      {sheet?.k === 'evenement' && <EventDetailSheet event={sheet.e} at={sheet.at} onClose={() => setSheet(null)} />}
      {sheet?.k === 'preparatifs' && <PreparatifsSheet ev={state.events.find((x) => x.id === sheet.e.id) ?? sheet.e} at={sheet.at} image={<EventIcon event={sheet.e} size={46} />} onClose={() => setSheet(null)} />}
      {sheet?.k === 'nouvelEvenement' && <EventSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'mot' && <MotPage onClose={() => setSheet(null)} />}
      {sheet?.k === 'biscuit' && <BoiteFortuneCookies key={me.id} memberId={me.id} memberName={me.display_name} onClose={() => setSheet(null)} />}
      {sheet?.k === 'petit' && <PetitSheet depart={sheet.p} onClose={() => setSheet(null)} />}
      {sheet?.k === 'semaine' && (
        <BilanSemaine
          {...bilan}
          onClose={() => setSheet(null)}
          onFil={() => (setSheet(null), go('fil'))}
          onTaches={(tache) => (setSheet(null), organiser('tache', tache))}
          onAgenda={() => (setSheet(null), organiser('agenda'))}
          onDeux={(enfant) => setSheet({ k: 'deux', enfant })}
          onNuits={(bebe) => setSheet({ k: 'nuits', bebe })}
          onEvenement={(e, at) => setSheet({ k: 'evenement', e, at })}
        />
      )}
      {/* mon anniversaire : une seule fois, dans mon profil, avec mon accord pour l'agenda (Elisa, 29 nov.) */}
      {sheet?.k === 'naissance' && <MonAnniversaireSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'perso' && <PersonnageSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'widgets' && <WidgetsSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'enfantRecu' && <RejoindreDeux jeton={sheet.jeton} onClose={() => { oublierEnfant(); setSheet(null) }} />}
      {sheet?.k === 'deux' && <DeuxPage enfant={sheet.enfant} onClose={() => setSheet(null)} />}
      {sheet?.k === 'nuits' && <NuitsSheet bebeId={sheet.bebe} onClose={() => setSheet(null)} onInviter={() => (setSheet(null), void inviter())} />}
      {sheet?.k === 'decor' && <DecorPage onClose={() => setSheet(null)} />}
      {!sheet && gone && (
        <GoneSheet
          entry={gone.entry}
          onClose={gone.seen}
          onAdopt={() => {
            gone.seen()
            if (gone.entry.reason.startsWith('parti:compagnon')) lieux.open({ k: 'compagnon' })
            else setSheet({ k: 'decor' })
          }}
        />
      )}
      {lieux.node}
    </>
  )
}

/** Les nuits de chaque bébé : qui veille, ou qui commence ce soir. Pendant la nuit, tout en haut ; le jour, plus bas. */
function LignesNuits({ place, bebes, onOpen }: { place: 'nuit' | 'jour'; bebes: Member[]; onOpen: (bebe: string) => void }) {
  const { state } = useHome()
  const { nuits } = useNuits()
  const now = useMaintenant()
  const son = useSonEnCours()
  const ailleursDe = useAilleurs()
  const { me, members } = state
  if (nuits === null) return null
  return (
    <>
      {bebes.map((b) => {
        const n = lireNuit(nuits, b.id, now)
        // les nuits d'un bébé ne sont que pour ses deux parents : déjà partagées par d'autres, rien ne s'affiche ; pas encore
        // réglées, on le propose aux adultes (et à celui qui a ajouté le bébé), pas aux enfants
        if (!n.r && (!nuits || nuits.prises?.includes(b.id) || !(estAdulte(me) || b.managed_by === me.id))) return null
        // ce soir, il dort dans son autre maison (la carte au-dessus le dit) : personne ne veille ici
        const seul = n.r ? enSolo(n.r) : !autreParent(b, me, members)
        const ailleurs = n.r && !parentsPartis(n.r, members).length ? ailleursDe(b.id, etatNuit(n.r, n.now).cle) : null
        // (réglées, et la nuit est commencée : à moi d'y aller vite ; le bébé dort dans son autre maison, ou rien n'est réglé : plus bas)
        const devant = !!n.r && !ailleurs && etatNuit(n.r, n.now).enCours
        if (devant !== (place === 'nuit')) return null
        const s = ailleurs ? { detail: ailleurs.retour ? `Elles reprennent ${direJour(ailleurs.retour)}` : `${prenomBebe(b)} dort chez ${ailleurs.autre} ce soir`, accent: false, nuit: false } : resumeNuits(n.r, n.reveils, me, members, n.now, seul)
        return (
          <LigneMaison
            key={b.id}
            titre={titreNuits(b, members, seul)}
            detail={son ?? s.detail}
            accent={!son && s.accent}
            icone={<Moon size={20} strokeWidth={2.2} />}
            teinte="nuit"
            noire={s.nuit}
            onClick={() => onOpen(b.id)}
          />
        )
      })}
    </>
  )
}

function LigneMaison({
  titre, detail, icone, teinte, onClick, accueil = false, accent = false, fin, noire = false,
}: {
  titre: string
  detail?: string
  icone: ReactNode
  teinte: 'lavande' | 'peche' | 'menthe' | 'creme' | 'nuit'
  /** la nuit, la pastille passe au bleu nuit (les nuits du bébé) */
  noire?: boolean
  onClick: () => void
  accueil?: boolean
  /** le sous-texte est ce qu'on peut faire (« Partager mon humeur ») : en violet */
  accent?: boolean
  /** ce qui dit le geste, à la place de la flèche */
  fin?: ReactNode
}) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className={`maison-ligne w-full presse ${accueil ? 'maison-ligne-accueil' : ''} ${accent ? 'maison-ligne-attend' : ''}`} data-teinte={teinte}>
      <span className={`maison-icone maison-icone-${teinte} ${noire ? 'maison-icone-nuit-noire' : ''}`} aria-hidden="true">{icone}</span>
      <span className="min-w-0 flex-1">
        <span className="block wrap-break-word text-sous font-extrabold leading-snug">{titre}</span>
        {detail && <span className={`mt-0.5 wrap-break-word text-note leading-snug line-clamp-2 ${accent ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>{detail}</span>}
      </span>
      {fin ?? <ChevronRight size={17} className="maison-ligne-fleche shrink-0 text-brume" aria-hidden="true" />}
    </button>
  )
}

/** Le moment de la journée, à côté du bonjour, le même que le ciel : le soleil qui se lève, le soleil qui tourne
 *  doucement, le soleil qui se couche, la lune qui se berce. */
const MOMENTS: Record<Phase, typeof Sun> = { matin: Sunrise, jour: Sun, soir: Sunset, nuit: Moon }
function MomentDuJour({ ciel }: { ciel: Phase }) {
  const Icone = MOMENTS[ciel]
  return (
    <span className={`moment-du-jour moment-${ciel} inline-flex shrink-0`} aria-hidden="true">
      <Icone size="0.93em" strokeWidth={2.4} />
    </span>
  )
}
