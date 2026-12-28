import { useSortieJeu } from './sortieJeu'
import { Crown } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { compagnonJeu } from '../lib/compagnonJeu'
import { select, success, tap } from '../lib/haptic'
import { applyMove, botMorpion, botPuissance4, GAMES, newState, type GridState, type Side } from '../lib/jeux'
import { BN, flotte, PANDA, PARTIES, type BatailleState, type Secret } from '../lib/parties'
import { jouer } from '../lib/sons'
import { useHome } from '../lib/store'
import type { Partie } from '../lib/types'
import { GamePresentation, GameStatus, placeNette, soleilDe } from './gamePresentation'
import { ConsigneDuel, JEUX_CSS, Morpion, nomDuCamp, Puissance4, SigneCamp } from './jeux'
import { aFlot, Bataille, PARTIES_CSS } from './parties'
import { TeteCompagnon } from './teteCompagnon'
import { CarteFin } from './carteFin'
import { SeriePetite } from './serie'
import { bandeauBataille, ligneDuPlateau } from '../lib/tourDeJeu'
import { Avatar, Confettis, Page } from './ui'
import { duelGarde, garderDuel, mettreEnPause, pauseDuel } from '../lib/repriseJeu'

// Jouer seul contre le compagnon de la famille (Elisa, 21 déc. : « Puissance 4, morpion, bataille navale peuvent se
// jouer avec Mochi également, et c'est pas Mochi mais l'animal de compagnie choisi, avec sa tête »). La partie se joue
// sur le téléphone, sans passer par la base : le compagnon réfléchit un instant, puis joue (les mêmes règles et le même
// plateau qu'à deux, lib/jeux.ts et la bataille de parties.tsx). Pas d'étoiles pour la maison : elles récompensent les
// parties entre proches.

const P1 = '#FF8A7A'
const P2 = '#FFC93C'
/** le temps que le compagnon « réfléchit » avant de jouer */
const REFLEXION = [650, 1150] as const
const attente = () => REFLEXION[0] + Math.random() * (REFLEXION[1] - REFLEXION[0])

