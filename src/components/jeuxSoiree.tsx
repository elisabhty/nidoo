import { useState } from 'react'
import { questions, trios, dilemmes } from '../lib/jeuxSoiree'
import { select } from '../lib/haptic'
import { Btn, Page, Sheet } from './ui'

export const jeuxSoiree = [
  { id: 'probable', name: 'Qui est le plus susceptible de…', hint: 'Votez en secret sur le même téléphone.', art: 'stickers/panda-rire' },
  { id: 'trio', name: 'Kiss, Marry, Avoid', hint: 'Trois personnes, trois décisions.', art: 'stickers/panda-amour' },
  { id: 'dilemme', name: 'Tu préfères ?', hint: 'Deux possibilités, un seul choix.', art: 'stickers/panda-nostalgique' },
] as const
type Jeu = typeof jeuxSoiree[number]
const carte = 'rounded-[24px] bg-carte p-5 shadow-carte'
const option = 'presse min-h-12 rounded-2xl bg-teinte-doux px-4 py-3 text-left font-bold text-teinte-fonce aria-pressed:bg-teinte aria-pressed:text-white'
const champ = 'min-h-12 w-full rounded-2xl border border-trait bg-carte px-4'

export function JeuSoiree({ jeu, fermer }: { jeu: Jeu; fermer: () => void }) {
  return <Page title={jeu.name} back="Jeux" onClose={fermer}>
    <div className="mx-auto grid max-w-lg gap-4 px-4 pb-6">
      <div className="flex items-center gap-3 rounded-3xl bg-teinte-doux p-3">
        <img src={`./art/${jeu.art}.webp`} alt="" className="h-14 w-14 object-contain" />
        <p className="font-rond font-bold text-teinte-fonce">{jeu.hint}</p>
      </div>
      {jeu.id === 'probable' ? <VoteSecret /> : jeu.id === 'trio' ? <Trio /> : <Dilemme />}
    </div>
  </Page>
}

function VoteSecret() {
  const [theme, changerTheme] = useState<keyof typeof questions>('classic')
  const [tour, tourner] = useState(0)
  const [joueurs, inscrire] = useState<string[]>([])
  const [nom, saisir] = useState('')
  const [configuration, configurer] = useState(false)
  const [votes, voter] = useState<number[]>([])
  const fini = joueurs.length >= 2 && votes.length === joueurs.length
  const valide = !!nom.trim() && !joueurs.some(j => j.toLocaleLowerCase() === nom.trim().toLocaleLowerCase())
  return <>
    <label className="font-bold">Ambiance
      <select value={theme} className={champ} onChange={e => { changerTheme(e.target.value as typeof theme); tourner(0); voter([]) }}>
        <option value="classic">Classique</option><option value="couples">En couple</option><option value="spicy">Pimentée</option>
      </select>
    </label>
    <div className={carte}><p className="font-rond text-titre2">Qui est le plus susceptible de {questions[theme][tour % questions[theme].length]} </p></div>
    <Btn kind="blanc" onClick={() => configurer(true)}>{joueurs.length ? `Joueurs (${joueurs.length})` : 'Ajouter des joueurs pour voter'}</Btn>
    {joueurs.length >= 2 && <div className={carte}>
      <h2 className="mb-3 font-rond text-titre3" aria-live="polite">{fini ? 'Résultats du vote' : `Passe le téléphone à ${joueurs[votes.length]}`}</h2>
      <div className="grid gap-2">{joueurs.map((j,i) => fini
        ? <p key={j} className="flex justify-between"><strong>{j}</strong><span>{votes.filter(v => v === i).length} voix</span></p>
        : <button key={j} className={option} onClick={() => { select(); voter([...votes,i]) }}>{j}</button>)}</div>
    </div>}
    <Btn onClick={() => { tourner(tour+1); voter([]) }}>Question suivante</Btn>
    {configuration && <Sheet title="Joueurs du vote secret" onClose={() => configurer(false)}>
      <div className="grid gap-3 p-4"><p>Ajoute au moins deux prénoms. Chacun vote à son tour.</p>
        {joueurs.map(j => <button key={j} aria-label={`Retirer ${j}`} className={option} onClick={() => { inscrire(joueurs.filter(x => x !== j)); voter([]) }}>{j} ×</button>)}
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if(valide) { inscrire([...joueurs,nom.trim()]); saisir(''); voter([]) } }}>
          <input className={champ+' min-w-0'} aria-label="Prénom" placeholder="Prénom" maxLength={18} value={nom} onChange={e => saisir(e.target.value)} />
          <Btn type="submit" disabled={!valide}>Ajouter</Btn>
        </form><Btn onClick={() => configurer(false)}>Terminé</Btn>
      </div></Sheet>}
  </>
}

