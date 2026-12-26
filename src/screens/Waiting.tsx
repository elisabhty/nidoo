import { BellRing, Check, Heart, KeyRound, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Habitant, IleNid, MochiDevant, preparerLaPorte } from '../components/ileNid'
import '../components/enveloppe.css'
import '../components/scene.css'
import { Parcours, Titre } from '../components/parcours'
import { aLaMaison } from '../lib/arrivee'
import { garderBrouillon } from '../lib/brouillonArrivee'
import { resterDevant } from '../lib/departPorte'
import { animationsCalmes } from '../lib/fete'
import type { NomGeste } from '../lib/gestesPersos'
import { success, tap } from '../lib/haptic'
import { maDemande, useInvitationRecue } from '../lib/invitationRecue'
import { autorisationNotifications, demanderNotifications, useNotifications } from '../lib/notifications'
import { inscrirePush } from '../lib/push'
import { partagerTexte } from '../lib/share'
import { jouer, sonBiscuit } from '../lib/sons'
import { useStore } from '../lib/store'
import { dayPhase, errorText, familyLabel } from '../lib/util'
import { CHATOUILLE, ENTRE_RAPPELS, GROS_CALIN, RAPPEL, RAPPEL_RECENT, reactionSuivante, SCENES, sceneSuivante, type NomScene, type Reaction } from '../lib/veilleMochi'

/** On a tapé le code : on attend qu'un responsable de la famille nous ouvre la porte. La maison est là, dans le même ciel
 *  que le reste de l'arrivée, avec moi devant (Elisa, 22 déc.) ; Mochi garde la clé. L'écran regarde tout seul si la porte
 *  s'est ouverte (lib/store.tsx) : plus de bouton « Actualiser », mais un mot tout prêt pour celui qui a invité. Acceptée,
 *  la suite se joue devant la même maison (ArriveeMaison.tsx).
 *  `id` et `retour` : depuis l'appli, ma demande pour une autre maison. */
