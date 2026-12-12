import { useChampAccueil } from '../lib/useChampAccueil'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, KeyRound, LockKeyhole, UsersRound, Check, Play, Volume2, VolumeX } from 'lucide-react'
import { clipPanda, ClipPandaJoue } from '../components/clipPanda'
import { coeurs, confettis, humeurEnVol } from '../lib/fete'
import { PetFigure } from '../components/pet'
import { MochiDit } from './ProfilJardin'
import { MOODS } from '../lib/data'
import { tap, success } from '../lib/haptic'
import { useStore } from '../lib/store'
import { Character } from '../components/Character'
import { lookOf } from '../lib/look'
import type { HouseType } from '../lib/types'
import '@fontsource-variable/fredoka'
import '@fontsource-variable/nunito'
import './introFamille.css'

// Le poster provient de la première image du même film. Le cadre comprend les pattes,
// les oreilles et la queue pendant tout le tour, sans recalculer la taille du personnage.
function cadrer(nom: 'victoire' | 'anniv') {
  const film = clipPanda(nom)
  return film && { ...film, dessin: [0, 0, 1, 1] as [number, number, number, number] }
}
const danse = cadrer('victoire')
const bougies = cadrer('anniv')

export function PandaJardin({ anniversaire = false }: { anniversaire?: boolean }) {
  const pleinCadre = anniversaire ? bougies : danse
  const [phase, setPhase] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'fixe' : 'charge')
  return <button type="button" className={anniversaire ? 'nid-ami nj-bougies' : 'nid-ami'} aria-label="Envoyer des cœurs à Panda"
    onClick={e => { tap(); coeurs(e.currentTarget, 6) }}>
    <img alt="" src={anniversaire ? './art/panda-bougies.webp' : './art/panda-jardin.webp'} style={{ visibility: phase === 'film' ? 'hidden' : 'visible' }}/>
    {pleinCadre && phase !== 'fixe' && <ClipPandaJoue clip={pleinCadre} boucleContinue
      onDebut={() => setPhase('film')} onFondu={() => {}} onFin={() => setPhase('fixe')}/>}
  </button>
}

export function Jardin({ type, children }: { type: HouseType; children?: ReactNode }) {
  return <div className="nid-jardin">
    <img alt="" className="nid-air" src="./art/deco-montgolfiere.webp"/>
    <img alt="" className="nid-nuage" src="./art/stickers/nuage.webp"/>
    <img alt="" className="nid-arbre" src="./art/deco-arbre.webp"/>
    <img alt="" className="nid-foyer" src={`./art/maison-${type}.webp`}/>
    <img alt="" className="nid-fleurs" src="./art/stickers/fleurs.webp"/>
    <span aria-hidden="true" className="nid-papillon"><i/><i/></span>
    {children ?? <PandaJardin/>}
  </div>
}

function Illustration({ mission, avatar, humeur, saisi }: {
  mission: boolean; avatar:string; humeur: string; saisi: boolean
}) {
  return <div key={String(mission)} className="nj-illustration" aria-hidden="true">
    {mission ? <>
      <img className="nj-note" src="./art/picto-missions.webp" alt=""/>
      <span className="nj-prive-icone" key={String(saisi)}>{saisi ? <Check/> : <LockKeyhole/>}</span>
    </> : <>
      <Character look={lookOf(avatar)} className="nj-portrait"/>
      <img className="nj-bulle" key={humeur} src={humeur ? `./art/humeur-${humeur}.webp` : './art/picto-message.webp'} alt=""/>
    </>}
  </div>
}

/** Le tout premier écran : le film Nidoo en plein écran, le slogan, « Commencer ». Sans le son au départ
 *  (les navigateurs ne lancent une vidéo seule que muette) ; un bouton le met. */
// Le slogan se tape lettre à lettre sur le film. Le logo Nidoo y apparaît en bas vers la fin (de 9,9 s au
// bout) : le slogan s'efface juste avant, puis se retape quand le film recommence.
const SLOGAN = 'Ensemble,\nmême de loin.'
const LOGO_FIN = 9.5
const LETTRE_MS = 62

