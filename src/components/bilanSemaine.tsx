// « La semaine de la famille » (Elisa, 26 déc.) : le dimanche soir, en arrivant sur l'appli, une petite carte au milieu de
// l'écran fait le point. Une chose par page (nos souvenirs, les tâches qui restent, où dort l'enfant, les nuits du bébé, la
// semaine qui vient), et rien d'écrit pour dire qu'il y a une suite : des cartes dépassent dessous, des points, une flèche ;
// on touche ou on glisse. Mochi change de pose à chaque page. Une page sans rien à dire n'existe pas.
import { initialesJours } from '../langues/parole'
import { ArrowRight, Check, ChevronRight, MoveRight, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { tachePourMoi, assignes } from '../lib/ajoutTache'
import { accesDe, quiVoitTache } from '../lib/accesTaches'
import { aVenir, direSemaine, lundiDuBilan, memesNuits, nuitsChez, plusCalme, quiVeille, rangerTaches, sejoursDeLaSemaine, septNuits, soirDuBilan, type Sejour } from '../lib/bilanSemaine'
import { gardeDe, heureDeux, nomsDe, type Deux } from '../lib/deuxMaisons'
import { direLieu } from '../lib/deuxMots'
import { animationsCalmes, bravo, petille } from '../lib/fete'
import { autreCote, direDate, direHeure, direJour, jourDe, nuit as nuitChez, ouEnEst, plus, quand, type Garde } from '../lib/garde'
import { select, success, tap } from '../lib/haptic'
import { dansJours, heureDite } from '../lib/joursAccueil'
import { personneDe, Tete } from './quiVeille'
import { enSolo, etatNuit, heureDe, nuitConcernee, parentsPartis, type ReglageNuits } from '../lib/nuits'
import { cleSemaine, laSemaine, type Semaine } from '../lib/semaine'
import { useHome } from '../lib/store'
import { useSynchro } from '../lib/synchro'
import { tachesAFaire } from '../lib/tachesRepetees'
import type { FamEvent, ListItem, Member } from '../lib/types'
import { useDeux } from '../lib/useDeux'
import { finDe, joursEnPlus, nextOccurrence } from '../lib/util'
import { estFete } from '../lib/fetes'
import { marquerMoment, momentVu } from './carteDuMoment'
import { echeanceDite, heureCourte } from './choixEcheance'
import { SigneTache } from './choixQui'
import { autreMaison } from './deuxMaisons'
import { de, estBebe, lireNuit, prenomBebe, useAilleurs, useMaintenant, useNuits } from './nuits'
import { FeuilleDate } from './pileMaison'
import { EventIcon } from './sheets'
import { Art, Avatar, Nombre } from './ui'
import './bilanSemaine.css'

const LETTRES = initialesJours
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const prenom = (m: Pick<Member, 'display_name'> | undefined) => m?.display_name.split(' ')[0] ?? 'l’autre'

// ───── Ce qu'il y a à dire ─────

type Nuitee = { bebe: Member; r: ReglageNuits; now: Date; passees: ReturnType<typeof septNuits>; /** la nuit de ce soir, ou celle en cours */ soir: string }
export type PageBilan =
  | { k: 'souvenirs'; cle: string; s: Semaine }
  | { k: 'taches'; cle: string; /** cochées cette semaine */ faites: number }
  | { k: 'garde'; cle: string; x: Deux; g: Garde; tous: Deux[] }
  | { k: 'nuits'; cle: string; n: Nuitee }
  | { k: 'avenir'; cle: string; l: { e: FamEvent; at: Date }[] }
  | { k: 'calme'; cle: string }

/** Les pages de cette semaine-ci, dans l'ordre. Le planning d'un enfant et les nuits d'un bébé ne sortent pas de ceux qui les
 *  voient déjà (useDeux, useNuits). */
export function useBilan(): { pages: PageBilan[]; lundi: string } {
  const { state } = useHome()
  const now = useMaintenant()
  const { liste } = useDeux()
  const { nuits } = useNuits()
  const lundi = lundiDuBilan(now)
  const { me, members, items, events, weekly } = state
  // (seulement quand un bébé ou une date peut changer : pas à chaque demi-minute)
  const minute = Math.floor(now.getTime() / 60000)
  const pages = useMemo(() => {
    const l: PageBilan[] = []
    const s = laSemaine(state, now)
    if (s.total) l.push({ k: 'souvenirs', cle: 'souvenirs', s })
    // (la base compte les tâches faites depuis lundi : le lundi matin, elle est déjà repartie de zéro)
    const faites = now.getDay() === 0 ? weekly.counts.missions : 0
    if (tachesAFaire(items).length || faites) l.push({ k: 'taches', cle: 'taches', faites })
    const reglees = liste.flatMap((x) => { const g = gardeDe(x); return g && x.enfant && members.some((m) => m.id === x.enfant) ? [{ x, g }] : [] })
    for (const { x, g, tous } of memesNuits(reglees, lundi).slice(0, 2)) l.push({ k: 'garde', cle: `garde ${x.id}`, x, g, tous })
    for (const bebe of members.filter(estBebe)) {
      const n = lireNuit(nuits, bebe.id, now)
      if (!n.r || parentsPartis(n.r, members).length || !n.r.parents.includes(me.id)) continue
      const passees = septNuits(n.base!, n.changements, n.reveils, n.now)
      // (un parent seul : pas de tour à annoncer ; sans réveil noté, il n'y a rien à dire)
      if (enSolo(n.r) && passees.every((x) => x.n === null)) continue
      l.push({ k: 'nuits', cle: `nuits ${bebe.id}`, n: { bebe, r: n.r, now: n.now, passees, soir: nuitConcernee(n.r, n.now).cle } })
    }
    const bientot = aVenir(events.filter((e) => !estFete(e)).map((e) => { const at = nextOccurrence(e); return { e, at, fin: joursEnPlus(e) ? new Date(finDe(e, at).getTime() + 86400000) : at } }), lundi, now)
    if (bientot.length) l.push({ k: 'avenir', cle: 'avenir', l: bientot })
    return l
  }, [state, liste, nuits, lundi, minute]) // eslint-disable-line react-hooks/exhaustive-deps
  return { pages, lundi }
}

/** Le dimanche soir, une fois par semaine, à l'arrivée sur l'accueil (au lancement, ou quand on revient dans l'appli) : jamais
 *  par-dessus autre chose, ni au milieu de ce qu'on fait. `libre` : rien d'autre à l'écran. `occupe` : on a ouvert quelque chose. */
export function useArriveeDuDimanche({ pret, libre, occupe, ouvrir }: { pret: boolean; libre: boolean; occupe: boolean; ouvrir: () => void }) {
  const synchro = useSynchro()
  const attend = useRef(true)
  const depuis = useRef(0)
  const [arrivee, setArrivee] = useState(0)
  const faire = useRef(ouvrir)
  faire.current = ouvrir
  useEffect(() => {
    const f = () => { if (document.visibilityState === 'visible') { attend.current = true; depuis.current = 0; setArrivee((n) => n + 1) } }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  useEffect(() => {
    // on a touché autre chose en arrivant : ce sera pour la prochaine fois
    if (occupe) { attend.current = false; return }
    if (!libre) return
    if (!depuis.current) depuis.current = Date.now()
    if (!attend.current || !pret || !(synchro.fraiche || synchro.echec) || !soirDuBilan() || momentVu('bilan') === cleSemaine()) return
    if (Date.now() - depuis.current > ARRIVEE) { attend.current = false; return }
    const t = window.setTimeout(() => { attend.current = false; faire.current() }, 700)
    return () => window.clearTimeout(t)
  }, [pret, libre, occupe, arrivee, synchro.fraiche, synchro.echec])
}
/** Passé ce délai, on est déjà en train de faire autre chose. */
const ARRIVEE = 12_000

// ───── La carte ─────

const POSES: Record<PageBilan['k'], string> = { souvenirs: 'mochi-photo', taches: 'accueil/mochi-crayon', garde: 'accueil/mochi-assis', nuits: 'accueil/mochi-dort', avenir: 'accueil/mochi-etoile', calme: 'accueil/mochi-coeur' }
/** Rien à raconter, mais on a touché la notification : la carte le dit, simplement. */
const CALME: PageBilan[] = [{ k: 'calme', cle: 'calme' }]

/** Les tâches toutes faites : Mochi saute de joie (aussi quand on vient de cocher la dernière). */
const FETE = 'accueil/mochi-confettis'

export type VersBilan = { onFil: () => void; onTaches: (id?: string) => void; onDeux: (enfant: string) => void; onNuits: (bebe: string) => void; onEvenement: (e: FamEvent, at: Date) => void; onAgenda: () => void }

export function BilanSemaine({ pages: recues, lundi, onClose, ...vers }: { pages: PageBilan[]; lundi: string; onClose: () => void } & VersBilan) {
  const pages = recues.length ? recues : CALME
  const id = useId()
  const cadre = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const [ici, setIci] = useState(0)
  const n = pages.length, i = Math.min(ici, n - 1), fin = i === n - 1, page = pages[i]
  useEffect(() => {
    marquerMoment('semaine', cleSemaine())
    if (soirDuBilan()) marquerMoment('bilan', cleSemaine())
    cadre.current?.focus({ preventScroll: true })
    // (toutes ses poses tout de suite : à la page suivante, il est déjà là)
    for (const x of [...pages.map((p) => POSES[p.k]), FETE]) new Image().src = `./art/${x}.webp`
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // une page arrive (les nuits viennent d'être lues) : celle qu'on regarde ne bouge pas
  const vue = useRef(page.cle)
  const cles = pages.map((p) => p.cle).join('|')
  useLayoutEffect(() => {
    const r = rail.current, k = pages.findIndex((p) => p.cle === vue.current)
    if (r && k >= 0 && k !== Math.round(r.scrollLeft / Math.max(1, r.clientWidth))) { r.scrollTo({ left: k * r.clientWidth, behavior: 'instant' as ScrollBehavior }); setIci(k) }
  }, [cles]) // eslint-disable-line react-hooks/exhaustive-deps
  const aller = (k: number) => {
    const r = rail.current
    if (!r || k < 0 || k >= n) return
    r.scrollTo({ left: k * r.clientWidth, behavior: animationsCalmes() ? ('instant' as ScrollBehavior) : 'smooth' })
  }
  const suivant = () => {
    if (!fin) return (tap(), aller(i + 1))
    success()
    onClose()
  }
  const touches = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return onClose()
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); aller(i + (e.key === 'ArrowRight' ? 1 : -1)) }
  }
  const part = (f: () => void) => () => (tap(), f())
  const { state } = useHome()
  const pose = page.k === 'taches' && !tachesAFaire(state.items).length ? FETE : POSES[page.k]
  return createPortal(
    <div data-sortie="carte" ref={cadre} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className="bilan outline-hidden" onKeyDown={touches}>
      <div className="bilan-voile anim-fondu" aria-hidden="true" onClick={onClose} />
      <div className="bilan-pile" style={{ ['--reste' as string]: Math.min(2, n - 1 - i) }}>
        <h2 id={id} className="sr-only">La semaine de la famille</h2>
        <img key={page.cle + pose} src={`./art/${pose}.webp`} alt="" draggable={false} className="bilan-mochi" />
        <span className="bilan-dos bilan-dos-2" aria-hidden="true" />
        <span className="bilan-dos bilan-dos-1" aria-hidden="true" />
        <div className="bilan-carte">
          <button type="button" onClick={part(onClose)} aria-label="Fermer" className="bilan-croix presse"><X size={19} strokeWidth={2.6} aria-hidden="true" /></button>
          <div
            ref={rail}
            className="bilan-rail no-bar"
            onScroll={(e) => {
              const r = e.currentTarget, k = Math.round(r.scrollLeft / Math.max(1, r.clientWidth))
              if (k === ici || !pages[k]) return
              vue.current = pages[k].cle
              select()
              setIci(k)
            }}
          >
            {pages.map((p, k) => (
              <section key={p.cle} className="bilan-page no-bar" aria-hidden={k !== i || undefined} {...(k === i ? {} : { inert: '' })}>
                {p.k === 'souvenirs' ? <Souvenirs s={p.s} lundi={lundi} onFil={part(vers.onFil)} />
                  : p.k === 'taches' ? <Taches faites={p.faites} onTaches={(x) => part(() => vers.onTaches(x))()} />
                    : p.k === 'garde' ? <Gardes p={p} lundi={lundi} onDeux={part(() => vers.onDeux(p.x.enfant!))} />
                      : p.k === 'nuits' ? <Nuits n={p.n} onNuits={part(() => vers.onNuits(p.n.bebe.id))} />
                        : p.k === 'calme' ? <Titre sous="Et si tu donnais des nouvelles ?" vers={part(vers.onFil)} dit="Une semaine toute calme. Voir le fil">Une semaine toute calme</Titre>
                          : <Avenir l={p.l} onEvenement={(e, at) => part(() => vers.onEvenement(e, at))()} onAgenda={part(vers.onAgenda)} />}
              </section>
            ))}
          </div>
          <div className="bilan-bas">
            {n > 1 && <span className="bilan-points" aria-hidden="true">{pages.map((p, k) => <i key={p.cle} data-ici={k === i || undefined} />)}</span>}
            <span className="sr-only" role="status">{n > 1 ? `Page ${i + 1} sur ${n}` : ''}</span>
            <button type="button" onClick={suivant} aria-label={fin ? 'Terminer' : 'Page suivante'} className="bilan-suite presse">
              <span key={fin ? 'fin' : 'suite'} className="icone-saute">{fin ? <Check size={25} strokeWidth={3} aria-hidden="true" /> : <ArrowRight size={25} strokeWidth={2.7} aria-hidden="true" />}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Le titre d'une page ; touché, il mène à l'endroit dont elle parle. */
function Titre({ children, sous, vers, dit }: { children: ReactNode; sous?: ReactNode; vers?: () => void; dit?: string }) {
  const t = <><span className="bilan-titre">{children}{vers && <ChevronRight size={20} strokeWidth={2.8} className="bilan-fleche" aria-hidden="true" />}</span>{sous && <span className="bilan-sous">{sous}</span>}</>
  return vers ? <button type="button" onClick={vers} aria-label={dit} className="bilan-tete presse">{t}</button> : <div className="bilan-tete">{t}</div>
}

// ───── Ce qu'on a vécu ─────
function Souvenirs({ s, lundi, onFil }: { s: Semaine; lundi: string; onFil: () => void }) {
  const { state } = useHome()
  const chiffres = [
    { n: s.photos, un: 'photo', des: 'photos', art: 'picto-photo' },
    { n: s.calins, un: 'câlin', des: 'câlins', art: 'geste-calin' },
    { n: s.nouvelles, un: 'nouvelle', des: 'nouvelles', art: 'picto-bulle' },
    { n: s.dessins, un: 'dessin', des: 'dessins', art: 'geste-mot' },
  ].filter((c) => c.n > 0)
  const qui = s.actifs.map((x) => state.members.find((m) => m.id === x)).filter((m): m is Member => !!m)
  const photos = s.images.slice(0, 3)
  return (
    <>
      <Titre sous={direSemaine(lundi)} vers={onFil} dit="Notre semaine. Voir le fil">{state.members.length > 1 ? 'Notre semaine' : 'Ma semaine'}</Titre>
      {photos.length > 0 && <button type="button" onClick={onFil} aria-label="Voir les photos dans le fil" className="bilan-photos presse" data-n={photos.length}>{photos.map((u) => <img key={u} src={u} alt="" draggable={false} />)}</button>}
      <div className="bilan-chiffres" data-grand={!photos.length || undefined}>
        {chiffres.map((c) => <span key={c.art}><Art name={c.art} size={photos.length ? 30 : 46} /><b>{c.n}</b><small>{c.n > 1 ? c.des : c.un}</small></span>)}
      </div>
      {!photos.length && qui.length > 1 && <span className="bilan-tetes" role="img" aria-label={`Ils ont donné des nouvelles : ${qui.map((m) => (m.id === state.me.id ? 'toi' : m.display_name)).join(', ')}`}>{qui.slice(0, 6).map((m) => <Avatar key={m.id} m={m} size={44} />)}</span>}
    </>
  )
}

// ───── Les tâches qui restent ─────
/** Quatre au plus : celles qui pressent d'abord. On les coche d'ici ; cochée, elle reste là, barrée, et se décoche. */
function Taches({ faites, onTaches }: { faites: number; onTaches: (id?: string) => void }) {
  const { state, run } = useHome()
  const { me, members, items } = state
  const [cochees, setCochees] = useState<ReadonlySet<string>>(new Set())
  const reste = tachesAFaire(items)
  const lignes = rangerTaches(items.filter((t) => t.kind === 'tache' && (cochees.has(t.id) || reste.includes(t))), (t) => tachePourMoi(t, me.id)).slice(0, 4)
  const plusLoin = reste.filter((t) => !lignes.includes(t)).length
  const cocher = (t: ListItem, rond: Element) => {
    const done = !t.done
    tap()
    if (done) (reste.length === 1 ? bravo : petille)(rond)
    setCochees((s) => new Set([...s, t.id]))
    void run((a) => a.toggleItem(t, me.id), undefined, (st) => ({ ...st, items: st.items.map((x) => (x.id === t.id ? { ...x, done, done_by: done ? st.me.id : null } : x)) }))
  }
  const dejaFaites = faites > 0 && <><Check size={15} strokeWidth={3.4} className="text-vert-fonce" aria-hidden="true" />{faites} {faites > 1 ? 'faites' : 'faite'} cette semaine</>
  if (!lignes.length)
    return (
      <>
        <Titre sous={dejaFaites}>Tout est fait</Titre>
        <Art name="picto-bravo" size={132} className="m-auto" />
      </>
    )
  return (
    <>
      <Titre sous={dejaFaites} vers={() => onTaches()} dit={`${reste.length ? `Il reste ${reste.length} tâche${reste.length > 1 ? 's' : ''}` : 'Tout est fait'}. Voir les tâches`}>{reste.length ? <span>Il reste <Nombre n={reste.length} /> tâche{reste.length > 1 ? 's' : ''}</span> : 'Tout est fait'}</Titre>
      <ul className="bilan-liste" data-peu={lignes.length < 3 || undefined}>
        {lignes.map((t) => {
          const pour = t.echeance ? echeanceDite(t.echeance) : null
          const gens = assignes(t).map((x) => members.find((m) => m.id === x)).filter((m): m is Member => !!m)
          return (
            <li key={t.id}>
              <button type="button" role="checkbox" aria-checked={t.done} aria-label={t.title} onClick={(e) => cocher(t, e.currentTarget)} className="presse grid h-11 w-10 shrink-0 place-items-center">
                <span className={`grid h-[26px] w-[26px] place-items-center rounded-full transition-colors duration-200 ${t.done ? 'coche-saut bg-vert text-white' : 'shadow-[inset_0_0_0_2px_#CFC9DC]'}`}>{t.done && <Check size={15} strokeWidth={3.4} aria-hidden="true" />}</span>
              </button>
              <button type="button" onClick={() => onTaches(t.id)} aria-label={`Ouvrir : ${t.title}`} className="presse flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left">
                <span className="min-w-0 flex-1">
                  <span className={`line-clamp-2 text-sous font-bold leading-snug transition-colors duration-300 ${t.done ? 'text-brume' : ''}`}><span className={`trait-barre ${t.done ? 'trait-barre-mis' : ''}`}>{t.title}</span></span>
                  {pour && !t.done && <span className={`block text-note leading-snug ${pour.presse ? 'echeance-presse' : 'text-brume'}`} data-retard={pour.retard}>{pour.texte}{t.heure && ` · ${heureCourte(t.heure)}`}</span>}
                </span>
                {!t.done && <SigneTache pour={gens} voient={quiVoitTache(t, members)} acces={accesDe(t)} taille={26} />}
              </button>
            </li>
          )
        })}
      </ul>
      {plusLoin > 0 && <button type="button" onClick={() => onTaches()} className="bilan-autres presse">et {plusLoin} {plusLoin > 1 ? 'autres' : 'autre'}</button>}
    </>
  )
}

// ───── Où dort l'enfant ─────
/** Deux semaines, une pastille par séjour : la maison violette est la mienne, la verte est l'autre (les mêmes partout). */
function Gardes({ p, lundi, onDeux }: { p: Extract<PageBilan, { k: 'garde' }>; lundi: string; onDeux: () => void }) {
  const { state } = useHome()
  const ici_ = useMaintenant()
  const { x, g, tous } = p, now = heureDeux(x, ici_), moi = x.cote, auj = jourDe(now)
  const mienne = `maison-${state.family.house_type}`, sienne = autreMaison(state.family.house_type)
  const noms = nomsDe(tous.map((y) => y.fiche))
  const semaine = [lundi, plus(lundi, 7)].map((l) => ({ l, s: sejoursDeLaSemaine(g, l) }))
  const prochain = ouEnEst(g, now).prochain
  // « Noé rejoint Papa, à l'école », « Noé et Léa te rejoignent, chez Papa »
  const lieu = prochain ? direLieu(g.rythme, prochain.lieu, { moi, autre: x.autre }) : '', arrive = prochain?.vers === moi, verbe = tous.length > 1 ? 'rejoignent' : 'rejoint'
  const rejoint = `${noms} ${arrive ? `te ${verbe}` : `${verbe} ${x.autre}`}${lieu && lieu !== (arrive ? 'chez toi' : `chez ${x.autre}`) ? `, ${lieu}` : ''}`
  const nuitees = (n: number) => `${n} nuit${n > 1 ? 's' : ''}`
  const dit = (s: Sejour[]) => `${nuitees(nuitsChez(s, moi))} chez toi, ${nuitees(nuitsChez(s, autreCote(moi)))} chez ${x.autre}`
  return (
    <>
      <Titre sous="D’une maison à l’autre" vers={onDeux} dit={`${noms}, d’une maison à l’autre. Voir le planning`}>{noms}</Titre>
      <div className="deux bilan-semaines">
        {semaine.map(({ l, s }, k) => (
          <div key={l} role="img" aria-label={`${k ? 'La semaine qui vient' : 'Cette semaine'} : ${dit(s)}`}>
            <p className="bilan-mot">{k ? 'La semaine qui vient' : 'Cette semaine'}</p>
            <div className="bilan-sept bilan-jours">{LETTRES().map((x_, j) => { const d = plus(l, j); return <span key={j} data-auj={d === auj || undefined}>{x_}</span> })}</div>
            <div className="bilan-sept" data-passe={!k || undefined}>
              {s.map((e) => {
                const chezMoi = e.c === moi
                return <span key={e.du} className="bilan-sejour" data-c={chezMoi ? 'ici' : 'la'} style={{ gridColumn: `${e.du + 1} / span ${e.n}` }}><Art name={chezMoi ? mienne : sienne} size={25} />{(e.n > 2 || (e.n === 2 && (chezMoi || x.autre.length < 8))) && <b>{chezMoi ? 'Toi' : x.autre}</b>}</span>
              })}
            </div>
          </div>
        ))}
      </div>
      {prochain && (
        <div className="bilan-relais">
          <span className="flex shrink-0 items-center gap-1" aria-hidden="true"><Art name={prochain.de === moi ? mienne : sienne} size={30} /><MoveRight size={16} strokeWidth={2.6} className="text-brume" /><Art name={prochain.vers === moi ? mienne : sienne} size={30} /></span>
          <span className="min-w-0 flex-1"><b>{majuscule(quand(prochain.jour, auj))} à {direHeure(prochain.heure)}</b><small>{rejoint}</small></span>
        </div>
      )}
    </>
  )
}

// ───── Les nuits du bébé ─────
/** Au-delà, les points ne se comptent plus d'un coup d'œil. */
const MAX_POINTS = 6
function Nuits({ n, onNuits }: { n: Nuitee; onNuits: () => void }) {
  const { state } = useHome()
  const ailleurs = useAilleurs()
  const { me, members } = state
  const { bebe, r, passees, soir } = n, nom = prenomBebe(bebe), solo = enSolo(r), titre = solo ? `Les nuits ${de(nom)}` : `Nos nuits avec ${nom}`
  const total = passees.reduce((t, x) => t + (x.n ?? 0), 0), calme = plusCalme(passees)
  const jour = (cle: string) => LETTRES()[(new Date(`${cle}T12:00`).getDay() + 6) % 7]
  const e = etatNuit(r, n.now), parti = ailleurs(bebe.id, soir)
  const debut = e.enCours ? 'Cette nuit' : 'Ce soir', nomme = (x: string) => (x === me.id ? 'toi' : personneDe(members, x).nom)
  // (les mots de la ligne « Nos nuits » de l'accueil)
  const phrase = parti ? `${debut}, ${nom} dort chez ${parti.autre}` : e.entiere ? `${debut} : ${nomme(e.premier)}, toute la nuit` : `${debut} : ${nomme(e.premier)} jusqu’à ${heureDe(e.releve)}, puis ${nomme(e.second)}`
  const compte = total ? `${total} réveil${total > 1 ? 's' : ''} en 7 nuits${calme ? `, ${direJour(calme.cle).replace(/ .*/, '')} le plus calme` : ''}` : 'Aucun réveil noté cette semaine'
  return (
    <>
      <Titre vers={onNuits} dit={`${titre}. Ouvrir`} sous={compte}>{titre}</Titre>
      {total > 0 && (
        <div className="bilan-nuit" data-seul={solo || undefined} role="img" aria-label={passees.map((x) => `${direJour(x.cle)} : ${x.n ? `${x.n} réveil${x.n > 1 ? 's' : ''}` : 'rien de noté'}`).join('. ')}>
          {passees.map((x) => (
            <span key={x.cle} data-calme={calme?.cle === x.cle || undefined}>
              {x.n === null ? <em>–</em> : <>{x.n > MAX_POINTS && <em>{x.n}</em>}{Array.from({ length: Math.min(x.n, MAX_POINTS) }, (_, k) => <i key={k} />)}</>}
              <b>{jour(x.cle)}</b>
            </span>
          ))}
        </div>
      )}
      {!solo && (
        <>
          <p className="bilan-mot mt-3">Qui veille en premier</p>
          <div className="bilan-sept bilan-veille" role="img" aria-label={quiVeille(r, soir).map((v) => { const a = ailleurs(bebe.id, v.cle); return `${direJour(v.cle)} : ${a ? `chez ${a.autre}` : nomme(v.qui)}` }).join('. ')}>
            {quiVeille(r, soir).map((v, k) => {
              return <span key={v.cle} data-soir={!k || undefined}>{ailleurs(bebe.id, v.cle) ? <Art name={autreMaison(state.family.house_type)} size={32} /> : <Tete p={personneDe(members, v.qui)} size={34} />}<b>{jour(v.cle)}</b></span>
            })}
          </div>
          <p className="bilan-phrase">{phrase}</p>
        </>
      )}
      {solo && parti && <p className="bilan-phrase">{phrase}</p>}
    </>
  )
}

// ───── La semaine qui vient ─────
function Avenir({ l, onEvenement, onAgenda }: { l: { e: FamEvent; at: Date }[]; onEvenement: (e: FamEvent, at: Date) => void; onAgenda: () => void }) {
  const now = new Date(), vus = l.slice(0, 4), reste = l.length - vus.length
  return (
    <>
      <Titre vers={onAgenda} dit="La semaine qui vient. Voir l’agenda" sous={`${l.length} ${l.length > 1 ? 'dates à venir' : 'date à venir'}`}>La semaine qui vient</Titre>
      <ul className="bilan-liste" data-peu={vus.length < 3 || undefined}>
        {vus.map(({ e, at }) => (
          <li key={e.id}>
            <button type="button" onClick={() => onEvenement(e, at)} className="presse flex min-h-[52px] w-full min-w-0 items-center gap-3 text-left">
              <span className="bilan-date"><FeuilleDate d={at < now ? now : at} /></span>
              <span className="min-w-0 flex-1"><span className="line-clamp-2 text-sous font-bold leading-snug">{e.title}</span><span className="block truncate text-note leading-snug text-brume">{e.kind === 'anniversaire' ? dansJours(at, now) : heureDite(e, at, now)}</span></span>
              <EventIcon event={e} size={32} className="shrink-0" />
            </button>
          </li>
        ))}
      </ul>
      {reste > 0 && <button type="button" onClick={onAgenda} className="bilan-autres presse">et {reste} {reste > 1 ? 'autres' : 'autre'}</button>}
    </>
  )
}
