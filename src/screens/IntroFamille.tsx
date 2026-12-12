import { useChampAccueil } from '../lib/useChampAccueil'
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, KeyRound, LockKeyhole, UsersRound, Check } from 'lucide-react'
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

export function IntroFamille({ creer, rejoindre }: { creer: () => void; rejoindre: () => void }) {
  return <main className="nid-debut">
    <div className="nid-page">
      <strong>Nidoo<img alt="" src="./art/stickers/coeur.webp"/></strong>
      <Jardin type="maison"/>
      <section>
        <h1>Ensemble,<br/><em>même de loin.</em></h1>
        <p>Partage ton humeur et organise le quotidien avec ta famille.</p>
        <button className="nid-go" onClick={creer}>Créer ma maison <ArrowRight size={20}/></button>
        <button className="nid-later" onClick={rejoindre}><KeyRound size={18}/> Rejoindre avec un code</button>
      </section>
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