export function IntroVideo({ commencer }: { commencer: () => void }) {
  const film = useRef<HTMLVideoElement>(null)
  const [son, setSon] = useState(false)
  const calme = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [tape, setTape] = useState(calme ? SLOGAN.length : 0)
  const [cache, setCache] = useState(false)
  const [tour, setTour] = useState(0)
  // l'iPhone peut refuser de lancer le film tout seul (économie d'énergie) : il part alors au premier toucher
  const [bloque, setBloque] = useState(false)
  const sonVoulu = useRef(false)
  const lancer = (depuisLeDebut = false) => {
    const v = film.current
    if (!v) return
    if (depuisLeDebut) { try { v.currentTime = 0 } catch { /* pas encore chargé */ } }
    v.muted = !sonVoulu.current
    v.play().then(() => setBloque(false)).catch(() => {
      // le son refusé : on relance sans le son plutôt que de rester arrêté
      if (!v.muted) {
        sonVoulu.current = false
        setSon(false)
        v.muted = true
        v.play().then(() => setBloque(false)).catch(() => setBloque(true))
      } else setBloque(true)
    })
  }
  useEffect(() => {
    const v = film.current
    if (!v) return
    lancer(true)
    // une lecture qui ne part pas sans rien dire (ni refus, ni image) : on propose le bouton
    const filet = window.setTimeout(() => { if (v.paused) setBloque(true) }, 1800)
    // le film suivi à chaque image : effacer avant le logo, retaper à chaque boucle
    let avant = 0
    let image = 0
    const suivre = () => {
      const t = v.currentTime
      if (t + 1 < avant) { setTour((n) => n + 1); setCache(false) }
      else if (t >= LOGO_FIN) setCache(true)
      avant = t
      image = requestAnimationFrame(suivre)
    }
    image = requestAnimationFrame(suivre)
    const enRoute = () => setBloque(false)
    // une pause imposée (appel, autre onglet, retour sur la page) : on reprend dès que l'écran revient
    const reprendre = () => { if (document.visibilityState === 'visible' && v.paused) lancer() }
    const pause = () => { if (document.visibilityState === 'visible') window.setTimeout(() => { if (v.paused && film.current) lancer() }, 400) }
    const retour = (e: PageTransitionEvent) => { if (e.persisted) lancer(true) }
    v.addEventListener('playing', enRoute)
    v.addEventListener('pause', pause)
    v.addEventListener('canplay', reprendre)
    document.addEventListener('visibilitychange', reprendre)
    window.addEventListener('pageshow', retour)
    return () => {
      window.clearTimeout(filet)
      cancelAnimationFrame(image)
      v.removeEventListener('playing', enRoute)
      v.removeEventListener('pause', pause)
      v.removeEventListener('canplay', reprendre)
      document.removeEventListener('visibilitychange', reprendre)
      window.removeEventListener('pageshow', retour)
    }
  }, [])
  useEffect(() => {
    if (calme) return
    setTape(0)
    let n = 0
    let minuteur = 0
    const depart = window.setTimeout(function lettre() {
      n++
      setTape(n)
      if (n < SLOGAN.length) minuteur = window.setTimeout(lettre, SLOGAN[n - 1] === '\n' || SLOGAN[n - 1] === ',' ? LETTRE_MS * 4 : LETTRE_MS)
    }, tour ? 350 : 700)
    return () => { window.clearTimeout(depart); window.clearTimeout(minuteur) }
  }, [tour])
  const basculer = () => {
    tap()
    sonVoulu.current = !son
    setSon(!son)
    // mettre le son : le film repart du début, pour l'entendre en entier
    lancer(!son)
  }
  const fini = tape >= SLOGAN.length
  // seules les lettres tapées s'affichent, chaque ligne centrée : la barre suit le texte ; les deux lignes
  // gardent leur hauteur dès le début (rien ne saute)
  const curseur = <span key="curseur" className={fini ? 'pm-curseur pm-curseur-attend' : 'pm-curseur'}/>
  let reste = tape
  const lettres: ReactNode[] = []
  SLOGAN.split('\n').forEach((ligne, i, lignes) => {
    const vu = ligne.slice(0, Math.max(0, reste))
    const ici = reste >= 0 && (reste <= ligne.length || i === lignes.length - 1)
    lettres.push(<span key={i} className="pm-film-ligne">{vu || '\u200b'}{ici && curseur}</span>)
    reste = ici ? -1 : reste - ligne.length - 1
  })
  return <main className="pm-film" onClick={(e) => { if (!(e.target as HTMLElement).closest('button') && film.current?.paused) lancer(bloque) }}>
    <video ref={film} className={bloque ? 'pm-film-video pm-film-attente' : 'pm-film-video'} src="./video/nidoo-intro.mp4" poster="./video/nidoo-intro.jpg"
      autoPlay muted playsInline loop preload="auto" disablePictureInPicture disableRemotePlayback controls={false} aria-hidden="true"/>
    {/* lecture bloquée : la vidéo s'efface (et le bouton ▶ que Safari pose dessus), l'image de début la remplace */}
    {bloque && <img className="pm-film-video" src="./video/nidoo-intro.jpg" alt="" aria-hidden="true"/>}
    <div className="pm-film-voile" aria-hidden="true"/>
    {bloque && <button type="button" className="pm-film-lire" onClick={() => { tap(); lancer(true) }} aria-label="Lancer le film">
      <Play size={30} fill="currentColor" aria-hidden="true"/>
    </button>}
    <button type="button" className="pm-film-son" onClick={basculer} aria-pressed={son} aria-label={son ? 'Couper le son de la vidéo' : 'Mettre le son de la vidéo'}>
      {son ? <Volume2 size={20} strokeWidth={2.4} aria-hidden="true"/> : <VolumeX size={20} strokeWidth={2.4} aria-hidden="true"/>}
    </button>
    <section className="pm-film-bas">
      <div className={cache ? 'pm-film-slogan pm-film-cache' : 'pm-film-slogan'}>
        <h1 aria-label="Ensemble, même de loin."><span aria-hidden="true">{lettres}</span></h1>
        <p className={fini ? 'pm-film-sous pm-film-vu' : 'pm-film-sous'}>La maison de toute ta famille.</p>
      </div>
      <button type="button" className="pm-film-go" onClick={() => { film.current?.pause(); tap(); commencer() }}>
        Commencer <ArrowRight size={20} aria-hidden="true"/>
      </button>
    </section>
  </main>
}