const gestes = ['💋 Embrasser','💍 Épouser','👋 Éviter']
function Trio() {
  const [tour, tourner] = useState(0)
  const [perso, personnaliser] = useState<string[] | null>(null)
  const [saisie, saisir] = useState<string[] | null>(null)
  const [choix, attribuer] = useState([-1,-1,-1])
  const noms = perso ?? trios[tour % trios.length]
  function appliquer(i: number, geste: number) {
    select()
    const suite = choix.map((n,k) => k === i ? geste : n === geste ? -1 : n)
    if (suite.filter(n => n < 0).length === 1) suite[suite.indexOf(-1)] = gestes.findIndex((_,g) => !suite.includes(g))
    attribuer(suite)
  }
  return <>
    {noms.map((nom,i) => <div key={i} className={carte}>
      <h2 className="mb-3 font-rond text-titre3">{nom}</h2>
      <div className="flex flex-wrap gap-1">{gestes.map((g,k) => <button key={g} aria-pressed={choix[i] === k} className={option+' !px-2 text-sm'} onClick={() => appliquer(i,k)}>{g}</button>)}</div>
    </div>)}
    <Btn disabled={choix.includes(-1)} onClick={() => { tourner(tour+1); personnaliser(null); attribuer([-1,-1,-1]) }}>Trio suivant</Btn>
    <Btn kind="blanc" onClick={() => saisir(['','',''])}>Créer mon trio</Btn>
    {saisie && <Sheet title="Créer mon trio" onClose={() => saisir(null)}><div className="grid gap-3 p-4">
      {saisie.map((v,i) => <input key={i} aria-label={`Personne ${i+1}`} placeholder={`Personne ${i+1}`} className={champ} maxLength={22} value={v} onChange={e => saisir(saisie.map((n,k) => i === k ? e.target.value : n))} />)}
      <Btn disabled={saisie.some(n => !n.trim()) || new Set(saisie.map(n => n.trim().toLowerCase())).size !== 3} onClick={() => { personnaliser(saisie.map(n => n.trim())); attribuer([-1,-1,-1]); saisir(null) }}>Jouer avec ce trio</Btn>
    </div></Sheet>}
  </>
}

function Dilemme() {
  const [tour, tourner] = useState(0)
  const [choix, choisir] = useState<number | null>(null)
  const q = dilemmes[tour % dilemmes.length]
  return <>
    <h2 className="font-rond text-titre2">Tu préfères…</h2>
    {[q.a,q.b].map((texte,i) => <button key={i} className={option+' !rounded-3xl !p-5 text-lg'} aria-pressed={choix === i} disabled={choix !== null} onClick={() => { select(); choisir(i) }}>
      {texte}{choix !== null && <span className="mt-2 block">{i ? 100-q.pct : q.pct} %</span>}
    </button>)}
    {choix !== null && <p className="text-note text-brume">Répartition indicative du jeu.</p>}
    <Btn disabled={choix === null} onClick={() => { tourner(tour+1); choisir(null) }}>Dilemme suivant</Btn>
  </>
}
