import { GamePresentation, GameStatus, GameTile } from './gamePresentation'
import { ChevronLeft, ChevronRight, Check, Crown, Heart, ImagePlus, Star, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { select, success, tap } from '../lib/haptic'
import { COLS, dropCell, GAMES, isMemory, MEMORY_MAX, MEMORY_MIN, ROWS, type GameKind, type GridState, type MemoryState } from '../lib/jeux'
import { jouer } from '../lib/sons'
import { useHome } from '../lib/store'
import { photosDe, type FamilyState, type Game, type Member, type Partie } from '../lib/types'
import { PortePage, PorteTuile } from './porte'
import { aMoi, PANDA, PARTIES, type PartieKind } from '../lib/parties'
import { MotCarte, MotPage } from './motmystere'
import { NewPartie, PartieView, statutPartie } from './parties'
import { ago, errorText } from '../lib/util'
import { EMOJIS, stickerImgUrl } from '../lib/stickers'
import { Avatar, Btn, confirmer, Confettis, LigneSous, Page, Segments, Sheet } from './ui'

// Jouer ensemble : Puissance 4, morpion et memory photos, contre un proche de la famille.
// On joue chacun son tour, quand on veut (la partie attend) ; si l'autre est là, ses coups arrivent en direct.

const P1 = '#FF8A7A' // corail : celui qui a invité
const P2 = '#FFC93C' // soleil : l'autre
const color = (side: number) => (side === 1 ? P1 : P2)

/** Les parties où c'est à moi de jouer. */
export const myTurns = (state: FamilyState): (Game | Partie)[] => [
  ...state.games.filter((g) => g.status === 'en_cours' && g.turn === state.me.id),
  ...state.parties.filter((p) => p.kind !== 'annee' && aMoi(p, state.me.id)),
]

const nameOf = (members: Member[], id: string | null, me: string) => (id === PANDA ? 'le panda' : id === me ? 'Toi' : (members.find((m) => m.id === id)?.display_name ?? 'Un proche'))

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
const A_DEUX: (GameKind | PartieKind)[] = ['puissance4', 'morpion', 'memory', 'bataille', 'dessin']
// (« Devine l'année » a été retiré : ses anciennes parties ne s'affichent plus.)
const EN_FAMILLE: PartieKind[] = ['tour', 'quidenous', 'telephone']
const meta = (k: GameKind | PartieKind) => (k in GAMES ? GAMES[k as GameKind] : PARTIES[k as PartieKind])

const PARTIES_PAR_PAGE = 5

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
  const [selection, setSelection] = useState(1)
  const parties = listes[filtre]
  const total = Math.max(1, Math.ceil(parties.length / PARTIES_PAR_PAGE))
  const page = Math.min(selection, total)
  useEffect(() => setSelection((courante) => Math.min(courante, total)), [total])
  const debut = (page - 1) * PARTIES_PAR_PAGE
  const bouton = 'presse grid h-11 w-11 place-items-center rounded-full text-teinte disabled:opacity-30'
  return (
    <section aria-labelledby="titre-mes-parties" className="mx-4 rounded-[20px] border border-[#d8e5d9] bg-[#edf4eb] px-0.5 pb-0.5 pt-3">
      <h2 id="titre-mes-parties" className="mb-2 px-3 font-rond text-titre3">Mes parties</h2>
      <div className="groupe border border-[#e4ebe5]">
        <div className="border-b border-trait p-2">
          <Segments
            value={filtre}
            onChange={(f) => { setFiltre(f); setSelection(1) }}
            options={FILTRES_PARTIES.map((f) => ({ key: f.id, label: listes[f.id].length ? `${f.label} · ${listes[f.id].length}` : f.label }))}
          />
        </div>
        <div>
          {parties.length > 0
            ? parties.slice(debut, debut + PARTIES_PAR_PAGE).map(ligne)
            : <p role="status" className="px-5 py-8 text-center text-note text-brume">{FILTRES_PARTIES.find((f) => f.id === filtre)?.vide}</p>}
        </div>
        {total > 1 && (
          <nav aria-label="Pages des parties" className="flex items-center justify-between border-t border-trait px-3 py-2">
            <button type="button" className={bouton} aria-label="Page précédente" disabled={page === 1} onClick={() => setSelection(page - 1)}>
              <ChevronLeft size={18} />
            </button>
            <span aria-live="polite" aria-atomic="true" className="text-mini font-semibold tabular-nums text-brume">Page {page} sur {total}</span>
            <button type="button" className={bouton} aria-label="Page suivante" disabled={page === total} onClick={() => setSelection(page + 1)}>
              <ChevronRight size={18} />
            </button>
          </nav>
        )}
      </div>
    </section>
  )
}

