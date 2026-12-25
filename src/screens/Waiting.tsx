import { KeyRound, Share } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Habitant, IleNid, MochiALaCle } from '../components/ileNid'
import '../components/enveloppe.css'
import '../components/scene.css'
import { Parcours, Titre } from '../components/parcours'
import { tap } from '../lib/haptic'
import { garderBrouillon } from '../lib/brouillonArrivee'
import { maDemande } from '../lib/invitationRecue'
import { partagerTexte } from '../lib/share'
import { useStore } from '../lib/store'
import { ago, errorText, familyLabel } from '../lib/util'

/** Ce que dit Mochi pendant qu'on patiente devant la porte. */
const MOTS = ['J’ai déjà la clé !', 'La porte s’ouvrira toute seule', 'Un câlin en attendant ?', 'Vivement que tu entres !']

/** On a tapé le code : on attend qu'un responsable de la famille nous ouvre la porte. La maison est là, dans le même ciel
 *  que le reste de l'arrivée, avec moi devant (Elisa, 22 déc.) ; Mochi garde la clé. L'écran regarde tout seul si la porte
 *  s'est ouverte (lib/store.tsx) : plus de bouton « Actualiser », mais un mot tout prêt pour celui qui a invité. */
export default function Waiting() {
  const { requests, api, reload, toast } = useStore()
  const [busy, setBusy] = useState(false)
  const [{ de, avatar, profil }] = useState(maDemande)
  const [mot, setMot] = useState(0)
  // « à l'instant » vieillit
  const [, battre] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setMot((m) => m + 1), 5200)
    const u = window.setInterval(() => battre((n) => n + 1), 30_000)
    return () => (window.clearInterval(t), window.clearInterval(u))
  }, [])
  const r = requests.find((x) => x.status === 'attente') ?? requests[0]
  if (!r) return null
  const refused = r.status === 'refusee'
  const maison = familyLabel(r.family_name)

  /** `vers` : refusé, on repart d'un autre code, ou de sa propre maison, avec ses réponses déjà là (Elisa, 25 déc.) */
  const drop = async (vers?: 'code' | 'creer') => {
    tap()
    setBusy(true)
    try {
      if (vers) garderBrouillon({ ...profil, step: vers === 'code' ? 'code' : 'nid', path: vers === 'code' ? 'rejoindre' : 'creer' })
      await api.cancelRequest(r.id)
      await reload()
    } catch (e) {
      toast(errorText(e), 'err')
    }
    setBusy(false)
  }
  const prevenir = async () => {
    tap()
    const texte = `Coucou${de ? ` ${de}` : ''}\u00a0! J’ai demandé à rejoindre « ${maison} » sur Nidoo. Tu peux m’ouvrir la porte\u00a0? C’est dans Nidoo, Réglages, « Demandes en attente » 💜`
    if ((await partagerTexte(texte)) === 'copie') toast('Message copié : envoie-le à ton proche')
  }

  return (
    <Parcours etape={refused ? 'refus' : 'attente'} pas={9} part={null} nuit={refused ? 0.6 : 1}
      pied={refused
        ? { label: busy ? 'Un instant…' : 'Saisir un autre code', icone: <KeyRound aria-hidden="true" />, ok: !busy, go: () => void drop('code'), second: { label: 'Créer ma maison', off: busy, go: () => void drop('creer') } }
        : { label: de ? `Prévenir ${de}` : 'Prévenir mes proches', icone: <Share aria-hidden="true" />, ok: !busy, go: () => void prevenir(), second: { label: busy ? 'Un instant…' : 'Annuler ma demande', off: busy, go: () => void drop() } }}>
      <Titre sous={refused
        ? 'Tu peux vérifier avec tes proches que tu as bien rejoint la bonne maison.'
        : `Un responsable de « ${maison} » doit encore la valider.`}>
        {refused ? 'La demande n’a pas été acceptée' : 'Ta demande a bien été envoyée 💜'}
      </Titre>
      <div className="pc-scene"><IleNid type={r.house_type} nuit={{ allumees: refused ? 0 : 'toutes' }}>
        {!refused && <>
          {avatar && <Habitant avatar={avatar} />}
          <MochiALaCle />
          <p key={mot % MOTS.length} className="porte-mot" aria-hidden="true">{MOTS[mot % MOTS.length]}</p>
        </>}
      </IleNid></div>
      {!refused && <p className="porte-etat" role="status"><i aria-hidden="true" /> En attente · envoyée {ago(r.created_at)}</p>}
    </Parcours>
  )
}
