// « Vacances scolaires » d'un enfant, depuis son emploi du temps (Elisa, 28 déc.) : son école, ses dates, l'import, et « le même calendrier pour
// sa sœur ». On relit, puis on enregistre. Si un planning de garde validé en dépend, il ne bouge pas : on propose la mise à jour à l'autre parent.
import { useMemo, useState } from 'react'
import { Check, Send } from 'lucide-react'
import { langue } from '../langues/parole'
import { agendaPossible, mesCalendriers } from '../lib/agendaTelephone'
import { icsDuTelephone } from '../lib/calendrierEcoleIcs'
import { calendrierPublic, changeLaGarde, ficheDe, ficheVide, fusionner, officielles, regionUtile, type CalendrierEcole, type EcartGarde, type FicheEcole } from '../lib/calendrierScolaire'
import { peutModifierCours, type DonneesCours } from '../lib/cours'
import { direEcole } from '../lib/deuxMots'
import { nomsDe, type Deux } from '../lib/deuxMaisons'
import { elideDe } from '../lib/elision'
import { jourDe } from '../lib/garde'
import { select, success, tap } from '../lib/haptic'
import { pont } from '../lib/pont'
import { paysMaison } from '../lib/semainePays'
import { useHome } from '../lib/store'
import type { Backend, Member } from '../lib/types'
import { useDeux } from '../lib/useDeux'
import { CeQueCaChange, ImporterEcole, ReglerEcole } from './ecoleEnfant'
import { Avatar, Btn, Sheet } from './ui'

const sansVersion = (f: FicheEcole): FicheEcole => ({ pays: f.pays, region: f.region, etablissement: f.etablissement, debut: f.debut, jours: f.jours, periodes: f.periodes, ecartes: f.ecartes, lu_at: f.lu_at })
const SEMAINE = 7 * 86400000
const relus = new Set<string>()
/** Les dates publiques, relues une fois par semaine : dans la fiche de l'enfant seulement, jamais dans un planning de garde. */
export async function relireCalendriers(api: Backend, fid: string, donnees: DonneesCours, membres: readonly Member[], moi: Member): Promise<boolean> {
  let change = false
  for (const c of donnees.calendriers ?? []) {
    const m = membres.find((x) => x.id === c.member_id)
    if (!m || !peutModifierCours(m, moi) || !calendrierPublic(c.pays) || (regionUtile(c.pays) && !c.region) || (c.lu_at && Date.now() - Date.parse(c.lu_at) < SEMAINE) || relus.has(c.member_id + c.maj_at)) continue
    relus.add(c.member_id + c.maj_at)
    try {
      const l = await officielles(c.pays, c.region, langue())
      if (!l.length) continue
      await api.reglerCalendrier(fid, c.member_id, fusionner(sansVersion(c), l, new Date().toISOString()), c.maj_at)
      change = true
    } catch { /* pas de réseau, ou l'autre parent vient de le faire */ }
  }
  return change
}
const SOUCIS: Record<string, string> = { CHANGE: 'Quelqu’un vient de changer ce calendrier. Ferme et rouvre cette page pour voir ses dates.', PARENT_SEUL: 'Cet enfant a deux maisons : seul le parent qui partage sa garde peut changer ses vacances.', PAS_AUTORISE: 'Ce calendrier ne peut être changé que par lui.', CONTENU: 'Une date n’est pas possible. Vérifie les périodes.' }

