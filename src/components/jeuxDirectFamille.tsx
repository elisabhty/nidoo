import { useState, type CSSProperties } from 'react'
import { Crown } from 'lucide-react'
import { pourcentages, texteCarte, type ContenuDirect, type JeuDirect, type SalonDirect } from '../lib/soireesDirect'
import { select } from '../lib/haptic'
import type { Member } from '../lib/types'
import { Avatar } from './ui'
import { GrilleJoueurs, NOMBREUX, Visages } from './joueursNombreux'
import { nomsEnsemble } from '../lib/personnes'
import { elideDe } from '../lib/elision'

// Les anciens jeux « sur un seul téléphone » (Elisa, 12 déc. : « soit en solo, soit à plusieurs en même temps, dans
// des salles en temps réel ») : « Qui de nous… ? » (l'ancien « Qui est le plus susceptible de… ») et « Tu
// préfères ? » se jouent maintenant dans le salon en direct, chacun sur son téléphone, comme « T'avoues ou pas ? ».
// Ici : ce qu'on joue et ce qu'on découvre ensemble pour ces trois jeux ; le salon est dans jeuxDirect.tsx.

export const JEUX_FAMILLE: JeuDirect[] = ['probable', 'dilemme']

type Gens = Map<string, Member>
const nomDe = (m: Member | undefined, moi: string) => (!m ? 'Quelqu’un' : m.id === moi ? 'Toi' : m.display_name)
const gros = 'soiree-bouton w-full rounded-2xl py-3 font-rond text-sous font-extrabold uppercase tracking-wide disabled:opacity-55'

/** « de dire… », mais « d’avoir… » */
const deQ = (q: string) => (/^[aeiouyàâéèêëîïôœùûh]/i.test(q.trim()) ? `d’${q.trim()}` : `de ${q.trim()}`)

/** Le texte de la question (affiché par la carte de la manche, dans jeuxDirect.tsx). */
export const texteQuestionFamille = (jeu: JeuDirect, c: ContenuDirect) => (jeu === 'probable' ? `Qui est le plus susceptible ${deQ(c.q ?? '')}` : 'Tu préfères…')

/** « 2 voix sur 4 » : un nombre de personnes, jamais un pourcentage (à quatre, 25 % ne veut rien dire). */
export function Voix({ n, sur, mot = false }: { n: number; sur: number; mot?: boolean }) {
  return (
    <span className="shrink-0 whitespace-nowrap font-rond font-extrabold leading-none text-[#372B52]">
      <span className="text-[24px]">{n}</span>{' '}<span className="text-[12.5px]">{mot ? 'voix ' : ''}sur {sur}</span>
    </span>
  )
}

/** Une seule réponse, en grand : la sienne en solo (« Ton choix »), sans « La famille a choisi » ni 100 % / 0 %.
 *  `tete` : la personne choisie ; `plutot` : ce qu'on n'a pas choisi. */
export function SeuleReponse({ qui, moi, gens, emoji, tete, fond, texte, plutot }: { qui: string; moi: string; gens: Gens; emoji?: string; tete?: Member; fond: string; texte: string; plutot?: string }) {
  const m = tete ?? (qui === moi ? undefined : gens.get(qui))
  return (
    <div className="soiree-cadre flex min-h-[150px] grow flex-col items-center justify-center gap-2.5 rounded-2xl px-4 py-5 text-center" style={{ background: fond }}>
      {emoji ? <span className="text-[52px] leading-none" aria-hidden="true">{emoji}</span> : m && <span className="rounded-full ring-[2.5px] ring-[#DCD0F1]"><Avatar m={m} size={76} /></span>}
      {qui !== moi && <span className="font-rond text-note font-extrabold text-[#372B52]">Réponse {elideDe(nomDe(gens.get(qui), moi))}</span>}
      <p className="font-rond text-[27px] font-extrabold leading-[1.12] text-[#372B52] [text-wrap:balance]">{texte}</p>
      {plutot && <p className="max-w-[260px] text-note font-bold leading-snug text-[#372B52] [text-wrap:balance]">plutôt que : {plutot}</p>}
    </div>
  )
}