export function JeuxPage({ onClose, start }: { onClose: () => void; start?: string }) {
  const { state, run } = useHome()
  const [fermeture, setFermeture] = useState<string | null>(null)
  const { members, me } = state
  const [open, setOpen] = useState<string | null>(start ?? null)
  const [nouveau, setNouveau] = useState<{ k: GameKind; against?: string } | null>(null)
  const [nouvelle, setNouvelle] = useState<{ k: PartieKind; avec?: string[] } | null>(null)
  const [mot, setMot] = useState(start === 'mot')
  const [porte, setPorte] = useState(start === 'porte')
  const items: Item[] = [...state.games.map((g) => ({ t: 'g' as const, g })), ...state.parties.filter((p) => p.kind !== 'annee').map((p) => ({ t: 'p' as const, p }))].sort((a, b) =>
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
              if (y === PANDA) return <img key={y} src="./art/stickers/panda-heureux.webp" alt="" className="h-10 w-10 rounded-full bg-[#FFEDE2]" />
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
      onClick={() => {
        tap()
        if (k in GAMES) setNouveau({ k: k as GameKind })
        else setNouvelle({ k: k as PartieKind })
      }}
    />
  )

  return (
    <>
      {!partieOuverteDepuisMaison && (
        <Page title="Jouer ensemble" onClose={onClose}>
          {mine.length > 0 && <MesParties listes={{ jouer: aJouer, attente, terminees: finies }} ligne={row} />}
          <section className={mine.length ? 'mt-5' : ''} aria-labelledby="titre-choisir-jeu">
            <h2 id="titre-choisir-jeu" className="px-5 font-rond text-titre2">Choisir un jeu</h2>
            <h3 className="mx-5 mb-2 mt-3 text-sous font-extrabold text-brume">À deux</h3>
            <div className="jeux-grille mx-4">
              {A_DEUX.map(tuile)}
              <PorteTuile onOpen={() => setPorte(true)} />
            </div>
            <h3 className="mx-5 mb-2 mt-4 text-sous font-extrabold text-brume">En famille</h3>
            <div className="jeux-grille mx-4">{EN_FAMILLE.map(tuile)}</div>
          </section>
          <div className="mt-5"><MotCarte onOpen={() => setMot(true)} /></div>
          {group('Dans la famille', famille)}
        </Page>
      )}
      {game && <GameView game={game} onClose={quitterPartie} onRematch={(k, against) => setNouveau({ k, against })} onOpen={setOpen} />}
      {partie && <PartieView partie={partie} onClose={quitterPartie} onOpen={setOpen} onNouvelle={(k, avec) => setNouvelle({ k, avec })} />}
      {mot && <MotPage onClose={() => setMot(false)} />}
      {porte && <PortePage onClose={() => setPorte(false)} />}
      {nouveau && (
        <NewGame
          kind={nouveau.k}
          against={nouveau.against}
          onClose={() => setNouveau(null)}
          onStarted={(id) => {
            setNouveau(null)
            setOpen(id)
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

function NewGame({ kind, onClose, onStarted, against }: { kind: GameKind; onClose: () => void; onStarted: (id: string) => void; against?: string }) {
  const { state, api, reload, toast } = useHome()
  const { me, members } = state
  const players = members.filter((m) => m.user_id && m.id !== me.id)
  const [who, setWho] = useState<string | null>(against ?? (players.length === 1 ? players[0].id : null))
  const [picks, setPicks] = useState<Pick[]>([])
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const memory = kind === 'memory'
  // Les photos du fil et des albums (Elisa, 29 nov. : « ça doit être les photos du fil, album, ou + mon téléphone »),
  // les plus récentes d'abord
  const family = useMemo(() => {
    const fil = [...state.moments]
      .filter((m) => !m.reply_to && !m.hors_fil)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .flatMap((m) => photosDe(m))
    const albums = [...state.folderItems]
      .filter((i) => i.kind === 'photo')
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((i) => i.image_url)
    return [...new Set([...fil, ...albums].filter((u): u is string => !!u))].slice(0, 24)
  }, [state.moments, state.folderItems])
  useEffect(() => () => picks.forEach((p) => p.blob && URL.revokeObjectURL(p.url)), []) // eslint-disable-line react-hooks/exhaustive-deps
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
        if (!fini) setPicks((p) => (p.length ? p : [...dernieres, ...cartes.map((c, i) => ({ key: `emo-${choix[i]}`, url: URL.createObjectURL(c), blob: c }))]))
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
    setBusy(true)
    try {
      let blobs: Blob[] | undefined
      if (memory) blobs = await Promise.all(picks.map(async (p) => p.blob ?? (await (await fetch(p.url)).blob())))
      const id = await api.startGame(state.family.id, who, kind, blobs)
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
          {busy ? 'Un instant…' : !who ? 'Choisis un proche' : memory && picks.length < MEMORY_MIN ? `Encore ${MEMORY_MIN - picks.length} photo${MEMORY_MIN - picks.length > 1 ? 's' : ''}` : 'Lancer la partie'}
        </Btn>
      }
    >
      <p className="text-center text-sous text-brume">Contre qui ?</p>
      {players.length ? (
        <div className="no-bar rangee-persos mt-1.5 flex gap-4 overflow-x-auto px-2">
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
            {[...picks.filter((p) => p.blob), ...family.map((url) => ({ key: url, url }))].map((p) => {
              const on = picks.some((x) => x.key === p.key)
              return (
                <button key={p.key} onClick={() => toggle(p)} aria-pressed={on} className="presse relative aspect-square overflow-hidden rounded-[14px] bg-remplissage">
                  <img src={p.url} alt="" className="h-full w-full object-cover" />
                  {on && (
                    <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-teinte text-white shadow">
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
              setPicks((all) => [...all, ...files.slice(0, Math.max(0, MEMORY_MAX - all.length)).map((f) => ({ key: `${f.name}-${f.size}-${Math.random()}`, url: URL.createObjectURL(f), blob: f }))])
            }}
          />
        </>
      )}
    </Sheet>
  )
}

// ───────── Une partie ─────────

const CSS = `
@keyframes p4tombe { from { transform: translateY(var(--de)); } 70% { transform: translateY(4%); } to { transform: translateY(0); } }
@keyframes jeupop { from { transform: scale(0.3); opacity: 0; } 70% { transform: scale(1.12); } to { transform: scale(1); opacity: 1; } }
@keyframes jeugagne { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.12) rotate(-4deg); } }
@keyframes jeubrille { 0%, 100% { box-shadow: 0 0 0 3px #fff, 0 0 0 6px rgba(255,255,255,0); } 50% { box-shadow: 0 0 0 3px #fff, 0 0 14px 6px rgba(255,255,255,0.9); } }
`

function GameView({ game: g, onClose, onRematch, onOpen }: { game: Game; onClose: () => void; onRematch: (k: GameKind, against?: string) => void; onOpen: (id: string) => void }) {
  const { state, api, run, reload, toast } = useHome()
  const { members, me } = state
  const [busy, setBusy] = useState(false)
  const playing = [g.p1, g.p2].includes(me.id)
  const myTurn = g.status === 'en_cours' && g.turn === me.id
  const finiAuDebut = useRef(g.status === 'fini') // les confettis, seulement pour une victoire qu'on vient de vivre
  const p1 = members.find((m) => m.id === g.p1)
  const p2 = members.find((m) => m.id === g.p2)
  const mem = isMemory(g.state) ? g.state : null

  // Un coup de l'autre arrive : un petit « pop » ; une victoire : le carillon.
  const seen = useRef(g.updated_at)
  useEffect(() => {
    if (seen.current === g.updated_at) return
    seen.current = g.updated_at
    if (g.status === 'fini') {
      if (g.winner === me.id) {
        success()
        jouer('etoiles')
      }
    } else jouer('geste-mot', 0.5)
  }, [g.updated_at, g.status, g.winner, me.id])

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
  const rematch = async () => {
    const other = g.p1 === me.id ? g.p2 : g.p1
    // au memory, on choisit de nouvelles photos
    if (g.kind === 'memory') return onRematch('memory', other)
    try {
      const id = await api.startGame(state.family.id, other, g.kind)
      await reload()
      onOpen(id)
    } catch (e) {
      toast(errorText(e), 'err')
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
            {score != null ? `${score} paire${score > 1 ? 's' : ''}` : turn ? (m?.id === me.id ? 'À toi de jouer' : 'À son tour') : fini ? (gagne ? 'Victoire' : g.winner ? 'Bien joué' : 'Égalité') : 'En attente'}
          </span>
        </span>
        {gagne && <Crown size={18} strokeWidth={2.4} className="shrink-0 text-[#E6A800]" fill="#FFD766" aria-hidden="true" />}
      </div>
    )
  }

  return (
    <Page title={GAMES[g.kind].name} onClose={onClose} scrollKey={g.id}>
      <style>{CSS}</style>
      <GamePresentation kind={g.kind}>
        <GameStatus art={GAMES[g.kind].art} status={statusLine(g, members, me.id)} active={myTurn} finished={g.status === 'fini'} />
        <div className="game-players">
          {chip(p1, 1)}
          {chip(p2, 2)}
        </div>
        <LigneSous>
          {g.status === 'en_cours' && playing && !myTurn
            ? 'Pas besoin d’attendre ici : la partie te garde ta place.'
            : g.status === 'fini' && g.winner && !(g.state as GridState).abandon
              ? g.winner === me.id
                ? 'Bravo ! +2 étoiles pour la maison'
                : 'Bien joué ! La maison gagne quand même 2 étoiles'
              : g.status === 'fini' && !g.winner && !(g.state as GridState).abandon
                ? 'Belle partie !'
                : ''}
        </LigneSous>
        {g.status === 'fini' && g.winner === me.id && !(g.state as GridState).abandon && !finiAuDebut.current && <Confettis />}

        <div className="game-table">
          {myTurn && g.kind !== 'memory' && (
            <p className="mb-3 text-center text-note text-brume">{g.kind === 'puissance4' ? 'Choisis une colonne pour déposer ton jeton.' : 'Choisis une case pour poser ton symbole.'}</p>
          )}
          {g.kind === 'puissance4' && <Puissance4 st={g.state as GridState} canPlay={myTurn && !busy} onPlay={(c) => void move(c)} />}
          {g.kind === 'morpion' && <Morpion st={g.state as GridState} canPlay={myTurn && !busy} onPlay={(i) => void move(i)} />}
          {mem && <Memory st={mem} photos={g.photos ?? []} canPlay={myTurn && !busy} onPlay={(i) => void move(i)} members={[p1, p2]} />}
        </div>

        <div className="game-actions">
          {g.status === 'fini' && playing && <Btn onClick={() => void rematch()}>Revanche</Btn>}
          {g.status === 'fini' && (
            <Btn kind="gris" onClick={onClose}>
              Autres jeux
            </Btn>
          )}
          {g.status === 'en_cours' && playing && (
            <Btn
              className="game-quit"
              kind="gris"
              onClick={async () => {
                if (await confirmer({ title: 'Abandonner la partie ?', message: 'L’autre joueur gagne.', confirm: 'Abandonner', destructive: true })) await run((a) => a.quitGame(g.id))
              }}
            >
              Abandonner
            </Btn>
          )}
        </div>
        {!playing && <p className="mx-8 mt-4 text-center text-note text-brume">Tu regardes la partie : encourage-les !</p>}
      </GamePresentation>
    </Page>
  )
}

function Puissance4({ st, canPlay, onPlay }: { st: GridState; canPlay: boolean; onPlay: (col: number) => void }) {
  const [hover, setHover] = useState<number | null>(null)
  return (
    <div className="relative mx-auto max-w-[420px] rounded-[26px] p-2.5" style={{ background: 'linear-gradient(160deg, #A08BF0, #7A5AE0)', boxShadow: '0 10px 24px rgba(90,60,190,0.28), inset 0 2px 0 rgba(255,255,255,0.35)' }}>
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
            : { background: hover === col && canPlay ? 'rgba(255,255,255,0.55)' : 'rgba(40,20,110,0.35)', boxShadow: 'inset 0 3px 6px rgba(0,0,0,0.25)' }
          return <span key={i} className="block aspect-square rounded-full" style={style} />
        })}
      </div>
      {/* une colonne entière se touche */}
      <div className="absolute inset-2.5 grid" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {Array.from({ length: COLS }, (_, c) => (
          <button
            key={c}
            aria-label={`Colonne ${c + 1}`}
            disabled={!canPlay || dropCell(st.g, c) < 0}
            onPointerEnter={() => setHover(c)}
            onPointerLeave={() => setHover(null)}
            onClick={() => onPlay(c)}
            className="h-full w-full disabled:cursor-default"
          />
        ))}
      </div>
      <span className="sr-only">{ROWS} rangées</span>
    </div>
  )
}

function Morpion({ st, canPlay, onPlay }: { st: GridState; canPlay: boolean; onPlay: (cell: number) => void }) {
  return (
    <div className="mx-auto grid max-w-[340px] grid-cols-3 gap-2 rounded-[26px] p-2.5" style={{ background: '#BFE6D2', boxShadow: '0 10px 24px rgba(40,120,90,0.18)' }}>
      {st.g.map((v, i) => {
        const win = st.line?.includes(i)
        return (
          <button
            key={i}
            disabled={!canPlay || v !== 0}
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
          </button>
        )
      })}
    </div>
  )
}

function Memory({ st, photos, canPlay, onPlay, members }: { st: MemoryState; photos: (string | null)[]; canPlay: boolean; onPlay: (i: number) => void; members: (Member | undefined)[] }) {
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
            disabled={!canPlay || !!card || !!(open && st.open.length === 1)}
            onClick={() => onPlay(i)}
            aria-label={face != null ? `Carte retournée ${i + 1}` : `Carte ${i + 1}`}
            className="presse relative aspect-[3/4] overflow-hidden rounded-[14px] disabled:cursor-default"
            style={{
              background: face != null ? '#fff' : 'linear-gradient(150deg, #B9A6F5, #7A5AE0)',
              boxShadow: open && !card ? `0 0 0 3px ${color(st.open.length === 2 && st.open[0].f !== st.open[1].f ? 1 : 2)}` : '0 4px 10px rgba(60,40,140,0.18)',
              opacity: card ? 0.92 : 1,
            }}
          >
            {face != null ? (
              <img src={photos[face] ?? ''} alt="" className="h-full w-full object-cover" style={{ animation: open ? 'jeupop 0.3s ease-out' : undefined }} />
            ) : (
              <span className="flex h-full w-full items-center justify-center">
                <img src="./panda.webp" alt="" className="h-[46%] w-[46%] rounded-[10px] opacity-90 shadow" />
              </span>
            )}
            {who && (
              <span className="absolute bottom-1 right-1">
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
  const live = state.games.filter((g) => g.status === 'en_cours' && [g.p1, g.p2].includes(state.me.id)).length + state.parties.filter((p) => p.status === 'en_cours' && p.players.includes(state.me.id)).length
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
