// Ce qu'on fait à deux pour un enfant : lire le mois, échanger une nuit, répondre, régler le rythme, l'avoir dans son
// agenda. Les mêmes écrans dans l'appli et sur la page du lien (enfant.html) ; `Regard` dit qui regarde.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeftRight, CalendarDays, CalendarPlus, Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Copy, Mic, MoveRight, Send, Square } from 'lucide-react'
import { appliquerPhrase, autreCote, calerCeSoir, ceQuiBouge, cycleDe, direCourt, direDate, direHeure, direJour, direMois, direPassages, direRythme, ecart, heureUtc, jourDuPassage, jourSemaine, lirePhrase, lundiDe, nuit, nuitDemandable, nuitsARendre, jourDe, ouEnEst, passages, plus, quand, rythmeDeDepart, trajetsEnPlus, vacancesDuJour, type Cote, type Echange, type Garde, type Modele, type Passage, type Rythme, type Vacance } from '../lib/garde'
import { adresseAgenda, adresseIphone, enAttente, gardeDe, memeDemande, nomsDe, passageGoogle, type Demande, type Deux } from '../lib/deuxMaisons'
import type { Zone } from '../lib/cours'
import { useDictee } from '../lib/dictee'
import { colle, direNuits, direQuand, inverse, Sujet } from '../lib/deuxMots'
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

// ───── Où il est, et dans combien de nuits ça change ─────
export function useMinute(actif = true) {
  const [d, setD] = useState(() => new Date())
  useEffect(() => { if (!actif) return; const t = window.setInterval(() => setD(new Date()), 30000); const f = () => setD(new Date()); document.addEventListener('visibilitychange', f); return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', f) } }, [actif])
  return d
}
export function Chemin({ x, maisons, m, plusieurs }: { x: Deux; maisons: [string, string]; m: Date; /** des frères et sœurs, sur la même carte */ plusieurs?: boolean }) {
  const o = ouEnEst(gardeDe(x)!, m), p = o.prochain
  if (!p) return null
  const de = p.de === x.cote ? 0 : 1, vers = 1 - de, c = ['var(--ici-doux)', 'var(--la-doux)']
  return (
    <span className="deux-chemin" style={{ ['--de' as string]: c[de], ['--vers' as string]: c[vers] }} aria-hidden="true">
      <img src={`./art/${maisons[de]}.webp`} alt="" />
      <span className="deux-nuits">{o.dodos > 0 && <span className="deux-lune"><Img n="stickers/lune" size={21} /></span>}<b>{direNuits(o.dodos, o.ici === x.cote, plusieurs)}</b></span>
      <img src={`./art/${maisons[vers]}.webp`} alt="" />
    </span>
  )
}
/** Où il en est, en deux lignes. `eux` : lui et ses frères et sœurs, quand ils vont ensemble. */
export function dire(x: Deux, m: Date, eux: Deux['fiche'][] = [x.fiche]): { titre: string; suite: string } {
  const p = nomsDe(eux), n_ = eux.length > 1, a = x.autre, g = gardeDe(x), auj = jourDe(m)
  if (!g) {
    if (!x.relie) return x.jeton_fin && Date.parse(x.jeton_fin) < m.getTime() ? { titre: 'Ton invitation a expiré', suite: `Touche pour en envoyer une nouvelle à ${a}` } : { titre: `Ton invitation attend ${a}`, suite: `Pour partager le planning ${elideDe(p)}` }
    return enAttente(x, 'rythme')?.par === x.cote ? { titre: `${a} n’a pas encore répondu`, suite: `Tu lui as proposé un planning pour ${p}` } : { titre: `Le planning ${elideDe(p)}`, suite: `Il reste à le choisir avec ${a}` }
  }
  const o = ouEnEst(g, m), n = o.prochain, la = o.ici === x.cote
  if (n?.jour === auj) return { titre: n.vers === x.cote ? `${p} ${n_ ? 'arrivent' : 'arrive'} chez toi aujourd’hui` : `${p} ${n_ ? 'rejoignent' : 'rejoint'} ${a} aujourd’hui`, suite: `À ${ouQuand(n)}` }
  return {
    titre: `${p} ${n_ ? 'dorment' : 'dort'} ${la ? 'chez toi' : `chez ${a}`} ce soir`,
    suite: !n ? 'Aucun changement de maison prévu' : la ? `${Sujet(eux)} ${n_ ? 'rejoignent' : 'rejoint'} ${a} ${direQuand(n, auj)}.` : `${Sujet(eux)} ${n_ ? 'reviennent' : 'revient'} chez toi ${direQuand(n, auj)}.`,
  }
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
      {legende && <div className="dm-legende"><span><i style={{ background: 'var(--ici)' }} />Chez toi</span><span><i style={{ background: 'var(--la)' }} />Chez {r.x.autre}</span><span><i style={{ background: '#fff', boxShadow: '0 0 0 1px #cfc6e2,0 1px 4px rgba(60,40,120,.25)' }} />Changement</span></div>}
      {conges && g.rythme.vacances === 'moitie' && <p className="mt-3 flex items-center gap-3 rounded-[18px] bg-[#fff3db] px-3.5 py-2.5 text-[14.5px] leading-snug text-[#5b4210]"><Img n="picto-vacances" size={34} className="flex-none" /><span><b className="block text-[15.5px]">{conges.nom}</b>Les vacances sont réparties à parts égales. Votre rythme habituel reprend automatiquement à la rentrée.</span></p>}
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
          <span className="min-w-0 flex-1"><span className="block text-[16.5px] font-bold leading-tight">{r.x.fiche.prenom} {p.vers === r.x.cote ? 'arrive chez toi' : `rejoint ${r.x.autre}`}</span><span className="mt-0.5 block text-[14.5px] text-brume">{p.jour.slice(0, 7) !== r.auj.slice(0, 7) ? `${direDate(p.jour)}, ` : ''}{ouQuand(p)}{p.motif === 'vacances' ? ' · vacances' : p.motif === 'echange' ? ' · échange' : ''}</span></span>
          <Img n={maison(r, p.vers)} size={38} className="flex-none" />
        </div>
      ))}
    </Carte>
  )
}

