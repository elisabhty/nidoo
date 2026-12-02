import { CalendarDays, Check, ChevronRight, ListChecks, MessageCircleHeart, UserRoundPlus } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useAvent } from '../components/avent'
import { DefisDuJour, QuestionSheet } from '../components/defis'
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
import { CarteDuMoment, SemaineSheet, type ActionMoment } from '../components/carteDuMoment'
import { PersonnageSheet, WidgetsSheet } from '../components/monPersonnage'
import { useConfort } from '../lib/confort'
import { surRituel } from '../lib/rituels'
import { StarsSheet } from '../components/stars'
import { Art, Avatar, choisir, Etoiles, montrerDans, Volet } from '../components/ui'
import type { AventAction } from '../lib/avent'
import { challengeOfDay } from '../lib/data'
import { demanderInviter, demanderOrganiser } from '../lib/demandes'
import { detailTache, tacheALAccueil } from '../lib/accueil'
import { attentionsEnAttente } from '../lib/attentions'
import { bravo } from '../lib/fete'
import { feel, select, success, tap } from '../lib/haptic'
import { shareInvite } from '../lib/share'
import { codeValable, voitLeCode } from '../lib/invitation'
import { homeStories, type HomeStory } from '../lib/homeStories'
import { actionsAPreparer, preparationsParEvenement } from '../lib/lienTaches'
import { GAMES } from '../lib/jeux'
import { PARTIES } from '../lib/parties'
import { useHome } from '../lib/store'
import { CeSoir } from '../components/ceSoir'
import type { Drawing, FamEvent, ListItem, Member } from '../lib/types'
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

