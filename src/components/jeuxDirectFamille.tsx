import { useState, type CSSProperties } from 'react'
import { Crown } from 'lucide-react'
import { GESTES, CHOSES } from '../lib/jeuxSoiree'
import { texteCarte, type ContenuDirect, type JeuDirect, type SalonDirect } from '../lib/soireesDirect'
import { select, success } from '../lib/haptic'
import type { Member } from '../lib/types'
import { Avatar } from './ui'

// Les anciens jeux « sur un seul téléphone » (Elisa, 12 déc. : « soit en solo, soit à plusieurs en même temps, dans
// des salles en temps réel ») : « Qui est le plus susceptible de… », « Garde, échange ou zappe ? » et « Tu
// préfères ? » se jouent maintenant dans le salon en direct, chacun sur son téléphone, comme « T'avoues ou pas ? ».
// Ici : ce qu'on joue et ce qu'on découvre ensemble pour ces trois jeux ; le salon est dans jeuxDirect.tsx.

export const JEUX_FAMILLE: JeuDirect[] = ['probable', 'trio', 'dilemme']

type Gens = Map<string, Member>
const nomDe = (m: Member | undefined, moi: string) => (!m ? 'Quelqu’un' : m.id === moi ? 'Toi' : m.display_name)
const gros = 'soiree-bouton w-full rounded-2xl py-3 font-rond text-sous font-extrabold uppercase tracking-wide disabled:opacity-55'
const choseDe = (nom: string) => CHOSES.get(nom)
const EMOJI_GESTE = ['💖', '🔁', '🚫']

function Visages({ ids, gens }: { ids: string[]; gens: Gens }) {
  return (
    <span className="flex -space-x-1.5">
      {ids.slice(0, 6).map((id) => { const m = gens.get(id); return m ? <span key={id} className="rounded-full ring-2 ring-white"><Avatar m={m} size={22} /></span> : null })}
    </span>
  )
}

/** « de dire… », mais « d’avoir… » */
const deQ = (q: string) => (/^[aeiouyàâéèêëîïôœùûh]/i.test(q.trim()) ? `d’${q.trim()}` : `de ${q.trim()}`)

export function QuestionFamille({ jeu, c, petit = false, verdict = false }: { jeu: JeuDirect; c: ContenuDirect; petit?: boolean; verdict?: boolean }) {
  const texte = jeu === 'probable' ? `Qui est le plus susceptible ${deQ(c.q ?? '')}` : jeu === 'dilemme' ? 'Tu préfères…' : 'Garde, échange ou zappe ?'
  return <p className={`font-rond font-extrabold leading-snug text-[#111] ${verdict ? 'soiree-question-verdict mb-3' : petit ? 'mb-3 text-sous' : jeu === 'dilemme' ? 'text-[22px]' : 'soiree-question'}`}>{texteCarte(texte)}</p>
}

// ───────────── Qui est le plus susceptible de… ─────────────
export function JouerProbable({ c, joueurs, gens, moi, repondre }: { c: ContenuDirect; joueurs: string[]; gens: Gens; moi: string; repondre: (v: string) => void }) {
  const [choix, setChoix] = useState<string | null>(null)
  const elu = choix && joueurs.includes(choix) ? choix : null
  return (
    <>
      <QuestionFamille jeu="probable" c={c} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        {joueurs.map((j) => (
          <button key={j} type="button" aria-pressed={elu === j} onClick={() => { select(); setChoix(j) }}
            className={`soiree-petit flex min-h-12 min-w-0 items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-3 text-left font-rond text-note font-extrabold ${elu === j ? 'bg-(--accent) text-white' : 'bg-[#FEF9EE] text-[#111]'}`}>
            {gens.get(j) ? <Avatar m={gens.get(j)!} size={34} /> : <span className="h-[34px] w-[34px] rounded-full bg-neutral-300" />}
            <span className="min-w-0 truncate">{nomDe(gens.get(j), moi)}</span>
          </button>
        ))}
      </div>
      <button type="button" disabled={!elu} onClick={() => elu && repondre(elu)} className={`${gros} mt-3.5 ${elu ? 'bg-(--accent) text-white' : 'bg-[#FEF9EE] text-[#111]'}`}>
        {elu ? `Voter pour ${nomDe(gens.get(elu), moi)}` : 'Touche une personne'}
      </button>
    </>
  )
}

