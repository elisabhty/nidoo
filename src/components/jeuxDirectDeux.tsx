import { useState } from 'react'
import { Check } from 'lucide-react'
import { texteCarte, type ContenuDirect, type SalonDirect } from '../lib/soireesDirect'
import { select } from '../lib/haptic'
import type { Member } from '../lib/types'
import { Avatar } from './ui'

// Les jeux de soirée en direct en deux temps (Elisa, 10 déc. : sa maquette « Qui l’a écrit ?, 2 Vérités & Qui me
// connaît ? — Temps réel »). Étape 1 : chacun écrit en secret. Étape 2 : on devine l'auteur de chaque réponse, le
// mensonge de chacun, ou la vedette touche les bonnes réponses. Pas de chrono : on joue en famille, à son rythme.

type Gens = Map<string, Member>
const nomDe = (m: Member | undefined, moi: string) => (!m ? 'Quelqu’un' : m.id === moi ? 'Toi' : m.display_name)
const gros = 'soiree-bouton w-full rounded-2xl py-3 font-rond text-sous font-extrabold uppercase tracking-wide disabled:opacity-55'
const champ = 'w-full min-w-0 rounded-xl border-[2.5px] border-[#111] bg-white px-3 py-2.5 font-rond text-sous font-extrabold text-[#111] outline-hidden focus-visible:ring-2 focus-visible:ring-[#111]'

function Visages({ ids, gens }: { ids: string[]; gens: Gens }) {
  return (
    <span className="flex -space-x-1.5">
      {ids.slice(0, 6).map((id) => { const m = gens.get(id); return m ? <span key={id} className="rounded-full ring-2 ring-white"><Avatar m={m} size={22} /></span> : null })}
    </span>
  )
}

function Puce({ m, moi, on, gris, onClick }: { m?: Member; moi: string; on: boolean; gris?: boolean; onClick?: () => void }) {
  return (
    <button type="button" aria-pressed={on} disabled={!onClick} onClick={onClick} className={`flex min-h-9 items-center gap-1 rounded-xl border-2 py-0.5 pl-0.5 pr-2.5 text-[12.5px] font-extrabold ${on ? 'border-[#111] bg-(--accent) text-white shadow-[2px_2px_0_#111]' : gris ? 'border-neutral-400 bg-neutral-200/80 text-neutral-500' : 'border-[#111] bg-white text-[#111] shadow-[2px_2px_0_#111]'}`}>
      {m ? <Avatar m={m} size={24} /> : null}
      {nomDe(m, moi)}
    </button>
  )
}

// ───────────── Étape 1 : écrire ─────────────
export function JouerEcrit({ c, repondre }: { c: ContenuDirect; repondre: (v: string) => void }) {
  const [t, setT] = useState('')
  const ok = t.trim().length > 0
  return (
    <form className="flex grow flex-col" onSubmit={(e) => { e.preventDefault(); if (ok) repondre(t.trim()) }}>
      <p className="soiree-question mb-3 font-rond font-extrabold leading-snug text-[#111]">{texteCarte(c.q)}</p>
      <div className="soiree-cadre mb-3.5 rounded-2xl bg-[#FEF9EE] p-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase text-neutral-600">Ta réponse secrète</span>
          <span className="rounded-full border border-[#111] bg-white px-2 py-0.5 text-[11px] font-extrabold">{t.length} / 40</span>
        </div>
        <input className={champ} maxLength={40} value={t} onChange={(e) => setT(e.target.value)} placeholder="Court et percutant…" aria-label="Ta réponse secrète" enterKeyHint="send" />
      </div>
      <button type="submit" disabled={!ok} className={`${gros} ${ok ? 'bg-(--accent) text-white' : 'bg-[#FEF9EE] text-[#111]'}`}>{ok ? 'Envoyer ma réponse' : 'Écris ta réponse'}</button>
    </form>
  )
}

