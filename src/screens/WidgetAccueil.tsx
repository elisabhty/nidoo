import { BatteryFull, Check, Heart, House, Info, MapPin, Signal, Wifi, X } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { surEcran } from '../components/surEcran'
import { CompagnonAnime } from '../components/clipCompagnon'
import { WidgetsSheet } from '../components/monPersonnage'
import { coeurs, petille } from '../lib/fete'
import { feel, select, success, tap } from '../lib/haptic'
import { bulle, envol, jouer } from '../lib/sons'
import { useFeuilletage } from './useFeuilletage'
import './widgetAccueil.css'

// La même famille que dans le fil. L’aperçu ne lit ni la position ni les données de la maison.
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
      <span><small>{faite ? 'C’est fait !' : 'À faire'}</small><b>Mettre à jour le planning</b></span>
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

export function WidgetAccueil({ ios, maman }: { ios: boolean; maman: CSSProperties }) {
  const [comment, setComment] = useState(false)
  const [carte, agrandir] = useState(false)
  return (
    <main className="pm-widget" onKeyDown={e => { if (e.key === 'Escape') agrandir(false) }}>
      <div className="pm-widget-demo" role="group" aria-label="Aperçu interactif des widgets Nidoo">
        <div className="pm-ecran-widgets">
          <span className="pm-telephone" aria-hidden="true">
            <span className="pm-statut"><b>18:42</b><Signal/><Wifi/><BatteryFull/></span>
          </span>
          <button type="button" className="pm-arrivee" aria-expanded={carte}
            aria-label={`Maman à la maison. Je suis bien arrivée. ${carte ? 'Réduire' : 'Agrandir'} la carte de démonstration`}
            onAnimationStart={e => {
              if (e.animationName === 'pm-notification' && !document.hidden && !comment) feel('mot')
            }}
            onClick={() => { tap(); agrandir(!carte) }}>
            <span className="pm-expediteur" style={maman}><img src="./icon-192.png" alt=""/></span>
            <span className="pm-message">
              <span><b>Maman</b><MapPin/>À la maison</span>
              Je suis bien arrivée ❤️
            </span>
            {carte && <X className="pm-replier"/>}
            <span className="pm-plan" aria-hidden="true">
              <span className="pm-repere"><House strokeWidth={2.6}/></span>
              {carte && <>
                <span className="pm-position" style={maman}><b>Maman</b></span>
                <span className="pm-position pm-position-papi"><img src={PORTRAITS.Papi} alt=""/><b>Papi</b></span>
                <span className="pm-position pm-position-tonton"><img src={PORTRAITS.Tonton} alt=""/><b>Tonton</b></span>
              </>}
            </span>
          </button>
          <div className="pm-milieu" aria-hidden={carte}>
            <Photos pause={carte || comment}/>
            <Compagnon/>
            <Tache/>
          </div>
          <Sondage/>
        </div>
      </div>
      <h1 className="pm-titre outline-hidden">Tes proches, directement<br/><span className="pm-mot">sur ton écran d’accueil.</span></h1>
      <p className="pm-aide">Essaie les widgets ! Touche la carte de Maman ou vote pour le dîner.</p>
      {ios && <button type="button" className="pm-lien" onClick={() => { tap(); setComment(true) }}>
        <Info size={17} strokeWidth={2.4} aria-hidden="true" /> Comment ajouter les widgets
      </button>}
      {/* la feuille se pose sur tout l'écran de l'appli, pas dans la page de l'accueil : elle passe devant « Continuer »
          et ne prend plus le texte centré de la page (Elisa, 14 déc.) */}
      {comment && surEcran(<WidgetsSheet accueil onClose={() => setComment(false)}/>)}
    </main>
  )
}
