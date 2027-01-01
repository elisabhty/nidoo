// L'agenda de l'accueil (Elisa, 25 déc. au soir : « essaye d'améliorer, avec des designers UX »). Trois regards, les mêmes
// constats : on ne voyait pas qui était concerné, les boutons prenaient le dessus la veille alors qu'ils servent le jour même,
// et les cadres s'emboîtaient. Une seule carte, comme Tâches et Menu ; une journée ouverte ; à droite, les têtes ; en violet,
// seulement ce qui se touche.
import { CalendarDays, CalendarSync, Check, ChevronDown, ChevronRight, CloudOff, Plus, RotateCw } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { agendaPossible, lireSync } from '../lib/agendaTelephone'
import { select, tap } from '../lib/haptic'
import { estFete } from '../lib/fetes'
import { homeStories } from '../lib/homeStories'
import { aussiMaison } from '../lib/fuseau'
import { dansJours, heureDite, jourOuvert, journeePassee, jourTitre, joursEntre, jourVu, lignesDeLaCarte, moment, motDuRepas, type Journee } from '../lib/joursAccueil'
import { ferie } from '../lib/joursSpeciaux'
import { motsPreparatifs, progressionParEvenement, resteAPreparer, textePreparatifs } from '../lib/lienTaches'
import { useRetraits } from '../lib/repentirs'
import { cleEvenement } from '../lib/retirer'
import { useHome } from '../lib/store'
import { useSynchro } from '../lib/synchro'
import type { FamEvent } from '../lib/types'
import type { Changement } from '../lib/useDeux'
import { nextOccurrence } from '../lib/util'
import { visioMontree } from '../lib/visio'
import { hauteurVue, suivreHauteur } from '../lib/hauteurSuivie'
import { AgendaTelephoneSheet } from './agendaTelephone'
import { LigneRetiree, Repli } from './gestes'
import { ActionsEvenement, albumDe, gestesDe } from './gestesEvenement'
import { EventIcon } from './sheets'
import { DIT, ImageSignee, Qui, signeDe } from './signeEvenement'
import { Art, Nombre } from './ui'

type Contenu = { e: FamEvent; c: null } | { e: null; c: Changement }
export type JourneeAgenda = Journee<Contenu>
type Ligne = JourneeAgenda['lignes'][number]
/** En tout sur la carte, et sur une journée qu'on déplie. */
const LIGNES = 3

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

/** Un repère neutre, sans prétendre qu’un rendez-vous a réellement été terminé. */
function BadgePasse() {
  return <span aria-hidden="true" className="inline-flex shrink-0 items-center rounded-full bg-neutre px-2 py-0.5 text-mini font-semibold leading-tight text-brume">Passé</span>
}

const nomDe = (l: Ligne) => l.e?.title ?? l.c?.titre ?? ''

/** Le jour, à gauche : la même pastille que dans Organiser. Rien ne passe dessus (la maison cachait « jeu », « ven » ; Elisa,
 *  27 déc.) : pour qui c'est se lit au bout de la ligne, dans le coin de l'image. */
function PastilleDate({ jour, auj = false }: { jour: Date; /** aujourd'hui, en violet plein */ auj?: boolean }) {
  return (
    <span className="rdv-date" data-auj={auj || undefined} aria-hidden="true">
      <span>{jour.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span>
      <b>{jour.getDate()}</b>
    </span>
  )
}

/** Les fêtes du calendrier, sous les rendez-vous : une image, un nom, un jour. Elles viennent de l'agenda de l'iPhone ; personne n'y
 *  est attendu, alors elles ne prennent ni une ligne ni un cadre (Elisa, 27 déc. : « l'agenda synchronisé fait des dégâts »). */
function Fetes({ fetes, maintenant, onEvenement }: { fetes: { e: FamEvent; at: Date }[]; maintenant: Date; onEvenement: (e: FamEvent, at: Date) => void }) {
  if (!fetes.length) return null
  return (
    <div role="group" aria-label="Fêtes à venir" className="rdv-fetes" data-n={fetes.length}>
      {fetes.map(({ e, at }) => {
        const n = joursEntre(maintenant, at), conge = ferie(at)
        // (toujours avec son mois : la bande va souvent d'un mois à l'autre, « ven. 1 » ne disait pas lequel ; Elisa, 27 déc. ; seule,
        // elle a la place de tout dire)
        const quand = n <= 1 ? dansJours(at, maintenant) : fetes.length === 1 ? at.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (x) => x.toUpperCase()) : at.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
        return (
          <button key={e.id} type="button" onClick={() => (tap(), onEvenement(e, at))} aria-label={`${e.title}, ${n <= 1 ? quand : at.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${conge ? ', jour férié' : ''}`} className="rdv-fete presse">
            <EventIcon event={e} size={40} className="shrink-0" />
            <span className="min-w-0" aria-hidden="true"><b>{e.title}</b><span>{quand}{conge && <i>Férié</i>}</span></span>
          </button>
        )
      })}
    </div>
  )
}

