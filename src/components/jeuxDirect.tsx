import { AutresJeux, PagePartie } from './sortieJeu'
import { choisirVedette, envoyerChoix, memeEtape, revelableSeul, vedetteIndisponible } from '../lib/mancheDirect'
import { presenceSalon } from '../lib/sortieJeu'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { elideDe } from '../lib/elision'
import { BellRing, Check, Plus, RotateCcw } from 'lucide-react'
import {
  AMBIANCES_DIRECT, DEUX_TEMPS, LONGUEURS, demarrer, manches, pourcentages, prochaine, suivanteDansPartie, texteCarte, thermo, unite,
  type ActionDirect, type ContenuDirect, type JeuDirect, type ReponseDirect, type SalonDirect,
} from '../lib/soireesDirect'
import { EN_LIGNE, useHome } from '../lib/store'
import { select, success, tap } from '../lib/haptic'
import { animationsCalmes } from '../lib/fete'
import { lookOf } from '../lib/look'
import { persoOf } from '../lib/persos'
import type { Member } from '../lib/types'
import { Avatar, choisir } from './ui'
import { usePrevenir } from './salle'
import { ReactionsJeu } from './reactionsJeu'
import { Serie, SeriePetite } from './serie'
import { apresManche, garderSerie, mancheReussie, serieGardee } from '../lib/series'
import { JEUX_FAMILLE, JouerDilemme, JouerProbable, SeuleReponse, VerdictDilemme, VerdictProbable, Voix, bulleFamille, texteQuestionFamille } from './jeuxDirectFamille'
import {
  JouerConnait, ValiderConnait, VerdictConnait, bulleDeux,
} from './jeuxDirectDeux'
import { CompteurEtoiles } from './stars'
import { GrilleJoueurs, NOMBREUX, TeteDeBarre, Visages } from './joueursNombreux'
import { nomsEnsemble } from '../lib/personnes'
import { ToutesLesTetes } from './rangee'
import { TeteCompagnon } from './teteCompagnon'

// Les jeux de soirée en direct (Elisa, 10 déc. : ses maquettes « T’avoues ou pas ? », « Classe-moi ça ! »,
// « Donne les rôles », « C’est grave ou pas ? », et « Temps réel ») : chacun répond sur son téléphone, on voit qui a
// répondu, et tout le monde découvre les réponses en même temps. Un jeu = une tuile, comme les autres (pas de barre
// pour passer de l'un à l'autre). Le style BD des autres jeux de soirée, avec la tête du compagnon de la famille qui commente (Elisa, 29 déc.).

export const jeuxDirect = [
  { id: 'probable', couleurs: { '--s0': '#f5a524', '--s1': '#f7b53e', '--s2': '#e0910f', '--accent': '#6840CC' }, name: 'Qui de nous… ?', hint: 'Votez pour l’un de vous.', art: 'stickers/emo-mdr', haut: 'QUI DE', bas: 'NOUS… ?', sous: 'À chaque question, vote pour la personne qui correspond le mieux à la situation. Et découvre ce que les autres pensent de toi ! 👀' },
  { id: 'dilemme', couleurs: { '--s0': '#e2502b', '--s1': '#ea6440', '--s2': '#c8411f', '--accent': '#6840CC' }, name: 'Tu préfères ?', hint: 'Deux choix, un seul possible.', art: 'stickers/emo-reflechit', haut: 'TU', bas: 'PRÉFÈRES ?', sous: 'Choisis ton camp !' },
  { id: 'avoues', couleurs: { '--s0': '#e03a85', '--s1': '#ea4b93', '--s2': '#cc2c75', '--accent': '#6840CC' }, name: 'T’avoues ou pas ?', hint: 'Avoue ou nie, en direct.', art: 'stickers/emo-timide', haut: 'T’AVOUES', bas: 'OU PAS ?', sous: 'Qui parmi vous l’a déjà fait ? C’est le moment de passer aux aveux ! 👀' },
  { id: 'roles', couleurs: { '--s0': '#f0a20c', '--s1': '#f6b021', '--s2': '#de920a', '--accent': '#6840CC' }, name: 'Donne les rôles', hint: 'Trois rôles, à qui ?', art: 'stickers/couronne', haut: 'DONNE', bas: 'LES RÔLES 👑', sous: 'Qui ferait quoi dans cette situation ?' },
  { id: 'grave', couleurs: { '--s0': '#0e9bb5', '--s1': '#13acc7', '--s2': '#0b879f', '--accent': '#6840CC' }, name: 'C’est grave ou pas ?', hint: 'Note de 0 à 10.', art: 'stickers/emo-surpris', haut: 'C’EST GRAVE', bas: 'OU PAS ? 🌡️', sous: 'Compare ta note à celle des autres.' },
  { id: 'connait', couleurs: { '--s0': '#a21caf', '--s1': '#b42ac2', '--s2': '#8f159b', '--accent': '#6840CC' }, name: 'Qui me connaît ?', hint: 'Devine la réponse de la vedette.', art: 'stickers/etoile', haut: 'QUI ME', bas: 'CONNAÎT ? ⭐', sous: 'Réponds comme la vedette du tour.' },
  // retirés (Elisa, 21 déc.) : « Qui l'a écrit ? », « Deux vérités, un mensonge », « Classe-moi ça ! » et « Garde, échange ou zappe ? »
] as const satisfies readonly { id: JeuDirect; couleurs: Record<string, string>; name: string; hint: string; art: string; haut: string; bas: string; sous: string }[]
type Def = (typeof jeuxDirect)[number]

// le nom dans la barre, entier : les plus longs étaient coupés (« Qui est le plus susc… »)
// « Qui de nous… ? » (Elisa, 21 déc. : à la place de « Le plus susceptible… », plus naturel) tient en entier
const TITRE_COURT: Partial<Record<JeuDirect, string>> = {}

/** « Steeve, Manman et toi » : moi à la fin, sans majuscule au milieu de la phrase */
const enPhrase = (noms: string[]) => {
  const l = [...noms.filter((n) => n !== 'Toi'), ...(noms.includes('Toi') ? [noms.length > 1 ? 'toi' : 'Toi'] : [])]
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0] ?? ''
}
const nomDe = (m: Member | undefined, moi: string) => (!m ? 'Quelqu’un' : m.id === moi ? 'Toi' : m.display_name)
const devantMoi = (ids: string[], moi: string) => [...ids.filter((j) => j === moi), ...ids.filter((j) => j !== moi)]

