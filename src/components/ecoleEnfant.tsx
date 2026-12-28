// Le calendrier scolaire d'un enfant (Elisa, 28 déc. : « les vacances scolaires propres à chaque enfant ») : son pays, sa région, son école, le
// début de son année, ses vacances et ses jours sans école. Le même bloc dans l'emploi du temps de l'enfant (vacancesEcole.tsx) et dans son
// planning de garde (deuxEcrans.tsx), y compris sur la page de l'autre parent : il ne sait rien de la maison, il reçoit une fiche et rend une
// fiche. Rien ne s'enregistre ici.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, CalendarSync, Check, ChevronDown, ClipboardPaste, FileUp, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { langue, locale } from '../langues/parole'
import { ajouter, anneeDuJour, calendrierPublic, changerEcole, chevauchements, direAnnee, ecrire, fusionner, motEcole, motRegion, officielles, OUTRE_MER, PAYS_ECOLE, regionsDe, regionUtile, reprise, trou, type EcartGarde, type FicheEcole, type Periode } from '../lib/calendrierScolaire'
import { direConge, nomPays } from '../lib/deuxMots'
import { elideDe } from '../lib/elision'
import { direDate, direJour, ecart, estJour, plus } from '../lib/garde'
import { select, success, tap } from '../lib/haptic'
import type { PeriodeLue } from '../lib/lirePeriodes'
import { VILLES_DES_ZONES } from '../lib/vacances'
import './deux.css'

const drapeau = (c: string) => String.fromCodePoint(...[...c].map((x) => 0x1f1e6 + x.charCodeAt(0) - 65))
const LIGNE = 'relative flex min-h-[54px] w-full items-center gap-3 border-b border-trait px-3.5 py-2 text-left last:border-b-0'
const Titre = ({ children }: { children: ReactNode }) => <h3 className="mb-1.5 mt-5 px-1 text-sous font-semibold text-brume">{children}</h3>
const Pli = ({ ouvert, children }: { ouvert: boolean; children: ReactNode }) => <div className="deux-depli" data-ouvert={ouvert || undefined}><div {...(ouvert ? {} : { inert: '' })}>{children}</div></div>
/** Un choix du téléphone, sous une ligne : le sélecteur de l'iPhone, avec sa recherche. */
const Ligne = ({ t, v, vide, libre, children }: { t: string; v: string; /** il manque pour connaître les dates */ vide?: boolean; /** pas choisi, et ça ne change rien */ libre?: boolean; children: ReactNode }) => (
  <label className={`presse-ligne ${LIGNE}`}>
    <span className="wrap-normal text-corps leading-snug">{t}</span>
    <span className="flex-1 wrap-normal text-right"><span className={`text-sous leading-tight ${vide ? 'inline-block rounded-full bg-peche-doux px-2.5 py-1 font-semibold text-peche-fonce' : libre ? 'text-pale' : 'font-semibold text-teinte-fonce'}`}>{v}</span></span>
    <ChevronDown size={15} strokeWidth={2.6} className="shrink-0 text-brume" aria-hidden="true" />
    {children}
  </label>
)
const CHOIX = 'absolute inset-0 h-full w-full cursor-pointer appearance-none text-[16px] opacity-0'
const Encart = ({ ton = 'creme', children }: { ton?: 'creme' | 'peche'; children: ReactNode }) => <div className={`mt-2 rounded-2xl px-3.5 py-3 text-sous leading-snug text-pretty ${ton === 'peche' ? 'bg-peche-doux text-peche-fonce' : 'bg-creme text-encre'}`}>{children}</div>

