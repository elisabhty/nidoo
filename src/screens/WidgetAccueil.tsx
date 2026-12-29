import { BatteryFull, CalendarDays, Check, Heart, Signal, Wifi } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { surEcran } from '../components/surEcran'
import { CompagnonAnime } from '../components/clipCompagnon'
import { Titre } from '../components/parcours'
import { WidgetsSheet } from '../components/monPersonnage'
import { coeurs, petille } from '../lib/fete'
import { feel, select, success, tap } from '../lib/haptic'
import { bulle, envol, jouer } from '../lib/sons'
import { useFeuilletage } from './useFeuilletage'
import './widgetAccueil.css'

// La même famille que dans le fil. L’aperçu ne lit pas les données de la maison.
export const PORTRAITS = {
  Papi: './art/visages/papi.webp',
  Mamie: './art/visages/mamie.webp',
  Tonton: './art/visages/tonton.webp',
}
const PHOTOS_WIDGET = [
  { de: 'Mamie', heure: '18:41', image: './art/accueil/widget-mamie.webp', description: 'Mamie et sa petite-fille en plein fou rire' },
  { de: 'Papi', heure: '18:35', image: './art/accueil/widget-papi.webp', description: 'Papi au bord de la mer avec son chien' },
  { de: 'Tonton', heure: '18:28', image: './art/accueil/widget-tonton.webp', description: 'Tonton et son bonhomme en pain d’épices' },
] as const

