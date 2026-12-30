import { useState } from 'react'
import { elideDe, elideQue } from '../lib/elision'
import { Check } from 'lucide-react'
import { texteCarte, type ContenuDirect, type SalonDirect } from '../lib/soireesDirect'
import { select } from '../lib/haptic'
import type { Member } from '../lib/types'
import { Avatar } from './ui'
import { NOMBREUX } from './joueursNombreux'

// Le jeu de soirée en direct en deux temps, « Qui me connaît ? » (Elisa, 10 déc.) : étape 1, chacun écrit en secret ;
// étape 2, la vedette touche les bonnes réponses. Pas de chrono : on joue en famille, à son rythme. (« Qui l’a écrit ? »
// et « Deux vérités, un mensonge » sont retirés, 21 déc.)

type Gens = Map<string, Member>
const nomDe = (m: Member | undefined, moi: string) => (!m ? 'Quelqu’un' : m.id === moi ? 'Toi' : m.display_name)
const gros = 'soiree-bouton w-full rounded-2xl py-3 font-rond text-sous font-extrabold uppercase tracking-wide disabled:opacity-55'
const champ = 'w-full min-w-0 rounded-xl border-[2.5px] border-[#DCD0F1] bg-white px-3 py-2.5 font-rond text-[length:max(17px,var(--t-corps))] font-extrabold text-[#372B52] outline-hidden focus-visible:ring-2 focus-visible:ring-[#DCD0F1]'

// ───────────── Étape 1 : écrire ─────────────
export function JouerConnait({ c, gens, moi, repondre }: { c: ContenuDirect; gens: Gens; moi: string; repondre: (v: string) => void }) {
  const [t, setT] = useState('')
  const ok = t.trim().length > 0
  const vedette = gens.get(c.vedette ?? '')
  const jeSuis = c.vedette === moi
  return (
    <form className="flex grow flex-col" onSubmit={(e) => { e.preventDefault(); if (ok) repondre(t.trim()) }}>
      <span className="mb-2 inline-flex items-center gap-1.5 self-start rounded-full border-2 border-[#DCD0F1] bg-white py-0.5 pl-0.5 pr-3">
        {vedette && <Avatar m={vedette} size={24} />}
        <span className="text-[11px] font-extrabold uppercase text-(--accent)">{jeSuis ? 'C’est toi la vedette !' : `Devine la réponse ${elideDe(nomDe(vedette, moi))} !`}</span>
      </span>
      <p className="soiree-question mb-3 font-rond font-extrabold leading-snug text-[#372B52]">{texteCarte(c.q)}</p>
      <div className="soiree-cadre mb-3.5 rounded-2xl bg-[#F9F6FF] p-3">
        <span className="mb-1.5 block text-[11px] font-extrabold uppercase text-neutral-600">{jeSuis ? 'Ta vraie réponse secrète' : `Ce ${elideQue(nomDe(vedette, moi))} va répondre`}</span>
        <input className={champ} maxLength={45} value={t} onChange={(e) => setT(e.target.value)} placeholder="En 1 à 4 mots…" aria-label="Ta réponse" enterKeyHint="done" autoComplete="off" />
      </div>
      <button type="submit" data-garde-clavier="" disabled={!ok} className={`${gros} ${ok ? 'bg-(--accent) text-white' : 'bg-[#F9F6FF] text-[#372B52]'}`}>{ok ? 'Envoyer ma réponse' : 'Écris ta réponse'}</button>
    </form>
  )
}

