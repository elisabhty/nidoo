import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, KeyRound, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { Character } from '../components/Character'
import { ditChez } from '../components/ileNid'
import { Titre } from '../components/parcours'
import { MOODS } from '../lib/data'
import { confettis, humeurEnVol } from '../lib/fete'
import { select, tap } from '../lib/haptic'
import { lookOf } from '../lib/look'
import './bienvenue.css'

const mouvementReduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Accueil = { rejoindre: () => void }

// Retour sur le canapé à la fin du montage de 16 s.
const DEBUT_CALIN = 11.68

// Elisa, 14 déc. : « Ceux qui comptent, toujours près de vous », et dessous un verbe qui s'écrit, s'efface et laisse
// la place au suivant (Organisez, Partagez, Profitez) devant « ensemble. », qui ne bouge pas. Le dernier reste.
const SLOGAN = 'Ceux qui comptent,\ntoujours près de vous.'
const VERBES = ['Organisez', 'Partagez', 'Profitez']
const SOUS_TITRE = 'Organisez, partagez, profitez ensemble.'

function Slogan({ fixe }: { fixe: boolean }) {
  const [tape, ecrire] = useState(fixe ? SLOGAN.length : 0)
  const titreFini = tape === SLOGAN.length
  useEffect(() => {
    if (fixe || titreFini) return
    const pause = tape === 0 || SLOGAN[tape - 1] === '\n' || SLOGAN[tape - 1] === ','
    const t = window.setTimeout(() => ecrire(n => n + 1), pause ? 240 : 62)
    return () => window.clearTimeout(t)
  }, [fixe, tape, titreFini])

  // le verbe : il s'écrit, reste un instant, s'efface lettre à lettre (plus vite), puis le suivant s'écrit
  const [verbe, avancer] = useState({ mot: 0, n: 0, efface: false })
  useEffect(() => {
    if (fixe || !titreFini) return
    const mot = VERBES[verbe.mot]
    const dernier = verbe.mot === VERBES.length - 1
    let attente: number
    let suite: typeof verbe
    if (!verbe.efface && verbe.n < mot.length) {
      attente = verbe.n ? 62 : verbe.mot ? 90 : 520
      suite = { ...verbe, n: verbe.n + 1 }
    } else if (!verbe.efface) {
      if (dernier) return
      attente = 1050
      suite = { ...verbe, efface: true }
    } else if (verbe.n > 0) {
      attente = 34
      suite = { ...verbe, n: verbe.n - 1 }
    } else {
      attente = 260
      suite = { mot: verbe.mot + 1, n: 0, efface: false }
    }
    const t = window.setTimeout(() => avancer(suite), attente)
    return () => window.clearTimeout(t)
  }, [fixe, titreFini, verbe])

  // la place du verbe prend la largeur du mot à venir, en glissant : « ensemble. » reste immobile pendant qu'on tape
  const gabarit = useRef<HTMLSpanElement>(null)
  const [largeur, mesurer] = useState<number>()
  useLayoutEffect(() => {
    const mesure = () => { if (gabarit.current) mesurer(gabarit.current.getBoundingClientRect().width) }
    mesure()
    void document.fonts?.ready.then(mesure)
  }, [verbe.mot])

  const index = fixe ? SLOGAN.length : tape
  const curseur = !fixe && !titreFini && <span className="cinema-curseur"/>
  // Elisa, 14 déc. : « le texte au début saute ». Une ligne centrée qui grandit lettre à lettre se recentre à chaque
  // lettre. Chaque ligne est donc posée en entier dès le début, la fin encore cachée (elle garde sa place) : les
  // lettres apparaissent là où elles resteront, rien ne bouge.
  const lignes = SLOGAN.split('\n')
  return <>
    <h1 aria-label="Ceux qui comptent, toujours près de vous.">
      <span aria-hidden="true">{lignes.map((l, i) => {
        const debut = lignes.slice(0, i).reduce((n, x) => n + x.length + 1, 0)
        const n = Math.max(0, Math.min(l.length, index - debut))
        const ici = index >= debut && (i === lignes.length - 1 || index <= debut + l.length)
        return <Fragment key={i}>{i > 0 && <br/>}{l.slice(0, n)}{ici && curseur}<span className="cinema-a-venir">{l.slice(n)}</span></Fragment>
      })}</span>
    </h1>
    <p className="cinema-sous-titre" style={{ opacity: fixe || titreFini ? 1 : 0 }}>
      {fixe ? SOUS_TITRE : <>
        <span className="sr-only">{SOUS_TITRE}</span>
        <span aria-hidden="true">
          <span ref={gabarit} className="cinema-gabarit">{VERBES[verbe.mot]}</span>
          <span className="cinema-verbe" style={{ width: largeur }}>{VERBES[verbe.mot].slice(0, verbe.n) || '\u200b'}<span className="cinema-curseur"/></span>
          {'\u00a0'}ensemble.
        </span>
      </>}
    </p>
  </>
}

