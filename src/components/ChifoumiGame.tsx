import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Crown, Info } from 'lucide-react'
import { coups, reactions, signes, verdict, type ActionChifoumi, type Coup, type Manche, type Reaction } from '../lib/chifoumi'
import { useHome } from '../lib/store'
import { select } from '../lib/haptic'
import type { Member } from '../lib/types'
import { Avatar, Page, Sheet } from './ui'
import { SOLEILS } from './gamePresentation'
import { inviterDansSalle, SalleEtat, useSalle } from './salle'
import { CompteurEtoiles } from './stars'

const mochi = './art/stickers/panda-fete.webp'
// Seul avec Mochi, ou à deux en direct dans une salle (Elisa, 12 déc.) : choisir un proche le prévient tout de suite,
// il rejoint d'un toucher (l'invitation « chifoumi:<qui invite> » ouvre le jeu avec celui qui l'attend).
export function ChifoumiGame({ onClose, avec }: { onClose: () => void; avec?: string }) {
  const { state, api } = useHome()
  const proches = state.members.filter(m => api.chifoumi && m.id !== state.me.id && m.user_id)
  const [id, setId] = useState(avec ?? '')
  const proche = proches.find(m => m.id === id)
  const [regles, montrer] = useState(false)
  const choisir = (qui: string) => {
    select()
    setId(qui)
    if (qui) inviterDansSalle(api, state.family.id, state.me.id, [qui], `chifoumi:${state.me.id}`, 'Chifoumi')
  }
  return <Page title="Chifoumi" back="Jeux" onClose={onClose} compact jeu soleil={SOLEILS.chifoumi} trailing={<><CompteurEtoiles jeu /><button aria-label="Règles du Chifoumi" className="jeu-barre-bouton w-10 justify-center" onClick={() => montrer(true)}><Info size={19} strokeWidth={2.6} /></button></>}>
    {/* le style BD des jeux de soirée (Elisa, 10 déc. : « fais le reste des jeux dans la même DA ») */}
    <div className="mx-auto flex w-full max-w-lg grow flex-col justify-evenly gap-3 px-4 pb-1 pt-2">
      {proches.length > 0 && <div role="group" aria-label="Avec qui ?">
        <p className="mb-2 font-rond font-extrabold text-white drop-shadow-[0_2px_0_#111]">Avec qui ?</p>
        <div className="no-bar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <button aria-pressed={!proche} onClick={() => choisir('')} className={`soiree-petit flex shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-3.5 font-bold text-[#111] ${!proche ? 'bg-[#FDE047]' : 'bg-[#FEF9EE]'}`}>
            <img src={mochi} alt="" className="h-9 w-9 object-contain" />Mochi<small className="font-extrabold opacity-60">Solo</small>
          </button>
          {proches.map(m => <button key={m.id} aria-pressed={proche?.id === m.id} onClick={() => choisir(m.id)} className={`soiree-petit flex shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-3.5 font-bold text-[#111] ${proche?.id === m.id ? 'bg-[#FDE047]' : 'bg-[#FEF9EE]'}`}>
            <Avatar m={m} size={36} />{m.display_name.split(' ')[0]}
          </button>)}
        </div>
      </div>}
      <Plateau key={state.me.id + (proche?.id ?? '')} proche={proche} onClose={onClose} />
    </div>
    {regles && <Sheet title="Comment jouer ?" onClose={() => montrer(false)}>
      <p className="p-4">Choisis un signe. Les deux coups sont révélés ensemble. La pierre casse les ciseaux, les ciseaux coupent la feuille et la feuille enveloppe la pierre. Chaque victoire rapporte une étoile. Seul, tu joues avec Mochi ; avec un proche, vous jouez en direct, chacun sur son téléphone.</p>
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
  // la salle à deux : on voit si l'autre est là, on le prévient sinon
  const { presents } = useSalle(proche && jeu?.id ? `chifoumi-${jeu.id}` : null, proche ? [proche.id] : [])
  const autreLa = !proche || presents.has(proche.id)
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
  const alerte = erreur && <div role="alert" className="soiree-petit rounded-2xl bg-[#FB7185] px-3 py-2 font-bold text-[#111]">{erreur} <button className="font-extrabold underline" onClick={lire}>Actualiser</button></div>
  if (!jeu) return <>{alerte || <p role="status" className="font-bold text-white drop-shadow-[0_2px_0_#111]">Préparation de la partie…</p>}</>
  const premier = jeu.a === moi.id
  const adverse = premier ? jeu.coup_b : jeu.coup_a
  const issue = jeu.mon_coup && adverse ? verdict(jeu.mon_coup, adverse) : null
  const statut = issue ? issue.score === 0 ? 'Égalité ! 🤝' : issue.score > 0 ? 'Tu as gagné ! 🎉' : `${nom} gagne la manche !` :
    jeu.mon_coup ? (autreLa ? `Coup verrouillé. ${nom} choisit…` : `Coup verrouillé. ${nom} jouera en arrivant.`) : jeu.proche_pret ? `${nom} a joué. À toi !` : 'Choisis ton signe !'
  return <>
    {alerte}
    {proche && <div className="-mx-4 -mb-2 -mt-2"><SalleEtat partie={`chifoumi:${moi.id}`} nom="Chifoumi" joueurs={[moi.id, proche.id]} presents={presents} /></div>}
    <div role="status" className={`soiree-cadre flex items-center justify-between rounded-3xl px-4 py-2 font-rond font-extrabold text-[#111] ${issue || !jeu.mon_coup ? 'bg-[#FDE047]' : 'bg-[#FEF9EE]'}`}>
      <div><small>Manche {jeu.manche}</small><p>{statut}</p></div><img src={mochi} alt="Mochi" className="h-16 w-16 object-contain drop-shadow-[0_3px_0_#111]" />
    </div>
    <div className="grid grid-cols-2 gap-3">
      {[moi, proche].map((m, i) => <div key={i} className="soiree-petit flex items-center gap-2 rounded-2xl bg-[#FEF9EE] p-3 text-[#111]">
        {m ? <Avatar m={m} /> : <img src={mochi} alt="" className="h-11 w-11" />}
        <div className="min-w-0"><p className="truncate font-bold">{i ? nom : 'Toi'}</p><strong>{(i === 0) === premier ? jeu.score_a : jeu.score_b} ⭐</strong></div>
      </div>)}
    </div>
    <div className="grid min-h-[128px] max-h-[290px] grow grid-cols-3 gap-2">{coups.map(c => {
      const elu = issue && issue.score !== 0 && (issue.score > 0 ? jeu.mon_coup : adverse) === c
      const badge = jeu.mon_coup === c ? adverse === c ? 'Les deux' : issue ? 'Toi' : '🔒 Choisi' : adverse === c ? nom : ''
      return <button key={c} disabled={occupe || !!jeu.mon_coup} onClick={() => agir('jouer', c)} className={`soiree-carte relative flex min-w-0 flex-col items-center justify-center rounded-3xl px-1 py-4 text-[#111] ${elu ? 'bg-[#FDE047]' : jeu.mon_coup === c ? 'bg-white' : 'bg-[#FEF9EE]'}`}>
        {elu && <Crown size={18} className="absolute right-2 top-1 text-[#111]" fill="#FB7185" />}
        <span className="jeu-signe mb-1 block leading-none">{signes[c]}</span><strong className="capitalize">{c}</strong><small className="block min-h-5 truncate">{badge}</small>
      </button>
    })}</div>
    <p className="text-center text-sm font-extrabold text-white drop-shadow-[0_2px_0_#111]">{issue?.explication ?? 'Les coups restent secrets jusqu’à ce que chacun ait joué.'}</p>
    <div className="flex flex-wrap justify-center gap-2" aria-label="Réactions">{reactions.map(r => <button key={r} disabled={occupe} aria-label={`Réagir ${r}`} onClick={() => agir('reaction', r)} className="soiree-petit h-11 w-14 rounded-full bg-[#FEF9EE] text-xl">{r}</button>)}</div>
    <div aria-live="polite" className="flex flex-wrap justify-center gap-2">{jeu.reactions.slice(-3).map((r,i) => <span key={i} className="soiree-petit rounded-full bg-[#FEF9EE] px-3 py-1 text-sm font-bold text-[#111]">{r.auteur === moi.id ? 'Toi' : nom} {r.emoji}</span>)}</div>
    <div className="flex gap-2"><button disabled={occupe || !issue} onClick={() => agir('rejouer')} className="soiree-bouton h-12 flex-1 rounded-2xl bg-[#FDE047] font-rond font-extrabold uppercase text-[#111] disabled:opacity-55">Rejouer 🎲</button>
      <button onClick={onClose} className="soiree-bouton flex-1 rounded-2xl bg-[#FEF9EE] font-rond font-extrabold uppercase text-[#111]">Autres jeux</button></div>
  </>
}
