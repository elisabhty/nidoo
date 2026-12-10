// « Je suis en route » (Elisa, 26 novembre, d'après la liste « Prévenir sa famille que l'on est sur le chemin du
// retour ») : dans combien de temps j'arrive, qui prévenir, et le petit mot tel qu'ils le liront. Il part comme tous
// les petits mots : dans l'appli, et sur leur widget des attentions.
import { Car, Check, CircleCheckBig, Pencil } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { arrivee, boutonPrevenir, DELAIS, libelleDelai, MAX_DETAIL_TRAJET, messageArrive, messageEnRoute, texteHeure } from '../lib/enRoute'
import { lookOf } from '../lib/look'
import { persoOf } from '../lib/persos'
import { select, success, tap } from '../lib/haptic'
import { scenesDejaVues } from '../lib/scenes'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { Avatar, Btn, Sheet } from './ui'

export function EnRouteSheet({ onClose }: { onClose: () => void }) {
  const { state, run } = useHome()
  // ceux qui ont NIDOO sur leur téléphone (un petit mot ne va pas à un bébé)
  const proches = useMemo(() => state.members.filter((m) => m.user_id && m.id !== state.me.id), [state.members, state.me.id])
  const [dans, setDans] = useState<number | null>(15)
  const [pour, setPour] = useState<string[]>(() => proches.map((m) => m.id))
  const [detail, setDetail] = useState('')
  const [editer, setEditer] = useState(false)
  const [etat, setEtat] = useState<'pret' | 'envoi' | 'envoye'>('pret')
  // l'heure d'arrivée reste juste si la fiche reste ouverte un moment
  const [maintenant, setMaintenant] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setMaintenant(Date.now()), 15000)
    return () => window.clearInterval(t)
  }, [])
  const choisis = proches.filter((m) => pour.includes(m.id))
  const tous = choisis.length === proches.length
  const heure = dans == null ? null : texteHeure(arrivee(maintenant, dans))

  const basculer = (id: string) => {
    select()
    setPour((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  }
  const envoyer = async () => {
    if (etat !== 'pret' || !choisis.length) return
    setEtat('envoi')
    let ids: string[] = []
    const ok = await run(async (a) => {
      ids = await a.sendThoughts(state.family.id, state.me.id, choisis.map((m) => m.id), 'mot', messageEnRoute(dans, Date.now(), detail))
    })
    if (!ok) {
      setEtat('pret')
      return
    }
    // l'envoi se voit ici (le bouton) : pas une scène par proche en revenant à l'accueil
    scenesDejaVues(ids)
    success()
    setEtat('envoye')
    window.setTimeout(onClose, 1100)
  }
  const puce = (on: boolean) => `presse choix-pop flex items-center gap-1.5 rounded-full py-[7px] text-[14.5px] font-semibold transition-colors duration-200 ${on ? 'bg-teinte text-white' : 'bg-doux text-encre'}`

  return (
    <Sheet
      title="Je suis en route"
      onClose={() => etat !== 'envoi' && onClose()}
      footer={
        // envoyé : le bouton reste violet, avec sa coche, le temps que la fiche se ferme
        <Btn onClick={() => void envoyer()} disabled={etat === 'envoi' || !choisis.length} neutreDesactive>
          {etat === 'envoye' ? (
            <span key="ok" className="anim-pop flex items-center gap-1.5">
              <Check size={19} strokeWidth={3} /> C’est envoyé
            </span>
          ) : etat === 'envoi' ? (
            'J’envoie…'
          ) : (
            boutonPrevenir(choisis.map((m) => m.display_name), proches.length)
          )}
        </Btn>
      }
    >
      <div className="flex flex-col items-center pb-4 pt-1 text-center">
        <span className="anim-pop flex h-16 w-16 items-center justify-center rounded-full bg-peche-doux text-peche-fonce">
          <Car size={30} strokeWidth={2.2} />
        </span>
        <p className="mt-2.5 max-w-[300px] text-note text-brume">Tes proches reçoivent un petit mot, dans l’appli et sur leur widget.</p>
      </div>

      {/* dans combien de temps */}
      <section className="carte-evt rounded-[20px] bg-carte p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-corps font-bold">J’arrive dans…</h3>
          {heure && (
            <span key={heure} className="anim-entre whitespace-nowrap text-note font-semibold text-teinte-fonce">
              vers {heure}
            </span>
          )}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="J’arrive dans">
          {DELAIS.map((d) => (
            <button
              key={String(d)}
              type="button"
              role="radio"
              aria-checked={dans === d}
              onClick={() => (select(), setDans(d))}
              className={`${puce(dans === d)} justify-center px-2 ${d == null ? 'col-span-2' : ''}`}
            >
              {libelleDelai(d)}
            </button>
          ))}
        </div>
      </section>

      {/* qui prévenir : tout le monde, au départ */}
      <section className="carte-evt mt-3 rounded-[20px] bg-carte p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-corps font-bold">Prévenir <span className="ml-1 text-note font-normal text-brume">({choisis.length}/{proches.length})</span></h3>
          {proches.length > 1 && (
            <button type="button" onClick={() => (select(), setPour(tous ? [] : proches.map((m) => m.id)))} className="presse -my-2 min-h-11 px-1 text-note font-semibold text-teinte-fonce">
              {tous ? 'Personne' : 'Tout le monde'}
            </button>
          )}
        </div>
        {proches.length ? (
          <>
            <p className="mt-1 text-note text-brume">Touche un proche pour le sélectionner ou le retirer.</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Qui prévenir">
              {proches.map((m) => (
                <PuceProche key={m.id} m={m} on={pour.includes(m.id)} classe={puce(pour.includes(m.id))} onClick={() => basculer(m.id)} />
              ))}
            </div>
          </>
        ) : (
          <p className="mt-2 text-note text-brume">Personne d’autre n’a encore NIDOO sur son téléphone.</p>
        )}
      </section>

      {/* le petit mot, tel qu'ils le liront */}
      <div className="mb-1.5 mt-5 flex items-center justify-between gap-2 px-1">
        <p className="text-note font-semibold text-brume">Le petit mot</p>
        <button type="button" onClick={() => (select(), setEditer((o) => !o))} aria-expanded={editer} aria-controls="detail-trajet" className="presse flex min-h-9 items-center gap-1 text-note font-semibold text-teinte-fonce">
          <Pencil size={14} aria-hidden="true" /> {editer ? 'Terminer' : 'Ajouter un détail'}
        </button>
      </div>
      <div className="flex items-end gap-2">
        <Avatar m={state.me} size={34} />
        <p key={messageEnRoute(dans, maintenant)} className="anim-entre min-w-0 flex-1 rounded-[20px] rounded-bl-[6px] break-words bg-teinte-doux px-4 py-3 text-corps text-encre">
          {messageEnRoute(dans, maintenant, detail)}
        </p>
      </div>
      {editer && (
        <div className="mt-2 rounded-[16px] bg-carte p-3">
          <label htmlFor="detail-trajet" className="text-note font-semibold text-encre">Ton détail (facultatif)</label>
          <textarea id="detail-trajet" value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={MAX_DETAIL_TRAJET} rows={2}
            placeholder="Ex. : J’ai pris le bus."
            className="mt-1.5 w-full resize-none rounded-xl bg-doux p-3 text-corps text-encre outline-none focus:ring-2 focus:ring-teinte/30" />
          <p className="text-right text-mini text-brume">{detail.length}/{MAX_DETAIL_TRAJET}</p>
        </div>
      )}
    </Sheet>
  )
}

function PuceProche({ m, on, classe, onClick }: { m: Member; on: boolean; classe: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={`${classe} py-1 pl-1 pr-3`}>
      <span className={`flex shrink-0 rounded-full ${on ? 'ring-2 ring-white' : ''}`}>
        <Avatar m={m} size={26} />
      </span>
      {m.display_name}
      {on && <Check size={14} strokeWidth={3} aria-hidden="true" />}
    </button>
  )
}

/** « Je suis bien arrivé » (Elisa, 10 déc.), sous « Je suis en route » : un seul geste, et un petit mot part à tous
 *  ceux qui ont NIDOO. Pas de position, pas de suivi : la famille est rassurée, l'ado garde la main (les familles
 *  test : un partage discret plutôt qu'un suivi en continu). La ligne dit à qui c'est parti, puis redevient prête. */
export function BienArriveLigne({ icone }: { icone: (enfant: ReactNode) => ReactNode }) {
  const { state, run } = useHome()
  const proches = useMemo(() => state.members.filter((m) => m.user_id && m.id !== state.me.id), [state.members, state.me.id])
  const [etat, setEtat] = useState<'pret' | 'envoi' | 'envoye'>('pret')
  const [heure, setHeure] = useState('')
  const feminin = ['femme', 'fille'].includes(persoOf(lookOf(state.me.avatar, state.me.user_id ?? state.me.id)).g)
  useEffect(() => {
    if (etat !== 'envoye') return
    const t = window.setTimeout(() => setEtat('pret'), 6000)
    return () => window.clearTimeout(t)
  }, [etat])
  const envoyer = async () => {
    if (etat !== 'pret' || !proches.length) return
    tap()
    setEtat('envoi')
    let ids: string[] = []
    const ok = await run(async (a) => {
      ids = await a.sendThoughts(state.family.id, state.me.id, proches.map((m) => m.id), 'mot', messageArrive(feminin))
    })
    if (!ok) return setEtat('pret')
    scenesDejaVues(ids)
    success()
    setHeure(texteHeure(new Date()))
    setEtat('envoye')
  }
  const a = proches.length === 1 ? proches[0].display_name : 'tes proches'
  return (
    <button type="button" onClick={() => void envoyer()} disabled={etat === 'envoi'} aria-live="polite" className="presse ligne-glisse relative flex w-full items-center gap-3 p-3.5 text-left">
      {icone(etat === 'envoye' ? <Check key="ok" size={22} strokeWidth={3} className="anim-pop" /> : <CircleCheckBig size={21} strokeWidth={2.3} />)}
      <span className="min-w-0 flex-1">
        <span className="block text-corps font-semibold">Je suis bien arrivé{feminin ? 'e' : ''}</span>
        <span className={`block break-words text-note ${etat === 'envoye' ? 'font-semibold text-vert-fonce' : 'text-brume'}`}>
          {etat === 'envoye' ? `C’est envoyé à ${a} · ${heure}` : etat === 'envoi' ? 'J’envoie…' : 'Rassurer mes proches d’un geste'}
        </span>
      </span>
    </button>
  )
}
