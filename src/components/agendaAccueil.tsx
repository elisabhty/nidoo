// L'agenda de l'accueil (Elisa, 25 déc. au soir : « essaye d'améliorer, avec des designers UX »). Trois regards, les mêmes
// constats : on ne voyait pas qui était concerné, les boutons prenaient le dessus la veille alors qu'ils servent le jour même,
// et les cadres s'emboîtaient. Une seule carte, comme Tâches et Menu ; une journée ouverte ; à droite, les têtes ; en violet,
// seulement ce qui se touche.
import { CalendarDays, CalendarSync, Check, ChevronDown, ChevronRight, CloudOff, House, Lock, Plus, RotateCw } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { accesAgenda } from '../lib/accesAgenda'
import { agendaPossible, lireSync } from '../lib/agendaTelephone'
import { select, tap } from '../lib/haptic'
import { homeStories } from '../lib/homeStories'
import { heureDite, jourTitre, joursEntre, moment, motDuRepas, type Journee } from '../lib/joursAccueil'
import { motsPreparatifs, progressionParEvenement, resteAPreparer, textePreparatifs } from '../lib/lienTaches'
import { useRetraits } from '../lib/repentirs'
import { cleEvenement } from '../lib/retirer'
import { useHome } from '../lib/store'
import { useSynchro } from '../lib/synchro'
import type { FamEvent, Member } from '../lib/types'
import type { Changement } from '../lib/useDeux'
import { nextOccurrence } from '../lib/util'
import { visioMontree } from '../lib/visio'
import { AgendaTelephoneSheet } from './agendaTelephone'
import { SigneTache } from './choixQui'
import { LigneRetiree, Repli } from './gestes'
import { ActionsEvenement, albumDe, gestesDe } from './gestesEvenement'
import { EventIcon } from './sheets'
import { Art, Nombre } from './ui'

type Contenu = { e: FamEvent; c: null } | { e: null; c: Changement }
export type JourneeAgenda = Journee<Contenu>
type Ligne = JourneeAgenda['lignes'][number]
/** Sur la journée ouverte ; et en tout, avec les journées suivantes repliées dessous. */
const LIGNES = 3, EN_TOUT = 4

/** Relire la maison, d'un toucher : la flèche tourne tant qu'on ne sait pas. */
function BoutonReessayer() {
  const { reload } = useHome()
  const [essaie, setEssaie] = useState(false)
  const vivant = useRef(true)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])
  return (
    <button type="button" aria-busy={essaie || undefined} onClick={() => { if (essaie) return; tap(); setEssaie(true); void reload().catch(() => undefined).finally(() => vivant.current && setEssaie(false)) }} className="rdv-bouton presse">
      <RotateCw size={14} strokeWidth={2.7} className={essaie ? 'synchro-tourne' : ''} aria-hidden="true" /> Réessayer
    </button>
  )
}
/** On ne sait pas encore : deux lignes de la taille des vraies, qui respirent (Elisa, 25 déc. : rien ne saute à l'arrivée). */
function AgendaSeLit() {
  return (
    <div role="status" aria-busy="true" aria-label="L’agenda se charge" className="rdv-attente">
      <div className="rdv-entete"><span className="rdv-os h-4 w-[46%]" /></div>
      {[58, 40].map((l, k) => (
        <div key={l} className="rdv-evt" data-trait={k || undefined}>
          <div className="rdv-ligne"><span className="rdv-os h-[42px] w-[42px] shrink-0 !rounded-[14px]" /><span className="rdv-corps"><span className="rdv-os h-3.5" style={{ width: `${l}%` }} /><span className="rdv-os mt-1.5 h-3 w-[34%]" /></span></div>
        </div>
      ))}
    </div>
  )
}
/** Pas de réseau, et rien de gardé à montrer : on le dit, au lieu de laisser croire que rien n'est prévu. */
function AgendaPasLu() {
  return (
    <div role="alert" className="flex min-h-[68px] items-center gap-3 px-1">
      <span className="rdv-vide-image grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-neutre text-brume" aria-hidden="true"><CloudOff size={22} strokeWidth={2.2} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sous font-extrabold">Synchro impossible</span>
        <span className="block text-note leading-snug text-brume">Vérifie ta connexion</span>
      </span>
      <BoutonReessayer />
    </div>
  )
}

