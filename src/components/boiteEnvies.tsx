import { useLecteurPret } from '../lib/lecture/preparer'
import { garderEnviesLieux, enviesLieuxConnus, lireEnviesLieux } from '../lib/ficheEvenement'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { surEcran } from './surEcran'
import { CalendarCheck, CalendarPlus, Check, Circle, Dices, Gift, Heart, Link, Loader2, MessageSquareText, MoreHorizontal, Navigation, Play, Plus, RotateCcw, Share2, SmilePlus, Sparkles, StickyNote, Ticket, Trash2, type LucideIcon, UsersRound, UtensilsCrossed, X } from 'lucide-react'
import { Art, AuDessus, Avatar, Btn, Nombre, PhraseQuiChange, Screen, Segments, Sheet } from './ui'
import { AjouterCadeauSheet, ListesEnvies } from './Envies'
import { Volets } from './volets'
import { PartagerEnvieSheet, publierEnvie } from './partagerEnvie'
import { CarteEnvieVide, CarteListeFinie, TitreDeja } from './CarteEnvieVide'
import { BasculeEnvie, ChoixEnvie, DetailsEnvie, PartagerFil, ValiderEnvie } from './champsEnvie'
import { ChampLieu } from './champLieu'
import { lienDans, lienDuCode, lienDurable, type DocumentALire } from '../lib/lienImport'
import { ImporterRecetteSheet } from './importerRecette'
import { IdeesRepasSheet } from './ideesRepas'
import { preparerDocument, SOUCIS_DOCUMENT } from '../lib/documentALire'
import { SourcesDocument } from './sourcesDocument'
import { EventSheet } from './sheets'
import { ChoixRapide, QuiAReagi, ReactionImg, ToutesReactions } from './reactions'
import { lesPlusDonnees, motDe, reaction, retenir } from '../lib/reactions'
import { useHome } from '../lib/store'
import { allerALEvenement, useDemandeLieuEnvie } from '../lib/demandes'
import { aConfirmer, jourPasse, prevuLe } from '../lib/liensEvenements'
import { avecReaction, cleLienEnvie, enviesDe, lienEnvie, memeNom, UNIVERS, VERDICTS, type EnvieLieu, type EnvieLue, type GenreLieu, type Univers, type Verdict } from '../lib/envies'
import type { FamEvent } from '../lib/types'
import type { Recette } from '../lib/recettes'
import { ago, errorText } from '../lib/util'
import { ouvrirLieu } from '../lib/plans'
import { ficheDe } from '../lib/liensNotes'
import { AdresseTouche } from './adresse'
import { adresseEnvie, pointApres, situerEnvie, type Situe } from '../lib/situerEnvie'
import { photoDuLien } from './importerLien'
import { petille } from '../lib/fete'
import { choc, select, success, tap } from '../lib/haptic'
import { finDuPli, useRetraits } from '../lib/repentirs'
import { retirerSurPlace } from '../lib/retirer'
import { LigneRetiree, Repli } from './gestes'
import { enGlissant } from '../lib/mouvement'
import { blobDeDataUrl, texteVerdict } from '../lib/verdictFil'

// La boîte à envies de la famille (Elisa, 9 déc. : « tout réunir dans la Wishlist, avec trois univers : Cadeaux,
// Restaurants et Lieux à faire ») : les cadeaux restent la wishlist de chacun ; les restos à tester et les sorties à
// faire sont à toute la famille. Un lien vu sur TikTok ou Instagram s'y range : Nidoo lit son nom, retrouve son adresse
// sur la carte. Ensuite, la boucle complète (Elisa, 9 déc. : « repérer, classer, décider, planifier, se souvenir ») :
// « Moi aussi » (deux envies : « À deux », en tête), « Choisir pour nous » quand personne ne sait, « Planifier » dans
// l'agenda, et après y être allé, le verdict (Pépite, Sympa, Bof), qu'on peut partager dans le Fil.

const ESTVIDEO = /(^|\.)(tiktok|instagram|youtube|youtu)\.(com|be)$/i
export const estVideo = (lien: string) => {
  try {
    return ESTVIDEO.test(new URL(lien).hostname)
  } catch {
    return false
  }
}
const ouEst = (x: Pick<EnvieLieu, 'titre' | 'adresse'>) => [x.titre, x.adresse].filter(Boolean).join(', ')
const mouvementReduit = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Une sortie pré-remplie pour l'agenda : samedi prochain, 20 h pour un resto, 15 h pour une sortie. */
function sortiePourAgenda(x: EnvieLieu): FamEvent {
  const d = new Date()
  const heure = x.genre === 'resto' ? 20 : 15
  const jours = (6 - d.getDay() + 7) % 7
  d.setDate(d.getDate() + (jours === 0 && d.getHours() >= heure - 2 ? 7 : jours))
  d.setHours(heure, 0, 0, 0)
  return {
    id: '',
    family_id: x.family_id,
    title: x.titre.slice(0, 80),
    kind: x.genre === 'resto' ? 'repas' : 'sortie',
    starts_at: d.toISOString(),
    all_day: false,
    yearly: false,
    created_by: null,
    lieu: x.adresse ? `${x.titre}\n${x.adresse}` : x.titre,
    // le lien seul sur sa ligne : la fiche en fait un bouton (« Voir la vidéo sur TikTok »)
    description: [x.note, lienEnvie(x.lien)].filter(Boolean).join('\n') || null,
    members: [],
  }
}

const QUI_VOIT = ['Toute la maison voit les listes de chacun', 'Toute la maison voit et complète cette liste']
export function BoiteEnvies(haut: { leading?: ReactNode; trailing?: ReactNode; barreClasse?: string }) {
  const [univers, setUnivers] = useState<Univers>(() => {
    try {
      const u = sessionStorage.getItem('nidoo-univers')
      return u === 'resto' || u === 'lieu' ? u : 'cadeau'
    } catch {
      return 'cadeau'
    }
  })
  const [ajoutee, setAjoutee] = useState<{ occasion?: string }>()
  const onglets = useRef<HTMLDivElement>(null)
  const poserUnivers = (u: Univers) => {
    setUnivers(u)
    try {
      sessionStorage.setItem('nidoo-univers', u)
    } catch {
      /* rien */
    }
  }
  const choisirUnivers = (u: Univers) => {
    tap()
    poserUnivers(u)
  }
  // le resto ou la sortie d'un événement, touché dans sa fiche : son onglet, et sa carte sous les yeux
  const [cible, setCible] = useState<{ id: string; n: number } | null>(null)
  useDemandeLieuEnvie((d) => {
    poserUnivers(d.genre)
    setCible(d.id ? { id: d.id, n: Date.now() } : null)
  })
  // « Garder une envie » l'a rangée dans un autre onglet : on y va (et sur la bonne liste, pour un cadeau)
  const rangee = (u: Univers, occasion?: string) => {
    if (u === 'cadeau') setAjoutee({ occasion })
    choisirUnivers(u)
  }
  return (
    <Screen principal title="Wishlist" {...haut} pose={false} tete={<>
      {/* le partage, dit dès l'arrivée, sous le titre (Elisa, 15 déc. : il était relégué tout en bas) */}
      <p className="ciel-phrase mb-1.5 flex items-center gap-1.5 text-sous!">
        <UsersRound size={14} strokeWidth={2.3} className="shrink-0 text-teinte" aria-hidden="true" />
        <PhraseQuiChange phrases={QUI_VOIT} vue={QUI_VOIT[univers === 'cadeau' ? 0 : 1]} />
      </p>
      <div ref={onglets} className="mx-4 mt-3">
        <OngletsUnivers value={univers} onChange={choisirUnivers} />
      </div>
      </>}>
      {/* les trois onglets restent en place : rien à reconstruire quand on passe de l'un à l'autre (Elisa, 17 déc.) */}
      <Volets<Univers> actif={univers} onglets={onglets} volets={[
        // « Sa wishlist » depuis l'agenda : la liste prend la demande, et l'onglet des cadeaux vient devant
        { cle: 'cadeau', contenu: (vue) => <ListesEnvies vue={vue} ajoutee={ajoutee} onDemande={() => setUnivers('cadeau')} /> },
        { cle: 'resto', contenu: (vue) => <ListeLieux genre="resto" vue={vue} onGarde={rangee} cible={cible} /> },
        { cle: 'lieu', contenu: (vue) => <ListeLieux genre="lieu" vue={vue} onGarde={rangee} cible={cible} /> },
      ]} />
    </Screen>
  )
}

/** Où est chaque adresse : quand ça change, la liste se réarrange en glissant. */
const plan = (l: EnvieLieu[]) => l.map((x) => `${x.id}${x.fait_at ? '+' : ''}${(x.aussi ?? []).length}`).join()
/** Les restos ou les sorties de la famille, tenus à jour (et rechargés quand une feuille en ajoute). `racine` : le bloc
 *  qui les montre (ses cartes glissent à leur nouvelle place). `vue` : c'est l'onglet qu'on regarde ; derrière, la liste
 *  est lue une fois, puis seulement quand une envie s'ajoute. */
function useEnviesLieux(racine: RefObject<HTMLElement>, vue: boolean) {
  const { state, api } = useHome()
  const fid = state.family.id
  const [liste, setListe] = useState<EnvieLieu[] | null>(() => enviesLieuxConnus(fid))
  const [erreur, setErreur] = useState(false)
  const courante = useRef(liste)
  courante.current = liste
  useEffect(() => {
    if (liste) garderEnviesLieux(fid, liste)
  }, [fid, liste])
  const req = useRef(0)
  const recharger = useCallback(async () => {
    const v = ++req.current
    try {
      const l = await lireEnviesLieux(api, fid)
      if (v !== req.current) return
      const poser = () => { setListe(l); setErreur(false) }
      if (courante.current && plan(courante.current) !== plan(l)) enGlissant(racine.current, poser)
      else poser()
    } catch {
      if (v === req.current) setErreur(true)
    }
  }, [api, fid, racine])
  useEffect(() => () => void req.current++, [])
  // lue tout de suite, même derrière un autre onglet (elle sera prête), et quand une envie s'ajoute
  useEffect(() => {
    void recharger()
    const ajoute = () => void recharger()
    window.addEventListener('nidoo-envies', ajoute)
    return () => window.removeEventListener('nidoo-envies', ajoute)
  }, [recharger])
  // tenue à jour tant qu'on la regarde ; en revenant dessus, relue une fois le passage fini
  const derriere = useRef(false)
  useEffect(() => {
    if (!vue) return void (derriere.current = true)
    const t = derriere.current ? window.setTimeout(() => void recharger(), 350) : 0
    derriere.current = false
    const ici = () => { if (!document.hidden) void recharger() }
    const interval = window.setInterval(ici, 15000)
    document.addEventListener('visibilitychange', ici)
    return () => { window.clearTimeout(t); window.clearInterval(interval); document.removeEventListener('visibilitychange', ici) }
  }, [recharger, vue])
  return { liste, setListe, erreur, recharger }
}

type FiltreFaits = 'tout' | Verdict