// ───────────── Qui est le plus susceptible de… ─────────────
export function JouerProbable({ c, joueurs, gens, moi, repondre }: { c: ContenuDirect; joueurs: string[]; gens: Gens; moi: string; repondre: (v: string) => void }) {
  const [choix, setChoix] = useState<string | null>(null)
  const elu = choix && joueurs.includes(choix) ? choix : null
  return (
    <>
      {/* à sept et plus : les têtes, cinq par rangée ; les cases à deux par ligne poussaient le bouton sous l'écran */}
      {joueurs.length > NOMBREUX ? (
        <div className="soiree-cadre mt-3 rounded-2xl bg-[#F9F6FF] px-1.5 py-2">
          <GrilleJoueurs joueurs={[...joueurs.filter((j) => j === moi), ...joueurs.filter((j) => j !== moi)]} gens={gens} moi={moi} choisi={elu} onChoisir={(j) => { select(); setChoix(j) }} dit="Pour qui votes-tu ?" />
        </div>
      ) : <div className="mt-3 grid grid-cols-2 gap-2">
        {joueurs.map((j) => (
          <button key={j} type="button" aria-pressed={elu === j} onClick={() => { select(); setChoix(j) }}
            className={`soiree-petit flex min-h-12 min-w-0 items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-3 text-left font-rond text-note font-extrabold ${elu === j ? 'bg-(--accent) text-white' : 'bg-[#F9F6FF] text-[#372B52]'}`}>
            {gens.get(j) ? <Avatar m={gens.get(j)!} size={34} /> : <span className="h-[34px] w-[34px] rounded-full bg-neutral-300" />}
            <span className="min-w-0 truncate">{nomDe(gens.get(j), moi)}</span>
          </button>
        ))}
      </div>}
      <button type="button" disabled={!elu} onClick={() => elu && repondre(elu)} className={`${gros} mt-3.5 ${elu ? 'bg-(--accent) text-white' : 'bg-[#F9F6FF] text-[#372B52]'}`}>
        {elu ? `Voter pour ${nomDe(gens.get(elu), moi)}` : 'Touche une personne'}
      </button>
    </>
  )
}

