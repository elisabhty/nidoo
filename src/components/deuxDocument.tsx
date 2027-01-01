// « Ton récapitulatif » (Elisa, 24 déc., puis 27 déc. : « que ça reste dans l'univers familial et rassurant de Nidoo ») : avant de
// télécharger l'historique, on y met les prénoms et noms (Nidoo ne connaît que des surnoms), puis on choisit tout l'historique
// ou une période. Jamais de juge, d'avocat ni de médiation. Les noms restent sur ce téléphone. Aussi : la copie que
// chacun garde quand un planning partagé est supprimé, et le motif qu'on peut joindre à une demande.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CalendarDays, Check, ChevronDown, Download, FileText, History, Lock, MessageSquareText, Trash2 } from 'lucide-react'
import { direErreur, persoDe, type CopieDeux, type Historique, type Piece } from '../lib/deuxMaisons'
import { dateEntiere, fuseauDuDocument, jourDu, jourEntier, pieceDe } from '../lib/deuxTrace'
import type { Identite, Identites } from '../lib/deuxPdf'
import { elideDe } from '../lib/elision'
import { autreCote, direDate, plus, type Cote } from '../lib/garde'
import { select, tap } from '../lib/haptic'
import { ecritDansLePdf, partager, prechargerPdf } from '../lib/pdfBase'
import { Bouton, Carte, Img, Tete, TeteDe, Titre3, type Perso, type Regard } from './deuxBase'
import { Ronds } from './ronds'

export type SourceDocument = {
  /** les noms se retiennent par lien, celui de l'enfant par enfant */
  lien: string; id: string; cote: Cote
  /** les surnoms de Nidoo : « Maman », « Papa », et le prénom de l'enfant */
  moi: string; autre: string; prenom: string
  /** mon prénom dans l'appli, s'il existe (« Julie » plutôt que « Maman ») */
  monPrenom?: string
  tetes?: { moi: Perso | null; lui: Perso | null; enfant: Perso | null; maisons: [string, string] }
  cree: string; rythme: Piece['rythme']
  /** les jours d'une période sont ceux de ce pays */
  fuseau?: string | null
  /** tout l'historique (pour compter, et pour écrire le document tant que la base ne sait pas le faire) */
  historique: () => Promise<Historique | null>
  /** le document écrit par la base, avec sa référence (null : elle ne sait pas encore) */
  editer: (du: string | null, au: string | null) => Promise<Piece | null>
}
/** Le document d'un planning en cours. */
export const sourceDe = (r: Regard): SourceDocument => ({ lien: r.x.lien, id: r.x.id, cote: r.x.cote, moi: r.x.moi, autre: r.x.autre, prenom: r.x.fiche.prenom, monPrenom: r.monPrenom, tetes: { moi: r.moi, lui: r.lui, enfant: r.x.fiche, maisons: r.maisons }, cree: r.x.cree, rythme: r.x.rythme, fuseau: r.x.rythme?.fuseau ?? r.x.fuseau, historique: r.historique, editer: r.document })
type Noms3 = { moi: Identite; autre: Identite; enfant: Identite }
/** Rangés avec l'enfant (sa copie les retrouve si le planning est supprimé), et avec le lien (pour ses frères et sœurs) ; par
 *  côté, pas « moi » et « l'autre » : sur un appareil que les deux utilisent, personne ne porte le nom de l'autre. */
