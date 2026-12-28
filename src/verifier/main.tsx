// Vérifier un document (verifier.html#RÉFÉRENCE) : la personne qui l'a reçu scanne le QR code d'un historique de
// planning, ou en écrit la référence, et lit ce que Nidoo a enregistré (Elisa, 24 déc. : « une référence unique permettant de
// vérifier l'authenticité du document »). Il compare ; la page ne montre rien sans une référence exacte, et dit ce qu'elle ne
// sait pas : les vrais noms, écrits par le parent, ne sont jamais venus chez Nidoo. Elle a les couleurs du document, et montre
// où trouver la référence (Elisa, 25 déc. : « pareil pour cette page »).
import { StrictMode, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { garderNoms, heureDite } from '../langues/nomsDeux'
import { preparerLangue } from '../langues/parole'
import { ArrowLeftRight, CalendarDays, Check, CheckCheck, CircleX, Clock, CloudOff, FileText, Hourglass, Link2, LockKeyhole, Moon, Search, ShieldCheck, Sun, Undo2, WifiOff, X } from 'lucide-react'
import '../index.css'
import '../enfant/enfant.css'
import './verifier.css'
import { BandeauAppli } from '../components/bandeauAppli'
import { Bouton, Carte, Titre3 } from '../components/deuxBase'
import { Pret } from '../components/pret'
import { verifierDocument, type Piece } from '../lib/deuxMaisons'
import { STATUTS, TEINTES, verre } from '../lib/deuxTeintes'
import { ceQuiChange, dateEntiere, detailPlanning, deuxSemaines, direPeriode, direFuseau, direReference, dossiers, fuseauDuDocument, initiales, jourEntier, nuitEntiere, nuitsAcceptees, referenceValable, type Dossier, type Ligne, type Noms } from '../lib/deuxTrace'
import { elideDe } from '../lib/elision'
import { cetteAnnee, direDate, jourDe, type Cote, type Rythme } from '../lib/garde'
import { aiderLesVieuxIphone } from '../lib/vieilIphone'

aiderLesVieuxIphone()

/** Une date ne se coupe pas entre le jour et le mois, ni une heure. */
const entiere = (s: string) => s.replace(/(\d(?:er)?) (?=\p{L}+ \d{4})/gu, '$1\u00a0').replace(/(\d) h (?=\d)/g, '$1\u00a0h\u00a0').replace(/(\d) h\b/g, '$1\u00a0h').replace(/zone (?=[ABC])/g, 'zone\u00a0')
const duLien = () => decodeURIComponent(location.hash.slice(1))
// ───── Les mêmes dessins que dans le document : on compare d'un coup d'œil ─────
const ICONES = { coche: Check, croix: X, retour: Undo2, horloge: Clock }
const Pilule = ({ c, children }: { c: Cote; children: ReactNode }) => <span className="inline-block max-w-full rounded-full px-2.5 py-1 text-[14px] font-bold leading-tight" style={verre(TEINTES[c])}>{children}</span>
const Statut = ({ e }: { e: keyof typeof STATUTS }) => { const x = STATUTS[e], I = ICONES[x.icone]; return <span className="flex flex-none items-center gap-1 rounded-full px-2.5 py-1 text-[13.5px] font-bold" style={verre(x)}><I size={14} strokeWidth={3} aria-hidden="true" />{x.t}</span> }
const Semaines = ({ r, noms }: { r: Rythme; noms: Noms }) => { const n = initiales(noms); return <div className="my-2 flex flex-col gap-2">{deuxSemaines(r).map((s) => <div key={s[0].j}><p className="mb-1 text-[13.5px] text-brume">Semaine du {direDate(s[0].j)} {s[0].j.slice(0, 4)}</p><ol className="grid grid-cols-7 gap-1">{s.map((z, i) => <li key={z.j} aria-label={`Nuit ${nuitEntiere(z.j)}, chez ${noms[z.c]}`} className="rounded-[10px] py-1 text-center leading-tight" style={verre(TEINTES[z.c])}><span className="ve-jour">{'LMMJVSD'[i]} {+z.j.slice(8)}</span><b className="block text-[14px]">{n[z.c]}</b></li>)}</ol></div>)}</div> }
const Fait = ({ i, children }: { i: ReactNode; children: ReactNode }) => <p className="mt-1 flex items-start gap-2 text-[15px] leading-snug"><span className="mt-0.5 flex-none text-brume" aria-hidden="true">{i}</span><span>{children}</span></p>
const Details = ({ r, noms, prenom, vacances }: { r: Rythme; noms: Noms; prenom: string; vacances?: string }) => { const d = detailPlanning(r, noms, prenom), min = (t: string) => t[0].toLowerCase() + t.slice(1); return <><Fait i={<ArrowLeftRight size={16} strokeWidth={2.4} />}>Relais : {entiere(min(d[3].v))}</Fait><Fait i={<Sun size={16} strokeWidth={2.4} />}>Vacances scolaires : {vacances ?? entiere(min(d[4].v))}</Fait>{d[5] && <Fait i={<CalendarDays size={16} strokeWidth={2.4} />}>Dates choisies : {entiere(min(d[5].v))}</Fait>}</> }
const Nuit = ({ j, c, noms }: { j: string; c: Cote; noms: Noms }) => <p className="mt-1.5 flex items-start gap-2 text-[15.5px] font-bold leading-snug"><Moon size={16} strokeWidth={2.5} className="mt-1 flex-none" style={{ color: TEINTES[c].encre }} aria-hidden="true" /><span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1"><span>Nuit {entiere(nuitEntiere(j))}</span><Pilule c={c}>chez {noms[c]}</Pilule></span></p>
function Geste({ e, avant, jour, noms, prenom, z }: { e: Ligne; avant?: Ligne; jour: string; noms: Noms; prenom: string; z: string }) {
  const [j, h0] = dateEntiere(e.quand, z).split(' à '), h = heureDite(h0), neuf = ceQuiChange(avant, e, noms), s = e.effet ? STATUTS[e.ton === 'oui' ? 'oui' : 'annule'] : null
  return (
    <li className="flex gap-3 pt-3.5">
      <span className="grid h-10 w-10 flex-none place-items-center rounded-full text-[14.5px] font-bold" style={verre(TEINTES[e.cote])} aria-hidden="true">{initiales(noms)[e.cote]}</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2"><b className="text-[16px] leading-tight" style={{ color: TEINTES[e.cote].encre }}>{e.qui}</b><span className="flex-none text-[14px] font-semibold text-brume">{e.n && e.ton === 'propose' ? <span className="mr-2 text-[#5634c2]">N° {e.n}</span> : null}{j === jour ? h : `${j}, ${h}`}</span></p>
        <p className="text-[14.5px] text-brume">{e.titre}</p>
        {e.nuits?.map((n) => <Nuit key={n.j} j={n.j} c={n.c} noms={noms} />)}
        {e.rythme && <>{neuf && <b className="mt-1 block text-[15px] leading-snug">{neuf.dit}</b>}{(!neuf || neuf.rythme) && <p className="mt-1 text-[15px] leading-snug">{detailPlanning(e.rythme, noms, prenom)[0].v}</p>}<Semaines r={e.rythme} noms={noms} /><Details r={e.rythme} noms={noms} prenom={prenom} vacances={neuf && !neuf.vacances ? `comme la demande n° ${avant!.n}.` : undefined} /></>}
        {s && <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px]">{e.phrase}<span className="rounded-full px-2.5 py-1 text-[13.5px] font-bold" style={verre(s)}>{e.effet}</span></p>}
        {e.motif && <figure className="mt-2 rounded-[14px] px-3.5 py-2.5" style={{ background: TEINTES[e.cote].pale, boxShadow: `inset 0 0 0 1px ${TEINTES[e.cote].trait}66` }}><figcaption className="text-[13.5px] font-bold" style={{ color: TEINTES[e.cote].encre }}>Message {elideDe(e.qui)}</figcaption><blockquote className="whitespace-pre-line text-[15.5px] leading-snug [overflow-wrap:anywhere]">« {e.motif} »</blockquote></figure>}
        {e.vue && <Fait i={/^Pas/.test(e.vue) ? <Clock size={15} strokeWidth={2.4} /> : <CheckCheck size={16} strokeWidth={2.4} />}><span className="text-[14px] text-brume">{entiere(e.vue)}</span></Fait>}
      </div>
    </li>
  )
}
function Demandes({ d, noms, prenom, z }: { d: Dossier; noms: Noms; prenom: string; /** le fuseau du document */ z: string }) {
  const jour = jourEntier(d.lignes[0].quand, z), I = d.genre === 'rythme' ? CalendarDays : Moon
  if (d.genre === 'acces') return <Carte className="mt-3 flex items-center gap-3 px-4 py-3"><Link2 size={19} strokeWidth={2.4} className="flex-none text-brume" /><p className="text-[15px] leading-snug">{d.lignes[0].qui} {d.lignes[0].quoi[0].toLowerCase()}{d.lignes[0].quoi.slice(1)}<span className="block text-[14px] text-brume">{dateEntiere(d.lignes[0].quand, z)}</span></p></Carte>
  return (
    <Carte className="mt-3 overflow-hidden pb-4">
      <div className="ve-haut"><I size={19} strokeWidth={2.4} className="flex-none text-[#5634c2]" aria-hidden="true" /><h3 className="min-w-0 flex-1 text-[16px] font-bold leading-tight">{d.genre === 'rythme' ? 'Planning de garde' : [...d.lignes].reverse().find((x) => x.nuits)?.nuits?.length === 2 ? 'Changement de deux nuits' : 'Changement d’une nuit'}<span className="block text-[14px] font-medium text-brume">{jour}</span></h3>{d.etat && <Statut e={d.etat} />}</div>
      <ol className="px-4">{d.lignes.map((e, i) => <Geste key={i} e={e} avant={d.lignes.slice(0, i).reverse().find((x) => x.rythme)} jour={jour} noms={noms} prenom={prenom} z={z} />)}</ol>
    </Carte>
  )
}
const Rang = ({ t, children }: { t: string; children: ReactNode }) => <div className="deux-ligne py-3"><span className="block text-[14px] font-semibold text-brume">{t}</span><span className="block text-[16px] leading-snug">{children}</span></div>

// ───── Où trouver la référence : la première page du document, en tout petit ─────
const Ligne2 = ({ x, y, l, c = '#d9d2ea' }: { x: number; y: number; l: number; c?: string }) => <rect x={x} y={y} width={l} height="3" rx="1.5" fill={c} />
const QR = ['111011', '101001', '111010', '000101', '110110', '101011']
const PetitePage = () => (
  <svg className="ve-page1" viewBox="0 0 118 160" aria-hidden="true">
    <defs><clipPath id="ve-coins"><rect x="1" y="1" width="116" height="158" rx="10" /></clipPath></defs>
    <rect x="1" y="1" width="116" height="158" rx="10" fill="#fff" stroke="#e3ddf0" />
    <g clipPath="url(#ve-coins)"><rect width="118" height="31" fill="#ede6fc" /></g>
    <image href="./enfant-logo.svg" x="9" y="6" width="22" height="8" /><Ligne2 x={10} y={18} l={66} c="#8d7bc0" /><Ligne2 x={10} y={24} l={42} c="#c4b8e2" />
    <Ligne2 x={10} y={38} l={46} c="#4d4560" /><rect x="86" y="36" width="22" height="7" rx="3.5" fill={STATUTS.oui.fond} stroke={STATUTS.oui.trait} strokeWidth=".8" /><Ligne2 x={10} y={45} l={34} />
    {[TEINTES.b, TEINTES.a].map(({ fond, trait }, i) => <g key={trait}><rect x={10 + i * 50.5} y="53" width="47.5" height="25" rx="4" fill={fond} stroke={trait} strokeWidth=".8" /><Ligne2 x={14.5 + i * 50.5} y={57.5} l={20} c={trait} />{Array.from({ length: 7 }, (_, n) => <rect key={n} x={14.5 + i * 50.5 + n * 5.6} y="67" width="3.8" height="5" rx="1.4" fill={trait} opacity=".75" />)}</g>)}
    <Ligne2 x={10} y={84} l={84} /><Ligne2 x={10} y={90} l={60} />
    <Ligne2 x={10} y={104} l={36} c="#4d4560" /><Ligne2 x={10} y={111} l={56} /><Ligne2 x={10} y={117} l={50} /><Ligne2 x={10} y={123} l={54} />
    <rect x="76" y="100" width="29" height="29" rx="3" fill="#fff" stroke="#e3ddf0" strokeWidth=".8" />{QR.flatMap((l, y) => Array.from(l).map((p, x) => (p === '1' ? <rect key={`${x}${y}`} x={79 + x * 3.85} y={103 + y * 3.85} width="3.9" height="3.9" fill="#1d1a2b" /> : null)))}
    <Ligne2 x={77} y={132} l={27} c="#5634c2" />
    <rect x="8" y="143" width="62" height="11" rx="5.5" fill="#fff" stroke="#5634c2" strokeWidth="1.6" /><Ligne2 x={14} y={147} l={50} c="#5634c2" />
    <rect x="73.5" y="97.5" width="34" height="40" rx="6" fill="none" stroke="#5634c2" strokeWidth="1.6" />
    {([[80, 148.5, '1'], [107.5, 97, '2']] as const).map(([x, y, n]) => <g key={n}><circle cx={x} cy={y} r="7" fill="#5634c2" stroke="#fff" strokeWidth="1.5" /><text x={x} y={y + 3} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#fff">{n}</text></g>)}
  </svg>
)
const Ou = () => (
  <>
    <Titre3>Où trouver la référence ?</Titre3>
    <Carte className="flex items-center gap-4 px-4 py-4">
      <PetitePage />
      <ol className="min-w-0 flex-1 text-[16px] leading-snug">
        <li className="flex gap-2.5"><span className="ve-num" aria-hidden="true">1</span><span><b className="block">En bas</b>de chaque page</span></li>
        <li className="mt-4 flex gap-2.5"><span className="ve-num" aria-hidden="true">2</span><span><b className="block">Sous le QR code</b>à la fin du document. Si vous le scannez, la vérification se lance toute seule.</span></li>
      </ol>
    </Carte>
    <p className="mx-6 mt-4 flex items-start justify-center gap-2 text-[15px] leading-snug text-brume"><LockKeyhole size={16} strokeWidth={2.4} className="mt-0.5 flex-none" aria-hidden="true" /><span>Sans la bonne référence, rien ne s’affiche.</span></p>
  </>
)
/** Ce qui n'a pas marché : dire la vraie raison, et quoi faire. */
const SOUCIS = {
  non: { I: CircleX, teinte: STATUTS.non, t: 'Référence inconnue', d: 'Vérifiez les seize caractères. Un document téléchargé il y a plus de cinq ans n’est plus vérifiable.' },
  hors: { I: WifiOff, teinte: STATUTS.attend, t: 'Pas de connexion', d: 'Vérifiez votre connexion internet, puis réessayez.' },
  reseau: { I: CloudOff, teinte: STATUTS.attend, t: 'Nidoo ne répond pas', d: 'Votre référence n’est pas en cause. Réessayez dans un instant.' },
  ferme: { I: Hourglass, teinte: TEINTES.a, t: 'La vérification n’est pas encore ouverte', d: 'Votre référence n’est pas en cause : Nidoo prépare ce service. Réessayez plus tard, avec la même référence.' },
}
type Etat = 'vide' | 'cherche' | 'oui' | keyof typeof SOUCIS
const Souci = ({ e, encore }: { e: keyof typeof SOUCIS; encore: () => unknown }) => {
  const { I, teinte, t, d } = SOUCIS[e]
  return <Carte className="ve-arrive mt-3 p-4"><div role="alert" className="flex items-start gap-3"><span className="ve-rond" style={verre(teinte)}><I size={23} strokeWidth={2.4} aria-hidden="true" /></span><p className="min-w-0 flex-1 text-[16px] leading-snug text-brume"><b className="mb-0.5 block text-[18px] leading-tight text-encre">{t}</b>{d}</p></div>{(e === 'hors' || e === 'reseau') && <div className="mt-3"><Bouton genre="doux" onClick={encore}>Réessayer</Bouton></div>}</Carte>
}
/** La référence du document d'exemple : son QR code ouvre l'exemple, jamais comme un vrai document. */
const REF_EXEMPLE = '954667B43438B251'

function Page() {
  const [ref, setRef] = useState(() => direReference(duLien()))
  const [piece, setPiece] = useState<Piece | null>(null)
  const [etat, setEtat] = useState<Etat>('vide')
  const titre = useRef<HTMLHeadingElement>(null), champ = useRef<HTMLInputElement>(null)
  const chercher = useCallback(async (r: string) => {
    if (!referenceValable(r)) return setEtat('non')
    setEtat('cherche')
    const net = r.replace(/[^0-9A-Fa-f]/g, '').toUpperCase()
    try {
      const p = net === REF_EXEMPLE ? (await import('./exemple')).EXEMPLE : await verifierDocument(net)
      setPiece(p); setEtat(p ? 'oui' : 'non')
      if (p) { window.scrollTo(0, 0); window.setTimeout(() => titre.current?.focus({ preventScroll: true }), 30) }
    } catch (e) { const m = (e as Error).message; setEtat(m === 'ferme' || m === 'reseau' ? m : 'hors') }
  }, [])
  useEffect(() => {
    const f = () => { const r = duLien(); if (r) { setRef(direReference(r)); void chercher(r) } }
    f(); window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [chercher])
  const autre = () => { history.replaceState(null, '', location.pathname + location.search); setPiece(null); setRef(''); setEtat('vide'); window.scrollTo(0, 0); window.setTimeout(() => champ.current?.focus({ preventScroll: true }), 30) }
  if (piece) garderNoms([piece.a, piece.b, piece.prenom])
  const z = piece ? fuseauDuDocument(piece) : 'Europe/Paris', noms = piece && { a: piece.a, b: piece.b }, l = piece && noms ? dossiers(piece, noms, piece.prenom) : [], rythme = piece?.rythme ? cetteAnnee(piece.rythme, jourDe(new Date(piece.quand))) : null, nuits = piece && noms ? nuitsAcceptees(piece, noms) : []
  const compte = (e: keyof typeof STATUTS) => piece?.demandes.filter((d) => d.etat === e).length ?? 0
  const oui = etat === 'oui' && piece && noms, exemple = piece?.ref === REF_EXEMPLE
  return (
    <div className="pe ve deux">
      <header className="ve-tete"><div className="ve-dans">
        <img className="ve-logo" src="./enfant-logo.svg" alt="Nidoo" />
        <h1>Vérifier un document</h1>
        <p>{oui ? 'Comparez le document reçu avec ce que Nidoo a enregistré.' : 'Grâce à sa référence, vérifiez qu’un historique de planning de garde vient bien de Nidoo.'}</p>
      </div></header>
      <main className="ve-dans">
        {!oui && (
          <>
            <Carte className="p-4">
              <form onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); void chercher(ref) }}>
                <label htmlFor="ve-ref" className="mb-2 block text-[16px] font-bold">Référence du document</label>
                <input id="ve-ref" ref={champ} className="ve-champ" data-non={etat === 'non' ? '' : undefined} value={ref} onChange={(e) => { setRef(direReference(e.target.value)); if (etat !== 'vide') setEtat('vide') }} placeholder="XXXX-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
                <div className="mt-3"><Bouton desactive={ref.length < 19 || etat === 'cherche'} onClick={() => chercher(ref)}><Search size={19} strokeWidth={2.6} aria-hidden="true" />{etat === 'cherche' ? 'Recherche…' : 'Vérifier'}</Bouton></div>
              </form>
            </Carte>
            {etat !== 'vide' && etat !== 'cherche' && etat !== 'oui' && <Souci e={etat} encore={() => chercher(ref)} />}
            <Ou />
          </>
        )}
        {oui && (
          <div className="ve-arrive">
            <Carte className="p-4">
              <div className="flex items-start gap-3">
                <span className="ve-rond" style={verre(exemple ? TEINTES.a : STATUTS.oui)}>{exemple ? <FileText size={23} strokeWidth={2.4} aria-hidden="true" /> : <ShieldCheck size={25} strokeWidth={2.4} aria-hidden="true" />}</span>
                <div className="min-w-0 flex-1"><h2 ref={titre} tabIndex={-1} style={{ outline: 'none' }} className="text-[20px] font-bold leading-tight">{exemple ? 'Document d’exemple' : 'Référence reconnue'}</h2><p className="mt-0.5 text-[15px] font-semibold tracking-[.04em] text-[#5634c2]">{direReference(piece.ref ?? ref)}</p></div>
              </div>
              <p className="mt-3 text-[16px] leading-snug">{exemple ? 'Cette famille n’existe pas. Voici ce qui s’affiche avec un vrai document.' : `Nidoo a établi ce document le ${entiere(dateEntiere(piece.quand, z))}, à la demande de ${piece.par ? noms[piece.par] : 'l’un des parents'}.`}</p>
              <p className="mt-3 rounded-[16px] bg-[#fff3db] px-3.5 py-3 text-[15px] leading-snug text-[#5b4210]"><b className="block">Tout doit être pareil</b>Les dates, les heures, les réponses et les messages. Si le document reçu dit autre chose, il a été modifié.</p>
            </Carte>
            <Titre3>Ce que contient le document</Titre3>
            <Carte className="px-4 py-1">
              <Rang t="Enfant">{piece.prenom}</Rang><Rang t="Parents"><span className="mt-1 flex flex-wrap gap-2"><Pilule c="a">{noms.a}</Pilule><Pilule c="b">{noms.b}</Pilule></span></Rang><Rang t="Période">{entiere(direPeriode(piece))}</Rang><Rang t="Heures du document">{direFuseau(z, piece.quand)}</Rang>
              <p className="deux-ligne py-3 text-[14.5px] leading-snug text-brume">Ce sont leurs surnoms dans Nidoo. Les prénoms et les noms complets du document ont été écrits par la personne qui l’a téléchargé : Nidoo ne les connaît pas et ne les vérifie pas.</p>
            </Carte>
            {rythme && <><Titre3>Le planning en place</Titre3><Carte className="px-4 py-4"><b className="block text-[16px] leading-snug">{detailPlanning(rythme, noms, piece.prenom)[0].v}</b><Semaines r={rythme} noms={noms} /><p className="mb-1.5 text-[13.5px] text-brume">Une case est une nuit. Ces deux semaines se répètent.</p><Details r={rythme} noms={noms} prenom={piece.prenom} />{piece.actuel && <Fait i={<Check size={16} strokeWidth={2.8} className="text-[#1f6b4a]" />}>Demande n° {piece.actuel.n} {elideDe(noms[piece.actuel.par])}, acceptée le {entiere(dateEntiere(piece.actuel.repondu_at!, z))}.</Fait>}</Carte></>}
            {nuits.length > 0 && <><Titre3>Les nuits changées ensemble</Titre3><Carte className="px-4 pb-3.5 pt-2">{nuits.map((x, i) => <div key={i} className="deux-ligne py-1.5"><Nuit j={x.jour} c={x.cote} noms={noms} /><p className="pl-6 text-[14px] text-brume">Demande n° {x.n}, le {jourEntier(x.quand, z)}</p></div>)}</Carte></>}
            <Titre3>Les demandes</Titre3>
            {piece.demandes.length > 0 && <ul className="mx-4 flex flex-wrap gap-2"><li className="rounded-[14px] px-3 py-2 text-[14px] font-bold" style={verre(TEINTES.a)}><b className="mr-1 font-rond text-[18px]">{piece.demandes.length}</b>{piece.demandes.length > 1 ? 'Demandes' : 'Demande'}</li>{(['oui', 'non', 'annule', 'attend'] as const).filter((e) => compte(e)).map((e) => <li key={e} className="rounded-[14px] px-3 py-2 text-[14px] font-bold" style={verre(STATUTS[e])}><b className="mr-1 font-rond text-[18px]">{compte(e)}</b>{compte(e) > 1 ? STATUTS[e].plusieurs : STATUTS[e].t}</li>)}</ul>}
            {l.length ? l.map((d) => <Demandes key={d.cle} d={d} noms={noms} prenom={piece.prenom} z={z} />) : <Carte className="px-4 py-4 text-[16px] text-brume">Aucune demande pendant cette période.</Carte>}
            <p className="mx-7 mt-4 text-center text-[14.5px] leading-snug text-brume">Ce document décrit le planning prévu {elideDe(piece.prenom)}. Il ne remplace ni une décision de justice ni un accord signé.</p>
            <div className="mx-4 mt-5"><Bouton genre="doux" onClick={autre}>Vérifier un autre document</Bouton></div>
          </div>
        )}
      </main>
    </div>
  )
}
void preparerLangue().then(() => createRoot(document.getElementById('root')!).render(<StrictMode><Pret><BandeauAppli /><Page /></Pret></StrictMode>))
