import { BellRing, Check, Compass, KeyRound, Share } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Habitant, IleNid, MochiDevant, preparerLaPorte, type PlaceMochi, type PoseMochi } from '../components/ileNid'
import '../components/enveloppe.css'
import '../components/scene.css'
import { Parcours, Titre } from '../components/parcours'
import { aLaMaison, attenteDepuis } from '../lib/arrivee'
import { garderBrouillon } from '../lib/brouillonArrivee'
import { animationsCalmes } from '../lib/fete'
import { success, tap } from '../lib/haptic'
import { maDemande, useInvitationRecue } from '../lib/invitationRecue'
import { autorisationNotifications, demanderNotifications } from '../lib/notifications'
import { inscrirePush } from '../lib/push'
import { partagerTexte } from '../lib/share'
import { useStore } from '../lib/store'
import { errorText, familyLabel } from '../lib/util'
import Visite from './Visite'

/** Mochi attend avec moi (Elisa, 25 déc., ses scènes et ses mots). Rien n'y promet une réponse pour tout de suite : l'attente
 *  peut durer des heures. */
const VEILLE: { pose: PoseMochi; place: PlaceMochi; mot: string; dure: number }[] = [
  { pose: 'cle', place: 'herbe', mot: 'J’ai la clé, il manque juste le feu vert\u00a0!', dure: 7500 },
  { pose: 'ecoute', place: 'porte', mot: 'Je crois que j’ai entendu quelque chose…', dure: 6500 },
  { pose: 'assis', place: 'marches', mot: 'On attend ensemble\u00a0?', dure: 7000 },
  { pose: 'baille', place: 'marches', mot: 'Je ferme juste un œil…', dure: 5000 },
  { pose: 'reve', place: 'marches', mot: 'Tu crois qu’ils nous ont vus\u00a0?', dure: 7000 },
  { pose: 'biscuit', place: 'marches', mot: 'Tu en veux un\u00a0?', dure: 7000 },
  { pose: 'dort', place: 'marches', mot: 'Zzz…', dure: 12000 },
  { pose: 'reveil', place: 'marches', mot: 'Alors, c’est ouvert\u00a0?', dure: 5500 },
]
const DORT = 6

/** On a tapé le code : on attend qu'un responsable de la famille nous ouvre la porte. La maison est là, dans le même ciel
 *  que le reste de l'arrivée, avec moi devant (Elisa, 22 déc.) ; Mochi garde la clé. L'écran regarde tout seul si la porte
 *  s'est ouverte (lib/store.tsx) : plus de bouton « Actualiser », mais un mot tout prêt pour celui qui a invité. Acceptée,
 *  la suite se joue devant la même maison (ArriveeMaison.tsx).
 *  `id` et `retour` : depuis l'appli, ma demande pour une autre maison. */