// Le son du film est indépendant des petits sons du parcours.
// Elisa, 14 déc. : le son est mis d'office (l'appli iPhone lit le film avec le son sans attendre un toucher ;
// Safari peut le refuser, le film part alors muet). Le film ne démarre pas à la seconde où l'appli s'ouvre : l'attente
// se passe sur l'écran de chargement (src/App.tsx), plus sur l'image arrêtée du film (Elisa, 14 déc. : « il y a l'image
// de la fille ») ; ici, juste le temps que l'écran arrive en fondu. « Revoir le film » le relance sans attendre.
export function IntroVideo({ commencer, rejoindre, dejaCompte, attendre = 450 }: Accueil & {
  commencer: () => void; attendre?: number
  /** il a déjà une maison, reliée à Apple ou Google (l'appli iPhone) */ dejaCompte?: () => void
}) {
  const film = useRef<HTMLVideoElement>(null)
  const [lecture, lire] = useState(false)
  const [son, entendre] = useState(true)
  const [sonBloque, indiquerBlocage] = useState(false)
  const enAttente = useRef(attendre > 0)
  const [attente, patienter] = useState(attendre > 0)
  const depart = useRef(0)
  const sansAttendre = () => {
    window.clearTimeout(depart.current)
    enAttente.current = false
    patienter(false)
  }
  const [indisponible, signaler] = useState(false)
  const [calme, reduire] = useState(mouvementReduit)
  const [image, afficherImage] = useState(false)
  const [phase, placer] = useState<'debut' | 'milieu' | 'fin'>('debut')
  const souhaite = useRef(!calme)
  const [tour, recommencer] = useState(0)

  // Safari peut refuser la lecture avec son. L'affiche reste devant son bouton natif
  // tant qu'aucune image ne joue. Un toucher sur l'image relance le film.
  const lancer = () => {
    const v = film.current
    if (!v || document.hidden || !souhaite.current || enAttente.current) return
    void v.play().catch(() => {
      if (film.current !== v || !souhaite.current || document.hidden || !v.paused) return
      if (!v.muted) {
        v.muted = true
        entendre(false)
        indiquerBlocage(true)
        void v.play().catch(() => lire(false))
      }
    })
  }
  useEffect(() => {
    const v = film.current!
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const preference = () => {
      reduire(media.matches)
      souhaite.current = !media.matches
      if (media.matches) v.pause()
      else lancer()
    }
    const visibilite = () => { if (document.hidden) v.pause(); else if (v.paused) lancer() }
    const retour = (e: PageTransitionEvent) => {
      if (e.persisted && souhaite.current) { v.currentTime = 0; lancer() }
    }
    if (enAttente.current) depart.current = window.setTimeout(() => { sansAttendre(); lancer() }, attendre)
    else lancer()
    media.addEventListener('change', preference)
    document.addEventListener('visibilitychange', visibilite)
    window.addEventListener('pageshow', retour)
    return () => {
      window.clearTimeout(depart.current)
      v.pause()
      media.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', visibilite)
      window.removeEventListener('pageshow', retour)
    }
  }, [])

  // pendant les 2 s d'attente, le film est « en route » : le bouton montre Pause, et le toucher annule le départ
  const enRoute = lecture || (attente && souhaite.current)
  const lecturePause = () => {
    const v = film.current!
    tap()
    const partait = !v.paused || (enAttente.current && souhaite.current)
    sansAttendre()
    souhaite.current = !partait
    if (souhaite.current) lancer()
    else v.pause()
  }
  const basculerSon = () => {
    const v = film.current!
    tap()
    v.muted = !v.muted
    entendre(!v.muted)
    indiquerBlocage(false)
    if (!v.muted) {
      // Rejouer le début avec le son une seule fois si la lecture automatique a été bloquée.
      if (sonBloque) v.currentTime = 0
      if (souhaite.current) lancer()
    }
  }
  const quitter = (suite: () => void) => {
    souhaite.current = false
    film.current?.pause()
    tap()
    suite()
  }

  return <main className="entree cinema" data-phase={phase} onClick={e => {
    if (!indisponible && film.current?.paused && !enRoute && !(e.target as Element).closest('button')) lecturePause()
  }}>
    <video ref={film} className="cinema-film" src="./video/nidoo-intro.mp4?v=ensemble-16" poster="./video/nidoo-intro.jpg"
      style={{ opacity: image && !indisponible ? 1 : 0 }} disablePictureInPicture disableRemotePlayback controls={false}
      muted={!son} playsInline loop preload={calme ? 'none' : 'auto'} aria-hidden="true"
      onCanPlay={() => { if (film.current?.paused) lancer() }}
      onPlaying={() => { afficherImage(true); lire(true) }} onPause={() => lire(false)} onError={() => signaler(true)}
      onVolumeChange={e => entendre(!e.currentTarget.muted)}
      onTimeUpdate={e => {
        const t = e.currentTarget.currentTime
        if (phase === 'fin' && t < 1.4) recommencer(n => n + 1)
        placer(t < 1.4 ? 'debut' : t < DEBUT_CALIN ? 'milieu' : 'fin')
      }}/>
    <div className="cinema-voile" aria-hidden="true"/>
    <div className="entree-page">
      <header className="entree-outils">
        {!indisponible && <button type="button" onClick={lecturePause} aria-label={enRoute ? 'Mettre le film en pause' : 'Lire le film'}>
          {enRoute ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}
        </button>}
        <img className={phase === 'debut' ? 'cinema-logo' : 'cinema-logo compact'} src="./art/accueil/nidoo.svg" alt="Nidoo"/>
        {!indisponible && <button type="button" className={sonBloque && !son ? 'cinema-son' : undefined} onClick={basculerSon} aria-pressed={son} aria-label={son ? 'Couper le son du film' : 'Activer le son du film'}>
          {son ? <Volume2/> : <VolumeX/>}
          {sonBloque && !son && <span>Activer<span> le son</span></span>}
        </button>}
      </header>
      <section className="entree-actions">
        <div className="cinema-message">
          <div className="cinema-slogan"><Slogan key={tour} fixe={calme || indisponible}/></div>
          <img className="cinema-signature" src="./art/accueil/nidoo.svg" alt=""/>
        </div>
        {/* le même bouton, au même endroit, que sur toutes les pages qui suivent (components/parcours.css) */}
        <button type="button" className="pc-suite" onClick={() => quitter(commencer)}>Commencer <ArrowRight/></button>
        <span className="pc-second"><button type="button" className="pc-lien" onClick={() => quitter(rejoindre)}><KeyRound/> J’ai un code d’invitation</button></span>
        {dejaCompte && <span className="pc-second cinema-deja"><button type="button" className="pc-lien" onClick={() => quitter(dejaCompte)}>J’ai déjà un compte</button></span>}
      </section>
    </div>
  </main>
}