const cleNoms = (id: string) => `nidoo.identites.${id}`
const lireNoms = (s: SourceDocument): Noms3 => {
  const base = { moi: { prenom: s.monPrenom || s.moi, nom: '' }, autre: { prenom: s.autre, nom: '' }, enfant: { prenom: s.prenom, nom: '' } }
  try {
    const lire = (k: string) => JSON.parse(localStorage.getItem(cleNoms(k)) ?? 'null') as Partial<Identites> | null, sien = lire(s.id), p = sien ?? lire(s.lien)
    // les noms déjà écrits avant cet écran : « Julie Martin »
    const vieux = p ? null : JSON.parse(localStorage.getItem(`nidoo.noms-pdf.${s.lien}`) ?? 'null') as { moi?: string; autre?: string } | null
    const coupe = (t?: string) => { const [a, ...r] = (t ?? '').trim().split(/\s+/); return a ? { prenom: a, nom: r.join(' ') } : null }
    return { moi: p?.[s.cote] ?? coupe(vieux?.moi) ?? base.moi, autre: p?.[autreCote(s.cote)] ?? coupe(vieux?.autre) ?? base.autre, enfant: sien?.enfant ?? base.enfant }
  } catch { return base }
}
/** `surnom` : ce qui est déjà écrit ; tant qu'on n'y a pas touché, le premier appui le sélectionne, on écrit par-dessus. */
const Champ = ({ t, v, onChange, auto = 'off', surnom }: { t: string; v: string; onChange: (v: string) => void; auto?: string; surnom?: string }) => (
  <label className="block min-w-0"><span className="mb-1 block text-[13.5px] font-semibold text-brume">{t}</span>
    <input value={v} onChange={(e) => onChange(e.target.value)} maxLength={40} placeholder={t} autoComplete={auto} autoCapitalize="words" spellCheck={false} enterKeyHint="done" onFocus={(e) => { const c = e.currentTarget; if (surnom && c.value === surnom) window.setTimeout(() => { if (document.activeElement === c && c.value === surnom) c.setSelectionRange(0, c.value.length) }, 30) }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="h-[46px] w-full min-w-0 rounded-[15px] bg-white px-3 text-[16.5px] font-semibold shadow-[inset_0_0_0_1.5px_#e2daf1] outline-hidden placeholder:font-medium placeholder:text-[#8f88a5] focus:shadow-[inset_0_0_0_2px_var(--ici-vif)]" /></label>
)

/** Une date du téléphone, en toutes lettres. (Hors de la page : recréée à chaque rendu, elle refermait le calendrier de l'iPhone
 *  pendant qu'on choisissait.) */
const Jour = ({ t, v, min, max, faux, onChange }: { t: string; v: string; min: string; max: string; faux?: boolean; onChange: (v: string) => void }) => (
  <label className="presse relative block min-w-0 rounded-[15px] bg-white px-3 py-2 transition-shadow duration-200" style={{ boxShadow: faux ? 'inset 0 0 0 2px #e2a93b' : 'inset 0 0 0 1.5px #e2daf1' }}><span className="block text-[13.5px] font-semibold text-brume">{t}</span><b className="block text-[16px] leading-tight">{v ? `${direDate(v)} ${v.slice(0, 4)}` : 'Choisir'}</b>
    <input type="date" aria-label={t} value={v} min={min} max={max} aria-invalid={faux || undefined} onChange={(e) => { if (e.target.value) { select(); onChange(e.target.value) } }} onClick={(e) => { try { e.currentTarget.showPicker?.() } catch { /* déjà ouvert */ } }} className="absolute inset-0 h-full w-full opacity-0" /></label>
)
const Rond = ({ on, vert }: { on: boolean; vert?: boolean }) => <span className={`grid h-7 w-7 flex-none place-items-center rounded-full ${on ? `${vert ? 'bg-vert' : 'bg-teinte'} text-white` : 'shadow-[inset_0_0_0_2px_#c3bad8]'}`}>{on && <Check size={16} strokeWidth={3.4} />}</span>

export function Document({ s, vert }: { s: SourceDocument; vert?: boolean }) {
  const [noms, setNoms] = useState(() => lireNoms(s))
  const [tout, setTout] = useState(true)
  const Z = fuseauDuDocument(s), auj = jourDu(new Date(), Z), premier = jourDu(s.cree, Z)
  const [du, setDu] = useState(() => { const m = plus(auj, -30); return m > premier ? m : premier }), [au, setAu] = useState(auj)
  const [h, setH] = useState<Historique | null>(null)
  const [pret, setPret] = useState<File | null>(null)
  const [erreur, setErreur] = useState('')
  useEffect(() => { void s.historique().then((x) => setH(x), () => undefined); void prechargerPdf().catch(() => undefined) }, [s.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPret(null); setErreur('') }, [tout, du, au, noms])
  const ecrire = (n: Noms3) => { setNoms(n); try { localStorage.setItem(cleNoms(s.lien), JSON.stringify({ [s.cote]: n.moi, [autreCote(s.cote)]: n.autre })); localStorage.setItem(cleNoms(s.id), JSON.stringify({ [s.cote]: n.moi, [autreCote(s.cote)]: n.autre, enfant: n.enfant })) } catch { /* navigation privée */ } }
  const [apropos, setApropos] = useState(false)
  const aLEnvers = !tout && !!du && !!au && du > au, mauvais = !tout && (!du || !au || du > au)
  const brouillon = useMemo(() => (h && !mauvais ? pieceDe({ cote: s.cote, moi: s.moi, autre: s.autre, cree: s.cree, rythme: s.rythme, fuseau: s.fuseau, fiche: { prenom: s.prenom } }, h, tout ? null : du, tout ? null : au) : null), [h, tout, du, au, mauvais, s])
  // (des dates à l'envers : la phrase sous le bouton garde le dernier compte, au lieu de disparaître)
  const compte = useRef<number | undefined>(undefined)
  if (brouillon) compte.current = brouillon.demandes.length
  const n = compte.current
  const illisible = Object.values(noms).some((x) => !ecritDansLePdf(x.prenom + x.nom))
  const telecharger = async () => {
    setErreur('')
    try {
      const f = pret ?? await (async () => {
        const [{ pdfHistorique }, piece] = await Promise.all([import('../lib/deuxPdf'), s.editer(tout ? null : du, tout ? null : au)])
        const p = piece ?? brouillon ?? pieceDe({ cote: s.cote, moi: s.moi, autre: s.autre, cree: s.cree, rythme: s.rythme, fuseau: s.fuseau, fiche: { prenom: s.prenom } }, (await s.historique()) ?? { demandes: [], acces: [] }, tout ? null : du, tout ? null : au)
        const qui: Identites = { a: s.cote === 'a' ? noms.moi : noms.autre, b: s.cote === 'a' ? noms.autre : noms.moi, enfant: noms.enfant }
        return pdfHistorique(p, qui)
      })()
      // l'iPhone veut parfois un nouveau toucher : le fichier est prêt, le bouton le dit
      setPret((await partager(f)) ? null : f)
    } catch (e) { setErreur(/TROP/.test((e as Error)?.message) ? 'Tu as déjà préparé beaucoup de documents aujourd’hui. Réessaie demain.' : 'Le PDF n’a pas pu être préparé. Vérifie ta connexion et réessaie.') }
  }
  const t = s.tetes, qui: { k: keyof Noms3; titre: string; dit: string; tete: ReactNode }[] = [
    { k: 'moi', titre: 'Toi', dit: `${s.moi} sur Nidoo`, tete: t && <TeteDe m={t.moi} maison={t.maisons[0]} size={38} /> },
    { k: 'autre', titre: 'L’autre parent', dit: `${s.autre} sur Nidoo`, tete: t && <TeteDe m={t.lui} maison={t.maisons[1]} size={38} /> },
    { k: 'enfant', titre: 'Ton enfant', dit: s.prenom ? `${s.prenom} sur Nidoo` : '', tete: t?.enfant ? <Tete m={t.enfant} size={38} /> : null },
  ]
  return (
    <div className="pb-5">
      <div className="ciel-suite px-5 pb-4"><p className="text-[16px] leading-snug text-brume">Personnalise ton document en indiquant les prénoms et noms de chacun. Vos surnoms dans Nidoo resteront les mêmes.</p></div>
      <Carte className="px-4 py-1">
        {qui.map((x) => (
          <fieldset key={x.k} className="deux-ligne py-3.5">
            <legend className="sr-only">{x.titre}</legend>
            <div className="mb-2.5 flex items-center gap-2.5" aria-hidden="true">{x.tete}<span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">{x.titre}</b>{x.dit && <span className="block truncate text-[13.5px] text-brume">{x.dit}</span>}</span></div>
            <div className="grid grid-cols-2 gap-2">
              {Champ({ t: 'Prénom', v: noms[x.k].prenom, surnom: { moi: s.monPrenom || s.moi, autre: s.autre, enfant: s.prenom }[x.k], auto: x.k === 'moi' ? 'given-name' : 'off', onChange: (v) => ecrire({ ...noms, [x.k]: { ...noms[x.k], prenom: v } }) })}
              {Champ({ t: 'Nom de famille', v: noms[x.k].nom, auto: x.k === 'moi' ? 'family-name' : 'off', onChange: (v) => ecrire({ ...noms, [x.k]: { ...noms[x.k], nom: v } }) })}
            </div>
          </fieldset>
        ))}
        <p className="deux-ligne flex items-start gap-2.5 py-3.5 text-[14.5px] leading-snug text-vert-fonce"><Lock size={17} strokeWidth={2.6} className="mt-0.5 flex-none" aria-hidden="true" /><span><b className="block">Tes informations restent privées.</b>Les noms renseignés ici restent sur ton téléphone et servent uniquement à créer ton PDF.</span></p>
      </Carte>
      {illisible && <p role="status" className="mx-6 mt-2.5 text-[14.5px] leading-snug text-[#7a4b00]">Écris les noms en lettres latines, comme sur vos papiers : le document ne sait pas afficher les autres caractères.</p>}

      <Titre3>Quelle période souhaites-tu inclure&nbsp;?</Titre3>
      <Carte className="px-3 py-1.5"><div role="radiogroup" aria-label="Quelle période souhaites-tu inclure">
        {([[true, <History key="i" size={20} strokeWidth={2.3} />, 'Tout l’historique', `Depuis le ${jourEntier(s.cree, Z)}`], [false, <CalendarDays key="i" size={20} strokeWidth={2.3} />, 'Une période personnalisée', 'Choisis une date de début et de fin.']] as const).map(([k, icone, titre, dit]) => (
          <button key={titre} type="button" role="radio" aria-checked={tout === k} onClick={() => (tap(), setTout(k))} className="deux-ligne presse flex w-full items-center gap-3 px-1.5 py-3 text-left">
            <span className="grid h-11 w-11 flex-none place-items-center rounded-[14px]" style={tout === k ? { background: 'var(--ici-doux)', color: 'var(--ici-encre)' } : { background: '#f1eff5', color: '#625e70' }}>{icone}</span>
            <span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">{titre}</b><span className="mt-0.5 block text-[14.5px] text-brume">{dit}</span></span><Rond on={tout === k} vert={vert} />
          </button>
        ))}</div>
        <div className="deux-depli" data-ouvert={!tout || undefined}><div {...(tout ? { inert: '' } : {})}><div className="grid grid-cols-2 gap-2 px-1.5 pb-2.5 pt-1"><Jour t="Du" v={du} min={premier} max={auj} onChange={setDu} /><Jour t="Au" v={au} min={du || premier} max={auj} faux={aLEnvers} onChange={setAu} /></div>
          {/* des dates à l'envers se disent, au lieu de griser le bouton sans un mot (Elisa, 27 déc.) */}
          <div className="deux-depli" data-ouvert={aLEnvers || undefined}><div><p role="alert" className="px-1.5 pb-3 text-[14.5px] font-semibold leading-snug text-[#7a4b00]">{aLEnvers ? `Choisis une date de fin à partir du ${direDate(du)}.` : ''}</p></div></div></div></div>
      </Carte>

      <div className="mx-4 mt-5"><Bouton vert={vert} desactive={mauvais} onClick={telecharger}><Download size={19} strokeWidth={2.4} />{pret ? 'Ton PDF est prêt : l’enregistrer' : 'Télécharger le PDF'}</Bouton></div>
      {erreur && <p role="alert" className="mx-6 mt-2 text-center text-[14.5px] font-semibold text-[#b3261e]">{erreur}</p>}
      <p className="mx-6 mt-2.5 text-center text-[14.5px] leading-snug text-brume" aria-live="polite">{n === undefined ? '\u00a0' : n ? `Ton récapitulatif contient ${n} demande${n > 1 ? 's' : ''}, les réponses associées, les messages ainsi que les dates et les heures de vos échanges.` : tout ? 'Aucune demande pour l’instant.' : 'Aucune demande pendant cette période.'}</p>
      <div className="mx-4 mt-3">
        <button type="button" aria-expanded={apropos} onClick={() => (tap(), setApropos(!apropos))} className="presse mx-auto flex min-h-11 items-center gap-1.5 px-3 text-[15px] font-bold text-(--ici-encre)">À propos de ton document<ChevronDown size={17} strokeWidth={2.6} className={`transition-transform duration-300 ${apropos ? 'rotate-180' : ''}`} /></button>
        <div className="deux-depli" data-ouvert={apropos || undefined}><div {...(apropos ? {} : { inert: '' })}><p className="px-2 pb-2 text-center text-[14.5px] leading-snug text-brume">Nidoo conserve le contenu de vos échanges pendant 5 ans pour permettre leur vérification. Ce récapitulatif ne remplace pas une décision de justice.</p></div></div>
      </div>
    </div>
  )
}

/** « Ajouter un motif » : facultatif, replié ; gardé mot pour mot dans l'historique. */
export function Motif({ v, onChange, pour, lecteur, integre = false }: { integre?: boolean; v: string; onChange: (v: string) => void; /** « ta demande », « ta réponse » */ pour: string; /** l'autre parent : c'est lui qui le lira */ lecteur: string }) {
  const [ouvert, setOuvert] = useState(!!v), champ = useRef<HTMLTextAreaElement>(null)
  const contenu = <>
      <button type="button" aria-expanded={ouvert} onClick={() => { tap(); setOuvert(!ouvert); if (!ouvert) window.setTimeout(() => champ.current?.focus({ preventScroll: true }), 60) }} className={`presse flex w-full items-center gap-3 px-4 text-left ${integre ? 'min-h-11 py-2' : 'min-h-[54px]'}`}><MessageSquareText size={integre ? 18 : 19} strokeWidth={2.3} className="flex-none text-(--ici-encre)" /><span className={`min-w-0 flex-1 ${integre ? 'text-[15.5px] font-semibold' : 'text-[16px] font-bold'}`}>{v.trim() || ouvert ? 'Ton motif' : 'Ajouter un motif'}</span><span className={`${integre ? 'text-[13.5px]' : 'text-[14.5px]'} text-brume`}>{v.trim() ? '' : 'Facultatif'}</span>{integre && <ChevronDown size={16} className={`flex-none text-brume transition-transform ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />}</button>
      <div className="deux-depli" data-ouvert={ouvert || undefined}><div {...(ouvert ? {} : { inert: '' })}><div className="px-4 pb-4 pt-1.5">
        <textarea ref={champ} value={v} onChange={(e) => onChange(e.target.value)} rows={3} maxLength={280} aria-label={`Le motif de ${pour}`} placeholder="Par exemple : je suis en déplacement ce soir-là." className="block w-full resize-none rounded-[16px] bg-white px-3.5 py-3 text-[16.5px] leading-snug shadow-[inset_0_0_0_1.5px_#e2daf1] outline-hidden placeholder:text-[#8f88a5] focus:shadow-[inset_0_0_0_2px_var(--ici-vif)]" />
        <p className="mt-2 flex items-start justify-between gap-3 text-[14px] leading-snug text-brume"><span>{lecteur} pourra lire ton message. Une fois envoyé, il restera dans votre historique.</span>{v.length > 200 && <span className="flex-none tabular-nums">{v.length}/280</span>}</p>
      </div></div></div>
    </>
  return integre ? <div className="overflow-hidden">{contenu}</div> : <Carte className="mt-4 overflow-hidden">{contenu}</Carte>
}
/** Un motif, tel qu'il a été écrit. */
export const MotifDit = ({ de, children, className = '' }: { de: string; children: string; className?: string }) => <figure className={`border-l-[3px] border-[#cbbdf0] pl-3 ${className}`}><figcaption className="text-[13.5px] font-semibold text-brume">Message {elideDe(de)}</figcaption><blockquote className="whitespace-pre-line text-[15.5px] leading-snug [overflow-wrap:anywhere]">« {children} »</blockquote></figure>

/** Les historiques gardés : le planning partagé n'existe plus, ma copie si. */
export function Copies({ copies, vert, monPrenom, editer, effacer }: { copies: CopieDeux[]; vert?: boolean; monPrenom?: string; editer: (id: string, du: string | null, au: string | null) => Promise<Piece | null>; effacer?: (c: CopieDeux) => void }) {
  const [quoi, setQuoi] = useState<string | null>(copies.length === 1 ? copies[0].id : null), c = copies.find((x) => x.id === quoi)
  if (c) return (
    <>
      {copies.length > 1 && <button type="button" onClick={() => (tap(), setQuoi(null))} className="presse mx-5 mb-1 min-h-11 text-[15px] font-bold text-(--ici-encre)">Voir tous les historiques</button>}
      <Carte className="mb-5 flex items-center gap-3 px-4 py-3.5"><span className="grid h-11 w-11 flex-none place-items-center rounded-[14px]" style={{ background: 'var(--ici-doux)', color: 'var(--ici-encre)' }}><FileText size={21} strokeWidth={2.3} /></span><p className="min-w-0 flex-1 text-[15px] leading-snug text-brume"><b className="block text-[16.5px] text-encre">Le planning {elideDe(c.prenom || 'ton enfant')} avec {c.autre}</b>Supprimé le {dateEntiere(c.fini, fuseauDuDocument(c.piece))}. Tu gardes ta copie de l’historique.</p></Carte>
      <Document key={c.id} vert={vert} s={{ lien: `copie.${c.id}`, id: c.id, cote: c.cote, moi: c.moi, autre: c.autre, prenom: c.prenom, monPrenom, tetes: { moi: persoDe(c.moi), lui: persoDe(c.autre), enfant: null, maisons: ['autre-maison', 'maison-maison'] }, cree: c.piece.cree, rythme: c.piece.rythme, fuseau: c.piece.fuseau, historique: async () => ({ demandes: c.piece.demandes, acces: c.piece.acces }), editer: (du, au) => editer(c.id, du, au).catch((e: Error) => { throw new Error(/TROP/.test(e.message) ? 'TROP' : direErreur(e)) }) }} />
      {effacer && <Ronds className="mt-4" gestes={[{ icone: Trash2, mot: 'Effacer ma copie', genre: 'retirer', onClick: () => effacer(c) }]} />}
    </>
  )
  return (
    <Carte className="px-4 py-1">{copies.map((x) => <button key={x.id} type="button" onClick={() => (tap(), setQuoi(x.id))} className="deux-ligne presse flex w-full items-center gap-3 py-3 text-left"><Img n="autre-maison" size={40} /><span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">Le planning {elideDe(x.prenom || 'ton enfant')}</b><span className="block text-[14.5px] text-brume">Avec {x.autre}, supprimé le {jourEntier(x.fini, fuseauDuDocument(x.piece))}</span></span></button>)}</Carte>
  )
}