export function JouerVerites({ c, repondre }: { c: ContenuDirect; repondre: (v: { phrases: string[]; mensonge: number }) => void }) {
  const [p, setP] = useState(['', '', ''])
  const ok = p.every((x) => x.trim().length >= 2)
  const lignes = [
    { label: 'Vrai 1', fond: '#6EE7B7', place: 'Un fait sur toi…' },
    { label: 'Vrai 2', fond: '#6EE7B7', place: 'Un autre fait…' },
    { label: 'Faux 🤥', fond: '#FB7185', place: 'À toi de bluffer…' },
  ]
  return (
    <form data-ok className="flex grow flex-col" onSubmit={(e) => { e.preventDefault(); if (ok) repondre({ phrases: p.map((x) => x.trim()), mensonge: 2 }) }}>
      <p className="mb-2.5 font-rond text-sous font-extrabold leading-snug text-[#111]">Thème : {texteCarte(c.q)}</p>
      <div className="mb-3.5 flex grow flex-col gap-2">
        {lignes.map((l, i) => (
          <label key={i} className="soiree-petit flex max-h-[124px] grow items-center gap-2 rounded-2xl bg-[#FEF9EE] p-2">
            <span className="shrink-0 rounded-lg border border-[#111] px-2 py-0.5 text-[10.5px] font-extrabold uppercase" style={{ background: l.fond }}>{l.label}</span>
            <input enterKeyHint={i < lignes.length - 1 ? 'next' : 'send'} className="min-w-0 flex-1 bg-transparent text-appel font-bold text-[#111] outline-hidden" maxLength={80} value={p[i]} placeholder={l.place}
              onChange={(e) => setP(p.map((x, k) => (k === i ? e.target.value : x)))} />
          </label>
        ))}
      </div>
      <p className="mb-3 text-center text-[11.5px] font-bold text-neutral-700">Les trois phrases seront mélangées : personne ne saura laquelle est fausse.</p>
      <button type="submit" disabled={!ok} className={`${gros} ${ok ? 'bg-(--accent) text-white' : 'bg-[#FEF9EE] text-[#111]'}`}>{ok ? 'Envoyer mes 3 phrases' : 'Remplis tes 3 phrases'}</button>
    </form>
  )
}

export function JouerConnait({ c, gens, moi, repondre }: { c: ContenuDirect; gens: Gens; moi: string; repondre: (v: string) => void }) {
  const [t, setT] = useState('')
  const ok = t.trim().length > 0
  const vedette = gens.get(c.vedette ?? '')
  const jeSuis = c.vedette === moi
  return (
    <form className="flex grow flex-col" onSubmit={(e) => { e.preventDefault(); if (ok) repondre(t.trim()) }}>
      <span className="mb-2 inline-flex items-center gap-1.5 self-start rounded-full border-2 border-[#111] bg-white py-0.5 pl-0.5 pr-3">
        {vedette && <Avatar m={vedette} size={24} />}
        <span className="text-[11px] font-extrabold uppercase text-(--accent)">{jeSuis ? 'C’est toi la vedette !' : `Devine la réponse de ${nomDe(vedette, moi)} !`}</span>
      </span>
      <p className="soiree-question mb-3 font-rond font-extrabold leading-snug text-[#111]">{texteCarte(c.q)}</p>
      <div className="soiree-cadre mb-3.5 rounded-2xl bg-[#FEF9EE] p-3">
        <span className="mb-1.5 block text-[11px] font-extrabold uppercase text-neutral-600">{jeSuis ? 'Ta vraie réponse secrète' : `Ce que ${nomDe(vedette, moi)} va répondre`}</span>
        <input className={champ} maxLength={45} value={t} onChange={(e) => setT(e.target.value)} placeholder="En 1 à 4 mots…" aria-label="Ta réponse" enterKeyHint="send" />
      </div>
      <button type="submit" disabled={!ok} className={`${gros} ${ok ? 'bg-(--accent) text-white' : 'bg-[#FEF9EE] text-[#111]'}`}>{ok ? 'Envoyer ma réponse' : 'Écris ta réponse'}</button>
    </form>
  )
}

