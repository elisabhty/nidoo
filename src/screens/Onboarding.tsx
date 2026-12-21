import { Capacitor } from '@capacitor/core'
import { Camera, Check, Copy, Heart, Info, Keyboard, KeyRound, LockKeyhole, Mail, MapPin, Pencil, Plus, Rows3, Share, Sparkles, UsersRound } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Character } from '../components/Character'
import { CompagnonAnime } from '../components/clipCompagnon'
import { LettresCode, useCopie } from '../components/copie'
import { CompagnonIci, Habitant, IleNid, MochiALaCle, NomDecor, Plaque } from '../components/ileNid'
import { Mochi, Parcours, Titre, type Pied } from '../components/parcours'
import { PetFigure } from '../components/pet'
import { ProfileStep } from '../components/pickers'
import { Avatar, Sheet } from '../components/ui'
import { ageProfil, groupeAge } from '../lib/ageProfil'
import { CODE_LEN, normaliserCode } from '../lib/codeInvitation'
import { CARACTERES, SPECIES } from '../lib/data'
import { coeurs, confettis, petille } from '../lib/fete'
import { select as cran, success, tap, warn } from '../lib/haptic'
import { avance, preparerInstallation } from '../lib/installation'
import { encodeLook, lookOf, randomLook } from '../lib/look'
import { naissanceProfil, retenirNaissance, retenirProfil } from '../lib/naissance'
import { attendreAuNid } from '../lib/nid'
import { PEAUX } from '../lib/peaux'
import { persoImg } from '../lib/personnalise'
import { PERSOS, persoOf } from '../lib/persos'
import { photoEnJpeg, presentationDePhoto, raisonPhoto } from '../lib/photoPersonnage'
import { figurinePour, noterFigurine, type Presentation } from '../lib/presentation'
import { shareInvite } from '../lib/share'
import { jouer, precharger, sonCompagnon } from '../lib/sons'
import { useStore } from '../lib/store'
import { ONBOARDING as T } from '../lib/textes'
import type { HouseType } from '../lib/types'
import { useChampAccueil } from '../lib/useChampAccueil'
import { errorText, familyLabel } from '../lib/util'
import { BienvenueChez, DUREE_PREPARATION, Humeur, IntroVideo, Preparation } from './Bienvenue'
import { Anniversaire, Genre, MOIS, Prenom, type Naissance } from './etapesProfil'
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
  | 'choix' | 'code' | 'perso' | 'construction' | 'revele' | 'humeur' | 'invite'

const NAME_MAX = 32
/** Les pages qui montrent avant de demander : pas encore de barre, le nom de Nidoo à sa place. */
const DECOUVERTE: Step[] = ['bonjour', 'moments', 'widget', 'nid']

/** Des idées de nom pour la maison (un toucher remplit le champ). */
const IDEES_NOMS = (prenom: string) => ['Notre petit cocon', 'Le nid douillet', prenom.trim() ? `La tribu de ${prenom.trim()}`.slice(0, NAME_MAX) : 'Notre refuge']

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
    return () => (window.clearTimeout(aller), window.clearTimeout(retour))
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
  { tete: 'h02', texte: `Chut, ${nom} fait la sieste 😴` },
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
        ) : (
          <p key={mot} className="ob-salon-bulle" aria-hidden="true">
            <Tete id={m.tete} size={24} />
            <span>{m.texte}</span>
          </p>
        )}
        <button type="button" data-calme aria-label={`Caresser ${nom}`} className="ob-salon-compagnon" onClick={(e) => faire('caresse', e.currentTarget)}>
          <span className="block">
            <span key={geste?.k === 'nourrir' ? `miam${geste.n}` : 'calme'} className={`block ${geste?.k === 'nourrir' ? 'ob-salon-miam' : ''}`}>
              <CompagnonAnime espece={espece} joue={joue} />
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

