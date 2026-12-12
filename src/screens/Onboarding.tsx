import { useFeuilletage } from './useFeuilletage'
import { useChampAccueil } from '../lib/useChampAccueil'
import { ageProfil, groupeAge } from '../lib/ageProfil'
import { AnniversaireJardin, GenreJardin, MochiDit, ProfilJardin, profilInitial } from './ProfilJardin'
import { Jardin, PremiersPas } from './IntroFamille'
import { IntroFamille, IntroVideo, MaisonPrete } from './Bienvenue'
import './onboardingPremium.css'
import { Capacitor } from '@capacitor/core'
import { Camera, Check, ChevronDown, Pencil, Volume2, VolumeX, ChevronLeft, ChevronRight, Copy, Heart, House as HouseIcon, Info, KeyRound, LockKeyhole, Mail, MapPin, Share, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { LettresCode, useCopie } from '../components/copie'
import House from '../components/House'
import { PetFigure } from '../components/pet'
import { CompagnonAnime } from '../components/clipCompagnon'
import { CARACTERES, SPECIES } from '../lib/data'
import { activerSons, jouer, precharger, sonCompagnon, sonsActives } from '../lib/sons'
import { Avatar, Sheet } from '../components/ui'
import { Character } from '../components/Character'
import { coeurs, confettis, petille } from '../lib/fete'
import { HousePicker, ProfileStep } from '../components/pickers'
import { WidgetsSheet } from '../components/monPersonnage'
import { select as cran, success, tap, warn } from '../lib/haptic'
import { CODE_LEN, normaliserCode } from '../lib/codeInvitation'
import { shareInvite } from '../lib/share'
import { useStore } from '../lib/store'
import type { HouseType } from '../lib/types'
import { encodeLook, lookOf, randomLook } from '../lib/look'
import { PEAUX } from '../lib/peaux'
import { PERSOS, persoOf } from '../lib/persos'
import { persoImg } from '../lib/personnalise'
import { photoEnJpeg, presentationDePhoto, raisonPhoto } from '../lib/photoPersonnage'
import { figurinePour, noterFigurine, type Presentation } from '../lib/presentation'
import { errorText, familyLabel } from '../lib/util'

// chaque choix fait un petit « pop » (ElevenLabs), en plus du cran du téléphone
const select = () => { cran(); jouer('choix', 0.45) }
import { ONBOARDING as T } from '../lib/textes'
import { naissanceProfil, retenirNaissance, retenirProfil } from '../lib/naissance'

/* L’accueil vérifie l’invitation avant de demander un profil.
   Depuis Famille, le choix de maison ouvre un parcours plus court. */
type Step = 'construction' | 'revele' | 'premiersPas' | 'bonjour' | 'moments' | 'prenom' | 'qui' | 'anniv' | 'figurine' | 'choix' | 'code' | 'perso' | 'compagnon' | 'maison' | 'widget' | 'connexion' | 'invite'

const NAME_MAX = 32
const TITRES: Partial<Record<Step, string>> = {
  code: 'Invitation', prenom: 'Ton profil', qui: 'Toi', anniv: 'Ton anniversaire', figurine: 'Ton personnage',
  compagnon: 'Votre compagnon', maison: 'Votre maison', connexion: 'Récapitulatif',
}

const PANDA = (humeur: string) => `./art/stickers/panda-${humeur}.webp`

/** Les images de l'accueil, générées avec ElevenLabs (Seedream 5.5, 8 déc. : « Belle image ») dans le style feutrine
 *  de la maison : l'enveloppe d'invitation et sa clé (rejoindre), Panda qui tend la clé (confirmation). */
const ART = {
  invitation: './art/accueil/invitation.webp',
  cle: './art/accueil/panda-cle.webp',
}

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

/** Un petit saut (Panda caressé), puis il reprend ce qu'il faisait (flotter, saluer). */
function sauter(el: Element | null | undefined) {
  if (!(el instanceof HTMLElement)) return
  el.classList.remove('panda-saute')
  void el.offsetWidth
  el.classList.add('panda-saute')
  el.addEventListener('animationend', () => el.classList.remove('panda-saute'), { once: true })
}

// Les auteurs et les réactions sont cadrés dans la photo (x, y, côté sur 200 × 250).
// Chaque proche qui commente garde son portrait, même si on réordonne les souvenirs.
type PortraitSouvenir = [number, number, number]
const PORTRAITS = {
  Papi: './art/visages/papi.webp',
  Mamie: './art/visages/mamie.webp',
  Tonton: './art/visages/tonton.webp',
}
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
    <main className="pm-moments">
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
      <span className="pm-points" aria-hidden="true">
        {SOUVENIRS.map((m, i) => <i key={m.photo} className={i === index ? 'actif' : ''}/>)}
      </span>
      <h1 className="pm-titre mx-auto outline-hidden">Un petit geste,<br/><span className="pm-mot">un grand sourire.</span></h1>
      <p className="pm-aide pm-moments-texte">Photos, réactions et petits mots : toute la famille suit le fil, où qu’elle soit.</p>
    </main>
  )
}

function cadragePortrait(photo: string, [x, y, cote]: PortraitSouvenir) {
  return {
    backgroundImage: `url("${photo}")`,
    backgroundSize: `${200 / cote * 100}% auto`,
    backgroundPosition: `${x / (200 - cote) * 100}% ${y / (250 - cote) * 100}%`,
  }
}
function MurDesMoments() {
  const [ici, setIci] = useState(0)
  const n = SOUVENIRS.length
  const depart = useRef<number | null>(null)
  const aller = (pas: number) => (tap(), setIci((i) => (i + pas + n) % n))
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setTimeout(() => setIci((i) => (i + 1) % n), 4800)
    return () => window.clearTimeout(t)
  }, [ici, n])
  // les emojis qui s'envolent depuis les proches qui réagissent ; un toucher en lâche une poignée
  const [envols, setEnvols] = useState<{ id: number; e: string; x: number; d: number }[]>([])
  const numero = useRef(0)
  const lancer = (combien: number) =>
    setEnvols((v) => [
      ...v.slice(-12),
      ...Array.from({ length: combien }, () => {
        const liste = SOUVENIRS[ici].envols
        return { id: ++numero.current, e: liste[Math.floor(Math.random() * liste.length)], x: Math.round(Math.random() * 44), d: Math.round((Math.random() - 0.5) * 50) }
      }),
    ])
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    lancer(2)
    const t = window.setInterval(() => lancer(1), 850)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ici])
  const m = SOUVENIRS[ici]
  return (
    <main className="flex flex-1 flex-col justify-center pb-2">
      <button
        type="button"
        data-calme
        className="ob-album"
        aria-label={`Souvenir ${ici + 1} sur ${n} : ${m.lieu}, ${m.statut}. Toucher pour voir le suivant`}
        onPointerDown={(e) => (depart.current = e.clientX)}
        onClick={(e) => {
          const dx = depart.current === null ? 0 : e.clientX - depart.current
          depart.current = null
          if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) lancer(4)
          aller(dx > 40 ? -1 : 1)
        }}
      >
        {SOUVENIRS.map((s, i) => {
          const rang = (i - ici + n) % n
          return (
            <span key={s.photo} className="ob-album-photo" data-rang={rang}>
              <img src={s.photo} alt="" draggable={false} />
              {rang === 0 && (
                <>
                  <span className="ob-album-voile" />
                  <span className="ob-album-haut">
                    <span className="ob-verre"><MapPin size={13} strokeWidth={0} fill="#FFD166" aria-hidden="true" />{s.lieu}</span>
                    <span className="ob-verre ob-verre-clair">{s.quand}</span>
                  </span>
                  <span className="ob-album-bas">
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden="true" className="relative shrink-0">
                        <span className="ob-album-visage block h-12 w-12 rounded-full ring-1 ring-white/80" style={cadragePortrait(s.photo, s.portrait)} />
                        <i className="ob-album-present" />
                        <i className="ob-album-emoji">{s.emoji}</i>
                      </span>
                      <span className="ob-album-statut"><b>{s.qui}</b>{s.statut}</span>
                    </span>
                    <span className="flex shrink-0 -space-x-2">
                      {s.reactions.map(([portrait, emoji], k) => (
                        <span key={k} aria-hidden="true" className="ob-album-reaction relative" style={{ animationDelay: `${0.25 + k * 0.12}s` }}>
                          <span className="ob-album-visage block h-[38px] w-[38px] rounded-full ring-1 ring-white/80" style={cadragePortrait(s.photo, portrait)} />
                          <i className="ob-album-emoji ob-album-emoji-petit">{emoji}</i>
                        </span>
                      ))}
                    </span>
                  </span>
                </>
              )}
            </span>
          )
        })}
        {/* deux autocollants collés sur la photo (ils changent avec elle) et les emojis qui s'envolent */}
        <img key={`a${ici}`} className="ob-album-sticker ob-album-sticker-a" src={`./art/stickers/${m.stickers[0]}.webp`} alt="" aria-hidden="true" draggable={false} />
        <img key={`b${ici}`} className="ob-album-sticker ob-album-sticker-b" src={`./art/stickers/${m.stickers[1]}.webp`} alt="" aria-hidden="true" draggable={false} />
        <span className="ob-album-envols" aria-hidden="true">
          {envols.map((v) => (
            <i key={v.id} style={{ right: v.x, '--d': `${v.d}px` } as CSSProperties} onAnimationEnd={() => setEnvols((l) => l.filter((x) => x.id !== v.id))}>{v.e}</i>
          ))}
        </span>
      </button>
      <div className="mt-3 flex justify-center gap-1.5" aria-hidden="true">
        {SOUVENIRS.map((s, i) => <i key={s.photo} className={`ob-album-point ${i === ici ? 'ici' : ''}`} />)}
      </div>
      <div className="mt-3"><Titre avant="Chaque jour, des " mot="moments" apres=" à partager" /></div>
      <p className="ob-sous mx-auto mt-2 max-w-[330px] text-center">Toute la famille réunie, même de loin</p>
    </main>
  )
}

