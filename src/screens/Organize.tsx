import { MochiVide } from '../components/mochiVide'
import { initialesJours, langue, locale } from '../langues/parole'
import { familial } from '../lib/accesAgenda'
import { elideDe } from '../lib/elision'
import { SigneTache } from '../components/choixQui'
import { Echeance, echeanceDite, heureCourte, jourEcheance } from '../components/choixEcheance'
import { ImporterEvenementSheet } from '../components/importerEvenement'
import { ExporterSheet } from '../components/exporter'
import type { AVerifier } from '../lib/evenementLu'
import { ActionModifier } from '../components/ActionModifier'
import { peutModifierEvenement } from '../lib/droits'
import { allergieArticle, useCuisine, vaALaMaison } from '../lib/cuisine'
import { ListSuite, useListSuite } from '../components/listNavigation'
import { ZonesTache, rondDepuisTitre } from '../components/zonesTache'
import { TriangleAlert, LayoutGrid, Cake, BookOpen, FileDown, CalendarDays, Paperclip, Check, Gift, House, Images, ListChecks, FileText, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CookingPot, Ellipsis, History, Share, Link2, Lock, MapPin, Mic, Minus, Pencil, Plus, Repeat, ShoppingBasket, ShoppingCart, Timer, Trash2, Users, Wallet, X, UsersRound } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { partagerFichier } from '../lib/pdfPartage'
import { additionner, articlesEcrits, AUTRES, cle, completer, comprendre, corrigerArticle, ecrireArticle, estVague, historique, iconeDe, precisions, lireArticle, memeAchat, memeArticle, lireQte, moinsUn, plusUn, pourAllerAvec, qteCourte, qteLisible, RAYONS, rayonDe, retenir, souvent } from '../lib/courses'
import { occasionProche, trouverRecette, recetteDe, recettesAvec, recettesDe, recettesDuMoment, type Recette } from '../lib/recettes'
import { evenementsAVenir, jourCourt, motsPreparatifs, progressionParEvenement, resteAPreparer, textePreparatifs, useLienTaches } from '../lib/lienTaches'
import { accesDe, accesDit, peutModifierTache, peutReglerAcces, quiVoitTache, type Acces, type AccesTache } from '../lib/accesTaches'
import { FicheTache, QuestionsTache } from '../components/ficheTache'
import { RecetteSheet, RecettesPage } from '../components/recettes'
import { MenusSemaine } from '../components/menus'
import { IconeArticle, useIconesPretes } from '../components/iconeArticle'
import { PastilleRayon, RayonsSheet } from '../components/rayons'
import { IdeeSiri } from '../components/siri'
import { isoJour, heureDite } from '../lib/cours'
import { bornesParPersonne } from '../lib/horairesCombines'
import { enRetard, ordonnerTaches, regrouperTaches } from '../lib/ordreTaches'
import { BoutonPlus, MenuPlus, MotsGris } from '../components/ajoutCourses'
import { aProposer, direRythme, pasMaintenant, reprisesDe } from '../lib/rythmeCourses'
import { ideeSiriVue, montrerSiri, siriPossible, vuIdeeSiri } from '../lib/siri'
import { RangerLien } from '../components/rangerLien'
import { lienDans } from '../lib/lienImport'
import { partageEstActuel } from '../lib/useIncomingShare'
import type { Univers } from '../lib/envies'
import { LieuSobre } from '../components/iconeEndroit'
import { PuceLien, TexteNotes } from '../components/notesEvenement'
import { routeEvenement } from '../lib/allerEvenement'
import { ouvrirAdresse, suivreRoute } from '../lib/plans'
import { visioDe, visioMontree } from '../lib/visio'
import { DIT, ImageSignee, Qui, signeDe } from '../components/signeEvenement'
import { lireNotes } from '../lib/liensNotes'
import { EventDetailSheet, EventSheet, EventIcon } from '../components/sheets'
import { AjoutCoursSheet, CartesCoursAVenir, elevesDe, enfantsDe, FiltreHoraires, HeureAilleurs, LigneHoraire, useHorairesAgenda, useLienScolaire, VueCours, type HoraireAgenda, type Mode as ModeAjoutCours } from '../components/cours'
import { BilletDirect, useBilletsMaison } from '../components/billets'
import { Art, FeuillesEnPause, AuDessus, Avatar, Btn, choisir, montrerDans, Nombre, BoutonRetour, type Retour, Rond, Screen, Segments, Sheet, Volet, Etage } from '../components/ui'
import { GuideMaison } from '../components/guideMaison'
import { CompteurEtoiles } from '../components/stars'
import { CarteOrganiser } from '../components/CarteOrganiser'
import { Budget, EstimeListe, TicketDesCourses } from '../components/budget'
import { dicteNette } from '../lib/demande'
import { Dictee, dicteeDansLAppli, ecrireEnParlant, entendu, entenduDUneTraite, suiteDictee, suiteListe, type Reconnaissance } from '../lib/dictee'
import { choc, select, success, tap, warn } from '../lib/haptic'
import { passerContenu, prendreEnMain } from '../lib/mouvement'
import { noterDessous } from '../lib/sousLaFeuille'
import { bravo, confettis } from '../lib/fete'
import { useHome } from '../lib/store'
import { useSuivisDirect } from '../lib/direct'
import { creerTimersListe } from '../lib/timersListe'
import { PLI_MS, REPENTIR, finDuPli, reprendre, retirerPlusTard, useRetraits } from '../lib/repentirs'
import { cleEvenement, retirerSurPlace } from '../lib/retirer'
import { BoutonAnnuler, LigneRetiree, Repli } from '../components/gestes'
import { CategoriesSheet, EtiquetteCategorie, FiltreCategories, ImageCategorie, useCategoriesTaches } from '../components/categoriesTaches'
import { Compris } from '../components/compris'
import { useTachesRepetees } from '../lib/repeter'
import { dort, jourDit, revientDit, rythmeTache, tachesAFaire } from '../lib/tachesRepetees'
import { DeuxPage } from '../components/deuxMaisons'
import { Tete } from '../components/deuxBase'
import { useChangements, type Changement } from '../lib/useDeux'
import { quand as quandChange } from '../lib/garde'
import { evenementDont, lirePhrase, phraseComprise, type Phrase } from '../lib/phrase'
import { categorieDe as categorieTache, categoriesUtilisees, devinerCategorie } from '../lib/categoriesTaches'
import { appliquerRangement, rangerCourses } from '../lib/nettoyageCourses'
import { annulerApresValidation, assignes, correspondAjout, doublonTache, jourDeLHeure, versAssignes, effacerAnnulationTache, seulementChange, tachePourMoi, verrouillerTaches, type AnnulationTache, pourMoiParDefaut } from '../lib/ajoutTache'
import { estNoel } from '../lib/liensEvenements'
import { useLiensEvenements } from '../lib/useLiensEvenements'
import { demanderAlbum, demanderEnvies, demanderLieuEnvie, demanderOrganiser, segmentDemande, useAvantWidget, useDemandeOrganiser, type DemandeOrganiser } from '../lib/demandes'
import { titreCalendrier } from '../lib/calendrier'
import type { Backend, BilletALier, EventKind, FamEvent, ListItem, ListKind, Member, Repete } from '../lib/types'
import { anniversaireDe, groupesAnniversaires } from '../lib/naissance'
import { categorieDe } from '../lib/categories'
import { isoDe, moisDe } from '../lib/moisGrille'
import { casesAgenda, deplacerAgenda } from '../lib/periodeAgenda'
import { ferie, feriesDuMois } from '../lib/joursSpeciaux'
import { premierJour } from '../lib/semainePays'
import { fetesDuCalendrier, imageDeFete } from '../lib/fetes'
import { aussiMaison } from '../lib/fuseau'
import { dayLabel, errorText, finDe, joursAvantDate, libelleCompteAReboursAnniversaire, nextOccurrence, occursOn, quandListe, repeteDe, rythme, timeLabel, todayKey } from '../lib/util'

// « Repas » (Elisa, 14 déc. : « on n'a pas l'onglet à côté de Courses ») : les repas de la semaine, un jour à la fois
// « Budget » (Elisa, 26 déc. : « déjà où la mettre ») : à côté des Courses et des Repas, là où l'argent de la maison part
type Seg = 'agenda' | 'course' | 'tache' | 'repas' | 'budget'
type Vue = 'liste' | 'calendrier' | 'cours'
type Ouvert = { e: FamEvent; at: Date }

/** L'ordre de l'agenda (Elisa, 21 novembre : « bien ranger dans l'ordre ») : jour par jour ; dans une journée,
 *  les anniversaires, puis ce qui dure toute la journée, puis le reste à l'heure ; à égalité, par nom. */
const rangDe = (e: FamEvent) => (e.kind === 'anniversaire' ? 0 : e.all_day ? 1 : 2)
const jourDe = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
const ordreAgenda = (a: Ouvert, b: Ouvert) =>
  jourDe(a.at) - jourDe(b.at) || rangDe(a.e) - rangDe(b.e) || (rangDe(a.e) === 2 ? a.at.getTime() - b.at.getTime() : 0) || a.e.title.localeCompare(b.e.title, 'fr')

/** « Anniv. Léa » ; « Anniversaire de Mamie Jo » le dit déjà. */

/** Une ligne de l'agenda : la toucher ouvre la fiche, mais le lieu et les liens dedans se touchent aussi (Elisa, 17 déc.).
 *  Un bouton n'en contient pas un autre : celui de la ligne est posé dessous, et le contenu laisse passer le doigt sauf
 *  là où il y a un bouton ou un lien (.ligne-evt). `id` : le titre est `id`-t et la date `id`-q, lus par VoiceOver. */
function LigneEvt({ id, onOpen, className, children, nue = false }: { id: string; onOpen: () => void; className: string; children: ReactNode; /** sans marge à gauche : le gris déborde de ce côté */ nue?: boolean }) {
  return (
    <div className="relative">
      <button type="button" onClick={() => (tap(), onOpen())} aria-labelledby={`${id}-t ${id}-q`} className={`presse-ligne absolute inset-0 w-full ${nue ? 'presse-gauche' : ''}`} />
      <div className={`ligne-evt relative ${className}`}>{children}</div>
    </div>
  )
}

/** Les jours de l'agenda (la Semaine, et le jour touché dans Mois), dans une carte (Elisa, 30 nov. : « améliore l'UI
 *  UX ») : à gauche le jour (son nom court et sa date ; aujourd'hui en violet plein), au milieu ses événements ou
 *  « Rien de prévu », à droite « + » pour en ajouter un ce jour-là. Un jour vide se touche en entier pour ajouter. */
function JoursAgenda({ jours: tous, onOpen, onAdd, sansPasseVide = false, horaires, onVoirHoraire, changements, onChangement }: {
  jours: { day: Date; list: Ouvert[]; /** les fêtes du calendrier, ce jour-là : juste leur nom */ fetes: Ouvert[] }[]; onOpen: (o: Ouvert) => void; onAdd: (day: Date) => void
  /** la Semaine : un jour passé où il n'y a rien eu n'a pas de ligne */ sansPasseVide?: boolean
  /** les emplois du temps affichés : leurs créneaux du jour, rangés à leur heure parmi les rendez-vous */
  horaires?: (day: Date) => HoraireAgenda[]; onVoirHoraire?: (memberId: string) => void
  /** un enfant qui change de maison ce jour-là */ changements?: Changement[]; onChangement?: (enfant: string) => void
}) {
  const { state } = useHome()
  const [details, setDetails] = useState<string[]>([])
  const retraits = useRetraits()
  // à la première fois : tout ce qui existe déjà est connu ; ensuite, un événement nouveau s'éclaire une fois
  if (!evtsInit && state.events.length) {
    for (const e of state.events) evtsConnus.add(e.id)
    evtsInit = true
  }
  const nouveaux = state.events.filter((e) => !evtsConnus.has(e.id)).map((e) => e.id)
  if (nouveaux.length) window.setTimeout(() => nouveaux.forEach((id) => evtsConnus.add(id)), 1500)
  const today = todayKey()
  const jours = sansPasseVide ? tous.filter(({ day, list, fetes }) => list.length > 0 || fetes.length > 0 || todayKey(day) >= today || !!horaires?.(day).length || !!ferie(day) || !!changements?.some((c) => c.jour === todayKey(day))) : tous
  // une semaine passée où il ne s'est rien passé
  if (!jours.length) return <MochiVide className="groupe mx-4 shadow-carte" petit pose="dort" texte="Rien cette semaine-là" />
  return (
    <div className="groupe mx-4 shadow-carte">
      {jours.map(({ day, list, fetes }, n) => {
        const k = todayKey(day)
        const now = k === today
        const past = k < today
        const nom = day.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
        // un jour férié (Elisa, 3 déc.) : sa date en pêche, et son nom au-dessus de ce qui est prévu
        const fe = ferie(day)
        // (« Jour de l'An », venu de l'agenda de l'iPhone un 1er janvier : c'est le même, on ne le dit pas deux fois)
        const memeFete = fe && imageDeFete({ title: fe, all_day: true })
        const autresFetes = fetes.filter((x) => !fe || imageDeFete(x.e) !== memeFete)
        const nomsDuJour = [...(fe ? [fe] : []), ...autresFetes.map((x) => titreCalendrier(x.e))].join(', ')
        const motsDuJour = (fe || autresFetes.length > 0) && (
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {fe && <span>{fe} · jour férié</span>}
            {autresFetes.map((x) => <span key={x.e.id} className="flex min-w-0 items-center gap-1.5"><EventIcon event={x.e} size={20} className="shrink-0" /> <span className="min-w-0 wrap-break-word">{titreCalendrier(x.e)}</span></span>)}
          </span>
        )
        const ferieLigne = motsDuJour && <div className="flex min-h-[34px] items-center pr-2 pt-1 text-note text-brume">{motsDuJour}</div>
        const date = (
          <span className="flex w-[58px] shrink-0 flex-col items-center self-start pb-2 pt-2.5" aria-hidden="true">
            <span className={`text-legende font-bold uppercase tracking-wide ${now ? 'text-teinte-fonce' : 'text-brume'}`}>{day.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span>
            <span className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-full font-rond text-[17px] font-bold ${now ? 'bg-teinte text-white' : fe ? 'bg-peche-doux text-peche-fonce' : past ? 'text-brume' : 'text-encre'}`}>{day.getDate()}</span>
          </span>
        )
        const plus = (
          // (gris et nu : le violet plein reste au « + » du haut ; Elisa, 25 déc., « les couleurs ça fait trop »)
          <span className="flex h-10 w-10 items-center justify-center rounded-full text-pale"><Plus size={20} strokeWidth={2.1} /></span>
        )
        const ligne = `flex w-full scroll-mt-[110px] ${n ? 'border-t border-trait' : ''} ${now ? 'jour-ajd bg-teinte-doux/40' : ''}`
        // les créneaux des emplois du temps affichés, chacun à son heure : avant le premier rendez-vous qui commence après
        const hs = horaires?.(day) ?? []
        const plages = bornesParPersonne(hs)
        const combine = plages.length > 1
        const deplie = details.includes(k)
        const visibles = combine && !deplie ? [] : hs
        const minutesDe = (x: Ouvert) => (x.e.all_day || x.e.kind === 'anniversaire' ? -1 : x.at.getHours() * 60 + x.at.getMinutes())
        const hm = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5))
        const cs = (changements ?? []).filter((c) => c.jour === k)
        const rangees: ({ t: 'e'; x: Ouvert } | { t: 'h'; h: HoraireAgenda } | { t: 'c'; c: Changement })[] = [...cs.map((c) => ({ t: 'c' as const, c, k: c.at.getHours() * 60 + c.at.getMinutes() + 0.2 })), ...list.map((x) => ({ t: 'e' as const, x, k: minutesDe(x) })), ...visibles.map((h) => ({ t: 'h' as const, h, k: hm(h.c.debut) + 0.5 }))]
          .sort((a, b) => a.k - b.k)
        // un jour vide (à venir) : toute la ligne ajoute un événement ce jour-là
        if (!list.length && !hs.length && !cs.length && !past)
          return (
            <div key={k} className={ligne}>
              <button onClick={() => (tap(), onAdd(day))} className="presse-ligne flex min-h-[60px] w-full items-center pr-2.5 text-left" aria-label={`${nom}${now ? ', aujourd’hui' : ''}${nomsDuJour ? `, ${fe ? 'férié : ' : ''}${nomsDuJour}` : ''} : rien de prévu. Ajouter un événement`}>
                {date}
                {motsDuJour ? (
                  <span className="min-w-0 flex-1 wrap-break-word text-sous text-brume">{motsDuJour}</span>
                ) : (
                  <span className="min-w-0 flex-1 text-sous text-pale">{now ? 'Rien de prévu aujourd’hui' : 'Rien de prévu'}</span>
                )}
                {plus}
              </button>
            </div>
          )
        return (
          <div key={k} className={ligne} role="group" aria-label={`${nom}${now ? ', aujourd’hui' : ''}${nomsDuJour ? `, ${fe ? 'férié : ' : ''}${nomsDuJour}` : ''}`}>
            {date}
            {/* (passé : l'image pâlit, le texte reste lisible, comme sur l'accueil) */}
            <div className={`min-w-0 flex-1 ${past ? 'jour-passe' : ''}`}>
              {ferieLigne}
              {combine && (
                <div className="my-2 rounded-2xl bg-teinte-doux/60 px-2.5">
                  <button type="button" aria-expanded={deplie} onClick={() => { select(); setDetails(ds => deplie ? ds.filter(x => x !== k) : [...ds, k]) }}
                    className="presse flex min-h-11 w-full items-center justify-between gap-1 text-left text-note font-bold text-teinte-fonce">
                    {deplie ? 'Voir les horaires résumés' : 'Voir le détail des horaires'}
                    <ChevronDown size={16} className={deplie ? 'rotate-180' : ''} />
                  </button>
                  {!deplie && plages.map(({ m, debut, fin }) => (
                    <button key={m.id} type="button" onClick={() => onVoirHoraire?.(m.id)}
                      className="presse flex min-h-11 w-full flex-wrap items-center gap-x-1.5 border-t border-trait py-1 text-left text-note">
                      <Avatar m={m} size={26} />
                      <span className="min-w-0 flex-1 truncate font-semibold">{m.id === state.me.id ? 'Moi' : m.display_name}</span>
                      <span className="ml-auto whitespace-nowrap tabular-nums">{heureDite(debut)} – {heureDite(fin)}</span>
                      <span className="w-full text-right"><HeureAilleurs cours={hs.filter(x => x.m.id === m.id).map(x => x.c)} /></span>
                    </button>
                  ))}
                </div>
              )}
              {rangees.length ? (
                rangees.map((r, i) => {
                  // (la première s'en va : la suivante n'a plus rien au-dessus d'elle)
                  const dessus = !!ferieLigne || rangees.slice(0, i).some((y) => y.t === 'c' || y.t === 'h' || retraits.get(cleEvenement(y.x.e.id))?.phase !== 'part')
                  const trait = `trait-dessus ${dessus ? '' : 'trait-dessus-fin'}`
                  if (r.t === 'c') return (
                    <button key={r.c.cle} type="button" onClick={() => (tap(), onChangement?.(r.c.enfant))} className={`presse-ligne presse-gauche flex min-h-[60px] w-full items-center gap-2.5 py-2 pr-2 text-left ${trait}`}>
                      <span className="flex shrink-0">{r.c.fiches.slice(0, 3).map((f, n) => <span key={f.prenom} className={n ? '-ml-3 rounded-full shadow-[0_0_0_2px_#fff]' : ''}><Tete m={f} size={30} /></span>)}</span>
                      <span className="min-w-0 flex-1"><span className="block wrap-break-word text-corps font-semibold">{r.c.titre}</span><span className="block text-note text-brume">{r.c.detail}</span></span>
                    </button>
                  )
                  if (r.t === 'h') return <LigneHoraire key={`h-${r.h.c.cle}-${r.h.m.id}`} h={r.h} moi={state.me.id} onVoir={() => onVoirHoraire?.(r.h.m.id)} className={trait} />
                  const { e, at } = r.x
                  const notes = lireNotes(e.description)
                  const visio = visioMontree(e), signe = signeDe(e, state.me.id)
                  const liens = notes.seuls.filter((l) => l.url !== visio && (l !== notes.carte || !e.lieu || !routeEvenement(e, state.endroits))).slice(0, 2)
                  // supprimé : il se barre à sa place, « Annuler » au bout, puis sa ligne se replie (Elisa, 17 déc.)
                  const retrait = retraits.get(cleEvenement(e.id))
                  return (
                  <Repli key={e.id} retire={cleEvenement(e.id)} ferme={retrait?.phase === 'part'}>
                  {retrait ? (
                    <LigneRetiree nom={titreCalendrier(e)} retrait={retrait} icone={<span data-reste="image" className="shrink-0"><EventIcon event={e} size={34} /></span>} className={`min-h-[60px] gap-3 py-2 pr-2 ${trait}`} />
                  ) : (
                  <LigneEvt nue id={`jour-${k}-${e.id}`} onOpen={() => onOpen({ e, at })} className={`flex min-h-[60px] items-start gap-3 py-2.5 pr-2 ${trait} ${evtsConnus.has(e.id) ? '' : 'ligne-arrive-pop'}`}>
                    <span data-reste="image" className="mt-[3px] shrink-0" aria-hidden="true"><ImageSignee e={e} taille={34} /></span>
                    <span className="min-w-0 flex-1">
                      <span id={`jour-${k}-${e.id}-t`} data-nom="" aria-hidden="true" className="block wrap-break-word text-corps font-semibold">{titreCalendrier(e)}{signe && <span className="sr-only">, {DIT[signe]}</span>}</span>
                      <span id={`jour-${k}-${e.id}-q`} aria-hidden="true" className="block wrap-break-word text-note text-brume">
                        {/* un anniversaire dure toujours toute la journée : dans combien de jours, à la place */}
                        {(e.kind === 'anniversaire' && libelleCompteAReboursAnniversaire(at)) || (e.all_day ? (rythme(e, at) && !repeteDe(e) ? rythme(e, at) : 'Toute la journée') : timeLabel(at) + aussiMaison(at, e.fuseau))}
                        {repeteDe(e) && repeteDe(e) !== 'annee' ? ` · ${rythme(e, at)?.toLowerCase()}` : repeteDe(e) === 'annee' && e.kind !== 'anniversaire' ? ' · chaque année' : ''}
                        {!e.lieu && notes.texte ? ` · ${notes.texte}` : ''}
                      </span>
                      {(visio || e.lieu || liens.length > 0) && <span className="mt-1.5 flex w-fit max-w-full flex-wrap gap-x-4 gap-y-5"><LieuSobre ev={e} endroits={state.endroits} />{liens.map((l) => <PuceLien key={l.url} lien={l} sobre />)}</span>}
                    </span>
                    {/* (personne à montrer : la place revient au nom) */}
                    <span data-reste="image" className="flex h-[42px] shrink-0 items-center empty:hidden" aria-hidden="true"><Qui e={e} taille={26} /></span>
                  </LigneEvt>
                  )}
                  </Repli>
                  )
                })
              ) : ferieLigne || combine ? null : (
                <p className="flex min-h-[60px] items-center text-sous text-pale">Rien ce jour-là</p>
              )}
            </div>
            {/* (passé : la même place à droite, pour que toutes les têtes s'alignent) */}
            {past ? <span className="w-[50px] shrink-0 max-[359px]:w-0" aria-hidden="true" /> : (
              <button onClick={() => (tap(), onAdd(day))} className="presse flex shrink-0 items-start self-start pr-2.5 pt-2.5" aria-label={`Ajouter un événement le ${nom}`}>
                {plus}
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Une fête du calendrier (Saint-Sylvestre, Épiphanie…) : une carte fine, avec son image à la place du jour. Personne n'y est attendu :
 *  elle situe la semaine, elle ne se fait pas passer pour un rendez-vous (Elisa, 27 déc., puis : « fais quand même des contours »). */
function LigneFete({ e, at, onOpen }: { e: FamEvent; at: Date; onOpen: () => void }) {
  const conge = ferie(at)
  return (
    <button type="button" onClick={() => (tap(), onOpen())} className="presse-ligne flex min-h-[52px] w-full items-center gap-3 py-2 pl-3.5 pr-3.5 text-left">
      <span className="flex w-[44px] shrink-0 justify-center" aria-hidden="true"><EventIcon event={e} size={30} /></span>
      <span data-nom="" className="min-w-0 flex-1 wrap-break-word text-sous font-semibold leading-snug">{titreCalendrier(e)}</span>
      <span className="shrink-0 text-note text-brume">{at.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}{conge && <> · <span className="font-semibold text-peche-fonce">Férié</span></>}</span>
    </button>
  )
}

const dansNJours = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return todayKey(d) }
/** « Deux maisons », dans « À venir », comme « L'école » : quand l'enfant change de maison. Une touche ouvre son planning. */
function DeuxAVenir({ liste, onOpen }: { liste: Changement[]; onOpen: (enfant: string) => void }) {
  return (
    <section aria-label="Deux maisons" className="pb-3.5">
      <h2 className="entete flex items-center gap-1.5">Deux maisons{liste[0]?.prive && <span className="flex items-center gap-1 font-sans text-note font-semibold text-brume"><Lock size={12} strokeWidth={2.8} aria-hidden="true" />Toi uniquement</span>}</h2>
      <div className="groupe mx-4 shadow-carte">
        {liste.map((c, i) => {
          const q = quandChange(c.jour, todayKey())
          return (
            <button key={c.cle} type="button" onClick={() => (tap(), onOpen(c.enfant))} className={`presse-ligne flex w-full items-center gap-3 px-3.5 py-3 text-left ${i ? 'border-t border-trait' : ''}`}>
              <span className={`flex h-[48px] w-[44px] shrink-0 flex-col items-center justify-center rounded-[13px] leading-none ${c.arrive ? 'bg-teinte-doux text-teinte-fonce' : 'bg-vert-doux text-vert-fonce'}`} aria-hidden="true"><span className="text-[11px] font-bold uppercase tracking-[0.03em]">{c.at.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span><span className="mt-0.5 font-rond text-[19px] font-semibold">{c.at.getDate()}</span></span>
              <span className="min-w-0 flex-1"><span className="block wrap-break-word text-corps font-semibold leading-snug">{c.titre}</span><span className="mt-0.5 block text-note text-brume">{q[0].toUpperCase()}{q.slice(1)}, {c.detail}</span></span>
              <span className="flex shrink-0">{c.fiches.slice(0, 3).map((f, n) => <span key={f.prenom} className={n ? '-ml-3 rounded-full shadow-[0_0_0_2px_#fff]' : ''}><Tete m={f} size={34} /></span>)}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

/** Un seul calendrier. Le mois détaille une date et la semaine aligne les journées sans second ruban. */
function Calendrier({ choisi, setChoisi, semaine, setSemaine, onOpen, onAdd, onVoirHoraire, onChangement }: {
  choisi: string; setChoisi: (iso: string) => void; semaine: boolean; setSemaine: (s: boolean) => void
  onOpen: (o: Ouvert) => void; onAdd: (day: Date) => void; onVoirHoraire: (memberId: string) => void; onChangement: (enfant: string) => void
}) {
  const { state } = useHome()
  const retraits = useRetraits()
  const horaires = useHorairesAgenda()
  const auj = todayKey()
  const { a, m } = moisDe(choisi)
  const [sens, setSens] = useState(0)
  const glisse = useRef<{ x: number; y: number } | null>(null)
  const ancre = semaine ? choisi : choisi.slice(0, 7) + '-01'
  // le dimanche aux États-Unis, au Brésil, au Japon ; le lundi en France
  const [premier] = useState(premierJour)
  const cases = useMemo(() => casesAgenda(ancre, semaine, premier), [ancre, semaine, premier])
  const vus = cases.filter((iso): iso is string => !!iso), changements = useChangements(vus[0], vus[vus.length - 1])
  const fetes = fetesDuCalendrier(state)
  const parJour = useMemo(() => {
    const groupes = new Map<string, Ouvert[]>()
    for (const iso of cases) {
      if (!iso) continue
      const d = new Date(`${iso}T12:00`)
      const l = state.events
        .map((e) => ({ e, at: occursOn(e, d) }))
        .filter((x): x is Ouvert => !!x.at)
        .sort(ordreAgenda)
      if (l.length) groupes.set(iso, l)
    }
    return groupes
  }, [cases, state.events])
  const bouger = (d: number) => {
    tap()
    setSens(d)
    setChoisi(deplacerAgenda(choisi, semaine, d))
  }
  const dates = semaine ? cases.filter((iso): iso is string => !!iso) : [choisi]
  const jours = dates.map(iso => ({ day: new Date(`${iso}T12:00`), list: (parJour.get(iso) ?? []).filter((x) => !fetes.has(x.e.id)), fetes: (parJour.get(iso) ?? []).filter((x) => fetes.has(x.e.id)) }))
  const court = (d: Date) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  const titre = semaine
    ? `${court(jours[0].day)} – ${court(jours[6].day)} ${jours[6].day.getFullYear()}`
    : new Date(a, m, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  const feries = useMemo(() => feriesDuMois(a, m), [a, m])

  return (
    <>
      {/* « Afficher les emplois du temps » (d'abord « Inclure des horaires ») en haut à droite, au-dessus du calendrier qu'il change (Elisa, 20 déc.) */}
      <FiltreHoraires h={horaires} className="mx-4 mb-2.5 justify-end" />
      <div className="groupe mx-4 px-2 shadow-carte">
        <div className="flex items-center justify-between pt-1.5">
          <button onClick={() => bouger(-1)} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brume" aria-label={semaine ? 'Semaine précédente' : 'Mois précédent'}>
            <ChevronLeft size={22} strokeWidth={2.4} />
          </button>
          <h2 className="text-center text-corps font-semibold first-letter:uppercase" aria-live="polite">{titre}</h2>
          <button onClick={() => bouger(1)} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brume" aria-label={semaine ? 'Semaine suivante' : 'Mois suivant'}>
            <ChevronRight size={22} strokeWidth={2.4} />
          </button>
        </div>
        {!semaine && (
          <>
            <div className="mt-1.5 grid grid-cols-7 text-center text-legende font-semibold uppercase text-brume" aria-hidden="true">
              {initialesJours(premier).map((j, i) => <span key={i}>{j}</span>)}
            </div>
            <div
              key={ancre}
              className="mois-glisse mt-0.5 grid grid-cols-7"
              style={{ '--sens': sens } as React.CSSProperties}
              onTouchStart={(e) => (glisse.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
              onTouchEnd={(e) => {
                const d = glisse.current
                glisse.current = null
                if (!d) return
                const dx = e.changedTouches[0].clientX - d.x
                const dy = e.changedTouches[0].clientY - d.y
                if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) bouger(dx < 0 ? 1 : -1)
              }}
            >
              {cases.map((iso, i) => {
                if (!iso) return <span key={i} className="h-11" />
                const duJour = parJour.get(iso) ?? [], l = duJour.filter((x) => !fetes.has(x.e.id)), noms = duJour.filter((x) => fetes.has(x.e.id) && x.e.title.toLowerCase() !== ferie(iso)?.toLowerCase()).map((x) => x.e.title)
                const nbHoraires = horaires.actifs.length ? horaires.du(new Date(`${iso}T12:00`)).length : 0
                const on = iso === choisi
                const ajd = iso === auj
                const fe = ferie(iso)
                return (
                  <button
                    key={iso}
                    onClick={() => {
                      select()
                      setChoisi(iso)
                    }}
                    aria-pressed={on}
                    aria-current={ajd ? 'date' : undefined}
                    aria-label={`${new Date(`${iso}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${fe ? `, férié : ${fe}` : noms.length ? `, ${noms.join(', ')}` : ''}, ${l.length || 'aucun'} événement${l.length > 1 ? 's' : ''}${nbHoraires ? `, ${nbHoraires} créneau${nbHoraires > 1 ? 'x' : ''} d’emploi du temps` : ''}${changements.filter((c) => c.jour === iso).map((c) => `, ${c.titre.charAt(0).toLowerCase()}${c.titre.slice(1)}`).join('')}`}
                    className="group flex h-11 flex-col items-center justify-start gap-[3px] pt-1"
                  >
                    <span
                      className={`flex h-[30px] w-[30px] items-center justify-center rounded-full text-[15.5px] tabular-nums transition-[background-color,color,transform] duration-150 group-active:scale-90 ${on ? 'bg-teinte font-bold text-white' : ajd ? 'bg-teinte-doux font-bold text-teinte-fonce' : fe ? `bg-peche-doux font-bold text-peche-fonce ${iso < auj ? 'opacity-60' : ''}` : iso < auj ? 'font-medium text-pale' : 'font-medium text-encre'}`}
                    >
                      {Number(iso.slice(8))}
                    </span>
                    <span className="flex h-[6px] items-center gap-[3px]">
                      {l.filter((x) => !retraits.has(cleEvenement(x.e.id))).slice(0, 3).map((x) => (
                        <span key={x.e.id} className="mois-point" />
                      ))}
                      {changements.some((c) => c.jour === iso) && <span className="mois-point" />}
                      {nbHoraires > 0 && <span className="h-[5px] w-[5px] rounded-[1px] bg-[#7374bc]" aria-hidden="true" />}
                    </span>
                  </button>
                )
              })}
            </div>
            {horaires.actifs.length > 0 && <p className="mt-1 flex items-center justify-center gap-1.5 pb-1 text-note text-brume"><span className="h-[5px] w-[5px] rounded-[1px] bg-[#7374bc]" aria-hidden="true" />Emplois du temps</p>}
            {/* les jours fériés du mois, en toutes lettres (Elisa, 3 déc.) */}
            {feries.length > 0 && (
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 px-1.5 pb-2 text-note text-brume">
                <span className="sr-only">Jours fériés ce mois-ci :</span>
                {feries.map((f) => (
                  <span key={f.iso} className="flex items-center gap-1">
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-peche-doux px-1 text-[11.5px] font-bold tabular-nums text-peche-fonce" aria-hidden="true">{Number(f.iso.slice(8))}</span>
                    <span>{f.nom}</span>
                  </span>
                ))}
              </p>
            )}
          </>
        )}
        <div className="flex flex-wrap items-center justify-center gap-x-3 border-t border-trait">
          <button type="button" className="presse flex min-h-11 items-center gap-1 px-2 text-note font-semibold text-teinte-fonce"
            onClick={() => { select(); setSens(0); setSemaine(!semaine) }}>
            <ChevronDown size={16} aria-hidden="true" className={semaine ? '' : 'rotate-180'} />
            {semaine ? 'Voir le mois' : 'Voir la semaine'}
          </button>
          {(semaine ? !dates.includes(auj) : choisi !== auj) && (
            <button type="button" className="presse min-h-11 px-2 text-note font-semibold text-teinte-fonce"
              onClick={() => { tap(); setSens(choisi > auj ? -1 : 1); setChoisi(auj) }}>
              Aujourd’hui
            </button>
          )}
        </div>
      </div>
      <div key={`${semaine}-${choisi}`} className="anim-entre mt-3">
        <JoursAgenda jours={jours} sansPasseVide={semaine} onOpen={onOpen} onAdd={onAdd} horaires={horaires.actifs.length ? horaires.du : undefined} onVoirHoraire={onVoirHoraire} changements={changements} onChangement={onChangement} />
      </div>
    </>
  )
}

