import { useChampAccueil } from '../lib/useChampAccueil'
import { useState } from 'react'
import { ArrowRight, KeyRound, LockKeyhole, UsersRound, Check } from 'lucide-react'
import { clipPanda, ClipPandaJoue } from '../components/clipPanda'
import { coeurs, humeurEnVol } from '../lib/fete'
import { MOODS } from '../lib/data'
import { tap, success } from '../lib/haptic'
import { useStore } from '../lib/store'
import type { HouseType } from '../lib/types'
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

export function Jardin({ type, humeur, mission = false }: { type: HouseType; humeur?: string; mission?: boolean }) {
  return <div className="nid-jardin">
    <img alt="" className="nid-air" src="./art/deco-montgolfiere.webp"/>
    <img alt="" className="nid-nuage" src="./art/stickers/nuage.webp"/>
    <img alt="" className="nid-arbre" src="./art/deco-arbre.webp"/>
    <img alt="" className="nid-foyer" src={`./art/maison-${type}.webp`}/>
    <img alt="" className="nid-fleurs" src="./art/stickers/fleurs.webp"/>
    <span aria-hidden="true" className="nid-papillon"><i/><i/></span>
    <PandaJardin/>
    {humeur && <img className="nid-emotion" key={humeur} src={`./art/humeur-${humeur}.webp`} alt=""/>}
    {mission && <img className="nid-carnet" src="./art/picto-missions.webp" alt=""/>}
  </div>
}

export function IntroFamille({ creer, rejoindre }: { creer: () => void; rejoindre: () => void }) {
  return <main className="nid-debut">
    <div className="nid-page">
      <strong>Nidoo</strong>
      <Jardin type="maison"/>
      <section>
        <h1>On fait une place<br/>à toute la famille ?</h1>
        <p>À l’école, au travail ou loin de la maison, chacun peut dire comment il va et donner un coup de main.</p>
        <button className="nid-go" onClick={creer}>Créer ma maison <ArrowRight size={20}/></button>
        <button className="nid-later" onClick={rejoindre}><KeyRound size={18}/> J’ai un code d’invitation</button>
      </section>
    </div>
  </main>
}

// La maison existe déjà. On n'écrit rien avant l'action explicite de son créateur.
export function PremiersPas({ maison, type, prenom, terminer }: {
  maison: {id:string; membre:string}; type:HouseType; prenom:string; terminer:()=>void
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
    else setMission(true)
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
    <div className="nid-page nid-mini">
      <strong>Nidoo</strong>
      <Jardin type={type} humeur={mission?undefined:humeur} mission={mission}/>
      <section key={String(mission)}>
        {mission ? <>
          <h1>Ta première tâche ?</h1>
          <p>Note une chose à faire aujourd’hui. Tu pourras la partager avec ta famille plus tard.</p>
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
          <small><UsersRound size={19}/> Si tu partages ton humeur, ta famille pourra la voir dans la maison.</small>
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