/** Mochi qui dépasse d'un banc de nuages : sur l'accueil et pendant la construction de la maison. */
export function MochiNuage({ dort = false }: { dort?: boolean }) {
  return <div className={dort ? 'pm-coucou pm-coucou-calme' : 'pm-coucou'} aria-hidden="true">
    <img className="pm-coucou-mochi" src="./art/panda-jardin.webp" alt="" draggable={false}/>
    <div className="pm-nuages"><i/><i/><i/><i/><i/><i/><i/></div>
  </div>
}

export function IntroFamille({ creer, rejoindre }: { creer: () => void; rejoindre: () => void }) {
  return <main className="nid-debut pm-accueil">
    <div className="pm-ciel">
      <header className="pm-accueil-haut">
        <span className="pm-logo">Nidoo<img alt="" src="./art/stickers/coeur.webp"/></span>
      </header>
      <h1>La maison de<br/>toute ta famille</h1>
      <p>Humeurs, agenda, photos et envies, même de loin.</p>
      <MochiNuage/>
    </div>
    <section className="pm-accueil-bas">
      <div className="pm-tribu" aria-hidden="true">
        {['gm2','h03','fi2','b1','f05','gf3'].map(id=><img key={id} src={`./art/persos/${id}.webp`} alt="" onError={e=>e.currentTarget.remove()}/>)}
      </div>
      <p className="pm-tribu-texte">Parents, enfants, grands-parents :<br/>chacun a sa place.</p>
      <button className="pm-go" onClick={creer}>Créer ma maison <ArrowRight size={20}/></button>
      <button className="pm-code" onClick={rejoindre}><KeyRound size={17}/> Rejoindre avec un code</button>
    </section>
  </main>
}

// Pendant la création : trois étapes qui se cochent l'une après l'autre, Mochi qui attend sur son nuage.
export function Construction({ nom, compagnon }: { nom: string; compagnon: string }) {
  const etapes = ['On pose les fondations', `${compagnon} s’installe`, `« ${nom} » sur la porte`]
  const [fait, setFait] = useState(0)
  useEffect(() => {
    if (fait >= etapes.length) return
    const t = window.setTimeout(() => { setFait(f => f + 1); tap() }, fait === 0 ? 900 : 950)
    return () => window.clearTimeout(t)
  }, [fait])
  return <main className="nid-debut pm-chantier" aria-live="polite">
    <div className="pm-ciel pm-ciel-chantier">
      <h1>On prépare<br/>ta maison…</h1>
      <ul className="pm-etapes">
        {etapes.map((e, i) => <li key={e} className={i < fait ? 'ok' : i === fait ? 'en-cours' : ''}>
          <span aria-hidden="true">{i < fait ? <Check size={18} strokeWidth={3.2}/> : null}</span>{e}
        </li>)}
      </ul>
      <div className="pm-carte-ciel">
        <LockKeyhole size={20} aria-hidden="true"/>
        <div><b>Rien que pour vous</b><p>Seules les personnes que tu invites et acceptes peuvent entrer dans ta maison.</p></div>
      </div>
      <MochiNuage/>
    </div>
  </main>
}