/** Les événements déjà vus dans l'agenda : un nouveau (qu'on vient d'ajouter, ou qu'un proche vient d'ajouter) arrive
 *  en douceur à sa place, une fois (Elisa, 4 déc. : les micro-interactions). */
const evtsConnus = new Set<string>()
let evtsInit = false

/** Le rond à cocher (il saute un peu quand on coche). */
function Coche({ fait }: { fait: boolean }) {
  return fait ? (
    <span className="anim-pop flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teinte text-white">
      <Check size={17} strokeWidth={3.2} />
    </span>
  ) : (
    <span className="block h-7 w-7 shrink-0 rounded-full border-2 border-[rgba(60,56,82,0.32)]" />
  )
}

/** Une ligne de la liste. Retirée (poubelle ou « Retirer ») : elle frémit, s'efface en glissant un peu, et la place
 *  se referme d'un seul mouvement. Plus de bande rouge ni de fond rose, plus de glisser pour retirer (Elisa, 21 novembre :
 *  « j'aime pas le truc rouge qui apparaît, ça sert à rien »). */
function Ligne({ children, partant = false, range = false, entre = false, avec = false, retire }: { children: ReactNode; /** (data-retire : voir surPlace) */ retire?: string; partant?: boolean; range?: boolean; entre?: boolean; /** elle s'ouvre pendant qu'une autre s'en va : au même rythme */ avec?: boolean }) {
  // une ligne qui arrive ouvre sa place en douceur : les lignes dessous glissent, elles ne sautent plus
  const [ouverte, setOuverte] = useState(!entre)
  useLayoutEffect(() => {
    if (ouverte) return
    const i = requestAnimationFrame(() => requestAnimationFrame(() => setOuverte(true)))
    return () => cancelAnimationFrame(i)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div data-retire={retire} className={`grid transition-[grid-template-rows,opacity] duration-320 ease-ressort ${partant || range ? 'depart-doux' : avec ? 'arrive-douce' : ''} ${partant || range || !ouverte ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr]'}`}>
      <div className="min-h-0 overflow-hidden">
        <div
          className="bg-carte"
          style={{ opacity: partant ? 0 : 1, transform: partant ? 'translateX(-18px)' : undefined, transition: 'opacity 0.24s ease-out, transform 0.28s cubic-bezier(0.4, 0, 0.6, 1)' }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

/**
 * Un bloc entier qui se referme en douceur (Elisa, 14 déc. : « pas fluide, la transition, tâche terminée en ayant un
 * événement ») : la carte d'un événement se replie avec sa dernière tâche, plus d'en-tête resté seul une seconde puis
 * parti d'un coup, et la liste remonte sans sauter. Il s'ouvre de même quand il arrive. Le bord n'est coupé que pendant
 * le mouvement : au repos, l'ombre de la carte reste entière.
 */
function Pli({ ferme = false, entre = false, avec = false, coupe = false, className = '', children }: { ferme?: boolean; entre?: boolean; /** il s'ouvre pendant qu'une ligne s'en va : au même rythme */ avec?: boolean; /** toujours coupé à son bord (son contenu garde de quoi montrer son ombre) : rien ne dépasse sous ce qui suit */ coupe?: boolean; className?: string; children: ReactNode }) {
  const [ouvert, setOuvert] = useState(!entre)
  const [bouge, setBouge] = useState(entre)
  useLayoutEffect(() => {
    if (ouvert) return
    const i = requestAnimationFrame(() => requestAnimationFrame(() => setOuvert(true)))
    return () => cancelAnimationFrame(i)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const plie = ferme || !ouvert
  const avant = useRef(plie)
  if (avant.current !== plie) {
    avant.current = plie
    if (!bouge) setBouge(true)
  }
  return (
    <div
      onTransitionEnd={(e) => { if (e.target === e.currentTarget && e.propertyName === 'grid-template-rows') setBouge(false) }}
      className={`grid transition-[grid-template-rows,opacity,margin-top] duration-300 ease-ressort motion-reduce:transition-none ${ferme ? 'depart-doux' : avec ? 'arrive-douce' : ''} ${plie ? 'mt-0! grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr]'} ${className}`}
    >
      <div className={`min-h-0 min-w-0 ${plie || bouge || coupe ? 'overflow-hidden' : ''}`}>{children}</div>
    </div>
  )
}

const calmeMaintenant = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Un bouton qui ne prend pas le clavier : toucher une idée pendant qu'on écrit ne ferme pas le clavier
 *  (avant, le clavier se fermait puis se rouvrait : tout l'écran sautait). */
const garderLeClavier = (e: React.PointerEvent) => e.preventDefault()

/** − 2 + : la quantité d'un article, d'un toucher, au pas de l'article (œufs de 6 en 6, pommes de 0,5 kg en 0,5 kg).
 *  Au plus bas, le − s'éteint : retirer un article se fait à part (le glisser vers la gauche, ou « Modifier »), pour ne
 *  pas le perdre d'un toucher de trop (Elisa, 30 nov. : « pas de poubelle rouge à la place du − »). Sur un lilas très
 *  clair, comme le reste de la page. */
function Quantite({ qte, nom, attente = false, onChange }: { qte: string; nom: string; /** pas encore enregistré : elle se voit, elle ne se touche pas */ attente?: boolean; onChange: (q: string) => void }) {
  const q = lireQte(qte)
  if (!q) return <span className="ml-2.5 mr-3 shrink-0 rounded-full bg-teinte-doux px-2.5 py-1 text-note font-bold text-teinte-fonce">{qte}</span>
  const moins = moinsUn(nom, qte)
  const plus = plusUn(nom, qte)
  return (
    <span className={`ml-2.5 mr-2.5 flex shrink-0 items-center rounded-full bg-[#F3EEFB] p-0.5 ${attente ? 'pointer-events-none' : ''}`} role="group" aria-label={`Quantité ${elideDe(nom)}`}>
      {/* au plus bas, il se replie : la place revient au nom (« Bougies d'anniversaire » tenait sur trois lignes) */}
      <button
        type="button"
        onPointerDown={garderLeClavier}
        onClick={() => moins !== null && (select(), onChange(moins))}
        disabled={moins === null}
        aria-hidden={moins === null || undefined}
        aria-label={`Moins ${elideDe(nom)}`}
        className={`presse cible flex h-8 items-center justify-center overflow-hidden rounded-full text-teinte-fonce transition-[width,opacity] duration-200 motion-reduce:transition-none ${moins === null ? 'w-0 opacity-0' : 'w-8'}`}
      >
        <Minus size={16} strokeWidth={3} className="shrink-0" />
      </button>
      {/* de l'air de chaque côté de la quantité (Elisa, 29 nov. : « le kg est trop rapproché du + ») */}
      <span key={qte} className="anim-pop min-w-[30px] whitespace-nowrap px-2 text-center text-sous font-extrabold text-encre" aria-live="polite">{qteCourte(q)}</span>
      <button type="button" onPointerDown={garderLeClavier} onClick={() => plus && (select(), onChange(plus))} aria-label={`Plus ${elideDe(nom)}`} className="presse cible flex h-8 w-8 items-center justify-center rounded-full bg-carte text-teinte-fonce shadow-[0_1px_2px_rgba(29,26,43,0.08)]">
        <Plus size={16} strokeWidth={3} />
      </button>
    </span>
  )
}

/** Ce qu'on vient d'écrire quitte le champ et glisse jusqu'à sa ligne, qui ouvre sa place pendant ce temps ; il s'y
 *  pose d'un petit ressort, la ligne s'éclaire et le téléphone le sent (Elisa, 29 nov. : « la micro-interaction ici
 *  est bof » ; avant, une ligne pâle apparaissait d'un coup, puis clignait quand le serveur répondait). */
function envolerTexte(champ: HTMLInputElement, texte: string, id: string) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const depart = champ.getBoundingClientRect()
  const st = getComputedStyle(champ)
  const fantome = document.createElement('span')
  fantome.textContent = texte
  fantome.setAttribute('aria-hidden', 'true')
  const haut = depart.top + (depart.height - parseFloat(st.fontSize) * 1.3) / 2
  Object.assign(fantome.style, {
    position: 'fixed', left: `${depart.left + parseFloat(st.paddingLeft || '0')}px`, top: `${haut}px`, margin: '0', zIndex: '90',
    font: st.font, lineHeight: '1.3', color: st.color, whiteSpace: 'nowrap', pointerEvents: 'none', transformOrigin: '0 0', willChange: 'transform',
  })
  document.body.appendChild(fantome)
  let essais = 0
  const viser = () => {
    const cible = document.querySelector<HTMLElement>(`[data-titre-ligne="${CSS.escape(id)}"]`)
    if (!cible) {
      if (++essais < 6) return requestAnimationFrame(viser)
      return fantome.remove()
    }
    cible.style.opacity = '0'
    const r = cible.getBoundingClientRect()
    const f = fantome.getBoundingClientRect()
    const echelle = parseFloat(getComputedStyle(cible).fontSize) / parseFloat(st.fontSize)
    // alignés sur leur milieu (le fantôme et la ligne n'ont pas la même hauteur de ligne)
    const dx = r.left - f.left
    const dy = r.top + r.height / 2 - (f.top + (f.height * echelle) / 2)
    // Nunito est une police variable : le gras du champ s'affine en vol jusqu'à celui de la ligne, ils se fondent
    const poids0 = Number(st.fontWeight) || 600
    const poids1 = Number(getComputedStyle(cible).fontWeight) || 400
    const vol = fantome.animate(
      [
        { transform: 'translate(0, 0) scale(1)', fontWeight: poids0 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.5 - 14}px) scale(${1 + (echelle - 1) * 0.5})`, fontWeight: (poids0 + poids1) / 2, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy}px) scale(${echelle})`, fontWeight: poids1 },
      ],
      { duration: 480, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' },
    )
    vol.onfinish = () => {
      cible.style.transition = 'opacity 0.1s ease-out'
      cible.style.opacity = ''
      fantome.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: 'forwards' }).onfinish = () => fantome.remove()
      window.setTimeout(() => (cible.style.transition = ''), 200)
      select()
      // le rond à cocher accueille la ligne d'un petit rebond
      const rond = rondDepuisTitre(cible)
      rond?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' })
    }
  }
  requestAnimationFrame(viser)
}

/** Glisser une ligne vers la gauche la retire (la revue des courses, 30 nov.) : la ligne suit le doigt et s'en va,
 *  sans bande rouge derrière (Elisa, 21 novembre : « j'aime pas le truc rouge qui apparaît »). Un geste vertical
 *  fait défiler la liste comme avant ; un petit glissé revient en place. */
function Glisser({ actif, onRetirer, children }: { actif: boolean; onRetirer: () => void; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null)
  const geste = useRef<{ x: number; y: number; on: boolean; dx: number } | null>(null)
  const sansClic = useRef(false)
  const [dx, setDx] = useState(0)
  const [tient, setTient] = useState(false)
  const largeur = () => boite.current?.offsetWidth || 320
  return (
    <div
      ref={boite}
      style={{ transform: dx ? `translateX(${dx}px)` : undefined, opacity: dx ? Math.max(0.25, 1 + (dx / largeur()) * 0.9) : undefined, transition: tient ? 'none' : 'transform 0.32s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.3s ease', touchAction: actif ? 'pan-y' : undefined }}
      onPointerDown={(e) => {
        if (!actif || (e.pointerType === 'mouse' && e.button !== 0)) return
        geste.current = { x: e.clientX, y: e.clientY, on: false, dx: 0 }
      }}
      onPointerMove={(e) => {
        const g = geste.current
        if (!g) return
        const mx = e.clientX - g.x
        const my = e.clientY - g.y
        if (!g.on) {
          if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) return void (geste.current = null)
          if (mx > -10 || Math.abs(mx) < Math.abs(my) * 1.4) return
          g.on = true
          setTient(true)
          boite.current?.setPointerCapture(e.pointerId)
        }
        g.dx = Math.min(0, mx + 10)
        setDx(g.dx)
      }}
      onPointerUp={() => {
        const g = geste.current
        geste.current = null
        if (!g?.on) return
        sansClic.current = true
        window.setTimeout(() => (sansClic.current = false), 80)
        setTient(false)
        if (g.dx < -largeur() * 0.33) {
          setDx(-largeur())
          onRetirer()
        } else setDx(0)
      }}
      onPointerCancel={() => {
        geste.current = null
        setTient(false)
        setDx(0)
      }}
      onClickCapture={(e) => {
        if (sansClic.current) {
          e.stopPropagation()
          e.preventDefault()
        }
      }}
    >
      {children}
    </div>
  )
}

/** Les rayons qu'on a repliés (sur cet appareil). */
const CLE_REPLIES = 'nidoo.courses.rayons-replies'
const lireReplies = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(CLE_REPLIES) ?? '[]') as string[]
  } catch {
    return []
  }
}

/** « il y a 3 jours » */
const ilYa = (t: number) => {
  const j = joursAvantDate(new Date(), new Date(t))
  return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : j < 30 ? `il y a ${j} jours` : j < 60 ? 'il y a un mois' : `il y a ${Math.floor(j / 30)} mois`
}

/**
 * Les courses et les choses à faire. Tout répond tout de suite : la ligne se coche, s'ajoute ou part à l'écran
 * pendant que l'enregistrement se fait en arrière-plan (en cas d'erreur, elle revient comme avant).
 * Courses : la quantité de chaque article, rangé dans son rayon ; des idées (souvent ajoutés, pour aller avec).
 * À faire : pour qui, choisi dans la carte où l'on écrit ; les filtres au-dessus de la liste.
 */
/** Les demandes d'ajout (une recette choisie sur la Maison) déjà servies. */
const ajoutsFaits = new WeakSet<DemandeOrganiser>()

/** La base connaît-elle l'accès des tâches (20261211130000_taches_acces.sql) ? Sinon, « Qui peut voir cette tâche ? » ne s'affiche
 *  pas : toutes les tâches restent à toute la maison. */
let accesConnu: boolean | undefined
function useAccesTaches(api: Backend, items: ListItem[]): boolean {
  const vu = items.some((i) => 'visibilite' in i)
  const [ok, setOk] = useState(accesConnu ?? vu)
  useEffect(() => {
    if (ok || vu) {
      accesConnu = true
      return
    }
    let vivant = true
    api.accesTaches().then((v) => {
      accesConnu = v
      if (vivant) setOk(v)
    }, () => undefined)
    return () => {
      vivant = false
    }
  }, [api, ok, vu])
  return ok || vu
}

