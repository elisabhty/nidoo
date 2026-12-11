import { CalendarDays, ChevronRight, CircleCheck, MessageCircleHeart, Moon, Smile, Sun, Sunrise, UserRoundPlus } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useAvent } from '../components/avent'
import { DefisDuJour, QuestionSheet } from '../components/defis'
import { activiteAttend } from '../lib/defisAccueil'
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
import { ComposeSheet, EventDetailSheet, MoodSheet, ThoughtSheet } from '../components/sheets'
import { MonAnniversaireSheet } from '../components/monAnniversaire'
import { anniversaireAujourdhui } from '../lib/feteMaison'
import { naissanceProfil } from '../lib/naissance'
import { CarteDuMoment, SemaineSheet, type ActionMoment } from '../components/carteDuMoment'
import { PersonnageSheet, WidgetsSheet } from '../components/monPersonnage'
import { useConfort } from '../lib/confort'
import { surRituel } from '../lib/rituels'
import { StarsSheet } from '../components/stars'
import { Smiley } from '../components/Smiley'
import { Art, Avatar, choisir, Etoiles, montrerDans } from '../components/ui'
import { PastilleSerie, SerieDuJour, SerieSheet, useSerie } from '../components/serie'
import { SceneAccueilPanda } from '../components/scenesAccueil'
import { marquerScene, momentDejaMontre, sceneAccueil, sceneVue, type SceneAccueil } from '../lib/scenesAccueil'
import type { AventAction } from '../lib/avent'
import { challengeOfDay, MOODS } from '../lib/data'
import { demanderInviter, demanderOrganiser } from '../lib/demandes'
import { attentionsEnAttente } from '../lib/attentions'
import { feel, select, tap } from '../lib/haptic'
import { shareInvite } from '../lib/share'
import { codeValable, voitLeCode } from '../lib/invitation'
import { homeStories } from '../lib/homeStories'
import { progressionParEvenement, textePreparatifs } from '../lib/lienTaches'
import { GAMES } from '../lib/jeux'
import { PARTIES } from '../lib/parties'
import { useHome } from '../lib/store'
import { CeSoir } from '../components/ceSoir'
import { de, estAdulte, estBebe, NuitsSheet, prenomBebe, resumeNuits, useMaintenant, useNuits } from '../components/nuits'
import type { Drawing, FamEvent, Member } from '../lib/types'
import { familyLabel, finDe, greeting, isToday, nextOccurrence, season, todayKey } from '../lib/util'
import { plantOf } from '../lib/data'
import type { Go } from '../App'
import { SCENES_JOUEES } from '../lib/scenes'

type Open =
  | null
  | { k: 'humeur' }
  | { k: 'pensee'; to?: Member }
  | { k: 'dessin'; to?: string | null; carte?: string; tous?: boolean; depuisAccueil?: boolean }
  | { k: 'dessins'; start?: Drawing }
  | { k: 'etoiles' }
  | { k: 'serie' }
  | { k: 'decor' }
  | { k: 'question' }
  | { k: 'defiPhoto' }
  | { k: 'photosMaison'; mode: 'add' | 'replace'; index?: number }
  | { k: 'mot' }
  | { k: 'evenement'; e: FamEvent; at?: Date }
  | { k: 'petit'; p: Petit }
  | { k: 'semaine' }
  | { k: 'naissance' }
  | { k: 'perso' }
  | { k: 'widgets' }
  | { k: 'nuits'; bebe: string }

