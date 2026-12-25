import { Camera, Check, ChevronLeft, ChevronRight, Clock, Ellipsis, Heart, Maximize2, RotateCw, Share, X } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { ouvrirChoixPhoto } from '../lib/phototheque'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { effacerBrouillon, garderBrouillon, idBrouillonQuestion, lireBrouillonQuestion, surBrouillons } from '../lib/brouillons'
import { challengeOfDay, DEFI_PHOTO_COURT, questionOfDay } from '../lib/data'
import { dejaPartage } from '../lib/defisFil'
import { photosDuJour } from '../lib/photosDuJour'
import { suivreDefisAccueil } from '../lib/defisAccueil'
import { select, success, tap } from '../lib/haptic'
import { etoilesDuMot, motEssaisTexte } from '../lib/parties'
import { useHome } from '../lib/store'
import { compressImage, todayKey } from '../lib/util'
import { Art, Avatar, Btn, choisir, confirmer, Eclat, Nombre, Sheet, Switch } from './ui'
import { ToutesLesTetes } from './rangee'
import { Gain } from './gains'
import { gainPrevu } from '../lib/etoilesDuJour'
import { prendrePhoto } from './appareil'
import { useBiscuitDuJour } from './BoiteFortuneCookies'
import { EssaisDuMot, TetesDuMot, texteCarteMot, useMot } from './motmystere'
import { PhotoEnGrand } from './photoEnGrand'
import type { Answer } from '../lib/types'

// Les défis du jour, réunis depuis Maison : la question du jour, le défi photo, le mot mystère, chacun avec les étoiles
// à gagner, et le biscuit porte-bonheur à côté du mot (Elisa, 18 déc. : « mets aussi le biscuit porte-bonheur avec le
// mot »), qui donne un message plutôt que des étoiles.

export type Defi = 'question' | 'photo' | 'mot' | 'biscuit'

const cleQuestion = (key: string) => `${todayKey()}:${key}`

/** la face cachée ne se touche pas et ne se lit pas (l'attribut n'est pas encore dans les types de React 18) */
const INERTE = { inert: '', 'aria-hidden': true }

/** « Rituel familial » (maquette d'Elisa, 15 déc.) : trois cartes qui se retournent. Le défi fait, sa carte se tourne
 *  d'elle-même et montre ce que ça a donné (les réponses de la famille, ma photo, le mot trouvé) ; on la retourne d'un
 *  toucher, et son bouton ouvre le détail. */