// ───────────── Étape 2 : voter ─────────────
/** Une réponse dans une demi-ligne (à six et plus : neuf réponses en pleine largeur faisaient deux écrans). */
function ReponseCourte({ m, nom, texte, ok }: { m: Member | undefined; nom: string; texte: string; ok: boolean }) {
  return (
    <>
      <span className="relative shrink-0">
        {m && <Avatar m={m} size={28} />}
        {ok && <span aria-hidden="true" className="anim-pop absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full border-[1.5px] border-[#DCD0F1] bg-white text-[#372B52]"><Check size={10} strokeWidth={4} /></span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[10.5px] font-extrabold text-neutral-600">{nom}</span>
        <span className="line-clamp-3 wrap-anywhere font-rond text-[12.5px] font-extrabold leading-tight text-[#372B52]">« {texte} »</span>
      </span>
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
      <div className="soiree-cadre mb-3 rounded-2xl bg-[#E9E0FA] p-3 text-center">
        <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-neutral-800">⭐ Réponse {elideDe(jeSuis ? 'toi, la vedette' : nomDe(gens.get(ved), moi))}</span>
        <p className="font-rond text-[22px] font-extrabold text-[#372B52]">{reponses[ved] ? `« ${reponses[ved]} »` : '(pas de réponse)'}</p>
      </div>
      <p className="mb-2.5 text-center text-note font-extrabold text-[#372B52]">{jeSuis ? 'Touche les réponses justes, même avec une faute :' : `${nomDe(gens.get(ved), moi)} choisit les bonnes réponses…`}</p>
      <div className={autres.length >= NOMBREUX - 1 ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
        {autres.map(([k, t]) => {
          const on = ok.includes(k)
          if (autres.length >= NOMBREUX - 1) return (
            <button key={k} type="button" disabled={!jeSuis} aria-pressed={on} onClick={() => { select(); setOk(on ? ok.filter((x) => x !== k) : [...ok, k]) }} className={`soiree-carte flex min-h-[52px] min-w-0 items-center gap-2 rounded-2xl p-2 text-left ${on ? 'bg-[#6EE7B7]' : 'bg-white'}`}>
              <ReponseCourte m={gens.get(k)} nom={nomDe(gens.get(k), moi)} texte={t} ok={on} />
            </button>
          )
          return (
            <button key={k} type="button" disabled={!jeSuis} aria-pressed={on} onClick={() => { select(); setOk(on ? ok.filter((x) => x !== k) : [...ok, k]) }} className={`soiree-carte flex w-full items-center justify-between gap-2 rounded-2xl p-2.5 text-left ${on ? 'bg-[#6EE7B7]' : 'bg-white'}`}>
              <span className="flex min-w-0 items-center gap-2">
                {gens.get(k) && <Avatar m={gens.get(k)!} size={30} />}
                <span className="min-w-0">
                  <span className="block text-[11px] font-extrabold text-neutral-600">{k === moi ? 'Ta proposition' : nomDe(gens.get(k), moi)}</span>
                  <span className="block wrap-break-word font-rond text-sous font-extrabold text-[#372B52]">« {t} »</span>
                </span>
              </span>
              {on ? <span className="soiree-sticker flex shrink-0 items-center gap-1 rounded-full bg-[#5D468E] px-2.5 py-1 text-[10.5px] font-extrabold text-[#6EE7B7]"><Check size={12} strokeWidth={3.5} /> Juste</span>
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
export function VerdictConnait({ s, moi, gens }: PropsVerdict) {
  const ved = s.contenu.vedette ?? ''
  const reponses = s.vue?.reponses ?? {}
  const justes = (votesDe(s)[ved] ?? []) as string[]
  // les bonnes réponses d'abord, puis la mienne : à dix, on ne les cherche pas dans la liste
  const rang = (k: string) => (justes.includes(k) ? 0 : k === moi ? 1 : 2)
  const autres = Object.entries(reponses).filter(([k]) => k !== ved).sort(([a], [b]) => rang(a) - rang(b))
  const nombreux = autres.length >= NOMBREUX - 1
  return (
    <>
      <div className="soiree-cadre mb-2.5 rounded-2xl bg-[#E9E0FA] p-3 text-center">
        <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-neutral-800">⭐ {ved === moi ? 'Ta réponse' : `La réponse ${elideDe(nomDe(gens.get(ved), moi))}`}</span>
        <p className="font-rond text-[22px] font-extrabold text-[#372B52]">{reponses[ved] ? `« ${reponses[ved]} »` : '(pas de réponse)'}</p>
      </div>
      <div className={nombreux ? 'grid grid-cols-2 gap-1.5' : 'space-y-1.5'}>
        {autres.map(([k, t]) => {
          const ok = justes.includes(k)
          if (nombreux) return (
            <div key={k} role="group" aria-label={`${nomDe(gens.get(k), moi)} : ${ok ? 'juste' : 'raté'}`} className={`flex min-h-[50px] min-w-0 items-center gap-2 rounded-2xl border-[2.5px] border-[#DCD0F1] p-1.5 ${ok ? 'bg-[#6EE7B7] shadow-[0_3px_10px_rgba(74,49,133,0.10)]' : 'bg-white/85'}`}>
              <ReponseCourte m={gens.get(k)} nom={nomDe(gens.get(k), moi)} texte={t} ok={ok} />
            </div>
          )
          return (
            <div key={k} className={`flex items-center justify-between gap-2 rounded-2xl border-[2.5px] border-[#DCD0F1] p-2.5 shadow-[0_3px_10px_rgba(74,49,133,0.10)] ${ok ? 'bg-[#6EE7B7]' : 'bg-white'}`}>
              <span className="flex min-w-0 items-center gap-2">
                {gens.get(k) && <Avatar m={gens.get(k)!} size={26} />}
                <span className="min-w-0"><span className="block text-[11px] font-extrabold text-neutral-600">{nomDe(gens.get(k), moi)}</span><span className="block wrap-break-word font-rond text-note font-extrabold text-[#372B52]">« {t} »</span></span>
              </span>
              <span className={`shrink-0 rounded-full border border-[#DCD0F1] px-2.5 py-0.5 text-[10.5px] font-extrabold ${ok ? 'bg-white' : 'bg-neutral-200 text-neutral-600'}`}>{ok ? '✓ Juste' : 'Raté'}</span>
            </div>
          )
        })}
      </div>
    </>
  )
}

export function bulleDeux(_jeu: 'connait', s: SalonDirect, moi: string, gens: Gens): string {
  const ved = s.contenu.vedette ?? ''
  const justes = ((votesDe(s)[ved] ?? []) as string[]).length
  return justes > 0 ? `${justes} personne${justes > 1 ? 's connaissent' : ' connaît'} vraiment ${nomDe(gens.get(ved), moi) === 'Toi' ? 'tes goûts' : nomDe(gens.get(ved), moi)} !` : `Personne n’avait deviné : ${ved === moi ? 'tu es' : `${nomDe(gens.get(ved), moi)} est`} imprévisible !`
}