export function VerdictProbable({ s, moi, gens }: { s: SalonDirect; moi: string; gens: Gens }) {
  const r = Object.entries(s.reponses ?? {}).filter(([, v]) => typeof v === 'string') as [string, string][]
  if (!r.length) return <p className="soiree-cadre rounded-2xl bg-[#F9F6FF] p-3 text-center font-rond text-sous font-extrabold text-[#372B52]">Personne n’a voté à celle-là.</p>
  if (r.length === 1) return <SeuleReponse qui={r[0][0]} moi={moi} gens={gens} tete={gens.get(r[0][1])} fond="#E9E0FA" texte={r[0][1] === moi ? 'Toi !' : nomDe(gens.get(r[0][1]), moi)} />
  const pour = new Map<string, string[]>(s.joueurs.map((j) => [j, []]))
  for (const [votant, cible] of r) pour.set(cible, [...(pour.get(cible) ?? []), votant])
  const tri = [...pour.entries()].sort((a, b) => b[1].length - a[1].length)
  const max = tri[0]?.[1].length ?? 0
  // trois personnes ou plus : une ligne chacune (les votants en visages à droite), pour que tout tienne dans la carte
  const serre = tri.length >= 3
  // à six et plus, celles qui n'ont eu aucune voix partagent la dernière ligne : à dix, la liste cachait la suite
  const sansVoix = tri.length >= NOMBREUX ? tri.filter(([, v]) => !v.length).map(([k]) => k).sort((a, b) => Number(b === moi) - Number(a === moi)) : []
  const lignes = sansVoix.length > 1 ? tri.filter(([, v]) => v.length) : tri
  if (serre) return (
    <div className="space-y-1.5">
      {lignes.map(([cible, votants]) => {
        const tete = max > 0 && votants.length === max
        return (
          <div key={cible} className={`soiree-cadre flex ${tri.length > 4 ? 'min-h-[40px] py-1' : 'min-h-[46px] py-1.5'} items-center gap-2 rounded-2xl pl-1.5 pr-2.5 ${tete ? 'bg-[#E9E0FA]' : 'bg-white'}`} aria-label={`${nomDe(gens.get(cible), moi)} : ${votants.length} voix`}>
            {gens.get(cible) && <Avatar m={gens.get(cible)!} size={30} />}
            <span className="min-w-0 truncate font-rond text-note font-extrabold text-[#372B52]">{nomDe(gens.get(cible), moi)}</span>
            {tete && <Crown size={14} className="shrink-0 text-[#372B52] max-[359px]:hidden" fill="#FB7185" aria-hidden />}
            <span className="ml-auto flex shrink-0 items-center gap-1.5">
              {s.reponses?.[moi] === cible && <span className="shrink-0 whitespace-nowrap rounded-full bg-[#5D468E] px-1.5 py-0.5 max-[359px]:sr-only text-[9.5px] font-extrabold uppercase text-[#F4EFFC]">Ton vote</span>}
              <Visages ids={votants} gens={gens} max={3} />
              <span className="w-[52px] whitespace-nowrap text-right font-rond text-[17px] font-extrabold leading-none text-[#372B52]">{votants.length} <span className="text-[11px]">sur {r.length}</span></span>
            </span>
          </div>
        )
      })}
      {sansVoix.length > 1 && (
        <div className="soiree-cadre flex min-h-[40px] items-center gap-2 rounded-2xl bg-white/80 py-1 pl-2 pr-2.5" aria-label={`Aucune voix : ${sansVoix.map((j) => nomDe(gens.get(j), moi)).join(', ')}`}>
          <Visages ids={sansVoix} gens={gens} max={5} />
          <span className="min-w-0 flex-1 text-[12px] font-bold leading-tight text-neutral-700">{nomsEnsemble(sansVoix.map((j) => nomDe(gens.get(j), moi)))}</span>
          <span className="shrink-0 font-rond text-[13px] font-extrabold leading-none text-[#372B52]">Aucune voix</span>
        </div>
      )}
    </div>
  )
  return (
    <div className="space-y-2">
      {tri.map(([cible, votants]) => {
        const tete = max > 0 && votants.length === max
        return (
          <div key={cible} className={`soiree-cadre relative overflow-hidden rounded-2xl p-2.5 ${tete ? 'bg-[#E9E0FA]' : 'bg-white'}`}>
            <span className="relative flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                {gens.get(cible) && <Avatar m={gens.get(cible)!} size={34} />}
                <span className="min-w-0 truncate font-rond text-sous font-extrabold text-[#372B52]">{nomDe(gens.get(cible), moi)}</span>
                {tete && <Crown size={16} className="shrink-0 text-[#372B52]" fill="#FB7185" aria-hidden />}
              </span>
              <Voix n={votants.length} sur={r.length} mot />
            </span>
            <span className="relative mt-1.5 flex items-center gap-1.5 text-[11.5px] font-bold text-neutral-700">
              {votants.length > 0 ? <><Visages ids={votants} gens={gens} /><span className="min-w-0 truncate">{votants.map((id) => nomDe(gens.get(id), moi)).join(', ')}</span></> : 'Aucune voix'}
              {s.reponses?.[moi] === cible && <span className="soiree-sticker shrink-0 whitespace-nowrap rounded-full bg-[#5D468E] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#F4EFFC]" style={{ '--rot': '-4deg' } as CSSProperties}>Ton vote</span>}
            </span>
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
      <div className="mt-3 flex grow flex-col items-stretch gap-2">
        {items.map((t, i) => (
          <div key={i} className="contents">
            {i === 1 && <span className="soiree-petit mx-auto -my-1 z-10 rounded-full bg-[#5D468E] px-3 py-0.5 font-rond text-note font-extrabold text-[#F4EFFC]">OU</span>}
            <button type="button" onClick={() => repondre(i)} className="soiree-bouton soiree-choix min-h-[76px] grow basis-0 rounded-2xl px-4 py-3 font-rond font-extrabold leading-snug text-[#372B52]" style={{ background: COTES[i].fond }}>{texteCarte(t)}</button>
          </div>
        ))}
      </div>
    </>
  )
}

export function VerdictDilemme({ s, moi, gens }: { s: SalonDirect; moi: string; gens: Gens }) {
  const items = s.contenu.items ?? []
  const r = Object.entries(s.reponses ?? {})
  if (!r.length) return <p className="soiree-cadre rounded-2xl bg-[#F9F6FF] p-3 text-center font-rond text-sous font-extrabold text-[#372B52]">Personne n’a choisi à celui-là.</p>
  if (r.length === 1 && items[Number(r[0][1])]) return <SeuleReponse qui={r[0][0]} moi={moi} gens={gens} fond={COTES[Number(r[0][1])].fond} texte={texteCarte(items[Number(r[0][1])])} plutot={items[1 - Number(r[0][1])] ? texteCarte(items[1 - Number(r[0][1])]) : undefined} />
  const pcts = pourcentages(items.map((_, i) => r.filter(([, v]) => v === i).length))
  return (
    <div className="space-y-2.5">
      {items.map((t, i) => {
        const ids = r.filter(([, v]) => v === i).map(([k]) => k)
        const pct = pcts[i]
        return (
          <div key={i} className="soiree-cadre relative overflow-hidden rounded-2xl bg-[#F9F6FF] p-3">
            <span className="soiree-barre soiree-remplit absolute inset-y-0 left-0" style={{ width: `${pct}%`, background: COTES[i].fond }} aria-hidden="true" />
            <span className="relative flex items-center justify-between gap-2">
              <span className="min-w-0 font-rond text-note font-extrabold leading-snug text-[#372B52]">{texteCarte(t)}</span>
              <Voix n={ids.length} sur={r.length} />
            </span>
            <span className="relative mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] font-bold text-[#372B52]">
              {ids.length > 0 && <><Visages ids={ids} gens={gens} max={12} /><span className="min-w-0 leading-snug">{ids.map((id) => nomDe(gens.get(id), moi)).join(', ')}</span></>}
              {s.reponses?.[moi] === i && <span className="soiree-sticker shrink-0 whitespace-nowrap rounded-full bg-[#5D468E] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#F4EFFC]" style={{ '--rot': '-4deg' } as CSSProperties}>Ton choix</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/** Ce que dit le compagnon une fois tout révélé. */
export function bulleFamille(jeu: JeuDirect, s: SalonDirect, moi: string, gens: Gens): string {
  const r = Object.entries(s.reponses ?? {})
  if (jeu === 'probable') {
    const n = new Map<string, number>()
    for (const [, v] of r) if (typeof v === 'string') n.set(v, (n.get(v) ?? 0) + 1)
    const max = Math.max(0, ...n.values())
    const elus = [...n.entries()].filter(([, k]) => k === max).map(([id]) => id)
    if (elus.includes(moi)) return elus.length > 1 ? 'Égalité, et tu en fais partie ! Tu te défends ?' : `C’est toi${max === r.length ? ', à l’unanimité' : ''} ! Tu assumes ?`
    return elus.length === 1 ? `C’est ${nomDe(gens.get(elus[0]), moi)}${max === r.length ? ', à l’unanimité' : ''} ! Une défense à faire entendre ?` : 'Égalité ! On en débat ?'
  }
  if (jeu === 'dilemme') {
    const a = r.filter(([, v]) => v === 0).length
    if (a === 0 || a === r.length) return 'Tout le monde a choisi pareil : quelle famille !'
    return a * 2 === r.length ? 'Pile moitié-moitié : la famille est coupée en deux !' : 'Les avis sont partagés. Chacun défend son choix ?'
  }
  return 'Les choix sont révélés !'
}
