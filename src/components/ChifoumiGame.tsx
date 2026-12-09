import { useCallback, useEffect, useRef, useState } from 'react'
import { Crown, Info } from 'lucide-react'
import { coups, reactions, signes, verdict, type ActionChifoumi, type Coup, type Manche, type Reaction } from '../lib/chifoumi'
import { useHome } from '../lib/store'
import { select } from '../lib/haptic'
import type { Member } from '../lib/types'
import { Avatar, Page, Sheet } from './ui'

const mochi = './art/stickers/panda-fete.webp'
export function ChifoumiGame({ onClose }: { onClose: () => void }) {
  const { state, api } = useHome()
  const proches = state.members.filter(m => api.chifoumi && m.id !== state.me.id && m.user_id)
  const [id, choisir] = useState('')
  const proche = proches.find(m => m.id === id)
  const [regles, montrer] = useState(false)
  return <Page title="Chifoumi" back="Jeux" onClose={onClose} trailing={<button aria-label="Règles du Chifoumi" className="p-3" onClick={() => montrer(true)}><Info size={20} /></button>}>
    <div className="mx-auto max-w-lg space-y-4 rounded-3xl bg-[#FAF7F2] p-4" style={{ backgroundImage: 'linear-gradient(#725bb210 1px, transparent 1px),linear-gradient(90deg,#725bb210 1px,transparent 1px)', backgroundSize: '26px 26px' }}>
      {proches.length > 0 && <label className="flex items-center gap-2 font-bold">Jouer avec
        <select className="min-w-0 flex-1 rounded-full bg-white px-4 py-3" value={proche?.id ?? ''} onChange={e => choisir(e.target.value)}>
          <option value="">Mochi · Solo</option>
          {proches.map(m => <option key={m.id} value={m.id}>{m.display_name} · Duo</option>)}
        </select>
      </label>}
      <Plateau key={state.me.id + (proche?.id ?? '')} proche={proche} onClose={onClose} />
    </div>
    {regles && <Sheet title="Comment jouer ?" onClose={() => montrer(false)}>
      <p className="p-4">Choisis un signe. Les deux coups sont révélés ensemble. La pierre casse les ciseaux, les ciseaux coupent la feuille et la feuille enveloppe la pierre. Chaque victoire rapporte une étoile.</p>
    </Sheet>}
  </Page>
}