/** Ce qu'il reste à préparer (Elisa, 25 déc. : « 1 préparatif restant ») : un anneau qui se remplit et les mots ; un toucher
 *  ouvre la liste à cocher. Tout est fait : une coche au contour vert, jamais de vert plein. */
function ResteAPreparer({ nom, p, onClick }: { nom: string; p: { faites: number; total: number }; onClick: () => void }) {
  const n = resteAPreparer(p)
  return (
    <button type="button" onClick={() => (tap(), onClick())} aria-label={`${nom} : ${textePreparatifs(p)}. Voir les préparatifs`} aria-haspopup="dialog" className="rdv-prep presse" data-pret={!n || undefined}>
      <span className="rdv-anneau" style={{ '--part': `${(p.faites / p.total) * 100}%` } as CSSProperties} aria-hidden="true">{!n && <Check size={10} strokeWidth={3.6} className="coche-saut" />}</span>
      {n ? <span><Nombre n={n} /> {motsPreparatifs(n)}</span> : <span className="anim-fondu">Prêt</span>}
    </button>
  )
}

/** Pour qui est cette date, d'un seul signe : la maison (toute la maison) ou le cadenas (moi seul la vois). Avec des têtes, la maison
 *  se tait : elles le disent ; le cadenas reste toujours. */
function signeDe(e: FamEvent, moi: string) {
  const { visibilite } = accesAgenda(e, moi)
  return visibilite === 'prive' ? 'prive' as const : visibilite === 'famille' && !e.members?.length ? 'maison' as const : null
}
const DIT = { prive: 'Moi uniquement', maison: 'Toute la maison' }

/** Son image, et son signe dans le coin (Elisa, 25 déc. au soir : « dans l'icône »). Toujours au même endroit, comme la maison dans
 *  Organiser ; les couleurs sont celles de Tâches : lilas pour la maison, gris pour le cadenas. VoiceOver le dit avec la ligne. */
function ImageSignee({ e, taille }: { e: FamEvent; taille: number }) {
  const { state } = useHome()
  const signe = signeDe(e, state.me.id), Dessin = signe === 'prive' ? Lock : House
  return (
    <span className="relative block">
      <EventIcon event={e} size={taille} />
      {signe && <span className="rdv-coin" data-coin={signe}><Dessin strokeWidth={2.5} aria-hidden="true" /></span>}
    </span>
  )
}

/** Au bout de la ligne, seulement les têtes : ceux que ça concerne, ou à défaut ceux qui la voient. */
function Qui({ e, taille }: { e: FamEvent; taille: number }) {
  const { state } = useHome()
  const acces = accesAgenda(e, state.me.id)
  const tetes = (l: string[] | undefined) => (l ?? []).map((id) => state.members.find((m) => m.id === id)).filter((m): m is Member => !!m)
  const pour = tetes(e.members)
  if (!pour.length && acces.visibilite !== 'selection') return null
  return <SigneTache pour={pour} voient={tetes([state.me.id, ...acces.visible_par])} acces="selection" taille={taille} />
}

const jourCourt = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
const nomDe = (l: Ligne) => l.e?.title ?? l.c?.titre ?? ''

/** Quand son bouton passe en violet plein : le moment d'y aller, ou de rejoindre. Avant, il est là, en clair (l'expert UX : « un
 *  parent pressé se connectera trop tôt »). */
const AVANT_DE_PARTIR = 2 * 3600_000, AVANT_DE_REJOINDRE = 15 * 60_000

