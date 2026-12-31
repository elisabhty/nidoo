// Ce qu'on fait à deux pour un enfant : lire le mois, proposer un changement, répondre, régler le rythme, l'avoir dans son
// agenda. Les mêmes écrans dans l'appli et sur la page du lien (enfant.html) ; `Regard` dit qui regarde.
import { heureDite } from '../langues/nomsDeux'
import { initialesJours, langue } from '../langues/parole'
import { heureLocale } from '../langues/dates'
import { TEINTES, STATUTS, verre } from '../lib/deuxTeintes'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MutableRefObject, type ReactNode } from 'react'
import { ArrowLeftRight, CalendarDays, CalendarPlus, CalendarSync, Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Copy, FileText, History, MapPin, Mic, Moon, MoveRight, Pencil, Send, Square, Trash2, Undo2 } from 'lucide-react'
import { appliquerPhrase, vendrediDe, repriseSansRelais, sejoursDesVacances, autreCote, calerCeSoir, ceQuiBouge, cetteAnnee, cycleDe, direCourt, direDate, direHeure, direJour, direMois, direRythme, ecart, heureUtc, jourDuPassage, jourSemaine, lirePhrase, lundiDe, moities, nuit, nuitsARendre, jourDe, ouEnEst, passages, plus, quand, rythmeDeDepart, soirEnPlus, trajetsEnPlus, vacancesDuJour, type Cote, type Echange, type Garde, type Modele, type Passage, type Rythme, type Vacance } from '../lib/garde'
import { adresseAgenda, adresseIphone, aGarder, aRepondreTout, enAttente, enReponseA, fuseauDeux, gardeDe, heureDeux, memeDemande, nomsDe, passageGoogle, remplaceePar, type Demande, type Deux } from '../lib/deuxMaisons'
import type { Zone } from '../lib/cours'
import { fuseauMaison, villeDite } from '../lib/fuseau'
import { heuresDifferentes } from '../lib/heureLa'
import { fuseauDici } from '../lib/nuits'
import { avecEcole, calendrierPublic, changeLaGarde, croisements, ecolePour, ficheVide, fusionner, officielles, regionUtile, separations, type EcartGarde, type FicheEcole } from '../lib/calendrierScolaire'
import { paysMaison, premierJour } from '../lib/semainePays'
import { useDictee } from '../lib/dictee'
import { changerNuit, crayonnable, datesAVenir, datesDe, dejaChangee, demandable, epurer, gardeAvec, avecDates, MAX_DATES, repeterNuit, type Planning } from '../lib/gardeDates'
import { colle, congeDe, direDates, direSejour, differences, direAttente, direCeJour, direChangement, direChangements, direEcarts, direEcole, direHabitude, direNuit, direNuits, direPlanning, direQuand, expliquer, inverse, jourCourt, nuitsDe, ouQuand, soitIci, Sujet } from '../lib/deuxMots'
import { elideDe } from '../lib/elision'
import { select, success, tap } from '../lib/haptic'
import { Ronds } from './ronds'
import { UneLigne } from './uneLigne'
import { Motif, MotifDit } from './deuxDocument'
import { copy } from '../lib/share'
import { vacancesDeLaZone } from '../lib/vacances'
import { CeQueCaChange, ReglerEcole } from './ecoleEnfant'
import { Bouton, Carte, chez, Choix, Entree, Img, lautre, Maj, PourQui, Tete, TeteDe, Titre3, useDecompte, type Regard } from './deuxBase'

const vu = (r: Pick<Regard, 'x'>) => ({ moi: r.x.cote, autre: r.x.autre })
const ici = (r: Pick<Regard, 'x'>, c: Cote) => (c === r.x.cote ? 'ici' : 'la')
const maison = (r: Regard, c: Cote) => r.maisons[c === r.x.cote ? 0 : 1]
type Marque = 'veut' | 'rend' | 'neuf'
/** « Nuit du 6 au 7 février chez Papa », une ligne par nuit. */
const Nuits = ({ r, e, className }: { r: Pick<Regard, 'x'>; e: Echange; className: string }) => <>{nuitsDe(e).map((n) => <span key={n.j} className={className}>Nuit {direNuit(n.j)} {chez(r, n.c)}</span>)}</>

const ZONES_LUES = new Map<string, Vacance[]>()
const lireZone = async (z: string) => { if (ZONES_LUES.has(z)) return; const l = (await vacancesDeLaZone(z as Zone)).map(({ nom, debut, fin }) => ({ nom, debut, fin })); if (l.length) ZONES_LUES.set(z, l) }
/** Les vacances de la zone d'un rythme, lues sur cet appareil ; en attendant (ou sans réseau), celles de la base. Quand on change de
 *  zone, les précédentes restent affichées le temps de lire les nouvelles : la phrase ne disparaît plus un instant (Elisa, 27 déc. :
 *  « flash quand je change de réponse »). */
export function useVacances(zone: string | undefined, base: Vacance[]): Vacance[] {
  const [, relire] = useState(0), derniere = useRef<Vacance[] | null>(null)
  useEffect(() => {
    if (!zone || ZONES_LUES.has(zone)) return
    let la = true
    void lireZone(zone).then(() => la && relire((n) => n + 1), () => undefined)
    return () => { la = false }
  }, [zone])
  const l = zone ? ZONES_LUES.get(zone) : undefined
  useEffect(() => { if (l) derniere.current = l }, [l])
  return l ?? (zone ? derniere.current : null) ?? base
}

