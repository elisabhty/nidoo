import { Check, Clock, X } from 'lucide-react'
import { useState } from 'react'
import { IleNid, MochiALaCle } from '../components/ileNid'
import { Parcours, Titre } from '../components/parcours'
import { tap } from '../lib/haptic'
import { useStore } from '../lib/store'
import { ago, errorText, familyLabel } from '../lib/util'

/** On a tapé le code : on attend qu'un responsable de la famille nous ouvre la porte. La maison est là, dans le même ciel
 *  que le reste de l'arrivée ; Mochi garde la clé. */
export default function Waiting() {
  const { requests, api, reload, toast } = useStore()
  const [checking, setChecking] = useState(false)
  const [checked, setChecked] = useState(false)
  const check = async () => {
    tap()
    setChecked(false)
    setChecking(true)
    try { await reload(); setChecked(true) } catch(e) { toast(errorText(e), 'err') }
    setChecking(false)
  }
  const [busy, setBusy] = useState(false)
  const r = requests.find((x) => x.status === 'attente') ?? requests[0]
  if (!r) return null
  const refused = r.status === 'refusee'

  const drop = async () => {
    tap()
    setBusy(true)
    try {
      await api.cancelRequest(r.id)
      await reload()
    } catch (e) {
      toast(errorText(e), 'err')
    }
    setBusy(false)
  }

  const steps = [
    { label: 'Code vérifié', etat: 'fait' },
    { label: 'Demande envoyée', etat: 'fait' },
    { label: refused ? 'Demande refusée' : 'Validation par un responsable', etat: refused ? 'refus' : 'attente' },
  ]
  return (
    <Parcours etape={refused ? 'refus' : 'attente'} pas={9} part={null}
      pied={refused
        ? { label: busy ? 'Un instant…' : 'Revenir à l’accueil', ok: !busy, go: () => void drop() }
        : { label: checking ? 'Vérification…' : 'Actualiser', ok: !checking && !busy, icone: null, go: () => void check(), second: { label: busy ? 'Un instant…' : 'Annuler ma demande', off: busy || checking, go: () => void drop() } }}>
      <Titre sous={refused
        ? `« ${familyLabel(r.family_name)} » n’a pas accepté ta demande. Si c’est une erreur, parles-en à la personne qui t’a invité.`
        : `Un responsable de « ${familyLabel(r.family_name)} » doit encore la valider.`}>
        {refused ? 'Demande refusée' : 'Ta demande a bien été envoyée 💜'}
      </Titre>
      <div className="pc-scene"><IleNid type={r.house_type}>{!refused && <MochiALaCle />}</IleNid></div>
      <ol className="pc-etapes">
        {steps.map((s) => <li key={s.label} data-etat={s.etat}><i>{s.etat === 'fait' ? <Check /> : s.etat === 'refus' ? <X /> : <Clock />}</i>{s.label}</li>)}
      </ol>
      <p className="pc-note" role="status">{refused ? '' : checked ? 'Ta demande est toujours en attente.' : `Envoyée ${ago(r.created_at)}. Cette page s’actualise automatiquement.`}</p>
    </Parcours>
  )
}