/** Après « Accueillir Biscuit » (Elisa, 12 déc. : « il faut qu'après il y ait une animation quand il arrive dans la
 *  maison, qu'il est content » ; « dans la maison, on le voit pas ») : il arrive en trottinant devant la maison, des
 *  cœurs, il joue sa vidéo de joie, « Biscuit est chez lui ! », puis il reste devant la porte ; le toucher le fait
 *  rejouer. */
function ArriveeCompagnon({ espece, nom }: { espece: string; nom: string }) {
  const lui = useRef<HTMLButtonElement>(null)
  const [joue, setJoue] = useState(0)
  const [bulle, setBulle] = useState(false)
  useEffect(() => {
    const calme = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const arrive = window.setTimeout(() => {
      success()
      jouer(sonCompagnon(espece))
      if (lui.current) coeurs(lui.current, 8)
      setJoue(1)
      setBulle(true)
    }, calme ? 200 : 1050)
    const fin = window.setTimeout(() => setBulle(false), calme ? 3200 : 5200)
    return () => (window.clearTimeout(arrive), window.clearTimeout(fin))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <button ref={lui} type="button" data-calme aria-label={`Caresser ${nom}`} className="ob-arrivee" onClick={(e) => (tap(), coeurs(e.currentTarget, 5), setJoue((j) => j + 1))}>
      {bulle && <span className="ob-arrivee-bulle" role="status">{nom} est chez lui ! 🏡</span>}
      <span className="ob-arrivee-ombre" aria-hidden="true" />
      <CompagnonAnime espece={espece} joue={joue} className="ob-arrivee-figure" />
    </button>
  )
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
  return <div ref={zone} onScroll={lire} data-bout={bout} className="compagnon-choix" role="group" aria-label="Choisir le compagnon">{children}</div>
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
      <div className="ob-salon mx-auto mt-3">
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
      <div className="ob-gestes mt-3 flex items-center gap-2">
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

/** « Votre famille, dès le premier regard » (maquette du widget, 9 déc.) : un écran d'accueil d'iPhone avec un vrai
 *  widget de Nidoo, en petit (« Notre compagnon ») ou en moyen (« Notre maison ») ; « Comment l'ajouter » ouvre la
 *  feuille des widgets de l'appli. */
const AVEC_WIDGETS = Capacitor.getPlatform() === 'ios'
function WidgetAccueil({ maison, houseType, espece, nom }: { maison: string; houseType: HouseType; espece: string; nom: string }) {
  const [taille, setTaille] = useState<'petit' | 'moyen'>('moyen')
  const [comment, setComment] = useState(false)
  return (
    <main className="flex flex-1 flex-col pb-2">
      <Titre avant="Votre famille, dès le premier " mot="regard" />
      <p className="ob-sous mx-auto mt-2 max-w-[320px] text-center">Ajoute un widget Nidoo sur ton écran d’accueil</p>
      <div className="ob-iphone mx-auto mt-5" aria-hidden="true">
        <div className="ob-iphone-statut"><span>09:41</span><span className="ob-iphone-ile" /><span className="ob-iphone-pile" /></div>
        <div className="ob-iphone-zone">
          {taille === 'moyen' ? (
            <div key="moyen" className="ob-widget ob-widget-moyen">
              <House type={houseType} items={[]} phase="jour" ratio={338 / 158} pet={{ species: espece, name: nom, love: 0, outfit: null, bed: null, adopted_at: new Date().toISOString() }} className="h-full" />
              <span className="ob-widget-nom">{maison}</span>
            </div>
          ) : (
            <div key="petit" className="ob-widget ob-widget-petit">
              <PetFigure pet={{ species: espece, outfit: null }} yeux="cligne" className="w-[62%]" />
              <span className="ob-widget-friandise">Une friandise ?</span>
            </div>
          )}
        </div>
        <div className="ob-iphone-apps">
          {[0, 1, 2, 3].map((i) => <span key={i} />)}
        </div>
      </div>
      <div className="ob-tailles mx-auto mt-4" role="group" aria-label="Taille du widget">
        {(['petit', 'moyen'] as const).map((t) => (
          <button key={t} type="button" aria-pressed={taille === t} onClick={() => (select(), setTaille(t))}>
            {t === 'petit' ? 'Petit · Compagnon' : 'Moyen · Maison'}
          </button>
        ))}
      </div>
      <button type="button" className="presse mx-auto mt-3 flex min-h-11 items-center gap-1.5 px-3 text-sous font-bold text-white" onClick={() => (tap(), setComment(true))}>
        <Info size={17} strokeWidth={2.4} aria-hidden="true" /> Voir comment l’ajouter
      </button>
      {comment && <WidgetsSheet onClose={() => setComment(false)} />}
    </main>
  )
}

/** Ce que dit Panda quand on le caresse. */
const CHATOUILLES = ['Hihi, ça chatouille !', 'Encore une caresse ? 🥰', 'Je suis tout doux, hein ?', 'On fait une super équipe !']

/** Le panda et sa bulle, comme la mascotte de Requête. On peut le caresser : il saute, des cœurs s'envolent.
 *  La bulle rebondit à chaque nouvelle phrase. */
function Panda({ humeur = 'heureux', children, visuel }: { humeur?: string; children: ReactNode; visuel?: ReactNode }) {
  const [caresse, setCaresse] = useState(-1)
  const texte = caresse >= 0 ? CHATOUILLES[caresse % CHATOUILLES.length] : children
  const cle = typeof texte === 'string' ? texte : String(caresse)
  return (
    <div className="mt-5 flex items-center gap-3.5">
      {visuel ?? (
        <button
          type="button"
          data-calme aria-label="Caresser Mochi"
          className="shrink-0"
          onClick={(e) => {
            tap()
            coeurs(e.currentTarget, 7)
            setCaresse((c) => c + 1)
            sauter(e.currentTarget.querySelector('img'))
          }}
        >
          <span key={humeur} className="ob-panda-respire block"><img src={PANDA(humeur)} alt="" width={74} height={74} className="ob-salut h-[74px] w-[74px] drop-shadow-[0_6px_10px_rgba(30,10,90,0.35)]" /></span>
        </button>
      )}
      <p key={cle} className="ob-bulle queue-gauche bulle-rebond min-w-0 flex-1" aria-live="polite">{texte}</p>
    </div>
  )
}

const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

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

/** Un titre avec un mot mis en avant : « Faisons [connaissance]. » */
function Titre({ avant = '', mot, apres = '' }: { avant?: string; mot: string; apres?: string }) {
  return (
    <h1 className="ob-titre text-center outline-hidden">
      {avant}
      <span className="ob-mot">{mot}</span>
      {apres}
    </h1>
  )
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
  const jardin = !onCancel && !Capacitor.isNativePlatform()
  const [profil, modifierProfil] = useState(profilInitial)
  const [avatar, setAvatar] = useState(() => encodeLook(randomLook()))
  const [color, setColor] = useState('lavande')
  // l'anniversaire (jour et mois), demandé à l'arrivée (Elisa, 29 nov. : « obligatoire dans l'onboarding ») : il part
  // tout seul dans l'agenda de la maison, avec ceux de toute la famille
  const [ne, setNe] = useState<{ j: number | null; m: number | null }>({ j: null, m: null })
  const age = ageProfil(ne.j ?? 0, ne.m ?? 0, profil.annee)
  const mmjj = ne.j && ne.m ? `${String(ne.m).padStart(2, '0')}-${String(ne.j).padStart(2, '0')}` : null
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
  const [filmVu, setFilmVu] = useState(!!onCancel || !!urlCode)
  const [son, setSon] = useState(sonsActives)
  useEffect(() => precharger('choix', 'maison-prete', 'bienvenue'), [])
  const basculerSon = () => {
    activerSons(!son)
    setSon(!son)
    if (!son) jouer('choix', 0.45)
  }
  const container = useChampAccueil<HTMLDivElement>(jardin && step !== 'bonjour' && step !== 'premiersPas' && step !== 'revele' && step !== 'construction')
  useEffect(() => {
    if (!container.current) return
    container.current.scrollTop = 0
    const heading = container.current.querySelector('h1')
    heading?.setAttribute('tabindex', '-1')
    heading?.focus({ preventScroll: true })
  }, [step])

  // Les images de l'accueil, chargées d'avance : chaque écran arrive entier (pas de panda ni de figurine qui apparaît après).
  useEffect(() => {
    for (const h of ['heureux', 'motive', 'amour', 'fete', 'rire']) new Image().src = PANDA(h)
    // l'invitation (rejoindre) et Panda qui tend la clé (dernière étape)
    new Image().src = ART.invitation
    new Image().src = ART.cle
    if (onCancel || urlCode) return
    new Image().src = './art/accueil/vallee.webp'
    for (const deco of ['arbre', 'montgolfiere']) new Image().src = `./art/deco-${deco}.webp`
    for (const type of ['maison', 'appartement', 'chalet']) new Image().src = `./art/maison-${type}.webp`
    // Les souvenirs ne servent que sur le parcours de création.
    for (const m of SOUVENIRS) new Image().src = m.photo
    if (jardin) for (const portrait of Object.values(PORTRAITS)) new Image().src = portrait
    // Mochi qui parle, et Mochi qui demande une photo
    if (jardin) for (const m of ['mochi-tete', 'mochi-photo']) new Image().src = `./art/${m}.webp`
  }, [])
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
    if (jardin) {
      const commun: Step[] = ['prenom', 'qui', 'anniv', 'figurine']
      return rejoint ? ['bonjour', 'code', ...commun, 'connexion'] : ['bonjour', 'moments', ...commun, 'compagnon', 'maison', 'connexion']
    }
    // créer sa maison : d'abord ce qu'on y vit (le mur des moments), avant de se présenter ; le compagnon à élever
    // se choisit plus loin, dans un seul écran (Elisa, 9 déc. : « on a 2 écrans sur le compagnon, il faudrait les fusionner »)
    // le widget de l'écran d'accueil, juste avant d'entrer (Elisa, 9 déc.) : pas sur Android, qui n'a pas nos widgets
    const widget: Step[] = AVEC_WIDGETS ? ['widget'] : []
    // se présenter en deux temps (Elisa, 9 déc.) : le style et l'âge, l'anniversaire, puis le personnage en grand, qu'une
    // photo peut choisir
    return rejoint ? ['bonjour', 'code', 'prenom', 'qui', 'anniv', 'figurine', 'connexion'] : ['bonjour', 'moments', 'prenom', 'qui', 'anniv', 'figurine', 'compagnon', 'maison', ...widget, 'connexion']
  }, [onCancel, rejoint, jardin])
  const etapes: Step[] = flow.filter((s) => s !== 'bonjour' && s !== 'moments' && s !== 'widget')
  const rang = etapes.indexOf(step) + 1
  const aller = (s: Step, enArriere = false) => {
    setRetour(enArriere)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    // en arrivant au personnage : la figurine qui ressemble à ce qu'on a dit (une fois par réponses données),
    // choisie avant d'afficher l'écran — pas une figurine au hasard remplacée sous les yeux
    const cle = JSON.stringify(pres)
    const apresQui = flow.includes('qui') ? flow.indexOf(s) > flow.indexOf('qui') : s === 'perso' || (jardin && s === 'figurine')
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
      modifierProfil(profil)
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
    if (jardin && mmjj) {
      retenirNaissance(mmjj)
      retenirProfil(mmjj)
    }
    try {
      localStorage.setItem('nidoo.bienvenue', JSON.stringify(pres))
      if (jardin) localStorage.setItem('nidoo.profilLocal', JSON.stringify({
        ...profil, prenom: profil.prenom.trim(), nom: profil.nom.trim(),
      }))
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
    try {
      if (onCancel && naissanceProfil()) retenirNaissance(naissanceProfil())
      const id = await api.createFamily({ name: family.trim(), houseType, displayName: name.trim(), avatar, color, compagnon: { species: compagnon, name: nomCompagnon } })
      garderReponses()
      const cs = await api.circles().catch(() => api.circles().catch(() => []))
      const cercle = cs.find(c => c.family.id === id)
      const reveler = !onCancel && (!jardin || !!cercle?.me.id)
      if (!reveler) { success(); jouer('maison-prete', 0.75) }
      setCreated({ id, code: cercle?.family.invite_code ?? '', membre: cercle?.me.id ?? '' })
      setRetour(false)
      setStep(reveler ? 'revele' : 'invite')
    } catch {
      setSubmitError(T.create.create_error)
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

  const prenom = name.trim()
  const header = step !== 'invite'
  const pastel = step === 'connexion'
  const pied = ((): { label: string; ok: boolean; go: () => void } | null => {
    switch (step) {
      case 'moments':
      case 'widget':
        return { label: 'Continuer', ok: true, go: suivant }
      case 'prenom':
        return { label: 'Continuer', ok: !!prenom, go: suivant }
      case 'qui':
        return { label: 'Continuer', ok: jardin ? !!pres.genre : pres.genre === 'femme' || pres.genre === 'homme', go: suivant }
      case 'figurine':
        // pas encore de personnage : le bouton du bas ouvre les photos
        if (jardin && !persoPret) return { label: lecture?.etat === 'lit' ? 'Mochi crée ton personnage…' : 'Choisir une photo', ok: lecture?.etat !== 'lit', go: () => champPhoto.current?.click() }
        return { label: 'Continuer', ok: lecture?.etat !== 'lit', go: suivant }
      case 'anniv':
        if (jardin) return { label: 'Continuer', ok: age !== null, go: suivant }
        // obligatoire : pas de « Passer »
        return { label: 'Continuer', ok: !!mmjj, go: () => (mmjj && (retenirNaissance(mmjj), retenirProfil(mmjj)), suivant()) }
      case 'choix':
        return { label: 'Continuer', ok: !!path, go: suivant }
      case 'code':
        return { label: checking ? T.join.loading : T.join.submit, ok: !checking, go: () => void verify() }
      case 'perso':
        return {
          label: busy ? 'Envoi de la demande…' : onCancel && rejoint ? 'Envoyer ma demande' : 'Continuer',
          ok: !!prenom && !busy,
          go: () => (onCancel && path === 'rejoindre' ? void join() : suivant()),
        }
      case 'compagnon':
        return { label: jardin ? `Accueillir ${nomCompagnon}` : `Accueillir ${nomCompagnon} gratuitement`, ok: true, go: suivant }
      case 'maison':
        return { label: busy ? T.create.loading : onCancel ? T.create.submit : 'Continuer', ok: !busy && family.trim().length >= 2 && !nameTooLong, go: validerMaison }
      default:
        return null
    }
  })()

  if (step === 'construction' || step === 'revele') {
    return <MaisonPrete nom={family.trim()} type={houseType} avatar={avatar} espece={compagnon} compagnon={nomCompagnon}
      entrer={step === 'revele' ? () => setStep(jardin ? 'premiersPas' : 'invite') : undefined} />
  }
  if (step === 'premiersPas' && created) {
    return <PremiersPas maison={created} avatar={avatar} prenom={profil.prenom.trim() || prenom} terminer={() => setStep('invite')} />
  }

  if (step === 'bonjour') {
    const rejoindre = () => { setPath('rejoindre'); aller('code') }
    if (!filmVu) return <IntroVideo commencer={() => setFilmVu(true)} rejoindre={rejoindre} />
    return <IntroFamille type={houseType} choisir={setHouseType} son={son} basculerSon={basculerSon}
      retour={() => { tap(); setFilmVu(false) }}
      creer={() => { tap(); setPath('creer'); aller('moments') }}
      rejoindre={() => { tap(); rejoindre() }}
    />
  }

  return (
    <div data-feuilles data-etape={step} data-fond-clavier={jardin ? '#fff9ed' : pastel ? undefined : '#5132B4'} className={`ob ${jardin ? 'nj-parcours' : ''} relative flex h-full flex-col ${pastel ? 'ob-pastel' : ''}`} style={{ paddingTop: 'var(--sat)' }}>
      {header && jardin && (
        <div className="pm-entete shrink-0">
          <button type="button" onClick={back} disabled={busy || checking || lecture?.etat === 'lit'} className="pm-rond" aria-label={correction ? 'Annuler la modification' : 'Retour'}>
            <ChevronLeft size={22} strokeWidth={2.6} aria-hidden="true" />
          </button>
          {rang > 0
            ? <div className="pm-avance">
                <div>{TITRES[step]}<span>{correction ? 'Modifier' : `${rang} / ${etapes.length}`}</span></div>
                <div className="pm-progres" role="progressbar" aria-label={TITRES[step]} aria-valuemin={0} aria-valuemax={etapes.length}
                  aria-valuenow={correction ? etapes.length : rang} aria-valuetext={correction ? 'Modification' : `Étape ${rang} sur ${etapes.length}`}>
                  <i style={{ width: correction ? '100%' : `${100 * rang / etapes.length}%` }}/>
                </div>
              </div>
            : <span className="pm-marque">Nidoo</span>}
          <button type="button" onClick={basculerSon} aria-pressed={son} aria-label={son ? 'Couper les sons' : 'Activer les sons'} className="pm-rond">
            {son ? <Volume2 size={19} strokeWidth={2.4} aria-hidden="true" /> : <VolumeX size={19} strokeWidth={2.4} aria-hidden="true" />}
          </button>
        </div>
      )}
      {header && !jardin && (
        <div className="shrink-0 px-5">
          <div className="grid h-[52px] grid-cols-[1fr_auto_1fr] items-center">
            <button type="button" onClick={back} disabled={busy || checking} className="presse -ml-2 flex h-11 w-fit items-center gap-0.5 rounded-lg pr-2 text-sous font-bold disabled:opacity-60">
              <ChevronLeft size={21} strokeWidth={2.6} aria-hidden="true" /> {rang === 1 && onCancel ? 'Annuler' : 'Retour'}
            </button>
            <div className="flex flex-col items-center">
              {rang > 0 && <p className="ob-etape-compte text-center text-note font-bold">Étape {rang} sur {etapes.length}</p>}
            </div>
            <button type="button" onClick={basculerSon} aria-pressed={son} aria-label={son ? 'Couper les sons' : 'Activer les sons'} className="ob-son presse -mr-2 grid size-11 place-items-center justify-self-end rounded-full text-sous">
              {son ? <Volume2 size={20} strokeWidth={2.4} aria-hidden="true" /> : <VolumeX size={20} strokeWidth={2.4} aria-hidden="true" />}
            </button>
          </div>
          {rang > 0 && (
            <div className="ob-traits" style={{ gridTemplateColumns: `repeat(${etapes.length}, 1fr)` }} aria-hidden="true">
              {etapes.map((s, i) => (
                <i key={s} className={i + 1 < rang ? 'fait' : i + 1 === rang ? 'ici' : ''} />
              ))}
            </div>
          )}
        </div>
      )}

      <div ref={container} className="no-bar flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto" style={{ paddingBottom: pied ? 12 : 'calc(var(--sab) + 18px)' }}>
        <div key={step} className={`ob-stage ${retour ? 'ob-stage-retour' : 'ob-stage-suite'} flex flex-1 flex-col ${step === 'connexion' ? '' : 'px-5'}`}>
          {step === 'moments' && (jardin ? <MomentsRelies/> : <MurDesMoments/>)}

          {jardin && step === 'prenom' && <ProfilJardin profil={profil} modifier={modifierProfil} pseudo={name} nommer={setName}
            continuer={suivant} invitation={rejoint && preview ? `${(code === urlCode && invitePar) || 'Ta famille'} t’attend dans « ${familyLabel(preview.name)} ». Choisis ton pseudo.` : undefined}/>}
          {!jardin && step === 'prenom' && (
            <form className="flex flex-1 flex-col" noValidate onSubmit={(e) => (e.preventDefault(), prenom && suivant())}>
              {/* le code vérifié : la maison qui attend, pour savoir où l'on entre */}
              {rejoint && preview && (
                <div className="mx-auto mt-3 flex max-w-full items-center gap-2.5 rounded-full bg-white/[0.14] py-1.5 pl-1.5 pr-4 ring-[1.5px] ring-inset ring-white/25">
                  <span className="h-8 w-11 shrink-0 overflow-hidden rounded-full bg-white">
                    <House type={preview.house_type} items={[]} phase="jour" className="h-full aspect-auto!" bare />
                  </span>
                  <span className="min-w-0 truncate text-note font-bold">
                    {familyLabel(preview.name)} · {invitePar ? `${invitePar} t’attend` : preview.member_count > 1 ? `${preview.member_count} proches t’attendent` : 'un proche t’attend'}
                  </span>
                </div>
              )}
              <div className="mt-5"><Titre avant="Comment t’" mot="appelles-tu" apres=" ?" /></div>
              <p className="ob-sous mt-2 text-center">Choisis le nom que tes proches verront dans Nidoo.</p>
              <label htmlFor="ob-prenom" className="mb-1.5 mt-6 px-1 text-sous font-bold text-white">Ton prénom ou ton surnom</label>
              <input
                id="ob-prenom"
                className="ob-champ"
                placeholder="Ex. Léa, Mamie Jo…"
                autoComplete="given-name"
                enterKeyHint="next"
                maxLength={32}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </form>
          )}

          {jardin && step === 'qui' && <GenreJardin genre={pres.genre} choisir={(genre) => {
            select()
            if (pres.genre === genre) return
            setPres({ ...pres, genre })
            setLecture(null)
            setPersoPret(false)
          }}/>}
          {!jardin && step === 'qui' && (
            <div className="flex flex-1 flex-col">
              <div className="mt-4"><Titre avant="Tu " mot="es" /></div>
              <p className="ob-sous mt-2 text-center">Choisis simplement ton profil pour continuer.</p>
              <div role="group" aria-label="Ton profil" className="mx-auto my-auto flex w-full max-w-[340px] flex-col gap-3.5 py-5">
                {(['femme', 'homme'] as const).map((genre) => {
                  const actif = pres.genre === genre
                  return (
                    <button key={genre} type="button" aria-pressed={actif}
                      className="ob-puce presse flex h-[68px] w-full items-center justify-between! rounded-[24px]! px-6! text-[20px]!"
                      onClick={() => {
                        select()
                        if (!actif) {
                          setPres({ genre })
                          setLecture(null)
                        }
                      }}>
                      {genre === 'femme' ? 'Femme' : 'Homme'}
                      <span aria-hidden="true" className={`grid h-7 w-7 place-items-center rounded-full ${actif ? 'bg-[#5B3CC4] text-white' : 'border border-white/40'}`}>
                        {actif && <Check size={15} strokeWidth={3} />}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {jardin && step === 'anniv' && <AnniversaireJardin jour={ne.j ?? 0} mois={ne.m ?? 0} annee={profil.annee} moisLongs={MOIS_LONGS}
            age={age} signe={ne.j && ne.m ? signeAstrologique(ne.j,ne.m).symbole+' '+signeAstrologique(ne.j,ne.m).nom : ''}
            changer={(j,m,a)=>{
              select()
              setNe({j,m})
              modifierProfil({...profil, annee:a})
              const valeur = ageProfil(j,m,a)
              if (valeur !== null) setPres({...pres,age:groupeAge(valeur)})
            }}/>}
          {!jardin && step === 'anniv' && (() => {
            const max = ne.m ? new Date(2024, ne.m, 0).getDate() : 31
            const signe = ne.j && ne.m ? signeAstrologique(ne.j, ne.m) : null
            const choisirNe = (v: { j?: number | null; m?: number | null }) => {
              const n = { ...ne, ...v }
              const lim = n.m ? new Date(2024, n.m, 0).getDate() : 31
              if (n.j && n.j > lim) n.j = lim
              if (n.j && n.m && !(ne.j && ne.m)) success()
              else select()
              setNe(n)
            }
            return (
              <div className="flex flex-1 flex-col">
                <div className="mt-4"><Titre avant="Ton " mot="anniversaire" apres=" ?" /></div>
                <p className="ob-sous mt-2 text-center">Il rejoint l’agenda de la maison, avec ceux de toute la famille : plus personne ne l’oublie.</p>
                <Panda humeur={signe ? 'fete' : 'heureux'}>
                  {signe ? `Le ${ne.j === 1 ? '1er' : ne.j} ${MOIS_LONGS[ne.m! - 1]} ! Je préparerai les bougies 🎂` : `${prenom ? `${prenom}, tu` : 'Tu'} souffles tes bougies quel jour ?`}
                </Panda>
                <div key={`${ne.j}-${ne.m}`} className="ob-calendrier apercu-pop mx-auto mt-6">
                  <p className="ob-calendrier-mois">{ne.m ? MOIS_LONGS[ne.m - 1] : 'mois'}</p>
                  <p className="ob-calendrier-jour">{ne.j ?? '?'}</p>
                  <p className="ob-calendrier-pied">{signe ? <span className="inline-flex items-center gap-1.5 font-extrabold text-[#5132B4]"><span aria-hidden="true" className="text-[17px] leading-none">{signe.symbole + '\uFE0E'}</span><span>{signe.nom}</span></span> : 'jour et mois'}</p>
                </div>
                <div className="mt-6 grid grid-cols-[1fr_1.7fr] gap-2.5">
                  <label className="block">
                    <span className="mb-1.5 block px-1 text-sous font-bold">Jour</span>
                    <div className="relative">
                      <select className="ob-champ ob-choix-liste" style={{ paddingRight: 36, textAlign: 'left', textAlignLast: 'left' }} value={ne.j ?? ''} onChange={(e) => choisirNe({ j: Number(e.target.value) || null })} aria-label="Jour de ton anniversaire" required>
                        <option value="" disabled>Jour</option>
                        {Array.from({ length: max }, (_, i) => i + 1).map((j) => <option key={j} value={j}>{j}</option>)}
                      </select>
                      <ChevronDown aria-hidden="true" size={19} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#777181]" />
                    </div>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block px-1 text-sous font-bold">Mois</span>
                    <div className="relative">
                      <select className="ob-champ ob-choix-liste" style={{ paddingRight: 36, textAlign: 'left', textAlignLast: 'left' }} value={ne.m ?? ''} onChange={(e) => choisirNe({ m: Number(e.target.value) || null })} aria-label="Mois de ton anniversaire" required>
                        <option value="" disabled>Mois</option>
                        {MOIS_LONGS.map((m, i) => <option key={m} value={i + 1}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                      </select>
                      <ChevronDown aria-hidden="true" size={19} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#777181]" />
                    </div>
                  </label>
                </div>
                <p className="mt-2 px-1 text-note text-white/75">Pas besoin de l’année : seulement le jour qu’on fête. Tu pourras le changer dans Réglages.</p>
              </div>
            )
          })()}

          {step === 'figurine' && jardin && !persoPret && (
            // d'abord Mochi et une photo ; le personnage n'apparaît qu'une fois créé
            <div className="pm-ecran" aria-live="polite">
              {lecture?.etat === 'lit' && lecture.photo ? <>
                <MochiDit compact texte="Je regarde ta photo… je crée ton personnage !"/>
                <div className="ob-figurine mx-auto mt-3">
                  <span className="ob-figurine-sol" aria-hidden="true" />
                  <span className="ob-figurine-photo ob-photo-perso-lit anim-pop"><img src={lecture.photo} alt="Ta photo" draggable={false} /></span>
                </div>
              </> : <>
                <MochiDit grand key={lecture?.msg ?? 'photo'} texte={lecture?.etat === 'erreur' ? lecture.msg ?? '' : 'Montre-moi une photo de toi : je crée ton personnage !'}/>
                <h1 className="pm-titre mx-auto">Ton personnage</h1>
                <p className="pm-aide">Une photo où l’on voit bien ton visage. Elle n’est pas gardée.</p>
                <button type="button" className="pm-lien" onClick={() => (select(), setGalerieOuverte(true))}>
                  <Sparkles size={16} className="text-[#F6B93B]" aria-hidden="true" />Je préfère choisir moi-même
                </button>
              </>}
            </div>
          )}
          {step === 'figurine' && (
            <div className={`flex flex-1 flex-col ${jardin && !persoPret ? 'hidden' : ''}`}>
              {jardin ? <>
                <div className="mt-1" role="status">{(() => {
                  const t = lecture?.etat === 'erreur' ? lecture.msg ?? '' : lecture?.etat === 'lit' ? 'Je regarde ta photo…' : lecture?.etat === 'ok' ? 'Il te ressemble, non ? Tu pourras le changer quand tu veux.' : 'Choisis celui qui te ressemble. Tu pourras le changer plus tard.'
                  return <MochiDit key={t} compact texte={t} />
                })()}</div>
                <h1 className="pm-titre mx-auto">Voici ton personnage</h1>
              </> : <div className="mt-4"><Titre avant="Ton " mot="personnage" /></div>}
              {jardin ? null : <Panda humeur={lecture?.etat === 'erreur' ? 'heureux' : lecture?.etat === 'ok' ? 'fete' : 'amour'}>
                {lecture?.etat === 'lit'
                  ? 'Je regarde ta photo…'
                  : lecture?.etat === 'erreur'
                    ? lecture.msg
                    : lecture?.etat === 'ok'
                      ? 'Il te ressemble ? Tu pourras le changer en détail quand tu veux, dans ton compte.'
                      : `Voilà ton personnage${prenom ? `, ${prenom}` : ''} ! Tu pourras le changer en détail plus tard, dans ton compte.`}
              </Panda>}
              {/* le personnage en grand, au milieu ; une photo, et celui qui te ressemble prend sa place */}
              <div className="ob-figurine mx-auto mt-5" aria-live="polite">
                <span className="ob-figurine-sol" aria-hidden="true" />
                {lecture?.etat === 'lit' && lecture.photo ? (
                  <span className="ob-figurine-photo ob-photo-perso-lit anim-pop"><img src={lecture.photo} alt="Ta photo" draggable={false} /></span>
                ) : (
                  <span key={avatar} className="ob-figurine-perso apercu-pop"><Character look={lookOf(avatar)} className="block h-auto w-full" /></span>
                )}
              </div>
              <button type="button" className="ob-photo-perso presse mt-5" disabled={lecture?.etat === 'lit'} aria-busy={lecture?.etat === 'lit'} onClick={() => (tap(), champPhoto.current?.click())}>
                <span className="ob-photo-perso-rond" aria-hidden="true"><Camera size={22} strokeWidth={2.3} /></span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block text-[15.5px] font-extrabold leading-5">{lecture?.etat === 'lit' ? 'Mochi regarde ta photo…' : lecture?.etat === 'ok' ? 'Essayer une autre photo' : 'À partir d’une photo de toi'}</span>
                  <span className="mt-0.5 block text-[12.5px] font-semibold leading-4 text-white/75">Mochi choisit le personnage qui te ressemble. Ta photo n’est pas gardée.</span>
                </span>
              </button>
              <button type="button" disabled={lecture?.etat === 'lit'} className="presse mx-auto mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold" onClick={() => (select(), setGalerieOuverte(true))}>
                <Sparkles size={14} className="text-[#F6B93B]" />Choisir parmi les personnages
              </button>
            </div>
          )}

          {step === 'figurine' && <>
              {galerieOuverte && (
                <Sheet title="Choisis ton personnage" onClose={() => setGalerieOuverte(false)}>
                  <div className="grid grid-cols-3 gap-2 p-1">
                    {PERSOS.map((perso, index) => {
                      const actif = persoOf(lookOf(avatar)).id === perso.id
                      return (
                        <button key={perso.id} type="button" aria-pressed={actif} className={`presse relative min-w-0 rounded-2xl p-2 text-encre ${actif ? 'bg-[#EFE9FD] ring-2 ring-teinte' : 'bg-white shadow-xs'}`} onClick={() => {
                          select()
                          setAvatar(encodeLook({ ...lookOf(avatar), k: index + 1, a: perso.a, p: 0, q: 0, x: 0 }))
                          setLecture(null)
                          setPersoPret(true)
                          setGalerieOuverte(false)
                          if (jardin) {
                            const genre = perso.g === 'bebe' ? 'neutre' : ['femme','fille'].includes(perso.g) ? 'femme' : 'homme'
                            const style: Presentation = { ...pres, genre }
                            propose.current = JSON.stringify(style)
                            setPres(style)
                          }
                        }}>
                          {actif && <Check size={16} className="absolute right-2 top-2 text-teinte" />}
                          <img src={persoImg(perso, 0)} alt="" loading="lazy" className="mx-auto h-24 object-contain" />
                          <span className="block text-xs font-bold">{perso.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </Sheet>
              )}
              <input ref={champPhoto} type="file" accept="image/*" hidden onChange={(e) => (void lirePhoto(e.target.files?.[0]), (e.target.value = ''))} />
          </>}

          {step === 'choix' && (
            <div className="flex flex-1 flex-col">
              <div className="mt-4"><Titre avant="Ta " mot="maison" apres=" t’attend." /></div>
              <p className="ob-sous mt-2 text-center">Tu peux en créer une, ou rejoindre celle de tes proches.</p>
              <Panda humeur="fete">On crée votre maison, ou tu as reçu un code d’invitation ?</Panda>
              <div className="mt-5 grid gap-3" role="group" aria-label="Créer ou rejoindre">
                {([
                  { key: 'creer', titre: 'Créer une maison', sous: 'Tu inviteras tes proches juste après.', Icon: HouseIcon, fond: '#EEE8FC', encre: '#6646CC' },
                  { key: 'rejoindre', titre: 'Rejoindre une maison', sous: 'Avec le code reçu d’un proche.', Icon: Mail, fond: '#FFEDE2', encre: '#E26F3C' },
                ] as const).map(({ key, titre, sous, Icon, fond, encre }) => (
                  <button key={key} type="button" aria-pressed={path === key} className="ob-choix min-h-[76px]!" onClick={(e) => (select(), path !== key && petille(e.currentTarget), setPath(key))}>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px]" style={{ background: fond, color: encre }}>
                      <Icon size={24} strokeWidth={2.3} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-extrabold">{titre}</span>
                      <span className="mt-0.5 block text-note font-semibold text-[#625A75]">{sous}</span>
                    </span>
                    {path === key && <span className="ob-coche anim-pop"><Check size={15} strokeWidth={3.4} /></span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 'code' && (
            <form className="flex flex-1 flex-col" noValidate onSubmit={(e) => (e.preventDefault(), void verify())}>
              {invitePar && code === urlCode && <p className="ob-invite-par mx-auto mt-3">Invitation de {invitePar}</p>}
              <div className="mt-4"><h1 className="ob-titre text-center outline-hidden">{T.join.title}</h1></div>
              <p className="ob-sous mt-2 text-center">{T.join.description}</p>
              {/* l'invitation en feutrine : l'enveloppe et sa clé dorée flottent doucement sur le violet */}
              <img src={ART.invitation} alt="" draggable={false} className="ob-flotte ob-art-invitation mx-auto mt-5" />
              <label htmlFor="code-invitation" className="mb-1.5 mt-6 px-1 text-sous font-bold text-white">{T.join.field_label}</label>
              <input
                id="code-invitation"
                className={`ob-champ h-[68px]! text-center font-rond text-[30px]! font-extrabold uppercase tracking-[0.3em] placeholder:text-[18px]! placeholder:font-semibold placeholder:normal-case placeholder:tracking-normal ${codeError ? 'shadow-[0_0_0_3px_#FF8A80,0_4px_0_3px_rgba(36,16,110,0.28)]!' : ''}`}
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
                onPaste={e => {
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
              <p id="code-aide" role={codeError ? 'alert' : 'status'} className={`mt-2 min-h-[20px] px-1 text-center text-sous font-semibold ${codeError ? 'text-[#FFD0CC]' : 'text-white/75'}`}>
                {codeError || (checking ? T.join.loading : T.join.helper)}
              </p>
            </form>
          )}

          {step === 'perso' && (
            <div className="flex flex-1 flex-col">
              {path === 'rejoindre' && preview && (
                <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-white/[0.14] p-2.5 ring-[1.5px] ring-inset ring-white/30">
                  <div className="h-[52px] w-[68px] shrink-0 overflow-hidden rounded-[12px]">
                    <House type={preview.house_type} items={[]} phase="jour" className="h-full aspect-auto!" bare />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-appel font-extrabold">{familyLabel(preview.name)}</p>
                    <p className="text-note font-semibold text-white/80">
                      {preview.member_count} {preview.member_count > 1 ? 'membres' : 'membre'} · entrée après accord
                    </p>
                  </div>
                </div>
              )}
              <div className="mt-4"><Titre avant="Ton " mot="personnage" apres="." /></div>
              <p className="ob-sous mb-4 mt-2 text-center">
                {propose.current ? `Voilà ton personnage${prenom ? `, ${prenom}` : ''} ! Change-le si tu veux, quand tu veux.` : `${prenom ? `À quoi tu ressembles, ${prenom} ? ` : ''}Tu pourras le changer quand tu veux.`}
              </p>
              <ProfileStep name={name} setName={setName} avatar={avatar} setAvatar={setAvatar} color={color} setColor={setColor} sansNom pres={pres} />
              {onCancel && (
                <>
                  <label htmlFor="ob-prenom" className="mb-1.5 mt-5 px-1 text-sous font-bold text-white">Ton prénom ou ton surnom</label>
                  <input id="ob-prenom" className="ob-champ" placeholder="Ex. Léa, Mamie Jo…" autoComplete="given-name" enterKeyHint="done" maxLength={32} value={name} onChange={(e) => setName(e.target.value)} />
                  <p className="mt-2 px-1 text-note text-white/75">Il apparaît sous ton personnage, pour toute la famille.</p>
                </>
              )}
            </div>
          )}

          {step === 'compagnon' && (
            <div className="flex flex-1 flex-col">
              {jardin ? <>
                {/* le titre est déjà dans l'en-tête : sans le répéter, tout l'écran tient sans défiler (Elisa, 12 déc.) */}
                <h1 className="sr-only">Votre compagnon</h1>
                <MochiDit compact texte="Il vivra avec vous. Caressez-le, nourrissez-le, à tour de rôle !" />
              </> : <>
                <div className="mt-2"><Titre avant="Votre " mot="compagnon" /></div>
                <p className="ob-sous mt-2 text-center">À tour de rôle, nourrissez-le et jouez avec lui.</p>
              </>}
              <SalonCompagnon espece={compagnon} nom={nomCompagnon} />
              {/* tous les compagnons, en une rangée qui défile : on voit qu'il y en a d'autres (Elisa, 12 déc.) */}
              <div className="compagnon-rangee">
                <p className="compagnon-entete"><span>Choisis ton compagnon</span><span className="compagnon-glisse">{SPECIES.length} au choix <ChevronRight size={15} strokeWidth={2.6} aria-hidden="true" /></span></p>
                <RangeeCompagnons>
                  {SPECIES.map(x => (
                    <button key={x.key} type="button" aria-pressed={compagnon === x.key} onClick={() => { select(); jouer(sonCompagnon(x.key)); setCompagnon(x.key) }} className={`presse relative flex flex-col items-center rounded-groupe bg-white p-2 text-encre ${compagnon === x.key ? 'ring-[3px] ring-[#FFC94D]' : ''}`}>
                      <PetFigure pet={{species:x.key,outfit:null}} className="w-full max-w-[66px]" />
                      <span className="mt-1 text-legende font-semibold">{nomsCompagnons[x.key]?.trim() || x.prenom}</span>
                      {compagnon === x.key && <span className="absolute right-1 top-1 z-10 grid h-5 w-5 place-items-center rounded-full bg-teinte text-white shadow-[0_2px_6px_rgba(60,30,120,.35)]"><Check size={14} strokeWidth={3} /></span>}
                    </button>
                  ))}
                </RangeeCompagnons>
              </div>
              <section className="compagnon-carte mt-3 rounded-[22px] p-3.5 text-encre" style={{ background: caractere.fond }}>
                {!jardin && <h2 className="font-rond text-titre2">{nomCompagnon}</h2>}
                <p className="text-note font-bold" style={{ color: caractere.encre }}>{caractere.traits.join(' · ')}</p>
                <p className="compagnon-devise mt-0.5 text-sous">{caractere.devise}</p>
                <label htmlFor="ob-compagnon" className="sr-only">Son prénom (facultatif)</label>
                <div className="relative mt-2">
                  <input id="ob-compagnon" className="w-full rounded-[14px] bg-white py-2.5 pl-3 pr-10 text-corps font-bold text-encre outline-hidden focus:ring-2 focus:ring-teinte" maxLength={20} autoComplete="off" placeholder={`Son prénom : ${animal.prenom}`} value={nomsCompagnons[compagnon] ?? animal.prenom} onChange={e => setNomsCompagnons(n => ({...n,[compagnon]:e.target.value}))} />
                  <Pencil size={16} strokeWidth={2.4} aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 opacity-45" />
                </div>
              </section>
            </div>
          )}

          {step === 'widget' && <WidgetAccueil maison={family.trim() || 'Ta maison'} houseType={houseType} espece={compagnon} nom={nomCompagnon} />}

          {step === 'maison' && (
            <form className="flex flex-1 flex-col" noValidate onSubmit={(e) => (e.preventDefault(), validerMaison())}>
              {jardin ? <>
                <MochiDit compact texte="Choisis un nom pour votre nid. Tu peux encore changer le décor." />
                <h1 className="pm-titre mx-auto">Ta maison</h1>
              </> : <>
                <div className="mt-4"><h1 className="ob-titre text-center outline-hidden">{T.create.title}</h1></div>
                <p className="ob-sous mt-2 text-center">{T.create.description}</p>
              </>}
              {/* la maison telle qu'elle sera : le décor choisi, et son nom sur l'écriteau, à mesure qu'on l'écrit */}
              <div className="nj-decor relative mt-4 overflow-hidden rounded-[24px] bg-white p-1 shadow-[0_5px_0_rgba(36,16,110,0.3)]">
                <div key={houseType} className="maison-hop overflow-hidden rounded-groupe">
                  <House type={houseType} items={[]} phase="jour" className="h-[154px] w-full sm:h-[184px]" ratio={16 / 7.5} />
                </div>
                {/* le compagnon qui vient d'être accueilli arrive en courant devant la maison, saute de joie et reste là */}
                {!rejoint && <ArriveeCompagnon espece={compagnon} nom={nomCompagnon} />}
              </div>
              {/* la plaque de la porte (maquette « Nommer le nid », 9 déc.) : le nom s'y grave à mesure qu'on l'écrit ;
                    la toucher ouvre le clavier */}
                <button type="button" tabIndex={-1} aria-hidden="true" className={`ob-plaque ${plaqueActive ? 'ob-plaque-active' : ''}`} onClick={() => champMaison.current?.focus()}>
                  <span className="ob-plaque-clou" /><span className="ob-plaque-clou" />
                  <span className="ob-plaque-chez">Bienvenue chez</span>
                  <span key={family.trim().length} className={`ob-plaque-nom ${family.trim() ? '' : 'ob-plaque-vide'}`}>{family.trim() || 'Ta maison'}</span>
                </button>
              {/* web : le décor d'abord, juste sous l'aperçu, pour le voir changer sans faire défiler */}
              {jardin && <div className="pm-decors"><HousePicker value={houseType} onChange={setHouseType} /></div>}
              <label htmlFor="nom-maison" className="mb-1.5 mt-5 px-1 text-sous font-bold text-white">{T.create.field_label}</label>
              <div className="relative">
              <input
                id="nom-maison"
                ref={champMaison}
                onFocus={() => setPlaqueActive(true)}
                onBlur={() => setPlaqueActive(false)}
                autoComplete="off"
                enterKeyHint="done"
                className={`ob-champ ${nameError || nameTooLong ? 'shadow-[0_0_0_3px_#FF8A80,0_4px_0_3px_rgba(36,16,110,0.28)]!' : ''}`}
                placeholder={T.create.placeholder}
                maxLength={NAME_MAX}
                value={family}
                aria-invalid={!!nameError || nameTooLong}
                aria-describedby={nameError || nameTooLong || family.length > NAME_MAX - 10 ? 'nom-maison-aide' : undefined}
                onChange={(e) => {
                  setFamily(e.target.value)
                  setNameError('')
                }}
              />
              {family && (
                <button type="button" aria-label="Effacer le nom" className="ob-champ-effacer" onClick={() => (tap(), setFamily(''), setNameError(''), champMaison.current?.focus())}>
                  <X size={15} strokeWidth={3} aria-hidden="true" />
                </button>
              )}
              </div>
              {nameError || nameTooLong || family.length > NAME_MAX - 10 ? (
                <p id="nom-maison-aide" role={nameError || nameTooLong ? 'alert' : undefined} className={`mt-1.5 min-h-[20px] px-1 text-note font-semibold ${nameError || nameTooLong ? 'text-[#FFD0CC]' : 'text-white/75'}`}>
                  {nameError || (nameTooLong ? T.create.name_too_long : `${family.trim().length}/${NAME_MAX}`)}
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Des idées de nom">
                  {IDEES_NOMS(prenom).map((idee) => (
                    <button key={idee} type="button" className="ob-puce min-h-[34px]! max-w-full whitespace-normal! wrap-break-word px-3! text-[12px]!" aria-pressed={family === idee} onClick={(e) => (select(), family !== idee && petille(e.currentTarget), setFamily(idee))}>
                      {idee}
                    </button>
                  ))}
                </div>
              )}
              {!jardin && <>
                <p className="mb-0 mt-5 px-1 text-sous font-bold text-white">{T.create.decor}</p>
                <HousePicker value={houseType} onChange={setHouseType} fonce={!jardin} />
              </>}
            </form>
          )}

          {step === 'connexion' && (
            <main className="mx-auto flex w-full max-w-[390px] flex-1 flex-col px-5 pb-5 pt-5">
              {/* Panda tend la clé de la maison : un dernier geste avant d'entrer */}
              {jardin ? <Jardin type={preview && rejoint ? preview.house_type : houseType}>
                <span className="nj-habitant"><Character look={lookOf(avatar)} className="w-full"/></span>
                {!rejoint && <span className="nj-animal"><PetFigure pet={{species:compagnon,outfit:null}} className="w-full"/></span>}
              </Jardin> :
                <img src={ART.cle} alt="" draggable={false} className="ob-flotte ob-art-cle mx-auto mb-3" />}
              <h1 className="ob-titre text-center outline-hidden">Confirme ta {rejoint ? 'demande' : 'maison'}</h1>
              <p className="ob-sous mt-2 text-center">
                {rejoint ? 'Un responsable de la maison devra accepter ta demande.' : 'Tu pourras inviter tes proches dès que ta maison sera créée.'}
              </p>
              <div className="ob-confirmation mt-5 p-3">
                {jardin ? <div className="pm-bilan">
                  {rejoint && preview && <strong>{familyLabel(preview.name)}</strong>}
                  {([
                    { etape: 'prenom', titre: 'Pseudo', valeur: prenom },
                    { etape: 'anniv', titre: 'Anniversaire', valeur: `${ne.j} ${MOIS_LONGS[(ne.m ?? 1) - 1]}` },
                    { etape: 'figurine', titre: 'Personnage', valeur: <Avatar m={{ avatar, color }} size={34} ring /> },
                    ...(!rejoint ? [
                      { etape: 'compagnon', titre: 'Compagnon', valeur: nomCompagnon },
                      { etape: 'maison', titre: 'Maison', valeur: family.trim() },
                    ] as const : []),
                  ] as const).map(({ etape, titre, valeur }) => (
                    <button key={etape} type="button" disabled={busy} onClick={() => corriger(etape)}
                      aria-label={`Modifier · ${titre}${typeof valeur === 'string' ? ' · ' + valeur : ''}`}>
                      <span>{titre}</span>
                      <b>{valeur}</b>
                      <Pencil size={15} strokeWidth={2.2} aria-hidden="true"/>
                    </button>
                  ))}
                </div> : <div className="flex items-center gap-3 rounded-[17px] bg-teinte-doux p-3">
                  <Avatar m={{ avatar, color }} size={48} ring />
                  <div className="min-w-0">
                    <p className="wrap-break-word font-bold">{rejoint && preview ? familyLabel(preview.name) : family.trim()}</p>
                    <p className="mt-0.5 wrap-break-word text-note text-brume">Ton prénom · {prenom}</p>
                    {!rejoint && <p className="mt-0.5 text-note text-brume">Compagnon · {nomCompagnon} (offert)</p>}
                  </div>
                </div>}
                {submitError && <p role="alert" className="mt-3 rounded-xl bg-[#FCE8E8] p-3 text-sous font-semibold text-[#8D2132]">{submitError}</p>}
                <button type="button" className="ob-cta ob-cta-acces mt-3" onClick={() => (tap(), entrer())} disabled={busy}>
                  {busy ? (rejoint ? 'Envoi de la demande…' : T.create.loading) : rejoint ? 'Envoyer ma demande' : T.create.submit}
                  {!busy && <ChevronRight size={20} strokeWidth={2.8} aria-hidden="true" />}
                </button>
                <p className="ob-acces mt-3">
                  <LockKeyhole size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                  <span>Ton accès est lié à cet appareil et à ce navigateur.</span>
                </p>
              </div>
            </main>
          )}

          {step === 'invite' && created && (
            <div className="flex flex-1 flex-col pt-4 text-center">
              {/* la maison un peu plus petite : le titre et le code remontent */}
              {jardin ? <div className="nj-envoi" aria-hidden="true">
                <img alt="" src="./art/stickers/ballons.webp"/>
                <img alt="" src="./art/accueil/invitation.webp"/>
                <img alt="" src="./art/stickers/etoile.webp"/>
              </div> : <div className="mx-auto w-[82%] overflow-hidden rounded-[24px] bg-white p-1.5 shadow-[0_5px_0_rgba(36,16,110,0.32)]">
                <div className="maison-hop overflow-hidden rounded-[19px]"><House type={houseType} items={[]} /></div>
              </div>}
              <h1 className="ob-titre mx-auto mt-5 max-w-[340px] outline-hidden">
                {jardin && created.code ? <>Invite ta famille</> : <>Ta maison est <span className="ob-mot">prête</span> !</>}
              </h1>
              <p className="ob-sous mx-auto mt-2 max-w-[300px]">{!jardin ? T.invite.description : created.code ? 'Envoie le lien par WhatsApp ou SMS, ou donne ce code à tes proches.' : 'Tu retrouveras ton invitation dans « Notre famille », en touchant ton avatar.'}</p>
              {created.code && (
                <>
                  <button
                    onClick={(e) => void copier(created.code, e.currentTarget)}
                    className="ob-choix relative mx-auto mt-5 w-auto! justify-center! gap-3! px-5! py-3!"
                    aria-label={copie ? 'Code copié' : `Copier le code ${created.code}`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#FFF4D6] text-[#B07A00]" aria-hidden="true">
                      <KeyRound size={19} strokeWidth={2.4} />
                    </span>
                    <LettresCode code={created.code} vague={vague} className="font-rond text-[30px] font-extrabold tracking-[0.2em] text-encre" />
                    {/* copié : la coche suffit (pas de bulle verte, Elisa, 3 déc.) */}
                    {copie ? <Check size={20} strokeWidth={3} className="anim-pop text-teinte" /> : <Copy size={18} className="text-teinte" />}
                    <span className="sr-only" role="status">{copie ? 'Code copié' : ''}</span>
                  </button>
                  <p className="mx-auto mt-3 max-w-[310px] text-note font-semibold text-white/85 text-pretty">{jardin ? 'Tu valideras chaque demande dans « Notre famille ».' : T.invite.code_hint}</p>
                  <p className="mt-1 text-note font-semibold text-white/80">{T.invite.code_validite}</p>
                </>
              )}
              <div className="flex-1" />
              {created.code && <button
                type="button"
                className={jardin ? "ob-cta ob-cta-pret mt-4" : "ob-cta leger mt-3 order-1"}
                disabled={busy || partage === 'attente'}
                aria-busy={partage === 'attente'}
                onClick={async (e) => {
                  if (partageEnCours.current) return
                  const bouton = e.currentTarget
                  partageEnCours.current = true
                  tap()
                  setSubmitError('')
                  setPartage('attente')
                  try {
                    const r = await shareInvite(family.trim(), created.code, prenom)
                    if (!bouton.isConnected) return
                    if (r === 'copie') {
                      success()
                      petille(bouton)
                      setPartage('copie')
                    } else setPartage('repos')
                  } catch {
                    if (bouton.isConnected) setPartage('repos')
                  } finally {
                    partageEnCours.current = false
                  }
                }}
              >
                {partage === 'copie' ? <Check size={19} strokeWidth={3} className="anim-pop" aria-hidden="true" /> : <Share size={19} strokeWidth={2.5} aria-hidden="true" />}
                <span role="status">{partage === 'copie' ? 'Invitation copiée' : jardin ? 'Partager le lien' : T.invite.share}</span>
              </button>}

              <button
                className={jardin && created.code ? "ob-cta leger nj-entrer" : "ob-cta ob-cta-pret mt-6"}
                disabled={busy || partage === 'attente'}
                onClick={async () => {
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
                }}
              >
                <HouseIcon size={20} strokeWidth={2.5} aria-hidden="true" /> {busy ? 'Ouverture…' : T.invite.enter}
              </button>
              {submitError && <p role="alert" className="mt-3 text-sous font-bold text-[#FFD0CC]">{submitError}</p>}
              {!jardin && <p className="order-2 mt-3 text-note font-semibold text-white/75">{T.invite.later}</p>}
            </div>
          )}
        </div>
      </div>

      {pied && (
        <div className="shrink-0 px-5 pt-2" style={{ paddingBottom: step === 'maison' ? 'max(1.25rem, env(safe-area-inset-bottom))' : 'calc(var(--sab) + 16px)' }}>
          {submitError && <p role="alert" className="mb-2 text-sous font-bold text-[#FFD0CC]">{submitError}</p>}
          <button className={`ob-cta ${pied.ok ? 'ob-cta-pret' : ''}`} disabled={!pied.ok} onClick={() => (tap(), pied.go())}>
            {correction ? 'Valider la modification' : pied.label} {pied.ok && !busy && !checking && <ChevronRight size={20} strokeWidth={2.8} />}
          </button>
        </div>
      )}
    </div>
  )
}
