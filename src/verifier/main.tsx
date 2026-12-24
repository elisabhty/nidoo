// Vérifier un document (verifier.html#RÉFÉRENCE) : un médiateur, un avocat ou un juge scanne le QR code d'un historique de
// planning, ou en écrit la référence, et lit ce que Nidoo a enregistré (Elisa, 24 déc. : « une référence unique permettant de
// vérifier l'authenticité du document »). Il compare ; la page ne montre rien sans une référence exacte, et dit ce qu'elle ne
// sait pas : les vrais noms, écrits par le parent, ne sont jamais venus chez Nidoo.
import { StrictMode, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeftRight, CalendarDays, Check, CheckCheck, CircleCheck, CircleX, Clock, Link2, Moon, Search, Sun, Undo2, X } from 'lucide-react'
import '../index.css'
import '../enfant/enfant.css'
import { Bouton, Carte, Titre3 } from '../components/deuxBase'
import { verifierDocument, type Piece } from '../lib/deuxMaisons'
import { STATUTS, TEINTES } from '../lib/deuxTeintes'
import { ceQuiChange, dateEntiere, detailPlanning, deuxSemaines, direPeriode, direReference, dossiers, initiales, jourEntier, nuitEntiere, nuitsAcceptees, referenceValable, type Dossier, type Ligne, type Noms } from '../lib/deuxTrace'
import { elideDe } from '../lib/elision'
import { cetteAnnee, direDate, jourDe, type Cote, type Rythme } from '../lib/garde'

