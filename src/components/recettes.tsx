import { cuissonCourte } from '../lib/etapes/cuissonCourte'
import { MochiLa, MochiVide } from './mochiVide'
import { Baby, BellRing, Bookmark, CalendarPlus, House, TriangleAlert, ExternalLink, FileDown, Pencil, Check, CheckCheck, ChefHat, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Clock, CookingPot, Croissant, Flame, Hourglass, Snowflake, ListChecks, ListOrdered, Minus, Pause, Play, Plus, Search, SlidersHorizontal, Sparkles, Split, Timer, UserPlus, Users, Volume2, VolumeX, X, Link2 } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { choc, select, success, tap } from '../lib/haptic'
import { lookOf } from '../lib/look'
import { memeArticle, moinsUn, plusUn, qteLisible } from '../lib/courses'
import { CATEGORIES, chercherRecettes, estAjoutee, FONDS_PLATS, photoDe, platDe, trouverRecette, qteAcote, OCCASIONS, LES_RECETTES, PAYS, preparons, recettesDuMonde, recettesRapides, REGIONS, lignesDe, occasionsAVenir, portionsFamille, recettesDe, recettesDuMoment, service, type Categorie, type Ligne, type Occasion, type Recette } from '../lib/recettes'
import { useSauvegardees } from '../lib/recettesSauvegardees'
import { ajouteeDe, useRecettesAjoutees } from '../lib/recettesAjoutees'
import { lienDans, nomDuSite } from '../lib/lienImport'
import { cle } from '../lib/courses'
import { ImporterRecetteSheet } from './importerRecette'
import { SuiteDuLien } from './suiteDuLien'
import type { VersLien } from '../lib/lienImport'
import { COLLECTIONS, recettesDeCollection, titreCollection, type CleCollection } from '../lib/collections'
import { AGES_BEBE, convient, desAge, grossesseDe, OBJECTIFS, PAS_POUR_BEBE, pastillesFiche, pourAge, REGIMES, type Objectif, type Regime } from '../lib/regimes'
import { pastillesRepliees } from '../lib/pastilles'
import { useHome } from '../lib/store'
import { useIconesPretes } from './iconeArticle'
import { devise } from '../lib/devise'
import { BUDGETS, DIFFICULTES, difficulteDe, euros, minutesDe, reperesSurs, TEMPS, type Budget, type Difficulte, type Temps } from '../lib/reperesRecettes'
import { Avatar, Btn, Confettis, Page, Segments, Sheet, Volet, Etage } from './ui'
import { Rangee } from './rangee'
import { aDesContraintes, avertissement, conflitsDe, contraintes, useCuisine, vaALaMaison } from '../lib/cuisine'
import { PandaAnime } from './clipPanda'
import { MenusSemaine, PlanifierSheet } from './menus'
import { exporterRecettePdf, prechargerPdf } from '../lib/recettePdf'
import { EcranPanda } from './victoire'
import { annonceDe, attentionDe, ceQuiCuit, chrono, duree, fourDe, net, preparationDe, tempsDe, ustensilesDe, type Attente, type Feu, type Preparation } from '../lib/etapes'
import { astucesPour, BONS_REFLEXES_BEBE, type Astuce } from '../lib/etapes/astuces'
import { dosesDites, pourLaVoix } from '../lib/etapes/voix'
import { avantDeCuisiner, direAussi, dureeDite, dureeEnLignes, dureeVue, etapeDite, etapeSans, morceaux } from '../langues/cuisine'
import { langue, locale } from '../langues/parole'
import { arreter, lancer, mettreEnPause, reprendre, resteDe, useMinuteur, useMinuteurs, useTic } from '../lib/minuteurs'

/** Le fond de la carte d'une recette, selon sa catégorie : des pastels doux, comme le reste de l'appli. */
export const FONDS = Object.fromEntries(Object.entries(FONDS_PLATS).map(([c, [haut, bas]]) => [c, `linear-gradient(160deg, ${haut} 0%, ${bas} 100%)`])) as Record<Categorie, string>

/** Dans une étape, les durées en gras (« 35 min », « 1h30 », « 10 à 12 min ») : on les repère d'un coup d'œil. */
const RE_TEMPS = /(\d+(?:\sà\s\d+)?(?:\smin\b|h(?:\d{2})?\b|\s°C))/
function avecTemps(texte: string): ReactNode {
  // dans une autre langue : l'étape est déjà dite, durées comprises (src/langues/cuisine.ts)
  const dits = morceaux(texte)
  if (dits) return <span translate="no">{dits.map((x, i) => (x.gras ? <b key={i} className="font-semibold" translate="no">{x.t}</b> : x.t))}</span>
  return texte.split(RE_TEMPS).map((bout, i) => (i % 2 ? <b key={i} className="font-semibold">{bout}</b> : bout))
}

/** Le minuteur d'une étape d'attente (Elisa, 2 déc.) : « Lancer 2h30 », puis le compte à rebours (toucher = pause ou
 *  reprise), et « C'est prêt » quand c'est l'heure (une vibration, la pastille bat trois fois). */
/** Le bouton du minuteur (Elisa, 2 déc. : « on voit pas que c'est un bouton ») : une vraie pastille blanche cerclée,
 *  avec son rond violet ▶ à gauche. Au toucher : le bouton s'enfonce, une onde part du rond, l'anneau se dessine
 *  puis se vide au fil des secondes. */
const BOUTON_MINUTEUR_FORME = 'inline-flex shrink-0 items-center rounded-full font-bold text-encre transition-[transform,background-color,box-shadow] duration-200 active:scale-[0.93]'
const BOUTON_MINUTEUR_FOND = `${BOUTON_MINUTEUR_FORME} bg-carte shadow-[0_0_0_1.5px_rgba(104,66,206,0.22),0_2px_8px_rgba(80,50,130,0.10)]`
/** en pause : la pastille passe en gris, elle attend qu'on la relance */
const BOUTON_MINUTEUR_GRIS = `${BOUTON_MINUTEUR_FORME} bg-neutre shadow-[0_0_0_1.5px_rgba(60,56,82,0.10)]`
const TAILLE_MINUTEUR = 'h-10 gap-2 pl-1.5 text-note'
/** en mode cuisine, les doigts sont mouillés et le téléphone est loin : le même bouton, en plus gros */
const TAILLE_MINUTEUR_GRAND = 'h-12 gap-2.5 pl-2 text-sous'
function AnneauMinuteur({ part, enPause, grand = false }: { part: number; enPause: boolean; grand?: boolean }) {
  const R = 11.5
  const C = 2 * Math.PI * R
  return (
    // en cours, l'anneau respire doucement (pas de bannière : c'est lui qui dit que ça tourne) ; en pause, il se tait
    <span className={`relative flex shrink-0 items-center justify-center rounded-full ${grand ? 'h-8 w-8' : 'h-7 w-7'} ${enPause ? '' : 'anneau-respire'}`} aria-hidden="true">
      <svg viewBox="0 0 28 28" className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="14" cy="14" r={R} fill={enPause ? '#EEEDF2' : '#F4F1FC'} stroke={enPause ? '#DDDAE4' : '#E6E0F7'} strokeWidth="3" style={{ transition: 'fill 0.3s ease, stroke 0.3s ease' }} />
        <circle
          cx="14"
          cy="14"
          r={R}
          fill="none"
          stroke={enPause ? '#9D98AE' : '#6840CC'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - part)}
          className="anneau-entre"
          style={{ ['--c' as string]: String(C), transition: `${enPause ? 'stroke-dashoffset 0.3s ease-out' : 'stroke-dashoffset 1s linear'}, stroke 0.3s ease` }}
        />
      </svg>
      <span key={String(enPause)} className="icone-bascule relative flex">
        {enPause ? <Play size={grand ? 13 : 11} strokeWidth={3} className="ml-px fill-encre/70 text-encre/70" /> : <Pause size={grand ? 13 : 11} strokeWidth={3} className="fill-teinte text-teinte" />}
      </span>
    </span>
  )
}
function PastilleMinuteur({ cle, attente, titre, compact = false, grand = false }: { cle: string; attente: Attente; titre: string; compact?: boolean; grand?: boolean }) {
  const taille = grand ? TAILLE_MINUTEUR_GRAND : TAILLE_MINUTEUR
  const bouton = `${BOUTON_MINUTEUR_FOND} ${taille}`
  const rond = grand ? 'h-8 w-8' : 'h-7 w-7'
  const fin = grand ? 'pr-5' : 'pr-4'
  const m = useMinuteur(cle)
  const reste = m ? resteDe(m) : 0
  const fini = !!m && m.reste === undefined && reste <= 0
  const annonce = annonceDe(attente)
  const vu = useRef(false)
  const [onde, setOnde] = useState(0)
  const [impulsion, setImpulsion] = useState(false)
  const pousser = () => {
    setImpulsion(true)
    window.setTimeout(() => setImpulsion(false), 360)
  }
  useEffect(() => {
    if (fini && !vu.current) success()
    vu.current = fini
  }, [fini])
  let contenu: ReactNode
  if (!m)
    contenu = (
      <button type="button" onClick={() => (success(), setOnde((n) => n + 1), lancer(cle, attente.minutes, titre, annonce))} className={`${bouton} ${fin}`}>
        <span className={`flex ${rond} shrink-0 items-center justify-center rounded-full bg-teinte text-white shadow-[0_2px_6px_rgba(104,66,206,0.35)]`} aria-hidden="true">
          <Play size={grand ? 14 : 12} strokeWidth={3} className="ml-px fill-white" />
        </span>
        {compact ? 'Lancer' : <span>Lancer <span className="whitespace-nowrap text-teinte-fonce" translate="no">{dureeVue(attente.minutes)}</span></span>}
      </button>
    )
  else if (fini)
    contenu = (
      <button type="button" onClick={() => (tap(), arreter(cle))} aria-label="C’est prêt. Arrêter le minuteur" className={`minuteur-fini ${bouton} ${fin}`}>
        <span className={`flex ${rond} shrink-0 items-center justify-center rounded-full bg-teinte text-white`} aria-hidden="true">
          <BellRing size={grand ? 15 : 13} strokeWidth={2.6} />
        </span>
        C’est prêt !
      </button>
    )
  else {
    const enPause = m.reste !== undefined
    contenu = (
      <>
        <button
          type="button"
          onClick={() => (select(), pousser(), enPause ? reprendre(cle, titre, annonce) : mettreEnPause(cle))}
          aria-label={`${chrono(reste)} restantes. ${enPause ? 'Reprendre le minuteur' : 'Mettre le minuteur en pause'}`}
          className={`minuteur-entre ${enPause ? `${BOUTON_MINUTEUR_GRIS} ${taille.replace('gap-2.5', 'gap-2')}` : bouton} tabular-nums ${compact || enPause ? 'pr-3.5' : fin}`}
        >
          <AnneauMinuteur part={Math.max(0, reste / m.total)} enPause={enPause} grand={grand} />
          {/* en cours : le temps seul, l'anneau ⏸ dit ce que fait le toucher ; en pause : la pastille grise ▶ « Reprendre »,
              le temps en petit dessous (une relecture UX, 6 déc. : « · Pause » se lisait comme un état, pas comme un bouton) */}
          {enPause && !compact ? (
            <span className="flex flex-col items-start text-left leading-none">
              <span>Reprendre</span>
              <span aria-live="off" className={`mt-1 font-semibold text-brume ${grand ? 'text-note' : 'text-mini'}`}>
                {chrono(reste)}
              </span>
            </span>
          ) : (
            <span aria-live="off" className={enPause ? 'text-brume' : undefined}>
              {chrono(reste)}
            </span>
          )}
        </button>
        {enPause && (
          <button type="button" onClick={() => (tap(), arreter(cle))} aria-label="Arrêter le minuteur" className={`flex items-center justify-center rounded-full bg-carte text-brume shadow-[0_0_0_1.5px_rgba(60,56,82,0.12)] transition-transform duration-150 active:scale-[0.9] ${grand ? 'h-11 w-11' : 'h-10 w-10'}`}>
            <X size={grand ? 17 : 15} strokeWidth={2.8} />
          </button>
        )}
      </>
    )
  }
  return (
    <span className={`relative inline-flex shrink-0 items-center gap-1.5 ${impulsion ? 'minuteur-impulsion' : ''}`}>
      {onde > 0 && <span key={onde} className={`minuteur-onde pointer-events-none absolute rounded-full ${grand ? 'left-2 top-2 h-8 w-8' : 'left-1.5 top-1.5 h-7 w-7'}`} aria-hidden="true" />}
      {contenu}
    </span>
  )
}
/** Les courses depuis une astuce : ce qui est déjà dans la liste, et l'ajout d'un article sans quitter la recette. */
type AideCourses = { deja: (nom: string) => boolean; ajouter?: (nom: string) => void }
/** « + Moutarde » : un toucher et l'article file dans la liste ; la pastille devient « ✓ Moutarde dans ta liste ». */
function AjoutAstuce({ nom, aide, grand = false }: { nom: string; aide: AideCourses; grand?: boolean }) {
  const [ajoute, setAjoute] = useState(false)
  const deja = ajoute || aide.deja(nom)
  if (deja)
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full bg-[rgba(255,255,255,0.7)] pl-1.5 pr-3 font-semibold text-[#7A4A00] ${grand ? 'h-10 text-note' : 'h-8 text-mini'}`}>
        <span key={String(ajoute)} className={`flex shrink-0 items-center justify-center rounded-full bg-[#E9A23B] text-white ${grand ? 'h-6 w-6' : 'h-5 w-5'} ${ajoute ? 'coche-saut' : ''}`} aria-hidden="true">
          <Check size={grand ? 13 : 11} strokeWidth={3.4} />
        </span>
        {nom} dans ta liste
      </span>
    )
  if (!aide.ajouter) return null
  return (
    <button
      type="button"
      onClick={() => (success(), setAjoute(true), aide.ajouter!(nom))}
      aria-label={`Ajouter ${nom} aux courses`}
      className={`inline-flex items-center gap-1.5 rounded-full bg-carte pl-1.5 pr-3 font-bold text-encre shadow-[0_0_0_1.5px_rgba(201,128,20,0.28),0_1px_4px_rgba(120,70,0,0.08)] transition-transform duration-150 active:scale-[0.93] ${grand ? 'h-10 text-note' : 'h-8 text-mini'}`}
    >
      <span className={`flex shrink-0 items-center justify-center rounded-full bg-[#FBE3BC] text-[#8A5200] ${grand ? 'h-6 w-6' : 'h-5 w-5'}`} aria-hidden="true">
        <Plus size={grand ? 13 : 11} strokeWidth={3.4} />
      </span>
      {nom} aux courses
    </button>
  )
}
/** Replié par défaut (Elisa, 5 déc. : « replié par défaut tout ce qui est astuce, sécurité etc ») : on voit le titre,
 *  un toucher déplie le reste, qui glisse sans faire sauter la page. */