// La révélation : la maison vient d'être créée. Un écran plein, la scène qui s'allume, le nom en grand.
export function MaisonPrete({ nom, type, avatar, espece, compagnon, entrer }: {
  nom: string; type: HouseType; avatar: string; espece: string; compagnon: string; entrer: () => void
}) {
  useEffect(() => {
    const t = window.setTimeout(() => confettis(), 650)
    return () => window.clearTimeout(t)
  }, [])
  return <main className="nid-debut pm-revele">
    <div className="pm-revele-page">
      <div className="pm-revele-scene">
        <span className="pm-rayons" aria-hidden="true"/>
        <Jardin type={type}>
          <span className="nj-habitant"><Character look={lookOf(avatar)} className="w-full"/></span>
          <span className="nj-animal"><PetFigure pet={{species:espece,outfit:null}} className="w-full"/></span>
        </Jardin>
      </div>
      <section>
        <p className="pm-revele-sur"><Check size={15} strokeWidth={3} aria-hidden="true"/>Ta maison est prête</p>
        <h1>Bienvenue chez<br/><em>{nom}</em></h1>
        <p>Ton personnage et {compagnon} viennent d’emménager. Il ne manque plus que ta famille.</p>
        <button className="nid-go" onClick={()=>{ tap(); entrer() }}>Entrer dans ma maison <ArrowRight size={20}/></button>
      </section>
    </div>
  </main>
}

// La maison existe déjà. On n'écrit rien avant l'action explicite de son créateur.
export function PremiersPas({ maison, avatar, prenom, terminer }: {
  maison: {id:string; membre:string}; avatar:string; prenom:string; terminer:()=>void
}) {
  const { api } = useStore()
  const zone = useChampAccueil<HTMLElement>()
  const [mission, setMission] = useState(false)
  const [humeur, choisir] = useState('')
  const [titre, saisir] = useState('')
  const [attente, patienter] = useState(false)
  const [erreur, signaler] = useState('')
  const avancer = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    signaler('')
    if (mission) terminer()
    else { zone.current?.scrollTo(0, 0); setMission(true) }
  }
  const enregistrer = async () => {
    if (attente || !(mission ? titre.trim() : humeur)) return
    patienter(true)
    signaler('')
    try {
      if (mission) {
        if (!await api.accesTaches()) {
          signaler('Accès privé indisponible. Rien n’a été envoyé. Réessaie ou passe cette étape.')
          return
        }
        await api.addItem(maison.id, maison.membre, 'tache', titre.trim(), null, null, {visibilite:'prive', visible_par:[]})
      } else {
        await api.setMood(maison.membre, humeur, null)
      }
      success()
      avancer()
    } catch {
      signaler('Enregistrement impossible. Vérifie ta connexion et réessaie.')
    } finally { patienter(false) }
  }
  return <main ref={zone} className="nid-debut">
    <div className="nid-page nid-mini" data-mission={mission}>
      <MochiDit key={'mochi-'+mission} compact texte={mission ? 'Une petite chose à faire aujourd’hui ? Elle reste rien qu’à toi.' : 'Je montrerai ton humeur à ta famille, si tu veux.'}/>
      <Illustration mission={mission} avatar={avatar} humeur={humeur} saisi={!!titre.trim()}/>
      <section key={String(mission)}>
        {mission ? <>
          <h1>Ta première tâche</h1>
          <input enterKeyHint="done" onKeyDown={e=>{if(e.key==="Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur()}} aria-label="Ma première tâche" maxLength={80} value={titre} disabled={attente} onChange={e=>saisir(e.target.value)} placeholder="Ex. Appeler Mamie après le travail"/>
          <small><LockKeyhole size={17}/> Visible uniquement par toi</small>
        </> : <>
          <h1 aria-live="polite">{prenom}, comment<br/>tu te sens aujourd’hui ?</h1>
          <div className="nid-humeurs">
            {MOODS.filter(m=>['heureux','serein','motive','bof','fatigue','chagrin'].includes(m.key)).map(m=>
              <button key={m.key} disabled={attente} aria-pressed={humeur===m.key} onClick={e=>{tap(); choisir(m.key); humeurEnVol(e.currentTarget,m.key,4)}}>
                <img alt="" src={`./art/humeur-${m.key}.webp`}/>{m.label}
              </button>)}
          </div>
          <small><UsersRound size={19}/> Ta famille verra ton humeur si tu la partages.</small>
        </>}
        {erreur && <p role="alert">{erreur}</p>}
        <button className="nid-go" disabled={attente || !(mission?titre.trim():humeur)} onClick={enregistrer}>
          {attente?'Enregistrement…':mission?'Ajouter en privé':'Partager mon humeur'}<Check size={19}/>
        </button>
        <button className="nid-later" disabled={attente} onClick={avancer}>{mission?'Plus tard':'Ne pas partager'}</button>
      </section>
    </div>
  </main>
}
