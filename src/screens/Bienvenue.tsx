import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, KeyRound, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { Character } from '../components/Character'
import { Titre } from '../components/parcours'
import { Avatar } from '../components/ui'
import { MOODS } from '../lib/data'
import { elideDe } from '../lib/elision'
import { useInvitationEnfant } from '../lib/enfantRecu'
import { confettis, humeurEnVol } from '../lib/fete'
import { tap } from '../lib/haptic'
import type { Dernier } from '../lib/dernierCompte'
import { lookOf } from '../lib/look'
import { bienvenueA, familyLabel } from '../lib/util'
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

  // le verbe : ses lettres s'allument une à une, il reste un instant, puis s'envole pendant que le suivant arrive dessous.
  // Elisa, 23 déc. : écrit lettre à lettre, il laissait un trou devant « ensemble. » (« Pro        ensemble. ») ; la fin du
  // mot est maintenant là dès le début, en transparence.
  const [verbe, avancer] = useState({ mot: 0, n: 0 })
  useEffect(() => {
    if (fixe || !titreFini) return
    const ecrit = verbe.n === VERBES[verbe.mot].length
    if (ecrit && verbe.mot === VERBES.length - 1) return
    const t = window.setTimeout(() => avancer(ecrit ? { mot: verbe.mot + 1, n: 0 } : { ...verbe, n: verbe.n + 1 }), ecrit ? 1050 : verbe.n ? 62 : verbe.mot ? 320 : 520)
    return () => window.clearTimeout(t)
  }, [fixe, titreFini, verbe])

  // la place du verbe prend la largeur du mot à venir, en glissant : « ensemble. » reste immobile pendant qu'il s'allume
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
          <span className="cinema-verbe" style={{ width: largeur }}>{verbe.mot > 0 && <b key={`part-${verbe.mot}`}>{VERBES[verbe.mot - 1]}</b>}<span key={verbe.mot}>{[...VERBES[verbe.mot]].map((l, i) => <i key={i} data-la={i < verbe.n || undefined}>{l}</i>)}</span></span>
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
export function IntroVideo({ commencer, rejoindre, dejaCompte, dernier, attendre = 450 }: Accueil & {
  commencer: () => void; attendre?: number
  /** il a déjà une maison, reliée à Apple ou Google (l'appli iPhone) */ dejaCompte?: () => void
  /** ce téléphone y habitait, et s'est déconnecté : on l'accueille par son nom */ dernier?: Dernier | null
}) {
  const film = useRef<HTMLVideoElement>(null)
  /** l'autre parent d'un enfant l'a envoyé ici : on le lui dit tout de suite (Elisa, 24 déc.) */
  const invite = useInvitationEnfant()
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
        {invite && <div className="cinema-invite" role="status">
          <Avatar m={invite.fiche} size={46} ring />
          <p><b>{invite.de} t’invite à partager le planning {elideDe(invite.noms)}</b>{dernier && dejaCompte ? 'Rentre chez toi : il t’y attend.' : 'Crée ta maison : il t’y attendra.'}</p>
        </div>}
        {/* le même bouton, au même endroit, que sur toutes les pages qui suivent (components/parcours.css) */}
        {dernier && dejaCompte ? <>
          <button type="button" className="pc-suite cinema-retour" onClick={() => quitter(dejaCompte)}>
            {dernier.avatar && <Avatar m={{ avatar: dernier.avatar, color: 'lavande' }} size={36} ring />}
            <span>Rentrer chez moi<small>« {familyLabel(dernier.maison!)} »</small></span>
            <ArrowRight/>
          </button>
          <span className="pc-second cinema-deux"><button type="button" className="pc-lien" onClick={() => quitter(commencer)}>Nouvelle maison</button><button type="button" className="pc-lien" onClick={() => quitter(rejoindre)}>J’ai un code</button></span>
        </> : <>
          <button type="button" className="pc-suite" onClick={() => quitter(commencer)}>Commencer <ArrowRight/></button>
          <span className="pc-second"><button type="button" className="pc-lien" onClick={() => quitter(rejoindre)}><KeyRound/> J’ai un code d’invitation</button></span>
          {dejaCompte && <span className="pc-second cinema-deja"><button type="button" className="pc-lien" onClick={() => quitter(dejaCompte)}>J’ai déjà un compte</button></span>}
        </>}
      </section>
    </div>
  </main>
}

/** La maison est prête : ses habitants arrivent sur l'île, et on dit son nom. */
export function BienvenueChez({ nom, compagnon, deja = false }: { nom: string; compagnon: string; /** on y revient : pas de confettis une deuxième fois */ deja?: boolean }) {
  useEffect(() => {
    if (deja) return
    const t = window.setTimeout(() => confettis(), 460)
    return () => window.clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <Titre sous={`Toi et ${compagnon} êtes chez vous.`}>{bienvenueA(nom)}<br/><em>{nom}</em></Titre>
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
