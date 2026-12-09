import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Check, Lock, Plus, Trophy, Users } from 'lucide-react'
import { AMBIANCES_SOIREE, DILEMMES, GESTES, QUESTIONS, TRIOS, melanger, type Ambiance, type Chose, type Geste } from '../lib/jeuxSoiree'
import { useHome } from '../lib/store'
import { select, success, tap } from '../lib/haptic'
import { Avatar, Page, Sheet } from './ui'

// Les jeux de soirée (Elisa, 9 déc. : « Party Games Trio », son maquettage en HTML) : le style bande dessinée de la
// maquette (le fond rayonnant, les cartes à grosse ombre noire, les stickers qu'on colle, l'écran coupé en deux), le
// Panda à la place de la mascotte violette, et en version famille (les enfants jouent aussi) : pas d'ambiance
// « Spicy », « Garde, échange ou zappe ? » avec des choses au lieu de célébrités, et des votes réels au lieu de
// pourcentages inventés. Le vote secret se fait avec les prénoms de la famille.

export const jeuxSoiree = [
  { id: 'probable', name: 'Qui est le plus susceptible de…', hint: 'Désignez-vous en secret.', art: 'stickers/panda-rire' },
  { id: 'trio', name: 'Garde, échange ou zappe ?', hint: 'Trois choses, trois décisions.', art: 'stickers/panda-amour' },
  { id: 'dilemme', name: 'Tu préfères ?', hint: 'Deux choix, un seul possible.', art: 'stickers/panda-nostalgique' },
] as const
type Jeu = (typeof jeuxSoiree)[number]
type IdJeu = Jeu['id']

const COURTS: Record<IdJeu, { emoji: string; label: string }> = {
  probable: { emoji: '👀', label: 'Susceptible' },
  trio: { emoji: '💛', label: 'Garde' },
  dilemme: { emoji: '🔥', label: 'Tu préfères' },
}

export function JeuSoiree({ jeu, fermer }: { jeu: Jeu; fermer: () => void }) {
  const [id, setId] = useState<IdJeu>(jeu.id)
  const actuel = jeuxSoiree.find((j) => j.id === id) ?? jeu
  return (
    <Page title={actuel.name} back="Jeux" onClose={fermer}>
      <div className="mx-3 pb-6">
        {/* passer d'un jeu à l'autre, comme dans la maquette */}
        <nav aria-label="Jeux de soirée" className="mb-3 grid grid-cols-3 gap-0.5 rounded-full bg-encre/85 p-1 shadow-carte">
          {jeuxSoiree.map((j) => (
            <button key={j.id} type="button" aria-pressed={id === j.id} onClick={() => { tap(); setId(j.id) }} className={`presse flex min-h-9 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1.5 text-[12.5px] font-extrabold ${id === j.id ? 'bg-white text-encre shadow' : 'text-white/85'}`}>
              <span aria-hidden="true">{COURTS[j.id].emoji}</span>
              {COURTS[j.id].label}
            </button>
          ))}
        </nav>
        {id === 'probable' ? <Susceptible /> : id === 'trio' ? <GardeZappe /> : <TuPreferes />}
      </div>
    </Page>
  )
}

/** Le Panda qui parle, dans une bulle de BD. */
function Bulle({ children, art = 'stickers/panda-rire' }: { children: ReactNode; art?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src={`./art/${art}.webp`} alt="" className="h-16 w-16 shrink-0 object-contain drop-shadow-[0_3px_0_#111]" />
      <div className="soiree-bulle relative flex-1 rounded-2xl bg-[#FEF9EE] px-3.5 py-2.5">
        <p className="text-note font-bold leading-snug text-[#111]" aria-live="polite">{children}</p>
      </div>
    </div>
  )
}

