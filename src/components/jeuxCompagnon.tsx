import { Crown, Crosshair, Hash, Heart, Star, Target, Trophy } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { compagnonJeu } from '../lib/compagnonJeu'
import { select, success, tap } from '../lib/haptic'
import { applyMove, botMorpion, botPuissance4, GAMES, newState, type GridState, type Side } from '../lib/jeux'
import { BN, flotte, PANDA, PARTIES, type BatailleState, type Secret } from '../lib/parties'
import { jouer } from '../lib/sons'
import { useHome } from '../lib/store'
import type { Partie } from '../lib/types'
import { GamePresentation, GameStatus, soleilDe } from './gamePresentation'
import { JEUX_CSS, Morpion, Puissance4 } from './jeux'
import { Bataille, PARTIES_CSS } from './parties'
import { TeteCompagnon } from './teteCompagnon'
import { CarteFin } from './carteFin'
import { Avatar, Confettis, LigneSous, Page } from './ui'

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

function Joueur({ moi, cote, actif, fini, gagne, ligne, symbole }: { moi: boolean; cote: 1 | 2; actif: boolean; fini: boolean; gagne: boolean; ligne: string; symbole?: 'morpion' | 'pion' }) {
  const { state } = useHome()
  const c = compagnonJeu()
  return (
    <div className="game-player" data-active={actif} data-fini={fini} data-winner={gagne} style={{ '--player-accent': cote === 1 ? P1 : P2 } as CSSProperties}>
      {moi ? <Avatar m={state.me} size={36} /> : <TeteCompagnon taille={36} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sous font-semibold">{moi ? 'Toi' : c.nom}</span>
        <span className="flex items-center gap-1 text-mini text-brume">
          {symbole === 'morpion' ? (cote === 1 ? <Heart size={11} fill={P1} color={P1} /> : <Star size={11} fill={P2} color={P2} />) : symbole === 'pion' ? <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: cote === 1 ? P1 : P2 }} /> : null}
          {ligne}
        </span>
      </span>
      {gagne && <Crown size={18} strokeWidth={2.4} className="shrink-0 text-[#E6A800]" fill="#FFD766" aria-hidden="true" />}
    </div>
  )
}

// ───────── Puissance 4 et morpion ─────────

