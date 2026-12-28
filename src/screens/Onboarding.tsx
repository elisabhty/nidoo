import { tr } from '../langues/parole'
import { Capacitor } from '@capacitor/core'
import { elideDe } from '../lib/elision'
import { Camera, Check, ChevronLeft, ChevronRight, ClipboardPaste, DoorOpen, FlaskConical, Heart, Info, Keyboard, KeyRound, ListChecks, Mail, MapPin, Pencil, Plus, Rows3, Share, Sparkles, UsersRound, House } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Character } from '../components/Character'
import { CompagnonAnime } from '../components/clipCompagnon'
import { BoutonsConnexion } from '../components/connexion'
import { CALQUES_PLI } from '../components/enveloppe'
import { CompagnonIci, Enseigne, Habitant, IleNid, MA_FENETRE, MochiALaCle, NomDecor } from '../components/ileNid'
import { Bulle, Parcours, Titre, type Pied } from '../components/parcours'
import { PetFigure } from '../components/pet'
import { ProfileStep } from '../components/pickers'
import { lookPropose as lookDe, Ressemblance, type Onglet } from '../components/ressemblance'
import { Present, Scene, vueFenetre, type Vue } from '../components/scene'
import { TourneCle } from '../components/tourneCle'
import { Avatar, Sheet } from '../components/ui'
import { PASSER_POUR_LE_TEST } from '../config'
import { ageProfil, groupeAge } from '../lib/ageProfil'
import { motAnniversaire } from '../lib/arrivee'
import { effacerBrouillon, garderBrouillon, lireBrouillon } from '../lib/brouillonArrivee'
import { CODE_LEN, invitantDuTexte, lettresImpossibles, normaliserCode } from '../lib/codeInvitation'
import { casCompte, cestChezLui, type But, type EtatCompte } from '../lib/casCompte'
import { connexionsOuvertes, peutSeConnecter } from '../lib/connexion'
import { NOMS, souciConnexion, type Fournisseur } from '../lib/connexionRegles'
import { CARACTERES, HOUSES, SPECIES } from '../lib/data'
import { garderDernier, lireDernier, oublierMaison } from '../lib/dernierCompte'
import { coeurs, confettis, petille } from '../lib/fete'
import { choc, select as cran, success, tap, warn } from '../lib/haptic'
import { preparerInstallation } from '../lib/installation'
import { siriPossible } from '../lib/siri'
import { invitationEnAttente, lienVersAppli, oublierInvitation, retenirDemande, SITE_SUR_IPHONE, useInvitationRecue, type InvitationRecue } from '../lib/invitationRecue'
import { encodeLook, lookOf, randomLook, type Look } from '../lib/look'
import { FENETRES } from '../lib/maisonNuit'
import { naissanceProfil, retenirNaissance, retenirProfil } from '../lib/naissance'
import { attendreAuNid, entrerDirect } from '../lib/nid'
import { habiller } from '../lib/habille'
import { PEAUX } from '../lib/peaux'
import { peauProche, persoImg, skinLab } from '../lib/personnalise'
import { PERSOS, persoOf } from '../lib/persos'
import { photoEnJpeg, presentationDePhoto, raisonPhoto } from '../lib/photoPersonnage'
import { decrire, figurinePour, figurinesPour, noterFigurine, type Presentation } from '../lib/presentation'
import { partagerTexte, shareInvite } from '../lib/share'
import { jouer, note, precharger, sonCompagnon, toc } from '../lib/sons'
import { useStore } from '../lib/store'
import { ONBOARDING as T } from '../lib/textes'
import type { Apercu, HouseType } from '../lib/types'
import { useChampAccueil } from '../lib/useChampAccueil'
import { errorText, familyLabel } from '../lib/util'
import { BienvenueChez, IntroVideo } from './Bienvenue'
import { PageCompte, Relie } from './etapeCompte'
import Waiting from './Waiting'
import { PageEnvoi, PageRecue, SixCases, type PliRecu } from './etapesInvitation'
import { accorder, Anniversaire, Genre, MOIS, Prenom, type Naissance } from './etapesProfil'
import { useFeuilletage } from './useFeuilletage'
import { PORTRAITS, WidgetAccueil } from './WidgetAccueil'
import './moments.css'

// chaque choix fait un petit « pop » (ElevenLabs), en plus du cran du téléphone
const select = () => { cran(); jouer('choix', 0.45) }

/* L'arrivée dans Nidoo, la même sur l'iPhone et sur le site (Elisa, 17 déc. : « je trouve que l'onboarding n'est pas
   homogène niveau couleur niveau tout ») : il y avait trois mondes, la grille violette de l'appli, les pages crème du
   site et le paysage du décor. Un seul cadre les remplace (components/parcours.tsx), dans le ciel de ses films.
   L'invitation se vérifie avant de demander un profil. Depuis Famille, une deuxième maison prend un chemin plus court. */
type Step = 'bonjour' | 'moments' | 'widget' | 'nid' | 'prenom' | 'qui' | 'anniv' | 'figurine' | 'compagnon' | 'maison' | 'connexion'
  /** la clé de la maison : Apple ou Google ; et « J'ai déjà un compte », depuis le film */ | 'compte' | 'revenir'
  | 'choix' | 'code' | 'perso' | 'construction' | 'revele' | 'invite'

const NAME_MAX = 40 // comme dans la base, et dans « Notre famille »
/** Les réponses qui allument une lumière, dans l'ordre. */
const LUMIERES: Step[] = ['nid', 'prenom', 'qui', 'anniv', 'figurine', 'compagnon', 'maison']
const CARREAUX: Step[] = ['prenom', 'qui', 'anniv', 'figurine']
/** La maison s'allume : le temps que la lumière passe de fenêtre en fenêtre (la vraie se crée pendant ce temps). */
const DUREE_ALLUMAGE = 3000
const habitants = (a: Apercu) => ('personnes' in a ? a.personnes : 0)
/** « Coller mon invitation » : l'iPhone demande lui-même son accord, d'un toucher. */
const PEUT_COLLER = typeof navigator !== 'undefined' && !!navigator.clipboard?.readText
/** Les pages où l'on reprend si l'appli s'est fermée en route. */
const REPRISES: Step[] = ['code', 'prenom', 'qui', 'anniv', 'figurine', 'compagnon', 'maison', 'connexion']
/** Les pages qui montrent avant de demander : pas encore de barre, le nom de Nidoo à sa place. */
const DECOUVERTE: Step[] = ['bonjour', 'moments', 'widget', 'nid', 'revenir']

/** Des idées de nom pour la maison (un toucher remplit le champ). */
const IDEES_NOMS = (prenom: string) => ['Notre petit cocon', 'Le nid douillet', prenom.trim() ? `La tribu ${elideDe(prenom.trim())}`.slice(0, NAME_MAX) : 'Notre refuge']

/** Une tête de personnage, recadrée dans la figurine entière. */
function Tete({ id, size = 34 }: { id: string; size?: number }) {
  return (
    <span className="block shrink-0 overflow-hidden rounded-full bg-[#EEE8FC] ring-2 ring-white" style={{ width: size, height: size }}>
      <img src={`./art/persos/${id}.webp`} alt="" className="block max-w-none" style={{ width: size * 1.56, marginLeft: -size * 0.28, marginTop: -size * 0.04 }} />
    </span>
  )
}

// Les auteurs et les réactions sont cadrés dans la photo (x, y, côté sur 200 × 250).
// Chaque proche qui commente garde son portrait, même si on réordonne les souvenirs.
type PortraitSouvenir = [number, number, number]
type Souvenir = {
  photo: string
  lieu: string
  quand: string
  qui: string
  portrait: PortraitSouvenir
  emoji: string
  statut: string
  reactions: [PortraitSouvenir, string][]
  stickers: [string, string]
  envols: string[]
  commentaire: { de: keyof typeof PORTRAITS; texte: string }
}
const SOUVENIRS: Souvenir[] = [
  {
    photo: './art/moments/souvenirs/souvenir-1.webp', lieu: 'Sortie en bateau', quand: 'Il y a 10 min',
    qui: 'Maman', portrait: [36, 100, 58], emoji: '❤️', statut: 'Cap sur l’île ⛵',
    reactions: [[[100, 44, 96], '🔥']], stickers: ['soleil', 'coeurs'], envols: ['🔥', '😍', '❤️', '⛵', '🥰'],
    commentaire: { de: 'Papi', texte: 'Trop beau\u00a0! Profitez bien 😍' },
  },
  {
    photo: './art/moments/souvenirs/souvenir-2.webp', lieu: 'À la maison', quand: 'Hier',
    qui: 'Les cousins', portrait: [84, 44, 116], emoji: '🤪', statut: 'Séance grimaces 😜',
    reactions: [[[0, 52, 80], '😂'], [[40, 102, 98], '🔥']], stickers: ['emo-mdr', 'etoile'], envols: ['😂', '🔥', '🤪', '😜', '👏'],
    commentaire: { de: 'Mamie', texte: 'Vous êtes impossibles 😂❤️' },
  },
  {
    photo: './art/moments/souvenirs/souvenir-3.webp', lieu: 'Chez Mamie', quand: 'Dimanche',
    qui: 'Tata', portrait: [132, 112, 35], emoji: '🎄', statut: 'Soirée de Noël 🎄',
    reactions: [[[69, 116, 32], '🥰'], [[94, 100, 31], '✨'], [[112, 114, 30], '🔥']],
    stickers: ['cadeau-noel', 'etoile-noel'], envols: ['🎄', '✨', '❤️', '🔥', '🎁'],
    commentaire: { de: 'Tonton', texte: 'Vivement l’année prochaine ✨' },
  },
]
// Elisa, 12 déc. : « je veux du moderne » : plus d'orbite de ronds, de vraies cartes du fil, en grand, empilées
// comme un paquet qu'on feuillette. Sur chaque carte : qui a posté et quand, la légende, les réactions des proches,
// et un commentaire qui arrive en bulle.
function MomentsRelies() {
  const n = SOUVENIRS.length
  const [index, afficher] = useState(0)
  const [bouge, setBouge] = useState(false)
  const [manuel, choisir] = useState(false)
  useEffect(() => {
    if (manuel || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => { setBouge(true); afficher(i => (i + 1) % n) }, 3800)
    return () => window.clearInterval(timer)
  }, [manuel, n])
  const feuilleter = (pas: number) => {
    tap()
    choisir(true)
    setBouge(pas > 0)
    afficher(i => (i + pas + n) % n)
  }
  const { geste: balayage, clavier, clic } = useFeuilletage(feuilleter)
  return (
    <>
      <div className="pc-scene pm-moments">
      <button type="button" className="pm-paquet" {...balayage} onKeyDown={clavier} onClick={clic}
        aria-label={`${SOUVENIRS[index].statut}, partagé par ${SOUVENIRS[index].qui} · Voir le moment suivant`}>
        {SOUVENIRS.map((m, i) => {
          const pos = (i - index + n) % n
          const { de, texte } = m.commentaire
          return (
            <span key={m.photo} className={`pm-carte-fil pos-${pos} ${bouge && pos === n - 1 ? 'part' : ''}`} aria-hidden="true">
              <img className="pm-carte-photo" src={m.photo} alt="" draggable={false}/>
              <span className="pm-carte-ombre"/>
              <span className="pm-carte-qui">
                <i style={cadragePortrait(m.photo, m.portrait)}/>
                <b>{m.qui}</b><small>{m.quand}</small>
              </span>
              <span className="pm-carte-lieu"><MapPin size={12} strokeWidth={2.6}/>{m.lieu}</span>
              <span className="pm-carte-bas">
                <strong>{m.statut}</strong>
                <span className="pm-carte-reactions">
                  <span className="pm-carte-tetes">
                    {m.reactions.map(([cadre, e], k) => <i key={k} style={cadragePortrait(m.photo, cadre)}><em>{e}</em></i>)}
                  </span>
                  <span className="pm-carte-emojis">{m.envols.slice(0, 3).join(' ')}<b>+{m.reactions.length + 4}</b></span>
                </span>
              </span>
              <span className="pm-carte-mot">
                <img src={PORTRAITS[de]} alt="" draggable={false}/>
                <span><b>{de}</b>{texte}</span>
              </span>
            </span>
          )
        })}
      </button>
      <span className="pc-points" aria-hidden="true">
        {SOUVENIRS.map((m, i) => <i key={m.photo} className={i === index ? 'actif' : ''}/>)}
      </span>
      </div>
      <Titre sous="Photos, réactions et petits mots : toute la famille suit le fil, où qu’elle soit.">Un petit geste,<br/>un grand sourire.</Titre>
    </>
  )
}