// ───── Où il est, et dans combien de nuits ça change ─────
export function useMinute(actif = true) {
  const [d, setD] = useState(() => new Date())
  useEffect(() => { if (!actif) return; const t = window.setInterval(() => setD(new Date()), 30000); const f = () => setD(new Date()); document.addEventListener('visibilitychange', f); return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', f) } }, [actif])
  return d
}
export function Chemin({ x, maisons, m: ici_, plusieurs }: { x: Deux; maisons: [string, string]; m: Date; /** des frères et sœurs, sur la même carte */ plusieurs?: boolean }) {
  const [compte] = useDecompte(), m = heureDeux(x, ici_)
  const o = ouEnEst(gardeDe(x)!, m), p = o.prochain, auj = jourDe(m)
  if (!p) return null
  const de = p.de === x.cote ? 0 : 1, vers = 1 - de, c = ['var(--ici-doux)', 'var(--la-doux)'], la = o.ici === x.cote
  const minutes = +p.heure.slice(0, 2) * 60 + +p.heure.slice(3) - m.getHours() * 60 - m.getMinutes()
  const dit = p.jour === auj ? direAttente(minutes, p.vers === x.cote) : compte ? direNuits(o.dodos, la, plusieurs) : `${la ? 'Départ' : 'Retour'} ${quand(p.jour, auj)}`
  return (
    <span className="deux-chemin" style={{ ['--de' as string]: c[de], ['--vers' as string]: c[vers] }} aria-hidden="true">
      <img src={`./art/${maisons[de]}.webp`} alt="" />
      <span className="deux-nuits">{compte && o.dodos > 0 && <span className="deux-lune"><Img n="stickers/lune" size={21} /></span>}<b>{dit}</b></span>
      <img src={`./art/${maisons[vers]}.webp`} alt="" />
    </span>
  )
}
/** Où il en est, en deux lignes. `eux` : lui et ses frères et sœurs, quand ils vont ensemble. */
export function dire(x: Deux, ici_: Date, eux: Deux['fiche'][] = [x.fiche]): { titre: string; suite: string } {
  const m = heureDeux(x, ici_), p = nomsDe(eux), n_ = eux.length > 1, a = x.autre, g = gardeDe(x), auj = jourDe(m)
  if (!g) {
    if (!x.relie) return x.jeton_fin && Date.parse(x.jeton_fin) < ici_.getTime() ? { titre: 'Ton invitation a expiré', suite: `Touche pour en envoyer une nouvelle à ${a}` } : { titre: `Ton invitation attend ${a}`, suite: `Pour partager le planning ${elideDe(p)}` }
    return enAttente(x, 'rythme')?.par === x.cote ? { titre: `Proposition envoyée à ${a}`, suite: `Pour le planning ${elideDe(p)}, en attente de réponse` } : { titre: enAttente(x, 'rythme') ? `Une proposition pour ${p}` : `Le planning ${elideDe(p)}`, suite: enAttente(x, 'rythme') ? `${a} propose ${direPlanning(enAttente(x, 'rythme')!.contenu)}` : `Il reste à le choisir avec ${a}` }
  }
  const o = ouEnEst(g, m), n = o.prochain, la = o.ici === x.cote
  if (n?.jour === auj) return { titre: n.vers === x.cote ? `${p} ${n_ ? 'arrivent' : 'arrive'} chez toi aujourd’hui` : `${p} ${n_ ? 'rejoignent' : 'rejoint'} ${a} aujourd’hui`, suite: `À ${ouQuand(n, g.rythme, { moi: x.cote, autre: a })}${soitIci(n, fuseauDeux(x)) ? ` · ${soitIci(n, fuseauDeux(x))}` : ''}` }
  return {
    titre: `${p} ${n_ ? 'dorment' : 'dort'} ${la ? 'chez toi' : `chez ${a}`} ce soir`,
    suite: !n ? 'Aucun changement de maison prévu' : la ? `${Sujet(eux)} ${n_ ? 'rejoignent' : 'rejoint'} ${a} ${direQuand(n, auj)}.` : `${Sujet(eux)} ${n_ ? 'reviennent' : 'revient'} chez toi ${direQuand(n, auj)}.`,
  }
}
export const direMoment = (s: string) => { const d = new Date(s), j = new Date(), meme = d.toDateString() === j.toDateString(); return `${meme ? 'Aujourd’hui' : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())}, ${heureLocale(d.getHours(), d.getMinutes()) ?? `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`}` }

/** Pendant qu'on choisit le rythme : « Noé passera les 8 premières nuits chez toi, puis les 8 suivantes chez Papa. » */
const direMoities = (r: Pick<Regard, 'x'>, m: NonNullable<ReturnType<typeof moities>>) => `${r.x.fiche.prenom} passera les ${m.nuits[0]} premières nuits ${chez(r, m.premiere)}, puis les ${m.nuits[1]} suivantes ${chez(r, autreCote(m.premiere))}. Le planning habituel reprendra le ${direDate(m.reprise)}.`
/** Les vacances partagées : un bloc par maison. D'abord les dates (la réponse qu'on cherche), puis le compte des nuits, puis le
 *  relais qui finit le séjour. Le même texte pour les deux parents, vu de chacun. */
function Vacances({ r, g, v }: { r: Pick<Regard, 'x'> & Regard; g: Garde; v: Deux['vacances'][number] }) {
  const l = sejoursDesVacances(g, v)
  // (beaucoup de dates changées pendant les vacances : le calendrier le dit mieux qu'une pile de cartes)
  if (!l.length || l.length > 4) return null
  return (
    <section aria-label={v.nom} className="mt-3 rounded-[20px] bg-[#fff3db] p-2.5 text-[15px] leading-snug text-[#5b4210]">
      <p className="flex items-center gap-2 px-1 text-[16px] font-bold"><Img n="picto-vacances" size={30} className="flex-none" />{v.nom}</p>
      {l.map((s) => { const t = direSejour(s, g, vu(r), r.x.fiche); return (
        <div key={s.du} className="mt-2 flex items-start gap-2.5 rounded-[15px] bg-white/75 px-3 py-2.5">
          <Img n={maison(r, s.c)} size={34} className="flex-none" />
          <div className="min-w-0 flex-1"><UneLigne className="text-[15.5px] font-bold leading-tight" min={14}>{t.titre}</UneLigne><p className="mt-1">{t.nuits}</p>{t.fin && <p className="mt-0.5 font-semibold">{t.fin}</p>}</div>
        </div>) })}
    </section>
  )
}

// ───── Le mois ─────
export function Mois({ r, g, marques = {}, demande, onJour, peut, depart, legende = true, sansConges, action, detail, className = '' }: { /** au crayon : ce qu'on vient de changer, à la place du détail du jour */ detail?: ReactNode; /** le geste principal, sous les dates et avant les vacances ; il reçoit la nuit touchée si elle peut se demander (un seul bouton, qui dit ce qu'il va faire) */ action?: (j: string | null) => ReactNode; /** les nuits d'une demande qui attend, entourées sur le calendrier */ demande?: Echange; /** l'encadré des vacances est de trop ici */ sansConges?: boolean; r: Regard; g: Garde; marques?: Record<string, Marque>; onJour?: (j: string) => void; peut?: (j: string) => boolean; depart?: string; legende?: boolean; className?: string }) {
  const premierDe = (j: string) => `${j.slice(0, 7)}-01`, [premier] = useState(premierJour)
  const [mois, setMois] = useState(() => premierDe(depart ?? r.auj))
  const [vuJour, setVuJour] = useState<string | null>(null)
  const sens = useRef(1)
  useEffect(() => { if (depart) { const m = premierDe(depart); setMois((v) => { sens.current = m < v ? -1 : 1; return m }) } }, [depart])
  const debut = premierDe(r.auj), dernier = premierDe(plus(debut, 335))
  const suivant = premierDe(plus(mois, 32)), avant = premierDe(plus(mois, -1)), nb = ecart(mois, suivant), vide = (jourSemaine(mois) - premier + 8) % 7
  const jours = useMemo(() => Array.from({ length: nb }, (_, i) => { const j = plus(mois, i); return { j, hier: nuit(g, plus(j, -1)), soir: nuit(g, j) } }), [g, mois, nb])
  const aller = (m: string) => { sens.current = m < mois ? -1 : 1; select(); setVuJour(null); setMois(m) }
  const conges = g.vacances.filter((v) => v.debut < suivant && v.fin > mois && v.fin > r.auj && ecart(v.debut, v.fin) >= 11)[0]
  const moitie = conges && moities(g, conges), jourVu = vuJour ? direCeJour(g, vuJour, vu(r), r.x.fiche) : null
  const choisies = useMemo(() => new Set(datesDe(g.rythme).map((x) => x.j)), [g])
  const voulues = demande ? nuitsDe(demande) : [], vouluVu = voulues.find((n) => n.j === vuJour)
  return (
    <Carte className={`px-3 pb-4 pt-2 ${className}`}>
      <div className="flex items-center gap-1">
        <h2 className="min-w-0 flex-1 whitespace-nowrap pl-2 font-rond text-[20px] font-extrabold max-[389px]:text-[18px] max-[359px]:text-[17px]" aria-live="polite">{direMois(mois)}</h2>
        <button type="button" onClick={() => aller(debut)} aria-hidden={mois === debut || undefined} tabIndex={mois === debut ? -1 : undefined} aria-label="Aujourd’hui" className={`presse grid min-h-11 place-items-center px-1.5 text-[14.5px] font-bold text-(--ici-encre) transition-opacity duration-200 ${mois === debut ? 'pointer-events-none opacity-0' : ''}`}><span className="max-[389px]:hidden">Aujourd’hui</span><CalendarDays size={19} strokeWidth={2.4} className="min-[390px]:hidden" aria-hidden="true" /></button>
        <button type="button" onClick={() => aller(avant)} disabled={mois <= debut} aria-label="Le mois d’avant" className="presse grid h-11 w-11 place-items-center rounded-full disabled:opacity-25"><ChevronLeft size={21} strokeWidth={2.5} /></button>
        <button type="button" onClick={() => aller(suivant)} disabled={mois >= dernier} aria-label="Le mois d’après" className="presse grid h-11 w-11 place-items-center rounded-full disabled:opacity-25"><ChevronRight size={21} strokeWidth={2.5} /></button>
      </div>
      <div className="dm-tetes mt-1" aria-hidden="true">{initialesJours(premier).map((x, i) => <span key={i}>{x}</span>)}</div>
      <div key={mois} className="dm-vue dm-jours" style={{ ['--sens' as string]: sens.current }}>
        {Array.from({ length: vide }, (_, i) => <span key={`v${i}`} />)}
        {jours.map(({ j, hier, soir }, i) => {
          const col = (i + vide) % 7, change = hier !== soir, m = marques[j], R = 15, bord = (g_: boolean) => (g_ ? R : 0), bout = (g_: boolean) => (g_ ? 1.3 : 0)
          const gauche: CSSProperties = { left: col === 0 ? 2 : -.5, right: '51%', borderLeftWidth: bout(col === 0), borderRightWidth: 1.3, borderRadius: `${bord(col === 0)}px ${R}px ${R}px ${bord(col === 0)}px` }
          const droite: CSSProperties = { left: '51%', right: col === 6 ? 2 : -.5, borderLeftWidth: 1.3, borderRightWidth: bout(col === 6), borderRadius: `${R}px ${bord(col === 6)}px ${bord(col === 6)}px ${R}px` }
          const tout: CSSProperties = { left: col === 0 ? 2 : -.5, right: col === 6 ? 2 : -.5, borderLeftWidth: bout(col === 0), borderRightWidth: bout(col === 6), borderRadius: `${bord(col === 0)}px ${bord(col === 6)}px ${bord(col === 6)}px ${bord(col === 0)}px` }
          const fond = <>{change ? <><i data-c={ici(r, hier)} style={gauche} /><i data-c={ici(r, soir)} style={droite} /></> : <i data-c={ici(r, soir)} style={tout} />}<b>{i + 1}</b></>
          const attrs = { 'data-passe': j < r.auj || undefined, 'data-auj': j === r.auj || undefined, 'data-passage': (change && !m) || undefined, 'data-veut': m === 'veut' || undefined, 'data-rend': m === 'rend' || undefined, 'data-neuf': m === 'neuf' ? ici(r, soir) : undefined, 'data-vu': (!onJour && vuJour === j) || undefined, 'data-demande': voulues.some((n) => n.j === j) || undefined, 'data-reprise': (!onJour && repriseSansRelais(g, j)) || undefined, 'data-choisi': (choisies.has(j) && !m) ? ici(r, soir) : undefined }
          const cj = direCeJour(g, j, vu(r), r.x.fiche), dit = `${cj.quand}. ${cj.quoi}${voulues.some((n) => n.j === j) ? ' Une demande attend pour cette nuit.' : ''}`
          if (!onJour) return <button key={j} type="button" className="dm-j" {...attrs} aria-pressed={vuJour === j} aria-label={dit} onClick={() => (select(), setVuJour(vuJour === j ? null : j))}>{fond}</button>
          const ok = !peut || peut(j)
          return <button key={j} type="button" className="dm-j" {...attrs} data-eteint={(!ok && j >= r.auj) || undefined} disabled={!ok} aria-pressed={!!m} aria-label={dit} onClick={() => (select(), onJour(j))}>{fond}</button>
        })}
      </div>
      {!onJour && <p className="dm-detail" data-vide={!vuJour || undefined} style={jourVu ? { background: `var(--${ici(r, nuit(g, vuJour!))}-doux)` } : undefined}>{jourVu ? <><b>{jourVu.quand}</b>{jourVu.quoi}{vouluVu && <span className="mt-1 block font-semibold">Demande en attente : {r.x.fiche.prenom} dormirait {chez(r, vouluVu.c)} ce soir-là.</span>}</> : 'Touche un jour pour voir le détail.'}</p>}
      {detail}
      {legende && <div className="dm-legende"><span><i data-c="ici" />Chez toi</span><span><i data-c="la" />Chez {r.x.autre}</span><span><i style={{ background: '#fff', boxShadow: '0 0 0 1px #cfc6e2,0 1px 4px rgba(60,40,120,.25)' }} />Jour de changement de maison</span>{!onJour && jours.some(({ j }) => repriseSansRelais(g, j)) && <span><i className="dm-reprise" />Retour au planning habituel</span>}{jours.some(({ j }) => choisies.has(j)) && <span><i className="dm-choisi" />Date choisie</span>}{voulues.length > 0 && <span><i style={{ background: '#fff3db', boxShadow: '0 0 0 2px #e2a93b' }} />Demande en attente</span>}</div>}
      {action && <div className="mt-4">{action(vuJour && !vouluVu && demandable(g, r.x.cote, vuJour, r.auj) ? vuJour : null)}</div>}
      {conges && moitie && !sansConges && <Vacances r={r} g={g} v={conges} />}
    </Carte>
  )
}

// ───── Les passages ─────
const Jour = ({ j }: { j: string }) => { const [a, b] = direCourt(j).split(' '); return <span className="grid w-[46px] flex-none justify-items-center rounded-[14px] bg-[#f6f3fb] py-1.5"><span className="text-[12.5px] font-bold uppercase leading-none text-brume">{a.replace('.', '')}</span><b className="mt-1 font-rond text-[20px] font-extrabold leading-none">{b}</b></span> }
export function Passages({ r, g, combien = 3 }: { r: Regard; g: Garde; combien?: number }) {
  const o = ouEnEst(g, r.maintenant), du = o.prochain?.jour
  const l = du ? passages(g, du, plus(du, 90)).slice(0, combien) : []
  if (!l.length) return <Carte className="px-4 py-4"><p className="text-center text-[15px] leading-snug text-brume">Aucun changement de maison prévu.</p></Carte>
  return (
    <Carte className="px-4 py-1">
      {l.map((p) => (
        <div key={p.jour} className="deux-ligne flex items-center gap-3 py-2.5">
          <Jour j={p.jour} />
          <span className="min-w-0 flex-1"><span className="block text-[16.5px] font-bold leading-tight">{r.x.fiche.prenom} {p.vers === r.x.cote ? 'arrive chez toi' : `rejoint ${r.x.autre}`}</span><span className="mt-0.5 block text-[14.5px] text-brume">{p.jour.slice(0, 7) !== r.auj.slice(0, 7) ? `${direDate(p.jour)}, ` : ''}{ouQuand(p, g.rythme, vu(r))}{p.motif === 'vacances' ? ' · vacances' : p.motif === 'echange' ? ' · date modifiée' : ''}</span>{soitIci(p, fuseauDeux(r.x)) && <span className="block text-[14px] text-brume">{Maj(soitIci(p, fuseauDeux(r.x))!)}</span>}</span>
          <Img n={maison(r, p.vers)} size={38} className="flex-none" />
        </div>
      ))}
    </Carte>
  )
}

// ───── Proposer un changement, ou une autre date quand l'autre en propose un ─────
/** « Noé dormirait chez toi le 6 février et chez Maman le 13. » : la même phrase des deux côtés, vue de chacun. */
const direEffet = (r: Pick<Regard, 'x'>, e: Echange, eux: Deux['fiche'][]) => {
  const dort = `${nomsDe(eux)} ${eux.length > 1 ? 'dormiraient' : 'dormirait'}`
  if (!e.rend) return `${dort} ${chez(r, e.pour)} cette nuit-là. Aucune autre nuit ne change.`
  const [un, deux] = nuitsDe(e)
  return `${dort} ${chez(r, un.c)} le ${direDate(un.j)} et ${chez(r, deux.c)} le ${jourCourt(deux.j, un.j)}.`
}
export function Echanger({ r, g, vert, depart, onPlanning, onFini }: { r: Regard; g: Garde; vert?: boolean; /** la nuit touchée sur le calendrier de la page : déjà choisie */ depart?: string; /** pas une nuit : le rythme, l'heure ou le lieu du relais */ onPlanning?: () => void; onFini: (e: Echange) => void }) {
  const p = r.x.fiche.prenom, c = r.x.cote, a = r.x.autre
  const deja = depart && demandable(g, c, depart, r.auj) ? depart : null
  const enCours = enAttente(r.x, 'echange'), sienne = enCours && enCours.par !== c ? enCours.contenu : null
  /** l'autre demande une seule nuit : la date que je propose à la place est une nuit prévue chez moi, qu'il passerait chez lui */
  const donne = !!sienne && !sienne.rend
  // Une demande neuve ne modifie qu'une nuit. La contrepartie est volontaire.
  const [contre, setContre] = useState(!!sienne?.rend)
  const [prend, setPrend] = useState<string | null>(deja)
  const [rend, setRend] = useState<string | null>(() => (sienne?.rend && deja ? nuitsARendre(g, c, deja, r.auj)[0]?.jour ?? null : null))
  const [erreur, setErreur] = useState('')
  const [avec, setAvec] = useState<string[]>([])
  const [relire, setRelire] = useState(false)
  const [motif, setMotif] = useState('')
  const haut = useRef<HTMLDivElement>(null)
  const suite = useRef<HTMLDivElement>(null)
  const pourQui: Cote = donne ? lautre(r) : c
  const choix = useMemo(() => (prend && !donne ? nuitsARendre(g, c, prend, r.auj) : []), [g, c, prend, donne, r.auj])
  const dejaVue = (j: string) => dejaChangee(g, j)
  const rendable = (j: string) => !!prend && contre && !donne && j > r.auj && ecart(r.auj, j) <= 180 && nuit(g, j) === c && !dejaVue(j)
  const toucher = (j: string) => {
    if (rendable(j)) return setRend(j)
    setPrend(j)
    // la nuit qu'il demandait reste proposée, si elle est toujours possible
    setRend(!contre ? null : sienne?.pour === lautre(r) && sienne.prend > r.auj && nuit(g, sienne.prend) === c && !dejaVue(sienne.prend) ? sienne.prend : nuitsARendre(g, c, j, r.auj)[0]?.jour ?? null)
    window.setTimeout(() => suite.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60)
  }
  const e: Echange | null = prend ? { pour: pourQui, prend, rend: contre ? rend : null } : null
  const t = e ? trajetsEnPlus(g, e, r.auj) : 0
  const cartes = (rend && !choix.some((x) => x.jour === rend) ? [{ jour: rend, trajets: t }, ...choix.slice(0, 2)] : [...choix]).sort((x, y) => x.jour.localeCompare(y.jour))
  // un frère, une sœur qui a la même nuit au même endroit : on peut l'ajouter à la demande
  const aussi = e ? r.fratrie.filter((y) => { const h = gardeDe(y); return h && demandable(h, e.pour, e.prend, r.auj) && (!e.rend || (nuit(h, e.rend) === c && !dejaChangee(h, e.rend))) }) : []
  const etape = (oui: boolean) => { setRelire(oui); setErreur(''); window.setTimeout(() => haut.current?.scrollIntoView({ block: 'end' }), 0) }
  const pour = aussi.filter((y) => avec.includes(y.id)), eux = [r.x.fiche, ...pour.map((y) => y.fiche)]
  if (relire && e) return (
    <div className="pb-4 dm-vue" style={{ ['--sens' as string]: 1 }}>
      <div ref={haut} className="ciel-suite px-5 pb-4">
        <h2 className="font-rond text-[23px] font-extrabold leading-tight">Ta demande à {a}</h2>
        <p className="mt-2 text-[16px] leading-snug text-brume" aria-live="polite">{direEffet(r, e, eux)}</p>
      </div>
      <AvantApres r={r} e={e} />
      <Bilan e={e} t={t} />
      {/* avant d'envoyer : le jour, l'heure et l'endroit de chaque relais (audit du 25 déc.) ; l'autre lira les mêmes lignes */}
      <h3 className="mx-6 mt-5 text-[16px] font-bold">Les changements de maison proposés</h3>
      <Carte className="mt-2 px-4 pb-1">{ceQuiBouge(g, e).map((b, i) => <Bouge key={i} r={r} g={g} b={b} />)}</Carte>
      <PourQui lui={r.x.fiche} liste={aussi} avec={avec} onChange={setAvec} titre="Pour qui fais-tu cette demande ?" />
      {r.x.piece && <Motif v={motif} onChange={setMotif} pour="ta demande" lecteur={a} />}
      <div className="mx-4 mt-5 flex flex-col gap-2">
        <Bouton vert={vert} onClick={async () => {
          setErreur('')
          try { for (const y of [r.x, ...pour]) await r.agir('proposer', { genre: 'echange', contenu: motif.trim() ? { ...e, motif: motif.trim() } : e }, y.id); success(); onFini(e) } catch (x) { setErreur((x as Error).message || 'Réessaie.') }
        }}><Send size={18} strokeWidth={2.4} />{sienne ? (e.rend ? 'Envoyer ces nouvelles dates' : 'Envoyer cette nouvelle date') : aussi.length ? `Envoyer pour ${nomsDe(eux)}` : `Envoyer à ${a}`}</Bouton>
        <Bouton vert={vert} genre="doux" onClick={() => etape(false)}>Modifier</Bouton>
      </div>
      {erreur && <p role="alert" className="mx-6 mt-2 text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
      <p className="mx-8 mt-2.5 text-center text-[14.5px] leading-snug text-brume">{enCours?.par === c ? 'Cette demande remplace celle qui attend encore.' : 'Votre planning sera mis à jour dès que vous serez tous les deux d’accord.'}</p>
    </div>
  )
  return (
    <div className="pb-4">
      {sienne && <div ref={haut} />}
      {sienne && <div className="mx-4 mb-4 rounded-[20px] bg-[#fff3db] px-4 py-3 text-[15px] leading-snug text-[#5b4210]"><b className="block text-[15.5px]">La proposition de {a}</b><Nuits r={r} e={sienne} className="block" /></div>}
      {/* d'abord, quel changement : une nuit, ou le planning lui-même */}
      {!sienne && onPlanning && (
        <div ref={haut} className="ciel-suite px-4 pb-5">
          <p className="mb-2.5 px-1 text-[16px] font-bold">Que souhaites-tu changer&nbsp;?</p>
          <Choix vert={vert} label="Que souhaites-tu changer ?" v="nuit" options={[{ k: 'nuit', t: 'Une nuit' }, { k: 'planning', t: 'Le planning, l’heure ou le lieu' }]} onChange={(k) => k === 'planning' && onPlanning()} />
        </div>
      )}
      <div ref={sienne || onPlanning ? undefined : haut} className="ciel-suite px-5 pb-3.5">
        <h2 className="font-rond text-[23px] font-extrabold leading-tight">{sienne ? <>Quelle autre date te conviendrait&nbsp;?</> : <>Quelle nuit {colle('souhaites-tu')} demander&nbsp;?</>}</h2>
        <p className="mt-2 text-[16px] leading-snug text-brume">{sienne ? `Sélectionne une nuit en ${donne === !!r.invite ? 'vert' : 'violet'} dans le calendrier. ${p} passerait cette nuit ${donne ? `chez ${a}` : 'chez toi'} à la place du ${direDate(sienne.rend ?? sienne.prend)}.` : `Touche une nuit prévue chez ${a} : ${p} la passerait chez toi.`}</p>
      </div>
      <Mois r={r} g={g} sansConges depart={deja ?? undefined} onJour={toucher} peut={(j) => demandable(g, pourQui, j, r.auj) || rendable(j)} marques={{ ...(prend ? { [prend]: donne ? 'rend' as const : 'veut' as const } : {}), ...(rend ? { [rend]: 'rend' as const } : {}) }} />
      <div ref={suite}>
        {prend && (
          <div className="dm-vue" style={{ ['--sens' as string]: 1 }}>
            <Carte className="mt-3 px-4 py-3.5">
              <p className="flex items-center gap-2.5 text-[16.5px] font-bold"><Img n={maison(r, pourQui)} size={34} />Nuit {direNuit(prend)}, {chez(r, pourQui)}</p>
              {!donne && <>
              <h3 className="mb-2.5 mt-4 text-[16px] font-bold leading-tight">{colle('Souhaites-tu')} proposer une autre date pour que {p} passe une nuit chez {a}&nbsp;?</h3>
              <Choix vert={vert} label="Proposer une autre date" v={contre ? 'oui' : 'non'} options={[{ k: 'oui', t: 'Oui, proposer une date' }, { k: 'non', t: 'Non, uniquement cette nuit' }]} onChange={(k) => { setContre(k === 'oui'); setRend(k === 'oui' ? choix[0]?.jour ?? null : null) }} />
              {contre && <>
                <h3 className="mb-2.5 mt-4 text-[16px] font-bold leading-tight">Quelle nuit {p} {inverse(r.x.fiche, 'pourrait')} passer chez {a}&nbsp;?</h3>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={`La nuit proposée à ${a}`}>
                  {cartes.map((x) => <button key={x.jour} type="button" role="radio" aria-checked={rend === x.jour} aria-label={direJour(x.jour)} onClick={() => (tap(), setRend(x.jour))} className="presse flex min-w-0 flex-col items-center rounded-[18px] px-1 py-2.5 transition-[background-color,box-shadow] duration-200" style={rend === x.jour ? { background: 'var(--la-doux)', boxShadow: 'inset 0 0 0 2.5px var(--la-vif)' } : { background: '#fff', boxShadow: 'inset 0 0 0 1.5px #e6e0f1' }}><span className="text-[14px] font-semibold text-brume">{direCourt(x.jour).split(' ')[0]}</span><b className="font-rond text-[21px] font-extrabold leading-tight">{direDate(x.jour).replace(/ .*/, '')}</b><span className="text-[13.5px] text-brume">{direDate(x.jour).split(' ')[1]}</span></button>)}
                </div>
                <p className="mt-2.5 text-[14.5px] leading-snug text-brume">{cartes.length ? `Nidoo te suggère les dates qui préservent au mieux le rythme ${elideDe(p)}. Tu peux aussi choisir une autre date dans le calendrier.` : 'Aucune nuit à proposer pour l’instant.'}</p>
              </>}
              </>}
            </Carte>
          </div>
        )}
      </div>
      <div className="mx-4 mt-5"><Bouton vert={vert} desactive={!prend || (contre && !rend)} onClick={() => etape(true)}>Continuer</Bouton></div>
    </div>
  )
}

// ───── Répondre ─────
const Bloc = ({ r, c, vif }: { r: Regard; c: Cote; vif?: boolean }) => <span className="flex min-w-0 flex-col items-center gap-1 rounded-[18px] px-1 py-2" style={{ background: vif ? `var(--${ici(r, c)}-doux)` : 'transparent', opacity: vif ? 1 : .62 }}><Img n={maison(r, c)} size={46} /><span className={`max-w-full text-center text-[14px] leading-tight [overflow-wrap:anywhere] ${vif ? 'font-bold' : 'font-semibold'}`}>{Maj(chez(r, c))}</span></span>
/** Date, planning actuel, proposition. */
const AvantApres = ({ r, e }: { r: Regard; e: Echange }) => (
  <Carte className="px-3 pb-1 pt-3">
    <div role="table" aria-label="Ce qui change">
      <div role="row" className="deux-avant pb-1.5 text-center text-[13.5px] font-semibold leading-tight text-brume"><span role="columnheader">Nuit du</span><span role="columnheader">Planning actuel</span><span role="columnheader">Proposition</span></div>
      {nuitsDe(e).map(({ j, c }) => ({ j, vers: c })).map((n) => (
        <div role="row" key={n.j} className="deux-avant border-t border-trait py-2.5"><span role="cell" className="text-center text-[14.5px] font-bold leading-tight">{direCourt(n.j).split(' ')[0].replace(/^./, (c) => c.toUpperCase())} {direDate(n.j)}</span><span role="cell" className="min-w-0"><Bloc r={r} c={autreCote(n.vers)} /></span><span role="cell" className="min-w-0"><Bloc r={r} c={n.vers} vif /></span></div>
      ))}
    </div>
  </Carte>
)
const Bilan = ({ e, t }: { e: Echange; t: number }) => { const bien = !!e.rend && t <= 0; return <p aria-live="polite" className={`mx-4 mt-3 rounded-[18px] px-4 py-3 text-center text-[15px] font-semibold leading-snug [text-wrap:balance] ${bien ? 'bg-vert-doux text-vert-fonce' : 'bg-[#fff3db] text-[#5b4210]'}`}>{bien ? <CircleCheck size={18} strokeWidth={2.5} className="-mt-1 mr-2 inline-block" /> : <ArrowLeftRight size={18} strokeWidth={2.5} className="-mt-1 mr-2 inline-block" />}{e.rend ? 'Deux nuits changent' : 'Une seule nuit change'}, {direChangements(t)}</p> }
/** « 6 février à 10 h · Noé rejoint Papa », « Départ du 13 reporté au 14 février à 10 h » : une phrase par changement, lisible à voix haute. */
const Bouge = ({ r, g, b }: { r: Regard; g: Garde; b: { avant: Passage | null; apres: Passage | null } }) => {
  const p = (b.apres ?? b.avant)!, arrive = p.vers === r.x.cote, quoi = arrive ? 'Arrivée' : 'Départ', A = (x: Passage) => `à ${ouQuand(x, g.rythme, vu(r))}`
  const dit = !b.avant ? `${direDate(p.jour)} ${A(p)}` : !b.apres ? `${quoi} du ${direDate(p.jour)} annulé${arrive ? 'e' : ''}` : b.avant.jour === b.apres.jour ? `${quoi} du ${direDate(p.jour)} ${A(b.apres)}, au lieu de ${heureDite(direHeure(b.avant.heure))}` : `${quoi} du ${langue() === 'fr' ? jourCourt(b.avant.jour, b.apres.jour) : direDate(b.avant.jour)} ${b.apres.jour > b.avant.jour ? 'reporté' : 'avancé'}${arrive ? 'e' : ''} au ${direDate(b.apres.jour)} ${A(b.apres)}`
  return <div className="deux-ligne flex items-center gap-3 py-2.5"><Img n={maison(r, p.vers)} size={36} className="flex-none" /><span className="min-w-0 flex-1"><span className="block text-[14.5px] text-brume">{arrive ? `${r.x.fiche.prenom} arrive chez toi` : `${r.x.fiche.prenom} rejoint ${r.x.autre}`}</span><span className="block text-[16px] font-bold leading-snug">{dit}</span></span></div>
}

export function Repondre({ r, d, vert, onAutre, onFini }: { r: Regard; d: Demande; vert?: boolean; onAutre: () => void; onFini: (oui: boolean, eux: string) => void }) {
  const [voir, setVoir] = useState(false)
  const [erreur, setErreur] = useState('')
  const [motif, setMotif] = useState('')
  const [reponseEnCours, setReponseEnCours] = useState(false)
  const verrouReponse = useRef(false)
  // la même demande pour son frère ou sa sœur : une seule réponse
  const aussi = r.fratrie.filter((y) => memeDemande(y, d)), fiches = [r.x.fiche, ...aussi.map((y) => y.fiche)], p = nomsDe(fiches), a = r.x.autre
  // l'autre a changé sa proposition pendant qu'on la lisait : on remonte, et on le dit, au lieu de laisser le nouveau
  // bouton « Accepter » sous le doigt
  const lue = useRef(d.id), haut = useRef<HTMLDivElement>(null)
  const [neuve, setNeuve] = useState(false)
  useEffect(() => {
    if (lue.current === d.id) return
    lue.current = d.id
    setNeuve(true); setErreur(''); setVoir(false)
    haut.current?.scrollIntoView({ block: 'end' })
  }, [d.id])
  const avis = <div ref={haut}>{neuve && <p role="status" className="dm-vue mx-4 mb-4 rounded-[20px] bg-[#fff3db] px-4 py-3 text-center text-[15px] leading-snug text-[#5b4210]"><b className="block text-[15.5px]">{a} vient de changer sa {d.genre === 'rythme' ? 'proposition' : 'demande'}</b>Voici la nouvelle.</p>}</div>
  const repondre = async (oui: boolean) => {
    if (verrouReponse.current) return false
    verrouReponse.current = true
    setReponseEnCours(true)
    setErreur('')
    try { const plus_ = motif.trim() ? { motif: motif.trim() } : {}; await r.agir('repondre', { demande: d.id, oui, ...plus_ }); for (const y of aussi) await r.agir('repondre', { demande: memeDemande(y, d)!.id, oui, ...plus_ }, y.id); if (oui) success(); onFini(oui, p); return true } catch (x) { if (lue.current === d.id) setErreur((x as Error).message || 'Réessaie.'); return false } finally { verrouReponse.current = false; setReponseEnCours(false) }
  }
  // Une seule action principale. Les choix restent directement accessibles, sans deux gros boutons supplémentaires.
  const secondaires = (autre: string, refus: string, libelleRefus?: string) => <div className="grid grid-cols-2 items-stretch divide-x divide-trait">
    <Bouton genre="texte" vert={vert} className="!rounded-none !px-2 !text-[15.5px] !font-bold !text-(--ici-encre)" desactive={reponseEnCours} onClick={onAutre}>{autre}</Bouton>
    <Bouton genre="texte" vert={vert} className="!rounded-none !px-2 !text-[15.5px]" ariaLabel={libelleRefus} desactive={reponseEnCours} onClick={() => repondre(false)}>{refus}</Bouton>
  </div>
  const tete = (t: ReactNode, s?: ReactNode) => <div className="ciel-suite px-5 pt-1">
    <div className="flex items-center gap-3"><TeteDe m={r.lui} maison={r.maisons[1]} size={48} ring /><h2 className="min-w-0 flex-1 font-rond text-[21px] font-extrabold leading-tight [text-wrap:balance]">{t}</h2></div>
    {s && <p className="mt-2.5 text-[15.5px] leading-snug text-brume">{s}</p>}
  </div>
  // plusieurs enfants : on le redit juste au-dessus du bouton
  const pourEux = fiches.length > 1 && <p className="mx-4 mt-4 flex items-center justify-center gap-2.5 text-[16px] font-bold"><span className="flex">{fiches.map((f, i) => <span key={f.prenom} className={i ? '-ml-3 rounded-full shadow-[0_0_0_2.5px_#fff]' : ''}><Tete m={f} size={36} /></span>)}</span>Pour {p}</p>
  const tousDit = fiches.length > 1 ? ` pour ${fiches.length === 2 ? 'les deux' : 'tous'}` : ''
  const alerte = erreur && <p role="alert" className="text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>
  const mienne = enReponseA(r.x.demandes, d)
  const sonMotif = d.motif && <Carte className="mt-4 px-4 py-3.5"><MotifDit de={a}>{d.motif}</MotifDit></Carte>
  const vac = useVacances(d.genre === 'rythme' ? d.contenu.zone : undefined, r.x.vacances)
  if (d.genre === 'rythme') {
    const g = gardeAvec(d.contenu, vac, r.x.echanges)
    // d'abord ce qui change : par rapport à ma proposition, sinon au planning en cours
    const avant = (mienne?.contenu as Rythme | undefined) ?? r.x.rythme, l = avant ? differences(avant, d.contenu, vu(r), r.auj) : []
    return (
      <div className="pb-4">
        {avis}
        {tete(l.length ? direEcarts(l, a) : r.x.rythme ? `${a} te propose un nouveau planning de garde pour ${p}` : `${a} te propose un planning de garde pour ${p}`)}
        {l.length > 0 && (
          <Carte className="mt-5 px-4 py-1">
            {l.map((x) => (
              <div key={x.quoi + x.t} className="deux-ligne py-3">
                <span className="block text-[14.5px] text-brume">{x.t}</span>
                <span className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[15.5px] leading-snug">
                  <span><span className="block text-[13px] font-semibold text-brume">{mienne ? 'Ta proposition' : 'Aujourd’hui'}</span>{x.avant}</span>
                  <MoveRight size={18} strokeWidth={2.4} className="text-brume" aria-hidden="true" />
                  <span className="rounded-[14px] px-3 py-2 font-bold" style={{ background: 'var(--la-doux)', color: 'var(--la-encre)' }}><span className="block text-[13px] font-semibold">Proposé</span>{x.apres}</span>
                </span>
              </div>
            ))}
          </Carte>
        )}
        {sonMotif}
        {l.length > 0 && <Titre3>Tout le planning</Titre3>}
        <div className={l.length ? '' : 'mt-5'}><Resume r={r} rythme={d.contenu} g={g} /></div>
        <Carte className="mt-3 overflow-hidden divide-y divide-trait">
          <Depli integre ouvert={voir} onOuvrir={() => setVoir(!voir)} titre="Voir le calendrier complet"><Mois r={{ ...r, x: { ...r.x, vacances: vac } }} g={g} className="!mx-0 !shadow-none" /></Depli>
          {r.x.piece && <Motif integre v={motif} onChange={setMotif} pour="ta réponse" lecteur={a} />}
        </Carte>
        {pourEux}
        <div className="mx-4 mt-4 flex flex-col gap-1">
          <Bouton vert={vert} desactive={reponseEnCours} onClick={() => repondre(true)}><Check size={19} strokeWidth={3} />Accepter ce planning{tousDit}</Bouton>
          {secondaires('Autre proposition', 'Refuser', 'Refuser ce planning')}
          {alerte}
          <p className="mx-3 text-center text-[13.5px] leading-snug text-brume">Refuser ne modifie pas le planning actuel.</p>
        </div>
      </div>
    )
  }
  const e = d.contenu, g = r.g!, apres: Garde = { ...g, echanges: [...g.echanges, e] }, passe = e.prend < r.auj || (!!e.rend && e.rend < r.auj)
  return (
    <div className="pb-4">
      {avis}
      {tete(e.rend ? `${a} propose deux changements` : `${a} propose un changement`, direEffet(r, e, fiches))}
      {mienne && mienne.genre === 'echange' && <p className="mx-4 mt-4 rounded-[18px] bg-white px-4 py-3 text-center text-[15px] leading-snug text-brume shadow-(--shadow-carte)">En réponse à ta demande :<b className="block text-encre">{Maj(direChangement(mienne.contenu, vu(r)))}</b></p>}
      {sonMotif}
      <div className="mt-5"><AvantApres r={r} e={e} /></div>
      {passe ? <p className="mx-4 mt-3 rounded-[18px] bg-[#fff3db] px-4 py-3 text-center text-[15px] font-semibold leading-snug text-[#5b4210]">Cette date est passée. Tu peux fermer la demande.</p> : <>
        <Bilan e={e} t={trajetsEnPlus(g, e, r.auj)} />
        <Carte className="mt-3 overflow-hidden divide-y divide-trait">
          <Depli integre ouvert={voir} onOuvrir={() => setVoir(!voir)} titre="Voir ce qui changerait">
            <div className="px-4 pb-1">{ceQuiBouge(g, e).map((b, i) => <Bouge key={i} r={r} g={g} b={b} />)}</div>
            <Mois r={r} g={apres} depart={e.prend} marques={{ [e.prend]: 'neuf', ...(e.rend ? { [e.rend]: 'neuf' as const } : {}) }} sansConges className="!mx-0 !shadow-none" />
          </Depli>
          {r.x.piece && <Motif integre v={motif} onChange={setMotif} pour="ta réponse" lecteur={a} />}
        </Carte>
      </>}
      {pourEux}
      <div className="mx-4 mt-4 flex flex-col gap-1">
        {!passe ? <>
          <Bouton vert={vert} desactive={reponseEnCours} onClick={() => repondre(true)}><Check size={19} strokeWidth={3} />{fiches.length > 1 ? `Accepter${tousDit}` : e.rend ? 'Accepter les deux changements' : 'Accepter ce changement'}</Bouton>
          {secondaires(e.rend ? 'Autres dates' : 'Autre date', 'Refuser')}
        </> : <>
          <Bouton vert={vert} desactive={reponseEnCours} onClick={() => repondre(false)}>Fermer la demande</Bouton>
          <Bouton vert={vert} genre="texte" desactive={reponseEnCours} onClick={onAutre}>{e.rend ? 'Proposer d’autres dates' : 'Proposer une autre date'}</Bouton>
        </>}
        {alerte}
        {!passe && <p className="mx-3 text-center text-[13.5px] leading-snug text-brume">Tu peux refuser sans indiquer de raison.</p>}
      </div>
    </div>
  )
}
function Depli({ ouvert, onOuvrir, titre, children, integre = false }: { ouvert: boolean; onOuvrir: () => void; titre: string; children: ReactNode; integre?: boolean }) {
  const contenu = <>
    <button type="button" aria-expanded={ouvert} onClick={() => (tap(), onOuvrir())} className={`presse flex w-full items-center gap-3 text-(--ici-encre) ${integre ? 'min-h-11 px-4 py-2 text-left text-[15.5px] font-semibold' : 'min-h-[50px] justify-center text-[16px] font-bold'}`}>
      <CalendarDays size={18} strokeWidth={2.4} className="flex-none" aria-hidden="true" /><span className={integre ? 'min-w-0 flex-1' : ''}>{titre}</span>
      <ChevronDown size={17} strokeWidth={2.6} className={`flex-none transition-transform duration-300 ${integre ? 'text-brume' : ''} ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
    <div className="deux-depli" data-ouvert={ouvert || undefined}><div {...(ouvert ? {} : { inert: '' })}>{children}</div></div>
  </>
  return integre ? <div className="overflow-hidden">{contenu}</div> : <Carte className="mt-3 overflow-hidden">{contenu}</Carte>
}

/** Ma demande, tant que l'autre n'a pas répondu : un seul statut, neutre ; la relancer, la changer, la retirer (en deux gestes). */
export function Attente({ r, d, vert, court, entete, inviter, onRappeler, onModifier, onRetirer }: { /** ce qui se dit à la place du titre et de « En attente de réponse » */ entete?: ReactNode; r: Regard; d: Demande; vert?: boolean; /** le titre est déjà dit au-dessus */ court?: boolean; /** ce qu'il reste à faire, avant un rappel : envoyer le lien */ inviter?: { envoyee: boolean; onClick: () => unknown }; onRappeler?: () => void; onModifier?: () => void; onRetirer: () => unknown }) {
  const [sur, setSur] = useState(false)
  const quoi = d.genre === 'rythme' ? 'proposition' : 'demande'
  const Petit = ({ children, onClick, fort }: { children: ReactNode; onClick: () => unknown; fort?: boolean }) => <button type="button" onClick={() => (tap(), void onClick())} className={`presse flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-bold ${fort ? 'bg-[#efecf4] text-encre' : vert ? 'bg-[#e0ede5] text-vert-fonce' : 'bg-[#f3eefb] text-teinte-fonce'}`}>{children}</button>
  return (
    <Carte className={`${entete ? 'mb-3' : 'mt-4'} p-4`}>
      {sur ? (
        <div role="alertdialog" aria-label={`Retirer ta ${quoi} ?`}>
          <b className="block text-[16.5px] leading-snug">Retirer ta {quoi}&nbsp;?</b>
          <p className="mt-0.5 text-[15px] leading-snug text-brume">{r.g ? `Le planning ${elideDe(r.x.fiche.prenom)} restera inchangé.` : `${r.x.autre} ne pourra plus y répondre.`}</p>
          <div className="mt-3 flex flex-wrap gap-2"><Petit fort onClick={async () => { await onRetirer(); setSur(false) }}>Retirer la {quoi}</Petit><Petit onClick={() => setSur(false)}>La garder</Petit></div>
        </div>
      ) : (
        <>
          {entete ?? <>
          {!court && <p className="mb-0.5 flex items-center gap-1.5 text-[14.5px] font-semibold text-brume"><Check size={16} strokeWidth={3} className="text-[#2f7d57]" />{d.genre === 'rythme' ? 'Proposition envoyée' : 'Demande envoyée'} à {r.x.autre}</p>}
          {d.genre === 'echange'
            ? <Nuits r={r} e={d.contenu} className="block text-[16.5px] font-bold leading-snug" />
            : <b className="block text-[16.5px] leading-snug">{direDemande(r, d)}</b>}
          {d.motif && <MotifDit de={r.x.moi} className="my-2">{d.motif}</MotifDit>}
          <p className="mt-0.5 text-[15px] leading-snug text-brume">{d.genre === 'echange' ? 'En attendant sa réponse, le planning reste inchangé.' : 'En attente de réponse.'}</p>
          </>}
          {/* ce qui fait avancer d'abord ; revenir en arrière, en dernier */}
          <Ronds vert={vert} className="mt-3.5 border-t border-trait pt-3.5" gestes={[
            inviter ? { icone: Send, mot: inviter.envoyee ? 'Renvoyer le lien' : 'Envoyer le lien', dit: inviter.envoyee ? undefined : `Envoyer le lien à ${r.x.autre}`, genre: inviter.envoyee ? 'doux' : 'plein', onClick: inviter.onClick }
              : onRappeler && { icone: Send, mot: 'Envoyer un rappel', dit: `Envoyer un rappel à ${r.x.autre}`, onClick: onRappeler },
            onModifier && { icone: Pencil, mot: 'Modifier', onClick: onModifier },
            { icone: Trash2, mot: 'Retirer', dit: d.genre === 'rythme' ? 'Retirer la proposition' : 'Retirer la demande', genre: 'retirer', onClick: () => setSur(true) },
          ]} />
        </>
      )}
    </Carte>
  )
}

// ───── Votre planning de garde ─────
const Fait = ({ t, v, children }: { t: string; v: string; children?: ReactNode }) => <div className="deux-ligne py-3"><span className="block text-[14.5px] text-brume">{t}</span><b className="block text-[17px] leading-tight">{v}</b>{children}</div>
export const Points = ({ r, cycle }: { r: Pick<Regard, 'x'>; cycle: string }) => <span className="deux-points mt-2" aria-hidden="true">{[...cycle].map((c, i) => <i key={i} data-c={ici(r, c as Cote)} />)}</span>
/** Un jour hors de l'habitude (vacances, échange) : pourquoi l'heure ou l'endroit change, juste à côté de la date. */
const pourquoi = (r: Regard, g: Garde, p: Passage) => { const v = p.motif === 'vacances' ? congeDe(g, p.jour) : null; return v ? `Pendant les ${v.nom.replace(/^Vacances/, 'vacances')}, ${r.x.fiche.prenom} arrive chez toi à ${direHeure(p.heure)}.` : p.motif === 'echange' ? (datesDe(g.rythme).some((x) => x.j === p.jour || plus(x.j, 1) === p.jour) ? 'Une date choisie à part, en dehors du rythme.' : 'Une date que vous avez modifiée ensemble.') : '' }
export const Resume = ({ r, rythme, g }: { r: Regard; rythme: Planning; g: Garde }) => {
  const p = passages(g, r.auj, plus(r.auj, 60)).find((x) => x.vers === r.x.cote && x.jour > r.auj), q = p && pourquoi(r, g, p)
  return (
    <Carte className="px-4 py-1">
      <Fait t="Le rythme" v={direRythme(rythme)}><p className="mt-0.5 text-[15px] leading-snug text-brume">{expliquer(rythme, vu(r), r.x.fiche.prenom)}</p><Points r={r} cycle={rythme.cycle} /></Fait>
      <Fait t="D’habitude" v={direHabitude(rythme, vu(r))} />
      {datesDe(rythme).some((x) => x.j >= r.auj) && <Fait t="Les dates choisies" v={direDates(datesDe(rythme).filter((x) => x.j >= r.auj), vu(r), 6)} />}
      {fuseauDeux({ rythme }) && heuresDifferentes(fuseauDeux({ rythme }), fuseauDici()) && <Fait t="L’heure du relais" v={`Celle de ${villeDite(fuseauDeux({ rythme })!)}`} />}
      <Fait t={`Vacances scolaires${rythme.ecole ? ` · ${direEcole(rythme.ecole)}` : rythme.zone ? ` · Zone ${rythme.zone}` : ''}`} v={rythme.vacances === 'moitie' ? 'La moitié des vacances chacun' : 'Comme d’habitude'}>{rythme.vacances === 'moitie' && <p className="mt-0.5 text-[15px] leading-snug text-brume">Cette année, la première moitié {chez(r, cetteAnnee(rythme, r.auj).premiere)}. L’année prochaine, {chez(r, autreCote(cetteAnnee(rythme, r.auj).premiere))}.</p>}</Fait>
      {p && <Fait t="Prochaine arrivée chez toi" v={Maj(direQuand(p, r.auj))}>{q && <p className="mt-0.5 text-[15px] leading-snug text-brume">{q}</p>}</Fait>}
    </Carte>
  )
}
/** Ce qui n'a de sens que pour une réponse : il s'ouvre et se referme en douceur, au lieu d'apparaître d'un coup. */
const Pli = ({ ouvert, children }: { ouvert: boolean; children: ReactNode }) => <div className="deux-depli" data-ouvert={ouvert || undefined}><div {...(ouvert ? {} : { inert: '' })}>{children}</div></div>
const MODELES: { k: Modele; t: string; dit?: string }[] = [{ k: 'semaine', t: 'Une semaine sur deux' }, { k: 'weekend', t: 'Un week-end sur deux' }, { k: '2255', t: 'Jours fixes et week-ends alternés', dit: 'Jours fixes et week-ends alternés (2-2-5-5)' }, { k: '223', t: 'Deux nuits, deux nuits, puis trois', dit: 'Deux nuits, deux nuits, puis trois (2-2-3)' }, { k: 'perso', t: 'Planning personnalisé' }]
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
const Q = ({ titre, children }: { titre: string; children: ReactNode }) => <div className="deux-ligne px-4 py-3.5"><h3 className="mb-2.5 text-[16px] font-bold leading-tight">{titre}</h3>{children}</div>
const Sous = ({ children }: { children: ReactNode }) => <h4 className="mb-2 mt-4 text-[15px] font-semibold text-brume">{children}</h4>

/** Le bouton « retour » de la page revient d'abord à l'étape d'avant (true : c'est fait, la page reste ouverte). */
export type RetourRegler = MutableRefObject<(() => boolean) | null>
const remonter = (el: HTMLElement | null) => { let q = el?.parentElement; while (q && !(q.scrollHeight > q.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(q).overflowY))) q = q.parentElement; (q ?? document.scrollingElement)?.scrollTo({ top: 0 }) }
const ETAPES = ['Les nuits', 'Le relais', 'Les vacances']
/** Où l'on en est : trois traits, et l'étape en toutes lettres. */
const Progres = ({ n, vert }: { n: number; vert?: boolean }) => <div className="mx-5 mb-3" role="group" aria-label={`Étape ${n + 1} sur 3 : ${ETAPES[n]}`}><div className="flex gap-1.5" aria-hidden="true">{ETAPES.map((t, i) => <i key={t} className="h-[5px] flex-1 rounded-full transition-colors duration-300" style={{ background: i <= n ? (vert ? 'var(--color-vert-fonce)' : 'var(--color-teinte)') : 'rgba(75,46,163,.14)' }} />)}</div><p className="mt-2 text-[14.5px] font-semibold text-brume" aria-hidden="true">Étape {n + 1} sur 3 · {ETAPES[n]}</p></div>

/** Sous le calendrier, le crayon à la main : la nuit qu'on vient de changer, son prochain relais, et de quoi la répéter ou revenir
 *  en arrière. La place est réservée d'avance : les dates ne bougent pas sous le doigt. */
function Crayon({ r, v, vac, g, j, annuler, repeter }: { r: Regard; v: Planning; vac: Vacance[]; g: Garde; j: string | null; annuler?: () => void; repeter: (n: Planning) => void }) {
  const dit = j ? direCeJour(g, j, vu(r), r.x.fiche) : null, suivant = j ? passages(g, plus(j, 1), plus(j, 60))[0] : null
  const encore = j && datesDe(v).some((x) => x.j === j) ? repeterNuit(v, vac, j) : null
  const Geste = 'presse flex min-h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-[14.5px] font-bold text-(--ici-encre) shadow-[0_1px_4px_rgba(60,40,120,.14)]'
  return (
    <div className="dm-note" data-vide={!dit || undefined} style={j ? { background: `var(--${ici(r, nuit(g, j))}-doux)` } : undefined} aria-live="polite">
      {dit ? <p><b>{dit.quand}</b>{dit.quoi}{suivant && <span className="block text-brume">Relais suivant : {direJour(suivant.jour)} à {direHeure(suivant.heure)}.</span>}</p>
        : <p><b>Touche une nuit pour changer de maison.</b>Le jour du changement de maison s’ajuste automatiquement.</p>}
      {(annuler || encore) && <div className="mt-2 flex flex-wrap gap-2">
        {encore && <button type="button" className={Geste} onClick={() => { select(); repeter(encore) }}><CalendarSync size={16} strokeWidth={2.4} />Toutes les deux semaines</button>}
        {annuler && <button type="button" aria-label="Annuler" className={Geste} onClick={() => { tap(); annuler() }}><Undo2 size={16} strokeWidth={2.5} />{encore ? <span className="max-[389px]:hidden">Annuler</span> : 'Annuler'}</button>}
      </div>}
    </div>
  )
}

/** Le calendrier scolaire de l'enfant tel que sa maison le connaît (jamais celui de la France pour une maison d'ailleurs). */
function ficheRegard(r: Pick<Regard, 'x'>, base?: Planning | null): FicheEcole {
  const c = r.x.calendrier, e = base?.ecole
  if (c?.pays) return { ...ficheVide(c.pays, c.region ?? null), ...(c.debut ? { debut: c.debut } : {}), ...(c.jours ? { jours: c.jours } : {}), periodes: c.periodes ?? [] }
  if (e) return { ...ficheVide(e.pays, e.region ?? null), ...(e.debut ? { debut: e.debut } : {}), ...(e.jours ? { jours: e.jours } : {}), periodes: (e.periodes ?? []).map((p) => ({ ...p, genre: ecart(p.debut, p.fin) >= 5 ? 'vacances' as const : 'ferme' as const, de: 'moi' as const })) }
  return base?.zone ? ficheVide('FR', base.zone) : ficheVide(paysMaison())
}
/** Un planning avec le calendrier de cet enfant-là, s'il y en a un. */
const sienne = (v: Planning, f: FicheEcole, auj: string): Planning => (f.periodes.length || f.region || f.pays !== 'FR' ? avecEcole(v, f, auj) : v)
/** Le calendrier de son école a changé depuis que le planning est validé (l'école l'a corrigé, il a changé d'école, l'année d'après est
 *  connue) : rien ne bouge, on le dit, et on le propose à l'autre parent (Elisa, 28 déc.). */
export function useEcartEcole(r: Pick<Regard, 'x' | 'auj'>): EcartGarde | null {
  const { x, auj } = r, c = x.calendrier, [lues, setLues] = useState<FicheEcole | null>(null)
  // une ancienne zone : ses dates se lisent
  useEffect(() => {
    if (!x.rythme || !x.decide || !c?.pays || c.periodes?.length || (regionUtile(c.pays) && !c.region)) return
    let la = true
    void officielles(c.pays, c.region ?? null, langue()).then((l) => la && l.length && setLues(fusionner(ficheVide(c.pays!, c.region ?? null), l, new Date().toISOString())), () => undefined)
    return () => { la = false }
  }, [x.id, x.decide, !!x.rythme, c?.pays, c?.region, c?.periodes?.length]) // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => (!x.rythme || !x.decide || !x.relie || !c?.pays || enAttente(x, 'rythme') ? null : changeLaGarde(x, c.periodes?.length ? ficheRegard({ x }) : lues, auj)), [x, c, lues, auj])
}
export const EcoleAChange = ({ r, e, vert, onVoir }: { r: Regard; e: EcartGarde; vert?: boolean; onVoir: () => void }) => (
  <Carte className="mb-3 p-4"><h2 className="flex items-start gap-2.5 text-[17px] font-bold leading-tight"><Img n="picto-vacances" size={30} className="-mt-0.5 flex-none" />Le calendrier scolaire {elideDe(r.x.fiche.prenom)} a changé</h2>
    <p className="mb-2.5 mt-1.5 text-[15px] leading-snug text-brume">Votre planning reste celui que vous avez accepté. Pour suivre les nouvelles dates, il faut l’accord {elideDe(r.x.autre)}.</p>
    <CeQueCaChange e={e} />
    <div className="mt-3"><Bouton vert={vert} onClick={onVoir}>Relire et proposer</Bouton></div></Carte>
)
/** « Le rythme », « Vacances de printemps » : d'un planning à l'autre, ce qui changerait. */
const Changerait = ({ l }: { l: ReturnType<typeof differences> }) => l.length ? (
  <section aria-label="Ce qui changerait"><Titre3>Ce qui changerait</Titre3><Carte className="px-4 py-1">{l.map((x) => <div key={x.quoi + x.t} className="deux-ligne py-2.5"><span className="block text-[14.5px] text-brume">{x.t}</span><span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[15.5px] leading-snug"><span className="text-brume line-through decoration-[#b9b0cc]">{x.avant}</span><MoveRight size={16} strokeWidth={2.4} className="text-brume" aria-hidden="true" /><b>{x.apres}</b></span></div>)}</Carte></section>
) : null
/** Une fratrie séparée par des vacances différentes, deux relais à la même heure : à savoir avant de valider. */
export function Attention({ r, g }: { r: Regard; g: Garde | null }) {
  const l = useMemo(() => {
    const eux = [...new Map([r.x, ...r.fratrie, ...(r.tous ?? [])].map((x) => [x.id, x])).values()].flatMap((x) => { const y = x.id === r.x.id ? g : gardeDe(x); return y ? [{ id: x.id, nom: x.fiche.prenom, lien: x.lien, cote: x.cote, g: y }] : [] })
    if (eux.length < 2) return []
    const et = (n: string[]) => nomsDe(n.map((prenom) => ({ prenom })))
    return [
      ...separations(eux, r.auj).slice(0, 2).map((s) => ({ k: s.du, t: `${ecart(s.du, s.au) > 1 ? `Du ${direDate(s.du)} au ${direDate(plus(s.au, -1))}` : `Le ${direDate(s.du)}`}, ${et(s.ici)} chez toi et ${et(s.la)} chez ${r.x.autre} : leurs vacances ne tombent pas en même temps.` })),
      ...croisements(eux, r.auj).slice(0, 2).map((c) => ({ k: `${c.jour}${c.un.nom}`, t: `Le ${direDate(c.jour)}, deux relais presque à la même heure : ${c.un.nom} à ${direHeure(c.un.heure)} et ${c.deux.nom} à ${direHeure(c.deux.heure)}.` })),
    ]
  }, [r, g])
  return l.length ? <section aria-label="À savoir" className="mx-4 mt-3 rounded-[20px] bg-[#fff3db] px-4 py-3 text-[15px] leading-snug text-[#5b4210]"><b className="block text-[15.5px]">À savoir</b>{l.map((x) => <p key={x.k} className="mt-1">{x.t}</p>)}</section> : null
}

/** Une question à la fois (regard UI UX, 26 déc. : neuf questions sur une seule page très longue) : les nuits, le relais, les
 *  vacances ; puis tout se relit avec le calendrier, et chaque ligne se modifie d'un toucher. Un planning déjà là s'ouvre
 *  directement sur cette dernière page. */
export function Regler({ r, depuis, vert, retour, onFini }: { r: Regard; /** le même planning, avec le calendrier que l'école vient de changer : à relire et à proposer */ depuis?: Planning; vert?: boolean; retour?: RetourRegler; onFini: () => void }) {
  const p = r.x.fiche.prenom, a = r.x.autre, moi = r.x.cote, lui = lautre(r)
  // ce qui attend déjà (la mienne, ou celle de l'autre à laquelle on répond « autre chose »), sinon le rythme en cours
  const base = depuis ?? enAttente(r.x, 'rythme')?.contenu ?? r.x.rythme
  // son école : le calendrier de l'enfant, pas celui d'un parent ni d'un frère
  const [fiche, setFiche] = useState<FicheEcole>(() => ficheRegard(r, base)), [ecoleTouchee, setEcoleTouchee] = useState(false)
  // un frère, une sœur : reprendre son rythme habituel (pas ses dates modifiées), ou en faire un autre
  const comme = base ? undefined : r.fratrie.find((y) => y.rythme)
  const [copie, setCopie] = useState(!!comme)
  const [v, setV] = useState<Planning>(() => base ? datesAVenir(cetteAnnee(base, r.auj), r.auj) : comme?.rythme ? avecDates(sienne(cetteAnnee(comme.rythme, r.auj), fiche, r.auj), []) : sienne({ ...rythmeDeDepart(r.auj, { premiere: moi, cycle: cycleDe('semaine') }) }, fiche, r.auj))
  const [touche, setTouche] = useState(!!depuis)
  const [etape, setEtape] = useState(base ? 3 : 0)
  /** la relecture a déjà été vue : une étape rouverte y revient tout droit */
  const [revoir, setRevoir] = useState(!!base)
  const tete = useRef<HTMLDivElement>(null)
  const aller = (n: number) => { setErreur(''); if (n === 3) setRevoir(true); setEtape(n); window.setTimeout(() => remonter(tete.current), 0) }
  useEffect(() => {
    if (!retour) return
    retour.current = () => {
      if (etape === 0 && !revoir) return false
      if (etape === 3 && base) return false
      aller(etape < 3 && revoir ? 3 : etape === 3 && copie ? 0 : etape - 1)
      return true
    }
    return () => { retour.current = null }
  })
  const [avec, setAvec] = useState<string[]>([])
  // proposer le même à ceux qui n'en ont pas, ou qui suivent déjà le même
  const aussi = r.fratrie.filter((y) => (!y.rythme && !enAttente(y, 'rythme')) || (!!r.x.rythme && !!y.rythme && y.rythme.cycle === r.x.rythme.cycle && ecart(r.x.rythme.ref, y.rythme.ref) % 14 === 0))
  const [phrase, setPhrase] = useState('')
  const [autreNuit, setAutreNuit] = useState<string | null>(null)
  const [heureADire, setHeureADire] = useState(false)
  const [gestes, setGestes] = useState<(Planning)[]>([])
  const vac = useVacances(v.zone, r.x.vacances)
  const [erreur, setErreur] = useState('')
  const [motif, setMotif] = useState('')
  const champ = useRef<HTMLTextAreaElement>(null)
  // (un planning déjà en place garde ses changements acceptés : on les voit ici aussi)
  const acceptes = r.x.rythme ? r.x.echanges : null
  const g = useMemo<Garde>(() => gardeAvec(v, vac, acceptes ?? []), [v, vac, acceptes])
  // les vacances ont bougé : le calendrier s'ouvre sur le premier mois qui change
  const premiere = useMemo(() => { const avant = depuis && gardeDe(r.x); return avant ? Array.from({ length: 330 }, (_, i) => plus(r.auj, i)).find((j) => nuit(avant, j) !== nuit(g, j)) : undefined }, [depuis]) // eslint-disable-line react-hooks/exhaustive-deps
  // un nouveau planning, et les dates publiques de son école pas encore lues : elles arrivent toutes seules, le parent les relit
  useEffect(() => {
    if (base || fiche.periodes.length || !calendrierPublic(fiche.pays) || (regionUtile(fiche.pays) && !fiche.region)) return
    let la = true
    void officielles(fiche.pays, fiche.region, langue()).then((l) => { if (!la || !l.length) return; const n = fusionner(fiche, l, new Date().toISOString()); setFiche(n); setV((x) => sienne(x, n, r.auj)) }, () => undefined)
    return () => { la = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // le crayon (Elisa, 27 déc.) : on touche une nuit du calendrier, elle change de maison ; le relais suit
  const [crayon, setCrayon] = useState(false), [touchee, setTouchee] = useState<string | null>(null), [pas, setPas] = useState<Planning[]>([])
  const crayonner = (j: string) => { setPas((l) => [...l, v]); setTouchee(j); changer(changerNuit(v, vac, j)) }
  // « ce soir, il dort chez… » ; pendant des vacances partagées, ce soir ne dit rien du rythme : on demande pour la rentrée ;
  // et si ce soir est une exception, on part d'une autre nuit
  const conge = vacancesDuJour(g, r.auj), depart = autreNuit ?? (conge ? conge.v.fin : r.auj)
  // un week-end sur deux : un mardi soir, il dort toujours au même endroit, et répondre l'autre ne changeait rien (28 déc.). On
  // demande pour un vendredi : là, les deux réponses sont possibles
  const repereDe = (modele: Planning['modele']) => (modele === 'weekend' ? vendrediDe(depart) : depart), repere = repereDe(v.modele)
  const sansVacances = useMemo<Garde>(() => ({ rythme: { ...v, vacances: 'rythme' }, vacances: [], echanges: [] }), [v])
  const soir = nuit(sansVacances, repere)
  const changer = (n: Planning) => { setTouche(true); setV(n) }
  const poser = (n: Planning, chezQui?: Cote, quand = repereDe(n.modele)) => { setGestes([]); changer({ ...n, ...calerCeSoir({ ...n, ref: lundiDe(r.auj) }, quand, chezQui ?? nuit(sansVacances, quand)), zone: n.zone }) }
  const changerEcole = (f: FicheEcole) => { setFiche(f); setEcoleTouchee(true); changer(sienne(v, f, r.auj)) }
  const jp = jourDuPassage(v) ?? 4
  const principal: Cote = [...v.cycle].filter((c) => c === 'a').length >= 7 ? 'a' : 'b', plusSoir = v.modele === 'weekend' ? soirEnPlus(v.cycle) : null
  const lire = (t: string) => {
    setPhrase(t)
    const l = lirePhrase(t, a)
    setHeureADire(!!l.heureSupposee || !!l.heureInvalide)
    if (!l.modele && l.jour == null && !l.heure && !l.lieu && !l.vacances) return
    // la phrase dit « moi » : c'est mon côté, pas toujours le « a »
    const c = (x?: Cote) => (x ? (moi === 'a' ? x : autreCote(x)) : undefined)
    poser({ ...appliquerPhrase(v, { ...l, principal: c(l.principal) }), zone: v.zone }, c(l.ceSoir), l.ceSoir ? depart : undefined)
  }
  const compris = useMemo(() => { const l = lirePhrase(phrase, a); return !!l.modele }, [phrase, a])
  const exemple = `${p} passe une semaine chez chacun de nous. On se relaie le vendredi à 18 h, à la sortie de l’école.`
  const semaines = useRef<HTMLDivElement>(null)
  const dictee = useDictee(lire, () => champ.current, true)
  // son école : pour partager les vacances, et pour savoir quand elle est fermée si c'est là qu'on se retrouve (25 déc.). Un pays dont on n'a
  // pas les dates ne bloque rien : jamais celles d'un autre à la place, le rythme habituel continue tant qu'on ne les a pas écrites
  const ecoleUtile = v.vacances === 'moitie' || v.lieu === 'ecole', auCalendrier = ecoleUtile && !v.zone && !v.ecole?.periodes?.length && regionUtile(fiche.pays) && !fiche.region
  const sansDates = v.vacances === 'moitie' && !v.zone && !v.ecole?.periodes?.some((p) => p.fin > r.auj && ecart(p.debut, p.fin) >= 10)
  // les deux maisons n'ont pas la même heure : celle du relais se choisit
  const { a: fa, b: fb } = r.x.fuseaux ?? {}, fuseau = v.fuseau ?? fuseauDeux(r.x) ?? (r.invite ? undefined : fuseauMaison() ?? undefined)
  // l'aperçu : cette semaine, puis la suivante (le cycle peut avoir commencé bien avant)
  const lundi = lundiDe(r.auj), decale = (((ecart(v.ref, lundi) % 14) + 14) % 14)
  const premier = passages(g, r.auj, plus(r.auj, 75)).find((x) => x.jour > r.auj), pj = premier && direCeJour(g, premier.jour, vu(r), r.x.fiche)
  const prochaines = vac.find((x) => x.fin > r.auj && moities({ ...g, rythme: { ...v, vacances: 'moitie' } }, x)), mv = prochaines && moities({ ...g, rythme: { ...v, vacances: 'moitie' } }, prochaines)
  const lieux = [{ k: moi as string, t: 'Chez toi' }, { k: lui as string, t: `Chez ${a}` }, { k: 'autre', t: 'Autre lieu' }]
  const eux = [r.x.fiche, ...aussi.filter((y) => avec.includes(y.id)).map((y) => y.fiche)]
  /** en bas d'une étape : avancer, ou revenir à la relecture */
  const suite = (vers: number, texte = 'Continuer') => (
    <div className="mx-4 mt-5 flex flex-col gap-1.5">
      <Bouton vert={vert} onClick={() => aller(revoir ? 3 : vers)}>{revoir ? 'C’est bon' : texte}</Bouton>
      {!revoir && etape > 0 && <button type="button" onClick={() => (tap(), aller(etape - 1))} className="presse min-h-11 text-[15.5px] font-bold text-(--ici-encre)">Étape précédente</button>}
    </div>
  )
  const ligne = (n: number, icone: ReactNode, t: string, dit: string) => <Entree vert={vert} icone={icone} titre={t} dit={dit} onClick={() => aller(n)} />
  if (etape === 0) return (
    <div key={etape} className="pb-4 dm-vue" style={{ ['--sens' as string]: -1 }} ref={tete}>
      <div className="ciel-suite pb-3.5 pt-0.5">
        {!(comme && copie) && !revoir && <Progres n={0} vert={vert} />}
        <h2 className="px-5 font-rond text-[22px] font-extrabold leading-tight">{comme ? `Quel planning de garde pour ${p} ?` : `Comment souhaites-tu organiser la garde ${elideDe(p)} ?`}</h2>
      </div>
      {comme && (
        <>
          <Carte className="px-3 py-1.5"><div role="radiogroup" aria-label={`Quel planning de garde pour ${p}`}>
            {([[true, `Reprendre le rythme habituel ${elideDe(comme.fiche.prenom)}`, direPlanning(comme.rythme!)], [false, 'Créer un planning de garde différent', `Rien ne change pour ${comme.fiche.prenom}`]] as const).map(([k, t, dit]) => <button key={t} type="button" role="radio" aria-checked={copie === k} onClick={() => { tap(); setCopie(k); if (k) changer(avecDates(cetteAnnee(comme.rythme!, r.auj), [])) }} className="deux-ligne presse flex w-full items-center gap-3 px-1.5 py-3 text-left"><span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">{t}</b><span className="mt-0.5 block text-[14.5px] leading-snug text-brume">{k ? Maj(dit) : dit}</span></span><span className={`grid h-7 w-7 flex-none place-items-center rounded-full ${copie === k ? 'text-white' : 'shadow-[inset_0_0_0_2px_#c3bad8]'}`} style={copie === k ? { background: 'var(--ici-vif)' } : undefined}>{copie === k && <Check size={16} strokeWidth={3.4} />}</span></button>)}</div></Carte>
          {copie && <p className="mx-7 mb-1 mt-2.5 text-center text-[14.5px] leading-snug text-brume">Les dates déjà modifiées pour {comme.fiche.prenom} ne sont pas reprises.</p>}
        </>
      )}
      {!copie && <>
      <Carte className={`flex items-end gap-2 p-3 ${comme ? 'mt-3' : ''}`}>
        <label className="min-w-0 flex-1"><span className="sr-only">Décris l’organisation souhaitée avec tes propres mots…</span>
          <textarea ref={champ} value={phrase} onChange={(e) => lire(e.target.value)} rows={3} maxLength={300} placeholder="Décris l’organisation souhaitée avec tes propres mots…" className="block w-full resize-none bg-transparent px-1.5 py-1 text-[16.5px] leading-snug outline-hidden placeholder:text-brume" /></label>
        <button type="button" onClick={() => (tap(), dictee.demarrer())} aria-label={dictee.etat === 'ecoute' ? 'Arrêter la dictée' : 'Dicter'} className={`presse grid h-12 w-12 flex-none place-items-center rounded-full text-white ${dictee.etat === 'ecoute' ? 'bg-[#e5484d]' : 'bg-teinte'}`}>{dictee.etat === 'ecoute' ? <Square size={17} fill="#fff" /> : <Mic size={21} strokeWidth={2.4} />}</button>
      </Carte>
      {!phrase && <button type="button" onClick={() => (tap(), lire(exemple))} className="presse mx-4 mt-1 block w-[calc(100%-32px)] px-2 py-2 text-left text-[15px] leading-snug text-brume">Par exemple : <span className="font-semibold text-(--ici-encre)">«&nbsp;{exemple}&nbsp;»</span></button>}
      {dictee.etat === 'clavier' && <p className="mx-6 mt-2 text-[14.5px] leading-snug text-brume">Touche le micro de ton clavier pour dicter.</p>}
      {phrase.length > 14 && <p aria-live="polite" className={`mx-6 mt-2 text-[15px] leading-snug ${compris ? 'text-vert-fonce' : 'text-brume'}`}>{compris ? <><b className="flex items-center gap-1.5"><CircleCheck size={17} strokeWidth={2.6} className="flex-none" />Voici ce que j’ai compris</b>Vérifie les jours, l’heure et le lieu avant l’envoi.</> : <b>Choisis votre rythme juste en dessous.</b>}</p>}
      <Carte className="mt-3">
        <Q titre="Quel rythme de garde souhaites-tu proposer ?"><Choix vert={vert} label="Quel rythme de garde souhaites-tu proposer" v={v.modele} options={MODELES} onChange={(k) => k === 'perso' ? (setGestes([]), changer({ ...v, modele: k }), window.setTimeout(() => semaines.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)) : poser({ ...v, modele: k, cycle: cycleDe(k, { jour: jp, principal: moi }) })} />
          <p className="mt-3 text-[15px] leading-snug text-brume" aria-live="polite">{expliquer(v, vu(r), p)}</p></Q>
        {v.modele === 'weekend' && <Q titre={`Où dort ${p} les soirs d’école ?`}><Choix vert={vert} label="Les soirs d’école" v={principal} options={[{ k: moi, t: 'Chez toi' }, { k: lui, t: `Chez ${a}` }]} onChange={(k) => poser({ ...v, cycle: cycleDe('weekend', { principal: k, nuit: plusSoir?.nuit, chaque: plusSoir?.chaque }) })} />
          <Sous>Un soir en plus {chez(r, autreCote(principal))}&nbsp;?</Sous>
          <Choix vert={vert} label="Un soir en plus" v={plusSoir ? String(plusSoir.nuit) : 'non'} options={[{ k: 'non', t: 'Non' }, ...[0, 1, 2, 3].map((i) => ({ k: String(i), t: `Le ${JOURS[i]}` }))]} onChange={(k) => poser({ ...v, cycle: cycleDe('weekend', { principal, nuit: k === 'non' ? null : +k, chaque: plusSoir?.chaque ?? true }) })} />
          {plusSoir && <div className="mt-2"><Choix vert={vert} label="À quelle fréquence" v={plusSoir.chaque ? 'oui' : 'non'} options={[{ k: 'oui', t: 'Chaque semaine' }, { k: 'non', t: 'Une semaine sur deux' }]} onChange={(k) => poser({ ...v, cycle: cycleDe('weekend', { principal, nuit: plusSoir.nuit, chaque: k === 'oui' }) })} /></div>}</Q>}
        {v.modele === 'semaine' && <Q titre="Quel jour de la semaine change-t-on de maison ?"><div role="radiogroup" aria-label="Quel jour de la semaine se fera le relais" className="grid grid-cols-7 gap-1.5">{JOURS.map((j, i) => <button key={j} type="button" role="radio" aria-checked={jp === i} aria-label={j} onClick={() => (tap(), poser({ ...v, cycle: cycleDe('semaine', { jour: i }) }))} className="presse grid h-11 place-items-center rounded-[14px] text-[14px] font-bold" style={jp === i ? { background: 'var(--ici-doux)', boxShadow: 'inset 0 0 0 2px var(--ici-vif)' } : { boxShadow: 'inset 0 0 0 1.5px #e2daf1' }}>{j.slice(0, 3)}</button>)}</div></Q>}
        <Q titre={autreNuit || (repere !== depart && !conge) ? `Chez qui ${p} ${inverse(r.x.fiche, 'dort')} le ${direJour(repere)} ?` : conge ? `Chez qui ${p} ${inverse(r.x.fiche, 'dort')} à la rentrée, le ${direJour(repere)} ?` : `Chez qui ${p} ${inverse(r.x.fiche, 'dort')} ce soir ?`}><Choix vert={vert} label="Où dort-on" v={soir} options={[{ k: moi, t: 'Chez moi' }, { k: lui, t: `Chez ${a}` }]} onChange={(k) => poser(v, k)} />
          <div className="mt-1.5 flex min-h-11 flex-wrap items-center gap-x-3 text-[15px] font-bold text-(--ici-encre)">
            <label className="presse relative flex min-h-11 items-center">{autreNuit ? 'Changer de date' : 'Partir d’une autre nuit'}<input type="date" aria-label="La nuit de départ" value={autreNuit ?? ''} min={r.auj} max={plus(r.auj, 60)} onChange={(e) => { const j = e.target.value; if (j >= r.auj && j <= plus(r.auj, 60)) { select(); setAutreNuit(j) } }} onClick={(e) => { try { e.currentTarget.showPicker?.() } catch { /* déjà ouvert */ } }} className="absolute inset-0 h-full w-full opacity-0" /></label>
            {autreNuit && <button type="button" onClick={() => (tap(), setAutreNuit(null))} className="presse min-h-11 text-brume">Revenir à ce soir</button>}
          </div></Q>
        <div ref={semaines} className="deux-ligne"><Q titre={v.modele === 'perso' ? 'Crée ton rythme sur deux semaines' : 'Aperçu de votre planning de garde'}>
          <p className="-mt-1.5 mb-1 text-[14.5px] leading-snug text-brume">Touche une nuit pour changer de maison. Ces deux semaines se répètent{v.vacances === 'moitie' ? ', sauf pendant les vacances' : ''}.</p>
          {[0, 1].map((n) => (
            <div key={n}>
              <p className="mb-1 mt-3 text-[13.5px] font-semibold text-brume">Semaine du {direDate(plus(lundi, n * 7))}</p>
              <div className="deux-quinze">{JOURS.map((j, i) => { const k = (decale + n * 7 + i) % 14, c = v.cycle[k] as Cote; return (
                <button key={j} type="button" data-c={ici(r, c)} aria-label={`${direJour(plus(lundi, n * 7 + i))} : ${chez(r, c)}`} onClick={() => { const l = [...v.cycle]; l[k] = autreCote(c); const cycle = l.join(''); if (!/a/.test(cycle) || !/b/.test(cycle)) return; select(); setGestes([...gestes, v]); changer({ ...v, modele: 'perso', cycle }) }}><small>{j.slice(0, 3)}</small>{c === moi ? 'Toi' : a.length <= 5 ? <span className={a.length > 4 ? 'text-[11px] tracking-[-0.03em]' : undefined}>{a}</span> : a.slice(0, 1).toUpperCase()}</button>) })}</div>
            </div>
          ))}
          <div className="deux-depli" data-ouvert={!!gestes.length || undefined}><div {...(gestes.length ? {} : { inert: '' })}><button type="button" disabled={!gestes.length} onClick={() => { tap(); setV(gestes[gestes.length - 1]); setGestes(gestes.slice(0, -1)) }} className="presse mt-1.5 flex min-h-11 items-center gap-1.5 text-[15px] font-bold text-(--ici-encre)"><Undo2 size={17} strokeWidth={2.5} />Annuler la dernière modification</button></div></div>
        </Q></div>
      </Carte>
      </>}
      {suite(copie ? 3 : compris && !heureADire ? (auCalendrier ? 2 : 3) : 1, copie || (compris && !auCalendrier && !heureADire) ? 'Voir le planning' : 'Continuer')}
    </div>
  )
  if (etape === 1) return (
    <div key={etape} className="pb-4 dm-vue" style={{ ['--sens' as string]: 1 }} ref={tete}>
      <div className="ciel-suite pb-3.5 pt-0.5">{!revoir && <Progres n={1} vert={vert} />}<h2 className="px-5 font-rond text-[22px] font-extrabold leading-tight [text-wrap:balance]">Quand {p} change de maison</h2></div>
      <Carte>
        <Q titre="D’habitude, à quelle heure et où ?">
          <div className="flex flex-wrap items-center gap-2"><label className="flex min-h-11 items-center gap-2 rounded-full bg-[#f3eefb] pl-4 pr-3 text-[15.5px] font-bold" style={heureADire ? { boxShadow: 'inset 0 0 0 2px #e2a93b' } : undefined}>À<input type="time" value={v.heure} onChange={(e) => e.target.value && (setHeureADire(false), changer({ ...v, heure: e.target.value }))} className="bg-transparent font-bold outline-hidden" /></label></div>
          {heuresDifferentes(fa, fb) && <><Sous>À l’heure de quel pays&nbsp;?</Sous><Choix vert={vert} label="À l’heure de quel pays" v={fuseau ?? null} options={[fa!, fb!].map((z) => ({ k: z, t: villeDite(z) }))} onChange={(k) => changer({ ...v, fuseau: k })} /></>}
          {heureADire && <p className="mt-2 text-[14.5px] font-semibold leading-snug text-[#7a4b00]">Vérifie l’heure du changement. Pour l’instant, {direHeure(v.heure).replace(/ /g, '\u00a0')} est affiché.</p>}
          <Sous>{v.lieu === 'ecole' ? 'Les jours d’école' : 'Tous les jours'}</Sous>
          <Choix vert={vert} label="Lieu du changement de maison" v={v.lieu === 'ecole' ? 'ecole' : v.ou ?? null} options={[{ k: 'ecole', t: 'À l’école' }, ...lieux]} onChange={(k) => changer(k === 'ecole' ? { ...v, lieu: 'ecole' } : { ...v, lieu: 'maison', ou: k as Rythme['ou'] })} />
          {v.lieu === 'ecole' && <><Sous>Le week-end et pendant les vacances</Sous><Choix vert={vert} label="Où, les jours sans école" v={v.ou ?? null} options={lieux} onChange={(k) => changer({ ...v, ou: k as Rythme['ou'] })} />{v.modele === 'semaine' && jp >= 5 && !v.ou && <p className="mt-2 text-[14.5px] font-semibold leading-snug text-[#7a4b00]">Pas d’école le {JOURS[jp]} : où vous {colle('retrouvez-vous')}&nbsp;?</p>}</>}
          {v.ou === 'autre' && <label className="mt-2.5 flex h-[50px] items-center gap-2 rounded-[18px] bg-white px-3.5 shadow-[inset_0_0_0_1.5px_#e2daf1]"><MapPin size={18} strokeWidth={2.3} className="flex-none text-brume" /><input value={v.adresse ?? ''} onChange={(e) => changer({ ...v, adresse: e.target.value })} maxLength={60} placeholder="chez Mamie, devant la gare…" aria-label="Où vous vous retrouvez" autoComplete="off" enterKeyHint="done" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="min-w-0 flex-1 bg-transparent text-[16.5px] font-semibold outline-hidden placeholder:font-medium placeholder:text-brume" /></label>}
        </Q>
      </Carte>
      {suite(2)}
    </div>
  )
  if (etape === 2) return (
    <div key={etape} className="pb-4 dm-vue" style={{ ['--sens' as string]: 1 }} ref={tete}>
      <div className="ciel-suite pb-3.5 pt-0.5">{!revoir && <Progres n={2} vert={vert} />}<h2 className="px-5 font-rond text-[22px] font-extrabold leading-tight [text-wrap:balance]">Et pendant les vacances&nbsp;?</h2></div>
      <Carte>
        <Q titre="Les vacances scolaires">
          <Choix vert={vert} label="Les vacances" v={v.vacances} options={[{ k: 'moitie', t: 'La moitié des vacances chacun' }, { k: 'rythme', t: 'Comme d’habitude' }]} onChange={(k) => changer({ ...v, vacances: k })} />
          <Pli ouvert={v.vacances === 'moitie'}>
            <Sous>Qui commence les vacances cette année&nbsp;?</Sous><Choix vert={vert} label="Qui commence les vacances" v={v.premiere} options={[{ k: moi, t: 'Chez toi' }, { k: lui, t: `Chez ${a}` }]} onChange={(k) => changer({ ...v, premiere: k })} />
            <p className="mt-2.5 text-[14.5px] leading-snug text-brume" aria-live="polite">{mv && prochaines ? <><b className="text-encre">{prochaines.nom} :</b> {direMoities(r, mv)} </> : ''}L’année prochaine, vous inversez.</p></Pli>
        </Q>
      </Carte>
      <Pli ouvert={ecoleUtile}>
        <div className="mx-4 pb-1">
          <h3 className="mb-2 mt-5 px-1 font-rond text-[19px] font-extrabold leading-tight">L’école {elideDe(p)}</h3>
          {v.vacances === 'rythme' && <p className="mb-2 px-1 text-[14.5px] leading-snug text-brume">Pour que Nidoo sache quand l’école est fermée.</p>}
          <ReglerEcole f={fiche} onChange={changerEcole} prenom={p} aujourdhui={r.auj} replie />
          {sansDates && !auCalendrier && <p className="mt-2.5 px-1 text-[14.5px] font-semibold leading-snug text-[#7a4b00]">Sans dates de vacances, le rythme habituel continue. Tu pourras les proposer plus tard.</p>}
        </div>
      </Pli>
      {erreur && <p role="alert" className="mx-6 mt-2 text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
      <div className="mx-4 mt-5 flex flex-col gap-1.5">
        <Bouton vert={vert} onClick={() => (auCalendrier ? setErreur(fiche.pays === 'FR' ? 'Choisis d’abord la zone scolaire.' : 'Choisis d’abord la région de son école.') : aller(3))}>{revoir ? 'C’est bon' : 'Voir le planning'}</Bouton>
        {!revoir && <button type="button" onClick={() => (tap(), aller(1))} className="presse min-h-11 text-[15.5px] font-bold text-(--ici-encre)">Étape précédente</button>}
      </div>
    </div>
  )
  return (
    <div key={etape} className="pb-4 dm-vue" style={{ ['--sens' as string]: 1 }} ref={tete}>
      <h2 className="ciel-suite px-5 pb-3.5 font-rond text-[22px] font-extrabold leading-tight [text-wrap:balance]">{base && !touche ? <>Que souhaites-tu modifier&nbsp;?</> : 'Relis avant d’envoyer'}</h2>
      {/* chaque réponse, en une ligne : la toucher la rouvre */}
      <Carte className="py-1">
        {ligne(0, <Moon size={18} strokeWidth={2.4} />, 'Les nuits', datesDe(v).length ? `${direRythme(v)}, et ${datesDe(v).length === 1 ? 'une date choisie' : `${datesDe(v).length} dates choisies`}` : direRythme(v))}
        {ligne(copie && comme ? 0 : 1, <ArrowLeftRight size={18} strokeWidth={2.4} />, 'Heure et lieu du changement', `${direHabitude(v, vu(r))}${heuresDifferentes(fa, fb) && fuseau ? `, à l’heure de ${villeDite(fuseau)}` : ''}`)}
        {ligne(copie && comme ? 0 : 2, <Img n="picto-vacances" size={26} />, 'Les vacances', `${v.vacances === 'moitie' ? 'Moitié des vacances chacun' : 'Comme d’habitude'}${v.ecole && (v.ecole.region || v.ecole.periodes?.length) ? ` · ${direEcole(v.ecole)}` : v.zone ? ` · ${direEcole({ pays: 'FR', region: v.zone })}` : ''}`)}
      </Carte>
      {/* ce qui changerait par rapport au planning accepté : on le relit avant de l'envoyer */}
      {r.x.rythme && touche && <Changerait l={differences(r.x.rythme, v, vu(r), r.auj)} />}
      <Attention r={r} g={g} />
      <div className="mx-5 mb-1.5 mt-5 flex min-h-11 items-center justify-between gap-3"><h2 className="font-rond text-[20px] font-extrabold leading-tight">{r.x.rythme ? 'Votre calendrier' : 'Ton calendrier'}</h2>
        {r.x.dates && <button type="button" aria-pressed={crayon} onClick={() => { tap(); setCrayon(!crayon); setTouchee(null); setPas([]) }} className="dm-crayon presse" data-actif={crayon || undefined}>{crayon ? <Check key="c" size={17} strokeWidth={3} /> : <Pencil key="p" size={16} strokeWidth={2.5} />}{crayon ? 'Terminé' : 'Modifier'}</button>}</div>
      <Mois r={{ ...r, x: { ...r.x, vacances: vac } }} g={g} depart={premiere} {...(crayon ? { onJour: crayonner, peut: (j: string) => crayonnable(g, j, r.auj) && (datesDe(v).length < MAX_DATES || datesDe(v).some((x) => x.j === j)), detail: <Crayon r={r} v={v} vac={vac} g={g} j={touchee} annuler={pas.length ? () => { setV(pas[pas.length - 1]); setPas(pas.slice(0, -1)); setTouchee(null) } : undefined} repeter={(n) => { setPas([...pas, v]); changer(n) }} /> } : {})} />
      {!r.x.rythme && <PourQui lui={r.x.fiche} liste={aussi} avec={avec} onChange={setAvec} titre="Ce planning de garde, pour qui ?" />}
      {!!r.x.rythme && <PourQui lui={r.x.fiche} liste={aussi} avec={avec} onChange={setAvec} titre="Changer le planning de garde de qui ?" />}
      {pj && !crayon && <Carte className="mt-4 flex items-center gap-3 px-4 py-3"><Img n={maison(r, premier!.vers)} size={42} className="flex-none" /><p className="min-w-0 flex-1 text-[15px] leading-snug text-brume"><span className="block text-[13.5px] font-semibold">Prochain relais</span><b className="block text-[16px] text-encre">{pj.quand}</b>{premier!.vers === r.x.cote ? `${p} quittera la maison de ${a} pour te rejoindre.` : `${p} quittera ta maison pour rejoindre ${a}.`}</p></Carte>}
      {r.x.piece && <Motif v={motif} onChange={setMotif} pour="ta proposition" lecteur={a} />}
      <div className="mx-4 mt-4"><Bouton vert={vert} desactive={!!base && !touche && !phrase && !avec.length} onClick={async () => {
        if (auCalendrier && !copie) { aller(2); return setErreur(fiche.pays === 'FR' ? 'Choisis d’abord la zone scolaire.' : 'Choisis d’abord la région de son école.') }
        setErreur('')
        const contenu = { ...epurer(v, vac), ...(fuseau ? { fuseau } : {}), ou: v.ou, adresse: v.ou === 'autre' ? v.adresse?.trim() || undefined : undefined, ...(motif.trim() ? { motif: motif.trim() } : {}) }
        try { if (ecoleTouchee && r.garderEcole && r.x.enfant) await r.garderEcole(r.x.enfant, fiche).catch(() => undefined); for (const y of [r.x, ...aussi.filter((z) => avec.includes(z.id))]) await r.agir('proposer', { genre: 'rythme', contenu: y === r.x || !y.calendrier?.periodes ? contenu : avecEcole(contenu, ficheRegard({ x: y }), r.auj) }, y.id); success(); onFini() } catch (x) { setErreur((x as Error).message || 'Réessaie.') }
      }}><Send size={18} strokeWidth={2.4} />{eux.length > 1 ? `Envoyer ma proposition pour ${nomsDe(eux)} à ${a}` : `Envoyer ma proposition à ${a}`}</Bouton></div>
      {erreur && <p role="alert" className="mx-6 mt-2 text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
      <p className="mx-8 mt-2.5 text-center text-[14.5px] leading-snug text-brume">{!!base && !touche && !phrase && !avec.length ? 'Touche une ligne, en haut, pour la modifier.' : 'Votre planning sera mis à jour dès que vous serez tous les deux d’accord.'}</p>
    </div>
  )
}

// ───── Vos demandes ─────
const dateHeure = (s: string) => { const d = new Date(s); return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${heureLocale(d.getHours(), d.getMinutes()) ?? `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`}` }
const ETATS = { oui: 'Acceptée', non: 'Refusée', attend: 'En attente', annule: 'Retirée' } as const
/** « Une semaine sur deux, le dimanche à 18 h », « Le 17 février chez toi et le 26 chez Papa » */
export const direDemande = (r: Pick<Regard, 'x'>, d: Demande) => Maj(d.genre === 'rythme' ? direPlanning(d.contenu) : direChangement(d.contenu, vu(r)))
/** Sous le calendrier, chez les deux parents : tout ce qui s'est demandé, et ce qui attend une réponse. */
export function VoirHistorique({ r, vert, onClick }: { r: Regard; vert?: boolean; onClick: () => void }) {
  const n = aRepondreTout(r.x).length, mienne = r.x.demandes.some((d) => d.etat === 'attend' && d.par === r.x.cote)
  return <Entree vert={vert} icone={<History size={19} strokeWidth={2.3} />} nombre={n} titre="Voir l’historique" dit={n ? `${r.x.autre} attend ta réponse` : mienne ? 'Ta demande attend une réponse' : 'Vos demandes et vos réponses'} onClick={onClick} />
}
export function Traces({ r, vert, onDocument }: { r: Regard; vert?: boolean; onDocument: () => void }) {
  // une demande retirée avant d'avoir été vue n'a existé pour personne : elle n'est pas dans l'historique
  const tout = aGarder(r.x.demandes), a = r.x.autre
  const Ligne = ({ c, quand: q, children }: { c: Cote; quand: string; children: ReactNode }) => <li className="flex items-start gap-2.5 text-[15px] leading-snug"><TeteDe m={c === r.x.cote ? r.moi : r.lui} maison={maison(r, c)} size={28} /><span className="min-w-0 flex-1 pt-0.5">{children}<span className="block text-[13.5px] text-brume">{dateHeure(q)}</span></span></li>
  if (!tout.length) return <Carte className="flex flex-col items-center px-6 py-7 text-center"><span className="grid h-14 w-14 place-items-center rounded-full" style={verre(TEINTES[r.x.cote])} aria-hidden="true"><History size={25} strokeWidth={2.2} /></span><h2 className="mt-3 text-[18px] font-bold leading-tight">Aucune demande pour l’instant</h2><p className="mt-1 text-[15.5px] leading-snug text-brume">Vos demandes et vos réponses apparaîtront ici.</p></Carte>
  // une demande, l'autre date proposée en réponse, puis l'accord : une seule histoire, dans l'ordre
  const suivies = new Set(tout.filter((d) => remplaceePar(tout, d)).map((d) => d.id))
  const histoires = tout.filter((d) => !suivies.has(d.id)).map((d) => { const l = [d]; for (;;) { const avant = tout.find((z) => remplaceePar(tout, z)?.id === l[0].id && !l.includes(z)); if (!avant) return l; l.unshift(avant) } })
  /** ce que dit chaque étape ; la dernière proposition est déjà écrite en titre */
  const dire1 = (l: Demande[], i: number) => {
    const z = l[i], ma = z.par === r.x.cote ? 'ta' : 'sa', mot = z.genre === 'rythme' ? 'proposition' : 'demande'
    if (l.length === 1) return z.genre === 'rythme' ? 'proposé ce planning.' : z.contenu.rend ? 'proposé ces deux changements.' : 'proposé ce changement.'
    const quoi = z.genre === 'rythme' ? direPlanning(z.contenu) : direChangement(z.contenu, vu(r))
    return i === 0 ? `proposé ${quoi}.` : l[i - 1].par === z.par ? `modifié ${ma} ${mot} : ${quoi}.` : `proposé ${z.genre === 'rythme' ? 'un autre planning' : z.contenu.rend ? 'd’autres dates' : 'une autre date'} : ${quoi}.`
  }
  return (
    <div className="flex flex-col gap-3 pb-4">
      {histoires.map((l) => {
        const d = l[l.length - 1], t = ETATS[d.etat], qui = (c: Cote) => (c === r.x.cote ? 'Tu as' : `${a} a`)
        return (
          <Carte key={d.id} className="px-4 py-3.5">
            <div className="flex items-start gap-2"><b className="min-w-0 flex-1 text-[16.5px] leading-snug">{d.genre === 'rythme' ? direDemande(r, d) : <Nuits r={r} e={d.contenu} className="block" />}</b><span className="flex-none rounded-full px-3 py-1.5 text-[13.5px] font-bold" style={verre(d.etat === 'non' ? STATUTS.annule : STATUTS[d.etat])}>{t}</span></div>
            <ul className="mt-3 flex flex-col gap-2.5">
              {l.map((z, i) => <Ligne key={z.id} c={z.par} quand={z.created_at}>{qui(z.par)} {dire1(l, i)}{z.motif && <MotifDit de={z.par === r.x.cote ? r.x.moi : a} className="my-1.5">{z.motif}</MotifDit>}</Ligne>)}
              {d.repondu_at && d.etat !== 'attend' && <Ligne c={d.etat === 'annule' ? d.par : autreCote(d.par)} quand={d.repondu_at}>{d.etat === 'annule' ? `${qui(d.par)} retiré ${d.par === r.x.cote ? 'ta' : 'sa'} ${d.genre === 'rythme' ? 'proposition' : 'demande'}.` : `${qui(autreCote(d.par))} ${d.etat === 'oui' ? 'accepté' : 'refusé'}.`}{d.motif_reponse && <MotifDit de={d.par === r.x.cote ? a : r.x.moi} className="my-1.5">{d.motif_reponse}</MotifDit>}</Ligne>}
            </ul>
          </Carte>
        )
      })}
      {/* un document à garder, sans jamais parler de conflit (Elisa, 27 déc. : ni juge, ni avocat, ni médiation) */}
      <Carte className="px-4 py-4">
        <h2 className="flex items-center gap-3 text-[17px] font-bold leading-tight"><span className="grid h-10 w-10 flex-none place-items-center rounded-[13px]" style={vert ? verre(TEINTES.b) : { background: '#f3eefb', color: 'var(--color-teinte-fonce)' }} aria-hidden="true"><FileText size={19} strokeWidth={2.3} /></span>Vos échanges en un seul document</h2>
        <p className="mb-3 mt-2 text-[15px] leading-snug text-brume">Retrouve toutes vos demandes et vos réponses, classées par date, dans un document à conserver ou à partager si besoin.</p>
        <Bouton vert={vert} genre="doux" onClick={onDocument}>Préparer le récapitulatif</Bouton>
      </Carte>
      <p className="mx-6 text-center text-[14.5px] leading-snug text-brume">{r.x.piece ? 'Vous avez tous les deux accès au même historique. Vos échanges restent tels quels et chacun en garde une copie, même si le planning partagé est supprimé.' : 'Vous avez tous les deux accès au même historique tant que le planning est partagé. Télécharge le récapitulatif si tu souhaites le conserver.'}</p>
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
  const Usage = ({ titre, dit, children }: { titre: string; dit: string; children: ReactNode }) => <Carte className="mt-3 px-4 py-4"><h3 className="text-[17px] font-bold leading-tight">{titre}</h3><p className="mb-3 mt-1 text-[15px] leading-snug text-brume">{dit}</p>{children}</Carte>
  return (
    <div className="pb-4">
      <div className="mx-4"><Choix vert={vert} label="Ton agenda" v={ou} options={[{ k: 'apple', t: 'Calendrier Apple' }, { k: 'google', t: 'Google Agenda' }]} onChange={setOu} /></div>
      {l.length > 0 && <Carte className="mt-4 px-4 py-3.5"><p className="mb-1 text-[14.5px] font-semibold text-brume">Ce qui s’y ajoutera</p>{l.map((x) => <p key={x.jour} className="mt-2 rounded-[14px] px-3 py-2.5 text-[15.5px] font-bold leading-tight" style={{ background: `var(--${ici(r, x.vers)}-doux)`, color: `var(--${ici(r, x.vers)}-encre)` }}>{p} {x.vers === r.x.cote ? 'arrive chez toi' : `rejoint ${r.x.autre}`}<span className="mt-0.5 block text-[14.5px] font-semibold">{Maj(direQuand(x, ''))}</span></p>)}
        <p className="mt-3 text-[14.5px] leading-snug text-brume">En cas de changement récent, vérifie dans {r.invite ? 'cette page' : 'Nidoo'} : un calendrier peut avoir une journée de retard.</p></Carte>}
      {ou === 'apple' ? (
        <div className="mx-4 mt-5"><Bouton vert={vert} onClick={() => ouvrir(adresseIphone(a))}><CalendarPlus size={19} strokeWidth={2.4} />Ajouter à Calendrier Apple</Bouton><p className="mx-4 mt-2.5 text-center text-[14.5px] leading-snug text-brume">Calendrier s’ouvre et te demande de confirmer l’abonnement. Les dates se mettent à jour automatiquement, parfois avec un délai.</p></div>
      ) : (
        <>
          <Titre3>Que {colle('veux-tu')} ajouter&nbsp;?</Titre3>
          <Usage titre="Tous les relais" dit={ORDINATEUR ? 'Ils se mettent à jour tout seuls.' : 'Ils se mettent à jour tout seuls. À faire une fois, sur un ordinateur : ils apparaissent ensuite sur ton téléphone.'}>
            <ol className="mb-3">{(ORDINATEUR ? ['Copie l’adresse du calendrier', 'Dans Google Agenda, à côté de « Autres agendas », touche +', 'Choisis « À partir de l’URL », et colle'] : ['Copie l’adresse, et envoie-la à ton ordinateur', 'Là-bas, dans Google Agenda, à côté de « Autres agendas », clique sur +', 'Choisis « À partir de l’URL », et colle']).map((t, i) => <li key={t} className="deux-ligne flex items-center gap-3 py-2.5 text-[15px] font-medium leading-snug"><b className="grid h-8 w-8 flex-none place-items-center rounded-full font-rond text-[16px]" style={{ background: 'var(--ici-doux)', color: 'var(--ici-encre)' }}>{i + 1}</b>{t}</li>)}</ol>
            <Bouton vert={vert} onClick={async () => { if (await copy(adresseAgenda(a))) { success(); setCopie(true); window.setTimeout(() => setCopie(false), 2400) } }}>{copie ? <><Check size={19} strokeWidth={3} />Adresse copiée</> : <><Copy size={18} strokeWidth={2.4} />Copier l’adresse du calendrier</>}</Bouton><span role="status" className="sr-only">{copie ? 'Adresse copiée' : ''}</span>
          </Usage>
          {pr && <Usage titre="Un seul événement" dit={`${Maj(direQuand(pr, ''))} : ${p} ${pr.vers === r.x.cote ? 'arrive chez toi' : `rejoint ${r.x.autre}`}. Il ne se mettra pas à jour.`}><Bouton genre="doux" vert={vert} onClick={() => ouvrir(passageGoogle(`${p} ${pr.vers === r.x.cote ? 'arrive' : 'part'}`, heureUtc(pr.jour, pr.heure, fuseauDeux(r.x) ?? fuseauMaison() ?? undefined), pr.lieu === 'ecole' ? 'À l’école' : ''))}>Ajouter le prochain relais</Bouton></Usage>}
        </>
      )}
    </div>
  )
}