export default function Onboarding({ onCancel }: { onCancel?: () => void }) {
  const { api, open, toast, reload } = useStore()
  const [urlCode] = useState(() => onCancel ? '' : normaliserCode(new URLSearchParams(location.search).get('code') ?? ''))
  // qui a envoyé le lien (« ?de=Marie », maquette de l'invitation, 9 déc.) : juste un prénom, pour l'accueil
  const [invitePar] = useState(() => (onCancel ? '' : (new URLSearchParams(location.search).get('de') ?? '').replace(/[<>]/g, '').trim().slice(0, 24)))
  const [step, setStep] = useState<Step>(onCancel ? 'choix' : urlCode ? 'code' : 'bonjour')
  const [retour, setRetour] = useState(false)
  const [path, setPath] = useState<'creer' | 'rejoindre' | null>(urlCode ? 'rejoindre' : null)
  const rejoint = path === 'rejoindre'
  const [family, setFamily] = useState<string>('')
  const champMaison = useRef<HTMLInputElement>(null)
  const [plaqueActive, setPlaqueActive] = useState(false)
  const [compagnon, setCompagnon] = useState('chat')
  const [nomsCompagnons, setNomsCompagnons] = useState<Record<string,string>>({})
  const animal = SPECIES.find(s => s.key === compagnon)!
  const caractere = CARACTERES[compagnon]
  const nomCompagnon = nomsCompagnons[compagnon]?.trim() || animal.prenom
  const [houseType, setHouseType] = useState<HouseType>('maison')
  const [code, setCode] = useState(urlCode)
  const [preview, setPreview] = useState<{ name: string; house_type: HouseType; member_count: number } | null>(null)
  const [checking, setChecking] = useState(false)
  const [codeError, setCodeError] = useState('')
  const [nameError, setNameError] = useState('')
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState(() => encodeLook(randomLook()))
  const [color, setColor] = useState('lavande')
  // l'anniversaire (jour et mois), demandé à l'arrivée (Elisa, 29 nov. : « obligatoire dans l'onboarding ») : il part
  // tout seul dans l'agenda de la maison, avec ceux de toute la famille
  const [ne, setNe] = useState<Naissance>({ jour: 0, mois: 0, annee: 0 })
  const [dateAuClavier, setDateAuClavier] = useState(false)
  const age = AVEC_ANNEE ? ageProfil(ne.jour, ne.mois, ne.annee) : null
  const jourOk = ne.jour > 0 && ne.mois > 0 && ne.mois <= 12 && ne.jour <= new Date(2024, ne.mois, 0).getDate()
  const dateOk = AVEC_ANNEE ? age !== null : jourOk
  const mmjj = dateOk ? `${String(ne.mois).padStart(2, '0')}-${String(ne.jour).padStart(2, '0')}` : null
  const signe = jourOk ? signeAstrologique(ne.jour, ne.mois) : null
  // se présenter, pour qu'on propose la figurine qui ressemble
  const [pres, setPres] = useState<Presentation>({})
  // ton personnage à partir d'une photo : la photo (réduite) le temps de la lecture, puis ce que Panda en dit
  const [lecture, setLecture] = useState<{ etat: 'lit' | 'ok' | 'erreur'; photo?: string; msg?: string } | null>(null)
  const [galerieOuverte, setGalerieOuverte] = useState(false)
  // le personnage ne se montre qu'une fois créé d'après une photo, ou choisi (Elisa, 12 déc. : « il faut pas que le
  // personnage apparaisse avant, alors qu'il ne ressemble pas du tout »)
  const [persoPret, setPersoPret] = useState(false)
  const champPhoto = useRef<HTMLInputElement>(null)
  const lirePhoto = async (f: File | undefined) => {
    if (!f || lecture?.etat === 'lit') return
    let photo = ''
    try {
      setLecture({ etat: 'lit' })
      photo = await photoEnJpeg(f)
      setLecture({ etat: 'lit', photo })
      const l = await api.lirePhoto(photo)
      // la figurine qui ressemble à la photo prend la place, au milieu
      const nouvelle = presentationDePhoto(l, pres)
      setPres(nouvelle)
      propose.current = JSON.stringify(nouvelle)
      const fig = proposition(nouvelle)
      if (fig) setAvatar((v) => encodeLook({ ...lookOf(v), k: fig.k, a: fig.a, q: fig.q, x: fig.x, p: 0 }))
      setLecture({ etat: 'ok' })
      setPersoPret(true)
      success()
      confettis()
    } catch (e) {
      warn()
      setLecture({ etat: 'erreur', msg: raisonPhoto(photo ? e : new Error('photo')) })
    }
  }
  const propose = useRef('')
  const graine = useRef(Math.floor(Math.random() * 2147483646) + 1)
  const hasard = () => {
    let g = graine.current
    return () => ((g = (g * 48271) % 2147483647), g / 2147483647)
  }
  const proposition = (p: Presentation) => figurinePour(p, PERSOS, PEAUX, hasard())
  const { copie, vague, copier } = useCopie(2200)
  const [partage, setPartage] = useState<'repos' | 'attente' | 'copie'>('repos')
  const partageEnCours = useRef(false)
  useEffect(() => {
    if (partage !== 'copie') return
    const t = window.setTimeout(() => setPartage('repos'), 2200)
    return () => window.clearTimeout(t)
  }, [partage])
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [created, setCreated] = useState<{ id: string; code: string; membre: string } | null>(null)
  const [correction, setCorrection] = useState<{ annuler: () => void } | null>(null)
  // Les invitations par lien et l'ajout d'une maison arrivent directement au bon endroit.
  /** Revenu au film depuis la découverte : il repart tout de suite, sans les 2 s d'attente du premier passage. */
  const [filmRevu, setFilmRevu] = useState(false)
  useEffect(() => precharger('choix', 'maison-prete', 'bienvenue'), [])
  const [widgetsAide, setWidgetsAide] = useState(false)
  const container = useChampAccueil<HTMLDivElement>(step !== 'bonjour')
  useEffect(() => { if (container.current) container.current.scrollTop = 0 }, [step]) // eslint-disable-line react-hooks/exhaustive-deps

  // Les images du parcours, chargées d'avance : chaque page arrive entière (pas de Mochi ni de maison qui apparaît après).
  useEffect(() => {
    for (const x of ['porte-panda', 'mochi-gateau', 'mochi-photo', 'accueil/invitation', 'accueil/ile', 'accueil/coeur-or-1', 'accueil/coeur-or-2', 'persos/f03', 'persos/h02', 'deco-arbre', 'deco-fleurs', 'deco-montgolfiere', 'maison-maison', 'maison-appartement', 'maison-chalet']) new Image().src = `./art/${x}.webp`
    if (onCancel || urlCode) return
    new Image().src = './art/accueil/panda-cle.webp'
    // Les souvenirs et les widgets ne servent que sur le chemin de la création.
    for (const m of SOUVENIRS) new Image().src = m.photo
    for (const portrait of Object.values(PORTRAITS)) new Image().src = portrait
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // …et les figurines qui ressemblent le plus à ce qu'on vient de dire
  useEffect(() => {
    if (!pres.genre && !pres.age) return
    const t = window.setTimeout(() => {
      PERSOS.map((f) => ({ f, n: noterFigurine(pres, f, PEAUX) }))
        .filter((x) => x.n)
        .sort((a, b) => b.n!.score - a.n!.score)
        .slice(0, 3)
        .forEach(({ f, n }) => (new Image().src = persoImg(f, n!.q)))
    }, 250)
    return () => window.clearTimeout(t)
  }, [pres])
  useEffect(() => {
    if (step === 'perso' && propose.current) {
      const t = window.setTimeout(() => (success(), confettis()), 380)
      return () => window.clearTimeout(t)
    }
    // la maison est prête : une voix douce accueille, une seule fois (« il ne manque plus que ta famille »)
    if (step === 'revele') {
      success()
      jouer('maison-prete', 0.75)
      const t = window.setTimeout(() => jouer('bienvenue', 1), 1500)
      return () => window.clearTimeout(t)
    }
  }, [step])

  const flow = useMemo<Step[]>(() => {
    if (onCancel) return rejoint ? ['choix', 'code', 'perso'] : ['choix', 'perso', 'compagnon', 'maison']
    const profil: Step[] = ['prenom', 'qui', 'anniv', 'figurine']
    if (rejoint) return ['bonjour', 'code', ...profil, 'connexion']
    // Elisa, 14 déc. : « Quel sera ton nid ? » vient après « Tes proches, directement sur ton écran d’accueil » ;
    // « Commencer », sur le film, mène tout de suite à la découverte
    return ['bonjour', 'moments', 'widget', 'nid', ...profil, 'compagnon', 'maison', 'connexion']
  }, [onCancel, rejoint])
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
  const back = () => {
    if (correction) {
      tap()
      correction.annuler()
      setCorrection(null)
      aller('connexion')
      return
    }
    const i = flow.indexOf(step)
    if (i > 0) { tap(); aller(flow[i - 1], true) }
    else onCancel?.()
  }

  const verify = async (auto = false) => {
    if (checking || (auto && code !== urlCode)) return
    setCodeError('')
    if (!code) return setCodeError(T.join.empty_code)
    if (code.length !== CODE_LEN) return setCodeError(T.join.incomplete_code)
    setChecking(true)
    try {
      const p = await api.previewFamily(code)
      if (!p) setCodeError(T.join.invalid_code)
      else {
        setPreview(p)
        // l'étape d'après : le personnage, ou Panda quand le code vient en premier
        aller(flow[flow.indexOf('code') + 1] ?? 'perso')
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String((e as { message?: unknown })?.message ?? e)
      // un code expiré ou trop d'essais : on garde le message précis ; le reste, c'est la connexion
      // vérifié tout seul (le lien) : un souci de connexion ne s'affiche pas, le bouton reste là pour réessayer
      if (!auto || /CODE_EXPIRE|CODE_INCONNU/.test(msg))
        setCodeError(/CODE_EXPIRE|TROP_D_ESSAIS|NON_CONNECTE/.test(msg) ? errorText(e) : /CODE_INCONNU/.test(msg) ? T.join.invalid_code : T.join.network_error)
    }
    setChecking(false)
  }
  // arrivé par le lien d'invitation : rien à recopier, le code se vérifie tout seul (maquette du lien magique, 9 déc.)
  useEffect(() => {
    if (step !== 'code' || !rejoint || urlCode.length !== CODE_LEN) return
    const t = window.setTimeout(() => {
      const input = document.getElementById('code-invitation')
      if (input instanceof HTMLInputElement && input.value === urlCode && !input.readOnly) void verify(true)
    }, 450)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const nameTooLong = family.trim().length > NAME_MAX

  // on garde les réponses pour plus tard (elles ne quittent pas l'appareil)
  const garderReponses = () => {
    if (mmjj) {
      retenirNaissance(mmjj)
      retenirProfil(mmjj)
    }
    try {
      localStorage.setItem('nidoo.bienvenue', JSON.stringify(pres))
    } catch {
      /* rien */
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
      garderReponses()
      // les questions qui remplissent la maison l'attendent à l'entrée (Elisa, 17 déc.) ; pas pour une deuxième maison
      if (!onCancel) (preparerInstallation(id, 'cree'), attendreAuNid(id))
      const cs = await api.circles().catch(() => api.circles().catch(() => []))
      const cercle = cs.find(c => c.family.id === id)
      const reveler = !onCancel
      if (!reveler) { success(); jouer('maison-prete', 0.75) }
      setCreated({ id, code: cercle?.family.invite_code ?? '', membre: cercle?.me.id ?? '' })
      setRetour(false)
      // la maison est créée en un instant : l'écran de préparation reste le temps de ses trois étapes (Elisa, 14 déc.)
      if (reveler) await new Promise((r) => window.setTimeout(r, Math.max(0, DUREE_PREPARATION - (Date.now() - debut))))
      setStep(reveler ? 'revele' : 'invite')
    } catch (e) {
      // une raison connue (la formule gratuite n'a qu'une maison) se dit telle quelle : « Réessaie » n'y changerait rien
      setSubmitError(/LIMITE_MAISONS/.test(String((e as { message?: unknown })?.message ?? e)) ? errorText(e) : T.create.create_error)
      if (!onCancel) setStep('connexion')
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
      if (!onCancel) preparerInstallation(id, 'rejoint')
      // une fois acceptée, la porte s'ouvrira sur « Bienvenue chez toi » (même pour une deuxième maison)
      attendreAuNid(id)
      const url = new URL(location.href)
      url.searchParams.delete('code')
      url.searchParams.delete('de')
      history.replaceState(history.state, '', url)
      success()
      if ((await api.circles()).some((c) => c.family.id === id)) {
        await open(id)
        onCancel?.()
      } else {
        await reload()
        if (onCancel) {
          toast(preview ? `Demande envoyée à « ${familyLabel(preview.name)} »` : 'Demande envoyée')
          onCancel()
        }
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
    if (family.trim().length < 2) return setNameError('Choisis un nom d’au moins deux caractères.')
    if (nameTooLong) return setNameError(T.create.name_too_long)
    if (onCancel) void create()
    else suivant()
  }
  const entrer = () => {
    if (path === 'rejoindre') void join()
    else void create()
  }

  // l'humeur du jour, juste après l'arrivée : la famille ne la voit que si on la partage
  const [humeur, setHumeur] = useState('')
  const partagerHumeur = async () => {
    if (busy || !humeur || !created?.membre) return
    setBusy(true)
    setSubmitError('')
    try {
      await api.setMood(created.membre, humeur, null)
      success()
      setStep('invite')
    } catch {
      setSubmitError('Enregistrement impossible. Vérifie ta connexion et réessaie.')
    }
    setBusy(false)
  }
  const prenom = name.trim()

  // où on en est, pour la barre de lumière et le ciel : la création, puis l'humeur et l'invitation, puis les questions
  // de la maison (screens/Installation.tsx), qui repartent du même point
  const role = rejoint ? 'rejoint' : 'cree'
  const apres: Partial<Record<Step, number>> = { construction: etapes.length, revele: etapes.length, humeur: etapes.length + 0.5, invite: etapes.length + 1 }
  const fait = correction ? etapes.length : apres[step] ?? rang
  const part = DECOUVERTE.includes(step) ? null : onCancel ? (step === 'invite' ? 1 : rang / etapes.length) : avance(role, fait)
  const pas = flow.includes(step) ? flow.indexOf(step) : flow.length + (step === 'invite' ? 2 : step === 'humeur' ? 1 : 0)

  const codeInvitation = { label: 'J’ai un code d’invitation', icone: <KeyRound aria-hidden="true" />, go: () => { tap(); setPath('rejoindre'); aller('code') } }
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
      if (!bouton?.isConnected) return
      if (r === 'copie') {
        success()
        petille(bouton)
        setPartage('copie')
      } else setPartage('repos')
    } catch {
      if (bouton?.isConnected) setPartage('repos')
    } finally {
      partageEnCours.current = false
    }
  }
  const avecTap = (f: () => void) => () => (tap(), f())

  // le bouton du bas : un seul par page, toujours au même endroit, et au besoin un lien dessous
  const pied = ((): Pied | null => {
    const suite = correction ? 'Valider' : 'Continuer'
    switch (step) {
      case 'moments':
        return { label: 'Continuer', go: avecTap(suivant) }
      case 'widget':
        return { label: 'Continuer', go: avecTap(suivant), second: AVEC_WIDGETS ? { label: 'Comment les ajouter', icone: <Info aria-hidden="true" />, go: avecTap(() => setWidgetsAide(true)) } : null }
      case 'nid':
        return { label: 'Créer ma maison', go: avecTap(() => { setPath('creer'); aller('prenom') }), second: codeInvitation }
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
        const choisir = { label: persoPret ? 'En choisir un autre' : 'Je préfère choisir moi-même', icone: <Sparkles aria-hidden="true" />, off: lit, go: () => (select(), setGalerieOuverte(true)) }
        // pas encore de personnage : le bouton du bas ouvre les photos
        return persoPret
          ? { label: suite, ok: !lit, go: avecTap(suivant), second: choisir }
          : { label: lit ? 'Mochi crée ton personnage…' : 'Choisir une photo', ok: !lit, icone: lit ? null : <Camera aria-hidden="true" />, go: avecTap(() => champPhoto.current?.click()), second: choisir }
      }
      case 'choix':
        return { label: 'Continuer', ok: !!path, go: avecTap(suivant) }
      case 'code':
        return { label: checking ? T.join.loading : T.join.submit, ok: !checking, attente: checking, go: avecTap(() => void verify()) }
      case 'perso':
        return {
          label: busy ? 'Envoi de la demande…' : rejoint ? 'Envoyer ma demande' : 'Continuer', ok: !!prenom && !busy,
          go: avecTap(() => (rejoint ? void join() : suivant())),
        }
      case 'compagnon':
        return { label: correction ? 'Valider' : `Accueillir ${nomCompagnon}`, go: avecTap(suivant) }
      case 'maison':
        return { label: busy ? T.create.loading : onCancel ? T.create.submit : suite, ok: !busy && family.trim().length >= 2 && !nameTooLong, go: avecTap(validerMaison) }
      case 'connexion':
        return { label: busy ? (rejoint ? 'Envoi de la demande…' : T.create.loading) : rejoint ? 'Envoyer ma demande' : T.create.submit, ok: !busy, go: avecTap(entrer) }
      case 'revele':
        return { label: 'Continuer', go: avecTap(() => setStep(created?.membre ? 'humeur' : 'invite')) }
      case 'humeur':
        return {
          label: busy ? 'Enregistrement…' : 'Partager mon humeur', ok: !!humeur && !busy, icone: <UsersRound aria-hidden="true" />, go: avecTap(() => void partagerHumeur()),
          second: { label: 'Ne pas partager', off: busy, go: avecTap(() => setStep('invite')) },
        }
      case 'invite': {
        const entrerIci = { label: busy ? 'Ouverture…' : onCancel ? T.invite.enter : 'Continuer', ok: !busy && partage !== 'attente', go: () => void ouvrirMaison() }
        if (!created?.code) return entrerIci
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
    return <IntroVideo commencer={() => { setFilmRevu(true); setPath('creer'); aller('moments') }} rejoindre={() => { setPath('rejoindre'); aller('code') }} attendre={filmRevu ? 0 : 450} />
  }

  const maPlace = preview && rejoint ? preview.house_type : houseType
  const enLecture = lecture?.etat === 'lit'
  // la maison se prépare, puis ses habitants arrivent : la même page, la même île
  const page = step === 'revele' ? 'construction' : step
  const peutRevenir = flow.includes(step) && !(step === 'choix' && !onCancel)
  return (
    <Parcours etape={page} pas={pas} part={part} partTexte={correction ? 'Modification' : rang > 0 ? `Étape ${rang} sur ${etapes.length}` : undefined} sens={retour ? 'retour' : 'suite'}
      retour={peutRevenir ? back : null} retourLabel={correction ? 'Annuler la modification' : rang === 1 && onCancel ? 'Annuler' : 'Retour'} retourOff={busy || checking || enLecture}
      pied={pied} piedAvant={submitError && <p role="alert" className="pc-alerte">{submitError}</p>} corps={container} recit={step === 'moments' || step === 'widget'} liste={['connexion', 'compagnon', 'qui', 'humeur', 'perso'].includes(step)}>

      {step === 'moments' && <MomentsRelies />}
      {step === 'widget' && <WidgetAccueil maman={cadragePortrait(SOUVENIRS[0].photo, SOUVENIRS[0].portrait)} aide={widgetsAide} fermerAide={() => setWidgetsAide(false)} />}

      {step === 'nid' && <>
        <Titre sous="Dans quel décor aimerais-tu retrouver tes proches ?">Choisis ta maison</Titre>
        <div className="pc-scene pc-scene-nom">
          <IleNid type={houseType} choisir={setHouseType}><MochiALaCle /></IleNid>
          <NomDecor type={houseType} />
        </div>
      </>}

      {step === 'prenom' && <Prenom nom={name} nommer={setName} continuer={suivant}
        invitation={rejoint && preview ? `${(code === urlCode && invitePar) || 'Ta famille'} t’attend dans « ${familyLabel(preview.name)} ».` : undefined} />}

      {step === 'qui' && <Genre prenom={prenom} genre={pres.genre} choisir={(genre) => {
        select()
        if (pres.genre === genre) return
        setPres({ ...pres, genre })
        setLecture(null)
        setPersoPret(false)
      }} />}

      {step === 'anniv' && <Anniversaire date={ne} avecAnnee={AVEC_ANNEE} clavier={dateAuClavier}
        mots={jourOk ? `Le ${ne.jour === 1 ? '1er' : ne.jour} ${MOIS[ne.mois - 1]} ? Je prépare le gâteau !` : 'Je n’oublie jamais un anniversaire. Promis !'}
        sous={signe ? `${signe.symbole}\uFE0E ${signe.nom}${age !== null ? ` · ${age} an${age > 1 ? 's' : ''}` : ''}` : undefined}
        alerte={!dateOk && (dateAuClavier || jourOk) && ne.jour && ne.mois && (!AVEC_ANNEE || ne.annee >= 1000) ? 'Vérifie ta date de naissance.' : undefined}
        changer={(d) => {
          if (!jourOk && d.jour && d.mois && !dateAuClavier) success()
          setNe(d)
          const a = AVEC_ANNEE ? ageProfil(d.jour, d.mois, d.annee) : null
          if (a !== null) setPres((p) => ({ ...p, age: groupeAge(a) }))
        }} />}

      {step === 'figurine' && <>
        {persoPret && !enLecture
          ? <Titre key="la" sous="Tu pourras le changer quand tu veux.">{prenom ? `Te voilà, ${prenom} !` : 'Te voilà !'}</Titre>
          : <Titre key="photo" sous="Choisis une photo où ton visage est bien visible. Nidoo ne la conserve pas.">Ton personnage</Titre>}
        <div className="pc-scene" aria-live="polite">
          {enLecture ? (
            <div className="grid justify-items-center gap-5">
              <p className="pc-bulle mb-0!">Je regarde ta photo…</p>
              {lecture?.photo && <span className="pc-photo"><img src={lecture.photo} alt="Ta photo" draggable={false} /></span>}
            </div>
          ) : persoPret ? (
            <div className="pc-figurine">
              <i className="pc-halo" />
              <i className="pc-ombre" />
              <span key={avatar} className="pc-perso"><Character look={lookOf(avatar)} className="h-full" /></span>
            </div>
          ) : <Mochi image="mochi-photo" taille={262} dit={lecture?.etat === 'erreur' ? lecture.msg ?? '' : 'Montre-moi une photo, et je crée ton personnage !'} />}
        </div>
        <input ref={champPhoto} type="file" accept="image/*" hidden onChange={(e) => (void lirePhoto(e.target.files?.[0]), (e.target.value = ''))} />
        {galerieOuverte && (
          <Sheet title="Choisis ton personnage" tall onClose={() => setGalerieOuverte(false)}>
            <div className="pc-galerie">
              {PERSOS.map((perso, index) => (
                <button key={perso.id} type="button" aria-pressed={persoPret && persoOf(lookOf(avatar)).id === perso.id} onClick={() => {
                  select()
                  setAvatar(encodeLook({ ...lookOf(avatar), k: index + 1, a: perso.a, p: 0, q: 0, x: 0 }))
                  setLecture(null)
                  setPersoPret(true)
                  setGalerieOuverte(false)
                  // il dit aussi qui on est : on ne le remplace pas par une autre proposition
                  const style: Presentation = { ...pres, genre: perso.g === 'bebe' ? 'neutre' : perso.g === 'femme' || perso.g === 'fille' ? 'femme' : 'homme' }
                  propose.current = JSON.stringify(style)
                  setPres(style)
                }}>
                  {persoPret && persoOf(lookOf(avatar)).id === perso.id && <Check aria-hidden="true" />}
                  <img src={persoImg(perso, 0)} alt="" loading="lazy" />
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

      {step === 'code' && <>
        <Titre sous={T.join.description}>{invitePar && code === urlCode ? `${invitePar} t’invite !` : T.join.title}</Titre>
        {/* l'invitation en feutrine : l'enveloppe et sa clé dorée flottent doucement dans le ciel */}
        <div className="pc-scene"><div className="pc-envoi"><i className="pc-halo" /><img className="relative" src="./art/accueil/invitation.webp" alt="" draggable={false} /></div></div>
        <form noValidate onSubmit={(e) => (e.preventDefault(), void verify())}>
          <input
            id="code-invitation"
            className="pc-champ pc-code"
            aria-label={T.join.field_label}
            placeholder={T.join.placeholder}
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="one-time-code"
            autoCorrect="off"
            spellCheck={false}
            readOnly={checking}
            enterKeyHint="go"
            aria-invalid={!!codeError}
            aria-describedby="code-aide"
            value={code}
            onPaste={(e) => {
              if (checking) return
              const texte = e.clipboardData.getData('text')
              if (texte.length < CODE_LEN) return
              e.preventDefault()
              const valeur = normaliserCode(texte)
              setCode(valeur)
              setPreview(null)
              setCodeError(valeur.length === CODE_LEN ? '' : 'Vérifie le lien ou le code copié.')
            }}
            onChange={(e) => {
              setCode(normaliserCode(e.target.value))
              setPreview(null)
              setCodeError('')
            }}
          />
          <p id="code-aide" role={codeError ? 'alert' : 'status'} className={codeError ? 'pc-alerte' : 'pc-note'}>{codeError || (checking ? T.join.loading : T.join.helper)}</p>
        </form>
      </>}

      {step === 'perso' && <>
        <Titre sous={rejoint && preview ? `Pour « ${familyLabel(preview.name)} ». Un responsable acceptera ta demande.` : 'Pour cette maison. Tu pourras le changer quand tu veux.'}>Ton personnage</Titre>
        <div className="my-auto py-4"><ProfileStep name={name} setName={setName} avatar={avatar} setAvatar={setAvatar} color={color} setColor={setColor} sansNom pres={pres} /></div>
        <input id="ob-prenom" className="pc-champ" aria-label="Ton prénom ou ton surnom" placeholder="Ton prénom ou ton surnom" autoComplete="given-name" enterKeyHint="done" maxLength={32} value={name} onChange={(e) => setName(e.target.value)} />
      </>}

      {step === 'compagnon' && <>
        <Titre sous="Il vivra avec vous. Caressez-⁠le, nourrissez-⁠le, à tour de rôle !">Votre compagnon</Titre>
        <SalonCompagnon espece={compagnon} nom={nomCompagnon} />
        {/* tous les compagnons, en une rangée qui défile : on voit qu'il y en a d'autres (Elisa, 12 déc.) */}
        <RangeeCompagnons>
          {SPECIES.map((x) => (
            <button key={x.key} type="button" aria-pressed={compagnon === x.key} onClick={() => { select(); jouer(sonCompagnon(x.key)); setCompagnon(x.key) }}>
              <PetFigure pet={{ species: x.key, outfit: null }} className="w-full" />
              {nomsCompagnons[x.key]?.trim() || x.prenom}
            </button>
          ))}
        </RangeeCompagnons>
        <div className="pc-nom">
          <span>{caractere.traits.join(' · ')}</span>
          <div>
            <input id="ob-compagnon" className="pc-champ" aria-label="Son prénom (facultatif)" enterKeyHint="done" maxLength={20} autoComplete="off" placeholder={animal.prenom} value={nomsCompagnons[compagnon] ?? animal.prenom} onChange={(e) => setNomsCompagnons((n) => ({ ...n, [compagnon]: e.target.value }))}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur() }} />
            <Pencil aria-hidden="true" />
          </div>
        </div>
      </>}

      {step === 'maison' && <>
        <Titre sous="Tu pourras changer ce nom plus tard.">Comment s’appelle ta maison ?</Titre>
        {/* la maison telle qu'elle sera : le décor choisi (on peut encore en changer), le compagnon qui arrive, et son nom
            sur la plaque, à mesure qu'on l'écrit */}
        <div className="pc-scene"><IleNid type={houseType} choisir={setHouseType}>
          <CompagnonIci espece={compagnon} nom={nomCompagnon} arrive />
          <Plaque nom={family} actif={plaqueActive} onClick={() => champMaison.current?.focus()} />
        </IleNid></div>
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

      {step === 'connexion' && <>
        <Titre sous={rejoint ? 'Un responsable de la maison doit valider ta demande.' : 'Touche une information pour la modifier.'}>{rejoint && preview ? familyLabel(preview.name) : 'Tout est bon pour toi ?'}</Titre>
        <div className="pc-scene"><IleNid type={maPlace}>
          <Habitant avatar={avatar} />
          {!rejoint && <CompagnonIci espece={compagnon} nom={nomCompagnon} />}
        </IleNid></div>
        <div className="pc-carte pc-bilan">
          {([
            { etape: 'prenom', titre: 'Prénom ou surnom', valeur: prenom },
            { etape: 'anniv', titre: 'Anniversaire', valeur: `${ne.jour === 1 ? '1er' : ne.jour} ${MOIS[(ne.mois || 1) - 1]}` },
            { etape: 'figurine', titre: 'Personnage', valeur: <Avatar m={{ avatar, color }} size={34} ring /> },
            ...(!rejoint ? [
              { etape: 'compagnon', titre: 'Compagnon', valeur: nomCompagnon },
              { etape: 'maison', titre: 'Maison', valeur: family.trim() },
            ] as const : []),
          ] as const).map(({ etape, titre, valeur }) => (
            <button key={etape} type="button" disabled={busy} onClick={() => corriger(etape)} aria-label={`Modifier · ${titre}${typeof valeur === 'string' ? ' · ' + valeur : ''}`}>
              <span>{titre}</span>
              <b>{valeur}</b>
              <Pencil strokeWidth={2.2} aria-hidden="true" />
            </button>
          ))}
        </div>
        <p className="pc-note"><LockKeyhole size={15} strokeWidth={2.2} aria-hidden="true" />{api.mode === 'supabase'
          ? 'Pour accéder à ta maison sur un autre appareil, ajoute ensuite ton e-mail dans « Sauvegarder mon compte ».'
          : 'En mode démo, tes données restent sur cet appareil.'}</p>
      </>}

      {page === 'construction' && <>
        {created && step === 'revele' ? <BienvenueChez nom={family.trim()} compagnon={nomCompagnon} /> : <Titre key="prepare" sous="Juste un instant.">On prépare<br/>ta maison…</Titre>}
        <div className="pc-scene"><IleNid type={houseType}>
          {step === 'revele' && <><Habitant avatar={avatar} /><CompagnonIci espece={compagnon} nom={nomCompagnon} /></>}
        </IleNid></div>
        {/* la place des étapes reste quand les habitants arrivent : l'île ne bouge pas */}
        {step === 'revele' ? <div className="pc-etapes-place" aria-hidden="true" /> : <Preparation compagnon={nomCompagnon} />}
      </>}

      {step === 'humeur' && <Humeur prenom={prenom} avatar={avatar} humeur={humeur} choisir={setHumeur} attente={busy} />}

      {step === 'invite' && created && <>
        <Titre sous={created.code ? 'Envoie le lien ou le code à tes proches.' : 'Tu retrouveras ton invitation dans « Notre famille ».'}>Invite ta famille</Titre>
        <div className="pc-scene"><div className="pc-envoi"><i className="pc-halo" /><img className="relative" src="./art/accueil/invitation.webp" alt="" draggable={false} /></div></div>
        {created.code && <>
          <button type="button" onClick={(e) => void copier(created.code, e.currentTarget)} className="pc-ticket" aria-label={copie ? 'Code copié' : `Copier le code ${created.code}`}>
            <LettresCode code={created.code} vague={vague} className="pc-lettres" />
            {/* copié : la coche suffit (pas de bulle verte, Elisa, 3 déc.) */}
            {copie ? <Check strokeWidth={3} className="anim-pop" aria-hidden="true" /> : <Copy aria-hidden="true" />}
            <span className="sr-only" role="status">{copie ? 'Code copié' : ''}</span>
          </button>
          <p className="pc-note">Tu pourras accepter ou refuser chaque demande. {T.invite.code_validite}</p>
        </>}
      </>}
    </Parcours>
  )
}