// ───────────── Étape 2 : voter ─────────────
export function VoterEcrit({ s, gens, moi, monTexte, repondre }: { s: SalonDirect; gens: Gens; moi: string; monTexte: string | null; repondre: (v: (string | null)[]) => void }) {
  const cartes = s.vue?.cartes ?? []
  // ma propre carte : celle dont le texte est le mien (la première, si deux sont pareilles)
  const mienne = monTexte == null ? -1 : cartes.findIndex((t) => t === monTexte)
  const [choix, setChoix] = useState<(string | null)[]>(() => cartes.map(() => null))
  const candidats = s.joueurs.filter((j) => j !== moi)
  const manque = cartes.filter((_, i) => i !== mienne && !choix[i]).length
  return (
    <>
      <p className="mb-2.5 text-center text-note font-extrabold text-[#111]">Pour chaque réponse, touche son auteur :</p>
      <div className="space-y-2.5">
        {cartes.map((t, i) => (
          <div key={i} className="soiree-cadre rounded-2xl bg-[#FEF9EE] p-2.5">
            <p className="mb-2 text-center font-rond text-sous font-extrabold leading-snug text-[#111]">« {t} »</p>
            {i === mienne ? (
              <p className="text-center"><span className="rounded-full border-2 border-[#111] bg-[#DDD6FE] px-2.5 py-0.5 text-[11.5px] font-extrabold">🤫 C’est ta réponse</span></p>
            ) : (
              <div className="flex flex-wrap justify-center gap-1.5">
                {candidats.map((j) => <Puce key={j} m={gens.get(j)} moi={moi} on={choix[i] === j} onClick={() => { select(); setChoix(choix.map((x, k) => (k === i ? (x === j ? null : j) : x))) }} />)}
              </div>
            )}
          </div>
        ))}
      </div>
      <button type="button" disabled={manque > 0} onClick={() => repondre(choix.map((x, i) => (i === mienne ? null : x)))} className={`${gros} mt-3.5 ${manque > 0 ? 'bg-[#FEF9EE] text-[#111]' : 'bg-(--accent) text-white'}`}>{manque > 0 ? `Encore ${manque} à deviner` : 'Envoyer mes votes'}</button>
    </>
  )
}