function Liste({ kind, actif, vue = true, repas = false, onVoirCourses, raccourci, onEvenement, onModifierEvenement, onEvenementLu }: { kind: ListKind; actif: boolean; /** « Organiser » est à l'écran (son onglet reste monté quand on va ailleurs) */ vue?: boolean; /** l'onglet « Repas » : ce volet (celui des Courses) montre les repas de la semaine à la place de la liste */ repas?: boolean; /** les courses de la semaine sont parties dans la liste : on va la voir */ onVoirCourses?: () => void; raccourci?: DemandeOrganiser; onEvenement: (e: FamEvent) => void; onModifierEvenement: (e: FamEvent) => void; /** un lien partagé était un événement : sa fiche, déjà remplie */ onEvenementLu: (m: FamEvent, billet: BilletALier | null, aVerifier: AVerifier) => void }) {
  const { state, api, reload, toast, ecrire } = useHome()
  const { me, members, family } = state
  const [timers] = useState(creerTimersListe)
  const annulations = useRef(new Map<string, AnnulationTache>())
  const [, actualiserAnnulations] = useState(0)
  useEffect(() => {
    timers.reprendre()
    return () => {
      timers.arreter()
      annulations.current.clear()
    }
  }, [timers])
  const [title, setTitreEtat] = useState('')
  // Une erreur d'ajout tardive ne doit pas écraser le brouillon suivant.
  const versionTitre = useRef(0)
  const setTitle = (v: string) => { versionTitre.current++; setTitreEtat(v) }
  const [editing, setEditing] = useState(false)
  // pour qui : une ou plusieurs personnes (Elisa, 11 déc.) ; personne : toute la maison ; null : pas choisi, on le devine
  const [quiChoisi, setQuiChoisi] = useState<string[] | null>(null)
  const [suggestionsOuvertes, setSuggestionsOuvertes] = useState(false)
  const tache = kind === 'tache'
  // à faire : liée à un événement de l'agenda (facultatif)
  const [pourEvt, setPourEvt] = useState<string | null>(null)
  // l'échéance de la tâche qu'on écrit (un jour, facultatif) : elle ne vaut que pour celle-là
  const [echeanceAjout, setEcheanceAjout] = useState<string | null>(null)
  // son heure (Elisa, 26 déc. : « rappelle-moi à 18 h ») : choisie du doigt, ou lue dans la phrase
  const [heureAjout, setHeureAjout] = useState<string | null>(null)
  // ce que la phrase avait compris et qu'on a changé du doigt (ou annulé d'un coup : « tout »)
  const [corrige, setCorrige] = useState<{ qui?: boolean; jour?: boolean; heure?: boolean; evt?: boolean; rythme?: boolean; tout?: boolean }>({})
  // son rythme (Elisa, 22 déc. : « tous les lundis »), choisi du doigt ou lu dans la phrase
  const [rythmeAjout, setRythmeAjout] = useState<Repete | null>(null)
  // celles qui attendent leur jour, sous la liste
  const [dormantesOuvertes, setDormantesOuvertes] = useState(false)
  // qui voit la tâche qu'on ajoute (Elisa, 11 déc.) ; null : pas choisi (à moi seule, elle est privée ; sinon, à toute la
  // maison)
  const [accesChoisi, setAccesChoisi] = useState<Acces | null>(null)
  const [filtre, setFiltre] = useState('toutes')
  // les catégories (Elisa, 21 déc.) : celle de la tâche qu'on écrit (devinée d'après son nom tant qu'on n'en choisit
  // pas une : undefined), et le filtre au-dessus de la liste
  const { perso: categoriesPerso, toutes: categories } = useCategoriesTaches()
  const [categorieAjout, setCategorieAjout] = useState<string | null | undefined>(undefined)
  const [categorieFiltre, setCategorieFiltre] = useState<string | null>(null)
  const [gererCategories, setGererCategories] = useState(false)
  const [groupesReplies, setGroupesReplies] = useState<string[]>([])
  const [groupeGuide, setGroupeGuide] = useState<string | null>(null)
  const [tacheRevelee, setTacheRevelee] = useState<string | null>(null)
  const ouvrirGroupe = (id?: string | null) => {
    if (id) {
      setGroupeGuide(g => g === id ? null : g)
      setGroupesReplies(g => g.filter(x => x !== id))
    }
  }
  const [tacheEnEdition, setTacheEnEdition] = useState<ListItem | null>(null)
  const [editTitre, setEditTitre] = useState('')
  const [editQui, setEditQui] = useState<string[]>([])
  const [editEvt, setEditEvt] = useState<string | null>(null)
  const [editEcheance, setEditEcheance] = useState<string | null>(null)
  const [editHeure, setEditHeure] = useState<string | null>(null)
  const [editRepete, setEditRepete] = useState<Repete | null>(null)
  const [editCategorie, setEditCategorie] = useState<string | null>(null)
  const [editAcces, setEditAcces] = useState<Acces>({ visibilite: 'famille', visible_par: [] })
  const [editionEnCours, setEditionEnCours] = useState(false)
  const editionVerrou = useRef(false)
  // ce qu'on vient de faire, affiché sans attendre le serveur
  type Ajout = ListItem & { connus: Set<string>; ok?: boolean }
  const [ajouts, setAjouts] = useState<Ajout[]>([])
  // Miroir synchrone : deux validations dans le même rendu voient déjà le premier ajout.
  const ajoutsRef = useRef<Ajout[]>([])
  const modifierAjouts = useCallback((modifier: (a: Ajout[]) => Ajout[]) => {
    const prochain = modifier(ajoutsRef.current)
    ajoutsRef.current = prochain
    if (timers.vivant) setAjouts(prochain)
  }, [timers])
  const [secoue, setSecoue] = useState(0)
  const [rien, setRien] = useState(0)
  const rienFin = useRef(0)
  const tuilesAvant = useRef<string[]>([])
  const [changes, setChanges] = useState<Record<string, { done?: boolean; parti?: boolean; titre?: string; assigned_to?: string | null; aussi_a?: string[]; event_id?: string | null; visibilite?: AccesTache; visible_par?: string[]; categorie?: string | null }>>({})
  const champ = useRef<HTMLInputElement>(null)
  const ligneVisee = useRef<HTMLButtonElement>(null)
  const dernierRaccourci = useRef<DemandeOrganiser>()
  // courses (la revue du 30 nov.) : le mode courses en magasin, l'historique, les rayons repliés, la dictée
  const [enMagasin, setEnMagasin] = useState(false)
  const [histo, setHisto] = useState<'recents' | 'frequents' | null>(null)
  const [tousRayons, setTousRayons] = useState(false)
  // « Dis Siri, ajoute une mangue » : l'idée se montre une fois, si cet iPhone sait le faire
  const [ideeSiri, setIdeeSiri] = useState(() => siriPossible() && !ideeSiriVue())
  const rangerSiri = () => (vuIdeeSiri(), setIdeeSiri(false))
  const [replies, setReplies] = useState<string[]>(lireReplies)
  // En modification, tous les rayons s’ouvrent ; on retrouve les préférences de lecture en terminant.
  const [repliesEdition, setRepliesEdition] = useState<string[]>([])
  const [dicte, setDicte] = useState<'clavier' | 'ecoute' | null>(null)
  const ecoute = useRef<Reconnaissance | null>(null)
  /** ce qu'on dit, écrit dans le champ sans effacer ce qu'on y corrige */
  const voixEcrite = useRef<{ fin: () => void } | null>(null)
  const basculerRayon = (k: string) => {
    select()
    if (editing) {
      setRepliesEdition((r) => r.includes(k) ? r.filter((x) => x !== k) : [...r, k])
      return
    }
    setReplies((r) => {
      const n = r.includes(k) ? r.filter((x) => x !== k) : [...r, k]
      try {
        localStorage.setItem(CLE_REPLIES, JSON.stringify(n))
      } catch {
        /* sans conséquence */
      }
      return n
    })
  }
  // en magasin : l'écran reste allumé, la barre des onglets se range
  useEffect(() => {
    if (!enMagasin) return
    document.documentElement.classList.add('sans-onglets')
    let verrou: { release: () => Promise<void> } | null = null
    const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((v) => (verrou = v)).catch(() => undefined)
    return () => {
      document.documentElement.classList.remove('sans-onglets')
      void verrou?.release().catch(() => undefined)
    }
  }, [enMagasin])
  useEffect(() => () => {
    const r = ecoute.current
    ecoute.current = null
    if (!r) return
    r.onresult = r.onerror = r.onend = null
    try { r.stop() } catch { /* déjà arrêtée */ }
  }, [])

  const titreSaisie = tache ? 'Ajouter une tâche' : 'Ajouter un article'

  const reels = state.items.filter((i) => i.kind === kind)
  const peutLier = useLienTaches(api, state.items)
  const accesOk = useAccesTaches(api, state.items)
  const repeteOk = useTachesRepetees(api, state.items)
  const aVenir = tache && peutLier ? evenementsAVenir(state.events.filter(familial)) : []
  // Un choix conservé ne doit jamais devenir invisible si le proche ou l'événement disparaît.
  const quiGarde = quiChoisi && quiChoisi.filter((id) => members.some((m) => m.id === id))
  const evtGarde = aVenir.some(({ e }) => e.id === pourEvt) ? pourEvt : null
  useEffect(() => {
    if (quiGarde?.length !== quiChoisi?.length) setQuiChoisi(quiGarde)
    if (pourEvt !== evtGarde) setPourEvt(evtGarde)
  }, [quiChoisi, quiGarde, pourEvt, evtGarde])
  // la phrase se comprend (Elisa, 21 déc. : « améliore l'intelligence ») : « Papa doit sortir les poubelles demain »,
  // c'est « Sortir les poubelles », pour Papa, demain. Ce qu'on choisit ensuite du doigt passe devant.
  // dictée, elle se raccourcit dans le champ aussi (Elisa, 29 déc. : « RDV médecin », pas une longue phrase) : le jour, l'heure et la
  // personne qui viennent de quitter le nom restent acquis, tant que le champ n'est pas vidé ; ce qu'on redit passe devant
  const [dite, setDite] = useState<{ brut: string; jour: string | null; heure: string | null; repete: Phrase['repete']; qui: string[] } | null>(null)
  const phrase = useMemo(() => {
    const p = tache && title.trim() && !corrige.tout ? lirePhrase(title, { membres: members, moi: me.id, repete: repeteOk, heures: 'dites' }, 'tache') : null
    return p && dite ? { ...p, jour: p.jour ?? dite.jour, heure: p.heure ?? dite.heure, repete: p.repete ?? dite.repete, qui: p.qui.length ? p.qui : dite.qui } : p
  }, [tache, title, corrige.tout, members, me.id, repeteOk, dite])
  const rangerLaDictee = () => {
    if (!tache || !phrase?.titre || phrase.titre.length > title.trim().length - 3) return
    setDite({ brut: dite?.brut ?? title, jour: phrase.jour, heure: phrase.heure, repete: phrase.repete, qui: phrase.qui })
    setTitle(phrase.titre)
  }
  // la dictée finie : le nom se range (corrigé à la main pendant qu'on parlait, il reste tel quel)
  const dictait = useRef(false), corrigeALaMain = useRef(false), rangerRef = useRef(rangerLaDictee)
  rangerRef.current = rangerLaDictee
  useEffect(() => {
    if (dictait.current && dicte !== 'ecoute' && !corrigeALaMain.current) rangerRef.current()
    dictait.current = dicte === 'ecoute'
  }, [dicte])
  const annulerLaPhrase = () => {
    if (dite) (setTitle(dite.brut), setDite(null))
    setCorrige({ tout: true })
  }
  const jourLu = !corrige.jour && !echeanceAjout ? phrase?.jour ?? null : null
  // un rythme part d'un jour : « Arroser les plantes chaque semaine », sans jour, commence aujourd'hui
  const rythmeLu = !corrige.rythme && !rythmeAjout ? phrase?.repete ?? null : null
  const rythmeVu = rythmeAjout ?? rythmeLu
  const heureLue = !corrige.heure && !corrige.jour && !heureAjout ? phrase?.heure ?? null : null
  // une heure sans jour : aujourd'hui, ou demain si elle est passée
  const echeanceVue = echeanceAjout ?? jourLu ?? (heureLue ? jourDeLHeure(heureLue) : rythmeVu ? isoDe(new Date()) : null)
  const heureVue = echeanceVue ? heureAjout ?? heureLue : null
  const evtLu = phrase && !corrige.evt && !evtGarde ? evenementDont(phrase.titre || title, aVenir.map(({ e }) => e)) : null
  const evenementChoisi = evtGarde ?? evtLu?.id ?? null
  // la catégorie, d'après le nom tel qu'il sera gardé (« Papa achète le pain » : « Acheter le pain », Achats)
  const prenomsEnfants = useMemo(() => enfantsDe(members).map((m) => m.display_name), [members])
  const categorieLue = tache && title.trim() ? devinerCategorie(phrase?.titre || title, categoriesPerso, prenomsEnfants) : null
  const categorieVoulue = categorieAjout === undefined ? categorieLue : categorieAjout
  // pour qui : ceux que la phrase nomme ; personne de nommé, moi (Elisa, 25 déc. : « Appeler mamie lundi »), sauf une tâche de
  // la maison (lib/ajoutTache.ts). À moi seule, elle est privée, tant qu'on n'en décide pas autrement.
  const devinesMoi = tache && members.length > 1 && !evenementChoisi && !!title.trim() && pourMoiParDefaut(dite ? `${dite.brut} ${title}` : title, categorieVoulue)
  const destinataires = quiGarde ?? (phrase?.qui.length ? phrase.qui : devinesMoi ? [me.id] : [])
  const acces: Acces = accesChoisi ?? { visibilite: accesOk && members.length > 1 && destinataires.length === 1 && destinataires[0] === me.id ? 'prive' : 'famille', visible_par: [] }
  const accesEnvoye: Acces = { visibilite: acces.visibilite, visible_par: acces.visibilite === 'selection' ? acces.visible_par.filter((id) => members.some((m) => m.id === id)) : [] }
  /** ce qu'on a choisi du doigt ne vaut que pour cette tâche : la suivante se devine de zéro */
  const oublierChoix = () => { setQuiChoisi(null); setAccesChoisi(null); setCategorieAjout(undefined); setPourEvt(null); setCorrige({}); setDite(null) }
  useEffect(() => { if (!title.trim()) oublierChoix() }, [!title.trim()]) // eslint-disable-line react-hooks/exhaustive-deps
  const evtDe = (id?: string | null) => (id ? state.events.find((e) => e.id === id) : undefined)
  // la tâche dont on regarde « qui est concerné », et ceux qui la voient quand ce n'est pas toute la maison : son
  // auteur, celles à qui elle est confiée, et les personnes choisies
  const [quiConcerne, setQuiConcerne] = useState<string | null>(null)
  const voientTache = (i: ListItem) => quiVoitTache(i, members)
  const nomDe = (id: string) => (id === me.id ? 'toi' : members.find((m) => m.id === id)?.display_name)
  const enAttente = ajouts.filter((a) => !reels.some((i) => correspondAjout(i, a)))
  // la ligne enregistrée garde la place (et la clé) de celle qu'on venait d'ajouter : elle ne se redessine pas,
  // plus de clignement quand le serveur répond
  const clesStables = useRef(new Map<string, string>())
  for (const a of ajouts) {
    const r = reels.find((i) => correspondAjout(i, a))
    if (r && !clesStables.current.has(r.id)) clesStables.current.set(r.id, a.id)
  }
  const cleDe = (i: ListItem) => clesStables.current.get(i.id) ?? i.id
  const arrivees_ = ajouts.filter((a) => a.ok && !enAttente.includes(a)).map((a) => a.id).join(',')
  useEffect(() => {
    if (!arrivees_) return
    const ids = arrivees_.split(',')
    modifierAjouts((a) => a.filter((x) => !ids.includes(x.id)))
  }, [arrivees_, modifierAjouts])
  // les lignes ajoutées ici, pendant qu'on regarde : elles ouvrent leur place en arrivant
  const nouvelles = useRef(new Set<string>())
  // et elles restent sous les yeux, juste après le retard, tant qu'on ne quitte pas la page : rangée tout de suite à sa
  // date, une nouvelle tâche arrivait parfois cachée sous la barre du bas (29 déc.)
  const [fraiches, setFraiches] = useState<readonly string[]>([])
  const regardee = actif && vue
  useEffect(() => { if (!regardee) setFraiches((l) => (l.length ? [] : l)) }, [regardee])
  const items = [
    ...reels
      .filter((i) => !changes[i.id]?.parti)
      .map((i) => {
        const c = changes[i.id]
        if (!c) return i
        return { ...i, ...(c.done !== undefined ? { done: c.done, done_by: c.done ? me.id : null } : {}), ...(c.titre ? { title: c.titre } : {}), ...(c.assigned_to !== undefined ? { assigned_to: c.assigned_to, aussi_a: c.aussi_a ?? [] } : {}), ...(c.event_id !== undefined ? { event_id: c.event_id } : {}), ...(c.visibilite !== undefined ? { visibilite: c.visibilite, visible_par: c.visible_par ?? [] } : {}), ...(c.categorie !== undefined ? { categorie: c.categorie } : {}) }
      }),
    ...enAttente,
  ]
  // cochées la dernière fois, elles attendent leur jour (Elisa, 22 déc.) : ni dans la liste ni dans les comptes, mais en bas,
  // sous « Reviennent bientôt »
  const dormantes = tache ? items.filter((i) => dort(i)).sort((a, b) => (a.echeance ?? '').localeCompare(b.echeance ?? '') || a.title.localeCompare(b.title)) : []
  let todo = items.filter((i) => !i.done && !(tache && dort(i)))
  // ce qu'on vient de retirer garde sa place, barré, le temps d'« Annuler » ; mais il ne compte déjà plus
  const retraits = useRetraits()
  const retraitDe = (i: ListItem) => retraits.get(`article:${i.id}`)
  const lot = retraits.get(`lot:${family.id}:${kind}`)
  const dernierLot = useRef('')
  const todoAvecRetires = todo
  todo = todo.filter((i) => !retraitDe(i))
  const done = items.filter((i) => i.done)
  // les fautes déjà dans la liste de courses (Elisa, 3 déc. : « au lieu de fromage râpe, mettre fromage râpé et
  // fusionner tout ») : une ligne mal écrite prend le bon nom, et deux lignes du même article n'en font plus qu'une
  // (leurs quantités s'ajoutent quand elles le peuvent). Une seule fois par ligne, en arrière-plan (lib/nettoyageCourses.ts).
  const nettoyes = useRef(new Set<string>())
  const lignesCourses = tache ? [] : todo.filter((i) => !i.id.startsWith('attente-') && !changes[i.id])
  const signatureCourses = lignesCourses.map((i) => `${i.id}:${i.title}`).join('|')
  useEffect(() => {
    if (tache || editing || !lignesCourses.length) return
    const ops = rangerCourses(lignesCourses, me.id, nettoyes.current)
    for (const op of ops) nettoyes.current.add(op.marque)
    if (!ops.length) return
    void (async () => {
      try {
        await appliquerRangement(ops, { renommer: api.renameItem, retirer: api.deleteItem })
      } catch {
        /* un proche l'a peut-être déjà fait : la liste se recharge de toute façon */
      }
      await reload().catch(() => undefined)
    })()
  }, [signatureCourses, editing]) // eslint-disable-line react-hooks/exhaustive-deps
  // les tâches libres d'abord, puis celles des événements, du plus proche au plus lointain, chacun avec les siennes
  // (la relecture du 6 déc. : les tâches libres étaient éparpillées entre les cartes des événements)
  const quandEvt = (t: ListItem) => {
    const e = evtDe(t.event_id)
    return e ? nextOccurrence(e).getTime() : 0
  }
  // (Elisa, 29 déc.) ce qui est en retard passe devant tout, puis le même ordre que l'accueil et le widget
  const maintenantTaches = new Date()
  const aujourdhui = isoJour(maintenantTaches)
  // Un événement encore en cours (plusieurs jours) ou récurrent dont la prochaine occurrence n’est pas passée n’est pas en retard.
  const finsEvenements = new Map(state.events.map(e => [e.id, isoJour(finDe(e, nextOccurrence(e, false, maintenantTaches)))]))
  const finEvt = (t: ListItem) => t.event_id ? finsEvenements.get(t.event_id) ?? null : null
  const tardive = (t: ListItem) => enRetard(t, aujourdhui, finEvt(t))
  const enCours = tache ? ordonnerTaches(todoAvecRetires, quandEvt, aujourdhui, (t) => fraiches.includes(cleDe(t)), finEvt) : todoAvecRetires
  const choisiesSansCategorie = filtre === 'terminees' ? done : enCours.filter((i) => filtre === 'toutes' || tachePourMoi(i, me.id))
  // la barre des catégories : celles qui ont des tâches ici (celle qu'on regarde reste, même vide)
  const categoriesIci = tache ? categoriesUtilisees(choisiesSansCategorie.filter((i) => !retraitDe(i)).map((i) => categorieTache(i.categorie, categories)?.cle), categories) : []
  const categorieVue = tache && categorieFiltre ? categorieTache(categorieFiltre, categories) : null
  if (categorieVue && !categoriesIci.some((x) => x.c.cle === categorieVue.cle)) categoriesIci.push({ c: categorieVue, n: 0 })
  const choisies = categorieVue ? choisiesSansCategorie.filter((i) => i.categorie === categorieVue.cle) : choisiesSansCategorie
  // une longue liste de tâches : les six premières, puis « Voir plus » (Elisa, 2 déc. : « mettre voir plus quand il
  // y en a trop ») — avant, des pages de cinq (« Page 1 sur 4 ») qu'il fallait tourner une à une
  // (la tâche ouverte depuis l'accueil se montre, même plus bas que les premières)
  const rangVise = raccourci?.tache && filtre === 'toutes' ? choisies.findIndex((i) => i.id === raccourci.tache) : -1
  const rangRevele = tacheRevelee && filtre !== 'terminees' ? choisies.findIndex(i => cleDe(i) === tacheRevelee || i.id === tacheRevelee) : -1
  const suite = useListSuite(choisies, 6, 15, kind + filtre + (categorieVue?.cle ?? ''), Math.max(rangVise, rangRevele) + 1)
  const todoVisible = tache ? (filtre === 'terminees' ? [] : suite.visible) : todoAvecRetires
  const dormantesVues = filtre === 'terminees' ? [] : dormantes.filter((i) => (filtre === 'toutes' || tachePourMoi(i, me.id)) && (!categorieVue || i.categorie === categorieVue.cle))
  const doneVisible = tache ? (filtre === 'terminees' ? suite.visible : []) : done
  useLayoutEffect(() => {
    if (!raccourci) return
    setFiltre('toutes')
    setTacheRevelee(null)
    setEditing(false)
    if (raccourci.tache) {
      setCategorieFiltre(null)
      ouvrirGroupe(state.items.find(i => i.id === raccourci.tache)?.event_id)
    }
  }, [raccourci])
  // « Ajouter une tâche » depuis l'accueil : le champ s'ouvre, prêt à écrire
  useEffect(() => {
    if (!actif || !raccourci?.saisir) return
    const frame = requestAnimationFrame(() => {
      champ.current?.closest('.nidoo-screen-scroll')?.scrollTo({ top: 0 })
      champ.current?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [actif, raccourci])
  const cibleVisible = !!raccourci?.tache && filtre === 'toutes' && todoVisible.some((i) => i.id === raccourci.tache)
  useEffect(() => {
    if (!regardee || !cibleVisible || dernierRaccourci.current === raccourci) return
    const frame = requestAnimationFrame(() => {
      const bouton = ligneVisee.current
      if (!bouton || !bouton.getClientRects().length) return
      dernierRaccourci.current = raccourci
      montrerDans(bouton, 'center', false)
      bouton.focus({ preventScroll: true })
      // Depuis l'accueil, repérer la tâche sans garder la ligne colorée tant qu'elle a le focus.
      const ligne = bouton.closest?.('[data-ligne-tache]')
      const repere = { boxShadow: 'inset 4px 0 0 var(--color-teinte), inset 0 0 0 100vmax var(--color-teinte-doux)' }
      const repos = { boxShadow: 'inset 0 0 0 transparent, inset 0 0 0 100vmax transparent' }
      ligne?.animate?.(
        calmeMaintenant() ? [repere, repere] : [
          repos, { ...repere, offset: 0.16 }, { ...repere, offset: 0.58 }, repos,
        ],
        { duration: 2000, easing: 'ease-in-out' },
      )
    })
    return () => cancelAnimationFrame(frame)
  }, [regardee, cibleVisible, raccourci])

  const [pdf, setPdf] = useState(false)
  const exporterCourses = async () => {
    tap()
    setPdf(true)
    try {
      const { pdfCourses } = await import('../lib/coursesPdf')
      await partagerFichier(await pdfCourses(todo.map((i) => i.title), { famille: family.name }))
    } catch { toast('Le PDF n’a pas pu être préparé. Vérifie ta connexion et réessaie.', 'err') }
    finally { setPdf(false) }
  }
  const exporterTaches = async (liste: ListItem[]) => {
    try {
      const { pdfTaches } = await import('../lib/tachesPdf')
      await partagerFichier(await pdfTaches(liste, { membres: members, famille: family.name }))
    } catch { toast('Le PDF n’a pas pu être préparé. Vérifie ta connexion et réessaie.', 'err') }
  }
  // courses : les idées, et la liste rangée par rayon
  const nomsListe = todo.map((i) => lireArticle(i.title).nom)
  const idees = tache ? [] : souvent(family.id, nomsListe, done.map((i) => lireArticle(i.title).nom), 10)
  const avec = tache ? [] : pourAllerAvec(nomsListe)
  // ce qui revient ces jours-ci (Elisa, 27 déc.) : une seule chose à la fois, et « pas maintenant » la range
  const [remises, setRemises] = useState(0)
  const ceJour = isoJour(new Date())
  const reviennent = useMemo(() => (tache ? [] : reprisesDe(family.id, state.items)), [tache, family.id, state.items, remises]) // eslint-disable-line react-hooks/exhaustive-deps
  const reprise = aProposer(reviennent, ceJour, nomsListe)
  const rayons = tache
    ? []
    : [...RAYONS, AUTRES]
        .map((r) => ({ r, items: todoAvecRetires.filter((i) => rayonDe(lireArticle(i.title).nom).key === r.key) }))
        .filter((x) => x.items.length)
  // un lien collé n'est pas un article : la rangée « Lire ce lien » le prend en charge
  const lienTape = !tache && !!title.trim() && !!lienDans(title)
  const saisie = !tache && title.trim() && !lienTape ? completer(comprendre(title)) : null
  /** « 2 kg de carottes, du lait et des yaourts » : l'aperçu montre chaque article, comme ils arriveront (Elisa, 24 déc.) */
  const morceaux = saisie ? articlesEcrits(title, dicte === 'clavier') : []
  const saisies = morceaux.length > 1 ? morceaux.map((m) => completer(comprendre(m))) : null
  // les recettes : tapées (« bolognaise »), de saison, ou celles qu'on a presque avec ce qu'il y a dans la liste
  const [recette, setRecette] = useState<Recette | null>(null)
  const [toutesRecettes, setToutesRecettes] = useState(false)
  const [recettesSemaine, setRecettesSemaine] = useState(false)
  // « Depuis un lien » (Elisa, 9 déc.) : une recette, une vidéo TikTok ou Instagram → ses ingrédients
  const [lienImport, setLienImport] = useState<{ id?: string; url?: string; fermer?: () => void } | null>(null)
  const importCourant = useRef(lienImport)
  importCourant.current = lienImport
  useLayoutEffect(() => {
    if (tache || !raccourci?.partage) return
    // Le partage remplace la fiche en cours (et une recette déjà ouverte), sans les empiler.
    setRecette(null)
    setPourRecette(undefined)
    setOngletRecette('ingredients')
    setToutesRecettes(false)
    setRecettesSemaine(false)
    setLienImport(raccourci.partage)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }, [raccourci?.partage, tache])
  const fermerLienImport = (): boolean => {
    // Une ancienne importation peut terminer son enregistrement pendant que le second lien s'ouvre.
    if (!lienImport || importCourant.current !== lienImport || (lienImport.id && !partageEstActuel(lienImport.id))) return false
    lienImport.fermer?.()
    importCourant.current = null
    setLienImport(null)
    return true
  }
  const envieGardee = (u: Univers, occasion?: string, membre = me.id) => {
    if (!fermerLienImport()) return
    window.dispatchEvent(new Event('nidoo-envies'))
    if (u === 'cadeau' && occasion) demanderEnvies({ membre, occasion })
    else if (u !== 'cadeau') demanderLieuEnvie({ genre: u })
  }
  // une recette ouverte depuis la semaine : pour combien est ce repas
  const [pourRecette, setPourRecette] = useState<number>()
  // la notification d'un minuteur touchée : sa recette s'ouvre, sur la préparation
  const [ongletRecette, setOngletRecette] = useState<'ingredients' | 'preparation'>('ingredients')
  useEffect(() => {
    const r = raccourci?.recette ? trouverRecette(raccourci.recette) : undefined
    if (!r) return
    setOngletRecette('preparation')
    setRecette(r)
  }, [raccourci])
  const recetteTapee = tache || !title.trim() ? null : recetteDe(title)
  // l'idée de repas va à toute la maison (ses allergies d'abord) ; tant qu'on ne les connaît pas, pas d'idée
  const cuisine = useCuisine(api, state.family.id)
  const vaChezNous = (r: Recette) => cuisine.connue && vaALaMaison(r, cuisine.prefs)
  const saisons = tache ? [] : recettesDuMoment(new Date(), 6, vaChezNous)
  const presque = tache ? [] : recettesAvec(nomsListe, 2, vaChezNous)
  // tout a été retiré pendant « Modifier » : on en sort
  const rienAModifier = !(tache ? [...todoVisible, ...doneVisible, ...dormantesVues] : todo).some((i) => !i.id.startsWith('attente-'))
  useEffect(() => {
    if (editing && rienAModifier) setEditing(false)
  }, [editing, rienAModifier])
  // les tuiles : ce qui va avec la liste, puis ce qu'on prend souvent ; jamais un nom vague (« Légumes »), jamais
  // deux fois la même image (Elisa, 21 novembre : « on a des répétitions ») ; liste longue : une seule rangée
  const tuiles = (() => {
    if (tache) return []
    const out: string[] = []
    const vus = new Set<string>()
    const images = new Set<string>()
    const prendreSi = (x: string) => {
      const k = cle(x)
      const im = iconeDe(x)
      // une vraie icône chacune, jamais deux fois la même
      if (!im || vus.has(k) || images.has(im) || estVague(x)) return
      vus.add(k)
      images.add(im)
      out.push(x)
    }
    for (const g of avec) for (const x of g.idees.slice(0, 2)) prendreSi(x)
    for (const x of idees) prendreSi(x)
    // les tuiles restent à leur place : celle qu'on prend est remplacée sur place, les autres ne bougent pas
    // (Elisa, 21 novembre : « ça saute avec le validé »)
    const n = todo.length >= 6 ? 4 : 8
    const places: (string | null)[] = tuilesAvant.current.slice(0, n).map((t) => (out.includes(t) ? t : null))
    const nouvelles = out.filter((t) => !places.includes(t))
    for (let i = 0; i < n; i++) if (!places[i]) places[i] = nouvelles.shift() ?? null
    const res = places.filter((t): t is string => !!t)
    tuilesAvant.current = res
    return res
  })()
  // un nom vague tapé (« légumes ») : lesquels ?
  const lesquels = (() => {
    const p = !tache && title.trim() && !lienDans(title) ? precisions(comprendre(title).nom) : null
    if (!p) return null
    const vues = new Set<string>()
    return p.filter((x) => {
      const im = iconeDe(x)
      if (!im || vues.has(im) || todo.some((i) => memeArticle(lireArticle(i.title).nom, x))) return false
      vues.add(im)
      return true
    })
  })()
  // une seule idée de repas : celle que la liste permet presque, sinon une recette de saison
  // (sinon, quand une fête approche — Noël, Nouvel An, Épiphanie… — une recette de son menu, une différente chaque jour)
  const fete = tache ? null : occasionProche(new Date(), 40)
  const menuFete = fete ? recettesDe(fete.key).filter((r) => r.cat !== 'liste' && vaChezNous(r)) : []
  const recetteFete = menuFete.length ? menuFete[Math.floor(Date.now() / 86400000) % menuFete.length] : null
  const ideeRepas = presque[0]
    ? { r: presque[0].recette, texte: `Avec ta liste, il ne manque que ${presque[0].manque} article${presque[0].manque > 1 ? 's' : ''}` }
    : recetteFete && fete
      ? { r: recetteFete, texte: `${fete.emoji} Pour ${fete.label} · ${fete.dans === 0 ? 'aujourd’hui' : fete.dans === 1 ? 'demain' : `dans ${fete.dans} jours`}` }
      : saisons[0]
        ? { r: saisons[0], texte: 'Idée de saison · tout pour le repas' }
        : null
  const dansLaListe = (nom: string) => todo.some((i) => memeArticle(lireArticle(i.title).nom, nom))
  // Une recette, les courses de la semaine, un lien : quand la feuille qui les envoie s'en va, la liste dessous a déjà tous ses
  // articles, à leur place, éclairés un instant (Elisa, 27 déc. : « du menu du soir aux courses, ça flashe » : ils arrivaient
  // ensuite, un par un, et chaque rayon se refermait puis se rouvrait). Ils partent au serveur l'un après l'autre.
  const ajouterLot = (articles: { nom: string; qte: string }[]) => {
    noterDessous()
    // (rien ne se fait de la place ni ne glisse sous la feuille : la liste est simplement là : lib/apparitions.ts)
    prendreEnMain(champ.current?.closest('.overflow-y-auto'))
    articles.slice(0, 80).forEach((a, n) => ajouter(ecrireArticle(a), { exact: true, discret: true, enPlace: true, apres: n * 60 }))
  }
  const ajouterRecette = (r: Recette, articles: { nom: string; qte: string }[]) => {
    ajouterLot(articles)
    success()
    confettis()
    setRecette(null)
    setPourRecette(undefined)
    setToutesRecettes(false)
    setTitle('')
  }
  // les ingrédients d'un lien
  const ajouterDepuisLien = (articles: { nom: string; qte: string }[]) => {
    if (!fermerLienImport()) return
    ajouterLot(articles.slice(0, 30))
  }
  // une recette choisie depuis la Maison (« Ce soir, on mange quoi ? ») : ses ingrédients arrivent ici, une seule fois
  // (même si la liste se redessine ou se remonte : la demande est notée comme faite)
  useEffect(() => {
    const a = raccourci?.ajouter
    if (!raccourci || !a || ajoutsFaits.has(raccourci)) return
    ajoutsFaits.add(raccourci)
    // les courses du batch ou de la semaine, choisies depuis la Maison
    if (!a.recette) return ajouterLot(a.articles)
    const r = trouverRecette(a.recette)
    if (r) ajouterRecette(r, a.articles)
  }, [raccourci]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Enregistre en arrière-plan ; en cas d'échec on remet comme avant. */
  const fond = async (op: () => Promise<unknown>, annuler: () => void, apres: () => void) => {
    try {
      await ecrire(op)
    } catch (e) {
      if (timers.vivant) annuler()
      toast(errorText(e), 'err')
      return false
    }
    await reload().catch(() => undefined)
    if (timers.vivant) apres()
    return true
  }
  const oublier = (id: string) =>
    setChanges((c) => {
      const n = { ...c }
      delete n[id]
      return n
    })
  // Une tâche cochée (ou un article retiré, renommé) reste comme on l'a laissée jusqu'à ce que la liste reçue du
  // serveur le dise aussi : avant, on l'oubliait dès la réponse, et un rechargement encore en route la remontrait un
  // instant à sa place, avant de la faire repartir (« ça saute à la terminaison des tâches », Elisa, 4 déc.).
  const confirmes = useRef(new Map<string, symbol>())
  const oublierQuandVu = (id: string) => {
    const jeton = Symbol(id)
    confirmes.current.set(id, jeton)
    setChanges((c) => ({ ...c })) // l'effet ci-dessous regarde tout de suite
    // au cas où la liste ne le dirait jamais (un proche l'a changé entre-temps) : on oublie quand même
    timers.planifier(() => {
      if (confirmes.current.get(id) !== jeton) return
      confirmes.current.delete(id)
      oublier(id)
    }, 8000)
  }
  useEffect(() => {
    if (!confirmes.current.size) return
    const vus = [...confirmes.current.keys()].filter((id) => {
      const c = changes[id]
      if (!c) return true
      const r = state.items.find((i) => i.id === id)
      if (c.parti) return !r
      if (!r) return true
      return (c.done === undefined || r.done === c.done) && (!c.titre || r.title === c.titre) && (c.assigned_to === undefined || ((r.assigned_to ?? null) === c.assigned_to && String(r.aussi_a ?? []) === String(c.aussi_a ?? []))) && (c.event_id === undefined || (r.event_id ?? null) === c.event_id) && (c.visibilite === undefined || accesDe(r) === c.visibilite) && (c.categorie === undefined || (r.categorie ?? null) === c.categorie)
    })
    if (!vus.length) return
    vus.forEach((id) => confirmes.current.delete(id))
    setChanges((c) => {
      const n = { ...c }
      for (const id of vus) delete n[id]
      return n
    })
  }, [state.items, changes])

  /** Une liste dite ou écrite d'une traite (« du lait six œufs et des pommes ») : un article par morceau, tous d'un même
   *  mouvement (un par un, la liste sautait à chaque fois). */
  const ajouterPlusieurs = (texte: string) => {
    // une tâche dictée reste une tâche (« Appeler Mamie, lui souhaiter sa fête » ne se coupe pas en deux)
    if (tache) return false
    // (l'iPhone n'écrit pas les virgules qu'on ne dit pas : « du lait 6 œufs et 2 kg de pommes » en fait trois)
    const morceaux = articlesEcrits(texte, !!dicte)
    if (morceaux.length < 2) return false
    tap()
    passerContenu(zonePlus.current, () => {
      setTitle('')
      setDicte(null)
      // (tous : au-delà du quinzième, ils se perdaient sans un mot ; l'audit du 28 déc.)
      morceaux.forEach((m, n) => ajouter(m, { discret: true, enPlace: true, apres: n * 60 }))
    })
    return true
  }
  /** Le micro : sur le site, la dictée du navigateur ; dans l'appli, le micro du clavier (on ouvre le clavier et on le
   *  montre). */
  const dicter = () => {
    tap()
    if (dicte === 'ecoute') return ecoute.current?.stop()
    const R = Dictee()
    if (!R) {
      setDicte('clavier')
      champ.current?.focus({ preventScroll: true })
      return
    }
    try {
      const r = new R()
      r.lang = locale()
      r.interimResults = true
      r.continuous = false
      voixEcrite.current?.fin()
      const s = voixEcrite.current = ecrireEnParlant(champ.current, tache ? suiteDictee : suiteListe)
      // dans l'appli iPhone : si l'écoute n'a pas démarré au bout de 15 s (le temps de répondre aux autorisations
      // d'iOS), on revient au micro du clavier plutôt que de laisser « Dis-moi… » sans personne qui écoute
      let partie = false
      r.onstart = () => { partie = true }
      if (dicteeDansLAppli()) timers.planifier(() => {
        if (partie || ecoute.current !== r) return
        ecoute.current = null
        try { r.stop() } catch { /* déjà arrêtée */ }
        setDicte('clavier')
        champ.current?.focus({ preventScroll: true })
      }, 15000)
      r.onresult = (e) => {
        if (ecoute.current !== r) return
        partie = true
        // (ce qui est déjà écrit reste, et ce qu'on corrige à la main aussi : on continue sa phrase)
        const dit = s.entendre(tache ? entenduDUneTraite(e) : entendu(e))
        // dans le champ, sans le point final de la dictée
        if (dit !== null) setTitle(dicteNette(dit.replace(/\.$/, ''), !tache))
      }
      r.onerror = (e) => {
        if (ecoute.current !== r) return
        if (e.error !== 'aborted' && e.error !== 'no-speech') {
          setDicte('clavier')
          champ.current?.focus({ preventScroll: true })
        }
      }
      r.onend = () => {
        if (ecoute.current !== r) return
        ecoute.current = null
        s.fin()
        corrigeALaMain.current = s.corrige
        setDicte((d) => (d === 'ecoute' ? null : d))
        // (corrigé à la main : on est en train d'écrire, rien ne part tout seul)
        if (s.texte.trim() && (s.corrige || !ajouterPlusieurs(dicteNette(s.texte, !tache)))) champ.current?.focus({ preventScroll: true })
      }
      ecoute.current = r
      corrigeALaMain.current = false
      setDicte('ecoute')
      r.start()
    } catch {
      ecoute.current = null
      setDicte('clavier')
      champ.current?.focus({ preventScroll: true })
    }
  }

  const oublierRythme = () => (setRythmeAjout(null), setHeureAjout(null))
  /** depuisLeChamp : on a écrit et validé (le clavier reste ouvert pour la suite) ; sinon, une idée touchée. */
  const ajouter = (texte?: string, o: { exact?: boolean; discret?: boolean; /** sa ligne est déjà là, à sa place (on arrive sur la liste avec elle) */ enPlace?: boolean; /** envoyé au serveur un peu plus tard (ms), après ceux d'avant */ apres?: number } = {}) => {
    const brut = (texte ?? title).trim()
    if (!brut) return
    // le nom de la tâche, sans le jour ni la personne que la phrase a donnés
    const nomTache = (texte === undefined && phrase?.titre ? phrase.titre : brut).slice(0, 80)
    // Valider le texte présent termine la dictée, sans laisser un résultat tardif remplir le champ à nouveau.
    if (!texte && ecoute.current) {
      const r = ecoute.current
      ecoute.current = null
      r.onresult = r.onerror = r.onend = null
      try { r.stop() } catch { /* déjà arrêtée */ }
      setDicte(null)
    }
    // un lien collé dans le champ (une recette, une vidéo) : on le lit plutôt que d'en faire un article
    const lienTape = !texte && !tache ? lienDans(brut) : null
    if (lienTape) {
      setTitle('')
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      setLienImport({ url: lienTape })
      return
    }
    // plusieurs articles d'un coup (une virgule, ou une liste dictée) : chacun sa ligne
    if (!texte && !tache && ajouterPlusieurs(brut)) return
    // une tâche déjà là, pour la même personne, à une faute près (« Apeler le pediatre ») : pas deux fois
    const rythmeChoisi = tache && texte === undefined && repeteOk ? rythmeVu : null
    if (tache && !texte) {
      // Même intitulé, mais un autre jour, une autre heure ou un autre accès : ce sont deux tâches.
      const contexte = { echeance: echeanceVue, heure: heureVue, event_id: evenementChoisi, created_by: me.id, ...(accesOk ? accesEnvoye : { visibilite: 'famille' as const, visible_par: [] }), repete: rythmeChoisi }
      const pareille = doublonTache(todo, nomTache, destinataires, contexte)
        ?? doublonTache(ajoutsRef.current, nomTache, destinataires, contexte)
        // Un rythme déjà en cours, même si sa prochaine occurrence attend son jour.
        ?? (rythmeChoisi ? doublonTache(dormantes, nomTache, destinataires, contexte, 'serie') ?? doublonTache(todo, nomTache, destinataires, contexte, 'serie') ?? doublonTache(todo.filter(i => !i.id.startsWith('attente-') && peutModifierTache(i, me.id)), nomTache, destinataires, contexte, 'conversion') : undefined)
      if (pareille) {
        // « Sortir les poubelles tous les lundis », et elle y est déjà, sans rythme : c'est lui qu'on voulait
        if (rythmeChoisi && !pareille.repete && !pareille.id.startsWith('attente-') && peutModifierTache(pareille, me.id)) {
          const jour = echeanceVue
          setTitle('')
          oublierRythme()
          marquerArrivee(pareille.title)
          void fond(() => api.updateTask(pareille.id, { echeance: jour, repete: rythmeChoisi }), () => undefined, () => undefined)
            .then((ok) => { if (ok && jour) toast(`Déjà dans la liste : elle revient maintenant ${rythmeTache(rythmeChoisi, jour).replace(/^./, (c) => c.toLowerCase())}`, 'info') })
          return
        }
        setTitle('')
        marquerArrivee(pareille.title)
        // rangée en bas, sous « Reviennent bientôt » : on dit quand, et sa partie s'ouvre
        if (dort(pareille)) {
          oublierRythme()
          setDormantesOuvertes(true)
          toast(`Déjà notée : elle revient ${jourDit(pareille.echeance!)}`, 'info')
        } else toast('Déjà dans la liste', 'info')
        return
      }
    }
    // une course : sa quantité (« 2 lait » → « Lait · 2 » ; rien de tapé : la quantité habituelle, « Œufs » → 12) ;
    // déjà dans la liste : on en reprend (la quantité tapée, sinon un pas de plus).
    // exact : la quantité vient d'une recette (rien = un seul paquet), on ne met pas la quantité habituelle.
    const tape = tache ? null : comprendre(brut)
    if (tape && !texte && estVague(tape.nom)) {
      // on en a déjà choisi (ou tout est déjà dans la liste) : c'est fait
      if (!lesquels?.length || (precisions(tape.nom) ?? []).some((x) => todo.some((i) => memeArticle(lireArticle(i.title).nom, x)))) return setTitle('')
      warn()
      setSecoue((n) => n + 1)
      return
    }
    const t = tache ? nomTache : ecrireArticle(o.exact ? tape! : completer(tape!))
    if (tape) {
      const deja = todo.find((i) => !i.id.startsWith('attente-') && (o.exact ? memeArticle : memeAchat)(lireArticle(i.title).nom, tape.nom))
      if (deja) {
        const avant = lireArticle(deja.title)
        // (« une carotte », et il y en a déjà 1 kg : ça suffit, on montre sa ligne)
        const somme = tape.qte ? additionner(avant.qte, tape.qte) ?? (tape.qte === '1' ? avant.qte : null) : o.exact ? additionner(avant.qte, '1') : plusUn(avant.nom, avant.qte)
        if (somme) {
          if (!texte) setTitle('')
          if (timers.vivant && !o.discret) tap()
          marquerArrivee(avant.nom)
          changerQuantite(deja, somme)
          retenir(family.id, tape.nom)
          return
        }
      }
      retenir(family.id, tape.nom)
    }
    if (timers.vivant && !o.discret) tap()
    if (!texte) setTitle('')
    marquerArrivee(tache ? t : lireArticle(t).nom)
    const evt = tache ? evenementChoisi : null
    const pourQuand = tache ? echeanceVue : null, sonHeure = tache && texte === undefined ? heureVue : null
    if (echeanceAjout) setEcheanceAjout(null)
    oublierRythme()
    const accesAjout = tache && accesOk && acces.visibilite !== 'famille' ? accesEnvoye : undefined
    // sa catégorie : celle qu'on a choisie, sinon celle que dit son nom (une idée touchée : celle que dit l'idée)
    const categorie = tache ? (texte !== undefined || categorieAjout === undefined ? devinerCategorie(t, categoriesPerso, prenomsEnfants) : categorieAjout) : null
    const choisis = { quiChoisi, accesChoisi, categorieAjout, pourEvt, corrige, dite, echeanceAjout, heureAjout, rythmeAjout }
    if (tache && texte === undefined) oublierChoix()
    // une catégorie regardée qui n'est pas la sienne : on revient à toutes, la nouvelle tâche se voit
    if (tache && categorieFiltre && categorieFiltre !== categorie) setCategorieFiltre(null)
    const tmp = { categorie, echeance: pourQuand, ...(sonHeure ? { heure: sonHeure } : {}), ...(rythmeChoisi ? { repete: rythmeChoisi } : {}), id: `attente-${Date.now()}-${Math.random()}`, family_id: family.id, kind, title: t, done: false, done_by: null, ...(tache ? versAssignes(destinataires) : { assigned_to: null }), created_by: me.id, created_at: new Date().toISOString(), event_id: evt, ...(accesAjout ?? {}), connus: new Set(state.items.map((i) => i.id)) }
    if (timers.vivant && !o.enPlace) nouvelles.current.add(tmp.id)
    if (tache && timers.vivant) setFraiches((l) => [...l, tmp.id])
    // son arrivée ne se joue qu'une fois : redessinée plus tard, la ligne est déjà là
    timers.planifier(() => nouvelles.current.delete(tmp.id), 700)
    // écrit dans le champ : le texte quitte le champ et glisse jusqu'à sa ligne
    if (!texte && champ.current) envolerTexte(champ.current, tache ? t : lireArticle(t).nom, tmp.id)
    modifierAjouts((a) => [...a, tmp])
    if (tache && timers.vivant) {
      setFiltre('toutes')
      ouvrirGroupe(evt)
      setTacheRevelee(tmp.id)
    }
    const pour = tache ? destinataires : null
    const versionEnvoi = versionTitre.current
    const envoyer = () => void fond(
      () => api.addItem(family.id, me.id, kind, t, pour, evt, accesAjout, pourQuand, categorie, rythmeChoisi, sonHeure),
      () => {
        modifierAjouts((a) => a.filter((x) => x.id !== tmp.id))
        if (!texte && versionTitre.current === versionEnvoi) {
          setTitle(brut)
          // Restituer aussi les choix explicites de date, d'heure et de répétition.
          if (tache) (setQuiChoisi(choisis.quiChoisi), setAccesChoisi(choisis.accesChoisi), setCategorieAjout(choisis.categorieAjout), setPourEvt(choisis.pourEvt), setCorrige(choisis.corrige), setDite(choisis.dite), setEcheanceAjout(choisis.echeanceAjout), setHeureAjout(choisis.heureAjout), setRythmeAjout(choisis.rythmeAjout))
        } else if (!texte) toast('La saisie précédente n’a pas été ajoutée.', 'err')
      },
      // enregistrée : la ligne d'attente reste jusqu'à ce que la vraie arrive dans la liste (elle prend sa place et sa
      // clé, sans clignement), et non plus dès la réponse — sinon elle disparaissait, puis la vraie apparaissait
      () => {
        modifierAjouts((a) => a.map((x) => (x.id === tmp.id ? { ...x, ok: true } : x)))
        timers.planifier(() => modifierAjouts((a) => a.filter((x) => x.id !== tmp.id)), 8000)
      },
    )
    if (o.apres) timers.planifier(envoyer, o.apres, true)
    else envoyer()
  }
  const changerQuantite = (i: ListItem, q: string) => {
    if (i.id.startsWith('attente-')) return
    const titre = ecrireArticle({ nom: lireArticle(i.title).nom, qte: q })
    if (timers.vivant) setChanges((c) => ({ ...c, [i.id]: { ...c[i.id], titre } }))
    void fond(
      () => api.renameItem(i.id, titre),
      () => oublier(i.id),
      () => oublierQuandVu(i.id),
    )
  }
  // « Légumes » dans la liste (ajouté ailleurs, ou avant) : on le décompose (Elisa, 21 novembre : « ne mets pas légumes,
  // décompose-les : mes avocats, mes carottes ») : chaque touche ajoute sa ligne, « C'est tout » retire « Légumes ».
  const [decomposes, setDecomposes] = useState<string[]>([])
  const decomposer = (i: ListItem, x: string) => {
    if (i.id.startsWith('attente-')) return
    setDecomposes((d) => (d.includes(i.id) ? d : [...d, i.id]))
    prendre(x)
  }
  // cocher (Elisa, 21 novembre) : le rond se coche, le nom se barre lentement, des confettis jaillissent,
  // puis la ligne se range et part dans « terminées » / le panier. Décocher reste immédiat.
  // Son « Annuler » s'ouvre en haut pendant qu'elle se referme : la liste, dessous, ne bouge presque pas. Avant, elle
  // remontait, puis sautait de 50 px : il s'ouvrait à l'instant où toute la page se refaisait (Elisa, 25 déc.).
  const [barres, setBarres] = useState<string[]>([])
  const [ranges, setRanges] = useState<string[]>([])
  const tachesOccupees = useRef(new Set<string>())
  const validationsEnCours = useRef(new Set<string>())
  // le dernier bandeau « terminée » montré : il reste écrit pendant qu'il se referme
  // (`la` : celles qui y étaient ouvertes la dernière fois)
  const bandeau = useRef<{ montres: [string, AnnulationTache][]; la: Set<string>; ouvert: boolean }>({ montres: [], la: new Set(), ouvert: false })
  const bandeauRendu = useRef(bandeau.current)
  useEffect(() => { bandeau.current = bandeauRendu.current })
  // les cartes de la liste des tâches déjà montrées (les libres, « Pour les événements », une par événement) : une carte
  // qui revient (« Annuler », une tâche ajoutée à un événement) s'ouvre en douceur au lieu d'apparaître d'un coup
  const blocsVus = useRef<Set<string> | null>(null)
  const blocsMontres = useRef<string[]>([])
  useEffect(() => { blocsVus.current = new Set(blocsMontres.current) })
  // celles qu'on vient de finir : dans « Terminées » ou « Dans le panier », leur ligne s'ouvre au lieu d'apparaître d'un coup
  const justeFaites = useRef(new Set<string>())
  // celles qu'« Annuler » vient de rendre : leur ligne s'ouvre au rythme du bandeau qui se referme, la liste ne bouge pas
  const rendues = useRef(new Set<string>())
  const rendre = (id: string) => {
    rendues.current.add(id)
    timers.planifier(() => rendues.current.delete(id), 900)
  }
  const arriveFaite = (l: ListItem[]) => l.length > 0 && l.every((i) => justeFaites.current.has(i.id))
  const nouveauBloc = (k: string) => {
    blocsMontres.current.push(k)
    return !!blocsVus.current && !blocsVus.current.has(k)
  }
  const effacerAnnulation = (id: string, jeton?: symbol) =>
    effacerAnnulationTache(annulations.current, id, () => { if (timers.vivant) actualiserAnnulations(n => n + 1) }, jeton)
  const libererTaches = (ids: readonly string[]) => {
    ids.forEach(id => tachesOccupees.current.delete(id))
    if (timers.vivant) setChanges(c => ({ ...c }))
  }
  const enregistrerEtat = async (i: ListItem) => {
    confirmes.current.delete(i.id)
    try {
      return await fond(() => api.toggleItem(i, me.id), () => oublier(i.id), () => oublierQuandVu(i.id))
    } finally {
      if (tache) libererTaches([i.id])
    }
  }
  const rouvrirTache = (i: ListItem) => {
    if (!verrouillerTaches(tachesOccupees.current, [i.id])) return
    effacerAnnulation(i.id)
    if (timers.vivant) {
      ouvrirGroupe(i.event_id)
      setTacheRevelee(i.id)
      setChanges(c => ({ ...c, [i.id]: { ...c[i.id], done: false } }))
    }
    void enregistrerEtat({ ...i, done: true })
  }
  const ouvrirEditionTache = (i: ListItem) => {
    if (i.id.startsWith('attente-') || tachesOccupees.current.has(i.id) || barres.includes(i.id) || partants.includes(i.id)) return
    tap()
    setTacheEnEdition(i)
    setEditTitre(i.title)
    setEditQui(assignes(i))
    setEditEvt(i.event_id ?? null)
    setEditEcheance(i.echeance ?? null)
    setEditHeure(i.heure ?? null)
    setEditRepete(i.repete ?? null)
    setEditCategorie(categorieTache(i.categorie, categories)?.cle ?? null)
    setEditAcces({ visibilite: accesDe(i), visible_par: i.visible_par ?? [] })
  }
  const enregistrerEditionTache = async () => {
    if (!tacheEnEdition || editionVerrou.current || !editTitre.trim()) return
    const i = tacheEnEdition
    if (tachesOccupees.current.has(i.id)) return
    const titre = editTitre.trim().slice(0, 80)
    if (editQui.some((id) => !members.some((m) => m.id === id))) return toast('Ce proche n’est plus disponible.', 'err')
    if (peutLier && editEvt && !evtDe(editEvt)) return toast('Cet événement n’est plus disponible.', 'err')
    // une tâche privée ou partagée écrite par un autre : on la prend pour soi, sans la renommer ni la relier
    const auteurSeul = !peutModifierTache(i, me.id)
    const reglage = accesOk && peutReglerAcces(i, me.id) ? { visibilite: editAcces.visibilite, visible_par: editAcces.visibilite === 'selection' ? editAcces.visible_par.filter((id) => members.some((m) => m.id === id)) : [] } : null
    const patch = { title: auteurSeul ? i.title : titre, ...versAssignes(editQui), ...(peutLier && !auteurSeul ? { event_id: editEvt } : {}), ...(!auteurSeul && editEcheance !== (i.echeance ?? null) ? { echeance: editEcheance } : {}), ...(!auteurSeul && (editEcheance ? editHeure : null) !== (i.heure ?? null) ? { heure: editEcheance ? editHeure : null } : {}), ...(repeteOk && !auteurSeul && editRepete !== (i.repete ?? null) ? { repete: editRepete } : {}), ...(!auteurSeul && editCategorie !== (i.categorie ?? null) ? { categorie: editCategorie } : {}), ...(reglage ?? {}) }
    if (!verrouillerTaches(tachesOccupees.current, [i.id])) return
    editionVerrou.current = true
    effacerAnnulation(i.id)
    setEditionEnCours(true)
    confirmes.current.delete(i.id)
    setChanges(c => ({ ...c, [i.id]: { ...c[i.id], titre: patch.title, assigned_to: patch.assigned_to, aussi_a: patch.aussi_a, ...(peutLier && !auteurSeul ? { event_id: editEvt } : {}), ...('categorie' in patch ? { categorie: patch.categorie } : {}), ...(reglage ?? {}) } }))
    let ok = false
    try {
      ok = await fond(() => api.updateTask(i.id, seulementChange(i, patch)), () => oublier(i.id), () => oublierQuandVu(i.id))
    } finally {
      editionVerrou.current = false
      libererTaches([i.id])
      if (timers.vivant) setEditionEnCours(false)
    }
    // En cas d’échec le brouillon reste ouvert, et le changement optimiste a été retiré.
    if (ok && timers.vivant) {
      success()
      setTacheEnEdition(null)
      ouvrirGroupe(peutLier && !auteurSeul ? editEvt : i.event_id)
      setTacheRevelee(i.id)
      // repoussée, ou laissée à son jour : elle est en bas, sa partie s'ouvre
      if (dort({ ...i, echeance: editEcheance, repete: editRepete })) setDormantesOuvertes(true)
      if (!i.done && filtre === 'moi' && !tachePourMoi(patch, me.id)) setFiltre('toutes')
    }
  }
  const basculer = (i: ListItem, el?: Element | null) => {
    if (i.id.startsWith('attente-') || barres.includes(i.id) || (tache && (tachesOccupees.current.has(i.id) || partants.includes(i.id)))) return
    const fait = !i.done
    if (!fait) {
      tap()
      if (tache) { rouvrirTache(i); return }
      setChanges((c) => ({ ...c, [i.id]: { ...c[i.id], done: false } }))
      void enregistrerEtat(i)
      return
    }
    if (tache && !verrouillerTaches(tachesOccupees.current, [i.id])) return
    select()
    if (tache) {
      validationsEnCours.current.add(i.id)
      ouvrirGroupe(i.event_id)
    }
    const calme = tache && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const derniere = todo.filter((x) => !x.id.startsWith('attente-') && !barres.includes(x.id) && (x.id === i.id || !tache || !validationsEnCours.current.has(x.id))).length === 1
    // `attente` : sa ligne se referme encore, rien n'est enregistré ; « Annuler » la rend tout de suite
    const proposerAnnuler = (jeton: symbol, annuler: () => void) => {
      annulations.current.set(i.id, { jeton, titre: i.title, suite: repeteOk ? revientDit(i) : null, annuler })
      actualiserAnnulations(n => n + 1)
    }
    const terminer = () => {
      const dejaPropose = annulations.current.has(i.id)
      if (tache) validationsEnCours.current.delete(i.id)
      if (timers.vivant) {
        justeFaites.current.add(i.id)
        timers.planifier(() => justeFaites.current.delete(i.id), 1200)
        setChanges((c) => ({ ...c, [i.id]: { ...c[i.id], done: true } }))
        setBarres((b) => b.filter((x) => x !== i.id))
        setRanges((r) => r.filter((x) => x !== i.id))
      }
      const ecriture = enregistrerEtat(i)
      if (tache && timers.vivant) {
        const jeton = Symbol(i.id)
        proposerAnnuler(jeton, () => {
          if (!effacerAnnulation(i.id, jeton)) return
          tap()
          rendre(i.id)
          void annulerApresValidation(ecriture, () => rouvrirTache(i))
        })
        // (l'anneau tourne depuis qu'il s'est ouvert)
        timers.planifier(() => effacerAnnulation(i.id, jeton), dejaPropose ? REPENTIR - PLI_MS : REPENTIR)
        void ecriture.then(ok => {
          if (!ok) effacerAnnulation(i.id, jeton)
        })
      }
    }
    if (calme) { success(); terminer(); return }
    setBarres((b) => [...b, i.id])
    timers.planifier(() => {
      success()
      // le tout dernier : la grande fête, une seule (Elisa, 25 déc. : « comme si c'était doublé » : la petite partait, puis la
      // grande par-dessus, une seconde plus tard)
      if (derniere) confettis()
      else bravo(el?.firstElementChild ?? el)
    }, 650)
    timers.planifier(() => {
      setRanges((r) => [...r, i.id])
      if (!tache) return
      const jeton = Symbol(i.id)
      proposerAnnuler(jeton, () => {
        if (!effacerAnnulation(i.id, jeton)) return
        tap()
        rendre(i.id)
        timers.annuler(fin)
        validationsEnCours.current.delete(i.id)
        setRanges((r) => r.filter((x) => x !== i.id))
        setBarres((b) => b.filter((x) => x !== i.id))
        libererTaches([i.id])
      })
    }, 1050)
    const fin = timers.planifier(terminer, 1050 + PLI_MS, true)
  }
  // ajouter et retirer se sentent et se voient (Elisa, 21 novembre) : la ligne qui arrive s'éclaire un instant,
  // celle qui part vibre, file vers la gauche et la place se referme
  const [partants, setPartants] = useState<string[]>([])
  /** Sa ligne se replie (cochée ou retirée) : sa carte, si elle était la dernière, se replie avec elle. */
  const quitte = (id: string) => ranges.includes(id) || partants.includes(id)
  /** La dernière de sa carte, sans compter celles qui s'en vont : son trait s'efface avec elles. (Avant, il restait collé au
   *  bord de la carte jusqu'à la fin, comme un double trait, puis tout sautait d'un pixel : Elisa, 25 déc.) */
  const derniereVue = (l: readonly ListItem[], k: number) => l.slice(k + 1).every((x) => quitte(x.id))
  const [arrivees, setArrivees] = useState<string[]>([])
  const marquerArrivee = (nom: string) => {
    if (!timers.vivant) return
    const k = cle(nom)
    setArrivees((a) => [...a.filter((x) => x !== k), k])
    timers.planifier(() => setArrivees((a) => a.filter((x) => x !== k)), 1500)
  }
  /** Retirer, avec « Annuler » et son anneau (Elisa, 17 déc. : « généralise-le un peu partout ») : une ligne se barre à sa
   *  place ; plusieurs d'un coup (« Vider le panier », « Effacer les tâches terminées ») se replient, et une seule ligne dit
   *  combien. On ne retire pour de bon qu'une fois l'anneau vide. */
  const retirerAnime = (ids: string[]) => {
    if (!ids.length || ids.some(id => retraits.has(`article:${id}`) || partants.includes(id))) return
    if (tache) {
      if (ids.some(id => id.startsWith('attente-'))) return
      if (!verrouillerTaches(tachesOccupees.current, ids)) {
        toast('Une tâche est encore en cours de synchronisation.', 'info')
        return
      }
      ids.forEach(id => effacerAnnulation(id))
    }
    choc()
    if (ids.length === 1) {
      const id = ids[0]
      const i = items.find((x) => x.id === id)
      return void retirerSurPlace({
        cle: `article:${id}`,
        nom: !i ? '' : tache ? i.title : lireArticle(i.title).nom,
        faire: async () => {
          if (timers.vivant) {
            setPartants((p) => [...p, id])
            await finDuPli()
          }
          await retirer([id])
          if (timers.vivant) setPartants((p) => p.filter((x) => x !== id))
        },
        annule: () => {
          if (tache) libererTaches([id])
          if (i) marquerArrivee(tache ? i.title : lireArticle(i.title).nom)
        },
      })
    }
    dernierLot.current = tache ? `${ids.length} tâches effacées` : `${ids.length} articles retirés`
    setPartants((p) => [...p, ...ids])
    timers.planifier(() => {
      setChanges((c) => ({ ...c, ...Object.fromEntries(ids.map((id) => [id, { ...c[id], parti: true }])) }))
      setPartants((p) => p.filter((x) => !ids.includes(x)))
    }, PLI_MS)
    retirerPlusTard({
      cle: `lot:${family.id}:${kind}`,
      faire: () => retirer(ids),
      annule: () => {
        if (!timers.vivant) return
        setPartants((p) => p.filter((x) => !ids.includes(x)))
        // (ce qui avait changé sur ces lignes, leur quantité par exemple, reste)
        setChanges((c) => {
          const n = { ...c }
          for (const id of ids) {
            const { parti: _parti, ...reste } = n[id] ?? {}
            if (Object.keys(reste).length) n[id] = reste
            else delete n[id]
          }
          return n
        })
        if (tache) libererTaches(ids)
      },
    })
  }
  const retirer = async (ids: string[]) => {
    const vrais = ids.filter((id) => !id.startsWith('attente-'))
    if (tache) vrais.forEach(id => confirmes.current.delete(id))
    if (timers.vivant) setChanges((c) => ({ ...c, ...Object.fromEntries(vrais.map((id) => [id, { ...c[id], parti: true }])) }))
    try {
      await fond(
        async () => {
          for (const id of vrais) await api.deleteItem(id)
        },
        () => vrais.forEach(oublier),
        () => vrais.forEach(oublierQuandVu),
      )
    } finally {
      if (tache) libererTaches(vrais)
    }
  }

  const [sortants, setSortants] = useState<string[]>([])
  const prendre = (x: string) => {
    if (sortants.includes(x)) return
    select()
    setSortants((o) => [...o, x])
    timers.planifier(() => {
      ajouter(x, { discret: true })
      if (timers.vivant) setSortants((o) => o.filter((y) => y !== x))
    }, 220, true)
  }
  // dans « Tous les rayons », un deuxième toucher enlève l'article ; tout juste ajouté, on attend qu'il ait vraiment sa ligne
  const retiresDuRayon = useRef<Record<string, string>>({})
  const listeVue = useRef(todo)
  listeVue.current = todo
  const retirerDuRayon = (nom: string, essais = 8) => {
    const i = listeVue.current.find((x) => memeArticle(lireArticle(x.title).nom, nom))
    if (i) retiresDuRayon.current[cle(nom)] = i.title
    if (i && !i.id.startsWith('attente-')) return void retirer([i.id])
    if (essais) timers.planifier(() => retirerDuRayon(nom, essais - 1), 250)
  }
  const idee = (x: string, k: string, n = 0) => (
    <button key={k} type="button" onPointerDown={garderLeClavier} onClick={() => prendre(x)} className={`presse ligne-arrive-pop flex min-h-[36px] items-center gap-1 rounded-full bg-doux px-3 text-sous font-semibold text-encre ${sortants.includes(x) ? 'idee-part' : ''}`} style={{ animationDelay: `${n * 30}ms` }}>
      <Plus size={14} strokeWidth={2.8} className="text-teinte" /> {x}
    </button>
  )

  const rythmeDe = (i: ListItem) => (i.repete && i.echeance ? rythmeTache(i.repete, i.repete_origine ?? i.echeance) : null)
  /** Une ligne de la liste : le rond à cocher, le nom, et (courses) la quantité. */
  // dansEvt : la tâche est sous l'en-tête de son événement, on ne le redit pas sur sa ligne
  const ligne = (i: ListItem, dernier: boolean, dansEvt = false) => {
    const who = tache ? null : members.find((m) => m.id === i.assigned_to)
    const pourQui = tache ? assignes(i).map((id) => members.find((m) => m.id === id)).filter((m): m is Member => !!m) : []
    const attente = i.id.startsWith('attente-')
    const occupee = attente || barres.includes(i.id) || tachesOccupees.current.has(i.id) || partants.includes(i.id)
    const art = lireArticle(i.title)
    const evenement = tache && !dansEvt ? evtDe(i.event_id) : undefined
    // courses : qui l'a ajouté (quand ce n'est pas moi), d'un petit visage
    const auteur = !tache && i.created_by && i.created_by !== me.id ? members.find((m) => m.id === i.created_by) : undefined
    const retrait = retraitDe(i)
    if (retrait)
      return (
        <Ligne key={cleDe(i)} retire={`article:${i.id}`} partant={partants.includes(i.id)}>
          <LigneRetiree nom={tache ? i.title : art.nom} retrait={retrait} onPointerDown={garderLeClavier} className={`trait-ligne min-h-[54px] py-1.5 pl-4 pr-3 ${dernier ? 'trait-ligne-fin' : ''}`} />
        </Ligne>
      )
    return (
      <Ligne key={cleDe(i)} retire={`article:${i.id}`} entre={nouvelles.current.has(cleDe(i)) || rendues.current.has(i.id)} avec={rendues.current.has(i.id)} partant={partants.includes(i.id)} range={ranges.includes(i.id)}>
        <Glisser actif={!tache && !editing && !attente} onRetirer={() => retirerAnime([i.id])}>
        <div data-ligne-tache={tache ? '' : undefined} className={`trait-ligne flex items-center bg-carte ${arrivees.includes(cle(tache ? i.title : art.nom)) ? 'ligne-arrive' : ''} ${barres.includes(i.id) ? 'ligne-faite' : ''} ${dernier || evenement || (!tache && !editing && !attente && estVague(art.nom)) ? 'trait-ligne-fin' : ''}`}>
          {/* le gris du toucher s'arrête avant la quantité, avec un peu d'air (Elisa, 21 novembre) */}
          {tache ? (
            <ZonesTache
              titre={i.title}
              occupee={occupee}
              editing={editing}
              cible={i.id === raccourci?.tache ? ligneVisee : undefined}
              visee={i.id === raccourci?.tache}
              hauteur={evenement ? 'min-h-[44px] pt-2' : 'min-h-[54px] py-2'}
              onCocher={(e) => basculer(i, e.currentTarget)}
              onModifier={() => ouvrirEditionTache(i)}
              coche={barres.includes(i.id) ? <span className="coche-saut flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teinte text-white"><Check size={17} strokeWidth={3.2} /></span> : <Coche fait={false} />}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-corps">
                  <span data-nom="" data-titre-ligne={cleDe(i)} className={barres.includes(i.id) ? 'barre-lente' : ''}>{i.title}</span>
                </span>
                {/* son échéance, sous le nom : en pêche quand c'est aujourd'hui ou passé */}
                {/* sa catégorie (Elisa, 21 déc. ; pas quand on ne regarde que celle-là) et son échéance */}
                {(() => {
                  const cat = categorieVue ? null : categorieTache(i.categorie, categories)
                  return (cat || i.echeance) && (
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      {cat && <EtiquetteCategorie c={cat} />}
                      {i.echeance && <Echeance iso={i.echeance} heure={i.heure} rythme={rythmeDe(i)} />}
                    </span>
                  )
                })()}
              </span>
            </ZonesTache>
          ) : (
            <button ref={i.id === raccourci?.tache ? ligneVisee : undefined} onClick={(e) => basculer(i, e.currentTarget)} className={`presse-ligne flex min-w-0 flex-1 items-center gap-3 pl-4 pr-3 text-left ${evenement ? 'min-h-[44px] pb-0 pt-2' : 'min-h-[54px] py-2'} ${i.id === raccourci?.tache ? 'focus:bg-teinte-doux' : ''} ${!tache && !editing ? 'rounded-r-[16px]' : ''}`} aria-label={`Cocher ${i.title}${auteur ? `, ajouté par ${auteur.display_name}` : ''}`}>
              {barres.includes(i.id) ? <span className="coche-saut flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teinte text-white"><Check size={17} strokeWidth={3.2} /></span> : <Coche fait={false} />}
              {/* son icône, comme dans le mode courses : maintenant chaque article a la sienne (Elisa, 23 déc.) */}
              {!tache && <span className="relative -mx-0.5 shrink-0"><IconeArticle tout nom={art.nom} taille={34} />{auteur && <span className="absolute -bottom-1 -right-1.5 rounded-full shadow-[0_0_0_2px_#fff]" aria-hidden="true"><Avatar m={auteur} size={18} /></span>}</span>}
              <span className="min-w-0 flex-1">
                {/* (un long mot se coupe avec un tiret, à la française, plutôt que de passer sous la tête d'à côté) */}
                <span className="block text-corps hyphens-auto"><span data-nom="" data-titre-ligne={cleDe(i)} className={barres.includes(i.id) ? 'barre-lente' : ''}>{tache ? i.title : art.nom}</span></span>
                {/* un article qui contient l'allergie de quelqu'un : on le dit, avec son prénom (Elisa, 25 déc.) */}
                {!tache && !barres.includes(i.id) && allergieArticle(art.nom, cuisine.prefs) && <span className="mt-0.5 flex items-start gap-1 text-note font-bold leading-snug text-[#B03A2E]"><TriangleAlert size={13} strokeWidth={2.6} className="mt-[3px] shrink-0" aria-hidden="true" />{allergieArticle(art.nom, cuisine.prefs)}</span>}
                {!tache && !editing && estVague(art.nom) && <span className="mt-0.5 block text-note font-semibold text-peche-fonce">{decomposes.includes(i.id) ? 'D’autres ?' : 'Lesquels ?'}</span>}
              </span>
              {who && <Avatar m={who} size={28} />}
            </button>
          )}
          {/* au bout de la tâche (Elisa, 14 déc.) : le cadenas gris d'une tâche privée, la maison, ou les têtes des personnes
              concernées ; on le touche, tout le monde est nommé, avec la date limite */}
          {tache && !attente && !editing && (
            <button type="button" onClick={() => (tap(), setQuiConcerne(i.id))} className="presse flex min-h-11 shrink-0 items-center self-stretch pl-1 pr-3.5" aria-label={`Qui est concerné par ${i.title} : ${[pourQui.length ? `pour ${pourQui.map((m) => m.display_name).join(', ')}` : '', accesDit(i, nomDe)].filter(Boolean).join(', ')}`}>
              <SigneTache pour={pourQui} voient={voientTache(i)} acces={accesDe(i)} />
            </button>
          )}
          {/* « Légumes » n'a pas de quantité : on le décompose */}
          {/* (la même dès le premier instant, avant que le serveur réponde : la ligne changeait de hauteur) */}
          {!tache && !editing && !estVague(art.nom) && <Quantite attente={attente} qte={art.qte} nom={art.nom} onChange={(q) => changerQuantite(i, q)} />}
          {editing && tache && !attente && (
            <button type="button" disabled={occupee} onClick={() => ouvrirEditionTache(i)} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-teinte-fonce" aria-label={`Modifier ${i.title}`}>
              <Pencil size={18} strokeWidth={2.2} />
            </button>
          )}
          {editing && !attente && (!tache || peutModifierTache(i, me.id)) && (
            <button disabled={tache && occupee} onClick={() => retirerAnime([i.id])} className="presse mr-2 flex min-h-11 items-center rounded-full bg-rouge/10 px-3 text-note font-semibold text-rouge" aria-label={`Retirer ${i.title}`}>
              Retirer
            </button>
          )}
        </div>
        </Glisser>
        {evenement && (
          // juste sous le nom de la tâche, sans grand vide entre les deux (Elisa, 30 nov.)
          <div className={`trait-ligne pl-[49px] pr-3 pb-1.5 ${dernier ? 'trait-ligne-fin' : ''}`}>
            <button type="button" className="presse flex min-h-8 max-w-full items-center gap-1.5 rounded-lg px-1 text-left text-note font-semibold text-teinte-fonce" onClick={() => (tap(), onEvenement(evenement))} aria-label={`Ouvrir ${titreCalendrier(evenement)} depuis cette tâche`}>
              <EventIcon event={evenement} size={17} />
              <span className="min-w-0 wrap-break-word">{titreCalendrier(evenement)} · {jourCourt(nextOccurrence(evenement))}</span>
              <ChevronRight size={15} className="shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}
        {!tache && !editing && !attente && estVague(art.nom) && (
          <div className={`no-bar flex gap-1.5 trait-ligne overflow-x-auto pb-2.5 pl-[54px] pr-4 ${dernier ? 'trait-ligne-fin' : ''}`} role="group" aria-label={`Préciser ${art.nom}`}>
            {/* en premier, bien visible : on a pris ce qu'il fallait, « Légumes » s'en va */}
            {decomposes.includes(i.id) && (
              <button type="button" onClick={() => (select(), retirerAnime([i.id]))} className="presse anim-pop flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-teinte px-3 text-note font-bold text-white" aria-label={`C’est tout, retirer ${art.nom}`}>
                <Check size={14} strokeWidth={3.2} /> C’est tout
              </button>
            )}
            {(precisions(art.nom) ?? []).filter((x, n, t) => iconeDe(x) && t.findIndex((y) => iconeDe(y) === iconeDe(x)) === n && !todo.some((j) => memeArticle(lireArticle(j.title).nom, x))).map((x, n) => (
              <button key={x} type="button" onClick={() => decomposer(i, x)} aria-label={`Ajouter ${x}`} className={`presse ligne-arrive-pop flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-doux pl-1.5 pr-3 text-note font-semibold text-encre ${sortants.includes(x) ? 'idee-part' : ''}`} style={{ animationDelay: `${n * 30}ms` }}>
                <IconeArticle nom={x} taille={26} className="-my-1" /> {x}
              </button>
            ))}
          </div>
        )}
      </Ligne>
    )
  }

  // plusieurs retirés d'un coup : une seule ligne, là où on les a retirés (le panier en bas, les tâches en haut)
  const bandeLot = (
    <Repli depart ferme={lot?.phase !== 'attend'}>
      {(lot || dernierLot.current) && (
        <div className="groupe mx-4 mt-3 flex min-h-[52px] items-center gap-2.5 px-3.5 shadow-carte">
          <Trash2 size={16} strokeWidth={2.4} className="shrink-0 text-brume" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-note font-semibold text-brume">{dernierLot.current}</span>
          <BoutonAnnuler key={lot?.n ?? 0} dit={dernierLot.current} duree={lot?.duree ?? REPENTIR} disabled={lot?.phase !== 'attend'} onPointerDown={garderLeClavier} onClick={() => void reprendre(`lot:${family.id}:${kind}`)} className="-mr-1.5" />
        </div>
      )}
    </Repli>
  )
  // le menu du « + » (Elisa, 27 déc.) : il s'ouvre aussi quand on touche le champ vide, et s'efface à la première lettre
  const [plus, setPlus] = useState(false)
  const zonePlus = useRef<HTMLDivElement>(null)
  useEffect(() => setPlus(false), [title, dicte, actif])
  const aides = { rayons: () => setTousRayons(true), suggestions: () => setSuggestionsOuvertes((on) => !on), historique: () => setHisto('recents'), depliees: suggestionsOuvertes }
  const premiereSaisie = items.length === 0 && !title.trim() && !dicte && !suggestionsOuvertes
  return (
    <>
      {/* l'onglet « Repas » : les repas de la semaine, ici même ; la fiche d'un plat et la liste de courses sont celles
          de ce volet (les ingrédients de la semaine y partent, et on va les voir arriver) */}
      {repas && (
        <div className="px-4">
          <MenusSemaine
            demande={raccourci?.seg === 'repas' ? raccourci : undefined}
            ouvrirRecette={(r, pour) => (setRecette(r), setPourRecette(pour))}
            onCourses={(articles) => {
              success()
              onVoirCourses?.()
              ajouterLot(articles)
            }}
          />
          {/* un peu d'air au-dessus de la barre des onglets */}
          <div aria-hidden="true" className="h-8" />
        </div>
      )}
      <div className={repas ? 'hidden' : 'contents'}>
      {/* (le rappel « Repas de la semaine » est parti, Elisa, 15 déc. : l'onglet « Repas » est juste au-dessus) */}
      <CarteOrganiser entete={{
        scene: kind,
        titre: tache ? 'Qui fait quoi ?' : 'Qu’est-ce qu’il nous manque ?',
        description: tache ? 'Note une tâche et choisis qui s’en occupe.' : 'Écris ou dicte ta liste. En magasin, chacun peut cocher les articles.',
        compact: !tache,
        replie: !premiereSaisie,
      }} devant={plus}>
        {/* (le titre se déplie pendant que l'illustration se replie : le champ ne saute plus à la première lettre) ; aux courses, le
            champ le dit lui-même */}
        {tache && <div className="grid transition-[grid-template-rows,opacity] duration-[400ms] ease-[cubic-bezier(0.3,0.05,0.2,1)] motion-reduce:transition-none" style={{ gridTemplateRows: premiereSaisie ? '0fr' : '1fr', opacity: premiereSaisie ? 0 : 1 }}>
          <label htmlFor={`organiser-saisie-${kind}`} className="block min-h-0 overflow-hidden px-0.5 text-corps font-extrabold"><span className="block pb-2">{titreSaisie}</span></label>
        </div>}
        <div ref={zonePlus} className="relative">
        <form
          className="flex min-h-11 items-center gap-2 rounded-[14px] bg-doux pl-3 pr-1 transition-shadow focus-within:shadow-[0_0_0_2px_rgba(112,80,213,0.35)]"
          onSubmit={(e) => {
            e.preventDefault()
            ajouter()
          }}
        >
          {tache ? <label htmlFor={`organiser-saisie-${kind}`} aria-hidden="true" className="-ml-3 -mr-2 grid h-12 w-11 shrink-0 cursor-text place-items-center">
            {premiereSaisie ? <Plus size={21} className="text-teinte" /> : <Art name="picto-missions" size={26} />}
          </label> : <BoutonPlus ouvert={plus} onToucher={() => setPlus((x) => !x)} />}
          <input
            ref={champ}
            id={`organiser-saisie-${kind}`}
            className="h-12 min-w-0 flex-1 bg-transparent px-0.5 text-corps font-semibold outline-hidden placeholder:font-normal placeholder:text-brume"
            placeholder={dicte === 'ecoute' ? 'J’écoute…' : premiereSaisie || !tache ? titreSaisie : 'Appeler Mamie lundi'}
            // une phrase entière tient dans le champ (son nom, lui, reste court : 80 lettres)
            maxLength={tache ? 140 : 80}
            // Entrée ajoute et garde le clavier pour la suite ; champ vide : le clavier se ferme
            enterKeyHint="next"
            // les courses : pas de suggestions d'iOS (parfois en anglais) au-dessus du clavier, ce sont celles de Nidoo
            {...(tache ? {} : { 'aria-label': titreSaisie, onClick: () => { if (!title && !dicte) setPlus(true) }, autoCorrect: 'off', spellCheck: false, autoComplete: 'off', name: 'nidoo-article' })}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              setSecoue(0)
            }}
            // (dictée au micro du clavier : on la range en quittant le champ)
            onBlur={() => { if (dicte === 'clavier') rangerLaDictee() }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !title.trim()) {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }}
          />
          {title.trim() && (tache || dicte !== 'ecoute') && (
            <button type="submit" onPointerDown={garderLeClavier} aria-label={lienTape ? 'Lire' : 'Ajouter'} className="presse anim-pop grid min-h-10 shrink-0 place-items-center rounded-full bg-teinte px-3 text-sous font-semibold text-white max-[380px]:w-10 max-[380px]:px-0">
              {/* sur un petit écran, une coche : ce qu'on écrit garde sa place à côté du micro */}
              <span className="max-[380px]:hidden">{lienTape ? 'Lire' : 'Ajouter'}</span>
              <Check size={19} strokeWidth={3} aria-hidden="true" className="hidden max-[380px]:block" />
            </button>
          )}
          {/* dicter sa liste (la revue des courses, 30 nov.) */}
          {/* le micro, pour les courses comme pour les tâches (Elisa, 30 nov.) */}
          {/* il reste là quand un mot est écrit : on continue sa phrase (l'audit du 28 déc.). Si c'est le clavier qui dicte, il a
              déjà le sien */}
          {(!title.trim() || dicte === 'ecoute' || !!Dictee()) && (
            <button
              type="button"
              onPointerDown={garderLeClavier}
              onClick={dicter}
              aria-label={dicte === 'ecoute' ? 'Arrêter la dictée' : tache ? 'Dicter une tâche' : 'Dicter des articles'}
              aria-pressed={dicte === 'ecoute'}
              // le micro en service se voit (Elisa, 14 déc. : « il faut qu'il s'anime, par exemple avec un contour violet ») :
              // plein et violet quand il écoute, cerclé de violet quand c'est le clavier qui dicte ; son halo bat
              className={`presse anim-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${dicte === 'ecoute' ? 'micro-actif bg-teinte text-white' : dicte === 'clavier' ? 'micro-actif bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_2px_#6840cc]' : 'text-teinte-fonce'}`}
            >
              <Mic size={20} strokeWidth={2.4} />
            </button>
          )}

        </form>
        {!tache && <MenuPlus ouvert={plus} zone={zonePlus} onFermer={() => setPlus(false)} onImporter={() => setLienImport({})} onRecettes={() => setToutesRecettes(true)} aides={aides} />}
        </div>
        {/* « Dis-moi… » plutôt que « Touche le micro » (Elisa, 14 déc. : on vient de le toucher). Dans l'appli iPhone, c'est
            encore le micro du clavier qui écoute : on le précise, en plus discret, tant que c'est vrai. */}
        <Etage ouvert={dicte === 'clavier' || dicte === 'ecoute'}>
          <p className="mt-3 flex items-start gap-2 px-1 text-note font-semibold text-teinte-fonce" role="status">
            <Mic size={15} strokeWidth={2.6} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              {tache ? 'Dis-moi la tâche que tu veux ajouter' : 'Dis-moi ce qu’il faut acheter'}
              {dicte === 'clavier' && <span className="font-medium text-brume"> · avec le micro du clavier, en bas à droite</span>}
            </span>
            <button type="button" onPointerDown={garderLeClavier} onClick={() => (tap(), dicte === 'ecoute' ? ecoute.current?.stop() : setDicte(null))} aria-label={dicte === 'ecoute' ? 'Arrêter la dictée' : 'Fermer l’aide de la dictée'} className="presse -my-2 -mr-1 flex h-9 w-9 shrink-0 items-center justify-center text-brume">
              <X size={15} strokeWidth={2.6} />
            </button>
          </p>
        </Etage>
        {/* « samedi 20 juin », et c'est un dimanche : on le dit (le reste se lit au bout des lignes, dessous) */}
        {phrase?.pasLe && jourLu && <Compris className="mt-3 px-1" texte={phraseComprise({ ...phrase, jour: jourLu, repete: null, qui: [] }, () => '', 'tache')} onPointerDown={garderLeClavier} onAnnuler={annulerLaPhrase} />}
        <Etage ouvert={!!saisie && !lesquels?.length && dicte !== 'clavier'}>
          {saisies ? <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-note font-semibold text-teinte-fonce">
            {saisies.slice(0, 5).map((x, n) => (
              <span key={`${n}-${x.nom}`} className="flex items-center gap-1.5">
                <IconeArticle nom={x.nom} taille={26} />
                {x.nom}
                {x.qte && <span className="shrink-0 whitespace-nowrap rounded-full bg-teinte-doux px-2 py-0.5">{x.qte}</span>}
              </span>
            ))}
            {saisies.length > 5 && <span className="font-medium text-brume">+ {saisies.length - 5}</span>}
          </p> : saisie && <p className="mt-3 flex items-center gap-1.5 px-1 text-note font-semibold text-teinte-fonce">
            {/* l'icône de l'article lui-même : on voit tout de suite s'il a bien compris (Elisa, 23 déc.) */}
            <IconeArticle nom={saisie.nom} taille={26} />
            {saisie.nom}
            {saisie.qte && <span className="shrink-0 whitespace-nowrap rounded-full bg-teinte-doux px-2 py-0.5">{saisie.qte}</span>}
            <span className="font-medium text-brume">· {rayonDe(saisie.nom).label}</span>
          </p>}
        </Etage>
        <Etage ouvert={!!lesquels}>{lesquels && (
          <div className="mt-3">
            <p key={secoue} className={`mb-1.5 px-1 text-note font-semibold ${secoue ? 'adieu text-peche-fonce' : 'text-brume'}`}>{secoue ? 'Lesquels ? Touche ceux qu’il te faut' : 'Lesquels ?'}</p>
            <div className="flex flex-wrap gap-1.5">
              {lesquels.map((x, n) => (
                <button key={x} type="button" onPointerDown={garderLeClavier} onClick={() => prendre(x)} className={`presse ligne-arrive-pop flex min-h-9 items-center gap-1.5 rounded-full bg-doux pl-1.5 pr-3 text-sous font-semibold text-encre ${sortants.includes(x) ? 'idee-part' : ''}`} style={{ animationDelay: `${n * 30}ms` }}>
                  <IconeArticle nom={x} taille={28} className="-my-1" /> {x}
                </button>
              ))}
            </div>
          </div>
        )}</Etage>
        <Etage ouvert={!!(!tache && lienDans(title))}>{!tache && lienDans(title) && (
          <button type="button" onPointerDown={garderLeClavier} onClick={() => { select(); const u = lienDans(title); setTitle(''); if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); setLienImport({ url: u ?? undefined }) }} className="presse mt-3 flex w-full items-center gap-3 rounded-[18px] bg-[#E6F3F1] p-2.5 pr-3 text-left">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-carte text-[#2E7D73] shadow-carte" aria-hidden="true"><Link2 size={21} strokeWidth={2.3} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sous font-bold text-encre">Lire ce lien</span>
              <span className="block text-note text-[#2B6B63]">Recherche des ingrédients de la recette ou de la vidéo…</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-[#2B6B63]" />
          </button>
        )}</Etage>
        <Etage ouvert={!!recetteTapee}>{recetteTapee && (
          <button type="button" onPointerDown={garderLeClavier} onClick={() => (select(), setRecette(recetteTapee))} className="presse mt-3 flex w-full items-center gap-3 rounded-[18px] bg-peche-doux p-2.5 pr-3 text-left">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-carte text-[24px] shadow-carte" aria-hidden="true">{recetteTapee.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sous font-bold text-encre">Recette : {recetteTapee.nom}</span>
              <span className="block text-note text-peche-fonce">Tous les ingrédients, aux bonnes quantités pour la famille</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-peche-fonce" />
          </button>
        )}</Etage>
        {/* courses (Elisa, 21 novembre : « plus réfléchi ») : plus d'onglets dans l'onglet. Des tuiles à toucher, ce qui
            va avec la liste d'abord (« avec riz »), puis ce qu'on prend souvent ; « Recettes › » à part ; et une seule
            idée de repas, celle que la liste permet presque. Liste longue : une rangée de tuiles, la liste reste proche. */}
        {/* pendant qu'on écrit, les suggestions se replient en glissant (la liste dessous ne saute plus) */}
        {!tache && (
          <Volet ouvert={!title.trim()} deborde={14}>
            <div className="pt-1">
              {/* Rayons, Suggestions, Historique : de simples mots gris (Elisa, 27 déc.) ; les recettes sont dans le « + » */}
              <div className="-mb-2"><MotsGris aides={aides} /></div>
              <Volet ouvert={!!reprise}>{reprise && (
                <div key={reprise.k} className="anim-fondu mt-2.5 flex min-h-[60px] items-center gap-3 rounded-[18px] bg-teinte-doux py-2 pl-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-carte" aria-hidden="true"><IconeArticle nom={reprise.nom} taille={30} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sous font-bold text-encre">{reprise.nom}</span>
                    <span className="block text-note text-teinte-fonce">D’habitude, {direRythme(reprise.tous)}</span>
                  </span>
                  <button type="button" onPointerDown={garderLeClavier} onClick={() => prendre(reprise.nom)} aria-label={`Ajouter ${reprise.nom}`} className="presse flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-teinte pl-2.5 pr-3.5 text-note font-bold text-white max-[360px]:px-2.5"><Plus size={15} strokeWidth={2.8} aria-hidden="true" /> <span className="max-[360px]:hidden">Ajouter</span></button>
                  <button type="button" onClick={() => (tap(), pasMaintenant(family.id, reprise, ceJour), setRemises((x) => x + 1))} aria-label="Pas maintenant" className="presse -ml-2 grid h-11 w-11 shrink-0 place-items-center text-brume"><X size={17} strokeWidth={2.6} /></button>
                </div>
              )}</Volet>
              <Volet ouvert={ideeSiri && !reprise}><IdeeSiri onOuvrir={() => (montrerSiri(), rangerSiri())} onFermer={rangerSiri} /></Volet>
              <Volet ouvert={suggestionsOuvertes} guider="contenu">
              <div id="course-suggestions" className="pt-2">
                {tuiles.length > 0 && (
                  <div className="grid grid-cols-4 gap-1.5" aria-label="Suggestions à ajouter">
                    {tuiles.map((t, n) => (
                      <button key={t} type="button" onPointerDown={garderLeClavier} onClick={() => prendre(t)} aria-label={`Ajouter ${t}`}
                        className={`presse ligne-arrive-pop relative flex min-h-[78px] min-w-0 flex-col items-center justify-center rounded-[16px] bg-doux px-0.5 pb-1.5 pt-1.5 text-center ${sortants.includes(t) ? 'idee-part' : ''}`} style={{ animationDelay: `${n * 30}ms` }}>
                        <IconeArticle nom={t} taille={42} className="-my-0.5" />
                        <span className={`mt-1 line-clamp-2 w-full pb-0.5 hyphens-auto wrap-break-word font-semibold leading-[1.15] text-encre max-[380px]:text-[11px] max-[380px]:tracking-[-0.02em] ${t.split(/[\s-]/).some((x) => x.length > 9) ? 'text-[11.5px] tracking-[-0.03em]' : 'text-[12px]'}`} lang={langue()}>{t}</span>
                        <span className="absolute right-1 top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-carte text-teinte" aria-hidden="true"><Plus size={11} strokeWidth={3.2} /></span>
                      </button>
                    ))}
                  </div>
                )}
                {ideeRepas && (
                  <button type="button" onPointerDown={garderLeClavier} onClick={() => (select(), setRecette(ideeRepas.r))} className="presse anim-entre mt-2 flex w-full items-center gap-2.5 rounded-[16px] bg-[#FFF5EF] p-2 pr-3 text-left">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-carte text-[20px]" aria-hidden="true">{ideeRepas.r.emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sous font-bold text-encre">{ideeRepas.r.nom}</span>
                      <span className="block truncate text-note tracking-[-0.2px] text-peche-fonce">{ideeRepas.texte}</span>
                    </span>
                    <ChevronRight size={17} className="shrink-0 text-peche-fonce" />
                  </button>
                )}
                {!tuiles.length && !ideeRepas && <p className="px-1 py-2 text-note text-brume">Tes suggestions apparaîtront ici au fil de tes achats.</p>}
              </div>
              </Volet>
            </div>
          </Volet>
        )}
        {tache && (
          // une phrase suffit : tout est déjà rempli au bout des lignes, on déplie celle qu'on veut changer (Elisa, 25 déc. :
          // « il y a trop de choses d'un coup »)
          <Volet ouvert={!!title.trim()} deborde={14}>
            <div className="mt-2.5 px-1">
              <QuestionsTache ajout fini={!title.trim()} moi={me.id} members={members} categories={categories} evenements={aVenir} regleAcces={accesOk} peutLier={peutLier} peutRepeter={repeteOk}
                restreinte={!!accesChoisi && accesOk && acces.visibilite !== 'famille'}
                qui={destinataires} onQui={(ids) => {
                  // « moi » n'était que deviné : toucher Papa le donne à Papa, pas à nous deux
                  const autres = ids.filter((id) => id !== me.id)
                  setQuiChoisi(!quiChoisi && !phrase?.qui.length && devinesMoi && autres.length ? autres : ids)
                }}
                acces={acces} onAcces={setAccesChoisi}
                categorie={categorieVoulue} devinee={categorieAjout === undefined && !!categorieLue} onCategorie={setCategorieAjout}
                // (enlever son jour enlève son rythme : il part de là)
                echeance={echeanceVue} onEcheance={(v) => { setCorrige((c) => ({ ...c, jour: true, ...(v ? {} : { rythme: true }) })); setEcheanceAjout(v); if (!v) (setRythmeAjout(null), setHeureAjout(null)); else if (heureLue) setHeureAjout(heureLue) }}
                heure={heureVue} onHeure={(h) => { if (!jourLu && !echeanceAjout) setEcheanceAjout(echeanceVue); setCorrige((c) => ({ ...c, heure: true })); setHeureAjout(h) }}
                // « Jamais » après « tous les lundis » : le jour lu reste, elle ne revient pas
                repete={rythmeVu} onRepete={(r) => { setCorrige((c) => ({ ...c, rythme: true })); setRythmeAjout(r) }}
                evenement={evenementChoisi} onEvenement={(id) => { setCorrige((c) => ({ ...c, evt: true })); setPourEvt(id) }}
                textePlein={jourLu || rythmeLu || heureLue ? annulerLaPhrase : undefined} />
            </div>
          </Volet>
        )}
      </CarteOrganiser>
      {!tache && items.length === 0 && !title.trim() && (
        <button type="button" onClick={() => (tap(), setLienImport({}))} className="presse mx-auto mt-2 flex min-h-11 items-center justify-center gap-2 px-4 text-sous font-semibold text-teinte-fonce">
          <Paperclip size={17} className="shrink-0" aria-hidden="true" /> Importer une recette
        </button>
      )}

      {/* à faire : les filtres dans un contrôle segmenté façon iOS, puis le nom de la liste et « ⋯ » (Modifier, effacer
          les terminées) (Elisa, 30 nov.) */}
      {tache && items.length > 0 && (() => {
        const pourMoi = todo.filter((i) => tachePourMoi(i, me.id)).length
        const options = async () => {
          tap()
          const affichables = todo.filter(familial) // une feuille imprimée se voit : sans ce qui est privé
          const actions = [...(!rienAModifier ? [{ label: 'Modifier les tâches' }] : []), { label: 'Gérer les catégories' }, ...(affichables.length ? [{ label: 'Imprimer ou envoyer en PDF' }] : []), ...(done.length ? [{ label: 'Effacer les tâches terminées', destructive: true }] : [])]
          const i = await choisir({ title: 'La liste', actions })
          const quoi = actions[i]?.label
          if (quoi === 'Modifier les tâches') setEditing(true)
          else if (quoi === 'Gérer les catégories') setGererCategories(true)
          else if (quoi === 'Imprimer ou envoyer en PDF') void exporterTaches(affichables)
          else if (quoi === 'Effacer les tâches terminées') retirerAnime(done.filter((d) => peutModifierTache(d, me.id)).map((d) => d.id))
        }
        return (
          <div className="mx-4 mt-3">
            <div onPointerDown={e => { if (document.activeElement === champ.current) garderLeClavier(e) }}>
            {/* le même second rang que l'agenda (À venir, Calendrier…) : deux barres grises l'une sous l'autre se
                confondaient (21 déc.) */}
            <VuesSoulignees nom="Filtrer les tâches"
              value={filtre as 'toutes' | 'moi' | 'terminees'}
              onChange={(v) => { setTacheRevelee(null); setFiltre(v) }}
              options={[
                // les nombres changent sous les yeux quand on coche (Elisa, 4 déc. : les micro-interactions)
                // Même compteur que les autres filtres, sur toutes les tâches en cours (avant pagination).
                { key: 'toutes', label: <>En cours{'\u00a0'}·{'\u00a0'}<Nombre n={todo.length} /></> },
                { key: 'moi', label: <>Pour moi{'\u00a0'}·{'\u00a0'}<Nombre n={pourMoi} /></> },
                { key: 'terminees', label: <>Terminées{'\u00a0'}·{'\u00a0'}<Nombre n={done.length} /></> },
              ]}
            />
            </div>
            {/* les catégories (Elisa, 21 déc. : « crée les miennes avec filtre ») : seulement quand trier sert à quelque
                chose, au moins deux catégories dans la liste (ou un filtre en cours, pour pouvoir revenir à « Toutes ») */}
            {(categoriesIci.length > 1 || !!categorieVue) && (
              <FiltreCategories utilisees={categoriesIci} total={choisiesSansCategorie.filter((i) => !retraitDe(i)).length} valeur={categorieVue?.cle ?? null} onChange={(c) => { setTacheRevelee(null); setCategorieFiltre(c) }} onPointerDown={e => { if (document.activeElement === champ.current) garderLeClavier(e) }} />
            )}
            <div className="mt-2 flex min-h-11 items-center justify-between pl-1">
              <h2 className="flex items-center gap-1.5 text-note font-semibold text-brume">{categorieVue ? <><ImageCategorie emoji={categorieVue.emoji} taille={30} /> {categorieVue.nom}</> : filtre === 'terminees' ? 'Tâches terminées' : filtre === 'moi' ? 'Mes tâches' : 'Toute la maison'}</h2>
              {editing ? (
                <button onClick={() => (tap(), setEditing(false))} aria-pressed className="presse anim-pop flex min-h-9 items-center rounded-full bg-teinte px-3.5 text-sous font-bold text-white">
                  OK
                </button>
              ) : (
                // (toujours là : on y gère aussi les catégories)
                <button onClick={() => void options()} aria-label="Options de la liste" className="presse -mr-1.5 flex h-11 w-11 items-center justify-center rounded-full text-teinte-fonce">
                  <Ellipsis size={21} strokeWidth={2.4} />
                </button>
              )}
            </div>
          </div>
        )
      })()}

      {gererCategories && <CategoriesSheet onClose={() => setGererCategories(false)} />}

      {/* la tâche cochée, barrée, et « Annuler » : elle glisse en place et repart de même (il arrivait d'un coup et poussait la liste,
          Elisa, 14 déc. : « pas fluide ») ; en partant, il garde son texte le temps de se refermer */}
      {tache && (() => {
        const ouverts = annulations.current
        // (plusieurs à la suite : chacune s'ouvre et se referme dans la même carte)
        const avant = bandeau.current
        const deja = avant.ouvert ? avant.montres : []
        const montres = ouverts.size ? [...deja.map(([id, a]) => [id, ouverts.get(id) ?? a] as [string, AnnulationTache]), ...[...ouverts].filter(([id]) => !deja.some(([x]) => x === id))] : avant.montres
        const la = ouverts.size ? new Set(ouverts.keys()) : avant.la
        bandeauRendu.current = { montres, la, ouvert: ouverts.size > 0 }
        const premiere = montres.findIndex(([id]) => la.has(id))
        return (
          // (toujours coupé : sur l'iPhone, la carte « Annuler » finissait cachée sous la tâche suivante, Elisa, 21 déc.)
          <Pli className="mt-0.5" coupe avec ferme={!ouverts.size}>
            <div className="py-1">
            <div className="groupe mx-4 overflow-hidden shadow-carte" aria-hidden={!ouverts.size || undefined}>
              {montres.map(([id, a], k) => (
                <Ligne key={id} avec entre={avant.ouvert} range={!la.has(id)}>
                <div className={`flex min-h-[52px] items-center gap-2 px-3.5 ${k > premiere ? 'border-t border-trait' : ''}`}>
                  <Check size={15} strokeWidth={2.5} className="shrink-0 text-vert-fonce" aria-hidden="true" />
                  <span className="min-w-0 flex-1 py-1.5 text-note font-semibold text-brume">
                    <span className="block truncate"><span className="trait-tire">{a.titre}</span></span>
                    {/* elle se répète : quand on la reverra, sous son nom */}
                    {a.suite && <span className="flex items-center gap-1 text-encre"><Repeat size={12} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />{a.suite.replace(/^./, (c) => c.toUpperCase())}</span>}
                  </span>
                  <BoutonAnnuler dit={`${a.titre} : terminée${a.suite ? `, ${a.suite}` : ''}`} duree={REPENTIR} disabled={!ouverts.has(id)} onPointerDown={garderLeClavier} onClick={a.annuler} className="-mr-1.5" />
                </div>
                </Ligne>
              ))}
            </div>
            </div>
          </Pli>
        )
      })()}

      {tache && bandeLot}

      {/* courses : où on en est (« 8 articles sur 21 · 38 % »), le mode courses pour le magasin, et « Modifier » */}
      {!tache && items.length > 0 && (() => {
        // (un article compte dès que sa ligne s'en va, pas une demi-seconde après)
        const total = todo.length + done.length
        const pris = done.length + todo.filter((i) => ranges.includes(i.id)).length
        const tout = pris === total
        const pct = total ? Math.round((pris / total) * 100) : 0
        return (
          // une seule carte, comme le budget (Elisa, 28 déc. : « on peut fusionner avec le haut ») : où on en est, puis les rayons
          <div className="groupe mx-4 mt-3 overflow-hidden shadow-carte">
            <div className="px-3.5 pb-1.5 pt-3.5">
            <div className="flex min-h-10 items-center justify-between gap-3">
              <div className="min-w-0"><h2 className="font-rond text-titre3 hyphens-auto">Liste de courses</h2><EstimeListe titres={todo.filter((i) => !ranges.includes(i.id)).map((i) => i.title)} /></div>
              {/* (tout est pris : le bouton s'efface à sa place, la carte ne change pas de hauteur) */}
              <button onClick={() => (tap(), setEnMagasin(true))} disabled={tout} aria-hidden={tout || undefined} className="presse cible bouton-efface flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-teinte px-3.5 text-note font-bold text-white">
                <ShoppingCart size={15} strokeWidth={2.6} aria-hidden="true" /> Mode courses
              </button>
            </div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-remplissage" role="progressbar" aria-label="Avancement des courses" aria-valuemin={0} aria-valuemax={total} aria-valuenow={pris}>
              <div className="h-full rounded-full bg-teinte transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex min-h-11 items-center justify-between gap-3">
              <p className={`min-w-0 flex-1 truncate text-note font-semibold text-brume transition-opacity ${rien ? 'opacity-0' : ''}`} role="status">
                {tout ? 'Tout est dans le panier · 100 %' : pris ? <><Nombre n={pris} /> article{pris > 1 ? 's' : ''} sur {total}<span className="max-[359px]:hidden"> · {pct} %</span></> : <>{total} article{total > 1 ? 's' : ''}<span className="max-[359px]:hidden"> à acheter</span></>}
              </p>
              {/* la liste en PDF, à imprimer ou à envoyer (Elisa, 24 déc.) */}
              {!tout && !editing && !rien && (
                <button type="button" disabled={pdf} onClick={() => void exporterCourses()} aria-label="Exporter la liste en PDF" data-vit="" className="presse cible flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce disabled:opacity-60">
                  <FileDown size={15} strokeWidth={2.6} aria-hidden="true" /> PDF
                </button>
              )}
              <button
                onClick={() => {
                  // rien dans la liste à modifier : on le dit (Elisa, 21 novembre)
                  if (!editing && rienAModifier) {
                    warn()
                    setRien((n) => n + 1)
                    timers.annuler(rienFin.current)
                    rienFin.current = timers.planifier(() => setRien(0), 1800)
                    return
                  }
                  tap()
                  if (!editing) setRepliesEdition([])
                  setEditing(!editing)
                }}
                className={`presse min-h-11 shrink-0 whitespace-nowrap text-sous font-semibold ${rien ? 'text-brume' : 'text-teinte-fonce'}`}
              >
                <span key={rien} className={rien ? 'adieu inline-block' : 'inline-block'}>{editing ? 'Terminé' : rien ? 'Rien à modifier pour le moment' : 'Modifier'}</span>
              </button>
            </div>
            </div>
            {/* par rayon, dans l'ordre d'un magasin ; un rayon se replie d'un toucher sur son titre */}
            {rayons.map(({ r, items: dans }) => {
              const ferme = (editing ? repliesEdition : replies).includes(r.key)
              return (
                // le rayon se referme avec son dernier article (Elisa, 17 déc. : « c'est brutal »)
                <Pli key={r.key} ferme={dans.every((i) => quitte(i.id))}>
                  <button type="button" onClick={() => basculerRayon(r.key)} aria-expanded={!ferme} className="presse-ligne flex min-h-12 w-full items-center gap-2.5 border-t border-trait bg-[#faf8ff] px-3.5 text-left">
                    <PastilleRayon rayon={r.key} taille={28} />
                    <span className="flex-1 text-sous font-bold">{r.label}</span>
                    <span className="text-note font-semibold text-brume"><Nombre n={dans.filter((i) => !retraitDe(i) && (!quitte(i.id) || dans.every((x) => quitte(x.id)))).length} /></span>
                    <ChevronDown size={17} strokeWidth={2.4} className={`text-brume transition-transform duration-300 ${ferme ? '-rotate-90' : ''}`} aria-hidden="true" />
                  </button>
                  <Volet ouvert={!ferme} guider="cadre">{dans.map((i, k) => ligne(i, derniereVue(dans, k)))}</Volet>
                </Pli>
              )
            })}
          </div>
        )
      })()}
      {tache && items.length > 0 && choisies.length === 0 && (categorieVue ? (
        // une catégorie vide ici : on le dit, et on revient à toutes d'un toucher
        <MochiVide key={`${filtre}-${categorieVue.cle}`} className="anim-entre" pose={filtre === 'terminees' ? 'note' : 'repos'} texte={filtre === 'terminees' ? `Aucune tâche « ${categorieVue.nom} » terminée.` : `Rien à faire dans « ${categorieVue.nom} ».`}>
          <button type="button" onClick={() => (tap(), setCategorieFiltre(null))} className="presse mt-1 min-h-11 px-3 text-sous font-bold text-teinte-fonce">Voir toutes les tâches</button>
        </MochiVide>
      ) : filtre === 'moi' ? <MochiVide key="moi" className="anim-entre" pose="repos" titre="Rien pour toi !" texte="Aucune tâche pour toi ou pour toute la maison." />
        : filtre === 'terminees' ? <MochiVide key="terminees" className="anim-entre" pose="note" titre="Rien de terminé pour l’instant" texte="Les tâches cochées apparaîtront ici." />
          : <MochiVide key="fait" className="anim-entre" pose="fait" titre="Tout est fait pour l’instant !" texte="Tes prochaines tâches apparaîtront ici. Profite-en !" />)}
      {/* les tâches : d'abord les libres, dans une carte ; puis celles des événements, une carte par événement sous son
          nom (un toucher l'ouvre), en commençant par les événements avec du retard */}
      {tache &&
        (() => {
          const { libres, groupes } = regrouperTaches(todoVisible, evtDe)
          const progressions = progressionParEvenement(items.filter((i) => !retraitDe(i)))
          blocsMontres.current = []
          return (
            <>
              {libres.length > 0 && (
                // la carte garde son nom quand une tâche arrive en haut, puis quand la vraie remplace celle montrée d'avance
                // (Elisa, 6 déc. : « elle se crée dans la liste, elle disparaît puis elle réapparaît ») ; elle se replie
                // avec sa dernière tâche cochée
                <Pli key="libres" className="mt-2.5" entre={nouveauBloc('libres')} avec={libres.every((t) => rendues.current.has(t.id))} ferme={libres.every((t) => quitte(t.id))}>
                  <div className="groupe mx-4 overflow-hidden shadow-carte">
                    {libres.map((i, k) => ligne(i, derniereVue(libres, k)))}
                  </div>
                </Pli>
              )}
              {groupes.length > 0 && (
                // « Pour les événements » part avec la dernière carte d'événement
                <Pli key="titre-evenements" entre={nouveauBloc('titre-evenements')} className={libres.length && !libres.every((t) => quitte(t.id)) ? 'mt-6' : 'mt-2'} ferme={groupes.every((g) => g.taches.every((t) => quitte(t.id)))}>
                  <h3 className="mx-5 mb-0.5 text-note font-semibold text-brume">Pour les événements</h3>
                </Pli>
              )}
              {groupes.map((p, n) => {
                const e = p.evenement
                const siennes = choisies.filter(t => t.event_id === e.id && !retraitDe(t))
                const aFaire = siennes.filter(t => !barres.includes(t.id) && !ranges.includes(t.id))
                const retards = aFaire.filter(tardive).length
                const progression = progressions.get(e.id)
                const anime = p.taches.some(t => barres.includes(t.id) || ranges.includes(t.id))
                const replie = groupesReplies.includes(e.id) && !anime
                // ce qui vient d'être coché compte tout de suite : « 0 restante » se lit « Tout est fait »
                const enCoursDeCocher = p.taches.filter(t => barres.includes(t.id) || ranges.includes(t.id)).length
                const restantes = aFaire.length
                return (
                  <Pli key={`evt:${e.id}`} entre={nouveauBloc(`evt:${e.id}`)} avec={p.taches.every((t) => rendues.current.has(t.id))} className={n ? 'mt-3' : 'mt-2.5'} ferme={p.taches.every(t => quitte(t.id))}>
                  <div className="groupe mx-4 overflow-hidden shadow-carte">
                    <div className={`flex min-h-[52px] items-center gap-1 bg-teinte-doux/40 pr-2 ${replie ? '' : 'border-b border-trait'}`}>
                      <button type="button" onClick={() => (tap(), onEvenement(e))} aria-label={`Ouvrir ${titreCalendrier(e)}`} className="presse-ligne [--pl-droite:-3px] flex min-h-[52px] min-w-0 flex-1 items-center gap-2.5 py-2 pl-4 pr-1 text-left">
                        <EventIcon event={e} size={22} />
                        <span className="min-w-0 flex-1">
                          <span className="block wrap-break-word text-sous font-bold leading-snug text-encre">{titreCalendrier(e)}</span>
                          {restantes === 0 ? (
                            <span key="fait" className="anim-pop flex items-center gap-1 text-mini font-bold text-vert-fonce"><Check size={12} strokeWidth={3.2} aria-hidden="true" /> Tout est fait</span>
                          ) : (
                            <span className={`block text-mini font-semibold ${retards > 0 ? 'text-peche-fonce' : 'text-teinte-fonce'}`}>
                              {jourCourt(nextOccurrence(e))}{retards > 0 && ` ${nextOccurrence(e).toLocaleDateString('fr-FR', { month: 'short' })}`} · {retards > 0 ? `${retards} en retard` : <>{restantes} restante{restantes > 1 ? 's' : ''}</>}
                              {retards === 0 && progression && ` · ${Math.min(progression.total, progression.faites + enCoursDeCocher)}/${progression.total} faites`}
                            </span>
                          )}
                        </span>
                      </button>
                      {peutModifierEvenement(e, members, me) && <ActionModifier nom={titreCalendrier(e)} onClick={() => onModifierEvenement(e)} />}
                      <button type="button" onPointerDown={garderLeClavier} disabled={anime} onClick={() => {
                        select()
                        setGroupeGuide(replie ? e.id : null)
                        setGroupesReplies(g => g.includes(e.id) ? g.filter(x => x !== e.id) : [...g, e.id])
                      }} aria-expanded={!replie} aria-label={`${replie ? 'Déplier' : 'Replier'} les tâches de ${titreCalendrier(e)}`} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce disabled:opacity-50">
                        <ChevronDown size={18} className={`transition-transform duration-200 motion-reduce:transition-none ${replie ? '' : 'rotate-180'}`} aria-hidden="true" />
                      </button>
                    </div>
                    <Volet ouvert={!replie} guider={!anime && groupeGuide === e.id ? "cadre" : undefined} className="motion-reduce:transition-none">
                      {p.taches.map((i, k) => ligne(i, derniereVue(p.taches, k), true))}
                    </Volet>
                  </div>
                  </Pli>
                )
              })}
            </>
          )
        })()}

      {!tache && bandeLot}
      {doneVisible.length > 0 && (
        // (il s'ouvre avec le premier article coché, et part avec le dernier retiré)
        <Pli entre={!calmeMaintenant() && arriveFaite(doneVisible)} ferme={doneVisible.every((i) => partants.includes(i.id))}>
          {/* le filtre « Terminées » choisi : pas de titre qui le redit, ni de grand vide au-dessus. Les tâches : plus de
              « Effacer les tâches terminées » ici, il est déjà dans les trois petits points (Elisa, 6 déc. : « ça fait
              une redondance ») */}
          {!(tache && filtre === 'terminees') && (
            <div className="mt-6 flex items-baseline justify-between px-5">
              <p className={`entete px-0! ${tache ? 'min-h-11 flex items-center' : ''}`}>{tache ? 'Terminées' : `Dans le panier · ${done.length}`}</p>
              {!tache && (
                <button onClick={() => retirerAnime(done.filter((d) => !tache || peutModifierTache(d, me.id)).map((d) => d.id))} className="presse min-h-11 text-sous font-semibold text-teinte">
                  Vider le panier
                </button>
              )}
            </div>
          )}
          <div className={`groupe mx-4 overflow-hidden shadow-carte ${tache && filtre === 'terminees' ? 'mt-2.5' : ''}`}>
            {doneVisible.map((i, k) => {
              // courses : qui l'a mis dans le panier
              const who = tache ? null : members.find((m) => m.id === i.done_by)
              const pourQui = tache ? assignes(i).map((id) => members.find((m) => m.id === id)).filter((m): m is Member => !!m) : []
              return (
                <Ligne key={i.id} entre={!calmeMaintenant() && justeFaites.current.has(i.id) && !arriveFaite(doneVisible)} partant={partants.includes(i.id)}>
                  <div data-ligne-tache={tache ? '' : undefined} className="flex items-center">
                  {tache ? (
                    <>
                      <ZonesTache
                        titre={i.title}
                        fait
                        occupee={tachesOccupees.current.has(i.id) || partants.includes(i.id)}
                        editing={editing}
                        hauteur="min-h-11 py-2"
                        classeContenu={`trait-ligne ${derniereVue(doneVisible, k) ? 'trait-ligne-fin' : ''}`}
                        coche={<Coche fait />}
                        onCocher={(e) => basculer(i, e.currentTarget)}
                        onModifier={() => ouvrirEditionTache(i)}
                      >
                        <span className="min-w-0 flex-1 text-corps text-pale line-through">{i.title}</span>
                        <span className="opacity-70"><SigneTache pour={pourQui} voient={voientTache(i)} acces={accesDe(i)} taille={26} faitPar={members.find((m) => m.id === i.done_by)} /></span>
                      </ZonesTache>
                      {editing && (
                        <button type="button" disabled={tachesOccupees.current.has(i.id) || partants.includes(i.id)} onClick={() => ouvrirEditionTache(i)} className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-teinte-fonce" aria-label={`Modifier ${i.title}`}><Pencil size={18} /></button>
                      )}
                    </>
                  ) : (
                  <button onClick={() => basculer(i)} className="presse-ligne flex min-w-0 flex-1 items-center gap-3 pl-4 text-left" aria-label={`Décocher ${i.title}`}>
                    <Coche fait />
                    <span className={`flex min-h-11 min-w-0 flex-1 items-center gap-2 py-2 pr-3 trait-ligne ${derniereVue(doneVisible, k) ? 'trait-ligne-fin' : ''}`}>
                      <span className="min-w-0 flex-1 text-corps text-pale line-through">{tache ? i.title : lireArticle(i.title).nom}</span>
                      {!tache && lireArticle(i.title).qte && <span className="text-note font-semibold text-pale">{qteLisible(lireArticle(i.title).qte)}</span>}
                      {who && (
                        <span className="opacity-70">
                          <Avatar m={who} size={26} />
                        </span>
                      )}
                    </span>
                  </button>
                  )}
                  </div>
                </Ligne>
              )
            })}
          </div>
        </Pli>
      )}
      {/* celles qui attendent leur jour : rangées sous un titre, qu'on ouvre d'un toucher ; on peut les modifier, ou les cocher
          en avance */}
      {tache && dormantesVues.length > 0 && (
        <div className="mt-5">
          <button type="button" onPointerDown={garderLeClavier} onClick={() => (select(), setDormantesOuvertes((o) => !o))} aria-expanded={dormantesOuvertes} aria-controls="taches-dormantes" className="presse flex min-h-11 w-full items-center gap-2 px-5 text-left">
            <Repeat size={15} strokeWidth={2.4} className="shrink-0 text-brume" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-note font-semibold text-brume">Reviennent bientôt · <Nombre n={dormantesVues.length} /></span>
            <ChevronDown size={17} strokeWidth={2.4} className={`text-brume transition-transform duration-300 motion-reduce:transition-none ${dormantesOuvertes ? '' : '-rotate-90'}`} aria-hidden="true" />
          </button>
          <Volet id="taches-dormantes" ouvert={dormantesOuvertes} guider="cadre">
            <div className="groupe mx-4 mb-2 overflow-hidden shadow-carte">{dormantesVues.map((i, k) => ligne(i, derniereVue(dormantesVues, k)))}</div>
          </Volet>
        </div>
      )}
      {tache && <ListSuite reste={suite.reste} plus={suite.plus} mot={(n) => `${n} restante${n > 1 ? 's' : ''}`} />}
      {/* un peu d'air sous le dernier article : la barre des onglets n'en cache aucun (Elisa, 30 nov.) */}
      <div aria-hidden="true" className="h-8" />
      </div>
      <AuDessus>
        {/* « Qui est concerné » (Elisa, 14 déc.) : on touche le signe d'une tâche, tout le monde est nommé (pour qui, qui la
            voit), avec la date limite quand la tâche prépare un événement */}
        {actif && !tacheEnEdition && (() => {
          const i = quiConcerne ? items.find((x) => x.id === quiConcerne) : undefined
          if (!i) return null
          const pour = assignes(i).map((id) => members.find((m) => m.id === id)).filter((m): m is Member => !!m)
          const acces = accesDe(i)
          const voient = voientTache(i)
          const evt = evtDe(i.event_id)
          const quand = evt ? nextOccurrence(evt) : null
          const dans = quand ? joursAvantDate(quand) : null
          const personne = (m: Member) => (
            <li key={m.id} className="flex min-h-11 items-center gap-2.5">
              <Avatar m={m} size={32} />
              <span className="min-w-0 flex-1 truncate text-corps">{m.id === me.id ? 'Moi' : m.display_name}</span>
            </li>
          )
          // les mots d'Elisa (21 déc.) : « Tout le monde » s'en occupe, « Tous les membres de la maison » la voient
          const maison = (texte: string) => (
            <p className="flex min-h-11 items-center gap-2.5 text-corps">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><House size={17} strokeWidth={2.4} aria-hidden="true" /></span>
              {texte}
            </p>
          )
          return (
            <Sheet title={i.title} onClose={() => setQuiConcerne(null)}
              footer={<Btn kind="teinte" onClick={() => (setQuiConcerne(null), ouvrirEditionTache(i))}><Pencil size={17} aria-hidden="true" /> {peutModifierTache(i, me.id) ? 'Modifier la tâche' : 'Modifier l’attribution'}</Btn>}>
              <div className="space-y-3 pb-4">
                {/* « Pour qui » toujours, d'accord avec qui la voit (Elisa, 21 déc. : « il prend pas la confidentialité et
                    quand c'est toute la maison ») : confiée à quelqu'un, ses têtes ; sinon toute la maison quand toute la
                    maison la voit, « Personne en particulier » sinon (comme dans le choix « Pour qui ? ») */}
                <section className="groupe px-3.5 py-2 shadow-carte" aria-label="Qui s’en occupe ?">
                  <h3 className="pt-1 text-note font-bold text-brume">Qui s’en occupe ?</h3>
                  {pour.length ? <ul>{pour.map(personne)}</ul> : acces === 'famille' ? maison('Tout le monde') : (
                    <p className="flex min-h-11 items-center gap-2.5 text-corps">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-doux text-brume"><UsersRound size={17} strokeWidth={2.4} aria-hidden="true" /></span>
                      Personne en particulier
                    </p>
                  )}
                </section>
                <section className="groupe px-3.5 py-2 shadow-carte" aria-label="Visibilité de la tâche">
                  <h3 className="flex items-center gap-1.5 pt-1 text-note font-bold text-brume">
                    {acces === 'famille' ? <House size={13} strokeWidth={2.5} className="text-teinte" aria-hidden="true" /> : <Lock size={13} strokeWidth={2.5} className="text-pale" aria-hidden="true" />} Visibilité de la tâche
                  </h3>
                  {acces === 'famille' ? maison('Tous les membres de la maison') : <ul>{voient.map(personne)}</ul>}
                  <p className="pb-1.5 text-note text-brume">
                    {acces === 'famille'
                      ? 'Chaque membre de la maison peut voir cette tâche et la marquer comme terminée.'
                      : voient.length === 1 && voient[0].id === me.id
                        ? 'Cette tâche est visible uniquement par toi.'
                        : acces === 'prive'
                          ? 'Privée : seulement son auteur et les personnes à qui elle est confiée.'
                          : 'Seulement ces personnes la voient.'}
                  </p>
                </section>
                {i.echeance && (
                  <section className="groupe px-3.5 py-2 shadow-carte" aria-label="Date limite">
                    <h3 className="pt-1 text-note font-bold text-brume">Date limite</h3>
                    <p className="flex min-h-12 items-center gap-2.5">
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${echeanceDite(i.echeance).presse ? 'bg-peche-doux text-peche-fonce' : 'bg-teinte-doux text-teinte-fonce'}`}><CalendarDays size={17} strokeWidth={2.4} aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-corps first-letter:uppercase">{jourEcheance(i.echeance).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}{i.heure && ` à ${heureCourte(i.heure)}`}</span>
                        <span className={`block text-note ${echeanceDite(i.echeance).presse ? 'echeance-presse' : 'text-brume'}`} data-retard={echeanceDite(i.echeance).retard}>{(() => { const n = joursAvantDate(jourEcheance(i.echeance)); return n < 0 ? 'En retard' : n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : `Dans ${n} jours` })()}</span>
                      </span>
                    </p>
                    {rythmeDe(i) && (
                      <p className="flex min-h-11 items-center gap-2.5 pb-1 text-corps">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><Repeat size={16} strokeWidth={2.4} aria-hidden="true" /></span>
                        {rythmeDe(i)}
                      </p>
                    )}
                  </section>
                )}
                {evt && quand && (
                  <section className="groupe px-3.5 py-2 shadow-carte" aria-label={i.echeance ? 'Pour un événement' : 'Date limite'}>
                    <h3 className="pt-1 text-note font-bold text-brume">{i.echeance ? 'Pour un événement' : 'Date limite'}</h3>
                    <button type="button" onClick={() => (tap(), setQuiConcerne(null), onEvenement(evt))} className="presse-ligne -mx-1.5 flex min-h-12 w-[calc(100%+12px)] items-center gap-2.5 rounded-xl px-1.5 text-left">
                      <EventIcon event={evt} size={30} className="shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-corps first-letter:uppercase">{quand.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                        <span className="block wrap-break-word text-note text-brume">
                          {titreCalendrier(evt)}
                          {!i.echeance && !i.done && tardive(i) && <span className="font-semibold text-peche-fonce"> · En retard</span>}
                          {dans !== null && dans >= 0 && ` · ${dans === 0 ? 'aujourd’hui' : dans === 1 ? 'demain' : `dans ${dans} jours`}`}
                        </span>
                      </span>
                      <ChevronRight size={17} className="shrink-0 text-pale" aria-hidden="true" />
                    </button>
                  </section>
                )}
              </div>
            </Sheet>
          )
        })()}
        {actif && tacheEnEdition && (
          <Sheet title="Modifier la tâche" onClose={() => { if (!editionVerrou.current) setTacheEnEdition(null) }}
            footer={<Btn neutreDesactive disabled={!editTitre.trim() || editionEnCours} onClick={() => void enregistrerEditionTache()}>{editionEnCours ? 'Enregistrement…' : 'Enregistrer'}</Btn>}>
            <FicheTache key={tacheEnEdition.id} tache={tacheEnEdition} moi={me.id} members={members} categories={categories} accesOk={accesOk} peutLier={peutLier} disabled={editionEnCours}
              evenements={[...state.events.filter((e) => (e.id === editEvt || e.id === tacheEnEdition.event_id) && !aVenir.some((x) => x.e.id === e.id)).map((e) => ({ e, at: nextOccurrence(e) })), ...aVenir]}
              titre={editTitre} onTitre={setEditTitre} qui={editQui} onQui={setEditQui} acces={editAcces} onAcces={setEditAcces}
              categorie={editCategorie} onCategorie={setEditCategorie} echeance={editEcheance} onEcheance={setEditEcheance} heure={editHeure} onHeure={setEditHeure} peutRepeter={repeteOk} repete={editRepete} onRepete={setEditRepete} evenement={editEvt} onEvenement={setEditEvt} />
          </Sheet>
        )}
        {/* le mode courses (la revue du 30 nov.) : au magasin, la liste en grand, rayon par rayon, l'écran qui reste
            allumé ; on coche d'un toucher, la barre avance ; à la fin, on vide le panier */}
        {actif && enMagasin && !tache && (() => {
          const total = todo.length + done.length
          const pris = done.length + todo.filter((i) => ranges.includes(i.id)).length
          const encore = total - pris
          const pct = total ? Math.round((pris / total) * 100) : 0
          return (
            // (z-39 : au-dessus de la barre des onglets, sous les feuilles : « Ajouter le ticket » s'ouvre par-dessus)
            <div data-sortie="bas" className="anim-plein absolute inset-0 z-39 flex flex-col bg-fond" role="dialog" aria-modal="true" aria-label="Mode courses">
              <div className="px-5 pb-3" style={{ paddingTop: 'calc(var(--sat) + 14px)' }}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-note font-bold text-teinte-fonce"><ShoppingCart size={15} strokeWidth={2.6} aria-hidden="true" /> Mode courses</p>
                    <p className="mt-1 font-rond text-titre2" aria-live="polite">{encore ? `Encore ${encore} article${encore > 1 ? 's' : ''}` : 'Tout est dans le panier !'}</p>
                  </div>
                  <button onClick={() => (tap(), setEnMagasin(false))} className="presse verre flex min-h-11 shrink-0 items-center rounded-full px-4 text-sous font-bold text-teinte-fonce">
                    Terminer
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-remplissage" role="progressbar" aria-label="Avancement des courses" aria-valuemin={0} aria-valuemax={total} aria-valuenow={pris}>
                    <div className="h-full rounded-full bg-teinte transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="shrink-0 text-sous font-extrabold tabular-nums text-teinte-fonce"><Nombre n={pris} />/{total}</span>
                </div>
              </div>
              <div className="nidoo-screen-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
                {rayons.map(({ r, items }) => ({ r, items: items.filter((i) => !retraitDe(i)) })).filter((x) => x.items.length).map(({ r, items: dans }) => (
                  <Pli key={r.key} ferme={dans.every((i) => quitte(i.id))}>
                    <p className="mb-1.5 mt-3 flex items-center gap-2 px-1 text-sous font-bold text-brume">
                      <PastilleRayon rayon={r.key} taille={26} /> {r.label}
                    </p>
                    <div className="groupe overflow-hidden shadow-carte">
                      {dans.map((i, k) => {
                        const art = lireArticle(i.title)
                        const coche = barres.includes(i.id)
                        return (
                          <Ligne key={cleDe(i)} range={ranges.includes(i.id)}>
                            <button onClick={(e) => basculer(i, e.currentTarget)} className={`presse-ligne flex min-h-[66px] w-full items-center gap-3.5 pl-4 pr-4 text-left trait-ligne ${derniereVue(dans, k) ? 'trait-ligne-fin' : ''}`} aria-label={`Cocher ${art.nom}${art.qte ? `, ${qteLisible(art.qte)}` : ''}`}>
                              {coche ? (
                                <span className="coche-saut flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teinte text-white"><Check size={18} strokeWidth={3.2} /></span>
                              ) : (
                                <span className="block h-8 w-8 shrink-0 rounded-full border-[1.5px] border-[rgba(60,56,82,0.38)]" />
                              )}
                              <IconeArticle nom={art.nom} taille={36} className="-my-1 shrink-0" />
                              <span className="min-w-0 flex-1 text-[19px] font-semibold leading-tight"><span className={coche ? 'barre-lente' : ''}>{art.nom}</span>{!coche && allergieArticle(art.nom, cuisine.prefs) && <span className="mt-0.5 flex items-start gap-1 text-note font-bold leading-snug text-[#B03A2E]"><TriangleAlert size={13} strokeWidth={2.6} className="mt-[3px] shrink-0" aria-hidden="true" />{allergieArticle(art.nom, cuisine.prefs)}</span>}</span>
                              {art.qte && <span className="shrink-0 rounded-full bg-neutre px-3 py-1 text-sous font-extrabold text-encre">{qteLisible(art.qte)}</span>}
                            </button>
                          </Ligne>
                        )
                      })}
                    </div>
                  </Pli>
                ))}
                {!todo.length && (
                  <div className="flex flex-col items-center px-6 pt-10 text-center">
                    <img src="./art/stickers/panda-bravo.webp" alt="" className="anim-pop h-28 w-28 object-contain" />
                    <p className="mt-3 font-rond text-titre2">Bravo, les courses sont faites</p>
                    <p className="mt-1 text-sous text-brume">Termine tes courses pour retirer les articles cochés de la liste.</p>
                  </div>
                )}
                {done.length > 0 && (
                  <Pli entre={!calmeMaintenant() && arriveFaite(done)}>
                    <p className="mb-1.5 mt-6 px-1 text-sous font-bold text-brume">Dans le panier · {done.length}</p>
                    <div className="groupe overflow-hidden shadow-carte">
                      {done.map((i, k) => {
                        const art = lireArticle(i.title)
                        return (
                          <Ligne key={i.id} entre={!calmeMaintenant() && justeFaites.current.has(i.id) && !arriveFaite(done)}>
                          <button onClick={() => basculer(i)} className={`presse-ligne flex min-h-[54px] w-full items-center gap-3 pl-4 pr-4 text-left trait-ligne ${derniereVue(done, k) ? 'trait-ligne-fin' : ''}`} aria-label={`Décocher ${art.nom}`}>
                            <Coche fait />
                            <span className="min-w-0 flex-1 text-corps text-pale line-through">{art.nom}</span>
                            {art.qte && <span className="text-note font-semibold text-pale">{qteLisible(art.qte)}</span>}
                          </button>
                          </Ligne>
                        )
                      })}
                    </div>
                  </Pli>
                )}
              </div>
              {/* le ticket dès qu'il y a quelque chose dans le panier : il manque souvent un article, et on passe quand même à la caisse */}
              {done.length > 0 && (
                <div className="px-4 pt-2" style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}>
                  <TicketDesCourses />
                  {!todo.length && <Btn onClick={() => { retirerAnime(done.map((d) => d.id)); setEnMagasin(false) }}>
                    <Check size={18} strokeWidth={3} /> Terminer les courses
                  </Btn>}
                </div>
              )}
            </div>
          )
        })()}
        {/* tous les rayons : on touche ce qu'il faut, on retouche pour l'enlever (avec sa quantité, si on le remet) */}
        {actif && tousRayons && !tache && (
          <RayonsSheet onClose={() => setTousRayons(false)} dansLaListe={dansLaListe}
            onPrendre={(nom) => {
              const avant = retiresDuRayon.current[cle(nom)]
              if (avant) void ajouter(avant, { exact: true, discret: true })
              else void ajouter(nom, { discret: true })
            }}
            onRetirer={retirerDuRayon} />
        )}
        {/* l'historique : ce qu'on a déjà ajouté (sur ce téléphone), pour le remettre d'un toucher */}
        {actif && histo && !tache && (() => {
          const l = historique(family.id, histo).slice(0, 60)
          return (
            <Sheet title="Historique" tall={l.length > 5} onClose={() => setHisto(null)}>
              <p className="px-1 text-note text-brume">Ce que tu as déjà ajouté à la liste sur ce téléphone. Touche + pour le remettre.</p>
              <div className="mt-3 flex gap-1.5" role="group" aria-label="Trier l’historique">
                {([['recents', 'Récents'], ['frequents', 'Les plus fréquents']] as const).map(([k, label]) => (
                  <button key={k} type="button" aria-pressed={histo === k} onClick={() => (select(), setHisto(k))} className={`presse choix-pop min-h-[38px] rounded-full px-3.5 text-note font-bold ${histo === k ? 'bg-teinte text-white' : 'bg-carte text-encre ring-1 ring-inset ring-trait'}`}>
                    {label}
                  </button>
                ))}
              </div>
              {l.length ? (
                <div className="groupe mt-3 overflow-hidden shadow-carte">
                  {l.map((x, k) => {
                    const la = dansLaListe(x.nom)
                    return (
                      <div key={x.nom} className={`flex min-h-[60px] items-center gap-3 pl-3 pr-2 ${k < l.length - 1 ? 'border-b border-trait' : ''}`}>
                        <IconeArticle nom={x.nom} taille={34} className="shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-corps font-semibold">{x.nom}</span>
                          <span className="block truncate text-note text-brume">{x.n > 1 ? `Ajouté ${x.n} fois · ` : ''}{x.n > 1 ? 'la dernière fois ' : 'Ajouté '}{ilYa(x.le)}</span>
                        </span>
                        {la ? (
                          <span className="anim-pop flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce"><Check size={14} strokeWidth={3} /> Dans la liste</span>
                        ) : (
                          <button type="button" onClick={() => prendre(x.nom)} aria-label={`Remettre ${x.nom} dans la liste`} className={`presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teinte text-white ${sortants.includes(x.nom) ? 'idee-part' : ''}`}>
                            <Plus size={19} strokeWidth={2.8} />
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="mt-3 flex flex-col items-center rounded-groupe bg-carte px-6 pb-6 pt-5 text-center shadow-carte" style={{ backgroundImage: 'radial-gradient(ellipse 75% 55% at 50% 22%, #fff3e6, transparent)' }}><Art name="picto-courses" size={84} /><p className="mt-3 text-sous text-brume">Les articles ajoutés à ta liste apparaîtront ici.</p></div>
              )}
            </Sheet>
          )
        })()}
        {/* « À table ! » reste ouverte sous la recette qu'on regarde : au retour, rien ne bouge (c'est une page :
            elle reste visible derrière la fiche) */}
        {actif && toutesRecettes && (
          <div className="contents" aria-hidden={recette ? true : undefined}>
            <RecettesPage
              retour="Organiser"
              semaine={recettesSemaine}
              onClose={() => (setToutesRecettes(false), setRecettesSemaine(false))}
              // les courses de toute la semaine (Elisa, 14 déc.) : la page se ferme, les articles sont dans la liste
              onCourses={(articles) => {
                setToutesRecettes(false)
                setRecettesSemaine(false)
                success()
                ajouterLot(articles)
              }}
              onChoisir={(r, pour) => {
                // le clavier se ferme avant d'ouvrir la recette (sinon l'écran se recale au retour)
                if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
                setRecette(r)
                setPourRecette(pour)
              }}
            />
          </div>
        )}
        {actif && lienImport && <RangerLien key={lienImport.id ?? lienImport.url ?? 'saisie'} partage={!!lienImport.id} lien={lienImport.url} dejaDansLaListe={dansLaListe} onCourses={ajouterDepuisLien} onWishlist={(occasion) => envieGardee('cadeau', occasion)} onEnvie={envieGardee} onRepas={(jour) => { if (fermerLienImport()) demanderOrganiser({ seg: 'repas', jour }) }} onRecette={(r) => { if (fermerLienImport()) setRecette(r) }} onEvenement={(m, billet, aVerifier) => { if (fermerLienImport()) onEvenementLu(m, billet, aVerifier) }} onClose={fermerLienImport} />}
        {actif && recette && <RecetteSheet key={recette.id} recette={recette} pour={pourRecette} ongletInitial={ongletRecette} onClose={() => (setRecette(null), setPourRecette(undefined), setOngletRecette('ingredients'))} onAjouter={(a) => ajouterRecette(recette, a)} onAjouterUn={(nom) => ajouter(ecrireArticle({ nom, qte: '' }), { exact: true, discret: true })} dejaDansLaListe={dansLaListe} />}
      </AuDessus>
    </>
  )
}


/** Le compte à rebours de ce rendez-vous est sur l'écran verrouillé et dans l'île dynamique (Elisa, 19 déc. : « une
 *  icône qui dit qu'on a mis le compte à rebours dans l'île ») : une petite île noire, comme celle de l'iPhone, avec
 *  son chrono, au bout de « Aujourd'hui · 15h00 ». Elle part quand on coupe le suivi dans la fiche. */
function IleDirect() {
  return (
    <span className="inline-flex h-[17px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#1c1825] align-middle text-[#CFC1FF] shadow-[0_1px_3px_rgba(28,24,37,0.25)]">
      <Timer size={11} strokeWidth={2.7} aria-hidden="true" />
      <span className="sr-only">, compte à rebours sur l’écran verrouillé et dans l’île dynamique</span>
    </span>
  )
}

/** Le second rang d'un onglet, souligné (les vues de l'agenda, les filtres des tâches) : la barre grise du dessus reste
 *  la seule de sa sorte. */
function VuesSoulignees<T extends string>({ nom, value, options, onChange, className = '' }: { nom: string; value: T; options: readonly { key: T; label: ReactNode }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={nom} className={`flex items-stretch justify-around gap-1 border-b border-trait ${className}`}>
      {options.map(({ key, label }) => (
        <button key={key} type="button" aria-pressed={value === key}
          onClick={(e) => {
            if (key === value) return
            select()
            passerContenu(e.currentTarget.parentElement, () => onChange(key))
          }}
          className={`presse relative min-h-11 px-1 text-note font-semibold transition-colors ${value === key ? 'text-teinte-fonce' : 'text-brume'}`}>
          {label}
          {value === key && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-teinte" />}
        </button>
      ))}
    </div>
  )
}

export default function Organize({ retour, actif = true }: { actif?: boolean; /** ouvert depuis la carte de l'accueil : « ‹ Accueil » y ramène */ retour?: Retour }) {
  const { state, run, toast } = useHome()
  // les rendez-vous dont le compte à rebours est sur l'écran verrouillé et dans l'île dynamique
  const enDirect = useSuivisDirect()
  const [edition, setEdition] = useState<{ id: string; origine: Seg } | null>(null)
  const evenementEnEdition = state.events.find(e => e.id === edition?.id)
  const [seg, setSeg] = useState<Seg>('agenda')
  const [listesVisitees, setListesVisitees] = useState<ListKind[]>([])
  const choisirSegment = (suivant: Seg) => {
    setSeg(suivant)
    if (suivant !== 'budget') setRaccourciBudget(undefined)
    // le jour demandé depuis la Maison ne vaut qu'une fois : en revenant à « Repas », on est à aujourd'hui
    setRaccourciCourses((r) => (r?.seg === 'repas' ? undefined : r))
    // les Repas vivent dans le volet des Courses (ses recettes, sa liste où partent les ingrédients)
    const liste: ListKind | null = suivant === 'repas' ? 'course' : suivant === 'course' || suivant === 'tache' ? suivant : null
    if (liste) setListesVisitees((v) => v.includes(liste) ? v : [...v, liste])
  }
  const [vue, setVue] = useState<Vue>('liste')
  const [dateCalendrier, setDateCalendrier] = useState<string | null>(null)
  const [semaine, setSemaine] = useState(false)
  const [filtreAnniv, setFiltreAnniv] = useState(false)
  // les emplois du temps (Elisa, 10 déc., puis 19 déc. : toute la famille) : la vue, la personne à montrer, la feuille d'ajout
  const [enfantCours, setEnfantCours] = useState<string | null>(null)
  // la personne demandée (un créneau touché dans l'agenda, une carte « L'école ») : seulement celle-là ouvre la vue sur elle
  const [enfantDemande, setEnfantDemande] = useState<string | null>(null)
  const [raccourciCours, setRaccourciCours] = useState(false)
  const [ajoutCours, setAjoutCours] = useState<{ enfant: string | null; mode?: ModeAjoutCours } | null>(null)
  const avecEnfants = elevesDe(state.members, state.me).length > 0
  // un créneau touché dans l'agenda, une carte « L'école » : l'emploi du temps de cette personne
  const voirEmploiDuTemps = (id: string) => {
    setEnfantCours(id)
    setEnfantDemande(id)
    setVue('cours')
    document.querySelector('#nidoo-tab-organiser .nidoo-screen-scroll')?.scrollTo({ top: 0 })
  }
  const [adding, setAdding] = useState<{ day?: Date; kind?: EventKind; pour?: Member } | null>(null)
  const [lienAgenda, setLienAgenda] = useState(false)
  const [exporte, setExport] = useState(false)
  // les pièces jointes des événements, et l’image ouverte en grand
  const billetsMaison = useBilletsMaison(seg === 'agenda')
  // sa wishlist et son album, reliés à l'événement (Elisa, 15 déc.) : leurs pastilles, à côté du billet
  const { listes: listesLiees } = useLiensEvenements(seg === 'agenda')
  const [billetVu, setBilletVu] = useState<Ouvert | null>(null)
  const lienEcole = useLienScolaire(state.me.id)
  const [modeleLien, setModeleLien] = useState<{ m: FamEvent; billet: BilletALier | null; aVerifier: AVerifier } | null>(null)
  const [open, setOpen] = useState<Ouvert | null>(null)
  const pauseAgenda = seg !== 'agenda' || !!open || !!billetVu
  /** l'enfant dont on ouvre « Ses deux maisons » */
  const [deux, setDeux] = useState<string | null>(null)
  const [raccourciTaches, setRaccourciTaches] = useState<DemandeOrganiser>()
  const [raccourciCourses, setRaccourciCourses] = useState<DemandeOrganiser>()
  const [raccourciBudget, setRaccourciBudget] = useState<DemandeOrganiser>()
  // Ne pas lancer un itinéraire ou une visio après un changement de fiche ou d'onglet.
  const [actionDate, setActionDate] = useState<{ fiche: Ouvert; lancer: () => void } | null>(null)
  useLayoutEffect(() => {
    if (!actionDate) return
    if (!actif || seg !== 'agenda' || open !== actionDate.fiche) {
      setActionDate(null)
      return
    }
    const timer = window.setTimeout(() => {
      setActionDate(null)
      if (!document.hidden) actionDate.lancer()
    }, 450)
    return () => window.clearTimeout(timer)
  }, [actionDate, open, actif, seg])
  // un widget demande l'agenda (et la fiche d'un événement), les tâches ou les courses
  useAvantWidget(() => {
    setActionDate(null)
    setBilletVu(null)
    setOpen(null)
    setDeux(null)
    setRaccourciBudget(undefined)
  })
  useDemandeOrganiser((recue) => {
    const d = { ...recue, seg: segmentDemande(recue, state.items) }
    choisirSegment(d.seg)
    setBilletVu(null)
    setOpen(null)
    setActionDate(null)
    if (d.partage) { setAdding(null); setModeleLien(null); setLienAgenda(false); setDeux(null) }
    setRaccourciTaches(d.seg === 'tache' ? d : undefined)
    setRaccourciBudget(d.seg === 'budget' ? d : undefined)
    setRaccourciCourses((d.seg === 'course' && (d.recette || d.ajouter || d.partage)) || (d.seg === 'repas' && d.jour) ? d : undefined)
    if (d.seg === 'agenda') { setEnfantDemande(d.planning ?? null); setVue(d.planning ? 'cours' : 'liste'); setFiltreAnniv(false) }
    const e = d.evt ? state.events.find((x) => x.id === d.evt) : undefined
    if (d.evt && !e) toast('Cet événement n’est plus disponible.', 'info')
    if (e && d.faire === 'billet') {
      // l'île, l'heure venue : « Ton billet » s'ouvre en grand (plusieurs billets ou un PDF : sa fiche, où ils sont tous)
      setBilletVu({ e, at: nextOccurrence(e) })
    } else if (e) {
      const fiche = { e, at: nextOccurrence(e) }
      setOpen(fiche)
      // « Rejoindre », « Y aller » (le widget « Prochaines dates », Elisa, 18 déc.) : sa fiche s'ouvre, et la visio ou
      // l'itinéraire part tout de suite ; au retour, on est sur la fiche
      const visio = d.faire === 'rejoindre' ? visioDe(e) : null
      const route = d.faire === 'aller' ? routeEvenement(e, state.endroits) : null
      if (visio) setActionDate({ fiche, lancer: () => ouvrirAdresse(visio, true) })
      else if (route) setActionDate({ fiche, lancer: () => suivreRoute(route, true) })
    }
  })

  // Si l’écran reste ouvert pendant la nuit, les badges et le tri changent ensemble.
  const [, setJourCourant] = useState(() => todayKey())
  useEffect(() => {
    if (seg !== 'agenda') return
    const actualiser = () => setJourCourant(todayKey())
    const timer = window.setInterval(actualiser, 30_000)
    document.addEventListener('visibilitychange', actualiser)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', actualiser)
    }
  }, [seg])
  // Lire le jour aussi au retour d'un autre segment (l'intervalle de l'agenda était suspendu).
  const jourCourant = todayKey()
  const start = useMemo(() => new Date(jourCourant + 'T00:00:00'), [jourCourant])
  // Une frappe ou un changement d'onglet ne modifie ni les récurrences ni le tri.
  const sansAnniv = useMemo(() => state.members.filter((m) =>
    m.id !== state.me.id && !anniversaireDe(m, state.events)), [state.members, state.me.id, state.events])
  const tout = useMemo(() => state.events
    .map((e) => ({ e, at: nextOccurrence(e, false, start) }))
    .filter((x) => finDe(x.e, x.at) >= start)
    .sort(ordreAgenda), [state.events, start])
  // supprimé : il se barre à sa place le temps de changer d'avis, puis se replie (avec sa carte, et le titre de son mois,
  // quand il y était seul) : rien ne saute (Elisa, 17 déc.)
  const retraits = useRetraits()
  // un enfant entre ses deux maisons : ses deux prochains changements (Elisa, 24 déc.)
  const changementsAVenir = useChangements(todayKey(), dansNJours(30)).filter((c) => c.at.getTime() > Date.now()).slice(0, 2)
  const fetes = fetesDuCalendrier(state)
  const nbAVenir = tout.filter((x) => !retraits.has(cleEvenement(x.e.id)) && !fetes.has(x.e.id)).length
  const sEnVa = (x: Ouvert) => retraits.get(cleEvenement(x.e.id))?.phase === 'part'
  const preparations = progressionParEvenement(state.items)
  // ce qu'il reste, sur les onglets « À faire » et « Courses »
  const resteAFaire = tachesAFaire(state.items).filter((i) => !retraits.has(`article:${i.id}`)).length
  useIconesPretes(state.items.filter((i) => i.kind === 'course' && !i.done).map((i) => lireArticle(i.title).nom), true)
  const resteCourses = state.items.filter((i) => i.kind === 'course' && !i.done && !retraits.has(`article:${i.id}`)).length
  // Le filtre Anniversaires garde les mêmes occurrences que l’agenda, triées comme les badges.
  // Sans filtre, on conserve le regroupement habituel par mois.
  const groups = useMemo(() => {
    const mois = new Map<string, typeof tout>()
    if (filtreAnniv) {
      const { proches, plusTard } = groupesAnniversaires(tout, start)
      if (proches.length) mois.set('Prochainement', proches)
      if (plusTard.length) mois.set('Plus tard', plusTard)
    } else {
      const format = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })
      for (const x of tout) {
        const k = format.format(x.at)
        const groupe = mois.get(k)
        if (groupe) groupe.push(x)
        else mois.set(k, [x])
      }
    }
    return mois
  }, [tout, start, filtreAnniv])
  const coming = useMemo(() => [...groups.values()].flat(), [groups])
  const agendaVide = vue === 'liste' && !filtreAnniv && coming.length === 0
  // La carte de départ donne déjà accès à l'ajout. Le raccourci reste utile pour les listes longues.
  const raccourciAjout = seg === 'agenda'
    ? (vue === 'cours' ? raccourciCours : !agendaVide)
    : seg !== 'repas' && state.items.some((i) => i.kind === seg)
  // le rang de chaque jour dans la liste : les cartes arrivent l'une après l'autre quand on change de vue ou de filtre
  const rangDuJour = new Map<number, number>()
  for (const x of coming) if (!rangDuJour.has(jourDe(x.at))) rangDuJour.set(jourDe(x.at), rangDuJour.size)
  const entree = (rang: number) => ({ animationDelay: `${Math.min(rang * 40, 280)}ms` })

  return (
    <>
      {/* les étoiles de la maison, en haut à droite comme sur l'accueil : on en gagne ici (Elisa, 19 déc.) — et celles
          qu'on gagne en cochant une tâche volent jusqu'à elles (src/lib/envol.ts) */}
      <Screen principal title="Organiser" leading={retour && <BoutonRetour retour={retour} />} barreClasse={retour ? 'left-[152px] right-[150px] max-[359px]:hidden' : 'left-5 right-[140px] text-left!'} trailing={<>
        {/* dans un rond blanc, comme sur les autres écrans (Elisa, 21 déc.) */}
        {/* (pas à côté d'euros : on croirait un solde) */}
        {seg !== 'budget' && <CompteurEtoiles />}
        {/* (sur un tout petit écran, le « + » des courses laisse sa place au « ? » : le champ d'ajout est juste dessous) */}
        {raccourciAjout && <span className={seg === 'course' ? 'contents max-[359px]:hidden' : 'contents'}>
        <Rond label={seg === 'agenda' && vue === 'cours' ? 'Ajouter à l’emploi du temps' : seg === 'agenda' ? 'Nouvel événement' : seg === 'tache' ? 'Saisir une tâche' : 'Saisir un article'} tint onClick={() => {
          if (seg === 'agenda' && vue === 'cours') setAjoutCours({ enfant: enfantCours })
          else if (seg === 'agenda') {
            const jour = vue === 'calendrier' && dateCalendrier && dateCalendrier >= todayKey() ? new Date(`${dateCalendrier}T12:00`) : undefined
            setAdding({ day: jour, kind: vue === 'liste' && filtreAnniv ? 'anniversaire' : undefined })
          }
          else {
            const champ = document.getElementById(`organiser-saisie-${seg}`)
            champ?.closest('.nidoo-screen-scroll')?.scrollTo({ top: 0 })
            champ?.focus()
          }
        }}><Plus size={21} strokeWidth={2.4} /></Rond></span>}
        {/* le guide des courses, comme sur les autres pages qui en ont un (Elisa, 27 déc.) */}
        {seg === 'course' && <GuideMaison sujet="courses" />}
      </>} pose={false} tete={<>
        {/* sous le titre (maquette d'Elisa, 14 déc.) : ce qui arrive, et l'école quand Pronote est branché */}
        <p className="ciel-phrase mb-3.5 flex items-center gap-1.5">
          {/* un point seulement quand Pronote ne répond plus : « à jour » se lit déjà (Elisa, 21 déc. : pas de point vert) */}
          {seg === 'agenda' && lienEcole && !lienEcole.ok && <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-peche" aria-hidden="true" />}
          <span className="min-w-0 truncate">
            {/* le mot de l'onglet qu'on regarde (21 déc. : « 4 événements à venir » restait affiché sur les courses) */}
            {seg === 'tache' ? 'Qui fait quoi dans la maison' : seg === 'course' ? 'Une seule liste pour toute la maison' : seg === 'repas' ? 'Le menu de toute la maison' : seg === 'budget' ? 'Les dépenses de la maison' : vue === 'cours' ? 'Les horaires de chacun'
              : nbAVenir ? `${nbAVenir} événement${nbAVenir > 1 ? 's' : ''} à venir` : changementsAVenir.length ? `${changementsAVenir[0].titre.replace(/ chez .*/, '')} ${quandChange(changementsAVenir[0].jour, todayKey())}` : 'Rien de prévu pour l’instant'}
            {seg === 'agenda' && lienEcole && ` · ${lienEcole.nom} ${lienEcole.ok ? 'à jour' : 'ne répond plus'}`}
          </span>
        </p>
        <div className="mx-4">
          <Segments passage value={seg} onChange={choisirSegment} options={[
            { key: 'agenda', label: 'Agenda', icone: CalendarDays },
            { key: 'tache', label: 'À faire', icone: CircleCheck, n: resteAFaire, dit: 'à faire' },
            { key: 'course', label: 'Courses', icone: ShoppingBasket, n: resteCourses, dit: 'à acheter' },
            { key: 'repas', label: 'Repas', icone: CookingPot },
            { key: 'budget', label: 'Budget', icone: Wallet },
          ]} />
        </div>
        </>}>

        {seg === 'agenda' && (
          <VuesSoulignees nom="Vues de l’agenda" className="mx-4 -mt-2 mb-2" value={vue}
            options={[{ key: 'liste', label: 'À venir' }, { key: 'calendrier', label: 'Calendrier' }, { key: 'cours', label: 'Emplois du temps' }]}
            onChange={(k) => {
              setVue(k)
              setFiltreAnniv(false)
              setEnfantDemande(null)
            }} />
        )}

        {seg === 'agenda' && vue === 'liste' && (
          <div className="mx-4 mb-2 flex flex-wrap items-center justify-between gap-x-1">
            <button type="button" aria-pressed={filtreAnniv}
              onClick={(e) => { select(); passerContenu(e.currentTarget.parentElement, () => setFiltreAnniv(!filtreAnniv)) }}
              className={`presse flex min-h-11 items-center gap-1.5 rounded-full px-2 text-note font-semibold ${filtreAnniv ? 'bg-teinte-doux text-teinte-fonce' : 'text-brume'}`}>
              <Cake size={16} strokeWidth={2.3} className="text-peche-fonce" aria-hidden="true" /> Anniversaires
              {filtreAnniv && <X size={15} strokeWidth={2.6} aria-hidden="true" />}
            </button>
            {!agendaVide && !filtreAnniv && (
              <span className="flex items-center">
                <button type="button" aria-haspopup="dialog" aria-label="Importer un événement" onClick={() => { tap(); setLienAgenda(true) }}
                  className="presse flex min-h-11 items-center gap-1.5 px-2 text-note font-semibold text-teinte-fonce">
                  <Paperclip size={16} aria-hidden="true" /> Importer
                </button>
                {/* l'agenda d'un coup : calendrier de l'iPhone, Google, une page à imprimer (Elisa, 26 déc.) */}
                <button type="button" aria-haspopup="dialog" aria-label="Exporter l’agenda" onClick={() => { tap(); setExport(true) }}
                  className="presse flex min-h-11 items-center gap-1.5 px-2 text-note font-semibold text-teinte-fonce">
                  <Share size={16} aria-hidden="true" /> <span className="max-[359px]:hidden">Exporter</span>
                </button>
              </span>
            )}
          </div>
        )}
        <FeuillesEnPause pause={pauseAgenda}>
          {exporte && <ExporterSheet agenda onClose={() => setExport(false)} />}
          {lienAgenda && <ImporterEvenementSheet onClose={() => setLienAgenda(false)} onLu={(m, billet, aVerifier) => (setLienAgenda(false), setModeleLien({ m, billet, aVerifier }))} />}
          {modeleLien && <EventSheet modele={modeleLien.m} kind={modeleLien.m.kind} billet0={modeleLien.billet} aVerifier={modeleLien.aVerifier} onClose={() => setModeleLien(null)} />}
        </FeuillesEnPause>
        {billetVu && <BilletDirect eventId={billetVu.e.id} onClose={() => setBilletVu(null)} onFiche={() => (setOpen(billetVu), setBilletVu(null))} />}

        {seg === 'agenda' && vue === 'cours' ? (
          <VueCours enfant0={enfantDemande} onEnfant={setEnfantCours} onRaccourci={setRaccourciCours} onAjouter={(id, mode) => setAjoutCours({ enfant: id, mode })} />
        ) : seg === 'agenda' && vue === 'calendrier' ? (
          <Calendrier choisi={dateCalendrier ?? todayKey()} setChoisi={setDateCalendrier} semaine={semaine} setSemaine={setSemaine}
            onOpen={setOpen} onAdd={(day) => setAdding({ day })} onVoirHoraire={voirEmploiDuTemps} onChangement={setDeux} />
        ) : seg === 'agenda' ? (
          <>
          {/* la journée de classe des enfants, et ce qu'il faut glisser dans le sac (maquette d'Elisa, 10 déc.) */}
          {/* gardée (cachée) pendant le filtre Anniversaires : en revenant à l'agenda, elle est déjà là, au lieu d'arriver
              une fois les cours relus et de tout pousser vers le bas (Elisa, 20 déc. : « il y a un saut ») */}
          {avecEnfants && (
            <div hidden={filtreAnniv}>
              <CartesCoursAVenir onVoir={voirEmploiDuTemps} />
            </div>
          )}
          {!filtreAnniv && changementsAVenir.length > 0 && <DeuxAVenir liste={changementsAVenir} onOpen={setDeux} />}
          {agendaVide ? (
            <div className="pb-4">
              <CarteOrganiser entete={{
                scene: 'agenda',
                titre: 'On prévoit quoi ensemble ?',
                description: 'Retrouve les sorties, les anniversaires et les rendez-vous de la famille au même endroit.',
              }}>
                <Btn className="mx-auto max-w-sm" onClick={() => setAdding({})}>
                  <Plus size={18} className="shrink-0" aria-hidden="true" /> Ajouter un événement
                </Btn>
              </CarteOrganiser>
              <button type="button" onClick={() => (tap(), setLienAgenda(true))} className="presse mx-auto mt-2 flex min-h-11 items-center justify-center gap-2 px-4 text-sous font-semibold text-teinte-fonce">
                <Paperclip size={17} className="shrink-0" aria-hidden="true" /> Importer un événement
              </button>
            </div>
          ) : (
            // une nouvelle clé quand le filtre change : les cartes rejouent leur arrivée
            <div key={filtreAnniv ? 'anniversaires' : 'tout'}>
            {[...groups.entries()].map(([month, list]) => {
              // une carte par jour (la relecture du 6 déc.) : le jour une seule fois, à gauche ; les événements du même
              // jour dessous, séparés d'un trait léger ; les titres en entier, jamais coupés
              const jours: (typeof list)[] = []
              for (const x of [...list].sort((a, b) => jourDe(a.at) - jourDe(b.at) || Number(fetes.has(b.e.id)) - Number(fetes.has(a.e.id)))) {
                const der = jours[jours.length - 1]
                // (une fête a sa ligne à elle, au-dessus de la carte de ce jour-là)
                if (der && jourDe(der[0].at) === jourDe(x.at) && !fetes.has(x.e.id) && !fetes.has(der[0].e.id)) der.push(x)
                else jours.push([x])
              }
              const moisParti = list.every(sEnVa)
              return (
                <Repli key={month} depart ferme={moisParti}>
                <section aria-label={month} className="pb-3.5">
                  <h2 className={`entete ${filtreAnniv && month === 'Prochainement' ? 'text-teinte-fonce!' : ''}`}>{month}</h2>
                  <div className="mx-4">
                    {jours.map((jour) => {
                      const jourParti = jour.every(sEnVa)
                      const seule = fetes.has(jour[0].e.id) ? jour[0] : null
                      if (seule) {
                        const retrait = retraits.get(cleEvenement(seule.e.id))
                        return (
                          <Repli key={seule.e.id} retire={cleEvenement(seule.e.id)} depart ferme={jourParti && !moisParti}>
                            <div className="pb-2.5">
                              <div className="groupe agenda-entre shadow-carte" style={entree(rangDuJour.get(jourDe(seule.at)) ?? 0)}>
                              {retrait ? <LigneRetiree nom={titreCalendrier(seule.e)} retrait={retrait} icone={<span data-reste="image" className="flex w-[44px] shrink-0 justify-center"><EventIcon event={seule.e} size={30} /></span>} className="min-h-[52px] pl-3.5 pr-3" />
                                : <LigneFete e={seule.e} at={seule.at} onOpen={() => setOpen(seule)} />}
                              </div>
                            </div>
                          </Repli>
                        )
                      }
                      // la date est sur le premier de la journée ; celui qui s'en va la passe au suivant
                      const tete = Math.max(0, jour.findIndex((x) => !sEnVa(x)))
                      return (
                      <Repli key={jourDe(jour[0].at)} depart ferme={jourParti && !moisParti}>
                      <div className="pb-2.5">
                      <div className="groupe agenda-entre shadow-carte" style={entree(rangDuJour.get(jourDe(jour[0].at)) ?? 0)}>
                        {jour.map(({ e, at }, i) => {
                          const k = i <= tete ? 0 : i
                          const retrait = retraits.get(cleEvenement(e.id))
                          const today = dayLabel(at) === 'Aujourd’hui'
                          const prep = preparations.get(e.id)
                          const dans = joursAvantDate(at, start)
                          // l'anniversaire d'un proche de la maison : sa tête, et ses idées cadeaux quand il approche
                          const fete = e.kind === 'anniversaire' ? state.members.find((m) => anniversaireDe(m, [e])) : undefined
                          const cadeaux = !!fete && dans >= 0 && dans <= 60
                          const pieces = billetsMaison?.get(e.id)
                          // (une image jointe : le trombone, pas une photo, qu'on prenait pour l'album ; Elisa, 26 déc.)
                          const IconePiece = pieces?.format === 'pdf' ? FileText : Paperclip
                          // la wishlist à ouvrir d'ici : celle de l'anniversaire, celle de Noël, ou celles faites pour cet événement
                          const wishlists = !familial(e) ? [] : cadeaux ? [{ membre: fete!.id, occasion: 'anniversaire' }]
                            : dans >= 0 && dans <= 60 && estNoel(e) ? [{ membre: state.me.id, occasion: 'noel' }]
                            : listesLiees.filter((l) => l.event_id === e.id && state.members.some((m) => m.id === l.owner_id)).map((l) => ({ membre: l.owner_id, occasion: l.cle }))
                          const album = state.folders.find((f) => f.event_id === e.id)
                          const notes = lireNotes(e.description)
                          const route = routeEvenement(e, state.endroits), visio = visioMontree(e), signe = fete ? null : signeDe(e, state.me.id)
                          // le lien Google Maps est déjà derrière le lieu, celui de la visio derrière « En visio » : pas deux fois
                          const liens = notes.seuls.filter((l) => l.url !== visio && (l !== notes.carte || !e.lieu || !route)).slice(0, 2)
                          const puces = wishlists.length > 0 || !!pieces || !!album || liens.length > 0
                          // le jour une seule fois : les suivants du même jour se rangent dessous
                          const date = k > 0 ? (
                            <span className="w-[44px] shrink-0" aria-hidden="true" />
                          ) : (
                            // la date sur une lavande très pâle, la même pour tous (Elisa, 25 déc. : trop de couleurs) ; aujourd'hui, en violet plein
                            <span
                              data-reste="date"
                              className={`flex h-[48px] w-[44px] shrink-0 flex-col items-center justify-center rounded-[13px] leading-none ${i ? 'anim-fondu' : ''} ${today ? 'bg-teinte text-white' : 'bg-teinte-doux/60 text-encre'}`}
                            >
                              <span className="jour-tuile text-[11px] font-bold uppercase tracking-[0.03em]">{at.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span>
                              <span className="mt-0.5 font-rond text-[19px] font-semibold">{at.getDate()}</span>
                            </span>
                          )
                          return (
                            <Repli key={e.id} retire={cleEvenement(e.id)} ferme={retrait?.phase === 'part' && !jourParti}>
                            {retrait ? (
                              <LigneRetiree nom={titreCalendrier(e)} retrait={retrait} icone={date} className={`${k > 0 ? 'min-h-[60px] [background:linear-gradient(var(--color-trait),var(--color-trait))_70px_0/100%_1px_no-repeat]' : 'min-h-[72px]'} pl-3.5 pr-3`} />
                            ) : (<>
                            <LigneEvt id={`evt-${e.id}`} onOpen={() => setOpen({ e, at })} className="flex items-start gap-3 pl-3.5">
                              <span className={`flex w-[44px] shrink-0 ${k > 0 ? '' : 'mt-3'}`}>{date}</span>
                              <span className={`flex min-w-0 flex-1 items-start gap-2.5 pr-3.5 pt-3 ${puces ? 'pb-2' : 'pb-3'} ${k > 0 ? 'border-t border-trait' : ''}`}>
                                <span className="min-w-0 flex-1">
                                  <span id={`evt-${e.id}-t`} data-nom="" aria-hidden="true" className="block wrap-break-word text-corps font-semibold leading-snug text-pretty">{titreCalendrier(e)}{signe && <span className="sr-only">, {DIT[signe]}</span>}</span>
                                  {/* (avec l'île : à l'étroit, elle passe seule à la ligne, l'heure reste entière) */}
                                  <span id={`evt-${e.id}-q`} aria-hidden="true" className={`mt-0.5 text-note ${enDirect.includes(e.id) ? 'flex flex-wrap items-center gap-x-1.5' : 'block'} ${today ? 'font-semibold text-encre' : 'text-brume'}`}>
                                    {/* la date entière, pour VoiceOver : la ligne dit « Dans 25 jours » */}
                                    <span className="sr-only">{at.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}, </span>
                                    {enDirect.includes(e.id) ? <><span>{quandListe(e, at, { auj: start, premier: k === 0, date: filtreAnniv })}</span><IleDirect /></> : quandListe(e, at, { auj: start, premier: k === 0, date: filtreAnniv })}
                                  </span>
                                  {/* le lieu et les préparatifs sur une même ligne quand ils tiennent, sinon l'un sous l'autre */}
                                  {(e.lieu || visio || prep) && (
                                    <span className="mt-1.5 flex flex-wrap items-start gap-x-4 gap-y-2.5">
                                      <LieuSobre ev={e} endroits={state.endroits} />
                                      {prep && (
                                        // « 2 préparatifs restants » (Elisa, 25 déc.) : en gris, et plus appuyé quand ça presse et qu'il en reste.
                                        // Plus de pêche ni de vert (Elisa, 19 déc. : « trop de couleur au niveau de l'événement »)
                                        <span data-lu="" className={`agir-sobre whitespace-nowrap ${prep.faites < prep.total && at.getTime() - Date.now() < 2 * 86400000 ? 'font-semibold' : ''}`}>
                                          <ListChecks strokeWidth={2.2} aria-hidden="true" />
                                          {/* le nombre saute quand un proche coche un préparatif (pas de notification) */}
                                          {prep.faites >= prep.total ? <span>{textePreparatifs(prep)}</span> : <span><Nombre n={resteAPreparer(prep)} /> {motsPreparatifs(resteAPreparer(prep))}</span>}
                                        </span>
                                      )}
                                    </span>
                                  )}
                                  {/* la note, en entier quand elle est courte ; plus longue, elle reste dans la fiche */}
                                  {notes.texte && notes.texte.length <= 140 && <span className={`block wrap-break-word ${e.lieu || visio || prep ? 'mt-2' : 'mt-0.5'} text-note text-brume text-pretty`}><TexteNotes morceaux={notes.morceaux} /></span>}
                                </span>
                                {/* un anniversaire : sa tête, et le gâteau dans le coin ; sinon les têtes, puis l'image avec sa maison ou son
                                    cadenas dans le coin, comme sur l'accueil et dans le calendrier (Elisa, 25 déc.) */}
                                {fete ? (
                                  <span className="relative mb-1 mr-1 flex shrink-0">
                                    <Avatar m={fete} size={40} />
                                    <span className="absolute -bottom-1.5 -right-1.5 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-carte shadow-[0_1px_3px_rgba(29,26,43,0.2)]"><EventIcon event={e} size={15} /></span>
                                  </span>
                                ) : (
                                  <span className="flex shrink-0 items-center gap-2.5" aria-hidden="true"><Qui e={e} taille={26} /><ImageSignee e={e} taille={36} /></span>
                                )}
                              </span>
                            </LigneEvt>
                            {/* ce qu'on peut faire d'un toucher, sans ouvrir la fiche : ses idées cadeaux, le billet en grand, un lien.
                                L'icône en violet, le mot en gris, comme dans le calendrier (Elisa, 26 déc. : « corrige ailleurs ») */}
                            {puces && (
                              <div className="flex flex-wrap gap-x-5 gap-y-5 pb-3.5 pl-[70px] pr-3.5 pt-0.5">
                                {wishlists.map((w) => (
                                  <button key={w.membre + w.occasion} type="button" onClick={() => (tap(), demanderEnvies(w))} className="presse doigt agir-sobre">
                                    <Gift strokeWidth={2.2} aria-hidden="true" /><span>{w.membre === state.me.id ? 'Ma wishlist' : fete ? 'Idées cadeaux' : `Wishlist ${elideDe(state.members.find((m) => m.id === w.membre)?.display_name ?? 'un proche')}`}</span>
                                  </button>
                                ))}
                                {pieces && (
                                  <button type="button" onClick={() => (tap(), pieces.format === 'image' ? setBilletVu({ e, at }) : setOpen({ e, at }))} className="presse doigt agir-sobre">
                                    <IconePiece strokeWidth={2.2} aria-hidden="true" /><span>{pieces.libelle}</span>
                                  </button>
                                )}
                                {album && (
                                  <button type="button" onClick={() => (tap(), demanderAlbum(album.id))} className="presse doigt agir-sobre">
                                    <Images strokeWidth={2.2} aria-hidden="true" /><span>Album</span>
                                  </button>
                                )}
                                {liens.map((l) => <PuceLien key={l.url} lien={l} sobre />)}
                              </div>
                            )}
                            </>)}
                            </Repli>
                          )
                        })}
                      </div>
                      </div>
                      </Repli>
                      )
                    })}
                  </div>
                </section>
                </Repli>
              )
            })}
            </div>
          )}
          {/* « Anniversaires » : ceux des proches qui manquent, à ajouter d'un toucher */}
          {filtreAnniv && (
            <div className="mb-6">
              {coming.length === 0 && <MochiVide pose="gateau" texte="Aucun anniversaire dans l’agenda pour l’instant." />}
              {sansAnniv.length > 0 && (
                <div className="groupe agenda-entre mx-4 shadow-carte" style={entree(rangDuJour.size)}>
                  {sansAnniv.map((m, i) => (
                    <button key={m.id} type="button" onClick={() => (tap(), setAdding({ pour: m }))} className={`presse-ligne flex min-h-[56px] w-full items-center gap-3 px-3.5 text-left ${i < sansAnniv.length - 1 ? 'border-b border-trait' : ''}`}>
                      <Avatar m={m} size={36} />
                      <span className="min-w-0 flex-1 text-corps">Ajouter l’anniversaire de <span className="font-semibold">{m.display_name}</span></span>
                      <Plus size={18} strokeWidth={2.6} className="shrink-0 text-teinte" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          </>
        ) : null}
        {seg === 'budget' && <Budget actif={actif} demande={raccourciBudget} onPris={() => setRaccourciBudget(undefined)} />}
        {listesVisitees.map((kind) => (
          <div key={kind} hidden={!(seg === kind || (kind === 'course' && seg === 'repas')) || undefined}>
            <FeuillesEnPause pause={!(seg === kind || (kind === 'course' && seg === 'repas'))}>
              <Liste kind={kind} actif={seg === kind || (kind === 'course' && seg === 'repas')} vue={actif} repas={kind === 'course' && seg === 'repas'} onVoirCourses={() => setSeg('course')} raccourci={kind === 'tache' ? raccourciTaches : raccourciCourses} onEvenement={(e) => setOpen({ e, at: nextOccurrence(e) })} onModifierEvenement={e => setEdition({ id: e.id, origine: seg })} onEvenementLu={(m, billet, aVerifier) => (choisirSegment('agenda'), setModeleLien({ m, billet, aVerifier }))} />
            </FeuillesEnPause>
          </div>
        ))}
      </Screen>
      {/* (hors de l'écran qui défile : elle le couvre en entier) */}
      {deux && <DeuxPage enfant={deux} onClose={() => setDeux(null)} />}
      <FeuillesEnPause pause={pauseAgenda}>
        {ajoutCours && <AjoutCoursSheet enfant0={ajoutCours.enfant} mode0={ajoutCours.mode} onClose={() => setAjoutCours(null)} />}
        {adding && <EventSheet day={adding.day} kind={adding.pour ? 'anniversaire' : adding.kind} titre0={adding.pour?.display_name} qui0={adding.pour ? [adding.pour.id] : undefined} onClose={() => setAdding(null)} />}
      </FeuillesEnPause>
      <FeuillesEnPause pause={seg !== edition?.origine || !!open || !!billetVu}>
        {evenementEnEdition && peutModifierEvenement(evenementEnEdition, state.members, state.me) && <EventSheet event={evenementEnEdition} onClose={() => setEdition(null)} />}
      </FeuillesEnPause>
      {open && <EventDetailSheet key={open.e.id} event={state.events.find((x) => x.id === open.e.id) ?? open.e} at={open.at} onClose={() => setOpen(null)} />}
    </>
  )
}

