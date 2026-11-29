import { CalendarDays, ChevronRight, Compass, Gamepad2, Heart, ListChecks, MessageCircleHeart, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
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
import { ComposeSheet, EventDetailSheet, MoodSheet, ThoughtSheet } from '../components/sheets'
import { MonAnniversaireSheet } from '../components/monAnniversaire'
import { CarteDuMoment, SemaineSheet, type ActionMoment } from '../components/carteDuMoment'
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
  | { k: 'defis' }
  | { k: 'question'; depuisDefis?: boolean }
  | { k: 'defiPhoto'; depuisDefis?: boolean }
  | { k: 'photosMaison'; mode: 'add' | 'replace'; index?: number }
  | { k: 'mot'; depuisDefis?: boolean }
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
  const nouvelle = histoires.find((h) => h.kind === 'photo' || h.kind === 'message')
  const tachesRestantes = state.items.filter((i) => i.kind === 'tache' && !i.done).length
  const organiser = (seg: 'agenda' | 'tache') => {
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

          <section className="maison-carte mx-4 mt-3" aria-label="La maison et les proches">
            <div ref={houseRef} className="maison-scene relative overflow-hidden">
              <House
                ratio={16 / 10}
                type={family.house_type}
                items={houseItems}
                photos={photos}
                onPhoto={(i) => void surPhoto(i)}
                onAddPhoto={(i) => {
                  tap()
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
            {!simple && others.length > 0 && (
              <LigneMaison
                titre="Créer une attention"
                detail="Un petit mot, un dessin ou une carte"
                icone={<Heart size={20} />}
                teinte="lavande"
                onClick={() => setSheet({ k: 'dessin', depuisAccueil: true })}
                accueil
              />
            )}
          </section>

          {actifs === 0 && (
            <InvitationAccueil
              code={voitLeCode(me) && !codeExpire(family) ? family.invite_code : null}
              onInviter={() => void inviter()}
              onPetit={() => (tap(), setSheet({ k: 'petit', p: nouveauPetit() }))}
            />
          )}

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

          <div className={`maison-sections mx-4 mt-5 ${simple ? 'maison-sections-simple' : ''}`}>
            <section className="min-w-0" aria-labelledby="home-retenir">
              <h2 id="home-retenir" className="mb-2 px-1 font-rond text-titre3">À retenir</h2>
              <div className="maison-carte">
                <CarteDuMoment onAction={surMoment} />
                <LigneMaison
                  titre={evenementAvenir?.title ?? 'Agenda'}
                  detail={evenementAvenir ? `Agenda · ${evenementAvenir.label}` : 'Voir les dates de la famille'}
                  icone={<CalendarDays size={20} />}
                  teinte="peche"
                  onClick={() => {
                    if (!evenementAvenir?.event) return organiser('agenda')
                    setSheet({ k: 'evenement', e: evenementAvenir.event, at: evenementAvenir.at })
                  }}
                />
                {!simple && (
                  <>
                    <LigneMaison
                      titre="Liste de tâches"
                      detail={tachesRestantes ? `${tachesRestantes} tâche${tachesRestantes > 1 ? 's' : ''} à faire` : 'Aucune tâche en cours'}
                      icone={<ListChecks size={20} />}
                      teinte="menthe"
                      onClick={() => organiser('tache')}
                    />
                    {nouvelle && (
                      <LigneMaison
                        titre="Dans le fil"
                        detail={`${nouvelle.label} · ${nouvelle.title}`}
                        icone={<PortraitNouvelle h={nouvelle} />}
                        teinte="lavande"
                        onClick={() => go('fil')}
                      />
                    )}
                  </>
                )}
              </div>
            </section>

            {!simple && (
              <section className="min-w-0" aria-labelledby="home-activites">
                <h2 id="home-activites" className="mb-2 px-1 font-rond text-titre3">Activités</h2>
                <div className="maison-carte">
                  <LigneMaison
                    titre="Jouer ensemble"
                    detail={tours.length ? `${tours.length} partie${tours.length > 1 ? 's t’attendent' : ' t’attend'}` : 'Jeux à deux ou en famille'}
                    icone={<Gamepad2 size={20} />}
                    teinte="lavande"
                    onClick={() => lieux.open({ k: 'jeux' })}
                  />
                  <LigneMaison
                    titre="Défis du jour"
                    detail={av.visible ? 'Question, photo, mot mystère et Avent' : 'Question, photo et mot mystère'}
                    icone={<Sparkles size={19} />}
                    teinte="peche"
                    onClick={() => setSheet({ k: 'defis' })}
                  />
                  <LigneMaison
                    titre="Explorer"
                    detail="Compagnon, potager et boutiques"
                    icone={<Compass size={20} />}
                    teinte="menthe"
                    onClick={() => setSheet({ k: 'explorer' })}
                  />
                </div>
              </section>
            )}
          </div>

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
      {sheet?.k === 'question' && <QuestionSheet onClose={() => setSheet(sheet.depuisDefis ? { k: 'defis' } : null)} />}
      {sheet?.k === 'photosMaison' && <HousePhotosSheet mode={sheet.mode} index={sheet.index} onClose={() => setSheet(null)} />}
      {sheet?.k === 'defiPhoto' && <ComposeSheet challenge={challengeOfDay()} onClose={() => setSheet(sheet.depuisDefis ? { k: 'defis' } : null)} />}
      {sheet?.k === 'evenement' && <EventDetailSheet event={sheet.e} at={sheet.at} onClose={() => setSheet(null)} />}
      {sheet?.k === 'mot' && <MotPage onClose={() => setSheet(sheet.depuisDefis ? { k: 'defis' } : null)} />}
      {sheet?.k === 'petit' && <PetitSheet depart={sheet.p} onClose={() => setSheet(null)} />}
      {sheet?.k === 'semaine' && <SemaineSheet onClose={() => setSheet(null)} onFil={() => (setSheet(null), go('fil'))} />}
      {/* mon anniversaire : une seule fois, dans mon profil, avec mon accord pour l'agenda (Elisa, 29 nov.) */}
      {sheet?.k === 'naissance' && <MonAnniversaireSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'perso' && <PersonnageSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'widgets' && <WidgetsSheet onClose={() => setSheet(null)} />}
      {sheet?.k === 'defis' && (
        <Sheet title="Défis du jour" onClose={() => setSheet(null)}>
          <DefisDuJour
            avent={av.visible ? { aOuvrir: caseDuJour, etoiles: av.today === 24 ? 3 : 1 } : null}
            onOpen={(d) => {
              if (d === 'avent') {
                setSheet(null)
                lieux.open({ k: 'avent' })
              } else setSheet({ k: d === 'photo' ? 'defiPhoto' : d, depuisDefis: true })
            }}
          />
        </Sheet>
      )}
      {sheet?.k === 'explorer' && (
        <Sheet title="Explorer" onClose={() => setSheet(null)}>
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

function LigneMaison({
  titre, detail, icone, teinte, onClick, accueil = false,
}: {
  titre: string
  detail: string
  icone: ReactNode
  teinte: 'lavande' | 'peche' | 'menthe'
  onClick: () => void
  accueil?: boolean
}) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className={`maison-ligne w-full presse ${accueil ? 'maison-ligne-accueil' : ''}`}>
      <span className={`maison-icone maison-icone-${teinte}`} aria-hidden="true">{icone}</span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sous font-extrabold leading-snug">{titre}</span>
        <span className="mt-0.5 line-clamp-2 break-words text-note leading-snug text-brume">{detail}</span>
      </span>
      <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
    </button>
  )
}

function PortraitNouvelle({ h }: { h: HomeStory }) {
  if (h.image) return <img src={h.image} alt="" loading="lazy" className="h-full w-full object-cover" />
  if (h.member) return <Avatar m={h.member} size={38} />
  return <MessageCircleHeart size={20} />
}