function ListeLieux({ genre, vue, onGarde, cible }: { genre: GenreLieu; vue: boolean; onGarde: (u: Univers, occasion?: string) => void; /** la carte à montrer (depuis la fiche d'un événement) */ cible?: { id: string; n: number } | null }) {
  const racine = useRef<HTMLDivElement>(null)
  const { liste, setListe, erreur, recharger } = useEnviesLieux(racine, vue)
  const [ajout, setAjout] = useState(false)
  // « Coller un lien TikTok / Insta » sous la carte vide : ce qui a été collé part dans la feuille, qui le lit
  const [colle, setColle] = useState('')
  const [faitsOuverts, setFaitsOuverts] = useState(false)
  const [filtre, setFiltre] = useState<FiltreFaits>('tout')
  const resto = genre === 'resto'
  // le « + » en haut à droite de la Wishlist (plus de grand bouton au-dessus de la liste : Elisa, 14 déc.)
  useEffect(() => {
    if (!vue) return
    const ouvrir = () => { setColle(''); setAjout(true) }
    window.addEventListener('nidoo-envie-ajouter', ouvrir)
    return () => window.removeEventListener('nidoo-envie-ajouter', ouvrir)
  }, [vue])
  const ajouter = () => { tap(); setColle(''); setAjout(true) }

  /** Une adresse change de côté (testée, ou à refaire) : sa carte y va en glissant, et « Déjà testés » s'ouvre pour la
   *  recevoir : on voit où elle est partie, avec son avis. */
  const ranger = (id: string, patch: Partial<EnvieLieu>) => enGlissant(racine.current, () => {
    setListe((l) => l?.map((y) => (y.id === id ? { ...y, ...patch } : y)) ?? l)
    if (patch.fait_at) { setFaitsOuverts(true); setFiltre('tout') }
  }, { ample: true })

  const miens = (liste ?? []).filter((x) => x.genre === genre)
  // les envies communes d'abord (« À deux »), puis les plus récentes
  const aFaire = miens.filter((x) => !x.fait_at).sort((a, b) => enviesDe(b).length - enviesDe(a).length || b.created_at.localeCompare(a.created_at))
  const faits = miens.filter((x) => x.fait_at).sort((a, b) => (b.fait_at ?? '').localeCompare(a.fait_at ?? ''))
  const retraits = useRetraits()
  const aFaireVraiment = aFaire.filter((x) => !retraits.has(`lieu:${x.id}`))
  const nombre = aFaireVraiment.length
  // plus rien à tester : « Déjà testés » s'ouvre tout seul, pour habiller l'écran (Elisa, 15 déc.) ; tant qu'il reste
  // des adresses, il reste replié (on le rouvre d'un toucher)
  const toutFait = !!liste && aFaire.length === 0 && faits.length > 0
  useEffect(() => {
    if (toutFait) setFaitsOuverts(true)
  }, [toutFait])
  // la carte demandée par la fiche d'un événement : « Déjà testés » s'ouvre s'il le faut, la carte vient au milieu de
  // l'écran et s'entoure un instant (le passage d'onglet fini)
  const montree = useRef(0)
  useEffect(() => {
    if (!cible || !liste || montree.current === cible.n) return
    const x = liste.find((y) => y.id === cible.id && y.genre === genre)
    if (!x) return
    montree.current = cible.n
    if (x.fait_at) { setFaitsOuverts(true); setFiltre('tout') }
    window.setTimeout(() => {
      const carte = racine.current?.querySelector<HTMLElement>(`[data-glisse="${x.id}"]`)
      if (!carte) return
      carte.scrollIntoView({ block: 'center', behavior: mouvementReduit() ? 'auto' : 'smooth' })
      carte.classList.remove('carte-montree')
      void carte.offsetWidth
      carte.classList.add('carte-montree')
      window.setTimeout(() => carte.classList.remove('carte-montree'), 2600)
    }, 450)
  }, [cible, liste, genre])
  // les filtres par verdict, dès 3 adresses testées : seulement les verdicts qu'on a donnés
  const verdictsDonnes = VERDICTS.filter((v) => faits.some((x) => x.verdict === v.cle))
  const filtres = faits.length >= 3 && verdictsDonnes.length > 0
  const filtreActif: FiltreFaits = filtres && (filtre === 'tout' || verdictsDonnes.some((v) => v.cle === filtre)) ? filtre : 'tout'
  const faitsVus = filtreActif === 'tout' ? faits : faits.filter((x) => x.verdict === filtreActif)
  return (
    <div ref={racine} className="mx-4 mt-1 pb-5">
      {/* le nombre à côté du titre, comme « Déjà testés 2 » (« Restos », « Restos à tester », « 1 adresse à essayer » le
          disaient trois fois) */}
      {miens.length > 0 && <h2 className="mb-1 px-1 font-rond text-titre2">{resto ? 'Restos à tester' : 'Sorties à faire'}{nombre > 0 && <span className="ml-1.5 text-sous font-semibold text-brume"><Nombre n={nombre} /></span>}</h2>}
      {aFaire.length >= 2 && <Repli glisse="roulette" ferme={nombre < 2}><Roulette genre={genre} lieux={nombre < 2 ? aFaire : aFaireVraiment} /></Repli>}
      {erreur && <div className="groupe mt-3 p-4 text-sous text-brume" role="alert">Impossible de charger la liste.<button className="ml-2 font-bold text-teinte" onClick={() => void recharger()}>Réessayer</button></div>}
      {!liste && !erreur && <div role="status" aria-label="Chargement" className="mt-3 space-y-2">{[0, 1].map((n) => <div key={n} className="groupe flex items-center gap-3 p-3 shadow-carte" aria-hidden="true"><div className="h-[76px] w-[76px] shrink-0 animate-pulse rounded-2xl bg-teinte-doux motion-reduce:animate-none" /><div className="flex-1 space-y-3"><div className="h-4 w-3/4 animate-pulse rounded-full bg-teinte-doux motion-reduce:animate-none" /><div className="h-3 w-1/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none" /></div></div>)}</div>}
      {liste && miens.length === 0 && !erreur && (
        <div data-glisse="vide"><CarteEnvieVide
          scene={genre}
          titre={resto ? 'Une table qui te fait de l’œil\u202F?' : 'On fait quoi ce week-end\u202F?'}
          description={resto ? 'Brunch, street-food ou dîner en amoureux… Garde ici les adresses à tester.' : 'Une expo, une balade, un spectacle… Garde ici les idées qui te tentent.'}
          ajout={{ libelle: resto ? 'Ajouter un resto' : 'Ajouter une sortie', ouvrir: ajouter }}
        /></div>
      )}
      {/* tout est testé : une carte qui le dit, et de quoi ajouter la prochaine adresse sans remonter jusqu'au « + » */}
      {liste && !erreur && toutFait && (
        <div data-glisse="finie"><CarteListeFinie
          titre={resto ? 'Tu as tout testé\u202F!' : 'Tout est fait\u202F!'}
          description={resto ? 'Une nouvelle pépite repérée sur TikTok ou Instagram\u202F?' : 'Une nouvelle idée de sortie repérée\u202F?'}
          ajout={{ libelle: resto ? 'Ajouter une adresse' : 'Ajouter une sortie', ouvrir: ajouter }}
        /></div>
      )}
      {aFaire.length > 0 && <div className="mt-3 space-y-2">{aFaire.map((x, i) => <CarteLieu key={x.id} lieu={x} index={i} setListe={setListe} recharger={recharger} ranger={ranger} />)}</div>}
      {faits.length > 0 && (
        <div className="mt-5">
          <div data-glisse="deja"><TitreDeja titre={resto ? 'Déjà testés' : 'Déjà faites'} nombre={faits.length} ouvert={faitsOuverts} basculer={() => { tap(); enGlissant(racine.current, () => setFaitsOuverts((o) => !o)) }} /></div>
          {faitsOuverts && (
            <div className="anim-fondu">
              {filtres && (
                <div data-glisse="filtres" className="no-bar -mx-4 mt-1 flex gap-2 overflow-x-auto px-4 py-1" role="radiogroup" aria-label={resto ? 'Filtrer les restos testés' : 'Filtrer les sorties faites'}>
                  {[{ cle: 'tout' as const, texte: 'Tout', n: faits.length }, ...verdictsDonnes.map((v) => ({ cle: v.cle, texte: `${v.emoji} ${v.cle === 'pepite' ? 'Pépites' : v.label}`, n: faits.filter((x) => x.verdict === v.cle).length }))].map((f) => {
                    const on = filtreActif === f.cle
                    return (
                      <button key={f.cle} type="button" role="radio" aria-checked={on} onClick={() => { select(); enGlissant(racine.current, () => setFiltre(f.cle)) }}
                        className={`presse flex min-h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-note font-bold transition-colors duration-200 ${on ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}>
                        {f.texte} <span className={`tabular-nums ${on ? 'text-white/75' : 'text-brume'}`}>{f.n}</span>
                      </button>
                    )
                  })}
                </div>
              )}
              <div className="mt-1.5 space-y-2">{faitsVus.map((x, i) => <CarteLieu key={x.id} lieu={x} index={i} setListe={setListe} recharger={recharger} ranger={ranger} />)}</div>
            </div>
          )}
        </div>
      )}
      {ajout && <GarderEnvieSheet genre={genre} lien={colle} onClose={() => setAjout(false)} onGarde={(u, _, occasion) => {
        setAjout(false)
        if (u !== genre) onGarde(u, occasion)
        // la feuille s'en va d'abord, puis la nouvelle carte arrive sous les yeux
        window.setTimeout(() => window.dispatchEvent(new Event('nidoo-envies')), APRES_FEUILLE)
      }} />}
    </div>
  )
}

/** Le badge d'un verdict, en pastille claire (Elisa, 15 déc. : « lisible d'un coup d'œil »). */
export function BadgeVerdict({ cle, className = '' }: { cle: Verdict | null | undefined; className?: string }) {
  const v = VERDICTS.find((y) => y.cle === cle)
  if (!v) return <span className={`inline-flex items-center rounded-full border border-trait bg-carte px-2.5 py-0.5 text-note font-bold text-brume ${className}`}>Sans avis</span>
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-note font-bold ${className}`} style={{ background: v.fond, color: v.encre, borderColor: v.bord }}>
      <span aria-hidden="true">{v.emoji}</span> {v.label}
    </span>
  )
}

/** Le temps qu'une feuille redescende (elle met 0,3 s) : la liste ne change qu'ensuite, sinon on ne voit rien bouger. */
const APRES_FEUILLE = 240

/** « Réagir » sous une adresse ; une fois qu'on a réagi, sa réaction (la retoucher : en changer ou la retirer). */
function BoutonReagirLieu({ ma, onOuvrir }: { ma?: string; onOuvrir: (el: HTMLElement) => void }) {
  const r = reaction(ma)
  if (!r)
    return (
      <button type="button" onClick={(e) => onOuvrir(e.currentTarget)} aria-haspopup="true" aria-label="Réagir" className="presse flex min-h-11 shrink-0 select-none items-center gap-1.5 rounded-lg px-1 text-note font-bold text-brume">
        <SmilePlus size={18} strokeWidth={2.2} aria-hidden="true" /> Réagir
      </button>
    )
  return (
    <button type="button" onClick={(e) => onOuvrir(e.currentTarget)} aria-haspopup="true" aria-label={`Ta réaction : ${motDe(r)}. Toucher pour en changer ou la retirer`} className="presse flex min-h-11 min-w-0 select-none items-center">
      <span className="flex h-8 min-w-0 items-center gap-1.5 rounded-full bg-teinte-doux pl-2 pr-3 text-note font-bold text-teinte-fonce">
        <span key={r.cle} className="coeur-touche flex shrink-0"><ReactionImg r={r} size={18} /></span>
        <span className="truncate">{motDe(r)}</span>
      </span>
    </button>
  )
}

/** Ce que les proches en disent : les cœurs et les réactions les plus données, et combien ils sont ; un toucher : qui.
 *  Rien quand on est seul à avoir réagi (son bouton le dit déjà). */
function ResumeReactions({ reacs, aimeurs, moi, onQui }: { reacs: { member_id: string; emoji: string }[]; aimeurs: string[]; moi: string; onQui: () => void }) {
  const gens = [...new Set([...aimeurs, ...reacs.map((r) => r.member_id)])]
  if (!gens.some((id) => id !== moi)) return null
  const sortes = lesPlusDonnees(reacs.map((r) => r.emoji)).slice(0, aimeurs.length ? 2 : 3)
  return (
    <button type="button" onClick={onQui} aria-label={`${gens.length} ${gens.length > 1 ? 'personnes ont réagi' : 'personne a réagi'} : voir qui`} className="presse flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-1 text-note font-bold text-brume">
      <span className="flex shrink-0 -space-x-1" aria-hidden="true">
        {aimeurs.length > 0 && <span className="grid size-5 place-items-center rounded-full bg-white"><Heart size={14} strokeWidth={2.4} fill="currentColor" className="text-[#C2456E]" /></span>}
        {sortes.map((r) => <span key={r.cle} className="grid size-5 place-items-center rounded-full bg-white"><ReactionImg r={r} size={16} /></span>)}
      </span>
      {gens.length}
    </button>
  )
}

function CarteLieu({ lieu: x, index: i, setListe, recharger, ranger }: { lieu: EnvieLieu; index: number; setListe: (f: (l: EnvieLieu[] | null) => EnvieLieu[] | null) => void; recharger: () => Promise<void>; ranger: (id: string, patch: Partial<EnvieLieu>) => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const moi = state.me.id
  const [edition, setEdition] = useState(false)
  const [planifier, setPlanifier] = useState(false)
  const [partager, setPartager] = useState(false)
  const [verdict, setVerdict] = useState(false)
  // les réactions (Elisa, 21 déc. : « que les gens de la wishlist puissent liker les restos et sorties et mettre des
  // réactions ») : celles du Fil, une chacun ; « J'aime », c'est « moi aussi j'en ai envie »
  const [choixReac, setChoixReac] = useState<HTMLElement | null>(null)
  const [toutesReac, setToutesReac] = useState(false)
  const [quiReac, setQuiReac] = useState(false)
  const membre = (id: string | null) => state.members.find((m) => m.id === id) ?? (moi === id ? state.me : null)
  const reacs = Object.entries(x.reactions ?? {}).filter(([id, e]) => !!reaction(e) && !!membre(id)).map(([member_id, emoji]) => ({ member_id, emoji }))
  const maReac = reacs.find((r) => r.member_id === moi)?.emoji
  const aimeurs = (x.aussi ?? []).filter((id) => id !== x.added_by && !!membre(id))
  const reagir = async (cle: string | null) => {
    setChoixReac(null)
    setToutesReac(false)
    select()
    if (cle) retenir(cle)
    setListe((l) => l?.map((y) => (y.id === x.id ? { ...y, reactions: avecReaction(y.reactions, moi, cle) } : y)) ?? l)
    try {
      await api.reagirEnvieLieu(fid, x.id, cle)
    } catch (e) {
      toast(errorText(e), 'err')
      void recharger()
    }
  }
  const qui = membre(x.added_by)
  const testeur = x.fait_at ? membre(x.fait_par ?? null) : null
  const envies = enviesDe(x)
  const jen = envies.includes(moi)
  const lien = lienEnvie(x.lien)
  const video = !!lien && estVideo(lien)
  const fait = x.genre === 'resto' ? 'Testé' : 'Fait'
  // planifié dans l'agenda (Elisa, 20 déc.) : « Prévu dim. 27 déc. » à la place de « Planifier », et la fiche de
  // l'événement d'un toucher ; une fois passé (ou l'événement supprimé), « Planifier » revient
  const evenement = x.event_id ? state.events.find((e) => e.id === x.event_id) : undefined
  const prevu = prevuLe(evenement)
  // « Fait » au bon moment (Elisa, 21 déc. : « sois plus réfléchi pour le Fait ») : pas tant que la sortie est à venir ;
  // une fois qu'elle a eu lieu, la carte demande « Vous y êtes allés ? » (oui : l'avis, daté du jour de la sortie ;
  // pas encore : elle redevient une envie à planifier). Sans date prévue, « Fait » reste à portée, en haut à droite.
  const passee = !x.fait_at ? aConfirmer(evenement) : null
  const [faitLe, setFaitLe] = useState<string | undefined>(undefined)
  const pasEncore = async () => {
    tap()
    setListe((l) => l?.map((y) => (y.id === x.id ? { ...y, event_id: null } : y)) ?? l)
    try {
      await api.modifierEnvieLieu(fid, x.id, { event_id: null })
      window.dispatchEvent(new Event('nidoo-envies'))
      toast('C’est noté, ça reste dans vos envies')
    } catch (e) {
      toast(errorText(e), 'err')
      void recharger()
    }
  }

  const aussi = async () => {
    select()
    const oui = !jen
    setListe((l) => l?.map((y) => (y.id === x.id ? { ...y, aussi: oui ? [...new Set([...(y.aussi ?? []), moi])] : (y.aussi ?? []).filter((m) => m !== moi) } : y)) ?? l)
    try {
      await api.envieLieuAussi(fid, x.id, oui)
      if (oui && envies.length >= 1) toast(envies.length === 1 ? 'Vous êtes deux à en avoir envie 🔥' : 'Ton envie est comptée 🔥')
    } catch (e) {
      toast(errorText(e), 'err')
      void recharger()
    }
  }
  // J'aime, Réagir, et ce que les proches en disent (un toucher : qui)
  const social = (
    <>
      {x.added_by !== moi && !x.fait_at && (
        <button type="button" onClick={() => void aussi()} aria-pressed={jen} aria-label={jen ? 'Je n’aime plus' : 'J’aime, j’en ai envie aussi'} className={`presse flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-1 text-note font-bold ${jen ? 'text-[#C2456E]' : 'text-brume'}`}>
          <Heart key={String(jen)} size={18} strokeWidth={2.3} fill={jen ? 'currentColor' : 'none'} className={jen ? 'coeur-touche' : ''} aria-hidden="true" /> J’aime
        </button>
      )}
      <BoutonReagirLieu ma={maReac} onOuvrir={(el) => { select(); setChoixReac(el) }} />
      <ResumeReactions reacs={reacs} aimeurs={x.fait_at ? [] : aimeurs} moi={moi} onQui={() => { tap(); setQuiReac(true) }} />
    </>
  )
  // « Y retourner » : l'adresse revient dans la liste à tester (son verdict s'efface avec)
  const remettre = async () => {
    tap()
    ranger(x.id, { fait_at: null, verdict: null, avis: '' })
    try {
      await api.modifierEnvieLieu(fid, x.id, { fait_at: null, verdict: null, avis: '' })
    } catch (e) {
      toast(errorText(e), 'err')
      void recharger()
    }
  }

  // « Retirer de la liste » : la carte se barre à sa place, « Annuler » la rend (Elisa, 17 déc. ; plus de « Retirer de vos
  // envies ? » à confirmer)
  const retrait = useRetraits().get(`lieu:${x.id}`)
  const retirer = () => {
    choc()
    setEdition(false)
    void retirerSurPlace({
      cle: `lieu:${x.id}`,
      nom: x.titre,
      feuille: true,
      faire: async () => {
        await finDuPli()
        try {
          await api.retirerEnvieLieu(fid, x.id)
        } catch (e) {
          toast(errorText(e), 'err')
        }
        await recharger()
      },
    })
  }
  if (retrait) return <Repli glisse={x.id} retire={retrait.cle} ferme={retrait.phase === 'part'}><LigneRetiree nom={x.titre} retrait={retrait} className="groupe min-h-[60px] py-2 pl-4 pr-3 shadow-carte" /></Repli>

  return (
    <article data-glisse={x.id} data-retire={`lieu:${x.id}`} className="groupe agenda-entre @container p-3 shadow-carte" style={{ animationDelay: Math.min(i * 40, 220) + 'ms' }}>
      <div className="flex items-start gap-3">
        {/* la vignette ; la vidéo d'origine (ou le lien) en badge sur son coin (Elisa, 15 déc. : le ▶ seul, entre deux
            boutons, passait pour un décor) ; en violet, comme tout ce qui s'ouvre (17 déc.) */}
        <div className={`relative shrink-0 ${x.fait_at ? 'size-16' : 'size-[76px]'}`}>
          <div className="flex size-full items-center justify-center overflow-hidden rounded-2xl bg-doux">
            {x.photo ? <img src={x.photo} alt="" className="h-full w-full object-cover" loading="lazy" /> : <IconeUnivers genre={x.genre} taille={x.fait_at ? 38 : 44} nu />}
          </div>
          {lien && (
            <a href={lien} target="_blank" rel="noopener noreferrer" aria-label={video ? `Voir la vidéo de ${x.titre}` : `Ouvrir le lien de ${x.titre}`}
              className="presse absolute -bottom-1.5 -right-1.5 grid size-10 place-items-center">
              <span className="grid size-7 place-items-center rounded-full bg-teinte text-white shadow-[0_2px_6px_rgba(0,0,0,0.25)] ring-2 ring-carte">
                {video ? <Play size={12} strokeWidth={2.6} fill="currentColor" className="ml-px" aria-hidden="true" /> : <Link size={13} strokeWidth={2.6} aria-hidden="true" />}
              </span>
            </a>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <p data-nom="" className="line-clamp-2 min-w-0 flex-1 wrap-break-word text-sous font-semibold leading-snug">{x.titre}</p>
            {/* déjà testé : son verdict en badge ; le toucher rouvre l'avis, pour le nuancer ou en donner un */}
            {x.fait_at && (
              <button type="button" onClick={() => { tap(); setVerdict(true) }} aria-label={x.verdict ? `Modifier l’avis : ${VERDICTS.find((v) => v.cle === x.verdict)?.label}` : 'Donner un avis'} className="presse -my-1.5 -mr-1 flex min-h-9 shrink-0 items-center px-1">
                <BadgeVerdict cle={x.verdict} />
              </button>
            )}
            {/* pas encore testé : « Testé » à la même place (Elisa, 21 déc. : « le testé on peut le mettre autre part »),
                une case neutre (14 déc. : en vert, on croyait le resto déjà testé). Le « … » passe en bas à droite, comme
                sur les adresses déjà testées. */}
            {!x.fait_at && !prevu && !passee && (
              <button type="button" onClick={() => { tap(); setFaitLe(undefined); setVerdict(true) }} aria-label={x.genre === 'resto' ? 'Marquer comme testé' : 'Marquer comme fait'} className="presse cible -mr-0.5 -mt-[3px] flex h-7 shrink-0 items-center gap-1 rounded-full bg-carte pl-2 pr-2.5 text-note font-bold text-encre shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.16)]">
                {/* plus petite qu'une ligne et demie, et rien de négatif dessous : elle ne mord plus sur l'adresse
                    (Elisa, 21 déc. : « pas top le chevauchement ») ; la zone qu'on touche reste de 44 pt (cible) */}
                <Circle size={14} strokeWidth={2.4} className="text-pale" aria-hidden="true" /> {fait}
              </button>
            )}
          </div>
          {x.adresse && <AdresseTouche adresse={x.adresse} lieu={ouEst(x)} lien={lien} />}
          {envies.length >= 2 && !x.fait_at && <p className="mt-0.5 text-note font-bold text-[#A4431E]">🔥 {envies.length === 2 ? 'À deux' : `À ${envies.length}`}</p>}
          {x.fait_at
            ? x.avis && <p className="mt-1.5 line-clamp-3 rounded-xl bg-doux px-2.5 py-1.5 text-legende italic text-encre/80">« {x.avis} »</p>
            : x.note && <p className="mt-0.5 line-clamp-2 text-legende italic text-brume">« {x.note} »</p>}
          {!x.fait_at && (
            <p className="mt-1 flex items-center gap-1.5 text-note text-brume">
              {qui && <Avatar m={qui} size={18} />}
              <span className="truncate">{`${qui ? (qui.id === moi ? 'Ajouté par toi' : 'Ajouté par ' + qui.display_name) : 'Ajouté'} · ${ago(x.created_at)}`}</span>
            </p>
          )}
          {/* qui l'a testé (Elisa, 15 déc.) ; les plus anciens ne le disent pas */}
          {x.fait_at && (
            <p className="mt-1 flex items-center gap-1.5 text-note text-brume">
              {testeur && <Avatar m={testeur} size={18} />}
              <span className="truncate">{testeur ? `${fait} par ${testeur.id === moi ? 'toi' : testeur.display_name}` : fait} · {ago(x.fait_at)}</span>
            </p>
          )}
        </div>
      </div>
      {x.fait_at ? (
        // déjà testé : les réactions, et deux gestes discrets (y retourner, modifier)
        <div className="mt-2.5 flex items-center gap-x-1.5 border-t border-trait pt-0.5 -mb-1 text-note text-brume">
          {social}
          <button type="button" onClick={() => void remettre()} className="presse ml-auto flex min-h-11 shrink-0 items-center gap-1 px-1.5 font-bold text-teinte-fonce">
            <RotateCcw size={14} strokeWidth={2.4} aria-hidden="true" /> Y retourner
          </button>
          <button type="button" onClick={() => setEdition(true)} aria-label={`Modifier ${x.titre}`} className="presse -mr-1.5 grid size-10 shrink-0 place-items-center rounded-full text-brume"><MoreHorizontal size={18} /></button>
        </div>
      ) : (
        <>
        {passee && (
          <div className="mt-2.5 rounded-[18px] bg-teinte-doux/70 px-3 pb-2.5 pt-2" role="group" aria-label="La sortie a eu lieu">
            <p className="text-note font-bold text-encre">Vous y êtes allés {jourPasse(passee)} ?</p>
            <div className="mt-1.5 flex items-center gap-1">
              <button type="button" onClick={() => { tap(); setFaitLe(passee.toISOString()); setVerdict(true) }} className="presse flex min-h-9 items-center gap-1.5 rounded-full bg-teinte px-3 text-note font-bold text-white">
                <Check size={15} strokeWidth={2.8} aria-hidden="true" /> Oui, on donne notre avis
              </button>
              <button type="button" onClick={() => void pasEncore()} className="presse min-h-11 px-2.5 text-note font-bold text-teinte-fonce">Pas encore</button>
            </div>
          </div>
        )}
        {/* un seul bouton plein (« Y aller ») ; les autres en mots (Elisa, 11 déc. : « ça fait trop »). Tant que la carte
            demande « Vous y êtes allés ? », pas de « Y aller » (Elisa, 21 déc.) : le « … » passe à côté de « Partager » */}
        {!passee && <div className="mt-2 flex items-center gap-x-2.5">
          <button type="button" onClick={() => void ouvrirLieu(ouEst(x), undefined, ficheDe(lien))} className="presse cible flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-teinte px-3.5 text-note font-bold text-white">
            <Navigation size={14} strokeWidth={2.6} aria-hidden="true" /> Y aller
          </button>
          {prevu && x.event_id ? (
            <button type="button" onClick={() => { tap(); allerALEvenement(x.event_id!) }} aria-label={`${prevu} : voir dans l’agenda`} className="presse flex min-h-11 min-w-0 items-center gap-1.5 text-note font-bold text-teinte-fonce">
              <CalendarCheck size={14} strokeWidth={2.4} aria-hidden="true" className="shrink-0 max-[389px]:hidden" /> <span className="truncate">{prevu}</span>
            </button>
          ) : !passee && (
            <button type="button" onClick={() => { tap(); setPlanifier(true) }} className="presse flex min-h-11 shrink-0 items-center gap-1.5 text-note font-bold text-teinte-fonce">
              <CalendarPlus size={14} strokeWidth={2.4} aria-hidden="true" className="max-[389px]:hidden" /> Planifier
            </button>
          )}
          <button type="button" onClick={() => setEdition(true)} aria-label={`Modifier ${x.titre}`} className="presse -mr-1.5 ml-auto grid size-10 shrink-0 place-items-center rounded-full text-brume"><MoreHorizontal size={19} /></button>
        </div>}
        {/* J'aime, Réagir, Partager : ensemble, sous un trait, comme sous une publication du Fil */}
        <div className={`flex items-center gap-x-1.5 pt-0.5 -mb-1 ${passee ? 'mt-1' : 'mt-1.5 border-t border-trait'}`}>
          {social}
          {/* dans le Fil, quand on veut (Elisa, 17 déc.) ; sur un iPhone étroit, son icône seule */}
          <button type="button" onClick={() => { tap(); setPartager(true) }} aria-label={`Partager ${x.titre} dans le fil`} className="presse ml-auto flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg px-1 text-note font-bold text-brume @max-[340px]:min-w-10">
            <Share2 size={17} strokeWidth={2.3} aria-hidden="true" className="shrink-0" /> <span className="@max-[340px]:hidden">Partager</span>
          </button>
          {passee && <button type="button" onClick={() => setEdition(true)} aria-label={`Modifier ${x.titre}`} className="presse -mr-1.5 grid size-10 shrink-0 place-items-center rounded-full text-brume"><MoreHorizontal size={19} /></button>}
        </div>
        </>
      )}
      {choixReac && <ChoixRapide ancre={choixReac} ma={maReac} onChoix={(c) => void reagir(c)} onPlus={() => { tap(); setChoixReac(null); setToutesReac(true) }} onClose={() => setChoixReac(null)} />}
      {toutesReac && <ToutesReactions ma={maReac} onChoix={(c) => void reagir(c)} onClose={() => setToutesReac(false)} />}
      {quiReac && <QuiAReagi liste={reacs} aiment={x.fait_at ? [] : aimeurs} onClose={() => setQuiReac(false)} />}
      {edition && <ModifierLieuSheet lieu={x} onClose={() => setEdition(false)} onRetirer={retirer} onFini={() => { setEdition(false); window.setTimeout(() => void recharger(), APRES_FEUILLE) }}
        // déjà fait alors qu'elle était prévue plus tard : c'est ici (la pastille ne s'affiche pas tant que c'est à venir)
        onFait={!x.fait_at && prevu ? () => { setEdition(false); setFaitLe(undefined); window.setTimeout(() => setVerdict(true), APRES_FEUILLE) } : undefined} />}
      {planifier && surEcran(<EventSheet modele={sortiePourAgenda(x)} kind={x.genre === 'resto' ? 'repas' : 'sortie'} envie0={x} onClose={() => setPlanifier(false)} />)}
      {partager && <PartagerEnvieSheet envie={{ genre: x.genre, titre: x.titre, adresse: x.adresse, lien: lienEnvie(x.lien), photo: x.photo }} onClose={() => setPartager(false)} />}
      {verdict && <VerdictSheet lieu={x} edition={!!x.fait_at} faitLe={faitLe} onClose={() => setVerdict(false)} onFini={(patch) => {
        setVerdict(false)
        window.setTimeout(() => { ranger(x.id, patch); window.setTimeout(() => void recharger(), 600) }, APRES_FEUILLE)
      }} />}
    </article>
  )
}

/** « On mange où ? » : quand personne ne veut choisir, Nidoo tire au sort parmi les adresses pas encore testées. */
function Roulette({ genre, lieux }: { genre: GenreLieu; lieux: EnvieLieu[] }) {
  const [tirage, setTirage] = useState<EnvieLieu | null>(null)
  const [tourne, setTourne] = useState(false)
  const [planifier, setPlanifier] = useState(false)
  const minuterie = useRef(0)
  useEffect(() => () => window.clearInterval(minuterie.current), [])
  const lancer = () => {
    if (tourne) return
    tap()
    // un tirage au hasard, mais pas deux fois le même d'affilée ; « À deux » a un peu plus de chances
    const urne = lieux.flatMap((x) => (enviesDe(x).length >= 2 ? [x, x] : [x])).filter((x) => x.id !== tirage?.id)
    const final = urne[Math.floor(Math.random() * urne.length)] ?? lieux[0]
    if (mouvementReduit()) {
      setTirage(final)
      success()
      return
    }
    setTourne(true)
    let n = 0
    minuterie.current = window.setInterval(() => {
      n++
      if (n >= 12) {
        window.clearInterval(minuterie.current)
        setTirage(final)
        setTourne(false)
        success()
        return
      }
      select()
      setTirage(lieux[n % lieux.length])
    }, 70 + n * 6)
  }
  return (
    <section className="groupe mt-3 p-3 shadow-carte" aria-label={genre === 'resto' ? 'On mange où ?' : 'Une sortie au hasard'}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sous font-bold">{genre === 'resto' ? 'On mange où ?' : 'On fait quoi ?'}</p>
          <p className="text-note text-brume">{genre === 'resto' ? 'Personne n’arrive à choisir ? Je tire au sort.' : 'Une sortie au hasard parmi vos envies.'}</p>
        </div>
        <button type="button" onClick={lancer} disabled={tourne} className="presse flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-teinte px-3.5 text-note font-bold text-white">
          <Dices size={17} strokeWidth={2.4} className={tourne ? 'animate-spin motion-reduce:animate-none' : ''} aria-hidden="true" /> {tirage && !tourne ? 'Relancer' : 'Choisir pour nous'}
        </button>
      </div>
      {tirage && (
        <div className="mt-3 rounded-2xl bg-teinte-doux p-2.5" aria-live="polite">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/60">
              {tirage.photo ? <img src={tirage.photo} alt="" className="h-full w-full object-cover" /> : <IconeUnivers genre={genre} taille={40} nu />}
            </div>
            <div className="min-w-0 flex-1 text-teinte-fonce">
              {!tourne && <p className="text-note font-bold uppercase tracking-wide opacity-80">Le hasard a choisi</p>}
              <p className="truncate text-sous font-extrabold">{tirage.titre}</p>
              {tirage.adresse && (tourne ? <p className="truncate text-note opacity-80">{tirage.adresse}</p> : <AdresseTouche adresse={tirage.adresse} lieu={ouEst(tirage)} lien={lienEnvie(tirage.lien)} className="text-note" />)}
            </div>
          </div>
          {!tourne && (
            <div className="anim-entre mt-2.5 flex gap-2">
              <button type="button" onClick={() => void ouvrirLieu(ouEst(tirage), undefined, ficheDe(lienEnvie(tirage.lien)))} className="presse flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-teinte text-note font-bold text-white"><Navigation size={14} strokeWidth={2.6} aria-hidden="true" /> Y aller</button>
              <button type="button" onClick={() => setPlanifier(true)} className="presse flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-white text-note font-bold text-teinte-fonce"><CalendarPlus size={14} strokeWidth={2.4} aria-hidden="true" /> Planifier</button>
            </div>
          )}
        </div>
      )}
      {planifier && tirage && surEcran(<EventSheet modele={sortiePourAgenda(tirage)} kind={tirage.genre === 'resto' ? 'repas' : 'sortie'} envie0={tirage} onClose={() => setPlanifier(false)} />)}
    </section>
  )
}

/** « Testé ✓ » : alors, c'était comment ? Le verdict, un mot à retenir, et (si on veut) on le raconte dans le Fil.
 *  Rouverte depuis le badge d'une adresse déjà testée (Elisa, 15 déc.), elle reprend son verdict pour le nuancer. */
function VerdictSheet({ lieu, edition = false, faitLe, onClose, onFini }: { lieu: EnvieLieu; edition?: boolean; /** le jour de la sortie prévue (sinon : maintenant) */ faitLe?: string; onClose: () => void; /** ce qui vient d'être gardé */ onFini: (patch: Partial<EnvieLieu>) => void }) {
  const { state, api, toast } = useHome()
  const [choix, setChoix] = useState<Verdict | null>(edition ? lieu.verdict ?? null : null)
  const [avis, setAvis] = useState(edition ? lieu.avis ?? '' : '')
  // un avis qu'on change après coup ne repart pas dans le Fil, sauf si on le demande
  const [partager, setPartager] = useState(!edition)
  const zone = useRef<HTMLDivElement>(null)
  const champAvis = useRef<HTMLTextAreaElement>(null)
  const [busy, setBusy] = useState(false)
  const resto = lieu.genre === 'resto'
  // le commentaire est un vrai champ, d'une ligne, qui grandit jusqu'à quatre lignes en écrivant
  useLayoutEffect(() => {
    const z = champAvis.current
    if (!z) return
    z.style.height = 'auto'
    z.style.height = Math.min(z.scrollHeight, 112) + 'px'
  }, [avis])
  const enregistrer = async (avecVerdict: boolean, el: Element | null) => {
    if (busy) return
    setBusy(true)
    try {
      const v = avecVerdict ? VERDICTS.find((x) => x.cle === choix) : undefined
      const mot = avecVerdict ? avis.trim().slice(0, 200) : ''
      const patch = { ...(edition && lieu.fait_at ? {} : { fait_at: faitLe ?? new Date().toISOString() }), verdict: v?.cle ?? null, avis: mot }
      await api.modifierEnvieLieu(state.family.id, lieu.id, patch)
      let dansLeFil = false
      if (v && partager) {
        // la carte du Fil : la photo de l'adresse, le verdict, l'adresse, l'avis et le lien
        const photo = blobDeDataUrl(lieu.photo)
        const body = texteVerdict({ verdict: v.cle, genre: lieu.genre, titre: lieu.titre, adresse: lieu.adresse, avis: mot, lien: lienEnvie(lieu.lien) })
        dansLeFil = await api.postMoment(state.family.id, state.me.id, { body, ...(photo ? { blob: photo } : {}) })
          .then(() => true, () => (toast('Avis enregistré. Le partage dans le fil a échoué.', 'err'), false))
      }
      success()
      if (el) petille(el)
      // l'adresse passe dans « Déjà testés » sous les yeux : un mot seulement quand l'avis part ailleurs (le Fil)
      if (dansLeFil) toast('Avis partagé dans le fil')
      // (la base note elle-même qui l'a testé : c'est moi)
      onFini({ ...patch, ...(patch.fait_at ? { fait_par: state.me.id } : {}) })
    } catch (e) {
      toast(errorText(e), 'err')
      setBusy(false)
    }
  }
  const formId = useId()
  return (
    <AuDessus>
      <Sheet title="Alors, c’était comment ?" onClose={onClose} footer={
        <>
          {/* « Enregistrer mon verdict » ne s'allume qu'une fois un verdict choisi (Elisa, 15 déc.) ; l'autre issue dit
              ce qu'elle fait */}
          <ValiderEnvie form={formId} disabled={busy || !choix}>{busy ? 'Enregistrement…' : 'Enregistrer mon verdict'}</ValiderEnvie>
          {!edition && <button type="button" disabled={busy} onClick={() => void enregistrer(false, null)} className="presse mx-auto flex min-h-11 items-center px-3 text-sous font-semibold text-brume">{resto ? 'Marquer comme testé sans avis' : 'Marquer comme fait sans avis'}</button>}
        </>
      }>
        <form id={formId} className="-mb-5 space-y-4 pt-1 [@media(max-height:680px)]:space-y-2.5"
          onSubmit={(e) => { e.preventDefault(); if (choix) void enregistrer(true, zone.current) }}>
          <div ref={zone}>
            <p className="mb-2 text-sous font-bold wrap-anywhere">{lieu.titre}</p>
            <ChoixEnvie titre="Mon verdict" valeur={choix} choisir={setChoix} disabled={busy}
              options={VERDICTS.map((v) => ({ key: v.cle, emoji: v.emoji, label: v.label }))} />
          </div>
          <DetailsEnvie disabled={busy}>
            <label className="flex items-start gap-2.5 py-3 text-brume focus-within:text-teinte">
              <MessageSquareText size={18} className="mt-[3px] shrink-0" aria-hidden="true" />
              <textarea ref={champAvis} rows={2} className="min-w-0 flex-1 resize-none bg-transparent text-corps leading-snug text-encre outline-hidden placeholder:text-pale"
                aria-label="Mon commentaire" value={avis} maxLength={200} enterKeyHint="done"
                placeholder={resto ? 'Un plat coup de cœur, une ambiance, un conseil\u202F?' : 'Un moment fort, un conseil, à refaire\u202F?'}
                onChange={(e) => setAvis(e.target.value.replace(/\n/g, ' '))}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur() } }} />
            </label>
            <BasculeEnvie active={partager} onChange={setPartager}>
              <UsersRound size={18} className="shrink-0 text-brume" aria-hidden="true" /> Partager dans le fil
            </BasculeEnvie>
          </DetailsEnvie>
        </form>
      </Sheet>
    </AuDessus>
  )
}

const categoriesLieux = (['resto', 'lieu'] as const).map((key) => ({ key, label: UNIVERS[key].court, scene: key }))
const categoriesEnvies = [{ key: 'cadeau', label: UNIVERS.cadeau.court, scene: 'cadeau' }, ...categoriesLieux] as const

function ChampsLieu({ genre, titre, adresse, note, onTitre, onAdresse, onNote, busy, image, surCarte, enPlus, lecture = false }: {
  genre: GenreLieu; titre: string; adresse: string; note: string
  onTitre: (v: string) => void; onAdresse: (v: string, point?: Situe | null) => void; onNote: (v: string) => void
  busy: boolean; image?: string | null; surCarte?: boolean
  /** des lignes de plus dans « Détails », sous la note (les photos, « Partager dans le Fil ») */
  enPlus?: React.ReactNode
  /** pendant la lecture d'un lien ou d'une photo : le nom et l'adresse pulsent, là où ils vont se remplir */
  lecture?: boolean
}) {
  const nom = useId()
  return (
    <>
      <div>
        <label htmlFor={nom} className="block text-sous font-bold">{genre === 'resto' ? 'Nom du resto' : 'Nom de la sortie'}</label>
        <div className="mt-1.5 flex items-center gap-2">
          {image && <img src={image} alt="" className="anim-pop size-12 shrink-0 rounded-[14px] object-cover" />}
          <input enterKeyHint="done" id={nom} className={`champ min-w-0 flex-1 ${lecture ? 'animate-pulse motion-reduce:animate-none' : ''}`} value={titre} maxLength={80} readOnly={busy || lecture}
            placeholder={genre === 'resto' ? 'Ex. Chez Lulu' : 'Ex. Musée d’Orsay'} onChange={(e) => onTitre(e.target.value)} required />
        </div>
      </div>
      <DetailsEnvie disabled={busy} lecture={lecture}>
        <ChampLieu dansEnvie surCarte={surCarte} recents={[]} value={adresse} onChange={onAdresse}
          label="Adresse ou ville" placeholder="Adresse ou ville"
          onChoisi={(s) => {
            const choix = adresseEnvie(s)
            if (choix.nom && !titre.trim()) onTitre(choix.nom)
            onAdresse(choix.adresse, choix.point)
          }} />
        <label className="flex items-center gap-2.5 border-t border-trait text-brume focus-within:text-teinte">
          <StickyNote size={18} className="shrink-0" aria-hidden="true" />
          <input enterKeyHint="done" className="min-h-12 min-w-0 flex-1 bg-transparent text-corps text-encre outline-hidden placeholder:text-pale" aria-label="Note"
            value={note} maxLength={200} placeholder="Ajouter une note" onChange={(e) => onNote(e.target.value)} />
        </label>
        {enPlus}
      </DetailsEnvie>
    </>
  )
}

function ModifierLieuSheet({ lieu, onClose, onRetirer, onFini, onFait }: { lieu: EnvieLieu; onClose: () => void; onRetirer: () => void; onFini: () => void; /** déjà fait, en avance sur la date prévue */ onFait?: () => void }) {
  const { state, api, toast } = useHome()
  const [titre, setTitre] = useState(lieu.titre)
  const [adresse, setAdresse] = useState(lieu.adresse)
  const [selection, setSelection] = useState<Situe | null>(null)
  const [note, setNote] = useState(lieu.note)
  const [genre, setGenre] = useState<GenreLieu>(lieu.genre)
  const [busy, setBusy] = useState(false)
  const faire = async (f: () => Promise<void>, msg: string) => {
    if (busy) return
    setBusy(true)
    try {
      await f()
      success()
      toast(msg)
      onFini()
    } catch (e) {
      toast(errorText(e), 'err')
      setBusy(false)
    }
  }
  const enregistrer = async () => {
    const t = titre.trim().slice(0, 80)
    const a = adresse.trim().slice(0, 160)
    const change = t !== lieu.titre || a !== lieu.adresse || genre !== lieu.genre
    const point = selection ?? (change ? pointApres(await situerEnvie(t, a, genre, 4000), a !== lieu.adresse) : undefined)
    await api.modifierEnvieLieu(state.family.id, lieu.id, { titre: t, adresse: a, note: note.trim().slice(0, 200), genre, ...(point !== undefined ? { lat: point?.lat ?? null, lon: point?.lon ?? null } : {}) })
  }
  const formId = useId()
  return (
    <AuDessus>
        <Sheet title={genre === 'resto' ? 'Modifier le resto' : 'Modifier la sortie'} onClose={onClose}
          footer={
            <div className="grid w-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
              <button type="button" disabled={busy} onClick={onRetirer} aria-label="Retirer de la liste"
                className="presse flex min-h-[52px] items-center justify-center gap-1.5 rounded-full bg-[#FDEBE9] px-2 text-sous font-bold text-[#B42318] disabled:opacity-50">
                <Trash2 size={18} strokeWidth={2.3} aria-hidden="true" className="shrink-0 max-[359px]:hidden" />
                Retirer
              </button>
              <div className="min-w-0 [&_button]:h-full [&_button]:px-2! [&_button]:[overflow-wrap:anywhere] [&>div]:h-full">
                <ValiderEnvie form={formId} disabled={busy || !titre.trim()}>{busy ? 'Enregistrement…' : 'Enregistrer'}</ValiderEnvie>
              </div>
            </div>
          }>
          <form id={formId} data-ok className="-mb-5 space-y-4 pt-1 [@media(max-height:680px)]:space-y-2.5"
            onSubmit={(e) => { e.preventDefault(); if (titre.trim()) void faire(enregistrer, 'Modifié') }}>
            <ChoixEnvie titre="Catégorie" options={categoriesLieux} valeur={genre} choisir={setGenre} disabled={busy} />
            <ChampsLieu genre={genre} titre={titre} adresse={adresse} note={note} onTitre={setTitre}
              onAdresse={(v, p) => { setAdresse(v); setSelection(p ?? null) }}
              surCarte={!!selection || (adresse === lieu.adresse && lieu.lat != null && lieu.lon != null)}
              onNote={setNote} busy={busy} image={lieu.photo} />
            {onFait && (
              <button type="button" disabled={busy} onClick={onFait} className="presse mx-auto flex min-h-11 items-center gap-1.5 px-3 text-sous font-semibold text-teinte-fonce">
                <Check size={16} strokeWidth={2.6} aria-hidden="true" /> {genre === 'resto' ? 'Déjà testé ? Donner notre avis' : 'Déjà fait ? Donner notre avis'}
              </button>
            )}
          </form>
        </Sheet>
    </AuDessus>
  )
}

/** La fiche d'une envie touchée sur la Carte : où c'est, y aller, la vidéo. */
export function FicheEnvieSheet({ lieu, onClose }: { lieu: EnvieLieu; onClose: () => void }) {
  const { state } = useHome()
  const lien = lienEnvie(lieu.lien)
  const qui = state.members.find((m) => m.id === lieu.added_by) ?? (state.me.id === lieu.added_by ? state.me : null)
  const v = VERDICTS.find((y) => y.cle === lieu.verdict)
  return surEcran(
    <Sheet title={lieu.genre === 'resto' ? 'Resto à tester' : 'Sortie à faire'} onClose={onClose}>
      <div className="space-y-4 px-4 pb-5">
        <div className="flex items-start gap-3">
          <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-doux">
            {lieu.photo ? <img src={lieu.photo} alt="" className="h-full w-full object-cover" /> : <IconeUnivers genre={lieu.genre} taille={44} nu />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-corps font-bold">{lieu.titre}</p>
            {lieu.adresse && <AdresseTouche adresse={lieu.adresse} lieu={ouEst(lieu)} lien={lien} className="text-sous" />}
            {v && <p className="mt-1 text-note font-bold" style={{ color: v.encre }}>{v.emoji} {v.label}{lieu.avis ? ` · « ${lieu.avis} »` : ''}</p>}
            {qui && <p className="mt-1 text-note text-brume">Ajouté par {qui.id === state.me.id ? 'toi' : qui.display_name}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          <Btn className="flex-1" onClick={() => void ouvrirLieu(ouEst(lieu), undefined, ficheDe(lien))}><Navigation size={17} /> Y aller</Btn>
          {lien && <a href={lien} target="_blank" rel="noopener noreferrer" className="presse flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-teinte-doux text-sous font-bold text-teinte-fonce">{estVideo(lien) ? <><Play size={16} fill="currentColor" aria-hidden="true" /> La vidéo</> : <><Link size={16} aria-hidden="true" /> Le lien</>}</a>}
        </div>
      </div>
    </Sheet>,
  )
}

type QuoiLu = 'lien' | 'photo' | 'pdf' | 'texte'
type Lecture = { e: 'rien' } | { e: 'lecture'; quoi: QuoiLu } | { e: 'lu'; inconnu: boolean; vide: boolean; recette?: boolean } | { e: 'souci'; texte: string }
const LIT_COURT: Record<QuoiLu, string> = {
  lien: 'Analyse du lien…',
  photo: 'Analyse de la photo…',
  pdf: 'Lecture du PDF…',
  texte: 'Lecture du texte…',
}
const LIT_ENVIE: Record<QuoiLu, string> = {
  lien: 'Recherche du nom et de l’adresse…',
  photo: 'Analyse de la photo…',
  pdf: 'Lecture du document…',
  texte: 'Recherche du nom, de l’adresse et du prix…',
}
const SOUCIS: Record<string, string> = {
  lien: 'Impossible d’ouvrir ce lien. Vérifie l’adresse ou saisis les informations manuellement.',
  limite: 'Limite d’import atteinte pour aujourd’hui. Tu peux saisir les informations manuellement.',
  carte: 'Aucun lieu détecté. Saisis son nom pour rechercher l’adresse.',
}
type Repere = { genre: GenreLieu; titre: string; adresse: string; coche: boolean }

/**
 * « Garder dans nos envies » : un lien (collé, ou venu du Fil) devient un resto, une sortie ou un cadeau. Nidoo lit le
 * lien (son nom, son adresse, sa photo), le retrouve sur la carte, et propose où le ranger ; on peut changer d'univers
 * d'un toucher. Une vidéo « top 3 » : les adresses repérées, cochées, ajoutées d'un coup. Déjà dans la liste (ajouté
 * par un proche) : pas de doublon, « Moi aussi » à la place.
 */
export function GarderEnvieSheet({ lien: lienInitial = '', genre: genreInitial, genreSur = false, avecLien = true, momentId = null, titre: titreFeuille, onClose, onGarde, onRepas, onRecette }: { lien?: string; genre?: Univers; /** on vient de choisir la catégorie soi-même : la lecture du lien ne la change pas */ genreSur?: boolean; avecLien?: boolean; momentId?: string | null; titre?: string; onClose: () => void; onGarde: (u: Univers, titre: string, occasion?: string, membre?: string) => void; onRepas?: (jour?: string) => void; onRecette?: (r: Recette) => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const moi = state.me.id
  const formId = useId()
  const champLien = useRef<HTMLInputElement>(null)
  const saisie = useRef({ titre: '', adresse: '' })
  const [url, setUrl] = useState(lienInitial)
  const [lecture, setLecture] = useState<Lecture>(lienInitial ? { e: 'lecture', quoi: 'lien' } : { e: 'rien' })
  const [univers, setUnivers] = useState<Univers | null>(genreInitial ?? null)
  const [titre, setTitre] = useState('')
  const [adresse, setAdresse] = useState('')
  const [prix, setPrix] = useState('')
  const [note, setNote] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [apercu, setApercu] = useState<string | null>(null)
  const [deja, setDeja] = useState<{ u: Univers; lieu?: EnvieLieu } | null>(null)
  const [point, setPoint] = useState<(Situe & { pour: string }) | null>(null)
  // Le point choisi à la main reste lié à l'adresse, même si on complète le nom ensuite.
  const [selection, setSelection] = useState<Situe | null>(null)
  const pointChoisi = selection?.adresse === adresse.trim() ? selection : null
  const [reperes, setReperes] = useState<Repere[]>([])
  const [recette, setRecette] = useState(false)
  const [plats, setPlats] = useState(false)
  const [busy, setBusy] = useState(false)
  // « Partager dans le Fil » quand on ajoute (Elisa, 14 déc.) ; plus de photos à joindre pour un resto ou une sortie
  // (Elisa, 20 déc. : « pas besoin ici ») : la photo de la carte vient du lien
  const [publier, setPublier] = useState(false)
  const [message, setMessage] = useState('')
  const vivant = useRef(true)
  const tour = useRef(0)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])
  useLecteurPret('mots')

  const cherche = (t: string, a: string, g: GenreLieu) => `${g}|${t.trim()}|${a.trim()}`
  const situer = async (t: string, a: string, g: GenreLieu, n: number) => {
    // ce qu'on avait tapé au moment de la lecture : si on y retouche pendant la recherche, c'est la main qui gagne
    const { titre: titreTape, adresse: adresseTapee } = saisie.current
    const p = await situerEnvie(t, a, g)
    if (!p || n !== tour.current || !vivant.current) return
    const precise = p.adresse && (!/\d/.test(a) || p.adresse.length > a.length) ? p.adresse : a
    if (saisie.current.adresse !== adresseTapee || saisie.current.titre !== titreTape) return
    setPoint({ ...p, pour: cherche(t, precise, g) })
    setAdresse((x) => x === a ? precise : x)
  }

  const lire = async (brut: string) => {
    const l = lienEnvie(brut.trim())
    if (!l) {
      setLecture({ e: 'souci', texte: SOUCIS.lien })
      return
    }
    const n = ++tour.current
    setUrl(l)
    setApercu(null)
    setLecture({ e: 'lecture', quoi: 'lien' })
    setDeja(null)
    setReperes([])
    setPoint(null)
    // déjà rangé ? (même lien, dans les restos, les sorties ou ma wishlist)
    const ranges = Promise.all([api.enviesLieux(fid).catch(() => []), api.envies(fid).catch(() => null)])
    const verifier = (lien: string) => void ranges.then(([lieux, envies]) => {
      if (n !== tour.current || !vivant.current) return
      const cle = cleLienEnvie(lien)
      const x = lieux.find((y) => cleLienEnvie(y.lien) === cle)
      if (x) setDeja({ u: x.genre, lieu: x })
      else if (envies?.wishes.some((w) => w.owner_id === moi && cleLienEnvie(w.link) === cle)) setDeja({ u: 'cadeau' })
    })
    verifier(l)
    try {
      const r = await api.lireEnvie(l)
      if (n !== tour.current || !vivant.current) return
      // un lien court mourra un jour : on garde l'adresse où il mène (et deux partages de la même vidéo se reconnaissent)
      const durable = lienDurable(l, r.lien)
      if (durable !== l) { setUrl(durable); verifier(durable) }
      appliquer(r, n, null)
    } catch (e) {
      if (n !== tour.current || !vivant.current) return
      const m = e instanceof Error ? e.message : ''
      setLecture({ e: 'souci', texte: SOUCIS[m] ?? 'Impossible de lire ce lien. Tu peux saisir les informations manuellement.' })
    }
  }
  /** Ce qui a été lu (un lien, une photo, un PDF, un texte) remplit le formulaire ; une photo devient celle de l'envie. */
  const appliquer = (r: EnvieLue, n: number, photo: string | null) => {
    if (n !== tour.current || !vivant.current) return
    const g = genreSur && genreInitial ? genreInitial : r.genre === 'rien' ? null : r.genre
    // une recette : ce n'est ni un resto ni une sortie, la fiche reste vide et on propose les recettes
    if (r.recette && !genreSur) return setLecture({ e: 'lu', inconnu: true, vide: true, recette: true })
    // le titre d'une page d'accueil (une vidéo TikTok retirée mène à « TikTok - Make Your Day ») ne dit rien
    const t = /^(tiktok|instagram|youtube|facebook)\b/i.test(r.titre) ? '' : r.titre
    setUnivers((u) => g ?? u)
    // Ce qui a été trouvé remplace ce qu'on avait écrit (Elisa, 14 déc. : « ça écrase ce qu'on a écrit s'il trouve
    // quelque chose ») ; ce qui n'a pas été trouvé reste. Ce qu'on avait tapé (saisie) revient si on retire la source.
    const adresse = r.adresse || saisie.current.adresse
    setTitre((x) => t || x)
    setAdresse((x) => r.adresse || x)
    setPrix((x) => r.prix || x)
    setImage(r.image ?? photo)
    // rien trouvé : on le dit (Elisa, 16 déc., un lien Maps : la fiche restait vide, sans un mot)
    setLecture({ e: 'lu', inconnu: !g, vide: !t && !r.adresse && !r.prix && !(r.liste && r.liste.length > 1) })
    if (r.liste && r.liste.length > 1) setReperes(r.liste.map((x) => ({ ...x, coche: true })))
    else {
      // Google Maps et Plans donnent le point exact : pas besoin de le chercher par son nom
      const ici = g ?? univers
      if (typeof r.lat === 'number' && typeof r.lon === 'number' && ici && ici !== 'cadeau') setPoint({ adresse, lat: r.lat, lon: r.lon, pour: cherche(t || titre, adresse, ici) })
      else if ((g === 'resto' || g === 'lieu') && t) void situer(t, adresse, g, n)
    }
  }
  // Une photo, une capture, un PDF, un QR code ou un texte collé (Elisa, 11 déc. : « c'est pas forcément un lien »)
  const lireDocument = async (doc: DocumentALire, quoi: QuoiLu, photo: string | null, n = ++tour.current) => {
    setLecture({ e: 'lecture', quoi })
    setDeja(null)
    setReperes([])
    setPoint(null)
    try {
      appliquer(await api.lireEnvieDocument(doc), n, photo)
    } catch (e) {
      if (n !== tour.current || !vivant.current) return
      const m = e instanceof Error ? e.message : ''
      setLecture({ e: 'souci', texte: SOUCIS_DOCUMENT[m] ?? 'Import impossible. Tu peux saisir les informations manuellement.' })
    }
  }
  const fichier = async (f: File) => {
    const n = ++tour.current
    setLecture({ e: 'lecture', quoi: /pdf/i.test(f.type) ? 'pdf' : 'photo' })
    try {
      const d = await preparerDocument(f)
      if (n !== tour.current || !vivant.current) return
      setApercu(d.apercu)
      const l = d.qr ? lienEnvie(lienDuCode(d.qr)) : ''
      if (l) return void lire(l)
      void lireDocument(d.doc, d.pdf ? 'pdf' : 'photo', d.apercu, n)
    } catch (e) {
      if (n !== tour.current || !vivant.current) return
      const m = e instanceof Error ? e.message : ''
      setLecture({ e: 'souci', texte: SOUCIS_DOCUMENT[m] ?? 'Impossible de lire ce fichier. Tu peux saisir les informations manuellement.' })
    }
  }
  const qr = (t: string) => {
    const l = lienEnvie(lienDuCode(t))
    if (l) return void lire(l)
    setApercu(null)
    void lireDocument({ texte: t }, 'texte', null)
  }
  /** Ce qui est collé ou tapé : un lien s'il y en a un, sinon le texte. */
  const lireSaisie = (brut: string) => {
    const t = brut.trim()
    const l = lienDans(t) ?? lienEnvie(t)
    if (l) return void lire(l)
    if (t.length >= 8) {
      setApercu(null)
      return void lireDocument({ texte: t }, 'texte', null)
    }
    setLecture({ e: 'souci', texte: 'Colle un lien ou un texte de 8 caractères minimum.' })
  }
  useEffect(() => {
    // un lien (du Fil, du presse-papiers) ; ou un texte collé, qu'on lit aussi (le nom d'un resto, une adresse…)
    if (!lienInitial) return
    const l = lienDans(lienInitial) ?? lienEnvie(lienInitial)
    if (l) return void lire(l)
    setUrl(lienInitial.slice(0, 200))
    lireSaisie(lienInitial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Changer de source annule la lecture précédente, sans effacer les champs saisis à la main.
  const changerSource = (valeur: string) => {
    tour.current++
    setUrl(valeur)
    if (lecture.e === 'rien') return
    setTitre(saisie.current.titre)
    setAdresse(saisie.current.adresse)
    setLecture({ e: 'rien' })
    setDeja(null)
    setReperes([])
    setPoint(null)
    setImage(null)
    setPrix('')
    setApercu(null)
  }

  const collerPressePapiers = async () => {
    try {
      const t = (await navigator.clipboard.readText()).trim()
      if (!t) return toast('Rien à coller pour l’instant', 'info')
      changerSource(t.slice(0, 200))
      lireSaisie(t)
    } catch {
      champLien.current?.focus()
      toast('Colle le contenu dans le champ', 'info')
    }
  }

  // le même endroit, déjà ajouté par un proche : on compte mon envie au lieu d'un doublon
  const memeEndroit = (lieux: EnvieLieu[], g: GenreLieu, t: string, l: string) => lieux.find((y) => (l && cleLienEnvie(y.lien) === cleLienEnvie(l) && memeNom(y.titre, t)) || (y.genre === g && !y.fait_at && memeNom(y.titre, t)))
  const ajouterLieu = async (lieux: EnvieLieu[], g: GenreLieu, t: string, a: string, p: Situe | null, photo: string | null, lien: string): Promise<'ajoute' | 'aussi' | 'deja'> => {
    const x = memeEndroit(lieux, g, t, lien)
    if (x) {
      if (enviesDe(x).includes(moi)) return 'deja'
      await api.envieLieuAussi(fid, x.id, true)
      return 'aussi'
    }
    await api.ajouterEnvieLieu(fid, { genre: g, titre: t.slice(0, 80), adresse: (p && !/\d/.test(a) ? p.adresse : a).slice(0, 160), note: note.trim().slice(0, 200), lien, photo, added_by: moi, moment_id: momentId, lat: p?.lat ?? null, lon: p?.lon ?? null })
    return 'ajoute'
  }

  const garder = async () => {
    if (busy) return
    const lien = lienEnvie(url.trim()) ?? ''
    const choisis = reperes.filter((r) => r.coche && r.titre.trim())
    if (reperes.length > 1) {
      if (!choisis.length) return
      setBusy(true)
      try {
        const [photo, lieux] = await Promise.all([photoDuLien(image), api.enviesLieux(fid).catch(() => [] as EnvieLieu[])])
        let n = 0
        for (const r of choisis) {
          const p = await situerEnvie(r.titre, r.adresse, r.genre, 4000)
          if ((await ajouterLieu(lieux, r.genre, r.titre.trim(), r.adresse.trim(), p, photo, lien)) !== 'deja') n++
        }
        success()
        toast(n > 1 ? `${n} adresses ajoutées` : n === 1 ? 'Adresse ajoutée' : 'Ces adresses sont déjà dans vos envies')
        onGarde(choisis[0].genre, choisis[0].titre)
      } catch (e) {
        toast(errorText(e), 'err')
        if (vivant.current) setBusy(false)
      }
      return
    }
    // un cadeau passe par la feuille de la wishlist (voir plus bas) : ici, seulement les restos et les sorties
    if (!univers || univers === 'cadeau' || !titre.trim()) return
    setBusy(true)
    try {
      // la photo de la carte : celle du lien
      const photo = await photoDuLien(image)
      const t = titre.trim()
      const a = adresse.trim()
      const p = pointChoisi ?? (point && point.pour === cherche(t, a, univers) ? point : await situerEnvie(t, a, univers, 4000))
      const lieux = await api.enviesLieux(fid).catch(() => [] as EnvieLieu[])
      const r = await ajouterLieu(lieux, univers, t, a, p, photo, lien)
      // dans le Fil : ce qu'on a envie de tester, sa photo, le lien
      const ou = univers === 'resto' ? 'vos restos à tester' : 'vos sorties à faire'
      // L’adresse est déjà enregistrée, même si la préparation des photos ou la publication échoue.
      if (publier && r !== 'deja') {
        try {
          await publierEnvie(api, fid, moi, { genre: univers, titre: t, adresse: p?.adresse || a, mot: message, lien, photo })
          success()
          toast(r === 'aussi' ? 'Envie comptée et partagée dans le fil' : 'Adresse enregistrée et partagée dans le fil')
        } catch {
          toast('Adresse enregistrée. Le partage dans le fil a échoué.', 'err')
        }
      } else {
        success()
        toast(r === 'aussi' ? `Déjà dans ${ou}. Ton envie est comptée 🔥` : r === 'deja' ? `Déjà dans ${ou}` : `Dans ${ou}`)
      }
      onGarde(univers, titre.trim())
    } catch (e) {
      toast(errorText(e), 'err')
      if (vivant.current) setBusy(false)
    }
  }

  const lit = lecture.e === 'lecture'
  const dejaMien = !!deja && (deja.u === 'cadeau' || (!!deja.lieu && enviesDe(deja.lieu).includes(moi)))
  const nbCoches = reperes.filter((r) => r.coche).length
  const surCarte = pointChoisi || (point && univers && univers !== 'cadeau' && point.pour === cherche(titre, adresse, univers))
  // un cadeau : une seule feuille pour l'ajouter, celle de la wishlist (Elisa, 12 déc. : « fusionne les redondances »),
  // qui reçoit ce qu'on a déjà lu (le lien, le nom, le prix, la photo)
  if (univers === 'cadeau' && reperes.length <= 1 && !lit) {
    return <AjouterCadeauSheet brouillon={{ link: lienEnvie(url.trim()) ?? '', title: titre, price: prix, photo: image }} onClose={onClose} onAjoute={(t, occasion, membre) => onGarde('cadeau', t, occasion, membre)} />
  }
  // « Idées de recettes pour la semaine » : des repas, pour le menu
  if (plats) return <AuDessus><IdeesRepasSheet lien={url.trim()} onClose={onClose} onGardee={onRepas} /></AuDessus>
  if (recette) {
    return <AuDessus><ImporterRecetteSheet lien={url.trim()} onAilleurs={(vers) => (vers === 'plats' ? setPlats(true) : false)} onClose={onClose} onGardee={(r) => { toast(`« ${r.nom} » est dans vos recettes`); if (onRecette) onRecette(r); else onClose() }} /></AuDessus>
  }
  const proche = !dejaMien && deja?.lieu
  const multiple = reperes.length > 1
  const choisir = !proche && !multiple && univers !== 'cadeau' && (!!univers || !lit)
  const aLire = !!url.trim() && lecture.e === 'rien'
  const lireChamp = () => {
    if (avecLien) lireSaisie(url)
    else void lire(url)
  }
  const moiAussi = async () => {
    if (!proche || busy) return
    setBusy(true)
    try {
      await api.envieLieuAussi(fid, proche.id, true)
      success()
      const nombre = enviesDe(proche).length + 1
      toast(`Ton envie est comptée 🔥 ${nombre === 2 ? 'À deux' : `À ${nombre}`}`)
      onGarde(proche.genre, proche.titre)
    } catch (e) {
      toast(errorText(e), 'err')
      setBusy(false)
    }
  }
  const action = aLire ? (
    <Btn onClick={lireChamp} disabled={busy}>Remplir la fiche</Btn>
  ) : proche ? (
    <Btn type="button" disabled={busy || lit} onClick={() => void moiAussi()}>
      <Heart size={18} /> Moi aussi j’en ai envie
    </Btn>
  ) : multiple ? (
    <Btn form={formId} type="submit" disabled={busy || !nbCoches}>
      {busy ? 'Ajout en cours…' : nbCoches > 1 ? `Ajouter les ${nbCoches} adresses` : nbCoches === 1 ? 'Ajouter cette adresse' : 'Coche au moins une adresse'}
    </Btn>
  ) : choisir && univers ? (
    <ValiderEnvie form={formId} disabled={busy || lit || !titre.trim() || dejaMien}>
      {busy ? 'Ajout en cours…' : lit ? 'Lecture en cours…' : dejaMien ? 'Déjà dans la liste' : univers === 'resto' ? 'Ajouter aux restos' : 'Ajouter aux sorties'}
    </ValiderEnvie>
  ) : null

  // le lien (ou une photo, un PDF, un QR code) et ce que sa lecture dit
  const blocLien = (
    <>
          <div>
        <div className="mb-1.5 flex items-center gap-2">
          <label htmlFor={formId + '-lien'} className="flex items-center gap-1.5 text-sous font-bold">
            {lecture.e === 'lu' && url.trim() ? 'Source' : avecLien ? <><Sparkles size={16} className="text-teinte" aria-hidden="true" />Remplir automatiquement</> : <>Lien <span className="font-normal text-brume">(facultatif)</span></>}
          </label>
          {/* ce que fait la lecture, à côté du titre (Elisa, 15 déc.) : en cours, puis « pré-rempli » */}
          {lit && <span role="status" className="anim-fondu ml-auto flex items-center gap-1 text-note font-semibold text-teinte"><Loader2 size={13} strokeWidth={2.6} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />{LIT_COURT[lecture.quoi]}</span>}
          {lecture.e === 'lu' && !lecture.vide && (!lecture.inconnu || !!univers) && <span role="status" className="anim-pop ml-auto flex items-center gap-1 text-note font-semibold text-vert-fonce"><Check size={13} strokeWidth={3} aria-hidden="true" />Pré-rempli</span>}
        </div>
        <div className={`rounded-2xl bg-carte px-3 focus-within:ring-2 focus-within:ring-teinte/40 ${avecLien && lecture.e === 'rien' && !url.trim() ? 'shadow-[inset_0_0_0_1.5px_#CFC4EC]' : 'shadow-carte'}`}>
          <div className="flex min-h-[52px] items-center gap-2 text-brume focus-within:text-teinte">
            <Link size={18} className="shrink-0" aria-hidden="true" />
            <input ref={champLien} id={formId + '-lien'} className="min-h-12 min-w-0 flex-1 bg-transparent text-corps text-encre outline-hidden placeholder:text-pale"
              aria-label={avecLien ? 'Lien ou texte' : 'Lien'} autoComplete="off" autoCorrect="off" autoCapitalize="none" inputMode={avecLien ? 'text' : 'url'}
              enterKeyHint="done" placeholder="Lien TikTok, Insta, Maps…" value={url} readOnly={busy || lit}
              onChange={(e) => changerSource(e.target.value)}
              onBlur={(e) => {
                if (aLire && lienEnvie(url) && e.relatedTarget?.matches('input')) void lire(url)
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                e.preventDefault()
                // « OK » sur le clavier (Elisa, 20 déc. : « mettre valide sur le clavier pour retourner sur la fiche ») : un
                // lien pas encore lu se lit, et le clavier se range dans tous les cas (avant, un lien déjà lu : rien)
                if (aLire) lireChamp()
                e.currentTarget.blur()
              }}
              onPaste={(e) => {
                const t = e.clipboardData.getData('text').trim()
                const lien = lienDans(t) || lienEnvie(t)
                if (lien || (avecLien && t.length > 60)) {
                  e.preventDefault()
                  changerSource(lien || t.slice(0, 200))
                  lireSaisie(lien || t)
                }
              }} />
            {url.trim() && !busy && <button type="button" aria-label="Effacer la source" data-garde-clavier className="presse grid size-11 shrink-0 place-items-center text-brume" onClick={() => { changerSource(''); champLien.current?.focus() }}><X size={17} /></button>}
            {!url.trim() && !lit && <button type="button" disabled={busy} onClick={() => void collerPressePapiers()} className={`presse cible rounded-xl px-3.5 py-2 text-note font-bold ${avecLien ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`}>Coller</button>}
            {url.trim() && lecture.e === 'souci' && <button type="button" disabled={busy} data-garde-clavier onClick={lireChamp} className="presse cible rounded-xl bg-teinte px-3 py-2 text-note font-bold text-white">Réessayer</button>}
          </div>
          {avecLien && !lit && lecture.e !== 'lu' && !url.trim() && (
            <SourcesDocument compact introduction="" disabled={busy} onFichier={(f) => void fichier(f)} onQr={qr} consigneQr="Utilise le QR code d’une affiche, d’un menu ou d’une étiquette." />
          )}
        </div>
      </div>
      {lit && !(choisir && univers) && (
        <div role="status" className="flex items-center gap-3 rounded-groupe bg-teinte-doux p-3">
          {apercu ? (
            <img src={apercu} alt="" className="h-[52px] w-[52px] shrink-0 animate-pulse rounded-xl object-cover motion-reduce:animate-none" />
          ) : (
            <Art name="humeur-motive" size={46} className="shrink-0 animate-pulse motion-reduce:animate-none" />
          )}
          <p className="text-sous font-semibold text-teinte-fonce">{LIT_ENVIE[lecture.quoi]}</p>
        </div>
      )}
      {deja && (
        <p role="status" className="rounded-2xl bg-vert-doux px-3 py-2 text-note font-bold text-vert-fonce">
          ✓ Déjà dans {deja.u === 'cadeau' ? 'ta wishlist' : deja.u === 'resto' ? 'vos restos à tester' : 'vos sorties à faire'}
          {deja.lieu && !dejaMien && <span className="font-semibold"> · ajouté par {state.members.find((m) => m.id === deja.lieu?.added_by)?.display_name ?? 'un proche'}</span>}
        </p>
      )}
      {lecture.e === 'souci' && <p role="status" className="rounded-2xl bg-doux px-3 py-2 text-note text-brume">{lecture.texte}</p>}
      {/* une recette collée ici : sa place est dans les recettes, à un toucher (Elisa, 16 déc.) */}
      {lecture.e === 'lu' && lecture.recette && (
        <div role="status" className="anim-fondu flex items-center gap-3 rounded-2xl bg-teinte-doux py-2 pl-3 pr-2">
          <p className="min-w-0 flex-1 text-sous font-semibold text-teinte-fonce">C’est une recette{'\u202F'}!</p>
          <button type="button" onClick={() => { tap(); setRecette(true) }} className="presse min-h-10 shrink-0 rounded-xl bg-teinte px-3.5 text-note font-bold text-white">L’ajouter aux recettes</button>
        </div>
      )}
      {lecture.e === 'lu' && lecture.vide && !lecture.recette && !!univers && <p role="status" className="rounded-2xl bg-doux px-3 py-2 text-note text-brume">Rien trouvé dans ce lien : écris le nom, c’est rapide.</p>}
      {lecture.e === 'lu' && lecture.inconnu && !lecture.recette && !univers && <p role="status" className="rounded-2xl bg-doux px-3 py-2 text-note text-brume">Choisis une catégorie pour cette idée.</p>}
    </>
  )

  // Dans le cadre de l’appli, la feuille suit le clavier et garde son bouton hors de la zone qui défile.
  return (
    <AuDessus>
      <Sheet title={titreFeuille || (multiple ? 'Choisir les adresses' : 'Nouvelle envie')} onClose={onClose} footer={action}>
        {/* plusieurs choses à remplir (data-ok) : « OK » sur le clavier range le clavier, sans ajouter tout de suite */}
        <form id={formId} data-ok className={`space-y-4 pt-1 [@media(max-height:680px)]:space-y-2.5 ${action ? '-mb-5' : ''}`} noValidate onSubmit={(e) => {
          e.preventDefault()
          if (busy || lit || proche || (!multiple && dejaMien)) return
          if (aLire) lireChamp()
          else void garder()
        }}>
          {/* « Remplir automatiquement » d'abord, bien en vue (Elisa, 14 déc. : « en évidence, au début ») : un lien TikTok,
              Insta ou Maps remplit tout le reste */}
          {avecLien && blocLien}
          {choisir && <ChoixEnvie titre="Catégorie" options={categoriesEnvies} valeur={univers} choisir={setUnivers} disabled={busy || lit} />}
          {choisir && univers && (
            <ChampsLieu genre={univers} titre={titre} adresse={adresse} note={note} image={image} surCarte={!!surCarte} busy={busy} lecture={lit}
              onTitre={(v) => { saisie.current.titre = v; setTitre(v) }}
              onAdresse={(v, p) => { saisie.current.adresse = v; setAdresse(v); setSelection(p ?? null); setPoint(null) }} onNote={setNote}
              enPlus={<>
                <PartagerFil active={publier} onChange={setPublier} message={message} onMessage={setMessage} disabled={busy} />
              </>} />
          )}

          {!avecLien && blocLien}
          {!proche && multiple && (
            <div className="rounded-groupe bg-teinte-doux p-3">
              <p className="flex items-center gap-1.5 text-sous font-bold text-teinte-fonce"><Sparkles size={16} aria-hidden="true" /> {reperes.length} adresses repérées</p>
              <ul className="mt-2 space-y-1.5">
                {reperes.map((r, i) => (
                  <li key={i}>
                    <button type="button" disabled={busy} role="checkbox" aria-checked={r.coche} onClick={() => { select(); setReperes((l) => l.map((y, j) => (j === i ? { ...y, coche: !y.coche } : y))) }} className={`presse flex min-h-12 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left ${r.coche ? 'bg-carte shadow-xs' : 'bg-carte/50 opacity-60'}`}>
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${r.coche ? 'bg-teinte text-white' : 'border border-trait bg-carte'}`} aria-hidden="true">{r.coche && <Check size={14} strokeWidth={3} />}</span>
                      <IconeUnivers genre={r.genre} taille={28} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sous font-semibold leading-snug">{r.titre}</span>
                        {r.adresse && <span className="block text-note text-brume">{r.adresse}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
      </Sheet>
    </AuDessus>
  )
}

const ICONES: Record<Univers, LucideIcon> = { cadeau: Gift, resto: UtensilsCrossed, lieu: Ticket }

/** L'icône d'un univers, au trait (Elisa, 11 déc. : les objets en pâte « font cheap ») : dans un rond violet pâle, ou
 *  nue (sur une vignette). */
export function IconeUnivers({ genre, taille, nu }: { genre: Univers; taille: number; nu?: boolean }) {
  const I = ICONES[genre]
  if (nu) return <I size={Math.round(taille * 0.5)} strokeWidth={1.8} className="text-brume" aria-hidden="true" />
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" style={{ width: taille, height: taille }} aria-hidden="true">
      <I size={Math.round(taille * 0.46)} strokeWidth={2} />
    </span>
  )
}

/** Cadeaux, Restos, Sorties : les mêmes onglets que dans Organiser et Notre famille, avec leur dessin. */
function OngletsUnivers({ value, onChange }: { value: Univers; onChange: (u: Univers) => void }) {
  return (
    <Segments value={value} onChange={(k) => k !== value && onChange(k)} options={(['cadeau', 'resto', 'lieu'] as const).map((k) => {
      const I = ICONES[k]
      return { key: k, label: <span className="flex items-center justify-center gap-1.5"><I size={16} strokeWidth={k === value ? 2.4 : 2} className={k === value ? 'text-teinte' : ''} aria-hidden="true" />{UNIVERS[k].label}</span> }
    })} />
  )
}
