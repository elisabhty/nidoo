import { PagePartie } from './sortieJeu'
import { MochiVide } from './mochiVide'
import { JeuDirectPage, jeuxDirect } from './jeuxDirect'
import { elideDe, elideQue, placePrenom } from '../lib/elision'
import { BoiteFortuneCookies, CarteBiscuits } from './BoiteFortuneCookies'
import { AMBIANCES, GamePresentation, GameStatus, GameTile, placeNette, soleilDe, type Joueurs } from './gamePresentation'
import { SeriePetite } from './serie'
import { ListeEnPages } from './listNavigation'
import { ChevronDown, Crown, Heart, Star, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { select, success, tap } from '../lib/haptic'
import { COLS, dropCell, GAMES, ROWS, type GameKind, type GridState } from '../lib/jeux'
import { jouer } from '../lib/sons'
import { useHome } from '../lib/store'
import type { FamilyState, Game, Member, Partie } from '../lib/types'
import { PortePage, PorteTuile } from './porte'
import { inviterDansSalle, RelancerJoueur, useSalle } from './salle'
import { ReactionsJeu } from './reactionsJeu'
import { aMoi, PANDA, PARTIES, partieVisible, type PartieKind, type TourState } from '../lib/parties'
import { MotCarte, MotPage } from './motmystere'
import { NewPartie, PartieView, statutPartie } from './parties'
import { ago, errorText } from '../lib/util'
import { finDite } from '../lib/finDite'
import { partieCommencee } from '../lib/partiesUniques'
import { Avatar, Btn, confirmer, Confettis, Page, Segments, Sheet } from './ui'
import { RegleDuJeu } from './regleDuJeu'
import { AvecQui } from './avecQui'
import { boutonJeu, ligneDuPlateau } from '../lib/tourDeJeu'
import { CompteurEtoiles } from './stars'
import { compagnonJeu } from '../lib/compagnonJeu'
import { BatailleCompagnon, DuelCompagnon } from './jeuxCompagnon'
import { TeteCompagnon } from './teteCompagnon'
import { enVue } from './demo'
import { Repli } from './gestes'
import { CarteFin, PLUS_D_ETOILES, type Fin } from './carteFin'
import { gainDeDuel, victoiresDAffilee, victoiresDuJour } from '../lib/gainDePartie'
import { noterJeu, onSort, pauseDuel } from '../lib/repriseJeu'

// Jouer ensemble : Puissance 4 et morpion, avec un proche de la famille (le memory photos est retiré : Elisa, 21 déc.).
// Chaque partie a sa salle (salle.tsx) : on y joue en direct, on voit qui est là, on prévient celui qui manque.

const P1 = '#FF8A7A' // corail : celui qui a invité
const P2 = '#FFC93C' // soleil : l'autre
const color = (side: number) => (side === 1 ? P1 : P2)

/** Les parties où c'est à moi de jouer. */
export const myTurns = (state: FamilyState): (Game | Partie)[] => [
  ...state.games.filter((g) => g.status === 'en_cours' && g.turn === state.me.id),
  ...state.parties.filter((p) => partieVisible(p) && aMoi(p, state.me.id)),
]

// PANDA : le compagnon de la famille, qui joue avec moi quand je suis seul (lib/compagnonJeu.ts)
const nameOf = (members: Member[], id: string | null, me: string) => (id === PANDA ? compagnonJeu().nom : id === me ? 'Toi' : (members.find((m) => m.id === id)?.display_name ?? 'Un proche'))

function statusLine(g: Game, members: Member[], me: string) {
  const other = g.p1 === me ? g.p2 : g.p1
  const st = g.state
  if (g.status === 'fini') {
    if (st.abandon) {
      const quitter = g.winner === g.p1 ? g.p2 : g.winner === g.p2 ? g.p1 : null
      return !quitter ? 'Partie arrêtée' : quitter === me ? 'Tu as abandonné' : `${nameOf(members, quitter, me)} a abandonné`
    }
    if (!g.winner) return 'Égalité !'
    return g.winner === me ? 'Tu as gagné !' : `${nameOf(members, g.winner, me)} a gagné`
  }
  if (![g.p1, g.p2].includes(me)) return `Au tour ${elideDe(nameOf(members, g.turn, me))}`
  if (g.turn === me) return 'À toi de jouer'
  return `Au tour ${elideDe(nameOf(members, other, me))}`
}

/** « Tu as gagné en 8 pièces », « Mochi a gagné en 3 pièces » (null : moi). */
const tourFinie = (gagnant: string | null, n: number) =>
  gagnant === null ? (n > 1 ? `Tu as gagné en ${n} pièces` : 'Tu as gagné dès la 1re pièce') : n > 1 ? `${gagnant} a gagné en ${n} pièces` : `${gagnant} a gagné dès la 1re pièce`

// ───────── La page des jeux ─────────

const DUELS = ['puissance4', 'morpion', 'bataille'] as const
type DuelSeul = (typeof DUELS)[number]

type Item = { t: 'g'; g: Game } | { t: 'p'; p: Partie }
// (« Devine l'année », le téléphone dessiné et « Qui de nous ? » ont été retirés : leurs anciennes parties ne s'affichent
// plus, PARTIES_RETIREES.)
const meta = (k: GameKind | PartieKind) => (k in GAMES ? GAMES[k as GameKind] : PARTIES[k as PartieKind])
// À combien on joue chaque jeu (Elisa, 12 déc. : « mettre quand on peut jouer solo, à 2, à 3 dans un badge »).
// Solo : avec le compagnon de la famille. La tour est un duel (Elisa, 29 nov.) : elle était rangée « En famille ».
// Puissance 4, morpion et bataille navale se jouent aussi contre lui (21 déc.).
const JOUEURS: Record<string, Joueurs> = {
  tour: { solo: true, min: 2, max: 2 }, porte: { solo: true, min: 2, max: 2 },
  puissance4: { solo: true, min: 2, max: 2 }, morpion: { solo: true, min: 2, max: 2 }, bataille: { solo: true, min: 2, max: 2 }, dessin: { min: 2, max: 2 },
  moitie: { min: 2, max: 2 },
  ...Object.fromEntries(jeuxDirect.map((j) => [j.id, { min: 2, tel: 'chacun', ...(j.id === 'connait' ? {} : { solo: true, essai: true }) } satisfies Joueurs])),
}
// sur la tuile, un nom qui tient en deux lignes
const NOM_COURT: Record<string, string> = {}
type Combien = 'tous' | 'solo' | 'deux' | 'plus'
const COMBIEN: { key: Combien; label: string }[] = [
  { key: 'tous', label: 'Tous' }, { key: 'solo', label: 'Solo' }, { key: 'deux', label: 'À 2' }, { key: 'plus', label: 'À 3 et +' },
]
const convient = (k: string, c: Combien) => {
  const j = JOUEURS[k]
  if (!j || c === 'tous') return true
  if (c === 'solo') return !!j.solo
  if (c === 'deux') return j.min <= 2 && (j.max ?? 99) >= 2
  return (j.max ?? 99) >= 3
}
// Les rubriques de la page : avec qui on joue (audit du 25 déc. : « Seul ou à deux » et « À deux » se ressemblaient trop).
// Filtrée « À 2 », la page n'a qu'une rubrique, avec tous les jeux qui se jouent à deux ; « Solo », ceux du compagnon,
// puis ceux qu'on essaie seul.
// Chifoumi, « Qui de nous ? », « Qui l'a écrit ? » et « Deux vérités, un mensonge » sont retirés (Elisa, 21 déc.)
const AVEC_LUI = ['tour', 'porte', 'puissance4', 'morpion', 'bataille']
const DEUX = ['dessin', 'moitie']
const SOIREE = jeuxDirect.map((j) => j.id)
export type Rubrique = { titre: string; aide: string; jeux: string[] }
export function rubriques(combien: Combien, compagnon: string): Rubrique[] {
  const tout: Rubrique[] = combien === 'deux'
    ? [{ titre: 'À deux', aide: 'Chacun sur son téléphone.', jeux: [...AVEC_LUI, ...DEUX, ...SOIREE] }]
    : combien === 'solo'
      ? [
          { titre: `Avec ${compagnon}`, aide: 'Tout de suite, sur ce téléphone.', jeux: AVEC_LUI },
          { titre: 'À essayer seul', aide: 'En attendant d’y jouer en famille.', jeux: SOIREE },
        ]
      : [
          { titre: `Avec ${compagnon} ou un proche`, aide: 'Pas besoin d’attendre quelqu’un.', jeux: AVEC_LUI },
          { titre: 'Avec un proche', aide: 'Chacun sur son téléphone.', jeux: DEUX },
          { titre: 'Soirée en direct', aide: 'Répondez tous, découvrez ensemble.', jeux: SOIREE },
        ]
  return tout.map((r) => ({ ...r, jeux: r.jeux.filter((k) => convient(k, combien)) })).filter((r) => r.jeux.length)
}
type FiltreParties = 'attente' | 'terminees'
const FILTRES_PARTIES: { id: FiltreParties; label: string; vide: string }[] = [
  { id: 'attente', label: 'En attente', vide: 'Aucune partie en attente.' },
  { id: 'terminees', label: 'Terminées', vide: 'Aucune partie terminée récemment.' },
]

/** Les parties où ce n'est pas à moi : repliées sous « À toi de jouer » (la revue design du 26 déc. : les tours étaient
 *  annoncés deux fois, dans la carte du haut puis dans un tableau à trois onglets). */
function AutresParties({ listes, ligne }: { listes: Record<FiltreParties, Item[]>; ligne: (partie: Item) => ReactNode }) {
  const [ouvert, setOuvert] = useState(false)
  const boite = useRef<HTMLDivElement>(null)
  const [filtre, setFiltre] = useState<FiltreParties>(() => listes.attente.length ? 'attente' : 'terminees')
  const choisi = useRef(false)
  useEffect(() => {
    if (choisi.current || listes[filtre].length) return
    const plein = (['attente', 'terminees'] as FiltreParties[]).find((f) => listes[f].length)
    if (plein) setFiltre(plein)
  }, [listes, filtre])
  const parties = listes[filtre]
  const a = listes.attente.length, t = listes.terminees.length
  if (!a && !t) return null
  const enTout = (n: number) => `${n} partie${n > 1 ? 's' : ''}`
  const resume = a && t ? `${a} en attente · ${t} terminée${t > 1 ? 's' : ''}` : a ? `${enTout(a)} en attente` : `${enTout(t)} terminée${t > 1 ? 's' : ''}`
  return (
    <>
      <button type="button" className="presse-ligne tour-plie" aria-expanded={ouvert} onClick={() => { select(); setOuvert((v) => !v); if (!ouvert) enVue(boite.current) }}>
        <span className="min-w-0 flex-1">{resume}</span>
        <ChevronDown size={18} strokeWidth={2.4} aria-hidden="true" className={`shrink-0 transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`} />
      </button>
      <Repli ferme={!ouvert}>
        <div ref={boite} className="scroll-mb-4">
          {a > 0 && t > 0 && (
            <div className="px-3 pb-2 pt-1">
              <Segments passage=".groupe" value={filtre} onChange={(f) => { choisi.current = true; setFiltre(f) }} options={FILTRES_PARTIES.map((f) => ({ key: f.id, label: f.label }))} />
            </div>
          )}
          <div className="border-t border-trait">
            {parties.length > 0
              ? <ListeEnPages items={parties} parPage={5} cle={filtre} nom={filtre === 'attente' ? 'Parties en attente' : 'Parties terminées'}>{(l) => l.map(ligne)}</ListeEnPages>
              : <MochiVide key={filtre} petit pose={filtre === 'attente' ? 'attend' : 'biscuit'} texte={FILTRES_PARTIES.find((f) => f.id === filtre)?.vide} />}
          </div>
        </div>
      </Repli>
    </>
  )
}

export function JeuxPage({ onClose, start, reprise = false }: { onClose: () => void; start?: string; /** le jeu se rouvre tout seul (lib/repriseJeu.ts) : le quitter ramène à la liste des jeux, comme avant */ reprise?: boolean }) {
  const { state, run, api, reload, toast } = useHome()
  const [lancePanda, setLancePanda] = useState(false)
  const [fermeture, setFermeture] = useState<string | null>(null)
  const { members, me } = state
  const [open, setOpen] = useState<string | null>(start ?? null)
  const [nouveau, setNouveau] = useState<{ k: GameKind; against?: string } | null>(null)
  const [nouvelle, setNouvelle] = useState<{ k: PartieKind; avec?: string[] } | null>(null)
  const [mot, setMot] = useState(start === 'mot')
  const [biscuits, setBiscuits] = useState(start === 'biscuits')
  // les jeux de soirée en direct : chacun sur son téléphone (Elisa, 10 déc. : « Temps réel »)
  const [direct, ouvrirDirect] = useState<typeof jeuxDirect[number] | undefined>(() => jeuxDirect.find(j => j.id === start))
  const [enDirect, setEnDirect] = useState<string[]>([])
  useEffect(() => {
    let fini = false
    const voir = () => api.soireesActives?.(state.me.family_id).then((l) => { if (!fini) setEnDirect(l.filter((x) => x.joueurs.some((j) => j !== state.me.id)).map((x) => x.jeu)) }).catch(() => undefined)
    void voir()
    const t = window.setInterval(voir, 30000)
    return () => { fini = true; window.clearInterval(t) }
  }, [api, state.me.family_id, state.me.id, direct])
  const [porte, setPorte] = useState(start === 'porte')
  // seul contre le compagnon de la famille : Puissance 4, morpion ou bataille navale, sur ce téléphone
  const [contreCompagnon, setContreCompagnon] = useState<DuelSeul | null>(() => DUELS.find((k) => start === `duel:${k}`) ?? null)
  const duelRepris = useRef(reprise)
  // Recalculé seulement quand on revient au catalogue ou que le joueur change.
  const pauses = useMemo(() => DUELS.filter(k => pauseDuel(state, k) != null),
    [state.family.id, me.id, contreCompagnon])
  const [combien, setCombien] = useState<Combien>('tous')
  const items: Item[] = [...state.games.map((g) => ({ t: 'g' as const, g })), ...state.parties.filter(partieVisible).map((p) => ({ t: 'p' as const, p }))].sort((a, b) =>
    (b.t === 'g' ? b.g.updated_at : b.p.updated_at).localeCompare(a.t === 'g' ? a.g.updated_at : a.p.updated_at),
  )
  const joue = (x: Item) => (x.t === 'g' ? [x.g.p1, x.g.p2].includes(me.id) : x.p.players.includes(me.id))
  const enCours = (x: Item) => (x.t === 'g' ? x.g.status : x.p.status) === 'en_cours'
  // (le compagnon joue sur ce téléphone, dès qu'on rouvre la partie : une tour quittée pendant son tour ne l'attend pas, elle
  // m'attend. Elle restait « Au tour de Mochi » pendant des jours ; Elisa, 27 déc.)
  const aMoiItem = (x: Item) => (x.t === 'g' ? x.g.turn === me.id : aMoi(x.p, me.id) || (x.p.turn === PANDA && x.p.players.includes(me.id)))
  const mine = items.filter(joue)
  const aJouer = mine.filter((x) => enCours(x) && aMoiItem(x))
  const attente = mine.filter((x) => enCours(x) && !aMoiItem(x))
  const famille = items.filter((x) => enCours(x) && !joue(x))
  const finies = mine.filter((x) => !enCours(x))
  // les parties en cours de chaque jeu, et celles où c'est mon tour, en pastille sur sa tuile
  const aMoiPar = new Set(aJouer.map((x) => (x.t === 'g' ? x.g.kind : x.p.kind)))
  const enCoursPar: Record<string, number> = {}
  for (const x of mine) if (enCours(x)) enCoursPar[x.t === 'g' ? x.g.kind : x.p.kind] = (enCoursPar[x.t === 'g' ? x.g.kind : x.p.kind] ?? 0) + 1
  // une tour avec Panda, d'un toucher, depuis sa bulle en haut de la page
  const jouerAvecPanda = async () => {
    if (lancePanda) return
    tap()
    setLancePanda(true)
    try {
      const id = partieCommencee(state.parties, 'tour', [me.id, PANDA])?.id ?? await api.startPartie(state.family.id, 'tour', [PANDA], {})
      await reload()
      success()
      setOpen(id)
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      setLancePanda(false)
    }
  }
  const game = open ? state.games.find((g) => g.id === open) : null
  // la même partie relancée des deux côtés en même temps : il n'en reste qu'une (lib/partiesUniques.ts), on passe sur celle-là
  const ouverte = useRef<Partie | null>(null)
  const partie = open
    ? state.parties.find((p) => p.id === open && partieVisible(p)) ?? (ouverte.current?.id === open ? partieCommencee(state.parties, ouverte.current.kind, ouverte.current.players) : null) ?? null
    : null
  useEffect(() => {
    ouverte.current = partie
    if (partie && open && partie.id !== open) setOpen(partie.id)
  }, [partie, open])
  const partieOuverteDepuisMaison = !reprise && open === start && !!(game || partie)
  // le jeu ouvert est noté : si l'iPhone vide la mémoire pendant qu'on est ailleurs, il se rouvre (Elisa, 27 déc.)
  const jeuOuvert = game?.id ?? partie?.id ?? direct?.id ?? (contreCompagnon ? `duel:${contreCompagnon}` : porte ? 'porte' : mot ? 'mot' : biscuits ? 'biscuits' : null)
  const maison = state.family.id
  useEffect(() => {
    noterJeu(jeuOuvert ? { maison, moi: me.id, jeu: jeuOuvert } : null)
    if (!jeuOuvert) return
    const partir = () => { if (document.visibilityState === 'hidden') onSort() }
    document.addEventListener('visibilitychange', partir)
    return () => document.removeEventListener('visibilitychange', partir)
  }, [jeuOuvert, maison, me.id])
  // on quitte les jeux
  useEffect(() => () => noterJeu(null), [])
  const quitterPartie = () => partieOuverteDepuisMaison ? onClose() : setOpen(null)

  const fermer = async (x: Item) => {
    if (fermeture || !joue(x) || !enCours(x)) return
    const partie = x.t === 'g' ? x.g : x.p
    const duel = x.t === 'g' || PARTIES[x.p.kind].max === 2
    const sansGagnant = x.t === 'p' && (x.p.kind === 'dessin' || x.p.kind === 'moitie')
    setFermeture(partie.id)
    try {
      // Dans le catalogue la partie est déjà rangée. Le seul geste possible ici
      // est l'arrêt définitif, dont le titre et la conséquence dépendent du jeu.
      const effet = sansGagnant ? {
        title: 'Fermer la partie ?',
        message: `Si tu abandonnes cette partie de « ${meta(partie.kind).name} », elle s’arrête sans gagnant.`,
      } : duel ? {
        title: 'Abandonner la partie ?',
        message: `Si tu abandonnes cette partie de « ${meta(partie.kind).name} », l’autre joueur gagne.`,
      } : {
        title: 'Sortir de la partie ?',
        message: `Cette partie de « ${meta(partie.kind).name} » sera terminée pour tout le monde.`,
      }
      const ok = await confirmer({
        ...effet,
        jeu: true,
        confirm: 'Quitter la partie',
        destructive: true,
      })
      if (ok) await run((api) => x.t === 'g' ? api.quitGame(x.g.id) : api.quitPartie(x.p.id))
    } finally {
      setFermeture(null)
    }
  }

  /** le jeu, et la tête de celui avec qui on y joue */
  const vignette = (kind: GameKind | PartieKind, autre: string | undefined) => {
    const m = members.find((z) => z.id === autre)
    return (
      <span className="tour-jeu" style={{ '--game-tint': (AMBIANCES[kind] ?? AMBIANCES.puissance4)[1] } as CSSProperties} aria-hidden="true">
        <img src={`./art/${meta(kind).art}.webp`} alt="" />
        <span className="tour-tete">{autre === PANDA ? <TeteCompagnon taille={24} /> : m ? <Avatar m={m} size={24} /> : null}</span>
      </span>
    )
  }
  const row = (x: Item) => {
    const id = x.t === 'g' ? x.g.id : x.p.id
    const kind = x.t === 'g' ? x.g.kind : x.p.kind
    const joueurs = x.t === 'g' ? [x.g.p1, x.g.p2] : x.p.players
    const autres = joue(x) ? joueurs.filter((y) => y !== me.id) : joueurs
    const mineTurn = enCours(x) && aMoiItem(x)
    const quand = x.t === 'g' ? x.g.updated_at : x.p.updated_at
    const fin = enCours(x) ? null : finDite(quand)
    // une partie finie se reconnaît : qui a gagné, en combien de pièces, le jour et l'heure (Elisa, 27 déc. : dix lignes
    // « Patatras ! Mochi a fait tomber la t… · il y a … » se ressemblaient toutes)
    const t = x.t === 'p' && x.p.kind === 'tour' && x.p.status === 'fini' ? (x.p.state as TourState) : null
    const etat = t && !t.abandon
      ? tourFinie(joue(x) && t.perdant !== me.id ? null : nameOf(members, joue(x) ? autres[0] : joueurs.find((y) => y !== t.perdant) ?? null, me.id), t.pieces.length)
      : x.t === 'g' ? statusLine(x.g, members, me.id) : statutPartie(x.p, members, me.id)
    return (
      <div key={id} className="partie-ligne">
        <button type="button" onClick={() => { tap(); setOpen(id) }} className="presse-ligne flex min-w-0 flex-1 items-center gap-3 self-stretch pl-2.5 text-left">
          {vignette(kind, autres[0])}
          <span className="min-w-0 flex-1 py-2.5">
            <span className="line-clamp-2 text-sous font-semibold leading-snug">
              {meta(kind).name}
              {joue(x) ? (autres.length > 2 ? ` avec ${autres.length} joueurs` : ` avec ${autres.map((y) => nameOf(members, y, me.id)).join(', ')}`) : ` · ${joueurs.map((y) => nameOf(members, y, me.id)).join(', ')}`}
            </span>
            <span className="line-clamp-2 text-note leading-snug text-brume">
              {/* à moi de jouer : la carte du haut le dit déjà */}
              {!mineTurn && etat}
              {!fin && <>{mineTurn ? '' : ' · '}{ago(quand)}</>}
            </span>
          </span>
          {fin && <span className="shrink-0 pr-1.5 text-right text-mini leading-snug text-brume"><span className="block font-semibold">{fin.jour}</span><span className="block tabular-nums">{fin.heure}</span></span>}
        </button>
        {enCours(x) && joue(x) && (
          <button
            type="button"
            aria-label={`Quitter la partie « ${meta(kind).name} » avec ${autres.map((y) => nameOf(members, y, me.id)).join(', ')}`}
            disabled={fermeture !== null}
            onClick={() => void fermer(x)}
            className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full text-brume disabled:opacity-50"
          >
            <span className="grid h-7 w-7 place-items-center rounded-full bg-remplissage"><X size={16} aria-hidden="true" /></span>
          </button>
        )}
      </div>
    )
  }
  // c'est mon tour : le jeu, la tête de celui qui attend, et « Jouer »
  const tour = (x: Item) => {
    const id = x.t === 'g' ? x.g.id : x.p.id
    const kind = x.t === 'g' ? x.g.kind : x.p.kind
    const autres = (x.t === 'g' ? [x.g.p1, x.g.p2] : x.p.players).filter((y) => y !== me.id)
    return (
      <button key={id} type="button" onClick={() => { tap(); setOpen(id) }} className="presse-ligne tour-ligne">
        {vignette(kind, autres[0])}
        <span className="min-w-0 flex-1">
          <span className="block font-rond text-corps font-extrabold leading-tight text-encre">{meta(kind).name}</span>
          <span className="mt-0.5 block text-note leading-snug text-brume">avec {autres.length > 2 ? `${autres.length} joueurs` : autres.map((y) => nameOf(members, y, me.id)).join(', ')} · <span className="whitespace-nowrap">{ago(x.t === 'g' ? x.g.updated_at : x.p.updated_at)}</span></span>
        </span>
        <span className="tour-jouer" aria-hidden="true">Jouer</span>
      </button>
    )
  }
  const group = (title: string, list: Item[]) =>
    list.length > 0 && (
      <>
        <p className="entete mt-6">{title}</p>
        <div className="groupe mx-4 shadow-carte"><ListeEnPages items={list} parPage={5} cle={title} nom={title}>{(l) => l.map(row)}</ListeEnPages></div>
      </>
    )
  const tuile = (k: GameKind | PartieKind) => (
    <GameTile
      key={k}
      kind={k}
      art={meta(k).art}
      name={meta(k).name}
      hint={meta(k).hint}
      joueurs={JOUEURS[k]}
      badge={k === 'moitie' ? 'Nouveau' : undefined}
      enCours={enCoursPar[k] ?? 0}
      aMoi={aMoiPar.has(k)}
      onClick={() => {
        tap()
        if (k in GAMES) setNouveau({ k: k as GameKind })
        else setNouvelle({ k: k as PartieKind })
      }}
    />
  )

  if (direct) return <JeuDirectPage jeu={direct} fermer={() => ouvrirDirect(undefined)} />
  return (
    <>
      {!partieOuverteDepuisMaison && (
        <Page title="Jouer ensemble" onClose={onClose} trailing={<CompteurEtoiles />}>
          {!!pauses.length && <section className="groupe mx-4 mb-3 shadow-carte">
            <h2 className="px-4 pt-3 font-rond text-titre3">Reprendre une partie</h2>
            {pauses.map(k => <button key={k} type="button" className="presse-ligne tour-ligne" onClick={() => { tap(); duelRepris.current = false; setContreCompagnon(k) }}>
              <TeteCompagnon taille={44} />
              <span className="min-w-0 flex-1 text-left font-rond text-corps font-extrabold">{meta(k).name}</span>
              <span className="tour-jouer">Reprendre</span>
            </button>)}
          </section>}
          {/* les tours qui m'attendent, on y va d'un toucher ; sinon, une tour avec le compagnon. Le reste est replié dessous. */}
          <section aria-label={aJouer.length ? 'À toi de jouer' : 'Une partie'} className="groupe mx-4 shadow-carte">
            {aJouer.length > 0 ? (
              <>
                <h2 className="px-4 pb-0.5 pt-3.5 font-rond text-titre3">À toi de jouer</h2>
                <ListeEnPages items={aJouer} parPage={3} cle="tours" nom="Parties où c’est à toi">{(l) => l.map(tour)}</ListeEnPages>
              </>
            ) : (
              <button type="button" disabled={lancePanda} onClick={() => void jouerAvecPanda()} className="presse-ligne tour-ligne">
                <TeteCompagnon taille={52} />
                <span className="min-w-0 flex-1">
                  <span className="block font-rond text-corps font-extrabold leading-tight text-encre">Une partie avec moi ?</span>
                  <span className="mt-0.5 block text-note leading-snug text-brume">La tour, sans rien faire tomber.</span>
                </span>
                <span className="tour-jouer" aria-hidden="true">{lancePanda ? 'Un instant…' : 'Jouer'}</span>
              </button>
            )}
            <AutresParties listes={{ attente, terminees: finies }} ligne={row} />
          </section>
          {/* le mot mystère et le biscuit : les rendez-vous de chaque jour, à plusieurs et pour soi */}
          <h2 className="mx-5 mb-2.5 mt-7 font-rond text-titre2 text-encre">Chaque jour</h2>
          <div className="jour-duo mx-4">
            <MotCarte onOpen={() => setMot(true)} />
            <CarteBiscuits memberId={me.id} onOpen={() => setBiscuits(true)} />
          </div>
          <section className="mt-7" aria-labelledby="titre-choisir-jeu">
            <h2 id="titre-choisir-jeu" className="px-5 font-rond text-titre2">Choisir un jeu</h2>
            <div className="jeux-combien mx-4 mt-3">
              <Segments passage value={combien} onChange={(c) => { select(); setCombien(c) }} options={COMBIEN.map((c) => ({ key: c.key, label: c.label }))} />
            </div>
            {rubriques(combien, compagnonJeu().nom).map((r) => {
              const jeux = r.jeux
              return (
                <div key={r.titre} className="mt-6">
                  <h3 className="mx-5 font-rond text-titre3 text-encre">{r.titre}</h3>
                  <p className="mx-5 mb-2.5 mt-0.5 text-note text-brume">{r.aide}</p>
                  <div className="jeux-grille mx-4">
                    {jeux.map((k) => {
                      if (k === 'porte') return <PorteTuile key={k} joueurs={JOUEURS.porte} onOpen={() => setPorte(true)} />
                      const d = jeuxDirect.find((j) => j.id === k)
                      if (d) return <GameTile key={k} kind={k} name={NOM_COURT[k] ?? d.name} hint={d.hint} art={d.art} joueurs={JOUEURS[k]} badge={enDirect.includes(k) ? '● En direct' : undefined} onClick={() => { tap(); ouvrirDirect(d) }} />
                      return tuile(k as GameKind | PartieKind)
                    })}
                  </div>
                </div>
              )
            })}
          </section>
          {group('Dans la famille', famille)}
        </Page>
      )}
      {game && <GameView key={game.kind} game={game} onClose={quitterPartie} autresJeux={() => setOpen(null)} onRematch={(k, against) => setNouveau({ k, against })} onOpen={setOpen} />}
      {partie && <PartieView key={partie.kind} partie={partie} onClose={quitterPartie} autresJeux={() => setOpen(null)} onOpen={setOpen} onNouvelle={(k, avec) => setNouvelle({ k, avec })} />}
      {mot && <MotPage onClose={() => setMot(false)} />}
      {biscuits && <BoiteFortuneCookies depuisJeux key={me.id} memberId={me.id} memberName={me.display_name} onClose={() => setBiscuits(false)} />}
      {porte && <PortePage repris={duelRepris.current} onClose={() => { duelRepris.current = false; setPorte(false) }} />}
      {(contreCompagnon === 'puissance4' || contreCompagnon === 'morpion') && <DuelCompagnon key={contreCompagnon} kind={contreCompagnon} repris={duelRepris.current} onClose={() => { duelRepris.current = false; setContreCompagnon(null) }} />}
      {contreCompagnon === 'bataille' && <BatailleCompagnon repris={duelRepris.current} onClose={() => { duelRepris.current = false; setContreCompagnon(null) }} />}
      {nouveau && (
        <NewGame
          kind={nouveau.k}
          against={nouveau.against}
          onClose={() => setNouveau(null)}
          onStarted={(id) => {
            setNouveau(null)
            setOpen(id)
          }}
          onCompagnon={() => {
            const k = nouveau.k
            setNouveau(null)
            setContreCompagnon(k)
          }}
        />
      )}
      {nouvelle && (
        <NewPartie
          kind={nouvelle.k}
          avec={nouvelle.avec}
          onClose={() => setNouvelle(null)}
          onStarted={(id) => {
            setNouvelle(null)
            setOpen(id)
          }}
          onCompagnon={nouvelle.k === 'bataille' ? () => {
            setNouvelle(null)
            setContreCompagnon('bataille')
          } : undefined}
        />
      )}
    </>
  )
}

// ───────── Nouvelle partie : contre qui ─────────

function NewGame({ kind, onClose, onStarted, against, onCompagnon }: { kind: GameKind; onClose: () => void; onStarted: (id: string) => void; against?: string; /** Puissance 4 ou morpion contre le compagnon : joué sur le téléphone (jeuxCompagnon.tsx) */ onCompagnon?: () => void }) {
  const { state, api, reload, toast } = useHome()
  const { me, members } = state
  const players = members.filter((m) => m.user_id && m.id !== me.id)
  // le compagnon de la famille joue aussi (Elisa, 21 déc.) ; seul dans la maison, il est choisi d'office
  const avecCompagnon = !!onCompagnon
  const nomCompagnon = compagnonJeu().nom
  // toujours quelqu'un de choisi : le bouton du bas est une action (« Jouer avec Moka », « Inviter Papa »), jamais une consigne
  const [who, setWho] = useState<string | null>(against ?? (avecCompagnon ? PANDA : players[0]?.id ?? null))
  const [busy, setBusy] = useState(false)
  const start = async () => {
    if (!who || busy) return
    if (who === PANDA && onCompagnon) return onCompagnon()
    setBusy(true)
    try {
      const id = await api.startGame(state.family.id, who, kind)
      // l'autre reçoit tout de suite l'invitation à rejoindre la salle
      inviterDansSalle(api, state.family.id, me.id, [who], id, GAMES[kind].name)
      await reload()
      success()
      onStarted(id)
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      setBusy(false)
    }
  }
  const ready = !!who
  // (la base rend la partie en cours : public.start_game)
  const commencee = who === PANDA ? !!pauseDuel(state, kind) : state.games.some((g) => g.kind === kind && g.status === 'en_cours' && [g.p1, g.p2].includes(me.id) && [g.p1, g.p2].includes(who ?? ''))

  return (
    <Sheet
      title={GAMES[kind].name}
      onClose={onClose}
      footer={
        <Btn onClick={() => void start()} disabled={!ready || busy}>
          {busy ? 'Un instant…' : commencee ? 'Reprendre la partie' : boutonJeu(who ? [who] : [], (id) => (id === PANDA ? nomCompagnon : nameOf(members, id, me.id)))}
        </Btn>
      }
    >
      <RegleDuJeu jeu={kind} />
      {players.length || avecCompagnon ? (
        <AvecQui choisi={who} onChoix={setWho} compagnon={avecCompagnon} proches={players} commencee={commencee} />
      ) : (
        <p className="mt-3 text-center text-note text-brume">Pour jouer ensemble, invite un proche dans ta maison depuis Compte › Mes proches. Il devra avoir Nidoo sur son téléphone.</p>
      )}

    </Sheet>
  )
}

// ───────── Une partie ─────────

/** La ligne au-dessus du plateau : le dernier coup, ou comment jouer avant le premier (lib/tourDeJeu.ts). La même hauteur à
 *  chaque tour (vide quand la partie est finie). VoiceOver l'entend avec le bandeau, une seule fois. */
export function ConsigneDuel({ texte, qui }: { texte: string; /** la tête de celui qui est en face */ qui?: ReactNode }) {
  return (
    <div className="fin-range consigne-rangee" data-vide={!texte || undefined}>
      {qui}
      <p className="bulle-duel"><span key={texte} className="consigne-duel line-clamp-2">{texte}</span></p>
    </div>
  )
}
/** Le signe de chaque camp, dans sa couleur : un cœur, une étoile. Le même au morpion, sur les jetons du Puissance 4 et sous
 *  les prénoms : on ne se repère jamais à la couleur seule. */
export function SigneCamp({ cote, taille = 12 }: { cote: 1 | 2; taille?: number }) {
  return cote === 1
    ? <Heart size={taille} fill={P1} color="#E8695A" strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
    : <Star size={taille} fill={P2} color="#D99400" strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
}
export const nomDuCamp = (cote: 1 | 2) => (cote === 1 ? 'Cœurs' : 'Étoiles')

export const JEUX_CSS = `
@keyframes p4tombe { from { transform: translateY(var(--de)); } 70% { transform: translateY(4%); } to { transform: translateY(0); } }
@keyframes jeupop { from { transform: scale(0.3); opacity: 0; } 70% { transform: scale(1.12); } to { transform: scale(1); opacity: 1; } }
@keyframes jeugagne { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.12) rotate(-4deg); } }
/* le dernier jeton posé : un anneau blanc, le temps de le retrouver */
.p4-dernier { outline: 2.5px solid #fff; outline-offset: -1px; }
@keyframes jeubrille { 0%, 100% { box-shadow: 0 0 0 3px #fff, 0 0 0 6px rgba(255,255,255,0); } 50% { box-shadow: 0 0 0 3px #fff, 0 0 14px 6px rgba(255,255,255,0.9); } }
`

/** Ce que dit la carte de fin d'un duel (Puissance 4, morpion) : vu par un joueur, ou par un proche qui regarde. */
function finDeDuel(g: Game, me: string, members: Member[], gain: number | null): Fin {
  const joue = g.p1 === me || g.p2 === me
  const [a, b] = joue ? [me, g.p1 === me ? g.p2 : g.p1] : [g.p1, g.p2]
  const nomB = nameOf(members, b, me)
  const nomA = joue ? 'Toi' : nameOf(members, a, me)
  const regle = g.kind === 'puissance4' ? 'Quatre jetons' : 'Trois symboles'
  // les étoiles sont pour la maison : le gagnant, le perdant et celui qui regarde lisent le même nombre
  const etoiles = gain || undefined
  if (g.state.abandon) {
    const parti = g.winner === a ? nomB : joue ? 'Tu' : nomA
    return { issue: 'arret', titre: parti === 'Tu' ? 'Partie arrêtée' : `${parti} a arrêté la partie`, texte: parti === 'Tu' ? 'Tu as arrêté la partie avant la fin.' : g.winner === a && joue ? 'La victoire te revient.' : 'La partie s’est arrêtée avant la fin.' }
  }
  if (!g.winner) return { issue: 'egal', titre: 'Égalité !', texte: g.kind === 'puissance4' ? 'La grille est pleine, sans quatre jetons alignés.' : 'Toutes les cases sont prises, sans alignement.' }
  if (!joue) {
    const nomG = g.winner === a ? nomA : nomB
    return { issue: 'gagne', titre: `${nomG} a gagné !`, texte: `${regle} alignés en premier.`, etoiles }
  }
  if (g.winner === a) return { issue: 'gagne', titre: 'Bravo, gagné !', texte: `${regle} alignés.`, etoiles, note: gain === 0 ? PLUS_D_ETOILES : undefined }
  return { issue: 'perdu', titre: `${nomB} a gagné !`, texte: `${regle} alignés. Bien joué quand même !`, etoiles }
}

function GameView({ game: g, autresJeux, onClose, onRematch, onOpen }: { game: Game; autresJeux: () => void; onClose: () => void; onRematch: (k: GameKind, against?: string) => void; onOpen: (id: string) => void }) {
  const { state, api, run, reload, toast } = useHome()
  const { members, me } = state
  const [busy, setBusy] = useState(false)
  const relance = useRef(false)
  const [vide, setVide] = useState(false)
  const playing = [g.p1, g.p2].includes(me.id)
  const myTurn = g.status === 'en_cours' && g.turn === me.id
  const finiAuDebut = useRef(g.status === 'fini') // les confettis, seulement pour une victoire qu'on vient de vivre
  // la carte de fin (carteFin.tsx) arrive juste après le dernier coup (le temps de voir l'alignement), ou tout de suite
  // quand on rouvre une partie finie
  const [carte, setCarte] = useState(g.status === 'fini')
  const partieVue = useRef(g.id)
  // la revanche se joue sur la même page : tout repart, avant que ça se voie (Elisa, 27 déc. : la page entière repartait, et
  // l'écran de dessous apparaissait un instant)
  useLayoutEffect(() => {
    if (partieVue.current === g.id) return
    partieVue.current = g.id
    seen.current = g.updated_at
    finiAuDebut.current = g.status === 'fini'
    setCarte(g.status === 'fini')
    setSansAttendre(false)
  }, [g.id, g.status, g.updated_at])
  const p1 = members.find((m) => m.id === g.p1)
  const p2 = members.find((m) => m.id === g.p2)
  const autre = g.p1 === me.id ? g.p2 : g.p1
  const { presents } = useSalle(playing && g.status === 'en_cours' ? g.id : null, [autre])
  const autreLa = presents.has(autre)
  const nomAutre = nameOf(members, autre, me.id)
  // l'autre n'est pas là : on l'attend (on peut quand même jouer son coup, il le trouvera en arrivant)
  const [sansAttendre, setSansAttendre] = useState(false)
  const attendre = playing && g.status === 'en_cours' && !autreLa && !sansAttendre

  // Un coup de l'autre arrive : un petit « pop » ; une victoire : le carillon.
  const seen = useRef(g.updated_at)
  useEffect(() => {
    if (seen.current === g.updated_at) return
    seen.current = g.updated_at
    if (g.status === 'fini') {
      window.setTimeout(() => setCarte(true), 1100)
      if (g.winner === me.id) {
        success()
        jouer('etoiles')
      }
    } else jouer('geste-mot', 0.5)
  }, [g.updated_at, g.status, g.winner, g.state, me.id])

  const move = async (m: number) => {
    if (!myTurn || busy) return
    tap()
    setBusy(true)
    try {
      await api.playGame(g, m)
      await reload()
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      setBusy(false)
    }
  }
  // une seule revanche, même touchée deux fois très vite
  const rematch = async () => {
    if (relance.current) return
    const other = g.p1 === me.id ? g.p2 : g.p1
    relance.current = true
    setBusy(true)
    try {
      const id = await api.startGame(state.family.id, other, g.kind)
      inviterDansSalle(api, state.family.id, me.id, [other], id, GAMES[g.kind].name)
      await reload()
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

  // la partie finie, les pastilles comptent les victoires du jour entre nous (« Victoire » et « Tu as gagné ! » répétaient
  // la carte du bas)
  const comptees = state.games.map((x) => ({ ...x, joueurs: [x.p1, x.p2] }))
  const score = victoiresDuJour(comptees, { ...g, joueurs: [g.p1, g.p2] })
  const suite = (x: string) => victoiresDAffilee(comptees, x, { ...g, joueurs: [g.p1, g.p2] })
  const avant = g.turn === g.p1 ? g.p2 : g.p1
  const ligne = g.status !== 'en_cours' ? '' : ligneDuPlateau(g.kind, { dernier: (g.state as GridState).last, aMoi: myTurn, joue: playing, nomTour: nameOf(members, g.turn, me.id), nomAvant: nameOf(members, avant, me.id) })
  const chip = (m: Member | undefined, side: 1 | 2) => {
    const turn = g.status === 'en_cours' && g.turn === m?.id
    const fini = g.status === 'fini'
    const gagne = fini && !!m && g.winner === m.id
    // l'autre n'est pas encore là : sa pastille le dit, avec de quoi le relancer (pas de bande au-dessus du plateau)
    const absent = playing && g.status === 'en_cours' && !!m && m.id !== me.id && !presents.has(m.id)
    return (
      <div className="game-player" data-active={turn} data-fini={fini} data-winner={gagne} style={{ '--player-accent': color(side) } as CSSProperties}>
        {m && <Avatar m={m} size={36} />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sous font-semibold">{m ? (m.id === me.id ? 'Toi' : m.display_name) : 'Un proche'}</span>
          <span className="flex min-w-0 items-center gap-1 whitespace-nowrap text-mini text-brume">
            {/* (sur un petit iPhone, la cloche mangeait la fin de « Pas en ligne ») */}
            <span className={`flex shrink-0 ${absent ? 'max-[380px]:hidden' : ''}`}><SigneCamp cote={side} /></span>
            {/* à qui le tour : la pastille s'allume et le bandeau le dit, on ne le répète pas ici */}
            {absent ? 'Pas en ligne' : fini ? `Score : ${score[m?.id ?? ''] ?? 0}` : nomDuCamp(side)}
          </span>
        </span>
        {g.status === 'en_cours' && m && !absent && <SeriePetite n={suite(m.id)} />}
        {gagne && <Crown size={18} strokeWidth={2.4} className="shrink-0 text-[#E6A800] max-[350px]:hidden" fill="#FFD766" aria-hidden="true" />}
        {absent && m && <RelancerJoueur partie={g.id} nom={GAMES[g.kind].name} id={m.id} />}
      </div>
    )
  }

  return (
    <PagePartie title={GAMES[g.kind].name} onClose={onClose} scrollKey={g.id} compact jeu soleil={soleilDe(g.kind)}
      trailing={<CompteurEtoiles jeu />}
      sortie={g.status === 'en_cours' && playing ? {
        message: 'Tu peux revenir plus tard. Si tu abandonnes la partie, l’autre joueur gagne.',
        garder: () => true, occupe: busy, quitter: () => run(a => a.quitGame(g.id)),
      } : undefined}>
      <style>{JEUX_CSS}</style>
      <GamePresentation kind={g.kind} vide={vide}>
        <GameStatus art={GAMES[g.kind].art} status={statusLine(g, members, me.id)} detail={ligne} active={myTurn} finished={g.status === 'fini'} extra={playing && !(g.status === 'fini' && carte) ? <ReactionsJeu session={g.id} /> : undefined} />
        <div className="game-players">
          {chip(p1, 1)}
          {chip(p2, 2)}
        </div>
        {g.status === 'fini' && g.winner === me.id && !(g.state as GridState).abandon && !finiAuDebut.current && <Confettis />}

        <div className="game-table relative">
          {attendre && (
            <div className="salle-attente" role="status">
              <span className="salle-attente-points" aria-hidden="true"><i /><i /><i /></span>
              <p className="font-rond text-titre3">En attendant {nomAutre}</p>
              <p className="text-note">La partie commence dès {elideQue(nomAutre)} te rejoint.</p>
              <button type="button" className="presse mt-1 min-h-11 px-3 text-note font-bold underline underline-offset-2" onClick={() => { tap(); setSansAttendre(true) }}>
                Jouer mon coup sans attendre
              </button>
            </div>
          )}
          {/* toujours là, sur deux lignes au plus : le plateau ne monte plus et ne descend plus d'un tour à l'autre
              (Elisa, 21 déc. : « étudie bien les transitions… que ça fasse pas bizarre ») */}
          <ConsigneDuel texte={ligne} qui={(() => { const m = members.find((x) => x.id === (playing ? autre : avant)); return m ? <Avatar m={m} size={44} /> : undefined })()} />
          {g.kind === 'puissance4' && <Puissance4 st={g.state as GridState} side={g.p1 === me.id ? 1 : 2} canPlay={myTurn && !busy} onPlay={(c) => void move(c)} />}
          {g.kind === 'morpion' && <Morpion st={g.state as GridState} side={g.p1 === me.id ? 1 : 2} canPlay={myTurn && !busy} onPlay={(i) => void move(i)} />}
        </div>

        {g.status === 'fini' && carte && (
          <CarteFin autresJeux={autresJeux} serie={suite(me.id)} {...finDeDuel(g, me.id, members, gainDeDuel(g, state.starLog))} revanche={playing ? { label: 'Rejouer', onClick: () => void rematch(), disabled: busy } : undefined} reactions={<ReactionsJeu session={g.id} versLeHaut />} />
        )}
        {!playing && <p className="mx-8 mt-4 text-center text-note text-brume">Tu regardes la partie : encourage-les !</p>}
      </GamePresentation>
    </PagePartie>
  )
}

/** Le signe gravé dans un jeton : un cœur ou une étoile, dans un ton foncé de sa couleur. */
const SigneJeton = ({ cote }: { cote: 1 | 2 }) => cote === 1
  ? <Heart className="h-[52%] w-[52%]" fill="#9C2B1E" color="#9C2B1E" strokeWidth={1} aria-hidden="true" />
  : <Star className="h-[58%] w-[58%]" fill="#A86400" color="#A86400" strokeWidth={1} aria-hidden="true" />

export function Puissance4({ st, side, canPlay, onPlay }: { st: GridState; side: 1 | 2; canPlay: boolean; onPlay: (col: number) => void }) {
  // le doigt glisse sur le plateau : le jeton suit au-dessus de la colonne (un petit toc à chaque colonne), et tombe
  // quand on lâche (la revue du 9 déc.) ; au clavier, chaque colonne reste un bouton
  const [vise, setVise] = useState<number | null>(null)
  const plateau = useRef<HTMLDivElement>(null)
  const colonneSous = (x: number) => {
    const r = plateau.current?.getBoundingClientRect()
    if (!r) return null
    const c = Math.floor(((x - r.left) / r.width) * COLS)
    return c >= 0 && c < COLS && dropCell(st.g, c) >= 0 ? c : null
  }
  const viser = (c: number | null) => {
    if (c !== vise && c !== null) select()
    setVise(c)
  }
  const cible = vise !== null ? dropCell(st.g, vise) : -1
  return (
    <div className="p4-cadre mx-auto max-w-[420px]">
      {/* le jeton tenu, au-dessus de la colonne visée */}
      <div className="fin-range mb-1.5 grid h-9 px-2.5" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }} aria-hidden="true">
        {Array.from({ length: COLS }, (_, c) => (
          <span key={c} className="flex items-center justify-center">
            {canPlay && vise === c && <span className="p4-tenu grid h-7 w-7 place-items-center rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #fff9 0, transparent 38%), ${color(side)}` }}><SigneJeton cote={side} /></span>}
          </span>
        ))}
      </div>
      <div ref={plateau} className="relative rounded-[26px] p-2.5" style={{ background: 'linear-gradient(160deg, #E9E0FA, #D8C8F3)', border: '1px solid #DCD0F1', boxShadow: '0 5px 14px rgba(74,49,133,.12), inset 0 2px 0 rgba(255,255,255,0.35)' }}>
        <div className="p4-grille grid gap-1.5" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
          {st.g.map((v, i) => {
            const row = Math.floor(i / COLS)
            const col = i % COLS
            const win = st.line?.includes(i)
            const last = st.last === i
            const trou: CSSProperties = {
              // la case où le jeton va tomber s'éclaire à sa couleur ; la colonne visée, un peu
              background: i === cible ? 'rgba(255,255,255,0.5)' : vise === col && canPlay ? 'rgba(255,255,255,0.2)' : 'rgba(92,64,151,0.18)',
              boxShadow: i === cible ? `inset 0 0 0 2.5px ${color(side)}` : 'inset 0 2px 4px rgba(74,49,133,.13)',
              transition: 'background 0.12s ease',
            }
            const jeton: CSSProperties | undefined = v
              ? {
                  background: `radial-gradient(circle at 35% 30%, #fff8 0, transparent 38%), ${color(v)}`,
                  boxShadow: win ? undefined : 'inset 0 -3px 0 rgba(0,0,0,0.12)',
                  opacity: st.line && !win ? 0.42 : 1,
                  transition: 'opacity 0.4s',
                  animation: [last ? 'p4tombe 0.45s cubic-bezier(.3,.6,.4,1)' : '', win ? 'jeubrille 1.4s ease-in-out infinite' : ''].filter(Boolean).join(', ') || undefined,
                  ['--de' as string]: `-${(row + 1) * 115}%`,
                  ['--vers' as string]: `${(ROWS - row) * 115}%`,
                }
              : undefined
            // le dernier jeton posé garde un anneau blanc ; chaque camp a son signe (pas seulement sa couleur)
            return (
              // (la case est derrière le jeton : à la revanche, les jetons tombent du plateau, qui ne bouge pas)
              <span key={i} className="grid aspect-square rounded-full" style={trou}>
                {v ? <span className={`p4-jeton grid h-full w-full place-items-center rounded-full ${last && !st.line ? 'p4-dernier' : ''}`} style={jeton}><SigneJeton cote={v as 1 | 2} /></span> : null}
              </span>
            )
          })}
        </div>
        <div
          className="absolute inset-2.5 grid touch-none"
          style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
          onPointerDown={(e) => {
            if (!canPlay) return
            e.currentTarget.setPointerCapture(e.pointerId)
            viser(colonneSous(e.clientX))
          }}
          onPointerMove={(e) => {
            if (!canPlay || (e.pointerType !== 'mouse' && !e.currentTarget.hasPointerCapture(e.pointerId))) return
            viser(colonneSous(e.clientX))
          }}
          onPointerUp={(e) => {
            if (!canPlay || !e.currentTarget.hasPointerCapture(e.pointerId)) return
            const c = colonneSous(e.clientX)
            setVise(null)
            if (c !== null) onPlay(c)
          }}
          onPointerCancel={() => setVise(null)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setVise(null)}
        >
          {Array.from({ length: COLS }, (_, c) => (
            <button key={c} aria-label={`Colonne ${c + 1}`} disabled={!canPlay || dropCell(st.g, c) < 0} onClick={(e) => e.detail === 0 && onPlay(c)} className="h-full w-full disabled:cursor-default" />
          ))}
        </div>
        <span className="sr-only">{ROWS} rangées</span>
      </div>
    </div>
  )
}

export function Morpion({ st, side, canPlay, onPlay }: { st: GridState; side: 1 | 2; canPlay: boolean; onPlay: (cell: number) => void }) {
  // le doigt posé sur une case libre : son symbole s'y dessine en transparence, avant de lâcher
  const [appui, setAppui] = useState<number | null>(null)
  return (
    <div className="morpion-cadre mx-auto grid max-w-[340px] grid-cols-3 gap-2 rounded-[26px] p-2.5" style={{ background: '#E4D9F6', border: '1px solid #DCD0F1', boxShadow: '0 5px 14px rgba(74,49,133,.12)' }}>
      {st.g.map((v, i) => {
        const win = st.line?.includes(i)
        return (
          <button
            key={i}
            disabled={!canPlay || v !== 0}
            onPointerDown={() => canPlay && v === 0 && setAppui(i)}
            onPointerUp={() => setAppui(null)}
            onPointerLeave={() => setAppui(null)}
            onPointerCancel={() => setAppui(null)}
            onClick={() => onPlay(i)}
            aria-label={v ? (v === 1 ? 'Cœur' : 'Étoile') : `Case ${i + 1}`}
            className="presse flex aspect-square items-center justify-center rounded-[18px] disabled:cursor-default"
            style={{ backgroundColor: '#FCFAFF', backgroundImage: win ? 'linear-gradient(150deg, #FFF3C4, #FFE08A)' : undefined, boxShadow: win ? '0 0 0 3px #fff, 0 0 18px rgba(255,255,255,0.9)' : 'inset 0 -3px 0 rgba(0,0,0,0.06)', transition: 'background 0.4s' }}
          >
            {v !== 0 && (
              <span className="morpion-signe block" style={{ animation: win ? 'jeugagne 1.3s ease-in-out infinite' : st.last === i ? 'jeupop 0.35s ease-out' : undefined, opacity: st.line && !win ? 0.38 : 1, transition: 'opacity 0.4s' }}>
                {v === 1 ? <Heart size={54} fill={P1} color="#E8695A" strokeWidth={1.5} /> : <Star size={56} fill={P2} color="#E6A800" strokeWidth={1.5} />}
              </span>
            )}
            {v === 0 && appui === i && canPlay && <span className="opacity-35" aria-hidden="true">{side === 1 ? <Heart size={50} fill={P1} color="#E8695A" strokeWidth={1.5} /> : <Star size={52} fill={P2} color="#E6A800" strokeWidth={1.5} />}</span>}
          </button>
        )
      })}
    </div>
  )
}

// ───────── L'entrée « Jouer ensemble » (carte) ─────────

export function JeuxCard({ onOpen }: { onOpen: () => void }) {
  const { state } = useHome()
  const turns = myTurns(state)
  const live = state.games.filter((g) => g.status === 'en_cours' && [g.p1, g.p2].includes(state.me.id)).length + state.parties.filter((p) => partieVisible(p) && p.status === 'en_cours' && p.players.includes(state.me.id)).length
  return (
    <button
      onClick={() => {
        tap()
        onOpen()
      }}
      className="presse mx-4 mt-4 flex w-[calc(100%-2rem)] items-center gap-3 rounded-[28px] bg-white p-4 text-left shadow-carte"
    >
      <span className="flex -space-x-4">
        {(Object.keys(GAMES) as GameKind[]).map((k) => (
          <img key={k} src={`./art/${GAMES[k].art}.webp`} alt="" className="h-12 w-12 object-contain" />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-rond text-titre3">Jouer ensemble</span>
        <span className={`block text-note ${turns.length ? 'font-semibold text-teinte' : 'text-brume'}`}>
          {turns.length ? `${turns.length} partie${turns.length > 1 ? 's' : ''} t’attend${turns.length > 1 ? 'ent' : ''}` : live ? `${live} partie${live > 1 ? 's' : ''} en cours` : 'Puissance 4, morpion, bataille navale…'}
        </span>
      </span>
      {turns.length > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-rouge px-1.5 text-mini font-bold text-white">{turns.length}</span>}
    </button>
  )
}