export function DefisDuJour({ onOpen, visible = true }: { visible?: boolean; onOpen: (d: Defi) => void }) {
  const { state } = useHome()
  const { family, me, answers, moments } = state
  const q = questionOfDay()
  const photo = challengeOfDay()
  const repondu = answers.some((a) => a.member_id === me.id)
  const autres = answers.filter((a) => a.member_id !== me.id).length
  const maPhoto = moments.find((m) => m.member_id === me.id && m.challenge === photo && todayKey(new Date(m.created_at)) === todayKey())
  const photoFaite = !!maPhoto
  // la carte montre les photos du jour de la famille : le défi, et ce qu'on envoie à tout le monde (Elisa, 25 déc.)
  const photosJour = photosDuJour(moments)
  const photosAutres = photosJour.filter((m) => m.member_id !== me.id).length
  const coeurs = state.reactions.filter((r) => photosJour.some((m) => m.id === r.moment_id && m.member_id === me.id)).length
  // une seule grille pour la maison (22 déc.) : la carte est faite quand le mot est trouvé, par qui que ce soit
  const mot = useMot()
  const biscuit = useBiscuitDuJour(me.id)
  // ce que chaque défi rapportera vraiment : une réponse retirée puis refaite, ou une sixième photo du jour, ne rapportent plus
  const gainQuestion = gainPrevu(state.starLog, me.id, 'question')
  const gainPhoto = gainPrevu(state.starLog, me.id, 'moment')

  const [questionEnBrouillon, setQuestionEnBrouillon] = useState(false)
  const idBrouillon = idBrouillonQuestion(family.id, me.id)
  const question = cleQuestion(q.key)
  useEffect(() => {
    let active = true
    const charger = () => void lireBrouillonQuestion(idBrouillon, question).then((draft) => {
      if (active) setQuestionEnBrouillon(!!draft)
    })
    charger()
    const desabonner = surBrouillons(charger)
    return () => {
      active = false
      desabonner()
    }
  }, [idBrouillon, question])

  // texte : en quelques mots sur la carte (Elisa, 3 déc.) ; entier : la question ou le défi complet, pour VoiceOver
  const lignesActuelles: { k: Defi; art: string; titre: string; texte: string; entier?: string; fait: boolean; etoiles: number; aide?: string }[] = [
    { k: 'question', art: 'picto-bulle', titre: 'Question du jour', texte: q.court, entier: q.text, fait: repondu, etoiles: repondu ? 2 : gainQuestion, aide: repondu ? (autres ? `${autres} réponse${autres > 1 ? 's' : ''} à lire` : 'Réponse envoyée') : questionEnBrouillon ? 'Reprendre ta réponse' : undefined },
    { k: 'photo', art: 'picto-photo', titre: 'Défi photo', texte: DEFI_PHOTO_COURT[photo] ?? photo, entier: photo, fait: photoFaite, etoiles: photoFaite ? 3 : gainPhoto, aide: photosAutres ? `${photosAutres} photo${photosAutres > 1 ? 's' : ''} à voir` : undefined },
    {
      k: 'mot',
      // les lettres en carré (MOT / ? ? et la loupe) : la bande d'origine, toute en largeur, devenait minuscule et coupée
      art: 'jeu-mot-carre',
      titre: 'Mot mystère',
      texte: texteCarteMot(mot, state.members, me.id),
      entier: `${texteCarteMot(mot, state.members, me.id)}. ${motEssaisTexte(mot.n, mot.fini)}`,
      fait: mot.fini,
      // de 6 au premier essai à 1 au dernier : ce qu'il reste à gagner
      etoiles: mot.fini ? mot.grille?.etoiles ?? 0 : etoilesDuMot(mot.n),
    },
    {
      k: 'biscuit',
      art: biscuit.billet ? 'jeu-biscuit-ouvert' : 'jeu-biscuit',
      titre: 'Biscuit porte\u2011bonheur',
      texte: 'Ton message du jour',
      entier: biscuit.billet ? `Ton mot du jour : ${biscuit.billet.motCle}` : 'Ouvre ton biscuit du jour',
      fait: !!biscuit.billet,
      etoiles: 0,
    },
  ]
  const session = `${family.id}:${me.id}:${todayKey()}`
  const [suivi, setSuivi] = useState(() => suivreDefisAccueil(null, session, lignesActuelles))
  const suivant = suivreDefisAccueil(suivi, session, lignesActuelles, visible)
  if (suivant !== suivi) setSuivi(suivant)
  const lignes = lignesActuelles.map(l => ({ ...l, fait: suivant.etats.get(l.k) ?? l.fait }))
  const faits = lignes.filter((l) => l.fait).length
  const vientDeFinir = (k: Defi) => suivant.nouveaux.includes(k)
  // Un mot épuisé sans victoire est terminé, mais ne rapporte pas d'étoiles.
  const etoileGagnee = (l: typeof lignes[number]) => vientDeFinir(l.k) && l.etoiles > 0 && (l.k !== 'mot' || !!mot.grille?.trouve)
  // (« jusqu'à » : le mot mystère rapporte moins à chaque essai)
  const aGagner = lignes.filter((l) => !l.fait).reduce((n, l) => n + l.etoiles, 0)
  const tousFaits = faits === lignes.length
  // les cartes tournées côté résultat ; un nouveau jour, elles reviennent toutes de face
  const [tournees, setTournees] = useState<{ session: string; k: Defi[] }>({ session, k: [] })
  const dos = tournees.session === session ? tournees.k : []
  const tourner = (k: Defi, sens?: boolean) => setTournees((t) => {
    const l = t.session === session ? t.k : []
    const vers = sens ?? !l.includes(k)
    return { session, k: vers ? [...l.filter((x) => x !== k), k] : l.filter((x) => x !== k) }
  })
  // un défi vient d'être fait : l'étoile s'envole d'abord, puis la carte se tourne
  const nouveaux = suivant.nouveaux.join()
  useEffect(() => {
    if (!nouveaux) return
    const t = window.setTimeout(() => nouveaux.split(',').forEach((k) => tourner(k as Defi, true)), 1150)
    return () => window.clearTimeout(t)
  }, [nouveaux]) // eslint-disable-line react-hooks/exhaustive-deps
  const prenom = (id: string) => (id === me.id ? 'Toi' : state.members.find((m) => m.id === id)?.display_name ?? 'Un proche')
  const reponses = [...answers].sort((a, b) => Number(b.member_id === me.id) - Number(a.member_id === me.id))
  return (
    <section aria-labelledby="home-defis">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 id="home-defis" className="font-rond text-titre3">Rituel familial</h2>
        <span key={String(tousFaits)} className={`shrink-0 rounded-full px-2.5 py-1 text-mini font-bold ${tousFaits ? 'anim-pop bg-vert-doux text-vert-fonce' : 'bg-teinte-doux text-teinte-fonce'}`} aria-live="polite">
          {tousFaits ? `${faits}/${lignes.length} · Tout est fait${'\u202F'}!` : faits ? <><Nombre n={faits} />/{lignes.length} réalisé{faits > 1 ? 's' : ''}</> : aGagner ? (lignes.some((l) => l.k === 'mot' && !l.fait) ? `Jusqu’à ${aGagner} étoiles` : `${aGagner} étoile${aGagner > 1 ? 's' : ''} à gagner`) : `0/${lignes.length} réalisé`}
        </span>
        {/* où on en est, d'un coup d'œil : un cran par rituel (Elisa, 25 déc. : « une fine barre de progression ») */}
        <span className="rituel-barre" data-complet={tousFaits || undefined} aria-hidden="true">{lignes.map((l, i) => <i key={l.k} data-fait={i < faits || undefined} />)}</span>
      </div>
      <div className="rituel">
        {lignes.map((l) => {
          const tournee = l.fait && dos.includes(l.k)
          return (
            <div key={l.k} className={`rituel-carte maison-defi-${l.k}`} data-dos={tournee || undefined}>
              <div className="rituel-pivot">
                <button
                  type="button"
                  {...(tournee ? INERTE : {})}
                  onClick={() => (tap(), l.fait ? tourner(l.k) : onOpen(l.k))}
                  aria-label={[l.titre, l.entier ?? l.texte, l.aide, l.fait ? 'Terminé. Retourner la carte' : l.etoiles ? `${l.etoiles} étoile${l.etoiles > 1 ? 's' : ''} à gagner` : null].filter(Boolean).join('. ')}
                  className="rituel-face rituel-recto"
                >
                  <span className="flex items-start justify-between gap-1">
                    <span className="maison-defi-visuel" aria-hidden="true">{l.k === 'photo' && photosJour.length ? <MiniTirages urls={photosJour.slice(0, 3).map((m) => m.image_url!)} /> : <Art name={l.art} size={l.k === 'mot' || l.k === 'biscuit' ? 40 : 35} />}</span>
                    {l.fait ? (
                      <span className="relative grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-vert text-white" aria-hidden="true">
                        <Check size={13} strokeWidth={3.4} className={vientDeFinir(l.k) ? 'defi-vient-fait' : ''} />
                        {etoileGagnee(l) && <span className="etoile-gagnee"><Art name="picto-etoile" size={17} /></span>}
                      </span>
                    ) : l.etoiles ? (
                      <span className="flex shrink-0 items-center gap-0.5 pt-0.5 text-legende font-extrabold" aria-hidden="true">+{l.etoiles} <Art name="picto-etoile" size={15} /></span>
                    ) : null}
                  </span>
                  {/* qui a commencé, l'inconnu, et le nombre d'essais (Elisa, 23 déc.) */}
                  {l.k === 'mot' && <EssaisDuMot mot={mot} />}
                  <span className="mt-auto block min-w-0">
                    <span className="maison-defi-titre">{l.titre}</span>
                    {l.fait
                      ? <span className="mt-0.5 flex items-center gap-1 text-legende font-bold leading-snug opacity-85"><RotateCw size={12} strokeWidth={2.8} className="shrink-0" aria-hidden="true" /> Retourner</span>
                      : <span className={`mt-0.5 text-legende font-semibold leading-snug ${l.k === 'mot' ? 'line-clamp-3' : 'line-clamp-2'}`}>{l.aide ?? l.texte}</span>}
                  </span>
                </button>
                <div className="rituel-face rituel-verso" {...(tournee ? {} : INERTE)}>
                  {/* partout ailleurs que sur son bouton, un toucher remet la carte de face */}
                  <button type="button" onClick={() => (tap(), tourner(l.k))} aria-label={`${l.titre} : remettre la carte de face`} className="absolute inset-0 rounded-[inherit]" />
                  {l.k === 'question' ? (
                    // plus de deux réponses : les têtes des autres (trois au plus, puis « +2 »), à côté de « Tout lire »
                    <Verso action="Tout lire" onAction={() => onOpen('question')} label={reponses.length > 2 ? `Lire les ${reponses.length} réponses` : undefined}
                      extra={reponses.length > 2 ? (
                        <>
                          <span className="flex -space-x-1.5">
                            {reponses.slice(2, 5).map((a) => {
                              const m = state.members.find((x) => x.id === a.member_id)
                              return m ? <span key={a.id} className="rounded-full ring-2 ring-white/90"><Avatar m={m} size={18} /></span> : null
                            })}
                          </span>
                          {reponses.length > 5 && <span className="ml-0.5 text-[11px] font-extrabold opacity-80">+{reponses.length - 5}</span>}
                        </>
                      ) : undefined}>
                      {/* le prénom au-dessus de sa réponse, plus collés sur la même ligne (Elisa, 19 déc. : « Toi Nbsjs ») */}
                      {/* deux réponses : une ligne chacune (tout tient dans la carte) ; une seule : jusqu'à trois lignes */}
                      <span className="flex min-h-0 flex-1 flex-col justify-center gap-1.5 overflow-hidden text-left">
                        {reponses.slice(0, 2).map((a) => (
                          <span key={a.id} className="block min-w-0">
                            <b className="block truncate text-[10.5px] font-extrabold uppercase leading-[1.3] tracking-[0.04em] opacity-60">{prenom(a.member_id)}</b>
                            <span className={`block text-[12.5px] font-semibold leading-[1.25] [overflow-wrap:anywhere] ${reponses.length > 1 ? 'truncate' : 'line-clamp-3'}`}>{a.answer?.trim() || 'A mis une photo'}</span>
                          </span>
                        ))}
                      </span>
                    </Verso>
                  ) : l.k === 'photo' ? (
                    <Verso action={photosJour.length > 1 ? `Voir les ${photosJour.length} photos` : 'Voir la photo'} onAction={() => onOpen('photo')}
                      extra={coeurs ? <span className="flex items-center gap-0.5 text-[12px] font-extrabold text-[#B52656]"><Heart size={13} strokeWidth={2.8} fill="currentColor" />{coeurs}</span> : undefined}>
                      {maPhoto?.image_url || maPhoto?.poster_url
                        ? <img src={maPhoto.image_url ?? maPhoto.poster_url ?? ''} alt="" draggable={false} className="min-h-0 w-full flex-1 rounded-[10px] object-cover" />
                        : <span className="grid flex-1 place-items-center"><Art name="picto-photo" size={46} /></span>}
                    </Verso>
                  ) : l.k === 'biscuit' ? (
                    // le mot du billet en grand : on se souvient du message de la journée d'un coup d'œil
                    <Verso action="Relire" onAction={() => onOpen('biscuit')}>
                      {biscuit.billet && <GrandMot etiquette="Ton mot du jour" mot={biscuit.billet.motCle} coche />}
                    </Verso>
                  ) : (
                    <Verso action="Voir la grille" onAction={() => onOpen('mot')} extra={tournee ? <TetesDuMot mot={mot} size={22} /> : undefined}>{tournee || dos.includes(l.k) ? <MotDuJour trouve={!!mot.grille?.trouve} essais={mot.n} solution={mot.grille?.solution ?? ''} /> : null}</Verso>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** Le dos d'une carte : ce que ça a donné, et ce qui ouvre le détail. Il a l'air de son recto (Elisa, 18 déc. : « la carte
 *  mot mystère » détonnait, toute blanche avec un gros bouton) : sa couleur, son texte en haut et en bas, et son geste en
 *  petit sous le titre, comme « Retourner ». */
/** Les photos du jour en tout petits tirages, à la place de l'appareil : il y a quelque chose à voir. */
function MiniTirages({ urls }: { urls: string[] }) {
  return (
    <span className="flex pl-0.5">
      {urls.map((u, k) => (
        <img key={u} src={u} alt="" draggable={false} className="h-[34px] w-[34px] rounded-[8px] object-cover ring-2 ring-white" style={{ marginLeft: k ? -12 : 0, transform: `rotate(${[-5, 4, -3][k]}deg)`, zIndex: 3 - k, position: 'relative', boxShadow: '0 2px 6px rgba(60,40,20,0.22)' }} />
      ))}
    </span>
  )
}

function Verso({ action, onAction, children, extra, label }: { action: string; onAction: () => void; children: ReactNode; extra?: ReactNode; label?: string }) {
  return (
    <>
      <span className="pointer-events-none relative flex min-h-0 flex-1 flex-col">{children}</span>
      <span className="relative flex min-w-0 items-center justify-between gap-1">
        <button type="button" onClick={() => (tap(), onAction())} aria-label={label} className="rituel-action presse relative">
          {action}<ChevronRight size={13} strokeWidth={3} className="shrink-0" aria-hidden="true" />
        </button>
        {extra && <span className="pointer-events-none flex shrink-0 items-center" aria-hidden="true">{extra}</span>}
      </span>
    </>
  )
}

/** Un mot en grand sur le dos d'une carte, avec ce qu'il est au-dessus : le mot du biscuit, le mot mystère. Rangé comme
 *  le recto : ce qu'il est en haut (là où est l'image), le mot en bas (là où est le titre) ; trouvé, sa coche verte. */
function GrandMot({ etiquette, mot, coche }: { etiquette: string; mot: string; coche?: boolean }) {
  return (
    <span className="flex flex-1 flex-col">
      <span className="flex items-start justify-between gap-1.5">
        <span className="pt-0.5 text-[10.5px] font-extrabold uppercase leading-tight tracking-[0.07em] opacity-70">{etiquette}</span>
        {coche && <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-vert text-white" aria-hidden="true"><Check size={13} strokeWidth={3.4} /></span>}
      </span>
      {/* un mot long (« Rayonnement ») un peu plus petit : il tient sur sa ligne, même sur un petit écran */}
      <span className="mt-auto font-rond font-bold leading-[1.1] [overflow-wrap:anywhere]" style={{ fontSize: mot.length > 9 ? 18 : 22 }}>{mot || '…'}</span>
    </span>
  )
}

/** Le mot mystère du jour, en grand comme celui du biscuit (Elisa, 18 déc. : « pareil, si on trouve le mot mystère, on aura
 *  le mot direct dans la carte »), trouvé ou non. */
function MotDuJour({ trouve, essais, solution }: { trouve: boolean; essais: number; solution: string }) {
  const mot = solution ? solution.charAt(0).toUpperCase() + solution.slice(1).toLowerCase() : ''
  return <GrandMot etiquette={trouve ? `Trouvé en ${essais} essai${essais > 1 ? 's' : ''}` : 'Le mot était'} mot={mot} coche={trouve} />
}

/** Après l’envoi, la question devient une conversation que la famille peut relire. */
export function QuestionSheet({ onClose }: { onClose: () => void }) {
  const { state, run, toast } = useHome()
  const { family, me, members, answers } = state
  const q = questionOfDay()
  const [text, setText] = useState('')
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [photoUrl, setPhotoUrl] = useState('')
  const [pret, setPret] = useState(false)
  const [action, setAction] = useState<'envoyer' | 'garder' | 'garde' | 'partager' | null>(null)
  // aussi dans le fil : la réponse y part avec la question (Elisa, 4 déc.), comme le défi photo
  const [dansFil, setDansFil] = useState(true)
  // la réponse rapporte, et la publication du fil aussi : le bouton annonce le total (il disait « +2 » et la maison en
  // recevait 5)
  const gainFil = gainPrevu(state.starLog, me.id, 'moment')
  const gainEnvoi = gainPrevu(state.starLog, me.id, 'question') + (dansFil ? gainFil : 0)
  // modifier sa réponse : le même formulaire, rempli ; la photo d'avant reste tant qu'on ne la retire pas
  const [edition, setEdition] = useState(false)
  const [garderPhoto, setGarderPhoto] = useState(false)
  const [plein, setPlein] = useState<{ urls: string[]; i: number } | null>(null)
  // le carrousel : la personne dont on lit la réponse (moi d'abord), et le sens du dernier passage
  const [vuId, setVuId] = useState(me.id)
  const [sens, setSens] = useState<'g' | 'd' | null>(null)
  // la carte suit le doigt (Elisa, 4 déc. : les micro-interactions) ; au bord, elle résiste comme un élastique
  const [tire, setTire] = useState<number | null>(null)
  const geste = useRef<'h' | 'v' | null>(null)
  // les petits cœurs qui jaillissent du cœur qu'on vient de toucher
  const [eclat, setEclat] = useState<{ id: string; k: number } | null>(null)
  const depart = useRef<{ x: number; y: number } | null>(null)
  const brouillonPresent = useRef(false)
  const enCours = useRef(false)
  const picker = useRef<HTMLInputElement>(null)
  const mine = answers.find((a) => a.member_id === me.id)
  const partagee = dejaPartage(state.moments, me.id, q.text, todayKey(), (iso) => todayKey(new Date(iso)))
  const id = idBrouillonQuestion(family.id, me.id)
  const question = cleQuestion(q.key)
  const photoAvant = edition && garderPhoto ? (mine?.photo_url ?? '') : ''
  const apercu = photoUrl || photoAvant
  const aConserver = !!(text.trim() || photo || photoAvant)

  useEffect(() => {
    let active = true
    void lireBrouillonQuestion(id, question).then((draft) => {
      if (!active) return
      brouillonPresent.current = !!draft
      setText(draft?.texte ?? '')
      setPhoto(draft?.photos[0] ?? null)
      setPret(true)
    })
    return () => { active = false }
  }, [id, question])

  useEffect(() => {
    const url = photo ? URL.createObjectURL(photo) : ''
    setPhotoUrl(url)
    if (url) return () => URL.revokeObjectURL(url)
  }, [photo])

  async function fermer(garder = false) {
    if (enCours.current) return
    if (mine || !pret) return onClose()
    enCours.current = true
    setAction('garder')
    try {
      if (aConserver) {
        const ok = await garderBrouillon({ id, famille: family.id, membre: me.id, at: Date.now(), question, texte: text, photos: photo ? [photo] : [] })
        if (!ok) {
          toast('Impossible de garder le brouillon sur cet appareil.', 'err')
          if (!garder && await confirmer({
            title: 'Fermer la réponse ?',
            message: 'Le brouillon n’a pas pu être enregistré. Si tu fermes, cette réponse sera perdue.',
            confirm: 'Fermer la réponse',
          })) onClose()
          return
        }
        // gardée : le bouton le dit (« ✓ Gardée ») le temps d'un regard, puis la feuille se range (pas de bannière)
        if (garder) {
          tap()
          setAction('garde')
          await new Promise((ok) => window.setTimeout(ok, 520))
        }
      } else if (brouillonPresent.current) {
        await effacerBrouillon(id)
      }
      onClose()
    } finally {
      enCours.current = false
      setAction(null)
    }
  }

  async function envoyer() {
    if (!pret || enCours.current || !aConserver) return
    enCours.current = true
    setAction('envoyer')
    try {
      const ok = await run(
        async (api) => {
          await api.answer(family.id, me.id, q.key, text, photo)
          if (dansFil) await api.postMoment(family.id, me.id, { body: text.trim() || undefined, blob: photo ? await compressImage(photo, 1400, 0.82) : undefined, challenge: q.text })
        },
        // pas de bannière en haut : la feuille passe aux réponses de la famille, « Ta réponse est dans le fil » dessous
        undefined,
      )
      if (ok) {
        success()
        await effacerBrouillon(id)
      }
    } finally {
      enCours.current = false
      setAction(null)
    }
  }

  // déjà répondu sans la partager : on peut encore l'envoyer dans le fil (avec sa photo)
  async function partager() {
    if (!mine || enCours.current) return
    enCours.current = true
    setAction('partager')
    try {
      const ok = await run(async (api) => {
        const image = mine.photo_url ? await fetch(mine.photo_url).then((r) => (r.ok ? r.blob() : undefined)).catch(() => undefined) : undefined
        await api.postMoment(family.id, me.id, { body: mine.answer?.trim() || undefined, blob: image, challenge: q.text })
      })
      if (ok) success()
    } finally {
      enCours.current = false
      setAction(null)
    }
  }

  async function enregistrer() {
    if (!mine || enCours.current || !aConserver) return
    enCours.current = true
    setAction('envoyer')
    try {
      const nouvelle = photo ?? (photoAvant ? 'garder' : null)
      const ok = await run((api) => api.modifierReponse(family.id, mine, text, nouvelle))
      if (ok) {
        success()
        setEdition(false)
        setPhoto(null)
      }
    } finally {
      enCours.current = false
      setAction(null)
    }
  }

  async function options() {
    if (!mine) return
    tap()
    const i = await choisir({ actions: [{ label: 'Modifier ma réponse' }, { label: 'Retirer ma réponse', destructive: true }] })
    if (i === 0) {
      setText(mine.answer ?? '')
      setPhoto(null)
      setGarderPhoto(!!mine.photo_url)
      setEdition(true)
    } else if (i === 1) {
      const oui = await confirmer({
        title: 'Retirer ta réponse ?',
        message: partagee ? 'Elle disparaît des réponses de la famille. Ta publication dans le fil, elle, reste.' : 'Elle disparaît des réponses de la famille. Tu pourras répondre à nouveau.',
        confirm: 'Retirer',
        destructive: true,
      })
      if (!oui) return
      const ok = await run((api) => api.supprimerReponse(mine), undefined, (st) => ({ ...st, answers: st.answers.filter((a) => a.id !== mine.id) }))
      if (ok) {
        setText('')
        setPhoto(null)
      }
    }
  }

  // un cœur sur la réponse d'un proche (Elisa, 4 déc.)
  const coeur = (r: Answer) => {
    const on = !(r.coeurs ?? []).includes(me.id)
    if (on) {
      select()
      setEclat({ id: r.id, k: Date.now() })
    } else tap()
    void run(
      (api) => api.coeurReponse(family.id, r, me.id, on),
      undefined,
      (st) => ({ ...st, answers: st.answers.map((a) => (a.id === r.id ? { ...a, coeurs: [...(a.coeurs ?? []).filter((x) => x !== me.id), ...(on ? [me.id] : [])] } : a)) }),
    )
  }

  // le carrousel des réponses (Elisa, 4 déc. : « un carrousel avec les avatars de la famille en haut, comme des
  // stories ») : moi d'abord, puis les proches dans l'ordre où ils ont répondu, puis ceux qui n'ont pas encore répondu
  const repondus = answers
    .filter((a) => a.member_id !== me.id)
    .sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''))
    .flatMap((reponse) => {
      const membre = members.find((m) => m.id === reponse.member_id)
      return membre ? [{ membre, reponse: reponse as Answer | undefined }] : []
    })
  const places = mine
    ? [
        { membre: me, reponse: mine as Answer | undefined },
        ...repondus,
        ...members.filter((m) => m.user_id && m.id !== me.id && !answers.some((a) => a.member_id === m.id)).map((membre) => ({ membre, reponse: undefined as Answer | undefined })),
      ]
    : []
  const ici = Math.max(0, places.findIndex((p) => p.membre.id === vuId))
  const place = places[ici]
  // deux rangées de têtes : la carte leur laisse la place, « Partager » reste à l'écran
  const haut = places.length > 5 ? 'min-h-[280px]' : 'min-h-[318px]'
  const aller = (i: number) => {
    if (i < 0 || i >= places.length || i === ici) return
    select()
    setSens(i > ici ? 'g' : 'd')
    setVuId(places[i].membre.id)
  }
  const photos = places.flatMap((p) => (p.reponse?.photo_url ? [p.reponse.photo_url] : []))
  // la participation de la famille : qui peut répondre (les proches qui ont l'appli), qui a répondu
  const total = Math.max(members.filter((m) => m.user_id).length, answers.length)
  const enAttente = Math.max(0, total - answers.length)
  const jour = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
  const heure = (iso?: string) => (iso ? new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '')
  const insecable = (t: string) => t.replace(/ ([?!:;»])/g, '\u00A0$1')

  return (
    <Sheet title="Question du jour" onClose={() => void fermer()}>
      <p className="text-note font-semibold text-brume first-letter:uppercase">{jour}</p>
      <p className="mt-0.5 font-rond text-titre2">{insecable(q.text)}</p>
      {mine && !edition && place ? (
        <section className="mt-3" aria-label="Les réponses de la famille">
          {/* la participation : donne envie de revenir dans la journée découvrir les nouvelles réponses */}
          <div className="flex items-baseline justify-between gap-3 text-sous">
            <span className="text-brume"><Nombre n={answers.length} /> réponse{answers.length > 1 ? 's' : ''} sur {total}</span>
            {enAttente > 0 ? <span className="font-semibold text-teinte-fonce">{enAttente} en attente</span> : <span className="font-semibold text-vert-fonce">Toute la famille a répondu !</span>}
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-teinte-doux" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answers.length} aria-label="Réponses de la famille">
            <div className="h-full rounded-full bg-teinte transition-[width] duration-500" style={{ width: `${(answers.length / Math.max(1, total)) * 100}%` }} />
          </div>

          {/* les avatars, comme des stories : toucher l'un d'eux montre sa réponse. Toute la famille à l'écran, même à dix : la
              rangée défilait, et on ne voyait pas qui manquait (23 déc.) */}
          <ToutesLesTetes n={places.length} large={62} className="-mx-1 mt-3 gap-y-2 px-1 pb-1 pt-1">
            {places.map(({ membre, reponse }, i) => {
              const choisi = i === ici
              const nom = membre.id === me.id ? 'Toi' : membre.display_name
              return (
                <button
                  key={membre.id}
                  type="button"
                  data-place={i}
                  onClick={() => aller(i)}
                  aria-pressed={choisi}
                  aria-label={reponse ? (membre.id === me.id ? 'Voir ta réponse' : `Voir la réponse ${elideDe(membre.display_name)}`) : `${membre.display_name} n’a pas encore répondu`}
                  className="presse flex max-w-[78px] flex-col items-center"
                >
                  <span className={`relative block rounded-full border-[2.5px] p-[2px] transition-[border-color,transform,scale] duration-300 ease-ressort ${choisi ? 'scale-[1.07] border-teinte' : reponse ? 'border-teinte/25' : 'border-trait'}`}>
                    <span className={`block ${reponse ? '' : 'opacity-45 grayscale'}`}>
                      <Avatar m={membre} size={places.length > 5 ? 42 : 48} />
                    </span>
                    {!reponse && (
                      <span className="absolute -bottom-0.5 -right-0.5 grid h-[22px] w-[22px] place-items-center rounded-full bg-carte text-brume shadow-carte" aria-hidden="true">
                        <Clock size={13} strokeWidth={2.6} className="horloge-attend" />
                      </span>
                    )}
                  </span>
                  <span className={`prenom-2 mt-1 ${places.length > 5 ? 'text-[12px]' : 'px-0.5 text-note'} ${choisi ? 'font-bold text-teinte-fonce' : 'text-brume'}`}>{nom}</span>
                </button>
              )
            })}
          </ToutesLesTetes>

          {/* la réponse de la personne choisie ; glisser à gauche ou à droite passe à la suivante ou à la précédente */}
          <div
            className="mt-2"
            aria-live="polite"
            data-carrousel=""
            onTouchStart={(e) => {
              const t = e.touches[0]
              depart.current = { x: t.clientX, y: t.clientY }
              geste.current = null
            }}
            onTouchMove={(e) => {
              const d = depart.current
              if (!d) return
              const t = e.touches[0]
              const dx = t.clientX - d.x
              const dy = t.clientY - d.y
              if (!geste.current) {
                if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) geste.current = 'h'
                else if (Math.abs(dy) > 8) geste.current = 'v'
              }
              if (geste.current !== 'h') return
              const auBord = (dx > 0 && ici === 0) || (dx < 0 && ici === places.length - 1)
              setTire(auBord ? dx * 0.28 : dx)
            }}
            onTouchEnd={(e) => {
              const d = depart.current
              depart.current = null
              const horizontal = geste.current === 'h'
              geste.current = null
              setTire(null)
              if (!d || !horizontal) return
              const t = e.changedTouches[0]
              const dx = t.clientX - d.x
              if (Math.abs(dx) > 56) aller(dx < 0 ? ici + 1 : ici - 1)
            }}
            onTouchCancel={() => {
              depart.current = null
              geste.current = null
              setTire(null)
            }}
            style={{
              transform: tire ? `translateX(${tire}px) rotate(${tire * 0.012}deg)` : undefined,
              transition: tire === null ? 'transform 0.38s var(--ressort)' : 'none',
            }}
          >
            {(() => {
              const { membre, reponse } = place
              const moi = membre.id === me.id
              const nom = moi ? 'Toi' : membre.display_name
              const anim = sens === 'g' ? 'anim-glisse-g' : sens === 'd' ? 'anim-glisse-d' : ''
              if (!reponse) {
                return (
                  <div key={membre.id} className={`flex ${haut} flex-col items-center justify-center rounded-[22px] bg-carte px-5 py-6 text-center shadow-carte ${anim}`}>
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-remplissage text-brume" aria-hidden="true">
                      <Clock size={22} strokeWidth={2.2} />
                    </span>
                    <p className="mt-2.5 text-corps font-semibold">{membre.display_name} n’a pas encore répondu</p>
                    <p className="mt-0.5 text-sous text-brume" style={{ textWrap: 'balance' }}>Sa réponse apparaîtra ici. Reviens dans la journée !</p>
                  </div>
                )
              }
              const coeurs = reponse.coeurs ?? []
              const aime = coeurs.includes(me.id)
              const qui = coeurs.map((id) => members.find((m) => m.id === id)?.display_name).filter(Boolean) as string[]
              return (
                // toutes les cartes ont la même hauteur (ou presque) : la feuille ne saute pas d'une réponse à l'autre
                // sans photo, la carte devient une story (Elisa, 11 déc. : la carte blanche, presque vide, autour
                // d'un seul mot) : un fond pastel à la couleur de chacun, un grand guillemet, les mots qui arrivent
                <div key={membre.id} className={`relative flex ${haut} flex-col overflow-hidden rounded-[22px] p-3.5 shadow-carte ${reponse.photo_url ? 'bg-carte' : 'histoire-carte'} ${anim}`} style={reponse.photo_url ? undefined : { ['--histoire' as string]: HISTOIRES[ici % HISTOIRES.length] }}>
                  {!reponse.photo_url && <span className="histoire-guillemet" aria-hidden="true">“</span>}
                  <div className="flex min-h-9 items-center gap-2">
                    <p className="min-w-0 flex-1 truncate">
                      <span className="text-corps font-bold">{nom}</span>
                      {reponse.created_at && <span className="text-note text-brume"> · À {heure(reponse.created_at)}</span>}
                    </p>
                    {moi && state.reponsesVivantes && (
                      <button type="button" onClick={() => void options()} className="presse -my-1 -mr-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full text-brume" aria-label="Modifier ou retirer ta réponse">
                        <Ellipsis size={21} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {reponse.photo_url && (
                    <button type="button" onClick={() => (tap(), setPlein({ urls: photos, i: Math.max(0, photos.indexOf(reponse.photo_url!)) }))} className="presse relative mt-2 block w-full overflow-hidden rounded-[16px] bg-remplissage" aria-label={moi ? 'Voir ta photo en grand' : `Voir la photo ${elideDe(membre.display_name)} en grand`}>
                      <img src={reponse.photo_url} alt="" className="block max-h-[172px] w-full object-cover" />
                      <span className="verre absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full text-encre" aria-hidden="true">
                        <Maximize2 size={15} strokeWidth={2.4} />
                      </span>
                    </button>
                  )}
                  {reponse.photo_url ? (
                    reponse.answer && <p className="mt-2.5 whitespace-pre-wrap wrap-break-word text-corps">{insecable(reponse.answer)}</p>
                  ) : (
                    // sans photo : sa réponse en grand, au milieu de la carte, comme une story
                    <div className="relative flex flex-1 flex-col items-center justify-center px-3 py-4">
                      <span className="anim-pop rounded-full ring-[3px] ring-white/80" aria-hidden="true">
                        <Avatar m={membre} size={44} />
                      </span>
                      <p className={`mt-3 whitespace-pre-wrap wrap-break-word text-center font-rond leading-snug text-encre ${(reponse.answer ?? '').length > 90 ? 'text-titre3' : 'text-titre2'}`}>
                        <Mots texte={insecable(reponse.answer ?? '')} />
                      </p>
                    </div>
                  )}
                  <span className="flex-1" aria-hidden="true" />
                  {state.reponsesVivantes && (moi ? (
                    coeurs.length > 0 && (
                      <p className="mt-2 flex items-center gap-1.5 text-note font-semibold text-brume">
                        <Heart size={17} strokeWidth={2.2} fill="currentColor" className="text-[#E8457A]" aria-hidden="true" />
                        {qui.length === 1 ? `${qui[0]} a aimé` : qui.length === 2 ? `${qui[0]} et ${qui[1]} ont aimé` : `${qui[0]} et ${qui.length - 1} autres ont aimé`}
                      </p>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => coeur(reponse)}
                      aria-pressed={aime}
                      aria-label={`${aime ? 'Retirer ton cœur de' : 'Mettre un cœur à'} la réponse ${elideDe(membre.display_name)}${coeurs.length ? ` · ${coeurs.length} cœur${coeurs.length > 1 ? 's' : ''}` : ''}`}
                      className="presse -mb-1 -ml-1.5 mt-1.5 flex min-h-10 items-center gap-1.5 rounded-full px-1.5 text-sous font-semibold text-brume"
                    >
                      <span className="relative grid place-items-center">
                        <Heart key={aime ? 'oui' : 'non'} size={21} strokeWidth={2.2} fill={aime ? 'currentColor' : 'none'} className={aime ? 'coeur-touche text-[#E8457A]' : ''} aria-hidden="true" />
                        <Eclat tour={eclat?.id === reponse.id ? eclat.k : 0} />
                      </span>
                      {coeurs.length > 0 && <Nombre n={coeurs.length} />}
                    </button>
                  ))}
                </div>
              )
            })()}
          </div>

          {places.length > 1 && (
            <div className="mt-2 flex items-center justify-between">
              <button type="button" onClick={() => aller(ici - 1)} disabled={ici === 0} className="presse grid h-10 w-14 place-items-center rounded-full bg-carte text-encre shadow-carte disabled:opacity-35" aria-label="Réponse précédente">
                <ChevronLeft size={20} strokeWidth={2.4} aria-hidden="true" />
              </button>
              <span className="text-sous tabular-nums text-brume">
                {ici + 1} / {places.length}
              </span>
              <button type="button" onClick={() => aller(ici + 1)} disabled={ici === places.length - 1} className="presse grid h-10 w-14 place-items-center rounded-full bg-carte text-encre shadow-carte disabled:opacity-35" aria-label="Réponse suivante">
                <ChevronRight size={20} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>
          )}
          {partagee ? (
            <p className="mt-3 flex min-h-11 items-center justify-center gap-1.5 text-note font-semibold text-brume" role="status">
              <Check size={15} strokeWidth={3} className="anim-pop" aria-hidden="true" /> Ta réponse est dans le fil
            </p>
          ) : (
            <Btn className="mt-3" onClick={() => void partager()} disabled={!!action}>
              <Share size={18} strokeWidth={2.4} aria-hidden="true" /> {action === 'partager' ? 'Partage…' : 'Partager dans le fil'}
            </Btn>
          )}
          {plein && <PhotoEnGrand urls={plein.urls} depart={plein.i} onClose={() => setPlein(null)} />}
        </section>
      ) : (
        <form className="mt-3.5" onSubmit={(e) => {
          e.preventDefault()
          void (edition ? enregistrer() : envoyer())
        }}>
          <input
            ref={picker}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) setPhoto(f)
            }}
          />
          <div className="overflow-hidden rounded-groupe bg-carte shadow-carte transition-shadow focus-within:shadow-[0_0_0_2px_#9B85E8,0_6px_18px_-10px_rgba(102,70,204,0.35)]">
            {apercu && (
              <div className="tirage relative m-3 mb-0">
                <img src={apercu} alt="Ta photo" className="tirage-image block max-h-[220px] w-full rounded-[12px] object-contain" />
                <button
                  type="button"
                  onClick={() => (tap(), setPhoto(null), setGarderPhoto(false))}
                  className="presse verre absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-encre"
                  aria-label="Retirer la photo"
                  disabled={!!action}
                >
                  <X size={17} strokeWidth={2.8} />
                </button>
              </div>
            )}
            <textarea enterKeyHint="done"
              aria-label="Ta réponse à la question du jour"
              rows={apercu ? 2 : 3}
              className="block w-full resize-none bg-transparent px-4 pb-2 pt-3.5 text-corps text-encre outline-hidden placeholder:text-pale"
              placeholder={apercu ? 'Un mot avec ta photo (facultatif)' : 'Écris ta réponse ici…'}
              maxLength={140}
              value={text}
              disabled={!pret || !!action}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-trait py-1 pl-1.5 pr-3.5">
              <button
                type="button"
                disabled={!pret || !!action}
                onClick={async () => {
                  tap()
                  const i = await choisir({ title: apercu ? 'Changer la photo' : 'Répondre avec une photo', actions: [{ label: 'Prendre une photo' }, { label: 'Choisir dans la photothèque', fichier: picker }] })
                  if (i === 1) return picker.current?.click()
                  if (i !== 0) return
                  const r = await prendrePhoto({ titre: 'Question du jour', consigne: q.text, galerie: true })
                  if (r instanceof File) setPhoto(r)
                  else if (r === 'galerie') ouvrirChoixPhoto(picker.current)
                  else if (r === 'natif') picker.current?.click()
                }}
                className="presse flex min-h-11 items-center gap-2 rounded-full px-3 text-left text-sous font-semibold text-teinte-fonce"
              >
                <Camera size={19} strokeWidth={2.3} className="shrink-0" /> {apercu ? 'Changer la photo' : 'Ajouter une photo'}
              </button>
              {/* le compteur se teinte en approchant de la fin */}
              <span className={`text-note tabular-nums transition-colors duration-300 ${text.length >= 140 ? 'font-bold text-peche-fonce' : text.length >= 120 ? 'font-semibold text-peche-fonce' : 'text-brume'}`} aria-hidden="true">{text.length}/140</span>
            </div>
          </div>
          {edition ? (
            <>
              <Btn type="submit" className="mt-4" disabled={!!action || !aConserver}>
                {action === 'envoyer' ? 'Enregistrement…' : 'Enregistrer'}
              </Btn>
              <Btn type="button" kind="gris" className="mt-2" onClick={() => (tap(), setEdition(false), setPhoto(null))} disabled={!!action}>
                Annuler
              </Btn>
            </>
          ) : (
          <>
          <p className="px-1 pt-3 text-note text-brume">Envoie ta réponse pour découvrir celles de tes proches.</p>
          {/* où va la réponse : avec les autres réponses, toujours ; dans le fil, si on veut (même carte que le défi photo) */}
          <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-carte py-2 pl-3.5 pr-2.5 shadow-carte">
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sous font-semibold">Aussi dans le fil {gainFil > 0 && <span className={`transition-opacity duration-200 ${dansFil ? '' : 'opacity-45'}`}><Gain etoiles={gainFil} /></span>}</span>
              <span className="block text-note text-brume">{dansFil ? 'La famille la verra dans le fil, avec la question' : 'Seulement avec les réponses de la famille'}</span>
            </span>
            <Switch on={dansFil} label="Partager aussi dans le fil" disabled={!!action} onChange={setDansFil} />
          </div>
          <Btn type="submit" className="mt-3" disabled={!pret || !!action || !aConserver}>
            {action === 'envoyer' ? 'Envoi…' : gainEnvoi > 0 ? <>Envoyer ma réponse · +{gainEnvoi} <Art key={String(aConserver)} name="picto-etoile" size={19} alt="étoiles" className={`-ml-0.5 ${aConserver ? 'icone-saute' : ''}`} /></> : 'Envoyer ma réponse'}
          </Btn>
          {aConserver && (
            <>
              <Btn type="button" kind="gris" className="mt-2" onClick={() => void fermer(true)} disabled={!!action && action !== 'garde'}>
                {action === 'garde' ? <><Check size={17} strokeWidth={3} className="icone-saute text-vert-fonce" aria-hidden="true" /> Gardée sur cet appareil</> : action === 'garder' ? 'Enregistrement…' : 'Garder pour plus tard'}
              </Btn>
              <p className="mt-1 text-center text-note text-brume">Le brouillon reste sur cet appareil.</p>
            </>
          )}
          </>
          )}
        </form>
      )}
    </Sheet>
  )
}

/** Les fonds des réponses en story : un pastel par personne, dans les tons de Nidoo. */
const HISTOIRES = [
  'linear-gradient(150deg, #F6F2FF 0%, #E9E0FF 100%)',
  'linear-gradient(150deg, #FFF4EC 0%, #FFE0CF 100%)',
  'linear-gradient(150deg, #EEF8F0 0%, #D7EEDC 100%)',
  'linear-gradient(150deg, #FFF1F6 0%, #FADAE6 100%)',
  'linear-gradient(150deg, #EEF5FF 0%, #D9E8FB 100%)',
  'linear-gradient(150deg, #FFF9E8 0%, #FBEAB8 100%)',
]

/** Une réponse qui arrive mot à mot, entre guillemets ; au-delà de 40 mots, elle arrive d'un bloc. */
function Mots({ texte }: { texte: string }) {
  const mots = texte.split(/(\s+)/)
  if (mots.length > 80) return <>« {texte} »</>
  let i = 0
  return (
    <>
      <span className="mot-arrive">«&nbsp;</span>
      {mots.map((m, k) => (/^\s+$/.test(m) ? m : <span key={k} className="mot-arrive" style={{ animationDelay: `${120 + ++i * 55}ms` }}>{m}</span>))}
      <span className="mot-arrive" style={{ animationDelay: `${120 + (i + 1) * 55}ms` }}>&nbsp;»</span>
    </>
  )
}
