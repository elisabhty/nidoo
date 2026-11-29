import { CalendarDays, Camera, ChevronRight, Heart, ListChecks, MessageCircleHeart, Mic, Plus, UsersRound, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAvent } from '../components/avent'
import { DefisDuJour, QuestionSheet } from '../components/defis'
import { MotPage } from '../components/motmystere'
import { pettedToday, useCare, usePet } from '../components/care'
import { DecorPage, GoneSheet, useGone } from '../components/decor'
import { DrawingsSheet } from '../components/drawing'
import { DrawSheet } from '../components/planche'
import { HousePhotosSheet } from '../components/housePhotos'
import { InvitationAccueil } from '../components/invitationAccueil'
import { nouveauPetit, PetitSheet, type Petit } from '../components/petit'
import { housePhotoSlots, housePhotoSources } from '../lib/housePhotos'
import House, { type HouseScene } from '../components/House'
import { myTurns } from '../components/jeux'
import { useLieux } from '../components/lieux'
import { PetFigure } from '../components/pet'
import { ComposeSheet, EventDetailSheet, EventSheet, MoodSheet, ThoughtSheet } from '../components/sheets'
import { MonAnniversaireSheet } from '../components/monAnniversaire'
import { CarteDuMoment, humeurCourte, SemaineSheet, type ActionMoment } from '../components/carteDuMoment'
import { PersonnageSheet, WidgetsSheet } from '../components/monPersonnage'
import { useConfort } from '../lib/confort'
import { surRituel } from '../lib/rituels'
import { StarsSheet } from '../components/stars'
import { Art, Avatar, choisir, Sheet, montrerDans } from '../components/ui'
import type { AventAction } from '../lib/avent'
import { challengeOfDay } from '../lib/data'
import { demanderOrganiser } from '../lib/demandes'
import { feel, tap } from '../lib/haptic'
import { shareInvite } from '../lib/share'
import { codeExpire, codeValable, voitLeCode } from '../lib/invitation'
import { homeStories, type HomeStory } from '../lib/homeStories'
import { useHome } from '../lib/store'
import type { Drawing, FamEvent, Member } from '../lib/types'
import { familyLabel, finDe, greeting, isToday, nextOccurrence, season } from '../lib/util'
import type { Go } from '../App'
import { SCENES_JOUEES } from '../lib/scenes'

type Open =
  | null
  | { k: 'humeur' }
  | { k: 'pensee'; to?: Member }
  | { k: 'dessin'; to?: string | null; carte?: string; tous?: boolean; depuisAccueil?: boolean }
  | { k: 'dessins'; start?: Drawing }
  | { k: 'etoiles' }
  | { k: 'decor'; food?: boolean }
  | { k: 'explorer' }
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