export function VerdictProbable({ s, moi, gens }: { s: SalonDirect; moi: string; gens: Gens }) {
  const r = Object.entries(s.reponses ?? {}).filter(([, v]) => typeof v === 'string') as [string, string][]
  const pour = new Map<string, string[]>()
  for (const [votant, cible] of r) pour.set(cible, [...(pour.get(cible) ?? []), votant])
  const tri = [...pour.entries()].sort((a, b) => b[1].length - a[1].length)
  const max = tri[0]?.[1].length ?? 0
  // trois personnes ou plus : une ligne chacune (les votants en visages à droite), pour que tout tienne dans la carte
  const serre = tri.length >= 3
  if (serre) return (
    <div className="space-y-1.5">
      {tri.map(([cible, votants]) => {
        const tete = votants.length === max
        const pct = Math.round((votants.length / Math.max(1, r.length)) * 100)
        return (
          <div key={cible} className={`soiree-cadre flex min-h-[46px] items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-2.5 ${tete ? 'bg-[#FDE047]' : 'bg-white'}`} aria-label={`${nomDe(gens.get(cible), moi)} : ${votants.length} voix`}>
            {gens.get(cible) && <Avatar m={gens.get(cible)!} size={30} />}
            <span className="min-w-0 truncate font-rond text-note font-extrabold text-[#111]">{nomDe(gens.get(cible), moi)}</span>
            {tete && <Crown size={14} className="shrink-0 text-[#111]" fill="#FB7185" aria-hidden />}
            <span className="ml-auto flex shrink-0 items-center gap-1.5">
              {s.reponses?.[moi] === cible && <span className="shrink-0 whitespace-nowrap rounded-full bg-[#111] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-[#FDE047]">Ton vote</span>}
              <Visages ids={votants} gens={gens} />
              <span className="w-[44px] text-right font-rond text-[17px] font-extrabold leading-none text-[#111]">{pct}%</span>
            </span>
          </div>
        )
      })}
    </div>
  )
  return (
    <div className="space-y-2">
      {tri.map(([cible, votants]) => {
        const tete = votants.length === max
        const pct = Math.round((votants.length / Math.max(1, r.length)) * 100)
        return (
          <div key={cible} className={`soiree-cadre relative overflow-hidden rounded-2xl p-2.5 ${tete ? 'bg-[#FDE047]' : 'bg-white'}`}>
            <span className="relative flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                {gens.get(cible) && <Avatar m={gens.get(cible)!} size={34} />}
                <span className="min-w-0 truncate font-rond text-sous font-extrabold text-[#111]">{nomDe(gens.get(cible), moi)}</span>
                {tete && <Crown size={16} className="shrink-0 text-[#111]" fill="#FB7185" aria-hidden />}
              </span>
              <span className="shrink-0 font-rond text-[22px] font-extrabold leading-none text-[#111]">{pct}%</span>
            </span>
            <span className="relative mt-1.5 flex items-center gap-1.5 text-[11.5px] font-bold text-neutral-700">
              {votants.length} voix · <Visages ids={votants} gens={gens} />
              {s.reponses?.[moi] === cible && <span className="soiree-sticker shrink-0 whitespace-nowrap rounded-full bg-[#111] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FDE047]" style={{ '--rot': '-4deg' } as CSSProperties}>Ton vote</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ───────────── Garde, échange ou zappe ? ─────────────
function Chose({ nom, geste }: { nom: string; geste: number | null }) {
  const c = choseDe(nom)
  const g = geste ? GESTES[geste - 1] : null
  return (
    <>
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-[#111]" style={{ background: c?.fond ?? '#FEF9EE' }}>
        {c?.art ? <img src={`./art/stickers/${c.art}.webp`} alt="" className="h-12 w-12 object-contain" /> : <span className="text-[30px] leading-none" aria-hidden="true">{c?.emoji ?? '🎁'}</span>}
      </span>
      <span className="min-w-0 flex-1">
        {g ? <span className="soiree-petit mb-1 inline-block rounded-full px-2.5 py-0.5 font-rond text-[11px] font-extrabold uppercase" style={{ background: g.couleur, color: g.cle === 'zappe' ? '#fff' : '#111' }}>{EMOJI_GESTE[geste! - 1]} {g.label}</span>
          : <span className="mb-1 inline-block rounded-full border border-neutral-400 bg-neutral-200/80 px-2 py-0.5 text-[10px] font-extrabold uppercase text-neutral-600">Touche pour choisir</span>}
        <span className="block font-rond text-sous font-extrabold leading-snug text-[#111]">{texteCarte(nom)}</span>
      </span>
    </>
  )
}

export function JouerTrio({ c, repondre }: { c: ContenuDirect; repondre: (v: number[]) => void }) {
  const items = c.items ?? []
  const [gestes, setGestes] = useState<(number | null)[]>([null, null, null])
  const fait = gestes.filter(Boolean).length
  // chaque toucher passe au geste suivant qui n'est pas déjà pris ; deux posés, le troisième se pose tout seul
  const toucher = (i: number) => {
    select()
    const suite = [...gestes]
    let n = ((suite[i] ?? 0) + 1) % 4
    while (n && suite.some((g, k) => g === n && k !== i)) n = (n + 1) % 4
    suite[i] = n || null
    if (suite.filter(Boolean).length === 2) {
      const manque = [1, 2, 3].find((g) => !suite.includes(g))
      const vide = suite.indexOf(null)
      if (manque && vide >= 0) suite[vide] = manque
    }
    if (suite.every(Boolean)) success()
    setGestes(suite)
  }
  return (
    <>
      <p className="mb-2.5 font-rond text-sous font-extrabold leading-snug text-[#111]">Une chose à garder, une à échanger, une à zapper.</p>
      <div className="flex grow flex-col gap-2.5">
        {items.map((t, i) => (
          <button key={i} type="button" onClick={() => toucher(i)} aria-label={`${t}${gestes[i] ? ` : ${GESTES[gestes[i]! - 1].label}` : ''}`} className={`soiree-carte flex w-full grow items-center gap-3 rounded-2xl p-2.5 text-left ${gestes[i] ? 'bg-white' : 'bg-[#FEF9EE]'}`}>
            <Chose nom={t} geste={gestes[i]} />
          </button>
        ))}
      </div>
      <button type="button" disabled={fait < 3} onClick={() => repondre(gestes as number[])} className={`${gros} mt-3.5 ${fait < 3 ? 'bg-[#FEF9EE] text-[#111]' : 'bg-(--accent) text-white'}`}>{fait < 3 ? `Choisis pour les 3 (${fait}/3)` : 'Valider mes choix'}</button>
    </>
  )
}

export function VerdictTrio({ s, moi, gens }: { s: SalonDirect; moi: string; gens: Gens }) {
  const items = s.contenu.items ?? []
  const r = Object.entries(s.reponses ?? {}).filter(([, v]) => Array.isArray(v) && v.length === 3) as [string, number[]][]
  const mien = s.reponses?.[moi] as number[] | undefined
  return (
    <div className="space-y-2">
      {items.map((t, i) => {
        const par = [1, 2, 3].map((g) => r.filter(([, v]) => v[i] === g).map(([k]) => k))
        const max = Math.max(...par.map((p) => p.length))
        const tete = par.findIndex((p) => p.length === max) + 1
        return (
          <div key={i} className="soiree-cadre rounded-2xl bg-white p-2.5">
            <div className="flex items-center gap-3"><Chose nom={t} geste={max ? tete : null} /></div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {par.map((ids, g) => ids.length > 0 && (
                <span key={g} className={`flex items-center gap-1 rounded-full border-2 border-[#111] px-2 py-0.5 text-[11.5px] font-extrabold text-[#111] ${mien?.[i] === g + 1 ? 'bg-[#FDE047]' : 'bg-[#FEF9EE]'}`}>
                  {EMOJI_GESTE[g]} {GESTES[g].label} · {ids.length}<Visages ids={ids} gens={gens} />
                </span>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ───────────── Tu préfères ? ─────────────
const COTES = [{ fond: '#FB7185' }, { fond: '#60A5FA' }]

export function JouerDilemme({ c, repondre }: { c: ContenuDirect; repondre: (v: number) => void }) {
  const items = c.items ?? []
  return (
    <>
      <QuestionFamille jeu="dilemme" c={c} />
      <div className="mt-3 flex grow flex-col items-stretch gap-2">
        {items.map((t, i) => (
          <div key={i} className="contents">
            {i === 1 && <span className="soiree-petit mx-auto -my-1 z-10 rounded-full bg-[#111] px-3 py-0.5 font-rond text-note font-extrabold text-[#FDE047]">OU</span>}
            <button type="button" onClick={() => repondre(i)} className="soiree-bouton soiree-choix min-h-[76px] grow basis-0 rounded-2xl px-4 py-3 font-rond font-extrabold leading-snug text-[#111]" style={{ background: COTES[i].fond }}>{texteCarte(t)}</button>
          </div>
        ))}
      </div>
    </>
  )
}

export function VerdictDilemme({ s, moi, gens }: { s: SalonDirect; moi: string; gens: Gens }) {
  const items = s.contenu.items ?? []
  const r = Object.entries(s.reponses ?? {})
  const total = Math.max(1, r.length)
  return (
    <div className="space-y-2.5">
      {items.map((t, i) => {
        const ids = r.filter(([, v]) => v === i).map(([k]) => k)
        const pct = Math.round((ids.length / total) * 100)
        return (
          <div key={i} className="soiree-cadre relative overflow-hidden rounded-2xl bg-[#FEF9EE] p-3">
            <span className="soiree-barre soiree-remplit absolute inset-y-0 left-0" style={{ width: `${pct}%`, background: COTES[i].fond }} aria-hidden="true" />
            <span className="relative flex items-center justify-between gap-2">
              <span className="min-w-0 font-rond text-note font-extrabold leading-snug text-[#111]">{texteCarte(t)}</span>
              <span className="shrink-0 font-rond text-[24px] font-extrabold leading-none text-[#111]">{pct}%</span>
            </span>
            <span className="relative mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] font-bold text-[#111]">
              {ids.length > 0 && <><Visages ids={ids} gens={gens} />{ids.map((id) => nomDe(gens.get(id), moi)).join(', ')}</>}
              {s.reponses?.[moi] === i && <span className="soiree-sticker shrink-0 whitespace-nowrap rounded-full bg-[#111] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FDE047]" style={{ '--rot': '-4deg' } as CSSProperties}>Ton choix</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/** Ce que dit Mochi une fois tout révélé. */
export function bulleFamille(jeu: JeuDirect, s: SalonDirect, moi: string, gens: Gens): string {
  const r = Object.entries(s.reponses ?? {})
  if (jeu === 'probable') {
    const n = new Map<string, number>()
    for (const [, v] of r) if (typeof v === 'string') n.set(v, (n.get(v) ?? 0) + 1)
    const max = Math.max(0, ...n.values())
    const elus = [...n.entries()].filter(([, k]) => k === max).map(([id]) => id)
    if (elus.includes(moi)) return elus.length > 1 ? 'Égalité, et tu en fais partie ! Tu te défends ?' : `La famille t’a désigné${max === r.length ? ' à l’unanimité' : ''} ! Tu assumes ?`
    return elus.length === 1 ? `${nomDe(gens.get(elus[0]), moi)} est désigné${max === r.length ? ' à l’unanimité' : ''} ! Qui veut se justifier ?` : 'Égalité ! On en débat ?'
  }
  if (jeu === 'dilemme') {
    const a = r.filter(([, v]) => v === 0).length
    if (a === 0 || a === r.length) return 'Tout le monde a choisi pareil : quelle famille !'
    return a * 2 === r.length ? 'Pile moitié-moitié : la famille est coupée en deux !' : 'Les avis sont partagés. Chacun défend son choix ?'
  }
  const items = s.contenu.items ?? []
  const garde = items.map((_, i) => r.filter(([, v]) => Array.isArray(v) && v[i] === 1).length)
  const top = garde.indexOf(Math.max(...garde))
  return garde[top] > 0 ? `« ${items[top]} » : c’est ce que la famille garde le plus !` : 'Les choix sont révélés !'
}