export function VoterVerites({ s, gens, moi, repondre }: { s: SalonDirect; gens: Gens; moi: string; repondre: (v: Record<string, number>) => void }) {
  const profils = Object.entries(s.vue?.profils ?? {}).filter(([k]) => k !== moi)
  const [choix, setChoix] = useState<Record<string, number>>({})
  const manque = profils.filter(([k]) => choix[k] === undefined).length
  return (
    <>
      <p className="mb-2.5 text-center text-note font-extrabold text-[#111]">Pour chacun, touche la phrase qui est un MENSONGE :</p>
      <div className="space-y-2.5">
        {profils.map(([k, phrases]) => (
          <div key={k} className="soiree-cadre rounded-2xl bg-[#FEF9EE] p-2.5">
            <p className="mb-2 flex items-center gap-1.5 font-rond text-sous font-extrabold text-[#111]">{gens.get(k) && <Avatar m={gens.get(k)!} size={26} />}{nomDe(gens.get(k), moi)}</p>
            <div className="space-y-1.5">
              {phrases.map((ph, i) => (
                <button key={i} type="button" aria-pressed={choix[k] === i} onClick={() => { select(); setChoix({ ...choix, [k]: i }) }} className={`soiree-carte flex w-full items-center justify-between gap-2 rounded-xl p-2.5 text-left text-note font-extrabold text-[#111] ${choix[k] === i ? 'bg-[#FB7185]' : 'bg-white'}`}>
                  <span>{ph}</span>{choix[k] === i && <span className="shrink-0 rounded-full bg-[#111] px-2 py-0.5 text-[10px] text-white">🤥 Mensonge ?</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
        {profils.length === 0 && <p className="text-center text-note font-bold text-neutral-600">Personne d’autre n’a écrit : il n’y a rien à deviner.</p>}
      </div>
      <button type="button" disabled={manque > 0} onClick={() => repondre(choix)} className={`${gros} mt-3.5 ${manque > 0 ? 'bg-[#FEF9EE] text-[#111]' : 'bg-(--accent) text-white'}`}>{manque > 0 ? `Encore ${manque} à deviner` : 'Envoyer mes votes'}</button>
    </>
  )
}

/** La vedette touche les bonnes réponses ; les autres regardent. */
export function ValiderConnait({ s, gens, moi, repondre }: { s: SalonDirect; gens: Gens; moi: string; repondre: (v: string[]) => void }) {
  const ved = s.contenu.vedette ?? ''
  const jeSuis = ved === moi
  const reponses = s.vue?.reponses ?? {}
  const autres = Object.entries(reponses).filter(([k]) => k !== ved)
  const [ok, setOk] = useState<string[]>([])
  return (
    <>
      <div className="soiree-cadre mb-3 rounded-2xl bg-[#FDE047] p-3 text-center">
        <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-neutral-800">⭐ Réponse de {jeSuis ? 'toi, la vedette' : nomDe(gens.get(ved), moi)}</span>
        <p className="font-rond text-[22px] font-extrabold text-[#111]">{reponses[ved] ? `« ${reponses[ved]} »` : '(pas de réponse)'}</p>
      </div>
      <p className="mb-2.5 text-center text-note font-extrabold text-[#111]">{jeSuis ? 'Touche les réponses justes, même avec une faute :' : `${nomDe(gens.get(ved), moi)} choisit les bonnes réponses…`}</p>
      <div className="space-y-2">
        {autres.map(([k, t]) => {
          const on = ok.includes(k)
          return (
            <button key={k} type="button" disabled={!jeSuis} aria-pressed={on} onClick={() => { select(); setOk(on ? ok.filter((x) => x !== k) : [...ok, k]) }} className={`soiree-carte flex w-full items-center justify-between gap-2 rounded-2xl p-2.5 text-left ${on ? 'bg-[#6EE7B7]' : 'bg-white'}`}>
              <span className="flex min-w-0 items-center gap-2">
                {gens.get(k) && <Avatar m={gens.get(k)!} size={30} />}
                <span className="min-w-0">
                  <span className="block text-[11px] font-extrabold text-neutral-600">{k === moi ? 'Ta proposition' : nomDe(gens.get(k), moi)}</span>
                  <span className="block wrap-break-word font-rond text-sous font-extrabold text-[#111]">« {t} »</span>
                </span>
              </span>
              {on ? <span className="soiree-sticker flex shrink-0 items-center gap-1 rounded-full bg-[#111] px-2.5 py-1 text-[10.5px] font-extrabold text-[#6EE7B7]"><Check size={12} strokeWidth={3.5} /> Juste</span>
                : <span className="shrink-0 rounded-full border border-neutral-300 bg-neutral-100 px-2.5 py-1 text-[10.5px] font-extrabold text-neutral-500">{jeSuis ? 'Toucher' : 'En attente'}</span>}
            </button>
          )
        })}
      </div>
      {jeSuis && <button type="button" onClick={() => repondre(ok)} className={`${gros} mt-3.5 bg-(--accent) text-white`}>Valider ({ok.length} juste{ok.length > 1 ? 's' : ''})</button>}
    </>
  )
}

// ───────────── Les verdicts ─────────────
type PropsVerdict = { s: SalonDirect; moi: string; gens: Gens }
const votesDe = (s: SalonDirect) => ((s.reponses as Record<string, unknown> | null)?.votes ?? {}) as Record<string, unknown>

/** Qui l'a écrit : l'auteur de chaque carte et qui l'a trouvé ; un point par bonne réponse. */
export function scoresEcrit(s: SalonDirect) {
  const auteurs = ((s.reponses as Record<string, unknown> | null)?.auteurs ?? []) as string[]
  const votes = votesDe(s) as Record<string, (string | null)[]>
  const points: Record<string, number> = {}
  const cartes = (s.vue?.cartes ?? []).map((t, i) => {
    const trouve = Object.entries(votes).filter(([, v]) => Array.isArray(v) && v[i] === auteurs[i]).map(([k]) => k)
    for (const k of trouve) points[k] = (points[k] ?? 0) + 1
    return { texte: t, auteur: auteurs[i], trouve }
  })
  return { cartes, points }
}

export function VerdictEcrit({ s, moi, gens }: PropsVerdict) {
  const { cartes, points } = scoresEcrit(s)
  const top = Object.entries(points).sort((a, b) => b[1] - a[1])[0]
  return (
    <>
      <div className="space-y-2">
        {cartes.map((c, i) => (
          <div key={i} className="soiree-cadre rounded-2xl bg-white p-2.5">
            <p className="font-rond text-sous font-extrabold text-[#111]">« {c.texte} »</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-bold text-neutral-700">
              <span className="flex items-center gap-1 font-extrabold text-(--accent)">✍️ {gens.get(c.auteur) && <Avatar m={gens.get(c.auteur)!} size={20} />}{nomDe(gens.get(c.auteur), moi)}</span>
              {c.trouve.length > 0 ? <span className="flex items-center gap-1">trouvé par <Visages ids={c.trouve} gens={gens} /></span> : <span>personne n’a trouvé 🤫</span>}
            </p>
          </div>
        ))}
      </div>
      {top && top[1] > 0 && <p className="mt-2.5 text-center"><span className="soiree-petit inline-block rounded-full bg-[#FDE047] px-3 py-1 text-note font-extrabold text-[#111]">🕵️ Meilleur détective : {nomDe(gens.get(top[0]), moi)} ({top[1]} trouvé{top[1] > 1 ? 's' : ''})</span></p>}
    </>
  )
}

export function scoresVerites(s: SalonDirect) {
  const mensonges = ((s.reponses as Record<string, unknown> | null)?.mensonges ?? {}) as Record<string, number>
  const votes = votesDe(s) as Record<string, Record<string, number>>
  return Object.entries(s.vue?.profils ?? {}).map(([k, phrases]) => {
    const votants = Object.entries(votes).filter(([v, x]) => v !== k && x && typeof x[k] === 'number')
    const trouve = votants.filter(([, x]) => x[k] === mensonges[k]).map(([v]) => v)
    const bluffes = votants.filter(([, x]) => x[k] !== mensonges[k]).map(([v]) => v)
    return { qui: k, phrases, mensonge: mensonges[k], trouve, bluffes }
  })
}

export function VerdictVerites({ s, moi, gens }: PropsVerdict) {
  const profils = scoresVerites(s)
  const top = [...profils].sort((a, b) => b.bluffes.length - a.bluffes.length)[0]
  return (
    <>
      <div className="space-y-2.5">
        {profils.map((p) => (
          <div key={p.qui} className="soiree-cadre rounded-2xl bg-white p-2.5">
            <p className="mb-1.5 flex items-center gap-1.5 font-rond text-sous font-extrabold text-[#111]">{gens.get(p.qui) && <Avatar m={gens.get(p.qui)!} size={24} />}{nomDe(gens.get(p.qui), moi)}</p>
            <div className="space-y-1">
              {p.phrases.map((ph, i) => (
                <p key={i} className={`flex items-center justify-between gap-2 rounded-xl border-2 border-[#111] px-2.5 py-1.5 text-note font-extrabold text-[#111] ${i === p.mensonge ? 'bg-[#FB7185]' : 'bg-[#6EE7B7]'}`}>
                  <span>{ph}</span><span className="shrink-0 text-[10px] uppercase">{i === p.mensonge ? '🤥 Mensonge' : '✓ Vrai'}</span>
                </p>
              ))}
            </div>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-bold text-neutral-700">
              {p.trouve.length > 0 && <span className="flex items-center gap-1">démasqué par <Visages ids={p.trouve} gens={gens} /></span>}
              {p.bluffes.length > 0 && <span className="flex items-center gap-1">a bluffé <Visages ids={p.bluffes} gens={gens} /></span>}
            </p>
          </div>
        ))}
      </div>
      {top && top.bluffes.length > 0 && <p className="mt-2.5 text-center"><span className="soiree-petit inline-block rounded-full bg-[#FDE047] px-3 py-1 text-note font-extrabold text-[#111]">👑 Meilleur bluffeur : {nomDe(gens.get(top.qui), moi)} ({top.bluffes.length} bluffé{top.bluffes.length > 1 ? 's' : ''})</span></p>}
    </>
  )
}

export function VerdictConnait({ s, moi, gens }: PropsVerdict) {
  const ved = s.contenu.vedette ?? ''
  const reponses = s.vue?.reponses ?? {}
  const justes = (votesDe(s)[ved] ?? []) as string[]
  const autres = Object.entries(reponses).filter(([k]) => k !== ved)
  return (
    <>
      <div className="soiree-cadre mb-2.5 rounded-2xl bg-[#FDE047] p-3 text-center">
        <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-neutral-800">⭐ {ved === moi ? 'Ta réponse' : `La réponse de ${nomDe(gens.get(ved), moi)}`}</span>
        <p className="font-rond text-[22px] font-extrabold text-[#111]">{reponses[ved] ? `« ${reponses[ved]} »` : '(pas de réponse)'}</p>
      </div>
      <div className="space-y-1.5">
        {autres.map(([k, t]) => {
          const ok = justes.includes(k)
          return (
            <div key={k} className={`flex items-center justify-between gap-2 rounded-2xl border-[2.5px] border-[#111] p-2.5 shadow-[2px_3px_0_#111] ${ok ? 'bg-[#6EE7B7]' : 'bg-white'}`}>
              <span className="flex min-w-0 items-center gap-2">
                {gens.get(k) && <Avatar m={gens.get(k)!} size={26} />}
                <span className="min-w-0"><span className="block text-[11px] font-extrabold text-neutral-600">{nomDe(gens.get(k), moi)}</span><span className="block wrap-break-word font-rond text-note font-extrabold text-[#111]">« {t} »</span></span>
              </span>
              <span className={`shrink-0 rounded-full border border-[#111] px-2.5 py-0.5 text-[10.5px] font-extrabold ${ok ? 'bg-white' : 'bg-neutral-200 text-neutral-600'}`}>{ok ? '✓ Juste' : 'Raté'}</span>
            </div>
          )
        })}
      </div>
    </>
  )
}

export function bulleDeux(jeu: 'ecrit' | 'verites' | 'connait', s: SalonDirect, moi: string, gens: Gens): string {
  if (jeu === 'ecrit') {
    const { points } = scoresEcrit(s)
    const n = points[moi] ?? 0
    return n > 0 ? `Tu as démasqué ${n} auteur${n > 1 ? 's' : ''} ! Prêt pour la question suivante ?` : 'Pas un seul auteur trouvé… La famille cache bien son jeu !'
  }
  if (jeu === 'verites') {
    const mien = scoresVerites(s).find((p) => p.qui === moi)
    if (mien && mien.bluffes.length > 0) return `Ton mensonge a bluffé ${mien.bluffes.length} personne${mien.bluffes.length > 1 ? 's' : ''} !`
    return 'Tous les mensonges sont tombés ! On recommence ?'
  }
  const ved = s.contenu.vedette ?? ''
  const justes = ((votesDe(s)[ved] ?? []) as string[]).length
  return justes > 0 ? `${justes} personne${justes > 1 ? 's connaissent' : ' connaît'} vraiment ${nomDe(gens.get(ved), moi) === 'Toi' ? 'tes goûts' : nomDe(gens.get(ved), moi)} !` : `Personne n’avait deviné : ${ved === moi ? 'tu es' : `${nomDe(gens.get(ved), moi)} est`} imprévisible !`
}