// ───── Proposer d'échanger une nuit ─────
const direTrajets = (n: number) => (n === 0 ? 'aucun trajet supplémentaire' : n < 0 ? `${-n} trajet${n < -1 ? 's' : ''} en moins` : `${n} trajet${n > 1 ? 's' : ''} supplémentaire${n > 1 ? 's' : ''}`)
export function Echanger({ r, g, vert, onFini }: { r: Regard; g: Garde; vert?: boolean; onFini: (e: Echange) => void }) {
  const p = r.x.fiche.prenom, c = r.x.cote
  const [prend, setPrend] = useState<string | null>(null)
  const [rend, setRend] = useState<string | null>(null)
  const [erreur, setErreur] = useState('')
  const [sans, setSans] = useState<string[]>([])
  const [relire, setRelire] = useState(false)
  const haut = useRef<HTMLDivElement>(null)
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
  const etape = (oui: boolean) => { setRelire(oui); setErreur(''); window.setTimeout(() => haut.current?.scrollIntoView({ block: 'end' }), 0) }
  const eux = [r.x.fiche, ...aussi.filter((y) => !sans.includes(y.id)).map((y) => y.fiche)]
  if (relire && e) return (
    <div className="pb-4 dm-vue" style={{ ['--sens' as string]: 1 }}>
      <div ref={haut} />
      <h2 className="mx-5 font-rond text-[23px] font-extrabold leading-tight">Ta proposition à {r.x.autre}</h2>
      <p className="mx-5 mb-4 mt-2 text-[16px] leading-snug text-brume">Tu aimerais passer la nuit du {direJour(e.prend)} avec {nomsDe(eux)}{e.rend ? ` et tu proposes en échange celle du ${direJour(e.rend)}.` : ', sans nuit en échange.'}</p>
      <AvantApres r={r} e={e} />
      <Bilan e={e} t={t} />
      <Aussi liste={aussi} sans={sans} onChange={setSans} />
      <div className="mx-4 mt-5 flex flex-col gap-2">
        <Bouton vert={vert} onClick={async () => {
          setErreur('')
          try { for (const y of [r.x, ...aussi.filter((z) => !sans.includes(z.id))]) await r.agir('proposer', { genre: 'echange', contenu: e }, y.id); success(); onFini(e) } catch (x) { setErreur((x as Error).message || 'Réessaie.') }
        }}><Send size={18} strokeWidth={2.4} />Envoyer la demande à {r.x.autre}</Bouton>
        <Bouton vert={vert} genre="doux" onClick={() => etape(false)}>Modifier</Bouton>
      </div>
      {erreur && <p role="alert" className="mx-6 mt-2 text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
      <p className="mx-8 mt-2.5 text-center text-[14.5px] leading-snug text-brume">{enCours?.par === c ? 'Cette demande remplace celle qui attend encore.' : 'Le planning se met à jour uniquement lorsque vous êtes tous les deux d’accord.'}</p>
    </div>
  )
  return (
    <div className="pb-4">
      <div ref={haut} />
      <h2 className="mx-5 font-rond text-[23px] font-extrabold leading-tight">Quelle nuit {colle('aimerais-tu')} passer avec {p}&nbsp;?</h2>
      <p className="mx-5 mb-3.5 mt-2 text-[16px] leading-snug text-brume">Sélectionne une nuit prévue chez {r.x.autre}, puis choisis celle que tu souhaites lui proposer en échange.</p>
      <Mois r={r} g={g} onJour={toucher} peut={(j) => nuitDemandable(g, c, j, r.auj) || rendable(j)} marques={{ ...(prend ? { [prend]: 'veut' as const } : {}), ...(rend ? { [rend]: 'rend' as const } : {}) }} />
      <div ref={suite}>
        {prend && (
          <div className="dm-vue" style={{ ['--sens' as string]: 1 }}>
            <Titre3>En échange, tu proposes à {r.x.autre}</Titre3>
            <div className="mx-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label={`La nuit proposée à ${r.x.autre}`}>
              {cartes.map((x) => <button key={x.jour} type="button" role="radio" aria-checked={rend === x.jour} aria-label={direJour(x.jour)} onClick={() => (tap(), setRend(x.jour))} className="presse flex min-w-0 flex-col items-center rounded-[18px] px-1 py-2.5 transition-[background-color,box-shadow] duration-200" style={rend === x.jour ? { background: 'var(--la-doux)', boxShadow: 'inset 0 0 0 2.5px var(--la-vif)' } : { background: '#fff', boxShadow: 'inset 0 0 0 1.5px #e6e0f1' }}><span className="text-[14px] font-semibold text-brume">{direCourt(x.jour).split(' ')[0]}</span><b className="font-rond text-[21px] font-extrabold leading-tight">{direDate(x.jour).replace(/ .*/, '')}</b><span className="text-[13.5px] text-brume">{direDate(x.jour).split(' ')[1]}</span></button>)}
            </div>
            <button type="button" role="radio" aria-checked={rend === null} onClick={() => (tap(), setRend(null))} className="presse mx-4 mt-2 flex min-h-[48px] w-[calc(100%-32px)] items-center justify-center gap-2 rounded-[18px] px-4 text-[15.5px] font-bold transition-[background-color,box-shadow] duration-200" style={rend === null ? { background: 'var(--la-doux)', boxShadow: 'inset 0 0 0 2.5px var(--la-vif)' } : { background: '#fff', boxShadow: 'inset 0 0 0 1.5px #e6e0f1' }}>Aucune nuit en échange</button>
          </div>
        )}
      </div>
      <div className="mx-4 mt-5"><Bouton vert={vert} desactive={!prend} onClick={() => etape(true)}>Continuer</Bouton></div>
    </div>
  )
}

// ───── Répondre ─────
const Bloc = ({ r, c, vif }: { r: Regard; c: Cote; vif?: boolean }) => <span className="flex min-w-0 flex-col items-center gap-1 rounded-[18px] px-1 py-2" style={{ background: vif ? `var(--${ici(r, c)}-doux)` : 'transparent', opacity: vif ? 1 : .62 }}><Img n={maison(r, c)} size={46} /><span className={`max-w-full text-center text-[14px] leading-tight [overflow-wrap:anywhere] ${vif ? 'font-bold' : 'font-semibold'}`}>{Maj(chez(r, c))}</span></span>
/** Date, planning actuel, proposition. */
const AvantApres = ({ r, e }: { r: Regard; e: Echange }) => (
  <Carte className="px-3 pb-1 pt-3">
    <div role="table" aria-label="Ce qui change">
      <div role="row" className="deux-avant pb-1.5 text-center text-[13.5px] font-semibold leading-tight text-brume"><span role="columnheader">Date</span><span role="columnheader">Planning actuel</span><span role="columnheader">Proposition</span></div>
      {[{ j: e.prend, vers: e.pour }, ...(e.rend ? [{ j: e.rend, vers: autreCote(e.pour) }] : [])].sort((x, y) => x.j.localeCompare(y.j)).map((n) => (
        <div role="row" key={n.j} className="deux-avant border-t border-trait py-2.5"><span role="cell" className="text-center text-[14.5px] font-bold leading-tight">{direCourt(n.j).split(' ')[0].replace(/^./, (c) => c.toUpperCase())} {direDate(n.j)}</span><span role="cell" className="min-w-0"><Bloc r={r} c={autreCote(n.vers)} /></span><span role="cell" className="min-w-0"><Bloc r={r} c={n.vers} vif /></span></div>
      ))}
    </div>
  </Carte>
)
const Bilan = ({ e, t }: { e: Echange; t: number }) => { const bien = !!e.rend && t <= 0; return <p aria-live="polite" className={`mx-4 mt-3 flex items-center justify-center gap-2 rounded-[18px] px-4 py-3 text-center text-[15px] font-semibold leading-snug ${bien ? 'bg-vert-doux text-vert-fonce' : 'bg-[#fff3db] text-[#5b4210]'}`}>{bien ? <CircleCheck size={18} strokeWidth={2.5} className="flex-none" /> : <ArrowLeftRight size={18} strokeWidth={2.5} className="flex-none" />}<span>{e.rend ? 'Une nuit chacun' : 'Aucune nuit en échange'} · {direTrajets(t)}</span></p> }
const Bouge = ({ r, b }: { r: Regard; b: { avant: Passage | null; apres: Passage | null } }) => {
  const p = (b.apres ?? b.avant)!, dit = (x: Passage) => `${direCourt(x.jour)}, ${direHeure(x.heure)}`
  return <div className="deux-ligne flex items-center gap-3 py-2.5"><Img n={maison(r, p.vers)} size={36} className="flex-none" /><span className="min-w-0 flex-1"><span className="block text-[14.5px] text-brume">{p.vers === r.x.cote ? 'Arrivée chez toi' : `Départ vers ${r.x.autre}`}</span><span className="block text-[16px] font-bold leading-snug">{b.avant && <s className="mr-2 font-medium text-brume">{dit(b.avant)}</s>}{b.apres ? dit(b.apres) : 'annulé'}</span></span></div>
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
  const tete = (t: ReactNode, s?: ReactNode) => <div className="flex flex-col items-center px-6 pt-1 text-center"><TeteDe m={r.lui} maison={r.maisons[1]} size={68} ring /><h2 className="mt-4 font-rond text-[25px] font-extrabold leading-tight [text-wrap:balance]">{t}</h2>{s && <p className="mt-2.5 max-w-[330px] text-[16.5px] leading-snug text-brume [text-wrap:pretty]">{s}</p>}</div>
  const bas = (oui: string, autre: string, note: string, possible = true) => (
    <div className="mx-4 mt-5 flex flex-col gap-2">
      {possible && <Bouton vert={vert} onClick={() => repondre(true)}><Check size={19} strokeWidth={3} />{oui}</Bouton>}
      <Bouton vert={vert} genre="doux" onClick={onAutre}>{autre}</Bouton>
      {d.genre === 'echange' && <Bouton genre="texte" onClick={() => repondre(false)}>{possible ? 'Décliner la demande' : 'Fermer la demande'}</Bouton>}
      {erreur && <p role="alert" className="text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
      {note && <p className="mx-4 text-center text-[14.5px] leading-snug text-brume">{note}</p>}
    </div>
  )
  const vac = useVacances(d.genre === 'rythme' ? d.contenu.zone : undefined, r.x.vacances)
  if (d.genre === 'rythme') {
    const g: Garde = { rythme: d.contenu, vacances: vac, echanges: r.x.echanges }
    return (
      <div className="pb-4">
        {tete(r.x.rythme ? `${a} te propose une nouvelle organisation pour ${p}` : `${a} te propose cette organisation pour ${p}`)}
        <div className="mt-5"><Resume r={r} rythme={d.contenu} g={g} /></div>
        <Depli ouvert={voir} onOuvrir={() => setVoir(!voir)} titre="Voir le calendrier complet"><Mois r={{ ...r, x: { ...r.x, vacances: vac } }} g={g} className="!mx-0 !shadow-none" /></Depli>
        {bas('Accepter le planning', 'Proposer des modifications', 'Vous pourrez tous les deux proposer des ajustements par la suite.')}
      </div>
    )
  }
  const e = d.contenu, g = r.g!, apres: Garde = { ...g, echanges: [...g.echanges, e] }, passe = e.prend < r.auj || (!!e.rend && e.rend < r.auj)
  return (
    <div className="pb-4">
      {tete(`Une proposition ${elideDe(a)}`, `${a} aimerait accueillir ${p} le ${direJour(e.prend)}${e.rend ? ` et te propose en échange la nuit du ${direJour(e.rend)}.` : ', sans nuit en échange.'}`)}
      <div className="mt-5"><AvantApres r={r} e={e} /></div>
      {passe ? <p className="mx-4 mt-3 rounded-[18px] bg-[#fff3db] px-4 py-3 text-center text-[15px] font-semibold leading-snug text-[#5b4210]">Cette date est passée. Tu peux fermer la demande.</p> : <>
        <Bilan e={e} t={trajetsEnPlus(g, e, r.auj)} />
        <Depli ouvert={voir} onOuvrir={() => setVoir(!voir)} titre="Voir dans le calendrier">
          <Mois r={r} g={apres} depart={e.prend} marques={{ [e.prend]: 'neuf', ...(e.rend ? { [e.rend]: 'neuf' as const } : {}) }} className="!mx-0 !shadow-none" />
          <h3 className="mx-4 mt-1 font-rond text-[17px] font-extrabold">Les trajets qui changent</h3>
          <div className="px-4 pb-2">{ceQuiBouge(g, e).map((b, i) => <Bouge key={i} r={r} b={b} />)}</div>
        </Depli></>}
      {bas('Accepter l’échange', 'Proposer une autre date', passe ? '' : 'Tu peux refuser sans avoir à te justifier.', !passe)}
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

// ───── Votre organisation ─────
const Fait = ({ t, v, children }: { t: string; v: string; children?: ReactNode }) => <div className="deux-ligne py-3"><span className="block text-[14.5px] text-brume">{t}</span><b className="block text-[17px] leading-tight">{v}</b>{children}</div>
export const Points = ({ r, cycle }: { r: Pick<Regard, 'x'>; cycle: string }) => <span className="deux-points mt-2" aria-hidden="true">{[...cycle].map((c, i) => <i key={i} data-c={ici(r, c as Cote)} />)}</span>
export const Resume = ({ r, rythme, g }: { r: Regard; rythme: Rythme & { zone?: string }; g: Garde }) => {
  const p = passages(g, r.auj, plus(r.auj, 60)).find((x) => x.vers === r.x.cote && x.jour > r.auj), q = p && direQuand(p, r.auj)
  return (
    <Carte className="px-4 py-1">
      <Fait t="Rythme de garde" v={direRythme(rythme)}><Points r={r} cycle={rythme.cycle} /></Fait>
      <Fait t="Changement de maison" v={direPassages(rythme)} />
      <Fait t={`Vacances scolaires${rythme.zone ? ` · Zone ${rythme.zone}` : ''}`} v={rythme.vacances === 'moitie' ? 'Une moitié chacun' : 'Comme d’habitude'} />
      {q && <Fait t="Prochaine arrivée chez toi" v={Maj(q)} />}
    </Carte>
  )
}
const MODELES: { k: Modele; t: string }[] = [{ k: 'semaine', t: 'Une semaine sur deux' }, { k: 'weekend', t: 'Un week-end sur deux' }, { k: '2255', t: 'Rythme 2-2-5-5' }, { k: '223', t: 'Rythme 2-2-3' }, { k: 'perso', t: 'Planning personnalisé' }]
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
  const exemple = `${p} passe une semaine chez chacun de nous et change de maison le vendredi après l’école.`
  const semaines = useRef<HTMLDivElement>(null)
  const dictee = useDictee(lire, () => champ.current)
  const auCalendrier = v.vacances === 'moitie' && !v.zone
  return (
    <div className="pb-4">
      <h2 className="mx-5 mb-3.5 font-rond text-[22px] font-extrabold leading-tight [text-wrap:balance]">Comment se répartissent les nuits {elideDe(p)} entre ses deux maisons&nbsp;?</h2>
      {comme && <button type="button" onClick={() => (tap(), setTouche(true), setV({ ...comme.rythme! }))} className="presse mx-4 mb-3 flex w-[calc(100%-32px)] items-center gap-3 rounded-[24px] px-3.5 py-2.5 text-left" style={{ background: 'var(--ici-doux)', color: 'var(--ici-encre)' }}><Tete m={comme.fiche} size={44} /><span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">Comme {comme.fiche.prenom}</b><span className="mt-0.5 block text-[14.5px] leading-snug">{direRythme(comme.rythme!)}</span></span><Check size={20} strokeWidth={3} className={`flex-none transition-opacity ${v.cycle === comme.rythme!.cycle && v.ref === comme.rythme!.ref ? '' : 'opacity-0'}`} /></button>}
      <Carte className="flex items-end gap-2 p-3">
        <label className="min-w-0 flex-1"><span className="sr-only">Votre organisation, avec tes mots</span>
          <textarea ref={champ} value={phrase} onChange={(e) => lire(e.target.value)} rows={3} maxLength={300} placeholder="Dis-le ou écris-le avec tes mots" className="block w-full resize-none bg-transparent px-1.5 py-1 text-[16.5px] leading-snug outline-hidden placeholder:text-brume" /></label>
        <button type="button" onClick={() => (tap(), dictee.demarrer())} aria-label={dictee.etat === 'ecoute' ? 'Arrêter la dictée' : 'Dicter'} className={`presse grid h-12 w-12 flex-none place-items-center rounded-full text-white ${dictee.etat === 'ecoute' ? 'bg-[#e5484d]' : vert ? 'bg-[#2f7d57]' : 'bg-teinte'}`}>{dictee.etat === 'ecoute' ? <Square size={17} fill="#fff" /> : <Mic size={21} strokeWidth={2.4} />}</button>
      </Carte>
      {!phrase && <button type="button" onClick={() => (tap(), lire(exemple))} className="presse mx-4 mt-1 block w-[calc(100%-32px)] px-2 py-2 text-left text-[15px] leading-snug text-brume">Par exemple : <span className="font-semibold text-(--ici-encre)">«&nbsp;{exemple}&nbsp;»</span></button>}
      {dictee.etat === 'clavier' && <p className="mx-6 mt-2 text-[14.5px] leading-snug text-brume">Touche le micro de ton clavier pour dicter.</p>}
      {phrase.length > 14 && <p aria-live="polite" className={`mx-6 mt-2 flex items-center gap-1.5 text-[15px] font-semibold leading-snug ${compris ? 'text-vert-fonce' : 'text-brume'}`}>{compris ? <><CircleCheck size={17} strokeWidth={2.6} className="flex-none" />C’est noté, vérifie juste en dessous</> : 'Choisis votre rythme juste en dessous.'}</p>}
      <Carte className="mt-3">
        <Q titre="Quel est votre rythme habituel ?"><Choix vert={vert} label="Votre rythme habituel" v={v.modele} options={MODELES} onChange={(k) => k === 'perso' ? (setTouche(true), setV({ ...v, modele: k }), window.setTimeout(() => semaines.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)) : poser({ ...v, modele: k, cycle: cycleDe(k, { jour: jp, principal: moi }) })} /></Q>
        {v.modele === 'weekend' && <Q titre={`Où dort ${p} la semaine ?`}><Choix vert={vert} label="La semaine" v={principal} options={[{ k: moi, t: 'Chez toi' }, { k: lui, t: `Chez ${a}` }]} onChange={(k) => poser({ ...v, cycle: cycleDe('weekend', { principal: k, mardi }) })} />
          <div className="mt-2"><Choix vert={vert} label="Et le mardi soir" v={mardi ? 'oui' : 'non'} options={[{ k: 'non', t: 'Tous les soirs d’école' }, { k: 'oui', t: 'Sauf le mardi soir' }]} onChange={(k) => poser({ ...v, cycle: cycleDe('weekend', { principal, mardi: k === 'oui' }) })} /></div></Q>}
        {v.modele === 'semaine' && <Q titre={`Quel jour ${p} ${inverse(r.x.fiche, 'change')} de maison ?`}><div role="radiogroup" aria-label="Le jour du changement de maison" className="grid grid-cols-7 gap-1.5">{JOURS.map((j, i) => <button key={j} type="button" role="radio" aria-checked={jp === i} aria-label={j} onClick={() => (tap(), poser({ ...v, cycle: cycleDe('semaine', { jour: i }) }))} className="presse grid h-11 place-items-center rounded-full text-[15.5px] font-bold uppercase" style={jp === i ? { background: 'var(--ici-doux)', boxShadow: 'inset 0 0 0 2px var(--ici-vif)' } : { boxShadow: 'inset 0 0 0 1.5px #e2daf1' }}>{j[0]}</button>)}</div></Q>}
        <Q titre={conge ? `Où dort ${p} à la rentrée, le ${direJour(repere)} ?` : `Où dort ${p} ce soir ?`}><Choix vert={vert} label="Où dort-on" v={soir} options={[{ k: moi, t: 'Chez toi' }, { k: lui, t: `Chez ${a}` }]} onChange={(k) => poser(v, k)} /></Q>
        <div ref={semaines} className="deux-ligne"><Q titre="Aperçu de votre planning">
          <p className="-mt-1.5 mb-2.5 text-[14.5px] leading-snug text-brume">Touche une journée pour modifier la maison dans laquelle {p} passera la nuit.</p>
          <div className="deux-quinze mb-1.5 text-center text-[12.5px] font-bold text-brume" aria-hidden="true">{JOURS.map((j) => <span key={j} className="!h-auto uppercase">{j[0]}</span>)}</div>
          <div className="deux-quinze">{[...v.cycle].map((c, i) => <button key={i} type="button" data-c={ici(r, c as Cote)} aria-label={`${JOURS[i % 7]}, semaine ${i < 7 ? 1 : 2} : ${chez(r, c as Cote)}`} onClick={() => { const n = [...v.cycle]; n[i] = autreCote(c as Cote); const cycle = n.join(''); if (!/a/.test(cycle) || !/b/.test(cycle)) return; select(); setTouche(true); setV({ ...v, modele: 'perso', cycle }) }}>{c === moi ? 'Toi' : a.slice(0, 1).toUpperCase()}</button>)}</div>
        </Q></div>
        <Q titre="Le changement de maison">
          <div className="flex flex-wrap items-center gap-2"><label className="flex min-h-11 items-center gap-2 rounded-full bg-[#f3eefb] pl-4 pr-3 text-[15.5px] font-bold">À<input type="time" value={v.heure} onChange={(e) => e.target.value && (setTouche(true), setV({ ...v, heure: e.target.value }))} className="bg-transparent font-bold outline-hidden" /></label>
            <Choix vert={vert} label="Où" v={v.lieu} options={[{ k: 'ecole', t: 'À l’école' }, { k: 'maison', t: 'À la maison' }]} onChange={(k) => (setTouche(true), setV({ ...v, lieu: k }))} /></div></Q>
        <Q titre="Les vacances scolaires">
          <Choix vert={vert} label="Les vacances" v={v.vacances} options={[{ k: 'moitie', t: 'Une moitié chacun' }, { k: 'rythme', t: 'Comme d’habitude' }]} onChange={(k) => (setTouche(true), setV({ ...v, vacances: k }))} />
          {v.vacances === 'moitie' && <><h4 className="mb-2 mt-4 text-[15px] font-semibold text-brume">Cette année, la première moitié se passe</h4><Choix vert={vert} label="La première moitié" v={v.premiere} options={[{ k: moi, t: 'Chez toi' }, { k: lui, t: `Chez ${a}` }]} onChange={(k) => (setTouche(true), setV({ ...v, premiere: k }))} />
            <h4 className="mb-2 mt-4 text-[15px] font-semibold text-brume">La zone scolaire {elideDe(p)}</h4><Choix vert={vert} label="La zone" v={(v.zone as Zone) ?? null} options={(['A', 'B', 'C'] as const).map((z) => ({ k: z, t: `Zone ${z}` }))} onChange={(k) => (setTouche(true), setV({ ...v, zone: k }))} />
            {v.zone && <p className="mt-2 text-[14px] leading-snug text-brume">{VILLES_DES_ZONES[v.zone as Zone]}</p>}</>}
        </Q>
      </Carte>
      <Titre3>Votre calendrier</Titre3>
      <Mois r={{ ...r, x: { ...r.x, vacances: vac } }} g={g} />
      <Aussi liste={aussi} sans={sans} onChange={setSans} />
      <div className="mx-4 mt-5"><Bouton vert={vert} desactive={!touche && !phrase && !!base} onClick={async () => {
        if (auCalendrier) return setErreur('Choisis d’abord la zone scolaire.')
        setErreur('')
        try { for (const y of [r.x, ...aussi.filter((z) => !sans.includes(z.id))]) await r.agir('proposer', { genre: 'rythme', contenu: v, vacances: vac }, y.id); success(); onFini() } catch (x) { setErreur((x as Error).message || 'Réessaie.') }
      }}><Send size={18} strokeWidth={2.4} />Proposer ce planning à {a}</Bouton></div>
      {erreur && <p role="alert" className="mx-6 mt-2 text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
      <p className="mx-8 mt-2.5 text-center text-[14.5px] leading-snug text-brume">Le planning s’applique uniquement si vous êtes tous les deux d’accord.</p>
    </div>
  )
}

// ───── Ce qui a été dit ─────
const dateHeure = (s: string) => { const d = new Date(s); return `${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(d)}, ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}` }
const ETATS = { oui: ['Acceptée', '#e2f0e7', '#236345'], non: ['Déclinée', '#efecf4', '#5b5669'], attend: ['En attente', '#fff3db', '#6b4a0e'], annule: ['Retirée', '#efecf4', '#5b5669'] } as const
export const direDemande = (d: Demande) => (d.genre === 'rythme' ? (d.contenu.modele === 'perso' ? direRythme(d.contenu) : `Planning : ${direRythme(d.contenu).toLowerCase()}`) : d.contenu.rend ? `Nuit du ${direDate(d.contenu.prend)} contre nuit du ${direDate(d.contenu.rend)}` : `Nuit du ${direDate(d.contenu.prend)}, sans échange`)
export function Traces({ r }: { r: Regard }) {
  const Qui = ({ c, children }: { c: Cote; children: ReactNode }) => <span className="flex items-center gap-2.5 text-[14.5px] leading-snug"><TeteDe m={c === r.x.cote ? r.moi : r.lui} maison={maison(r, c)} size={28} />{children}</span>
  if (!r.x.demandes.length) return <p className="mx-8 mt-8 text-center text-[16px] leading-snug text-brume">Rien pour l’instant. Vos demandes et vos réponses apparaîtront ici.</p>
  return (
    <div className="flex flex-col gap-3 pb-4">
      {r.x.demandes.map((d) => {
        const [t, fond, encre] = ETATS[d.etat], moi = d.par === r.x.cote, a = r.x.autre
        return (
          <Carte key={d.id} className="px-4 py-3.5">
            <div className="flex items-start gap-2"><b className="min-w-0 flex-1 text-[16.5px] leading-snug">{direDemande(d)}</b><span className="flex-none rounded-full px-3 py-1.5 text-[13.5px] font-bold" style={{ background: fond, color: encre }}>{t}</span></div>
            <div className="mt-3 flex flex-col gap-2"><Qui c={d.par}>{moi ? 'Tu proposes' : `${a} propose`} · {dateHeure(d.created_at)}</Qui>
              {d.repondu_at && d.etat !== 'attend' && <Qui c={d.etat === 'annule' ? d.par : autreCote(d.par)}>{d.etat === 'annule' ? (moi ? 'Tu retires ta demande' : `${a} retire sa demande`) : (moi ? `${a} ${d.etat === 'oui' ? 'accepte' : 'décline'}` : d.etat === 'oui' ? 'Tu acceptes' : 'Tu déclines')} · {dateHeure(d.repondu_at)}</Qui>}</div>
          </Carte>
        )
      })}
      <p className="mx-8 text-center text-[14.5px] leading-snug text-brume">Cet historique est le même pour vous deux. Personne ne peut le modifier.</p>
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
      <div className="mx-4"><Choix vert={vert} label="Ton agenda" v={ou} options={[{ k: 'apple', t: 'Calendrier Apple' }, { k: 'google', t: 'Google Agenda' }]} onChange={setOu} /></div>
      {l.length > 0 && <Carte className="mt-4 px-4 py-3.5"><p className="mb-1 text-[14.5px] font-semibold text-brume">Ce qui s’y ajoutera</p>{l.map((x) => <p key={x.jour} className="mt-2 flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-[15.5px] font-bold leading-tight" style={{ background: `var(--${ici(r, x.vers)}-doux)`, color: `var(--${ici(r, x.vers)}-encre)` }}>{p} {x.vers === r.x.cote ? 'arrive' : 'part'}<span className="ml-auto text-right text-[14px] font-semibold">{direCourt(x.jour)}, {direHeure(x.heure)}</span></p>)}</Carte>}
      {ou === 'apple' ? (
        <div className="mx-4 mt-5"><Bouton vert={vert} onClick={() => ouvrir(adresseIphone(a))}><CalendarPlus size={19} strokeWidth={2.4} />M’abonner</Bouton><p className="mx-4 mt-2.5 text-center text-[14.5px] leading-snug text-brume">Touche « S’abonner » dans la fenêtre qui s’ouvre. Ton calendrier se mettra ensuite à jour automatiquement.</p></div>
      ) : (
        <>
          <Carte className="mt-4 px-4 py-1">{(ORDINATEUR ? ['Copie l’adresse', 'Dans Google Agenda, à côté de « Autres agendas », touche +', 'Choisis « À partir de l’URL », et colle'] : ['Copie l’adresse, et envoie-la à ton ordinateur', 'Là-bas, dans Google Agenda, à côté de « Autres agendas », clique sur +', 'Choisis « À partir de l’URL », et colle']).map((t, i) => <p key={t} className="deux-ligne flex items-center gap-3 py-3 text-[15.5px] font-medium leading-snug"><b className="grid h-8 w-8 flex-none place-items-center rounded-full font-rond text-[16px]" style={{ background: 'var(--ici-doux)', color: 'var(--ici-encre)' }}>{i + 1}</b>{t}</p>)}</Carte>
          <div className="mx-4 mt-4 flex flex-col gap-2"><Bouton vert={vert} onClick={async () => { if (await copy(adresseAgenda(a))) { success(); setCopie(true); window.setTimeout(() => setCopie(false), 2400) } }}>{copie ? <><Check size={19} strokeWidth={3} />Adresse copiée</> : <><Copy size={18} strokeWidth={2.4} />Copier l’adresse</>}</Bouton>
            {pr && <Bouton genre="doux" vert={vert} onClick={() => ouvrir(passageGoogle(`${p} ${pr.vers === r.x.cote ? 'arrive' : 'part'}`, heureUtc(pr.jour, pr.heure), pr.lieu === 'ecole' ? 'À l’école' : ''))}>Ajouter uniquement le prochain changement</Bouton>}
            {!ORDINATEUR && <p className="mx-4 text-center text-[14.5px] leading-snug text-brume">Google ne propose cet abonnement que sur un ordinateur. Après, il apparaît aussi sur ton téléphone.</p>}</div>
        </>
      )}
      <p className="mx-4 mt-4 rounded-[18px] bg-[#fff3db] px-4 py-3 text-[14.5px] leading-snug text-[#5b4210]">Un calendrier peut se mettre à jour avec une journée de retard. Pour les changements de dernière minute, pense à consulter {r.invite ? 'cette page' : 'Nidoo'}.</p>
    </div>
  )
}