// ───────────── Qui est le plus susceptible de… ─────────────
function Susceptible() {
  const { state } = useHome()
  const [ambiance, setAmbiance] = useState<Ambiance>('classique')
  const ordres = useMemo(() => ({ classique: melanger(QUESTIONS.classique), famille: melanger(QUESTIONS.famille), couples: melanger(QUESTIONS.couples) }), [])
  const [rang, setRang] = useState(0)
  const [cle, setCle] = useState(0)
  const liste = ordres[ambiance]
  const question = liste[rang % liste.length]
  // les joueurs : les prénoms de la famille (on retire ceux qui ne sont pas là), et d'autres à ajouter
  const famille = useMemo(() => [state.me, ...state.members.filter((m) => m.id !== state.me.id)].map((m) => m.display_name), [state.me, state.members])
  const [joueurs, setJoueurs] = useState<string[]>([])
  const [reglage, setReglage] = useState(false)
  const [votes, setVotes] = useState<number[]>([])
  const [bulle, setBulle] = useState('Choisis une ambiance, puis comptez jusqu’à 3 et pointez du doigt en même temps !')
  const fini = joueurs.length >= 2 && votes.length >= joueurs.length
  const suivante = () => {
    select()
    setRang((r) => r + 1)
    setCle((c) => c + 1)
    setVotes([])
    setBulle(joueurs.length >= 2 ? 'Nouveau vote ! Passe le téléphone, chacun vote en secret.' : 'Comptez jusqu’à 3 et pointez du doigt en même temps !')
  }
  const voter = (i: number) => {
    select()
    const suite = [...votes, i]
    setVotes(suite)
    if (suite.length >= joueurs.length) {
      success()
      const max = Math.max(...joueurs.map((_, k) => suite.filter((v) => v === k).length))
      const elus = joueurs.filter((_, k) => suite.filter((v) => v === k).length === max)
      setBulle(elus.length > 1 ? `Égalité entre ${elus.join(' et ')} !` : `Et c’est ${elus[0]} ! Ça ne surprend personne 😄`)
    }
  }
  const resultats = joueurs.map((nom, k) => ({ nom, n: votes.filter((v) => v === k).length })).sort((a, b) => b.n - a.n)
  return (
    <section className="soiree-soleil soiree-scene relative overflow-hidden rounded-[28px] px-4 pb-5 pt-5">
      <div className="relative z-10 flex flex-col items-center">
        <div className="flex select-none flex-col items-center" aria-hidden="true">
          <span className="soiree-contour font-rond text-[26px] font-extrabold leading-none text-white">QUI EST LE PLUS</span>
          <span className="soiree-cadre -my-0.5 -rotate-2 rounded-lg bg-[#6B21A8] px-4 py-1"><span className="soiree-contour block font-rond text-[34px] font-extrabold leading-none text-white">SUSCEPTIBLE</span></span>
          <span className="soiree-contour font-rond text-[26px] font-extrabold leading-none text-white">DE ?</span>
        </div>
        <p className="mt-2 font-rond text-sous font-bold text-white drop-shadow-[0_2px_0_#111]">désignez-vous. en secret.</p>

        <div className="mt-4 grid w-full grid-cols-3 gap-2.5" role="radiogroup" aria-label="Ambiance">
          {AMBIANCES_SOIREE.map((a) => (
            <button key={a.cle} type="button" role="radio" aria-checked={ambiance === a.cle} onClick={() => { select(); setAmbiance(a.cle); setRang(0); setCle((c) => c + 1); setVotes([]) }} className="soiree-carte relative flex flex-col items-center rounded-2xl px-1 py-2.5" style={{ background: ambiance === a.cle ? a.fond : '#FEF9EE' }}>
              {ambiance === a.cle && <span className="absolute -right-2 -top-2.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#111] bg-[#1C1917] text-white" aria-hidden="true"><Check size={15} strokeWidth={3.5} /></span>}
              <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#111] bg-white"><img src={a.icone} alt="" className="h-8 w-8 object-contain" /></span>
              <span className="font-rond text-note font-extrabold uppercase tracking-wide text-[#111]">{a.label}</span>
              <span className="text-[11px] font-bold text-neutral-600">{QUESTIONS[a.cle].length} questions</span>
            </button>
          ))}
        </div>

        <div className="relative mt-5 w-full pt-3">
          <span className="soiree-cadre absolute left-4 top-0 z-20 -rotate-2 rounded-md bg-[#6B21A8] px-3 py-1 font-rond text-[11px] font-extrabold uppercase tracking-wider text-white">Qui est le plus susceptible de…</span>
          <button key={cle} type="button" onClick={suivante} className="soiree-grande soiree-entre flex min-h-[150px] w-full flex-col justify-between rounded-3xl bg-[#FDE047] px-5 pb-4 pt-7 text-left">
            <span className="font-rond text-[22px] font-extrabold leading-snug text-[#111]">{question}</span>
            <span className="mt-3 border-t border-black/15 pt-2 text-note font-extrabold text-black/65">{(rang % liste.length) + 1} / {liste.length}</span>
          </button>
        </div>

        <button type="button" onClick={() => { tap(); if (!joueurs.length) setJoueurs(famille); setReglage(true) }} className="soiree-carte mt-3 flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-note font-extrabold text-[#111]">
          <Users size={16} strokeWidth={2.6} aria-hidden="true" /> {joueurs.length >= 2 ? `Vote secret · ${joueurs.length} joueurs` : 'Jouer avec un vote secret'}
        </button>

        {joueurs.length >= 2 && (
          <div className="soiree-cadre mt-3 w-full rounded-2xl bg-[#FEF9EE] p-3">
            <p className="mb-2 flex items-center gap-1.5 text-note font-extrabold uppercase tracking-wide text-[#6B21A8]" aria-live="polite">
              {fini ? <><Trophy size={15} aria-hidden="true" /> Le verdict</> : <><Lock size={14} aria-hidden="true" /> Passe le téléphone à {joueurs[votes.length]} ({votes.length + 1}/{joueurs.length})</>}
            </p>
            {fini ? (
              <div className="space-y-1.5">
                {resultats.map((r, i) => (
                  <div key={r.nom} className="flex items-center gap-2 text-note font-extrabold">
                    <span className="w-20 truncate">{i === 0 && r.n > 0 ? '🏆 ' : ''}{r.nom}</span>
                    <span className="h-3.5 flex-1 overflow-hidden rounded-full border-2 border-[#111] bg-neutral-200"><span className="soiree-barre block h-full bg-[#6B21A8]" style={{ width: `${Math.round((r.n / joueurs.length) * 100)}%` }} /></span>
                    <span className="w-6 text-right tabular-nums">{r.n}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {joueurs.map((nom, i) => (
                  <button key={nom} type="button" onClick={() => voter(i)} className="soiree-petit rounded-xl bg-white px-3 py-2 text-note font-extrabold text-[#111]">{nom}</button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 w-full space-y-3">
          <Bulle>{bulle}</Bulle>
          <button type="button" onClick={suivante} className="soiree-bouton w-full rounded-2xl bg-[#FDE047] py-3.5 font-rond text-titre3 font-extrabold uppercase tracking-wide text-[#111]">Question suivante</button>
        </div>
      </div>
      {reglage && <Joueurs joueurs={joueurs} famille={famille} onChange={(j) => { setJoueurs(j); setVotes([]) }} onClose={() => setReglage(false)} />}
    </section>
  )
}

function Joueurs({ joueurs, famille, onChange, onClose }: { joueurs: string[]; famille: string[]; onChange: (j: string[]) => void; onClose: () => void }) {
  const { state } = useHome()
  const [nom, setNom] = useState('')
  const tous = [...new Set([...famille, ...joueurs])]
  const valide = !!nom.trim() && !tous.some((j) => j.toLocaleLowerCase('fr') === nom.trim().toLocaleLowerCase('fr'))
  const membre = (n: string) => [state.me, ...state.members].find((m) => m.display_name === n)
  return (
    <Sheet title="Qui joue ?" onClose={onClose}>
      <div className="space-y-4 px-4 pb-5">
        <p className="text-sous text-brume">Touche les prénoms de ceux qui jouent. Chacun vote à son tour, en secret, sur ce téléphone.</p>
        <div className="flex flex-wrap gap-2">
          {tous.map((n) => {
            const oui = joueurs.includes(n)
            const m = membre(n)
            return (
              <button key={n} type="button" aria-pressed={oui} onClick={() => { select(); onChange(oui ? joueurs.filter((j) => j !== n) : [...joueurs, n]) }} className={`presse flex min-h-11 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-sous font-bold ${oui ? 'bg-teinte text-white' : 'bg-doux text-encre'}`}>
                {m ? <Avatar m={m} size={30} /> : <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-white/70 text-encre">{n.slice(0, 1).toUpperCase()}</span>}
                {n}
                {oui && <Check size={15} strokeWidth={3} aria-hidden="true" />}
              </button>
            )
          })}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (valide) { onChange([...joueurs, nom.trim()]); setNom('') } }}>
          <input className="champ min-w-0 flex-1" aria-label="Ajouter un prénom" placeholder="Un ami, un cousin…" maxLength={18} value={nom} onChange={(e) => setNom(e.target.value)} />
          <button type="submit" disabled={!valide} aria-label="Ajouter" className="presse flex min-h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teinte text-white disabled:opacity-40"><Plus size={20} /></button>
        </form>
        <div className="flex gap-2">
          <button type="button" onClick={() => { onChange([]); onClose() }} className="presse min-h-12 flex-1 rounded-full bg-remplissage text-sous font-bold">Sans vote</button>
          <button type="button" onClick={onClose} disabled={joueurs.length === 1} className="presse min-h-12 flex-1 rounded-full bg-teinte text-sous font-bold text-white disabled:opacity-40">{joueurs.length >= 2 ? 'C’est parti !' : joueurs.length === 1 ? 'Au moins deux' : 'Fermer'}</button>
        </div>
      </div>
    </Sheet>
  )
}

// ───────────── Garde, échange ou zappe ? ─────────────
function Sticker({ geste }: { geste: Geste }) {
  if (geste === 'garde')
    return (
      <svg viewBox="0 0 100 92" className="soiree-sticker absolute -left-3 -top-3 z-20 h-[74px] w-[80px]" style={{ '--rot': '-10deg' } as CSSProperties} aria-hidden="true">
        <path d="M50 86 C20 66, 4 48, 8 28 C12 8, 38 4, 50 22 C62 4, 88 8, 92 28 C96 48, 80 66, 50 86 Z" fill="#FF3B9A" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
        <text x="50" y="50" textAnchor="middle" fill="#fff" fontFamily="'Bricolage Grotesque Variable', sans-serif" fontWeight="800" fontSize="19">garde</text>
      </svg>
    )
  if (geste === 'echange')
    return (
      <svg viewBox="0 0 100 100" className="soiree-sticker absolute -right-3 -top-4 z-20 h-20 w-20" style={{ '--rot': '8deg' } as CSSProperties} aria-hidden="true">
        <circle cx="50" cy="50" r="42" fill="#FACC15" stroke="#fff" strokeWidth="5" strokeDasharray="10 4" />
        <path d="M34 40 H64 L57 33 M66 58 H36 L43 65" fill="none" stroke="#1E1B4B" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="50" y="82" textAnchor="middle" fill="#1E1B4B" fontFamily="'Bricolage Grotesque Variable', sans-serif" fontWeight="800" fontSize="13">échange</text>
      </svg>
    )
  return (
    <svg viewBox="0 0 100 100" className="soiree-sticker absolute -top-4 left-1/2 z-20 -ml-10 h-20 w-20" style={{ '--rot': '-5deg' } as CSSProperties} aria-hidden="true">
      <polygon points="32,6 68,6 94,32 94,68 68,94 32,94 6,68 6,32" fill="#111" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
      <polygon points="35,13 65,13 87,35 87,65 65,87 35,87 13,65 13,35" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <text x="50" y="56" textAnchor="middle" fill="#fff" fontFamily="'Bricolage Grotesque Variable', sans-serif" fontWeight="800" fontSize="19">zappe</text>
    </svg>
  )
}

function Rond({ chose, geste, decale, onTap }: { chose: Chose; geste: Geste | null; decale?: boolean; onTap: () => void }) {
  return (
    <button type="button" onClick={onTap} aria-label={`${chose.nom}${geste ? ` : ${GESTES.find((g) => g.cle === geste)?.label}` : ''}`} className={`presse relative flex flex-col items-center ${decale ? 'mt-6' : ''}`}>
      <span className="flex h-[132px] w-[132px] items-center justify-center overflow-hidden rounded-full border-[6px] border-white shadow-xl" style={{ background: chose.fond }}>
        {chose.art ? <img src={`./art/stickers/${chose.art}.webp`} alt="" className="h-[92px] w-[92px] object-contain" /> : <span className="text-[64px] leading-none" aria-hidden="true">{chose.emoji ?? '✨'}</span>}
      </span>
      {geste && <Sticker key={geste} geste={geste} />}
      <span className="z-10 -mt-3.5 max-w-[150px] truncate rounded-full bg-white px-3.5 py-1 text-note font-extrabold text-[#111] shadow-md">{chose.nom}</span>
    </button>
  )
}

function GardeZappe() {
  const ordre = useMemo(() => melanger(TRIOS), [])
  const [rang, setRang] = useState(0)
  const [perso, setPerso] = useState<Chose[] | null>(null)
  const [saisie, setSaisie] = useState<string[] | null>(null)
  const [choix, setChoix] = useState<(Geste | null)[]>([null, null, null])
  const [pinceau, setPinceau] = useState<Geste | null>(null)
  const trio = perso ?? ordre[rang % ordre.length]
  const complet = choix.every(Boolean)
  const toucher = (i: number) => {
    select()
    let suite = [...choix]
    if (pinceau) {
      suite = suite.map((g, k) => (g === pinceau && k !== i ? null : g))
      suite[i] = suite[i] === pinceau ? null : pinceau
    } else {
      // sans pinceau : chaque toucher passe au geste suivant qui n'est pas déjà pris
      const cycle: (Geste | null)[] = [null, 'garde', 'echange', 'zappe']
      let n = (cycle.indexOf(suite[i]) + 1) % cycle.length
      while (cycle[n] && suite.some((g, k) => g === cycle[n] && k !== i)) n = (n + 1) % cycle.length
      suite[i] = cycle[n]
    }
    // deux stickers posés : le troisième se pose tout seul
    if (suite.filter(Boolean).length === 2) {
      const manque = GESTES.find((g) => !suite.includes(g.cle))?.cle
      const vide = suite.indexOf(null)
      if (manque && vide >= 0) suite[vide] = manque
    }
    if (suite.every(Boolean)) success()
    setChoix(suite)
  }
  const suivant = () => {
    tap()
    setPerso(null)
    setRang((r) => r + 1)
    setChoix([null, null, null])
  }
  return (
    <section className="soiree-scene relative overflow-hidden rounded-[28px] bg-[#1E3AE8] px-4 pb-5 pt-5 text-white">
      <p className="text-center text-sous font-extrabold text-white/90">garde · échange · zappe</p>
      <h2 className="mt-1 text-center font-rond text-[30px] font-extrabold uppercase leading-[0.98] tracking-tight">Choisis ce que tu<br />gardes, échanges<br />ou zappes</h2>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2" role="radiogroup" aria-label="Sticker à poser">
        {GESTES.map((g) => (
          <button key={g.cle} type="button" role="radio" aria-checked={pinceau === g.cle} onClick={() => { select(); setPinceau((p) => (p === g.cle ? null : g.cle)) }} className={`presse flex min-h-9 items-center gap-1.5 rounded-full border-2 px-3 text-note font-extrabold ${pinceau === g.cle ? 'border-white bg-white text-[#1E3AE8]' : 'border-white/40 bg-white/15 text-white'}`}>
            <span className="inline-block h-3 w-3 rounded-full border border-white" style={{ background: g.couleur }} aria-hidden="true" />
            {g.label}
          </button>
        ))}
        <button type="button" onClick={() => { tap(); setSaisie(['', '', '']) }} className="presse min-h-9 rounded-full bg-white px-3 text-note font-black text-[#1E3AE8] shadow">+ Trio</button>
      </div>

      <div className="mx-auto mt-5 max-w-sm">
        <div className="grid grid-cols-2 items-start gap-3">
          <Rond chose={trio[0]} geste={choix[0]} onTap={() => toucher(0)} />
          <Rond chose={trio[1]} geste={choix[1]} decale onTap={() => toucher(1)} />
        </div>
        <div className="mt-2 flex justify-center"><Rond chose={trio[2]} geste={choix[2]} onTap={() => toucher(2)} /></div>
      </div>
      <p className="mx-auto mt-4 w-fit rounded-full bg-white/15 px-3.5 py-1 text-center text-note font-bold text-white/90" aria-live="polite">
        {complet ? 'Parfait ! Touche « Suivant » pour le prochain trio 🔥' : 'Touche une image pour poser un sticker !'}
      </p>
      <div className="mt-4 flex items-center justify-center gap-2" aria-hidden="true">
        {ordre.slice(0, 8).map((_, i) => <span key={i} className={`h-2 rounded-full transition-all motion-reduce:transition-none ${i === rang % 8 && !perso ? 'w-6 bg-white' : 'w-2 bg-white/35'}`} />)}
      </div>
      <button type="button" onClick={suivant} className={`presse mt-4 w-full rounded-full bg-white py-4 text-titre3 font-extrabold text-[#111] shadow-lg ${complet ? '' : 'opacity-70'}`}>Suivant</button>

      {saisie && (
        <Sheet title="Créer mon trio" onClose={() => setSaisie(null)}>
          <div className="space-y-3 px-4 pb-5">
            <p className="text-sous text-brume">Trois choses à départager : des plats, des vacances, des super-pouvoirs…</p>
            {saisie.map((v, i) => <input key={i} aria-label={`Chose ${i + 1}`} placeholder={['Ex. Les frites', 'Ex. Les pâtes', 'Ex. Le riz'][i]} className="champ" maxLength={24} value={v} onChange={(e) => setSaisie(saisie.map((n, k) => (k === i ? e.target.value : n)))} />)}
            <button type="button" disabled={saisie.some((n) => !n.trim()) || new Set(saisie.map((n) => n.trim().toLowerCase())).size !== 3} onClick={() => { const fonds = ['#FDE68A', '#BFDBFE', '#FBCFE8']; setPerso(saisie.map((n, i) => ({ nom: n.trim(), emoji: '✨', fond: fonds[i] }))); setChoix([null, null, null]); setSaisie(null) }} className="presse min-h-12 w-full rounded-full bg-teinte text-sous font-bold text-white disabled:opacity-40">Jouer avec ce trio</button>
          </div>
        </Sheet>
      )}
    </section>
  )
}

// ───────────── Tu préfères ? ─────────────
function TuPreferes() {
  const ordre = useMemo(() => melanger(DILEMMES.slice(0, -1)).concat(DILEMMES.slice(-1)), [])
  const [parti, setParti] = useState(false)
  const [rang, setRang] = useState(0)
  const [votes, setVotes] = useState<[number, number]>([0, 0])
  const [dernier, setDernier] = useState<0 | 1 | null>(null)
  const q = ordre[rang % ordre.length]
  const total = votes[0] + votes[1]
  const voter = (c: 0 | 1) => {
    select()
    setVotes((v) => (c === 0 ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]))
    setDernier(c)
  }
  const pct = (c: 0 | 1) => (total ? Math.round((votes[c] / total) * 100) : 0)
  if (!parti)
    return (
      <section className="soiree-scene flex h-[min(640px,calc(100dvh-210px))] flex-col overflow-hidden rounded-[28px]">
        <div className="soiree-corail flex flex-1 items-end justify-center pb-4">
          <h2 className="relative z-10 text-center font-rond text-[64px] font-extrabold uppercase leading-[0.86] tracking-tight text-[#FDF6E7]">Tu<br />préfères</h2>
        </div>
        <div className="h-[6px] shrink-0 bg-[#FDF6E7]" />
        <div className="soiree-bleu flex flex-1 flex-col items-center justify-between px-5 pb-6 pt-4">
          <p className="relative z-10 text-center font-rond text-[64px] font-extrabold uppercase leading-[0.86] tracking-tight text-[#FDF6E7]">…ou ?</p>
          <button type="button" onClick={() => { tap(); setParti(true) }} className="presse relative z-10 w-full rounded-full bg-[#FDF6E7] py-4 text-titre3 font-extrabold text-[#111] shadow-xl">Jouer maintenant</button>
        </div>
      </section>
    )
  const moitie = (c: 0 | 1, texte: string) => (
    <button type="button" onClick={() => voter(c)} className={`${c === 0 ? 'soiree-corail' : 'soiree-bleu'} presse relative flex flex-1 flex-col items-center justify-center px-6 py-5 transition-opacity motion-reduce:transition-none ${total && votes[c] < votes[c === 0 ? 1 : 0] ? 'opacity-80' : ''}`}>
      <span className="relative z-10 mb-2 text-note font-black uppercase tracking-widest text-[#FDF6E7]/80">Option {c === 0 ? 'A' : 'B'}</span>
      <span className="relative z-10 max-w-md text-center font-rond text-[24px] font-extrabold leading-tight text-[#FDF6E7]">{texte}</span>
      {total > 0 && (
        <span key={votes[c]} className="soiree-entre relative z-10 mt-3 flex flex-col items-center">
          <span className="font-rond text-[44px] font-extrabold leading-none text-[#FDF6E7] tabular-nums">{pct(c)} %</span>
          <span className="mt-1 rounded-full bg-[#FDF6E7] px-3 py-0.5 text-note font-black uppercase" style={{ color: c === 0 ? '#DF4522' : '#2868F0' }}>{votes[c]} vote{votes[c] > 1 ? 's' : ''}{dernier === c ? ' · +1' : ''}</span>
        </span>
      )}
    </button>
  )
  return (
    <section className="soiree-scene flex h-[min(680px,calc(100dvh-210px))] flex-col overflow-hidden rounded-[28px]">
      {moitie(0, q.a)}
      <div className="relative z-20 flex h-[6px] shrink-0 items-center justify-center bg-[#FDF6E7]">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FDF6E7] text-sous font-black text-[#111] shadow-md">OU</span>
      </div>
      {moitie(1, q.b)}
      <div className="soiree-bleu flex shrink-0 flex-col items-center gap-2 px-5 pb-5 pt-1">
        <p className="relative z-10 text-center text-note font-bold text-[#FDF6E7]/90" aria-live="polite">{total ? `${total} vote${total > 1 ? 's' : ''} : chacun touche son choix` : 'Chacun touche son choix, à tour de rôle'}</p>
        <button type="button" onClick={() => { tap(); setRang((r) => r + 1); setVotes([0, 0]); setDernier(null) }} className="presse relative z-10 w-full rounded-full bg-[#FDF6E7] py-4 text-titre3 font-extrabold text-[#111] shadow-xl">Question suivante</button>
      </div>
    </section>
  )
}

