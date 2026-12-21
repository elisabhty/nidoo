import { JeuDirectPage, jeuxDirect } from './jeuxDirect'
import { BoiteFortuneCookies, CarteBiscuits } from './BoiteFortuneCookies'
import { AMBIANCES, GamePresentation, GameStatus, GameTile, soleilDe, type Joueurs } from './gamePresentation'
import { ListSuite, useListSuite } from './listNavigation'
import { Check, Crown, Flag, Hash, Heart, ImagePlus, Layers, Star, Timer, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { select, success, tap } from '../lib/haptic'
import { COLS, dropCell, GAMES, isMemory, MEMORY_MAX, MEMORY_MIN, ROWS, type GameKind, type GridState, type MemoryState } from '../lib/jeux'
import { jouer } from '../lib/sons'
import { useHome } from '../lib/store'
import { souvenirsDeTous } from '../lib/accesAlbums'
import { photosDe, type FamilyState, type Game, type Member, type Partie } from '../lib/types'
import { PortePage, PorteTuile } from './porte'
import { inviterDansSalle, SalleEtat, useSalle } from './salle'
import { ReactionsJeu } from './reactionsJeu'
import { aMoi, PANDA, PARTIES, partieVisible, type PartieKind } from '../lib/parties'
import { MotCarte, MotPage } from './motmystere'
import { NewPartie, PartieView, statutPartie } from './parties'
import { ago, errorText } from '../lib/util'
import { EMOJIS, stickerImgUrl } from '../lib/stickers'
import { Avatar, Btn, confirmer, Confettis, LigneSous, Page, Segments, Sheet } from './ui'
import { VictoirePanda } from './victoire'
import { CompteurEtoiles } from './stars'
import { compagnonJeu } from '../lib/compagnonJeu'
import { BatailleCompagnon, DuelCompagnon } from './jeuxCompagnon'
import { TeteCompagnon } from './teteCompagnon'
import { CarteFin, dureePartie, type IssueFin, type TuileFin } from './carteFin'

// Jouer ensemble : Puissance 4, morpion et memory photos, avec un proche de la famille.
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
  const st = g.state as GridState & MemoryState
  if (g.status === 'fini') {
    if (st.abandon) {
      const quitter = g.winner === g.p1 ? g.p2 : g.winner === g.p2 ? g.p1 : null
      return !quitter ? 'Partie arrêtée' : quitter === me ? 'Tu as abandonné' : `${nameOf(members, quitter, me)} a abandonné`
    }
    if (!g.winner) return 'Égalité !'
    return g.winner === me ? 'Tu as gagné !' : `${nameOf(members, g.winner, me)} a gagné`
  }
  if (![g.p1, g.p2].includes(me)) return `Au tour de ${nameOf(members, g.turn, me)}`
  if (g.turn === me) return 'À toi de jouer'
  return `Au tour de ${nameOf(members, other, me)}`
}

// ───────── La page des jeux ─────────

type Item = { t: 'g'; g: Game } | { t: 'p'; p: Partie }
// (« Devine l'année », le téléphone dessiné et « Qui de nous ? » ont été retirés : leurs anciennes parties ne s'affichent
// plus, PARTIES_RETIREES.)
const meta = (k: GameKind | PartieKind) => (k in GAMES ? GAMES[k as GameKind] : PARTIES[k as PartieKind])
// À combien on joue chaque jeu (Elisa, 12 déc. : « mettre quand on peut jouer solo, à 2, à 3 dans un badge »).
// Solo : avec le compagnon de la famille. La tour est un duel (Elisa, 29 nov.) : elle était rangée « En famille ».
// Puissance 4, morpion et bataille navale se jouent aussi contre lui (21 déc.).
const JOUEURS: Record<string, Joueurs> = {
  tour: { solo: true, min: 2, max: 2 }, porte: { solo: true, min: 2, max: 2 },
  puissance4: { solo: true, min: 2, max: 2 }, morpion: { solo: true, min: 2, max: 2 }, memory: { min: 2, max: 2 }, bataille: { solo: true, min: 2, max: 2 }, dessin: { min: 2, max: 2 },
  moitie: { min: 2, max: 2 },
  ...Object.fromEntries(jeuxDirect.map((j) => [j.id, { min: 2, tel: 'chacun' } satisfies Joueurs])),
}
// sur la tuile, un nom qui tient en deux lignes
const NOM_COURT: Record<string, string> = { probable: 'Le plus susceptible', trio: 'Garde ou zappe ?' }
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
// les rubriques de la page : par façon de jouer
const RUBRIQUES: { titre: string; aide: string; jeux: string[] }[] = [
  // Chifoumi, « Qui de nous ? », « Qui l'a écrit ? » et « Deux vérités, un mensonge » sont retirés (Elisa, 21 déc.)
  // seul, c'est le compagnon de la famille qui joue avec toi (son prénom s'écrit à l'affichage)
  { titre: 'Seul ou à deux', aide: 'Seul, {compagnon} joue avec toi.', jeux: ['tour', 'porte', 'puissance4', 'morpion', 'bataille'] },
  { titre: 'À deux', aide: 'Joue en direct avec un proche.', jeux: ['memory', 'dessin', 'moitie'] },
  // la rubrique « En famille » n'a plus de jeu (le téléphone dessiné est retiré) et disparaît (Elisa, 19 déc.)
  { titre: 'Soirée en direct', aide: 'Chacun joue sur son téléphone. Découvrez vos réponses ensemble.', jeux: jeuxDirect.map((j) => j.id) },
]
// la règle en une phrase, en lançant une partie
const REGLES: Record<GameKind, string> = {
  puissance4: 'Chacun son tour, un jeton dans une colonne. Le premier qui en aligne 4 gagne.',
  morpion: 'Pose ton cœur ou ton étoile. Trois à la suite, et c’est gagné.',
  memory: 'Retourne deux cartes à chaque tour pour retrouver les paires de photos de la famille.',
}