/** Quand son bouton passe en violet plein : le moment d'y aller, ou de rejoindre. Avant, il est là, en clair (l'expert UX : « un
 *  parent pressé se connectera trop tôt »). */
const AVANT_DE_PARTIR = 2 * 3600_000, AVANT_DE_REJOINDRE = 15 * 60_000

export function VueAgenda({ jours, fetes, ouvert, attend, maintenant, onJour, onChangement, onEvenement, onPreparatifs, onAjouter, onAgenda }: {
  jours: JourneeAgenda[]; /** les fêtes des quinze jours */ fetes: { e: FamEvent; at: Date }[]; ouvert: JourneeAgenda | undefined; /** la maison n'a pas encore été relue */ attend: 'lit' | 'rate' | null; maintenant: Date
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
  const lignesVues = useRef(new Map<string, HTMLElement>())
  const [relier, setRelier] = useState(false)
  if (attend) return attend === 'lit' ? <AgendaSeLit /> : <AgendaPasLu />

  // Les rendez-vous d’aujourd’hui restent jusqu’à minuit, avec ou sans album. Les prochains passent devant.
  const aVoir = (d: JourneeAgenda) => d.lignes.filter((y) => !y.part)
  const vivants = jours.filter((d) => d.lignes.some((y) => !y.part))
  const toutPasse = vivants.length > 0 && vivants.every(journeePassee)
  const carte = lignesDeLaCarte(jours, (d) => aVoir(d).length, LIGNES), dOffice = jourOuvert(jours, null)
  const montres = jours.filter((d) => !vivants.includes(d) || d === ouvert || carte.has(d.cle))
  const dansLaCarte = new Set(montres.flatMap((d) => d.lignes.map((y) => y.e?.id)))
  const loin = state.events.find((e) => e.kind !== 'anniversaire' && neufs.includes(e.id) && e.created_by === state.me.id && !dansLaCarte.has(e.id))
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
    const apres = state.events.filter((e) => e.kind !== 'anniversaire' && !estFete(e)).map((e) => ({ e, at: nextOccurrence(e) })).filter((x) => x.at.getTime() > Date.now()).sort((a, b) => a.at.getTime() - b.at.getTime())[0]
    return (
      <>
        <div className="flex min-h-[60px] items-center gap-3 px-1">
          {!apres && <span className="rdv-vide-image grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-teinte-doux text-teinte-fonce" aria-hidden="true"><CalendarDays size={23} strokeWidth={2.2} /></span>}
          <span className="min-w-0 flex-1">
            <span className="rdv-rien">Rien de prévu</span>
            <span className="block text-note leading-snug text-brume">{apres ? 'Ces quinze prochains jours' : 'Une sortie, un dîner ?'}</span>
          </span>
          {ajouter}
        </div>
        {note}
        {apres && <JourReplie jour={apres.at} lignes={[apres.e]} titre={apres.e.title} heure="" maintenant={maintenant} onClick={() => onEvenement(apres.e, apres.at)} />}
        <Fetes fetes={fetes} maintenant={maintenant} onEvenement={onEvenement} />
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
        <PastilleDate jour={at} auj={joursEntre(maintenant, at) <= 0} />
        <span className="rdv-corps">
          <span className="rdv-titre">{c.titre}</span>
          <span className="line-clamp-2 text-note leading-snug text-brume">{c.detail.replace(/^./, (x) => x.toUpperCase())}</span>
        </span>
      </button>
    )
    const retrait = retraits.get(cleEvenement(e.id))
    if (retrait) return (
      <div className="rdv-retire" style={{ minHeight: hauteurVue(lignesVues.current.get(e.id)) || undefined }}>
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
    // (en voyage, l'heure de la maison prend sa place : le lieu est dans la fiche, et sur le bouton)
    const ou = p || repas || (!e.all_day && aussiMaison(at, e.fuseau)) ? '' : visioMontree(e) ? 'En visio' : e.lieu && s?.precis ? s.detail : ''
    return (
      // (retirée, elle garde sa hauteur : rien ne saute)
      <div ref={(el) => { if (el) { lignesVues.current.set(e.id, el); suivreHauteur(el) } }} data-rdv={e.id} data-kind={e.kind} data-passe={y.passe || undefined} className={`rdv-ligne ${neufs.includes(e.id) ? 'agenda-arrive' : ''}`}>
        <button type="button" onClick={() => (tap(), onEvenement(e, at))} aria-label={`Ouvrir : ${[e.title, dit, repas, ou, signe && DIT[signe]].filter(Boolean).join(', ')}`} className="rdv-ouvre" />
        <span data-reste="date" className="rdv-image" aria-hidden="true"><PastilleDate jour={jourVu(e, at, maintenant)} auj={joursEntre(maintenant, at) <= 0} /></span>
        <div className="rdv-corps">
          <span data-nom="" className="rdv-titre" aria-hidden="true">{e.title}</span>
          <div className="rdv-bas">
            {/* (« Toute la journée » n'apprend rien : le jour suffit. Le lieu suit s'il a la place ; sinon il est dans la fiche) */}
            <span className="rdv-infos" aria-hidden="true" style={y.passe ? { flex: '0 1 auto', height: 'auto', overflow: 'visible' } : undefined}>
              <span className="rdv-quand" data-encours={enCours || undefined}>{[dansJours(at, maintenant), dit === 'Toute la journée' ? '' : quand, repas].filter(Boolean).join(' · ')}</span>
              {ou && <span className="rdv-ou">{ou}</span>}
            </span>
            {y.passe ? <BadgePasse /> : p && <ResteAPreparer nom={e.title} p={p} onClick={() => onPreparatifs(e, at)} />}
          </div>
        </div>
        <span className="rdv-bout" data-agir={empile || undefined} data-geste={agir.length > 0 || undefined}><Qui e={e} taille={28} /><ActionsEvenement gestes={agir} album={album} plein={cestLeMoment} rang={rang} /></span>
        {/* une seule chose au bout : ce qu'on peut faire, sinon son image, avec la maison ou le cadenas dans le coin */}
        {!agir.length && !album?.n && <span className={`rdv-art ${y === tete ? 'rdv-flotte' : ''}`} aria-hidden="true"><ImageSignee e={e} taille={36} /></span>}
      </div>
    )
  }
  return (
    <>
      {/* (le titre de la carte, pas celui d'une journée : il ne bouge pas quand on en déplie une autre) */}
      <div className="rdv-entete"><h3 className="rdv-jour"><b>{toutPasse ? 'Aujourd’hui' : 'À venir'}</b></h3>{voirTout}</div>
      <div className="rdv-jours">
        {montres.map((d) => {
          const finie = !vivants.includes(d), la = d === ouvert || finie
          const [nom, date] = jourTitre(d.jour, maintenant)
          const gardees = aVoir(d), vues = new Set(gardees.slice(0, (d === dOffice && carte.get(d.cle)) || LIGNES)), reste = gardees.length - vues.size
          return (
            <Repli key={d.cle} ferme={finie} depart className="rdv-journee">
              {la ? (
                <section aria-label={`${nom} ${date}`} data-journee="ouverte">
                  {d.lignes.map((y, i) => (vues.has(y) || y.part) && (
                    <Repli key={y.e?.id ?? y.c?.cle} retire={y.e ? cleEvenement(y.e.id) : undefined} ferme={y.part && !finie}>
                      <div className="rdv-evt" data-trait={d.lignes.slice(0, i).some((x) => !x.part) || undefined}>{rendre(y, i)}</div>
                    </Repli>
                  ))}
                  {reste > 0 && <button type="button" onClick={() => (tap(), onAgenda())} className="rdv-suite presse"><span className="min-w-0 flex-1">+ {reste} autre{reste > 1 ? 's' : ''} événement{reste > 1 ? 's' : ''} ce jour-là</span> <ChevronRight size={15} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /></button>}
                </section>
              ) : (
// (un seul rendez-vous ce jour-là : sa fiche s'ouvre, sans déplier la journée d'abord)
                <JourReplie jour={d.jour} lignes={gardees.map((y) => y.e)} titre={nomDe(gardees[0])} heure={gardees[0].e ? heureDite(gardees[0].e, gardees[0].at, maintenant) : ''} passe={journeePassee(d)} maintenant={maintenant}
                  onClick={() => gardees.length > 1 ? onJour(d.cle) : gardees[0].e ? onEvenement(gardees[0].e, gardees[0].at) : onChangement(gardees[0].c.enfant)} />
              )}
            </Repli>
          )
        })}
      </div>
      <Fetes fetes={fetes} maintenant={maintenant} onEvenement={onEvenement} />
      {note || pasDeSynchro}
    </>
  )
}

/** Un des jours suivants, sur une ligne pareille aux autres : son jour, son nom, dans combien de temps, son image. À plusieurs ce
 *  jour-là, un toucher ouvre la journée à la place de l'autre (et la flèche le dit). */
function JourReplie({ jour, lignes, titre, heure, passe = false, maintenant, onClick }: { jour: Date; lignes: (FamEvent | null)[]; /** le premier de la journée */ titre: string; /** la sienne ; à plusieurs, « dès 10h00 » */ heure: string; passe?: boolean; maintenant: Date; onClick: () => void }) {
  const [nom, longue] = jourTitre(jour, maintenant)
  const loin = joursEntre(maintenant, jour) > 14, autres = lignes.length - 1, plus = autres > 0 ? `+ ${autres} autre${autres > 1 ? 's' : ''}` : ''
  const un = autres ? null : lignes[0], { state } = useHome(), signe = un && signeDe(un, state.me.id)
  const quand = heure === 'Toute la journée' ? '' : passe ? heure.replace(/ · passé$/, '') : heure && heure.length <= 5 ? `${autres > 0 ? 'dès ' : ''}${heure}` : heure
  return (
    <button type="button" onClick={() => (autres ? select() : tap(), onClick())} aria-expanded={autres ? false : undefined} aria-label={`${[loin ? '' : nom, longue, heure && quand ? quand : heure].filter(Boolean).join(', ')} : ${[titre, plus].filter(Boolean).join(' ')}${signe ? `, ${DIT[signe]}` : ''}${passe ? ', Passé' : ''}${autres ? '. Ouvrir cette journée' : ''}`} className="rdv-replie presse">
      <PastilleDate jour={jour} auj={joursEntre(maintenant, jour) <= 0} />
      <span className="rdv-corps" aria-hidden="true">
        <span className="rdv-titre">{titre}</span>
        <span className="rdv-bas"><span className="rdv-quand">{[loin ? longue.replace(/^./, (x) => x.toUpperCase()) : nom, quand].filter(Boolean).join(' · ')}{plus && <> · <span className="whitespace-nowrap">{plus}</span></>}</span>{passe && <BadgePasse />}</span>
      </span>
      {un && <span aria-hidden="true" className="flex shrink-0 empty:hidden"><Qui e={un} taille={26} /></span>}
      {un ? <span className="rdv-art" aria-hidden="true"><ImageSignee e={un} taille={36} /></span> : autres > 0 && <ChevronDown size={17} strokeWidth={2.4} className="rdv-fleche" aria-hidden="true" />}
    </button>
  )
}