const duLien = () => decodeURIComponent(location.hash.slice(1))
// ───── Les mêmes dessins que dans le document : on compare d'un coup d'œil ─────
const ICONES = { coche: Check, croix: X, retour: Undo2, horloge: Clock }
const Pilule = ({ c, children }: { c: Cote; children: ReactNode }) => <span className="inline-block max-w-full rounded-full px-2.5 py-1 text-[14px] font-bold leading-tight" style={{ background: TEINTES[c].fond, color: TEINTES[c].encre }}>{children}</span>
const Statut = ({ e }: { e: keyof typeof STATUTS }) => { const x = STATUTS[e], I = ICONES[x.icone]; return <span className="flex flex-none items-center gap-1 rounded-full px-2.5 py-1 text-[13.5px] font-bold" style={{ background: x.fond, color: x.encre }}><I size={14} strokeWidth={3} aria-hidden="true" />{x.t}</span> }
const Semaines = ({ r, noms }: { r: Rythme; noms: Noms }) => { const n = initiales(noms); return <div className="my-2 flex flex-col gap-2">{deuxSemaines(r).map((s) => <div key={s[0].j}><p className="mb-1 text-[13.5px] text-brume">Semaine du {direDate(s[0].j)} {s[0].j.slice(0, 4)}</p><ol className="grid grid-cols-7 gap-1">{s.map((z, i) => <li key={z.j} aria-label={`Nuit ${nuitEntiere(z.j)}, chez ${noms[z.c]}`} className="rounded-[10px] py-1 text-center leading-tight" style={{ background: TEINTES[z.c].fond, color: TEINTES[z.c].encre }}><span className="block text-[12px]">{'LMMJVSD'[i]} {+z.j.slice(8)}</span><b className="block text-[14px]">{n[z.c]}</b></li>)}</ol></div>)}</div> }
const Fait = ({ i, children }: { i: ReactNode; children: ReactNode }) => <p className="mt-1 flex items-start gap-2 text-[15px] leading-snug"><span className="mt-0.5 flex-none text-brume" aria-hidden="true">{i}</span><span>{children}</span></p>
const Details = ({ r, noms, prenom, vacances }: { r: Rythme; noms: Noms; prenom: string; vacances?: string }) => { const d = detailPlanning(r, noms, prenom), min = (t: string) => t[0].toLowerCase() + t.slice(1); return <><Fait i={<ArrowLeftRight size={16} strokeWidth={2.4} />}>Relais : {min(d[3].v)}</Fait><Fait i={<Sun size={16} strokeWidth={2.4} />}>Vacances scolaires : {vacances ?? min(d[4].v)}</Fait></> }
const Nuit = ({ j, c, noms }: { j: string; c: Cote; noms: Noms }) => <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15.5px] font-bold leading-snug"><Moon size={16} strokeWidth={2.5} className="flex-none" style={{ color: TEINTES[c].encre }} aria-hidden="true" />Nuit {nuitEntiere(j)}<Pilule c={c}>chez {noms[c]}</Pilule></p>
function Geste({ e, avant, jour, noms, prenom }: { e: Ligne; avant?: Ligne; jour: string; noms: Noms; prenom: string }) {
  const [j, h] = dateEntiere(e.quand).split(' à '), neuf = ceQuiChange(avant, e, noms), s = e.effet ? STATUTS[e.ton === 'oui' ? 'oui' : 'annule'] : null
  return (
    <li className="flex gap-3 pt-3.5">
      <span className="grid h-10 w-10 flex-none place-items-center rounded-full text-[14.5px] font-bold" style={{ background: TEINTES[e.cote].fond, color: TEINTES[e.cote].encre }} aria-hidden="true">{initiales(noms)[e.cote]}</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2"><b className="text-[16px] leading-tight" style={{ color: TEINTES[e.cote].encre }}>{e.qui}</b><span className="flex-none text-[14px] font-semibold text-brume">{e.n && e.ton === 'propose' ? <span className="mr-2 text-[#5634c2]">N° {e.n}</span> : null}{j === jour ? h : `${j}, ${h}`}</span></p>
        <p className="text-[14.5px] text-brume">{e.titre}</p>
        {e.nuits?.map((n) => <Nuit key={n.j} j={n.j} c={n.c} noms={noms} />)}
        {e.rythme && <>{neuf && <b className="mt-1 block text-[15px] leading-snug">{neuf.dit}</b>}{(!neuf || neuf.rythme) && <p className="mt-1 text-[15px] leading-snug">{detailPlanning(e.rythme, noms, prenom)[0].v}</p>}<Semaines r={e.rythme} noms={noms} /><Details r={e.rythme} noms={noms} prenom={prenom} vacances={neuf && !neuf.vacances ? `comme la demande n° ${avant!.n}.` : undefined} /></>}
        {s && <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px]">{e.phrase}<span className="rounded-full px-2.5 py-1 text-[13.5px] font-bold" style={{ background: s.fond, color: s.encre }}>{e.effet}</span></p>}
        {e.motif && <figure className="mt-2 rounded-[14px] px-3.5 py-2.5" style={{ background: TEINTES[e.cote].pale }}><figcaption className="text-[13.5px] font-bold" style={{ color: TEINTES[e.cote].encre }}>Motif indiqué par {e.qui}</figcaption><blockquote className="whitespace-pre-line text-[15.5px] leading-snug [overflow-wrap:anywhere]">« {e.motif} »</blockquote></figure>}
        {e.vue && <Fait i={/^Pas/.test(e.vue) ? <Clock size={15} strokeWidth={2.4} /> : <CheckCheck size={16} strokeWidth={2.4} />}><span className="text-[14px] text-brume">{e.vue}</span></Fait>}
      </div>
    </li>
  )
}
function Demandes({ d, noms, prenom }: { d: Dossier; noms: Noms; prenom: string }) {
  const jour = jourEntier(d.lignes[0].quand), I = d.genre === 'rythme' ? CalendarDays : Moon
  if (d.genre === 'acces') return <Carte className="mt-3 flex items-center gap-3 px-4 py-3"><Link2 size={19} strokeWidth={2.4} className="flex-none text-brume" /><p className="text-[15px] leading-snug">{d.lignes[0].qui} {d.lignes[0].quoi[0].toLowerCase()}{d.lignes[0].quoi.slice(1)}<span className="block text-[14px] text-brume">{dateEntiere(d.lignes[0].quand)}</span></p></Carte>
  return (
    <Carte className="mt-3 overflow-hidden pb-4">
      <div className="flex items-center gap-2.5 border-b border-trait bg-[#faf8fe] px-4 py-3"><I size={19} strokeWidth={2.4} className="flex-none text-[#5634c2]" aria-hidden="true" /><h3 className="min-w-0 flex-1 text-[16px] font-bold leading-tight">{d.genre === 'rythme' ? 'Planning de garde' : [...d.lignes].reverse().find((x) => x.nuits)?.nuits?.length === 2 ? 'Changement de deux nuits' : 'Changement d’une nuit'}<span className="block text-[14px] font-medium text-brume">{jour}</span></h3>{d.etat && <Statut e={d.etat} />}</div>
      <ol className="px-4">{d.lignes.map((e, i) => <Geste key={i} e={e} avant={d.lignes.slice(0, i).reverse().find((x) => x.rythme)} jour={jour} noms={noms} prenom={prenom} />)}</ol>
    </Carte>
  )
}
const Rang = ({ t, children }: { t: string; children: ReactNode }) => <div className="deux-ligne py-3"><span className="block text-[14px] font-semibold text-brume">{t}</span><span className="block text-[16px] leading-snug">{children}</span></div>

function Page() {
  const [ref, setRef] = useState(() => direReference(duLien()))
  const [piece, setPiece] = useState<Piece | null>(null)
  const [etat, setEtat] = useState<'vide' | 'cherche' | 'oui' | 'non' | 'reseau'>('vide')
  const titre = useRef<HTMLHeadingElement>(null)
  const chercher = useCallback(async (r: string) => {
    if (!referenceValable(r)) return setEtat('non')
    setEtat('cherche')
    try { const p = await verifierDocument(r.replace(/[^0-9A-Fa-f]/g, '').toUpperCase()); setPiece(p); setEtat(p ? 'oui' : 'non'); window.setTimeout(() => titre.current?.focus({ preventScroll: true }), 30) } catch { setEtat('reseau') }
  }, [])
  useEffect(() => {
    const f = () => { const r = duLien(); if (r) { setRef(direReference(r)); void chercher(r) } }
    f(); window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [chercher])
  const noms = piece && { a: piece.a, b: piece.b }, l = piece && noms ? dossiers(piece, noms, piece.prenom) : [], rythme = piece?.rythme ? cetteAnnee(piece.rythme, jourDe(new Date(piece.quand))) : null, nuits = piece && noms ? nuitsAcceptees(piece, noms) : []
  const compte = (e: keyof typeof STATUTS) => piece?.demandes.filter((d) => d.etat === e).length ?? 0
  return (
    <div className="pe deux" data-invite="">
      <img className="pe-logo" src="./enfant-logo.svg" alt="Nidoo" />
      <main className="pe-jour">
        <header><h1>Vérifier un document</h1></header>
        <p className="mx-5 mb-4 text-[16px] leading-snug text-brume">Pour savoir si un historique de planning de garde vient bien de Nidoo, écrivez sa référence : elle est en bas de chaque page.</p>
        <Carte className="p-3">
          <form onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); void chercher(ref) }}>
            <input value={ref} onChange={(e) => { setRef(direReference(e.target.value)); if (etat !== 'vide') setEtat('vide') }} aria-label="La référence du document" placeholder="XXXX-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="search" className="mb-2.5 h-14 w-full rounded-[16px] bg-[#f4faf6] px-3 text-center font-rond text-[21px] font-extrabold tabular-nums tracking-[.04em] outline-hidden placeholder:text-[#a9b8af] focus:shadow-[inset_0_0_0_2px_#2f7d57]" />
            <Bouton vert desactive={ref.length < 19 || etat === 'cherche'} onClick={() => chercher(ref)}><Search size={18} strokeWidth={2.6} />{etat === 'cherche' ? 'Recherche…' : 'Vérifier'}</Bouton>
          </form>
        </Carte>
        {etat === 'reseau' && <p role="alert" className="mx-6 mt-3 text-center text-[15px] font-semibold text-[#b3261e]">Pas de connexion. Réessayez dans un instant.</p>}
        {etat === 'non' && <Carte className="mt-4 flex items-start gap-3 px-4 py-4"><CircleX size={26} strokeWidth={2.3} className="flex-none text-[#b3261e]" /><p role="status" className="text-[16px] leading-snug"><b className="block text-[18px]">Référence inconnue</b>Vérifiez les seize caractères. Un document téléchargé il y a plus de cinq ans n’est plus vérifiable.</p></Carte>}
        {etat === 'oui' && piece && noms && (
          <>
            <Carte className="mt-4 px-4 py-4"><div className="flex items-start gap-3"><CircleCheck size={28} strokeWidth={2.4} className="flex-none text-[#2f7d57]" /><div><h2 ref={titre} tabIndex={-1} style={{ outline: 'none' }} className="text-[19px] font-bold leading-tight">Référence reconnue</h2><p className="mt-1 text-[16px] leading-snug">Nidoo a établi ce document le {dateEntiere(piece.quand)}, à la demande de {piece.par ? noms[piece.par] : 'l’un des parents'}.</p></div></div>
              <p className="mt-3 rounded-[16px] bg-[#fff3db] px-3.5 py-3 text-[15px] leading-snug text-[#5b4210]"><b>Comparez-le avec ce qui suit.</b> Voici ce que Nidoo a enregistré : les dates, les heures, les réponses et les motifs doivent être les mêmes. Si le document reçu dit autre chose, il a été modifié.</p></Carte>
            <Titre3>Ce que contient le document</Titre3>
            <Carte className="px-4 py-1">
              <Rang t="Enfant">{piece.prenom}</Rang><Rang t="Parents"><span className="mt-1 flex flex-wrap gap-2"><Pilule c="a">{noms.a}</Pilule><Pilule c="b">{noms.b}</Pilule></span></Rang><Rang t="Période">{direPeriode(piece)}</Rang>
              <p className="deux-ligne py-3 text-[14.5px] leading-snug text-brume">Ce sont leurs surnoms dans Nidoo. Les prénoms et les noms complets du document ont été écrits par la personne qui l’a téléchargé : Nidoo ne les connaît pas et ne les vérifie pas.</p>
            </Carte>
            {rythme && <><Titre3>Organisation actuelle</Titre3><Carte className="px-4 py-4"><b className="block text-[16px] leading-snug">{detailPlanning(rythme, noms, piece.prenom)[0].v}</b><Semaines r={rythme} noms={noms} /><p className="mb-1.5 text-[13.5px] text-brume">Une case est une nuit. Ces deux semaines se répètent.</p><Details r={rythme} noms={noms} prenom={piece.prenom} />{piece.actuel && <Fait i={<Check size={16} strokeWidth={2.8} className="text-[#1f6b4a]" />}>Demande n° {piece.actuel.n} {elideDe(noms[piece.actuel.par])}, acceptée le {dateEntiere(piece.actuel.repondu_at!)}.</Fait>}</Carte></>}
            {nuits.length > 0 && <><Titre3>Changements ponctuels acceptés</Titre3><Carte className="px-4 pb-3.5 pt-2">{nuits.map((x, i) => <div key={i} className="deux-ligne py-1.5"><Nuit j={x.jour} c={x.cote} noms={noms} /><p className="pl-[26px] text-[14px] text-brume">Demande n° {x.n}, le {jourEntier(x.quand)}</p></div>)}</Carte></>}
            <Titre3>Historique des demandes</Titre3>
            {piece.demandes.length > 0 && <ul className="mx-4 flex flex-wrap gap-2"><li className="rounded-[14px] bg-[#f3eefd] px-3 py-2 text-[14px] font-bold text-[#5634c2]"><b className="mr-1 font-rond text-[18px]">{piece.demandes.length}</b>{piece.demandes.length > 1 ? 'Demandes' : 'Demande'}</li>{(['oui', 'non', 'annule', 'attend'] as const).filter((e) => compte(e)).map((e) => <li key={e} className="rounded-[14px] px-3 py-2 text-[14px] font-bold" style={{ background: STATUTS[e].fond, color: STATUTS[e].encre }}><b className="mr-1 font-rond text-[18px]">{compte(e)}</b>{compte(e) > 1 ? STATUTS[e].plusieurs : STATUTS[e].t}</li>)}</ul>}
            {l.length ? l.map((d) => <Demandes key={d.cle} d={d} noms={noms} prenom={piece.prenom} />) : <Carte className="px-4 py-4 text-[16px] text-brume">Aucune demande pendant cette période.</Carte>}
            <p className="mx-7 mt-4 text-center text-[14.5px] leading-snug text-brume">Ce document décrit le planning prévu {elideDe(piece.prenom)}. Il ne remplace ni une décision de justice ni un accord signé.</p>
          </>
        )}
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>)