function Repli({ titre, children, bouton, chevron = 14, enLigne = false }: { titre: ReactNode; children: ReactNode; bouton: string; chevron?: number; /** le chevron juste après le titre (une ligne discrète) plutôt qu'à droite */ enLigne?: boolean }) {
  const [ouvert, setOuvert] = useState(false)
  const id = useId()
  return (
    <>
      <button type="button" aria-expanded={ouvert} aria-controls={id} onClick={() => (tap(), setOuvert((o) => !o))} className={`flex w-full items-center gap-1.5 text-left ${bouton}`}>
        {titre}
        <ChevronDown size={chevron} strokeWidth={2.8} className={`shrink-0 transition-transform duration-300 ${enLigne ? '' : 'ml-auto'} ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <Volet ouvert={ouvert} guider="contenu">
        <div id={id}>{children}</div>
      </Volet>
    </>
  )
}
/** Une astuce (Elisa, 2 déc. : « la moutarde sur la pâte de la quiche, c'est ce genre d'astuce que je veux ») :
 *  une petite carte couleur miel sous l'étape, sa famille (goût, grand-mère, chef…), et de quoi ajouter
 *  l'ingrédient en plus aux courses. La prudence (moules, manioc, raisin des petits) passe en rose. */
function CarteAstuce({ astuce, aide, grand = false, delai = 0 }: { astuce: Astuce; aide: AideCourses; grand?: boolean; delai?: number }) {
  const prudence = astuce.cat === 'securite'
  if (grand) return <BadgeAstuce astuce={astuce} aide={aide} delai={delai} />
  return (
    <div
      role="note"
      aria-label={prudence ? 'Prudence' : 'Astuce'}
      className={`astuce-entre rounded-[16px] ${prudence ? 'bg-[#FDEFEF]' : 'bg-[#FFF5E2]'}`}
      style={delai ? { animationDelay: `${delai}ms` } : undefined}
    >
      {/* « Le petit + Nidoo » (le document d'Elisa) : la marque, pas la catégorie, qui reste en coulisses ; replié, on
          ne voit que ce titre (5 déc.) */}
      <Repli
        bouton={`font-bold ${prudence ? 'text-[#A3322B]' : 'text-[#8A5200]'} ${grand ? 'min-h-[52px] px-4 py-3 text-note' : 'min-h-[44px] px-3 py-2.5 text-mini'}`}
        chevron={grand ? 18 : 15}
        titre={
          <>
            <span className={`astuce-emoji flex shrink-0 items-center justify-center rounded-full text-white ${prudence ? 'bg-[#D9534F]' : 'bg-[#E9A23B]'} ${grand ? 'h-5 w-5' : 'h-[18px] w-[18px]'}`} aria-hidden="true">
              {prudence ? <CircleAlert size={grand ? 13 : 12} strokeWidth={2.8} /> : <Plus size={grand ? 13 : 12} strokeWidth={3.6} />}
            </span>
            {prudence ? 'Sécurité' : 'Le petit + Nidoo'}
          </>
        }
      >
        <div className={grand ? 'px-4 pb-3.5' : 'px-3 pb-2.5'}>
          <p className={`leading-snug text-encre ${grand ? 'text-[19px]' : 'text-note'}`}>{avecTemps(astuce.texte)}</p>
          {astuce.ajouts.length > 0 && (
            <div className={`flex flex-wrap gap-1.5 ${grand ? 'mt-3' : 'mt-2'}`}>
              {astuce.ajouts.map((a) => (
                <AjoutAstuce key={a} nom={a} aide={aide} grand={grand} />
              ))}
            </div>
          )}
        </div>
      </Repli>
    </div>
  )
}
/** En mode cuisine (une relecture UX, 6 déc. : « transformer “Le petit + Nidoo” en un badge plus compact ») : une
 *  pastille ✨ à la taille de son texte ; un toucher ouvre l'astuce dessous, dans sa carte miel (rose pour la prudence). */
function BadgeAstuce({ astuce, aide, delai = 0 }: { astuce: Astuce; aide: AideCourses; delai?: number }) {
  const prudence = astuce.cat === 'securite'
  const [ouvert, setOuvert] = useState(false)
  const id = useId()
  const fond = prudence ? 'bg-[#FDEFEF]' : 'bg-[#FFF5E2]'
  return (
    <div role="note" aria-label={prudence ? 'Prudence' : 'Astuce'} className="astuce-entre" style={delai ? { animationDelay: `${delai}ms` } : undefined}>
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={() => (tap(), setOuvert((o) => !o))}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full pl-3 pr-3 text-note font-bold transition-transform duration-150 active:scale-[0.95] ${fond} ${prudence ? 'text-[#A3322B]' : 'text-[#8A5200]'}`}
      >
        {prudence ? <CircleAlert size={16} strokeWidth={2.6} className="astuce-emoji shrink-0 text-[#D9534F]" aria-hidden="true" /> : <Sparkles size={16} strokeWidth={2.4} className="astuce-emoji shrink-0 fill-[#F6C766] text-[#E9A23B]" aria-hidden="true" />}
        {prudence ? 'Sécurité' : 'Le petit + Nidoo'}
        <ChevronDown size={16} strokeWidth={2.8} className={`shrink-0 transition-transform duration-300 ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <Volet ouvert={ouvert} guider="contenu">
        <div id={id} className="pt-2">
          <div className={`rounded-[16px] px-4 py-3.5 transition-transform duration-300 ease-out motion-reduce:transition-none ${ouvert ? '' : '-translate-y-1.5'} ${fond}`}>
            <p className="text-[19px] leading-snug text-encre">{avecTemps(astuce.texte)}</p>
            {astuce.ajouts.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {astuce.ajouts.map((a) => (
                  <AjoutAstuce key={a} nom={a} aide={aide} grand />
                ))}
              </div>
            )}
          </div>
        </div>
      </Volet>
    </div>
  )
}
/** pendant que le minuteur tourne : une barre en bas de la carte, ou (dans une pause) la carte qui se remplit
 *  doucement de violet clair — plus de point violet perdu dans le coin (Elisa, 2 déc.) */
function BarreMinuteur({ cle, fond = false }: { cle: string; fond?: boolean }) {
  const m = useMinuteur(cle)
  if (!m) return null
  const fait = Math.min(100, Math.max(0, 100 - (resteDe(m) / m.total) * 100))
  if (fond)
    return (
      <span className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <span className="block h-full bg-[rgba(122,90,224,0.09)] transition-[width] duration-300 ease-linear" style={{ width: `${fait}%` }} />
      </span>
    )
  return (
    // la même barre fine que les minuteurs du bas, dans la marge de la carte (collée au bord arrondi, son début se
    // voyait comme une tache dans le coin)
    <span className="pointer-events-none absolute inset-x-3.5 bottom-[6px] h-[3px] overflow-hidden rounded-full bg-[#EEEAF6]" aria-hidden="true">
      <span className={`block h-full rounded-full transition-[width] duration-300 ease-linear ${m.reste !== undefined ? 'bg-pale' : 'bg-teinte'}`} style={{ width: `${fait}%` }} />
    </span>
  )
}

/** Ce qui attend, en petit dessin au trait plutôt qu'en emoji (Elisa, 12 déc. : le 🔥 de « Four » jurait) : un four pour
 *  le four, une cocotte qui mijote, une flamme pour la cuisson, un flocon au frais, un croissant pour la pâte qui lève,
 *  un sablier pour le repos ; chacun à sa couleur, à la taille du texte autour. */
function FourDessin({ size, strokeWidth = 2.2 }: { size: string | number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="3.5" />
      <path d="M3 8.5h18" />
      <path d="M7 5.8h.01M10.5 5.8h.01" strokeWidth={strokeWidth * 1.3} />
      <rect x="7" y="11.5" width="10" height="6" rx="1.6" />
    </svg>
  )
}
const DESSIN_ATTENTE: Record<Attente['genre'], { Icone: (p: { size: string | number; strokeWidth?: number }) => ReactNode; couleur: string }> = {
  four: { Icone: FourDessin, couleur: '#E8622F' },
  mijote: { Icone: CookingPot, couleur: '#D9822B' },
  cuit: { Icone: Flame, couleur: '#E5533D' },
  frais: { Icone: Snowflake, couleur: '#3A8FD9' },
  leve: { Icone: Croissant, couleur: '#C2852F' },
  repos: { Icone: Hourglass, couleur: '#7A5AE0' },
}
function IconeAttente({ genre, taille = '1em' }: { genre: Attente['genre']; taille?: string | number }) {
  const { Icone, couleur } = DESSIN_ATTENTE[genre] ?? DESSIN_ATTENTE.cuit
  return (
    <span className="inline-flex shrink-0 align-[-0.125em]" style={{ color: couleur }} aria-hidden="true">
      <Icone size={taille} strokeWidth={2.4} />
    </span>
  )
}
const LIBELLE_PASSIF = { mijote: 'Ça mijote', four: 'Au four', cuit: 'Ça cuit' }
const LIBELLE_PAUSE: Record<Attente['genre'], string> = { mijote: 'ça mijote', four: 'au four', cuit: 'ça cuit', frais: 'au frais', leve: 'la pâte lève', repos: 'ça repose' }
/** Plusieurs étapes à la fois (une relecture UX, 5 déc. : « Pendant la cuisson » plutôt que « En même temps ») : quand
 *  la première attend (ça cuit, ça mijote, au four…), les suivantes se font pendant ce temps-là, et on le dit entre
 *  elles ; sinon, « En même temps », en tête. */
const LIBELLE_PENDANT: Record<Attente['genre'], string> = { cuit: 'Pendant la cuisson', mijote: 'Pendant que ça mijote', four: 'Pendant que c’est au four', frais: 'Pendant que c’est au frais', leve: 'Pendant que la pâte lève', repos: 'Pendant le repos' }
const pendantDe = (prep: Preparation, b: number[]): string | null => {
  const a = b.length > 1 ? prep.attentes[b[0]] : null
  return a ? LIBELLE_PENDANT[a.genre] : null
}
/** une pause (M2) : une attente seule, au texte court — rien à faire, la marmite s'en occupe */
const estPause = (prep: Preparation, i: number) => {
  const a = prep.attentes[i]
  const seule = !prep.ensemble[i] && !prep.ensemble[i + 1]
  return !!a && a.minutes >= 15 && seule && a.sans.length <= 70
}

/** Où l'on en est d'une recette (la relecture du mode cuisine, 5 déc. : « reprise de la recette après avoir quitté
 *  l'écran ») : les étapes faites et les ingrédients prêts, gardés 12 heures, même si l'on ferme la fiche ou l'appli. */
type Avancee = { faites: number[]; prets: string[]; quand: number }
const CLE_AVANCEE = 'nidoo.cuisine.avancee'
function lireAvancee(id: string): Avancee | null {
  try {
    const a = (JSON.parse(localStorage.getItem(CLE_AVANCEE) ?? '{}') as Record<string, Avancee>)[id]
    return a && Date.now() - a.quand < 12 * 3600e3 ? a : null
  } catch {
    return null
  }
}
function garderAvancee(id: string, change: Partial<Avancee> | null) {
  try {
    const tout = JSON.parse(localStorage.getItem(CLE_AVANCEE) ?? '{}') as Record<string, Avancee>
    for (const k of Object.keys(tout)) if (Date.now() - tout[k].quand > 12 * 3600e3) delete tout[k]
    if (change === null) delete tout[id]
    else {
      const a: Avancee = { faites: tout[id]?.faites ?? [], prets: tout[id]?.prets ?? [], ...change, quand: Date.now() }
      if (!a.faites.length && !a.prets.length) delete tout[id]
      else tout[id] = a
    }
    localStorage.setItem(CLE_AVANCEE, JSON.stringify(tout))
  } catch {
    /* rien */
  }
}

/** les numéros des étapes : les pauses n'en ont pas */
function numerosDe(prep: Preparation): number[] {
  let n = 0
  return prep.etapes.map((_, i) => (estPause(prep, i) ? 0 : ++n))
}

/** Les étapes (Elisa, 2 déc.) : en haut, le temps (aux fourneaux, ça mijote) et la progression, et le mode cuisine ;
 *  les étapes à faire en même temps réunies dans une carte « En même temps » ; les attentes en pause, avec leur
 *  minuteur. */
function Etapes({ recette, prep, faites, basculer, astuces, aide }: { recette: Recette; prep: Preparation; faites: number[]; basculer: (i: number) => void; astuces: Astuce[]; aide: AideCourses }) {
  // les blocs : une étape, ou plusieurs à faire en même temps
  const prep = useMemo(() => ({ ...initiale, attentes: initiale.attentes.map((a, i) => a ?? cuissonCourte(initiale.etapes[i])) }), [initiale])
  const blocs: number[][] = []
  prep.etapes.forEach((_, i) => (prep.ensemble[i] && blocs.length ? blocs[blocs.length - 1].push(i) : blocs.push([i])))
  const numeros = numerosDe(prep)
  const titre = `${recette.emoji} ${direAussi(recette.nom)}`
  // les astuces d'une étape, sous son texte
  const sous = (i: number) => astuces.some((x) => x.etape === i)
  const lesAstuces = (i: number) => astuces.filter((x) => x.etape === i).map((x, n) => <CarteAstuce key={n} astuce={x} aide={aide} />)
  // le numéro de l'étape, à gauche ; à droite, sa case à cocher (une relecture UX, 5 déc. : « afficher directement une
  // case à cocher sur chaque étape » plutôt que « Touche une étape quand elle est faite » tout en bas)
  const rond = (i: number) => (
    <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutre text-note font-extrabold tabular-nums transition-colors duration-200 ${faites.includes(i) ? 'text-brume' : 'text-encre'}`}>
      {numeros[i]}
    </span>
  )
  const caseACocher = (i: number) => {
    const faite = faites.includes(i)
    return (
      <span
        key={String(faite)}
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200 ${faite ? 'coche-saut border-teinte bg-teinte text-white' : 'border-[#CFCBDB] bg-carte'}`}
        aria-hidden="true"
      >
        {faite && <Check size={13} strokeWidth={3.4} />}
      </span>
    )
  }
  const ligne = (i: number, extra = '') => {
    const faite = faites.includes(i)
    const a = prep.attentes[i]
    const feux = prep.feux[i]
    const bouton = (
      <button type="button" aria-pressed={faite} onClick={() => basculer(i)} className={`presse flex w-full items-start gap-3 text-left ${a || feux.length || sous(i) ? '' : extra}`}>
        {rond(i)}
        <span className={`min-w-0 flex-1 pt-0.5 text-corps leading-snug transition-colors duration-300 ${faite ? 'text-brume' : 'text-encre'}`}>{avecTemps(prep.etapes[i])}</span>
        {caseACocher(i)}
      </button>
    )
    if (!a && !feux.length && !sous(i)) return bouton
    // sous le texte : le feu (la jauge), et le minuteur d'une attente (M1), avec sa barre en bas de la carte ; puis les astuces
    return (
      <div className={`relative overflow-hidden ${extra}`}>
        {bouton}
        {(a || feux.length > 0) && (
          <div className="ml-10 mt-2.5 flex flex-wrap items-center gap-2">
            {feux.length > 0 && <JaugeFeu feux={feux} eteint={faite} />}
            {a && <PastilleMinuteur cle={`${recette.id}:${i}`} attente={a} titre={titre} />}
          </div>
        )}
        {sous(i) && <div className="ml-10 mt-3 flex flex-col gap-2">{lesAstuces(i)}</div>}
        {a && extra.includes('p-3.5') && <BarreMinuteur cle={`${recette.id}:${i}`} />}
      </div>
    )
  }
  const pause = (i: number) => {
    const a = prep.attentes[i]!
    const faite = faites.includes(i)
    const cle = `${recette.id}:${i}`
    return (
      <div className="relative flex items-center gap-3 overflow-hidden rounded-[18px] border-2 border-dashed border-[#E3DFEB] py-3 pl-3.5 pr-3">
        <BarreMinuteur cle={cle} fond />
        <button type="button" aria-pressed={faite} onClick={() => basculer(i)} className="presse relative z-10 flex min-w-0 flex-1 items-center gap-3 text-left">
          <span key={String(faite)} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[22px] ${faite ? 'coche-saut bg-teinte text-white' : 'bg-carte shadow-carte'}`} aria-hidden="true">
            {faite ? <Check size={18} strokeWidth={3.2} /> : <IconeAttente genre={a.genre} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block font-rond text-titre3 leading-tight ${faite ? 'text-brume' : 'text-encre'}`} translate="no">{dureeDite(a.libelle)}</span>
            <span className="block text-note text-brume" translate="no">{etapeSans(prep.etapes[i], a.sans)}</span>
            {prep.feux[i].length > 0 && (
              <span className="mt-1.5 block">
                <JaugeFeu feux={prep.feux[i]} eteint={faite} />
              </span>
            )}
          </span>
        </button>
        <span className="relative z-10">
          <PastilleMinuteur cle={cle} attente={a} titre={titre} compact />
        </span>
      </div>
    )
  }
  const carte = 'rounded-[18px] bg-carte shadow-carte'
  const t = tempsDe(prep)
  const total = t.actif + t.passif
  return (
    <ol className="anim-entre mt-4 flex flex-col gap-2" aria-label="Étapes">
      {/* le temps (V) : aux fourneaux / ça mijote, la progression, et le mode cuisine */}
      <li className={`${carte} p-3.5`}>
        <div className="flex items-baseline justify-between">
          <p className="text-sous font-bold">Le temps</p>
          <p className="text-note text-brume">
            <b key={faites.length} className="anim-pop inline-block font-bold text-encre">{faites.length}</b> sur {prep.etapes.length} étapes
          </p>
        </div>
        <div className="mt-2.5 flex h-2.5 overflow-hidden rounded-full bg-neutre" aria-hidden="true">
          <span className={`h-full bg-teinte ${t.passif ? 'rounded-l-full' : 'rounded-full'}`} style={{ width: `${(t.actif / total) * 100}%` }} />
          {t.passif > 0 && <span className="h-full" style={{ width: `${(t.passif / total) * 100}%`, background: 'repeating-linear-gradient(135deg, #D9D2F3 0 4px, #EEEAFB 4px 8px)' }} />}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-teinte" aria-hidden="true" /> Aux fourneaux <b className="whitespace-nowrap font-bold" translate="no">{dureeVue(t.actif)}</b></span>
          {t.genre && <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#D9D2F3]" aria-hidden="true" /> {LIBELLE_PASSIF[t.genre]} <b className="whitespace-nowrap font-bold" translate="no">{dureeVue(t.passif)}</b></span>}
        </div>
      </li>
      {recette.cat === 'bebe' && (
        <li className="rounded-[18px] bg-[#E6F4F0]">
          <Repli
            bouton="min-h-[52px] gap-2 px-3.5 py-3 text-sous font-bold text-[#1C5F55]"
            chevron={17}
            titre={
              <>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-carte text-[#1F7566]" aria-hidden="true">
                  <Baby size={16} strokeWidth={2.4} />
                </span>
                Les bons réflexes pour bébé
              </>
            }
          >
            <p className="px-3.5 pb-3.5 text-note leading-snug text-encre">{BONS_REFLEXES_BEBE}</p>
          </Repli>
        </li>
      )}
      {blocs.map((b) =>
        b.length === 1 ? (
          <li key={b[0]} data-etape-fiche={b[0]}>
            {estPause(prep, b[0]) ? (
              <>
                {pause(b[0])}
                {sous(b[0]) && <div className="mt-2 flex flex-col gap-2 pl-3.5">{lesAstuces(b[0])}</div>}
              </>
            ) : (
              ligne(b[0], `${carte} p-3.5`)
            )}
          </li>
        ) : (
          <li key={b[0]} className={`${carte} px-3.5 pb-1 ${pendantDe(prep, b) ? 'pt-1' : 'pt-2.5'}`} aria-label={pendantDe(prep, b) ?? 'En même temps'}>
            {!pendantDe(prep, b) && (
              <p className="mb-1 flex items-center gap-1.5 text-mini font-semibold text-brume">
                <Split size={13} strokeWidth={2.6} aria-hidden="true" />
                En même temps
              </p>
            )}
            {b.map((i, n) => {
              const pendant = n === 1 ? pendantDe(prep, b) : null
              return (
                <div key={i} className="relative" data-etape-fiche={i}>
                  {pendant && (
                    <p className="flex items-center gap-1.5 border-t border-trait pb-0.5 pt-2.5 text-mini font-semibold text-teinte-fonce">
                      <Split size={13} strokeWidth={2.6} aria-hidden="true" />
                      {pendant}
                    </p>
                  )}
                  {n < b.length - 1 && !(n === 0 && pendantDe(prep, b)) && <span className="absolute -bottom-4 left-[13px] top-9 w-0.5 rounded-full bg-[#E3DFEB]" aria-hidden="true" />}
                  {ligne(i, `py-2.5 ${n && !pendant ? 'border-t border-trait' : ''}`)}
                </div>
              )
            })}
          </li>
        ),
      )}
    </ol>
  )
}

/** les ingrédients dont parle une étape (« Fais dorer les lardons » : les lardons), avec leur quantité */
const racine = (m: string) => m.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[sx]$/, '')
function ingredientsDe(texte: string, lignes: Ligne[]): Ligne[] {
  const mots = new Set(texte.split(/[^A-Za-zÀ-ÿœŒ-]+/).filter(Boolean).map(racine))
  const t = racine(texte.replace(/\s+/g, ' '))
  return lignes.filter((l) => {
    const nom = l.nom.toLowerCase()
    if (['sel', 'poivre'].includes(nom)) return false
    if (nom.includes(' ')) return t.includes(racine(nom.split(' ').slice(0, 3).join(' ')))
    return mots.has(racine(nom))
  })
}

/** Le feu (Elisa, 2 déc. : « feu doux, feu fort, de façon UI UX ») : trois flammes comme sur une plaque — une pour
 *  doux, deux pour moyen, trois pour vif ; les flammes allumées dansent (lentement à feu doux, vite à feu vif). */
const FEU: Record<Feu, { n: number; label: string; court: string }> = {
  'tres-doux': { n: 1, label: 'Feu très doux', court: 'très doux' },
  doux: { n: 1, label: 'Feu doux', court: 'doux' },
  moyen: { n: 2, label: 'Feu moyen', court: 'moyen' },
  vif: { n: 3, label: 'Feu vif', court: 'vif' },
}
/** `nu` : dans la barre de cuisson du mode cuisine, sans sa pastille pêche (la barre fait déjà le cadre), pour que
 *  le feu et le minuteur tiennent sur une ligne, même en pause */
function JaugeFeu({ feux, grand = false, eteint = false, nu = false }: { feux: Feu[]; grand?: boolean; eteint?: boolean; nu?: boolean }) {
  const taille = nu ? 15 : grand ? 18 : 12
  return (
    <span className={`inline-flex items-center gap-1.5 transition-opacity duration-300 ${eteint ? 'opacity-45' : ''}`} role="img" aria-label={feux.map((f, k) => (k ? `puis ${FEU[f].court}` : FEU[f].label)).join(', ')}>
      {feux.map((f, k) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          {k > 0 && <ChevronRight size={grand ? 16 : 12} strokeWidth={2.8} className="text-[#D9B9A6]" aria-hidden="true" />}
          <span className={`inline-flex items-center rounded-full ${nu ? 'gap-1.5 py-1' : `bg-[#FFF1E8] ${grand ? 'gap-2 px-3.5 py-2' : 'gap-1.5 px-2.5 py-1'}`}`}>
            <span className="flex items-end gap-px" aria-hidden="true">
              {[1, 2, 3].map((n) => {
                const on = n <= FEU[f].n && !eteint
                return (
                  <Flame
                    key={n}
                    size={taille}
                    strokeWidth={2.4}
                    fill={n <= FEU[f].n ? 'currentColor' : 'none'}
                    className={`${n <= FEU[f].n ? (f === 'tres-doux' ? 'text-[#F5A27C]' : 'text-[#F26B3A]') : 'text-[#EBD8CC]'} ${on ? `feu-danse feu-${f}` : ''}`}
                    style={on ? { animationDelay: `${n * 0.17}s` } : undefined}
                  />
                )
              })}
            </span>
            <span className={`${nu ? 'text-note' : grand ? 'text-sous' : 'text-mini'} font-bold text-[#B4471A]`}>{k ? FEU[f].court : FEU[f].label}</span>
          </span>
        </span>
      ))}
    </span>
  )
}

/** le grand minuteur du mode cuisine : un anneau qui se vide, le temps au centre, et les boutons en dessous */
function GrandMinuteur({ cle, attente, titre }: { cle: string; attente: Attente; titre: string }) {
  const m = useMinuteur(cle)
  const reste = m ? resteDe(m) : attente.minutes * 60e3
  const total = m ? m.total : attente.minutes * 60e3
  const fini = !!m && m.reste === undefined && reste <= 0
  const enPause = !!m && m.reste !== undefined
  const annonce = annonceDe(attente)
  const vu = useRef(false)
  useEffect(() => {
    if (fini && !vu.current) success()
    vu.current = fini
  }, [fini])
  const R = 92
  const C = 2 * Math.PI * R
  const part = m ? reste / total : 1
  return (
    <div className="flex flex-col items-center">
      {/* le cadran suit la taille choisie pour la page (--t) : il rétrécit plutôt que de pousser l'astuce hors de l'écran */}
      <div key={m ? 'tourne' : 'attend'} className={`cuisine-cadran relative rounded-full ${fini ? 'minuteur-fini' : m ? 'cadran-part' : ''}`}>
        <svg viewBox="0 0 220 220" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="110" cy="110" r={R} fill="white" stroke="#EEEAF6" strokeWidth="12" />
          <circle cx="110" cy="110" r={R} fill="none" stroke="#6840CC" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - part)} style={{ transition: m && !enPause ? 'stroke-dashoffset 1s linear' : 'stroke-dashoffset 0.4s ease-out' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="cuisine-cadran-emoji leading-none" aria-hidden="true">{fini ? <BellRing size="1em" strokeWidth={2.4} className="text-teinte" /> : <IconeAttente genre={attente.genre} />}</span>
          <span className="cuisine-cadran-temps mt-2 font-rond font-bold leading-none tabular-nums" role="timer" aria-live="off">
            {fini ? 'Prêt !' : m ? chrono(reste) : <span translate="no" style={langue() !== 'fr' && dureeDite(attente.libelle).length > 7 ? { display: 'block', maxWidth: '5.4em', margin: '0 auto', fontSize: '0.7em', whiteSpace: 'pre-line' } : undefined}>{langue() === 'fr' ? attente.libelle : dureeEnLignes(attente.libelle)}</span>}
          </span>
          <span className="mt-1.5 text-note font-semibold text-brume">{fini ? 'C’est l’heure' : enPause ? 'En pause' : m ? 'Il reste' : 'Minuteur'}</span>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2.5">
        {!m && (
          <button type="button" onClick={() => (success(), lancer(cle, attente.minutes, titre, annonce))} className="relative inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-carte pl-2 pr-5 text-sous font-bold text-encre shadow-[0_0_0_1.5px_rgba(104,66,206,0.22),0_2px_8px_rgba(80,50,130,0.10)] transition-transform duration-150 active:scale-[0.94]">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teinte text-white shadow-[0_2px_6px_rgba(104,66,206,0.35)]" aria-hidden="true">
              <Play size={15} strokeWidth={3} className="ml-0.5 fill-white" />
            </span>
            <span>
              Lancer <span className="whitespace-nowrap text-teinte-fonce" translate="no">{dureeVue(attente.minutes)}</span>
            </span>
          </button>
        )}
        {m && !fini && (
          <button type="button" onClick={() => (select(), enPause ? reprendre(cle, titre, annonce) : mettreEnPause(cle))} className="presse inline-flex min-h-[48px] items-center gap-2 rounded-full bg-carte px-5 text-sous font-bold text-encre shadow-carte">
            {enPause ? <Play size={16} strokeWidth={2.8} aria-hidden="true" /> : <Pause size={16} strokeWidth={2.8} aria-hidden="true" />}
            {enPause ? 'Reprendre' : 'Pause'}
          </button>
        )}
        {m && (
          <button type="button" onClick={() => (tap(), arreter(cle))} aria-label={fini ? 'Arrêter la sonnerie' : 'Arrêter le minuteur'} className="presse inline-flex min-h-[48px] items-center gap-2 rounded-full bg-carte px-5 text-sous font-bold text-encre shadow-carte">
            {fini ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : <X size={16} strokeWidth={2.8} aria-hidden="true" />}
            {fini ? 'OK' : 'Arrêter'}
          </button>
        )}
      </div>
    </div>
  )
}

/** les minuteurs qui tournent pour cette recette, en petites pastilles en haut : un toucher ramène à leur étape ;
 *  devant eux, « Réécouter » quand la voix lit les étapes */