type FiltreParties = 'jouer' | 'attente' | 'terminees'
const FILTRES_PARTIES: { id: FiltreParties; label: string; vide: string }[] = [
  { id: 'jouer', label: 'À toi', vide: 'Tu as joué tous tes tours pour le moment.' },
  { id: 'attente', label: 'À eux', vide: 'Aucune partie en attente.' },
  { id: 'terminees', label: 'Terminées', vide: 'Aucune partie terminée dans ton historique récent.' },
]

function MesParties({ listes, ligne }: {
  listes: Record<FiltreParties, Item[]>
  ligne: (partie: Item, index: number, liste: Item[]) => ReactNode
}) {
  const [filtre, setFiltre] = useState<FiltreParties>(() => listes.jouer.length ? 'jouer' : listes.attente.length ? 'attente' : 'terminees')
  const parties = listes[filtre]
  // beaucoup de parties : les cinq premières, puis « Voir plus » (Elisa, 2 déc. : « mettre voir plus quand il y en a
  // trop ») — avant, des pages à tourner (« Page 1 sur 3 »)
  const suite = useListSuite(parties, 5, 10, filtre)
  return (
    <section aria-labelledby="titre-mes-parties" className="mx-4 rounded-groupe border border-[#d8e5d9] bg-[#edf4eb] px-0.5 pb-0.5 pt-3">
      <h2 id="titre-mes-parties" className="mb-2 px-3 font-rond text-titre3">Mes parties</h2>
      <div className="groupe border border-[#e4ebe5]">
        <div className="border-b border-trait p-2">
          <Segments passage=".groupe"
            value={filtre}
            onChange={setFiltre}
            options={FILTRES_PARTIES.map((f) => ({ key: f.id, label: listes[f.id].length ? `${f.label} · ${listes[f.id].length}` : f.label }))}
          />
        </div>
        <div>
          {parties.length > 0
            ? suite.visible.map(ligne)
            : <p role="status" className="px-5 py-8 text-center text-note text-brume">{FILTRES_PARTIES.find((f) => f.id === filtre)?.vide}</p>}
        </div>
        {suite.reste > 0 && (
          <div className="border-t border-trait px-3 py-2">
            <ListSuite reste={suite.reste} plus={suite.plus} mot={(n) => `${n} autre${n > 1 ? 's' : ''} partie${n > 1 ? 's' : ''}`} className="mx-auto" />
          </div>
        )}
      </div>
    </section>
  )
}

