import { useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, Check, UsersRound } from 'lucide-react'
import { PandaAnime } from '../components/clipPanda'
import { tap } from '../lib/haptic'
import './introFamille.css'

const scenes = [
  { photo: 2, clip: 'coucou', titre: 'Et toi, ça va', accent: 'comment ?', texte: 'Partage ton humeur avec tes proches. Choisis celle qui te ressemble aujourd’hui.',
    choix: [['heureux','En forme','Maman t’envoie un bisou'],['serein','Zen','Papa t’envoie un cœur'],['fatigue','À plat','Mamie t’envoie un câlin'],['stresse','Stressé·e','Léa t’envoie du courage']] },
  { photo: 1, clip: 'photo', titre: 'Les petits riens', accent: 'qu’on garde.', texte: 'Une photo dans le fil familial, et tout le monde peut réagir. À toi de jouer !',
    choix: [['reaction-amour','J’adore','Papa a reçu ton cœur'],['reaction-rire','Trop drôle','Papa a reçu ta réaction'],['reaction-bravo','Bravo','Papa a reçu tes bravos']] },
  { photo: 3, clip: 'anniv', titre: 'On se retrouve', accent: 'chez Mamie ?', texte: 'Léa a lancé un sondage pour le repas de Noël. Vote pour le soir qui te convient.',
    choix: [['24','24 déc.','24 déc. · 4 votes sur 6'],['25','25 déc.','25 déc. · 3 votes sur 6']] },
] as const

export function IntroFamille({ creer, rejoindre }: { creer: () => void; rejoindre: () => void }) {
  const [index, setIndex] = useState(0)
  const [votes, setVotes] = useState<number[]>([])
  const debut = useRef<[number,number] | null>(null)
  const scene = scenes[index]
  const dernier = index === scenes.length - 1
  const selection = scene.choix[votes[index]]
  const changer = (i: number) => {
    if (i < 0 || i >= scenes.length || i === index) return
    tap()
    setIndex(i)
  }
  return <main className="nid-intro" onTouchStart={e => {
    const t = e.touches[0]
    debut.current = e.touches.length === 1 ? [t.clientX,t.clientY] : null
  }} onTouchEnd={e => {
    if (!debut.current) return
    const t = e.changedTouches[0]
    const dx = t.clientX - debut.current[0]
    if (Math.abs(dx) > Math.max(55, Math.abs(t.clientY - debut.current[1]) * 1.5)) changer(index + (dx < 0 ? 1 : -1))
    debut.current = null
  }}>
    <div className="nid-story">
      <img key={scene.photo} className="nid-cover" alt="" src={`./art/moments/souvenirs/souvenir-${scene.photo}.webp`} />
      <nav aria-label="Découvrir Nidoo">
        {scenes.map((s,i) => <button key={i} aria-label={s.titre+' '+s.accent} aria-current={i===index?'step':undefined} onClick={()=>changer(i)}><span className={i<=index?'vu':''}/></button>)}
      </nav>
      <header>
        {index>0 && <button aria-label="Retour" onClick={()=>changer(index-1)}><ChevronLeft/></button>}
        <strong>Nidoo</strong>
        {!dernier && <button onClick={creer}>Passer</button>}
      </header>
      <section key={index}>
        <div className="nid-bubble">
          <div aria-hidden="true"><PandaAnime nom={scene.clip} dessin={index===0?'./art/stickers/panda-heureux.webp':`./art/moments/panda-${scene.clip}.webp`} w={72} h={index===0?72:88} attente={350}/></div>
          <span>{['Humeur du jour','Papa · Sortie en bateau','Sondage familial'][index]}</span>
        </div>
        <h1 aria-live="polite">{scene.titre}<br/><em>{scene.accent}</em></h1>
        <p>{scene.texte}</p>
        <div className="nid-options">
          {scene.choix.map(([art,label],i)=><button key={art} aria-pressed={i===votes[index]} onClick={()=>{
            tap()
            const next = [...votes]
            next[index] = i
            setVotes(next)
          }}>
            {dernier ? i===votes[index] && <Check size={18}/> : <img alt="" src={`./art/${index===0?'humeur-':''}${art}.webp`}/>}
            {label}
          </button>)}
        </div>
        <small role="status">{selection ? 'Démo · '+selection[2] : 'Essaie ici, rien ne sera envoyé'}</small>
      </section>
      <footer>
        <button onClick={dernier?creer:()=>changer(index+1)}>{dernier?'Créer mon espace familial':'Continuer'}<ArrowRight size={21}/></button>
        <button onClick={rejoindre}><UsersRound size={18}/>Rejoindre ma famille</button>
      </footer>
    </div>
  </main>
}