export function VueAgenda({ jours, ouvert, attend, maintenant, onJour, onChangement, onEvenement, onPreparatifs, onAjouter, onAgenda }: {
  jours: JourneeAgenda[]; ouvert: JourneeAgenda | undefined; /** la maison n'a pas encore été relue */ attend: 'lit' | 'rate' | null; maintenant: Date
  /** ouvrir une journée repliée */ onJour: (cle: string) => void; onChangement: (enfant: string) => void; onEvenement: (e: FamEvent, at: Date) => void; onPreparatifs: (e: FamEvent, at: Date) => void; onAjouter: () => void; onAgenda: () => void
}) {
  const { state } = useHome()
  const synchro = useSynchro()
  const prep = progressionParEvenement(state.items)
  // un rendez-vous qui vient d'arriver (ajouté ici, ou par un proche) s'illumine ; trop loin pour être sur la carte, la
  // carte dit sa date un instant : on sait qu'il est noté
  const connus = useRef(new Set(state.events.map((e) => e.id)))
  const [neufs, setNeufs] = useState<string[]>([])
  useLayoutEffect(() => {
    const n = state.events.filter((e) => !connus.current.has(e.id)).map((e) => e.id)
    connus.current = new Set(state.events.map((e) => e.id))
    // (beaucoup d'un coup : un agenda importé, une autre maison)
    if (n.length && n.length <= 3) setNeufs(n)
  }, [state.events])
  useEffect(() => {
    if (!neufs.length) return
    const t = window.setTimeout(() => setNeufs([]), 4200)
    return () => window.clearTimeout(t)
  }, [neufs])
  const retraits = useRetraits()
  const hauteurs = useRef(new Map<string, number>())
  const [relier, setRelier] = useState(false)
  if (attend) return attend === 'lit' ? <AgendaSeLit /> : <AgendaPasLu />

  // ce qui est passé ne reste que s'il y a des photos à revoir, ou s'il n'y a que lui
  const aVoir = (d: JourneeAgenda) => {
    const la = d.lignes.filter((y) => !y.part), suite = la.filter((y) => !y.passe || (y.e && albumDe(y.e, state.folders, state.folderItems)?.n))
    return suite.length ? suite : la
  }
  const vivants = jours.filter((d) => d.lignes.some((y) => !y.part))
  const suivantes = Math.max(1, EN_TOUT - (ouvert ? Math.min(LIGNES, aVoir(ouvert).length) : 0))
  const montres = jours.filter((d) => !vivants.includes(d) || vivants.indexOf(d) < Math.max(suivantes + 1, vivants.indexOf(ouvert!) + 1))
  const dansLaCarte = new Set(montres.flatMap((d) => d.lignes.map((y) => y.e?.id)))
  const loin = state.events.find((e) => neufs.includes(e.id) && e.created_by === state.me.id && !dansLaCarte.has(e.id))
  const dateLoin = loin && nextOccurrence(loin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
  const note = loin && <p role="status" className="anim-pop mb-1 mt-1.5 flex w-fit max-w-full items-center gap-1 rounded-full bg-vert-doux px-2.5 py-1 text-mini font-bold text-vert-fonce"><Check size={13} strokeWidth={3} className="coche-saut shrink-0" aria-hidden="true" /> <span className="truncate">Noté pour le {dateLoin}</span></p>
  const voirTout = (
    <>
      {/* une mise à jour qui dure : les lignes restent, une petite flèche tourne */}
      {synchro.lente && <span role="status" className="anim-fondu flex shrink-0 text-brume"><RotateCw size={13} strokeWidth={2.6} className="synchro-tourne" aria-hidden="true" /><span className="sr-only">Mise à jour de l’agenda</span></span>}
      <button type="button" onClick={() => (tap(), onAgenda())} aria-label="Voir tout l’agenda" className="pile-lien presse">Voir tout <ChevronRight size={14} strokeWidth={2.8} className="mt-px shrink-0" aria-hidden="true" /></button>
    </>
  )
  const ajouter = <button type="button" aria-label="Ajouter un événement" onClick={() => (tap(), onAjouter())} className="rdv-bouton presse plus-tourne"><Plus size={16} strokeWidth={2.7} aria-hidden="true" /> Ajouter</button>
  const pasDeSynchro = synchro.echec && <div role="status" className="rdv-suite anim-fondu"><CloudOff size={15} strokeWidth={2.3} className="shrink-0" aria-hidden="true" /> <span className="min-w-0 flex-1">Synchro impossible</span> <BoutonReessayer /></div>

  if (!jours.length) {
    // rien dans les quinze jours : la date suivante, s'il y en a une, plutôt qu'un vide
    const apres = state.events.map((e) => ({ e, at: nextOccurrence(e) })).filter((x) => x.at.getTime() > Date.now()).sort((a, b) => a.at.getTime() - b.at.getTime())[0]
    return (
      <>
        <div className="flex min-h-[60px] items-center gap-3 px-1">
          {!apres && <span className="rdv-vide-image grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-teinte-doux text-teinte-fonce" aria-hidden="true"><CalendarDays size={23} strokeWidth={2.2} /></span>}
          <span className="min-w-0 flex-1">
            <span className="rdv-rien">Rien de prévu</span>
            <span className="block text-note leading-snug text-brume">{apres ? 'Ces quinze prochains jours' : 'Une sortie, un repas ?'}</span>
          </span>
          {ajouter}
        </div>
        {note}
        {apres && <JourReplie jour={apres.at} lignes={[apres.e]} titre={apres.e.title} heure="" maintenant={maintenant} onClick={() => onEvenement(apres.e, apres.at)} seul />}
        {/* son agenda de l'iPhone n'est pas relié : c'est peut-être pour ça qu'il est vide */}
        {agendaPossible() && !lireSync(state.family.id, state.me.id) && (
          <button type="button" onClick={() => (tap(), setRelier(true))} aria-haspopup="dialog" className="rdv-suite presse"><CalendarSync size={16} strokeWidth={2.3} className="shrink-0 text-teinte" aria-hidden="true" /> <span className="min-w-0 flex-1">Relier l’agenda de mon iPhone</span> <ChevronRight size={15} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /></button>
        )}
        {pasDeSynchro}
        {relier && <AgendaTelephoneSheet onClose={() => setRelier(false)} />}
      </>
    )
  }

  // le prochain à vivre : le jour même, son itinéraire ou sa visio, seul bouton en violet plein
  const tete = vivants.flatMap((d) => d.lignes).find((y) => y.e && !y.part && !y.passe && joursEntre(maintenant, y.at) <= 0 && gestesDe(y.e, state.endroits).length)
  const rendre = (y: Ligne, rang: number) => {
    const { e, at, c } = y
    if (!e) return (
      <button type="button" onClick={() => (tap(), onChangement(c.enfant))} className="rdv-ligne presse w-full text-left">
        <Art name="maison-maison" size={42} className="shrink-0" />
        <span className="rdv-corps">
          <span className="rdv-titre">{c.titre}</span>
          <span className="line-clamp-2 text-note leading-snug text-brume">{c.detail.replace(/^./, (x) => x.toUpperCase())}</span>
        </span>
      </button>
    )
    const retrait = retraits.get(cleEvenement(e.id))
    if (retrait) return (
      <div className="rdv-retire" style={{ minHeight: hauteurs.current.get(e.id) }}>
        <LigneRetiree nom={e.title} retrait={retrait} icone={<span data-reste="date" className="shrink-0 opacity-50"><EventIcon event={e} size={42} /></span>} className="w-full" />
      </div>
    )
    const s = homeStories({ members: state.members, moments: [], endroits: state.endroits }, state.me.id, { e, at })[0]
    const p = prep.get(e.id), signe = signeDe(e, state.me.id)
    // l'itinéraire, ou la visio (Elisa, 25 déc. au soir : « il y a un itinéraire pour le premier par ex »), d'un signe :
    // pour préparer sa route sans ouvrir la fiche ; violet plein sur le prochain, quand c'est le moment
    const agir = y.passe ? [] : gestesDe(e, state.endroits).slice(0, 1)
    const cestLeMoment = y === tete && (e.all_day || at.getTime() - maintenant.getTime() <= (agir[0]?.cle === 'visio' ? AVANT_DE_REJOINDRE : AVANT_DE_PARTIR))
    // les photos, quand il y en a à revoir : pendant, et après
    const album = !y.passe && moment(e, at, maintenant) !== 'encours' ? null : albumDe(e, state.folders, state.folderItems)
    // (les têtes au-dessus du bouton quand la ligne est pleine : des préparatifs, ou des photos)
    const empile = agir.length > 0 && !!e.members?.length && ((!!p && resteAPreparer(p) > 0) || !!album?.n)
    // l'heure, toujours en premier ; puis une seule chose : le repas, ou le lieu (les têtes sont au bout : « Avec Léa » se
    // dirait deux fois)
    // (commencé : c'est ce qu'il faut savoir, plus que son heure ; passé : le gris le montre, VoiceOver le dit)
    const dit = heureDite(e, at, maintenant), enCours = / · en cours$/.test(dit), quand = enCours ? 'En cours' : dit.replace(/ · passé$/, ''), repas = motDuRepas(e, at)
    // (une réunion en visio le dit, quelle que soit l'appli, comme son bouton ; l'adresse, s'il y en a une, est dans la fiche)
    const ou = p || repas ? '' : visioMontree(e) ? 'En visio' : e.lieu && s?.precis ? s.detail : ''
    return (
      // (retirée, elle garde sa hauteur : rien ne saute)
      <div ref={(el) => { if (el) hauteurs.current.set(e.id, el.offsetHeight) }} data-rdv={e.id} data-kind={e.kind} data-passe={y.passe || undefined} className={`rdv-ligne ${neufs.includes(e.id) ? 'agenda-arrive' : ''}`}>
        <button type="button" onClick={() => (tap(), onEvenement(e, at))} aria-label={`Ouvrir : ${[e.title, dit, repas, ou, signe && DIT[signe]].filter(Boolean).join(', ')}`} className="rdv-ouvre" />
        <span data-reste="date" className={`rdv-image ${y === tete ? 'rdv-flotte' : ''}`} aria-hidden="true"><ImageSignee e={e} taille={42} /></span>
        <div className="rdv-corps">
          <span data-nom="" className="rdv-titre" aria-hidden="true">{e.title}</span>
          <div className="rdv-bas">
            <span className="rdv-quand" data-encours={enCours || undefined} aria-hidden="true">{[quand, repas].filter(Boolean).join(' · ')}</span>
            {ou && <span className="rdv-ou" aria-hidden="true">{ou}</span>}
            {p && <ResteAPreparer nom={e.title} p={p} onClick={() => onPreparatifs(e, at)} />}
          </div>
        </div>
        <span className="rdv-bout" data-agir={empile || undefined} data-geste={agir.length > 0 || undefined}><Qui e={e} taille={28} /><ActionsEvenement gestes={agir} album={album} plein={cestLeMoment} rang={rang} /></span>
        {/* la ligne s'ouvre : elle le dit */}
        <ChevronRight size={15} strokeWidth={2.4} className="rdv-fleche" aria-hidden="true" />
      </div>
    )
  }
  return (
    <>
      <div className="rdv-jours">
        {montres.map((d) => {
          const finie = !vivants.includes(d), la = d === ouvert || finie
          const [nom, date] = jourTitre(d.jour, maintenant)
          const gardees = aVoir(d), vues = new Set(gardees.slice(0, LIGNES)), reste = gardees.length - vues.size
          return (
            <Repli key={d.cle} ferme={finie} depart className="rdv-journee">
              {la ? (
                <section aria-label={`${nom} ${date}`} data-journee="ouverte">
                  <div className="rdv-entete"><h3 className="rdv-jour"><b>{nom}</b> <span className="rdv-longue">{date}</span><span className="rdv-courte" aria-hidden="true">{jourCourt(d.jour)}</span></h3>{(d === ouvert || (finie && !ouvert)) && voirTout}</div>
                  {d.lignes.map((y, i) => (vues.has(y) || y.part) && (
                    <Repli key={y.e?.id ?? y.c?.cle} retire={y.e ? cleEvenement(y.e.id) : undefined} ferme={y.part && !finie}>
                      <div className="rdv-evt" data-trait={d.lignes.slice(0, i).some((x) => !x.part) || undefined}>{rendre(y, i)}</div>
                    </Repli>
                  ))}
                  {reste > 0 && <button type="button" onClick={() => (tap(), onAgenda())} className="rdv-suite presse"><span className="min-w-0 flex-1">+ {reste} autre{reste > 1 ? 's' : ''} {nom.toLowerCase()}</span> <ChevronRight size={15} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /></button>}
                </section>
              ) : (
                <JourReplie jour={d.jour} lignes={gardees.map((y) => y.e)} titre={nomDe(gardees[0])} heure={gardees[0].e ? heureDite(gardees[0].e, gardees[0].at, maintenant) : ''} maintenant={maintenant} onClick={() => onJour(d.cle)} />
              )}
            </Repli>
          )
        })}
      </div>
      {note || pasDeSynchro}
    </>
  )
}

/** Une journée qui attend son tour : son image, son jour et son heure, son nom ; un toucher l'ouvre à la place de l'autre. */
function JourReplie({ jour, lignes, titre, heure, maintenant, onClick, seul = false }: { jour: Date; lignes: (FamEvent | null)[]; /** le premier de la journée */ titre: string; /** la sienne ; à plusieurs, « dès 10h00 » */ heure: string; maintenant: Date; onClick: () => void; /** elle ouvre la fiche, pas la journée */ seul?: boolean }) {
  const [nom, longue] = jourTitre(jour, maintenant), date = jourCourt(jour)
  const un = lignes.length === 1 ? lignes[0] : null, loin = joursEntre(maintenant, jour) > 14, autres = lignes.length - 1, plus = autres > 0 ? `+ ${autres} autre${autres > 1 ? 's' : ''}` : ''
  const { state } = useHome(), signe = un && signeDe(un, state.me.id)
  const quand = heure && heure.length <= 5 ? `${autres > 0 ? 'dès ' : ''}${heure}` : ''
  return (
    <button type="button" onClick={() => (seul ? tap() : select(), onClick())} aria-expanded={seul ? undefined : false} aria-label={`${[loin ? '' : nom, longue, quand || heure].filter(Boolean).join(', ')} : ${[titre, plus].filter(Boolean).join(' ')}${signe ? `, ${DIT[signe]}` : ''}${seul ? '' : '. Ouvrir cette journée'}`} className="rdv-replie presse">
      <span className="rdv-petites" aria-hidden="true">{un ? <ImageSignee e={un} taille={28} /> : lignes.slice(0, 2).map((e, k) => <span key={e?.id ?? k}>{e ? <EventIcon event={e} size={28} /> : <Art name="maison-maison" size={28} />}</span>)}</span>
      <span className="min-w-0 flex-1" aria-hidden="true">
        <span className="rdv-replie-quand">{loin ? longue.replace(/^./, (x) => x.toUpperCase()) : <><b>{nom}{quand && `, ${quand}`}</b> <span className="rdv-point">·</span> <span className="whitespace-nowrap">{date}</span></>}</span>
        <span className="rdv-replie-nom"><span>{titre}</span>{plus && <i>{plus}</i>}</span>
      </span>
      {un && <span aria-hidden="true"><Qui e={un} taille={24} /></span>}
      {seul ? <ChevronRight size={15} strokeWidth={2.4} className="rdv-fleche" aria-hidden="true" /> : <ChevronDown size={16} strokeWidth={2.4} className="rdv-fleche" aria-hidden="true" />}
    </button>
  )
}
