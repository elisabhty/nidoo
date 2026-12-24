// Ce qu'on fait à deux pour un enfant : lire le mois, échanger une nuit, répondre, régler le rythme, l'avoir dans son
// agenda. Les mêmes écrans dans l'appli et sur la page du lien (enfant.html) ; `Regard` dit qui regarde.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeftRight, CalendarDays, CalendarPlus, Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Copy, Mic, MoveRight, Send, Square } from 'lucide-react'
import { appliquerPhrase, autreCote, calerCeSoir, ceQuiBouge, cycleDe, direCourt, direDate, direHeure, direJour, direMois, direPassages, direRythme, ecart, heureUtc, jourDuPassage, jourSemaine, lirePhrase, lundiDe, nuit, nuitDemandable, nuitsARendre, jourDe, ouEnEst, passages, plus, quand, rythmeDeDepart, trajetsEnPlus, vacancesDuJour, type Cote, type Echange, type Garde, type Modele, type Passage, type Rythme, type Vacance } from '../lib/garde'
import { adresseAgenda, adresseIphone, enAttente, gardeDe, memeDemande, nomsDe, passageGoogle, type Demande, type Deux } from '../lib/deuxMaisons'
import type { Zone } from '../lib/cours'
import { useDictee } from '../lib/dictee'
import { elideDe } from '../lib/elision'
import { select, success, tap } from '../lib/haptic'
import { copy } from '../lib/share'
import { vacancesDeLaZone, VILLES_DES_ZONES } from '../lib/vacances'
import { Aussi, Bouton, Carte, chez, Choix, Img, lautre, Maj, Tete, TeteDe, Titre3, type Regard } from './deuxBase'

const ici = (r: Pick<Regard, 'x'>, c: Cote) => (c === r.x.cote ? 'ici' : 'la')
const maison = (r: Regard, c: Cote) => r.maisons[c === r.x.cote ? 0 : 1]
type Marque = 'veut' | 'rend' | 'neuf'

/** Les vacances de la zone d'un rythme, lues sur cet appareil ; en attendant (ou sans réseau), celles de la base. */
export function useVacances(zone: string | undefined, base: Vacance[]): Vacance[] {
  const [l, setL] = useState<{ zone: string; v: Vacance[] } | null>(null)
  useEffect(() => {
    if (!zone) return
    let la = true
    void vacancesDeLaZone(zone as Zone).then((v) => la && v.length && setL({ zone, v: v.map(({ nom, debut, fin }) => ({ nom, debut, fin })) }))
    return () => { la = false }
  }, [zone])
  return l && l.zone === zone ? l.v : base
}