export function JeuxPage({ onClose, start }: { onClose: () => void; start?: string }) {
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
  const [contreCompagnon, setContreCompagnon] = useState<'puissance4' | 'morpion' | 'bataille' | null>(null)
  const [combien, setCombien] = useState<Combien>('tous')
  const items: Item[] = [...state.games.map((g) => ({ t: 'g' as const, g })), ...state.parties.filter(partieVisible).map((p) => ({ t: 'p' as const, p }))].sort((a, b) =>
    (b.t === 'g' ? b.g.updated_at : b.p.updated_at).localeCompare(a.t === 'g' ? a.g.updated_at : a.p.updated_at),
  )
  const joue = (x: Item) => (x.t === 'g' ? [x.g.p1, x.g.p2].includes(me.id) : x.p.players.includes(me.id))
  const enCours = (x: Item) => (x.t === 'g' ? x.g.status : x.p.status) === 'en_cours'
  const aMoiItem = (x: Item) => (x.t === 'g' ? x.g.turn === me.id : aMoi(x.p, me.id))
  const mine = items.filter(joue)
  const aJouer = mine.filter((x) => enCours(x) && aMoiItem(x))
  const attente = mine.filter((x) => enCours(x) && !aMoiItem(x))
  const famille = items.filter((x) => enCours(x) && !joue(x))
  const finies = mine.filter((x) => !enCours(x))
  // les parties en cours de chaque jeu, en pastille sur sa tuile
  const enCoursPar: Record<string, number> = {}
  for (const x of mine) if (enCours(x)) enCoursPar[x.t === 'g' ? x.g.kind : x.p.kind] = (enCoursPar[x.t === 'g' ? x.g.kind : x.p.kind] ?? 0) + 1
  // une tour avec Panda, d'un toucher, depuis sa bulle en haut de la page
  const jouerAvecPanda = async () => {
    if (lancePanda) return
    tap()
    setLancePanda(true)
    try {
      const id = await api.startPartie(state.family.id, 'tour', [PANDA], {})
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
  const partie = open ? state.parties.find((p) => p.id === open) : null
  const partieOuverteDepuisMaison = open === start && !!(game || partie)
  const quitterPartie = () => partieOuverteDepuisMaison ? onClose() : setOpen(null)

  const fermer = async (x: Item) => {
    if (fermeture || !joue(x) || !enCours(x)) return
    const partie = x.t === 'g' ? x.g : x.p
    const duel = x.t === 'g' || PARTIES[x.p.kind].max === 2
    setFermeture(partie.id)
    try {
      const ok = await confirmer({
        title: 'Fermer la partie ?',
        message: duel
          ? `Si tu fermes cette partie de « ${meta(partie.kind).name} », l’autre joueur gagne.`
          : `Cette partie de « ${meta(partie.kind).name} » sera terminée pour tout le monde.`,
        confirm: 'Fermer la partie',
        destructive: true,
      })
      if (ok) await run((api) => x.t === 'g' ? api.quitGame(x.g.id) : api.quitPartie(x.p.id))
    } finally {
      setFermeture(null)
    }
  }

  const row = (x: Item, i: number, list: Item[]) => {
    const id = x.t === 'g' ? x.g.id : x.p.id
    const kind = x.t === 'g' ? x.g.kind : x.p.kind
    const joueurs = x.t === 'g' ? [x.g.p1, x.g.p2] : x.p.players
    const autres = joue(x) ? joueurs.filter((y) => y !== me.id) : joueurs
    const mineTurn = enCours(x) && aMoiItem(x)
    return (
      <div key={id} className={`flex items-center pr-2 ${i < list.length - 1 ? 'border-b border-trait' : ''}`}>
        <button
          onClick={() => {
            tap()
            setOpen(id)
          }}
          className="presse-ligne flex min-w-0 flex-1 items-center gap-3 pl-3.5 text-left"
        >
          <span className="flex -space-x-3">
            {autres.slice(0, 3).map((y) => {
              const m = members.find((z) => z.id === y)
              if (y === PANDA) return <TeteCompagnon key={y} taille={40} className="ring-2 ring-white" />
              return m ? <Avatar key={y} m={m} size={40} /> : null
            })}
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-2 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sous font-semibold">
                {meta(kind).name}
                {joue(x) ? (autres.length > 2 ? ` avec ${autres.length} joueurs` : ` avec ${autres.map((y) => nameOf(members, y, me.id)).join(', ')}`) : ` · ${joueurs.map((y) => nameOf(members, y, me.id)).join(', ')}`}
              </span>
              <span className="flex min-w-0 items-center gap-1.5 text-note text-brume">
                {/* à moi de jouer : l'onglet « À toi » le dit déjà */}
                {!mineTurn && <span className="truncate">{x.t === 'g' ? statusLine(x.g, members, me.id) : statutPartie(x.p, members, me.id)}</span>}
                <span className="truncate">{mineTurn ? '' : '· '}{ago(x.t === 'g' ? x.g.updated_at : x.p.updated_at)}</span>
              </span>
            </span>
            <img src={`./art/${meta(kind).art}.webp`} alt="" className="h-10 w-10 shrink-0 object-contain" />
          </span>
        </button>
        {enCours(x) && joue(x) && (
          <button
            type="button"
            aria-label={`Fermer la partie « ${meta(kind).name} » avec ${autres.map((y) => nameOf(members, y, me.id)).join(', ')}`}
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
  const group = (title: string, list: Item[]) =>
    list.length > 0 && (
      <>
        <p className="entete mt-6">{title}</p>
        <div className="groupe mx-4 shadow-carte">{list.map(row)}</div>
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
          {/* Panda accueille : les tours qui t'attendent (on y va d'un toucher), ou une tour avec lui */}
          <div className="mx-4 mb-4 flex items-center gap-3 rounded-[22px] bg-[linear-gradient(135deg,#FFF5EC,#F4EEFF)] py-2.5 pl-2.5 pr-3 shadow-carte">
            {aJouer.length ? <img src="./art/stickers/panda-motive.webp" alt="" className="h-12 w-12 shrink-0 object-contain" /> : <TeteCompagnon taille={48} />}
            <span className="min-w-0 flex-1">
              <span className="block font-rond text-sous font-extrabold text-encre">{aJouer.length ? `${aJouer.length} tour${aJouer.length > 1 ? 's' : ''} t’attend${aJouer.length > 1 ? 'ent' : ''} !` : 'Une partie avec moi ?'}</span>
              <span className="block text-note text-brume">{aJouer.length ? 'Tes proches attendent ton coup.' : 'Une tour, sans rien faire tomber.'}</span>
            </span>
            <button
              type="button"
              disabled={lancePanda}
              onClick={() => (aJouer.length ? (tap(), setOpen(aJouer[0].t === 'g' ? aJouer[0].g.id : aJouer[0].p.id)) : void jouerAvecPanda())}
              className="presse shrink-0 rounded-full bg-teinte px-3.5 py-2 text-note font-extrabold text-white shadow-[0_3px_0_#5938B8] disabled:opacity-60"
            >
              {aJouer.length ? 'Jouer' : lancePanda ? 'Un instant…' : 'La tour'}
            </button>
          </div>
          {mine.length > 0 && <MesParties listes={{ jouer: aJouer, attente, terminees: finies }} ligne={row} />}
          {/* le mot mystère et le biscuit : les rendez-vous de chaque jour, en solo */}
          <h2 className={`mx-5 flex items-center gap-2 font-rond text-titre3 text-encre ${mine.length ? 'mt-6' : 'mt-1'}`}>
            Chaque jour <span className="jeux-solo">Solo</span>
          </h2>
          <p className="mx-5 mb-2.5 mt-0.5 text-note text-brume">Le même mot pour toute la famille, et un biscuit rien qu’à toi.</p>
          <MotCarte onOpen={() => setMot(true)} />
          <CarteBiscuits memberId={me.id} onOpen={() => setBiscuits(true)} />
          <section className="mt-6" aria-labelledby="titre-choisir-jeu">
            <h2 id="titre-choisir-jeu" className="px-5 font-rond text-titre2">Choisir un jeu</h2>
            <div className="jeux-combien mx-4 mt-3">
              <Segments passage value={combien} onChange={(c) => { select(); setCombien(c) }} options={COMBIEN.map((c) => ({ key: c.key, label: c.label }))} />
            </div>
            {RUBRIQUES.map((r) => {
              const jeux = r.jeux.filter((k) => convient(k, combien))
              if (!jeux.length) return null
              return (
                <div key={r.titre} className="mt-5">
                  <h3 className="mx-5 font-rond text-titre3 text-encre">{r.titre}</h3>
                  <p className="mx-5 mb-2.5 mt-0.5 text-note text-brume">{r.aide.replace('{compagnon}', compagnonJeu().nom)}</p>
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
      {game && <GameView game={game} onClose={quitterPartie} onRematch={(k, against) => setNouveau({ k, against })} onOpen={setOpen} />}
      {partie && <PartieView partie={partie} onClose={quitterPartie} onOpen={setOpen} onNouvelle={(k, avec) => setNouvelle({ k, avec })} />}
      {mot && <MotPage onClose={() => setMot(false)} />}
      {biscuits && <BoiteFortuneCookies key={me.id} memberId={me.id} memberName={me.display_name} onClose={() => setBiscuits(false)} />}
      {porte && <PortePage onClose={() => setPorte(false)} />}
      {(contreCompagnon === 'puissance4' || contreCompagnon === 'morpion') && <DuelCompagnon key={contreCompagnon} kind={contreCompagnon} onClose={() => setContreCompagnon(null)} />}
      {contreCompagnon === 'bataille' && <BatailleCompagnon onClose={() => setContreCompagnon(null)} />}
      {nouveau && (
        <NewGame
          kind={nouveau.k}
          against={nouveau.against}
          onClose={() => setNouveau(null)}
          onStarted={(id) => {
            setNouveau(null)
            setOpen(id)
          }}
          onCompagnon={nouveau.k === 'memory' ? undefined : () => {
            const k = nouveau.k as 'puissance4' | 'morpion'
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

// ───────── Nouvelle partie : contre qui, et au memory, avec quelles photos ─────────

/** Une carte de memory toute prête : un émoji en feutrine sur un fond pastel. */
async function carteEmoji(cle: string, fond: string): Promise<Blob> {
  const img = new Image()
  img.src = stickerImgUrl(cle) ?? ''
  await img.decode()
  const cv = document.createElement('canvas')
  cv.width = cv.height = 360
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = fond
  ctx.fillRect(0, 0, 360, 360)
  const s = 290 / Math.max(img.naturalWidth, img.naturalHeight)
  ctx.drawImage(img, (360 - img.naturalWidth * s) / 2, (360 - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s)
  return await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('carte'))), 'image/jpeg', 0.88))
}
const FONDS_CARTES = ['#FFE8EE', '#E8F6EE', '#FFF4D6', '#EAF2FF', '#F1EAFF', '#FFEFE3']

type Pick = { key: string; url: string; blob?: Blob }

function NewGame({ kind, onClose, onStarted, against, onCompagnon }: { kind: GameKind; onClose: () => void; onStarted: (id: string) => void; against?: string; /** Puissance 4 ou morpion contre le compagnon : joué sur le téléphone (jeuxCompagnon.tsx) */ onCompagnon?: () => void }) {
  const { state, api, reload, toast } = useHome()
  const { me, members } = state
  const players = members.filter((m) => m.user_id && m.id !== me.id)
  // le compagnon de la famille joue aussi (Elisa, 21 déc.) ; seul dans la maison, il est choisi d'office
  const avecCompagnon = !!onCompagnon
  const nomCompagnon = compagnonJeu().nom
  const [who, setWho] = useState<string | null>(against ?? (players.length === 1 ? players[0].id : avecCompagnon && !players.length ? PANDA : null))
  const [picks, setPicks] = useState<Pick[]>([])
  // les photos venues du téléphone (et les cartes émojis) restent dans la grille, même décochées
  const [importees, setImportees] = useState<Pick[]>([])
  const urls = useRef<string[]>([])
  const nouvelleUrl = (b: Blob) => {
    const u = URL.createObjectURL(b)
    urls.current.push(u)
    return u
  }
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const memory = kind === 'memory'
  const [accent, fond] = AMBIANCES[kind] ?? AMBIANCES.puissance4
  // Les photos du fil et des albums (Elisa, 29 nov. : « ça doit être les photos du fil, album, ou + mon téléphone »),
  // les plus récentes d'abord
  const family = useMemo(() => {
    const fil = [...state.moments]
      .filter((m) => !m.reply_to && !m.hors_fil)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .flatMap((m) => photosDe(m))
    // jamais celles d'un album réservé : au memory, les dernières sont choisies d'office et l'autre joueur les voit
    const albums = souvenirsDeTous(state.folderItems, state.folders)
      .filter((i) => i.kind === 'photo')
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((i) => i.image_url)
    return [...new Set([...fil, ...albums].filter((u): u is string => !!u))].slice(0, 24)
  }, [state.moments, state.folderItems, state.folders])
  // en fermant : toutes les images créées ici sont libérées (pas seulement celles du premier affichage)
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])
  // Au memory, les six dernières photos de la famille sont déjà choisies : on peut lancer tout de suite, ou en changer.
  // Pas encore assez de photos dans le fil : des cartes émojis complètent.
  useEffect(() => {
    if (!memory) return
    let fini = false
    const dernieres = family.slice(0, 6).map((url) => ({ key: url, url }))
    if (dernieres.length >= MEMORY_MIN) {
      setPicks((p) => (p.length ? p : dernieres))
      return
    }
    void (async () => {
      try {
        const choix = [...EMOJIS].sort(() => Math.random() - 0.5).slice(0, 6 - dernieres.length)
        const cartes = await Promise.all(choix.map((k, i) => carteEmoji(k, FONDS_CARTES[i % FONDS_CARTES.length])))
        if (!fini) {
          const emojis = cartes.map((c, i) => ({ key: `emo-${choix[i]}`, url: nouvelleUrl(c), blob: c }))
          setImportees((x) => [...x, ...emojis])
          setPicks((p) => (p.length ? p : [...dernieres, ...emojis]))
        }
      } catch {
        /* sans cartes prêtes, on choisit ses photos comme avant */
      }
    })()
    return () => {
      fini = true
    }
  }, [memory]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (p: Pick) => {
    select()
    setPicks((all) => (all.some((x) => x.key === p.key) ? all.filter((x) => x.key !== p.key) : all.length >= MEMORY_MAX ? all : [...all, p]))
  }
  const start = async () => {
    if (!who || busy) return
    if (who === PANDA && onCompagnon) return onCompagnon()
    setBusy(true)
    try {
      let blobs: Blob[] | undefined
      if (memory) blobs = await Promise.all(picks.map(async (p) => p.blob ?? (await (await fetch(p.url)).blob())))
      const id = await api.startGame(state.family.id, who, kind, blobs)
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
  const ready = !!who && (!memory || picks.length >= MEMORY_MIN)

  return (
    <Sheet
      title={GAMES[kind].name}
      onClose={onClose}
      tall={memory}
      footer={
        <Btn onClick={() => void start()} disabled={!ready || busy}>
          {busy ? 'Un instant…' : !who ? (avecCompagnon ? `Choisis ${nomCompagnon} ou un proche` : 'Choisis un proche') : memory && picks.length < MEMORY_MIN ? `Encore ${MEMORY_MIN - picks.length} photo${MEMORY_MIN - picks.length > 1 ? 's' : ''}` : `Jouer avec ${who === PANDA ? nomCompagnon : players.find((m) => m.id === who)?.display_name ?? 'ton proche'}`}
        </Btn>
      }
    >
      {/* le jeu et sa règle, sur sa couleur */}
      <div className="mb-4 flex items-center gap-3 rounded-groupe p-3" style={{ background: fond, boxShadow: `inset 0 0 0 1px ${accent}22` }}>
        <img src={`./art/${GAMES[kind].art}.webp`} alt="" className="h-14 w-14 shrink-0 object-contain" />
        <p className="text-sous leading-snug text-encre">{REGLES[kind]}</p>
      </div>
      <p className="text-center text-sous text-brume">Avec qui ?</p>
      {players.length || avecCompagnon ? (
        <div className="no-bar rangee-persos mt-1.5 flex gap-4 overflow-x-auto px-2">
          {avecCompagnon && (
            // le compagnon de la famille, avec sa tête : toujours là pour jouer, même seul
            <button
              onClick={() => {
                select()
                setWho(PANDA)
              }}
              aria-pressed={who === PANDA}
              className="choix-perso presse flex w-[70px] shrink-0 flex-col items-center gap-1"
            >
              <span className="rond-perso">
                <TeteCompagnon taille={58} />
              </span>
              <span className={`w-full truncate text-sous ${who === PANDA ? 'font-semibold text-teinte-fonce' : ''}`}>{nomCompagnon}</span>
            </button>
          )}
          {players.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                select()
                setWho(m.id)
              }}
              aria-pressed={who === m.id}
              className="choix-perso presse flex w-[70px] shrink-0 flex-col items-center gap-1"
            >
              <span className="rond-perso">
                <Avatar m={m} size={58} />
              </span>
              <span className={`w-full truncate text-sous ${who === m.id ? 'font-semibold text-teinte-fonce' : ''}`}>{m.display_name}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-center text-note text-brume">Invite d’abord un proche dans la maison (Famille › Inviter) : il faut l’appli sur son téléphone pour jouer.</p>
      )}

      {memory && (
        <>
          <p className="mt-6 text-center text-sous font-semibold">Les photos des cartes</p>
          <p className="mt-0.5 text-center text-note text-brume">
            {picks.some((p) => p.key.startsWith('emo-'))
              ? 'Pas encore assez de photos dans le fil : des cartes émojis complètent. Ajoute les tiennes depuis ton téléphone.'
              : `Les photos du fil et des albums, ou de ton téléphone : de ${MEMORY_MIN} à ${MEMORY_MAX}, chacune fera une paire.`}{' '}
            {picks.length > 0 && `${picks.length} choisie${picks.length > 1 ? 's' : ''}.`}
          </p>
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
            {[...importees, ...family.map((url) => ({ key: url, url }))].map((p) => {
              const on = picks.some((x) => x.key === p.key)
              return (
                <button key={p.key} onClick={() => toggle(p)} aria-pressed={on} className="presse relative aspect-square overflow-hidden rounded-[14px] bg-remplissage">
                  <img src={p.url} alt="" className="h-full w-full object-cover" />
                  {on && (
                    <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-teinte text-white shadow-sm">
                      <Check size={15} strokeWidth={3} />
                    </span>
                  )}
                  {!on && picks.length >= MEMORY_MAX && <span className="absolute inset-0 bg-white/50" />}
                </button>
              )
            })}
          </div>
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const files = [...(e.target.files ?? [])]
              e.target.value = ''
              const ajout = files.map((f) => ({ key: `${f.name}-${f.size}-${Math.random()}`, url: nouvelleUrl(f), blob: f }))
              setImportees((x) => [...ajout, ...x])
              setPicks((all) => [...all, ...ajout.slice(0, Math.max(0, MEMORY_MAX - all.length))])
            }}
          />
        </>
      )}
    </Sheet>
  )
}

// ───────── Une partie ─────────

export const JEUX_CSS = `
@keyframes p4tombe { from { transform: translateY(var(--de)); } 70% { transform: translateY(4%); } to { transform: translateY(0); } }
@keyframes jeupop { from { transform: scale(0.3); opacity: 0; } 70% { transform: scale(1.12); } to { transform: scale(1); opacity: 1; } }
@keyframes jeugagne { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.12) rotate(-4deg); } }
@keyframes jeubrille { 0%, 100% { box-shadow: 0 0 0 3px #fff, 0 0 0 6px rgba(255,255,255,0); } 50% { box-shadow: 0 0 0 3px #fff, 0 0 14px 6px rgba(255,255,255,0.9); } }
`

/** Les deux joueurs, au pied du médaillon de la carte de fin (le compagnon de la famille avec sa tête). */
function equipeDe(ids: [string, string], members: Member[]): [ReactNode, ReactNode] {
  const tete = (id: string) => {
    if (id === PANDA) return <TeteCompagnon key={id} taille={34} />
    const m = members.find((x) => x.id === id)
    return m ? <Avatar key={id} m={m} size={34} /> : <span key={id} className="block h-[34px] w-[34px] rounded-full bg-remplissage" />
  }
  return [tete(ids[0]), tete(ids[1])]
}

/** Ce que dit la carte de fin d'un duel (Puissance 4, morpion, memory) : vu par un joueur, ou par un proche qui regarde. */
function finDeDuel(g: Game, me: string, members: Member[]): { issue: IssueFin; titre: string; texte: string; art: string; gagnant?: 0 | 1; etoiles?: number; tuiles: TuileFin[]; conseil?: string } {
  const joue = g.p1 === me || g.p2 === me
  const [a, b] = joue ? [me, g.p1 === me ? g.p2 : g.p1] : [g.p1, g.p2]
  const nomB = nameOf(members, b, me)
  const nomA = joue ? 'Toi' : nameOf(members, a, me)
  const st = g.state as GridState | MemoryState
  const abandon = !!st.abandon
  const gagnant: 0 | 1 | undefined = g.winner === a ? 0 : g.winner === b ? 1 : undefined
  const art = GAMES[g.kind].art
  const regle = g.kind === 'puissance4' ? 'quatre pions' : 'trois symboles'
  // les chiffres de la partie : les coups joués (ou les paires de chacun), et sa durée
  const tuiles: TuileFin[] = []
  if (isMemory(st)) {
    const [sa, sb] = g.p1 === a ? st.score : [st.score[1], st.score[0]]
    tuiles.push({ icone: Layers, label: joue ? 'Tes paires' : `Paires de ${nomA}`, valeur: String(sa), or: sa > sb }, { icone: Layers, label: `Paires de ${nomB}`, valeur: String(sb), or: sb > sa })
  } else {
    tuiles.push({ icone: Hash, label: g.kind === 'puissance4' ? 'Pions posés' : 'Symboles posés', valeur: String(st.g.filter(Boolean).length) }, { icone: Timer, label: 'Durée', valeur: dureePartie(g.created_at, g.updated_at) })
  }
  if (abandon) {
    const parti = g.winner === a ? nomB : joue ? 'Tu' : nomA
    return { issue: 'arret', titre: parti === 'Tu' ? 'Partie arrêtée' : `${parti} a arrêté la partie`, texte: parti === 'Tu' ? 'Tu as arrêté la partie avant la fin.' : g.winner === a && joue ? 'La victoire te revient.' : 'La partie s’est arrêtée avant la fin.', art, gagnant, tuiles }
  }
  if (!g.winner) {
    const texte = g.kind === 'memory' ? 'Autant de paires chacun : quelle mémoire !' : g.kind === 'puissance4' ? 'La grille est pleine, et personne n’a aligné quatre pions.' : 'Toutes les cases sont prises, sans alignement.'
    return { issue: 'egal', titre: 'Égalité !', texte, art, tuiles }
  }
  const etoiles = 2
  if (!joue) {
    const nomG = gagnant === 0 ? nomA : nomB
    return { issue: 'gagne', titre: `${nomG} a gagné !`, texte: g.kind === 'memory' ? `${nomG} a trouvé le plus de paires.` : `${nomG} a aligné ${regle} en premier.`, art, gagnant, etoiles, tuiles }
  }
  if (gagnant === 0) {
    return { issue: 'gagne', titre: 'Victoire !', texte: g.kind === 'memory' ? 'Tu as trouvé le plus de paires !' : `${regle.charAt(0).toUpperCase()}${regle.slice(1)} alignés : bien joué !`, art, gagnant, etoiles, tuiles }
  }
  const conseil = g.kind === 'puissance4' ? 'Astuce : garde la colonne du milieu, elle compte dans le plus d’alignements.' : g.kind === 'morpion' ? 'Astuce : commence par le centre, il compte dans quatre alignements.' : 'Astuce : retiens bien les cartes que l’autre retourne.'
  return { issue: 'perdu', titre: `${nomB} a gagné !`, texte: g.kind === 'memory' ? `${nomB} a trouvé plus de paires que toi.` : `${nomB} a aligné ${regle} juste avant toi.`, art, gagnant, etoiles, tuiles, conseil }
}

function GameView({ game: g, onClose, onRematch, onOpen }: { game: Game; onClose: () => void; onRematch: (k: GameKind, against?: string) => void; onOpen: (id: string) => void }) {
  const { state, api, run, reload, toast } = useHome()
  const { members, me } = state
  const [busy, setBusy] = useState(false)
  // au memory, la carte touchée commence à se retourner tout de suite (la photo arrive avec la réponse)
  const [attente, setAttente] = useState<number | null>(null)
  const relance = useRef(false)
  const playing = [g.p1, g.p2].includes(me.id)
  const myTurn = g.status === 'en_cours' && g.turn === me.id
  const finiAuDebut = useRef(g.status === 'fini') // les confettis, seulement pour une victoire qu'on vient de vivre
  const [fete, setFete] = useState(false)
  // la carte de fin (carteFin.tsx) : ouverte, ou effacée pour regarder le plateau ; elle arrive juste après le dernier
  // coup (le temps de voir l'alignement), ou tout de suite quand on rouvre une partie finie
  const [carte, setCarte] = useState<'carte' | 'plateau' | null>(g.status === 'fini' ? 'carte' : null)
  const partieVue = useRef(g.id)
  useEffect(() => {
    if (partieVue.current === g.id) return
    partieVue.current = g.id
    setCarte(g.status === 'fini' ? 'carte' : null)
  }, [g.id, g.status])
  const p1 = members.find((m) => m.id === g.p1)
  const p2 = members.find((m) => m.id === g.p2)
  const mem = isMemory(g.state) ? g.state : null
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
      window.setTimeout(() => setCarte((c) => c ?? 'carte'), 1100)
      // gagné pour de vrai (pas l'autre qui abandonne) : Panda fait sa danse de victoire, avec le carillon
      if (g.winner === me.id && !(g.state as GridState).abandon) setFete(true)
      else if (g.winner === me.id) {
        success()
        jouer('etoiles')
      }
    } else jouer('geste-mot', 0.5)
  }, [g.updated_at, g.status, g.winner, g.state, me.id])

  const move = async (m: number) => {
    if (!myTurn || busy) return
    tap()
    setBusy(true)
    if (mem) setAttente(m)
    try {
      await api.playGame(g, m)
      await reload()
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      setBusy(false)
      setAttente(null)
    }
  }
  // une seule revanche, même touchée deux fois très vite
  const rematch = async () => {
    if (relance.current) return
    const other = g.p1 === me.id ? g.p2 : g.p1
    // au memory, on choisit de nouvelles photos
    if (g.kind === 'memory') return onRematch('memory', other)
    relance.current = true
    setBusy(true)
    try {
      const id = await api.startGame(state.family.id, other, g.kind)
      inviterDansSalle(api, state.family.id, me.id, [other], id, GAMES[g.kind].name)
      await reload()
      onOpen(id)
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      relance.current = false
      setBusy(false)
    }
  }

  const chip = (m: Member | undefined, side: 1 | 2) => {
    const turn = g.status === 'en_cours' && g.turn === m?.id
    const score = mem ? mem.score[side - 1] : null
    const fini = g.status === 'fini'
    const gagne = fini && !!m && g.winner === m.id
    return (
      <div className="game-player" data-active={turn} data-fini={fini} data-winner={gagne} style={{ '--player-accent': color(side) } as CSSProperties}>
        {m && <Avatar m={m} size={36} />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sous font-semibold">{m ? (m.id === me.id ? 'Toi' : m.display_name) : 'Un proche'}</span>
          <span className="flex items-center gap-1 text-mini text-brume">
            {g.kind === 'morpion' ? (side === 1 ? <Heart size={11} fill={P1} color={P1} /> : <Star size={11} fill={P2} color={P2} />) : <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color(side) }} />}
            {score != null ? `${score} paire${score > 1 ? 's' : ''}` : turn ? (m?.id === me.id ? 'À toi de jouer' : 'Réfléchit…') : fini ? (gagne ? 'Victoire' : g.winner ? 'Bien joué' : 'Égalité') : 'Attend'}
          </span>
        </span>
        {gagne && <Crown size={18} strokeWidth={2.4} className="shrink-0 text-[#E6A800]" fill="#FFD766" aria-hidden="true" />}
      </div>
    )
  }

  return (
    <Page title={GAMES[g.kind].name} back="Jeux" onClose={onClose} scrollKey={g.id} compact jeu soleil={soleilDe(g.kind)}
      // abandonner, en haut à droite : le plateau garde toute la place (tout tient dans l'écran)
      // et les étoiles de la maison : la victoire y vole (Elisa, 19 déc.)
      trailing={<><CompteurEtoiles jeu />{g.status === 'en_cours' && playing ? (
        // un drapeau (la question suit, en toutes lettres) : le nom du jeu tient dans la barre (« Puissanc… », 19 déc.)
        <button type="button" aria-label="Abandonner la partie" className="jeu-barre-bouton w-10 justify-center" onClick={async () => {
          tap()
          if (await confirmer({ title: 'Abandonner la partie ?', message: 'L’autre joueur gagne.', confirm: 'Abandonner', destructive: true, jeu: true, icone: <Flag strokeWidth={2.6} /> })) await run((a) => a.quitGame(g.id))
        }}><Flag size={18} strokeWidth={2.6} /></button>
      ) : null}</>}>
      <style>{JEUX_CSS}</style>
      <GamePresentation kind={g.kind}>
        <GameStatus art={GAMES[g.kind].art} status={statusLine(g, members, me.id)} active={myTurn} finished={g.status === 'fini'} extra={playing ? <ReactionsJeu session={g.id} /> : undefined} />
        <div className="game-players">
          {chip(p1, 1)}
          {chip(p2, 2)}
        </div>
        {playing && g.status === 'en_cours' && <SalleEtat partie={g.id} nom={GAMES[g.kind].name} joueurs={[g.p1, g.p2]} presents={presents} />}
        <LigneSous>
          {g.status === 'en_cours' && playing && !myTurn ? (autreLa ? `${nomAutre} réfléchit…` : `${nomAutre} jouera dès son arrivée.`) : ''}
        </LigneSous>
        {g.status === 'fini' && g.winner === me.id && !(g.state as GridState).abandon && !finiAuDebut.current && <Confettis />}
        {fete && (
          <VictoirePanda
            prenom={me.display_name.split(' ')[0]}
            titre={
              <>
                Tu as <em>gagné</em> !
              </>
            }
            etoiles={2}
            onClose={() => setFete(false)}
            onRevanche={playing ? () => (setFete(false), void rematch()) : undefined}
          />
        )}

        <div className="game-table relative">
          {attendre && (
            <div className="salle-attente" role="status">
              <span className="salle-attente-points" aria-hidden="true"><i /><i /><i /></span>
              <p className="font-rond text-titre3">On attend {nomAutre}</p>
              <p className="text-note">La partie commence dès que {nomAutre} te rejoint.</p>
              <button type="button" className="presse mt-1 min-h-11 px-3 text-note font-bold underline underline-offset-2" onClick={() => { tap(); setSansAttendre(true) }}>
                Jouer mon coup sans attendre
              </button>
            </div>
          )}
          {myTurn && g.kind !== 'memory' && (
            <p className="mb-3 text-center text-note text-brume">{g.kind === 'puissance4' ? 'Glisse le doigt sur une colonne, lâche pour déposer ton jeton.' : 'Choisis une case pour poser ton symbole.'}</p>
          )}
          {g.kind === 'puissance4' && <Puissance4 st={g.state as GridState} side={g.p1 === me.id ? 1 : 2} canPlay={myTurn && !busy} onPlay={(c) => void move(c)} />}
          {g.kind === 'morpion' && <Morpion st={g.state as GridState} side={g.p1 === me.id ? 1 : 2} canPlay={myTurn && !busy} onPlay={(i) => void move(i)} />}
          {mem && <Memory st={mem} photos={g.photos ?? []} attente={attente} canPlay={myTurn && !busy} onPlay={(i) => void move(i)} members={[p1, p2]} />}
        </div>

        {g.status === 'fini' && carte && !fete && (
          <CarteFin
            ouverte={carte === 'carte'}
            onOuvrir={() => setCarte('carte')}
            onVoir={() => setCarte('plateau')}
            {...finDeDuel(g, me.id, members)}
            equipe={equipeDe(playing ? [me.id, autre] : [g.p1, g.p2], members)}
            principal={playing ? { label: 'Revanche', icone: 'revanche', onClick: () => void rematch(), disabled: busy } : undefined}
            onQuitter={onClose}
          />
        )}
        {!playing && <p className="mx-8 mt-4 text-center text-note text-brume">Tu regardes la partie : encourage-les !</p>}
      </GamePresentation>
    </Page>
  )
}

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
      <div className="mb-1.5 grid h-9 px-2.5" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }} aria-hidden="true">
        {Array.from({ length: COLS }, (_, c) => (
          <span key={c} className="flex items-center justify-center">
            {canPlay && vise === c && <span className="p4-tenu block h-7 w-7 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #fff9 0, transparent 38%), ${color(side)}` }} />}
          </span>
        ))}
      </div>
      <div ref={plateau} className="relative rounded-[26px] p-2.5" style={{ background: 'linear-gradient(160deg, #A08BF0, #7A5AE0)', border: '3px solid #111', boxShadow: '4px 5px 0 #111, inset 0 2px 0 rgba(255,255,255,0.35)' }}>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
          {st.g.map((v, i) => {
            const row = Math.floor(i / COLS)
            const col = i % COLS
            const win = st.line?.includes(i)
            const last = st.last === i
            const style: CSSProperties = v
              ? {
                  background: `radial-gradient(circle at 35% 30%, #fff8 0, transparent 38%), ${color(v)}`,
                  boxShadow: win ? undefined : 'inset 0 -3px 0 rgba(0,0,0,0.12)',
                  opacity: st.line && !win ? 0.42 : 1,
                  transition: 'opacity 0.4s',
                  animation: [last ? 'p4tombe 0.45s cubic-bezier(.3,.6,.4,1)' : '', win ? 'jeubrille 1.4s ease-in-out infinite' : ''].filter(Boolean).join(', ') || undefined,
                  ['--de' as string]: `-${(row + 1) * 115}%`,
                }
              : {
                  // la case où le jeton va tomber s'éclaire à sa couleur ; la colonne visée, un peu
                  background: i === cible ? 'rgba(255,255,255,0.5)' : vise === col && canPlay ? 'rgba(255,255,255,0.2)' : 'rgba(40,20,110,0.35)',
                  boxShadow: i === cible ? `inset 0 0 0 2.5px ${color(side)}` : 'inset 0 3px 6px rgba(0,0,0,0.25)',
                  transition: 'background 0.12s ease',
                }
            return <span key={i} className="block aspect-square rounded-full" style={style} />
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
    <div className="morpion-cadre mx-auto grid max-w-[340px] grid-cols-3 gap-2 rounded-[26px] p-2.5" style={{ background: '#BFE6D2', border: '3px solid #111', boxShadow: '4px 5px 0 #111' }}>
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
            style={{ background: win ? 'linear-gradient(150deg, #FFF3C4, #FFE08A)' : '#FFF8EC', boxShadow: win ? '0 0 0 3px #fff, 0 0 18px rgba(255,255,255,0.9)' : 'inset 0 -3px 0 rgba(0,0,0,0.06)', transition: 'background 0.4s' }}
          >
            {v !== 0 && (
              <span className="block" style={{ animation: win ? 'jeugagne 1.3s ease-in-out infinite' : st.last === i ? 'jeupop 0.35s ease-out' : undefined, opacity: st.line && !win ? 0.38 : 1, transition: 'opacity 0.4s' }}>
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

function Memory({ st, photos, attente, canPlay, onPlay, members }: { st: MemoryState; photos: (string | null)[]; attente: number | null; canPlay: boolean; onPlay: (i: number) => void; members: (Member | undefined)[] }) {
  const cols = 4
  return (
    <div className="mx-auto grid max-w-[420px] gap-2" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {st.found.map((card, i) => {
        const open = st.open.find((o) => o.i === i)
        const face = card ? card.f : open ? open.f : null
        const who = card ? members[card.p - 1] : null
        return (
          <button
            key={i}
            disabled={!canPlay || !!card || !!(open && st.open.length === 1) || attente === i}
            onClick={() => onPlay(i)}
            aria-label={face != null ? `Carte retournée ${i + 1}` : `Carte ${i + 1}`}
            data-face={face != null}
            data-attente={attente === i && face == null}
            className="memo-carte presse relative aspect-3/4 rounded-[14px] disabled:cursor-default"
            style={{
              boxShadow: open && !card ? `0 0 0 3px ${color(st.open.length === 2 && st.open[0].f !== st.open[1].f ? 1 : 2)}` : '0 4px 10px rgba(60,40,140,0.18)',
              opacity: card ? 0.92 : 1,
            }}
          >
            {/* une vraie carte : le dos au panda, la photo de l'autre côté, qui se retourne */}
            <span className="memo-in">
              <span className="memo-dos" style={{ background: 'linear-gradient(150deg, #B9A6F5, #7A5AE0)', boxShadow: 'inset 0 -3px 0 rgba(60,30,150,0.35), inset 0 1px 0 rgba(255,255,255,0.35)' }}>
                <img src="./panda.webp" alt="" className="h-[46%] w-[46%] rounded-[10px] opacity-90 shadow-sm" />
              </span>
              <span className="memo-face">{face != null && <img src={photos[face] ?? ''} alt="" className="h-full w-full object-cover" />}</span>
            </span>
            {who && (
              <span className="absolute bottom-1 right-1 rounded-full ring-2 ring-white">
                <Avatar m={who} size={22} />
              </span>
            )}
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
          {turns.length ? `${turns.length} partie${turns.length > 1 ? 's' : ''} t’attend${turns.length > 1 ? 'ent' : ''}` : live ? `${live} partie${live > 1 ? 's' : ''} en cours` : 'Mot mystère, bataille navale, Qui de nous ?…'}
        </span>
      </span>
      {turns.length > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-rouge px-1.5 text-mini font-bold text-white">{turns.length}</span>}
    </button>
  )
}