function Photos({ pause }: { pause: boolean }) {
  const [index, afficher] = useState(0)
  const [manuel, choisir] = useState(false)
  const n = PHOTOS_WIDGET.length
  useEffect(() => {
    if (manuel || pause || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      if (!document.hidden) afficher(i => (i + 1) % n)
    }, 4200)
    return () => window.clearInterval(timer)
  }, [manuel, pause, n])

  const { geste, clavier, clic } = useFeuilletage(pas => {
    tap()
    envol()
    choisir(true)
    afficher(i => (i + pas + n) % n)
  })
  return (
    <div className="pm-photos" role="group" aria-label="Notre photo" onKeyDown={clavier} onFocus={() => choisir(true)}>
      {PHOTOS_WIDGET.map(({ de, heure, image, description }, i) => {
        const rang = (i - index + n) % n
        return (
          <button type="button" className="pm-widget-photo" key={de} data-rang={rang}
            aria-current={rang === 0} aria-label={rang ? `Voir la photo de ${de}` : `${description}. Voir la photo suivante`}
            {...geste} onClick={e => clic(e, rang || 1)}>
            <img src={image} alt="" draggable={false}/>
            <span className="pm-widget-signature">
              <img src={PORTRAITS[de]} alt="" draggable={false}/>
              <span><b>{de}</b>{heure}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

function Compagnon() {
  const [friandises, donner] = useState(0)
  const amour = 12 + 3 * friandises
  return (
    <button type="button" className="pm-moka" aria-label={`Donner une friandise à Moka, ${amour} cœurs`}
      onClick={e => {
        tap()
        jouer('chat', 0.6)
        coeurs(e.currentTarget, 5)
        donner(n => n + 1)
      }}>
      <span className="pm-amour" key={amour}><Heart fill="currentColor"/>{amour}</span>
      <CompagnonAnime espece="chat" joue={friandises} className="pm-chat"/>
      <b>Moka</b>
      <img className="pm-friandise" src="./art/shop-friandises.webp" alt=""/>
    </button>
  )
}

function Tache() {
  const [faite, cocher] = useState(false)
  return (
    <button type="button" className="pm-tache" aria-pressed={faite} aria-label="Mettre à jour le planning"
      onClick={e => {
        cocher(!faite)
        if (faite) select()
        else {
          success()
          jouer('choix', 0.5)
          petille(e.currentTarget)
        }
      }}>
      <span className="pm-case">{faite && <Check strokeWidth={3.5}/>}</span>
      <span><small>{faite ? 'C’est fait !' : 'À faire'}</small><b><span>Mettre à jour le planning</span></b></span>
    </button>
  )
}

const PLATS = [{ nom: 'Pizza', image: 'pizza' }, { nom: 'Pâtes', image: 'pates' }]

function Sondage() {
  const [choix, voter] = useState<number | null>(null)
  // Les votes de la famille restent distincts du tien, même si tu changes d’avis.
  const [dernierVote, recevoir] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (dernierVote) return
    const t = window.setTimeout(() => recevoir(true), 2700)
    return () => window.clearTimeout(t)
  }, [dernierVote])
  const votes = [dernierVote ? 3 : 2, 2]
  if (choix !== null) votes[choix]++
  const total = votes[0] + votes[1]
  return (
    <div className="pm-sondage" role="group" aria-label="Sondage pour le dîner">
      <div className="pm-question">
        <b>On mange quoi ce soir ?</b>
        <span className="pm-votants">
          <img src={PORTRAITS.Mamie} alt=""/><img src={PORTRAITS.Papi} alt=""/>
          {dernierVote && <img src={PORTRAITS.Tonton} alt=""/>}
        </span>
        <span className="pm-total" aria-live="polite">{total} votes</span>
      </div>
      {PLATS.map(({ nom, image }, i) => (
        <button key={nom} type="button" aria-pressed={choix === i} aria-label={`${nom}, ${votes[i]} votes`}
          onClick={e => {
            if (choix === i) return
            voter(i)
            select()
            bulle('envoi')
            petille(e.currentTarget)
          }}>
          <span className="pm-jauge" style={{ width: `${100 * votes[i] / total}%` }}/>
          <img src={`./art/courses/${image}.webp`} alt=""/>{nom}
          {choix === i && <Check strokeWidth={3.2}/>}
          <span className="pm-score" key={votes[i]}>{votes[i]}</span>
        </button>
      ))}
    </div>
  )
}

/** Un rappel fictif qui se manifeste après les autres widgets ; un toucher rejoue le rappel, sans créer d’événement. */
function RappelAgenda() {
  const [rappel, rejouer] = useState(0)
  return (
    <button type="button" className="pm-rdv" data-rejoue={rappel > 0 || undefined}
      onClick={() => { tap(); rejouer(n => n + 1) }}>
      <span key={`icone-${rappel}`} className="pm-rdv-icone" aria-hidden="true"><CalendarDays/></span>
      <b>RDV dentiste</b>
      <span key={`jour-${rappel}`} className="pm-rdv-jour">Demain</span>
    </button>
  )
}

/** `aide` : la feuille « Comment les ajouter » (le lien sous le bouton, sur l'iPhone). */
export function WidgetAccueil({ maman, aide, fermerAide }: { maman: CSSProperties; aide: boolean; fermerAide: () => void }) {
  // Maman pense à toi : on lui répond d'un toucher (une carte des proches était ici ; partie le 25 déc.)
  const [repondu, repondre] = useState(0)
  return (
    <>
    <div className="pc-scene pm-scene">
      <div className="pm-widget-demo" role="group" aria-label="Aperçu interactif des widgets Nidoo">
        <div className="pm-ecran-widgets">
          <span className="pm-telephone" aria-hidden="true">
            <span className="pm-statut"><b>18:42</b><Signal/><Wifi/><BatteryFull/></span>
          </span>
          <button type="button" className="pm-arrivee"
            aria-label={repondu ? 'Bisou envoyé à Maman. En envoyer un autre' : 'Maman pense à toi : un gros câlin avant la réunion. Lui envoyer un bisou'}
            onAnimationStart={e => {
              if (e.animationName === 'pm-notification' && !document.hidden && !aide) feel('mot')
            }}
            onClick={e => {
              tap()
              coeurs(e.currentTarget, 6)
              if (!repondu) bulle('envoi')
              repondre(n => n + 1)
            }}>
            <span className="pm-expediteur" style={maman}><img src="./icon-192.png" alt=""/></span>
            <span className="pm-message" aria-live="polite">
              <span><b>Maman</b>{repondu ? <><Check/>Bisou envoyé</> : <><Heart fill="currentColor"/>pense à toi</>}</span>
              {repondu ? 'Elle va sourire !' : 'Un gros câlin 💜'}
            </span>
            <img key={repondu} className="pm-geste" src={`./art/geste-${repondu ? 'bisou' : 'calin'}.webp`} alt="" draggable={false}/>
          </button>
          <div className="pm-milieu">
            <Photos pause={aide}/>
            <Compagnon/>
            <Tache/>
          </div>
          <Sondage/>
          <RappelAgenda/>
        </div>
      </div>
    </div>
      <Titre sous="Essaie-⁠les ! Réponds à Maman, ou vote pour le dîner.">Tes proches, directement sur ton écran d’accueil.</Titre>
      {/* la feuille se pose sur tout l'écran de l'appli, pas dans la page de l'accueil : elle passe devant « Continuer »
          et ne prend plus le texte centré de la page (Elisa, 14 déc.) */}
      {aide && surEcran(<WidgetsSheet accueil onClose={fermerAide}/>)}
    </>
  )
}