export function VacancesEcole({ enfant, donnees, eleves, onClose, onGarde }: { enfant: Member; donnees: DonneesCours; /** les autres enfants de la maison */ eleves: Member[]; onClose: () => void; /** enregistré */ onGarde: (l: CalendrierEcole[]) => void }) {
  const { state, api, toast } = useHome(), fid = state.family.id, { liste, agir } = useDeux(), aujourdhui = jourDe(new Date())
  const dela = useMemo(() => ficheDe(donnees.calendriers, enfant.id, donnees.zone, paysMaison()), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [f, setF] = useState<FicheEcole>(() => (dela ? sansVersion(dela) : ficheVide(paysMaison())))
  const [vue, setVue] = useState<'fiche' | 'importer'>('fiche'), [enCours, setEnCours] = useState(false), [erreur, setErreur] = useState(''), [touche, setTouche] = useState(false)
  // les frères et sœurs qui n'ont pas encore le leur : la même école, d'une touche (jamais d'office)
  const autres = eleves.filter((m) => m.id !== enfant.id && peutModifierCours(m, state.me)), [avec, setAvec] = useState<string[]>([])
  const [garde, setGarde] = useState<{ x: Deux; e: EcartGarde }[] | null>(null)
  const changer = (n: FicheEcole) => { setTouche(true); setErreur(''); setF(n) }
  const enregistrer = async () => {
    setEnCours(true); setErreur('')
    try {
      const faits: CalendrierEcole[] = []
      for (const id of [enfant.id, ...avec]) {
        const avant = donnees.calendriers?.find((c) => c.member_id === id), c = await api.reglerCalendrier(fid, id, id === enfant.id ? f : { ...f, etablissement: avant?.etablissement ?? null }, avant?.maj_at ?? null)
        if (c) faits.push(c)
      }
      success(); onGarde(faits)
      // un planning validé ne change pas tout seul : on dit ce que ça ferait, et on propose
      const l = liste.filter((x) => x.decide && x.enfant && [enfant.id, ...avec].includes(x.enfant)).flatMap((x) => { const e = changeLaGarde(x, f, aujourdhui); return e ? [{ x, e }] : [] })
      if (l.length) return setGarde(l)
      toast(`Les vacances ${elideDe(enfant.display_name)} sont à jour`); onClose()
    } catch (e) { setErreur(Object.entries(SOUCIS).find(([k]) => (e as Error)?.message?.includes(k))?.[1] ?? 'Pas de réseau : réessaie dans un instant.') } finally { setEnCours(false) }
  }
  if (garde) return <ProposerVacances l={garde} onClose={onClose} proposer={async () => { for (const { x, e } of garde) await agir(x.id, 'proposer', { genre: 'rythme', contenu: e.contenu }); success(); toast(`Proposition envoyée à ${garde[0].x.autre}`); onClose() }} />
  if (vue === 'importer') return (
    <Sheet title="Importer les vacances" onClose={onClose} retour={() => setVue('fiche')} tall>
      <ImporterEcole f={f} aujourdhui={aujourdhui} onFini={(n) => { if (n) changer(n); setVue('fiche') }}
        agenda={agendaPossible() && pont ? { liste: async () => { const r = await mesCalendriers(); if (r.refuse) throw new Error('refuse'); return r.liste }, lire: async (id, nom) => icsDuTelephone((await pont!.agendaEvenements({ ids: [id], jours: 400 })).evenements, nom, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', new Date(), 400) } : undefined} />
    </Sheet>
  )
  return (
    <Sheet title="Vacances scolaires" onClose={onClose} tall footer={<Btn onClick={() => void enregistrer()} disabled={enCours || (!touche && !avec.length)}>{enCours ? 'Un instant…' : 'Enregistrer'}</Btn>}>
      <div className="mb-4 flex items-center gap-3"><Avatar m={enfant} size={46} /><p className="min-w-0 flex-1 text-sous leading-snug text-brume text-pretty"><b className="block text-corps text-encre">{`L’école ${elideDe(enfant.display_name)}`}</b>Pendant ses vacances, son emploi du temps se met en pause.</p></div>
      {erreur && <p role="alert" className="mb-3 rounded-2xl bg-peche-doux px-3.5 py-2.5 text-sous leading-snug text-peche-fonce">{erreur}</p>}
      <ReglerEcole f={f} onChange={changer} prenom={enfant.display_name} aujourdhui={aujourdhui} etablissement onImporter={() => setVue('importer')} />
      {autres.length > 0 && f.periodes.length > 0 && (
        <section className="mt-6" aria-label="Le même calendrier pour">
          <h3 className="mb-1.5 px-1 text-sous font-semibold text-brume">Le même calendrier pour</h3>
          <div className="flex flex-wrap gap-2">{autres.map((m) => { const on = avec.includes(m.id), sien = donnees.calendriers?.find((c) => c.member_id === m.id); return (
            <button key={m.id} type="button" role="checkbox" aria-checked={on} onClick={() => (select(), setAvec(on ? avec.filter((x) => x !== m.id) : [...avec, m.id]))} className={`presse flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-sous font-semibold ${on ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.5px_var(--color-teinte)]' : 'bg-fond text-encre'}`}><Avatar m={m} size={32} /><span>{m.display_name}{sien && !on && <span className="block text-mini font-medium text-brume">{direEcole(sien)}</span>}</span>{on && <Check size={15} strokeWidth={3} aria-hidden="true" />}</button>) })}</div>
        </section>
      )}
    </Sheet>
  )
}

/** Le calendrier de l'école est enregistré, le planning de garde non : ce qui changerait, et la proposition à l'autre parent. */
function ProposerVacances({ l, onClose, proposer }: { l: { x: Deux; e: EcartGarde }[]; onClose: () => void; proposer: () => Promise<void> }) {
  const [enCours, setEnCours] = useState(false), [erreur, setErreur] = useState(false), eux = nomsDe(l.map(({ x }) => x.fiche)), a = l[0].x.autre
  return (
    <Sheet title="Et le planning de garde ?" onClose={onClose} footer={<div className="space-y-2.5"><Btn disabled={enCours} onClick={() => { setEnCours(true); setErreur(false); void proposer().catch(() => (setErreur(true), setEnCours(false))) }}><Send size={17} strokeWidth={2.4} /><span>{`Proposer la mise à jour à ${a}`}</span></Btn><Btn kind="gris" onClick={() => (tap(), onClose())}>Plus tard</Btn></div>}>
      <p className="mb-3 text-sous leading-snug text-pretty">{`Les vacances ${elideDe(eux)} sont enregistrées. Votre planning de garde, lui, n’a pas bougé : vous l’avez accepté tous les deux.`}</p>
      {l.map(({ x, e }) => <CeQueCaChange key={x.id} x={l.length > 1 ? x : undefined} e={e} />)}
      {erreur && <p role="alert" className="mt-3 rounded-2xl bg-peche-doux px-3.5 py-2.5 text-sous text-peche-fonce">Pas de réseau : réessaie dans un instant.</p>}
    </Sheet>
  )
}