function Plateau({ proche, onClose }: { proche?: Member; onClose: () => void }) {
  const { api, state } = useHome()
  const moi = state.me
  const nom = proche?.display_name ?? 'Mochi'
  const cle = `nidoo-chifoumi-v1-${moi.family_id}-${moi.id}`
  const [jeu, setJeu] = useState<Manche | null>(() => {
    if (proche) return null
    try { const sauvegarde = localStorage.getItem(cle); if (sauvegarde) return JSON.parse(sauvegarde) } catch { /* stockage indisponible */ }
    return { id: 'solo', a: moi.id, manche: 1, score_a: 0, score_b: 0, coup_a: null, coup_b: null, mon_coup: null, proche_pret: false, reactions: [], revision: 0 }
  })
  const [erreur, setErreur] = useState('')
  const [occupe, setOccupe] = useState(false)
  const verrou = useRef(false)
  const rpc = api.chifoumi
  const partenaire = proche?.id
  const appliquer = (val: Manche) => setJeu(prev => !prev || val.revision >= prev.revision ? val : prev)
  const lire = useCallback(async () => {
    if (!rpc || !partenaire) return
    try { appliquer(await rpc(moi.family_id, partenaire, 'lire')); setErreur('') }
    catch { setErreur('Impossible de synchroniser la partie.') }
  }, [rpc, partenaire, moi.family_id])
  useEffect(() => { void lire() }, [lire])
  const id = jeu?.id
  useEffect(() => {
    if (!partenaire || !id) return
    const fermer = api.suivreChifoumi?.(id, lire)
    const timer = window.setInterval(lire, 15000)
    return () => { fermer?.(); window.clearInterval(timer) }
  }, [api, id, lire, partenaire])
  useEffect(() => {
    if (!partenaire && jeu) try { localStorage.setItem(cle, JSON.stringify(jeu)) } catch { /* partie en mémoire */ }
  }, [cle, jeu, partenaire])

  async function agir(action: Exclude<ActionChifoumi, 'lire'>, valeur?: Coup | Reaction) {
    if (!jeu || verrou.current) return
    select()
    verrou.current = true
    setOccupe(true)
    try {
      if (partenaire && rpc) appliquer(await rpc(moi.family_id, partenaire, action, jeu.manche, valeur))
      else if (action === 'reaction') setJeu({ ...jeu, reactions: [...jeu.reactions.slice(-5), { auteur: moi.id, emoji: valeur as Reaction }] })
      else if (action === 'rejouer') setJeu({ ...jeu, manche: jeu.manche + 1, mon_coup: null, coup_a: null, coup_b: null })
      else {
        const coup = valeur as Coup
        const adverse = coups[Math.floor(Math.random() * coups.length)]
        const { score } = verdict(coup, adverse)
        setJeu({ ...jeu, mon_coup: coup, coup_a: coup, coup_b: adverse, score_a: jeu.score_a + Number(score > 0), score_b: jeu.score_b + Number(score < 0),
          reactions: [...jeu.reactions.slice(-5), { auteur: 'mochi', emoji: score === 0 ? '🤝' : score > 0 ? '🥳' : '🔥' }] })
      }
      setErreur('')
    } catch { await lire(); setErreur('Action non confirmée. Vérifie la manche avant de réessayer.') }
    finally { verrou.current = false; setOccupe(false) }
  }
  const alerte = erreur && <div role="alert">{erreur} <button className="font-bold text-teinte" onClick={lire}>Actualiser</button></div>
  if (!jeu) return <>{alerte || <p role="status">Préparation de la partie…</p>}</>
  const premier = jeu.a === moi.id
  const adverse = premier ? jeu.coup_b : jeu.coup_a
  const issue = jeu.mon_coup && adverse ? verdict(jeu.mon_coup, adverse) : null
  const statut = issue ? issue.score === 0 ? 'Égalité ! 🤝' : issue.score > 0 ? 'Tu as gagné ! 🎉' : `${nom} gagne la manche !` :
    jeu.mon_coup ? `Coup verrouillé. En attente de ${nom}…` : jeu.proche_pret ? `${nom} a joué. À toi !` : 'Choisis ton signe !'
  return <>
    {alerte}
    <div role="status" className="flex items-center justify-between rounded-3xl bg-[#fff4df] px-4 py-2 font-rond font-extrabold">
      <div><small>Manche {jeu.manche}</small><p>{statut}</p></div><img src={mochi} alt="Mochi" className="h-16 w-16 object-contain" />
    </div>
    <div className="grid grid-cols-2 gap-3">
      {[moi, proche].map((m, i) => <div key={i} className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-carte">
        {m ? <Avatar m={m} /> : <img src={mochi} alt="" className="h-11 w-11" />}
        <div className="min-w-0"><p className="truncate font-bold">{i ? nom : 'Toi'}</p><strong>{(i === 0) === premier ? jeu.score_a : jeu.score_b} ⭐</strong></div>
      </div>)}
    </div>
    <div className="grid grid-cols-3 gap-2">{coups.map(c => {
      const elu = issue && issue.score !== 0 && (issue.score > 0 ? jeu.mon_coup : adverse) === c
      const badge = jeu.mon_coup === c ? adverse === c ? 'Les deux' : issue ? 'Toi' : '🔒 Choisi' : adverse === c ? nom : ''
      return <button key={c} disabled={occupe || !!jeu.mon_coup} onClick={() => agir('jouer', c)} className={`relative min-w-0 rounded-3xl px-1 py-4 shadow-carte ${elu ? 'bg-teinte text-white ring-2 ring-amber-400' : 'bg-white'}`}>
        {elu && <Crown size={18} className="absolute right-2 top-1 text-amber-400" />}
        <span className="block text-4xl">{signes[c]}</span><strong className="capitalize">{c}</strong><small className="block min-h-5 truncate">{badge}</small>
      </button>
    })}</div>
    <p className="text-center text-sm">{issue?.explication ?? 'Les coups restent secrets jusqu’à ce que chacun ait joué.'}</p>
    <div className="flex flex-wrap justify-center gap-2" aria-label="Réactions">{reactions.map(r => <button key={r} disabled={occupe} aria-label={`Réagir ${r}`} onClick={() => agir('reaction', r)} className="h-11 w-14 rounded-full bg-white text-xl shadow-carte">{r}</button>)}</div>
    <div aria-live="polite" className="flex flex-wrap justify-center gap-2">{jeu.reactions.slice(-3).map((r,i) => <span key={i} className="rounded-full bg-white px-3 py-1 text-sm">{r.auteur === moi.id ? 'Toi' : nom} {r.emoji}</span>)}</div>
    <div className="flex gap-2"><button disabled={occupe || !issue} onClick={() => agir('rejouer')} className="h-12 flex-1 rounded-full bg-teinte font-bold text-white disabled:opacity-45">Rejouer 🎲</button>
      <button onClick={onClose} className="flex-1 rounded-full bg-white font-bold text-teinte">Autres jeux</button></div>
  </>
}