function MinuteursEnCours({ recette, prep, aller, ici, avant }: { recette: Recette; prep: Preparation; aller: (i: number) => void; ici: number[]; avant?: ReactNode }) {
  const tous = useMinuteurs()
  const cles = Object.keys(tous).filter((k) => k.startsWith(`${recette.id}:`) && !ici.includes(Number(k.split(':')[1])))
  const tourne = cles.some((k) => tous[k].reste === undefined && tous[k].fin > Date.now())
  useTic(tourne)
  if (!cles.length && !avant) return null
  return (
    <div className="no-bar -mb-1.5 overflow-x-auto px-5 pb-1.5 pt-2.5">
      {/* au centre tant que ça tient ; sinon ça défile depuis la gauche, sans rien couper */}
      <div className="mx-auto flex w-max gap-1.5">
        {avant}
        {cles.map((k) => {
          const i = Number(k.split(':')[1])
          const m = tous[k]
          const r = resteDe(m)
          const a = prep.attentes[i]
          const fini = r <= 0 && m.reste === undefined
          return (
            <button key={k} type="button" onClick={() => (select(), aller(i))} className={`presse anim-pop inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-note font-bold tabular-nums ${fini ? 'minuteur-fini bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`}>
              {a ? <IconeAttente genre={a.genre} /> : <Timer size="1em" aria-hidden="true" />}
              {/* ce qui cuit (la relecture du 5 déc. : le minuteur « ne précise pas ce qui est en train de cuire ») */}
              <span className={`font-semibold ${fini ? '' : 'text-brume'}`}>{ceQuiCuit(prep, i)?.court}</span>
              {fini ? 'Prêt !' : chrono(r)}
              {m.reste !== undefined && <Pause size={11} strokeWidth={3} aria-label="en pause" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Un minuteur de la recette sonne pendant qu'elle est ouverte (la fiche ou le mode cuisine) : Panda tape sur sa
 *  casserole, en grand, lisible de loin (Elisa, 6 déc. : « le minuteur fini »). « OK » l'arrête, comme sur le cadran.
 *  Seulement pour un minuteur qu'on a vu tourner : fini pendant qu'on était ailleurs, la notification l'a déjà dit. */
function MinuteurQuiSonne({ recette, prep }: { recette: Recette; prep: Preparation }) {
  const tous = useMinuteurs()
  const cles = Object.keys(tous).filter((k) => k.startsWith(`${recette.id}:`) && prep.attentes[Number(k.split(':')[1])])
  const tournent = cles.filter((k) => tous[k].reste === undefined && tous[k].fin > Date.now()).length
  useTic(tournent > 0)
  const vus = useRef(new Set<string>())
  const [sonne, setSonne] = useState<string | null>(null)
  useEffect(() => {
    for (const k of cles) {
      const m = tous[k]
      if (m.reste === undefined && m.fin > Date.now()) vus.current.add(k)
      else if (vus.current.has(k)) {
        vus.current.delete(k)
        if (m.reste === undefined) setSonne((s) => s ?? k)
      }
    }
    for (const k of [...vus.current]) if (!tous[k]) vus.current.delete(k)
  })
  // arrêté ailleurs (le cadran, la pastille) : Panda s'en va aussi
  useEffect(() => {
    if (sonne && !tous[sonne]) setSonne(null)
  }, [sonne, tous])
  if (!sonne || !tous[sonne]) return null
  const quoi = ceQuiCuit(prep, Number(sonne.split(':')[1]))
  return (
    <EcranPanda
      nom="minuteur"
      tag="Ding ding !"
      titre={
        <>
          C’est <em>l’heure</em> !
        </>
      }
      sous={`${quoi?.titre ?? 'Minuteur'} · ${recette.nom}`}
      ok="OK"
      onOk={() => (tap(), arreter(sonne), setSonne(null))}
      mots={['Ding ding ding !', 'À table !', 'Ça sent bon !']}
      fete={false}
    />
  )
}

/** Les minuteurs qui tournent, au-dessus du bouton principal de la fiche (une relecture UX, 5 déc. : « continuer à
 *  consulter la recette sans perdre de vue la cuisson en cours ») : toujours là pendant qu'on fait défiler ; un toucher
 *  ramène à l'étape, le bouton rond met en pause ou reprend, et « C'est prêt » s'arrête d'un toucher. */
function MinuteursFlottants({ recette, prep }: { recette: Recette; prep: Preparation }) {
  const tous = useMinuteurs()
  const cles = Object.keys(tous)
    .filter((k) => k.startsWith(`${recette.id}:`) && prep.attentes[Number(k.split(':')[1])])
    .sort((a, b) => resteDe(tous[a]) - resteDe(tous[b]))
  const tourne = cles.some((k) => tous[k].reste === undefined && tous[k].fin > Date.now())
  useTic(tourne)
  // l'étape du minuteur est à l'écran, avec son propre minuteur : la barre ne le répète pas en dessous (Elisa, 12 déc.)
  const etapes = cles.map((k) => k.split(':')[1]).join(',')
  const [aLEcran, setALEcran] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (!etapes || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entrees) => {
      setALEcran((avant) => {
        const s = new Set(avant)
        for (const e of entrees) {
          const i = (e.target as HTMLElement).dataset.etapeFiche!
          if (e.isIntersecting && (e.intersectionRatio >= 0.6 || e.intersectionRect.height >= 150)) s.add(i)
          else s.delete(i)
        }
        return s
      })
    }, { threshold: [0, 0.3, 0.6, 1] })
    for (const i of etapes.split(',')) document.querySelectorAll(`[data-etape-fiche="${i}"]`).forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [etapes])
  const montres = cles.filter((k) => !aLEcran.has(k.split(':')[1]))
  if (!montres.length) return null
  const numeros = numerosDe(prep)
  const titre = `${recette.emoji} ${direAussi(recette.nom)}`
  const allerA = (i: number) => {
    const el = [...document.querySelectorAll<HTMLElement>(`[data-etape-fiche="${i}"]`)].pop()
    el?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })
  }
  return (
    <div className="mb-2.5 flex flex-col gap-1.5">
      {montres.map((k) => {
        const i = Number(k.split(':')[1])
        const m = tous[k]
        const a = prep.attentes[i]!
        const r = resteDe(m)
        const enPause = m.reste !== undefined
        const fini = !enPause && r <= 0
        // ce qui cuit, la recette et l'étape (la relecture du 5 déc. : « Cuisson au four · Tartiflette »), et une barre
        // qui avance
        const nom = ceQuiCuit(prep, i)!.titre
        const annonce = annonceDe(a)
        const fait = fini ? 1 : Math.min(1, Math.max(0, 1 - r / m.total))
        return (
          <div key={k} className={`minuteur-entre relative flex items-center gap-2 overflow-hidden rounded-[18px] pb-3 pl-1.5 pr-1.5 pt-2 shadow-carte ${fini ? 'minuteur-fini bg-teinte-doux' : 'bg-carte'}`}>
            <button
              type="button"
              onClick={() => (select(), allerA(i))}
              aria-label={`${nom}, ${recette.nom}${numeros[i] ? `, étape ${numeros[i]}` : ''} : ${fini ? 'c’est prêt' : `${chrono(r)} restantes${enPause ? ', en pause' : ''}`}. Voir l’étape`}
              className="presse flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[19px] ${fini ? 'bg-teinte text-white' : 'bg-teinte-doux'}`} aria-hidden="true">
                {fini ? <BellRing size={17} strokeWidth={2.6} /> : <IconeAttente genre={a.genre} taille={20} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-note font-bold leading-tight text-encre">{nom}</span>
                <span className="block text-mini text-brume">
                  {fini ? 'C’est prêt !' : `${recette.nom}${numeros[i] ? ` · étape ${numeros[i]}` : ''}${enPause ? ' · en pause' : ''}`}
                </span>
              </span>
              {!fini && <span className={`font-rond text-titre2 tabular-nums ${enPause ? 'text-brume' : 'text-teinte'}`}>{chrono(r)}</span>}
            </button>
            {/* la barre court sous le texte, entre l'icône et le bouton, sans les toucher (Elisa, 12 déc. : « trop collée à l'icône ») */}
            <span className="pointer-events-none absolute bottom-[6px] left-[56px] right-[56px] h-[3px] overflow-hidden rounded-full bg-[#EEEAF6]" aria-hidden="true">
              <span className={`block h-full rounded-full transition-[width] duration-300 ease-linear ${enPause ? 'bg-pale' : 'bg-teinte'}`} style={{ width: `${fait * 100}%` }} />
            </span>
            {fini ? (
              <button type="button" onClick={() => (tap(), arreter(k))} className="presse cible h-10 shrink-0 rounded-full bg-teinte px-4 text-note font-bold text-white">
                OK
              </button>
            ) : (
              <button
                type="button"
                onClick={() => (select(), enPause ? reprendre(k, titre, annonce) : mettreEnPause(k))}
                aria-label={enPause ? 'Reprendre le minuteur' : 'Mettre le minuteur en pause'}
                className="presse cible flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce"
              >
                {enPause ? <Play size={15} strokeWidth={3} className="ml-0.5 fill-current" /> : <Pause size={15} strokeWidth={3} className="fill-current" />}
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Un minuteur de la recette arrive au bout pendant qu'on cuisine, même si l'on est sur une autre étape : le mode
 *  cuisine le fait sentir (une vibration) et le dit à voix haute si la voix est allumée. Ne dessine rien. */
function Sonnerie({ id, quand }: { id: string; quand: (etape: number) => void }) {
  const tous = useMinuteurs()
  const cles = Object.keys(tous).filter((k) => k.startsWith(`${id}:`))
  const tourne = cles.some((k) => tous[k].reste === undefined && tous[k].fin > Date.now())
  useTic(tourne)
  const finis = cles.filter((k) => tous[k].reste === undefined && tous[k].fin <= Date.now())
  const dejaSonnes = useRef<Set<string> | null>(null)
  const appel = useRef(quand)
  appel.current = quand
  const signature = finis.join(' ')
  useEffect(() => {
    // ceux qui avaient déjà sonné avant d'ouvrir le mode cuisine ne re-sonnent pas ; ni, au retour dans l'appli, ceux
    // qui ont fini il y a longtemps (la notification l'a déjà dit)
    if (dejaSonnes.current) for (const k of finis) if (!dejaSonnes.current.has(k) && Date.now() - tous[k].fin < 90e3) appel.current(Number(k.split(':')[1]))
    dejaSonnes.current = new Set(finis)
  }, [signature]) // « finis » change d'identité à chaque rendu : c'est sa liste qui compte
  return null
}

/** ce qu'il faut sortir, à cocher : la mise en place, et l'onglet « Ingrédients » de « Toute la recette » */
function ASortir({ lignes, sortis, basculer }: { lignes: Ligne[]; sortis: string[]; basculer: (nom: string) => void }) {
  return (
    <div className="groupe overflow-hidden shadow-carte">
      {lignes.map((l, n) => {
        const ok = sortis.includes(l.nom)
        return (
          <button key={l.nom} type="button" aria-pressed={ok} onClick={() => basculer(l.nom)} className={`presse flex min-h-[56px] w-full items-center gap-3 px-4 text-left ${n ? 'border-t border-trait' : ''}`}>
            <span key={String(ok)} className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full ${ok ? 'coche-saut bg-teinte text-white' : 'ring-2 ring-inset ring-[rgba(60,56,82,0.25)]'}`}>
              {ok && <Check size={15} strokeWidth={3.2} />}
            </span>
            <span className={`min-w-0 flex-1 text-[19px] transition-colors ${ok ? 'text-pale line-through decoration-pale' : 'text-encre'}`}>{l.nom}</span>
            {l.besoin && <span className={`shrink-0 text-sous font-bold tabular-nums transition-colors ${ok ? 'text-pale' : 'text-encre'}`}>{qteAcote(l)}</span>}
          </button>
        )
      })}
    </div>
  )
}

/** « Toute la recette » (Elisa, 2 déc. : « plus pratique ») : sans quitter le mode cuisine, toutes les étapes (un
 *  toucher mène à celle qu'on veut, celle en cours est entourée) et tous les ingrédients avec leurs quantités. */
type OngletPlan = 'etapes' | 'ingredients'
function PlanCuisine({ recette, prep, blocs, numeros, page, faites, lignes, personnes, sortis, basculerSorti, onglet, setOnglet, aller, onClose }: {
  recette: Recette
  prep: Preparation
  blocs: number[][]
  numeros: number[]
  page: number
  faites: number[]
  lignes: Ligne[]
  personnes: number
  sortis: string[]
  basculerSorti: (nom: string) => void
  onglet: OngletPlan
  setOnglet: (o: OngletPlan) => void
  aller: (p: number) => void
  onClose: () => void
}) {
  // à l'ouverture, l'étape en cours au milieu de la feuille
  const ici = useRef<HTMLLIElement>(null)
  useLayoutEffect(() => {
    const el = ici.current
    const boite = el?.closest<HTMLElement>('.overflow-y-auto')
    if (el && boite) boite.scrollTop += el.getBoundingClientRect().top - boite.getBoundingClientRect().top - Math.max(0, (boite.clientHeight - el.offsetHeight) / 2)
  }, [onglet])
  const ENTOURE = 'shadow-[0_0_0_2px_#6840CC]'
  const pour = personnes ? `Pour ${personnes} ${recette.cat === 'bebe' ? (personnes === 1 ? 'portion' : 'portions') : `personne${personnes > 1 ? 's' : ''}`}` : ''
  return (
    <Sheet title="Toute la recette" onClose={onClose} tall>
      {/* les deux onglets restent en haut de la feuille quand on fait défiler une longue recette */}
      <div className="haut-de-feuille sticky top-0 z-10 -mx-5 px-5 pb-3">
        <Segments passage
          value={onglet}
          onChange={setOnglet}
          options={[
            { key: 'etapes', label: 'Étapes' },
            { key: 'ingredients', label: 'Ingrédients' },
          ]}
        />
      </div>
      {onglet === 'etapes' ? (
        <ol className="mt-1 flex flex-col gap-2" aria-label="Étapes">
          <li ref={page < 0 ? ici : undefined}>
            <button type="button" onClick={() => aller(-1)} aria-current={page < 0 ? 'step' : undefined} className={`presse flex w-full items-center gap-3 rounded-[18px] bg-carte p-3.5 text-left ${page < 0 ? ENTOURE : 'shadow-carte'}`}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutre text-encre" aria-hidden="true">
                <ListChecks size={15} strokeWidth={2.6} />
              </span>
              <span className="min-w-0 flex-1 text-corps text-encre">Mise en place</span>
              <span className="shrink-0 text-note tabular-nums text-brume">
                {sortis.length} sur {lignes.length} prêts
              </span>
            </button>
          </li>
          {blocs.map((b, p) => {
            const enCours = p === page
            return (
              <li key={p} ref={enCours ? ici : undefined}>
                <button type="button" onClick={() => aller(p)} aria-current={enCours ? 'step' : undefined} className={`presse block w-full rounded-[18px] bg-carte p-3.5 text-left ${enCours ? ENTOURE : 'shadow-carte'}`}>
                  {(b.length > 1 || enCours) && (
                    <span className="mb-2 flex items-center justify-between gap-2 text-mini font-semibold text-brume">
                      {b.length > 1 ? (
                        <span className="flex items-center gap-1.5">
                          <Split size={13} strokeWidth={2.6} aria-hidden="true" />
                          {pendantDe(prep, b) ?? 'En même temps'}
                        </span>
                      ) : (
                        <span />
                      )}
                      {enCours && <span className="font-bold text-teinte-fonce">Tu es ici</span>}
                    </span>
                  )}
                  {b.map((i, n) => {
                    const faite = faites.includes(i)
                    return (
                      <span key={i} className={`flex items-start gap-3 ${n ? 'mt-2.5' : ''}`}>
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-note font-extrabold tabular-nums ${faite ? 'bg-teinte text-white' : 'bg-neutre text-encre'}`}>
                          {faite ? <Check size={14} strokeWidth={3.2} aria-label="faite" /> : numeros[i] || <IconeAttente genre={prep.attentes[i]?.genre ?? 'cuit'} />}
                        </span>
                        <span className={`min-w-0 flex-1 pt-0.5 text-corps leading-snug ${faite ? 'text-pale' : 'text-encre'}`}>{avecTemps(prep.etapes[i])}</span>
                      </span>
                    )
                  })}
                </button>
              </li>
            )
          })}
        </ol>
      ) : (
        <div className="mt-1">
          <p className="mb-2.5 px-1 text-note text-brume">
            {pour && `${pour} · `}
            <b key={sortis.length} className="anim-pop inline-block font-bold text-encre">{sortis.length}</b> sur {lignes.length} prêts
          </p>
          <ASortir lignes={lignes} sortis={sortis} basculer={basculerSorti} />
        </div>
      )}
    </Sheet>
  )
}

/** les tailles du texte d'une étape en mode cuisine, de la plus grande à la plus petite : on garde la plus grande qui
 *  tient à l'écran (le téléphone est posé plus loin, les mains sont prises : plus c'est gros, mieux c'est) */
const TAILLES_CUISINE = [32, 30, 28, 26, 24, 22]
/** la plus grande permise selon la largeur : sur un petit iPhone, 32 px ne laisserait que trois mots par ligne */
const tailleMaxCuisine = (largeur: number) => (largeur >= 420 ? 32 : largeur >= 385 ? 30 : 28)

/** Le mode cuisine (Elisa, 2 déc. : « UI UX au max », puis « améliore ce mode niveau UI UX et pratique ») : d'abord la
 *  mise en place (tout ce qu'il faut, aux bonnes quantités, à cocher), puis une étape (ou un groupe « en même temps »)
 *  par écran. Le texte prend toute la place libre ; chaque étape porte ses quantités, son feu et son minuteur, et se
 *  coche seule (son rond) ; son astuce suit (à plusieurs sur la page, les étapes d'abord, les astuces ensuite) ; « Toute
 *  la recette » s'ouvre d'en haut ou depuis « Ensuite » sans rien quitter ; on glisse du doigt (la page suit) ; la voix
 *  lit chaque étape avec ses quantités, la relit, et annonce un minuteur fini ; les minuteurs en cours restent en
 *  haut ; à la fin, « Bon appétit ! ». L'écran reste allumé quand l'iPhone le permet, même après un détour hors de l'appli. */
function ModeCuisine({ recette, prep: initiale, lignes, personnes, faites, cocher, basculer, onClose, astuces, aide }: { recette: Recette; prep: Preparation; lignes: Ligne[]; personnes: number; faites: number[]; cocher: (is: number[]) => void; basculer: (i: number) => void; onClose: () => void; astuces: Astuce[]; aide: AideCourses }) {
  const blocs: number[][] = []
  prep.etapes.forEach((_, i) => (prep.ensemble[i] && blocs.length ? blocs[blocs.length - 1].push(i) : blocs.push([i])))
  const numeros = numerosDe(prep)
  const nbEtapes = Math.max(...numeros)
  // les pages : la mise en place (-1), les étapes, puis « Bon appétit » (blocs.length)
  const debut = blocs.findIndex((b) => b.some((i) => !faites.includes(i)))
  const [page, setPage] = useState(faites.length ? Math.max(0, debut) : -1)
  const [sens, setSens] = useState(1)
  const [sortis, setSortis] = useState<string[]>(() => lireAvancee(recette.id)?.prets ?? [])
  const basculerSorti = (nom: string) => {
    const ok = sortis.includes(nom)
    if (ok) tap()
    else select()
    const prets = ok ? sortis.filter((x) => x !== nom) : [...sortis, nom]
    setSortis(prets)
    garderAvancee(recette.id, { prets })
  }
  const ustensiles = useMemo(() => ustensilesDe(prep), [prep])
  // les étapes faites qu'on a rouvertes (faites, elles se replient d'elles-mêmes ; un toucher les rouvre)
  const [deplies, setDeplies] = useState<number[]>([])
  const minuteurs = useMinuteurs()
  const [plan, setPlan] = useState<OngletPlan | null>(null)
  // le rond qu'on vient de toucher : lui seul rebondit (pas ceux qu'on retrouve cochés en revenant sur la page)
  const [touche, setTouche] = useState<number | null>(null)
  const titre = `${recette.emoji} ${direAussi(recette.nom)}`
  const [voix, setVoix] = useState(() => {
    try {
      return localStorage.getItem('nidoo.cuisine.voix') === '1'
    } catch {
      return false
    }
  })
  const peutParler = typeof window !== 'undefined' && 'speechSynthesis' in window
  // la voix est en train de lire : la pastille « Réécouter » devient « Lecture… » (un toucher la fait taire)
  const [parle, setParle] = useState(false)
  const tour = useRef(0)
  // les quantités de chaque étape d'une page : chaque ingrédient une seule fois, sous la première étape qui en parle ;
  // ce qui n'a pas de quantité (la moutarde, les herbes « à ton goût ») est déjà dans le texte : pas de pastille pour rien
  const ingredientsPage = (p: number) => {
    const parEtape = new Map<number, Ligne[]>()
    const x = p >= 0 && p < blocs.length ? blocs[p] : null
    if (!x || (x.length === 1 && estPause(prep, x[0]))) return parEtape
    const vus = new Set<string>()
    for (const i of x) parEtape.set(i, ingredientsDe(prep.etapes[i], lignes).filter((l) => l.besoin && !vus.has(l.nom) && (vus.add(l.nom), true)))
    return parEtape
  }
  // ce que la voix lit : l'étape, puis les quantités de ses ingrédients (les mains prises, on n'a pas à regarder l'écran)
  const texteDe = (p: number) => {
    if (p < 0) return avantDeCuisiner(recette.nom)
    if (p >= blocs.length) return direAussi('Bon appétit !')
    const parEtape = ingredientsPage(p)
    return blocs[p]
      .map((i) => {
        if (langue() === 'fr' && prep.attentes[i] && estPause(prep, i)) return `${prep.attentes[i]!.sans} Pendant ${prep.attentes[i]!.libelle}.`
        return etapeDite(prep.etapes[i], true) + dosesDites(parEtape.get(i) ?? [], direAussi)
      })
      .reduce((tout, t, n) => (n ? `${tout} ${n === 1 && pendantDe(prep, blocs[p]) ? `${direAussi(pendantDe(prep, blocs[p])!)}${langue() === 'fr' ? ' ' : ''}:` : direAussi('En même temps :')} ${t}` : t), '')
  }
  const taire = () => {
    tour.current++
    setParle(false)
    if (peutParler) window.speechSynthesis.cancel()
  }
  const dire = (texte: string) => {
    if (!peutParler) return
    try {
      const moi = ++tour.current
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(langue() === 'fr' ? pourLaVoix(texte) : texte)
      u.lang = locale()
      u.rate = 0.98
      u.onstart = () => moi === tour.current && setParle(true)
      u.onend = u.onerror = () => moi === tour.current && setParle(false)
      window.speechSynthesis.speak(u)
    } catch {
      /* pas de voix : tant pis */
    }
  }
  const lire = (p: number) => dire(texteDe(p))
  useEffect(
    () => () => {
      tour.current++
      if (peutParler) window.speechSynthesis.cancel()
    },
    [peutParler],
  )
  // l'écran allumé (Wake Lock), si le système le permet ; il se relâche dès qu'on quitte l'appli (un appel, un message) :
  // on le redemande au retour, sinon l'écran s'éteint au milieu de la recette
  useEffect(() => {
    type Verrou = { release: () => Promise<void> }
    let verrou: Verrou | null = null
    let parti = false
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Verrou> } }
    const demander = () => {
      if (document.visibilityState !== 'visible' || !nav.wakeLock) return
      const ancien = verrou
      verrou = null
      void ancien?.release().catch(() => undefined)
      nav.wakeLock
        .request('screen')
        .then((v) => {
          if (parti) void v.release().catch(() => undefined)
          else verrou = v
        })
        .catch(() => undefined)
    }
    demander()
    document.addEventListener('visibilitychange', demander)
    return () => {
      parti = true
      document.removeEventListener('visibilitychange', demander)
      void verrou?.release().catch(() => undefined)
    }
  }, [])
  const aller = (p: number) => {
    if (p < -1 || p > blocs.length) return choc()
    select()
    setTouche(null)
    setSens(p > page ? 1 : -1)
    setPage(p)
    if (voix) lire(p)
  }
  // glisser : la page suit le doigt, puis passe (ou revient) d'un ressort
  const depart = useRef<{ x: number; y: number } | null>(null)
  const [dx, setDx] = useState(0)
  const b = page >= 0 && page < blocs.length ? blocs[page] : null
  const pauseSeule = !!b && b.length === 1 && estPause(prep, b[0])
  const ensuite = page + 1 < blocs.length ? blocs[page + 1] : null
  const toutFait = !!b && b.every((i) => faites.includes(i))
  const reste = b ? b.filter((i) => !faites.includes(i)).length : 0
  const libelle =
    page < 0
      ? 'Mise en place'
      : page >= blocs.length
        ? 'C’est prêt'
        : pauseSeule
          ? `Pause · ${LIBELLE_PAUSE[prep.attentes[b![0]]!.genre]}`
          : (() => {
              const n = b!.map((i) => numeros[i]).filter(Boolean)
              return n.length > 2 ? `Étapes ${n[0]} à ${n[n.length - 1]} sur ${nbEtapes}` : n.length === 2 ? `Étapes ${n[0]} et ${n[1]} sur ${nbEtapes}` : `Étape ${n[0]} sur ${nbEtapes}`
            })()
  const derniere = page === blocs.length - 1
  const bouton = page === -1 ? 'C’est parti' : toutFait ? (derniere ? 'C’est prêt !' : 'Suivante') : derniere ? 'Terminer la recette' : pauseSeule ? 'Suivante' : reste > 1 ? 'Étapes faites' : 'Étape faite'
  // « Étapes faites » (la relecture du 6 déc. : confirmer au point d'action, pas par une bannière) : les numéros de la
  // page se changent en ✓, on les voit un instant, puis la page suivante arrive
  const [valide, setValide] = useState<{ etapes: number[]; libelle: string } | null>(null)
  const suivante = () => {
    if (valide) return
    const aCocher = b && !toutFait && !pauseSeule ? b.filter((i) => !faites.includes(i)) : []
    if (page >= 0 && page < blocs.length) cocher(blocs[page])
    if (page === blocs.length - 1) success()
    if (aCocher.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tap()
      setValide({ etapes: aCocher, libelle: bouton })
      const p = page
      window.setTimeout(() => {
        setValide(null)
        aller(p + 1)
      }, 420)
    } else aller(page + 1)
  }

  // le texte de l'étape prend la place libre : la plus grande taille qui tient dans la hauteur, choisie en arrivant
  // sur la page ; ensuite on ne fait que réduire (si la zone rétrécit), jamais de saut vers le haut sous les yeux
  const zone = useRef<HTMLDivElement>(null)
  const feuille = useRef<HTMLDivElement>(null)
  // il reste à lire sous le bas de l'écran : un fondu et une petite flèche le disent
  // (et quand c'est toute une étape qui attend plus bas, son numéro)
  const [encore, setEncore] = useState<boolean | number>(false)
  // et en haut, une fois la page défilée : le texte s'efface sous l'en-tête au lieu d'y être coupé net (la relecture du 6 déc.)
  const [dessous, setDessous] = useState(false)
  const etapeCachee = () => {
    const z = zone.current
    if (!z) return undefined
    const bas = z.getBoundingClientRect().bottom
    return [...z.querySelectorAll<HTMLElement>('[data-etape]')].find((e) => e.getBoundingClientRect().top > bas - 44)
  }
  // la hauteur de la page elle-même : celle d'avant s'efface encore par-dessus un instant (lib/apparitions), et comptait dans le
  // défilement (un texte trop petit, une flèche « plus bas » vers rien)
  const hauteur = () => feuille.current?.offsetHeight ?? 0
  const voir = () => {
    const z = zone.current
    if (!z) return
    setDessous(z.scrollTop > 6)
    if (hauteur() - z.scrollTop - z.clientHeight <= 12) return setEncore(false)
    setEncore(Number(etapeCachee()?.dataset.etape) || true)
  }
  const descendre = () => {
    const z = zone.current
    if (!z) return
    const e = etapeCachee()
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const restant = z.scrollHeight - z.scrollTop - z.clientHeight
    let top = e ? e.getBoundingClientRect().top - z.getBoundingClientRect().top - 18 : z.clientHeight * 0.7
    // presque au bout : autant y aller, plutôt que de laisser trois lignes pour un second toucher
    if (restant - top < 90) top = restant
    z.scrollBy({ top, behavior: calme ? 'auto' : 'smooth' })
  }
  useLayoutEffect(() => {
    const z = zone.current
    const f = feuille.current
    if (!z || !f) return
    // « Grand texte » (Famille › Réglages) grossit aussi ces tailles
    const echelle = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t-corps')) || 17) / 17
    const tailles = TAILLES_CUISINE.filter((t) => t <= tailleMaxCuisine(z.clientWidth))
    let k = 0
    const poser = () => f.style.setProperty('--t', `${Math.round(tailles[k] * echelle)}px`)
    const deborde = () => hauteur() > z.clientHeight + 1
    const reduire = () => {
      while (deborde() && k < tailles.length - 1) (k++, poser())
    }
    poser()
    reduire()
    z.scrollTop = 0
    voir()
    const ro = new ResizeObserver((vus) => {
      if (vus.some((v) => v.target === z)) reduire()
      voir()
    })
    ro.observe(z)
    ro.observe(f)
    return () => ro.disconnect()
  }, [page])

  return (
    <div data-sortie="bas" className="anim-plein absolute inset-0 z-50 flex flex-col bg-fond text-encre" role="dialog" aria-modal="true" aria-label={`Mode cuisine : ${recette.nom}`}>
      {/* en haut : quitter ; la recette et l'étape (un toucher : toute la recette) ; la voix ; la progression ; les minuteurs en cours */}
      <div className="flex items-center gap-3 px-5 pb-2" style={{ paddingTop: 'calc(var(--sat) + 10px)' }}>
        <button type="button" onClick={() => (tap(), onClose())} aria-label="Quitter le mode cuisine" className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full glass-control text-encre/70">
          <X size={16} strokeWidth={2.8} />
        </button>
        <button type="button" onClick={() => setPlan('etapes')} aria-haspopup="dialog" aria-label={`${libelle}. Voir toute la recette`} className="presse min-w-0 flex-1 text-center">
          <span className="block truncate text-note font-semibold text-brume">{titre}</span>
          <span key={page} className="anim-pop inline-flex items-center gap-1 text-sous font-bold">
            {libelle}
            {/* une liste (la relecture du 6 déc.) : la flèche faisait croire à un menu déroulant */}
            <ListOrdered size={16} strokeWidth={2.6} className="ml-0.5 text-teinte" aria-hidden="true" />
          </span>
        </button>
        {peutParler ? (
          <button
            type="button"
            aria-pressed={voix}
            aria-label={voix ? 'Ne plus lire les étapes à voix haute' : 'Lire les étapes à voix haute'}
            onClick={() => {
              const v = !voix
              setVoix(v)
              try {
                localStorage.setItem('nidoo.cuisine.voix', v ? '1' : '0')
              } catch {
                /* rien */
              }
              if (v) (success(), lire(page))
              else (tap(), taire())
            }}
            className={`presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${voix ? 'bg-teinte text-white' : 'glass-control text-encre/70'}`}
          >
            {voix ? <Volume2 size={18} strokeWidth={2.4} /> : <VolumeX size={18} strokeWidth={2.4} />}
          </button>
        ) : (
          <span className="h-11 w-11 shrink-0" />
        )}
      </div>
      {/* Un segment pour la mise en place, puis un par écran de cuisson. */}
      <div className="flex gap-1 px-5" aria-hidden="true">
        {Array.from({ length: blocs.length + 1 }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${i <= page + 1 ? 'bg-teinte' : 'bg-[#E3DFEB]'}`} />
        ))}
      </div>
      <MinuteursEnCours
        recette={recette}
        prep={prep}
        ici={b ?? []}
        aller={(i) => aller(blocs.findIndex((x) => x.includes(i)))}
        avant={
          peutParler ? (
            <button
              type="button"
              onClick={() => (parle ? (tap(), taire()) : (select(), lire(page)))}
              aria-label={parle ? 'Arrêter la lecture' : voix ? 'Réécouter cette étape' : 'Écouter cette étape'}
              className="presse anim-pop inline-flex h-8 min-w-[116px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-carte px-3 text-note font-bold text-encre shadow-carte"
            >
              {parle ? (
                <span className="voix-barres" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                <Volume2 size={14} strokeWidth={2.6} className="text-teinte" aria-hidden="true" />
              )}
              {parle ? 'Lecture…' : voix ? 'Réécouter' : 'Écouter'}
            </button>
          ) : undefined
        }
      />

      <Sonnerie
        id={recette.id}
        quand={(i) => {
          success()
          const a = prep.attentes[i]
          if (voix) dire(a && langue() === 'fr' ? `C’est l’heure ! Le minuteur de ${a.libelle} est terminé.` : direAussi('C’est l’heure ! Le minuteur est terminé.'))
        }}
      />

      {/* la page */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={zone}
          className="absolute inset-0 touch-pan-y overflow-y-auto overflow-x-hidden"
          onScroll={voir}
          onPointerDown={(e) => (depart.current = { x: e.clientX, y: e.clientY })}
          onPointerMove={(e) => {
            if (!depart.current) return
            const x = e.clientX - depart.current.x
            if (Math.abs(x) > Math.abs(e.clientY - depart.current.y) && Math.abs(x) > 8) setDx(x * ((page <= -1 && x > 0) || (page >= blocs.length && x < 0) ? 0.25 : 0.9))
          }}
          onPointerUp={() => {
            const x = dx
            depart.current = null
            setDx(0)
            if (x < -70) suivante()
            else if (x > 70 && !valide) aller(page - 1)
          }}
          onPointerCancel={() => ((depart.current = null), setDx(0))}
        >
          <div
            ref={feuille}
            key={page}
            className={`flex min-h-full flex-col px-5 ${pauseSeule || page >= blocs.length ? 'justify-center py-6' : 'justify-start pb-6 pt-5'} ${dx ? '' : sens > 0 ? 'cuisine-suivante' : 'cuisine-precedente'}`}
            style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: dx ? 'none' : 'transform 0.3s var(--ressort)' }}
            aria-live="polite"
          >
            {page < 0 ? (
              // la mise en place : tout ce qu'il faut, aux quantités de la recette
              <div>
                <p className="font-rond text-[28px] font-bold leading-tight">Avant de commencer</p>
                <p className="mb-5 mt-1 text-sous text-brume">Prépare tes ingrédients{personnes ? ` · pour ${personnes} ${recette.cat === 'bebe' ? (personnes === 1 ? 'portion' : 'portions') : `personne${personnes > 1 ? 's' : ''}`}` : ''}.</p>
                <ASortir lignes={lignes} sortis={sortis} basculer={basculerSorti} />
                <p className="mt-3 px-1 text-note text-brume">
                  <b key={sortis.length} className="anim-pop inline-block font-bold text-encre">{sortis.length}</b> sur {lignes.length} prêts
                </p>
                {/* ce qu'il faut sortir d'autre, lu dans les étapes (la relecture du 5 déc.) */}
                {ustensiles.length > 0 && (
                  <>
                    <p className="mt-7 font-rond text-[22px] font-bold leading-tight">Les ustensiles</p>
                    <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Les ustensiles">
                      {ustensiles.map((u) => (
                        <span key={u} className="rounded-full bg-carte px-3.5 py-[7px] text-sous font-medium text-encre shadow-[0_0_0_1px_rgba(80,50,130,0.08)]">
                          {u}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : page >= blocs.length ? (
              // la fin
              <div className="flex flex-col items-center text-center">
                <Confettis />
                {/* Panda met sa toque, goûte et se régale (Elisa, 5 déc. : « Bon appétit ») ; le plat reste en pastille */}
                <span className="relative block w-[min(46vw,176px)]" aria-hidden="true">
                  <PandaAnime nom="regal" dessin="./art/porte-panda.webp" w={316} h={386} attente={450} imgClassName="anim-pop drop-shadow-[0_10px_14px_rgba(57,38,87,0.22)]" />
                  <span className="anim-pop absolute -right-3 bottom-1 flex h-14 w-14 items-center justify-center rounded-full bg-carte text-[30px] shadow-carte">{platDe(recette) ? <img src={platDe(recette)!} alt="" className="h-11 w-11 object-contain" /> : recette.emoji}</span>
                </span>
                <p className="mt-5 font-rond text-[34px] font-bold leading-tight">Bon appétit !</p>
                <p className="mt-2 text-sous text-brume">Toutes les étapes sont faites. {recette.nom}, c’est prêt.</p>
              </div>
            ) : pauseSeule ? (
              // une pause : le grand minuteur
              <div className="flex flex-col items-center text-center">
                <GrandMinuteur cle={`${recette.id}:${b![0]}`} attente={prep.attentes[b![0]]!} titre={titre} />
                <p className="mt-6 text-[22px] leading-snug" translate="no">{etapeSans(prep.etapes[b![0]], prep.attentes[b![0]]!.sans)}</p>
                {prep.feux[b![0]].length > 0 && (
                  <div className="mt-3">
                    <JaugeFeu feux={prep.feux[b![0]]} grand />
                  </div>
                )}
                <p className="mt-2 text-note text-brume">Rien à faire pendant ce temps : tu peux passer à la suite.</p>
                {astuces.some((x) => x.etape === b![0]) && (
                  <div className="mt-5 flex w-full flex-col gap-2.5 text-left">
                    {astuces.filter((x) => x.etape === b![0]).map((x, n) => (
                      <CarteAstuce key={`${page}-${n}`} astuce={x} aide={aide} grand delai={180 + n * 90} />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              // une étape (ou plusieurs en même temps), en grand : chacune avec ses quantités, son feu, son minuteur et son
              // astuce. Quand la première cuit, les suivantes se font pendant ce temps-là : elles sont réunies dans une
              // carte « Pendant la cuisson » (la relecture du 5 déc.). Faite alors qu'une autre reste, une étape se replie
              // en petit (un toucher la rouvre).
              (() => {
                const pendant = pendantDe(prep, b!)
                // l'étape à faire : une grande carte blanche, son numéro plein ; ce qui se fait pendant ce temps-là : plus
                // discret, dans un cadre en pointillés (la relecture du 6 déc.). Les quantités côte à côte, puis l'astuce,
                // et en bas de la carte la barre du feu et du minuteur.
                const etape = (i: number, principale: boolean) => {
                  const faite = faites.includes(i)
                  const passee = faite && !toutFait
                  const a = prep.attentes[i]
                  const cle = `${recette.id}:${i}`
                  const replie = passee && !deplies.includes(i) && !minuteurs[cle]
                  const feux = prep.feux[i]
                  const tips = astuces.filter((x) => x.etape === i)
                  const rond = faite ? `bg-teinte text-white ${touche === i || valide?.etapes.includes(i) ? 'coche-saut' : ''}` : principale ? 'bg-teinte text-white shadow-[0_3px_8px_-2px_rgba(104,66,206,0.5)]' : 'bg-carte text-teinte-fonce shadow-[inset_0_0_0_2px_rgba(104,66,206,0.32)]'
                  return (
                    <div key={i} data-etape={numeros[i] || undefined} className={principale ? 'rounded-[24px] bg-carte px-4 pb-2.5 pt-3.5 shadow-carte' : ''}>
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          aria-pressed={faite}
                          aria-label={numeros[i] ? `Étape ${numeros[i]} faite` : 'Étape faite'}
                          onClick={() => (setTouche(i), setDeplies((d) => d.filter((x) => x !== i)), basculer(i))}
                          className="relative z-10 -ml-0.5 mt-0.5 shrink-0 rounded-full transition-transform duration-150 active:scale-[0.88]"
                          data-calme
                        >
                          <span key={String(faite)} className={`flex h-9 w-9 items-center justify-center rounded-full text-sous font-extrabold tabular-nums transition-colors duration-200 ${rond}`}>
                            {faite ? <Check size={16} strokeWidth={3.2} /> : numeros[i] || <IconeAttente genre={a?.genre ?? 'cuit'} />}
                          </span>
                        </button>
                        <div className="min-w-0 flex-1">
                          {replie ? (
                            <button type="button" onClick={() => (tap(), setDeplies((d) => [...d, i]))} translate="no" aria-label={`${etapeDite(prep.etapes[i])} ${direAussi('Afficher l’étape en entier')}`} className="presse block w-full pt-[7px] text-left text-sous leading-snug text-pale">
                              {avecTemps(prep.etapes[i])}
                            </button>
                          ) : (
                            <p className={`cuisine-texte ${principale ? '' : 'cuisine-texte-second'} transition-colors duration-300 ${passee ? 'text-pale' : 'text-encre'}`}>{avecTemps(prep.etapes[i])}</p>
                          )}
                        </div>
                      </div>
                      <Volet ouvert={!replie} deborde={6}>
                        {/* un peu de marge en bas : l'ombre du minuteur n'est pas coupée par le volet */}
                        <div className="pb-1.5">
                          {tips.length > 0 && (
                            <div className="mt-3 flex flex-col items-start gap-2">
                              {tips.map((x, k) => (
                                <CarteAstuce key={`${page}-${k}`} astuce={x} aide={aide} grand delai={180 + k * 90} />
                              ))}
                            </div>
                          )}
                          {(feux.length > 0 || a) && (
                            <div className={`mt-3.5 flex flex-wrap items-center gap-1.5 border-t pt-3 ${feux.length > 0 && a ? 'justify-between' : ''} ${principale ? 'border-trait' : 'border-[rgba(60,56,82,0.10)]'}`}>
                              {feux.length > 0 && <JaugeFeu feux={feux} grand nu eteint={passee} />}
                              {a && <PastilleMinuteur cle={cle} attente={a} titre={titre} grand />}
                            </div>
                          )}
                        </div>
                      </Volet>
                    </div>
                  )
                }
                if (!pendant)
                  return (
                    <div className="flex flex-col gap-4">
                      {b!.length > 1 && (
                        <p className="-mb-1 flex items-center gap-1.5 text-sous font-semibold text-brume">
                          <Split size={15} strokeWidth={2.6} aria-hidden="true" />
                          En même temps
                        </p>
                      )}
                      {b!.map((i) => etape(i, true))}
                    </div>
                  )
                const suite = b!.slice(1)
                return (
                  <div className="flex flex-col gap-4">
                    {etape(b![0], true)}
                    <div className="flex flex-col gap-5 rounded-[24px] border-[1.5px] border-dashed border-[rgba(60,56,82,0.20)] bg-[rgba(255,255,255,0.45)] px-4 pb-2.5 pt-3">
                      <p className="-mb-2 flex items-center gap-1.5 text-note font-bold text-brume">
                        <Split size={15} strokeWidth={2.6} aria-hidden="true" />
                        {pendant}
                      </p>
                      {suite.map((i) => etape(i, false))}
                    </div>
                  </div>
                )
              })()
            )}
          </div>
        </div>
        <div className={`pointer-events-none absolute inset-x-0 top-0 h-7 bg-linear-to-b from-fond to-transparent transition-opacity duration-200 ${dessous ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
        {/* il reste à lire plus bas : le bas de la page s'estompe, une flèche au milieu fait défiler, et dit quelle étape
            attend (les étapes sont maintenant dans des cartes : plus de marge de numéros où la ranger) */}
        <div className={`pointer-events-none absolute inset-x-0 bottom-0 flex h-14 items-end justify-center bg-linear-to-t from-fond via-[rgba(239,237,245,0.7)] to-transparent pb-1.5 transition-opacity duration-200 ${encore ? 'opacity-100' : 'opacity-0'}`}>
          <button
            type="button"
            tabIndex={encore ? 0 : -1}
            aria-hidden={!encore}
            aria-label={typeof encore === 'number' ? `Voir l’étape ${encore}, plus bas` : 'Voir la suite, plus bas'}
            onClick={descendre}
            className={`flex h-9 min-w-[48px] items-center justify-center gap-px rounded-full bg-carte px-2 text-sous font-extrabold tabular-nums text-encre shadow-[0_0_0_1px_rgba(80,50,130,0.08),0_4px_12px_-4px_rgba(57,38,87,0.3)] ${encore ? 'cuisine-encore pointer-events-auto' : ''}`}
          >
            {typeof encore === 'number' && encore}
            <ChevronDown size={17} strokeWidth={2.8} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* « Ensuite » : ce qui vient après, pour s'y préparer ; un toucher ouvre toute la recette */}
      {page >= -1 && page < blocs.length && (
        <div className="px-5 pt-1">
          {/* plus compact (la relecture du 5 déc.) : une ligne de texte, sans carte */}
          <button type="button" onClick={() => setPlan('etapes')} aria-haspopup="dialog" className="presse flex min-h-[44px] w-full items-center gap-2.5 px-1 text-left">
            <ListOrdered size={16} strokeWidth={2.4} className="shrink-0 text-encre/55" aria-label="Voir toute la recette" />
            <span className="line-clamp-2 min-w-0 flex-1 text-note text-encre/70">
              <b className="font-bold text-encre">Ensuite :</b> {page === -1 || ensuite ? <span translate="no">{(page === -1 ? blocs[0] : ensuite!).map((i) => etapeDite(prep.etapes[i])).join(' ')}</span> : <span>c’est prêt, bon appétit{'\u00A0'}!</span>}
            </span>
          </button>
        </div>
      )}
      <div className="flex gap-3 px-5 pt-1.5" style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}>
        {page >= blocs.length ? (
          <Btn onClick={() => (success(), garderAvancee(recette.id, null), onClose())}>Terminer</Btn>
        ) : (
          <>
            {/* toujours là (à la mise en place, il est seulement estompé) : le grand bouton ne change pas de place d'une page à l'autre */}
            <button type="button" onClick={() => aller(page - 1)} disabled={page <= -1} aria-label="Étape précédente" className="presse flex min-h-[52px] w-[35%] shrink-0 items-center justify-center gap-1 rounded-full bg-carte px-3 text-corps font-bold text-encre shadow-carte transition-opacity disabled:opacity-45">
              <ChevronLeft size={18} strokeWidth={2.8} aria-hidden="true" /> Retour
            </button>
            <div className="min-w-0 flex-1">
              <Btn onClick={suivante}>{valide ? valide.libelle : bouton}</Btn>
            </div>
          </>
        )}
      </div>

      {plan && (
        <PlanCuisine
          recette={recette}
          prep={prep}
          blocs={blocs}
          numeros={numeros}
          page={page}
          faites={faites}
          lignes={lignes}
          personnes={personnes}
          sortis={sortis}
          basculerSorti={basculerSorti}
          onglet={plan}
          setOnglet={setPlan}
          aller={(p) => {
            setPlan(null)
            if (p !== page) aller(p)
          }}
          onClose={() => setPlan(null)}
        />
      )}
    </div>
  )
}

/** Le marque-page (Elisa, 2 déc. : « micro-interaction à la sauvegarde d'une recette ») : sauvegarder, il tombe en
 *  rebondissant et se remplit de haut en bas, un halo s'étend et six petits éclats s'échappent ; retirer, il se tasse. */
const ECLATS = [0, 60, 120, 180, 240, 300]
function Marque({ sauvee, basculer, label, className, taille, zone = false }: { sauvee: boolean; basculer: () => boolean; label: string; className: string; taille: number; zone?: boolean }) {
  const [mis, setMis] = useState(0)
  const [retire, setRetire] = useState(0)
  return (
    <button
      type="button"
      onClick={() => {
        if (basculer()) {
          success()
          setMis((n) => n + 1)
        } else {
          tap()
          setRetire((n) => n + 1)
        }
      }}
      aria-pressed={sauvee}
      aria-label={label}
      className={`presse relative flex items-center justify-center transition-colors duration-200 ${zone ? 'before:absolute before:-inset-1.5 before:content-[""]' : ''} ${className}`}
    >
      {sauvee && mis > 0 && <span key={`h${mis}`} className="sauve-halo pointer-events-none absolute inset-0 rounded-full" aria-hidden="true" />}
      {sauvee && mis > 0 && ECLATS.map((a, i) => <span key={`${mis}-${a}`} className="sauve-eclat" style={{ '--a': `${a + 30}deg`, '--d': `${taille + 12}px`, animationDelay: `${i % 2 ? 40 : 0}ms` } as CSSProperties} aria-hidden="true" />)}
      <span key={sauvee ? `m${mis}` : `r${retire}`} className={`relative flex ${sauvee ? (mis ? 'sauve-ruban' : '') : retire ? 'sauve-retire' : ''}`}>
        <Bookmark size={taille} strokeWidth={2.4} aria-hidden="true" />
        {sauvee && <Bookmark size={taille} strokeWidth={2.4} fill="currentColor" className={`absolute inset-0 ${mis ? 'sauve-remplit' : ''}`} aria-hidden="true" />}
      </span>
    </button>
  )
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const saisonDe = (r: Recette) => (r.mois.length >= 12 ? '' : r.mois.length === 1 ? `en ${MOIS[r.mois[0] - 1]}` : `de ${MOIS[r.mois[0] - 1]} à ${MOIS[r.mois[r.mois.length - 1] - 1]}`)

/** La famille, avec l'âge de chacun (pour la taille des parts). */
export function useConvives() {
  const { state } = useHome()
  return useMemo(() => state.members.map((m) => ({ m, age: lookOf(m.avatar, m.user_id ?? m.id).a })), [state.members])
}

/** Une recette : pour combien de personnes (la famille d'office, modifiable), et tout ce qu'il faut acheter,
 *  aux bonnes quantités, dans les formats du magasin. Ce qu'on a sûrement (sel, huile, un peu de beurre) est à part. */
const calme = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** Une information de la fiche (le temps, la difficulté, le four, le repos) : un mot gris et son icône, plus une
 *  pastille (Elisa, 11 déc. : « ça fait trop »). */
const INFO = 'flex items-center gap-1 text-note font-semibold text-brume'
/** L'écart entre deux mots de la fiche (gap-x-3.5) : le calcul des deux lignes le connaît */
const ECART_FICHE = 14

/** Les pastilles sous le titre d'une recette : le temps, la difficulté, le four, le repos (`devant`), puis ses régimes
 *  et ses objectifs — les filtres qu'on a choisis d'abord, cerclés de violet comme dans la liste. Deux lignes au
 *  plus : quand il y en a trop, « Voir plus » déplie le reste et « Voir moins » le range (Elisa, 2 déc. : « mettre
 *  voir plus quand il y en a trop sur une recette, et en premier ceux qu'on a sélectionnés » — une recette pouvait
 *  porter quatre lignes de pastilles, celles de ses filtres perdues au milieu). */
/** La difficulté en trois barres qui montent (une, deux, trois). */
function Niveau({ d, grand = false }: { d: Difficulte; grand?: boolean }) {
  const n = d === 'facile' ? 1 : d === 'moyen' ? 2 : 3
  return (
    <span className={`inline-flex items-end ${grand ? 'h-[14px] gap-[3px]' : 'h-[11px] gap-[2px]'}`} aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <i key={i} className={`block rounded-full ${grand ? 'w-[4px]' : 'w-[3px]'} ${i <= n ? 'bg-current' : 'bg-current opacity-25'}`} style={{ height: `${(i / 3) * 100}%` }} />
      ))}
    </span>
  )
}

/** Les repères d'une recette, d'un coup d'œil (Elisa, 14 déc., d'après « See the effort upfront ») : prête en combien de
 *  temps, la difficulté, le prix d'une part ; puis les calories et les macros d'une part, chacune avec la part de
 *  l'énergie qu'elle apporte. Calculés d'après les ingrédients (lib/reperesRecettes.ts). */
const MACROS = [
  { k: 'proteines', label: 'Protéines', kcal: 4, couleur: '#D9603A' },
  { k: 'glucides', label: 'Glucides', kcal: 4, couleur: '#E9A23B' },
  { k: 'lipides', label: 'Lipides', kcal: 9, couleur: '#6840CC' },
] as const
function CarteReperes({ recette, prep, pourBebe }: { recette: Recette; prep: Preparation; pourBebe: boolean }) {
  const d = difficulteDe(recette)
  const x = reperesSurs(recette)
  const t = tempsDe(prep)
  const titre = 'block text-[10.5px] font-bold uppercase tracking-[0.08em] text-brume'
  const energie = x ? MACROS.reduce((n, m) => n + x[m.k] * m.kcal, 0) || 1 : 1
  return (
    <div className="mt-3 rounded-groupe bg-carte p-3.5 shadow-carte">
      <div className="grid grid-cols-3">
        <div className="min-w-0 pr-2">
          <span className={titre}>Prête en</span>
          <span className="mt-0.5 block font-rond text-[24px] font-bold leading-tight tracking-[-0.02em] text-encre" style={dureeVue(prep.minutes).length > 7 ? { fontSize: 18, lineHeight: 1.45 } : undefined} translate="no">{dureeVue(prep.minutes)}</span>
          {t.passif > 0 && <span className="block text-mini leading-tight text-brume">dont {duree(t.actif)} en cuisine</span>}
        </div>
        <div className="min-w-0 border-l border-trait px-3">
          <span className={titre}>Difficulté</span>
          {d && <span className="mt-1.5 flex items-center gap-1.5 text-sous font-bold text-encre"><span className="text-teinte"><Niveau d={d} grand /></span>{DIFFICULTES.find((y) => y.key === d)?.label}</span>}
        </div>
        <div className="min-w-0 border-l border-trait pl-3">
          <span className={titre}>{pourBebe ? 'La portion' : 'Par personne'}</span>
          <span className="mt-0.5 block font-rond text-[24px] font-bold leading-tight tracking-[-0.02em] text-encre">{x ? euros(x.prix) : '—'}</span>
          {x && <span className="block text-mini text-brume">en moyenne</span>}
        </div>
      </div>
      {x && !pourBebe && (
        <div className="mt-3 border-t border-trait pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className={titre}>Pour une part</span>
            <span className="text-note text-brume"><span className="font-rond text-[19px] font-bold text-encre">{x.kcal}</span> kcal</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2.5">
            {MACROS.map((m) => (
              <div key={m.k} className="min-w-0">
                <span className="flex items-baseline justify-between gap-1 text-mini font-semibold text-brume">
                  {m.label}
                  <span className="text-note font-bold text-encre">{x[m.k]} g</span>
                </span>
                <span className="mt-1 block h-[6px] overflow-hidden rounded-full bg-neutre">
                  <span className="block h-full rounded-full" style={{ width: `${Math.max(4, Math.round(((x[m.k] * m.kcal) / energie) * 100))}%`, background: m.couleur }} />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function PastillesFiche({ devant, pastilles }: { devant: ReactNode[]; pastilles: { key: string; label: string; emoji: string; choisi: boolean }[] }) {
  const total = pastilles.length
  const toujours = pastilles.filter((x) => x.choisi).length
  const [ouvert, setOuvert] = useState(false)
  // combien se montrent, la fiche repliée (tout, tant qu'on n'a pas mesuré : rien ne se cache à tort)
  const [n, setN] = useState(total)
  const regle = useRef<HTMLDivElement>(null)
  const boite = useRef<HTMLDivElement>(null)
  const signature = pastilles.map((x) => `${x.key}${x.choisi ? '*' : ''}`).join(' ')
  // la règle : les mêmes pastilles, invisibles, et « Voir plus » au bout — on y lit les largeurs, et le calcul dit
  // combien tiennent sur deux lignes (lib/pastilles.ts)
  const mesurer = () => {
    const r = regle.current
    if (!r) return
    const largeur = r.getBoundingClientRect().width
    if (largeur < 60) return
    const ls = Array.from(r.children, (c) => c.getBoundingClientRect().width)
    const nd = ls.length - total - 1
    if (nd < 0) return
    const k = pastillesRepliees({ largeur, ecart: ECART_FICHE, devant: ls.slice(0, nd), pastilles: ls.slice(nd, nd + total), toujours, bouton: ls[ls.length - 1] })
    setN((v) => (v === k ? v : k))
  }
  useLayoutEffect(mesurer, [signature]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const r = regle.current
    if (!r || typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(mesurer)
    o.observe(r)
    // la police arrive parfois après la fiche : les largeurs changent
    void document.fonts?.ready.then(mesurer).catch(() => undefined)
    return () => o.disconnect()
  }, [signature]) // eslint-disable-line react-hooks/exhaustive-deps
  // déplier, replier : la fiche s'allonge et se raccourcit d'un seul mouvement (rien ne saute en dessous)
  const avant = useRef<number | null>(null)
  const basculer = () => {
    select()
    avant.current = boite.current?.getBoundingClientRect().height ?? null
    setOuvert((o) => !o)
  }
  useLayoutEffect(() => {
    const b = boite.current
    const de = avant.current
    avant.current = null
    if (!b || de === null || calme()) return
    const vers = b.getBoundingClientRect().height
    if (Math.abs(vers - de) < 1) return
    b.style.overflow = 'hidden'
    b.style.height = `${de}px`
    void b.offsetHeight
    b.style.transition = 'height 0.28s cubic-bezier(0.32, 0.72, 0, 1)'
    b.style.height = `${vers}px`
    const fin = () => {
      b.style.transition = ''
      b.style.height = ''
      b.style.overflow = ''
    }
    const t = window.setTimeout(fin, 320)
    return () => {
      window.clearTimeout(t)
      fin()
    }
  }, [ouvert])
  const repliable = n < total
  const pastille = (x: { key: string; label: string; emoji: string; choisi: boolean }, arrive = false) => (
    // ses régimes et objectifs : un émoji et un mot ; ceux de tes filtres en violet
    <span key={x.key} className={`flex items-center gap-1 text-note font-semibold ${x.choisi ? 'text-teinte-fonce' : 'text-encre/80'} ${arrive ? 'anim-fondu' : ''}`}>
      <span aria-hidden="true">{x.emoji}</span>
      {x.label}
      {x.choisi && <span className="sr-only"> (dans tes filtres)</span>}
    </span>
  )
  const bouton = (libelle: string, pourLaRegle = false) => (
    <button
      type="button"
      onClick={pourLaRegle ? undefined : basculer}
      aria-expanded={pourLaRegle ? undefined : ouvert}
      tabIndex={pourLaRegle ? -1 : undefined}
      data-haptique="non"
      // (la zone qu'on touche dépasse la pastille : 44 px de haut)
      className="presse relative flex items-center gap-0.5 py-0.5 text-note font-bold text-teinte-fonce before:absolute before:-inset-x-1.5 before:-inset-y-2.5 before:content-['']"
    >
      {libelle}
      <ChevronDown size={13} strokeWidth={2.8} className={`transition-transform duration-200 ${libelle === 'Voir moins' ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  )
  if (!devant.length && !total) return null
  return (
    <div className="relative mt-3">
      <div ref={regle} aria-hidden="true" className="pointer-events-none invisible absolute inset-x-0 top-0 flex h-0 flex-wrap gap-x-3.5 overflow-hidden">
        {devant}
        {pastilles.map((x) => pastille(x))}
        {bouton('Voir plus', true)}
      </div>
      {/* (un peu de marge autour : le liseré des pastilles n'est pas rogné pendant que la fiche s'allonge) */}
      <div ref={boite} className="-m-0.5 p-0.5">
        <div className="flex flex-wrap gap-x-3.5 gap-y-1">
          {devant}
          {pastilles.map((x, i) => (ouvert || i < n ? pastille(x, ouvert && i >= n) : null))}
          {repliable && bouton(ouvert ? 'Voir moins' : 'Voir plus')}
        </div>
      </div>
    </div>
  )
}

export function RecetteSheet({ recette: donnee, onClose, onAjouter, onAjouterUn, dejaDansLaListe, ongletInitial = 'ingredients', pour }: { /** au menu pour tant de personnes : la fiche s'ouvre sur ce nombre */ pour?: number; recette: Recette; onClose: () => void; onAjouter: (articles: { nom: string; qte: string }[]) => void; onAjouterUn?: (nom: string) => void; dejaDansLaListe: (nom: string) => boolean; ongletInitial?: 'ingredients' | 'preparation' }) {
  // pour qui : toute la famille d'office ; on retire ou on remet quelqu'un, et on ajoute des invités (pour cette recette)
  const convives = useConvives()
  const { state, api } = useHome()
  // une recette ajoutée par la famille : toujours sa dernière version (corrigée par quelqu'un, ou retirée)
  const ajoutees = useRecettesAjoutees(api, state.family.id)
  const ajoutee = estAjoutee(donnee)
  const recette = (ajoutee && ajoutees.recettes.find((r) => r.id === donnee.id)) || donnee
  const ligneAjoutee = ajoutee ? ajouteeDe(state.family.id, donnee.id) : null
  const [modifier, setModifier] = useState(false)
  const [planifier, setPlanifier] = useState(false)
  const [pdf, setPdf] = useState(false)
  // ce qui, dans cette recette, ne va pas avec les préférences cuisine de la maison (une allergie d'abord)
  const prefsMaison = useCuisine(api, state.family.id).prefs
  const avisMaison = (prefsMaison.fait || prefsMaison.allergies.length > 0) && recette.cat !== 'liste' ? avertissement(conflitsDe(recette, prefsMaison)) : null
  // pour bébé, seulement une allergie (le régime et les appareils de la maison ne le concernent pas)
  const alerteMaison = recette.cat === 'bebe' && !avisMaison?.grave ? null : avisMaison
  // les images de ses ingrédients aussi : la liste de courses s'ouvre toute prête
  useIconesPretes(recette.ingredients.map((i) => i.nom))
  // jsPDF et ses polices se préparent pendant qu'on lit la fiche : l'export part tout de suite
  useEffect(() => {
    const t = window.setTimeout(() => void prechargerPdf().catch(() => {}), 900)
    return () => window.clearTimeout(t)
  }, [])
  useEffect(() => {
    if (ajoutee && ajoutees.charge && !ajoutees.recettes.some((r) => r.id === donnee.id)) onClose()
  }, [ajoutee, ajoutees.charge, ajoutees.recettes, donnee.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const sauvees = useSauvegardees(state.family.id)
  const sauvee = sauvees.ids.includes(recette.id)
  const [absents, setAbsents] = useState<string[]>(() => (pour ? convives.slice(Math.max(1, pour)).map((c) => c.m.id) : []))
  const [invites, setInvites] = useState(() => (pour ? Math.max(0, pour - convives.length) : 0))
  const presents = convives.filter((c) => !absents.includes(c.m.id))
  const portions = portionsFamille([...presents.map((c) => c.age), ...Array(invites).fill(0)])
  // Depuis le planning, ouvrir exactement les portions prévues. Hors planning, garder la recette complète.
  const pourBebe = recette.cat === 'bebe'
  const [preparations, setPreparations] = useState(pour ?? recette.parts ?? 4)
  const personnes = pourBebe ? preparations : portions.personnes
  const ratio = pourBebe ? 1 : portions.parts / portions.personnes
  const { lignes, plats } = lignesDe(recette, personnes, ratio)
  const [bascules, setBascules] = useState<Record<string, boolean>>({})
  // la quantité à acheter, qu'on peut changer d'un toucher sur sa pastille (la revue du 1er déc. : « pour éviter le
  // gaspillage ») ; elle revient au calcul quand on change le nombre de personnes
  const [qtes, setQtes] = useState<Record<string, string>>({})
  const [edite, setEdite] = useState<string | null>(null)
  useEffect(() => {
    setQtes({})
    setEdite(null)
  }, [personnes])
  const qteDe = (l: Ligne) => qtes[l.nom] ?? l.qte
  // ce qu'on achète, en clair : « 1 paquet de 500 g » devient « 2 paquets de 500 g » (pas un « 2 » tout seul)
  const achatDe = (l: Ligne) => {
    const v = qtes[l.nom]
    if (v === undefined) return qteLisible(l.achat)
    const m = /^(\d+)\s+(\S+)(.*)$/.exec(l.achat)
    if (/^\d+$/.test(v) && m) {
      const n = Number(v)
      const mot = m[2].replace(/s$/, '')
      return `${n} ${n > 1 && !/[sx]$/.test(mot) ? `${mot}s` : mot}${m[3]}`
    }
    return qteLisible(v || '1')
  }
  // dans le − / + : court (« 2 × 500 g »), la ligne garde la place pour son nom
  const courtDe = (l: Ligne) => {
    const t = achatDe(l)
    const m = /^(\d+)\s+\S+\s+de\s+(.+)$/.exec(t)
    return m ? `${m[1]} × ${m[2]}` : t
  }
  const [conseils, setConseils] = useState(false)
  // la préparation (Elisa, 2 déc. : « il n'y a pas les étapes des recettes ») : un onglet à côté des ingrédients ;
  // en cuisinant, on touche une étape faite et elle s'efface doucement
  const prep = preparationDe(recette.id)
  // les astuces (2 déc.) : un ingrédient « en plus » que la recette a déjà n'est pas proposé
  const astuces = useMemo(
    () => (prep ? astucesPour(recette.id, prep.etapes).map((a) => ({ ...a, ajouts: a.ajouts.filter((x) => !recette.ingredients.some((i) => memeArticle(i.nom, x))) })) : []),
    [recette, prep],
  )
  const aide: AideCourses = { deja: dejaDansLaListe, ajouter: onAjouterUn }
  // le filtre « Grossesse » choisi : la précaution pour une future maman passe avant la ligne habituelle
  const enceinte = vue.regimes.includes('grossesse') && !!grossesseDe(recette).note
  const attention = enceinte ? net(grossesseDe(recette).note!) : attentionDe(recette)
  const extras = [...new Set(astuces.flatMap((a) => a.ajouts))]
  const [onglet, setOnglet] = useState<'ingredients' | 'preparation'>(preparationDe(recette.id) ? ongletInitial : 'ingredients')
  const [faites, setFaites] = useState<number[]>(() => lireAvancee(recette.id)?.faites ?? [])
  const premier = useRef(true)
  useEffect(() => {
    if (premier.current) return void (premier.current = false)
    garderAvancee(recette.id, { faites })
  }, [faites, recette.id])
  // une étape faite (ou plus) : la même bascule dans la liste des étapes et dans le mode cuisine
  const basculerEtape = (i: number) => {
    const faite = faites.includes(i)
    if (faite) tap()
    else select()
    setFaites((f) => (faite ? f.filter((x) => x !== i) : [...f, i]))
  }
  const [cuisine, setCuisine] = useState(false)
  const coche = (l: Ligne) => bascules[l.nom] ?? (l.coche && !dejaDansLaListe(l.nom))
  const achats = lignes.filter((l) => !l.placard)
  const placard = lignes.filter((l) => l.placard)
  const choisies = lignes.filter(coche)
  const enfants = presents.some((c) => c.age > 0)
  // « Tout sélectionner » : les ronds se cochent l'un après l'autre, en vague (Elisa, 21 novembre)
  const toutCoche = lignes.every(coche)
  const [vague, setVague] = useState<{ n: number; on: boolean }>({ n: 0, on: true })
  const [touches, setTouches] = useState<string[]>([])
  const toutBasculer = () => {
    const on = !toutCoche
    if (on) success()
    else select()
    setBascules(Object.fromEntries(lignes.map((l) => [l.nom, on])))
    setVague((v) => ({ n: v.n + 1, on }))
  }

  const ligne = (l: Ligne, dernier: boolean, rang: number) => {
    const on = coche(l)
    const deja = dejaDansLaListe(l.nom)
    const change = qtes[l.nom] !== undefined
    const enEdition = edite === l.nom
    const pas = (sens: 1 | -1) => {
      const v = qteDe(l) || '1'
      const n = sens > 0 ? plusUn(l.nom, v) : moinsUn(l.nom, v)
      if (!n) return choc()
      select()
      setQtes((q) => ({ ...q, [l.nom]: n }))
      if (!on) setBascules((b) => ({ ...b, [l.nom]: true }))
    }
    return (
      <div key={l.nom} className={`flex items-center transition-colors duration-300 ${on ? '' : 'bg-fond/40'}`}>
      <button
        type="button"
        aria-pressed={on}
        onClick={() => {
          // cocher : un petit toc ; décocher : un toc plus marqué
          if (on) choc()
          else tap()
          setEdite(null)
          setBascules((b) => ({ ...b, [l.nom]: !on }))
          setTouches((t) => (t.includes(l.nom) ? t : [...t, l.nom]))
        }}
        className="presse-ligne flex min-w-0 flex-1 items-center gap-3 self-stretch pl-4 text-left"
      >
        <span
          key={`${vague.n}-${on}`}
          className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full transition-colors ${on ? 'coche-saut bg-teinte text-white' : `${touches.includes(l.nom) || vague.n ? 'coche-retire' : ''} ring-2 ring-inset ring-[rgba(60,56,82,0.25)]`}`}
          style={{ animationDelay: vague.n && vague.on === on ? `${rang * 40}ms` : undefined }}
        >
          {on && <Check size={13} strokeWidth={3.2} />}
        </span>
        <span className={`flex min-h-[54px] min-w-0 flex-1 items-center gap-2 self-stretch py-2 pr-2 ${dernier ? '' : 'border-b border-trait'}`}>
          <span className="min-w-0 flex-1">
            <span className={`block text-corps ${on ? 'text-encre' : 'text-brume'}`}>{l.nom}</span>
            {(l.besoin || deja) && (
              <span className="block text-note text-brume">
                {l.besoin && `Pour la recette : ${l.besoin}`}
                {deja && `${l.besoin ? ' · ' : ''}déjà dans la liste`}
              </span>
            )}
          </span>
        </span>
      </button>
      {/* à acheter : la pastille ; touchée, un − / + pour acheter plus ou moins */}
      {l.achat && (
        <span className={`flex min-h-[54px] shrink-0 items-center self-stretch pr-4 ${dernier ? '' : 'border-b border-trait'}`}>
          {enEdition ? (
            <span className="anim-pop flex h-9 items-center rounded-full bg-remplissage p-0.5" role="group" aria-label={`Quantité ${elideDe(l.nom)} à acheter`}>
              <button type="button" onClick={() => pas(-1)} aria-label="Moins" className="presse flex h-8 w-8 items-center justify-center rounded-full text-encre">
                <Minus size={14} strokeWidth={3} />
              </button>
              <button type="button" onClick={() => (tap(), setEdite(null))} aria-label="Valider la quantité" className="presse min-w-[44px] px-1 text-center text-note font-bold tabular-nums text-encre">
                {courtDe(l)}
              </button>
              <button type="button" onClick={() => pas(1)} aria-label="Plus" className="presse flex h-8 w-8 items-center justify-center rounded-full bg-carte text-encre shadow-[0_1px_2px_rgba(29,26,43,0.08)]">
                <Plus size={14} strokeWidth={3} />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => (tap(), setEdite(l.nom))}
              aria-label={`À acheter : ${achatDe(l)}. Modifier`}
              key={change ? qtes[l.nom] : l.achat}
              className={`presse anim-pop rounded-full px-2.5 py-1 text-note font-bold transition-colors ${on ? 'bg-neutre text-encre' : 'bg-remplissage text-brume'} ${change ? 'ring-1 ring-inset ring-encre/15' : ''}`}
            >
              {achatDe(l)}
            </button>
          )}
        </span>
      )}
      </div>
    )
  }

  return (
    <>
    <Sheet
      title="Recette"
      tall
      onClose={onClose}
      footer={
        onglet === 'preparation' && prep ? (
          // sur la préparation, le bouton principal lance le mode cuisine (Elisa, 2 déc. : « UI UX au max ») ; au-dessus,
          // les minuteurs qui tournent
          <>
            <MinuteursFlottants recette={recette} prep={prep} />
            <Btn onClick={() => (select(), setCuisine(true))}>
              <ChefHat size={19} strokeWidth={2.6} /> {faites.length && faites.length < prep.etapes.length ? 'Reprendre en mode cuisine' : 'Cuisiner pas à pas'}
            </Btn>
          </>
        ) : (
          <Btn onClick={() => onAjouter(choisies.map((l) => ({ nom: l.nom, qte: qteDe(l) })))} disabled={!choisies.length}>
            <Plus size={18} strokeWidth={2.8} /> {choisies.length ? <span>Ajouter à mes courses (<span key={choisies.length} className="anim-pop inline-block">{choisies.length}</span>)</span> : 'Rien à ajouter'}
          </Btn>
        )
      }
    >
      {/* le plat en grand, en haut de la fiche : en feutrine sur la couleur de sa catégorie, ou la photo de la famille */}
      {photoDe(recette) && <img src={photoDe(recette)!} alt="" className="anim-entre mb-3.5 block aspect-video w-full rounded-groupe object-cover shadow-carte" />}
      {platDe(recette) && (
        <span className="anim-entre relative mb-3.5 block aspect-video w-full overflow-hidden rounded-groupe shadow-carte" style={{ background: FONDS[recette.cat] }} aria-hidden="true">
          <img src={platDe(recette)!} alt="" draggable={false} className="absolute inset-x-0 inset-y-[5%] h-[90%] w-full object-contain" />
        </span>
      )}
      <div className="flex items-center gap-3.5 pt-1">
        {!photoDe(recette) && !platDe(recette) && <span className="anim-pop flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[22px] bg-peche-doux text-[38px]" aria-hidden="true">{recette.emoji}</span>}
        <div className="min-w-0 flex-1">
          <p className="font-rond text-titre2 leading-tight">{recette.nom}</p>
          <p className="mt-0.5 text-note text-brume">
            {recette.pays[0] && PAYS[recette.pays[0]] && `${PAYS[recette.pays[0]].drapeau} ${PAYS[recette.pays[0]].label} · `}
            {pourBebe ? `Bébé${recette.age ? ` · ${desAge(recette.age)}` : ''}` : CATEGORIES.find((c) => c.key === recette.cat)?.label}
            {recette.occasions.length > 0 ? ` · ${recette.occasions.map((o) => { const x = OCCASIONS.find((y) => y.key === o)!; return `${x.emoji} ${x.label}` }).join(', ')}` : saisonDe(recette) && ` · ${saisonDe(recette)}`}
          </p>
        </div>
        {/* la sauvegarder (Elisa, 30 nov.) : elle se range dans « Sauvegardées » */}
        <Marque
          sauvee={sauvee}
          basculer={() => sauvees.basculer(recette.id)}
          label={sauvee ? 'Retirer des recettes sauvegardées' : 'Sauvegarder la recette'}
          className={`h-11 w-11 shrink-0 rounded-full ${sauvee ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`}
          taille={20}
        />
      </div>
      {/* une recette de la famille : d'où elle vient, et de quoi la corriger (ou la retirer) */}
      {ligneAjoutee && (
        // « Ajoutée par Léa · Marmiton ↗ · Modifier » : une ligne de mots, plus trois pastilles (Elisa, 11 déc.)
        <div className="mt-2 flex flex-wrap items-center gap-x-3.5">
          <span className="inline-flex min-h-8 items-center gap-1 text-note font-semibold text-brume">
            <Users size={13} strokeWidth={2.6} aria-hidden="true" /> {ligneAjoutee.added_by === state.me.id ? 'Ajoutée par toi' : `Ajoutée par ${state.members.find((m) => m.id === ligneAjoutee.added_by)?.display_name ?? 'nous'}`}
          </span>
          {ligneAjoutee.lien && (
            <a href={ligneAjoutee.lien} target="_blank" rel="noopener noreferrer" className="presse inline-flex min-h-8 items-center gap-1 text-note font-bold text-teinte-fonce">
              {nomDuSite(ligneAjoutee.recette.site || new URL(ligneAjoutee.lien).hostname)} <ExternalLink size={12} strokeWidth={2.6} aria-hidden="true" />
            </a>
          )}
          <button type="button" onClick={() => (tap(), setModifier(true))} className="presse inline-flex min-h-8 items-center gap-1 text-note font-bold text-teinte-fonce">
            <Pencil size={12} strokeWidth={2.6} aria-hidden="true" /> Modifier
          </button>
        </div>
      )}

      {/* le temps, la difficulté, puis ses régimes et ses objectifs, en petites pastilles (Elisa, 1ᵉʳ déc.) : les
          filtres qu'on a choisis d'abord, deux lignes au plus, « Voir plus » pour le reste (Elisa, 2 déc.) */}
      <PastillesFiche
        devant={
          prep
            ? [
                ...(fourDe(prep)
                  ? [
                      <span key="four" className={INFO}>
                        <Flame size={12} strokeWidth={2.8} aria-hidden="true" />
                        Four {fourDe(prep)}{'\u00a0'}°C
                      </span>,
                    ]
                  : []),
                ...(prep.repos
                  ? [
                      <span key="repos" className={INFO}>
                        <Hourglass size={12} strokeWidth={2.8} aria-hidden="true" />
                        {prep.repos}
                      </span>,
                    ]
                  : []),
              ]
            : []
        }
        pastilles={pastillesFiche(recette, vue).map((x) => ({ ...etiquette(x.key), choisi: x.choisi }))}
      />
      {alerteMaison && (
        <p role="note" className={`mt-3 flex items-start gap-2 rounded-[14px] px-3 py-2.5 text-note font-bold leading-snug ${alerteMaison.grave ? 'bg-[#FDECEA] text-[#B03A2E]' : 'bg-[#FFF4DC] text-[#8A5A08]'}`}>
          <TriangleAlert size={16} strokeWidth={2.6} className="mt-px shrink-0" aria-hidden="true" />
          <span>{alerteMaison.texte}. <span className="font-medium">{alerteMaison.grave ? 'Vérifie aussi les étiquettes, les marques varient.' : 'D’après les préférences de la maison.'}</span></span>
        </p>
      )}
      {prep && <CarteReperes recette={recette} prep={prep} pourBebe={pourBebe} />}
      {/* la mettre dans la semaine, l'emporter en PDF (Elisa, 14 déc.) */}
      {recette.cat !== 'liste' && (
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => (tap(), setPlanifier(true))} className="presse flex min-h-11 items-center justify-center gap-2 rounded-full bg-teinte-doux px-3 text-sous font-bold text-teinte-fonce">
            <CalendarPlus size={17} strokeWidth={2.5} aria-hidden="true" /> Planifier
          </button>
          <button type="button" disabled={pdf} onClick={() => { tap(); setPdf(true); void exporterRecettePdf(recette, { personnes, lignes, famille: state.family.name }).finally(() => setPdf(false)) }} className="presse flex min-h-11 items-center justify-center gap-2 rounded-full bg-teinte-doux px-3 text-sous font-bold text-teinte-fonce disabled:opacity-60">
            <FileDown size={17} strokeWidth={2.5} aria-hidden="true" /> {pdf ? 'Préparation…' : 'Exporter en PDF'}
          </button>
        </div>
      )}

      {/* pas pour tout le monde (œufs crus, poisson cru…) : une ligne discrète, sans bloc de couleur ; avec le filtre
          « Grossesse » (2 déc.), la précaution à prendre enceinte (« remplace le vin blanc par du bouillon ») */}
      {attention && (
        <div className="mt-1">
          <Repli
            enLigne
            bouton="min-h-[40px] px-1 text-note font-semibold text-brume"
            titre={
              <>
                {enceinte ? <span className="shrink-0 text-[14px] leading-5" aria-hidden="true">🤰</span> : <CircleAlert size={14} strokeWidth={2.6} className="shrink-0" aria-hidden="true" />}
                {enceinte ? 'Pendant la grossesse' : 'Précaution'}
              </>
            }
          >
            <p className="pb-1 pl-[26px] pr-1 text-note leading-snug text-brume">{attention}</p>
          </Repli>
        </div>
      )}

      {prep && (
        <div className="mt-4">
          <Segments passage
            value={onglet}
            onChange={setOnglet}
            options={[
              { key: 'ingredients', label: 'Ingrédients' },
              { key: 'preparation', label: 'Préparation' },
            ]}
          />
        </div>
      )}

      {onglet === 'preparation' && prep ? (
        <Etapes
          recette={recette}
          prep={prep}
          astuces={astuces}
          aide={aide}
          faites={faites}
          basculer={basculerEtape}
        />
      ) : (
      <>
      {pourBebe ? (
        // pour bébé : combien de portions, et les repères de Santé publique France en deux lignes
        <div className="mt-4 rounded-groupe bg-carte p-3.5 shadow-carte">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DDF1EC] text-[#1F7566]">
              <Baby size={18} strokeWidth={2.4} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sous font-bold">
                <span key={preparations} className="anim-pop inline-block">{preparations}</span> portion{preparations > 1 ? 's' : ''}
              </p>
              {/* Santé publique France (« Pas à pas ») : 24 h au plus au réfrigérateur, 2 mois au plus au congélateur */}
              <p className="text-note text-brume">Au frais 24h maximum, ou 2 mois au congélateur.</p>
            </div>
            <span className="flex h-[44px] shrink-0 items-center rounded-full bg-remplissage p-0.5" role="group" aria-label="Portions pour bébé">
              <button type="button" onClick={() => (select(), setPreparations((n) => Math.max(1, n - 1)))} disabled={preparations <= 1} aria-label="Moins de portions" className="presse flex h-10 w-9 items-center justify-center rounded-full text-teinte-fonce disabled:opacity-30">
                <Minus size={15} strokeWidth={3} />
              </button>
              <button type="button" onClick={() => (select(), setPreparations((n) => Math.min(30, n + 1)))} disabled={preparations >= 30} aria-label="Plus de portions" className="presse flex h-10 w-9 items-center justify-center rounded-full bg-carte text-teinte-fonce shadow-[0_1px_2px_rgba(29,26,43,0.08)] disabled:opacity-30">
                <Plus size={15} strokeWidth={3} />
              </button>
            </span>
          </div>
          {/* les conseils, repliés (la revue du 1er déc. : « le bloc bleu prend beaucoup de place ») */}
          <button type="button" onClick={() => (tap(), setConseils((c) => !c))} aria-expanded={conseils} className="presse mt-3 flex min-h-11 w-full items-center gap-2 rounded-[14px] bg-[#EFF8F5] px-3 text-left text-note font-semibold text-encre">
            <span className="min-w-0 flex-1">Conseils pour bébé</span>
            <ChevronDown size={16} strokeWidth={2.6} className={`shrink-0 text-brume transition-transform duration-200 ${conseils ? 'rotate-180' : ''}`} />
          </button>
          <Volet ouvert={conseils} guider="contenu">
            <p className="pt-1.5 px-1 text-note text-encre">
              Cuisson à l’eau ou à la vapeur, sans sel (pas avant 3 ans) ni sucre, et pas de miel avant 1 an. Viande, poisson et œuf bien cuits à cœur, jamais de lait ni de fromage au lait cru.{recette.ingredients.some((i) => i.nom === 'Huile de colza') && ' L’huile s’ajoute crue, hors du feu : 1 cuillère à café par jour (2 après 1 an), en variant colza, noix et olive.'} Range-la dans une boîte en verre fermée. Le rythme de bébé se voit avec ton médecin ou la PMI.
              <span className="mt-1 block text-mini text-brume">D’après les repères de Santé publique France (Manger Bouger).</span>
            </p>
          </Volet>
        </div>
      ) : (
      /* pour qui : la famille (tout le monde compte), qu'on peut retirer ou remettre, et des invités */
      <div className="mt-4 rounded-groupe bg-carte p-3.5 shadow-carte">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-doux text-encre">
            <Users size={18} strokeWidth={2.4} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sous font-bold">
              {absents.length || invites ? 'Pour ' : 'Pour la famille · '}
              <span key={personnes} className="anim-pop inline-block">{personnes}</span> personne{personnes > 1 ? 's' : ''}
            </p>
            <p className="text-note text-brume">{plats ? `${plats} plat${plats > 1 ? 's' : ''} de ${recette.parts} parts` : enfants ? 'Les enfants ont de plus petites parts' : 'Touche une personne pour la retirer'}</p>
          </div>
        </div>
        {/* de la place au-dessus et au-dessous : le cercle autour de l’avatar n’est plus coupé par la bande qui défile */}
        <Rangee ecart={8} className="-mx-3.5 mt-2 px-3.5 py-1.5" role="group" aria-label="Qui mange">
          {convives.map(({ m }) => {
            const la = !absents.includes(m.id)
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={la}
                onClick={() => {
                  if (la && presents.length + invites <= 1) return choc()
                  select()
                  setAbsents((x) => (la ? [...x, m.id] : x.filter((y) => y !== m.id)))
                }}
                className={`presse flex w-[62px] shrink-0 flex-col items-center gap-1 transition-opacity duration-200 ${la ? '' : 'opacity-45'}`}
              >
                <span className="relative">
                  <Avatar m={m} size={44} ring={la} />
                  <span className={`absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full ring-2 ring-white ${la ? 'bg-teinte text-white' : 'bg-pale text-white'}`}>
                    {la ? <Check size={11} strokeWidth={3.4} /> : <Minus size={11} strokeWidth={3.4} />}
                  </span>
                </span>
                <span className={`w-full truncate text-center text-mini font-semibold ${la ? 'text-encre' : 'text-brume line-through'}`}>{m.id === state.me.id ? 'Moi' : m.display_name}</span>
              </button>
            )
          })}
        </Rangee>
        {/* des invités en plus : sur leur propre ligne, plus au bout de la bande qui défile (le + y sortait de la carte
            dès quatre personnes, et rien ne disait qu'il fallait faire glisser) */}
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-trait pt-3">
          <div className="min-w-0">
            <p className="text-sous font-semibold">Invités en plus</p>
            <p className="text-note text-brume">{invites ? `${invites} à table en plus de la famille` : 'Des amis à table ?'}</p>
          </div>
          <span className="flex h-[44px] shrink-0 items-center gap-1 rounded-full bg-remplissage p-0.5" role="group" aria-label="Invités">
            <button type="button" onClick={() => (select(), setInvites((n) => Math.max(0, n - 1)))} disabled={!invites} aria-label="Un invité de moins" className="presse flex h-10 w-9 items-center justify-center rounded-full text-teinte-fonce disabled:opacity-30">
              <Minus size={15} strokeWidth={3} />
            </button>
            {/* la place de deux chiffres (« 11 ») : le nombre ne touche plus le bouton (Elisa, 1er déc.) */}
            <span key={invites} className="anim-pop min-w-[26px] text-center text-sous font-extrabold tabular-nums">{invites}</span>
            <button type="button" onClick={() => (select(), setInvites((n) => Math.min(30, n + 1)))} aria-label="Un invité de plus" className="presse flex h-10 w-9 items-center justify-center rounded-full bg-carte text-teinte-fonce shadow-[0_1px_2px_rgba(29,26,43,0.08)]">
              <UserPlus size={15} strokeWidth={2.6} />
            </button>
          </span>
        </div>
      </div>
      )}

      <div className="mb-2 mt-5 flex items-center justify-between px-1">
        <p className="text-sous font-bold">Ingrédients à acheter</p>
        {/* « tout violet », non (Elisa, 1er déc.) : un simple lien, le violet reste aux coches */}
        <button type="button" onClick={toutBasculer} className="presse -mr-1 flex min-h-9 items-center gap-1.5 px-1 text-note font-bold text-teinte-fonce">
          <span key={String(toutCoche)} className="anim-pop flex">{toutCoche ? <X size={14} strokeWidth={3} /> : <CheckCheck size={15} strokeWidth={2.8} />}</span>
          {toutCoche ? 'Tout désélectionner' : 'Tout sélectionner'}
        </button>
      </div>
      <div className="groupe overflow-hidden shadow-carte">
        {/* ce qu'il faut pour la recette, à gauche ; ce qu'on achète (les formats du magasin), à droite */}
        <div className="flex items-center justify-between border-b border-trait px-4 pb-2 pt-2.5 text-mini font-semibold text-brume">
          <span>Ingrédient</span>
          <span>À acheter</span>
        </div>
        {achats.map((l, i) => ligne(l, i === achats.length - 1, i))}
      </div>
      {placard.length > 0 && (
        <>
          <p className="mb-1 mt-5 px-1 text-sous font-bold">Les essentiels du placard</p>
          <p className="mb-2 px-1 text-note text-brume">Touche ce qui manque pour l’ajouter aussi.</p>
          <div className="groupe overflow-hidden shadow-carte">{placard.map((l, i) => ligne(l, i === placard.length - 1, achats.length + i))}</div>
        </>
      )}
      {/* ce que « le petit + » ajoute (moutarde de la quiche, nuoc-mâm de la bolognaise…) : en option, d'un toucher */}
      {extras.length > 0 && (
        <div className="anim-entre mt-4 rounded-groupe bg-[#FFF5E2]">
          <Repli
            bouton="min-h-[48px] px-3.5 py-3 text-mini font-bold uppercase tracking-[0.04em] text-[#8A5200]"
            chevron={15}
            titre={
              <>
                <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#E9A23B] text-white" aria-hidden="true">
                  <Plus size={12} strokeWidth={3.6} />
                </span>
                Pour le petit + Nidoo
              </>
            }
          >
            <div className="px-3.5 pb-3.5">
              <p className="text-note leading-snug text-encre">{extras.length > 1 ? 'Pas obligatoires, mais elles changent tout : elles sont expliquées dans la préparation.' : 'Pas obligatoire, mais ça change tout : c’est expliqué dans la préparation.'}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {extras.map((x) => (
                  <AjoutAstuce key={x} nom={x} aide={aide} />
                ))}
              </div>
            </div>
          </Repli>
        </div>
      )}
      <p className="mt-3 px-1 text-mini text-brume">Quantités arrondies aux formats du magasin (paquets, pots, barquettes) ; touche une quantité pour la changer.</p>
      </>
      )}
    </Sheet>
    {cuisine && prep && (
      <ModeCuisine
        recette={recette}
        prep={prep}
        astuces={astuces}
        aide={aide}
        lignes={lignes}
        personnes={personnes}
        faites={faites}
        cocher={(is) => setFaites((f) => [...new Set([...f, ...is])])}
        basculer={basculerEtape}
        onClose={() => setCuisine(false)}
      />
    )}
    {prep && <MinuteurQuiSonne recette={recette} prep={prep} />}
    {planifier && <PlanifierSheet recette={recette} onClose={() => setPlanifier(false)} />}
    {modifier && ligneAjoutee && <ImporterRecetteSheet depart={ligneAjoutee} onClose={() => setModifier(false)} onGardee={() => setModifier(false)} />}
    </>
  )
}

/** L'onglet de « À table ! » qu'on regardait (gardé le temps de la session). */
const vuePage: { page: 'recettes' | 'semaine'; pourNous: boolean } = { page: 'recettes', pourNous: true }

const dansTexte = (n: number | null) => (n === null ? '' : n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`)

/** Toutes les recettes : de saison, rapides, par occasion (Noël, Nouvel An, Épiphanie…), sauvegardées, du monde,
 *  par genre, ou en cherchant (la revue des recettes, 30 nov. : « De saison · Rapide · Occasions », et les recettes
 *  sauvegardées). */
type Onglet = Categorie | 'saison' | 'rapide' | 'occasion' | 'sauvegardees' | 'ajoutees' | 'monde' | `col:${CleCollection}`
/** Où l'on en était (Elisa, 21 novembre : « quand on regarde une recette et qu'on la quitte, ça retourne à saison ») :
 *  l'onglet, l'occasion, la région et la recherche sont gardés le temps de la session. */
const vue: { cat: Onglet; occasion: Occasion | null; region: string; q: string; regimes: Regime[]; objectifs: Objectif[]; age: string | null; difficultes: Difficulte[]; temps: Temps | null; budget: Budget | null } = { cat: 'saison', occasion: null, region: 'maghreb', q: '', regimes: [], objectifs: [], age: null, difficultes: [], temps: null, budget: null }

/** Les filtres, rangés (la revue du 1er déc. : « l'accumulation des filtres ») : l'âge de bébé, le régime, les
 *  préférences nutritionnelles. Rien ne s'applique avant « Afficher les recettes ». */
type Filtres = { regimes: Regime[]; objectifs: Objectif[]; age: string | null; difficultes: Difficulte[]; temps: Temps | null; budget: Budget | null }
const SANS_FILTRE: Filtres = { regimes: [], objectifs: [], age: null, difficultes: [], temps: null, budget: null }
/** Le temps, la difficulté et le budget d'une part (Elisa, 14 déc. : « le niveau de difficulté à filtrer, le temps de
 *  préparation, le prix moyen par personne »). Le budget compte jusqu'à son plafond : « Moins de 4 € » garde aussi les
 *  petits budgets. */
const pratique = (f: Filtres) => (r: Recette) => {
  if (f.difficultes.length && !f.difficultes.includes(difficulteDe(r) ?? ('?' as Difficulte))) return false
  if (f.temps && (minutesDe(r) ?? Infinity) > f.temps) return false
  if (f.budget) {
    const x = reperesSurs(r)
    if (!x) return false
    if (f.budget === 'plaisir' ? x.prix < 4 : x.prix >= BUDGETS.find((b) => b.key === f.budget)!.max) return false
  }
  return true
}
export const nombreDeFiltres = (f: Filtres) => f.regimes.length + f.objectifs.length + (f.age ? 1 : 0) + f.difficultes.length + (f.temps ? 1 : 0) + (f.budget ? 1 : 0)
const REGIME_ALIMENTAIRE: Regime[] = ['vegetarien', 'vegan', 'pescetarien', 'sansporc', 'sansgluten', 'sanslactose']
const PREFERENCES: (Regime | Objectif)[] = ['leger', 'proteines', 'fibres', 'equilibre', 'antiinflammatoire', 'sanssucre', 'reequilibrage', 'lowcarb', 'keto']
const etiquette = (k: Regime | Objectif) => REGIMES.find((x) => x.key === k) ?? OBJECTIFS.find((x) => x.key === k)!
const estObjectif = (k: Regime | Objectif): k is Objectif => OBJECTIFS.some((x) => x.key === k)
function FiltresSheet({ depart, compter, onClose, onAppliquer }: { depart: Filtres; compter: (f: Filtres) => number; onClose: () => void; onAppliquer: (f: Filtres) => void }) {
  const [f, setF] = useState<Filtres>(depart)
  const n = compter(f)
  const choisi = (k: Regime | Objectif) => (estObjectif(k) ? f.objectifs.includes(k) : f.regimes.includes(k))
  const basculer = (k: Regime | Objectif) => {
    select()
    setF((x) =>
      estObjectif(k)
        ? { ...x, objectifs: x.objectifs.includes(k) ? x.objectifs.filter((y) => y !== k) : [...x.objectifs, k] }
        : { ...x, regimes: x.regimes.includes(k) ? x.regimes.filter((y) => y !== k) : [...x.regimes, k] },
    )
  }
  // un âge de bébé : pas d'objectif de poids ni de régime « adulte » (léger, low carb, cétogène, rééquilibrage)
  const choisirAge = (a: string) => {
    select()
    setF((x) => {
      const age = x.age === a ? null : a
      return age ? { ...x, regimes: x.regimes.filter((y) => !PAS_POUR_BEBE.includes(y)), objectifs: x.objectifs.filter((y) => !PAS_POUR_BEBE.includes(y)), age } : { ...x, age }
    })
  }
  const pastille = (on: boolean) =>
    `presse choix-pop flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-note font-semibold transition-[background-color,box-shadow,color,opacity] duration-200 ${on ? 'bg-carte text-teinte-fonce shadow-[inset_0_0_0_1.5px_#6840CC]' : 'bg-carte text-encre shadow-[inset_0_0_0_1px_rgba(60,56,82,0.12)]'}`
  // un âge de bébé choisi : les pastilles « adulte » restent à leur place, éteintes (Elisa, 2 déc. : « ça saute » —
  // elles disparaissaient, la feuille rapetissait d'un coup)
  const groupe = (titre: string, cles: (Regime | Objectif)[]) => (
    <section className="mt-5">
      <h3 className="mb-2 px-1 text-sous font-bold">{titre}</h3>
      <div className="flex flex-wrap gap-2">
        {cles.map((k) => {
          const x = etiquette(k)
          const eteinte = !!f.age && PAS_POUR_BEBE.includes(k)
          return (
            <button
              key={k}
              type="button"
              aria-pressed={choisi(k)}
              aria-disabled={eteinte || undefined}
              onClick={() => (eteinte ? choc() : basculer(k))}
              className={`${pastille(choisi(k))} ${eteinte ? 'opacity-35' : ''}`}
            >
              <span aria-hidden="true">{x.emoji}</span>
              {x.label}
            </button>
          )
        })}
      </div>
    </section>
  )
  const vide = !nombreDeFiltres(f)
  return (
    <Sheet
      title="Filtres"
      onClose={onClose}
      action={
        <button type="button" disabled={vide} onClick={() => (tap(), setF(SANS_FILTRE))} className="presse min-h-11 px-1 text-sous font-semibold text-teinte-fonce disabled:text-pale">
          Réinitialiser
        </button>
      }
      footer={
        <Btn onClick={() => (success(), onAppliquer(f))} disabled={!n}>
          {n ? <span>Afficher les <span key={n} className="anim-pop inline-block">{n}</span> recette{n > 1 ? 's' : ''}</span> : 'Aucune recette avec ces filtres'}
        </Btn>
      }
    >
      {/* le moment du repas (2 déc. : « filtre brunch ») ; un peu d'air sous l'en-tête (Elisa, 2 déc. : « laisser un petit
          espace en haut » — « Repas » collait au titre) */}
      {/* d'abord le pratique : le temps, la difficulté, le budget d'une part (Elisa, 14 déc.) */}
      <section className="-mt-2">
        <h3 className="mb-2 px-1 text-sous font-bold">Temps</h3>
        <div className="flex flex-wrap gap-2">
          {TEMPS.map((t) => (
            <button key={t.key} type="button" aria-pressed={f.temps === t.key} onClick={() => (select(), setF((x) => ({ ...x, temps: x.temps === t.key ? null : t.key })))} className={pastille(f.temps === t.key)}>
              <Clock size={14} strokeWidth={2.6} aria-hidden="true" />{t.label}
            </button>
          ))}
        </div>
      </section>
      <section className="mt-5">
        <h3 className="mb-2 px-1 text-sous font-bold">Difficulté</h3>
        <div className="flex flex-wrap gap-2">
          {DIFFICULTES.map((d) => {
            const on = f.difficultes.includes(d.key)
            return (
              <button key={d.key} type="button" aria-pressed={on} onClick={() => (select(), setF((x) => ({ ...x, difficultes: on ? x.difficultes.filter((y) => y !== d.key) : [...x.difficultes, d.key] })))} className={pastille(on)}>
                <Niveau d={d.key} />{d.label}
              </button>
            )
          })}
        </div>
      </section>
      <section className="mt-5">
        <h3 className="mb-2 px-1 text-sous font-bold">Budget par personne</h3>
        <div className="flex flex-wrap gap-2">
          {BUDGETS.map((b) => (
            <button key={b.key} type="button" aria-pressed={f.budget === b.key} onClick={() => (select(), setF((x) => ({ ...x, budget: x.budget === b.key ? null : b.key })))} className={pastille(f.budget === b.key)}>
              <span aria-hidden="true">{b.key === 'petit' ? '🪙' : b.key === 'moyen' ? (devise() === 'EUR' ? '💶' : '💵') : '✨'}</span>{b.label}
            </button>
          ))}
        </div>
      </section>
      <div className="mt-5">{groupe('Repas', ['brunch'])}</div>
      <section className="mt-5">
        <h3 className="mb-2 px-1 text-sous font-bold">Pour bébé</h3>
        <div className="flex flex-wrap gap-2">
          {AGES_BEBE.map((a) => (
            <button key={a.key} type="button" aria-pressed={f.age === a.key} onClick={() => choisirAge(a.key)} className={pastille(f.age === a.key)}>
              {a.label}
            </button>
          ))}
        </div>
      </section>
      {groupe('Future maman', ['grossesse'])}
      <p className="mt-2 px-1 text-mini leading-snug text-brume">Ni lait cru, ni charcuterie crue, ni poisson cru ou fumé, ni œufs peu cuits, ni alcool : quand une recette demande une précaution, elle est écrite dans sa fiche.</p>
      {groupe('Régime alimentaire', REGIME_ALIMENTAIRE)}
      {groupe('Préférences nutritionnelles', PREFERENCES)}
      <p className="mt-5 px-1 text-mini text-brume">Des repères indicatifs, tirés des ingrédients et des recommandations du PNNS ; pour un régime médical, demande l’avis d’un professionnel.</p>
    </Sheet>
  )
}

/** Dans une rangée de pastilles qui défile, celle qu'on a choisie reste sous les yeux (Elisa, 2 déc. : « en premier
 *  ceux qu'on a sélectionnés ») : en rouvrant les recettes sur « Plats de fête », la rangée s'ouvrait sur « De saison »
 *  et rien n'y paraissait choisi. La rangée s'ouvre donc sur la pastille choisie ; et quand on en touche une à moitié
 *  cachée au bord, elle vient se placer en entier (la suivante se devine). Seule la rangée défile, jamais la page. */
function useChoisiVisible(cle: unknown) {
  const rangee = useRef<HTMLDivElement>(null)
  const connue = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const r = rangee.current
    const p = r?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!r || !p) {
      connue.current = r
      return
    }
    const a = r.getBoundingClientRect()
    const b = p.getBoundingClientRect()
    // la rangée vient d'apparaître : elle s'ouvre sur la pastille choisie, sans mouvement
    const arrive = connue.current !== r
    connue.current = r
    const BORD = 48
    if (b.left >= a.left + (arrive ? 0 : BORD) - 0.5 && b.right <= a.right - (arrive ? 0 : BORD) + 0.5) return
    // (quand elle touche déjà un bout de la rangée, le navigateur s'arrête de lui-même)
    const vers = arrive ? r.scrollLeft + b.left - a.left - (a.width - b.width) / 2 : r.scrollLeft + (b.left < a.left + BORD ? b.left - a.left - BORD : b.right - a.right + BORD)
    r.scrollTo({ left: Math.max(0, vers), behavior: arrive || calme() ? 'auto' : 'smooth' })
  }, [cle])
  return rangee
}

/** Les couleurs de la fête qui approche, sur sa ligne en haut des recettes (Elisa, 14 déc. : « un autre fond, une
 *  autre DA ») : un fond, l'encre, le rond de l'emoji, la pastille du compte à rebours. */
type ThemeFete = { fond: string; ombre?: string; encre: string; discret: string; rond: string; pastille: string; surPastille: string }
const THEME_FETE: ThemeFete = { fond: 'linear-gradient(120deg,#FFF1E6,#FFE4D2)', encre: '#3A2418', discret: '#A8552B', rond: 'rgba(255,255,255,.75)', pastille: '#FFFFFF', surPastille: '#A8552B' }
const THEMES_FETE: Partial<Record<Occasion, ThemeFete>> = {
  // un sapin sous la neige, le compte à rebours en doré
  noel: { fond: 'radial-gradient(circle at 9% 22%, rgba(255,255,255,.55) 0 1.6px, transparent 2.2px), radial-gradient(circle at 27% 78%, rgba(255,255,255,.35) 0 1.2px, transparent 1.8px), radial-gradient(circle at 44% 16%, rgba(255,255,255,.4) 0 1.3px, transparent 1.9px), radial-gradient(circle at 58% 84%, rgba(255,255,255,.3) 0 1.5px, transparent 2.1px), radial-gradient(circle at 71% 28%, rgba(255,255,255,.45) 0 1.2px, transparent 1.8px), radial-gradient(circle at 86% 70%, rgba(255,255,255,.35) 0 1.6px, transparent 2.2px), radial-gradient(circle at 95% 18%, rgba(255,255,255,.4) 0 1.1px, transparent 1.7px), linear-gradient(120deg,#0E5A3E,#1C8259)', ombre: '0 8px 18px -12px rgba(14,90,62,.75)', encre: '#FFF8EA', discret: 'rgba(255,248,234,.78)', rond: 'rgba(255,255,255,.16)', pastille: '#F6D27E', surPastille: '#0E4A34' },
  // la nuit du réveillon, des paillettes d'or
  nouvelan: { fond: 'radial-gradient(circle at 12% 24%, rgba(255,214,120,.7) 0 1.5px, transparent 2.1px), radial-gradient(circle at 33% 80%, rgba(255,214,120,.45) 0 1.2px, transparent 1.8px), radial-gradient(circle at 52% 18%, rgba(255,255,255,.5) 0 1.2px, transparent 1.8px), radial-gradient(circle at 69% 76%, rgba(255,214,120,.55) 0 1.5px, transparent 2.1px), radial-gradient(circle at 88% 26%, rgba(255,255,255,.45) 0 1.2px, transparent 1.8px), linear-gradient(120deg,#1D1A4A,#43318F)', ombre: '0 8px 18px -12px rgba(29,26,74,.75)', encre: '#FFF8EA', discret: 'rgba(255,248,234,.78)', rond: 'rgba(255,255,255,.14)', pastille: '#F6D27E', surPastille: '#2A2163' },
  epiphanie: { fond: 'linear-gradient(120deg,#FFF0C9,#FFDD9A)', encre: '#4A2F06', discret: '#8A5A08', rond: 'rgba(255,255,255,.7)', pastille: '#FFFFFF', surPastille: '#8A5A08' },
  chandeleur: { fond: 'linear-gradient(120deg,#FFF4DA,#FFE3AE)', encre: '#4A2F06', discret: '#96621A', rond: 'rgba(255,255,255,.7)', pastille: '#FFFFFF', surPastille: '#96621A' },
  saintvalentin: { fond: 'linear-gradient(120deg,#FFE4EB,#FFC9D8)', encre: '#6E1233', discret: '#B02A58', rond: 'rgba(255,255,255,.7)', pastille: '#FFFFFF', surPastille: '#B02A58' },
  mardigras: { fond: 'linear-gradient(120deg,#EFE4FF,#FFE1F0)', encre: '#3C1F6E', discret: '#7A4FC0', rond: 'rgba(255,255,255,.7)', pastille: '#FFFFFF', surPastille: '#6A3FB5' },
  paques: { fond: 'linear-gradient(120deg,#E6F6DF,#FFF5C9)', encre: '#24471B', discret: '#4F7A2C', rond: 'rgba(255,255,255,.7)', pastille: '#FFFFFF', surPastille: '#3F6A22' },
  parents: { fond: 'linear-gradient(120deg,#FDE6F0,#EDE4FF)', encre: '#5A1E46', discret: '#A34582', rond: 'rgba(255,255,255,.7)', pastille: '#FFFFFF', surPastille: '#A34582' },
  // une nuit aubergine, la citrouille en orange
  halloween: { fond: 'linear-gradient(120deg,#2A1A3E,#55286B)', ombre: '0 8px 18px -12px rgba(42,26,62,.75)', encre: '#FFF3E4', discret: 'rgba(255,243,228,.78)', rond: 'rgba(255,255,255,.14)', pastille: '#FFB15C', surPastille: '#3A1E4E' },
}

/** « À table ! » (Elisa, 6 déc., la revue de l'espace recettes : une vraie page avec son retour, plus une fenêtre ;
 *  la recherche, les sauvegardées et les filtres sur une ligne ; quatre pastilles ; la fête qui approche ; « À cuisiner
 *  en ce moment » ; les collections familiales en rangées). `retour` : où ramène la flèche (« Organiser », « Maison »). */
/** « À table ! » : les recettes, et « Ma semaine », les menus de la semaine (Elisa, 14 déc. : « un onglet pour
 *  planifier les plats de la semaine »). En mode `choix` (choisir un plat pour un repas de la semaine), seulement les
 *  recettes : toucher une carte la choisit. */
export function RecettesPage({ onClose, onChoisir, occasion: occasionDepart, retour = 'Organiser', choix = false, titre = 'À table !', semaine = false, onCourses, recherche: rechercheDepart, onglet: ongletDepart }: { /** ouverte sur une recherche (« carotte »), sans toucher à celle de la session */ recherche?: string; /** ouverte sur un onglet (les desserts, quand le repas a déjà son plat) */ onglet?: 'entree' | 'dessert'; onClose: () => void; /** `pour` : choisie dans « Ma semaine », le nombre de personnes de ce repas */ onChoisir: (r: Recette, pour?: number) => void; occasion?: Occasion; retour?: string; choix?: boolean; titre?: string; semaine?: boolean; onCourses?: (articles: { nom: string; qte: string }[]) => void }) {
  const [page, setPage] = useState<'recettes' | 'semaine'>(choix || occasionDepart || rechercheDepart ? 'recettes' : semaine ? 'semaine' : vuePage.page)
  useEffect(() => {
    if (!choix) vuePage.page = page
  }, [page, choix])
  const [q, setQ] = useState(rechercheDepart ?? (occasionDepart ? '' : vue.q))
  const [cat, setCat] = useState<Onglet>(occasionDepart ? 'occasion' : ongletDepart ?? vue.cat)
  const occasions = useMemo(() => occasionsAVenir(), [])
  const [occasion, setOccasion] = useState<Occasion>(occasionDepart ?? vue.occasion ?? occasions[0].key)
  const [region, setRegion] = useState(vue.region)
  // les régimes et l'objectif nutritionnel (Elisa, 1ᵉʳ déc.) : des pastilles qui se cumulent, sur n'importe quel onglet
  const [regimes, setRegimes] = useState<Regime[]>(occasionDepart ? [] : vue.regimes)
  const [objectifs, setObjectifs] = useState<Objectif[]>(occasionDepart ? [] : vue.objectifs)
  const [age, setAge] = useState<string | null>(occasionDepart ? null : vue.age)
  const [difficultes, setDifficultes] = useState<Difficulte[]>(occasionDepart ? [] : vue.difficultes)
  const [temps, setTemps] = useState<Temps | null>(occasionDepart ? null : vue.temps)
  const [budget, setBudget] = useState<Budget | null>(occasionDepart ? null : vue.budget)
  const [filtresOuverts, setFiltresOuverts] = useState(false)
  const filtres: Filtres = { regimes, objectifs, age, difficultes, temps, budget }
  const nFiltres = nombreDeFiltres(filtres)
  const filtre = nFiltres > 0
  // les préférences cuisine de la maison (Elisa, 14 déc.) : tant que « Adaptées à la maison » est allumé, on ne voit
  // que les recettes sans les allergènes, les aliments évités, et qui vont avec les régimes et les appareils
  const foyer = useHome()
  const maisonPrefs = useCuisine(foyer.api, foyer.state.family.id).prefs
  const maisonPossible = (maisonPrefs.fait || maisonPrefs.allergies.length > 0) && aDesContraintes(maisonPrefs)
  // pour un repas de la semaine, on part toujours de ce qui va à la maison (ses allergies d'abord)
  const [pourNous, setPourNous] = useState(choix || vuePage.pourNous)
  // allumé, il trie toutes les listes, même sans autre filtre (17 déc. : il ne servait que si un filtre était choisi, et
  // un burger aux œufs restait proposé à une maison allergique aux œufs)
  const pourLaMaison = maisonPossible && pourNous
  const maison = (r: Recette) => !pourLaMaison || vaALaMaison(r, maisonPrefs)
  const okAvec = (f: Filtres) => (r: Recette) => convient(r, f.regimes, f.objectifs) && pourAge(r, f.age) && pratique(f)(r) && maison(r)
  const ok = okAvec(filtres)
  const appliquer = (f: Filtres) => {
    setRegimes(f.regimes)
    setObjectifs(f.objectifs)
    setAge(f.age)
    setDifficultes(f.difficultes)
    setTemps(f.temps)
    setBudget(f.budget)
  }
  const { state, api } = useHome()
  const sauvees = useSauvegardees(state.family.id)
  // les recettes de la famille (Elisa, 9 déc. : « dans un filtre à part, mais visibles directement »)
  const ajoutees = useRecettesAjoutees(api, state.family.id)
  const [ajout, setAjout] = useState(false)
  const lesSauvees = sauvees.ids.map((id) => trouverRecette(id)).filter((r): r is Recette => !!r)
  useEffect(() => {
    if (rechercheDepart) return
    Object.assign(vue, { cat, occasion, region, q, regimes, objectifs, age, difficultes, temps, budget })
  }, [cat, occasion, region, q, regimes, objectifs, age, difficultes, temps, budget])
  // La liste reste ouverte (cachée) sous la recette qu'on regarde : en revenant, elle est exactement là où on l'avait
  // laissée, sans rien recharger ni remettre en place (Elisa, 21 novembre : « on retourne en arrière, la liste saute »).
  const haut = useRef<HTMLDivElement>(null)
  const recherche = useRef<HTMLInputElement>(null)
  // les rangées qui défilent s'ouvrent sur ce qu'on a choisi (le genre, l'occasion, la région)
  const rangGenres = useChoisiVisible(`${cat}|${!q.trim()}`)
  const rangOccasions = useChoisiVisible(`${cat}|${occasion}|${!q.trim()}`)
  const rangRegions = useChoisiVisible(`${cat}|${region}|${!q.trim()}`)
  const changerOnglet = (o: Onglet) => {
    select()
    setCat(o)
    const box = haut.current?.closest<HTMLElement>('.overflow-y-auto')
    if (box) box.scrollTop = 0
  }
  const proche = occasions.find((o) => o.dans !== null && o.dans <= 45)
  const choisie = occasions.find((o) => o.key === occasion)!
  const menu = useMemo(() => recettesDe(occasion), [occasion])
  const monde = useMemo(() => recettesDuMonde(region), [region])
  // avec un filtre, « De saison » montre toutes les recettes qui conviennent (celles de saison d'abord)
  const toutes = useMemo(() => {
    const m = new Date().getMonth() + 1
    const rang = (r: Recette) => (r.mois.length < 12 && r.mois.includes(m) ? 0 : r.mois.includes(m) ? 1 : 2)
    return LES_RECETTES.filter((r) => r.cat !== 'liste').sort((a, b) => rang(a) - rang(b))
  }, [])
  const collection = cat.startsWith('col:') ? (cat.slice(4) as CleCollection) : null
  // la recherche trouve aussi les nôtres, en premier
  const kq = cle(q)
  const notresTrouvees = kq ? ajoutees.recettes.filter((r) => cle(r.nom).includes(kq) || r.ingredients.some((i) => !i.placard && cle(i.nom).startsWith(kq))) : []
  const brute = q.trim()
    ? [...notresTrouvees, ...chercherRecettes(q).filter((r) => r.cat !== 'liste')]
    : collection
      ? recettesDeCollection(collection)
      : cat === 'saison'
      ? filtre ? toutes : recettesDuMoment(new Date(), 6, maison)
      : cat === 'rapide'
        ? recettesRapides()
        : cat === 'sauvegardees'
          ? lesSauvees
          : cat === 'ajoutees'
            ? ajoutees.recettes
          : cat === 'occasion'
            ? menu
            : cat === 'monde'
              ? monde.flatMap((g) => g.recettes)
              : LES_RECETTES.filter((r) => r.cat === cat)
  // l'âge de bébé : les recettes de son âge d'abord (« 9–11 mois » : celles dès 9 mois, puis 8, 6, 4)
  // celles qu'on a ajoutées ou sauvegardées ne disparaissent jamais toutes seules : leur allergène s'écrit sur la carte
  const aNous = !q.trim() && (cat === 'sauvegardees' || cat === 'ajoutees')
  const liste = filtre ? brute.filter(ok).sort((a, b) => (age ? (b.age ?? 0) - (a.age ?? 0) : 0)) : aNous ? brute : brute.filter(maison)
  const ecartees = q.trim() && pourLaMaison ? brute.filter((r) => !maison(r)).length : 0
  // quatre pastilles (la revue du 6 déc. : « trop de boutons sur deux lignes ») : les sauvegardées et les filtres
  // passent sur la ligne de la recherche, les genres (desserts, entrées…) deviennent des collections
  const onglets: { key: Onglet; label: string }[] = [
    { key: 'saison', label: 'De saison' },
    { key: 'ajoutees', label: 'Ajoutées par nous' },
    { key: 'rapide', label: 'Rapides' },
    { key: 'occasion', label: 'Occasions' },
    { key: 'monde', label: 'Du monde' },
  ]
  const voirOccasion = (o: Occasion) => {
    select()
    setOccasion(o)
    setCat('occasion')
  }

  // chaque recette en carte (Elisa, 30 nov. : la maquette « Recettes en famille ») : son image, toutes aux mêmes
  // proportions (la revue du 6 déc.), son nom, le temps et pour combien ; le marque-page dans le coin de l'image, pour
  // la sauvegarder sans l'ouvrir
  const personnes = Math.max(1, state.members.length)
  const carte = (r: Recette, cls = '') => {
    const sauvee = sauvees.ids.includes(r.id)
    const pays = cat !== 'monde' && r.pays[0] && r.pays[0] !== 'france' ? PAYS[r.pays[0]] : null
    const pour = r.cat === 'bebe' ? `${r.parts ?? 4} portions` : r.parts ? `${r.parts} parts` : `${personnes} pers.`
    const prep = preparationDe(r.id)
    // le prix d'une part plutôt que « 4 pers. » (Elisa, 14 déc.) ; pour bébé, ses portions
    const rep = r.cat === 'bebe' ? null : reperesSurs(r)
    const allergie = maisonPrefs.allergies.length && r.cat !== 'liste' ? avertissement({ ...conflitsDe(r, maisonPrefs), regimes: [], eviter: [], appareils: [] }) : null
    return (
      <div key={r.id} className={`relative min-w-0 ${cls}`}>
        <button type="button" onClick={() => (select(), onChoisir(r))} className="presse flex h-full w-full flex-col overflow-hidden rounded-[18px] bg-carte text-left shadow-carte">
          <span className="relative flex aspect-4/3 w-full items-center justify-center" style={{ background: FONDS[r.cat] }}>
            {photoDe(r) ? (
              <img src={photoDe(r)!} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            ) : platDe(r) ? (
              <img src={platDe(r)!} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-x-[9%] inset-y-[7%] h-[86%] w-[82%] object-contain" />
            ) : (
              <span className="text-[50px] leading-none drop-shadow-[0_6px_8px_rgba(29,26,43,0.16)]" aria-hidden="true">{r.emoji}</span>
            )}
            {pays && <span className="absolute bottom-2 left-2 rounded-full bg-white/85 px-1.5 py-0.5 text-[13px] leading-none" title={pays.label} aria-hidden="true">{pays.drapeau}</span>}
            {r.cat === 'bebe' && r.age && <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-mini font-bold text-[#1F7566]">{desAge(r.age)}</span>}
          </span>
          <span className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
            {/* le nom en entier (« Pizza maison jambon-champignons »), jamais coupé : les cartes d'une rangée prennent
                la hauteur de la plus haute */}
            <span className="wrap-break-word text-sous font-bold leading-snug [hyphens:auto]" lang={langue()}>{r.nom}</span>
            {allergie && <span className="mt-0.5 text-mini font-bold leading-snug text-[#C0392B]">{allergie.texte}</span>}
            <span className="mt-auto flex min-w-0 items-center gap-1 pt-1 text-note text-brume">
              {/* (le petit réveil prenait la place de « /pers. », coupé sur l'iPhone : « 1,06 €/pe… ») */}
              <span className="min-w-0 tracking-[-0.01em]">{prep && <><span className="whitespace-nowrap" translate="no">{dureeVue(prep.minutes)}</span> · </>}<span className="whitespace-nowrap">{rep ? `${euros(rep.prix)}/pers.` : pour}</span></span>
            </span>
          </span>
        </button>
        <span className="absolute right-0.5 top-0.5 flex h-11 w-11 items-center justify-center">
          <Marque
            sauvee={sauvee}
            basculer={() => sauvees.basculer(r.id)}
            label={sauvee ? `Retirer ${r.nom} des recettes sauvegardées` : `Sauvegarder ${r.nom}`}
            className={`h-8 w-8 rounded-full bg-white/90 shadow-[0_2px_6px_rgba(29,26,43,0.16)] ${sauvee ? 'text-teinte' : 'text-encre/70'}`}
            taille={16}
            zone
          />
        </span>
      </div>
    )
  }
  // une collection en rangée qui défile, avec « Voir tout » (dès 4 recettes de saison)
  const rangee = (c: (typeof COLLECTIONS)[number]) => {
    const rs = recettesDeCollection(c.key).filter(maison)
    if (rs.length < 4) return null
    return (
      <section key={c.key} className="mt-6" aria-label={c.titre}>
        <div className="flex items-center justify-between gap-2 px-1">
          <h3 className="min-w-0 font-rond text-titre3">{c.titre}</h3>
          <button type="button" onClick={() => changerOnglet(`col:${c.key}`)} className="presse flex min-h-11 shrink-0 items-center text-note font-bold text-teinte-fonce" aria-label={`Voir toutes les recettes : ${c.titre}`}>
            Voir tout
          </button>
        </div>
        <div className="no-bar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 pt-1">
          {rs.slice(0, 10).map((r) => carte(r, 'w-[42%] max-w-[190px] shrink-0 snap-start'))}
        </div>
      </section>
    )
  }
  const grille = (rs: Recette[], cls = 'mt-3') => <div className={`grid grid-cols-2 gap-3 ${cls}`}>{rs.map((r) => carte(r))}</div>
  // ajouter une recette de la famille : une carte comme les autres, au début des nôtres
  const tuileAjout = (cls = '') => (
    <button key="ajout" type="button" onClick={() => (tap(), setAjout(true))} className={`presse flex min-h-[176px] flex-col items-center justify-center gap-2 rounded-[18px] bg-teinte-doux px-3 py-4 text-center ${cls}`}>
      <span className="grid h-12 w-12 place-items-center rounded-full bg-teinte text-white shadow-[0_6px_14px_rgba(104,64,204,0.28)]" aria-hidden="true">
        <Plus size={24} strokeWidth={2.8} />
      </span>
      <span className="text-sous font-bold leading-snug text-teinte-fonce">Ajouter une recette</span>
      <span className="text-note leading-snug text-encre/75">Un lien, une photo, un PDF…</span>
    </button>
  )
  // le menu d'une occasion, rangé comme un repas : entrées et apéros, plats, desserts
  const menuVu = menu.filter(ok)
  const services = cat === 'occasion' && !q.trim() ? [...new Set(menuVu.map(service))].map((titre) => ({ titre, recettes: menuVu.filter((r) => service(r) === titre) })) : null
  const mondeVu = monde.map((g) => ({ ...g, recettes: g.recettes.filter(ok) })).filter((g) => g.recettes.length)
  const nVu = cat === 'monde' && !q.trim() ? mondeVu.reduce((n, g) => n + g.recettes.length, 0) : cat === 'occasion' && !q.trim() ? menuVu.length : liste.length
  // Le champ de recherche dit aussi qu'on peut y coller un lien (Elisa, 14 déc. : « mettre en avant qu'on peut mettre
  // aussi le lien d'un TikTok, Instagram, etc. qui analyse la recette ») : son invite alterne entre la recherche et le
  // lien, sans rien ajouter à la page ; un lien collé là ouvre l'analyse, qui démarre toute seule.
  const [invite, setInvite] = useState(0)
  const champVide = !q
  useEffect(() => {
    if (!champVide) return
    const premier = window.setTimeout(() => setInvite(1), 2200)
    const t = window.setInterval(() => setInvite((n) => (n + 1) % 2), 4200)
    return () => {
      window.clearTimeout(premier)
      window.clearInterval(t)
    }
  }, [champVide])
  const [lienColle, setLienColle] = useState<string | null>(null)
  /** le lien collé n'était pas une recette : un resto, une sortie, des idées de repas */
  const [suite, setSuite] = useState<{ vers: Exclude<VersLien, 'recette'>; lien: string } | null>(null)
  const analyser = (lien: string) => {
    tap()
    setQ('')
    recherche.current?.blur()
    setLienColle(lien)
    setAjout(true)
  }
  const lienCherche = lienDans(q)
  // « adaptées à la maison », allumé ou éteint : ce que ça fait s'écrit un instant dans le champ de recherche
  const [ditMaison, setDitMaison] = useState<string | null>(null)
  const finDit = useRef(0)
  useEffect(() => () => window.clearTimeout(finDit.current), [])
  const basculerMaison = (v: boolean) => {
    select()
    setPourNous(v)
    if (!choix) vuePage.pourNous = v
    setDitMaison(v ? 'Adaptées à la maison' : 'Toutes les recettes')
    window.clearTimeout(finDit.current)
    finDit.current = window.setTimeout(() => setDitMaison(null), 2200)
  }
  const basculer = <T,>(x: T, liste: T[], set: (v: T[]) => void) => {
    select()
    set(liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x])
  }
  const pastille = (on: boolean) =>
    `presse choix-pop flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-3 text-note font-semibold transition-[background-color,box-shadow,color] duration-200 ${on ? 'bg-carte text-teinte-fonce shadow-[inset_0_0_0_1.5px_#6840CC]' : 'bg-carte text-encre shadow-[inset_0_0_0_1px_rgba(60,56,82,0.12)]'}`

  return (
    <Page
      title={titre}
      back={retour}
      onClose={onClose}
      trailing={page === 'recettes' ? (
        <button type="button" onClick={() => (tap(), setLienColle(null), setAjout(true))} aria-label="Importer une recette : un lien, une photo ou un PDF" className="presse flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce">
          {/* sur un tout petit écran, l'icône seule : le titre de la page passe au centre de la barre quand on défile */}
          <Sparkles size={16} strokeWidth={2.5} aria-hidden="true" /><span className="max-[359px]:hidden">Importer</span>
        </button>
      ) : undefined}
      pose={false}
      tete={!choix && <div className="mx-4 mt-1"><Segments passage value={page} onChange={(v) => (select(), setPage(v))} options={[{ key: 'recettes', label: 'Recettes' }, { key: 'semaine', label: 'Ma semaine' }]} /></div>}
    >
      <div className="px-5">
      <div ref={haut} />
      {page === 'semaine' ? <MenusSemaine ouvrirRecette={onChoisir} onCourses={onCourses} /> : <>
      {/* le haut de la page, allégé (Elisa, 14 déc. : « c'est très chargé, qu'est-ce qu'on peut fusionner, qu'est-ce
          qu'on peut juste mettre en icône ») : une ligne (la recherche, « adaptées à la maison » en icône, les filtres),
          puis les genres avec le marque-page devant. Ajouter une recette : le « + » en haut à droite de la page (il
          remplace la barre « Colle une recette… » et la carte « Ajoutez vos recettes », qui disaient la même chose). */}
      <div className="flex items-center gap-2">
        <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-[14px] bg-carte pl-3.5 pr-1 shadow-carte">
          {/* la loupe devient un maillon quand l'invite parle du lien */}
          {!q && !ditMaison && invite === 1
            ? <Link2 key="lien" size={17} strokeWidth={2.4} className="anim-fondu shrink-0 text-teinte" aria-hidden="true" />
            : <Search key="loupe" size={17} className="anim-fondu shrink-0 text-brume" aria-hidden="true" />}
          <span className="relative block h-full min-w-0 flex-1">
            <input
              ref={recherche}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onPaste={(e) => {
                // un lien collé ici : c'est une recette à lire, pas une recherche
                const lien = lienDans(e.clipboardData.getData('text'))
                if (!lien) return
                e.preventDefault()
                analyser(lien)
              }}
              aria-label="Rechercher une recette, ou coller le lien d’une recette TikTok, Instagram ou d’un site"
              enterKeyHint="search"
              autoCorrect="off"
              spellCheck={false}
              className="h-full w-full min-w-0 bg-transparent text-[16px] outline-hidden"
            />
            {/* l'invite, à la place de celle du champ (pour qu'elle puisse alterner en fondu) */}
            {!q && (
              <span key={ditMaison ?? invite} aria-hidden="true" className={`anim-fondu pointer-events-none absolute inset-0 flex items-center gap-1.5 text-[16px] ${ditMaison ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>
                <span className={`min-w-0 truncate ${!ditMaison && invite === 1 ? 'text-teinte-fonce' : ''}`}>{ditMaison ?? (invite === 1 ? 'Un lien TikTok, Insta…' : 'Une recette, un ingrédient…')}</span>
              </span>
            )}
          </span>
          {q && (
            <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => (tap(), setQ(''), recherche.current?.focus())} className="presse anim-pop h-9 shrink-0 rounded-full px-2.5 text-note font-bold text-teinte-fonce">
              Effacer
            </button>
          )}
        </div>
        {/* « Adaptées à la maison », en icône : pleine quand on ne voit que ce qui convient à la maison ; ce qu'elle
            fait s'écrit un instant dans le champ de recherche (rien ne bouge sur la page) */}
        {maisonPossible && (
          <button
            type="button"
            role="switch"
            aria-checked={pourNous}
            aria-label={`Seulement les recettes adaptées à la maison (${contraintes(maisonPrefs)})`}
            onClick={() => basculerMaison(!pourNous)}
            className={`presse flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] shadow-carte transition-colors duration-200 ${pourNous ? 'bg-teinte text-white' : 'bg-carte text-encre'}`}
          >
            <House key={String(pourNous)} size={18} strokeWidth={2.4} className={pourNous ? 'icone-saute' : ''} aria-hidden="true" />
          </button>
        )}
        <button type="button" onClick={() => (tap(), setFiltresOuverts(true))} aria-label={`Filtres${filtre ? ` (${nFiltres})` : ''}`} className="presse relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-carte text-encre shadow-carte">
          <SlidersHorizontal size={18} strokeWidth={2.4} aria-hidden="true" />
          {filtre && <span className="anim-pop absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-teinte px-1 text-[11px] font-bold text-white ring-2 ring-fond" aria-hidden="true">{nFiltres}</span>}
        </button>
      </div>
      {/* un lien écrit dans la recherche (sans passer par « Coller ») : un geste pour le faire lire */}
      <Etage ouvert={!!lienCherche}>{lienCherche && (
        <button type="button" onClick={() => analyser(lienCherche)} className="presse mt-2.5 flex min-h-12 w-full items-center gap-2.5 rounded-[14px] bg-teinte-doux py-2 pl-3 pr-2.5 text-left">
          <Sparkles size={18} strokeWidth={2.4} className="shrink-0 text-teinte" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-sous font-bold text-teinte-fonce">Lire cette recette</span>
          <ChevronRight size={18} className="shrink-0 text-teinte" aria-hidden="true" />
        </button>
      )}</Etage>
      {!q.trim() && (
        <div ref={rangGenres} className="no-bar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1" role="group" aria-label="Genres de recettes">
          {/* les sauvegardées : un genre comme les autres, en icône (avec leur nombre) */}
          <button
            type="button"
            aria-pressed={cat === 'sauvegardees'}
            aria-label={`Recettes sauvegardées${lesSauvees.length ? ` (${lesSauvees.length})` : ''}`}
            onClick={() => changerOnglet(cat === 'sauvegardees' ? 'saison' : 'sauvegardees')}
            className={`presse choix-pop flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center gap-1 rounded-full px-2.5 text-note font-bold ${cat === 'sauvegardees' ? 'bg-teinte text-white' : 'bg-carte text-encre ring-1 ring-inset ring-trait'}`}
          >
            <Bookmark key={lesSauvees.length} size={16} strokeWidth={2.5} fill={cat === 'sauvegardees' ? 'currentColor' : 'none'} className={lesSauvees.length ? 'sauve-ruban' : ''} aria-hidden="true" />
            {!!lesSauvees.length && <span key={`n${lesSauvees.length}`} className="anim-pop" aria-hidden="true">{lesSauvees.length}</span>}
          </button>
          {onglets.map((o) => (
            <button key={o.key} type="button" aria-pressed={cat === o.key} onClick={() => changerOnglet(o.key)} className={`presse choix-pop flex min-h-[38px] shrink-0 items-center gap-1 rounded-full px-3 text-note font-bold ${cat === o.key ? 'bg-teinte text-white' : 'bg-carte text-encre ring-1 ring-inset ring-trait'}`}>
              {o.label}
              {o.key === 'ajoutees' && ajoutees.recettes.length > 0 && <span className={`ml-0.5 rounded-full px-1.5 text-[11px] leading-[18px] ${cat === o.key ? 'bg-white/25 text-white' : 'bg-teinte-doux text-teinte-fonce'}`}>{ajoutees.recettes.length}</span>}
            </button>
          ))}
        </div>
      )}

      {/* les filtres choisis, à retirer d'un toucher (le bouton « Filtres » est sur la ligne de la recherche) */}
      {filtre && (
        <div className="no-bar -mx-5 mt-2 flex items-center gap-1.5 overflow-x-auto px-5 pb-1" role="group" aria-label="Filtres choisis">
          {temps && (
            <button type="button" onClick={() => (tap(), setTemps(null))} aria-label={`Retirer ${TEMPS.find((t) => t.key === temps)?.label}`} className={pastille(true)}>
              <Clock size={13} strokeWidth={2.6} aria-hidden="true" /> {TEMPS.find((t) => t.key === temps)?.label}
              <X size={13} strokeWidth={2.8} aria-hidden="true" />
            </button>
          )}
          {difficultes.map((d) => (
            <button key={d} type="button" onClick={() => basculer(d, difficultes, setDifficultes)} aria-label={`Retirer ${DIFFICULTES.find((x) => x.key === d)?.label}`} className={pastille(true)}>
              <Niveau d={d} /> {DIFFICULTES.find((x) => x.key === d)?.label}
              <X size={13} strokeWidth={2.8} aria-hidden="true" />
            </button>
          ))}
          {budget && (
            <button type="button" onClick={() => (tap(), setBudget(null))} aria-label={`Retirer ${BUDGETS.find((b) => b.key === budget)?.label}`} className={pastille(true)}>
              {BUDGETS.find((b) => b.key === budget)?.label}
              <X size={13} strokeWidth={2.8} aria-hidden="true" />
            </button>
          )}
          {age && (
            <button type="button" onClick={() => (tap(), setAge(null))} aria-label={`Retirer ${AGES_BEBE.find((a) => a.key === age)?.label}`} className={pastille(true)}>
              🧸 {AGES_BEBE.find((a) => a.key === age)?.label}
              <X size={13} strokeWidth={2.8} aria-hidden="true" />
            </button>
          )}
          {[...regimes, ...objectifs].map((k) => {
            const x = etiquette(k)
            return (
              <button key={k} type="button" onClick={() => (estObjectif(k) ? basculer(k, objectifs, setObjectifs) : basculer(k, regimes, setRegimes))} aria-label={`Retirer ${x.label}`} className={pastille(true)}>
                <span aria-hidden="true">{x.emoji}</span>
                {x.label}
                <X size={13} strokeWidth={2.8} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      )}
      <Etage ouvert={!!filtre}>{filtre && (
        <p className="mt-1.5 flex items-center gap-2 px-1 text-note text-brume">
          <span className="min-w-0 flex-1">
            <span key={nVu} className="anim-pop inline-block font-bold text-encre">{nVu}</span> recette{nVu > 1 ? 's' : ''}
          </span>
          <button type="button" onClick={() => (tap(), appliquer(SANS_FILTRE))} className="presse min-h-9 shrink-0 px-1 font-bold text-teinte-fonce">
            Réinitialiser
          </button>
        </p>
      )}</Etage>
      {filtresOuverts && (
        <FiltresSheet
          depart={filtres}
          compter={(f) => (q.trim() ? chercherRecettes(q).filter((r) => r.cat !== 'liste') : cat === 'saison' ? toutes : brute).filter(okAvec(f)).length}
          onClose={() => setFiltresOuverts(false)}
          onAppliquer={(f) => {
            appliquer(f)
            setFiltresOuverts(false)
          }}
        />
      )}

      {/* la fête qui approche : « Préparons Noël », son menu en un geste ; « Dans 18 jours » en pastille, en haut
          (Elisa, 6 déc. : « pour pas que ça fasse redondant les deux phrases en rouge ») */}
      {!q.trim() && cat === 'saison' && proche && !filtre && (
        (() => {
          // chaque fête a ses couleurs (Elisa, 14 déc. : « mets un autre fond, ou une autre DA ») : Noël en vert sapin
          // sous la neige, le compte à rebours dans une pastille dorée
          const t = THEMES_FETE[proche.key] ?? THEME_FETE
          return (
            <button type="button" onClick={() => voirOccasion(proche.key)} className="presse anim-entre relative mt-3 flex min-h-[54px] w-full items-center gap-2.5 overflow-hidden rounded-[18px] py-2 pl-2.5 pr-2.5 text-left" style={{ background: t.fond, boxShadow: t.ombre }}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[20px] leading-none" style={{ background: t.rond }} aria-hidden="true">{proche.emoji}</span>
              <span className="min-w-0 flex-1 truncate text-sous" style={{ color: t.encre }}>
                <span className="font-rond text-[16.5px] font-semibold">{preparons(proche)}</span>
              </span>
              <span className="shrink-0 rounded-full px-2.5 py-1 text-mini font-extrabold tracking-[0.01em]" style={{ background: t.pastille, color: t.surPastille }}>
                {proche.dans === 0 ? 'Aujourd’hui' : proche.dans === 1 ? 'Demain' : `J-${proche.dans}`}
              </span>
              <ChevronRight size={18} className="shrink-0" style={{ color: t.discret }} aria-hidden="true" />
            </button>
          )
        })()
      )}
      {/* une collection ouverte (« Voir tout ») : son titre, et le retour à l'accueil des recettes */}
      {!q.trim() && collection && (
        <div className="anim-entre mt-3">
          <div className="-ml-2 flex items-center">
            <button type="button" onClick={() => changerOnglet('saison')} aria-label="Revenir aux recettes de saison" className="presse flex h-11 w-11 shrink-0 items-center justify-center text-teinte">
              <ChevronLeft size={26} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <h2 className="min-w-0 font-rond text-titre3">{titreCollection(collection)}</h2>
          </div>
          <p className="px-1 text-note text-brume">{liste.length} recette{liste.length > 1 ? 's' : ''} de saison</p>
        </div>
      )}
      {!q.trim() && cat === 'rapide' && <p className="mt-3 px-1 text-note text-brume">Prêtes en 30 minutes environ, pour les soirs pressés.</p>}

      {/* les occasions, de la plus proche à la plus lointaine */}
      {!q.trim() && cat === 'occasion' && (
        <>
          <div ref={rangOccasions} className="no-bar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Occasions">
            {occasions.map((o) => (
              <button key={o.key} type="button" aria-pressed={occasion === o.key} onClick={() => (select(), setOccasion(o.key))} className={`presse choix-pop flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[14px] pl-2 pr-3 text-note font-bold ${occasion === o.key ? 'bg-peche-doux text-encre ring-2 ring-inset ring-[#F3B79A]' : 'bg-carte text-encre ring-1 ring-inset ring-trait'}`}>
                <span className="text-[20px] leading-none" aria-hidden="true">{o.emoji}</span>
                {o.label}
              </button>
            ))}
          </div>
          <p key={occasion} className="anim-entre mt-3 px-1 text-note text-brume">
            <span className="font-bold text-encre">{choisie.label}</span>
            {choisie.dans !== null && ` · ${dansTexte(choisie.dans)}`} · {menuVu.length} recette{menuVu.length > 1 ? 's' : ''}
          </p>
        </>
      )}

      {/* le monde : une région, puis ses pays */}
      {!q.trim() && cat === 'monde' && (
        <div ref={rangRegions} className="no-bar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Régions du monde">
          {REGIONS.map((r) => (
            <button key={r.key} type="button" aria-pressed={region === r.key} onClick={() => { select(); setRegion(r.key) }} className={`presse choix-pop flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[14px] pl-2 pr-3 text-note font-bold ${region === r.key ? 'bg-peche-doux text-encre ring-2 ring-inset ring-[#F3B79A]' : 'bg-carte text-encre ring-1 ring-inset ring-trait'}`}>
              <span className="text-[20px] leading-none" aria-hidden="true">{r.emoji}</span>
              {r.label}
            </button>
          ))}
        </div>
      )}
      {!q.trim() && cat === 'monde' ? (
        mondeVu.map((g) => (
          <div key={`${region}-${g.pays}`} className="anim-entre">
            <p className="mb-1.5 mt-4 flex items-center gap-2 px-1 text-sous font-bold">
              <span className="text-[18px] leading-none" aria-hidden="true">{PAYS[g.pays].drapeau}</span>
              {PAYS[g.pays].label}
            </p>
            {grille(g.recettes, 'mt-0')}
          </div>
        ))
      ) : services ? (
        services.map((g) => (
          <div key={`${occasion}-${g.titre}`} className="anim-entre">
            <p className="mb-1.5 mt-4 px-1 text-sous font-bold">{g.titre}</p>
            {grille(g.recettes, 'mt-0')}
          </div>
        ))
      ) : (
        !q.trim() && cat === 'sauvegardees' && !liste.length ? (
          <div className="anim-entre flex flex-col items-center px-6 pt-8 text-center">
            <MochiLa pose="chef" taille={156} />
            <p className="font-rond text-titre2">Aucune recette sauvegardée</p>
            <p className="mt-1 max-w-[280px] text-sous text-brume">Touche le marque-page d’une recette pour la retrouver ici.</p>
          </div>
        ) : (
          <>
            {/* les nôtres, visibles dès l'arrivée (Elisa, 9 déc.) : en rangée, ou l'invitation à en ajouter une */}
            {!q.trim() && cat === 'saison' && !filtre && ajoutees.charge && (
              ajoutees.recettes.length ? (
                <section className="anim-entre mt-5" aria-label="Ajoutées par nous">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <h3 className="min-w-0 font-rond text-titre3">Ajoutées par nous</h3>
                    <button type="button" onClick={() => changerOnglet('ajoutees')} className="presse flex min-h-11 shrink-0 items-center text-note font-bold text-teinte-fonce" aria-label="Voir toutes nos recettes">
                      Voir tout
                    </button>
                  </div>
                  <div className="no-bar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 pt-1">
                    {tuileAjout('w-[42%] max-w-[190px] shrink-0 snap-start')}
                    {ajoutees.recettes.slice(0, 10).map((r) => carte(r, 'w-[42%] max-w-[190px] shrink-0 snap-start'))}
                  </div>
                </section>
              ) : null
            )}
            {!q.trim() && cat === 'ajoutees' && (
              <p className="mt-3 px-1 text-note text-brume">
                {ajoutees.recettes.length ? `${ajoutees.recettes.length} recette${ajoutees.recettes.length > 1 ? 's' : ''} de la famille, pour tout le monde.` : 'Les recettes de la famille, gardées pour tout le monde.'}
              </p>
            )}
            {!q.trim() && cat === 'saison' && !filtre && <h3 className="mb-0.5 mt-6 px-1 font-rond text-titre3">À cuisiner en ce moment</h3>}
            {!q.trim() && cat === 'ajoutees' && !filtre ? (
              <div className="anim-entre mt-3 grid grid-cols-2 gap-3">
                {tuileAjout()}
                {liste.map((r) => carte(r))}
              </div>
            ) : liste.length ? (
              grille(liste)
            ) : (
              <MochiVide className="mt-3 rounded-[18px] bg-carte shadow-carte" pose="chef"
                texte={filtre ? 'Aucune recette ici avec ces filtres.' : !q.trim() ? 'Aucune recette ici ne va à toute la maison.' : ecartees ? `Aucune recette pour « ${q} » ne va à toute la maison.` : `Aucune recette pour « ${q} ».`} />
            )}
            {/* une recherche : celles que les préférences de la maison écartent, à voir quand même d'un toucher */}
            {ecartees > 0 && (
              <button type="button" onClick={() => basculerMaison(false)} className="presse mx-auto mt-3 flex min-h-11 items-center gap-1.5 px-3 text-note font-semibold text-brume">
                {ecartees} recette{ecartees > 1 ? 's' : ''} écartée{ecartees > 1 ? 's' : ''} pour la maison · <span className="font-bold text-teinte-fonce">Voir</span>
              </button>
            )}
            {/* les collections familiales (la revue du 6 déc.), en rangées, après les recettes du moment */}
            {!q.trim() && cat === 'saison' && !filtre && COLLECTIONS.map(rangee)}
          </>
        )
      )}
      </>}
      </div>
      {ajout && (
        <ImporterRecetteSheet
          lien={lienColle ?? undefined}
          onAilleurs={(vers, lien) => { setAjout(false); setLienColle(null); setSuite({ vers, lien }) }}
          onClose={() => (setAjout(false), setLienColle(null))}
          onGardee={(r) => {
            setAjout(false)
            setLienColle(null)
            setQ('')
            changerOnglet('ajoutees')
            onChoisir(r)
          }}
        />
      )}
      {suite && <SuiteDuLien vers={suite.vers} lien={suite.lien} onClose={() => setSuite(null)} />}
    </Page>
  )
}
