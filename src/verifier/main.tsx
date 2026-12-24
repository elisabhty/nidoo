// Vérifier un document (verifier.html#RÉFÉRENCE) : un médiateur, un avocat ou un juge scanne le QR code d'un historique de
// planning, ou en écrit la référence, et lit ce que Nidoo a enregistré (Elisa, 24 déc. : « une référence unique permettant de
// vérifier l'authenticité du document »). Il compare ; la page ne montre rien sans une référence exacte, et dit ce qu'elle ne
// sait pas : les vrais noms, écrits par le parent, ne sont jamais venus chez Nidoo.
import { StrictMode, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { CircleCheck, CircleX, Search } from 'lucide-react'
import '../index.css'
import '../enfant/enfant.css'
import { Bouton, Carte, Titre3 } from '../components/deuxBase'
import { MotifDit } from '../components/deuxDocument'
import { verifierDocument, type Piece } from '../lib/deuxMaisons'
import { bilan, dateEntiere, detailPlanning, direPeriode, direReference, lignesHistorique, nuitsAcceptees, referenceValable, type Ligne } from '../lib/deuxTrace'
import { elideDe } from '../lib/elision'
import { cetteAnnee, jourDe } from '../lib/garde'

const TONS: Record<Ligne['ton'], string> = { propose: '#5634c2', oui: '#1f6b4a', non: '#9a3412', retire: '#5f5a73', acces: '#2f5f9e' }
const duLien = () => decodeURIComponent(location.hash.slice(1))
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
  const noms = piece && { a: piece.a, b: piece.b }, lignes = piece && noms ? lignesHistorique(piece, noms, piece.prenom) : [], nuits = piece && noms ? nuitsAcceptees(piece, noms) : []
  let jour = ''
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
              <Rang t="Enfant">{piece.prenom}</Rang><Rang t="Parents">{noms.a} et {noms.b}</Rang><Rang t="Période">{direPeriode(piece)}</Rang><Rang t="Demandes">{bilan(piece)}</Rang>
              <p className="deux-ligne py-3 text-[14.5px] leading-snug text-brume">Ce sont leurs surnoms dans Nidoo. Les prénoms et les noms complets du document ont été écrits par la personne qui l’a téléchargé : Nidoo ne les connaît pas et ne les vérifie pas.</p>
            </Carte>
            {piece.rythme && <><Titre3>Organisation actuelle</Titre3><Carte className="px-4 py-1">{detailPlanning(cetteAnnee(piece.rythme, jourDe(new Date(piece.quand))), noms, piece.prenom).map((x) => <Rang key={x.t} t={x.t}>{x.v}</Rang>)}</Carte><p className="mx-6 mt-2 text-[14px] text-brume">Au moment du téléchargement.</p></>}
            {nuits.length > 0 && <><Titre3>Changements ponctuels acceptés</Titre3><Carte className="px-4 py-1">{nuits.map((x, i) => <Rang key={i} t={`Demande n° ${x.n}`}>{x.nuit}, chez {x.chez}</Rang>)}</Carte></>}
            <Titre3>Historique des demandes</Titre3>
            <Carte className="px-4 py-1">
              {!lignes.length && <p className="py-3 text-[16px] text-brume">Aucune demande pendant cette période.</p>}
              {lignes.map((e, i) => { const [j, h] = dateEntiere(e.quand).split(' à '), neuf = j !== jour; jour = j; return (
                <div key={i} className={neuf && i ? 'pt-3' : ''}>
                  {neuf && <h3 className="-mx-1 mb-1 mt-2 rounded-[11px] bg-[#f3f0fb] px-3 py-1.5 text-[15px] font-bold text-[#5634c2]">{j}</h3>}
                  <div className="deux-ligne py-3"><p className="flex items-baseline justify-between gap-3 text-[14px] font-semibold text-brume"><span>{h}</span>{e.n && <span>N° {e.n}</span>}</p><b className="block text-[16px] leading-snug" style={{ color: TONS[e.ton] }}>{e.qui} · {e.titre}</b><p className="text-[15.5px] leading-snug">{e.quoi}</p>{e.motif && <MotifDit de={e.qui} className="my-1.5">{e.motif}</MotifDit>}{e.vue && <p className="text-[14px] leading-snug text-brume">{e.vue}</p>}</div>
                </div>) })}
            </Carte>
            <p className="mx-7 mt-4 text-center text-[14.5px] leading-snug text-brume">Ce document décrit le planning prévu {elideDe(piece.prenom)}. Il ne remplace ni une décision de justice ni un accord signé.</p>
          </>
        )}
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>)