function Joueur({ moi, cote, actif, fini, gagne, ligne, signe, suite = 0 }: { suite?: number; moi: boolean; cote: 1 | 2; actif: boolean; fini: boolean; gagne: boolean; ligne: string; signe?: boolean }) {
  const { state } = useHome()
  const c = compagnonJeu()
  return (
    <div className="game-player" data-active={actif} data-fini={fini} data-winner={gagne} style={{ '--player-accent': cote === 1 ? P1 : P2 } as CSSProperties}>
      {moi ? <Avatar m={state.me} size={36} /> : <TeteCompagnon taille={36} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sous font-semibold">{moi ? 'Toi' : c.nom}</span>
        <span className="flex items-center gap-1 text-mini text-brume">
          {signe && <SigneCamp cote={cote} />}
          {ligne}
        </span>
      </span>
      {!fini && <SeriePetite n={suite} />}
      {gagne && <Crown size={18} strokeWidth={2.4} className="shrink-0 text-[#E6A800] max-[350px]:hidden" fill="#FFD766" aria-hidden="true" />}
    </div>
  )
}

/** Contre lui, une victoire ne rapporte pas d'étoile à la maison : on le dit, plutôt que de laisser un enfant l'attendre. */
const NOTE_COMPAGNON = 'Contre un proche, gagner rapporte 2 étoiles.'

// ───────── Puissance 4 et morpion ─────────

/** les victoires d'affilée : moi, le compagnon (une égalité remet tout à zéro) */
type Suite = [number, number]
const apres = (s: Suite, w: 1 | 2 | 0): Suite => [w === 1 ? s[0] + 1 : 0, w === 2 ? s[1] + 1 : 0]

type DuelGarde = { suite: Suite; manche: number; st: GridState; trait: Side; fin: Side | 0 | null; victoires: [number, number] }

export function DuelCompagnon({ kind, onClose, repris = false }: { kind: 'puissance4' | 'morpion'; onClose: () => void; /** l'appli est repartie de zéro : la partie reprend où elle en était (lib/repriseJeu.ts) */ repris?: boolean }) {
  const { state } = useHome()
  const [garde] = useState(() => (repris ? duelGarde<DuelGarde>(kind) : null) ?? pauseDuel<DuelGarde>(state, kind))
  const c = compagnonJeu()
  // à chaque revanche, celui qui commence change (on commence la première)
  const [manche, setManche] = useState(garde?.manche ?? 0)
  const [st, setSt] = useState<GridState>(() => garde?.st ?? (newState(kind) as GridState))
  const [trait, setTrait] = useState<Side>(garde?.trait ?? 1)
  const [fin, setFin] = useState<Side | 0 | null>(garde?.fin ?? null)
  const [victoires, setVictoires] = useState<[number, number]>(garde?.victoires ?? [0, 0])
  const [suite, setSuite] = useState<Suite>(garde?.suite ?? [0, 0])
  const [vide, setVide] = useState(false)
  const enCours = fin === null
  const sauvegarde = () => ({ suite, manche, st, trait, fin, victoires } satisfies DuelGarde)
  useEffect(() => {
    const etat = sauvegarde()
    garderDuel(kind, etat)
    if (!enCours) mettreEnPause(state, kind, null)
    else if (pauseDuel(state, kind)) mettreEnPause(state, kind, etat)
  }, [kind, suite, manche, st, trait, fin, victoires])
  const sortie = useSortieJeu(onClose, enCours ? {
    message: 'Reprends sur ce téléphone quand tu veux. Si tu quittes, cette partie sera effacée.',
    garder: () => mettreEnPause(state, kind, sauvegarde()),
    quitter: () => mettreEnPause(state, kind, null),
  } : undefined)
  // la carte de fin (carteFin.tsx), juste après le dernier coup, le temps de voir l'alignement
  const [carte, setCarte] = useState(false)
  useEffect(() => {
    if (fin === null) return setCarte(false)
    const t = window.setTimeout(() => setCarte(true), 1000)
    return () => window.clearTimeout(t)
  }, [fin])
  const aMoi = enCours && trait === 1

  const coup = (side: Side, m: number) => {
    let r: ReturnType<typeof applyMove>
    try {
      r = applyMove(kind, st, side, m)
    } catch {
      return
    }
    setSt(r.state as GridState)
    if (r.next === 'end') {
      const w = r.winner
      setFin(w)
      setSuite((s) => apres(s, w ?? 0))
      if (w) setVictoires((v) => (w === 1 ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]))
      if (w === 1) { success(); jouer('etoiles') }
      else jouer('geste-mot', 0.5)
    } else {
      setTrait(side === 1 ? 2 : 1)
      if (side === 2) jouer('geste-mot', 0.5)
    }
  }
  // le compagnon joue quand vient son tour
  useEffect(() => {
    if (sortie.visible || !enCours || trait !== 2) return
    const t = window.setTimeout(() => coup(2, kind === 'puissance4' ? botPuissance4(st.g, 2) : botMorpion(st.g, 2)), attente())
    return () => window.clearTimeout(t)
  }, [trait, enCours, st.g, kind, sortie.visible]) // eslint-disable-line react-hooks/exhaustive-deps

  const jouerMonCoup = (m: number) => {
    if (!aMoi) return
    tap()
    coup(1, m)
  }
  const revanche = async () => {
    if (vide) return
    select()
    setVide(true)
    await placeNette()
    setVide(false)
    setCarte(false)
    const n = manche + 1
    setManche(n)
    setSt(newState(kind) as GridState)
    setFin(null)
    setTrait(n % 2 === 0 ? 1 : 2)
  }
  const statut = fin === null ? (aMoi ? 'À toi de jouer' : `${c.nom} réfléchit…`) : fin === 1 ? 'Tu as gagné !' : fin === 2 ? `${c.nom} a gagné !` : 'Égalité !'
  // sous les prénoms : le signe de chacun, et le score dès qu'il y a eu une revanche (le tour se lit dans le bandeau)
  const ligne = (cote: Side) => (fin !== null || victoires[0] + victoires[1] > 0 ? `Score : ${victoires[cote - 1]}` : nomDuCamp(cote))
  const coupDAvant = !enCours ? '' : ligneDuPlateau(kind, { dernier: st.last, aMoi, joue: true, nomTour: c.nom, nomAvant: c.nom })

  return (
    <>
    <Page croixJeu title={GAMES[kind].name} onClose={sortie.demander} compact jeu soleil={soleilDe(kind)}>
      <style>{JEUX_CSS}</style>
      <GamePresentation kind={kind} vide={vide}>
        <GameStatus art={GAMES[kind].art} status={statut} detail={coupDAvant} active={aMoi} finished={fin !== null} />
        <div className="game-players">
          <Joueur moi cote={1} actif={enCours && trait === 1} fini={fin !== null} gagne={fin === 1} ligne={ligne(1)} suite={suite[0]} signe />
          <Joueur moi={false} cote={2} actif={enCours && trait === 2} fini={fin !== null} gagne={fin === 2} ligne={ligne(2)} suite={suite[1]} signe />
        </div>
        {fin === 1 && <Confettis />}
        <div className="game-table relative">
          {/* la même place à chaque tour : le plateau ne bouge plus quand le compagnon joue */}
          <ConsigneDuel texte={coupDAvant} qui={<TeteCompagnon taille={44} />} />
          {kind === 'puissance4' && <Puissance4 st={st} side={1} canPlay={aMoi} onPlay={jouerMonCoup} />}
          {kind === 'morpion' && <Morpion st={st} side={1} canPlay={aMoi} onPlay={jouerMonCoup} />}
        </div>
        {fin !== null && carte && (
          <CarteFin autresJeux={onClose}
            issue={fin === 1 ? 'gagne' : fin === 2 ? 'perdu' : 'egal'}
            titre={fin === 1 ? 'Bravo, gagné !' : fin === 2 ? `${c.nom} a gagné !` : 'Égalité !'}
            texte={fin === 1 ? `${kind === 'puissance4' ? 'Quatre jetons' : 'Trois symboles'} alignés.` : fin === 2 ? `${kind === 'puissance4' ? 'Quatre jetons' : 'Trois symboles'} alignés. Bien joué quand même !` : kind === 'puissance4' ? 'La grille est pleine, sans quatre jetons alignés.' : 'Toutes les cases sont prises, sans alignement.'}
            note={fin === 1 ? NOTE_COMPAGNON : undefined}
            serie={suite[0]}
            revanche={{ label: 'Rejouer', onClick: () => void revanche() }}
          />
        )}
      </GamePresentation>
    </Page>
    {sortie.question}
    </>
  )
}