type TuileLieu = {
  k: Exclude<Lieu['k'], 'avent'>
  label: string
  icon: ReactNode
  /** une pastille seulement quand quelque chose attend */
  etat?: string
  /** l'état dit en entier pour VoiceOver, quand la pastille est raccourcie */
  etatLong?: string
  statut: 'disponible' | 'a-toi' | 'a-faire' | 'termine'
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

export default function Home({ go, ouvrirPublication, active = true }: { go: (t: Go, remonter?: boolean) => void; ouvrirPublication: (id: string) => void; active?: boolean }) {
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
  const inviter = async () => {
    tap()
    // un code expiré se remplace tout seul avant le partage ; sinon (pas responsable, pas de réseau) : la page Famille
    const f = await codeValable(api, family, voitLeCode(me), true)
    if (!f) return go('famille')
    if (f.invite_code !== family.invite_code) void reload().catch(() => undefined)
    if ((await shareInvite(family.name, f.invite_code, me.display_name)) === 'copie') toast('Invitation copiée')
  }
  // la carte du moment : ce qu'elle demande d'ouvrir
  const surMoment = (a: ActionMoment) => {
    if (a.k === 'recus') go('recus')
    else if (a.k === 'carte') setSheet({ k: 'dessin', to: a.to, carte: 'anniversaire' })
    else setSheet({ k: a.k })
  }
  // un rappel touché (la question du soir, la semaine du dimanche) : on l'ouvre
  useEffect(() => surRituel((r) => setSheet({ k: r })), [])
  // Revenir chaque jour (Elisa, 5 déc., inspirée de Cozy Couples) : la série, et l'étoile du jour, prise toute seule à
  // la première visite de la maison dans la journée ; le moment s'affiche dès qu'aucune feuille n'est ouverte
  const serie = useSerie()
  const [duJour, setDuJour] = useState<{ gain: number; jours: number } | null>(null)
  // l'étoile du jour est réglée (prise, déjà prise, ou pas de réseau) : les autres moments peuvent passer après
  const [jourRegle, setJourRegle] = useState(false)
  const jour = todayKey()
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
        .then(({ gain, serie: jours }) => {
          try {
            localStorage.setItem(cle, jour)
          } catch {
            /* rien */
          }
          if (!vivant) return
          setJourRegle(true)
          if (!gain) return
          setDuJour({ gain, jours: jours ?? 1 })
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
  useEffect(() => {
    if (!jourRegle || duJour || sheet || moment || momentDejaMontre()) return
    const s = sceneAccueil({ me, members: state.members, events: state.events, monMmjj: naissanceProfil(), vues: sceneVue })
    if (!s) return
    marquerScene(s.cle)
    setMoment(s)
  }, [jourRegle, duJour, sheet, moment, me, state.members, state.events])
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
  const now = season()
  const petAnimal = usePet()
  const petted = pettedToday(state.starLog, me.id)
  const tours = myTurns(state)
  const partieAttendue = tours.length === 1 ? tours[0] : undefined
  const jeuAttendu = partieAttendue
    ? 'p1' in partieAttendue ? GAMES[partieAttendue.kind] : PARTIES[partieAttendue.kind]
    : undefined
  const prochain = upcoming(state.events, 1)[0] ?? null
  const histoires = homeStories(state, me.id, prochain)
  const evenementAvenir = histoires.find((h) => h.kind === 'evenement')
  const prepAvenir = evenementAvenir?.event ? progressionParEvenement(state.items).get(evenementAvenir.event.id) : undefined
  const taches = state.items.filter((i) => i.kind === 'tache' && !i.done)
  const humeurDuJour = isToday(me.mood_at) && me.mood ? MOODS.find((x) => x.key === me.mood) : undefined
  const organiser = (seg: 'agenda' | 'tache', tache?: string) => {
    demanderOrganiser({ seg, tache })
    go('organiser', !tache)
  }
  const lieux = useLieux(aventAction)
  const care = useCare(() => lieux.open({ k: 'centre', achat: { article: 'croquettes', retour: 'Retour à Maison' } }))
  // les trois lieux de la maison, chacun avec un mot sur ce qui l'attend
  const aujourdHui = todayKey()
  const nourri = state.cares.some((c) => c.item_key === 'compagnon' && c.day === aujourdHui)
  // chacun peut arroser (Elisa, 3 déc.) : « À arroser » tant que je ne l'ai pas fait ; sinon, le seul arrosage de la maison
  // un anniversaire aujourd'hui (de l'agenda, ou le mien) : la maison fait la fête (Elisa, 4 déc.)
  const fete = anniversaireAujourdhui(state.events, naissanceProfil())
  const arrose = state.arrosageFamille && state.members.filter((m) => m.user_id).length >= 2
    ? (state.arroseurs ?? []).includes(state.me.id)
    : state.cares.some((c) => c.item_key === 'potager' && c.day === aujourdHui)
  const aCueillir = state.plots.some((p) => {
    const info = plantOf(p.plant)
    return !!info && p.growth >= info.ripe
  })
  const potagerInstalle = houseItems.includes('potager')
  // une pastille seulement quand quelque chose t'attend vraiment (Elisa, 3 déc. : plus de « À adopter »,
  // « À installer », « Décorer » sous chaque image)
  const lieuxMaison: TuileLieu[] = [
    {
      k: 'jeux',
      label: jeuAttendu?.name ?? 'Jeux',
      icon: <Art name={jeuAttendu?.art ?? 'jeu-puissance4'} size={44} />,
      // la pastille tient sur une ligne dans la grille de quatre (« À toi de jouer » passait sur deux lignes)
      etat: partieAttendue ? 'À toi !' : tours.length > 1 ? `${tours.length} parties` : undefined,
      etatLong: partieAttendue ? 'À toi de jouer' : tours.length > 1 ? `${tours.length} parties t’attendent` : undefined,
      action: jeuAttendu ? `Reprendre ${jeuAttendu.name}` : undefined,
      game: partieAttendue?.id,
      statut: 'a-toi',
    },
    {
      k: 'compagnon',
      label: 'Compagnon',
      icon: state.pet ? <PetFigure pet={state.pet} className="h-12 w-12" /> : <Art name="pet-chat" size={46} />,
      // « À nourrir », comme « À arroser » pour le potager : une chose à faire, pas un reproche (Elisa, 3 déc.)
      etat: state.pet && !nourri ? 'À nourrir' : undefined,
      statut: 'a-faire',
    },
    {
      k: 'potager',
      label: 'Potager',
      icon: <Art name={state.plots[0]?.plant ?? 'plant-pousse'} size={46} />,
      etat: potagerInstalle && state.plots.length ? (aCueillir ? 'À cueillir' : !arrose ? 'À arroser' : undefined) : undefined,
      statut: 'a-faire',
    },
    { k: 'centre', label: 'Boutique', icon: <Art name="centre-commercial" size={48} />, statut: 'disponible' },
  ]
  const av = useAvent()
  const caseDuJour = av.visible && av.aOuvrir.includes(av.today)
  // Le bouton d'une case du calendrier de l'Avent : on ferme le calendrier pour ouvrir le bon endroit
  // (les lieux, eux, s'empilent par-dessus : en revenant, on retrouve le calendrier).
  function aventAction(a: AventAction) {
    if (a === 'compagnon' || a === 'potager' || a === 'centre') return lieux.open({ k: a })
    lieux.closeAll()
    if (a === 'attention') setSheet({ k: 'dessin' })
    else if (a === 'carte') setSheet({ k: 'dessin', carte: 'noel' })
    else if (a === 'humeur') setSheet({ k: 'humeur' })
    else if (a === 'souvenirs') go('fil') // « Partager une photo » : on la partage dans le fil
    else go('organiser')
  }
  const gone = useGone()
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

  return (
    <>
      <div className="relative h-full">
        <div
          className={`ios-topbar pointer-events-none absolute inset-x-0 top-0 z-20 ${scrolled ? 'ios-toolbar-active' : 'invisible'}`}
          style={{ paddingTop: 'var(--sat)' }}
          aria-hidden="true"
        >
          <p className="flex h-[52px] items-center justify-center px-5 text-center text-corps font-bold">
            <span className="truncate">{familyLabel(family.name)}</span>
          </p>
        </div>

        <div
          className="nidoo-home-scroll no-bar h-full overflow-y-auto overscroll-contain"
          onScroll={(e) => {
            const y = e.currentTarget.scrollTop
            setScrolled(y >= (e.currentTarget.firstElementChild?.getBoundingClientRect().height ?? 80) + 18)
            e.currentTarget.style.setProperty('--par', String(Math.max(0, Math.min(y, 400))))
          }}
        >
          <header className={`nidoo-home-titre px-5 pb-1 ${cascade(0).className}`} style={cascade(0).style}>
            {/* mon avatar ouvre « Notre famille » : proches, maisons, réglages (l'ancien onglet Famille). La clé dit
                « réglages » d'un coup d'œil, la pastille compte les demandes à examiner (Elisa, 11 déc.). L'humeur du
                jour se partage toujours depuis ma tête, dans la rangée de la famille. */}
            <button type="button" onClick={() => (tap(), go('famille'))} className="nidoo-home-humeur presse relative flex h-11 w-11 items-center justify-center rounded-full bg-carte shadow-carte" aria-label={state.requests.length ? `Notre famille et réglages. ${state.requests.length} demande${state.requests.length > 1 ? 's' : ''} à examiner` : 'Notre famille et réglages'}>
              <Avatar m={me} size={40} mood />
              <span aria-hidden="true" className="absolute -bottom-1 -right-1.5 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-white shadow-[0_2px_6px_rgba(60,40,140,0.28)]">
                <img src="./art/cle-reglages.webp" alt="" width={18} height={18} className="h-[18px] w-[18px] object-contain" />
              </span>
              {state.requests.length > 0 && (
                <span aria-hidden="true" className="absolute -right-1.5 -top-1 h-[18px] min-w-[18px] rounded-full bg-rouge px-[5px] text-center text-[11px] font-bold leading-[18px] tabular-nums text-white ring-2 ring-white">
                  {state.requests.length > 9 ? '9+' : state.requests.length}
                </span>
              )}
            </button>
            {/* un seul titre : « Bonsoir, Elisa » et la lune, au lieu de la salutation, de la lune et du nom de la
                maison empilés (Elisa, 11 déc. : « ça fait trop, il faut tout fusionner »). Le nom de la maison reste
                dans la barre qui apparaît en défilant, et dans « Notre famille ». */}
            <h1 className="nidoo-home-nom flex min-w-0 items-center gap-2 wrap-break-word font-rond text-titre1 font-extrabold leading-[1.11] tracking-[-0.035em]" aria-label={`${greeting()}, ${me.display_name}. ${familyLabel(family.name)}`}>
              <span className="min-w-0">{greeting()}, {me.display_name}</span>
              <MomentDuJour grand />
            </h1>
            <div className="nidoo-home-etoiles flex items-center gap-1.5">
              {serie && <PastilleSerie serie={serie} onClick={() => (tap(), setSheet({ k: 'serie' }))} />}
              <button
                type="button"
                onClick={() => (tap(), setSheet({ k: 'etoiles' }))}
                className="presse flex min-h-11 items-center gap-1 rounded-full bg-[#FFF6DE] px-2.5 font-bold tabular-nums text-[#5F4417]"
                aria-label={`${family.stars} étoiles. Comment en gagner`}
              >
                <Etoiles n={family.stars} />
              </button>
            </div>
          </header>

          <section className={`maison-carte mx-4 mt-[11px] ${cascade(1).className}`} style={cascade(1).style} aria-label="La maison et les proches">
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
                season={now}
                people={members.map((m) => ({ m, mood: isToday(m.mood_at) ? m.mood : null, label: m.id === me.id ? 'Moi' : m.display_name, me: m.id === me.id, attention: pensent.has(m.id) }))}
                onPerson={(m) => (m.id !== me.id && pensent.has(m.id) ? go('recus') : setSheet(m.id === me.id ? { k: 'humeur' } : { k: 'dessin', to: m.id }))}
                scene={scene}
                onSceneEnd={() => setScene(null)}
                cares={state.cares}
                onCare={care}
                since={state.houseSince}
                petted={petted}
                onPet={petAnimal}
                pet={state.pet}
                plots={state.plots}
                gold={state.owned.includes('gamelle:or')}
                fete={fete}
              />
            </div>
            {/* ce qui ne peut pas attendre, tout en haut (Elisa, 2 déc. : « l'accueil, plus pratique ») : un proche pense à
                toi, un anniversaire aujourd'hui. Avant, il fallait descendre tout en bas, jusqu'à « Pour toi ». */}
            <CarteDuMoment place="haut" onAction={surMoment} />
            {/* seul dans la maison : « Inviter un proche », sans sous-texte (Elisa, 3 déc. : plus naturel que
                « Agrandir la famille ») */}
            {actifs === 0 && (
              <LigneMaison
                titre="Inviter un proche"
                icone={<UserRoundPlus size={20} />}
                teinte="lavande"
                onClick={() => {
                  demanderInviter()
                  go('famille')
                }}
                accueil
              />
            )}
            {/* d'autres proches sont là : « Créer une attention », et l'invitation devient un petit bouton discret */}
            {!simple && actifs > 0 && (
              <div className="maison-ligne-accueil flex items-center">
                <LigneMaison
                  titre="Créer une attention"
                  detail="Un petit mot, un dessin ou une carte"
                  icone={<Art name="geste-coeur" size={29} className="saturate-[.72]" />}
                  teinte="creme"
                  onClick={() => setSheet({ k: 'dessin', depuisAccueil: true })}
                  sansFleche
                />
                <button type="button" onClick={() => void inviter()} aria-label="Inviter un proche" className="presse mr-3 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-neutre text-encre/70">
                  <UserRoundPlus size={19} strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>
            )}
          </section>

          {/* « Ton quotidien » (Elisa, 3 déc. : « Pour toi » mélangeait humeur, tâches et publications) : remonté
              au-dessus des défis, une ligne par chose, chacune avec son nom */}
          <section className={`mx-4 mt-[21px] min-w-0 ${cascade(2).className}`} style={cascade(2).style} aria-labelledby="home-quotidien">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2 px-1">
              <h2 id="home-quotidien" className="font-rond text-titre3">Ton quotidien</h2>
              <p className="shrink-0 text-note font-semibold text-brume first-letter:uppercase">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            </div>
            <div className="maison-pour-toi">
              <CarteDuMoment place="bas" onAction={surMoment} />
              {!simple && bebes.length > 0 && <LignesNuits bebes={bebes} onOpen={(bebe) => setSheet({ k: 'nuits', bebe })} />}
              <LigneMaison
                titre="Ton humeur du jour"
                detail={humeurDuJour ? humeurDuJour.label : 'Partager mon humeur'}
                accent={!humeurDuJour}
                icone={humeurDuJour && me.mood ? <Smiley mood={me.mood} size={26} /> : <Smile size={21} strokeWidth={2.2} />}
                teinte="creme"
                onClick={() => setSheet({ k: 'humeur' })}
              />
              {(evenementAvenir || simple) && (
                <LigneMaison
                  titre={evenementAvenir?.title ?? 'Agenda'}
                  detail={evenementAvenir ? [evenementAvenir.label, prepAvenir ? textePreparatifs(prepAvenir) : ''].filter(Boolean).join(' · ') : 'Voir les dates de la famille'}
                  // la date se lit d'un coup d'œil : une petite feuille de calendrier, le mois et le jour
                  icone={evenementAvenir?.at ? <FeuilleDate d={evenementAvenir.at} /> : <CalendarDays size={20} />}
                  teinte="peche"
                  onClick={() => {
                    if (!evenementAvenir?.event) return organiser('agenda')
                    setSheet({ k: 'evenement', e: evenementAvenir.event, at: evenementAvenir.at })
                  }}
                />
              )}
              {!simple && (
                <LigneMaison
                  titre="Tes tâches"
                  detail={taches.length ? `${taches.length} tâche${taches.length > 1 ? 's' : ''} à faire` : 'Tout est fait'}
                  icone={<CircleCheck key={taches.length ? 'a-faire' : 'fait'} size={21} strokeWidth={2.2} className={taches.length ? '' : 'coche-faite'} />}
                  teinte="menthe"
                  onClick={() => organiser('tache')}
                />
              )}
              {!simple && (
                <LigneMaison
                  titre="Les nouvelles de la famille"
                  detail="Retrouve les dernières publications"
                  icone={<MessageCircleHeart size={21} strokeWidth={2.2} />}
                  teinte="lavande"
                  onClick={() => go('fil')}
                />
              )}
            </div>
          </section>

          {/* les défis du jour, juste sous la maison (Elisa, 1er déc. : la maison d'abord, c'est elle le cœur de Nidoo) */}
          {!simple && (
            <div className={`mx-4 ${cascade(3).className}`} style={cascade(3).style}>
              <DefisDuJour
                visible={active && !sheet && !lieux.isOpen}
                avent={av.visible ? { aOuvrir: caseDuJour, etoiles: av.today === 24 ? 3 : 1 } : null}
                onOpen={(d) => {
                  if (d === 'avent') lieux.open({ k: 'avent' })
                  else setSheet({ k: d === 'photo' ? 'defiPhoto' : d })
                }}
              />
            </div>
          )}


          {/* les lieux juste sous « Créer une attention » (demande d'Elisa, 29 novembre) */}
          {!simple && (
            <section className={`mx-4 mt-[17px] ${cascade(4).className}`} style={cascade(4).style} aria-labelledby="home-lieux">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 px-1">
                <h2 id="home-lieux" className="font-rond text-titre3">Nos activités</h2>
                {partieAttendue && (
                  <button type="button" onClick={() => (tap(), lieux.open({ k: 'jeux' }))} className="presse min-h-11 rounded-lg px-1 text-note font-bold text-teinte-fonce">
                    Tout voir
                  </button>
                )}
              </div>
              <div className="maison-lieux maison-lieux-4">
                {lieuxMaison.map(({ k, label, icon, etat, etatLong, statut, action, game }) => (
                  <button key={k} type="button" onClick={() => (tap(), lieux.open({ k, game }))} className={`maison-lieu maison-lieu-${k} presse ${active && !sheet && !lieux.isOpen && activiteAttend(etat, statut) ? 'maison-lieu-attend' : ''}`} aria-label={[action ?? label, etatLong ?? etat].filter(Boolean).join(' · ')}>
                    <span className="maison-lieu-image" aria-hidden="true">{icon}</span>
                    <span className="maison-lieu-nom text-note font-extrabold text-encre">{label}</span>
                    {etat && <span className={`maison-lieu-etat maison-lieu-${statut} whitespace-nowrap`}>{etat}</span>}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* « Ce soir, on mange quoi ? » : une recette de saison, et toutes les recettes d'un toucher (2 déc.) */}
          {!simple && <div className={cascade(5).className} style={cascade(5).style}><CeSoir go={go} /></div>}

          {simple ? (
            /* le mode simple : quatre grands boutons, l'essentiel d'un toucher (réunion UX du 29 novembre) */
            <section className={`mx-4 mt-[17px] grid grid-cols-2 gap-3 ${cascade(3).className}`} style={cascade(3).style} aria-label="L’essentiel">
              {[
                ...(others.length ? [{ k: 'bisou', art: 'geste-bisou', label: 'Faire un bisou', go: () => setSheet({ k: 'pensee' }) }] : []),
                { k: 'photos', art: 'picto-photo', label: 'Voir les photos', go: () => go('fil') },
                ...(others.length ? [{ k: 'carte', art: 'picto-cadeau', label: 'Envoyer une carte', go: () => setSheet({ k: 'dessin' }) }] : []),
                { k: 'question', art: 'picto-bulle', label: 'La question du jour', go: () => setSheet({ k: 'question' }) },
              ].map((x) => (
                <button key={x.k} onClick={() => (tap(), x.go())} className="presse flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-[24px] bg-carte p-3 text-center shadow-carte">
                  <Art name={x.art} size={60} />
                  <span className="text-appel font-bold leading-tight">{x.label}</span>
                </button>
              ))}
            </section>
          ) : null}

        </div>
      </div>

      {sheet?.k === 'humeur' && <MoodSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'pensee' && <ThoughtSheet to={sheet.to} onClose={() => setSheet(null)} />}
      {sheet?.k === 'dessin' && (
        <DrawSheet
          to={sheet.to}
          carte={sheet.carte}
          pourTous={sheet.tous}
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
      {sheet?.k === 'serie' && serie && <SerieSheet serie={serie} onClose={() => setSheet(null)} />}
      {moment && !sheet && duJour === null && (
        <SceneAccueilPanda
          s={moment}
          prenom={me.display_name.split(' ')[0]}
          onCarte={(to) => (tap(), setMoment(null), setSheet({ k: 'dessin', to, carte: 'anniversaire' }))}
          onBisou={(m) => (tap(), setMoment(null), setSheet({ k: 'pensee', to: m }))}
          onClose={() => (tap(), setMoment(null))}
        />
      )}
      {duJour !== null && !sheet && <SerieDuJour gain={duJour.gain} jours={duJour.jours} serie={serie} prenom={me.display_name.split(' ')[0]} onClose={() => (tap(), setDuJour(null))} />}
      {sheet?.k === 'question' && <QuestionSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'photosMaison' && <HousePhotosSheet mode={sheet.mode} index={sheet.index} onAttached={setSouvenirAccroche} onClose={() => setSheet(null)} />}
      {sheet?.k === 'defiPhoto' && <ComposeSheet challenge={challengeOfDay()} onClose={() => setSheet(null)} />}
      {sheet?.k === 'evenement' && <EventDetailSheet event={sheet.e} at={sheet.at} onClose={() => setSheet(null)} />}
      {sheet?.k === 'mot' && <MotPage onClose={() => setSheet(null)} />}
      {sheet?.k === 'petit' && <PetitSheet depart={sheet.p} onClose={() => setSheet(null)} />}
      {sheet?.k === 'semaine' && <SemaineSheet onClose={() => setSheet(null)} onFil={() => (setSheet(null), go('fil'))} />}
      {/* mon anniversaire : une seule fois, dans mon profil, avec mon accord pour l'agenda (Elisa, 29 nov.) */}
      {sheet?.k === 'naissance' && <MonAnniversaireSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'perso' && <PersonnageSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'widgets' && <WidgetsSheet onClose={() => setSheet(null)} />}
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

/** Les nuits de chaque bébé : qui est de garde, ou qui commence ce soir. */
function LignesNuits({ bebes, onOpen }: { bebes: Member[]; onOpen: (bebe: string) => void }) {
  const { state } = useHome()
  const { nuits } = useNuits()
  const now = useMaintenant()
  const { me, members } = state
  if (nuits === null) return null
  return (
    <>
      {bebes.map((b) => {
        const r = nuits?.reglages.find((x) => x.bebe_id === b.id)
        // pas encore réglées : on le propose aux adultes, pas aux enfants
        if (!r && !estAdulte(me)) return null
        const s = resumeNuits(r, nuits?.reveils ?? [], me, members, now)
        return (
          <LigneMaison
            key={b.id}
            titre={`Les nuits ${de(prenomBebe(b))}`}
            detail={s.detail}
            accent={s.accent}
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
  titre, detail, icone, teinte, onClick, accueil = false, accent = false, sansFleche = false, noire = false,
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
  /** un petit bouton à côté de la ligne prend la place de la flèche */
  sansFleche?: boolean
}) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className={`maison-ligne w-full presse ${accueil ? 'maison-ligne-accueil' : ''} ${accent ? 'maison-ligne-attend' : ''}`} data-teinte={teinte}>
      <span className={`maison-icone maison-icone-${teinte} ${noire ? 'maison-icone-nuit-noire' : ''}`} aria-hidden="true">{icone}</span>
      <span className="min-w-0 flex-1">
        <span className="block wrap-break-word text-sous font-extrabold leading-snug">{titre}</span>
        {detail && <span className={`mt-0.5 line-clamp-2 wrap-break-word text-note leading-snug ${accent ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>{detail}</span>}
      </span>
      {!sansFleche && <ChevronRight size={17} className="maison-ligne-fleche shrink-0 text-brume" aria-hidden="true" />}
    </button>
  )
}

/** Le moment de la journée, à côté du bonjour : le soleil qui se lève, le soleil qui tourne doucement, la lune qui se
 *  berce. Il change de lui-même quand l'heure tourne. */
function MomentDuJour({ grand = false }: { grand?: boolean }) {
  const [h, setH] = useState(() => new Date().getHours())
  useEffect(() => {
    const t = window.setInterval(() => setH(new Date().getHours()), 60000)
    return () => window.clearInterval(t)
  }, [])
  const [Icone, k] = h >= 5 && h < 11 ? [Sunrise, 'matin'] : h >= 11 && h < 18 ? [Sun, 'jour'] : [Moon, 'soir']
  return (
    <span className={`moment-du-jour moment-${k} grid shrink-0 place-items-center rounded-full ${grand ? 'h-8 w-7' : 'h-5 w-5'}`} style={grand ? { background: 'transparent' } : undefined} aria-hidden="true">
      <Icone size={grand ? 26 : 13} strokeWidth={2.4} />
    </span>
  )
}

/** La date d'un rendez-vous, comme une petite feuille de calendrier : le mois, et le jour en grand. */
function FeuilleDate({ d }: { d: Date }) {
  return (
    <span className="flex h-full w-full flex-col items-center justify-center leading-none">
      <span className="text-[8.5px] font-extrabold uppercase tracking-wider opacity-80">{d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</span>
      <span className="mt-[1.5px] text-[17px] font-extrabold tabular-nums">{d.getDate()}</span>
    </span>
  )
}
