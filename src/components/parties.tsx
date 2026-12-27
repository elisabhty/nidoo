import { RegleDuJeu, RegleFilmee, regleFilmee } from './regleDuJeu'
import { enMotFrancais, motDessine } from '../langues/dessin'
import { AvecQui } from './avecQui'
import { bandeauBataille, bandeauDessin, bandeauMoitie, boutonJeu } from '../lib/tourDeJeu'
import { GamePresentation, GameStatus, placeNette, soleilDe } from './gamePresentation'
import { SeriePetite } from './serie'
import { elideDe, placePrenom } from '../lib/elision'
import { ReactionsJeu } from './reactionsJeu'
import { Check, Crown, Flag, ImagePlus, Lightbulb, LogOut, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { select, success, tap } from '../lib/haptic'
import {
  aMoi,
  ANNEE_PHOTOS,
  attendus,
  BN,
  coteMoitie,
  MOITIE_SECONDES,
  PANDA,
  PARTIES,
  PHRASES_DEMO,
  questionsAuHasard,
  THEMES_QDN,
  themeDeQuestion,
  QDN_MANCHES,
  quiDeNous,
  texteQdn,
  type AnneeState,
  type BatailleState,
  type Dessin,
  type DessinState,
  type MoitieState,
  type PartieKind,
  type QdnQuestion,
  type QdnRonde,
  type QdnState,
  type Secret,
  type TelState,
  type TourState,
} from '../lib/parties'
import { partieCommencee } from '../lib/partiesUniques'
import { jouer } from '../lib/sons'
import { shareInvite } from '../lib/share'
import { codeValable, voitLeCode } from '../lib/invitation'
import { useHome } from '../lib/store'
import type { Member, Partie } from '../lib/types'
import { errorText } from '../lib/util'
import { Ardoise, DessinVue, MoitiesVue } from './ardoise'
import { souvenirsDeTous } from '../lib/accesAlbums'
import { TourJeu } from './tourJeu'
import { Art, Avatar, Btn, confirmer, Confettis, Page, Sheet } from './ui'
import { Rangee } from './rangee'
import { inviterDansSalle, RelancerJoueur, useSalle } from './salle'
import { CompteurEtoiles } from './stars'
import { TeteCompagnon } from './teteCompagnon'
import { compagnonJeu } from '../lib/compagnonJeu'
import { CarteFin, PLUS_D_ETOILES, type Fin } from './carteFin'
import { gainDePartie, victoiresDAffilee, victoiresDuJour } from '../lib/gainDePartie'
import { motsDAffilee } from '../lib/series'
import { gainPrevu } from '../lib/etoilesDuJour'

// Les jeux à plusieurs : bataille navale, Qui de nous ?, dessine et devine, devine l'année, téléphone dessiné.
// Chaque partie a sa salle (salle.tsx) : on joue en même temps, on voit qui est là, on prévient d'un toucher
// celui qui manque. Ce qui doit rester caché (bateaux, mot à dessiner, votes, années, carnets)
// arrive par secretPartie, seulement pour soi.

const VIOLET = '#7A5AE0'
const CORAIL = '#FF8A7A'

// PANDA : le compagnon de la famille, qui joue quand on est seul (lib/compagnonJeu.ts)
const nom = (members: Member[], id: string | null | undefined, me: string) => (id === PANDA ? compagnonJeu().nom : id === me ? 'Toi' : (members.find((m) => m.id === id)?.display_name ?? 'Un proche'))

/** Une phrase pour dire où en est une partie. */
export function statutPartie(p: Partie, members: Member[], me: string) {
  const s = p.state as { abandon?: boolean; par?: string }
  if (p.status === 'fini') {
    if (s.abandon) return s.par === me ? 'Tu as arrêté la partie' : `${nom(members, s.par, me)} a arrêté la partie`
    if (p.kind === 'quidenous') return `Terminée · ${(p.state as QdnState).accords} fois tous d’accord`
    if (p.kind === 'dessin') return `Terminée · ${(p.state as DessinState).trouves} dessins trouvés sur ${(p.state as DessinState).n}`
    if (p.kind === 'telephone') return 'L’album est prêt !'
    if (p.kind === 'moitie') return 'Les dessins sont recollés !'
    if (p.kind === 'tour') {
      const t = p.state as TourState
      return t.perdant === me ? 'Patatras ! Tu as fait tomber la tour' : `Patatras ! ${nom(members, t.perdant, me)} a fait tomber la tour`
    }
    if (!p.winner) return 'Égalité !'
    return p.winner === me ? 'Tu as gagné !' : `${nom(members, p.winner, me)} a gagné`
  }
  if (aMoi(p, me)) return 'À toi de jouer'
  if (p.kind === 'tour' && p.turn === PANDA) return `Au tour ${elideDe(compagnonJeu().nom)}`
  if (p.kind === 'tour' && p.turn) return `Au tour ${elideDe(nom(members, p.turn, me))}`
  if (PARTIES[p.kind].max === 2 && p.turn && p.turn !== me) return `Au tour ${elideDe(nom(members, p.turn, me))}`
  const att = attendus(p).filter((x) => x !== me)
  if (p.kind === 'moitie' && att.length === 1) return `${nom(members, att[0], me)} dessine sa moitié`
  if (att.length > 1) return `${att.length} joueurs doivent jouer`
  return att.length ? `Au tour ${elideDe(nom(members, att[0], me))}` : 'En cours'
}

// ───────── Nouvelle partie ─────────

type Pick = { key: string; url: string; blob?: Blob; annee: number }

export function NewPartie({ kind, onClose, onStarted, avec, onCompagnon }: { kind: PartieKind; onClose: () => void; onStarted: (id: string) => void; avec?: string[]; /** bataille contre le compagnon : jouée sur le téléphone (jeuxCompagnon.tsx) */ onCompagnon?: () => void }) {
  const { state, api, reload, toast } = useHome()
  const { me, members } = state
  const meta = PARTIES[kind]
  const proches = members.filter((m) => m.user_id && m.id !== me.id)
  const seul = meta.max === 2
  const tour = kind === 'tour'
  // le compagnon de la famille joue aussi : à la tour, et à la bataille navale (Elisa, 21 déc.)
  const avecCompagnon = tour || (kind === 'bataille' && !!onCompagnon)
  const nomCompagnon = compagnonJeu().nom
  // toujours quelqu'un de choisi : le bouton du bas est une action, jamais une consigne (audit du 25 déc.)
  const [groupe, setGroupe] = useState<string[]>(avec ?? (avecCompagnon ? [PANDA] : seul && proches.length ? [proches[0].id] : !seul ? [...(tour ? [PANDA] : []), ...proches.slice(0, meta.max - (tour ? 2 : 1)).map((m) => m.id)] : []))
  const [theme, setTheme] = useState(THEMES_QDN[0])
  const couple = kind === 'quidenous' && theme.cle === 'couple'
  const [partenaire, setPartenaire] = useState<string | undefined>(proches.length === 1 ? proches[0].id : undefined)
  // Ne jamais réutiliser la présélection de toute la maison pour une partie en couple.
  const who = couple ? proches.filter((m) => m.id === partenaire).map((m) => m.id) : groupe
  const [picks, setPicks] = useState<Pick[]>([])
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const annee = kind === 'annee'
  const family = useMemo(() => {
    const urls = [...state.moments.filter(m => !m.hors_fil || !!m.challenge).map((m) => m.image_url), ...souvenirsDeTous(state.folderItems, state.folders).map((i) => i.image_url), ...state.answers.map((a) => a.photo_url)].filter((u): u is string => !!u)
    return [...new Set(urls)].slice(0, 24)
  }, [state])
  useEffect(() => () => picks.forEach((p) => p.blob && URL.revokeObjectURL(p.url)), []) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleWho = (id: string) => {
    select()
    if (couple) return setPartenaire(id)
    if (seul) return setGroupe([id])
    setGroupe((w) => (w.includes(id) ? w.filter((x) => x !== id) : w.length >= meta.max - 1 ? w : [...w, id]))
  }
  const togglePick = (p: Pick) => {
    select()
    setPicks((all) => (all.some((x) => x.key === p.key) ? all.filter((x) => x.key !== p.key) : all.length >= ANNEE_PHOTOS ? all : [...all, p]))
  }
  const an = new Date().getFullYear()
  const nbJoueurs = who.length + 1
  const ready = nbJoueurs >= meta.min && nbJoueurs <= meta.max && (!annee || picks.length >= 1)

  const start = async () => {
    if (!ready || busy) return
    if (kind === 'bataille' && who[0] === PANDA && onCompagnon) return onCompagnon()
    setBusy(true)
    try {
      let blobs: Blob[] | undefined
      let setup: Record<string, unknown> = {}
      if (annee) {
        blobs = await Promise.all(picks.map(async (p) => p.blob ?? (await (await fetch(p.url)).blob())))
        setup = { annees: picks.map((p) => p.annee) }
      }
      // plus de questions écrites par la famille dans les jeux (Elisa, 19 déc.) : rien que les nôtres
      if (kind === 'quidenous') setup = { q: questionsAuHasard(QDN_MANCHES, theme) }
      // une partie déjà commencée se reprend, au lieu d'en ouvrir une deuxième (Elisa, 27 déc.)
      const id = commencee?.id ?? await api.startPartie(state.family.id, kind, who, setup, blobs)
      // les autres reçoivent tout de suite l'invitation à rejoindre la salle
      inviterDansSalle(api, state.family.id, me.id, who, id, meta.name)
      await reload()
      success()
      onStarted(id)
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      setBusy(false)
    }
  }

  const manque = meta.min - nbJoueurs
  const commencee = kind === 'bataille' && who[0] === PANDA ? undefined : partieCommencee(state.parties, kind, [me.id, ...who])
  // pas assez de proches dans la maison pour ce jeu (le téléphone se joue à 3 ou plus)
  const pasAssez = !avecCompagnon && proches.length < meta.min - 1
  const inviter = async () => {
    tap()
    const f = await codeValable(api, state.family, voitLeCode(state.me, state.family), true)
    if (!f) return toast('Pas de connexion : réessaie dans un instant.', 'err')
    if (f.invite_code !== state.family.invite_code) void reload().catch(() => undefined)
    if ((await shareInvite(state.family.name, f.invite_code, state.me.display_name)) === 'copie') toast('Invitation copiée')
  }
  /** la partie filmée, dans la même feuille ; la flèche ramène au jeu, avec le proche déjà choisi */
  const [regle, setRegle] = useState(false)
  return (
    <Sheet
      title={regle ? 'Comment on joue' : meta.name}
      guide={!regle && regleFilmee(kind) ? () => setRegle(true) : undefined}
      retour={regle ? () => setRegle(false) : undefined}
      onClose={onClose}
      tall={annee}
      footer={
        regle ? <Btn onClick={() => setRegle(false)}>C’est compris</Btn> : (
        pasAssez ? (
          // inviter : pour les responsables, les seuls à voir le code de la maison
          voitLeCode(state.me, state.family) ? <Btn onClick={() => void inviter()}>Inviter mes proches</Btn> : <Btn kind="gris" onClick={onClose}>Fermer</Btn>
        ) : (
        <Btn onClick={() => void start()} disabled={!ready || busy}>
          {busy ? 'Un instant…' : commencee ? 'Reprendre la partie' : seul ? boutonJeu(who, (id) => nom(members, id, me.id)) : manque > 0 ? `Choisis encore ${manque} proche${manque > 1 ? 's' : ''}` : annee && !picks.length ? 'Choisis une photo' : 'Lancer la partie'}
        </Btn>
        )
        )
      }
    >
      {regle ? <RegleFilmee jeu={kind} /> : (<>
      {pasAssez && proches.length > 0 && (
        <p className="mb-4 rounded-[18px] bg-teinte-doux px-4 py-3 text-center text-sous text-teinte-fonce">
          Ce jeu se joue à {meta.min} ou plus, toi compris. Il manque encore {meta.min - 1 - proches.length} proche{meta.min - 1 - proches.length > 1 ? 's' : ''} dans la maison : {voitLeCode(state.me) ? 'invite-les' : 'demande à un responsable de les inviter'}, puis revenez jouer !
        </p>
      )}
      <RegleDuJeu jeu={kind} />
      {!seul && <p className="text-center font-rond text-corps font-extrabold">{couple ? 'Avec qui veux-tu jouer ?' : `Qui joue ? (${meta.min} joueurs ou plus, toi compris)`}</p>}
      {seul && (proches.length || avecCompagnon) ? (
        <AvecQui choisi={who[0] ?? null} onChoix={(id) => setGroupe([id])} compagnon={avecCompagnon} proches={proches} commencee={!!commencee} />
      ) : proches.length ? (
        <Rangee ecart={16} choisi={who.join()} className="rangee-persos -mx-5 mt-1.5 px-5">
          {proches.map((m) => {
            const on = who.includes(m.id)
            return (
              <button key={m.id} onClick={() => toggleWho(m.id)} aria-pressed={on} className={`choix-perso presse flex ${placePrenom(m.display_name, 'w-[70px]', 'w-max min-w-[70px] max-w-[100px]')} shrink-0 flex-col items-center gap-1`}>
                <span className="rond-perso">
                  <Avatar m={m} size={58} />
                  {on && !seul && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-teinte text-white ring-2 ring-white">
                      <Check size={12} strokeWidth={3.2} />
                    </span>
                  )}
                </span>
                <span className={`prenom-2 text-sous ${on ? 'font-semibold text-teinte-fonce' : ''}`}>{m.display_name}</span>
              </button>
            )
          })}
        </Rangee>
      ) : (
        <p className="mt-3 text-center text-note text-brume">Invite d’abord des proches dans la maison (Compte › Mes proches) : il faut l’appli sur son téléphone pour jouer.</p>
      )}
      {kind === 'quidenous' && (
        <>
          <fieldset className="mt-5 min-w-0">
            <legend className="mb-2 w-full text-center text-sous font-semibold">Le thème</legend>
            <div className="grid grid-cols-2 gap-2">
              {THEMES_QDN.map((t) => (
                <button key={t.cle} type="button" aria-pressed={t.cle === theme.cle} onClick={() => { select(); setTheme(t) }}
                  className={`flex min-h-14 min-w-0 items-center gap-2 rounded-2xl border px-2 py-1.5 text-left text-[12px] font-bold max-[360px]:text-[11px] ${t.cle === theme.cle ? 'border-teinte bg-teinte text-white' : 'border-current/10 bg-white text-brume'}`}>
                  <span className="text-xl" aria-hidden="true">{t.emoji}</span>
                  <span className="flex min-w-0 flex-col">
                    {t.label}
                    <span className="text-[10.5px] font-medium">{t.cartes.length} questions</span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
          <p className="mt-3 text-center text-note font-semibold" aria-live="polite">{quiDeNous(couple ? 2 : nbJoueurs)} {theme.cartes[0]} ?</p>
          <p className="mt-1 text-center text-note text-brume">{QDN_MANCHES} questions par partie. {couple ? 'Vous votez à deux. Tous les membres de la maison peuvent voir les résultats.' : 'Chacun vote en secret, puis on découvre les choix.'}</p>
        </>
      )}
      {kind === 'telephone' && <p className="mt-5 text-center text-note text-brume">Chacun écrit une phrase, le suivant la dessine, le suivant devine le dessin… À la fin, on découvre ce que sont devenues les phrases.</p>}

      {annee && (
        <>
          <p className="mt-6 text-center text-sous font-semibold">Les photos à dater</p>
          <p className="mt-0.5 text-center text-note text-brume">De 1 à {ANNEE_PHOTOS} photos. Indique l’année de chacune : elle reste secrète jusqu’aux réponses.</p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            <button
              onClick={() => {
                tap()
                input.current?.click()
              }}
              className="presse flex aspect-square flex-col items-center justify-center gap-1 rounded-[14px] bg-teinte-doux text-teinte-fonce"
            >
              <ImagePlus size={24} />
              <span className="text-mini font-semibold">Mon téléphone</span>
            </button>
            {[...picks.filter((p) => p.blob), ...family.map((url) => ({ key: url, url, annee: 2000 }))].map((p) => {
              const on = picks.some((x) => x.key === p.key)
              return (
                <button key={p.key} onClick={() => togglePick(p)} aria-pressed={on} className="presse relative aspect-square overflow-hidden rounded-[14px] bg-remplissage">
                  <img src={p.url} alt="" className="h-full w-full object-cover" />
                  {on && (
                    <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-teinte text-white shadow-sm">
                      <Check size={15} strokeWidth={3} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          {picks.map((p, i) => (
            <div key={p.key} className="groupe mt-2.5 flex items-center gap-3 p-2 shadow-carte">
              <img src={p.url} alt="" className="h-14 w-14 shrink-0 rounded-[12px] object-cover" />
              <AnneePicker value={p.annee} max={an} onChange={(y) => setPicks((all) => all.map((x, k) => (k === i ? { ...x, annee: y } : x)))} />
            </div>
          ))}
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const files = [...(e.target.files ?? [])]
              e.target.value = ''
              setPicks((all) => [...all, ...files.slice(0, Math.max(0, ANNEE_PHOTOS - all.length)).map((f) => ({ key: `${f.name}-${f.size}-${Math.random()}`, url: URL.createObjectURL(f), blob: f, annee: 2000 }))])
            }}
          />
        </>
      )}
      </>)}
    </Sheet>
  )
}

function AnneePicker({ value, onChange, max }: { value: number; onChange: (y: number) => void; max: number }) {
  const set = (d: number) => {
    select()
    onChange(Math.min(max, Math.max(1850, value + d)))
  }
  const b = 'presse flex h-9 min-w-9 items-center justify-center rounded-full bg-teinte-doux px-2 text-sous font-semibold text-teinte-fonce'
  return (
    <div data-haptique="choix" className="flex min-w-0 flex-1 items-center justify-between gap-1">
      <button className={b} onClick={() => set(-10)} aria-label="Dix ans plus tôt">−10</button>
      <button className={b} onClick={() => set(-1)} aria-label="Un an plus tôt">−1</button>
      <span className="min-w-[64px] text-center font-rond text-titre2 tabular-nums">{value}</span>
      <button className={b} onClick={() => set(1)} aria-label="Un an plus tard">+1</button>
      <button className={b} onClick={() => set(10)} aria-label="Dix ans plus tard">+10</button>
    </div>
  )
}

// ───────── Une partie ─────────

/** Ce que dit la carte de fin d'une partie (carteFin.tsx) : la tour, la bataille navale, Dessine et devine, Moitié-moitié ;
 *  vu par un joueur (moi d'abord), ou par un proche qui regarde. */
function finDePartie(p: Partie, me: string, members: Member[], gain: number | null): Fin {
  const joue = p.players.includes(me)
  // les étoiles sont pour la maison : tout le monde lit le même nombre, celui qui a perdu aussi
  const etoiles = gain || undefined
  const plein = gain === 0 ? PLUS_D_ETOILES : undefined
  const a = joue ? me : p.players[0]
  const b = p.players.find((x) => x !== a) ?? p.players[1] ?? a
  const nomB = nom(members, b, me)
  const nomA = joue ? 'Toi' : nom(members, a, me)
  const s = p.state as { abandon?: boolean; par?: string }
  if (s.abandon) {
    const moi = s.par === me
    // tour et bataille : l'autre gagne ; dessin et moitié-moitié : arrêt sans gagnant (dérivé de qui est parti,
    // la base ne pose pas encore winner ainsi pour la tour et le dessin)
    const avecGagnant = p.kind === 'tour' || p.kind === 'bataille'
    const gagnantId = avecGagnant && s.par ? p.players.find((x) => x !== s.par) : undefined
    return {
      issue: 'arret', titre: moi ? 'Partie arrêtée' : `${nom(members, s.par, me)} a arrêté la partie`,
      texte: moi ? (avecGagnant ? 'Tu as abandonné : la victoire revient à l’autre joueur.' : 'Tu as arrêté la partie avant la fin, sans gagnant.')
        : gagnantId === me ? 'La victoire te revient.' : avecGagnant ? `La victoire revient à ${nom(members, gagnantId, me)}.` : 'La partie s’est arrêtée avant la fin, sans gagnant.',
    }
  }
  if (p.kind === 'tour') {
    const t = p.state as TourState
    const n = t.pieces.length
    if (t.perdant === a && joue) return { issue: 'perdu', titre: `${nomB} a tenu bon !`, texte: 'Ta pièce a fait tomber la tour.', etoiles }
    return { issue: 'gagne', titre: joue ? 'Bravo, tu as tenu bon !' : `${t.perdant === a ? nomB : nomA} a tenu bon !`, texte: `${nom(members, t.perdant, me)} a fait tomber la tour ${n > 1 ? `à la ${n}e pièce` : 'dès la 1re pièce'}.`, etoiles, note: joue ? plein : undefined }
  }
  if (p.kind === 'bataille') {
    if (p.winner === a) return { issue: 'gagne', titre: joue ? 'Bravo, gagné !' : `${nomA} a gagné !`, texte: `Toute la flotte ${elideDe(nomB)} est au fond !`, etoiles, note: joue ? plein : undefined }
    return { issue: joue ? 'perdu' : 'gagne', titre: `${nomB} a gagné !`, texte: joue ? 'Tes 4 bateaux sont au fond. Bien joué quand même !' : `Toute la flotte ${elideDe(nomA)} est au fond !`, etoiles }
  }
  if (p.kind === 'dessin') {
    const d = p.state as DessinState
    // rien trouvé : pas d'étoile dans les mains de Panda, et un mot gentil (« Partie terminée » était sec)
    if (!d.trouves) return { issue: 'egal', titre: 'Pas facile, ces dessins !', texte: `Aucun dessin trouvé sur ${d.n}. La prochaine sera la bonne !` }
    return { issue: 'ensemble', titre: d.trouves >= d.n ? 'Sans faute !' : d.trouves * 2 >= d.n ? 'Bien deviné !' : 'Pas facile, ces dessins !', texte: `${d.trouves} dessin${d.trouves > 1 ? 's' : ''} trouvé${d.trouves > 1 ? 's' : ''} sur ${d.n}, à deux.`, etoiles }
  }
  if (p.kind === 'moitie') return { issue: 'ensemble', titre: 'Chefs-d’œuvre terminés !', texte: 'Trois dessins à quatre mains, recollés.', etoiles, note: joue && gain === 0 ? 'Vous avez déjà gagné toutes vos étoiles de jeu pour aujourd’hui.' : undefined }
  const gagne = p.winner === a
  return { issue: p.winner ? (gagne ? 'gagne' : 'perdu') : 'egal', titre: p.winner ? (gagne ? (joue ? 'Bravo, gagné !' : `${nomA} a gagné !`) : `${nomB} a gagné !`) : 'Partie terminée', etoiles }
}

export function PartieView({ partie: p, onClose, onOpen, onNouvelle }: { partie: Partie; onClose: () => void; onOpen: (id: string) => void; onNouvelle: (k: PartieKind, avec: string[]) => void }) {
  const { state, api, run, reload, toast } = useHome()
  const { members, me } = state
  const [sec, setSec] = useState<Secret>({})
  const [secErreur, setSecErreur] = useState(false)
  const secCharge = useRef(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const playing = p.players.includes(me.id)

  const refresh = useCallback(async () => {
    if (!playing) return
    try {
      setSec(await api.secretPartie(p))
      secCharge.current = true
      setSecErreur(false)
    } catch {
      // jamais chargé : on le dit, avec de quoi réessayer ; déjà chargé, le prochain coup rattrapera
      if (!secCharge.current) setSecErreur(true)
    }
  }, [api, p, playing])
  useEffect(() => {
    void refresh()
  }, [refresh, p.updated_at])

  const seen = useRef(p.updated_at)
  useEffect(() => {
    if (seen.current === p.updated_at) return
    seen.current = p.updated_at
    if (p.status === 'fini' && p.winner === me.id) {
      success()
      jouer('etoiles')
    } else if (p.status !== 'fini') jouer('geste-mot', 0.5)
  }, [p.updated_at, p.status, p.winner, p.state, me.id])

  const act = async (a: Record<string, unknown>) => {
    if (busy) return null
    setBusy(true)
    try {
      const r = await api.actPartie(p, a)
      await reload()
      await refresh()
      return r
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e)
      // l'autre a trouvé en direct pendant que le doigt allait sur « Envoyer le dessin » : la bonne nouvelle suffit, pas de
      // « Patience… » rouge par-dessus (24 déc.)
      if (a.t === 'dessin' && m.includes('PAS_TON_TOUR')) {
        await reload()
        await refresh()
        return null
      }
      toast(m.includes('DEJA_FAIT') ? 'C’est déjà fait pour cette manche.' : errorText(e), 'err')
      return null
    } finally {
      setBusy(false)
    }
  }
  const dire = (t: string) => {
    setMsg(t)
    window.setTimeout(() => setMsg((m) => (m === t ? null : m)), 2600)
  }
  const autres = p.players.filter((x) => x !== me.id)
  // une seule revanche, même touchée deux fois très vite
  const relance = useRef(false)
  const [vide, setVide] = useState(false)
  const revanche = async () => {
    if (p.kind === 'annee') return onNouvelle('annee', autres)
    if (relance.current) return
    relance.current = true
    setBusy(true)
    try {
      // (l'autre a pu relancer juste avant : on le rejoint)
      const id = partieCommencee(state.parties, p.kind, p.players)?.id ?? await api.startPartie(state.family.id, p.kind, autres, p.kind === 'quidenous' ? { q: questionsAuHasard(QDN_MANCHES, themeDeQuestion((p.state as QdnState).q[0])) } : {})
      inviterDansSalle(api, state.family.id, me.id, p.players, id, PARTIES[p.kind].name)
      await reload()
      // la partie finie s'en va, puis la nouvelle prend sa place sur la même page (Elisa, 27 déc. : « quand on fait la revanche, ça flash »)
      setVide(true)
      await placeNette()
      onOpen(id)
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      setVide(false)
      relance.current = false
      setBusy(false)
    }
  }
  const att = attendus(p)
  const deux = PARTIES[p.kind].max === 2
  const enCours = p.status === 'en_cours'
  // dessiner ensemble : ni gagnant ni perdant, on ne parle ni de score ni de revanche
  const aDeux = p.kind === 'dessin' || p.kind === 'moitie'
  const comptees = state.parties.map((x) => ({ ...x, joueurs: x.players, winner: x.winner ?? (x.kind === 'tour' && (x.state as TourState).perdant ? x.players.find((y) => y !== (x.state as TourState).perdant) ?? null : null) }))
  // les victoires d'affilée de chacun ; en dessinant ensemble, les mots trouvés, les mêmes pour les deux ; à Moitié-moitié, rien
  const suite = (x: string) => p.kind === 'dessin' ? motsDAffilee(state.parties, p) : aDeux ? 0 : victoiresDAffilee(comptees, x, { ...p, joueurs: p.players })
  const score = victoiresDuJour(comptees, { ...p, joueurs: p.players })
  // la salle de la partie : qui est là en ce moment (salle.tsx)
  const { presents } = useSalle(playing && enCours ? p.id : null, autres)
  const finiAuDebut = useRef(p.status === 'fini')
  // la carte de fin : juste après le dernier coup (ou tout de suite si on rouvre une partie finie)
  const [carte, setCarte] = useState(p.status === 'fini')
  const partieVue = useRef(p.id)
  const premiere = useRef(p.id)
  // une autre partie sur la même page (la revanche) : tout repart, avant que ça se voie
  useLayoutEffect(() => {
    if (partieVue.current === p.id) return
    partieVue.current = p.id
    seen.current = p.updated_at
    finiAuDebut.current = p.status === 'fini'
    secCharge.current = false
    setSec({})
    setSecErreur(false)
    setMsg(null)
    setReunies(false)
    setCarte(p.status === 'fini')
  }, [p.id, p.status, p.updated_at])
  useEffect(() => {
    if (p.status !== 'fini' || carte) return
    const t = window.setTimeout(() => setCarte(true), p.kind === 'moitie' ? 2600 : 1200)
    return () => window.clearTimeout(t)
  }, [p.status, carte, p.kind])
  // le bandeau : ce que je peux faire maintenant, dit une seule fois. Les pastilles disent le reste (la flotte, qui dessine,
  // où en sont les moitiés), jamais à qui est le tour.
  const [reunies, setReunies] = useState(false)
  const lautre = nom(members, p.players.find((x) => x !== me.id), me.id)
  const bandeau = () => {
    if (!enCours || !playing && p.kind !== 'dessin' && p.kind !== 'moitie') return statutPartie(p, members, me.id)
    if (p.kind === 'bataille') {
      const b = p.state as BatailleState
      if (b.phase === 'tirs') return bandeauBataille(p.turn === me.id, lautre)
      return b.pret[p.players.indexOf(me.id)] ? `${lautre} place ses bateaux` : 'Place tes bateaux'
    }
    if (p.kind === 'dessin') {
      const e = p.state as DessinState
      const d = p.players[e.i % 2]
      return bandeauDessin({ phase: e.phase, moiDessine: d === me.id, ouvert: Array.isArray(e.dessin) && e.dessin.length > 0, joue: playing, dessinateur: nom(members, d, me.id), devineur: nom(members, p.players[(e.i + 1) % 2], me.id) })
    }
    if (p.kind === 'moitie') {
      const e = p.state as MoitieState
      const moi = p.players.indexOf(me.id)
      return bandeauMoitie({ reunies, joue: playing, aDessiner: playing && e.faits[moi] < e.sujets.length, autre: lautre })
    }
    return statutPartie(p, members, me.id)
  }
  // dans Dessine et devine, les deux peuvent agir en même temps : celui qui dessine, et celui qui devine dès le premier trait
  const actif = (x: string) => {
    if (!enCours) return false
    if (p.kind === 'dessin') {
      const e = p.state as DessinState
      return e.phase === 'devine' ? p.turn === x : p.players[e.i % 2] === x || (Array.isArray(e.dessin) && e.dessin.length > 0)
    }
    return att.includes(x)
  }
  const role = (x: string): string => {
    const i = p.players.indexOf(x)
    if (p.kind === 'bataille') {
      const b = p.state as BatailleState
      return b.phase === 'tirs' ? aFlot((i === 0 ? b.s1 : b.s2).length) : b.pret[i] ? 'Prêt' : x === me.id ? '4 à flot' : 'Place ses bateaux'
    }
    if (p.kind === 'dessin') return p.players[(p.state as DessinState).i % 2] === x ? 'Dessine' : 'Devine'
    if (p.kind === 'moitie') {
      const e = p.state as MoitieState
      return `${e.faits[i]} moitié${e.faits[i] > 1 ? 's' : ''} sur ${e.sujets.length}`
    }
    return x === me.id ? (att.includes(x) ? 'À toi' : 'A joué') : att.includes(x) ? 'Réfléchit…' : 'A joué'
  }
  const arreter = async () => {
    tap()
    const sansGagnant = p.kind === 'dessin' || p.kind === 'moitie'
    const ok = await confirmer(
      deux
        ? { title: 'Abandonner la partie ?', message: sansGagnant ? 'La partie s’arrête sans gagnant.' : 'L’autre joueur gagne.', confirm: 'Abandonner', destructive: true, jeu: true, icone: <Flag strokeWidth={2.6} /> }
        : { title: 'Sortir de la partie ?', message: 'Elle s’arrête pour tout le monde.', confirm: 'Sortir', destructive: true, jeu: true, icone: <LogOut strokeWidth={2.6} /> },
    )
    if (ok) await run((a) => a.quitPartie(p.id))
  }

  return (
    <Page title={PARTIES[p.kind].name} back="Jeux" onClose={onClose} scrollKey={p.id} compact jeu soleil={soleilDe(p.kind)}
      // abandonner, en haut à droite : le plateau garde toute la place (tout tient dans l'écran)
      // et les étoiles de la maison : la victoire y vole (Elisa, 19 déc.)
      trailing={<><CompteurEtoiles jeu />{p.status === 'en_cours' && playing ? <button type="button" aria-label={deux ? 'Abandonner la partie' : 'Sortir de la partie'} className="jeu-barre-bouton w-10 justify-center" onClick={() => void arreter()}>{deux ? <Flag size={18} strokeWidth={2.6} /> : <LogOut size={18} strokeWidth={2.6} />}</button> : null}</>}>
      <style>{PARTIES_CSS}</style>
      <GamePresentation kind={p.kind} vide={vide}>
        <GameStatus art={PARTIES[p.kind].art} status={bandeau()} active={p.kind === 'dessin' ? playing && actif(me.id) : reunies || aMoi(p, me.id)} finished={p.status === 'fini'} extra={playing && p.players.length > 1 && !(p.status === 'fini' && carte) ? <ReactionsJeu session={p.id} /> : undefined} />
        <div className="game-players game-players-family">
          {p.players.map((x) => {
            const m = members.find((y) => y.id === x)
            const doit = actif(x)
            const fini = p.status === 'fini'
            const abandon = !!(p.state as { abandon?: boolean }).abandon
            const gagne = fini && !abandon && (p.kind === 'tour' ? (p.state as TourState).perdant !== x : p.winner === x)
            const la = presents.has(x)
            const enSalle = playing && enCours
            // la partie finie : ce que la carte du bas ne dit pas (les victoires du jour entre nous, les mots de chacun)
            const mots = p.kind === 'dessin' ? (p.state as DessinState).rondes.filter((r) => r.trouve && r.par !== x).length : 0
            const ligne = fini
              ? aDeux ? (p.kind === 'dessin' && mots ? `${mots} mot${mots > 1 ? 's' : ''} trouvé${mots > 1 ? 's' : ''}` : abandon ? 'Partie arrêtée' : 'Bien joué') : `Score : ${score[x] ?? 0}`
              // un dessin recollé est à l'écran : on ne dit pas que l'autre n'est pas là, vos deux moitiés viennent de se réunir
              : enSalle && !la && x !== me.id && !reunies ? 'Pas en ligne' : role(x)
            return (
              <div key={x} className="game-player" data-active={doit} data-fini={fini} data-winner={gagne} data-la={enSalle ? la : undefined}>
                <span className="salle-avatar game-player-avatar">
                  {m && <Avatar m={m} size={34} />}
                  {x === PANDA && <TeteCompagnon taille={34} />}
                  {enSalle && <i aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sous font-semibold">{nom(members, x, me.id)}</span>
                  {/* toujours sur une ligne : la pastille garde sa hauteur quand un joueur arrive ou repart */}
                  <span className="block truncate text-mini text-brume">{ligne}</span>
                </span>
                {enCours && (la || x === me.id) && <SeriePetite n={suite(x)} />}
                {gagne && p.kind !== 'tour' && <Crown size={16} className="shrink-0 text-[#D99A16] max-[350px]:hidden" fill="currentColor" aria-hidden />}
                {/* pas encore là : on le relance d'un toucher, dans sa pastille (rien ne bouge au-dessus du plateau) */}
                {enSalle && !la && x !== me.id && !reunies ? (
                  <RelancerJoueur partie={p.id} nom={PARTIES[p.kind].name} id={x} />
                ) : enCours && !doit && (p.kind === 'quidenous' || p.kind === 'annee' || p.kind === 'telephone') && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teinte text-white" aria-label="a joué">
                    <Check size={12} strokeWidth={3.2} />
                  </span>
                )}
              </div>
            )
          })}
        </div>
        {p.status === 'fini' && p.winner === me.id && !(p.state as { abandon?: boolean }).abandon && !finiAuDebut.current && <Confettis />}
        {/* la bulle (« Non… encore 2 essais ») passe par-dessus, sans pousser le jeu vers le bas */}
        {/* la bulle (« Touché ! », « Dans l’eau… ») en haut de la table, par-dessus, sans pousser le jeu ni mordre sur le bord */}
        {secErreur && playing && p.status === 'en_cours' && (
          <div className="mx-4 mb-3 flex items-center gap-2 rounded-[18px] bg-[#FFF1EC] px-3.5 py-2.5" role="alert">
            <p className="min-w-0 flex-1 text-note font-semibold text-encre">Impossible de charger ta partie pour le moment.</p>
            <button type="button" onClick={() => { tap(); void refresh() }} className="presse min-h-10 shrink-0 rounded-full bg-white px-3.5 text-note font-extrabold text-teinte-fonce shadow-carte">Réessayer</button>
          </div>
        )}
        <div className="game-table relative" data-neuf={p.id !== premiere.current || undefined}>
          {msg && p.kind !== 'bataille' && <p role="status" className="anim-pop annonce-jeu pointer-events-none absolute inset-x-0 top-3 z-20 mx-auto w-max max-w-[92%]">{msg}</p>}
          {p.kind === 'bataille' && <Bataille key={p.id} p={p} sec={sec} me={me.id} members={members} busy={busy} act={act} dire={dire} annonce={msg} />}
          {p.kind === 'quidenous' && <QuiDeNous key={p.id} p={p} sec={sec} me={me.id} members={members} busy={busy} act={act} dire={dire} />}
          {p.kind === 'dessin' && <DessineDevine key={p.id} p={p} sec={sec} me={me.id} members={members} busy={busy} act={act} dire={dire} />}
          {p.kind === 'annee' && <DevineAnnee key={p.id} p={p} sec={sec} me={me.id} members={members} busy={busy} act={act} />}
          {p.kind === 'telephone' && <Telephone key={p.id} p={p} sec={sec} me={me.id} members={members} busy={busy} act={act} />}
          {p.kind === 'tour' && <TourJeu p={p} me={me.id} members={members} busy={busy} act={act} />}
          {p.kind === 'moitie' && <Moitie key={p.id} p={p} sec={sec} me={me.id} members={members} busy={busy} act={act} dire={dire} surReunies={setReunies} />}
        </div>

        {p.status === 'fini' && carte && (
          <CarteFin serie={suite(me.id)} genre={p.kind === 'dessin' ? 'trouve' : 'gagne'} {...finDePartie(p, me.id, members, gainDePartie(p, state.starLog))} reactions={autres.some((x) => x !== PANDA) ? <ReactionsJeu session={p.id} versLeHaut /> : undefined} revanche={playing ? { label: deux && !aDeux ? 'Revanche' : 'Rejouer', onClick: () => void revanche(), disabled: busy } : undefined} />
        )}
        {!playing && <p className="mx-8 mb-4 text-center text-note text-brume">Tu regardes la partie : encourage-les !</p>}
      </GamePresentation>
    </Page>
  )
}

export const PARTIES_CSS = `
@keyframes carteRetourne { from { transform: rotateY(90deg); } to { transform: rotateY(0deg); } }
@keyframes plouf { 0% { transform: scale(0.2); opacity: 0; } 60% { transform: scale(1.3); opacity: 1; } 100% { transform: scale(1); } }
`

type Props = { p: Partie; sec: Secret; me: string; busy: boolean; act: (a: Record<string, unknown>) => Promise<Record<string, unknown> | null>; members?: Member[]; dire?: (t: string) => void; /** ce qui vient d'arriver (« Touché ! »), dit à sa place dans le jeu */ annonce?: string | null; /** Moitié-moitié : un dessin recollé est à l'écran */ surReunies?: (v: boolean) => void }

// ───────── Bataille navale ─────────

/** Sous un prénom : ce qu'il reste de sa flotte. */
export const aFlot = (coules: number) => (coules >= 4 ? 'Flotte coulée' : `${4 - coules} à flot`)

/** Un bateau vu de dessus, à la taille de ses cases : une coque en bois, sa proue, sa cabine et ses hublots (26 déc., la revue
 *  design : la flotte était faite de carrés beiges, on ne voyait pas des bateaux). Coulé, il devient gris-rouge. */
function Bateau({ cases, coule }: { cases: number[]; coule: boolean }) {
  const [a] = cases
  const debout = cases.length > 1 && cases[1] - a === BN
  const n = cases.length
  const L = n * 40
  const id = `coque-${coule ? 'c' : 'b'}`
  return (
    <span aria-hidden="true" className="bateau" data-coule={coule || undefined} style={{ gridRow: `${Math.floor(a / BN) + 1} / span ${debout ? n : 1}`, gridColumn: `${(a % BN) + 1} / span ${debout ? 1 : n}` }}>
      <svg viewBox={debout ? `0 0 40 ${L}` : `0 0 ${L} 40`} className="h-full w-full">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={coule ? '#B7635B' : '#F3C08C'} /><stop offset="1" stopColor={coule ? '#8A3F39' : '#D98F55'} /></linearGradient></defs>
        <g transform={debout ? 'translate(40 0) rotate(90)' : undefined}>
          {/* la coque : la poupe arrondie à gauche, la proue pointue à droite */}
          <path d={`M12 5 H${L - 24} Q${L - 8} 7 ${L - 3} 20 Q${L - 8} 33 ${L - 24} 35 H12 Q3 35 3 26 V14 Q3 5 12 5 Z`} fill={`url(#${id})`} stroke="#111" strokeWidth="2.6" strokeLinejoin="round" />
          <path d={`M14 11 H${L - 26} Q${L - 15} 12.5 ${L - 11.5} 20 Q${L - 15} 27.5 ${L - 26} 29 H14 Q9 29 9 24 V16 Q9 11 14 11 Z`} fill={coule ? '#C98E86' : '#FFE7CB'} />
          {/* la cabine, et un hublot par case de plus */}
          <rect x="14" y="13.5" width="15" height="13" rx="4" fill={coule ? '#9A5A53' : '#F0705E'} stroke="#111" strokeWidth="2" />
          {Array.from({ length: n - 1 }, (_, k) => <circle key={k} cx={k === n - 2 ? L - 28 : 52 + k * 40} cy="20" r="4.6" fill={coule ? '#B7776F' : '#8ED0F8'} stroke="#111" strokeWidth="2" />)}
        </g>
      </svg>
    </span>
  )
}

/** Où un tir est tombé : une goutte dans l'eau, ou l'éclat d'un coup au but. */
function Tir({ i, touche, neuf }: { i: number; touche: boolean; neuf: boolean }) {
  return (
    <span aria-hidden="true" className="tir" style={{ gridRow: Math.floor(i / BN) + 1, gridColumn: (i % BN) + 1 }}>
      <svg viewBox="0 0 40 40" className="h-full w-full" style={{ animation: neuf ? 'plouf 0.4s ease-out' : undefined }}>
        {touche ? (
          <>
            <path d="M20 4 L24.2 12.6 L33.4 9.6 L30.4 18 L37 22.6 L29 25.6 L30 35 L22 30.4 L15.4 37 L13.6 28 L4.4 27.6 L10.4 20.4 L5 12.6 L14.6 13.4 Z" fill="#F0503C" stroke="#111" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="20.4" cy="21" r="5.4" fill="#FDE047" />
          </>
        ) : (
          <>
            <circle cx="20" cy="20" r="11.5" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.6" />
            <circle cx="20" cy="20" r="5.6" fill="#fff" />
          </>
        )}
      </svg>
    </span>
  )
}

function Plateau({ tirs, flotte, coules, dernier, onTir, titre, sansTitre }: { tirs: number[]; flotte?: number[][]; coules: number[][]; dernier?: number | null; onTir?: (c: number) => void; titre: string; /** l'onglet au-dessus la nomme déjà */ sansTitre?: boolean }) {
  // de la première case à la dernière : le bateau couvre ses cases d'un seul tenant
  const rangee = (b: number[]) => [...b].sort((x, y) => x - y)
  const auFond = coules.map(rangee)
  const aFlotEncore = (flotte ?? []).map(rangee).filter((b) => !auFond.some((c) => c[0] === b[0] && c.length === b.length))
  return (
    <div>
      <p className={sansTitre ? 'sr-only' : 'plateau-titre mb-2 text-center text-note text-brume'}>{titre}</p>
      <div className="mer bataille-plateau mx-auto max-w-[360px]" style={{ gridTemplateColumns: `repeat(${BN}, 1fr)` }}>
        {tirs.map((v, i) => (
          <button
            key={i}
            disabled={!onTir || v !== 0}
            onClick={() => onTir?.(i)}
            aria-label={`Case ${String.fromCharCode(65 + Math.floor(i / BN))}${(i % BN) + 1}${v === 1 ? ', dans l’eau' : v === 2 ? ', touché' : ''}`}
            className="mer-case"
            data-dernier={dernier === i || undefined}
            style={{ gridRow: Math.floor(i / BN) + 1, gridColumn: (i % BN) + 1 }}
          />
        ))}
        {aFlotEncore.map((b) => <Bateau key={`b${b[0]}`} cases={b} coule={false} />)}
        {auFond.map((b) => <Bateau key={`c${b[0]}`} cases={b} coule />)}
        {tirs.map((v, i) => (v ? <Tir key={`t${i}`} i={i} touche={v === 2} neuf={dernier === i} /> : null))}
      </div>
    </div>
  )
}

export function Bataille({ p, sec, me, members, busy, act, dire, annonce }: Props) {
  const s = p.state as BatailleState
  const side = p.players.indexOf(me) + 1
  const other = 3 - side
  const [voir, setVoir] = useState<'lui' | 'moi' | null>(null)
  useEffect(() => setVoir(null), [p.turn])
  if (!side) {
    return (
      <div className="flex flex-col gap-4">
        <Plateau titre={`Les bateaux ${elideDe(nom(members ?? [], p.players[0], me))}`} tirs={s.b1} coules={s.s1} />
        <Plateau titre={`Les bateaux ${elideDe(nom(members ?? [], p.players[1], me))}`} tirs={s.b2} coules={s.s2} />
      </div>
    )
  }
  const mesTirs = other === 1 ? s.b1 : s.b2
  const sesTirs = side === 1 ? s.b1 : s.b2
  if (s.phase === 'placement') {
    const pret = s.pret[side - 1]
    return (
      <div>
        <Plateau titre={pret ? 'Ta flotte est prête.' : 'Mélange jusqu’à trouver ta cachette.'} tirs={sesTirs} flotte={sec.flotte} coules={[]} />
        {!pret ? (
          <div className="mt-4 flex gap-2.5">
            <Btn kind="teinte" className="flex-1" disabled={busy} onClick={() => void act({ t: 'melanger' }).then(() => tap())}>
              <RotateCcw size={17} /> Mélanger
            </Btn>
            <Btn className="flex-1" disabled={busy || !sec.flotte} onClick={() => void act({ t: 'pret' })}>
              Prêt !
            </Btn>
          </div>
        ) : (
          <p className="mt-4 text-center text-note text-brume">La bataille commence dès que l’autre est prêt aussi.</p>
        )}
      </div>
    )
  }
  const tir = async (c: number) => {
    tap()
    const r = await act({ t: 'tir', c })
    if (!r) return
    if (r.gagne) return
    if (r.r === 'coule') {
      jouer('geste-courage', 0.7)
      dire?.('Coulé !')
    } else if (r.r === 'touche') {
      jouer('geste-coeur', 0.6)
      dire?.('Touché !')
    } else {
      jouer('arrosage', 0.5)
      dire?.('Dans l’eau…')
    }
  }
  const monTour = p.status === 'en_cours' && p.turn === me && !busy
  // une grille à la fois (tout tient dans l'écran, 12 déc.) : la sienne quand je tire, la mienne pendant qu'il vise ;
  // un toucher sur l'onglet montre l'autre. Les deux grilles sont côte à côte et glissent l'une vers l'autre (Elisa,
  // 21 déc. : « étudie bien les transitions… que ça fasse pas bizarre ») : on voit qu'on passe chez l'autre, au lieu
  // d'une grille qui en remplace une autre d'un coup.
  const vue = voir ?? (p.turn === me || p.status !== 'en_cours' ? 'lui' : 'moi')
  const nomLui = nom(members ?? [], p.players[other - 1], me)
  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label="Quelle grille" className="mx-auto grid w-full max-w-[360px] grid-cols-2 gap-1.5">
        {(['lui', 'moi'] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={vue === k} onClick={() => (select(), setVoir(k))}
            className={`presse min-h-11 truncate rounded-full px-3 text-note font-bold max-[359px]:px-1 max-[359px]:text-mini ${vue === k ? 'bataille-onglet-on' : 'bataille-onglet'}`}>
            {k === 'lui' ? `Flotte ${elideDe(nomLui)}` : 'Ta flotte'}
          </button>
        ))}
      </div>
      {/* une ligne, toujours là : ce qui vient d'arriver (« Dans l'eau… », « Touché ! »), sinon la consigne et la légende
          (le bandeau du haut dit déjà qui vise). Rien ne passe par-dessus les onglets ni les grilles. */}
      <p className="fin-range fin-range-gap flex h-9 items-center justify-center text-center text-note text-brume" aria-live="polite">
        {annonce ? (
          <span key={annonce} className="anim-pop annonce-jeu" data-ton={/coulé/i.test(annonce) ? 'coule' : /touché/i.test(annonce) ? 'touche' : 'eau'}>{annonce}</span>
        ) : p.status === 'en_cours' && monTour && vue === 'lui' ? 'Touche une case pour tirer.' : null}
      </p>
      <div className="bataille-fenetre overflow-hidden">
        <div className="bataille-piste flex w-[200%]" style={{ transform: vue === 'lui' ? 'none' : 'translateX(-50%)' }}>
          <div className="w-1/2 shrink-0" aria-hidden={vue !== 'lui'}>
            <Plateau titre={`Les bateaux ${elideDe(nomLui)}`} sansTitre tirs={mesTirs} coules={other === 1 ? s.s1 : s.s2} dernier={s.dernier?.par === side ? s.dernier.c : null} onTir={monTour && vue === 'lui' ? (c) => void tir(c) : undefined} />
          </div>
          <div className="w-1/2 shrink-0" aria-hidden={vue !== 'moi'}>
            <Plateau titre="Tes bateaux" sansTitre tirs={sesTirs} flotte={sec.flotte} coules={side === 1 ? s.s1 : s.s2} dernier={s.dernier?.par === other ? s.dernier.c : null} />
          </div>
        </div>
      </div>
    </div>
  )
}

// ───────── Qui de nous ? ─────────

function Carte({ m, me, face = true, on = false, dim = false, small = false, grand = false, onClick, disabled, children }: { m?: Member; me: string; face?: boolean; on?: boolean; dim?: boolean; small?: boolean; grand?: boolean; onClick?: () => void; disabled?: boolean; children?: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || !onClick}
      className={`presse relative flex aspect-3/4 w-full flex-col items-center justify-center gap-1 rounded-[18px] p-2 transition-opacity disabled:cursor-default ${dim ? 'opacity-40' : ''}`}
      style={{
        // le style BD des jeux (10 déc.) : contour noir, ombre décalée, la carte choisie en jaune
        background: on ? '#FDE047' : face ? '#FFFDF8' : 'linear-gradient(150deg, #B9A6F5, #7A5AE0)',
        border: '2.5px solid #111',
        boxShadow: on ? '3px 4px 0 #111, 0 0 0 3px #fff' : '2px 3px 0 #111',
        animation: 'carteRetourne 0.35s ease-out',
      }}
    >
      {face && m ? (
        <>
          <Avatar m={m} size={small ? 42 : grand ? 84 : 64} />
          <span className={`w-full text-center font-semibold ${small ? 'line-clamp-2 wrap-break-word text-[clamp(10.5px,3.4vw,13px)] leading-[1.15]' : 'truncate text-sous'}`}>{m.id === me ? 'Moi' : m.display_name}</span>
        </>
      ) : (
        <span className="font-rond text-[40px] font-bold text-white/90">?</span>
      )}
      {children}
    </button>
  )
}

function QuiDeNous({ p, sec, me, members = [], busy, act, dire }: Props) {
  const s = p.state as QdnState
  const n = p.players.length
  const joueurs = p.players.map((x) => members.find((m) => m.id === x))
  const aVote = s.votes.includes(me)
  const playing = p.players.includes(me)
  // Le résultat d'une question a son propre moment (Elisa, 29 nov. : « mettre l'état de la question à part, en
  // deuxième, et puis ensuite la question suivante ») : quand les cartes se dévoilent, on ne voit qu'elles ; la
  // question suivante vient quand on touche « Question suivante ». Ce qu'on a déjà vu est retenu sur le téléphone.
  const cle = `nidoo.qdn.vu.${p.id}`
  const [vues, setVues] = useState(() => {
    try {
      const v = localStorage.getItem(cle)
      if (v !== null) return Number(v) || 0
    } catch {
      /* sans mémoire : on montre le dernier résultat une fois */
    }
    return Math.max(0, s.rondes.length - 1)
  })
  const voir = (k: number) => {
    tap()
    setVues(k)
    try {
      localStorage.setItem(cle, String(k))
    } catch {
      /* tant pis */
    }
  }

  const vote = async (cible: string) => {
    select()
    const r = await act({ t: 'vote', cible })
    if (r && !r.revele) dire?.('C’est noté ! Ton choix reste secret.')
    if (r?.revele && r.accord) jouer('etoiles', 0.6)
  }

  const titreQuestion = (q: QdnQuestion | undefined) => `${quiDeNous(n)} ${texteQdn(q)}\u00a0?`

  const resultat = (r: QdnRonde, titre: string, grand = false) => {
    const parCible = new Map<string, string[]>()
    for (const [voteur, cible] of Object.entries(r.v)) parCible.set(cible, [...(parCible.get(cible) ?? []), voteur])
    return (
      <div className={`groupe p-3.5 shadow-carte ${grand ? '' : 'mt-4'}`}>
        <p className="text-note font-semibold uppercase tracking-[0.04em] text-brume">{titre}</p>
        {!grand && <p className="mt-0.5 font-rond text-appel">{titreQuestion(r.q)}</p>}
        <div className={`mt-3 grid gap-2 ${grand ? 'grid-cols-3' : 'grid-cols-4'}`}>
          {[...parCible.entries()]
            .sort((a, b) => b[1].length - a[1].length)
            .map(([cible, voteurs], k) => (
              <div key={cible} className="flex flex-col items-center" style={grand ? { animation: `pop 0.45s var(--ressort) ${0.12 + k * 0.14}s both` } : undefined}>
                <Carte m={members.find((m) => m.id === cible)} me={me} small={!grand} on={grand && k === 0 && voteurs.length > 1} />
                <span className="mt-1.5 flex -space-x-2">
                  {voteurs.map((v) => {
                    const m = members.find((x) => x.id === v)
                    return m ? <span key={v} className="flex rounded-full ring-2 ring-carte"><Avatar m={m} size={grand ? 26 : 22} /></span> : null
                  })}
                </span>
                {grand && <span className="mt-0.5 text-mini font-semibold text-brume">{voteurs.length} vote{voteurs.length > 1 ? 's' : ''}</span>}
              </div>
            ))}
        </div>
        <p className={`mt-3 text-center text-sous font-semibold ${r.accord ? 'text-teinte-fonce' : 'text-brume'}`}>{r.accord ? 'Tous d’accord ! +1 étoile pour la maison' : 'Les avis sont partagés'}</p>
      </div>
    )
  }

  // ── les cartes se dévoilent : le résultat seul, puis « Question suivante »
  if (vues < s.rondes.length) {
    const k = vues
    const r = s.rondes[k]
    const derniere = k === s.rondes.length - 1
    return (
      <div key={`resultat-${k}`} className="anim-entre">
        <div className="rounded-[26px] px-4 py-3.5 text-center shadow-carte" style={{ background: 'linear-gradient(160deg, #F3EEFF, #FFF1EC)' }}>
          <p className="text-note font-semibold uppercase tracking-[0.04em] text-teinte">Question {k + 1} sur {s.q.length} · les cartes se dévoilent</p>
          <p className="mt-1 font-rond text-titre2">{titreQuestion(r.q)}</p>
        </div>
        <div className="mt-4">{resultat(r, r.accord ? 'Tout le monde a choisi la même carte' : 'Les choix de chacun', true)}</div>
        <Btn className="mt-4" onClick={() => voir(k + 1)}>
          {!derniere ? 'Voir la suite' : p.status === 'fini' ? 'Voir le podium' : 'Question suivante'}
        </Btn>
      </div>
    )
  }

  if (p.status === 'fini') {
    // le podium (Elisa, 29 nov. : « faire comme un podium, désigné 11 fois ») : les trois plus désignés
    const total = new Map<string, number>()
    for (const r of s.rondes) for (const c of Object.values(r.v)) total.set(c, (total.get(c) ?? 0) + 1)
    const classement = [...total.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
    const marches = [
      { rang: 2, h: 92, x: classement[1] },
      { rang: 1, h: 128, x: classement[0] },
      { rang: 3, h: 68, x: classement[2] },
    ]
    return (
      <div>
        {classement.length > 0 && (
          <div className="pt-2">
            <Confettis />
            <div className="flex items-end justify-center gap-2">
              {marches.map(({ rang, h, x }, k) =>
                x ? (
                  <div key={rang} className="flex w-[31%] max-w-[118px] flex-col items-center">
                    <div className="relative w-full px-1.5" style={{ animation: `pop 0.5s var(--ressort) ${0.35 + (3 - rang) * 0.25}s both` }}>
                      {rang === 1 && <Art name="picto-couronne" size={40} className="absolute -top-7 left-1/2 z-10 -translate-x-1/2 rotate-[-8deg]" />}
                      <Carte m={members.find((m) => m.id === x[0])} me={me} small={rang !== 1} on={rang === 1} />
                    </div>
                    <p className="mt-1.5 text-center text-mini font-semibold text-brume" style={{ animation: `fondu 0.4s ease ${0.6 + (3 - rang) * 0.25}s both` }}>
                      désigné {x[1]} fois
                    </p>
                    <div
                      className="mt-1.5 flex w-full origin-bottom items-start justify-center rounded-t-[14px] pt-2 font-rond text-[26px] font-extrabold text-white"
                      style={{ height: h, background: rang === 1 ? 'linear-gradient(180deg, #FFC94D, #F5A524)' : rang === 2 ? 'linear-gradient(180deg, #C9C4DD, #9A96AE)' : 'linear-gradient(180deg, #F2B48C, #D98A5B)', animation: `podiumMonte 0.6s cubic-bezier(0.2, 1.2, 0.4, 1) ${0.1 + k * 0.12}s both` }}
                    >
                      {rang}
                    </div>
                  </div>
                ) : (
                  <div key={rang} className="w-[31%] max-w-[118px]" />
                ),
              )}
            </div>
            <p className="mt-3 text-center text-sous text-brume">
              {nom(members, classement[0][0], me)} {classement[0][0] === me ? 'as' : 'a'} été désigné {classement[0][1]} fois sur {s.rondes.length} questions
            </p>
          </div>
        )}
        {[...s.rondes].reverse().map((r, i) => (
          <div key={i}>{resultat(r, `Question ${s.rondes.length - i}`)}</div>
        ))}
      </div>
    )
  }

  return (
    <div key={`question-${s.i}`} className="anim-entre jeu-grandit">
      <div className="rounded-[26px] px-4 py-3.5 text-center shadow-carte" style={{ background: 'linear-gradient(160deg, #F3EEFF, #FFF1EC)' }}>
        <p className="text-note font-semibold uppercase tracking-[0.04em] text-teinte">
          Question {s.i + 1} sur {s.q.length}
          {typeof s.q[s.i] === 'string' && ' · écrite par la famille'}
        </p>
        <p className="mt-1 font-rond text-titre2">{titreQuestion(s.q[s.i])}</p>
      </div>
      {playing && !aVote && <p className="mt-3 text-center text-note text-brume">Touche ta carte : ton choix reste secret jusqu’au bout.</p>}
      {playing && aVote && <p className="mt-3 text-center text-note text-brume">C’est noté ! Les cartes se dévoilent quand tout le monde a choisi.</p>}
      <div className="qdn-zone mt-1">
      <div className="qdn-cartes" data-carre={n === 4 || undefined} style={{ '--cols': Math.min(n, 4), '--rows': Math.ceil(n / 4) } as React.CSSProperties}>
        {joueurs.map((m, i) => {
          const choisi = sec.vote === p.players[i]
          return (
            <Carte key={p.players[i]} m={m} me={me} small={n > 3} grand={n <= 2} on={choisi} dim={aVote && !choisi} disabled={!playing || aVote || busy} onClick={() => void vote(p.players[i])}>
              {aVote && choisi && <span className="mt-0.5 rounded-full bg-teinte px-2 py-0.5 text-mini font-bold text-white">Ton choix</span>}
            </Carte>
          )
        })}
      </div>
      </div>
    </div>
  )
}

// ───────── Dessine et devine ─────────

function DessineDevine({ p, sec, me, members = [], busy, act, dire }: Props) {
  const { starLog } = useHome().state
  const { api } = useHome()
  const s = p.state as DessinState
  const [d, setD] = useState<Dessin>([])
  const [essai, setEssai] = useState('')
  const dessinateur = p.players[s.i % 2]
  const playing = p.players.includes(me)
  const moiDessine = dessinateur === me
  const monTour = p.status === 'en_cours' && p.turn === me
  const autre = p.players.find((x) => x !== me)
  const jeDessine = p.status === 'en_cours' && s.phase === 'dessin' && moiDessine && monTour
  // En direct (Elisa, 29 nov. : « il peut faire les propositions en même temps que je fais le dessin ») : ma feuille
  // part trait par trait, l'autre la voit se faire et propose pendant ce temps. null : on ne sait pas encore si la
  // base le permet ; false : elle ne le permet pas encore (on revient à « Envoyer le dessin », puis il devine).
  const [direct, setDirect] = useState<boolean | null>(null)
  const touche = useRef(false)
  const minuteur = useRef(0)
  // un envoi à la fois : sur un réseau lent, une ancienne feuille ne doit jamais arriver après la nouvelle (elle
  // effacerait les derniers traits chez l'autre) ; ce qu'on dessine pendant un envoi part juste après
  const envoi = useRef<{ enCours: boolean; suivant: Dessin | null }>({ enCours: false, suivant: null })
  // où en est la manche, pour ne pas confondre un refus « base sans direct » avec un trace arrivé trop tard
  const etatManche = useRef({ i: s.i, phase: s.phase, statut: p.status })
  etatManche.current = { i: s.i, phase: s.phase, statut: p.status }
  const envoyer = (feuille: Dessin, manche = s.i) => {
    if (envoi.current.enCours) {
      envoi.current.suivant = feuille
      return
    }
    envoi.current.enCours = true
    api.actPartie(p, { t: 'trace', d: feuille }).then(
      () => setDirect(true),
      (e: unknown) => {
        // une base sans le direct refuse le coup : on n'insiste pas. Mais un trace en vol après l'envoi du
        // dessin (phase changée, manche finie) est aussi refusé : il ne doit pas couper le direct pour la suite.
        const encore = etatManche.current.i === manche && etatManche.current.phase === 'dessin' && etatManche.current.statut === 'en_cours'
        if (encore && /COUP_INTERDIT/.test(e instanceof Error ? e.message : String(e))) {
          setDirect(false)
          envoi.current.suivant = null
        }
      },
    ).finally(() => {
      envoi.current.enCours = false
      const ensuite = envoi.current.suivant
      envoi.current.suivant = null
      if (ensuite && etatManche.current.i === manche && etatManche.current.phase === 'dessin') envoyer(ensuite, manche)
    })
  }
  useEffect(() => {
    if (!jeDessine || !touche.current || direct === false) return
    window.clearTimeout(minuteur.current)
    minuteur.current = window.setTimeout(() => envoyer(d), 250)
    return () => window.clearTimeout(minuteur.current)
  }, [d]) // eslint-disable-line react-hooks/exhaustive-deps
  // une nouvelle manche : feuille blanche. À la réouverture en pleine manche, on réhydrate les traits déjà
  // envoyés (s.dessin), sinon le premier nouveau trait écraserait le dessin chez l'autre.
  const mancheVue = useRef<number | null>(null)
  const repriseFaite = useRef(false)
  useEffect(() => {
    if (mancheVue.current === s.i) return
    const reprise = mancheVue.current === null
    mancheVue.current = s.i
    repriseFaite.current = !reprise
    touche.current = false
    if (reprise && Array.isArray(s.dessin) && s.dessin.length) {
      repriseFaite.current = true
      setD(s.dessin)
    } else setD([])
  }, [s.i, s.dessin])
  useEffect(() => {
    // les traits arrivent après l'ouverture (rechargement) et je n'ai encore rien touché : je les reprends, une fois
    if (jeDessine && !repriseFaite.current && !touche.current && !d.length && Array.isArray(s.dessin) && s.dessin.length) {
      repriseFaite.current = true
      setD(s.dessin)
    }
  }, [jeDessine, s.dessin, d.length])
  // la manche se termine pendant que je dessine : l'autre a trouvé (ou a usé ses 3 essais)
  const rondesVues = useRef(s.rondes.length)
  useEffect(() => {
    if (s.rondes.length <= rondesVues.current) return
    rondesVues.current = s.rondes.length
    const r = s.rondes[s.rondes.length - 1]
    if (r.par !== me) return
    if (r.trouve) feter(`${nom(members, autre, me)} a trouvé !`, motDessine(r.mot), starLog.some((x) => x.reason === 'trouve' && x.member_id === autre && Date.now() - Date.parse(x.created_at) < 60000))
    else dire?.(`Pas trouvé… c’était « ${motDessine(r.mot)} »`)
  }, [s.rondes.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const dessiner = (v: Dessin) => {
    touche.current = true
    setD(v)
  }
  // Trouvé ! (Elisa, 29 nov. : « il n'y a pas de micro-interaction quand on a trouvé ») : l'étoile tourne et se pose,
  // le mot apparaît en grand, les confettis tombent, le téléphone le sent ; une mauvaise réponse secoue le champ
  const [fete, setFete] = useState<{ titre: string; mot: string; etoile: boolean } | null>(null)
  const feteFin = useRef(0)
  const feter = (titre: string, mot: string, etoile: boolean) => {
    window.clearTimeout(feteFin.current)
    setFete({ titre, mot, etoile })
    success()
    jouer('etoiles', 0.6)
    feteFin.current = window.setTimeout(() => setFete(null), 2600)
  }
  useEffect(() => () => window.clearTimeout(feteFin.current), [])
  const [secoue, setSecoue] = useState(0)

  const devine = async () => {
    if (!essai.trim()) return
    const gain = gainPrevu(starLog, me, 'trouve')
    const r = await act({ t: 'devine', mot: enMotFrancais(essai) })
    setEssai('')
    if (!r) return
    if (r.trouve) feter('Trouvé !', motDessine(String(r.mot)), gain > 0)
    else {
      setSecoue((n) => n + 1)
      if (r.mot) dire?.(`Raté… c’était « ${motDessine(String(r.mot))} »`)
      else dire?.(`Non… encore ${String(r.reste)} essai${Number(r.reste) > 1 ? 's' : ''}`)
    }
  }

  const formulaire = (
    <form
      key={secoue}
      className={`mt-3 flex gap-2 ${secoue ? 'secoue' : ''}`}
      onSubmit={(e) => {
        e.preventDefault()
        void devine()
      }}
    >
      <input value={essai} onChange={(e) => setEssai(e.target.value)} placeholder="C’est…" maxLength={40} enterKeyHint="send" className="h-12 min-w-0 flex-1 rounded-full bg-remplissage px-4 text-corps outline-hidden" aria-label="Ta réponse" />
      <button type="submit" onPointerDown={(e) => e.preventDefault()} disabled={!essai.trim() || busy} className="presse ios-primary h-12 shrink-0 rounded-full px-5 text-sous font-semibold text-white disabled:opacity-40">
        Proposer
      </button>
    </form>
  )
  const barres = (
    s.essais.length > 0 && (
      <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
        {s.essais.map((e, i) => (
          <span key={i} className="anim-pop rounded-full bg-remplissage px-3 py-1 text-note text-brume line-through">
            {motDessine(e)}
          </span>
        ))}
      </div>
    )
  )

  return (
    <div className="relative">
      {fete && (
        <div className="pointer-events-none absolute inset-x-0 top-14 z-30 flex justify-center" role="status" aria-live="polite">
          <Confettis />
          <div className="trouve-pop flex flex-col items-center rounded-[28px] bg-white px-8 pb-5 pt-4 text-center shadow-[0_24px_60px_-18px_rgba(102,70,204,0.55)]">
            <img src="./art/picto-etoile.webp" alt="" className="trouve-etoile h-[68px] w-[68px] object-contain" />
            <p className="mt-1 font-rond text-titre1 text-teinte-fonce">{fete.titre}</p>
            <p className="mt-0.5 text-corps text-encre">
              C’était « <span className="font-bold" translate="no">{fete.mot}</span> »
            </p>
            {fete.etoile && <p className="mt-2 rounded-full bg-[#FFF4D6] px-3 py-1 text-note font-bold text-[#9A6B00]">+1 étoile pour la maison</p>}
          </div>
        </div>
      )}
      {p.status === 'en_cours' && !jeDessine && (
        <p className="mb-3 text-center text-note text-brume">
          Manche {s.i + 1} sur {s.n} · {s.trouves} trouvé{s.trouves > 1 ? 's' : ''}
        </p>
      )}
      {p.status === 'en_cours' && s.phase === 'dessin' && moiDessine && monTour && (
        <div>
          <div className="mb-3 flex min-h-[48px] items-center gap-3 px-1">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-note text-brume">Manche {s.i + 1} sur {s.n} · sans lettres</span>
              <span className="block truncate font-rond text-titre2 font-extrabold leading-tight" translate="no">{sec.mot ? motDessine(sec.mot) : '…'}</span>
            </span>
            {/* dès le premier trait, on ne change plus de mot : le bouton s'en va, sans phrase pour l'expliquer (elle poussait la
                feuille vers le bas sous le doigt) */}
            {!s.essais.length && !d.length && (
              <button
                disabled={busy}
                onClick={() => {
                  tap()
                  touche.current = false
                  repriseFaite.current = true
                  setD([])
                  void act({ t: 'autre' })
                }}
                className="presse h-10 shrink-0 rounded-full bg-white px-3.5 text-note font-bold text-encre shadow-carte disabled:opacity-45"
              >
                Autre mot
              </button>
            )}
          </div>
          <Ardoise value={d} onChange={dessiner} />
          {direct === false ? (
            <p className="mt-2 text-center text-note text-brume">Ensuite, {nom(members, autre, me)} voit ton dessin et a 3 essais pour trouver le mot.</p>
          ) : s.essais.length ? (
            // ses propositions arrivent pendant que je dessine
            <div className="mt-2.5 flex items-center gap-2">
              {(() => {
                const g = members.find((x) => x.id === autre)
                return g ? <Avatar m={g} size={34} /> : null
              })()}
              <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {s.essais.map((e, i) => (
                  <span key={i} className="anim-pop rounded-[16px] rounded-bl-md bg-white px-3 py-1.5 text-sous font-semibold text-encre shadow-carte">
                    <span className="line-through decoration-[#FF8A7A] decoration-2" translate="no">{motDessine(e)}</span> <span className="text-[#E0604F]">✗</span>
                  </span>
                ))}
              </div>
              <span className="shrink-0 text-note text-brume">{3 - s.essais.length} essai{3 - s.essais.length > 1 ? 's' : ''}</span>
            </div>
          ) : null}
          <Btn
            className="mt-3"
            disabled={!d.length || busy}
            onClick={async () => {
              if (await act({ t: 'dessin', d })) {
                setD([])
                success()
              }
            }}
          >
            Envoyer le dessin
          </Btn>
        </div>
      )}
      {/* l'autre dessine : sa feuille se fait sous mes yeux, et je propose pendant ce temps */}
      {p.status === 'en_cours' && s.phase === 'dessin' && !moiDessine &&
        (Array.isArray(s.dessin) && s.dessin.length ? (
          <div>
            <div className="relative">
              <DessinVue d={s.dessin} className="shadow-carte" />
              <span className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-mini font-bold text-[#E5484D] shadow-carte">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#E5484D]" aria-hidden="true" /> En direct
              </span>
            </div>
            {barres}
            {playing && formulaire}
            <p className="mt-1.5 text-center text-note text-brume">{3 - s.essais.length} essai{3 - s.essais.length > 1 ? 's' : ''} pour trouver</p>
          </div>
        ) : (
          <p className="py-8 text-center text-sous text-brume">{playing ? 'Tu pourras répondre dès le premier trait.' : 'La feuille est encore blanche.'}</p>
        ))}
      {p.status === 'en_cours' && s.phase === 'devine' && (
        <div>
          <DessinVue d={s.dessin} className="shadow-carte" />
          {barres}
          {monTour ? (
            formulaire
          ) : (
            // celui qui devine, en direct : son personnage, ses propositions, et « … » pendant qu'il cherche
            <div className="mt-4">
              <div className="flex items-end gap-2.5">
                {(() => {
                  const g = members.find((x) => x.id === p.turn)
                  return g ? <Avatar m={g} size={44} /> : null
                })()}
                <div className="flex min-w-0 flex-1 flex-wrap items-end gap-1.5">
                  {s.essais.map((e, i) => (
                    <span key={i} className="anim-pop rounded-[18px] rounded-bl-md bg-white px-3.5 py-2 text-sous font-semibold text-encre shadow-carte">
                      <span className="line-through decoration-[#FF8A7A] decoration-2" translate="no">{motDessine(e)}</span> <span className="text-[#E0604F]">✗</span>
                    </span>
                  ))}
                  <span className="flex h-9 items-center gap-1 rounded-[18px] rounded-bl-md bg-white px-3.5 shadow-carte" aria-label={`${nom(members, p.turn, me)} cherche`}>
                    {[0, 1, 2].map((k) => (
                      <span key={k} className="h-2 w-2 rounded-full bg-brume" style={{ animation: `points 1.2s ${k * 0.18}s ease-in-out infinite` }} />
                    ))}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-center text-note text-brume">
                {3 - s.essais.length} essai{3 - s.essais.length > 1 ? 's' : ''} restant{3 - s.essais.length > 1 ? 's' : ''}
              </p>
            </div>
          )}
          {monTour && <p className="mt-1.5 text-center text-note text-brume">{3 - s.essais.length} essai{3 - s.essais.length > 1 ? 's' : ''} pour trouver</p>}
        </div>
      )}
      {s.rondes.length > 0 && (
        <>
          <p className="entete mt-6">Les dessins</p>
          <div className="grid grid-cols-2 gap-2.5">
            {[...s.rondes].reverse().map((r, i) => (
              <div key={i} className="groupe p-2 shadow-carte">
                <DessinVue d={r.dessin} />
                <p className="mt-1.5 truncate text-sous font-semibold" translate="no">{motDessine(r.mot)}</p>
                <p className={`text-mini ${r.trouve ? 'text-teinte' : 'text-brume'}`}>
                  par {nom(members, r.par, me)} · {r.trouve ? 'trouvé' : 'pas trouvé'}
                </p>
                {r.essais?.length > 0 && <p className="mt-0.5 truncate text-mini text-brume">Propositions : {r.essais.map(motDessine).join(', ')}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ───────── Devine l'année ─────────

function DevineAnnee({ p, sec, me, members = [], busy, act }: Props) {
  const s = p.state as AnneeState
  const hote = p.players[0] === me
  const an = new Date().getFullYear()
  const [rep, setRep] = useState<number[]>(() => s.photos.map(() => 2000))
  const photo = (i: number) => p.photos?.[i] ?? null

  if (p.status === 'fini' && s.annees) {
    const classement = Object.entries(s.totaux ?? {}).sort((a, b) => a[1] - b[1])
    return (
      <div>
        {classement.length > 0 && (
          <div className="groupe p-3.5 shadow-carte">
            <p className="text-note font-semibold uppercase tracking-[0.04em] text-brume">Le classement (écart total)</p>
            {classement.map(([id, tot], k) => {
              const m = members.find((x) => x.id === id)
              return (
                <div key={id} className="mt-2 flex items-center gap-2.5">
                  <span className="w-5 text-center font-rond text-appel text-brume">{k + 1}</span>
                  {m && <Avatar m={m} size={32} />}
                  <span className="min-w-0 flex-1 truncate text-sous font-semibold">{nom(members, id, me)}</span>
                  <span className="text-sous text-brume">{tot === 0 ? 'pile !' : `${tot} an${tot > 1 ? 's' : ''}`}</span>
                </div>
              )
            })}
          </div>
        )}
        {s.photos.map((_, i) => (
          <div key={i} className="groupe mt-3 overflow-hidden shadow-carte">
            {photo(i) && <img src={photo(i)!} alt="" className="max-h-[300px] w-full object-cover" />}
            <div className="p-3">
              <p className="font-rond text-titre3">C’était en {s.annees![i]}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {Object.entries(s.reponses ?? {}).map(([id, r]) => (
                  <span key={id} className="rounded-full bg-remplissage px-2.5 py-1 text-note">
                    {nom(members, id, me)} : {r[i]}
                    {r[i] === s.annees![i] ? ' · pile !' : ` · à ${Math.abs(r[i] - s.annees![i])} an${Math.abs(r[i] - s.annees![i]) > 1 ? 's' : ''}`}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }
  if (hote) {
    return (
      <div>
        <p className="text-center text-sous text-brume">
          {s.fait.length} réponse{s.fait.length > 1 ? 's' : ''} sur {p.players.length - 1}. Les années restent secrètes jusqu’à la fin.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {s.photos.map((_, i) => (
            <div key={i} className="groupe overflow-hidden shadow-carte">
              {photo(i) && <img src={photo(i)!} alt="" className="aspect-square w-full object-cover" />}
              <p className="p-2 text-center font-rond text-appel">{sec.annees?.[i] ?? '…'}</p>
            </div>
          ))}
        </div>
        {p.status === 'en_cours' && s.fait.length > 0 && s.fait.length < p.players.length - 1 && (
          <Btn kind="teinte" className="mt-4" disabled={busy} onClick={() => void act({ t: 'reveler' })}>
            Dévoiler sans attendre les autres
          </Btn>
        )}
      </div>
    )
  }
  const fait = s.fait.includes(me)
  return (
    <div>
      <p className="text-center text-sous text-brume">{fait ? 'Tes réponses sont envoyées. On découvre les années quand tout le monde a répondu.' : `${nom(members, p.players[0], me)} a partagé ${s.photos.length > 1 ? 'ces photos' : 'cette photo'}. En quelle année ?`}</p>
      {s.photos.map((_, i) => (
        <div key={i} className="groupe mt-3 overflow-hidden shadow-carte">
          {photo(i) && <img src={photo(i)!} alt="" className="annee-photo max-h-[320px] w-full object-cover" />}
          <div className="p-3">
            {fait ? (
              <p className="text-center font-rond text-titre3">Ta réponse : {sec.mes?.[i] ?? '…'}</p>
            ) : (
              <AnneePicker value={rep[i]} max={an} onChange={(y) => setRep((r) => r.map((x, k) => (k === i ? y : x)))} />
            )}
          </div>
        </div>
      ))}
      {!fait && p.status === 'en_cours' && (
        <Btn className="mt-4" disabled={busy} onClick={() => void act({ t: 'reponses', r: rep }).then((r) => r && success())}>
          Envoyer {s.photos.length > 1 ? 'mes réponses' : 'ma réponse'}
        </Btn>
      )}
    </div>
  )
}

// ───────── Le téléphone dessiné ─────────

function Telephone({ p, sec, me, members = [], busy, act }: Props) {
  const s = p.state as TelState
  const n = p.players.length
  const etape = sec.etapes?.[0]
  const [txt, setTxt] = useState('')
  const [d, setD] = useState<Dessin>([])
  const envoyer = async (v: string | Dessin) => {
    if (!etape) return
    if (await act({ t: 'etape', k: etape.k, v })) {
      setTxt('')
      setD([])
      success()
    }
  }

  if (p.status === 'fini' && s.album) {
    return (
      <div className="flex flex-col gap-4">
        {s.album.map((carnet, k) => (
          <div key={k} className="groupe p-3 shadow-carte">
            <p className="text-note font-semibold uppercase tracking-[0.04em] text-brume">{p.players[k] === me ? 'Ton carnet' : `Le carnet ${elideDe(nom(members, p.players[k], me))}`}</p>
            {carnet.map((e, j) => {
              const m = members.find((x) => x.id === e.par)
              return (
                <div key={j} className="mt-2.5 flex gap-2">
                  {m && <Avatar m={m} size={28} />}
                  {typeof e.v === 'string' ? (
                    <p className={`min-w-0 flex-1 rounded-[16px] px-3 py-2 text-corps ${j === 0 ? 'bg-teinte-doux font-semibold' : 'bg-remplissage'}`}>{e.v}</p>
                  ) : (
                    <div className="min-w-0 flex-1">
                      <DessinVue d={e.v} className="ring-1 ring-black/5" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap justify-center gap-3">
        {s.avance.map((j, k) => {
          const m = members.find((x) => x.id === p.players[k])
          return (
            <div key={k} className="flex flex-col items-center gap-1">
              {m && <Avatar m={m} size={30} />}
              <span className="flex gap-0.5">
                {Array.from({ length: n }, (_, x) => (
                  <span key={x} className="block h-1.5 w-1.5 rounded-full" style={{ background: x < j ? VIOLET : '#DDD8EA' }} />
                ))}
              </span>
            </div>
          )
        })}
      </div>
      {etape ? (
        <div className="mt-5">
          {etape.j === 0 && (
            <>
              <p className="text-center text-sous font-semibold">Commence ton carnet : une phrase à faire dessiner</p>
              <div className="mt-2 flex gap-2">
                <input enterKeyHint="done" value={txt} onChange={(e) => setTxt(e.target.value)} maxLength={90} placeholder="Un chat qui fait du ski…" className="h-12 min-w-0 flex-1 rounded-full bg-remplissage px-4 text-corps outline-hidden" aria-label="Ta phrase" />
                <button
                  aria-label="Une idée"
                  onClick={() => {
                    tap()
                    setTxt(PHRASES_DEMO[Math.floor(Math.random() * PHRASES_DEMO.length)])
                  }}
                  className="presse flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF6DA] text-[#A0670A]"
                >
                  <Lightbulb size={20} />
                </button>
              </div>
            </>
          )}
          {etape.j % 2 === 1 && (
            <>
              <p className="text-center text-note text-brume">Dessine cette phrase :</p>
              <p className="mb-3 mt-0.5 text-center font-rond text-titre3">« {String(etape.avant ?? '')} »</p>
              <Ardoise value={d} onChange={setD} />
            </>
          )}
          {etape.j > 0 && etape.j % 2 === 0 && (
            <>
              <p className="mb-2 text-center text-sous font-semibold">Qu’est-ce que ce dessin représente ?</p>
              <DessinVue d={etape.avant as Dessin} className="shadow-carte" />
              <input enterKeyHint="done" value={txt} onChange={(e) => setTxt(e.target.value)} maxLength={90} placeholder="Je dirais…" className="mt-3 h-12 w-full rounded-full bg-remplissage px-4 text-corps outline-hidden" aria-label="Ta devinette" />
            </>
          )}
          <Btn className="mt-3" disabled={busy || (etape.j % 2 === 1 ? !d.length : txt.trim().length < 2)} onClick={() => void envoyer(etape.j % 2 === 1 ? d : txt)}>
            {etape.j % 2 === 1 ? 'Envoyer le dessin' : 'Envoyer'}
          </Btn>
          {(sec.etapes?.length ?? 0) > 1 && <p className="mt-2 text-center text-note text-brume">Encore {(sec.etapes?.length ?? 1) - 1} carnet{(sec.etapes?.length ?? 1) > 2 ? 's' : ''} après celui-ci.</p>}
        </div>
      ) : (
        p.status === 'en_cours' && <p className="mt-6 text-center text-sous text-brume">Les carnets passent de main en main… L’album s’ouvre quand chacun a joué dans tous les carnets.</p>
      )}
    </div>
  )
}

// ───────── Moitié-moitié ─────────
// (Elisa, 19 déc., d'après halfandhalf.art) Trois sujets. Pour chacun, l'un dessine la moitié gauche, l'autre la
// droite, chacun sur son téléphone, sans voir celle de l'autre, en 25 secondes. Dès que les deux moitiés d'un dessin
// sont faites, elles glissent l'une vers l'autre et se recollent.
// (24 déc.) Le dessin recollé apparaît à la place de la feuille, pas plus bas dans la page où personne ne le voyait ; on
// passe au suivant quand on a bien ri.

function Moitie({ p, sec, me, members = [], act, dire, surReunies }: Props) {
  const s = p.state as MoitieState
  const side = p.players.indexOf(me)
  const autre = nom(members, p.players.find((x) => x !== me), me)
  const n = s.sujets.length
  const k = side >= 0 ? s.faits[side] : n
  const aDessiner = p.status === 'en_cours' && side >= 0 && k < n
  const cote = aDessiner ? coteMoitie(k, side) : 0
  const [d, setD] = useState<Dessin>([])
  const dRef = useRef(d)
  dRef.current = d
  const [phase, setPhase] = useState<'pret' | 'dessin' | 'envoi'>('pret')
  const [debut, setDebut] = useState<number | null>(null)
  const [maintenant, setMaintenant] = useState(() => Date.now())
  // un nouveau sujet : la feuille repart blanche, le chrono attend « C'est parti »
  useEffect(() => {
    setD([])
    setPhase('pret')
    setDebut(null)
  }, [k])
  const reste = debut === null ? MOITIE_SECONDES : Math.max(0, MOITIE_SECONDES - (maintenant - debut) / 1000)
  useEffect(() => {
    if (debut === null) return
    const t = window.setInterval(() => setMaintenant(Date.now()), 100)
    return () => window.clearInterval(t)
  }, [debut])
  const envoyer = async () => {
    if (!dRef.current.length) return
    setHauteur(feuille.current?.offsetHeight ?? 0)
    setPhase('envoi')
    const r = await act({ t: 'moitie', k, d: dRef.current })
    // refusé (pas de réseau…) : on garde le dessin, on peut renvoyer, sans chrono
    if (!r) {
      setDebut(null)
      setPhase('dessin')
    }
  }
  const bloc = useRef<HTMLDivElement>(null)
  // la place de la feuille et des crayons, gardée pour le dessin recollé : le bouton du bas ne bouge pas
  const feuille = useRef<HTMLDivElement>(null)
  const [hauteur, setHauteur] = useState(0)
  const commencer = (parLaFeuille = false) => {
    if (!parLaFeuille) tap()
    setDebut(Date.now())
    setMaintenant(Date.now())
    setPhase('dessin')
    // sur un petit écran, la feuille, le chrono et « J'ai fini » remontent ensemble dans l'écran (pas si l'on dessine déjà)
    const el = bloc.current
    if (!parLaFeuille && el && el.getBoundingClientRect().bottom > window.innerHeight) el.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }
  // les trois dernières secondes : un petit toc à chacune ; à zéro, la moitié part toute seule
  const seconde = Math.ceil(reste)
  const derniere = useRef(seconde)
  useEffect(() => {
    if (phase !== 'dessin' || debut === null) return
    if (seconde !== derniere.current && seconde <= 3 && seconde > 0) tap()
    derniere.current = seconde
    if (reste > 0) return
    if (dRef.current.length) void envoyer()
    else {
      dire?.(`Encore ${MOITIE_SECONDES} secondes : un trait au moins !`)
      setDebut(Date.now())
      setMaintenant(Date.now())
    }
  }, [seconde, reste, phase, debut]) // eslint-disable-line react-hooks/exhaustive-deps

  // un dessin vient d'être recollé : ses moitiés glissent l'une vers l'autre
  const vus = useRef(s.reveles.length)
  const [recolle, setRecolle] = useState<number | null>(null)
  // celui qu'on regarde, à la place de la feuille (jamais pendant qu'on dessine : il attend alors dans la liste)
  const [montre, setMontre] = useState<number | null>(null)
  useEffect(() => surReunies?.(montre !== null), [montre, surReunies])
  const depuis = useRef(0)
  useEffect(() => {
    if (s.reveles.length <= vus.current) return
    vus.current = s.reveles.length
    setRecolle(s.reveles.length - 1)
    if (phase !== 'dessin') {
      setMontre(s.reveles.length - 1)
      depuis.current = Date.now()
    }
    success()
    jouer('etoiles', 0.5)
  }, [s.reveles.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const quiDessine = (i: number, c: 0 | 1) => nom(members, p.players[c === 0 ? i % 2 : 1 - (i % 2)], me)
  const miennes = new Map((sec.moities ?? []).map((m) => [m.k, m.d]))
  const cartes = s.sujets.map((sujet, i) => {
    const r = s.reveles[i]
    const mienne = miennes.get(i)
    if ((!r && !mienne) || montre === i) return null
    const c = coteMoitie(i, Math.max(0, side))
    return (
      <div key={i} className="groupe p-3 shadow-carte">
        <p className="text-note font-semibold text-brume">
          Dessin {i + 1} · <span className="text-encre">{sujet}</span>
        </p>
        <MoitiesVue g={r ? r.g : c === 0 ? (mienne ?? null) : null} d={r ? r.d : c === 1 ? (mienne ?? null) : null} entree={recolle === i} className="mt-2 ring-1 ring-black/5" />
        {r ? (
          <p className="mt-1.5 flex justify-between gap-2 px-1 text-note text-brume">
            <span className="truncate">← {quiDessine(i, 0)}</span>
            <span className="truncate">{quiDessine(i, 1)} →</span>
          </p>
        ) : (
          <p className="mt-1.5 px-1 text-center text-note text-brume">{autre} n’a pas encore dessiné sa moitié</p>
        )}
      </div>
    )
  })

  return (
    <div className="flex flex-col gap-4">
      {montre !== null && s.reveles[montre] && (
        <div role="status">
          <p className="text-center text-note font-semibold text-brume">Dessin {montre + 1} sur {n} · recollé !</p>
          <p className="mt-0.5 text-center font-rond text-titre2 leading-tight">{s.sujets[montre].charAt(0).toUpperCase() + s.sujets[montre].slice(1)}</p>
          <div className="mt-3 flex flex-col justify-center" style={aDessiner && hauteur ? { minHeight: hauteur + 50 } : undefined}>
            <MoitiesVue key={montre} g={s.reveles[montre].g} d={s.reveles[montre].d} entree className="shadow-carte ring-1 ring-black/5" />
            <p className="mt-2 flex justify-between gap-2 px-1 text-note text-brume">
              <span className="truncate">← {quiDessine(montre, 0)}</span>
              <span className="truncate">{quiDessine(montre, 1)} →</span>
            </p>
          </div>
          {/* au même endroit que « J'ai fini » : un double toucher ne doit pas faire sauter le dessin */}
          {aDessiner && <Btn className="mt-3" onClick={() => Date.now() - depuis.current > 700 && (tap(), setMontre(null))}>Dessin suivant</Btn>}
        </div>
      )}
      {aDessiner && montre === null && (
        <div ref={bloc} className="scroll-mb-4">
          <p className="text-center text-note font-semibold text-brume">Dessin {k + 1} sur {n}</p>
          <p className="mt-0.5 text-center font-rond text-titre2 leading-tight">Dessine {s.sujets[k]}</p>
          <p className="mx-auto mt-1.5 flex max-w-[330px] items-center justify-center gap-2 text-center text-note text-brume">
            {/* la feuille en deux, sa moitié en couleur */}
            <span aria-hidden="true" className="flex h-5 w-7 shrink-0 overflow-hidden rounded-[5px] ring-1 ring-[#7A5AE0]/40">
              <i className={`block w-1/2 ${cote === 0 ? 'bg-teinte' : 'bg-[#EFEBF8]'}`} />
              <i className={`block w-1/2 ${cote === 1 ? 'bg-teinte' : 'bg-[#EFEBF8]'}`} />
            </span>
            <span>
              <b className="text-encre">Toi, la {cote === 0 ? 'gauche' : 'droite'}.</b> {autre}, la {cote === 0 ? 'droite' : 'gauche'}.
            </span>
          </p>
          <div ref={feuille} className="mt-3">
            {/* on peut aussi commencer en posant le doigt sur la feuille : le chrono part avec le premier trait */}
            <Ardoise value={d} onChange={setD} moitie={cote} bloque={phase === 'envoi'} onPremierTrait={phase === 'pret' ? () => commencer(true) : undefined} />
          </div>
          {/* le chrono : toujours à sa place (rien ne saute quand il démarre) */}
          <div className="mt-2.5 flex items-center gap-2.5" aria-hidden={debut === null}>
            <div className="moitie-temps flex-1" data-fin={reste <= 5}>
              <i style={{ transform: `scaleX(${reste / MOITIE_SECONDES})` }} />
            </div>
            <span className={`w-9 text-right text-sous font-bold tabular-nums ${reste <= 5 && debut !== null ? 'text-rouge' : 'text-encre'}`} role="timer" aria-live="off">{seconde} s</span>
          </div>
          {phase === 'pret' ? (
            <Btn className="mt-3" onClick={() => commencer()}>C’est parti !</Btn>
          ) : (
            <Btn className="mt-3" disabled={phase === 'envoi' || !d.length} onClick={() => (tap(), void envoyer())}>
              {phase === 'envoi' ? 'Envoi…' : 'J’ai fini'}
            </Btn>
          )}
        </div>
      )}
      {!aDessiner && p.status === 'en_cours' && side >= 0 && (
        <p className="text-center text-sous text-brume">Tes {n} moitiés sont envoyées ! {autre} dessine les siennes : chaque dessin se recolle dès que vos deux moitiés sont prêtes.</p>
      )}
      {cartes}
    </div>
  )
}