// ───────── Bataille navale ─────────

const vide = () => Array.from({ length: BN * BN }, () => 0)

/** où tire le compagnon : à côté d'un bateau touché mais pas coulé, sinon une case sur deux, au hasard */
function tirDuCompagnon(plateau: number[], coules: number[][]): number {
  const coule = new Set(coules.flat())
  const libres = plateau.flatMap((v, i) => (v ? [] : [i]))
  const autour = plateau
    .flatMap((v, i) => (v === 2 && !coule.has(i) ? [i - BN, i + BN, i % BN ? i - 1 : -1, i % BN < BN - 1 ? i + 1 : -1] : []))
    .filter((x) => x >= 0 && x < BN * BN && !plateau[x])
  const damier = libres.filter((i) => (Math.floor(i / BN) + (i % BN)) % 2 === 0)
  const choix = autour.length ? autour : damier.length ? damier : libres
  return choix[Math.floor(Math.random() * choix.length)]
}

/** un tir sur un plateau : dans l'eau, touché ou coulé ; et si toute la flotte est au fond */
function tirer(plateau: number[], coules: number[][], fl: number[][], c: number) {
  const b = [...plateau]
  const vise = fl.find((x) => x.includes(c))
  b[c] = vise ? 2 : 1
  const s = [...coules]
  let r: 'eau' | 'touche' | 'coule' = vise ? 'touche' : 'eau'
  if (vise && vise.every((x) => b[x] === 2)) {
    r = 'coule'
    s.push(vise)
  }
  return { b, s, r, gagne: s.length === fl.length }
}

type BatailleGardee = { suite: Suite; s: BatailleState; mienne: number[][]; sienne: number[][]; trait: string; gagnant: string | null; victoires: [number, number] }