// Elisa, 14 déc. : « avant cette page il n'y a pas de chargement, on passe d'une page à une autre à une vitesse
// folle ». La maison se crée en un instant sur le serveur ; l'écran « On prépare ta maison » reste donc le temps de
// trois petites étapes qui se cochent l'une après l'autre (les volets, les lumières, le compagnon qui s'installe),
// puis les habitants arrivent. Onboarding attend DUREE_PREPARATION avant de révéler la maison.
const ETAPE_MS = 1150
export const DUREE_PREPARATION = 3 * ETAPE_MS + 450

export function Preparation({ compagnon }: { compagnon: string }) {
  const etapes = ['On ouvre les volets', 'On allume les lumières', `${compagnon} s’installe`]
  const [faites, cocher] = useState(0)
  useEffect(() => {
    if (faites >= etapes.length) return
    const t = window.setTimeout(() => { select(); cocher(n => n + 1) }, ETAPE_MS)
    return () => window.clearTimeout(t)
  }, [faites, etapes.length])
  return <>
    <span className="sr-only" role="status">{etapes[Math.min(faites, etapes.length - 1)]}</span>
    <ol className="pc-etapes" aria-hidden="true">
      {etapes.map((e, i) => (
        <li key={e} data-etat={i < faites ? 'fait' : i === faites ? 'en-cours' : 'a-venir'}>
          <i>{i < faites && <Check/>}</i>{e}
        </li>
      ))}
    </ol>
  </>
}

/** La maison est prête : ses habitants arrivent sur l'île, et on dit son nom. */
export function BienvenueChez({ nom, compagnon }: { nom: string; compagnon: string }) {
  useEffect(() => {
    const t = window.setTimeout(() => confettis(), 460)
    return () => window.clearTimeout(t)
  }, [])
  return <Titre sous={`Toi et ${compagnon} êtes chez vous.`}>{ditChez(nom) ? 'Bienvenue' : 'Bienvenue chez'}<br/><em>{nom}</em></Titre>
}

const HUMEURS = ['heureux', 'serein', 'motive', 'bof', 'fatigue', 'chagrin']

/** L'humeur du jour : mon personnage y pense, et la bulle change avec ce qu'on choisit. */
export function Humeur({ prenom, avatar, humeur, choisir, attente }: { prenom: string; avatar: string; humeur: string; choisir: (h: string) => void; attente: boolean }) {
  return <>
    <Titre sous="Ta famille la verra, si tu la partages.">{prenom}, comment tu te sens ?</Titre>
    <div className="pc-scene" aria-hidden="true">
      <div className="pc-portrait">
        <i className="pc-halo"/>
        <i className="pc-ombre"/>
        <span className="pc-perso relative block h-full"><Character look={lookOf(avatar)} className="h-full"/></span>
        <span className="pc-pensee"><img key={humeur} src={humeur ? `./art/humeur-${humeur}.webp` : './art/picto-message.webp'} alt=""/></span>
      </div>
    </div>
    <div className="pc-humeurs" role="group" aria-label="Ton humeur">
      {MOODS.filter(m => HUMEURS.includes(m.key)).map(m => (
        <button key={m.key} type="button" disabled={attente} aria-pressed={humeur === m.key} onClick={e => { tap(); choisir(m.key); humeurEnVol(e.currentTarget, m.key, 4) }}>
          <img alt="" src={`./art/humeur-${m.key}.webp`}/>{m.label}
        </button>
      ))}
    </div>
  </>
}