export default function Waiting({ id, retour }: { id?: string; retour?: () => void }) {
  const { requests, circles, open, api, reload, toast } = useStore()
  const [busy, setBusy] = useState(false)
  /** « Annuler ma demande » : on demande d'abord, puis on se dit au revoir */
  const [depart, setDepart] = useState<'non' | 'demande' | 'fait'>('non')
  const annulee = depart === 'fait'
  const [{ de, avatar, profil }] = useState(maDemande)
  const calme = animationsCalmes()

  // Mochi : une scène, sa phrase, un silence, puis une autre au hasard (lib/veilleMochi.ts). On le touche : il réagit, et il
  // reprend là où il en était.
  const [vues, setVues] = useState<NomScene[]>(() => [sceneSuivante([])])
  const scene = vues[vues.length - 1], jeu = SCENES[scene]
  const [parle, setParle] = useState(true)
  const [reaction, setReaction] = useState<Reaction | null>(null)
  const [coup, setCoup] = useState(0)
  const touchee = useRef<{ scene: number; dernieres: Reaction[] }>({ scene: 0, dernieres: [] })
  const [filante, setFilante] = useState(0)
  const [geste, setGeste] = useState<{ geste: NomGeste; n: number } | null>(null)
  const dehors = depart === 'non'
  const suite = () => {
    setVues((v) => [...v.slice(-60), sceneSuivante(v)])
    setParle(true)
  }
  useEffect(() => {
    if (!dehors || reaction) return
    if (!parle) {
      if (calme) return
      const t = window.setTimeout(suite, jeu.tait)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => (jeu.tait ? setParle(false) : suite()), calme ? 9000 : jeu.dit)
    return () => window.clearTimeout(t)
  }, [vues, parle, reaction, dehors]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dehors || calme) return
    if (jeu.etoile) setFilante((n) => n + 1)
    if (!jeu.moi) return
    const { moi } = jeu
    const t = window.setTimeout(() => setGeste((g) => ({ geste: moi, n: (g?.n ?? 0) + 1 })), 1100)
    return () => window.clearTimeout(t)
  }, [scene]) // eslint-disable-line react-hooks/exhaustive-deps
  // une étoile file de temps en temps, sans prévenir
  useEffect(() => {
    if (!dehors || calme) return
    const t = window.setTimeout(() => setFilante((n) => n + 1), 9000 + Math.random() * 13000)
    return () => window.clearTimeout(t)
  }, [filante, dehors, calme])
  const reagir = (r: Reaction) => {
    touchee.current.dernieres = [...touchee.current.dernieres.slice(-1), r]
    setReaction(r)
    setCoup((n) => n + 1)
    if (r.etoile) setFilante((n) => n + 1)
    if (r.son === 'biscuit') sonBiscuit(2)
    if (r.son === 'calin') jouer('geste-calin', 0.7)
    const { moi } = r
    if (moi && !calme) setGeste((g) => ({ geste: moi, n: (g?.n ?? 0) + 1 }))
  }
  useEffect(() => {
    if (!reaction) return
    const t = window.setTimeout(() => (setReaction(null), setParle(false)), 2900)
    return () => window.clearTimeout(t)
  }, [reaction, coup])
  const toucher = (comment: 'tape' | 'reste' | 'rafale') => {
    // il dormait : il sursaute
    if (scene === 'dort') return suite()
    if (comment === 'reste') return reagir(GROS_CALIN)
    if (comment === 'rafale') return reagir(CHATOUILLE)
    const premiere = touchee.current.scene !== vues.length && jeu.touche
    touchee.current.scene = vues.length
    reagir(premiere || reactionSuivante(touchee.current.dernieres))
  }

  // le vrai ciel, là où on est ; il change tout seul quand on attend longtemps
  const [, battre] = useState(0)
  useEffect(() => {
    const u = window.setInterval(() => battre((n) => n + 1), 60_000)
    return () => window.clearInterval(u)
  }, [])
  const trouvee = id ? requests.find((x) => x.id === id) : requests.find((x) => x.status === 'attente') ?? requests[0]
  // annulée : elle reste à l'écran le temps de lire sa coche
  const garde = useRef(trouvee)
  if (trouvee) garde.current = trouvee
  // (acceptée pendant qu'on hésitait à partir : elle n'est plus là non plus, et on entre)
  const r = trouvee ?? (depart !== 'non' && !circles.some((c) => c.family.id === garde.current?.family_id) ? garde.current : undefined)
  const refused = r?.status === 'refusee'
  // on vient de toquer, dans la nuit du parcours : s'il fait jour dehors, il se lève
  const [leve, setLeve] = useState(() => !!r && Date.now() - Date.parse(r.created_at) > 15_000)
  useEffect(() => {
    if (leve || !r) return
    const t = window.setTimeout(() => setLeve(true), 700)
    return () => window.clearTimeout(t)
  }, [leve, !r]) // eslint-disable-line react-hooks/exhaustive-deps
  const moment = leve ? dayPhase() : 'nuit', jour = moment !== 'nuit'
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
  // (relu aussi quand l'autorisation change dans les Réglages de l'iPhone)
  const notifs = useNotifications()
  useEffect(() => { if (r && !refused && avis !== 'en-cours') void regarder() }, [r?.id, refused, notifs]) // eslint-disable-line react-hooks/exhaustive-deps
  const mePrevenir = async () => {
    tap()
    setAvis('en-cours')
    if ((await demanderNotifications()) !== 'oui') return setAvis('non')
    await inscrirePush()
    if (!(await inscrit(5))) return setAvis('non'), toast('Ça n’a pas marché. Reviens voir de temps en temps', 'err')
    success()
    setAvis('oui')
  }

  /** Mes réponses m'attendent là où je vais : un autre code, ma propre maison, ou l'accueil. */
  const partir = async (vers: 'code' | 'creer') => {
    if (!retour) garderBrouillon({ ...profil, step: vers === 'code' ? 'code' : 'nid', path: vers === 'code' ? 'rejoindre' : 'creer' })
    await reload()
    resterDevant(false)
    retour?.()
  }
  /** Refusé : on retire la demande, et on repart (Elisa, 25 déc.). */
  const drop = async (vers: 'code' | 'creer') => {
    if (busy || !r) return
    tap()
    setBusy(true)
    try {
      await api.cancelRequest(r.id)
      await partir(vers)
    } catch (e) {
      toast(errorText(e), 'err')
    }
    setBusy(false)
  }
  const annuler = async () => {
    if (busy || !r) return
    tap()
    setBusy(true)
    try {
      resterDevant(true)
      await api.cancelRequest(r.id)
      success()
      setDepart('fait')
    } catch (e) {
      resterDevant(false)
      toast(errorText(e), 'err')
    }
    setBusy(false)
  }
  useEffect(() => () => resterDevant(false), [])
  const suivre = (vers: 'code' | 'creer') => {
    if (busy) return
    tap()
    setBusy(true)
    void partir(vers).catch((e) => toast(errorText(e), 'err')).finally(() => setBusy(false))
  }
  // refusé, puis une nouvelle invitation arrive par un lien : elle s'ouvre
  useInvitationRecue(() => void drop('code'), refused && !retour)
  // « Envoyer un petit rappel » : une fois parti, le bouton le dit jusqu'au prochain possible, même si on ferme l'appli
  const cleRappel = `nidoo.rappel.${r?.id}`
  const [jusqua, setJusqua] = useState(0)
  useEffect(() => {
    try { setJusqua(Number(localStorage.getItem(cleRappel)) || 0) } catch { /* il se redemandera à la base */ }
  }, [cleRappel])
  const rappele = Date.now() < jusqua
  const rappelParti = (duree: number, garde = true) => {
    const t = Date.now() + duree
    setJusqua(t)
    if (garde) try { localStorage.setItem(cleRappel, String(t)) } catch { /* sans gravité */ }
  }
  if (!r) return null

  const maison = familyLabel(r.family_name)
  /** Une notification Nidoo à ceux qui peuvent m'ouvrir. Si elle ne peut pas partir (personne à prévenir de leur côté), un
   *  message tout prêt, plutôt qu'un bouton qui ne fait rien. */
  const rappeler = async () => {
    if (busy || !r) return
    tap()
    setBusy(true)
    try {
      const dit = await api.rappelerDemande(r.id)
      if (dit) {
        rappelParti(ENTRE_RAPPELS)
        if (dit === 'envoye') success()
        return reagir(dit === 'envoye' ? RAPPEL : RAPPEL_RECENT)
      }
    } catch (e) {
      toast(errorText(e), 'err')
      return void reload().catch(() => undefined)
    } finally {
      setBusy(false)
    }
    const texte = `Coucou${de ? ` ${de}` : ''}\u00a0! Je suis devant la porte de « ${maison} » sur Nidoo, avec Mochi. Tu m’ouvres\u00a0? C’est dans Nidoo, Réglages, « Demandes en attente » 💜`
    const fait = await partagerTexte(texte)
    if (fait === 'annule') return
    if (fait === 'copie') toast('Message copié : envoie-le à ton proche')
    success()
    rappelParti(30_000, false)
    reagir(RAPPEL)
  }
  // le personnage que j'ai envoyé, lu dans la demande : le même ici, à la porte et dans la maison
  const perso = r.moi?.avatar || avatar
  const nuit = { allumees: refused ? 1 : 'toutes', eclairee: jour } as const
  const commun = { pas: 9, part: null, moment, filante }

  if (refused) return (
    <Parcours etape="refus" {...commun} nuit={jour ? 0 : 0.5} retour={retour && !busy ? () => (tap(), retour()) : null}
      pied={retour
        ? { label: 'J’ai compris', icone: null, ok: !busy, go: () => void drop('code') }
        : { label: busy ? 'Un instant…' : 'Saisir un autre code', icone: <KeyRound aria-hidden="true" />, ok: !busy, go: () => void drop('code'), second: { label: 'Créer ma maison', off: busy, go: () => void drop('creer') } }}>
      <Titre sous={`Tu peux vérifier le code avec tes proches${retour ? '.' : ' ou créer ta propre maison.'}`}>Ta demande n’a pas été acceptée</Titre>
      <div className="pc-scene">
        {/* une lumière reste allumée, et Mochi se tient près de moi (« la maison complètement éteinte est un peu triste ») */}
        <IleNid type={r.house_type} nuit={nuit}>
          {perso && <Habitant avatar={perso} />}
          <MochiDevant type={r.house_type} pose="coeur" place="pres" />
        </IleNid>
      </div>
    </Parcours>
  )

  // on s'en va : Mochi demande une dernière fois, puis il dit au revoir
  if (depart !== 'non') return (
    <Parcours etape={annulee ? 'parti' : 'partir'} {...commun} nuit={jour ? 0 : 1} retour={!annulee && !busy ? () => (tap(), setDepart('non')) : null}
      pied={annulee
        ? retour
          ? { label: 'Revenir chez moi', icone: null, ok: !busy, go: () => suivre('code') }
          : { label: 'Saisir un code', icone: <KeyRound aria-hidden="true" />, ok: !busy, go: () => suivre('code'), second: { label: 'Créer ma maison', off: busy, go: () => suivre('creer') } }
        : { label: 'Rester avec Mochi', icone: <Heart aria-hidden="true" />, ok: !busy, go: () => (tap(), setDepart('non')), second: { label: busy ? 'Un instant…' : 'Oui, annuler ma demande', off: busy, go: () => void annuler() } }}>
      {annulee
        ? <Titre key="parti" sous="Tes proches ne la verront plus. Tu peux revenir quand tu veux.">Ta demande est annulée</Titre>
        : <Titre key="partir" sous={`Tu pourras en refaire une plus tard, avec un code ${aLaMaison(maison).replace(/^à la /, 'de la ').replace(/^à /, 'de ')}.`}>Annuler ta demande{'\u00a0'}?</Titre>}
      <div className="pc-scene">
        <IleNid type={r.house_type} nuit={nuit}>
          {perso && <Habitant avatar={perso} />}
          <MochiDevant type={r.house_type} pose={annulee ? 'cle' : 'ami'} place={annulee ? 'herbe' : 'avec'} mot={annulee ? 'À bientôt\u00a0!' : 'Tu pars déjà\u00a0?'} />
        </IleNid>
      </div>
    </Parcours>
  )

  const la = reaction ?? jeu
  const sous = `Ta demande a été envoyée ${aLaMaison(maison)}. Dès qu’elle sera acceptée, ${avis === 'oui' ? 'on te préviendra, et tu pourras' : 'tu pourras'} retrouver tes proches ici.`
  return (
    <Parcours etape="attente" {...commun} nuit={jour ? 0 : 1} retour={retour && !busy ? () => (tap(), retour()) : null}
      pied={{
        ...(rappele
          ? { label: 'Rappel envoyé', icone: <Check aria-hidden="true" />, ok: false, go: () => undefined }
          : { label: 'Envoyer un petit rappel', icone: <Send aria-hidden="true" />, ok: !busy, go: () => void rappeler() }),
        second: { label: 'Annuler ma demande', off: busy, go: () => (tap(), setDepart('demande')) },
      }}>
      <Titre key="attente" sous={sous}>Plus qu’un petit pas… 💜</Titre>
      <div className="pc-scene">
        <IleNid type={r.house_type} nuit={nuit} scintille="doux">
          {perso && <Habitant avatar={perso} ordre={geste} onTouche={() => setGeste((g) => ({ geste: 'saute', n: (g?.n ?? 0) + 1 }))} />}
          <MochiDevant type={r.house_type} pose={la.pose} place={reaction?.place ?? jeu.place} bond={reaction?.bond} n={coup} mot={reaction || parle ? (jour && la.motJour) || la.mot : null} onTouche={toucher} />
        </IleNid>
      </div>
      <p className="porte-etat" role="status"><img src="./art/accueil/cle-or.webp" alt="" draggable={false} /> Demande en attente</p>
      {(avis === 'a-demander' || avis === 'en-cours') && <button type="button" className="pc-lien porte-avis" disabled={avis === 'en-cours'} onClick={() => void mePrevenir()}><BellRing aria-hidden="true" /> {avis === 'en-cours' ? 'Un instant…' : 'Me prévenir quand c’est accepté'}</button>}
    </Parcours>
  )
}