export function BatailleCompagnon({ onClose, repris = false }: { onClose: () => void; repris?: boolean }) {
  const { state } = useHome()
  const [garde] = useState(() => (repris ? duelGarde<BatailleGardee>('bataille') : null) ?? pauseDuel<BatailleGardee>(state, 'bataille'))
  const me = state.me
  const c = compagnonJeu()
  const debut = () => ({ phase: 'placement', pret: [false, true], b1: vide(), b2: vide(), s1: [], s2: [] }) as BatailleState
  const [s, setS] = useState<BatailleState>(() => garde?.s ?? debut())
  const [mienne, setMienne] = useState<number[][]>(() => garde?.mienne ?? flotte())
  const sienne = useRef<number[][]>(garde?.sienne ?? flotte())
  const [trait, setTrait] = useState<string>(garde?.trait ?? me.id)
  const [gagnant, setGagnant] = useState<string | null>(garde?.gagnant ?? null)
  // les parties d'affilée, comme au Puissance 4
  const [victoires, setVictoires] = useState<[number, number]>(garde?.victoires ?? [0, 0])
  const [bulle, setBulle] = useState<string | null>(null)
  // le temps de voir où tombe mon tir, avant que le compagnon vise : pas de second tir
  const [occupe, setOccupe] = useState(false)
  const [suite, setSuite] = useState<Suite>(garde?.suite ?? [0, 0])
  const [part, setPart] = useState(false)
  const finir = (qui: string) => {
    setGagnant(qui)
    setSuite((x) => apres(x, qui === me.id ? 1 : 2))
    setVictoires((v) => (qui === me.id ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]))
  }
  // (mon tir est parti : c'est déjà à lui, même si l'appli s'arrête pendant qu'on regarde où il tombe)
  const enCours = gagnant === null
  const sauvegarde = () => ({ suite, s, mienne, sienne: sienne.current, trait: s.dernier?.par === 2 ? me.id : occupe ? PANDA : trait, gagnant, victoires } satisfies BatailleGardee)
  useEffect(() => {
    const etat = sauvegarde()
    garderDuel('bataille', etat)
    if (!enCours) mettreEnPause(state, 'bataille', null)
    else if (pauseDuel(state, 'bataille')) mettreEnPause(state, 'bataille', etat)
  }, [suite, s, mienne, trait, occupe, gagnant, victoires])
  const sortie = useSortieJeu(onClose, enCours ? {
    message: 'Reprends sur ce téléphone quand tu veux. Si tu quittes, cette partie sera effacée.',
    garder: () => mettreEnPause(state, 'bataille', sauvegarde()),
    quitter: () => mettreEnPause(state, 'bataille', null),
  } : undefined)
  const [carte, setCarte] = useState(false)
  useEffect(() => {
    if (gagnant === null) return setCarte(false)
    const t = window.setTimeout(() => setCarte(true), 1300)
    return () => window.clearTimeout(t)
  }, [gagnant])
  const dire = (t: string) => {
    setBulle(t)
    window.setTimeout(() => setBulle((b) => (b === t ? null : b)), 1600)
  }
  const p: Partie = {
    id: 'compagnon', family_id: state.family.id, kind: 'bataille', players: [me.id, PANDA], turn: enCours ? (s.phase === 'tirs' ? trait : null) : null,
    status: enCours ? 'en_cours' : 'fini', winner: gagnant, state: s, created_at: '', updated_at: '',
  }
  const sec: Secret = { flotte: mienne }

  // mes coups : mélanger, prêt, tirer sur sa flotte
  const act = async (a: Record<string, unknown>): Promise<Record<string, unknown> | null> => {
    if (a.t === 'melanger' && s.phase === 'placement') {
      const f = flotte()
      setMienne(f)
      return { flotte: f }
    }
    if (a.t === 'pret' && s.phase === 'placement') {
      setS((x) => ({ ...x, pret: [true, true], phase: 'tirs' }))
      setTrait(me.id)
      return {}
    }
    if (a.t === 'tir' && s.phase === 'tirs' && trait === me.id && enCours && !occupe) {
      const cell = Number(a.c)
      if (!(cell >= 0 && cell < BN * BN) || s.b2[cell]) return null
      const t = tirer(s.b2, s.s2, sienne.current, cell)
      setS((x) => ({ ...x, b2: t.b, s2: t.s, dernier: { c: cell, par: 1 } }))
      if (t.gagne) {
        finir(me.id)
        success()
        jouer('etoiles')
      } else {
        setOccupe(true)
        window.setTimeout(() => { setOccupe(false); setTrait(PANDA) }, 750)
      }
      return { r: t.r, gagne: t.gagne }
    }
    return null
  }
  // le compagnon vise ma flotte, tire, et me rend la main après avoir laissé voir son tir
  useEffect(() => {
    if (sortie.visible || !enCours || s.phase !== 'tirs' || trait !== PANDA || s.dernier?.par === 2) return
    const t1 = window.setTimeout(() => {
      const cell = tirDuCompagnon(s.b1, s.s1)
      const t = tirer(s.b1, s.s1, mienne, cell)
      setS((x) => ({ ...x, b1: t.b, s1: t.s, dernier: { c: cell, par: 2 } }))
      if (t.r === 'coule') { jouer('geste-courage', 0.6); dire(`${c.nom} a coulé un bateau !`) }
      else if (t.r === 'touche') { jouer('geste-coeur', 0.5); dire(`${c.nom} a touché !`) }
      else { jouer('arrosage', 0.4); dire('Dans l’eau !') }
      if (t.gagne) finir(PANDA)
      else window.setTimeout(() => setTrait(me.id), 1100)
    }, attente() + 300)
    return () => window.clearTimeout(t1)
  }, [trait, enCours, s.phase, sortie.visible]) // eslint-disable-line react-hooks/exhaustive-deps

  const rejouer = async () => {
    if (part) return
    select()
    setPart(true)
    await placeNette()
    setPart(false)
    setCarte(false)
    setS(debut())
    setMienne(flotte())
    sienne.current = flotte()
    setTrait(me.id)
    setGagnant(null)
    setOccupe(false)
  }
  const statut = s.phase === 'placement' ? 'Place tes bateaux' : !enCours ? (gagnant === me.id ? 'Tu as gagné !' : `${c.nom} a gagné !`) : bandeauBataille(trait === me.id, c.nom)
  const fini = !enCours
  return (
    <>
    <Page croixJeu title={PARTIES.bataille.name} onClose={sortie.demander} compact jeu soleil={soleilDe('bataille')}>
      <style>{PARTIES_CSS}</style>
      <GamePresentation kind="bataille" vide={part}>
        <GameStatus art={PARTIES.bataille.art} status={statut} active={enCours && (s.phase === 'placement' || trait === me.id)} finished={fini} />
        <div className="game-players">
          <Joueur moi cote={1} actif={enCours && s.phase === 'tirs' && trait === me.id} fini={fini} gagne={gagnant === me.id} ligne={fini ? `Score : ${victoires[0]}` : aFlot(s.s1.length)} suite={suite[0]} />
          <Joueur moi={false} cote={2} actif={enCours && s.phase === 'tirs' && trait === PANDA} fini={fini} gagne={gagnant === PANDA} ligne={fini ? `Score : ${victoires[1]}` : s.phase === 'placement' ? 'Prêt' : aFlot(s.s2.length)} suite={suite[1]} />
        </div>
        {gagnant === me.id && <Confettis />}
        <div className="game-table" data-neuf={victoires[0] + victoires[1] > 0 || undefined}>
          <Bataille p={p} sec={sec} me={me.id} members={state.members} busy={occupe} act={act} dire={dire} annonce={bulle} />
        </div>
        {fini && carte && (
          <CarteFin autresJeux={onClose}
            issue={gagnant === me.id ? 'gagne' : 'perdu'}
            titre={gagnant === me.id ? 'Bravo, gagné !' : `${c.nom} a gagné !`}
            texte={gagnant === me.id ? `Toute la flotte ${elideDe(c.nom)} est au fond !` : 'Tes 4 bateaux sont au fond. Bien joué quand même !'}
            note={gagnant === me.id ? NOTE_COMPAGNON : undefined}
            serie={suite[0]}
            revanche={{ label: 'Rejouer', onClick: () => void rejouer() }}
          />
        )}
      </GamePresentation>
    </Page>
    {sortie.question}
    </>
  )
}
