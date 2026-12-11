import { useState } from 'react'
import { ArrowRight, KeyRound, LockKeyhole, UsersRound, Check } from 'lucide-react'
import { PandaAnime } from '../components/clipPanda'
import { MOODS } from '../lib/data'
import { tap, success } from '../lib/haptic'
import { useStore } from '../lib/store'
import type { HouseType } from '../lib/types'
import './introFamille.css'

function Jardin({ type, humeur, mission = false }: { type: HouseType; humeur?: string; mission?: boolean }) {
  const [replay, setReplay] = useState(0)
  return <div className="nid-jardin">
    <img alt="" className="nid-air" src="./art/deco-montgolfiere.webp"/>
    <img alt="" className="nid-nuage" src="./art/stickers/nuage.webp"/>
    <img alt="" className="nid-arbre" src="./art/deco-arbre.webp"/>
    <img alt="" className="nid-foyer" src={`./art/maison-${type}.webp`}/>
    <img alt="" className="nid-fleurs" src="./art/stickers/fleurs.webp"/>
    <button type="button" className="nid-ami" aria-label="Faire signe à Panda" onClick={()=>{ tap(); setReplay(r=>r+1) }}>
      {humeur && !replay ? <img key={humeur} src={`./art/humeur-${humeur}.webp`} alt=""/> :
        <PandaAnime key={replay} nom="coucou" dessin="./art/stickers/panda-heureux.webp" w={150} h={150} attente={replay?0:450}/>}
    </button>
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
  const [mission, setMission] = useState(false)
  const [humeur, choisir] = useState('')
  const [titre, saisir] = useState('')
  const [attente, patienter] = useState(false)
  const [erreur, signaler] = useState('')
  const avancer = () => {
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
  return <main className="nid-debut">
    <div className="nid-page nid-mini">
      <strong>Nidoo</strong>
      <Jardin key={mission?'mission':humeur} type={type} humeur={mission?undefined:humeur} mission={mission}/>
      <section key={String(mission)}>
        {mission ? <>
          <h1>Ta première tâche ?</h1>
          <p>Note une chose à faire aujourd’hui. Tu pourras la partager avec ta famille plus tard.</p>
          <input aria-label="Ma première tâche" maxLength={80} value={titre} disabled={attente} onChange={e=>saisir(e.target.value)} placeholder="Ex. Appeler Mamie après le travail"/>
          <small><LockKeyhole size={17}/> Visible uniquement par toi</small>
        </> : <>
          <h1 aria-live="polite">{prenom}, comment<br/>tu te sens aujourd’hui ?</h1>
          <div className="nid-humeurs">
            {MOODS.filter(m=>['heureux','serein','motive','bof','fatigue','chagrin'].includes(m.key)).map(m=>
              <button key={m.key} disabled={attente} aria-pressed={humeur===m.key} onClick={()=>{tap(); choisir(m.key)}}>
                <img alt="" src={`./art/humeur-${m.key}.webp`}/>{m.label}
              </button>)}
          </div>
          <small><UsersRound size={19}/> Si tu la partages, les proches qui rejoignent ta maison pourront voir ton humeur.</small>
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