export default function Waiting({ id, retour }: { id?: string; retour?: () => void }) {
  const { requests, circles, open, api, reload, toast } = useStore()
  const [busy, setBusy] = useState(false)
  const [annulee, setAnnulee] = useState(false)
  const [{ de, avatar, profil }] = useState(maDemande)
  const [veille, setVeille] = useState(0)
  // un câlin : il le dit (et s'il dormait, ça le réveille)
  const [calin, setCalin] = useState(0)
  useEffect(() => {
    if (!calin) return
    const t = window.setTimeout(() => setCalin(0), 2800)
    return () => window.clearTimeout(t)
  }, [calin])
  const [visite, setVisite] = useState(false)
  // « depuis un instant » vieillit
  const [, battre] = useState(0)
  const calme = animationsCalmes()
  useEffect(() => {
    if (calme || visite) return
    const t = window.setTimeout(() => setVeille((n) => (n + 1) % VEILLE.length), VEILLE[veille].dure)
    return () => window.clearTimeout(t)
  }, [veille, calme, visite])
  useEffect(() => {
    const u = window.setInterval(() => battre((n) => n + 1), 30_000)
    return () => window.clearInterval(u)
  }, [])
  const trouvee = id ? requests.find((x) => x.id === id) : requests.find((x) => x.status === 'attente') ?? requests[0]
  // annulée : elle reste à l'écran le temps de lire sa coche
  const garde = useRef(trouvee)
  if (trouvee) garde.current = trouvee
  const r = trouvee ?? (annulee ? garde.current : undefined)
  const refused = r?.status === 'refusee'
  useEffect(() => { if (r) preparerLaPorte(r.house_type) }, [r?.house_type]) // eslint-disable-line react-hooks/exhaustive-deps
  // depuis l'appli : ma demande n'est plus là. Acceptée, on y va (sa porte s'ouvre) ; annulée ailleurs, on revient
  const partie = !r
  useEffect(() => {
    if (!partie || !retour) return
    const la = garde.current?.family_id
    retour()
    if (la && circles.some((c) => c.family.id === la)) void open(la)
  }, [partie]) // eslint-disable-line react-hooks/exhaustive-deps

  // « On te préviendra » n'est dit que si c'est vrai : cet iPhone est inscrit, et la base sait prévenir celui qui attend
  const [avis, setAvis] = useState<'oui' | 'a-demander' | 'en-cours' | 'non'>('non')
  /** cet iPhone est-il inscrit ? Son jeton arrive d'Apple un instant après : on regarde quelques fois avant de dire non */
  const inscrit = async (fois: number) => {
    for (let k = 0; k < fois; k++) {
      if (k) await new Promise((f) => window.setTimeout(f, 1500))
      const la = await api.previentAcceptation().catch(() => null)
      if (!la || la.inscrit) return !!la
    }
    return false
  }
  const regarder = async () => {
    if (!(await api.previentAcceptation().catch(() => null))) return setAvis('non')
    const droit = await autorisationNotifications()
    if (droit === 'a-demander') return setAvis('a-demander')
    setAvis(droit === 'oui' && (await inscrit(4)) ? 'oui' : 'non')
  }
  useEffect(() => { if (r && !refused) void regarder() }, [r?.id, refused]) // eslint-disable-line react-hooks/exhaustive-deps
  const mePrevenir = async () => {
    tap()
    setAvis('en-cours')
    if ((await demanderNotifications()) !== 'oui') return setAvis('non')
    await inscrirePush()
    if (!(await inscrit(5))) return setAvis('non'), toast('Ça n’a pas marché. Reviens voir de temps en temps', 'err')
    success()
    setAvis('oui')
  }

  /** `vers` : refusé, on repart d'un autre code, ou de sa propre maison, avec ses réponses déjà là (Elisa, 25 déc.) */
  const drop = async (vers: 'code' | 'creer' | 'annuler') => {
    if (busy || !r) return
    tap()
    setBusy(true)
    try {
      await api.cancelRequest(r.id)
      if (vers === 'annuler') {
        // une coche, discrète, puis on s'en va
        success()
        setAnnulee(true)
        await new Promise((f) => window.setTimeout(f, 1500))
      }
      if (!retour) garderBrouillon({ ...profil, ...(vers === 'annuler' ? { step: 'bonjour' } : { step: vers === 'code' ? 'code' : 'nid', path: vers === 'code' ? 'rejoindre' : 'creer' }) })
      await reload()
      retour?.()
    } catch (e) {
      toast(errorText(e), 'err')
      setAnnulee(false)
    }
    setBusy(false)
  }
  // refusé, puis une nouvelle invitation arrive par un lien : elle s'ouvre
  useInvitationRecue(() => void drop('code'), refused && !retour)
  if (!r) return null

  const maison = familyLabel(r.family_name)
  const prevenir = async () => {
    tap()
    const texte = `Coucou${de ? ` ${de}` : ''}\u00a0! J’ai demandé à rejoindre « ${maison} » sur Nidoo. Tu peux m’ouvrir la porte\u00a0? C’est dans Nidoo, Réglages, « Demandes en attente » 💜`
    if ((await partagerTexte(texte)) === 'copie') toast('Message copié : envoie-le à ton proche')
  }
  const la = VEILLE[veille]
  // le personnage que j'ai envoyé, lu dans la demande : le même ici, à la porte et dans la maison
  const perso = r.moi?.avatar || avatar
  const moi = perso && <Habitant avatar={perso} />
  if (visite) return <Visite maison={r.house_type} reponse={refused} onRetour={() => setVisite(false)}
    moi={{ displayName: r.moi?.display_name || (typeof profil?.name === 'string' && profil.name.trim()) || 'Toi', avatar: perso || 'panda', color: r.moi?.color ?? 'lavande' }} />

  return (
    <Parcours etape={refused ? 'refus' : 'attente'} pas={9} part={null} nuit={refused ? 0.5 : 1} retour={retour && !busy ? () => (tap(), retour()) : null}
      pied={refused
        ? retour
          ? { label: 'J’ai compris', icone: null, ok: !busy, go: () => void drop('code') }
          : { label: busy ? 'Un instant…' : 'Saisir un autre code', icone: <KeyRound aria-hidden="true" />, ok: !busy, go: () => void drop('code'), second: { label: 'Créer ma maison', off: busy, go: () => void drop('creer') } }
        // l'attente peut durer des heures : on explore Nidoo en attendant (depuis l'appli : on retourne chez soi)
        : { label: 'Continuer en attendant', icone: retour ? undefined : <Compass aria-hidden="true" />, ok: !busy, go: () => (tap(), retour ? retour() : setVisite(true)),
            second: { label: de ? `Prévenir ${de}` : 'Prévenir mes proches', icone: <Share aria-hidden="true" />, off: busy, go: () => void prevenir() },
            tiers: { label: busy && !annulee ? 'Un instant…' : <span>Annuler<span className={de && de.length < 10 ? 'pc-long' : 'sr-only'}> ma demande</span></span>, off: busy, go: () => void drop('annuler') } }}>
      {refused
        ? <Titre key="refus" sous={`Tu peux vérifier le code avec tes proches${retour ? '.' : ' ou créer ta propre maison.'}`}>Ta demande n’a pas été acceptée</Titre>
        : <Titre key="attente" sous={`Ta demande a été envoyée ${aLaMaison(maison)}. ${avis === 'oui' ? 'On te préviendra dès qu’elle sera acceptée.' : 'La porte s’ouvrira dès qu’elle sera acceptée.'}`}>Plus qu’un petit pas… 💜</Titre>}
      <div className="pc-scene">
        {/* refusée : une lumière reste allumée, et Mochi se tient près de moi (« la maison complètement éteinte est un peu triste ») */}
        <IleNid type={r.house_type} nuit={{ allumees: refused ? 1 : 'toutes' }}>
          {moi}
          {refused
            ? <MochiDevant type={r.house_type} pose="coeur" place="pres" />
            : <MochiDevant type={r.house_type} pose={la.pose} place={la.place} mot={annulee ? 'À bientôt\u00a0!' : calin ? 'Je garde ta place au chaud\u00a0!' : la.mot} onCalin={() => { setCalin((n) => n + 1); if (veille === DORT) setVeille(DORT + 1) }} />}
        </IleNid>
      </div>
      {!refused && <p className="porte-etat" role="status">{annulee ? <><Check aria-hidden="true" className="anim-pop" /> Demande annulée</> : <><i aria-hidden="true" /> {attenteDepuis(r.created_at)}</>}</p>}
      {!refused && !annulee && (avis === 'a-demander' || avis === 'en-cours') && <button type="button" className="pc-lien porte-avis" disabled={avis === 'en-cours'} onClick={() => void mePrevenir()}><BellRing aria-hidden="true" /> {avis === 'en-cours' ? 'Un instant…' : 'Me prévenir quand c’est accepté'}</button>}
    </Parcours>
  )
}