function cadragePortrait(photo: string, [x, y, cote]: PortraitSouvenir) {
  return {
    backgroundImage: `url("${photo}")`,
    backgroundSize: `${200 / cote * 100}% auto`,
    backgroundPosition: `${x / (200 - cote) * 100}% ${y / (250 - cote) * 100}%`,
  }
}
/** La rangée des compagnons : elle défile, son bord droit s'estompe tant qu'il en reste à voir, et à l'arrivée elle
 *  glisse un peu vers la gauche puis revient, pour montrer qu'on peut la faire défiler. */
function RangeeCompagnons({ children }: { children: ReactNode }) {
  const zone = useRef<HTMLDivElement>(null)
  const [bout, setBout] = useState<'debut' | 'milieu' | 'fin'>('debut')
  const lire = () => {
    const z = zone.current
    if (!z) return
    const max = z.scrollWidth - z.clientWidth
    setBout(z.scrollLeft <= 4 ? 'debut' : z.scrollLeft >= max - 4 ? 'fin' : 'milieu')
  }
  useEffect(() => {
    lire()
    const z = zone.current
    if (!z || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const aller = window.setTimeout(() => z.scrollTo({ left: 64, behavior: 'smooth' }), 900)
    const retour = window.setTimeout(() => z.scrollTo({ left: 0, behavior: 'smooth' }), 1600)
    // on fait déjà défiler, ou on a choisi : la démonstration ne ramène pas au début
    const arreter = () => (window.clearTimeout(aller), window.clearTimeout(retour))
    z.addEventListener('pointerdown', arreter, { once: true })
    return () => (arreter(), z.removeEventListener('pointerdown', arreter))
  }, [])
  return <div ref={zone} onScroll={lire} data-bout={bout} className="pc-rangee" role="group" aria-label="Choisir le compagnon">{children}</div>
}

/** Le salon du compagnon (Elisa, 9 déc. : « mettre aussi la partie où on va s'occuper d'un animal », puis « il faudrait
 *  les fusionner ») : dans l'écran du choix, le compagnon choisi sur son tapis, sa gamelle et sa balle ; les proches se
 *  relaient dans la bulle. Il réagit pour de vrai (Elisa, 12 déc. : « le personnage il réagit pas… on a fait des
 *  vidéos ») : choisi, caressé ou touché, il joue sa vidéo (il se lève, joue, saute de joie) ; nourri, il se régale. */
const motsCompagnon = (nom: string): { tete: string; texte: string }[] => [
  { tete: 'gf1', texte: `Tu as nourri ${nom} ? ❤️` },
  { tete: 'gi1', texte: 'Je l’ai fait jouer à la balle !' },
  { tete: 'h02', texte: `${nom} t’attend 💜` },
]
/** Ce que répond le compagnon (maquette « Le rituel du compagnon », 9 déc.) : une caresse, une friandise. */
const REPONSES_COMPAGNON = {
  caresse: ['Trop bien, les caresses ! 🥰', 'Encore, encore ! 💕', 'Vous êtes les meilleurs !'],
  nourrir: ['Miam ! Merci 🍓', 'Trop bon ! Encore ? 😋', 'Je me régale !'],
}
function SalonCompagnon({ espece, nom }: { espece: string; nom: string }) {
  const [mot, setMot] = useState(0)
  // ce qu'on vient de faire pour lui : sa réponse remplace un moment les mots des proches
  const [geste, setGeste] = useState<{ k: 'caresse' | 'nourrir'; n: number } | null>(null)
  const [lien, setLien] = useState(35)
  // sa vidéo : rejouée à chaque caresse, et quand on le choisit
  const [joue, setJoue] = useState(0)
  // tant qu'il saute de joie, il recule d'un pas et les proches se taisent : la bulle lui cachait la tête (les 20 familles)
  const [danse, setDanse] = useState(false)
  useEffect(() => {
    if (!joue) return
    setDanse(true)
    const t = window.setTimeout(() => setDanse(false), 6500)
    return () => window.clearTimeout(t)
  }, [joue])
  const premier = useRef(true)
  useEffect(() => {
    if (premier.current) {
      premier.current = false
      const t = window.setTimeout(() => setJoue((j) => j + 1), 700)
      return () => window.clearTimeout(t)
    }
    setJoue((j) => j + 1)
  }, [espece])
  useEffect(() => {
    if (geste || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setInterval(() => setMot((m) => (m + 1) % 3), 3200)
    return () => window.clearInterval(t)
  }, [geste])
  useEffect(() => {
    if (!geste) return
    const t = window.setTimeout(() => setGeste(null), 2800)
    return () => window.clearTimeout(t)
  }, [geste])
  const faire = (k: 'caresse' | 'nourrir', el: HTMLElement) => {
    tap()
    coeurs(el, k === 'nourrir' ? 5 : 7)
    if (k === 'caresse') {
      jouer(sonCompagnon(espece))
      setJoue((j) => j + 1)
    }
    setGeste((g) => ({ k, n: g?.k === k ? g.n + 1 : 0 }))
    setLien((l) => {
      const v = Math.min(100, l + (k === 'nourrir' ? 22 : 16))
      if (v === 100 && l < 100) window.setTimeout(() => (success(), petille(el)), 250)
      return v
    })
  }
  const m = motsCompagnon(nom)[mot]
  return (
    <>
      <div className="ob-salon">
        <div className="ob-salon-piece" aria-hidden="true">
          <img className="ob-salon-plante" src="./art/deco-fleurs.webp" alt="" draggable={false} />
          <span className="ob-salon-fenetre" />
          <span className="ob-salon-tapis" />
          <img className="ob-salon-coussin" src="./art/lit-coussin.webp" alt="" draggable={false} />
          <img key={geste?.k === 'nourrir' ? `g${geste.n}` : 'g'} className={`ob-salon-gamelle ${geste?.k === 'nourrir' ? 'ob-salon-gamelle-pleine' : ''}`} src="./art/shop-gamelle.webp" alt="" draggable={false} />
          <img className="ob-salon-balle" src="./art/jeu-balle.webp" alt="" draggable={false} />
        </div>
        {/* les proches se relaient ; après un geste, c'est lui qui répond */}
        {geste ? (
          <p key={`${geste.k}${geste.n}`} className="ob-salon-bulle ob-salon-bulle-lui" role="status">
            <span>{REPONSES_COMPAGNON[geste.k][geste.n % 3]}</span>
          </p>
        ) : !danse && (
          <p key={mot} className="ob-salon-bulle" aria-hidden="true">
            <Tete id={m.tete} size={24} />
            <span>{m.texte}</span>
          </p>
        )}
        <button type="button" data-calme data-danse={danse || undefined} aria-label={`Caresser ${nom}`} className="ob-salon-compagnon" onClick={(e) => faire('caresse', e.currentTarget)}>
          <span className="block">
            <span key={geste?.k === 'nourrir' ? `miam${geste.n}` : 'calme'} className={`block ${geste?.k === 'nourrir' ? 'ob-salon-miam' : ''}`}>
              <CompagnonAnime espece={espece} joue={joue} onFin={() => setDanse(false)} />
            </span>
          </span>
        </button>
      </div>
      {/* deux gestes pour faire connaissance, et le lien qui grandit */}
      <div className="ob-gestes flex items-center gap-2">
        <button type="button" className="ob-geste" onClick={(e) => faire('caresse', e.currentTarget)}>
          <img src="./art/stickers/emo-calin.webp" alt="" aria-hidden="true" draggable={false} /> Caresser
        </button>
        <button type="button" className="ob-geste" onClick={(e) => faire('nourrir', e.currentTarget)}>
          <img src="./art/shop-gamelle.webp" alt="" aria-hidden="true" draggable={false} /> Nourrir
        </button>
        <div className="ml-auto flex min-w-0 flex-1 items-center gap-1.5" role="meter" aria-label={`Lien avec ${nom}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={lien}>
          <Heart size={17} strokeWidth={0} fill="#FF7AA2" className={lien === 100 ? 'anim-pop' : ''} key={lien === 100 ? 'plein' : 'jauge'} aria-hidden="true" />
          <span className="ob-lien"><i style={{ width: `${lien}%` }} /></span>
        </div>
      </div>
    </>
  )
}

const AVEC_WIDGETS = Capacitor.getPlatform() === 'ios'
/** L'appli de l'iPhone ne demande pas l'année de naissance : le jour et le mois suffisent à la fête. */
const AVEC_ANNEE = !Capacitor.isNativePlatform()

// Signe solaire conventionnel, déduit du jour et du mois (sans année ni ascendant).
const SIGNES = [
  { debut: 20, nom: 'Verseau', symbole: '♒' },
  { debut: 19, nom: 'Poissons', symbole: '♓' },
  { debut: 21, nom: 'Bélier', symbole: '♈' },
  { debut: 20, nom: 'Taureau', symbole: '♉' },
  { debut: 21, nom: 'Gémeaux', symbole: '♊' },
  { debut: 21, nom: 'Cancer', symbole: '♋' },
  { debut: 23, nom: 'Lion', symbole: '♌' },
  { debut: 23, nom: 'Vierge', symbole: '♍' },
  { debut: 23, nom: 'Balance', symbole: '♎' },
  { debut: 23, nom: 'Scorpion', symbole: '♏' },
  { debut: 22, nom: 'Sagittaire', symbole: '♐' },
  { debut: 22, nom: 'Capricorne', symbole: '♑' },
] as const

function signeAstrologique(jour: number, mois: number) {
  const courant = SIGNES[mois - 1]
  return jour >= courant.debut ? courant : SIGNES[(mois + 10) % 12]
}

/** Ce qu'on garde de l'arrivée si l'appli se ferme en route (lib/brouillonArrivee.ts). */
type Brouillon = {
  step: Step; path: 'creer' | 'rejoindre'; family: string; houseType: HouseType; compagnon: string; nomsCompagnons: Record<string, string>
  code: string; invitePar: string; apercu: Apercu | null; name: string; avatar: string; color: string; ne: Naissance; pres: Presentation; persoPret: boolean; propose: string; compagnonVu?: boolean
}

/** Mochi regarde la photo : il dit ce qu'il cherche, on ne se demande pas si ça avance. */
const CE_QUIL_REGARDE = ['Je regarde ta photo…', 'Tes cheveux…', 'Tes yeux…', 'Ton sourire…', `Je te cherche parmi ${PERSOS.length} personnages…`]
function Regarde() {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (i >= CE_QUIL_REGARDE.length - 1) return
    const t = window.setTimeout(() => setI(i + 1), i ? 1050 : 1300)
    return () => window.clearTimeout(t)
  }, [i])
  return <p key={i} className="pc-bulle mb-0!" role="status">{CE_QUIL_REGARDE[i]}</p>
}

export default function Onboarding({ onCancel }: { onCancel?: () => void }) {
  const { api, open, toast, reload, connecter, circles, requests, state } = useStore()
  // une autre maison : j'arrive avec mon prénom et mon personnage, pas avec un inconnu tiré au hasard (25 déc.)
  const [dejaMoi] = useState(() => (onCancel ? state?.me ?? circles[0]?.me ?? null : null))
  // arrivé par un lien d'invitation : le code et qui invite (« ?de=Marie », maquette de l'invitation, 9 déc.)
  const [recue] = useState(invitationEnAttente)
  // l'appli s'est fermée en route : on reprend où on en était
  const [repris] = useState(() => (onCancel ? null : lireBrouillon<Brouillon>()))
  const [invitePar, setInvitePar] = useState(recue ? recue.de : repris?.invitePar ?? '')
  const [step, setStep] = useState<Step>(recue ? 'code' : onCancel ? 'choix' : repris?.step ?? 'bonjour')
  const [retour, setRetour] = useState(false)
  const [path, setPath] = useState<'creer' | 'rejoindre' | null>(recue ? 'rejoindre' : repris?.path ?? null)
  const rejoint = path === 'rejoindre'
  const [family, setFamily] = useState<string>(repris?.family ?? '')
  const champMaison = useRef<HTMLInputElement>(null)
  const [plaqueActive, setPlaqueActive] = useState(false)
  const [compagnon, setCompagnon] = useState(() => (SPECIES.some((s) => s.key === repris?.compagnon) ? repris!.compagnon! : 'chat'))
  const [nomsCompagnons, setNomsCompagnons] = useState<Record<string,string>>(repris?.nomsCompagnons ?? {})
  const animal = SPECIES.find(s => s.key === compagnon)!
  const caractere = CARACTERES[compagnon]
  const nomCompagnon = nomsCompagnons[compagnon]?.trim() || tr(animal.prenom)
  const [houseType, setHouseType] = useState<HouseType>(repris?.houseType ?? 'maison')
  const [code, setCode] = useState(recue ? recue.code : repris?.code ?? '')
  // l'invitation : son enveloppe (cachetée par le lien, ou un code à écrire), puis la maison qui en sort
  const [apercu, setApercu] = useState<Apercu | null>(recue ? null : repris?.apercu ?? null)
  const preview = apercu && 'nom' in apercu ? apercu : null
  const [pli, setPli] = useState<PliRecu>(recue ? 'scellee' : repris?.apercu ? 'ouverte' : 'saisie')
  const [pliDirect, setPliDirect] = useState(true)
  const [pliPret, setPliPret] = useState(!recue)
  const [parLien, setParLien] = useState(!!recue)
  const [refus, setRefus] = useState(0)
  const [souci, setSouci] = useState<'code' | 'expire' | 'reseau' | null>(null)
  const [checking, setChecking] = useState(false)
  const [codeError, setCodeError] = useState('')
  // d'où l'on est venu écrire son code : on y revient
  const avantCode = useRef<Step>('bonjour')
  // l'invitation envoyée : la maison dans l'enveloppe, puis l'envol
  const [envoi, setEnvoi] = useState<'dedans' | 'partie' | 'posee'>('dedans')
  const [nameError, setNameError] = useState('')
  const [name, setName] = useState(repris?.name ?? dejaMoi?.display_name ?? '')
  const [avatar, setAvatar] = useState(() => repris?.avatar || dejaMoi?.avatar || encodeLook(randomLook()))
  const [color, setColor] = useState(repris?.color ?? dejaMoi?.color ?? 'lavande')
  // l'anniversaire (jour et mois), demandé à l'arrivée (Elisa, 29 nov. : « obligatoire dans l'onboarding ») : il part
  // tout seul dans l'agenda de la maison, avec ceux de toute la famille
  const [ne, setNe] = useState<Naissance>(repris?.ne ?? { jour: 0, mois: 0, annee: 0 })
  const [dateAuClavier, setDateAuClavier] = useState(false)
  const age = AVEC_ANNEE ? ageProfil(ne.jour, ne.mois, ne.annee) : null
  const jourOk = ne.jour > 0 && ne.mois > 0 && ne.mois <= 12 && ne.jour <= new Date(2024, ne.mois, 0).getDate()
  const dateOk = AVEC_ANNEE ? age !== null : jourOk
  const mmjj = dateOk ? `${String(ne.mois).padStart(2, '0')}-${String(ne.jour).padStart(2, '0')}` : null
  const signe = jourOk ? signeAstrologique(ne.jour, ne.mois) : null
  // se présenter, pour qu'on propose la figurine qui ressemble
  const [pres, setPres] = useState<Presentation>(repris?.pres ?? {})
  // ton personnage à partir d'une photo : la photo (réduite) le temps de la lecture, puis ce que Panda en dit
  const [lecture, setLecture] = useState<{ etat: 'lit' | 'ok' | 'erreur'; photo?: string; msg?: string; depuis?: DOMRect | null } | null>(null)
  /** l'ajustement en cours sous le personnage, et ce qu'on a corrigé soi-même (gardé en changeant de proposition) */
  const [onglet, setOnglet] = useState<Onglet>('moi')
  const [retouche, setRetouche] = useState<{ x?: number; peau?: boolean }>({})
  const [galerieOuverte, setGalerieOuverte] = useState(false)
  // le personnage ne se montre qu'une fois créé d'après une photo, ou choisi (Elisa, 12 déc. : « il faut pas que le
  // personnage apparaisse avant, alors qu'il ne ressemble pas du tout »)
  const [persoPret, setPersoPret] = useState(!!repris?.persoPret)
  const champPhoto = useRef<HTMLInputElement>(null)
  // de quoi regarder la photo (10 Mo, une seule fois) arrive pendant qu'on dit son prénom et sa date de naissance
  const photoBientot = step === 'prenom' || step === 'anniv' || step === 'figurine'
  useEffect(() => { if (photoBientot) void import('../lib/lecture/lecteur').then((l) => l.sePreparer('visage', true)) }, [photoBientot])
  const lirePhoto = async (f: File | undefined) => {
    if (!f || lecture?.etat === 'lit') return
    let photo = ''
    try {
      setLecture({ etat: 'lit' })
      photo = await photoEnJpeg(f)
      setLecture({ etat: 'lit', photo })
      const l = await api.lirePhoto(photo)
      // la figurine qui ressemble à la photo prend la place, au milieu ; la photo va se ranger à côté des propositions
      const nouvelle = presentationDePhoto(l, pres)
      dire(nouvelle)
      const [fig] = plusProches(nouvelle, 1)
      if (fig) {
        const look = lookDe(lookOf(avatar), fig, nouvelle)
        // il n'apparaît qu'une fois dessiné : pas de place vide sous les confettis
        await Promise.race([habiller(look).catch(() => ''), new Promise((ok) => window.setTimeout(ok, 1800))])
        setAvatar(encodeLook(look))
      }
      setOnglet('moi')
      setRetouche({})
      const rond = container.current?.querySelector('.pc-photo')?.getBoundingClientRect() ?? null
      setLecture({ etat: 'ok', photo, depuis: rond })
      setPersoPret(true)
      success()
      confettis()
    } catch (e) {
      warn()
      setLecture({ etat: 'erreur', msg: raisonPhoto(photo ? e : new Error('photo')) })
    }
  }
  const propose = useRef(repris?.propose ?? '')
  const graine = useRef(Math.floor(Math.random() * 2147483646) + 1)
  const hasard = () => {
    let g = graine.current
    return () => ((g = (g * 48271) % 2147483647), g / 2147483647)
  }
  const proposition = (p: Presentation) => figurinePour(p, PERSOS, PEAUX, hasard())
  /** la galerie : les plus ressemblants d'abord, dès qu'on sait quelque chose de lui */
  const galerie = useMemo(() => PERSOS.map((perso, index) => ({ perso, index, n: noterFigurine(pres, perso, PEAUX)?.score ?? -99 })).sort((a, b) => b.n - a.n || a.index - b.index), [pres])
  const plusProches = (p: Presentation, n: number) => figurinesPour(p, PERSOS, PEAUX, n, hasard())
  /** ce qu'on sait de lui change, sans que le personnage choisi soit remplacé à l'écran suivant */
  const dire = (p: Presentation) => { setPres(p); propose.current = JSON.stringify(p) }
  // les trois plus ressemblants, seulement après une photo (elle seule dit la coupe)
  const proches = useMemo(() => (pres.vue ? plusProches(pres, 3).map((f) => encodeLook(lookDe(lookOf(avatar), f, pres))) : []), [pres]) // eslint-disable-line react-hooks/exhaustive-deps
  const choisirProche = (a: string) => setAvatar((v) => {
    const avant = lookOf(v), look = lookOf(a), p = persoOf(look)
    // il garde la peau et la couleur de cheveux qu'on avait corrigées
    if (retouche.peau) look.q = peauProche(p, skinLab(persoOf(avant), avant))
    if (retouche.x !== undefined && p.c !== 'voile' && p.c !== 'chauve') look.x = retouche.x
    return encodeLook({ ...look, y: avant.y, f: avant.f, M: avant.M, N: avant.N })
  })
  const reglerPerso = (r: Partial<Look>) => {
    setAvatar((v) => encodeLook({ ...lookOf(v), ...r }))
    if (r.x !== undefined) setRetouche((t) => ({ ...t, x: r.x }))
    if (r.q !== undefined) setRetouche((t) => ({ ...t, peau: true }))
  }
  const mettreLunettes = (j: number, w: number) => {
    const p: Presentation = { ...pres, lunettes: j > 0, monture: j ? [j, w] : undefined }
    dire(p)
    setAvatar((v) => {
      const look = lookOf(v)
      if (!persoOf(look).l) return encodeLook({ ...look, j, w })
      // celui-là porte toujours les siennes : le plus ressemblant qui n'en a pas prend sa place
      const f = plusProches(p, PERSOS.length).find((x) => !PERSOS[x.k - 1].l)
      return f ? encodeLook({ ...lookDe(look, f, p), j, w }) : v
    })
  }
  const [partage, setPartage] = useState<'repos' | 'attente' | 'copie'>('repos')
  const partageEnCours = useRef(false)
  useEffect(() => {
    if (partage !== 'copie') return
    const t = window.setTimeout(() => setPartage('repos'), 2200)
    return () => window.clearTimeout(t)
  }, [partage])
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')
  // « Continuer avec Apple / Google », juste avant d'entrer (Elisa, 22 déc.) : dans l'appli iPhone qui sait le faire
  const avecCompte = !onCancel && api.mode === 'supabase' && peutSeConnecter()
  const [relie, setRelie] = useState<Fournisseur | null>(null)
  const [cle, setCle] = useState<EtatCompte>({ la: 'choix' })
  const [chez, setChez] = useState<Fournisseur | null>(null)
  const passe = useRef(false)
  // sur cet iPhone, la dernière fois : par où il est entré, et sa maison
  const [dernier, setDernier] = useState(() => (avecCompte ? lireDernier() : null))
  /** « J'y habite déjà », touché sur l'invitation */ const [habite, setHabite] = useState(false)
  /** l'invitation mène à la maison de ce téléphone, mais ce n'est pas lui */ const [pasMoi, setPasMoi] = useState(false)
  /** quelqu'un gratte à la porte, avant de choisir le compagnon */ const [gratte, setGratte] = useState(!repris?.compagnonVu)
  const [frappe, setFrappe] = useState(0)
  const [bilan, setBilan] = useState(false)
  const [essais, setEssais] = useState(0)
  useEffect(() => { if (avecCompte) api.compte().then((c) => setRelie(c.fournisseur)).catch(() => undefined) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // savoir d'avance si les connexions sont ouvertes : la feuille d'Apple vient aussitôt touchée
  useEffect(() => { if (step === 'compte' || step === 'revenir') void connexionsOuvertes().catch(() => undefined) }, [step])
  const avecCle = avecCompte && (!relie || step === 'compte')
  /** la maison a déjà été fêtée : en revenant sur ses pas, on ne la refête pas */ const fetee = useRef(false)
  const [created, setCreated] = useState<{ id: string; code: string; membre: string } | null>(null)
  const [correction, setCorrection] = useState<{ annuler: () => void } | null>(null)
  // Les invitations par lien et l'ajout d'une maison arrivent directement au bon endroit.
  /** Revenu au film depuis la découverte : il repart tout de suite, sans les 2 s d'attente du premier passage. */
  const [filmRevu, setFilmRevu] = useState(!!recue || !!repris)
  useEffect(() => precharger('choix', 'maison-prete', 'bienvenue'), [])
  const [widgetsAide, setWidgetsAide] = useState(false)
  const container = useChampAccueil<HTMLDivElement>(step !== 'bonjour')

  // Pendant le film, seules les six images de la page suivante sont utiles.
  // Les décors et les fenêtres se préparent ensuite, une étape en avance.
  const preparees = useRef(new Set<string>())
  useEffect(() => {
    const preparer = (src: string) => {
      if (preparees.current.has(src)) return
      preparees.current.add(src)
      const image = new Image()
      image.decoding = 'async'
      image.onerror = () => { preparees.current.delete(src) }
      image.src = src
    }
    if (step === 'bonjour') {
      for (const m of SOUVENIRS) preparer(m.photo)
      Object.values(PORTRAITS).forEach(preparer)
      return
    }
    if (step === 'moments') {
      for (const nom of ['mamie', 'papi', 'tonton']) preparer(`./art/accueil/widget-${nom}.webp`)
    }
    if (step === 'choix' || step === 'code' || step === 'nid' || step === 'maison') CALQUES_PLI.forEach(preparer)
    if (step === 'moments' || step === 'revenir') return
    for (const x of ['mochi-photo', 'accueil/ile', 'accueil/coeur-or-1', 'accueil/coeur-or-2', 'deco-arbre', 'deco-fleurs', 'deco-montgolfiere', 'maison-maison', 'maison-appartement', 'maison-chalet']) preparer(`./art/${x}.webp`)
    if (onCancel) return
    for (const x of ['panda-cle', 'cle-or']) preparer(`./art/accueil/${x}.webp`)
    for (const x of ['ile', 'arbre', 'fleurs']) preparer(`./art/nuit/jardin-${x}.webp`)
    for (const t of Object.keys(FENETRES)) preparer(`./art/nuit/${t}.webp`)
    // On n'éclaire que le décor choisi, les deux autres restent disponibles au toucher.
    const decor = preview && rejoint ? preview.maison : houseType
    FENETRES[decor].forEach((_, i) => preparer(`./art/nuit/${decor}-${i}.webp`))
  }, [step, onCancel, preview, rejoint, houseType])
  useEffect(() => {
    if (step === 'perso' && propose.current) {
      const t = window.setTimeout(() => (success(), confettis()), 380)
      return () => window.clearTimeout(t)
    }
    // la maison est prête : une voix douce accueille, une seule fois (« il ne manque plus que ta famille »)
    if (step === 'revele' && !fetee.current) {
      fetee.current = true
      success()
      jouer('maison-prete', 0.75)
      const t = window.setTimeout(() => jouer('bienvenue', 1), 1500)
      return () => window.clearTimeout(t)
    }
  }, [step])

  const flow = useMemo<Step[]>(() => {
    if (onCancel) return rejoint ? ['choix', 'code', 'perso'] : ['choix', 'perso', 'compagnon', 'maison']
    const profil: Step[] = ['prenom', 'qui', 'anniv', 'figurine']
    // la clé d'abord, puis le geste qui allume la maison (ou qui toque à la porte)
    const fin: Step[] = avecCle ? ['compte', 'connexion'] : ['connexion']
    if (rejoint) return ['bonjour', 'code', ...profil, ...fin]
    // Elisa, 14 déc. : « Quel sera ton nid ? » vient après « Tes proches, directement sur ton écran d’accueil » ;
    // « Commencer », sur le film, mène tout de suite à la découverte
    return ['bonjour', 'moments', 'widget', 'nid', ...profil, 'compagnon', 'maison', ...fin]
  }, [onCancel, rejoint, avecCle])
  const etapes: Step[] = flow.filter((s) => !DECOUVERTE.includes(s))
  const rang = etapes.indexOf(step) + 1
  const aller = (s: Step, enArriere = false) => {
    setRetour(enArriere)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    // en arrivant au personnage : la figurine qui ressemble à ce qu'on a dit (une fois par réponses données),
    // choisie avant d'afficher l'écran — pas une figurine au hasard remplacée sous les yeux
    const cle = JSON.stringify(pres)
    const apresQui = flow.includes('qui') ? flow.indexOf(s) > flow.indexOf('qui') : s === 'perso'
    if (apresQui && cle !== '{}' && propose.current !== cle) {
      propose.current = cle
      const f = proposition({ age: 'adulte', ...pres })
      if (f) setAvatar((v) => encodeLook({ ...lookOf(v), k: f.k, a: f.a, q: f.q, x: f.x, p: 0 }))
    }
    setSubmitError('')
    setStep(s)
  }
  // Depuis le récapitulatif, on corrige une seule réponse. Retour annule même un champ vidé.
  const corriger = (s: Step) => {
    tap()
    const propositionInitiale = propose.current
    setCorrection({ annuler: () => {
      setName(name)
      setNe(ne)
      setPres(pres)
      setAvatar(avatar)
      setLecture(lecture)
      setPersoPret(persoPret)
      propose.current = propositionInitiale
      setCompagnon(compagnon)
      setNomsCompagnons(nomsCompagnons)
      setHouseType(houseType)
      setFamily(family)
      setNameError('')
    } })
    aller(s, true)
  }
  const suivant = () => {
    if (correction) {
      // Revoir la date ne doit pas remplacer le personnage choisi.
      if (step === 'anniv') propose.current = JSON.stringify(pres)
      setCorrection(null)
      aller('connexion')
      return
    }
    const i = flow.indexOf(step)
    if (i >= 0 && i < flow.length - 1) aller(flow[i + 1])
  }
  /** l'invitation : la maison est déjà créée */ const apresCreation = !onCancel && step === 'invite'
  const back = () => {
    if (correction) {
      tap()
      correction.annuler()
      setCorrection(null)
      aller('connexion')
      return
    }
    if (step === 'revenir') { tap(); if (habite) { setHabite(false); aller('code', true) } else aller('bonjour', true); return }
    // la maison existe : on ne la refait pas, mais on revient à la bienvenue
    if (apresCreation) { tap(); aller('revele', true); return }
    // un personnage déjà là : on revient d'abord au choix (une photo, ou toutes les figurines)
    if (step === 'figurine' && persoPret) { tap(); setLecture(null); setPersoPret(false); return }
    if (step === 'maison' && !onCancel) setGratte(false)
    // une invitation écrite à la main, déjà ouverte : on revient d'abord au code
    if (step === 'code' && pli === 'ouverte' && !parLien) { tap(); setPliDirect(true); setPli('saisie'); return }
    if (step === 'code' && avantCode.current === 'nid') { tap(); setPath('creer'); aller('nid', true); return }
    const i = flow.indexOf(step)
    if (i > 0) { tap(); aller(flow[i - 1], true) }
    else onCancel?.()
  }

  const vivant = useRef(true)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])
  // on a touché l'enveloppe avant que le code soit vérifié : elle s'ouvrira dès qu'il l'est
  const veutOuvrir = useRef(false)
  // le dernier code vérifié tout seul : refusé, il attend qu'on le change ou qu'on touche le bouton
  const essaye = useRef('')
  const refuser = (texte: string, quoi: 'code' | 'expire' | 'reseau') => {
    warn()
    setRefus((n) => n + 1)
    setCodeError(texte)
    setSouci(quoi)
    veutOuvrir.current = false
    // un lien dont le code ne marche plus : on peut en écrire un autre
    if (quoi !== 'reseau') setPli('saisie')
  }
  // plus de 7 jours : pas une faute de frappe. Rien ne tremble ni ne rougit, la page le dit et propose d'en demander un autre
  const expirer = () => {
    warn()
    setSouci('expire')
    veutOuvrir.current = false
    setPli('saisie')
  }
  // ce code, je l'ai déjà utilisé (Elisa, 25 déc. : « retour direct à l'écran d'attente ») : on ne redemande pas mon prénom
  const [attente, setAttente] = useState<string | null>(null)
  const sortir = (personnes: number) => {
    veutOuvrir.current = false
    setPliDirect(false)
    setPliPret(false)
    setPli('ouverte')
    // le sceau cède, la maison sort, puis un cœur (et sa note) par personne qui attend
    success()
    note(1, 0.05, 0.1); note(4, 0.42, 0.1); note(6, 0.6, 0.1)
    window.setTimeout(() => { if (vivant.current) { jouer('maison-prete', 0.6); petille(document.querySelector('.env')) } }, 620)
    for (let i = 0; i < Math.min(9, personnes); i++) {
      note(Math.min(9, 3 + i), 1.78 + i * 0.19, 0.1)
      window.setTimeout(() => { if (vivant.current) cran() }, 1780 + i * 190)
    }
    window.setTimeout(() => { if (vivant.current) setPliPret(true) }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1750)
  }
  const verify = async (c = code) => {
    if (checking) return
    setCodeError('')
    setSouci(null)
    if (!c) return refuser(T.join.empty_code, 'code')
    if (c.length !== CODE_LEN) return refuser(T.join.incomplete_code, 'code')
    essaye.current = c
    setChecking(true)
    const debut = Date.now()
    // elle cherche au moins le temps qu'on le voie : une réponse en un éclair ressemble à un raté
    const pause = () => new Promise((r) => window.setTimeout(r, Math.max(0, 700 - (Date.now() - debut))))
    try {
      const a = await api.apercuInvitation(c)
      await pause()
      if (!vivant.current) return
      if (a.etat === 'inconnu') {
        const pistes = lettresImpossibles(c)
        refuser(pistes ? `Oups\u00a0! ${pistes} : regarde ton code de près.` : T.join.invalid_code, 'code')
      } else if (a.etat === 'expire') expirer()
      else {
        const deja = a.etat === 'dedans' || !('nom' in a) ? undefined : requests.find((r) => r.status === 'attente' && r.family_name === a.nom && r.house_type === a.maison)
        if (deja) return setChecking(false), setAttente(deja.id)
        setApercu(a)
        if (pli === 'saisie' || veutOuvrir.current) sortir(habitants(a))
      }
    } catch (e) {
      await pause()
      if (!vivant.current) return
      const msg = e instanceof Error ? e.message : String((e as { message?: unknown })?.message ?? e)
      // trop d'essais : le message précis ; le reste, c'est la connexion. Cachetée et pas encore touchée : on ne dit rien,
      // l'enveloppe réessaiera au toucher
      if (pli === 'saisie' || veutOuvrir.current) refuser(/TROP_D_ESSAIS|NON_CONNECTE/.test(msg) ? errorText(e) : T.join.network_error, 'reseau')
      else essaye.current = ''
    }
    if (vivant.current) setChecking(false)
  }
  // les six lettres sont là (écrites, collées, proposées par l'iPhone ou apportées par le lien) : le code se vérifie seul
  useEffect(() => {
    if (step !== 'code' || pli === 'ouverte' || apercu || checking || code.length !== CODE_LEN || essaye.current === code) return
    const t = window.setTimeout(() => void verify(code), pli === 'scellee' ? 250 : 320)
    return () => window.clearTimeout(t)
  }, [step, code, pli, checking]) // eslint-disable-line react-hooks/exhaustive-deps
  // le réseau revient : un code resté en plan repart tout seul
  useEffect(() => {
    const encore = () => { if (step === 'code' && souci === 'reseau' && !checking) { veutOuvrir.current = pli === 'scellee'; void verify() } }
    window.addEventListener('online', encore)
    return () => window.removeEventListener('online', encore)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  /** On touche l'enveloppe : elle s'ouvre, tout de suite ou dès que le code est vérifié. */
  const ouvrir = () => {
    tap()
    if (preview) return sortir(habitants(preview))
    veutOuvrir.current = true
    if (!checking) void verify()
  }
  const collerInvitation = (texte: string) => {
    const c = normaliserCode(texte)
    const de = invitantDuTexte(texte)
    if (c.length !== CODE_LEN) return refuser(T.join.paste_empty, 'code')
    cran()
    for (let i = 0; i < CODE_LEN; i++) note(i + 2, i * 0.05, 0.07)
    if (de) setInvitePar(de)
    essaye.current = ''
    setApercu(null)
    setCodeError('')
    setSouci(null)
    setCode(c)
  }
  const autreCode = () => {
    essaye.current = ''
    setCode('')
    setApercu(null)
    setCodeError('')
    setSouci(null)
    setInvitePar('')
    setParLien(false)
    setPliDirect(true)
    setPli('saisie')
  }
  /** Une invitation arrive par un lien : celui de l'adresse à l'ouverture, ou plus tard, dans l'appli déjà ouverte. */
  const recevoir = (i: InvitationRecue) => {
    oublierInvitation()
    if (i.code === code && step === 'code') return
    if (created || busy || chez) return
    essaye.current = ''
    avantCode.current = onCancel ? 'choix' : 'bonjour'
    setCorrection(null)
    setPath('rejoindre')
    setCode(i.code)
    setInvitePar(i.de)
    setApercu(null)
    setCodeError('')
    setSouci(null)
    setParLien(true)
    setPliDirect(true)
    setPli('scellee')
    aller('code')
  }
  useInvitationRecue(recevoir)
  // les réponses se gardent au fur et à mesure (sur l'appareil) : l'appli fermée en route, on reprend ici
  useEffect(() => {
    if (onCancel || created || busy || !REPRISES.includes(step) || !path || correction) return
    if (step === 'code' && !name && pli !== 'ouverte') return
    garderBrouillon<Brouillon>({ step, path, family, houseType, compagnon, nomsCompagnons, code, invitePar, apercu, name, avatar, color, ne, pres, persoPret, propose: propose.current, compagnonVu: !gratte })
  }, [step, path, family, houseType, compagnon, nomsCompagnons, code, invitePar, apercu, name, avatar, color, ne, pres, persoPret, correction, pli, gratte]) // eslint-disable-line react-hooks/exhaustive-deps
  const nameTooLong = family.trim().length > NAME_MAX

  // on garde les réponses pour plus tard (elles ne quittent pas l'appareil)
  const garderReponses = () => {
    if (mmjj) {
      retenirNaissance(mmjj)
      retenirProfil(mmjj)
    }
  }

  const create = async () => {
    if (busy) return
    setBusy(true)
    setSubmitError('')
    // La scène est affichée pendant l'écriture. Les habitants n'arrivent qu'après confirmation.
    if (!onCancel) setStep('construction')
    const debut = Date.now()
    try {
      if (onCancel && naissanceProfil()) retenirNaissance(naissanceProfil())
      const id = await api.createFamily({ name: family.trim(), houseType, displayName: name.trim(), avatar, color, compagnon: { species: compagnon, name: nomCompagnon } })
      effacerBrouillon()
      garderReponses()
      // les questions qui remplissent la maison l'attendent à l'entrée (Elisa, 17 déc.) ; pas pour une deuxième maison
      if (!onCancel) (preparerInstallation(id, 'cree', true), attendreAuNid(id), entrerDirect(id))
      const cs = await api.circles().catch(() => api.circles().catch(() => []))
      const cercle = cs.find(c => c.family.id === id)
      const reveler = !onCancel
      if (!reveler) { success(); jouer('maison-prete', 0.75) }
      setCreated({ id, code: cercle?.family.invite_code ?? '', membre: cercle?.me.id ?? '' })
      setRetour(false)
      // la maison est créée en un instant : l'écran de préparation reste le temps de ses trois étapes (Elisa, 14 déc.)
      if (reveler) await new Promise((r) => window.setTimeout(r, Math.max(0, DUREE_ALLUMAGE - (Date.now() - debut))))
      setStep(reveler ? 'revele' : 'invite')
    } catch (e) {
      // une raison connue (la formule gratuite n'a qu'une maison) se dit telle quelle : « Réessaie » n'y changerait rien
      setSubmitError(/LIMITE_MAISONS/.test(String((e as { message?: unknown })?.message ?? e)) ? errorText(e) : T.create.create_error)
      if (!onCancel) { setStep('connexion'); setEssais((n) => n + 1) }
    }
    setBusy(false)
  }

  const join = async () => {
    if (busy) return
    setBusy(true)
    setSubmitError('')
    try {
      if (onCancel && naissanceProfil()) retenirNaissance(naissanceProfil())
      // Le code ne fait pas entrer : il envoie une demande à la famille.
      const id = await api.joinFamily({ code, displayName: name.trim(), avatar, color })
      garderReponses()
      if (!onCancel) preparerInstallation(id, 'rejoint', true)
      // une fois acceptée, la porte s'ouvrira sur « Bienvenue chez toi » (même pour une deuxième maison)
      attendreAuNid(id)
      retenirDemande({ de: invitePar, avatar, profil: { name, avatar, color, ne, pres, persoPret, propose: propose.current } })
      effacerBrouillon()
      success()
      const cs = await api.circles()
      if (cs.some((c) => c.family.id === id)) {
        await open(id)
        onCancel?.()
      } else {
        await reload()
        // une autre maison s'ouvre en attendant (la deuxième, ou celle retrouvée avec son compte)
        if (onCancel || cs.length) toast(preview ? `Demande envoyée à « ${familyLabel(preview.nom)} »` : 'Demande envoyée')
        onCancel?.()
      }
    } catch (e) {
      setSubmitError(errorText(e))
    }
    setBusy(false)
  }

  // la maison nommée : on passe à la connexion (ou on la crée tout de suite, depuis Famille)
  const validerMaison = () => {
    if (busy) return
    setNameError('')
    if (family.trim().length < 2) return setNameError('Le nom de ta maison doit contenir au moins deux caractères.')
    if (nameTooLong) return setNameError(T.create.name_too_long)
    if (onCancel) void create()
    else suivant()
  }
  /** Toc, toc, toc : la demande part au troisième coup. */
  const toquer = async () => {
    if (busy) return
    setBusy(true)
    for (let i = 0; i < 3; i++) {
      choc()
      toc(0)
      setFrappe((n) => n + 1)
      await new Promise((r) => window.setTimeout(r, i === 2 ? 620 : 300))
    }
    if (vivant.current) await join()
  }
  const but: But = step === 'revenir' && !habite ? 'revenir' : step === 'code' || habite || rejoint ? 'rejoindre' : 'creer'
  /** « Continuer avec Apple / Google » : la clé, et on continue ; ou l'un des cas de lib/casCompte.ts. */
  const ouvrirAvec = async (f: Fournisseur) => {
    if (chez || busy) return
    tap()
    setSubmitError('')
    setChez(f)
    try {
      if (await connecter(f)) {
        const [maisons, demandes] = await Promise.all([api.circles(), api.myRequests()])
        const lue = but === 'rejoindre' ? await api.apercuInvitation(code) : null
        if (!vivant.current) return
        const cas = casCompte({ but, chez: f, maisons, demandes, dernier, apercu: lue, habite: habite || step === 'code' })
        setRelie(f)
        if (cas.la !== 'sans' && cas.la !== 'pas-ici') garderDernier({ ...(maisons.length ? dernier : null), chez: f })
        // elle n'est plus là : le film ne la proposera plus
        if (cas.la === 'sans' && cas.perdue) oublierMaison()
        if (step === 'code') { setHabite(true); aller('revenir') }
        setCle(cas)
        if (cas.la === 'retrouve') {
          success()
          jouer('maison-prete', 0.7)
          window.setTimeout(() => { if (vivant.current) confettis() }, 420)
        } else if (cas.la === 'pret') {
          success()
          for (let i = 0; i < 4; i++) note(3 + i * 2, 0.15 + i * 0.2, 0.1)
          // la clé arrive dans sa main
          window.setTimeout(() => { if (vivant.current) { cran(); jouer('choix', 0.5); petille(document.querySelector('.cx-cle')) } }, 980)
          await new Promise((r) => window.setTimeout(r, 2300))
          if (vivant.current) aller('connexion')
        } else cran()
      }
    } catch (e) {
      if (!vivant.current) return
      warn()
      setSubmitError(souciConnexion(e, f, PASSER_POUR_LE_TEST && step === 'compte'))
    }
    if (vivant.current) setChez(null)
  }
  /** Sa demande attend déjà : l'appli montre la porte. */
  const voirDemande = async () => {
    setBusy(true)
    try { effacerBrouillon(); await reload() } catch (e) { setSubmitError(errorText(e)) }
    if (vivant.current) setBusy(false)
  }
  const rentrer = async (id: string) => {
    if (busy) return
    setBusy(true)
    setSubmitError('')
    try {
      effacerBrouillon()
      // il connaît déjà la maison : pas de visite guidée
      try { localStorage.setItem('nidoo.guide.vu', '1') } catch { /* rien */ }
      await open(id)
    } catch (e) {
      if (vivant.current) setSubmitError(errorText(e))
    }
    if (vivant.current) setBusy(false)
  }

  const prenom = name.trim()

  // où on en est, pour la barre de lumière et le ciel : la création, puis la bienvenue et l'invitation
  const role = rejoint ? 'rejoint' : 'cree'
  const reponses = etapes.filter((s) => s !== 'compte').length
  const apres: Partial<Record<Step, number>> = { compte: reponses - 0.4, connexion: reponses, construction: reponses + 0.3, revele: reponses + 0.3, invite: reponses + 1 }
  const fait = correction ? reponses : apres[step] ?? rang
  // la barre va jusqu'au bout quand la maison est prête : « Bienvenue » avec une barre à mi-chemin disait le contraire
  const part = DECOUVERTE.includes(step) ? null : step === 'revele' || step === 'invite' ? 1 : Math.min(1, fait / etapes.length)
  const pas = flow.includes(step) ? flow.indexOf(step) : flow.length + (step === 'invite' ? 1 : 0)

  const codeInvitation = { label: 'J’ai un code d’invitation', icone: <KeyRound aria-hidden="true" />, go: () => { tap(); avantCode.current = step; setPath('rejoindre'); aller('code') } }
  const ouvrirMaison = async () => {
    if (!created) return
    tap()
    setBusy(true)
    setSubmitError('')
    try {
      await open(created.id)
      onCancel?.()
    } catch {
      setSubmitError('Impossible d’ouvrir ta maison. Réessaie.')
    } finally {
      setBusy(false)
    }
  }
  const partager = async () => {
    if (partageEnCours.current || !created) return
    const bouton = document.querySelector<HTMLElement>('.pc-suite')
    partageEnCours.current = true
    tap()
    setSubmitError('')
    setPartage('attente')
    try {
      const r = await shareInvite(family.trim(), created.code, prenom)
      if (!vivant.current) return
      if (r === 'copie') {
        success()
        petille(bouton)
        setPartage('copie')
      } else setPartage('repos')
      // partagée : la maison rentre dans l'enveloppe, on la cachette, et elle s'envole
      if (r === 'partage') {
        setEnvoi('partie')
        window.setTimeout(() => { if (vivant.current) { success(); note(3, 0, 0.12) } }, 1330)
        for (let i = 0; i < 6; i++) note(4 + i, 1.95 + i * 0.09, 0.08)
        window.setTimeout(() => { if (vivant.current) setEnvoi('posee') }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 3050)
      }
    } catch {
      if (vivant.current) setPartage('repos')
    } finally {
      partageEnCours.current = false
    }
  }
  const avecTap = (f: () => void) => () => (tap(), f())
  /** Un petit mot tout prêt à celui qui a invité : on choisit à qui, et par où. */
  const ecrireA = async (texte: string) => {
    tap()
    if ((await partagerTexte(texte)) === 'copie') toast('Message copié : envoie-le à ton proche')
  }
  const salut = invitePar ? `Coucou ${invitePar}\u00a0!` : 'Coucou\u00a0!'

  /** L'invitation mène chez lui : inutile de tout redemander. */
  const estChezLui = avecCompte && !relie && !pasMoi && cestChezLui(dernier, apercu)
  const habiteDeja = { label: 'J’y habite déjà', icone: <KeyRound aria-hidden="true" />, off: checking, go: avecTap(() => { setHabite(true); setCle({ la: 'choix' }); aller('revenir') }) }
  /** On n'a pas encore ouvert à celui qui gratte à la porte. */
  const surPalier = step === 'compagnon' && gratte && !correction && !onCancel

  // le bouton du bas : un seul par page, toujours au même endroit, et au besoin un lien dessous
  const pied = ((): Pied | null => {
    const suite = correction ? 'Valider' : 'Continuer'
    switch (step) {
      case 'moments':
        return { label: 'Continuer', go: avecTap(suivant) }
      case 'widget':
        return { label: 'Continuer', go: avecTap(suivant), second: AVEC_WIDGETS ? { label: 'Comment ajouter les widgets', icone: <Info aria-hidden="true" />, go: avecTap(() => setWidgetsAide(true)) } : null }
      case 'nid':
        return { label: 'Créer ma maison', icone: <Sparkles aria-hidden="true" />, go: avecTap(() => { setPath('creer'); aller('prenom') }), second: codeInvitation }
      case 'prenom':
        return { label: suite, ok: !!prenom, go: avecTap(suivant) }
      case 'qui':
        return { label: suite, ok: !!pres.genre, go: avecTap(suivant) }
      case 'anniv':
        // obligatoire (Elisa, 29 nov.) : pas de « Passer »
        return {
          label: suite, ok: dateOk, go: avecTap(suivant),
          second: { label: dateAuClavier ? 'Faire défiler' : 'Écrire la date', icone: dateAuClavier ? <Rows3 aria-hidden="true" /> : <Keyboard aria-hidden="true" />, go: avecTap(() => {
            // une date écrite à moitié, ou impossible, ne reste pas dans les roues
            if (dateAuClavier) setNe((d) => ({ jour: d.jour > 31 ? 0 : d.jour, mois: d.mois > 12 ? 0 : d.mois, annee: d.annee > new Date().getFullYear() || d.annee < new Date().getFullYear() - 120 ? 0 : d.annee }))
            setDateAuClavier(!dateAuClavier)
          }) },
        }
      case 'figurine': {
        const lit = lecture?.etat === 'lit'
        const choisir = { label: 'Je préfère choisir moi-même', icone: <Sparkles aria-hidden="true" />, off: lit, go: () => (select(), setGalerieOuverte(true)) }
        // il est là : plus de galerie ici, on dit qu'il changera de look dans la maison (Elisa, 23 déc.) ; la flèche du haut
        // revient au choix, et en relisant ses réponses, le lien le fait. Pas encore de personnage : le bouton ouvre les photos
        return persoPret
          ? { label: suite, ok: !lit, go: avecTap(suivant), ...(correction ? { second: { label: 'Choisir un autre personnage', icone: <Sparkles aria-hidden="true" />, off: lit, go: avecTap(() => { setLecture(null); setPersoPret(false) }) } } : { mot: 'Tu pourras personnaliser ton personnage plus tard.' }) }
          : { label: lit ? 'Mochi crée ton personnage…' : 'Choisir une photo', ok: !lit, icone: lit ? null : <Camera aria-hidden="true" />, go: avecTap(() => champPhoto.current?.click()), second: choisir }
      }
      case 'choix':
        return { label: 'Continuer', ok: !!path, go: avecTap(suivant) }
      case 'code':
        if (pli === 'ouverte' && preview) {
          if (!pliPret) return null
          if (preview.etat === 'dedans') return { label: 'Entrer dans la maison', go: avecTap(() => void open(preview.id).then(() => { effacerBrouillon(); onCancel?.() })) }
          if (preview.etat === 'pleine') return {
            label: invitePar ? `Prévenir ${invitePar}` : 'Prévenir mes proches', icone: <Share aria-hidden="true" />,
            go: () => void ecrireA(`${salut} J’aimerais vous rejoindre dans « ${familyLabel(preview.nom)} » sur Nidoo, mais la maison est complète. Tu peux me faire une place\u00a0? 💜`),
            second: { label: 'Entrer un autre code', icone: <KeyRound aria-hidden="true" />, go: avecTap(autreCode) },
          }
          if (estChezLui) return {
            label: chez ? 'Un instant…' : `Continuer avec ${NOMS[dernier!.chez]}`, attente: !!chez, go: () => void ouvrirAvec(dernier!.chez),
            second: { label: 'Ce n’est pas moi', off: !!chez, go: avecTap(() => setPasMoi(true)) },
          }
          return { label: 'Demander à rejoindre la maison', icone: <Heart aria-hidden="true" />, go: avecTap(() => aller(flow[flow.indexOf('code') + 1] ?? 'perso')), second: { label: 'Ce n’est pas ma maison', go: avecTap(autreCode) } }
        }
        if (pli === 'scellee') return {
          label: checking && veutOuvrir.current ? 'Un instant…' : souci === 'reseau' ? 'Réessayer' : T.join.submit, attente: checking && veutOuvrir.current, go: ouvrir,
          // le lien ouvre le site : sur un iPhone où l'appli est installée, c'est là qu'on veut arriver
          second: SITE_SUR_IPHONE ? { label: 'J’ai déjà l’appli Nidoo', go: () => { tap(); location.href = lienVersAppli({ code, de: invitePar }) } } : null,
        }
        const redemander = { label: 'Demander un nouveau code', icone: <Share aria-hidden="true" />, off: checking, go: () => void ecrireA(`${salut} Mon invitation Nidoo ne marche plus. Tu peux m’en renvoyer une\u00a0? C’est dans Nidoo, « Notre famille », puis « Inviter un proche » 💜`) }
        const coller = PEUT_COLLER ? { label: 'Coller mon invitation', icone: <ClipboardPaste aria-hidden="true" />, off: checking, go: () => { tap(); void navigator.clipboard.readText().then(collerInvitation).catch(() => document.getElementById('code-invitation')?.focus()) } } : null
        // un code périmé ne marchera pas mieux au deuxième essai : le bouton en demande un autre
        if (souci === 'expire') return { ...redemander, second: { label: 'J’ai déjà un autre code', icone: <KeyRound aria-hidden="true" />, go: avecTap(() => { autreCode(); window.setTimeout(() => document.getElementById('code-invitation')?.focus(), 60) }) } }
        return {
          label: checking ? T.join.loading : souci === 'reseau' ? 'Réessayer' : T.join.submit, ok: !checking && code.length === CODE_LEN && souci !== 'code', attente: checking, go: avecTap(() => void verify()),
          second: souci === 'code' && code.length === CODE_LEN ? redemander : !code || souci === 'code' ? coller : null,
        }
      case 'perso':
        return {
          label: busy ? 'Envoi de la demande…' : rejoint ? 'Envoyer ma demande' : 'Continuer', ok: !!prenom && !busy,
          go: avecTap(() => (rejoint ? void join() : suivant())),
        }
      case 'compagnon':
        if (surPalier) return { label: 'Ouvrir la porte', icone: <DoorOpen aria-hidden="true" />, go: () => { tap(); success(); jouer(sonCompagnon(compagnon), 0.8); setGratte(false) } }
        return { label: correction ? 'Valider' : `Accueillir ${nomCompagnon}`, go: avecTap(suivant) }
      case 'maison':
        return { label: busy ? T.create.loading : onCancel ? T.create.submit : suite, ok: !busy && family.trim().length >= 2 && !nameTooLong, go: avecTap(validerMaison) }
      case 'compte':
      case 'revenir': {
        const avec = (f: Fournisseur) => ({ label: chez ? 'Un instant…' : `Continuer avec ${NOMS[f]}`, attente: !!chez, go: () => void ouvrirAvec(f) })
        const creer = { label: 'Créer ma maison', go: avecTap(() => { setPath('creer'); aller('nid') }) }
        switch (cle.la) {
          case 'pret': return { label: '', go: () => undefined, remplace: <Relie chez={cle.chez} /> }
          case 'retrouve':
            if (cle.maisons.length > 1) return cle.peutCreer ? { label: `Créer « ${familyLabel(family)} »`, ok: !busy, contour: true, go: avecTap(() => aller('connexion')) } : null
            return {
              label: busy ? 'Ouverture…' : 'Rentrer chez moi', ok: !busy, go: avecTap(() => void rentrer(cle.maisons[0].family.id)),
              second: cle.peutCreer ? { label: `Créer aussi « ${familyLabel(family)} »`, off: busy, go: avecTap(() => aller('connexion')) } : null,
            }
          case 'ailleurs': return {
            label: 'Continuer ma demande', ok: !busy, go: avecTap(() => aller('connexion')),
            second: { label: `Rentrer dans « ${familyLabel(cle.maisons[0].family.name)} »`, off: busy, go: avecTap(() => void rentrer(cle.maisons[0].family.id)) },
          }
          case 'demande': return {
            label: busy ? 'Un instant…' : 'Voir ma demande', ok: !busy, go: avecTap(() => void voirDemande()),
            second: cle.but === 'creer' ? { label: 'Créer une nouvelle maison', off: busy, go: avecTap(() => aller('connexion')) } : null,
          }
          case 'pas-ici': return { ...(cle.autre ? avec(cle.autre) : { label: 'Demander à rejoindre', go: avecTap(() => { setHabite(false); aller('prenom') }) }), second: cle.autre ? { label: 'Demander à rejoindre', off: !!chez, go: avecTap(() => { setHabite(false); aller('prenom') }) } : { label: 'Essayer un autre compte', go: avecTap(() => setCle({ la: 'choix' })) } }
          case 'sans': return cle.autre ? { ...avec(cle.autre), second: { ...creer, off: !!chez } } : { ...creer, second: codeInvitation }
        }
        return {
          label: '', go: () => undefined, remplace: <BoutonsConnexion attente={chez} off={busy} dernier={dernier?.chez} choisir={(f) => void ouvrirAvec(f)} />,
          second: step === 'compte' && PASSER_POUR_LE_TEST ? { label: 'Passer pour le test', icone: <FlaskConical aria-hidden="true" />, classe: 'cx-test', off: busy || !!chez, go: avecTap(() => { passe.current = true; aller('connexion') }) } : null,
        }
      }
      case 'connexion': {
        const relire = { label: 'Vérifier mes réponses', icone: <ListChecks aria-hidden="true" />, off: busy, go: avecTap(() => setBilan(true)) }
        if (rejoint) return { label: busy ? 'Toc, toc, toc…' : 'Toquer à la porte', ok: !busy, icone: <DoorOpen aria-hidden="true" />, go: () => void toquer(), second: relire }
        return { label: '', go: () => undefined, remplace: <TourneCle key={essais} off={busy} fini={() => void create()} />, second: relire }
      }
      case 'revele':
        // le premier toucher après la bienvenue ouvre la maison (l'audit du 25 déc.) : les questions attendent sur l'accueil
        return { label: busy ? 'Ouverture…' : 'Entrer dans ma maison', ok: !busy, icone: <House aria-hidden="true" />, go: () => void ouvrirMaison(), second: created?.code ? { label: 'Inviter mes proches', icone: <UsersRound aria-hidden="true" />, off: busy, go: avecTap(() => aller('invite')) } : undefined }
      case 'invite': {
        const entrerIci = { label: busy ? 'Ouverture…' : onCancel ? T.invite.enter : 'Entrer dans ma maison', ok: !busy && partage !== 'attente', go: () => void ouvrirMaison() }
        if (!created?.code) return entrerIci
        // envolée : on entre, ou on en envoie une autre
        if (envoi === 'partie') return null
        if (envoi === 'posee') return { ...entrerIci, second: { label: 'Inviter quelqu’un d’autre', icone: <UsersRound aria-hidden="true" />, off: !entrerIci.ok, go: avecTap(() => setEnvoi('dedans')) } }
        return {
          label: <span role="status">{partage === 'copie' ? 'Invitation copiée' : 'Partager le lien'}</span>, ok: !busy && partage !== 'attente',
          icone: partage === 'copie' ? <Check aria-hidden="true" /> : <Share aria-hidden="true" />, go: () => void partager(), second: { ...entrerIci, off: !entrerIci.ok },
        }
      }
      default:
        return null
    }
  })()

  if (step === 'bonjour') {
    return <IntroVideo commencer={() => { setFilmRevu(true); setPath('creer'); aller('moments') }} rejoindre={() => { avantCode.current = 'bonjour'; setPath('rejoindre'); aller('code') }} attendre={filmRevu ? 0 : 450}
      dejaCompte={avecCompte ? () => { setFilmRevu(true); setHabite(false); setDernier(lireDernier()); setCle({ la: 'choix' }); aller('revenir') } : undefined} dernier={dernier?.maison ? dernier : null} />
  }

  const maPlace = preview && rejoint ? preview.maison : houseType
  const enLecture = lecture?.etat === 'lit'
  // sans photo, pas de propositions : on commence en pied, avec les couleurs de peau
  const ongletVu: Onglet = onglet === 'moi' && !proches.length ? 'peau' : onglet
  // la maison se prépare, puis ses habitants arrivent : la même page, la même île
  const page = step === 'revele' ? 'construction' : step === 'revenir' ? 'compte' : surPalier ? 'palier' : step
  const surCompte = page === 'compte'
  const peutRevenir = (flow.includes(step) || step === 'revenir' || apresCreation) && !(step === 'choix' && !onCancel) && !(surCompte && (cle.la === 'pret' || cle.la === 'retrouve'))
  // ——— La scène : la même maison du décor à la clé (components/scene.tsx) ———
  const retrouvee = surCompte && (cle.la === 'retrouve' || cle.la === 'ailleurs') ? cle.maisons[0] : null
  const quiSuis = step === 'revenir' && dernier?.avatar && cle.la === 'choix' ? dernier.avatar : null
  const typeScene: HouseType = retrouvee ? retrouvee.family.house_type : cle.la === 'demande' && surCompte ? cle.demande.house_type : step === 'revenir' ? dernier?.type ?? 'maison' : maPlace
  const habitee = step === 'revenir'
  const file = rejoint ? CARREAUX : LUMIERES
  // pas de maison avec ce compte : ses lumières s'éteignent
  const lumieres = surCompte && (cle.la === 'sans' || cle.la === 'pas-ici') ? 0 : habitee ? 9 : correction || !file.includes(step) ? 9 : file.indexOf(step)
  const allumee = !!onCancel || page === 'construction' || !!retrouvee
  const sur = { nid: 1, prenom: 1, qui: 1, anniv: 1, figurine: 1, palier: 1, maison: 1, compte: 1, connexion: 1, construction: 1 } as Partial<Record<string, 1>>
  const enScene = !!sur[page]
  const vue: Vue = (() => {
    const pleine = { x: 0.5, y: 0.5, z: 1, entiere: true }
    const moi = rejoint ? vueFenetre(typeScene, MA_FENETRE[typeScene], 1.75, page === 'qui' ? -0.085 : 0.02) : null
    switch (page) {
      case 'prenom': return moi ?? { x: 0.585, y: 0.6, z: 1.32 }
      case 'qui': return moi ?? { x: 0.52, y: 0.47, z: 1.04 }
      // on lève les yeux : le toit en bas, le ciel au-dessus
      case 'anniv': return { x: 0.5, y: 0, z: 1.02, ciel: true }
      // un détail à régler : la caméra vient tout près de son visage
      case 'figurine': return !persoPret || enLecture ? { x: prenom.length > 10 ? 0.66 : 0.7, y: 0.72, z: 1.6 } : ongletVu === 'moi' || ongletVu === 'peau' ? { x: 0.335, y: 0.76, z: 2.15 } : { x: 0.335, y: 0.685, z: 3.1 }
      // la maison entière, et eux devant, aussi grands que la place le permet ; clavier ouvert : son enseigne
      case 'maison': return { x: 0.5, y: 0.525, z: 1.12, entiere: true, tient: 0.93, petite: { x: 0.5, y: 0.525, z: 1.62 } }
      case 'palier': return { x: 0.49, y: 0.64, z: 1.75 }
      case 'connexion': return rejoint ? { x: 0.47, y: 0.68, z: 1.5 } : { x: 0.5, y: 0.525, z: 1.24, entiere: true, tient: 0.93 }
      default: return pleine
    }
  })()
  const nuitNoire = !enScene || allumee ? (step === 'compagnon' && !onCancel ? 0.7 : 0) : 1
  const maFenetre = rejoint && !retrouvee ? FENETRES[typeScene][MA_FENETRE[typeScene]] : null
  const scene = <Scene corps={container} vue={vue} type={typeScene} choisir={page === 'nid' || page === 'maison' ? setHouseType : undefined} lumieres={lumieres} mienne={rejoint && !habitee} eclairee={allumee} frappe={frappe} gratte={surPalier} deborde={page === 'construction'}>
    {/* mon nom : au-dessus de la porte de ma maison, ou sous ma fenêtre dans celle d'un proche */}
    <Present la={['prenom', 'qui', 'anniv', 'palier'].includes(page) || (page === 'figurine' && !persoPret)}>
      <span className="sv-nom" data-long={prenom.length > 10 || undefined} data-vide={!prenom || undefined} data-fenetre={maFenetre ? '' : undefined} style={maFenetre ? { left: `${15.5 + 0.69 * maFenetre.cx}%`, top: `${81 - 74.2 * (1 - maFenetre.cy / 100) + 9.4}%` } : undefined}>{prenom || 'Ton nom'}</span>
    </Present>
    <Present la={page === 'connexion'}>
      <i className="sv-lueur" />
      {!rejoint && <span className="sv-serrure"><img src="./art/accueil/cle-or.webp" alt="" draggable={false} /></span>}
    </Present>
    {page === 'construction' && <i className="sv-souffle" />}
    <Present la={page === 'maison'}><Enseigne nom={family} actif={plaqueActive} onClick={() => champMaison.current?.focus()} /></Present>
    {/* moi : pas avant d'avoir choisi mon personnage */}
    <Present la={!!retrouvee || !!quiSuis || (['figurine', 'maison', 'compte', 'connexion'].includes(page) && step !== 'revenir' && persoPret && !enLecture) || step === 'revele'}>
      <Habitant key={persoOf(lookOf(retrouvee ? retrouvee.me.avatar : quiSuis ?? avatar)).id} avatar={retrouvee ? retrouvee.me.avatar : quiSuis ?? avatar} />
    </Present>
    <Present la={page === 'maison' || (page === 'connexion' && !rejoint) || step === 'revele'}><CompagnonIci espece={compagnon} nom={nomCompagnon} arrive={page === 'maison'} /></Present>
    <Present la={['nid', 'prenom', 'qui', 'compte'].includes(page) || (page === 'figurine' && !persoPret)}><MochiALaCle image={page === 'figurine' ? 'mochi-photo' : undefined} /></Present>
    {surCompte && cle.la === 'pret' && <span className="cx-cle" aria-hidden="true"><img src="./art/accueil/cle-or.webp" alt="" draggable={false} /></span>}
  </Scene>
  const decor = (pas: number) => () => { select(); setHouseType(HOUSES[(HOUSES.findIndex((h) => h.key === houseType) + pas + HOUSES.length) % HOUSES.length].key) }
  const fleches = <>
    <button type="button" className="pc-rond sv-fleche" aria-label="Décor précédent" onClick={decor(-1)}><ChevronLeft aria-hidden="true" /></button>
    <button type="button" className="pc-rond sv-fleche" aria-label="Décor suivant" onClick={decor(1)}><ChevronRight aria-hidden="true" /></button>
  </>
  const reponsesDonnees = [
    { etape: 'prenom', titre: 'Prénom ou surnom', valeur: prenom },
    { etape: 'anniv', titre: 'Anniversaire', valeur: `${ne.jour === 1 ? '1er' : ne.jour} ${MOIS[(ne.mois || 1) - 1]}` },
    { etape: 'figurine', titre: 'Personnage', valeur: <Avatar m={{ avatar, color }} size={34} ring /> },
    ...(!rejoint ? [
      { etape: 'compagnon', titre: 'Compagnon', valeur: nomCompagnon },
      { etape: 'maison', titre: 'Maison', valeur: family.trim() },
    ] as const : []),
  ] as const
  if (attente) return <Waiting id={attente} retour={() => { setAttente(null); onCancel?.() }} />
  return (
    <Parcours etape={page} scene={scene} enScene={enScene} nuit={nuitNoire} pas={pas} part={part} partTexte={correction ? 'Modification' : rang > 0 ? `Étape ${rang} sur ${etapes.length}` : undefined} sens={retour ? 'retour' : 'suite'}
      retour={peutRevenir ? back : null} retourLabel={correction ? 'Annuler la modification' : rang === 1 && onCancel ? 'Annuler' : 'Retour'} retourOff={busy || checking || enLecture || !!chez || (step === 'invite' && envoi === 'partie')}
      pied={pied} piedAvant={submitError && <p role="alert" className="pc-alerte">{submitError}</p>} corps={container} recit={step === 'moments' || step === 'widget'} liste={['compagnon', 'qui', 'perso'].includes(step)}>

      {step === 'moments' && <MomentsRelies />}
      {step === 'widget' && <WidgetAccueil maman={cadragePortrait(SOUVENIRS[0].photo, SOUVENIRS[0].portrait)} aide={widgetsAide} fermerAide={() => setWidgetsAide(false)} />}

      {step === 'nid' && <>
        <Titre sous="Elle est encore éteinte. Chacune de tes réponses y allumera une lumière.">Voici ta maison</Titre>
        <div className="pc-scene" data-vue="">{fleches}</div>
        <NomDecor type={houseType} />
      </>}

      {step === 'prenom' && <Prenom nom={name} nommer={setName} continuer={suivant} rejoint={rejoint} />}

      {step === 'qui' && <Genre prenom={prenom} genre={pres.genre} choisir={(genre) => {
        select()
        if (pres.genre === genre) return
        setPres({ ...pres, genre })
        setLecture(null)
        setPersoPret(false)
      }} />}

      {step === 'anniv' && <Anniversaire date={ne} avecAnnee={AVEC_ANNEE} clavier={dateAuClavier}
        mots={jourOk ? motAnniversaire(ne.jour, ne.mois, MOIS[ne.mois - 1]) : 'Je n’oublie jamais un anniversaire. Promis !'}
        signe={signe?.nom}
        alerte={!dateOk && (dateAuClavier || jourOk) && ne.jour && ne.mois && (!AVEC_ANNEE || ne.annee >= 1000) ? 'Vérifie ta date de naissance.' : undefined}
        changer={(d) => {
          if (!jourOk && d.jour && d.mois && !dateAuClavier) success()
          setNe(d)
          const a = AVEC_ANNEE ? ageProfil(d.jour, d.mois, d.annee) : null
          if (a !== null) setPres((p) => ({ ...p, age: groupeAge(a) }))
        }} />}

      {step === 'figurine' && <>
        {persoPret && !enLecture
          ? <Titre key="la" sous={lecture?.etat === 'erreur' ? lecture.msg : proches.length ? <>{decrire(pres) && <>{decrire(pres)}<br /></>}Lequel te ressemble le plus&nbsp;?</> : 'Ajuste-le comme tu veux.'}>{prenom ? `Te voilà, ${prenom} !` : 'Te voilà !'}</Titre>
          : <Titre key="photo" sous="Choisis une photo où ton visage est bien visible. Elle reste sur ton téléphone.">Ton personnage</Titre>}
        <div className="pc-scene" data-vue="" aria-live="polite">
          {enLecture ? (
            <div className="sv-lit grid justify-items-center gap-5">
              <Regarde />
              {lecture?.photo && <span className="pc-photo"><img src={lecture.photo} alt="Ta photo" draggable={false} /></span>}
            </div>
          ) : !persoPret && <Bulle key={lecture?.msg ?? 'photo'} className="sv-bulle sv-bulle-droite" texte={lecture?.etat === 'erreur' ? lecture.msg ?? '' : 'Montre-moi une photo, et je crée ton personnage !'} />}
        </div>
        {persoPret && !enLecture && (
          <Ressemblance avatar={avatar} propositions={proches} photo={lecture?.photo} depuis={lecture?.depuis} onglet={ongletVu} ouvrir={setOnglet} choisir={choisirProche} regler={reglerPerso} lunettes={mettreLunettes} reprendre={() => champPhoto.current?.click()} />
        )}
        <input ref={champPhoto} type="file" accept="image/*" hidden onChange={(e) => (void lirePhoto(e.target.files?.[0]), (e.target.value = ''))} />
        {galerieOuverte && (
          <Sheet title="Choisis ton personnage" tall onClose={() => setGalerieOuverte(false)}>
            <div className="pc-galerie">
              {galerie.map(({ perso, index }) => (
                <button key={perso.id} type="button" aria-pressed={persoPret && persoOf(lookOf(avatar)).id === perso.id} onClick={() => {
                  select()
                  setAvatar(encodeLook({ ...lookOf(avatar), k: index + 1, a: perso.a, p: 0, q: 0, x: 0, ...(perso.l ? { j: 0 } : {}) }))
                  setLecture((l) => (l?.etat === 'ok' ? l : null))
                  setRetouche({})
                  setPersoPret(true)
                  setGalerieOuverte(false)
                  // il dit aussi qui on est : on ne le remplace pas par une autre proposition
                  const style: Presentation = { ...pres, genre: perso.g === 'bebe' ? 'neutre' : perso.g === 'femme' || perso.g === 'fille' ? 'femme' : 'homme' }
                  propose.current = JSON.stringify(style)
                  setPres(style)
                }}>
                  {persoPret && persoOf(lookOf(avatar)).id === perso.id && <Check aria-hidden="true" />}
                  <img src={persoImg(perso)} alt="" loading="lazy" />
                  {perso.label}
                </button>
              ))}
            </div>
          </Sheet>
        )}
      </>}

      {step === 'choix' && <>
        <Titre sous="Crée-⁠en une nouvelle, ou rejoins celle de tes proches.">Une autre maison ?</Titre>
        <div className="pc-scene"><IleNid type={houseType}><MochiALaCle /></IleNid></div>
        <div className="pc-choix" role="group" aria-label="Créer ou rejoindre">
          {([['creer', 'Créer une maison', 'Tu inviteras tes proches juste après.', Plus], ['rejoindre', 'Rejoindre une maison', 'Avec le code reçu d’un proche.', Mail]] as const).map(([cle, titre, sous, Icone]) => (
            <button key={cle} type="button" aria-pressed={path === cle} onClick={() => (select(), setPath(cle))}>
              <span className="flex min-w-0 items-center gap-3.5"><Icone size={23} strokeWidth={2.3} className="shrink-0" aria-hidden="true" /><span className="min-w-0">{titre}<small>{sous}</small></span></span>
              <span className="pc-coche" aria-hidden="true">{path === cle && <Check />}</span>
            </button>
          ))}
        </div>
      </>}

      {step === 'code' && <PageRecue pli={pli} direct={pliDirect} de={invitePar} apercu={apercu} role={apercu?.etat === 'dedans' ? circles.find((c) => c.family.id === apercu.id)?.me.role : undefined} chezLui={estChezLui ? dernier : null}
        habite={avecCompte && !relie && !estChezLui && pli === 'ouverte' && pliPret && preview && preview.etat !== 'dedans' ? habiteDeja.go : undefined} lueur={code.length / CODE_LEN} cherche={checking} secoue={refus} souci={codeError} expiree={souci === 'expire'} ouvrir={ouvrir}
        saisie={<>
          <SixCases code={code} refus={!!codeError} cherche={checking} bloque={checking} aide="code-aide" valider={() => void verify()} coller={collerInvitation}
            changer={(c) => {
              // chaque lettre posée donne sa note, de plus en plus haute
              if (c.length > code.length) { cran(); note(c.length + 1, 0, 0.09) }
              setCode(c)
              setApercu(null)
              setCodeError('')
              setSouci(null)
            }} />
          <p id="code-aide" role={codeError ? 'alert' : 'status'} className={codeError ? 'pc-alerte' : 'pc-note'}>{codeError || (checking ? T.join.loading : T.join.helper)}</p>
        </>} />}

      {step === 'perso' && <>
        <Titre sous={rejoint && preview ? `Pour « ${familyLabel(preview.nom)} ». Un responsable devra accepter ta demande.` : 'Pour cette maison. Tu pourras le changer quand tu veux.'}>Ton personnage</Titre>
        <div className="my-auto py-4"><ProfileStep name={name} setName={setName} avatar={avatar} setAvatar={setAvatar} color={color} setColor={setColor} sansNom pres={pres} /></div>
        <input id="ob-prenom" className="pc-champ" aria-label="Ton prénom ou ton surnom" placeholder="Ton prénom ou ton surnom" autoComplete="given-name" enterKeyHint="done" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
      </>}

      {surPalier && <>
        <Titre sous="Quelqu’un gratte derrière la porte.">Chut… tu entends ?</Titre>
        <div className="pc-scene" data-vue=""><span className="sv-grat" aria-hidden="true"><b>grat</b><b>grat</b></span></div>
      </>}

      {step === 'compagnon' && !surPalier && <>
        <Titre sous="Il vivra avec vous. Caressez-⁠le, nourrissez-⁠le, à tour de rôle !">Votre compagnon</Titre>
        <SalonCompagnon espece={compagnon} nom={nomCompagnon} />
        {/* tous les compagnons, en une rangée qui défile : on voit qu'il y en a d'autres (Elisa, 12 déc.) */}
        <RangeeCompagnons>
          {SPECIES.map((x) => (
            <button key={x.key} type="button" aria-pressed={compagnon === x.key} onClick={(e) => { select(); jouer(sonCompagnon(x.key)); setCompagnon(x.key); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }}>
              <PetFigure pet={{ species: x.key, outfit: null }} className="w-full" />
              <span className="pc-rangee-nom">{nomsCompagnons[x.key]?.trim() || tr(x.prenom)}</span>
            </button>
          ))}
        </RangeeCompagnons>
        <div className="pc-nom">
          <span>{caractere.traits.join('\u00a0· ')}</span>
          <div>
            <input id="ob-compagnon" className="pc-champ" aria-label="Son prénom (facultatif)" enterKeyHint="done" maxLength={20} autoComplete="off" placeholder={tr(animal.prenom)} value={nomsCompagnons[compagnon] ?? tr(animal.prenom)}
              // le prénom proposé se remplace d'un coup ; celui qu'on a écrit se reprend là où on touche
              onFocus={(e) => { if (nomsCompagnons[compagnon] === undefined) { const c = e.currentTarget; requestAnimationFrame(() => c.select()) } }}
              onChange={(e) => setNomsCompagnons((n) => ({ ...n, [compagnon]: e.target.value }))}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur() }} />
            <Pencil aria-hidden="true" />
          </div>
        </div>
      </>}

      {step === 'maison' && <>
        <Titre sous="Tu pourras changer ce nom plus tard.">Comment s’appelle ta maison ?</Titre>
        {/* la maison telle qu'elle sera : le décor choisi (on peut encore en changer), le compagnon qui arrive, et son nom
            au-dessus de la porte, à mesure qu'on l'écrit */}
        <div className="pc-scene" data-vue="">{fleches}</div>
        <form className="mt-3" noValidate onSubmit={(e) => (e.preventDefault(), champMaison.current?.blur(), validerMaison())}>
          <input id="nom-maison" ref={champMaison} className="pc-champ" aria-label={T.create.field_label} placeholder={T.create.placeholder} autoComplete="off" enterKeyHint="done"
            aria-invalid={!!nameError || nameTooLong} aria-describedby={nameError || nameTooLong ? 'nom-aide' : undefined}
            onFocus={() => setPlaqueActive(true)} onBlur={() => setPlaqueActive(false)} value={family}
            onChange={(e) => {
              setFamily(e.target.value)
              setNameError('')
            }} />
          {(nameError || nameTooLong) && <p id="nom-aide" role="alert" className="pc-alerte">{nameError || T.create.name_too_long}</p>}
          <div className="pc-idees" role="group" aria-label="Des idées de nom">
            {IDEES_NOMS(prenom).map((idee) => (
              <button key={idee} type="button" aria-pressed={family === idee} onClick={(e) => (select(), family !== idee && petille(e.currentTarget), setFamily(idee), setNameError(''))}>{idee}</button>
            ))}
          </div>
        </form>
      </>}

      {step === 'connexion' && (rejoint
        ? <>
          <Titre sous="Un responsable de la maison devra accepter ta demande.">{preview ? <>Toque à la porte<br /><em>{familyLabel(preview.nom)}</em></> : 'Toque à la porte'}</Titre>
          <div className="pc-scene" data-vue="" />
        </>
        : <>
          <Titre sous="Tourne la clé : ta maison s’allume, et elle est à toi.">{accorder(pres.genre, 'Prête', 'Prêt', 'On y va')}, <em>{prenom}</em>&nbsp;?</Titre>
          <div className="pc-scene" data-vue="" />
        </>)}
      {bilan && step === 'connexion' && (
        <Sheet title="Tes réponses" onClose={() => setBilan(false)}>
          <div className="pc-carte pc-bilan">
            {reponsesDonnees.map(({ etape, titre, valeur }) => (
              <button key={etape} type="button" onClick={() => { setBilan(false); corriger(etape) }} aria-label={`Modifier · ${titre}${typeof valeur === 'string' ? ' · ' + valeur : ''}`}>
                <span>{titre}</span>
                <b>{valeur}</b>
                <Pencil strokeWidth={2.2} aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="pc-note">{api.mode === 'local' ? 'En mode démo, tes données restent sur cet appareil.'
            : relie ? `${rejoint ? 'Ton compte est relié' : 'Ta maison sera reliée'} à ${NOMS[relie]}.`
            : Capacitor.isNativePlatform() ? 'Ton compte restera sur cet iPhone.' : 'Ton compte restera dans ce navigateur.'}</p>
        </Sheet>
      )}

      {surCompte && <PageCompte etat={cle} but={step === 'revenir' ? 'revenir' : but} dernier={dernier} souci={!!submitError} off={busy} rentrer={(id) => void rentrer(id)} />}

      {page === 'construction' && <>
        {created && step === 'revele' ? <BienvenueChez nom={family.trim()} compagnon={nomCompagnon} deja={retour} /> : <Titre key="prepare" sous="Une fenêtre après l’autre.">Ta maison<br/>s’allume…</Titre>}
        <div className="pc-scene" data-vue="" />
      </>}


      {step === 'invite' && created && <PageEnvoi etat={envoi} code={created.code} maison={houseType} compagnon={{ espece: compagnon, nom: nomCompagnon }} />}
    </Parcours>
  )
}