export function JeuDirectPage({ jeu, fermer }: { jeu: Def; fermer: () => void }) {
  const { state, api, toast } = useHome()
  const moi = state.me
  const fid = moi.family_id
  const rpc = api.soiree
  const gens = useMemo(() => new Map([state.me, ...state.members].map((m) => [m.id, m])), [state.me, state.members])
  const [s, setS] = useState<SalonDirect | null>(null)
  const [erreur, setErreur] = useState('')
  const ref = useRef<SalonDirect | null>(null)
  const verrou = useRef(false)
  const [enAction, setEnAction] = useState(false)
  const depart = useRef<(() => Promise<void>) | null>(null)
  const sort = useRef(false)
  const partir = async () => {
    if (sort.current || verrou.current) return false
    sort.current = true
    try {
      await depart.current?.()
      depart.current = null
      return true
    } catch {
      sort.current = false
      return false
    }
  }
  const sortir = async () => {
    if (!ref.current || !depart.current) return fermer()
    if (sort.current || verrou.current) return
    if (await partir()) fermer()
    else toast('Impossible de quitter la partie. Réessaie.', 'err')
  }
  // « Qui me connaît ? » : la vedette tourne parmi les joueurs du salon
  const avecVedette = (c: ContenuDirect, changer = false): ContenuDirect => {
    if (jeu.id !== 'connait') return c
    const js = ref.current?.joueurs ?? [moi.id]
    const ved = ref.current?.contenu.vedette
    return { ...c, vedette: choisirVedette(js, ved, changer, moi.id) }
  }
  const appliquer = useCallback((v: SalonDirect) => {
    if (sort.current) return
    const c = ref.current
    if (c && c.id === v.id && v.revision < c.revision) return
    ref.current = v
    setS(v)
  }, [])
  const lire = useCallback(async () => {
    const c = ref.current
    if (!rpc || !c) return
    try { appliquer(await rpc(fid, jeu.id, 'lire', c.id)) } catch { /* la prochaine mise à jour rattrapera */ }
  }, [rpc, fid, jeu.id, appliquer])

  const [tentative, setTentative] = useState(0)
  useEffect(() => {
    if (!rpc) return
    let fini = false
    let arreter: (() => void) | undefined
    let minuteur = 0
    const presence = presenceSalon(JSON.stringify([fid, moi.id, jeu.id]),
      () => rpc(fid, jeu.id, 'entrer', null, null, jeu.id === 'connait' ? { ...prochaine(jeu.id, null), vedette: moi.id } : prochaine(jeu.id, null)),
      id => rpc(fid, jeu.id, 'quitter', id))
    depart.current = presence.partir
    presence.entree
      .then((v) => {
        if (fini) return
        setErreur('')
        appliquer(v)
        arreter = api.suivreSoiree?.(v.id, () => void lire())
        minuteur = window.setInterval(() => void lire(), 12000)
      })
      .catch(() => { if (!fini) setErreur('Impossible de rejoindre la partie. Vérifie ta connexion.') })
    return () => {
      fini = true
      arreter?.()
      window.clearInterval(minuteur)
      ref.current = null
      void presence.partir().catch(() => undefined)
    }
  }, [rpc, api, fid, moi.id, jeu.id, appliquer, lire, tentative])

  const agir = async (action: Exclude<ActionDirect, 'entrer' | 'lire' | 'quitter'>, valeur?: unknown, partenaireDemo?: string) => {
    const c = ref.current
    if (!rpc || !s || !memeEtape(s, c) || verrou.current || sort.current) return false
    verrou.current = true
    setEnAction(true)
    try {
      const resultat = await rpc(fid, jeu.id, action, c.id, c.manche, valeur, partenaireDemo)
      if (!memeEtape(c, ref.current)) return false
      appliquer(resultat)
      setErreur('')
      return true
    } catch {
      if (!memeEtape(c, ref.current)) return false
      setErreur(action === 'repondre' ? 'Impossible d’enregistrer ta réponse. Réessaie.'
        : action === 'reveler' ? 'Impossible d’afficher les résultats. Réessaie.'
          : 'Impossible de passer à la suite. Réessaie.')
      return false
    } finally {
      verrou.current = false
      setEnAction(false)
    }
  }
  // entre le toucher et la suite, un temps pour voir son choix s'allumer (les autres boutons s'effacent) : le passage
  // n'est plus brutal (Elisa, 21 déc. : « j'appuie sur une réponse et ça met directement l'autre, c'est pas fluide »)
  const [envoiPour, setEnvoiPour] = useState<SalonDirect | null>(null)
  const envoi = !!envoiPour && memeEtape(envoiPour, s) && !s.reponses
  const enEnvoi = useRef<SalonDirect | null>(null)
  const dernierToucher = useRef<HTMLElement | null>(null)
  const noterToucher = (e: { target: EventTarget }) => { dernierToucher.current = (e.target as HTMLElement).closest('button') }
  // une réponse écrite, validée avec la touche « OK » du clavier : c'est son bouton d'envoi qui s'allume
  const noterEnvoi = (e: { target: EventTarget }) => { dernierToucher.current = (e.target as HTMLElement).querySelector('button[type="submit"]') }
  // En solo, « Qui de nous… ? » et « Donne les rôles » n'avaient que soi à choisir : on choisit dans toute la famille. La base
  // n'accepte que ceux qui jouent : mon choix reste sur ce téléphone (personne d'autre ne le verrait), elle reçoit le mien.
  const [essai, setEssai] = useState<{ manche: string; v: ReponseDirect } | null>(null)
  const repondre = (choix: ReponseDirect) => {
    if (!s || (enEnvoi.current && memeEtape(enEnvoi.current, s)) || !memeEtape(s, ref.current) || verrou.current || sort.current) return
    let v = choix
    const salon = ref.current
    if (salon && (jeu.id === 'probable' || jeu.id === 'roles')) {
      const ids = (Array.isArray(choix) ? choix : [choix]) as string[]
      if (salon.joueurs.length < 2) {
        setEssai({ manche: `${salon.id}:${salon.manche}`, v: choix })
        v = Array.isArray(choix) ? ids.map(() => moi.id) : moi.id
      } else if (ids.some((x) => !salon.joueurs.includes(x))) {
        // quelqu'un vient d'arriver : on ne vote plus que pour ceux qui jouent
        setErreur('Quelqu’un vient d’arriver : choisis parmi ceux qui jouent.')
        return
      }
    }
    enEnvoi.current = s
    success()
    // le clavier se range : on voit son choix s'allumer, puis la suite
    const actif = document.activeElement
    if (actif instanceof HTMLElement && (actif.tagName === 'INPUT' || actif.tagName === 'TEXTAREA')) actif.blur()
    const bouton = dernierToucher.current
    bouton?.setAttribute('data-choisi', '')
    dernierToucher.current = null
    setEnvoiPour(s)
    void (async () => {
      try {
        await new Promise((ok) => window.setTimeout(ok, animationsCalmes() ? 150 : 560))
        await envoyerChoix(s, () => ref.current, moi.id, DEUX_TEMPS.includes(jeu.id),
          () => agir('repondre', v), () => agir('reveler'))
      } finally {
        bouton?.removeAttribute('data-choisi')
        if (enEnvoi.current === s) {
          enEnvoi.current = null
          setEnvoiPour(null)
        }
      }
    })()
  }

  const amb = s?.contenu.amb
  const deux = DEUX_TEMPS.includes(jeu.id)
  const etape = s?.etape ?? 1
  // une partie : 10, 15, 20 ou 30 manches tirées au hasard ; sans total, on est aux réglages
  const enPartie = !!s?.contenu.total
  const k = s?.contenu.k ?? 0
  const total = s?.contenu.total ?? 0
  const derniere = enPartie && k + 1 >= total
  // connait, étape 2 : seule la vedette vote ; les autres la regardent choisir
  const phase = !s ? 'charge' : !enPartie ? 'reglages' : s.reponses ? 'revele' : s.ma_reponse != null ? 'attente' : etape === 2 ? 'vote' : 'jeu'
  const vedette = s?.contenu.vedette
  const joueurs = s?.joueurs ?? []
  const seul = joueurs.length < 2
  // les proches qui ne sont pas dans le salon : on les prévient d'un toucher (ils rejoignent depuis l'invitation)
  const { prevenir, prevenu } = usePrevenir(jeu.id, jeu.name)
  const absents = state.members.filter((m) => m.user_id && m.id !== moi.id && !joueurs.includes(m.id)).map((m) => m.id)
  const aPrevenir = absents.filter((id) => !prevenu(id))

  // les réglages, sur mon téléphone, jusqu'au « C'est parti »
  // « Couple » ne se propose qu'entre adultes : Sandra, seule avec Jade (11 ans), le voyait à chaque jeu (les 20 familles)
  const adulte = (m: Member) => ['femme', 'homme'].includes(persoOf(lookOf(m.avatar, m.user_id ?? m.id)).g)
  const aDeuxAdultes = adulte(moi) && state.members.some((m) => m.user_id && m.id !== moi.id && adulte(m))
  const ambiances = AMBIANCES_DIRECT[jeu.id].filter((a) => a.cle !== 'couple' || aDeuxAdultes)
  const [ambChoix, setAmbChoix] = useState<string | null>(null)
  const [longueur, setLongueur] = useState<number>(10)
  const ambReglee = ambChoix ?? (amb && ambiances.some((a) => a.cle === amb) ? amb : ambiances[0].cle)
  // Un thème choisi dans les réglages reste local jusqu’au lancement du salon.
  const couple = (enPartie ? amb : ambReglee) === 'couple'
  const duoDemo = couple && !EN_LIGNE && !enPartie
  // seul dans la partie : tout tient sur la ligne du haut (ma pastille ne disait que « Toi »)
  const seulAuJeu = seul && !couple && !duoDemo
  const invitationEnCours = absents.some(prevenu)
  const inviterUnePersonne = async () => {
    const i = await choisir({
      title: 'Qui veux-tu inviter ?',
      message: 'Seule cette personne recevra l’invitation. Les autres membres de la maison pourront aussi rejoindre la partie.',
      actions: aPrevenir.map((id) => ({ label: nomDe(gens.get(id), moi.id) })),
    })
    const cible = aPrevenir[i]
    if (cible && ref.current?.joueurs.length === 1 && !ref.current.joueurs.includes(cible)) await prevenir(cible)
  }
  const dispo = manches(jeu.id, ambReglee).length
  const choixLongueur = [...new Set(LONGUEURS.map((n) => Math.min(n, dispo)))]
  const lancer = async (a: string, n: number) => {
    if (a === 'couple' && joueurs.length > 2) {
      setErreur('Ce thème se joue à deux : choisis un autre thème, ou attendez d’être deux dans la salle.')
      return
    }
    select()
    let partenaireDemo: string | undefined
    if (!EN_LIGNE && a === 'couple' && !enPartie) {
      const choix = state.members.filter((m) => m.user_id && m.id !== moi.id)
      if (choix.length) {
        const i = await choisir({ title: 'Avec qui tester ce jeu à deux ?', actions: choix.map((m) => ({ label: m.display_name })) })
        if (!choix[i]) return
        partenaireDemo = choix[i].id
      }
    }
    await agir('suivante', avecVedette(demarrer(jeu.id, a, n), enPartie), partenaireDemo)
  }
  const reglages = () => { tap(); void agir('suivante', avecVedette(prochaine(jeu.id, null, s?.contenu.amb))) }

  // quelqu'un ne répond plus (téléphone posé, appli fermée) : au bout de 20 s, on peut ne plus l'attendre
  const [patience, setPatience] = useState(false)
  const cleManche = s ? `${s.id}:${s.manche}:${etape}` : ''
  useEffect(() => {
    setPatience(false)
    if (phase !== 'attente') return
    const t = window.setTimeout(() => setPatience(true), 20000)
    return () => window.clearTimeout(t)
  }, [phase, cleManche])
  const attendus = s ? joueurs.filter((j) => !s.ont_repondu.includes(j)) : []
  const sansVedette = !!s && vedetteIndisponible(s)
  const vedetteEnAttente = jeu.id === 'connait' && !!vedette && attendus.includes(vedette)
  const nbReponses = joueurs.length - attendus.length
  const peutForcer = !!s && attendus.length > 0 && !vedetteEnAttente && !(deux && etape === 1 && nbReponses < 2)
  const relancerManche = () => {
    if (!s || !memeEtape(s, ref.current) || ref.current.reponses || envoi) return
    if (!vedetteIndisponible(ref.current) && (!vedette || !vedetteEnAttente || ref.current.ont_repondu.includes(vedette))) return
    tap()
    void agir('suivante', avecVedette(s.contenu, true))
  }

  // le suspense (Elisa, 21 déc. : « c'est trop rapide ») : à plusieurs, quand la dernière réponse arrive, un 3, 2, 1
  // avant le verdict, pour que tout le monde le découvre ensemble. Seul (mode essai), le verdict vient tout de suite.
  // on n'a plus attendu quelqu'un (« Ne plus attendre Ely ») : ceux qui n'ont pas répondu à cette manche
  const manquants = phase === 'revele' && !seul && jeu.id !== 'connait' && s?.reponses ? joueurs.filter((j) => !(j in s.reponses!)) : []
  // quelqu'un part ou arrive en pleine partie : le compagnon le dit, quelques secondes (21 déc. : une joueuse partie, l'autre
  // se retrouvait « En solo » sans savoir pourquoi)
  const [annonce, setAnnonce] = useState<{ texte: string; k: number } | null>(null)
  const joueursAvant = useRef<{ salon: string; ids: string[] } | null>(null)
  const cleJoueurs = joueurs.join(',')
  useEffect(() => {
    if (!s) return
    const avant = joueursAvant.current
    joueursAvant.current = { salon: s.id, ids: s.joueurs }
    if (!avant || avant.salon !== s.id || !s.contenu.total) return
    const partis = avant.ids.filter((j) => j !== moi.id && !s.joueurs.includes(j)).map((j) => nomDe(gens.get(j), moi.id))
    const venus = s.joueurs.filter((j) => j !== moi.id && !avant.ids.includes(j)).map((j) => nomDe(gens.get(j), moi.id))
    if (!partis.length && !venus.length) return
    setAnnonce({
      k: Date.now(),
      texte: partis.length
        ? `${nomsEnsemble(partis)} ${partis.length > 1 ? 'ont' : 'a'} quitté la partie. ${s.joueurs.length < 2 ? jeu.id === 'connait' ? 'Invite un proche pour continuer.' : 'Continue en solo, ou invite quelqu’un (en haut) !' : 'On continue sans attendre !'}`
        : `${nomsEnsemble(venus)} ${venus.length > 1 ? 'rejoignent' : 'rejoint'} la partie ! 👋`,
    })
  }, [cleJoueurs]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!annonce) return
    const t = window.setTimeout(() => setAnnonce(null), 7000)
    return () => window.clearTimeout(t)
  }, [annonce])
  const [phaseAvant, setPhaseAvant] = useState<string>(phase)
  const [decompte, setDecompte] = useState(0)
  if (phase !== phaseAvant) {
    setPhaseAvant(phase)
    if (phase === 'revele' && (phaseAvant === 'attente' || phaseAvant === 'jeu' || phaseAvant === 'vote') && joueurs.length > 1 && !manquants.length) setDecompte(3)
    else if (phase !== 'revele' && decompte) setDecompte(0)
  }
  useEffect(() => {
    if (!decompte) return
    tap()
    const t = window.setTimeout(() => setDecompte((d) => Math.max(0, d - 1)), 700)
    return () => window.clearTimeout(t)
  }, [decompte])
  const suspense = decompte > 0 && phase === 'revele'
  // la série (serie.tsx) : tous d'accord, ou la réponse de la vedette trouvée, plusieurs manches de suite. Elle n'avance qu'une
  // fois le verdict sous les yeux, pas pendant le 3, 2, 1
  const [serie, setSerie] = useState(() => serieGardee(moi.id, jeu.id))
  const devoile = phase === 'revele' && !suspense
  // (avant l'affichage : l'étiquette a sa place dès la première image du verdict)
  useLayoutEffect(() => {
    const salon = ref.current
    if (devoile && salon?.reponses) setSerie((x) => garderSerie(moi.id, jeu.id, apresManche(x, salon, moi.id)))
  }, [devoile, cleManche, moi.id, jeu.id])
  // une seule réponse (en solo, ou les autres sont partis) : le nom de celui qui l'a donnée ; on ne parle pas de la famille
  const verdict = s && s.reponses && essai && essai.manche === `${s.id}:${s.manche}` && seul ? { ...s, reponses: { [moi.id]: essai.v } } : s
  // en solo, on nomme quelqu'un de la maison : ceux qui ont Nidoo sur leur téléphone, comme dans tous les jeux (Elisa,
  // 25 déc.) ; si je suis seul à l'avoir, tout le monde, sinon il n'y aurait personne à choisir
  const autres = state.members.filter((m) => m.id !== moi.id)
  const equipes = autres.filter((m) => m.user_id)
  const candidats = seul ? [moi.id, ...(equipes.length ? equipes : autres).map((m) => m.id)] : joueurs
  const uneReponse = jeu.id !== 'connait' && s?.reponses && Object.keys(s.reponses).length === 1 ? Object.keys(s.reponses)[0] : null
  const zone = useRef<HTMLDivElement>(null)
  const hauteur = useRef(0)
  // La mascotte, aux réglages : aussi grande que la place le permet (72 px au plus), pour que tout tienne sur l'écran
  // sans défiler, quels que soient le téléphone et la phrase sous le titre (une ligne, ou trois pour « Qui de nous… ? »).
  // Mesurée une seule fois, à l'arrivée, avant l'affichage : rien ne saute ensuite (Elisa, 21 déc.).
  const vedetteRef = useRef<HTMLImageElement>(null)
  const [tailleVedette, setTailleVedette] = useState<number | null>(null)
  const mesurerVedette = useCallback(() => {
    const img = vedetteRef.current
    let defile: HTMLElement | null = img?.parentElement ?? null
    while (defile && !/(auto|scroll)/.test(getComputedStyle(defile).overflowY)) defile = defile.parentElement
    if (!img || !defile) return
    const essai = (n: number) => {
      img.style.width = img.style.height = `${n}px`
      return defile.scrollHeight - defile.clientHeight
    }
    const trop = essai(72)
    const taille = trop <= 0 ? 72 : Math.max(0, 72 - trop - 2)
    if (taille < 72) essai(taille)
    setTailleVedette(taille)
  }, [])
  useLayoutEffect(() => {
    if (tailleVedette != null || (phase !== 'reglages' && phase !== 'charge')) return
    if (!document.fonts || document.fonts.status === 'loaded') return mesurerVedette()
    let fini = false
    void document.fonts.ready.then(() => {
      if (!fini) mesurerVedette()
    })
    return () => {
      fini = true
    }
  }, [phase, tailleVedette, mesurerVedette])
  useEffect(() => {
    const el = zone.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => { hauteur.current = el.getBoundingClientRect().height })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const cleVue = `${sansVedette}:${phase}:${suspense}:${s?.manche ?? 0}:${etape}`
  useLayoutEffect(() => {
    const el = zone.current
    if (!el) return
    const avant = hauteur.current
    const h = el.getBoundingClientRect().height
    hauteur.current = h
    if (!avant || Math.abs(avant - h) < 6 || animationsCalmes() || typeof el.animate !== 'function') return
    const mouvement = el.animate([{ height: `${avant}px`, flexGrow: 0, flexShrink: 0 }, { height: `${h}px`, flexGrow: 0, flexShrink: 0 }], { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' })
    return () => mouvement.cancel()
  }, [cleVue])
  // ce que montre le bas de la carte : pendant l'envoi, on reste sur ses choix (le sien allumé) ; seul, on passe
  // directement au verdict, sans l'écran « Ta réponse est envoyée » entre les deux
  const vue = envoi && phase === 'attente' && etape === 1 ? 'jeu' : phase
  // les réactions jaillissent aussi au-dessus du personnage de celui qui les envoie
  const [bulles, setBulles] = useState<Record<string, { e: string; k: number }>>({})
  const reagi = useCallback((qui: string, e: string) => {
    const k = Date.now() + Math.random()
    setBulles((b) => ({ ...b, [qui]: { e, k } }))
    window.setTimeout(() => setBulles((b) => {
      if (b[qui]?.k !== k) return b
      const n = { ...b }
      delete n[qui]
      return n
    }), 2200)
  }, [])
  // la salle d'attente : qui est là, qui est invité (une notification sur son iPhone), et ce qu'on peut faire
  const invites = absents.filter(prevenu)
  const peutInviter = couple ? !invitationEnCours && aPrevenir.length > 0 : aPrevenir.length > 0
  const inviterSalle = () => (couple ? void inviterUnePersonne() : void prevenir(aPrevenir))
  const inviterUn = (id: string) => {
    if (prevenu(id) || (couple && (invitationEnCours || !seul))) return
    void prevenir(id)
  }
  // à neuf, la phrase prenait quatre lignes : « Jean-Philippe, Papi et 7 autres » (les têtes, juste au-dessus, disent qui)
  const listeNoms = (ids: string[]) => nomsEnsemble(ids.map((id) => nomDe(gens.get(id), moi.id)))
  const nombreux = joueurs.length >= NOMBREUX
  // pendant la connexion, la salle montre déjà mon personnage : l'écran ne change pas quand elle arrive
  const dansSalle = duoDemo || !s ? [moi.id] : joueurs
  let statutSalle = ''
  if (erreur && !s) statutSalle = erreur
  else if (!rpc) statutSalle = 'Connecte-toi à ta maison pour jouer en direct.'
  else if (duoDemo) statutSalle = 'Ce thème se joue à deux : en démo, tu choisiras ton partenaire au lancement.'
  else if (!seul) statutSalle = `${joueurs.length} joueurs dans la salle : choisis le thème, puis lance la partie${invites.length ? ` (${listeNoms(invites)} ${invites.length > 1 ? 'peuvent' : 'peut'} te rejoindre en cours de route)` : ''}.`
  else if (!absents.length) statutSalle = deux
    ? 'Ce jeu se joue à plusieurs, et personne d’autre dans la maison n’a encore Nidoo sur son téléphone.'
    : 'En attendant que les autres te rejoignent, découvre le jeu en solo !'
  else if (invites.length) statutSalle = invites.length > 1
    ? `Invitation envoyée à ${listeNoms(invites)} : ils reçoivent une notification et rejoignent la salle d’un toucher.`
    : `Invitation envoyée à ${listeNoms(invites)} : une notification arrive sur son téléphone, un toucher suffit pour rejoindre.`
  else if (couple) statutSalle = 'Ce thème se joue à deux : invite la personne de ton choix. Elle reçoit une notification et te rejoint d’un toucher.'
  else statutSalle = `${deux ? 'Ce jeu se joue à plusieurs. ' : 'Personne d’autre n’est encore là. '}Invite tes proches : ils reçoivent une notification et te rejoignent d’un toucher.`

  let bulle: ReactNode = 'Préparation de la partie…'
  if (erreur && s) bulle = erreur
  else if (!rpc) bulle = 'Connecte-toi à ta maison pour jouer en direct.'
  else if (sansVedette) bulle = 'Relance cette manche pour changer de vedette. Les réponses seront effacées.'
  else if (annonce && enPartie) bulle = annonce.texte
  else if (s && couple && seul && deux && (phase === 'jeu' || phase === 'attente')) {
    bulle = invitationEnCours
      ? (phase === 'attente' ? 'Réponse envoyée ! On attend ton partenaire de jeu.' : 'En attendant, prépare ta réponse !')
      : 'Cette manche se joue à deux. Invite un proche !'
  }
  else if (s && phase === 'reglages') bulle = seul ? 'Choisis le thème et le nombre de manches. Invite tes proches à jouer !' : 'Choisis le thème et le nombre de manches pour tout le monde.'
  else if (s && phase === 'jeu') bulle = seul && deux ? 'Il faut au moins deux joueurs. Invite tes proches !' : jeu.id === 'connait' && vedette !== moi.id ? `Mets-toi dans la tête ${elideDe(nomDe(gens.get(vedette ?? ''), moi.id))} et réponds comme elle ou lui !` : consigneDe(jeu.id, seul)
  else if (s && phase === 'attente' && seul) bulle = deux ? 'Réponse envoyée ! Invite un proche pour continuer.' : 'Ta réponse est envoyée !'
  else if (s && phase === 'attente') bulle = attendus.length > 3 ? `On attend ${listeNoms(attendus)}… Envoie-leur une réaction !` : `On attend ${listeNoms(attendus) || 'les autres'}… Envoie une réaction en attendant (en haut à droite) !`
  else if (s && phase === 'vote') bulle = jeu.id === 'connait' ? (vedette === moi.id ? 'Touche toutes les réponses proches de la tienne, même avec une faute !' : `Regarde ${nomDe(gens.get(vedette ?? ''), moi.id)} choisir les bonnes réponses…`) : ''
  else if (s && suspense) bulle = 'Roulement de tambour… 🥁'
  else if (manquants.includes(moi.id)) bulle = 'Le verdict est tombé avant ta réponse. Tu te rattrapes à la prochaine !'
  else if (manquants.length) bulle = `${listeNoms(manquants)} ${manquants.length > 1 ? 'n’ont' : 'n’a'} pas eu le temps de répondre. On continue ?`
  else if (s && phase === 'revele') bulle = derniere ? 'C’était la dernière ! Une autre partie ?' : jeu.id === 'connait' ? bulleDeux(jeu.id, s, moi.id, gens)
    // seule dans la maison : personne à inviter pour l'instant (pas de bouton en haut)
    : seul && !absents.length && entrees(s).length === 1 ? 'En solo : quand tes proches auront Nidoo, vous découvrirez vos réponses ensemble !'
    : verdictBulle(jeu.id, s, moi.id, gens)

  return (
    <PagePartie title={TITRE_COURT[jeu.id] ?? jeu.name} onClose={sortir}
      sortie={enPartie && !(derniere && devoile) ? {
        message: seul ? 'Tu vas quitter cette partie en direct.' : 'Tu quittes le salon. Les autres joueurs seront prévenus.',
        quitter: partir, occupe: envoi || enAction,
      } : undefined}
      compact jeu soleil={[jeu.couleurs['--s0'], jeu.couleurs['--s1'], jeu.couleurs['--s2']]} trailing={<CompteurEtoiles jeu />}>
      <div className="flex grow flex-col">
    <section className="soiree-scene relative flex grow flex-col px-4 pb-1 pt-2" style={jeu.couleurs as CSSProperties}>
      <div className="relative z-10 flex grow flex-col items-center">
        {phase === 'reglages' || phase === 'charge' ? (
          <>
            {/* calé en haut, pas centré : quand la carte change de hauteur (connexion, un proche arrive), rien ne bouge
                au-dessus (Elisa, 21 déc. : « quand on rentre dans le jeu, ça saute au tout début ») */}
            <img ref={vedetteRef} src={`./art/${jeu.art}.webp`} alt="" className="soiree-vedette mt-1 object-contain" style={tailleVedette != null ? { width: tailleVedette, height: tailleVedette } : undefined} />
            <div className="flex select-none flex-col items-center" aria-hidden="true">
              <span className="soiree-contour soiree-titre-haut z-10 -mb-0.5 font-rond font-extrabold leading-none text-teinte-fonce">{jeu.haut}</span>
              <span className="soiree-cadre -rotate-2 rounded-lg bg-(--accent) px-4 py-1"><span className="soiree-contour soiree-titre-bas block font-rond font-extrabold leading-none text-white">{jeu.bas}</span></span>
            </div>
            {/* les phrases longues (« À chaque question, vote pour… ») un peu plus petites, pour que tout tienne sur l'écran */}
            <p className={`soiree-sous mx-auto mt-1.5 max-w-[350px] text-center font-rond font-bold leading-snug text-teinte-fonce [text-wrap:balance] ${jeu.sous.length > 90 ? 'text-[12.5px]' : 'text-note'}`}>{jeu.sous}</p>
          </>
        ) : (
          // en partie : une ligne, pour laisser la place au jeu (tout tient dans l'écran)
          <div className="flex w-full items-center gap-1.5">
            <span className="soiree-cadre -rotate-1 whitespace-nowrap rounded-lg bg-(--accent) px-2.5 py-1 font-rond text-[14px] font-extrabold text-white">{Math.min(k + 1, total)} / {total}</span>
            {couple && (
              <span className="soiree-petit shrink-0 rounded-2xl bg-[#FCE7F3] px-1.5 py-1 text-center text-[11px] font-extrabold leading-tight text-[#372B52]">
                💞 Couple
                {EN_LIGNE && <span className="block text-[10px] font-bold">Partie familiale</span>}
              </span>
            )}
            {/* seul, on joue pour essayer : le résultat vient tout de suite, sans attendre personne */}
            {seul && !couple && !deux && <span className="ml-1 shrink-0 whitespace-nowrap font-rond text-[14px] font-extrabold text-teinte-fonce">En solo</span>}
            <span className="flex-1" />
            {jeu.id === 'connait' && phase === 'revele' && !suspense && <button type="button" disabled={!s || joueurs.length < 2} onClick={() => { tap(); if (s) void agir('suivante', avecVedette(s.contenu, true)) }} className="soiree-petit flex h-10 items-center rounded-full bg-[#F9F6FF] px-3 text-[12.5px] font-extrabold whitespace-nowrap text-[#372B52] disabled:opacity-60">⭐<span className={couple ? 'ml-1 max-[360px]:hidden' : 'ml-1'}>Changer de vedette</span></button>}
            {seulAuJeu && absents.length > 0 && (
              <button type="button" disabled={!aPrevenir.length} onClick={() => void prevenir(aPrevenir)} className="soiree-petit flex min-h-10 shrink-0 items-center rounded-full bg-white px-3.5 text-[13px] font-extrabold text-[#372B52] disabled:opacity-70">
                {aPrevenir.length ? '+ Inviter la famille' : '✓ Invitations envoyées'}
              </button>
            )}
            {!seul && !devoile && <SeriePetite n={serie.n} />}
            <ReactionsJeu session={s && joueurs.length > 1 ? s.id : null} clair onRecu={reagi} />
          </div>
        )}

        {/* qui est dans le salon : un ✓ sur ceux qui ont répondu (aux réglages, c'est la salle d'attente qui les montre) */}
        {phase !== 'reglages' && phase !== 'charge' && !seulAuJeu && (
        <div className={`mt-2.5 flex w-full items-center justify-center ${nombreux ? 'pb-1.5' : 'flex-wrap gap-1.5'}`} aria-label="Joueurs de la partie" aria-live="polite">
          {(duoDemo ? [moi.id] : nombreux ? devantMoi(joueurs, moi.id) : joueurs).map((j) => {
            const m = gens.get(j)
            // connait : reponses = { votes: { vedette: [...] } } ; qui a répondu se lit dans ont_repondu (étape 1)
            // puis dans vue.reponses (étape 2 et verdict, ont_repondu ne contient plus que la vedette)
            const fait = !!s && (jeu.id === 'connait' ? s.ont_repondu.includes(j) || j in (s.vue?.reponses ?? {}) : s.reponses ? j in s.reponses : s.ont_repondu.includes(j))
            const etat = jeu.id === 'connait' && etape === 2 ? (j === vedette ? (fait ? 'a choisi' : 'vedette') : fait ? 'a répondu' : 'réfléchit') : fait ? 'a répondu' : jeu.id === 'connait' && j === vedette ? 'vedette' : manquants.includes(j) ? 'n’a pas répondu' : 'réfléchit'
            const signe = jeu.id === 'connait' && j === vedette ? '⭐' : manquants.includes(j) ? '–' : '…'
            // à six et plus : toute la famille sur une ligne, sans les prénoms (à dix, ils prenaient trois lignes)
            if (nombreux) return <TeteDeBarre key={j} m={m} etat={etat} signe={signe} fait={fait} bulle={bulles[j]} moi={j === moi.id} />
            return (
              <span key={j} className="soiree-petit flex min-w-0 max-w-[132px] items-center gap-1.5 rounded-full bg-[#F9F6FF] py-0.5 pl-0.5 pr-2.5" aria-label={`${nomDe(m, moi.id)} : ${etat}`}>
                <span className="relative shrink-0">
                  {bulles[j] && <span key={bulles[j].k} aria-hidden="true" className="reac-pop pointer-events-none absolute -top-8 left-1/2 z-30 text-[26px] leading-none drop-shadow-sm">{bulles[j].e}</span>}
                  {m ? <Avatar m={m} size={28} /> : <span className="block h-7 w-7 rounded-full bg-neutral-300" />}
                  <span aria-hidden="true" className={`absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border-[1.5px] border-[#DCD0F1] text-[9px] font-black ${fait ? 'bg-[#34D399] text-[#372B52]' : 'bg-white text-neutral-500'}`}>
                    {fait ? <Check size={10} strokeWidth={4} /> : signe}
                  </span>
                </span>
                <span className="truncate font-rond text-[12px] font-extrabold text-[#372B52]">{nomDe(m, moi.id)}</span>
              </span>
            )
          })}
          {nombreux && aPrevenir.length > 0 && !couple && (
            <button type="button" onClick={() => void prevenir(aPrevenir)} aria-label="Inviter le reste de la famille" className="presse relative ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-[#DCD0F1] bg-white text-[#372B52] after:absolute after:-inset-1.5"><Plus size={16} strokeWidth={3.2} aria-hidden="true" /></button>
          )}
          {!nombreux && absents.length > 0 && !duoDemo && (!couple || seul) && (
            <button type="button" disabled={couple ? invitationEnCours : !aPrevenir.length} onClick={() => couple ? void inviterUnePersonne() : void prevenir(aPrevenir)} className="soiree-petit flex min-h-10 items-center rounded-full bg-white px-3 text-[12px] font-extrabold text-[#372B52] disabled:opacity-70">
              {couple ? (invitationEnCours ? '✓ Invitation envoyée' : '+ Inviter une personne') : aPrevenir.length ? '+ Inviter la famille' : '✓ Invitations envoyées'}
            </button>
          )}
        </div>
        )}

        <div ref={zone} className={`flex w-full flex-col ${phase === 'reglages' || phase === 'charge' ? 'mb-auto justify-center' : 'grow'}`}>
        {/* en partie, la carte garde la même taille d'une étape à l'autre (répondre, attendre, découvrir) : elle prend la
            place qui reste, au lieu de flotter au milieu avec du vide au-dessus et en dessous (Elisa, 19 déc.) */}
        {/* même marge et même hauteur à chaque étape (répondre, attendre, découvrir) : la carte se retourne sur place, sans
            sauter (Elisa, 21 déc. : « le passage de j'appuie et la réponse saute ») */}
        <div className={`relative mt-3 flex w-full flex-col pt-3 ${phase === 'reglages' || phase === 'charge' ? '' : nombreux ? 'grow' : 'max-h-[720px] min-h-fit grow'}`}>
          {phase !== 'reglages' && phase !== 'charge' && (
            <span className="soiree-cadre absolute left-4 top-0 z-20 max-w-[85%] -rotate-2 truncate rounded-md bg-(--accent) px-3 py-1 font-rond text-[12px] font-extrabold uppercase tracking-wider text-white">
              {phase === 'attente' || suspense ? '📡 En direct' : phase === 'revele' ? (uneReponse === moi.id ? RUBAN_SEUL[jeu.id] : uneReponse ? '☝️ Une seule réponse' : RUBAN_VERDICT[jeu.id]) : phase === 'vote' ? RUBAN_VOTE[jeu.id] : RUBAN[jeu.id]}
            </span>
          )}
          {/* pendant la connexion aussi : la même carte, boutons en attente (une erreur s'affiche dans la salle) */}
          {!s || phase === 'reglages' ? (
            <div className="soiree-grande soiree-reglages -mt-3 rounded-3xl bg-[#F9F6FF] px-3.5 pb-4 pt-3.5" aria-busy={!s}>
              {/* la salle d'attente (Elisa, 21 déc. : « il faudrait qu'il y ait les personnages… comment ils vont savoir que
                  j'ai ouvert un jeu ? ») : les personnages de ceux qui sont là, ceux à inviter en pointillés (un toucher les
                  invite : une notification arrive sur leur téléphone, même l'appli fermée), et les réactions dès qu'on est deux */}
              <div className="mb-3 border-b-2 border-dashed border-black/15 pb-2.5" aria-label="La salle d’attente">
                <div className="flex min-h-10 items-center gap-2">
                  <p className="flex-1 font-rond text-[15px] font-extrabold text-[#372B52]">Qui participe ?{dansSalle.length > 1 && <span className="font-bold text-neutral-600"> · {dansSalle.length} joueurs</span>}</p>
                  {!seul && !couple && aPrevenir.length > 0 && (
                    <button type="button" disabled={!s} onClick={inviterSalle} aria-label="Inviter les autres" className="soiree-petit flex min-h-10 shrink-0 items-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-extrabold text-[#372B52] disabled:opacity-60"><Plus size={13} strokeWidth={3} aria-hidden="true" />Inviter</button>
                  )}
                  <ReactionsJeu session={s && joueurs.length > 1 ? s.id : null} onRecu={reagi} petit />
                </div>
                <ToutesLesTetes n={dansSalle.length + (duoDemo ? 0 : absents.length)} large={62} className="mt-1.5 gap-y-2" aria-live="polite">
                  {dansSalle.map((j) => <Perso key={j} taille={40} m={gens.get(j)} nom={nomDe(gens.get(j), moi.id)} etat="la" bulle={bulles[j]} />)}
                  {!duoDemo && absents.map((id) => (
                    <Perso key={id} taille={40} m={gens.get(id)} nom={nomDe(gens.get(id), moi.id)} etat={prevenu(id) ? 'invite' : 'absent'} sous={!s ? 'En attente' : undefined}
                      onClick={!s || prevenu(id) || (couple && (invitationEnCours || !seul)) ? undefined : () => inviterUn(id)} />
                  ))}
                </ToutesLesTetes>
                {/* (toujours la place de deux lignes : la phrase change à chaque invitation, et les thèmes sautaient dessous) */}
                <p className="mt-2 grid min-h-[2.75em] place-items-center text-center text-[12px] font-bold leading-snug text-neutral-600" aria-live="polite"><span>{statutSalle}</span></p>
                {erreur && !s && rpc && (
                  <button type="button" onClick={() => { tap(); setErreur(''); setTentative((t) => t + 1) }} className="soiree-petit mx-auto mt-2 flex min-h-10 items-center rounded-full bg-[#E9E0FA] px-4 text-[12.5px] font-extrabold text-[#372B52]">Réessayer</button>
                )}
                {/* 1. aux réglages aussi, on peut changer de vedette avant de lancer */}
                {jeu.id === 'connait' && s && joueurs.length > 1 && (
                  <button type="button" onClick={() => { tap(); void agir('suivante', avecVedette(s.contenu, true)) }} className="soiree-petit mx-auto mt-2 flex min-h-10 items-center rounded-full bg-white px-4 text-[12.5px] font-extrabold text-[#372B52]">⭐ Changer de vedette</button>
                )}
              </div>
              {ambiances.length > 1 && (
                <>
                  <p className="mb-2 font-rond text-[15px] font-extrabold text-[#372B52]">Choisis ton thème</p>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Thème">
                    {ambiances.map((a) => (
                      <button key={a.cle} type="button" role="radio" aria-checked={ambReglee === a.cle} onClick={() => { select(); setAmbChoix(a.cle) }} className="soiree-carte relative flex min-h-[50px] min-w-0 items-center gap-2 rounded-2xl px-2 py-1.5 text-left max-[360px]:gap-1.5 max-[360px]:px-1.5" style={{ background: ambReglee === a.cle ? '#E9E0FA' : '#fff' }}>
                        {ambReglee === a.cle && <span className="absolute -right-1.5 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#DCD0F1] bg-[#1C1917] text-white" aria-hidden="true"><Check size={13} strokeWidth={3.5} /></span>}
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[2.5px] border-[#DCD0F1] text-base max-[360px]:h-6 max-[360px]:w-6 max-[360px]:text-[13px]" style={{ background: a.fond }} aria-hidden="true">{a.emoji}</span>
                        <span className="flex min-w-0 flex-col leading-tight">
                          {/* (plus de « 35 questions » sous chaque thème : quatre fois la même chose, 26 déc.) */}
                          <span className={`font-rond font-extrabold leading-[1.15] tracking-[-0.015em] text-[#372B52] [text-wrap:balance] ${a.label.length > 15 ? 'text-[13px] max-[360px]:text-[11.5px]' : 'text-[14px] max-[360px]:text-[12px]'}`}>{a.label}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {/* les longueurs possibles, sans doublon : une ambiance de 10 questions ne propose plus « 10 · 10 · 10 » (dont deux
                  grisés) ; une seule longueur possible, on la dit simplement (revue des jeux, 19 déc.) */}
              {choixLongueur.length > 1 ? (
                <>
                  {/* sur une ligne : le mot, puis les nombres (l'écran tenait cinq étages) */}
                  <div className={`flex items-center gap-3 ${ambiances.length > 1 ? 'mt-4' : ''}`}>
                  <p className="shrink-0 font-rond text-[15px] font-extrabold text-[#372B52] first-letter:uppercase">{unite[jeu.id]}</p>
                  <div className="grid min-w-0 flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${choixLongueur.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label={`Nombre de ${unite[jeu.id]}`}>
                    {choixLongueur.map((nn) => {
                      const pris = Math.min(longueur, dispo) === nn
                      return (
                        <button key={nn} type="button" role="radio" aria-checked={pris} onClick={() => { select(); setLongueur(nn) }}
                          className="soiree-carte flex min-h-11 items-center justify-center rounded-2xl py-1 font-rond text-[18px] font-extrabold text-[#372B52]" style={{ background: pris ? '#E9E0FA' : '#fff' }}>
                          {nn}
                        </button>
                      )
                    })}
                  </div>
                  </div>
                  {(duoDemo || couple) && <p className="mt-2 text-center text-[11.5px] font-bold text-neutral-600">{duoDemo ? 'Choisis ton partenaire de démo à la prochaine étape.' : 'Tous les membres de la maison peuvent rejoindre la partie et voir les résultats.'}</p>}
                </>
              ) : (
                <p className={`text-center text-[12.5px] font-bold text-neutral-600 ${ambiances.length > 1 ? 'mt-3.5' : ''}`}>Au programme : {dispo} {unite[jeu.id]}, au hasard.</p>
              )}
              {/* à plusieurs : on lance. Seul : d'abord inviter ; « Essayer en solo » à côté, pour découvrir le jeu en attendant
                  (textes d'Elisa, 21 déc. : « Qui participe ? », « Choisis ton thème », « Essayer en solo », « Lancer la partie »).
                  Une seule rangée, toujours de la même hauteur : la carte ne bouge pas quand on invite ou qu'un proche arrive */}
              {couple && joueurs.length > 2 && (
                <p className="mt-3 rounded-2xl border-[2.5px] border-dashed border-black/30 px-3 py-2 text-center font-rond text-[13px] font-extrabold leading-snug text-[#372B52]" role="status">💞 Ce thème se joue à deux : vous êtes {joueurs.length} dans la salle. Choisis un autre thème pour jouer tous ensemble.</p>
              )}
              {!seul || duoDemo ? (
                <button type="button" disabled={!s || (couple && joueurs.length > 2)} onClick={() => lancer(ambReglee, Math.min(longueur, dispo))} className="disabled:opacity-60 soiree-bouton mt-3 h-14 w-full rounded-2xl bg-[#E9E0FA] font-rond text-titre3 font-extrabold uppercase tracking-wide text-[#372B52]">Lancer la partie</button>
              ) : (
                <div className="mt-3 flex gap-2">
                  {/* pas de mode essai pour « Qui me connaît ? » : seul, la partie ne peut pas avancer (il faut deux joueurs) */}
                  {!deux && !couple && (
                    <button type="button" disabled={!s} onClick={() => lancer(ambReglee, Math.min(longueur, dispo))}
                      className="disabled:opacity-60 soiree-bouton h-14 min-w-0 flex-1 rounded-2xl bg-white px-1 font-rond text-[14.5px] font-extrabold uppercase leading-tight text-[#372B52]">
                      Essayer en solo
                    </button>
                  )}
                  {deux && !peutInviter && !invites.length && (
                    <p className="flex h-14 min-w-0 flex-1 items-center justify-center rounded-2xl border-[2.5px] border-dashed border-black/30 px-2 text-center font-rond text-[14px] font-extrabold leading-tight text-[#372B52]">Il faut au moins deux joueurs</p>
                  )}
                  {peutInviter ? (
                    <button type="button" disabled={!s} onClick={inviterSalle}
                      className="disabled:opacity-60 soiree-bouton flex h-14 min-w-0 flex-[1.7] items-center justify-center gap-1.5 rounded-2xl bg-[#E9E0FA] px-1 font-rond text-[14.5px] font-extrabold uppercase leading-tight text-[#372B52]">
                      <BellRing size={18} strokeWidth={2.6} aria-hidden="true" className="shrink-0 max-[360px]:hidden" />{couple ? 'Inviter une personne' : 'Inviter la famille'}
                    </button>
                  ) : invites.length > 0 ? (
                    <p className="flex h-14 min-w-0 flex-[1.7] items-center justify-center gap-2 rounded-2xl border-[2.5px] border-dashed border-black/30 px-1 text-center font-rond text-[14px] font-extrabold leading-tight text-[#372B52]" aria-live="polite">
                      <span className="soiree-pense shrink-0 text-(--accent)" aria-hidden="true"><i /><i /><i /></span>On attend {invites.length > 1 ? 'tes proches' : nomDe(gens.get(invites[0]), moi.id)}
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          ) : sansVedette ? (
            <div className="soiree-grande flex grow flex-col items-center justify-center gap-4 rounded-3xl bg-[#F9F6FF] px-5 py-8 text-center">
              <p role="status" className="font-rond text-titre3 font-extrabold text-[#372B52]">La vedette n’est plus disponible.</p>
              <button type="button" disabled={enAction || envoi} onClick={relancerManche}
                className="soiree-bouton min-h-12 w-full rounded-2xl bg-[#E9E0FA] px-3 py-3 font-rond text-sous font-extrabold text-[#372B52] disabled:opacity-60">Relancer cette manche</button>
            </div>
          ) : (
            // Une seule carte pour toute la partie (Elisa, 21 déc. : « étudie bien les transitions… que ça fasse pas bizarre,
            // pas trop brutal ») : elle ne se retourne plus et ne se vide plus. La question reste en haut, à sa place, et
            // rapetisse doucement quand on a répondu ; seul le bas de la carte change (les choix, l'attente, le compte à
            // rebours, le verdict), en fondu ; le fond passe du jaune au crème. À la manche suivante, la nouvelle question
            // arrive en fondu sur la même carte.
            <div onClickCapture={noterToucher} onSubmitCapture={noterEnvoi} data-etat={vue === 'jeu' || vue === 'vote' ? 'jeu' : 'apres'}
              className={`soiree-grande soiree-manche soiree-entre flex grow flex-col rounded-3xl px-4 pb-4 pt-8 ${envoi ? 'soiree-envoi' : ''}`}>
              {/* la question rapetisse dès le toucher, pendant que le choix s'allume : quand le verdict arrive, elle a déjà
                  sa taille, et rien ne déborde ni ne saute */}
              {!(jeu.id === 'connait' && vue === 'jeu') && (
                <QuestionManche key={`q-${s.manche}`} jeu={jeu.id} c={s.contenu}
                  taille={jeu.id === 'roles' || vue === 'vote' ? 'petit' : vue === 'jeu' && !envoi ? (jeu.id === 'dilemme' ? 'moyen' : 'grand') : 'verdict'} />
              )}
              {vue === 'jeu' ? (
                <div key={`jeu-${s.manche}`} className="soiree-zone soiree-zone-entre flex grow flex-col justify-end">
                  {jeu.id === 'avoues' && <JouerAvoues c={s.contenu} repondre={repondre} />}
                  {jeu.id === 'grave' && <JouerGrave c={s.contenu} repondre={repondre} />}
                  {jeu.id === 'roles' && (candidats.length >= NOMBREUX
                    ? <JouerRolesNombreux c={s.contenu} joueurs={candidats} gens={gens} moi={moi.id} repondre={repondre} />
                    : <JouerRoles c={s.contenu} joueurs={candidats} gens={gens} moi={moi.id} repondre={repondre} />)}
                  {jeu.id === 'connait' && <JouerConnait c={s.contenu} gens={gens} moi={moi.id} repondre={repondre} />}
                  {jeu.id === 'probable' && <JouerProbable c={s.contenu} joueurs={candidats} gens={gens} moi={moi.id} repondre={repondre} />}
                  {jeu.id === 'dilemme' && <JouerDilemme c={s.contenu} repondre={repondre} />}
                </div>
              ) : vue === 'vote' ? (
                <div key={`vote-${s.manche}`} className="soiree-zone soiree-zone-entre flex grow flex-col justify-end">
                  {jeu.id === 'connait' && <ValiderConnait s={s} gens={gens} moi={moi.id} repondre={repondre} />}
                </div>
              ) : suspense ? (
                // tout le monde a répondu : 3, 2, 1… et le verdict s'affiche en même temps chez chacun
                <div key={`suspense-${s.manche}`} className="soiree-zone soiree-zone-entre flex grow flex-col items-center justify-center text-center" role="status">
                  <p className="font-rond text-titre3 font-extrabold text-[#372B52]">{jeu.id === 'connait' ? 'La vedette a choisi !' : deux ? 'Tous les votes sont là !' : 'Tout le monde a répondu !'}</p>
                  <span className="mt-3 flex -space-x-2" aria-hidden="true">
                    {joueurs.slice(0, joueurs.length > 8 ? 7 : 8).map((j) => { const m = gens.get(j); return m ? <span key={j} className="rounded-full ring-[2.5px] ring-[#DCD0F1]"><Avatar m={m} size={34} /></span> : null })}
                    {joueurs.length > 8 && <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[#E9E0FA] font-rond text-[13px] font-extrabold text-[#372B52] ring-[2.5px] ring-[#DCD0F1]">+{joueurs.length - 7}</span>}
                  </span>
                  <span key={decompte} className="soiree-chiffre soiree-cadre mt-6 flex h-28 w-28 items-center justify-center rounded-full bg-white font-rond text-[64px] font-extrabold leading-none text-[#372B52]" aria-label={`Révélation dans ${decompte}`}>{decompte}</span>
                  <p className="mt-5 font-rond text-sous font-extrabold uppercase tracking-wide text-[#372B52]">Le verdict arrive…</p>
                </div>
              ) : vue === 'attente' ? (
                // plus de bouton « Révéler » (Elisa, 12 déc.) : tout se dévoile seul quand chacun a répondu. Les personnages
                // de la partie : qui a répondu, qui réfléchit encore (21 déc.)
                <div key={`attente-${s.manche}`} className="soiree-zone soiree-zone-entre flex grow flex-col items-center justify-center text-center">
                  <h3 className="font-rond text-titre3 font-extrabold text-[#372B52]">{etape === 2 ? 'Ton choix est envoyé !' : 'Ta réponse est envoyée !'}</h3>
                  {!seul && etape !== 2 && <p className="mt-1 font-rond text-sous font-extrabold text-(--accent)">{((n) => `${n} réponse${n > 1 ? 's' : ''} sur ${joueurs.length}`)(nbReponses)}</p>}
                  {!seul && etape === 2 && <p className="mt-1 font-rond text-sous font-extrabold text-(--accent)">La vedette a choisi : le verdict arrive…</p>}
                  {!seul && (
                    <ToutesLesTetes n={joueurs.length} large={66} className="mt-4 w-full gap-y-3">
                      {devantMoi(joueurs, moi.id).map((j) => <Perso key={j} m={gens.get(j)} nom={nomDe(gens.get(j), moi.id)} etat={etape === 2 ? (j === vedette ? 'vote' : 'la') : s.ont_repondu.includes(j) ? 'fait' : 'pense'} bulle={bulles[j]} />)}
                    </ToutesLesTetes>
                  )}
                  {(!seul || deux) && <p className="mt-4 text-note font-bold text-neutral-600">{deux && etape === 1 ? (jeu.id === 'connait' ? 'Les réponses s’affichent dès que tout le monde a écrit.' : 'Les votes commencent dès que tout le monde a écrit.') : 'Le verdict s’affiche chez tout le monde en même temps, dès la dernière réponse.'}</p>}
                  {revelableSeul(s, moi.id, deux) && !envoi && (
                    <button type="button" disabled={enAction} onClick={() => { tap(); void agir('reveler') }}
                      className="soiree-bouton mt-3 min-h-11 rounded-2xl bg-[#E9E0FA] px-4 font-rond text-sous font-extrabold text-[#372B52]">Voir le résultat</button>
                  )}
                  {patience && vedetteEnAttente && (
                    <div>
                    <p className="mt-2 text-note font-bold text-neutral-600">Les réponses de cette manche seront effacées.</p>
                    <button type="button" disabled={enAction} onClick={relancerManche}
                      className="soiree-petit mt-3 min-h-11 rounded-full bg-white px-4 text-note font-extrabold text-[#372B52]">Relancer avec une autre vedette</button>
                    </div>
                  )}
                  {patience && peutForcer && (
                    <button type="button" onClick={() => { tap(); void agir('reveler') }} className="presse mt-2 min-h-11 px-2 text-note font-extrabold text-(--accent) underline underline-offset-2">
                      Ne plus attendre {attendus.length > 2 ? `les ${attendus.length} autres` : listeNoms(attendus)}
                    </button>
                  )}
                </div>
              ) : (
                <div key={`verdict-${s.manche}`} className="soiree-zone soiree-revele flex grow flex-col justify-end">
                  {jeu.id === 'avoues' && <VerdictAvoues s={s} moi={moi.id} gens={gens} />}
                  {jeu.id === 'grave' && <VerdictGrave s={s} moi={moi.id} gens={gens} />}
                  {jeu.id === 'roles' && <VerdictRoles s={verdict!} moi={moi.id} gens={gens} />}
                  {jeu.id === 'connait' && <VerdictConnait s={s} moi={moi.id} gens={gens} />}
                  {jeu.id === 'probable' && <VerdictProbable s={verdict!} moi={moi.id} gens={gens} />}
                  {jeu.id === 'dilemme' && <VerdictDilemme s={s} moi={moi.id} gens={gens} />}
                  {/* la suite, au dos de la carte : la place sous la carte ne change pas, rien ne saute */}
                  <div className="mt-auto pt-3">
                    {!seul && serie.n >= 2 && serie.cle === `${s.id}:${s.manche}` && mancheReussie(s, moi.id) && <Serie n={serie.n} genre={jeu.id === 'connait' ? 'trouve' : 'accord'} place="page" />}
                    {derniere ? (
                      // la fin de la partie : on rejoue (un nouveau tirage), ou on change les réglages
                      <div className="soiree-suite">
                        <div className="flex gap-2">
                        <button type="button" onClick={reglages} className="soiree-bouton flex-1 rounded-2xl bg-white py-3.5 font-rond text-sous font-extrabold uppercase text-[#372B52]">Réglages</button>
                        <button type="button" onClick={() => lancer(s.contenu.amb ?? ambReglee, total)} className="soiree-bouton flex flex-[2] items-center justify-center gap-1.5 rounded-2xl bg-[#E9E0FA] py-3.5 font-rond text-titre3 font-extrabold uppercase text-[#372B52]"><RotateCcw size={18} strokeWidth={2.8} aria-hidden="true" /> Rejouer</button>
                        </div>
                        <AutresJeux ouvrir={sortir} disabled={enAction} />
                      </div>
                    ) : (
                      <button type="button" onClick={() => { select(); void agir('suivante', avecVedette(suivanteDansPartie(jeu.id, s.contenu) ?? prochaine(jeu.id, s.contenu), true)) }} className="soiree-suite soiree-bouton w-full rounded-2xl bg-[#E9E0FA] py-3.5 font-rond text-titre3 font-extrabold uppercase tracking-wide text-[#372B52]">{SUIVANT[jeu.id]}</button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        </div>

        <div className="mt-2.5 w-full space-y-2">
          {/* pendant toute la partie, la bulle reste à sa place (seul son texte change) : la carte garde la même hauteur de
              la question au verdict, au lieu de raccourcir quand la bulle apparaît (21 déc.) */}
          <div className={`flex items-center gap-2 ${(phase === 'charge' || phase === 'reglages') && !(erreur && s) ? 'hidden' : ''}`}>
            <TeteCompagnon taille={48} className="ring-2 ring-[#DCD0F1]" />
            <div className="soiree-bulle relative flex-1 rounded-2xl bg-[#F9F6FF] px-3 py-2">
              <p className="text-note font-bold leading-snug text-[#372B52]" aria-live="polite">{bulle}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
      </div>
    </PagePartie>
  )
}

const RUBAN: Record<JeuDirect, string> = { avoues: '🫣 Avoue… ou pas', classe: '', roles: '👑 À qui les rôles ?', grave: '🌡️ Note de 0 à 10', ecrit: '', verites: '', connait: '⭐ Ta réponse', probable: '🫵 Ton vote', trio: '💖 Garde · 🔁 Échange · 🚫 Zappe', dilemme: '🤔 Choisis' }
const RUBAN_VOTE: Record<JeuDirect, string> = { avoues: '', classe: '', roles: '', grave: '', ecrit: '🕵️ Qui a écrit quoi ?', verites: '🤥 Démasque les mensonges', connait: '👆 La vedette valide', probable: '', trio: '', dilemme: '' }
const RUBAN_VERDICT: Record<JeuDirect, string> = { avoues: '🫣 Les aveux de la famille', classe: '🏆 Le classement de la famille', roles: '👑 Verdict en direct', grave: '🌡️ Moyenne de la famille', ecrit: '✍️ Les auteurs démasqués', verites: '🤥 Les mensonges révélés', connait: '⭐ Verdict complicité', probable: '🫵 Le verdict de la famille', trio: '💖 Les choix de la famille', dilemme: '🤔 La famille a choisi' }
const SUIVANT: Record<JeuDirect, string> = { avoues: 'Question suivante', classe: 'Manche suivante', roles: 'Scénario suivant', grave: 'Situation suivante', ecrit: 'Question suivante', verites: 'Manche suivante', connait: 'Question suivante', probable: 'Question suivante', trio: 'Trio suivant', dilemme: 'Dilemme suivant' }
/** Seul à avoir répondu : c'est sa réponse, pas celle de « la famille » (audit du 25 déc.). */
const RUBAN_SEUL: Record<JeuDirect, string> = { avoues: '🫣 Ta réponse', classe: '', roles: '👑 Tes rôles', grave: '🌡️ Ta note', ecrit: '', verites: '', connait: '⭐ Verdict complicité', probable: '🫵 Ton vote', trio: '', dilemme: '🤔 Ton choix' }
// (les jeux retirés n'ont plus de consigne)
// Avant de répondre, on dit ce qui se dévoilera (audit du 25 déc.) : le mot « secret » laissait croire que rien ne se
// saurait, alors que les têtes s'affichent à la fin. Donne les rôles, lui, ne montre que les totaux.
const CONSIGNE: Record<Exclude<JeuDirect, 'classe' | 'trio' | 'ecrit' | 'verites'>, { faire: string; ensuite: string }> = {
  avoues: { faire: 'Sois honnête !', ensuite: 'Une fois tout le monde prêt, on découvre qui avoue.' },
  roles: { faire: 'Choisis une personne pour chaque rôle.', ensuite: 'À la fin, seuls les totaux s’affichent : personne ne sait qui a voté quoi.' },
  grave: { faire: 'Glisse le curseur ou touche un chiffre.', ensuite: 'À la fin, on découvre la note de chacun.' },
  connait: { faire: 'C’est toi la vedette ! Écris ta vraie réponse.', ensuite: 'La famille essaie de la deviner, puis tu dis qui a juste.' },
  probable: { faire: 'Touche la personne qui correspond le mieux.', ensuite: 'À la fin, on découvre qui a voté pour qui.' },
  dilemme: { faire: 'Un seul choix possible !', ensuite: 'À la fin, on découvre le choix de chacun.' },
}
const consigneDe = (jeu: JeuDirect, seul: boolean) => {
  const c = CONSIGNE[jeu as keyof typeof CONSIGNE]
  return !c ? '' : seul ? c.faire : `${c.faire} ${c.ensuite}`
}

/** La question de la manche, en haut de la carte, du début à la fin de la manche : le même texte et la même place ;
 *  seule sa taille change, en douceur (grande pour répondre, plus petite à côté du verdict). */
function QuestionManche({ jeu, c, taille }: { jeu: JeuDirect; c: ContenuDirect; taille: 'grand' | 'moyen' | 'petit' | 'verdict' }) {
  const texte = JEUX_FAMILLE.includes(jeu) ? texteQuestionFamille(jeu, c) : jeu === 'grave' ? `${c.q} C’est grave ou pas ?` : c.q
  return <p data-taille={taille} className="soiree-q soiree-q-entre mb-3 font-rond font-extrabold leading-snug text-[#372B52]">{texteCarte(texte)}</p>
}

const gros = 'soiree-bouton w-full rounded-2xl py-3 font-rond text-sous font-extrabold uppercase tracking-wide disabled:opacity-55'

function JouerAvoues({ c, repondre }: { c: ContenuDirect; repondre: (v: boolean) => void }) {
  return (
    <>
      <div className="soiree-duo mt-4 grid grid-cols-2 gap-3 border-t-2 border-black/15 pt-3.5">
        <button type="button" onClick={() => repondre(true)} className="soiree-bouton flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#FB7185] py-3.5 font-rond text-titre3 font-extrabold text-[#372B52]"><span className="soiree-emoji" aria-hidden="true">🫣</span>J’AVOUE</button>
        <button type="button" onClick={() => repondre(false)} className="soiree-bouton flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#34D399] py-3.5 font-rond text-titre3 font-extrabold text-[#372B52]"><span className="soiree-emoji" aria-hidden="true">😇</span>JAMAIS</button>
      </div>
    </>
  )
}

function JouerGrave({ c, repondre }: { c: ContenuDirect; repondre: (v: number) => void }) {
  const [n, setN] = useState(5)
  const t = thermo(n)
  const choisir = (v: number) => { select(); setN(v) }
  return (
    <>
      <div className="soiree-cadre mt-3 rounded-2xl bg-[#F9F6FF] p-3">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="soiree-petit rounded-full px-3 py-1 font-rond text-note font-extrabold uppercase text-[#372B52]" style={{ background: t.fond }}>{t.label}</span>
          <span className="flex items-baseline gap-1"><span className="font-rond text-[40px] font-extrabold leading-none text-[#372B52]">{n}</span><span className="font-rond text-sous font-bold text-neutral-600">/ 10</span></span>
        </div>
        <input type="range" min={0} max={10} step={1} value={n} onChange={(e) => choisir(Number(e.target.value))} aria-label="Ta note, de 0 à 10" className="soiree-curseur mb-3" />
        <div className="grid grid-cols-11 gap-1 max-[360px]:gap-0.5">
          {Array.from({ length: 11 }, (_, k) => (
            <button key={k} type="button" aria-pressed={k === n} onClick={() => choisir(k)} className={`flex min-h-11 min-w-0 items-center justify-center whitespace-nowrap rounded-lg border-2 border-[#DCD0F1] px-0 py-1.5 font-rond text-[12px] font-extrabold tracking-[-0.04em] max-[360px]:text-[10.5px] ${k === n ? 'bg-(--accent) text-white' : 'bg-white text-[#372B52]'}`}>{k}</button>
          ))}
        </div>
      </div>
      <button type="button" onClick={() => repondre(n)} className={`${gros} mt-3.5 bg-(--accent) text-white`}>Envoyer ma note ({n}/10)</button>
    </>
  )
}


type PropsRoles = { c: ContenuDirect; joueurs: string[]; gens: Map<string, Member>; moi: string; repondre: (v: string[]) => void }

/** À six et plus : les trois rôles, et une seule fois toute la famille dessous (à dix, trente cases débordaient de
 *  l'écran et cachaient le bouton). On touche une tête : elle prend le rôle allumé, et on passe au suivant. */
function JouerRolesNombreux({ c, joueurs, gens, moi, repondre }: PropsRoles) {
  const roles = c.roles ?? []
  const [choix, setChoix] = useState<(string | null)[]>([null, null, null])
  const [actif, setActif] = useState(0)
  const valides = choix.map((x) => (x && joueurs.includes(x) ? x : null))
  const fait = valides.filter(Boolean).length
  const donner = (j: string) => {
    select()
    // déjà à ce rôle : on le lui retire ; à un autre rôle : elle change de rôle
    const apres = valides.map((x, k) => (k === actif ? (x === j ? null : j) : x === j ? null : x))
    setChoix(apres)
    if (!apres[actif]) return
    const libre = [1, 2].map((d) => (actif + d) % 3).find((k) => !apres[k])
    if (libre !== undefined) setActif(libre)
  }
  return (
    <>
      <div className="-mt-1 flex flex-col gap-2" role="group" aria-label="Les trois rôles">
        {roles.map((role, r) => {
          const m = gens.get(valides[r] ?? '')
          const on = actif === r
          return (
            <button key={r} type="button" aria-pressed={on} onClick={() => { tap(); setActif(r) }} aria-label={`${texteCarte(role)} : ${m ? nomDe(m, moi) : 'personne pour l’instant'}`}
              className={`flex min-h-[54px] items-center gap-2.5 rounded-2xl border-[2.5px] border-[#DCD0F1] py-1.5 pl-2 pr-3 text-left transition-[background-color,box-shadow] duration-150 ${on ? 'bg-white shadow-[0_0_0_3px_var(--accent)]' : 'bg-[#F9F6FF] shadow-[0_3px_10px_rgba(74,49,133,0.10)]'}`}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 ${m ? 'border-[#DCD0F1] bg-white' : `border-dashed ${on ? 'border-(--accent) text-(--accent)' : 'border-neutral-400 text-neutral-500'}`} font-rond text-sous font-extrabold`} aria-hidden="true">
                {m ? <span key={m.id} className="anim-pop"><Avatar m={m} size={36} /></span> : r + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-rond text-sous font-extrabold leading-tight text-[#372B52]">{texteCarte(role)}</span>
                <span className={`block truncate text-[12px] font-bold ${m || on ? 'text-(--accent)' : 'text-neutral-600'}`}>{m ? nomDe(m, moi) : on ? 'Touche une personne' : 'À attribuer'}</span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-3">
        <GrilleJoueurs joueurs={devantMoi(joueurs, moi)} gens={gens} moi={moi} choisi={valides[actif]} ailleurs={(j) => (valides.includes(j) ? valides.indexOf(j) + 1 : null)} onChoisir={donner} dit={`Qui : ${texteCarte(roles[actif] ?? '')}`} />
      </div>
      <button type="button" disabled={fait < 3} onClick={() => repondre(valides as string[])} className={`${gros} mt-3 ${fait < 3 ? 'bg-[#F9F6FF] text-[#372B52]' : 'bg-(--accent) text-white'}`}>{fait < 3 ? `Attribue les 3 rôles (${fait}/3)` : 'Envoyer mon vote'}</button>
    </>
  )
}

function JouerRoles({ c, joueurs, gens, moi, repondre }: PropsRoles) {
  const roles = c.roles ?? []
  const [choix, setChoix] = useState<(string | null)[]>([null, null, null])
  const distincts = joueurs.length >= 3
  const valides = choix.map((x) => (x && joueurs.includes(x) ? x : null))
  const fait = valides.filter(Boolean).length
  // un prénom long passe sous la tête, en entier (« Christ… » à quatre joueurs ; les 20 familles)
  const longs = joueurs.some((j) => nomDe(gens.get(j), moi).length > (joueurs.length <= 2 ? 14 : joueurs.length === 3 ? 8 : 5))
  const donner = (r: number, j: string) => {
    select()
    setChoix((cs) => cs.map((x, k) => (k === r ? (x === j ? null : j) : distincts && x === j ? null : x)))
  }
  return (
    <>
      <div className="-mt-1 flex grow flex-col gap-2">
        {roles.map((role, r) => (
          <div key={r} className="soiree-cadre flex grow flex-col justify-center rounded-2xl bg-[#F9F6FF] px-2.5 py-2">
            <p className="mb-1.5 font-rond text-sous font-extrabold text-[#372B52]">{texteCarte(role)}</p>
            <div className={`grid gap-1 ${joueurs.length <= 2 ? 'grid-cols-2' : joueurs.length === 3 ? 'grid-cols-3' : joueurs.length === 4 ? 'grid-cols-4' : 'grid-cols-[repeat(auto-fill,minmax(64px,1fr))]'}`}>
              {joueurs.map((j) => {
                const ici = valides[r] === j
                const ailleurs = !ici && distincts && valides.includes(j)
                return (
                  <button key={j} type="button" aria-pressed={ici} aria-label={`${nomDe(gens.get(j), moi)}${ailleurs ? ' (déjà placé : le toucher ici déplacera son rôle)' : ''}`} onClick={() => donner(r, j)} className={`flex min-h-11 min-w-0 items-center rounded-xl border-2 font-extrabold ${longs ? 'flex-col gap-0 px-0.5 py-1 text-[10.5px]' : 'gap-1 py-0.5 pl-0.5 pr-1 text-[11.5px]'} max-[360px]:flex-col max-[360px]:gap-0 max-[360px]:px-0.5 max-[360px]:py-1 max-[360px]:text-[10.5px] ${ici ? 'border-[#DCD0F1] bg-(--accent) text-white shadow-[0_3px_10px_rgba(74,49,133,0.10)]' : ailleurs ? 'border-neutral-400 bg-neutral-200/80 text-neutral-500' : 'border-[#DCD0F1] bg-white text-[#372B52] shadow-[0_3px_10px_rgba(74,49,133,0.10)]'}`}>
                    {gens.get(j) ? <Avatar m={gens.get(j)!} size={22} /> : null}
                    <span className={longs ? 'prenom-2' : 'min-w-0 max-w-full truncate'}>{nomDe(gens.get(j), moi)}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-1.5 h-[14px] text-center text-[11px] font-bold leading-tight text-neutral-600" aria-live="polite">{distincts && fait > 0 ? 'Un joueur déjà placé ? Le toucher ici déplacera son rôle.' : ''}</p>
      <button type="button" disabled={fait < 3} onClick={() => repondre(valides as string[])} className={`${gros} mt-2 ${fait < 3 ? 'bg-[#F9F6FF] text-[#372B52]' : 'bg-(--accent) text-white'}`}>{fait < 3 ? `Attribue les 3 rôles (${fait}/3)` : 'Envoyer mon vote'}</button>
    </>
  )
}

// ───────────── Les révélations ─────────────
type PropsVerdict = { s: SalonDirect; moi: string; gens: Map<string, Member> }
const entrees = (s: SalonDirect) => Object.entries(s.reponses ?? {})

// Un personnage de la salle (21 déc.) : son avatar en grand (il cligne des yeux), son prénom, et où il en est. Les
// proches pas encore là sont en pointillés ; un toucher les invite.
type EtatPerso = 'la' | 'absent' | 'invite' | 'fait' | 'vote' | 'pense'
const SOUS_PERSO: Record<EtatPerso, string> = { la: 'En ligne', absent: 'Inviter', invite: 'En attente', fait: 'A répondu', vote: 'A voté', pense: 'Réfléchit' }
function Perso({ m, nom, etat, bulle, onClick, taille = 46, sous }: { m: Member | undefined; nom: string; etat: EtatPerso; bulle?: { e: string; k: number }; onClick?: () => void; taille?: number; sous?: string }) {
  const loin = etat === 'absent' || etat === 'invite'
  const contenu = (
    <>
      <span className={`relative ${etat === 'pense' ? 'soiree-attendu' : ''}`}>
        {bulle && <span key={bulle.k} aria-hidden="true" className="reac-pop pointer-events-none absolute -top-8 left-1/2 z-30 text-[30px] leading-none drop-shadow-sm">{bulle.e}</span>}
        <span className={`block rounded-full border-[2.5px] border-[#DCD0F1] bg-white ${loin ? 'soiree-invite opacity-60 grayscale' : 'shadow-[0_3px_10px_rgba(74,49,133,0.10)]'}`}>
          {m ? <Avatar m={m} size={taille} /> : <span className="block rounded-full bg-neutral-300" style={{ width: taille, height: taille }} />}
        </span>
        {etat !== 'la' && (
          <span aria-hidden="true" className={`absolute -bottom-1 -right-1.5 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-[#DCD0F1] ${etat === 'fait' || etat === 'vote' ? 'bg-[#34D399]' : etat === 'absent' ? 'bg-[#E9E0FA]' : 'bg-white'} text-[#372B52]`}>
            {etat === 'fait' || etat === 'vote' ? <Check size={12} strokeWidth={4} /> : etat === 'absent' ? <Plus size={13} strokeWidth={3.5} /> : etat === 'invite' ? <BellRing size={11} strokeWidth={3} /> : <span className="soiree-pense flex text-neutral-500"><i /><i /><i /></span>}
          </span>
        )}
        {etat === 'la' && <span aria-hidden="true" className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[#DCD0F1] bg-[#34D399]" />}
      </span>
      <span className="prenom-2 mt-1 font-rond text-[12px] font-extrabold text-[#372B52]">{nom}</span>
      <span className={`w-full truncate text-center text-[10.5px] font-bold leading-tight ${etat === 'absent' && !sous ? 'text-(--accent) underline underline-offset-2' : 'text-neutral-500'}`}>{sous ?? SOUS_PERSO[etat]}</span>
    </>
  )
  const cls = 'relative flex w-[66px] flex-col items-center'
  return onClick
    ? <button type="button" onClick={onClick} className={`${cls} presse`} aria-label={`Inviter ${nom}`}>{contenu}</button>
    : <div className={cls} role="img" aria-label={`${nom} : ${(sous ?? SOUS_PERSO[etat]).toLowerCase()}`}>{contenu}</div>
}

function VerdictAvoues({ s, moi, gens }: PropsVerdict) {
  const r = entrees(s)
  const oui = r.filter(([, v]) => v === true).map(([k]) => k)
  const non = r.filter(([, v]) => v === false).map(([k]) => k)
  if (!r.length) return <p className="soiree-cadre rounded-2xl bg-[#F9F6FF] p-3 text-center font-rond text-sous font-extrabold text-[#372B52]">Personne n’a répondu à celle-là.</p>
  if (r.length === 1) return <SeuleReponse qui={r[0][0]} moi={moi} gens={gens} emoji={oui.length ? '🫣' : '😇'} fond={oui.length ? '#FB7185' : '#34D399'} texte={oui.length ? 'J’avoue' : 'Jamais'} />
  const pcts = pourcentages([oui.length, non.length])
  const lignes = [
    { label: 'Avouent', emoji: '🫣', fond: '#FB7185', ids: oui, moiIci: s.reponses?.[moi] === true },
    { label: 'Jamais', emoji: '😇', fond: '#34D399', ids: non, moiIci: s.reponses?.[moi] === false },
  ]
  return (
    <div className="space-y-2.5">
      {lignes.map((l, i) => {
        const pct = pcts[i]
        return (
          <div key={l.label} className="soiree-cadre relative overflow-hidden rounded-2xl bg-[#F9F6FF] p-3" style={{ opacity: l.moiIci || !r.some(([k]) => k === moi) ? 1 : 0.8 }}>
            <span className="soiree-barre soiree-remplit absolute inset-y-0 left-0" style={{ width: `${pct}%`, background: l.fond }} aria-hidden="true" />
            <span className="relative flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true">{l.emoji}</span>
                <span className="font-rond text-sous font-extrabold uppercase text-[#372B52]">{l.label}</span>
                {l.moiIci && <span className="soiree-sticker shrink-0 max-[359px]:sr-only whitespace-nowrap rounded-full bg-[#5D468E] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#F4EFFC]" style={{ '--rot': '-4deg' } as CSSProperties}>Ton choix</span>}
              </span>
              <Voix n={l.ids.length} sur={r.length} />
            </span>
            {l.ids.length > 0 && <span className={`relative mt-1.5 flex items-center gap-x-2 gap-y-1 text-[11.5px] font-bold leading-snug text-[#372B52] ${l.ids.length > 4 ? 'flex-wrap' : ''}`}><Visages ids={l.ids} gens={gens} max={12} /><span className="min-w-0">{l.ids.map((id) => nomDe(gens.get(id), moi)).join(', ')}</span></span>}
          </div>
        )
      })}
    </div>
  )
}

function VerdictGrave({ s, moi, gens }: PropsVerdict) {
  const r = entrees(s).map(([k, v]) => ({ id: k, n: Number(v) })).filter((x) => Number.isFinite(x.n))
  const moy = r.length ? r.reduce((t, x) => t + x.n, 0) / r.length : 0
  const mienne = r.find((x) => x.id === moi)?.n
  const loin = mienne === undefined ? undefined : r.filter((x) => x.id !== moi).sort((a, b) => Math.abs(b.n - mienne) - Math.abs(a.n - mienne))[0]
  if (!r.length) return <p className="soiree-cadre rounded-2xl bg-[#F9F6FF] p-3 text-center font-rond text-sous font-extrabold text-[#372B52]">Personne n’a donné de note à celle-là.</p>
  const parNote = new Map<number, typeof r>()
  for (const x of r) parNote.set(x.n, [...(parNote.get(x.n) ?? []), x])
  return (
    <>
      <div className="soiree-cadre mb-3 rounded-2xl bg-[#E9E0FA] p-3">
        <div className="flex items-center justify-between">
          {/* seul (en solo), pas de « moyenne de la famille » : c'est sa propre note (Elisa, 21 déc. : une moyenne
              d'une seule note ne veut rien dire) */}
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-800">{r.length > 1 ? 'Moyenne de la famille' : 'Ta note'}</span>
          {mienne !== undefined && r.length > 1 && <span className="shrink-0 whitespace-nowrap rounded-full border-2 border-[#DCD0F1] bg-white px-2 py-0.5 text-[11px] font-extrabold">Ta note : {mienne}/10</span>}
          {r.length === 1 && <span className="shrink-0 whitespace-nowrap rounded-full border-2 border-[#DCD0F1] px-2 py-0.5 text-[11px] font-extrabold" style={{ background: thermo(moy).fond }}>{thermo(moy).label}</span>}
        </div>
        <p className="my-1 text-center font-rond text-[36px] font-extrabold leading-none text-[#372B52]">{r.length > 1 ? moy.toFixed(1).replace('.', ',') : moy} / 10</p>
        <div className="relative px-2 pb-1 pt-8">
          <div className="absolute inset-x-2 top-0 h-8">
            {[...parNote.entries()].flatMap(([note, xs]) => [
              ...xs.slice(0, 3).map((x, k) => {
                const m = gens.get(x.id)
                return m ? <span key={x.id} className="absolute -translate-x-1/2 rounded-full ring-2 ring-[#DCD0F1]" style={{ left: `${note * 10}%`, top: -k * 7 }} title={`${nomDe(m, moi)} : ${note}/10`}><Avatar m={m} size={24} /></span> : null
              }),
              xs.length > 3 ? (
                <span key={`plus-${note}`} className="absolute flex h-6 min-w-6 -translate-x-1/2 items-center justify-center rounded-full bg-[#5D468E] px-1 text-[10px] font-extrabold text-white ring-2 ring-[#DCD0F1]" style={{ left: `${note * 10}%`, top: -21 }} title={xs.slice(3).map((x) => nomDe(gens.get(x.id), moi)).join(', ') + ` : ${note}/10`}>+{xs.length - 3}</span>
              ) : null,
            ])}
          </div>
          <div className="relative h-4 overflow-hidden rounded-full border-[2.5px] border-[#DCD0F1]" style={{ background: 'linear-gradient(90deg, #6EE7B7 0%, #FDE047 50%, #FB7185 100%)' }}>
            <span className="soiree-barre absolute inset-y-0 w-1.5 bg-[#5D468E]" style={{ left: `calc(${moy * 10}% - 3px)` }} aria-hidden="true" />
          </div>
          <div className="mt-1 flex justify-between text-[10px] font-extrabold text-neutral-800"><span>0 · Chill</span><span>5 · Moyen</span><span>10 · Grave</span></div>
        </div>
        {loin && mienne !== undefined && Math.abs(loin.n - mienne) > 0 && (
          <p className="mt-1.5 rounded-xl border-2 border-[#DCD0F1] bg-[#FB7185] px-2.5 py-1 text-center font-rond text-[12.5px] font-extrabold leading-snug text-[#372B52]">⚡ Plus grand écart avec toi : {nomDe(gens.get(loin.id), moi)} ({loin.n}/10)</p>
        )}
      </div>
      {/* les notes des autres, en pastilles (la mienne est en haut de la jauge, leurs visages sur la jauge) */}
      {r.some((x) => x.id !== moi) && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {[...r].filter((x) => x.id !== moi).sort((a, b) => b.n - a.n).map((x) => {
            const m = gens.get(x.id)
            return (
              <span key={x.id} className="flex min-w-0 items-center gap-1.5 rounded-full border-2 border-[#DCD0F1] bg-white py-0.5 pl-2 pr-0.5">
                <span className="max-w-[112px] truncate font-rond text-[12.5px] font-extrabold text-[#372B52]">{nomDe(m, moi)}</span>
                <span className="shrink-0 rounded-full border border-[#DCD0F1] px-1.5 font-rond text-[12px] font-extrabold text-[#372B52]" style={{ background: thermo(x.n).fond }}>{x.n}/10</span>
              </span>
            )
          })}
        </div>
      )}
    </>
  )
}


function VerdictRoles({ s, moi, gens }: PropsVerdict) {
  const roles = s.contenu.roles ?? []
  const r = entrees(s).filter(([, v]) => Array.isArray(v)) as [string, string[]][]
  if (!r.length) return <p className="soiree-cadre rounded-2xl bg-[#F9F6FF] p-3 text-center font-rond text-sous font-extrabold text-[#372B52]">Personne n’a attribué les rôles à celui-là.</p>
  return (
    <div className="space-y-2">
      {roles.map((role, i) => {
        const pour = new Map<string, string[]>()
        for (const [votant, v] of r) if (v[i]) pour.set(v[i], [...(pour.get(v[i]) ?? []), votant])
        const tri = [...pour.entries()].sort((a, b) => b[1].length - a[1].length)
        const max = tri[0]?.[1].length ?? 0
        const elus = tri.filter(([, v]) => v.length === max).map(([k]) => k)
        return (
          <div key={i} className="soiree-cadre rounded-2xl bg-white p-2">
            <p className="mb-1 text-[12px] font-extrabold uppercase tracking-wide text-(--accent)">{texteCarte(role)}</p>
            {max > 0 && (
              <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#DCD0F1] bg-[#E9E0FA] px-2.5 py-1.5">
                <span className="flex min-w-0 items-center gap-1.5"><span aria-hidden="true">👑</span><span className={elus.length > 1 ? 'max-[360px]:hidden' : ''}><Visages ids={elus} gens={gens} max={4} /></span><span className={`min-w-0 font-rond font-extrabold leading-tight text-[#372B52] [text-wrap:balance] ${elus.length > 1 ? 'text-note' : 'text-sous max-[360px]:text-note'}`}>{enPhrase(elus.map((e) => nomDe(gens.get(e), moi)))}</span></span>
                {r.length > 1 && <span className="shrink-0 rounded-full bg-[#5D468E] px-2 py-0.5 text-[10.5px] font-extrabold text-[#F4EFFC]">{max} voix sur {r.length}</span>}
              </div>
            )}
            {/* les autres personnes choisies, sur une ligne (le détail « par … » prenait trop de place : la carte
                débordait de l'écran) */}
            {tri.length > elus.length && (
              <p className="mt-1 px-1 text-[11.5px] font-bold leading-snug text-neutral-600">
                Aussi : {tri.filter(([k]) => !elus.includes(k)).map(([k, v]) => `${nomDe(gens.get(k), moi)} (${v.length})`).join(' · ')}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}

function verdictBulle(jeu: JeuDirect, s: SalonDirect, moi: string, gens: Map<string, Member>): string {
  const r = entrees(s)
  if (r.length === 0) return 'Personne n’a répondu à celle-là. On passe à la suivante ?'
  // en mode essai : on invite depuis la partie (« + Inviter la famille », en haut), ils reçoivent une notification
  if (r.length === 1) return r[0][0] === moi ? 'En solo : invite la famille (en haut) pour comparer vos réponses !' : `Seule réponse : celle ${elideDe(nomDe(gens.get(r[0][0]), moi))}.`
  if (JEUX_FAMILLE.includes(jeu)) return bulleFamille(jeu, s, moi, gens)
  if (jeu === 'avoues') {
    const oui = r.filter(([, v]) => v === true).length
    const pct = Math.round((oui / r.length) * 100)
    const autres = oui - (s.reponses?.[moi] === true ? 1 : 0)
    const mien = s.reponses?.[moi]
    if (oui * 2 === r.length) return 'Égalité parfaite : la moitié avoue, l’autre jamais ! On en débat ?'
    if (mien === true && pct >= 70) return `${autres} sur ${r.length - 1} avoue${autres > 1 ? 'nt' : ''} aussi : tu es loin d’être seul !`
    if (mien === true && pct < 50) return `Seulement ${oui} sur ${r.length} ose${oui > 1 ? 'nt' : ''} l’avouer… merci pour ta franchise !`
    if (mien === false && pct >= 70) return `Sérieux ? ${oui} sur ${r.length} l’${oui > 1 ? 'ont' : 'a'} déjà fait et toi jamais ? Soit tu es un ange, soit tu bluffes !`
    return `${oui} sur ${r.length} avoue${oui > 1 ? 'nt' : ''}. Qui l’aurait cru ?`
  }
  if (jeu === 'grave') {
    const notes = r.map(([, v]) => Number(v))
    const ecart = Math.max(...notes) - Math.min(...notes)
    if (ecart === 0) return 'Tout le monde a donné la même note : accord parfait !'
    if (ecart <= 2) return 'La famille est presque d’accord. Ça se discute quand même ?'
    if (ecart <= 4) return 'Les avis sont partagés dans la famille. Chacun défend sa note ?'
    return 'Gros désaccord dans la famille ! Chacun défend sa note ?'
  }
  // les rôles où je suis en tête (égalité comprise)
  const votes = r.filter(([, v]) => Array.isArray(v)).map(([, v]) => v as string[])
  const gagnes = (s.contenu.roles ?? []).filter((_, i) => {
    const n = new Map<string, number>()
    for (const v of votes) if (v[i]) n.set(v[i], (n.get(v[i]) ?? 0) + 1)
    const max = Math.max(0, ...n.values())
    return max > 0 && n.get(moi) === max
  }).length
  return gagnes ? `La famille t’a donné ${gagnes} rôle${gagnes > 1 ? 's' : ''} sur 3. Tu assumes ?` : 'Les votes sont révélés ! Regarde qui a hérité de chaque rôle.'
}