export default function Home({ go, active = true }: { go: (t: Go) => void; active?: boolean }) {
  const { state, toast, run, api, reload } = useHome()
  const [sheet, setSheet] = useState<Open>(null)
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
  // « Inviter » d'un geste, tant que la maison compte moins de 3 proches avec l'appli (réunion UX du 29 novembre)
  const actifs = others.filter((m) => !!m.user_id).length
  const raccourcisProches = others.slice(0, 3)
  // les places de la corde : une photo, ou une place libre là où on en a décroché une
  const places = housePhotoSlots(housePhotoSources(state), family.house_photo_ids)
  const photos = places.map((p) => p?.url ?? null)
  const [cordeVue, setCordeVue] = useState(() => {
    try {
      return !!localStorage.getItem('nidoo.corde.vu')
    } catch {
      return true
    }
  })
  const voirCorde = () => {
    setCordeVue(true)
    try {
      localStorage.setItem('nidoo.corde.vu', '1')
    } catch {
      /* rien */
    }
  }
  // toucher une photo de la corde : la remplacer, ou la décrocher (sa place reste libre, elle reste dans le fil)
  const surPhoto = async (i: number) => {
    tap()
    voirCorde()
    const libres = places.filter((p) => !p).length
    const actions = [{ label: 'Remplacer par une autre photo' }, { label: 'Décrocher (la place reste libre)', destructive: true }]
    if (places.length < 5 && !libres) actions.splice(1, 0, { label: 'Accrocher une photo en plus' })
    const c = await choisir({ title: 'Cette photo de la maison', message: 'Elle reste dans le fil même si tu la décroches.', actions })
    const choix = c < 0 ? '' : actions[c].label
    if (choix.startsWith('Remplacer')) setSheet({ k: 'photosMaison', mode: 'replace', index: i })
    if (choix.startsWith('Accrocher')) setSheet({ k: 'photosMaison', mode: 'add' })
    if (choix.startsWith('Décrocher')) {
      const ids = places.map((p, j) => (j === i || !p ? '' : p.id))
      // plus aucune photo : la corde redevient vide
      await run((a) => a.updateFamily(family.id, { house_photo_ids: ids.some(Boolean) ? ids : [] }), 'Photo décrochée : touche le cadre « + » pour en mettre une autre')
    }
  }
  const now = season()
  const care = useCare(() => setSheet({ k: 'decor', food: true }))
  const petAnimal = usePet()
  const petted = pettedToday(state.starLog, me.id)
  const tours = myTurns(state)
  const prochain = upcoming(state.events, 1)[0] ?? null
  const histoires = homeStories(state, me.id, prochain)
  const evenementAvenir = histoires.find((h) => h.kind === 'evenement')
  const nouvellesMaison = histoires.filter((h) => h.kind !== 'evenement')
  const tachesRestantes = state.items.filter((i) => i.kind === 'tache' && !i.done).length
  const organiser = (seg: 'agenda' | 'tache') => {
    tap()
    demanderOrganiser({ seg })
    go('organiser')
  }
  const lieux = useLieux(aventAction)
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
              <Art name="picto-etoile" size={23} /> {family.stars}
            </button>
          </header>

          <CarteDuMoment onAction={surMoment} />

          {/* La maison et les proches restent au cœur de l’accueil. */}
          <div className="mx-4 mt-5">
            <div ref={houseRef} className="relative overflow-hidden rounded-[26px] bg-carte shadow-carte ring-1 ring-black/[0.04]">
              {!cordeVue && places.some(Boolean) && (
                <button
                  onClick={() => {
                    tap()
                    voirCorde()
                  }}
                  className="anim-pop absolute left-1/2 top-[35%] z-20 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-encre/85 py-1.5 pl-3 pr-2 text-note font-semibold text-white shadow-carte backdrop-blur"
                  aria-label="Compris : on touche une photo pour la changer"
                >
                  <span aria-hidden className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-encre/85" />
                  Touche une photo pour la changer
                  <X size={14} aria-hidden="true" className="opacity-75" />
                </button>
              )}
              {/* le cadre 16/10 passé à la maison : elle s'y place au centre, à la bonne taille, et les fenêtres
                  où se tient la famille tombent juste (Elisa, 21 novembre : « la maison un peu plus au centre ») */}
              <House
                ratio={16 / 10}
                type={family.house_type}
                items={houseItems}
                photos={photos}
                onPhoto={(i) => void surPhoto(i)}
                onAddPhoto={(i) => {
                  tap()
                  voirCorde()
                  // une place libre : la photo choisie va à cet endroit ; corde vide : au début
                  setSheet(i < places.length ? { k: 'photosMaison', mode: 'replace', index: i } : { k: 'photosMaison', mode: 'add' })
                }}
                season={now}
                people={members.map((m) => ({ m, mood: isToday(m.mood_at) ? m.mood : null, label: m.id === me.id ? 'Moi' : m.display_name, me: m.id === me.id }))}
                onPerson={(m) => setSheet(m.id === me.id ? { k: 'humeur' } : { k: 'dessin', to: m.id })}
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
          </div>
          {!simple && others.length > 0 && (
            <section className="nidoo-attention mx-4 mt-3 rounded-[25px] p-3.5" aria-labelledby="home-attention">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-[#E7DDFB] text-teinte-fonce" aria-hidden="true">
                    <Heart size={18} strokeWidth={2.4} />
                  </span>
                  <h2 id="home-attention" className="font-rond text-titre3 leading-tight">Créer une attention</h2>
                </div>
                {(others.length > raccourcisProches.length || (others.length > 2 && actifs > 0 && actifs < 3)) && (
                  <button type="button" aria-label="Choisir un destinataire" onClick={() => (tap(), setSheet({ k: 'dessin', depuisAccueil: true }))} className="presse flex min-h-11 items-center gap-0.5 rounded-full px-2 text-note font-bold text-teinte-fonce">
                    Choisir <ChevronRight size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="mt-2 grid grid-flow-col auto-cols-fr gap-1" role="group" aria-label="Destinataires">
                {others.length > 1 && (
                  <button type="button" onClick={() => (tap(), setSheet({ k: 'dessin', to: null, tous: true }))} className="nidoo-recipient presse" aria-label="Créer une attention pour toute la famille">
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-[#E7DDFB] text-teinte-fonce"><UsersRound size={22} aria-hidden="true" /></span>
                    <span>Tous</span>
                  </button>
                )}
                {raccourcisProches.map((m) => {
                  const humeur = humeurCourte(m)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => (tap(), setSheet({ k: 'dessin', to: m.id }))}
                      className="nidoo-recipient presse"
                      aria-label={`Créer une attention pour ${m.display_name}${humeur ? `. Humeur : ${humeur}` : ''}`}
                    >
                      <Avatar m={m} size={44} mood />
                      <span>{m.display_name}</span>
                    </button>
                  )
                })}
                {actifs > 0 && actifs < 3 && others.length <= 2 && (
                  <button type="button" onClick={() => void inviter()} className="nidoo-recipient presse" aria-label="Inviter un proche">
                    <span className="grid h-11 w-11 place-items-center rounded-full border border-dashed border-teinte/50 text-teinte-fonce"><Plus size={22} aria-hidden="true" /></span>
                    <span>Inviter</span>
                  </button>
                )}
              </div>
            </section>
          )}
          {!simple && (
            <section className="mx-4 mt-4" aria-labelledby="home-pratique">
              <h2 id="home-pratique" className="mb-2 px-1 font-rond text-titre3">À venir et à faire</h2>
              <div className="nidoo-raccourcis-maison">
                <button
                  type="button"
                  className="nidoo-raccourci-maison presse"
                  onClick={() => {
                    if (!evenementAvenir?.event) return organiser('agenda')
                    tap()
                    setSheet({ k: 'evenement', e: evenementAvenir.event, at: evenementAvenir.at })
                  }}
                >
                  <span className="nidoo-raccourci-icône nidoo-raccourci-agenda"><CalendarDays size={20} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-legende font-bold text-brume">{evenementAvenir?.label ?? 'Agenda'}</span>
                    <span className="block break-words text-sous font-extrabold">{evenementAvenir?.title ?? 'Voir les dates'}</span>
                  </span>
                  <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
                </button>
                <button type="button" className="nidoo-raccourci-maison presse" onClick={() => organiser('tache')}>
                  <span className="nidoo-raccourci-icône nidoo-raccourci-tache"><ListChecks size={21} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-legende font-bold text-brume">Liste partagée</span>
                    <span className="block text-sous font-extrabold">{tachesRestantes ? `${tachesRestantes} tâche${tachesRestantes > 1 ? 's' : ''} à faire` : 'Voir les tâches'}</span>
                  </span>
                  <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
                </button>
              </div>
            </section>
          )}
          {!simple && (
            <div className="mx-4 mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Activités de la maison">
              <button
                type="button"
                onClick={() => (tap(), lieux.open({ k: 'jeux' }))}
                className={`nidoo-activite presse ${tours.length ? 'nidoo-activite-attendue' : ''}`}
              >
                <img src="./art/jeu-puissance4.webp" alt="" width={29} height={29} className="shrink-0 object-contain" />
                <span className="min-w-0 flex-1">{tours.length ? 'À toi de jouer' : 'Jouer ensemble'}</span>
                {!!tours.length && <span className="nidoo-activite-nombre" aria-label={`${tours.length} partie${tours.length > 1 ? 's' : ''}`}>{tours.length}</span>}
              </button>
              <button
                type="button"
                onClick={() => (tap(), setSheet({ k: 'explorer' }))}
                className="nidoo-activite presse"
                aria-label="Explorer : compagnon, potager et centre commercial"
              >
                <img src="./art/plant-pousse.webp" alt="" width={29} height={29} className="shrink-0 object-contain" />
                <span className="min-w-0 flex-1">Explorer</span>
                <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
              </button>
            </div>
          )}
          {/* seul dans la maison (ou avec des petits sans téléphone) : l'invitation d'abord, c'est la prochaine chose à
              faire ; et les petits, qu'on ajoute soi-même (les cinq familles : les Martin, Inès et Lou) */}
          {!others.some((m) => !!m.user_id) && (
            <InvitationAccueil
              me={me}
              code={voitLeCode(me) && !codeExpire(family) ? family.invite_code : null}
              onInviter={() => void inviter()}
              onPetit={() => (tap(), setSheet({ k: 'petit', p: nouveauPetit() }))}
            />
          )}
          {/* les défis du jour, juste sous la maison : on les voit sans faire défiler (Elisa, 29 nov.) ; en mode
              simple, la question du jour a son grand bouton plus bas */}
          {!simple && (
            <DefisDuJour
              avent={av.visible ? { aOuvrir: caseDuJour, etoiles: av.today === 24 ? 3 : 1 } : null}
              onOpen={(d) => {
                if (d === 'avent') lieux.open({ k: 'avent' })
                else setSheet({ k: d === 'photo' ? 'defiPhoto' : d })
              }}
            />
          )}
          {/* Une chronique vivante, alimentée uniquement par les vrais moments de cette maison (seul et sans rien encore :
              pas de chronique, l'invitation juste au-dessus suffit). */}
          {(simple ? histoires : nouvellesMaison).length > 0 && <section className="mx-5 mt-4 rounded-[22px] bg-carte pb-1 pt-3.5 shadow-carte" aria-labelledby="home-chronique">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 px-4">
              <h2 id="home-chronique" className="font-rond text-titre3">La vie de notre maison</h2>
              <button
                onClick={() => {
                  tap()
                  go('fil')
                }}
                className="presse -mr-1 flex min-h-11 items-center px-1 text-note font-bold text-teinte-fonce"
              >
                Ouvrir le fil
              </button>
            </div>
            {(simple ? histoires : nouvellesMaison).map((h, index) => (
              <button
                key={h.id}
                onClick={() => {
                  tap()
                  if (h.event) setSheet({ k: 'evenement', e: h.event, at: h.at })
                  else go(h.target)
                }}
                className="presse relative flex min-h-[72px] w-full items-center gap-3 px-4 py-2.5 text-left"
              >
                {/* un trait fin entre deux nouvelles, aligné sur le texte */}
                {index > 0 && <span aria-hidden className="absolute left-[72px] right-4 top-0 h-px bg-trait" />}
                <Vignette h={h} />
                <span className="min-w-0 flex-1">
                  <span className="block text-note font-semibold text-teinte-fonce">{h.label}</span>
                  <span className="line-clamp-2 block text-sous font-bold leading-snug text-encre">{h.title}</span>
                  <span className="line-clamp-2 block text-note text-brume">{h.detail}</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-pale" aria-hidden="true" />
              </button>
            ))}
          </section>}
          {simple ? (
            /* le mode simple : quatre grands boutons, l'essentiel d'un toucher (réunion UX du 29 novembre) */
            <section className="mx-4 mt-5 grid grid-cols-2 gap-3" aria-label="L’essentiel">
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
      {sheet?.k === 'explorer' && (
        <Sheet title="Explorer" onClose={() => setSheet(null)}>
          {/* les jeux n'y sont plus (ils ont leur bouton sous la maison), ni le calendrier de l'Avent (dans les défis du
              jour) : chaque chose à un seul endroit */}
          <div className="grid grid-cols-2 gap-2.5 pb-2">
            {[
              { k: 'compagnon' as const, label: state.pet ? state.pet.name : 'Un compagnon', hint: state.pet ? 'Le compagnon de la maison' : 'Adopter un animal', icon: state.pet ? <PetFigure pet={state.pet} className="w-14" /> : <img src="./art/pet-chat.webp" alt="" className="h-14 w-14 object-contain" /> },
              { k: 'potager' as const, label: 'Le potager', hint: 'Planter et récolter', icon: <img src={`./art/${state.plots[0] ? state.plots[0].plant : 'plant-pousse'}.webp`} alt="" className="h-14 w-14 object-contain" /> },
              { k: 'centre' as const, label: 'Centre commercial', hint: 'Déco, vêtements, animalerie', icon: <img src="./art/centre-commercial.webp" alt="" className="h-14 w-[84px] object-contain" /> },
            ].map((x, i, tous) => (
              <button
                key={x.k}
                onClick={() => {
                  tap()
                  setSheet(null)
                  lieux.open({ k: x.k })
                }}
                className={`presse flex flex-col items-center gap-1 rounded-[22px] bg-carte px-2 pb-3 pt-4 text-center shadow-carte ${i === tous.length - 1 && tous.length % 2 ? 'col-span-2' : ''}`}
              >
                {x.icon}
                <span className="mt-1 text-sous font-bold">{x.label}</span>
                <span className="text-note text-brume">{x.hint}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {sheet?.k === 'decor' && <DecorPage food={sheet.food} onClose={() => setSheet(null)} />}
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

/** Ce qu'on voit à gauche d'une nouvelle : la date de l'événement, la photo elle-même, le portrait de qui a écrit. */
function Vignette({ h }: { h: HomeStory }) {
  if (h.kind === 'evenement' && h.at) {
    const mois = h.at.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')
    return (
      <span className="flex h-11 w-11 shrink-0 flex-col overflow-hidden rounded-[13px] bg-[#FFF3F1] text-center" aria-hidden>
        <span className="block bg-rouge py-[1px] text-[10px] font-bold uppercase leading-[13px] tracking-[0.04em] text-white">{mois}</span>
        <span className="flex flex-1 items-center justify-center font-rond text-[19px] font-bold leading-none text-encre">{h.at.getDate()}</span>
      </span>
    )
  }
  if (h.kind === 'photo' && h.image)
    return (
      <span className="relative h-11 w-11 shrink-0" aria-hidden>
        <img src={h.image} alt="" className="h-11 w-11 rounded-[13px] object-cover" />
        {h.member && (
          <span className="absolute -bottom-1 -right-1 rounded-full ring-2 ring-carte">
            <Avatar m={h.member} size={20} />
          </span>
        )}
      </span>
    )
  if ((h.kind === 'message' || h.kind === 'photo') && h.member)
    return (
      <span className="relative h-11 w-11 shrink-0" aria-hidden>
        <Avatar m={h.member} size={44} />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-teinte text-white ring-2 ring-carte">
          {h.vocal ? <Mic size={10} strokeWidth={2.6} /> : h.kind === 'photo' ? <Camera size={10} strokeWidth={2.6} /> : <MessageCircleHeart size={10} strokeWidth={2.6} />}
        </span>
      </span>
    )
  const Icone = h.kind === 'photo' ? Camera : h.kind === 'message' ? MessageCircleHeart : h.kind === 'evenement' ? CalendarDays : Heart
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-teinte-doux text-teinte-fonce" aria-hidden>
      <Icone size={20} strokeWidth={2} />
    </span>
  )
}