type TuileLieu = {
  k: Exclude<Lieu['k'], 'avent'>
  label: string
  icon: ReactNode
  etat: string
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
  const { family, me, members, houseItems } = state
  const others = members.filter((m) => m.id !== me.id)
  const inviter = async () => {
    tap()
    // un code expiré se remplace tout seul avant le partage ; sinon (pas responsable, pas de réseau) : la page Famille
    const f = await codeValable(api, family, voitLeCode(me), true)
    if (!f) return go('famille')
    if (f.invite_code !== family.invite_code) void reload().catch(() => undefined)
    if ((await shareInvite(family.name, f.invite_code)) === 'copie') toast('Invitation copiée')
  }
  // la carte du moment : ce qu'elle demande d'ouvrir
  const surMoment = (a: ActionMoment) => {
    if (a.k === 'recus') go('recus')
    else if (a.k === 'carte') setSheet({ k: 'dessin', to: a.to, carte: 'anniversaire' })
    else setSheet({ k: a.k })
  }
  // un rappel touché (la question du soir, la semaine du dimanche) : on l'ouvre
  useEffect(() => surRituel((r) => setSheet({ k: r })), [])
  const { simple } = useConfort()
  const actifs = others.filter((m) => !!m.user_id).length
  // les places de la corde : une photo, ou une place libre là où on en a décroché une
  const places = housePhotoSlots(housePhotoSources(state), family.house_photo_ids)
  const photos = places.map((p) => p?.url ?? null)
  // toucher une photo de la corde : la remplacer, ou la décrocher (sa place reste libre, elle reste dans le fil)
  const surPhoto = async (i: number) => {
    tap()
    const libres = places.filter((p) => !p).length
    const actions = [{ label: 'Remplacer par une autre photo' }, { label: 'Décrocher (la place reste libre)', destructive: true }]
    if (places.length < 5 && !libres) actions.splice(1, 0, { label: 'Accrocher une photo en plus' })
    const c = await choisir({ title: 'Cette photo de la maison', message: 'Elle reste dans le fil même si tu la décroches.', actions })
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
  const aPreparer = evenementAvenir?.event ? preparationsParEvenement(state.items).get(evenementAvenir.event.id) ?? 0 : 0
  const nouvelle = histoires.find((h) => h.kind === 'photo' || h.kind === 'message')
  const publicationId = nouvelle?.publicationId
  const taches = state.items.filter((i) => i.kind === 'tache' && !i.done)
  // la tâche qu'on peut cocher d'ici : la seule de la liste, sinon la plus récente des miennes (lib/accueil.ts)
  const { tache, autres: autresTaches } = tacheALAccueil(taches, me.id) ?? { tache: undefined, autres: 0 }
  // une tâche cochée d'ici : la suivante prend sa place en fondu (rien ne clignote)
  const cochees = useRef(0)
  const cocherTache = (t: ListItem) => {
    cochees.current += 1
    void run((a) => a.toggleItem(t, me.id), undefined, (st) => ({ ...st, items: st.items.map((i) => (i.id === t.id ? { ...i, done: true, done_by: me.id } : i)) }))
  }
  const organiser = (seg: 'agenda' | 'tache', tache?: string) => {
    demanderOrganiser({ seg, tache })
    go('organiser', !tache)
  }
  const lieux = useLieux(aventAction)
  const care = useCare(() => lieux.open({ k: 'centre', achat: { article: 'croquettes', retour: 'Retour à Maison' } }))
  // « À retenir » : seulement quand il y a quelque chose (une attention, une date proche, des tâches, une nouvelle)
  const [momentPresent, setMomentPresent] = useState(false)
  const lignesPourToi: ReactNode[] = [
    ...(evenementAvenir || simple
      ? [
          <LigneMaison
            key="agenda"
            titre={evenementAvenir?.title ?? 'Agenda'}
            detail={evenementAvenir ? [evenementAvenir.label, aPreparer ? actionsAPreparer(aPreparer) : ''].filter(Boolean).join(' · ') : 'Voir les dates de la famille'}
            // la date se lit d'un coup d'œil : une petite feuille de calendrier, le mois et le jour
            icone={evenementAvenir?.at ? <FeuilleDate d={evenementAvenir.at} /> : <CalendarDays size={20} />}
            teinte="peche"
            onClick={() => {
              if (!evenementAvenir?.event) return organiser('agenda')
              setSheet({ k: 'evenement', e: evenementAvenir.event, at: evenementAvenir.at })
            }}
          />,
        ]
      : []),
    ...(!simple && taches.length > 0
      ? [tache ? (
          // une tâche qu'on coche d'ici, sans passer par Organiser
          <LigneTache
            // (une tâche cochée qui reviendrait — l'envoi a échoué — revient neuve, pas encore cochée)
            key={`tache-${tache.id}-${cochees.current}`}
            titre={tache.title}
            detail={detailTache(tache, autresTaches, me.id, members)}
            // la seule tâche, avec d'autres lignes autour : elle se replie d'abord (rien ne saute)
            replie={!autresTaches && (momentPresent || !!evenementAvenir || (!!nouvelle && !!publicationId))}
            arrive={cochees.current > 0}
            onOuvrir={() => organiser('tache', tache.id)}
            onFaite={() => cocherTache(tache)}
          />
        ) : (
          <LigneMaison
            key="taches"
            titre={`${taches.length} tâches à faire`}
            detail="À faire · La liste de la maison"
            icone={<ListChecks size={20} />}
            teinte="menthe"
            onClick={() => organiser('tache')}
            arrive={cochees.current > 0}
          />
        )]
      : []),
    ...(!simple && nouvelle && publicationId
      ? [<LigneMaison key="fil" titre={nouvelle.title} detail={`Dans le fil · ${nouvelle.label}`} icone={<PortraitNouvelle h={nouvelle} />} teinte="lavande" onClick={() => ouvrirPublication(publicationId)} />]
      : []),
  ]
  const aRetenir = momentPresent || lignesPourToi.length > 0
  // « Pour toi » qui se replie (la dernière tâche cochée) garde ses lignes dessinées le temps de se fermer : rien ne saute
  const dernieresLignes = useRef<ReactNode[]>([])
  if (aRetenir) dernieresLignes.current = lignesPourToi
  const lignesMontrees = aRetenir ? lignesPourToi : dernieresLignes.current
  // les trois lieux de la maison, chacun avec un mot sur ce qui l'attend
  const aujourdHui = todayKey()
  const nourri = state.cares.some((c) => c.item_key === 'compagnon' && c.day === aujourdHui)
  const arrose = state.cares.some((c) => c.item_key === 'potager' && c.day === aujourdHui)
  const aCueillir = state.plots.some((p) => {
    const info = plantOf(p.plant)
    return !!info && p.growth >= info.ripe
  })
  const potagerInstalle = houseItems.includes('potager')
  const lieuxMaison: TuileLieu[] = [
    {
      k: 'jeux',
      label: jeuAttendu?.name ?? 'Jeux',
      icon: <Art name={jeuAttendu?.art ?? 'jeu-puissance4'} size={44} />,
      // la pastille tient sur une ligne dans la grille de quatre (« À toi de jouer » passait sur deux lignes)
      etat: partieAttendue ? 'À toi !' : tours.length > 1 ? `${tours.length} parties` : 'À plusieurs',
      etatLong: partieAttendue ? 'À toi de jouer' : undefined,
      action: jeuAttendu ? `Reprendre ${jeuAttendu.name}` : undefined,
      game: partieAttendue?.id,
      statut: partieAttendue ? 'a-toi' : 'disponible',
    },
    {
      k: 'compagnon',
      label: 'Compagnon',
      icon: state.pet ? <PetFigure pet={state.pet} className="h-12 w-12" /> : <Art name="pet-chat" size={46} />,
      etat: !state.pet ? 'À adopter' : nourri ? `${state.pet.name} est repu` : `${state.pet.name} a faim`,
      statut: !state.pet ? 'disponible' : nourri ? 'termine' : 'a-faire',
    },
    {
      k: 'potager',
      label: 'Potager',
      icon: <Art name={state.plots[0]?.plant ?? 'plant-pousse'} size={46} />,
      etat: !potagerInstalle ? 'À installer' : aCueillir ? 'À cueillir' : !state.plots.length ? 'À semer' : arrose ? 'Arrosé' : 'À arroser',
      statut: !potagerInstalle || !state.plots.length ? 'disponible' : aCueillir || !arrose ? 'a-faire' : 'termine',
    },
    { k: 'centre', label: 'Boutique', icon: <Art name="centre-commercial" size={48} />, etat: 'Décorer', statut: 'disponible' },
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
          <header className="nidoo-home-titre px-5 pb-1">
            <button type="button" onClick={() => (tap(), setSheet({ k: 'humeur' }))} className="nidoo-home-humeur presse flex h-11 w-11 items-center justify-center rounded-full bg-carte shadow-carte" aria-label="Mon humeur du jour">
              <Avatar m={me} size={40} mood />
            </button>
            <p className="nidoo-home-salutation min-w-0 break-words text-note font-semibold text-brume">{greeting()}, {me.display_name}</p>
            <h1 className="nidoo-home-nom min-w-0 break-words font-rond text-titre1 font-extrabold leading-[1.11] tracking-[-0.035em]">{familyLabel(family.name)}</h1>
            <button
              type="button"
              onClick={() => (tap(), setSheet({ k: 'etoiles' }))}
              className="nidoo-home-etoiles presse flex min-h-11 items-center gap-1 rounded-full bg-[#FFF6DE] px-2.5 font-bold tabular-nums text-[#5F4417]"
              aria-label={`${family.stars} étoiles. Comment en gagner`}
            >
              <Etoiles n={family.stars} />
            </button>
          </header>

          <section className="maison-carte mx-4 mt-[11px]" aria-label="La maison et les proches">
            <div ref={houseRef} className="maison-scene relative overflow-hidden">
              <House
                ratio={16 / 10}
                type={family.house_type}
                items={houseItems}
                photos={photos}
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
              />
            </div>
            {/* ce qui ne peut pas attendre, tout en haut (Elisa, 2 déc. : « l'accueil, plus pratique ») : un proche pense à
                toi, un anniversaire aujourd'hui. Avant, il fallait descendre tout en bas, jusqu'à « Pour toi ». */}
            <CarteDuMoment place="haut" onAction={surMoment} />
            {/* seul dans la maison : une ligne qui mène à l'invitation, à la place de la grande carte (Elisa, 29 nov. :
                « ça nous enlève la carte qui sert à rien, et ça passe directement à Dans la maison ») */}
            {actifs === 0 && (
              <LigneMaison
                // des profils déjà là (les enfants…) mais personne d'autre n'a NIDOO : « Agrandir la famille »
                titre={members.length > 1 ? 'Agrandir la famille' : 'Invite tes proches'}
                detail={members.length > 1 ? 'Invite tes proches à vous rejoindre' : 'Construis ton cocon familial'}
                icone={<UserRoundPlus size={20} />}
                teinte="lavande"
                onClick={() => {
                  demanderInviter()
                  go('famille')
                }}
                accueil
              />
            )}
            {!simple && actifs > 0 && (
              <LigneMaison
                titre="Créer une attention"
                detail="Un petit mot, un dessin ou une carte"
                icone={<Art name="geste-coeur" size={29} className="saturate-[.72]" />}
                teinte="creme"
                onClick={() => setSheet({ k: 'dessin', depuisAccueil: true })}
                accueil
              />
            )}
          </section>


          {/* les défis du jour, juste sous la maison (Elisa, 1er déc. : la maison d'abord, c'est elle le cœur de Nidoo) */}
          {!simple && (
            <div className="mx-4">
              <DefisDuJour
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
            <section className="mx-4 mt-[17px]" aria-labelledby="home-lieux">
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
                  <button key={k} type="button" onClick={() => (tap(), lieux.open({ k, game }))} className="maison-lieu presse" aria-label={action ? `${action} · ${etatLong ?? etat}` : etatLong ? `${label} · ${etatLong}` : undefined}>
                    <span className="maison-lieu-image" aria-hidden="true">{icon}</span>
                    <span className="maison-lieu-nom text-note font-extrabold text-encre">{label}</span>
                    <span className={`maison-lieu-etat maison-lieu-${statut} whitespace-nowrap`}>{etat}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* « Ce soir, on mange quoi ? » : une recette de saison, et toutes les recettes d'un toucher (2 déc.) */}
          {!simple && <CeSoir go={go} />}

          {simple ? (
            /* le mode simple : quatre grands boutons, l'essentiel d'un toucher (réunion UX du 29 novembre) */
            <section className="mx-4 mt-[17px] grid grid-cols-2 gap-3" aria-label="L’essentiel">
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

          {/* Les rappels apparaissent seulement lorsqu’il y a quelque chose à consulter. */}
          <Volet ouvert={aRetenir}>
          <section className="mx-4 mt-[21px] min-w-0" aria-labelledby="home-pour-toi">
            <h2 id="home-pour-toi" className="mb-2 px-1 font-rond text-titre3">Pour toi</h2>
            <div className="maison-pour-toi">
              <CarteDuMoment place="bas" onAction={surMoment} onPresence={setMomentPresent} />
              {lignesMontrees.slice(0, momentPresent ? 3 : 4)}
            </div>
          </section>
          </Volet>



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
      {sheet?.k === 'question' && <QuestionSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'photosMaison' && <HousePhotosSheet mode={sheet.mode} index={sheet.index} onClose={() => setSheet(null)} />}
      {sheet?.k === 'defiPhoto' && <ComposeSheet challenge={challengeOfDay()} onClose={() => setSheet(null)} />}
      {sheet?.k === 'evenement' && <EventDetailSheet event={sheet.e} at={sheet.at} onClose={() => setSheet(null)} />}
      {sheet?.k === 'mot' && <MotPage onClose={() => setSheet(null)} />}
      {sheet?.k === 'petit' && <PetitSheet depart={sheet.p} onClose={() => setSheet(null)} />}
      {sheet?.k === 'semaine' && <SemaineSheet onClose={() => setSheet(null)} onFil={() => (setSheet(null), go('fil'))} />}
      {/* mon anniversaire : une seule fois, dans mon profil, avec mon accord pour l'agenda (Elisa, 29 nov.) */}
      {sheet?.k === 'naissance' && <MonAnniversaireSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'perso' && <PersonnageSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'widgets' && <WidgetsSheet onClose={() => setSheet(null)} />}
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

function LigneMaison({
  titre, detail, icone, teinte, onClick, accueil = false, arrive = false,
}: {
  titre: string
  detail: string
  icone: ReactNode
  teinte: 'lavande' | 'peche' | 'menthe' | 'creme'
  onClick: () => void
  accueil?: boolean
  /** elle prend la place d'une ligne qui vient de partir (une tâche cochée) : en fondu */
  arrive?: boolean
}) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className={`maison-ligne w-full presse ${accueil ? 'maison-ligne-accueil' : ''} ${arrive ? 'anim-fondu' : ''}`}>
      <span className={`maison-icone maison-icone-${teinte}`} aria-hidden="true">{icone}</span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sous font-extrabold leading-snug">{titre}</span>
        <span className="mt-0.5 line-clamp-2 break-words text-note leading-snug text-brume">{detail}</span>
      </span>
      <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
    </button>
  )
}

/** La date d'un rendez-vous, comme une petite feuille de calendrier : le mois, et le jour en grand. */
function FeuilleDate({ d }: { d: Date }) {
  return (
    <span className="flex h-full w-full flex-col items-center justify-center leading-none">
      <span className="text-[8.5px] font-extrabold uppercase tracking-[0.05em] opacity-80">{d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</span>
      <span className="mt-[1.5px] text-[17px] font-extrabold tabular-nums">{d.getDate()}</span>
    </span>
  )
}

/** Une tâche qu'on coche depuis l'accueil (Elisa, 2 déc. : « l'accueil, plus pratique »), sans passer par Organiser.
 *  Son rond à gauche — touché, il se coche, le titre se barre, des confettis en sortent (les mêmes temps que dans
 *  Organiser), puis la ligne laisse sa place. Touché de nouveau avant qu'elle parte : on se ravise, rien n'est envoyé.
 *  Le reste de la ligne ouvre la tâche dans Organiser, comme avant.
 *  replie : la ligne se referme avant de partir (il reste autre chose dans « Pour toi » : rien ne saute) ;
 *  arrive : elle prend la place d'une tâche qu'on vient de cocher, en fondu. */
function LigneTache({ titre, detail, replie, arrive, onOuvrir, onFaite }: { titre: string; detail: string; replie: boolean; arrive: boolean; onOuvrir: () => void; onFaite: () => void }) {
  const [faite, setFaite] = useState(false)
  const [partie, setPartie] = useState(false)
  const rond = useRef<HTMLSpanElement>(null)
  const minuteries = useRef<number[]>([])
  // ce qui reste à envoyer si l'accueil se ferme pendant que la ligne s'en va (la tâche est bien cochée)
  const aEnvoyer = useRef<(() => void) | null>(null)
  const oublier = () => {
    minuteries.current.forEach((t) => window.clearTimeout(t))
    minuteries.current = []
  }
  useEffect(
    () => () => {
      oublier()
      aEnvoyer.current?.()
      aEnvoyer.current = null
    },
    [],
  )
  const quand = useRef(0)
  const cocher = () => {
    if (partie) return
    if (faite) {
      // (un double toucher trop vif ne décoche pas : il faut vraiment le vouloir)
      if (performance.now() - quand.current < 400) return
      tap()
      oublier()
      aEnvoyer.current = null
      setFaite(false)
      return
    }
    select()
    quand.current = performance.now()
    setFaite(true)
    const plusTard = (f: () => void, ms: number) => minuteries.current.push(window.setTimeout(f, ms))
    const envoyer = () => {
      aEnvoyer.current = null
      onFaite()
    }
    aEnvoyer.current = envoyer
    plusTard(() => {
      // l'accueil n'est plus à l'écran (on a changé d'onglet entre-temps) : la tâche se coche, sans la fête
      if (!rond.current?.getClientRects().length) return
      success()
      bravo(rond.current)
    }, 650)
    if (replie) plusTard(() => setPartie(true), 1050)
    plusTard(envoyer, replie ? 1380 : 1350)
  }
  return (
    <Volet ouvert={!partie} className="maison-volet-ligne">
      <div className={`maison-ligne w-full ${arrive ? 'anim-fondu' : ''}`}>
        <button type="button" role="checkbox" aria-checked={faite} aria-label={`Cocher ${titre}`} onClick={cocher} data-haptique="non" data-calme className="-m-[3px] flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-150 active:scale-90">
          {faite ? (
            <span ref={rond} className="coche-saut flex h-[26px] w-[26px] items-center justify-center rounded-full bg-teinte text-white">
              <Check size={16} strokeWidth={3.2} aria-hidden="true" />
            </span>
          ) : (
            <span className="block h-[26px] w-[26px] rounded-full border-[1.5px] border-[rgba(60,56,82,0.38)]" />
          )}
        </button>
        {/* cochée, elle s'en va : on ne l'ouvre plus (le rond, lui, permet encore de se raviser) */}
        <button type="button" aria-disabled={faite || undefined} onClick={() => !faite && (tap(), onOuvrir())} className={`-my-[10px] -mr-[13px] flex min-w-0 flex-1 items-center gap-[11px] self-stretch py-[10px] pr-[13px] text-left ${faite ? '' : 'presse'}`} data-calme>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sous font-extrabold leading-snug"><span className={faite ? 'barre-lente' : ''}>{titre}</span></span>
            <span className="mt-0.5 line-clamp-2 break-words text-note leading-snug text-brume">{detail}</span>
          </span>
          <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
        </button>
      </div>
    </Volet>
  )
}

function PortraitNouvelle({ h }: { h: HomeStory }) {
  if (h.image) return <img src={h.image} alt="" loading="lazy" className="h-full w-full object-cover" />
  if (h.member) return <Avatar m={h.member} size={38} />
  return <MessageCircleHeart size={20} />
}