// ───── Où il est, et dans combien de dodos ça change ─────
export function useMinute(actif = true) {
  const [d, setD] = useState(() => new Date())
  useEffect(() => { if (!actif) return; const t = window.setInterval(() => setD(new Date()), 30000); const f = () => setD(new Date()); document.addEventListener('visibilitychange', f); return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', f) } }, [actif])
  return d
}
export function Chemin({ x, maisons, m }: { x: Deux; maisons: [string, string]; m: Date }) {
  const o = ouEnEst(gardeDe(x)!, m), p = o.prochain
  if (!p) return null
  const de = p.de === x.cote ? 0 : 1, vers = 1 - de, c = ['var(--ici-doux)', 'var(--la-doux)']
  return (
    <span className="deux-chemin" style={{ ['--de' as string]: c[de], ['--vers' as string]: c[vers] }} aria-hidden="true">
      <img src={`./art/${maisons[de]}.webp`} alt="" />
      <span className="deux-dodos">{o.dodos > 0 && o.dodos <= 3 && Array.from({ length: o.dodos }, (_, i) => <span key={i} className="deux-lune"><Img n="stickers/lune" size={19} /></span>)}<b>{o.dodos === 0 ? 'Aujourd’hui' : `${o.dodos} dodo${o.dodos > 1 ? 's' : ''}`}</b><MoveRight size={18} strokeWidth={2.6} color={vers ? 'var(--la-encre)' : 'var(--ici-encre)'} className="flex-none" /></span>
      <img src={`./art/${maisons[vers]}.webp`} alt="" />
    </span>
  )
}
/** Où il en est, en deux lignes. */
export function dire(x: Deux, m: Date): { titre: string; suite: string } {
  const p = x.fiche.prenom, a = x.autre, g = gardeDe(x), auj = jourDe(m)
  if (!g) {
    if (!x.relie) return x.jeton_fin && Date.parse(x.jeton_fin) < m.getTime() ? { titre: `Le lien ${elideDe(p)} a expiré`, suite: 'Touche pour en refaire un' } : { titre: `Le lien ${elideDe(p)} est prêt`, suite: `${a} ne l’a pas encore ouvert` }
    return enAttente(x, 'rythme')?.par === x.cote ? { titre: `${a} a reçu ta proposition`, suite: `En attente de sa réponse pour ${p}` } : { titre: `Il manque le rythme ${elideDe(p)}`, suite: `Chez qui il y a dodo, et quand` }
  }
  const o = ouEnEst(g, m), n = o.prochain, ici = o.ici === x.cote
  if (n?.jour === auj) return { titre: n.vers === x.cote ? `${p} arrive aujourd’hui` : `${p} va chez ${a} aujourd’hui`, suite: ouQuand(n)[0].toUpperCase() + ouQuand(n).slice(1) }
  return { titre: ici ? `${p} dort chez toi` : `${p} dort chez ${a}`, suite: !n ? 'Jusqu’à nouvel ordre' : `${ici ? `Puis chez ${a}` : 'Retour chez toi'} ${quand(n.jour, auj)} à ${direHeure(n.heure)}` }
}
export const direMoment = (s: string) => { const d = new Date(s), j = new Date(), meme = d.toDateString() === j.toDateString(); return `${meme ? 'Aujourd’hui' : new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d).replace(/^./, (c) => c.toUpperCase())}, ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}` }

// ───── Le mois ─────
export function Mois({ r, g, marques = {}, onJour, peut, depart, legende = true, className = '' }: { r: Regard; g: Garde; marques?: Record<string, Marque>; onJour?: (j: string) => void; peut?: (j: string) => boolean; depart?: string; legende?: boolean; className?: string }) {
  const premierDe = (j: string) => `${j.slice(0, 7)}-01`
  const [mois, setMois] = useState(() => premierDe(depart ?? r.auj))
  const sens = useRef(1)
  useEffect(() => { if (depart) { const m = premierDe(depart); setMois((v) => { sens.current = m < v ? -1 : 1; return m }) } }, [depart])
  const debut = premierDe(r.auj), dernier = premierDe(plus(debut, 335))
  const suivant = premierDe(plus(mois, 32)), avant = premierDe(plus(mois, -1)), nb = ecart(mois, suivant), vide = jourSemaine(mois)
  const jours = useMemo(() => Array.from({ length: nb }, (_, i) => { const j = plus(mois, i); return { j, hier: nuit(g, plus(j, -1)), soir: nuit(g, j) } }), [g, mois, nb])
  const aller = (m: string) => { sens.current = m < mois ? -1 : 1; select(); setMois(m) }
  const conges = r.x.vacances.filter((v) => g.vacances.includes(v) && v.debut < suivant && v.fin > mois && ecart(v.debut, v.fin) >= 11)[0]
  return (
    <Carte className={`px-3 pb-4 pt-2 ${className}`}>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => aller(avant)} disabled={mois <= debut} aria-label="Le mois d’avant" className="presse grid h-11 w-11 place-items-center rounded-full disabled:opacity-25"><ChevronLeft size={21} strokeWidth={2.5} /></button>
        <h2 className="font-rond text-[20px] font-extrabold" aria-live="polite">{direMois(mois)}</h2>
        <button type="button" onClick={() => aller(suivant)} disabled={mois >= dernier} aria-label="Le mois d’après" className="presse grid h-11 w-11 place-items-center rounded-full disabled:opacity-25"><ChevronRight size={21} strokeWidth={2.5} /></button>
      </div>
      <div className="dm-tetes mt-1" aria-hidden="true">{[...'LMMJVSD'].map((x, i) => <span key={i}>{x}</span>)}</div>
      <div key={mois} className="dm-vue dm-jours" style={{ ['--sens' as string]: sens.current }}>
        {Array.from({ length: vide }, (_, i) => <span key={`v${i}`} />)}
        {jours.map(({ j, hier, soir }, i) => {
          const col = (i + vide) % 7, change = hier !== soir, m = marques[j], R = 15, bord = (g_: boolean) => (g_ ? R : 0)
          const gauche: CSSProperties = { left: col === 0 ? 2 : -.5, right: '51%', borderRadius: `${bord(col === 0)}px ${R}px ${R}px ${bord(col === 0)}px` }
          const droite: CSSProperties = { left: '51%', right: col === 6 ? 2 : -.5, borderRadius: `${R}px ${bord(col === 6)}px ${bord(col === 6)}px ${R}px` }
          const tout: CSSProperties = { left: col === 0 ? 2 : -.5, right: col === 6 ? 2 : -.5, borderRadius: `${bord(col === 0)}px ${bord(col === 6)}px ${bord(col === 6)}px ${bord(col === 0)}px` }
          const fond = <>{change ? <><i data-c={ici(r, hier)} style={gauche} /><i data-c={ici(r, soir)} style={droite} /></> : <i data-c={ici(r, soir)} style={tout} />}<b>{i + 1}</b></>
          const attrs = { 'data-passe': j < r.auj || undefined, 'data-auj': j === r.auj || undefined, 'data-passage': (change && !m) || undefined, 'data-veut': m === 'veut' || undefined, 'data-rend': m === 'rend' || undefined, 'data-neuf': m === 'neuf' ? ici(r, soir) : undefined }
          const dit = `${direJour(j)}, ${change ? `${chez(r, hier)}, puis ` : ''}${chez(r, soir)}`
          if (!onJour) return <span key={j} className="dm-j" {...attrs}><span className="sr-only">{dit}</span>{fond}</span>
          const ok = !peut || peut(j)
          return <button key={j} type="button" className="dm-j" {...attrs} data-eteint={(!ok && j >= r.auj) || undefined} disabled={!ok} aria-pressed={!!m} aria-label={dit} onClick={() => (select(), onJour(j))}>{fond}</button>
        })}
      </div>
      {legende && <div className="dm-legende"><span><i style={{ background: 'var(--ici)' }} />Chez toi</span><span><i style={{ background: 'var(--la)' }} />Chez {r.x.autre}</span><span><i style={{ background: '#fff', boxShadow: '0 0 0 1px #cfc6e2,0 1px 4px rgba(60,40,120,.25)' }} />Passage</span></div>}
      {conges && g.rythme.vacances === 'moitie' && <p className="mt-3 flex items-center gap-3 rounded-[18px] bg-[#fff3db] px-3.5 py-2.5 text-[14.5px] leading-snug text-[#5b4210]"><Img n="picto-vacances" size={34} className="flex-none" /><span><b>{conges.nom}</b> : une moitié chacun, puis le rythme reprend tout seul.</span></p>}
    </Carte>
  )
}

// ───── Les passages ─────
const Jour = ({ j }: { j: string }) => { const [a, b] = direCourt(j).split(' '); return <span className="grid w-[46px] flex-none justify-items-center rounded-[14px] bg-[#f6f3fb] py-1.5"><span className="text-[12.5px] font-bold uppercase leading-none text-brume">{a.replace('.', '')}</span><b className="mt-1 font-rond text-[20px] font-extrabold leading-none">{b}</b></span> }
export const ouQuand = (p: Passage) => `${direHeure(p.heure)}${p.lieu === 'ecole' ? ', à l’école' : ''}`
export function Passages({ r, g, combien = 3 }: { r: Regard; g: Garde; combien?: number }) {
  const o = ouEnEst(g, r.maintenant), du = o.prochain?.jour
  const l = du ? passages(g, du, plus(du, 90)).slice(0, combien) : []
  if (!l.length) return null
  return (
    <Carte className="px-4 py-1">
      {l.map((p) => (
        <div key={p.jour} className="deux-ligne flex items-center gap-3 py-2.5">
          <Jour j={p.jour} />
          <span className="min-w-0 flex-1"><span className="block text-[16.5px] font-bold leading-tight">{r.x.fiche.prenom} {p.vers === r.x.cote ? 'arrive chez toi' : `va chez ${r.x.autre}`}</span><span className="mt-0.5 block text-[14.5px] text-brume">{p.jour.slice(0, 7) !== r.auj.slice(0, 7) ? `${direDate(p.jour)}, ` : ''}{ouQuand(p)}{p.motif === 'vacances' ? ' · vacances' : p.motif === 'echange' ? ' · échange' : ''}</span></span>
          <Img n={maison(r, p.vers)} size={38} className="flex-none" />
        </div>
      ))}
    </Carte>
  )
}

// ───── Proposer d'échanger une nuit ─────
const direTrajets = (n: number, p: string) => (n === 0 ? `Aucun trajet en plus pour ${p}` : n < 0 ? `${-n} trajet${n < -1 ? 's' : ''} en moins pour ${p}` : `${n} trajet${n > 1 ? 's' : ''} en plus pour ${p}`)
export function Echanger({ r, g, vert, onFini }: { r: Regard; g: Garde; vert?: boolean; onFini: (e: Echange) => void }) {
  const p = r.x.fiche.prenom, c = r.x.cote
  const [prend, setPrend] = useState<string | null>(null)
  const [rend, setRend] = useState<string | null>(null)
  const [erreur, setErreur] = useState('')
  const [sans, setSans] = useState<string[]>([])
  const suite = useRef<HTMLDivElement>(null)
  const choix = useMemo(() => (prend ? nuitsARendre(g, c, prend, r.auj) : []), [g, c, prend, r.auj])
  const dejaVue = (j: string) => g.echanges.some((e) => e.prend === j || e.rend === j)
  const rendable = (j: string) => !!prend && j > r.auj && ecart(r.auj, j) <= 180 && nuit(g, j) === c && !dejaVue(j)
  const toucher = (j: string) => {
    if (rendable(j)) return setRend(j)
    setPrend(j)
    setRend(nuitsARendre(g, c, j, r.auj)[0]?.jour ?? null)
    window.setTimeout(() => suite.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60)
  }
  const e: Echange | null = prend ? { pour: c, prend, rend } : null
  const t = e ? trajetsEnPlus(g, e, r.auj) : 0
  const cartes = (rend && !choix.some((x) => x.jour === rend) ? [{ jour: rend, trajets: t }, ...choix.slice(0, 2)] : [...choix]).sort((x, y) => x.jour.localeCompare(y.jour))
  const enCours = enAttente(r.x, 'echange')
  // un frère, une sœur qui a la même nuit au même endroit : l'échange vaut pour eux aussi, sauf si on l'enlève
  const aussi = e ? r.fratrie.filter((y) => { const h = gardeDe(y); return h && nuitDemandable(h, c, e.prend, r.auj) && (!e.rend || (nuit(h, e.rend) === c && !h.echanges.some((z) => z.prend === e.rend || z.rend === e.rend))) }) : []
  return (
    <div className="pb-4">
      <h2 className="mx-5 mb-3 font-rond text-[23px] font-extrabold leading-tight">Quelle nuit en plus avec {p}&nbsp;?</h2>
      <Mois r={r} g={g} onJour={toucher} peut={(j) => nuitDemandable(g, c, j, r.auj) || rendable(j)} marques={{ ...(prend ? { [prend]: 'veut' as const } : {}), ...(rend ? { [rend]: 'rend' as const } : {}) }} />
      <div ref={suite}>
        {!prend ? <p className="mx-7 mt-4 text-center text-[15.5px] leading-snug text-brume">Touche une nuit où {p} est chez {r.x.autre}.</p> : (
          <div className="dm-vue" style={{ ['--sens' as string]: 1 }}>
            <Titre3>{rend || cartes.length ? `La nuit que tu rends à ${r.x.autre}` : 'En échange'}</Titre3>
            <div className="mx-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label={`La nuit que tu rends à ${r.x.autre}`}>
              {cartes.map((x) => <button key={x.jour} type="button" role="radio" aria-checked={rend === x.jour} aria-label={direJour(x.jour)} onClick={() => (tap(), setRend(x.jour))} className="presse flex min-w-0 flex-col items-center rounded-[18px] px-1 py-2.5 transition-[background-color,box-shadow] duration-200" style={rend === x.jour ? { background: 'var(--la-doux)', boxShadow: 'inset 0 0 0 2.5px var(--la-vif)' } : { background: '#fff', boxShadow: 'inset 0 0 0 1.5px #e6e0f1' }}><span className="text-[14px] font-semibold text-brume">{direCourt(x.jour).split(' ')[0]}</span><b className="font-rond text-[21px] font-extrabold leading-tight">{direDate(x.jour).replace(/ .*/, '')}</b><span className="text-[13.5px] text-brume">{direDate(x.jour).split(' ')[1]}</span></button>)}
            </div>
            <button type="button" role="radio" aria-checked={rend === null} onClick={() => (tap(), setRend(null))} className="presse mx-4 mt-2 flex min-h-[48px] w-[calc(100%-32px)] items-center justify-center gap-2 rounded-[18px] px-4 text-[15.5px] font-bold transition-[background-color,box-shadow] duration-200" style={rend === null ? { background: 'var(--la-doux)', boxShadow: 'inset 0 0 0 2.5px var(--la-vif)' } : { background: '#fff', boxShadow: 'inset 0 0 0 1.5px #e6e0f1' }}>Rien en retour</button>
            <p aria-live="polite" className={`mx-4 mt-3 flex items-center justify-center gap-2 rounded-[18px] px-4 py-3 text-center text-[15px] font-semibold leading-snug ${t <= 0 ? 'bg-vert-doux text-vert-fonce' : 'bg-[#fff3db] text-[#5b4210]'}`}>{t <= 0 ? <CircleCheck size={19} strokeWidth={2.5} className="flex-none" /> : <ArrowLeftRight size={18} strokeWidth={2.5} className="flex-none" />}{direTrajets(t, p)}</p>
            <Aussi liste={aussi} sans={sans} onChange={setSans} />
            <div className="mx-4 mt-5"><Bouton vert={vert} onClick={async () => {
              setErreur('')
              try { for (const y of [r.x, ...aussi.filter((z) => !sans.includes(z.id))]) await r.agir('proposer', { genre: 'echange', contenu: e }, y.id); success(); onFini(e!) } catch (x) { setErreur((x as Error).message || 'Réessaie.') }
            }}><Send size={18} strokeWidth={2.4} />Proposer à {r.x.autre}</Bouton></div>
            {erreur && <p role="alert" className="mx-6 mt-2 text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
            <p className="mx-8 mt-2.5 text-center text-[14.5px] leading-snug text-brume">{enCours?.par === c ? 'Cette demande remplace celle qui attend encore.' : `Rien ne change tant que ${r.x.autre} n’a pas dit oui.`}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ───── Répondre ─────
const Bloc = ({ r, c, vif }: { r: Regard; c: Cote; vif?: boolean }) => <span className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[18px] px-1 py-2" style={{ background: vif ? `var(--${ici(r, c)}-doux)` : 'transparent', opacity: vif ? 1 : .55 }}><Img n={maison(r, c)} size={48} /><span className={`max-w-full text-center text-[14px] leading-tight [overflow-wrap:anywhere] ${vif ? 'font-bold' : 'font-semibold line-through'}`}>{Maj(chez(r, c))}</span></span>
const Nuit = ({ r, j, vers }: { r: Regard; j: string; vers: Cote }) => <div className="deux-ligne flex items-center gap-2 py-3"><Jour j={j} /><Bloc r={r} c={autreCote(vers)} /><MoveRight size={20} strokeWidth={2.6} className="flex-none text-[#3b3450]" aria-hidden="true" /><Bloc r={r} c={vers} vif /></div>
const Bouge = ({ r, b }: { r: Regard; b: { avant: Passage | null; apres: Passage | null } }) => {
  const p = (b.apres ?? b.avant)!, dit = (x: Passage) => `${direCourt(x.jour)}, ${direHeure(x.heure)}`
  return <div className="deux-ligne flex items-center gap-3 py-2.5"><Img n={maison(r, p.vers)} size={36} className="flex-none" /><span className="min-w-0 flex-1"><span className="block text-[14.5px] text-brume">{p.vers === r.x.cote ? 'Arrivée chez toi' : `Départ chez ${r.x.autre}`}</span><span className="block text-[16px] font-bold leading-snug">{b.avant && <s className="mr-2 font-medium text-brume">{dit(b.avant)}</s>}{b.apres ? dit(b.apres) : 'plus de trajet'}</span></span></div>
}
export function Repondre({ r, d, vert, onAutre, onFini }: { r: Regard; d: Demande; vert?: boolean; onAutre: () => void; onFini: (oui: boolean) => void }) {
  const [voir, setVoir] = useState(false)
  const [erreur, setErreur] = useState('')
  // la même demande pour son frère ou sa sœur : une seule réponse
  const aussi = r.fratrie.filter((y) => memeDemande(y, d)), p = nomsDe([r.x.fiche, ...aussi.map((y) => y.fiche)]), a = r.x.autre
  const repondre = async (oui: boolean) => {
    setErreur('')
    try { await r.agir('repondre', { demande: d.id, oui }); for (const y of aussi) await r.agir('repondre', { demande: memeDemande(y, d)!.id, oui }, y.id); if (oui) success(); onFini(oui) } catch (x) { setErreur((x as Error).message || 'Réessaie.') }
  }
  const tete = (t: ReactNode) => <div className="flex flex-col items-center px-6 pt-1 text-center"><TeteDe m={r.lui} maison={r.maisons[1]} size={68} ring /><h2 className="mt-4 font-rond text-[25px] font-extrabold leading-tight [text-wrap:balance]">{t}</h2></div>
  const bas = (oui: string, autre: string, note: string, possible = true) => (
    <div className="mx-4 mt-5 flex flex-col gap-2">
      {possible && <Bouton vert={vert} onClick={() => repondre(true)}><Check size={19} strokeWidth={3} />{oui}</Bouton>}
      <Bouton vert={vert} genre="doux" onClick={onAutre}>{autre}</Bouton>
      {d.genre === 'echange' && <Bouton genre="texte" onClick={() => repondre(false)}>{possible ? 'Pas cette fois' : 'Refermer la demande'}</Bouton>}
      {erreur && <p role="alert" className="text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
      <p className="mx-4 text-center text-[14.5px] leading-snug text-brume">{note}</p>
    </div>
  )
  const vac = useVacances(d.genre === 'rythme' ? d.contenu.zone : undefined, r.x.vacances)
  if (d.genre === 'rythme') {
    const g: Garde = { rythme: d.contenu, vacances: vac, echanges: r.x.echanges }
    return (
      <div className="pb-4">
        {tete(r.x.rythme ? `${a} propose un nouveau rythme pour ${p}` : `${a} te propose un rythme pour ${p}`)}
        <div className="mt-5"><Resume r={r} rythme={d.contenu} /></div>
        <PremierPassage r={r} g={g} />
        <Depli ouvert={voir} onOuvrir={() => setVoir(!voir)} titre="Voir sur le mois"><Mois r={{ ...r, x: { ...r.x, vacances: vac } }} g={g} className="!mx-0 !shadow-none" /></Depli>
        {bas('D’accord', 'Proposer autre chose', 'Plus tard, chacun peut demander un changement.')}
      </div>
    )
  }
  const e = d.contenu, g = r.g!, apres: Garde = { ...g, echanges: [...g.echanges, e] }, passe = e.prend < r.auj || (!!e.rend && e.rend < r.auj), t = trajetsEnPlus(g, e, r.auj), bien = !!e.rend && t <= 0
  return (
    <div className="pb-4">
      {tete(<>{e.rend ? `${a} propose d’échanger une nuit` : `${a} demande une nuit en plus`}{r.fratrie.length > 0 && <span className="mt-1 block font-sans text-[16.5px] font-semibold tracking-normal text-brume">Pour {p}</span>}</>)}
      <Carte className="mt-5 px-3.5 py-1">
        {[{ j: e.prend, vers: e.pour }, ...(e.rend ? [{ j: e.rend, vers: autreCote(e.pour) }] : [])].sort((x, y) => x.j.localeCompare(y.j)).map((n) => <Nuit key={n.j} r={r} {...n} />)}
      </Carte>
      {passe ? <p className="mx-4 mt-3 rounded-[18px] bg-[#fff3db] px-4 py-3 text-center text-[15px] font-semibold leading-snug text-[#5b4210]">Cette date est passée : la demande ne sert plus.</p> : <>
        <p className={`mx-4 mt-3 flex items-center justify-center gap-2 rounded-[18px] px-4 py-3 text-center text-[15px] font-semibold leading-snug ${bien ? 'bg-vert-doux text-vert-fonce' : 'bg-[#fff3db] text-[#5b4210]'}`}>{bien ? <CircleCheck size={18} strokeWidth={2.5} className="flex-none" /> : <ArrowLeftRight size={18} strokeWidth={2.5} className="flex-none" />}<span>{e.rend ? 'Une nuit contre une nuit' : 'Rien en retour'} · {direTrajets(t, p).replace(` pour ${p}`, '').replace('Aucun', 'aucun')}</span></p>
        <Depli ouvert={voir} onOuvrir={() => setVoir(!voir)} titre="Voir sur le mois">
          <Mois r={r} g={apres} depart={e.prend} marques={{ [e.prend]: 'neuf', ...(e.rend ? { [e.rend]: 'neuf' as const } : {}) }} className="!mx-0 !shadow-none" />
          <h3 className="mx-4 mt-1 font-rond text-[17px] font-extrabold">Ce qui bouge</h3>
          <div className="px-4 pb-2">{ceQuiBouge(g, e).map((b, i) => <Bouge key={i} r={r} b={b} />)}</div>
        </Depli></>}
      {bas('D’accord', 'Proposer un autre jour', 'Pas de raison à donner.', !passe)}
    </div>
  )
}
function Depli({ ouvert, onOuvrir, titre, children }: { ouvert: boolean; onOuvrir: () => void; titre: string; children: ReactNode }) {
  return (
    <Carte className="mt-3 overflow-hidden">
      <button type="button" aria-expanded={ouvert} onClick={() => (tap(), onOuvrir())} className="presse flex min-h-[50px] w-full items-center justify-center gap-2 text-[16px] font-bold text-(--ici-encre)"><CalendarDays size={18} strokeWidth={2.4} />{titre}<ChevronDown size={17} strokeWidth={2.6} className={`transition-transform duration-300 ${ouvert ? 'rotate-180' : ''}`} /></button>
      <div className="deux-depli" data-ouvert={ouvert || undefined}><div {...(ouvert ? {} : { inert: '' })}>{children}</div></div>
    </Carte>
  )
}

// ───── Le rythme ─────
export const Points = ({ r, cycle }: { r: Pick<Regard, 'x'>; cycle: string }) => <span className="deux-points mt-2" aria-hidden="true">{[...cycle].map((c, i) => <i key={i} data-c={ici(r, c as Cote)} />)}</span>
export const Resume = ({ r, rythme }: { r: Regard; rythme: Rythme & { zone?: string } }) => (
  <Carte className="px-4 py-1">
    <div className="deux-ligne py-3"><span className="block text-[14.5px] text-brume">Le rythme</span><b className="block text-[17px] leading-tight">{direRythme(rythme)}</b><Points r={r} cycle={rythme.cycle} /></div>
    <div className="deux-ligne py-3"><span className="block text-[14.5px] text-brume">Le passage</span><b className="block text-[17px] leading-tight">{direPassages(rythme)}</b></div>
    <div className="deux-ligne py-3"><span className="block text-[14.5px] text-brume">Les vacances{rythme.zone ? ` · zone ${rythme.zone}` : ''}</span><b className="block text-[17px] leading-tight">{rythme.vacances === 'moitie' ? 'Moitié chacun' : 'Comme d’habitude'}</b></div>
  </Carte>
)
const PremierPassage = ({ r, g }: { r: Regard; g: Garde }) => {
  const p = passages(g, r.auj, plus(r.auj, 60)).find((x) => x.vers === r.x.cote && (x.jour > r.auj))
  return p ? <div className="mx-4 mt-3 flex items-center gap-3 rounded-[20px] px-4 py-2.5" style={{ background: 'var(--ici-doux)', color: 'var(--ici-encre)' }}><Img n={r.maisons[0]} size={46} className="flex-none" /><p className="text-[15.5px] leading-snug"><b>Prochaine arrivée chez toi</b><br />{direJour(p.jour)}, {direHeure(p.heure)}</p></div> : null
}
const MODELES: { k: Modele; t: string }[] = [{ k: 'semaine', t: 'Une semaine sur deux' }, { k: 'weekend', t: 'Un week-end sur deux' }, { k: '2255', t: '2-2-5-5' }, { k: '223', t: '2-2-3' }]
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
const Q = ({ titre, children }: { titre: string; children: ReactNode }) => <div className="deux-ligne px-4 py-3.5"><h3 className="mb-2.5 text-[16px] font-bold leading-tight">{titre}</h3>{children}</div>

export function Regler({ r, zoneConnue, vert, onFini }: { r: Regard; zoneConnue?: Zone | null; vert?: boolean; onFini: () => void }) {
  const p = r.x.fiche.prenom, a = r.x.autre, moi = r.x.cote, lui = lautre(r)
  // ce qui attend déjà (la mienne, ou celle de l'autre à laquelle on répond « autre chose »), sinon le rythme en cours
  const base = enAttente(r.x, 'rythme')?.contenu ?? r.x.rythme
  const [v, setV] = useState<Rythme & { zone?: string }>(() => base ?? { ...rythmeDeDepart(r.auj, { premiere: moi, cycle: cycleDe('semaine') }), zone: zoneConnue ?? undefined })
  const [touche, setTouche] = useState(!!base)
  const [sans, setSans] = useState<string[]>([])
  // un frère, une sœur : partir de son rythme ; et proposer le même à ceux qui n'en ont pas, ou qui suivent déjà le même
  const comme = r.x.rythme ? undefined : r.fratrie.find((y) => y.rythme), aussi = r.fratrie.filter((y) => (!y.rythme && !enAttente(y, 'rythme')) || (!!r.x.rythme && !!y.rythme && y.rythme.cycle === r.x.rythme.cycle && ecart(r.x.rythme.ref, y.rythme.ref) % 14 === 0))
  const [phrase, setPhrase] = useState('')
  const vac = useVacances(v.zone, r.x.vacances)
  const [erreur, setErreur] = useState('')
  const champ = useRef<HTMLTextAreaElement>(null)
  const g = useMemo<Garde>(() => ({ rythme: v, vacances: vac, echanges: [] }), [v, vac])
  // « ce soir, il dort chez… » ; pendant des vacances partagées, ce soir ne dit rien du rythme : on demande pour la rentrée
  const conge = vacancesDuJour(g, r.auj), repere = conge ? conge.v.fin : r.auj
  const sansVacances = useMemo<Garde>(() => ({ rythme: { ...v, vacances: 'rythme' }, vacances: [], echanges: [] }), [v])
  const soir = nuit(sansVacances, repere)
  const poser = (n: Rythme & { zone?: string }, chezQui: Cote = soir) => { setTouche(true); setV({ ...n, ...calerCeSoir({ ...n, ref: lundiDe(r.auj) }, repere, chezQui), zone: n.zone }) }
  const jp = jourDuPassage(v) ?? 4
  const principal: Cote = [...v.cycle].filter((c) => c === 'a').length >= 7 ? 'a' : 'b', mardi = v.modele === 'weekend' && v.cycle[1] !== v.cycle[0]
  const lire = (t: string) => {
    setPhrase(t)
    const l = lirePhrase(t, a)
    if (!l.modele && l.jour == null && !l.heure && !l.lieu && !l.vacances) return
    // la phrase dit « moi » : c'est mon côté, pas toujours le « a »
    const c = (x?: Cote) => (x ? (moi === 'a' ? x : autreCote(x)) : undefined)
    poser({ ...appliquerPhrase(v, { ...l, principal: c(l.principal) }), zone: v.zone }, c(l.ceSoir) ?? soir)
  }
  const compris = useMemo(() => { const l = lirePhrase(phrase, a); return !!l.modele }, [phrase, a])
  const dictee = useDictee(lire, () => champ.current)
  const auCalendrier = v.vacances === 'moitie' && !v.zone
  return (
    <div className="pb-4">
      <h2 className="mx-5 mb-3 font-rond text-[23px] font-extrabold leading-tight">Chez qui dort {p}, et quand&nbsp;?</h2>
      {comme && <button type="button" onClick={() => (tap(), setTouche(true), setV({ ...comme.rythme! }))} className="presse mx-4 mb-3 flex w-[calc(100%-32px)] items-center gap-3 rounded-[24px] px-3.5 py-2.5 text-left" style={{ background: 'var(--ici-doux)', color: 'var(--ici-encre)' }}><Tete m={comme.fiche} size={44} /><span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">Comme {comme.fiche.prenom}</b><span className="mt-0.5 block text-[14.5px] leading-snug">{direRythme(comme.rythme!)}</span></span><Check size={20} strokeWidth={3} className={`flex-none transition-opacity ${v.cycle === comme.rythme!.cycle && v.ref === comme.rythme!.ref ? '' : 'opacity-0'}`} /></button>}
      <Carte className="flex items-end gap-2 p-3">
        <label className="min-w-0 flex-1"><span className="sr-only">Votre rythme, avec tes mots</span>
          <textarea ref={champ} value={phrase} onChange={(e) => lire(e.target.value)} rows={3} maxLength={300} placeholder="Une semaine sur deux, on change le vendredi après l’école." className="block w-full resize-none bg-transparent px-1.5 py-1 text-[16.5px] leading-snug outline-hidden placeholder:text-brume" /></label>
        <button type="button" onClick={() => (tap(), dictee.demarrer())} aria-label={dictee.etat === 'ecoute' ? 'Arrêter la dictée' : 'Dicter'} className={`presse grid h-12 w-12 flex-none place-items-center rounded-full text-white ${dictee.etat === 'ecoute' ? 'bg-[#e5484d]' : vert ? 'bg-[#2f7d57]' : 'bg-teinte'}`}>{dictee.etat === 'ecoute' ? <Square size={17} fill="#fff" /> : <Mic size={21} strokeWidth={2.4} />}</button>
      </Carte>
      {dictee.etat === 'clavier' && <p className="mx-6 mt-2 text-[14.5px] leading-snug text-brume">Touche le micro de ton clavier pour dicter.</p>}
      {phrase.length > 14 && <p aria-live="polite" className={`mx-6 mt-2 flex items-center gap-1.5 text-[15px] font-semibold leading-snug ${compris ? 'text-vert-fonce' : 'text-brume'}`}>{compris ? <><CircleCheck size={17} strokeWidth={2.6} className="flex-none" />C’est compris, vérifie juste en dessous</> : 'Choisis le rythme juste en dessous.'}</p>}
      <Carte className="mt-3">
        <Q titre="Le rythme"><Choix vert={vert} label="Le rythme" v={v.modele === 'perso' ? null : v.modele} options={MODELES} onChange={(k) => poser({ ...v, modele: k, cycle: cycleDe(k, { jour: jp, principal: moi }) })} /></Q>
        {v.modele === 'weekend' && <Q titre={`La semaine, ${p} dort`}><Choix vert={vert} label="La semaine" v={principal} options={[{ k: moi, t: 'Chez toi' }, { k: lui, t: `Chez ${a}` }]} onChange={(k) => poser({ ...v, cycle: cycleDe('weekend', { principal: k, mardi }) })} />
          <div className="mt-2"><Choix vert={vert} label="Et le mardi soir" v={mardi ? 'oui' : 'non'} options={[{ k: 'non', t: 'Tous les soirs d’école' }, { k: 'oui', t: 'Sauf le mardi soir' }]} onChange={(k) => poser({ ...v, cycle: cycleDe('weekend', { principal, mardi: k === 'oui' }) })} /></div></Q>}
        {v.modele === 'semaine' && <Q titre="On change le"><div role="radiogroup" aria-label="Le jour du passage" className="grid grid-cols-7 gap-1.5">{JOURS.map((j, i) => <button key={j} type="button" role="radio" aria-checked={jp === i} aria-label={j} onClick={() => (tap(), poser({ ...v, cycle: cycleDe('semaine', { jour: i }) }))} className="presse grid h-11 place-items-center rounded-full text-[15.5px] font-bold uppercase" style={jp === i ? { background: 'var(--ici-doux)', boxShadow: 'inset 0 0 0 2px var(--ici-vif)' } : { boxShadow: 'inset 0 0 0 1.5px #e2daf1' }}>{j[0]}</button>)}</div></Q>}
        <Q titre={conge ? `Après les vacances, le ${direDate(repere)}, ${p} dort` : `Ce soir, ${p} dort`}><Choix vert={vert} label="Pour caler le rythme" v={soir} options={[{ k: moi, t: 'Chez toi' }, { k: lui, t: `Chez ${a}` }]} onChange={(k) => poser(v, k)} /></Q>
        <Q titre="Deux semaines type">
          <p className="-mt-1.5 mb-2.5 text-[14.5px] leading-snug text-brume">Une nuit différente ? Touche-la.</p>
          <div className="deux-quinze mb-1.5 text-center text-[12.5px] font-bold text-brume" aria-hidden="true">{JOURS.map((j) => <span key={j} className="!h-auto uppercase">{j[0]}</span>)}</div>
          <div className="deux-quinze">{[...v.cycle].map((c, i) => <button key={i} type="button" data-c={ici(r, c as Cote)} aria-label={`${JOURS[i % 7]}, semaine ${i < 7 ? 1 : 2} : ${chez(r, c as Cote)}`} onClick={() => { const n = [...v.cycle]; n[i] = autreCote(c as Cote); const cycle = n.join(''); if (!/a/.test(cycle) || !/b/.test(cycle)) return; select(); setTouche(true); setV({ ...v, modele: 'perso', cycle }) }}>{c === moi ? 'Toi' : a.slice(0, 1).toUpperCase()}</button>)}</div>
        </Q>
        <Q titre="Le passage">
          <div className="flex flex-wrap items-center gap-2"><label className="flex min-h-11 items-center gap-2 rounded-full bg-[#f3eefb] pl-4 pr-3 text-[15.5px] font-bold">À<input type="time" value={v.heure} onChange={(e) => e.target.value && (setTouche(true), setV({ ...v, heure: e.target.value }))} className="bg-transparent font-bold outline-hidden" /></label>
            <Choix vert={vert} label="Où" v={v.lieu} options={[{ k: 'ecole', t: 'À l’école' }, { k: 'maison', t: 'À la maison' }]} onChange={(k) => (setTouche(true), setV({ ...v, lieu: k }))} /></div></Q>
        <Q titre="Les vacances">
          <Choix vert={vert} label="Les vacances" v={v.vacances} options={[{ k: 'moitie', t: 'Moitié chacun' }, { k: 'rythme', t: 'Comme d’habitude' }]} onChange={(k) => (setTouche(true), setV({ ...v, vacances: k }))} />
          {v.vacances === 'moitie' && <><h4 className="mb-2 mt-4 text-[15px] font-semibold text-brume">Cette année, la première moitié</h4><Choix vert={vert} label="La première moitié" v={v.premiere} options={[{ k: moi, t: 'Chez toi' }, { k: lui, t: `Chez ${a}` }]} onChange={(k) => (setTouche(true), setV({ ...v, premiere: k }))} />
            <h4 className="mb-2 mt-4 text-[15px] font-semibold text-brume">La zone de son école</h4><Choix vert={vert} label="La zone" v={(v.zone as Zone) ?? null} options={(['A', 'B', 'C'] as const).map((z) => ({ k: z, t: `Zone ${z}` }))} onChange={(k) => (setTouche(true), setV({ ...v, zone: k }))} />
            {v.zone && <p className="mt-2 text-[14px] leading-snug text-brume">{VILLES_DES_ZONES[v.zone as Zone]}</p>}</>}
        </Q>
      </Carte>
      <Titre3>Voilà ce que ça donne</Titre3>
      <Mois r={{ ...r, x: { ...r.x, vacances: vac } }} g={g} />
      <Aussi liste={aussi} sans={sans} onChange={setSans} />
      <div className="mx-4 mt-5"><Bouton vert={vert} desactive={!touche && !phrase && !!base} onClick={async () => {
        if (auCalendrier) return setErreur('Choisis d’abord la zone de son école.')
        setErreur('')
        try { for (const y of [r.x, ...aussi.filter((z) => !sans.includes(z.id))]) await r.agir('proposer', { genre: 'rythme', contenu: v, vacances: vac }, y.id); success(); onFini() } catch (x) { setErreur((x as Error).message || 'Réessaie.') }
      }}><Send size={18} strokeWidth={2.4} />Proposer à {a}</Bouton></div>
      {erreur && <p role="alert" className="mx-6 mt-2 text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
      <p className="mx-8 mt-2.5 text-center text-[14.5px] leading-snug text-brume">Rien n’est décidé tant que {a} n’a pas dit oui.</p>
    </div>
  )
}

// ───── Ce qui a été dit ─────
const dateHeure = (s: string) => { const d = new Date(s); return `${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(d)}, ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}` }
const ETATS = { oui: ['Accepté', '#e2f0e7', '#236345'], non: ['Refusé', '#efecf4', '#5b5669'], attend: ['En attente', '#fff3db', '#6b4a0e'], annule: ['Retiré', '#efecf4', '#5b5669'] } as const
export const direDemande = (d: Demande) => (d.genre === 'rythme' ? `Rythme : ${direRythme(d.contenu).toLowerCase()}` : d.contenu.rend ? `Nuit du ${direDate(d.contenu.prend)} contre nuit du ${direDate(d.contenu.rend)}` : `Nuit du ${direDate(d.contenu.prend)}, rien en retour`)
export function Traces({ r }: { r: Regard }) {
  const Qui = ({ c, children }: { c: Cote; children: ReactNode }) => <span className="flex items-center gap-2.5 text-[14.5px] leading-snug"><TeteDe m={c === r.x.cote ? r.moi : r.lui} maison={maison(r, c)} size={28} />{children}</span>
  if (!r.x.demandes.length) return <p className="mx-8 mt-8 text-center text-[16px] leading-snug text-brume">Rien pour l’instant. Vos demandes et vos réponses s’écriront ici.</p>
  return (
    <div className="flex flex-col gap-3 pb-4">
      {r.x.demandes.map((d) => {
        const [t, fond, encre] = ETATS[d.etat], moi = d.par === r.x.cote, a = r.x.autre
        return (
          <Carte key={d.id} className="px-4 py-3.5">
            <div className="flex items-start gap-2"><b className="min-w-0 flex-1 text-[16.5px] leading-snug">{direDemande(d)}</b><span className="flex-none rounded-full px-3 py-1.5 text-[13.5px] font-bold" style={{ background: fond, color: encre }}>{t}</span></div>
            <div className="mt-3 flex flex-col gap-2"><Qui c={d.par}>{moi ? 'Tu proposes' : `${a} propose`} · {dateHeure(d.created_at)}</Qui>
              {d.repondu_at && d.etat !== 'attend' && <Qui c={d.etat === 'annule' ? d.par : autreCote(d.par)}>{d.etat === 'annule' ? (moi ? 'Tu retires ta demande' : `${a} retire sa demande`) : `${moi ? `${a} dit` : 'Tu dis'} ${d.etat === 'oui' ? 'oui' : 'non'}`} · {dateHeure(d.repondu_at)}</Qui>}</div>
          </Carte>
        )
      })}
      <p className="mx-8 text-center text-[14.5px] leading-snug text-brume">Personne ne peut modifier ni effacer une ligne.</p>
    </div>
  )
}

// ───── Dans l'agenda du téléphone ─────
const IPHONE = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))
const ORDINATEUR = typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches
export function Abonner({ r, g, vert, ouvrir }: { r: Regard; g: Garde | null; vert?: boolean; ouvrir: (url: string) => void }) {
  const [ou, setOu] = useState<'apple' | 'google'>(IPHONE || !/Android/.test(navigator.userAgent) ? 'apple' : 'google')
  const [copie, setCopie] = useState(false)
  const p = r.x.fiche.prenom, a = r.x.agenda!, l = g ? passages(g, r.auj, plus(r.auj, 75)).filter((x) => x.jour > r.auj).slice(0, 2) : []
  const pr = l[0]
  return (
    <div className="pb-4">
      <div className="mx-4"><Choix vert={vert} label="Ton agenda" v={ou} options={[{ k: 'apple', t: 'iPhone, iPad, Mac' }, { k: 'google', t: 'Google Agenda' }]} onChange={setOu} /></div>
      {l.length > 0 && <Carte className="mt-4 px-4 py-3.5"><p className="mb-1 text-[14.5px] font-semibold text-brume">Ce qui s’y écrira</p>{l.map((x) => <p key={x.jour} className="mt-2 flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-[15.5px] font-bold leading-tight" style={{ background: `var(--${ici(r, x.vers)}-doux)`, color: `var(--${ici(r, x.vers)}-encre)` }}>{p} {x.vers === r.x.cote ? 'arrive' : 'part'}<span className="ml-auto text-right text-[14px] font-semibold">{direCourt(x.jour)}, {direHeure(x.heure)}</span></p>)}</Carte>}
      {ou === 'apple' ? (
        <div className="mx-4 mt-5"><Bouton vert={vert} onClick={() => ouvrir(adresseIphone(a))}><CalendarPlus size={19} strokeWidth={2.4} />M’abonner</Bouton><p className="mx-4 mt-2.5 text-center text-[14.5px] leading-snug text-brume">Touche « S’abonner » dans la fenêtre qui s’ouvre. Ensuite, il se met à jour tout seul.</p></div>
      ) : (
        <>
          <Carte className="mt-4 px-4 py-1">{(ORDINATEUR ? ['Copie l’adresse', 'Dans Google Agenda, à côté de « Autres agendas », touche +', 'Choisis « À partir de l’URL », et colle'] : ['Copie l’adresse, et envoie-la à ton ordinateur', 'Là-bas, dans Google Agenda, à côté de « Autres agendas », clique sur +', 'Choisis « À partir de l’URL », et colle']).map((t, i) => <p key={t} className="deux-ligne flex items-center gap-3 py-3 text-[15.5px] font-medium leading-snug"><b className="grid h-8 w-8 flex-none place-items-center rounded-full font-rond text-[16px]" style={{ background: 'var(--ici-doux)', color: 'var(--ici-encre)' }}>{i + 1}</b>{t}</p>)}</Carte>
          <div className="mx-4 mt-4 flex flex-col gap-2"><Bouton vert={vert} onClick={async () => { if (await copy(adresseAgenda(a))) { success(); setCopie(true); window.setTimeout(() => setCopie(false), 2400) } }}>{copie ? <><Check size={19} strokeWidth={3} />Adresse copiée</> : <><Copy size={18} strokeWidth={2.4} />Copier l’adresse</>}</Bouton>
            {pr && <Bouton genre="doux" vert={vert} onClick={() => ouvrir(passageGoogle(`${p} ${pr.vers === r.x.cote ? 'arrive' : 'part'}`, heureUtc(pr.jour, pr.heure), pr.lieu === 'ecole' ? 'À l’école' : ''))}>Ajouter juste le prochain passage</Bouton>}
            {!ORDINATEUR && <p className="mx-4 text-center text-[14.5px] leading-snug text-brume">Google ne propose cet abonnement que sur un ordinateur. Après, il apparaît aussi sur ton téléphone.</p>}</div>
        </>
      )}
      <p className="mx-4 mt-4 rounded-[18px] bg-[#fff3db] px-4 py-3 text-[14.5px] leading-snug text-[#5b4210]">Un agenda peut prendre jusqu’à une journée de retard. Le jour même, regarde plutôt {r.invite ? 'cette page' : 'dans Nidoo'}.</p>
    </div>
  )
}