/** La France d'abord ses zones, avec leurs villes, puis l'outre-mer. */
const OptionsRegion = ({ pays }: { pays: string }) => {
  const l = regionsDe(pays, langue())
  if (pays !== 'FR') return <>{l.map((r) => <option key={r.code} value={r.code}>{r.nom}</option>)}</>
  return <><optgroup label="Métropole">{l.filter((r) => !OUTRE_MER.includes(r.code)).map((r) => <option key={r.code} value={r.code}>{r.nom}</option>)}</optgroup><optgroup label="Corse et outre-mer">{l.filter((r) => OUTRE_MER.includes(r.code)).map((r) => <option key={r.code} value={r.code}>{r.nom}</option>)}</optgroup></>
}

export function ReglerEcole({ f, onChange, prenom, aujourdhui, etablissement, onImporter, replie }: {
  f: FicheEcole; onChange: (f: FicheEcole) => void; prenom: string; aujourdhui: string
  /** le nom de l'école (dans sa maison seulement) */ etablissement?: boolean
  /** ouvrir l'import (absent : pas ici) */ onImporter?: () => void
  /** les dates repliées, avec leur compte : dans le planning de garde, elles ne sont pas la question */ replie?: boolean
}) {
  const [etat, setEtat] = useState<'lit' | 'lu' | 'rien' | 'reseau'>('lu'), [tour, setTour] = useState(0)
  const [ouverte, setOuverte] = useState<string | null>(null), [avant, setAvant] = useState(false), [neuve, setNeuve] = useState(false), [dates, setDates] = useState(!replie)
  const source = calendrierPublic(f.pays), regions = useMemo(() => regionsDe(f.pays, langue()), [f.pays]), pret = !!source && (!regionUtile(f.pays) || !!f.region)
  const courant = useRef(f); courant.current = f
  const changer = useRef(onChange); changer.current = onChange
  // les dates publiques de cette école-là, dès qu'on sait laquelle
  useEffect(() => {
    if (!pret) return setEtat(source ? 'lu' : 'rien')
    let la = true
    if (!courant.current.periodes.some((p) => p.de === 'officiel')) setEtat('lit')
    void officielles(f.pays, f.region, langue()).then((l) => {
      if (!la) return
      setEtat(l.length ? 'lu' : 'rien')
      const n = l.length ? fusionner(courant.current, l, new Date().toISOString()) : null
      if (n && JSON.stringify(n.periodes) !== JSON.stringify(courant.current.periodes)) changer.current(n)
    }, () => la && setEtat('reseau'))
    return () => { la = false }
  }, [f.pays, f.region, pret, source, tour])
  const venir = f.periodes.filter((p) => p.fin > aujourdhui), passees = f.periodes.filter((p) => p.fin <= aujourdhui)
  const vac = venir.filter((p) => p.genre === 'vacances'), croisees = chevauchements(venir)[0], manque = etat !== 'lit' && f.periodes.length > 0 ? trou(f, aujourdhui) : null
  const mois = (n: number) => { const t = new Date(2026, n, 1, 12).toLocaleDateString('fr-FR', { month: 'long' }); return t }
  const cle = (p: Periode) => `${p.debut} ${p.fin} ${p.nom}`
  const annees = [...new Set(venir.map((p) => anneeDuJour(p.debut, f.debut)))]
  const rangee = (p: Periode) => {
    const k = cle(p), on = ouverte === k
    return (
      <div key={k} className="border-b border-trait last:border-b-0">
        <button type="button" aria-expanded={on} onClick={() => (tap(), setNeuve(false), setOuverte(on ? null : k))} className="presse-ligne flex min-h-[56px] w-full items-center gap-3 px-3.5 py-2 text-left">
          <span aria-hidden="true" className={`grid h-9 w-9 shrink-0 place-items-center rounded-[12px] text-[17px] ${p.genre === 'vacances' ? 'bg-creme' : 'bg-fond'}`}>{p.genre === 'vacances' ? '🏖️' : '🏡'}</span>
          <span className="min-w-0 flex-1"><span className="block wrap-break-word text-corps font-semibold leading-snug">{p.nom}</span><span className="block text-note leading-snug text-brume">{direConge(p).replace(/^./, (x) => x.toUpperCase())}{p.genre === 'vacances' && `, reprise le ${direJour(reprise(f, p.fin))}`}{p.de !== 'officiel' && <span className="font-semibold text-teinte-fonce"> · <span>{p.de === 'import' ? 'Importé' : 'À la main'}</span></span>}</span></span>
          <ChevronDown size={16} strokeWidth={2.4} className={`shrink-0 text-pale transition-transform duration-200 ${on ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <Pli ouvert={on}>{on && <Ecrire f={{ ...f, periodes: f.periodes.filter((x) => x !== p) }} p={p} onOk={(x) => (onChange(ecrire(f, x, p)), setOuverte(null))} onRetirer={() => (onChange(ecrire(f, null, p)), setOuverte(null))} />}</Pli>
      </div>
    )
  }
  return (
    <div>
      <div className="groupe shadow-carte">
        <Ligne t="Le pays" v={`${drapeau(f.pays)} ${nomPays(f.pays)}`}>
          <select aria-label="Le pays de son école" className={CHOIX} value={f.pays} onChange={(e) => (select(), setOuverte(null), onChange(changerEcole(f, e.target.value, null)))}>
            {[...new Set([f.pays, ...PAYS_ECOLE])].sort((a, b) => nomPays(a).localeCompare(nomPays(b), locale())).map((c) => <option key={c} value={c}>{`${drapeau(c)} ${nomPays(c)}`}</option>)}
          </select>
        </Ligne>
        {regions.length > 0 ? (
          <Ligne t={motRegion(f.pays)} v={regions.find((r) => r.code === f.region)?.nom ?? (regionUtile(f.pays) ? 'À choisir' : 'Facultatif')} vide={!f.region && regionUtile(f.pays)} libre={!f.region && !regionUtile(f.pays)}>
            <select aria-label={motRegion(f.pays)} className={CHOIX} value={f.region ?? ''} onChange={(e) => (select(), setOuverte(null), onChange(changerEcole(f, f.pays, e.target.value || null)))}>
              <option value="">À choisir</option><OptionsRegion pays={f.pays} />
            </select>
          </Ligne>
        ) : !source && (
          <label className={LIGNE}><span className="shrink-0 text-corps">La région</span><input value={f.region ?? ''} onChange={(e) => onChange({ ...f, region: e.target.value.slice(0, 60) || null })} placeholder="Facultatif" autoComplete="off" enterKeyHint="done" className="min-w-0 flex-1 bg-transparent text-right text-[16px] font-semibold text-teinte-fonce outline-hidden placeholder:font-medium placeholder:text-pale" /></label>
        )}
        {etablissement && <label className={LIGNE}><span className="shrink-0 text-corps">{motEcole(f.pays)}</span><input value={f.etablissement ?? ''} onChange={(e) => onChange({ ...f, etablissement: e.target.value.slice(0, 80) || null })} placeholder="Facultatif" autoComplete="off" autoCapitalize="words" enterKeyHint="done" className="min-w-0 flex-1 bg-transparent text-right text-[16px] font-semibold text-teinte-fonce outline-hidden placeholder:font-medium placeholder:text-pale" /></label>}
        <Ligne t="L’année commence en" v={mois(+f.debut.slice(0, 2) - 1)}>
          <select aria-label="Le mois où commence l’année scolaire" className={CHOIX} value={f.debut.slice(0, 2)} onChange={(e) => (select(), onChange({ ...f, debut: `${e.target.value}-01` }))}>
            {Array.from({ length: 12 }, (_, i) => <option key={i} value={String(i + 1).padStart(2, '0')}>{mois(i)}</option>)}
          </select>
        </Ligne>
      </div>
      {f.pays === 'FR' && /^[ABC]$/.test(f.region ?? '') && <p className="mt-1.5 px-2 text-note leading-snug text-brume">{VILLES_DES_ZONES[f.region as 'A']}</p>}

      {replie && f.periodes.length > 0 && (
        <button type="button" aria-expanded={dates} onClick={() => (tap(), setDates(!dates))} className="presse mt-2.5 flex min-h-11 w-full items-center gap-2 rounded-2xl bg-fond px-3.5 py-2 text-left text-sous font-semibold">
          <span className="min-w-0 flex-1">{vac.length ? `Vacances notées jusqu’au ${direDate(plus(vac[vac.length - 1].fin, -1))} ${vac[vac.length - 1].fin.slice(0, 4)}` : 'Aucune date de vacances à venir'}</span><ChevronDown size={17} strokeWidth={2.5} className={`shrink-0 text-brume transition-transform duration-200 ${dates ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      )}
      <Pli ouvert={dates || !f.periodes.length}>
        {!replie && <Titre>Vacances et jours sans école</Titre>}
        {etat === 'lit' && <p role="status" className="px-1 py-4 text-center text-sous text-brume">On cherche les dates de cette école…</p>}
        {etat === 'reseau' && <Encart ton="peche">Pas de réseau pour lire les dates officielles. <button type="button" onClick={() => (tap(), setTour(tour + 1))} className="presse inline-flex min-h-9 items-center gap-1 font-bold underline"><RotateCcw size={14} strokeWidth={2.6} aria-hidden="true" />Réessayer</button></Encart>}
        {/* jamais les vacances de la France à la place : on dit ce qu'on ne sait pas */}
        {etat === 'rien' && !venir.length && <Encart>{`Nidoo n’a pas les dates officielles pour ce pays (${nomPays(f.pays)}).`} {onImporter ? 'Importe le calendrier de l’école, ou ajoute les vacances ici.' : 'Ajoute ici les vacances de son école.'}</Encart>}
        {!pret && source && <Encart>{f.pays === 'FR' ? 'Choisis la zone : les vacances s’affichent toutes seules.' : 'Encore un choix juste au-dessus, et ses vacances s’affichent toutes seules.'}</Encart>}
        {annees.map((a) => (
          <section key={a} aria-label={`Année scolaire ${direAnnee(a, f.debut)}`} className="mt-3 first:mt-0">
            <h4 className="mb-1.5 px-1 text-note font-semibold text-brume">{`Année scolaire ${direAnnee(a, f.debut)}`}</h4>
            <div className="groupe shadow-carte">{venir.filter((p) => anneeDuJour(p.debut, f.debut) === a).map(rangee)}</div>
          </section>
        ))}
        {croisees && <Encart ton="peche"><AlertTriangle size={15} strokeWidth={2.5} className="-mt-0.5 mr-1.5 inline" aria-hidden="true" />{`Deux vacances se chevauchent : ${croisees[0].nom} (${direConge(croisees[0])}) et ${croisees[1].nom} (${direConge(croisees[1])}).`}</Encart>}
        {manque && !croisees && <Encart>{manque.au ? `Il manque peut-être des vacances entre le ${direDate(manque.du)} et le ${direDate(manque.au)}. Compare avec le calendrier de l’école.` : vac.length ? `Rien n’est noté après le ${direDate(plus(manque.du, -1))}. Compare avec le calendrier de l’école.` : 'Aucunes vacances à venir. Compare avec le calendrier de l’école.'}</Encart>}
        {venir.some((p) => p.de === 'officiel') && <p className="mt-2 px-1 text-note leading-snug text-brume text-pretty">{source === 'france' ? 'Dates du calendrier officiel de l’Éducation nationale, relues chaque semaine.' : 'Dates d’OpenHolidays, une base ouverte relue chaque semaine. Compare-les avec le calendrier de l’école.'}</p>}

        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-expanded={neuve} onClick={() => (tap(), setOuverte(null), setNeuve(!neuve))} className="presse flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce"><Plus size={17} strokeWidth={2.6} aria-hidden="true" />Ajouter des dates</button>
          {onImporter && <button type="button" onClick={() => (tap(), onImporter())} className="presse flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce"><FileUp size={17} strokeWidth={2.4} aria-hidden="true" />Importer</button>}
        </div>
        <Pli ouvert={neuve}>{neuve && <div className="mt-2.5 rounded-groupe bg-carte shadow-carte"><Ecrire f={f} onOk={(x) => (onChange(ecrire(f, x)), setNeuve(false), success())} aujourdhui={aujourdhui} /></div>}</Pli>
        {passees.length > 0 && (
          <>
            <button type="button" aria-expanded={avant} onClick={() => (tap(), setAvant(!avant))} className="presse mt-2 flex min-h-11 items-center gap-1 px-1 text-sous font-semibold text-brume">{avant ? 'Masquer les dates passées' : 'Voir les dates passées'}<ChevronDown size={15} strokeWidth={2.6} className={`transition-transform duration-200 ${avant ? 'rotate-180' : ''}`} aria-hidden="true" /></button>
            <Pli ouvert={avant}><div className="groupe shadow-carte">{passees.map(rangee)}</div></Pli>
          </>
        )}
      </Pli>
      <span className="sr-only" aria-live="polite">{etat === 'lu' && vac.length ? `Les vacances ${elideDe(prenom)} sont affichées` : ''}</span>
    </div>
  )
}

/** Une période, à la main : son nom, son premier et son dernier jour sans école (pas celui de la reprise, qui se confond). */
function Ecrire({ f, p, aujourdhui, onOk, onRetirer }: { f: Pick<FicheEcole, 'jours' | 'periodes'>; p?: Periode; aujourdhui?: string; onOk: (x: Omit<Periode, 'de'>) => void; onRetirer?: () => void }) {
  const [nom, setNom] = useState(p?.nom ?? ''), [du, setDu] = useState(p?.debut ?? ''), [au, setAu] = useState(p ? plus(p.fin, -1) : ''), [genre, setGenre] = useState<Periode['genre']>(p?.genre ?? 'vacances')
  const [vu, setVu] = useState(false)
  const souci = !estJour(du) ? 'Choisis le premier jour sans école.' : !estJour(au) ? 'Choisis le dernier jour sans école.' : au < du ? 'Le dernier jour est avant le premier.' : ecart(du, au) > 149 ? 'Cinq mois au plus : vérifie les dates.' : ''
  const date = (t: string, v: string, set: (j: string) => void, min?: string) => (
    <label className="presse relative block min-w-0 rounded-[14px] bg-fond px-3 py-2"><span className="block text-note text-brume">{t}</span><b className="block text-sous leading-tight">{estJour(v) ? `${direDate(v)} ${v.slice(0, 4)}` : 'Choisir'}</b>
      <input type="date" aria-label={t} value={v} min={min} onChange={(e) => { if (e.target.value) { select(); set(e.target.value) } }} onClick={(e) => { try { e.currentTarget.showPicker?.() } catch { /* déjà ouvert */ } }} className="absolute inset-0 h-full w-full opacity-0" /></label>
  )
  return (
    <div className="px-3.5 pb-3.5 pt-1">
      <div role="radiogroup" aria-label="Ce que c’est" className="mt-1.5 grid grid-cols-2 gap-2">
        {([['vacances', '🏖️', 'Vacances'], ['ferme', '🏡', 'Jour sans école']] as const).map(([k, e, t]) => <button key={k} type="button" role="radio" aria-checked={genre === k} onClick={() => (select(), setGenre(k))} className={`presse min-h-11 rounded-[14px] px-2 text-sous font-semibold ${genre === k ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.5px_var(--color-teinte)]' : 'bg-fond text-encre'}`}><span aria-hidden="true">{e}</span> {t}</button>)}
      </div>
      <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={80} placeholder={genre === 'vacances' ? 'Vacances de printemps' : 'Journée pédagogique'} aria-label="Le nom" autoComplete="off" enterKeyHint="done" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="champ mt-2" />
      <div className="mt-2 grid grid-cols-2 gap-2">{date('Premier jour', du, (j) => { setDu(j); if (!au || au < j) setAu(j) }, p ? undefined : aujourdhui && `${+aujourdhui.slice(0, 4) - 1}-01-01`)}{date('Dernier jour', au, setAu, du || undefined)}</div>
      {estJour(du) && estJour(au) && au >= du && <p className="mt-2 text-note text-brume">{`Reprise le ${direJour(reprise(f, plus(au, 1)))}`}</p>}
      {vu && souci && <p role="alert" className="mt-2 text-note font-semibold text-peche-fonce">{souci}</p>}
      <div className="mt-3 flex items-center gap-2">
        {onRetirer && <button type="button" onClick={() => (tap(), onRetirer())} className="presse flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sous font-bold text-rouge"><Trash2 size={16} strokeWidth={2.4} aria-hidden="true" />Retirer</button>}
        <button type="button" onClick={() => (tap(), souci ? setVu(true) : onOk({ nom: nom.trim() || (genre === 'vacances' ? 'Vacances' : 'Jour sans école'), debut: du, fin: plus(au, 1), genre }))} className="presse ml-auto flex min-h-11 items-center gap-1.5 rounded-full bg-teinte px-5 text-sous font-bold text-white"><Check size={16} strokeWidth={3} aria-hidden="true" />{p ? 'Garder' : 'Ajouter'}</button>
      </div>
    </div>
  )
}

// ───── Importer, puis relire ─────
const SOUCIS: Record<string, string> = {
  'pas-calendrier': 'Ce fichier n’est pas un calendrier. Essaie un fichier .ics, un PDF ou une photo.', gros: 'Ce fichier est trop lourd. Essaie une capture d’écran.', document: 'Impossible de lire ce fichier. Essaie une photo ou une capture d’écran.',
  verrou: 'Ce PDF est fermé par un mot de passe. Fais une capture d’écran.', vide: 'Aucune date trouvée. Essaie une photo plus nette, ou ajoute les vacances à la main.', reseau: 'Il faut un peu de réseau la première fois. Réessaie dans un instant.', refuse: 'Nidoo n’a pas accès à ton calendrier. Autorise-le dans les réglages de ton iPhone.',
}
type Agenda = { liste: () => Promise<{ id: string; nom: string; compte: string }[]>; lire: (id: string, nom: string) => Promise<string> }
/** Un fichier, une photo, un texte collé, ou un calendrier du téléphone (`agenda` : dans l'appli seulement) ; puis la liste à relire. Rien n'est
 *  gardé avant « Ajouter ». */
export function ImporterEcole({ f, aujourdhui, agenda, onFini }: { f: FicheEcole; aujourdhui: string; agenda?: Agenda; onFini: (f: FicheEcole | null) => void }) {
  const [lit, setLit] = useState(false), [erreur, setErreur] = useState(''), [lues, setLues] = useState<(PeriodeLue & { oui: boolean })[] | null>(null), [colle, setColle] = useState(false), [texte, setTexte] = useState('')
  const [agendas, setAgendas] = useState<{ id: string; nom: string; compte: string }[] | null>(null)
  const champ = useRef<HTMLInputElement>(null)
  const deja = (p: PeriodeLue) => f.periodes.some((x) => x.debut === p.debut && x.fin === p.fin)
  const faire = async (lire: () => Promise<PeriodeLue[]>) => {
    setErreur(''); setLit(true)
    try {
      const l = (await lire()).filter((p) => p.fin > plus(aujourdhui, -200))
      if (!l.length) throw new Error('vide')
      success(); setLues(l.map((p) => ({ ...p, oui: p.sur && !deja(p) })))
    } catch (e) { setErreur(SOUCIS[(e as Error)?.message] ?? SOUCIS.document) } finally { setLit(false) }
  }
  const depuisTexte = async (t: string) => (await import('../lib/lirePeriodes')).lirePeriodes(t, { aujourdhui, debut: f.debut, pays: f.pays })
  const depuisIcs = async (t: string) => (await import('../lib/lirePeriodes')).lirePeriodesIcs(t)
  const fichier = (x: File | undefined) => x && void faire(async () => {
    if (/\.ics$/i.test(x.name) || x.type === 'text/calendar') { if (x.size > 3_000_000) throw new Error('gros'); return depuisIcs(await x.text()) }
    if (/^text\//.test(x.type) || /\.(?:txt|csv)$/i.test(x.name)) { const t = await x.text(); return t.includes('BEGIN:VCALENDAR') ? depuisIcs(t) : depuisTexte(t) }
    const { preparerDocument } = await import('../lib/documentALire'), d = await preparerDocument(x, 1800)
    return depuisTexte(await (await import('../lib/lecture/lecteur')).lireTexteIci(d.doc.fichier!))
  })
  if (lues) {
    const garde = lues.filter((p) => p.oui)
    return (
      <div>
        <p className="mb-3 px-1 text-sous leading-snug text-brume text-pretty">Coche ce qui ferme son école. Compare les dates avec le document avant de les ajouter.</p>
        <div className="groupe shadow-carte">
          {lues.map((p, i) => { const d = deja(p); return (
            <button key={i} type="button" role="checkbox" aria-checked={p.oui} disabled={d} onClick={() => (select(), setLues(lues.map((x, k) => (k === i ? { ...x, oui: !x.oui } : x))))} className="presse-ligne flex min-h-[56px] w-full items-center gap-3 border-b border-trait px-3.5 py-2 text-left last:border-b-0 disabled:opacity-55">
              <span aria-hidden="true" className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full ${p.oui ? 'anim-pop bg-teinte text-white' : 'shadow-[inset_0_0_0_2px_#CFCBDA]'}`}>{p.oui && <Check size={15} strokeWidth={3.2} />}</span>
              <span className="min-w-0 flex-1"><span className="block wrap-break-word text-corps font-semibold leading-snug" translate="no">{p.nom}</span><span className="block text-note text-brume">{`${direConge(p).replace(/^./, (x) => x.toUpperCase())} ${plus(p.fin, -1).slice(0, 4)}`}</span></span>
              {d && <span className="shrink-0 rounded-full bg-fond px-2 py-0.5 text-mini font-semibold text-brume">Déjà là</span>}
            </button>) })}
        </div>
        <button type="button" disabled={!garde.length} onClick={() => { const r = ajouter(f, garde.map(({ sur: _s, oui: _o, ...p }) => ({ ...p, de: 'import' }))); success(); onFini(r.fiche) }} className="presse mt-4 flex min-h-[50px] w-full items-center justify-center rounded-full bg-teinte px-5 text-corps font-bold text-white disabled:opacity-45">{garde.length > 1 ? `Ajouter ${garde.length} périodes` : garde.length ? 'Ajouter cette période' : 'Rien de coché'}</button>
        <button type="button" onClick={() => (tap(), setLues(null))} className="presse mt-1 min-h-11 w-full text-sous font-semibold text-brume">Lire autre chose</button>
      </div>
    )
  }
  const Choix = ({ icone, t, dit, onClick }: { icone: ReactNode; t: string; dit: string; onClick: () => void }) => <button type="button" disabled={lit} onClick={() => (tap(), onClick())} className="presse-ligne flex min-h-[62px] w-full items-center gap-3 border-b border-trait px-3.5 py-2.5 text-left last:border-b-0"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-teinte-doux text-teinte-fonce" aria-hidden="true">{icone}</span><span className="min-w-0 flex-1"><b className="block text-corps font-semibold leading-tight">{t}</b><span className="mt-0.5 block text-note leading-snug text-brume">{dit}</span></span></button>
  return (
    <div>
      <p className="mb-3 px-1 text-sous leading-snug text-brume text-pretty">Donne le calendrier de l’école : Nidoo y cherche les vacances, et tu vérifies avant de les ajouter.</p>
      {erreur && <p role="alert" className="mb-3 rounded-2xl bg-peche-doux px-3.5 py-2.5 text-sous leading-snug text-peche-fonce">{erreur}</p>}
      <div className="groupe shadow-carte" aria-busy={lit || undefined}>
        {Choix({ icone: <FileUp size={19} strokeWidth={2.3} />, t: lit ? 'Lecture en cours…' : 'Un fichier ou une photo', dit: 'PDF, capture d’écran ou fichier .ics', onClick: () => champ.current?.click() })}
        {agenda && Choix({ icone: <CalendarSync size={19} strokeWidth={2.3} />, t: 'Un calendrier de mon téléphone', dit: 'Apple, Google ou Outlook', onClick: () => void agenda.liste().then((l) => (l.length ? setAgendas(agendas ? null : l) : setErreur(SOUCIS.vide)), () => setErreur(SOUCIS.refuse)) })}
        {Choix({ icone: <ClipboardPaste size={19} strokeWidth={2.3} />, t: 'Un texte copié', dit: 'Depuis un message ou le site de l’école', onClick: () => setColle(!colle) })}
      </div>
      <input ref={champ} type="file" accept=".ics,text/calendar,application/pdf,image/*,text/plain" className="hidden" onChange={(e) => { fichier(e.target.files?.[0]); e.target.value = '' }} />
      <Pli ouvert={!!agendas}>{agendas && <div className="groupe mt-3 shadow-carte">{agendas.map((c) => <button key={c.id} type="button" disabled={lit} onClick={() => (tap(), void faire(async () => depuisIcs(await agenda!.lire(c.id, c.nom))))} className="presse-ligne flex min-h-[52px] w-full items-center gap-2 border-b border-trait px-3.5 text-left last:border-b-0"><span className="min-w-0 flex-1 wrap-break-word text-corps font-semibold" translate="no">{c.nom}</span><span className="shrink-0 text-note text-brume" translate="no">{c.compte}</span></button>)}</div>}</Pli>
      <Pli ouvert={colle}>{colle && <div className="mt-3"><textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={5} maxLength={20000} aria-label="Le texte du calendrier" placeholder="Vacances de Noël : du 19 décembre au 3 janvier…" className="champ w-full resize-none leading-snug" /><button type="button" disabled={!texte.trim() || lit} onClick={() => void faire(() => (texte.includes('BEGIN:VCALENDAR') ? depuisIcs(texte) : depuisTexte(texte)))} className="presse mt-2 flex min-h-11 w-full items-center justify-center rounded-full bg-teinte px-5 text-sous font-bold text-white disabled:opacity-45">Chercher les vacances</button></div>}</Pli>
    </div>
  )
}

// ───── Le calendrier a changé, le planning validé non ─────
/** « 6 nuits changeraient de maison, à partir du 10 avril », et les vacances concernées. */
export function CeQueCaChange({ x, e }: { /** à nommer, s'ils sont plusieurs */ x?: { fiche: { prenom: string } }; e: EcartGarde }) {
  const l = (e.contenu.ecole?.periodes ?? []).filter((p) => e.noms.includes(p.nom)).slice(0, 4)
  return (
    <div className="mt-2 rounded-2xl bg-creme px-3.5 py-3 text-sous leading-snug first:mt-0">
      {x && <b className="block">{x.fiche.prenom}</b>}
      <p>{e.nuits.length > 1 ? `${e.nuits.length} nuits changeraient de maison, à partir du ${direDate(e.nuits[0])}.` : e.nuits.length ? `1 nuit changerait de maison, à partir du ${direDate(e.nuits[0])}.` : 'Aucune nuit ne changerait de maison, seulement l’heure ou le lieu de certains relais.'}</p>
      {l.length > 0 && <ul className="mt-1.5 text-note text-brume">{l.map((p) => <li key={p.debut}>{`${p.nom} : ${direConge(p)}`}</li>)}</ul>}
    </div>
  )
}