export function DuelCompagnon({ kind, onClose }: { kind: 'puissance4' | 'morpion'; onClose: () => void }) {
  const { state } = useHome()
  const c = compagnonJeu()
  // à chaque revanche, celui qui commence change (on commence la première)
  const [manche, setManche] = useState(0)
  const premier: Side = manche % 2 === 0 ? 1 : 2
  const [st, setSt] = useState<GridState>(() => newState(kind) as GridState)
  const [trait, setTrait] = useState<Side>(1)
  const [fin, setFin] = useState<Side | 0 | null>(null)
  const [victoires, setVictoires] = useState<[number, number]>([0, 0])
  const enCours = fin === null
  // la carte de fin (carteFin.tsx), juste après le dernier coup, le temps de voir l'alignement
  const [carte, setCarte] = useState<'carte' | 'plateau' | null>(null)
  useEffect(() => {
    if (fin === null) return setCarte(null)
    const t = window.setTimeout(() => setCarte('carte'), 1000)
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
    if (!enCours || trait !== 2) return
    const t = window.setTimeout(() => coup(2, kind === 'puissance4' ? botPuissance4(st.g, 2) : botMorpion(st.g, 2)), attente())
    return () => window.clearTimeout(t)
  }, [trait, enCours, st.g, kind]) // eslint-disable-line react-hooks/exhaustive-deps

  const jouerMonCoup = (m: number) => {
    if (!aMoi) return
    tap()
    coup(1, m)
  }
  const revanche = () => {
    select()
    const n = manche + 1
    setManche(n)
    setSt(newState(kind) as GridState)
    setFin(null)
    setTrait(n % 2 === 0 ? 1 : 2)
  }
  const statut = fin === null ? (aMoi ? 'À toi de jouer' : `${c.nom} réfléchit…`) : fin === 1 ? 'Tu as gagné !' : fin === 2 ? `${c.nom} a gagné !` : 'Égalité !'
  const ligne = (cote: Side) => (fin !== null ? (fin === cote ? 'Victoire' : fin ? 'Bien joué' : 'Égalité') : trait === cote ? (cote === 1 ? 'À toi de jouer' : 'Réfléchit…') : 'Attend')

  return (
    <Page title={GAMES[kind].name} back="Jeux" onClose={onClose} compact jeu soleil={soleilDe(kind)}>
      <style>{JEUX_CSS}</style>
      <GamePresentation kind={kind}>
        <GameStatus art={GAMES[kind].art} status={statut} active={aMoi} finished={fin !== null} />
        <div className="game-players">
          <Joueur moi cote={1} actif={enCours && trait === 1} fini={fin !== null} gagne={fin === 1} ligne={ligne(1)} symbole={kind === 'morpion' ? 'morpion' : 'pion'} />
          <Joueur moi={false} cote={2} actif={enCours && trait === 2} fini={fin !== null} gagne={fin === 2} ligne={ligne(2)} symbole={kind === 'morpion' ? 'morpion' : 'pion'} />
        </div>
        <LigneSous>
          {victoires[0] + victoires[1] > 0 ? `Toi ${victoires[0]} · ${c.nom} ${victoires[1]}` : premier === 1 ? `Tu commences. ${c.nom} joue juste après toi.` : `${c.nom} commence cette fois.`}
        </LigneSous>
        {fin === 1 && <Confettis />}
        <div className="game-table relative">
          {aMoi && <p className="mb-3 text-center text-note text-brume">{kind === 'puissance4' ? 'Glisse le doigt sur une colonne, lâche pour déposer ton jeton.' : 'Choisis une case pour poser ton symbole.'}</p>}
          {kind === 'puissance4' && <Puissance4 st={st} side={1} canPlay={aMoi} onPlay={jouerMonCoup} />}
          {kind === 'morpion' && <Morpion st={st} side={1} canPlay={aMoi} onPlay={jouerMonCoup} />}
        </div>
        {fin !== null && carte && (
          <CarteFin
            ouverte={carte === 'carte'}
            onOuvrir={() => setCarte('carte')}
            onVoir={() => setCarte('plateau')}
            issue={fin === 1 ? 'gagne' : fin === 2 ? 'perdu' : 'egal'}
            titre={fin === 1 ? 'Victoire !' : fin === 2 ? `${c.nom} a gagné !` : 'Égalité !'}
            texte={fin === 1 ? `${kind === 'puissance4' ? 'Quatre pions' : 'Trois symboles'} alignés : tu as battu ${c.nom} !` : fin === 2 ? `${c.nom} a aligné ${kind === 'puissance4' ? 'quatre pions' : 'trois symboles'} juste avant toi.` : kind === 'puissance4' ? 'La grille est pleine, et personne n’a aligné quatre pions.' : 'Toutes les cases sont prises, sans alignement.'}
            art={GAMES[kind].art}
            equipe={[<Avatar key="moi" m={state.me} size={34} />, <TeteCompagnon key="lui" taille={34} />]}
            gagnant={fin === 1 ? 0 : fin === 2 ? 1 : undefined}
            tuiles={[
              { icone: Trophy, label: 'Vos parties', valeur: `Toi ${victoires[0]} · ${c.nom} ${victoires[1]}`, or: victoires[0] > victoires[1] },
              { icone: Hash, label: kind === 'puissance4' ? 'Pions posés' : 'Symboles posés', valeur: String(st.g.filter(Boolean).length) },
            ]}
            conseil={fin === 2 ? (kind === 'puissance4' ? 'Astuce : garde la colonne du milieu, elle compte dans le plus d’alignements.' : 'Astuce : commence par le centre, il compte dans quatre alignements.') : undefined}
            principal={{ label: 'Revanche', icone: 'revanche', onClick: revanche }}
            onQuitter={onClose}
          />
        )}
      </GamePresentation>
    </Page>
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

export function BatailleCompagnon({ onClose }: { onClose: () => void }) {
  const { state } = useHome()
  const me = state.me
  const c = compagnonJeu()
  const debut = () => ({ phase: 'placement', pret: [false, true], b1: vide(), b2: vide(), s1: [], s2: [] }) as BatailleState
  const [s, setS] = useState<BatailleState>(debut)
  const [mienne, setMienne] = useState<number[][]>(() => flotte())
  const sienne = useRef<number[][]>(flotte())
  const [trait, setTrait] = useState<string>(me.id)
  const [gagnant, setGagnant] = useState<string | null>(null)
  const [bulle, setBulle] = useState<string | null>(null)
  // le temps de voir où tombe mon tir, avant que le compagnon vise : pas de second tir
  const [occupe, setOccupe] = useState(false)
  const enCours = gagnant === null
  const [carte, setCarte] = useState<'carte' | 'plateau' | null>(null)
  useEffect(() => {
    if (gagnant === null) return setCarte(null)
    const t = window.setTimeout(() => setCarte('carte'), 1300)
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
        setGagnant(me.id)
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
    if (!enCours || s.phase !== 'tirs' || trait !== PANDA) return
    const t1 = window.setTimeout(() => {
      const cell = tirDuCompagnon(s.b1, s.s1)
      const t = tirer(s.b1, s.s1, mienne, cell)
      setS((x) => ({ ...x, b1: t.b, s1: t.s, dernier: { c: cell, par: 2 } }))
      if (t.r === 'coule') { jouer('geste-courage', 0.6); dire(`${c.nom} a coulé un bateau !`) }
      else if (t.r === 'touche') { jouer('geste-coeur', 0.5); dire(`${c.nom} a touché !`) }
      else { jouer('arrosage', 0.4); dire('Dans l’eau !') }
      if (t.gagne) setGagnant(PANDA)
      else window.setTimeout(() => setTrait(me.id), 1100)
    }, attente() + 300)
    return () => window.clearTimeout(t1)
  }, [trait, enCours, s.phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const rejouer = () => {
    select()
    setS(debut())
    setMienne(flotte())
    sienne.current = flotte()
    setTrait(me.id)
    setGagnant(null)
    setOccupe(false)
  }
  const statut = s.phase === 'placement' ? 'Place tes bateaux' : !enCours ? (gagnant === me.id ? 'Tu as gagné !' : `${c.nom} a gagné !`) : trait === me.id ? 'À toi de tirer' : `${c.nom} vise ta flotte…`
  const fini = !enCours
  return (
    <Page title={PARTIES.bataille.name} back="Jeux" onClose={onClose} compact jeu soleil={soleilDe('bataille')}>
      <style>{PARTIES_CSS}</style>
      <GamePresentation kind="bataille">
        <GameStatus art={PARTIES.bataille.art} status={statut} active={enCours && (s.phase === 'placement' || trait === me.id)} finished={fini} />
        <div className="game-players">
          <Joueur moi cote={1} actif={enCours && s.phase === 'tirs' && trait === me.id} fini={fini} gagne={gagnant === me.id} ligne={fini ? (gagnant === me.id ? 'Victoire' : 'Bien joué') : s.phase === 'placement' ? 'Place ses bateaux' : trait === me.id ? 'À toi de tirer' : 'Attend'} />
          <Joueur moi={false} cote={2} actif={enCours && s.phase === 'tirs' && trait === PANDA} fini={fini} gagne={gagnant === PANDA} ligne={fini ? (gagnant === PANDA ? 'Victoire' : 'Bien joué') : s.phase === 'placement' ? 'Prêt' : trait === PANDA ? 'Vise…' : 'Attend'} />
        </div>
        {gagnant === me.id && <Confettis />}
        <div className="relative h-0">
          {bulle && <p role="status" className="anim-pop absolute inset-x-0 top-2 z-20 mx-auto w-max max-w-[92%] rounded-full bg-teinte px-4 py-1.5 text-center text-sous font-semibold text-white shadow-[0_10px_26px_-8px_rgba(102,70,204,0.6)]">{bulle}</p>}
        </div>
        <div className="game-table">
          <Bataille p={p} sec={sec} me={me.id} members={state.members} busy={occupe} act={act} dire={dire} />
        </div>
        {fini && carte && (() => {
          // mes tirs sur sa flotte : combien, et combien ont touché
          const tirs = s.b2.filter(Boolean).length
          const touches = s.b2.filter((v) => v === 2).length
          const gagne = gagnant === me.id
          return (
            <CarteFin
              ouverte={carte === 'carte'}
              onOuvrir={() => setCarte('carte')}
              onVoir={() => setCarte('plateau')}
              issue={gagne ? 'gagne' : 'perdu'}
              titre={gagne ? 'Victoire !' : `${c.nom} a gagné !`}
              texte={gagne ? `Toute la flotte de ${c.nom} est au fond !` : `${c.nom} a coulé tes 4 bateaux avant toi.`}
              art={PARTIES.bataille.art}
              equipe={[<Avatar key="moi" m={me} size={34} />, <TeteCompagnon key="lui" taille={34} />]}
              gagnant={gagne ? 0 : 1}
              tuiles={[
                { icone: Crosshair, label: 'Tes tirs', valeur: `${tirs} · ${s.s2.length} coulé${s.s2.length > 1 ? 's' : ''}` },
                { icone: Target, label: 'Précision', valeur: tirs ? `${Math.round((touches / tirs) * 100)} %` : '—', or: tirs > 0 && touches / tirs >= 0.5 },
              ]}
              conseil={gagne ? undefined : 'Astuce : quand un bateau est touché, vise les cases juste à côté.'}
              principal={{ label: 'Revanche', icone: 'revanche', onClick: rejouer }}
              onQuitter={onClose}
            />
          )
        })()}
      </GamePresentation>
    </Page>
  )
}
