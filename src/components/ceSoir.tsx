// « Ce soir, on mange quoi ? » sur la Maison (Elisa, 2 déc. : « les recettes sur la Maison… une carte avec une recette
// de saison y donnerait accès d'un toucher »), reliée à l'onglet « Repas » (Elisa, 15 déc. : « faire le lien avec
// l'onglet repas… planifier votre premier repas, avec une proposition »). Le titre suit l'heure (ce midi, ce soir,
// demain). Le repas est prévu : la carte le dit (« Au menu ce soir »). Sinon, l'idée du jour, la même pour toute la
// famille et qui va avec les préférences de la maison ; « une autre idée » fait défiler les suivantes, « Mettre au
// menu » la pose dans la semaine. « Mes repas » ouvre l'onglet, sur ce jour-là.
// La recette et la liste des recettes s'ouvrent ici, sur la Maison ; « Ajouter à mes courses » confie les ingrédients à
// la liste de courses et y emmène, pour les voir arriver.
import { CalendarPlus, Check, ChevronRight, Leaf, Shuffle, Sparkles, TriangleAlert, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { Go } from '../App'
import { ecrireArticle, lireArticle, memeArticle } from '../lib/courses'
import { avertissement, conflitsDe, useCuisine } from '../lib/cuisine'
import { demanderOrganiser } from '../lib/demandes'
import { duree, preparationDe } from '../lib/etapes'
import { petille } from '../lib/fete'
import { success, tap } from '../lib/haptic'
import { dateDe, ideesPourLaMaison, jourDuProchainRepas, lireCreneaux, lundiDe, platsDu, prochainRepas, recetteDe, useMenus } from '../lib/menus'
import { estDeSaison, type Recette } from '../lib/recettes'
import { useHome } from '../lib/store'
import { Vignette } from './menus'
import { useMaintenant } from './nuits'
import { RecetteSheet, RecettesPage } from './recettes'
import { AuDessus } from './ui'

const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export function CeSoir({ go }: { go: (t: Go) => void }) {
  const { state, api, run } = useHome()
  const fid = state.family.id
  const maintenant = useMaintenant()
  const { menus, charge, erreur, poser, retirer } = useMenus(api, fid, lundiDe(jourDuProchainRepas(maintenant)))
  const { prefs, charge: prefsLues } = useCuisine(api, fid)
  // sans réponse des préférences (pas de réseau), on n'attend pas pour toujours
  const [patience, setPatience] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setPatience(false), 4000)
    return () => window.clearTimeout(t)
  }, [])
  const pret = charge && (prefsLues || !patience)

  const { jour, repas, quand } = prochainRepas(maintenant, menus, lireCreneaux(fid))
  const cleRepas = `${jour}|${repas}`
  const plats = platsDu(menus, jour, repas)
  const plat = plats[0] ?? null
  const auMenu = menus.map((m) => m.recette).join()
  const idees = useMemo(() => ideesPourLaMaison(jour, repas, prefs, auMenu.split(',')), [jour, repas, prefs, auMenu])
  // l'idée qu'on regarde : la première est celle du jour ; pour un autre repas, on repart de la sienne
  const [choix, setChoix] = useState({ repas: cleRepas, n: 0 })
  const n = choix.repas === cleRepas ? choix.n : 0
  const [ouverte, setOuverte] = useState<Recette | null>(null)
  const [toutes, setToutes] = useState(false)
  // tout juste mis au menu : de quoi revenir en arrière, quelques secondes
  const [pose, setPose] = useState<{ id: string; n: number } | null>(null)
  useEffect(() => {
    if (!pose) return
    const t = window.setTimeout(() => setPose(null), 7000)
    return () => window.clearTimeout(t)
  }, [pose])

  const r = plat ? recetteDe(plat) : idees.length ? idees[n % idees.length] : null
  const prep = r ? preparationDe(r.id) : null
  const alerte = plat && r ? avertissement(conflitsDe(r, prefs)) : null
  const courses = state.items.filter((i) => i.kind === 'course' && !i.done)
  // les repas à venir cette semaine-là (le midi et le soir d'un même jour comptent pour deux)
  const aVenir = new Set(menus.filter((m) => m.jour >= jour).map((m) => `${m.jour}|${m.repas}`)).size
  const premier = pret && !erreur && !menus.length
  const mesRepas = () => {
    tap()
    demanderOrganiser({ seg: 'repas', jour })
    go('organiser')
  }
  const mettreAuMenu = (bouton: Element) => {
    if (!r) return
    petille(bouton)
    success()
    const [id] = poser([{ jour, repas, recette: r.id, titre: null, ordre: 0, portions: null, batch: false }], state.me.id)
    setPose({ id, n })
  }
  const annuler = () => {
    if (!pose) return
    tap()
    retirer([pose.id])
    setChoix({ repas: cleRepas, n: pose.n })
    setPose(null)
  }
  const nom = r?.nom ?? plat?.titre ?? ''
  const details = [prep && duree(prep.minutes), prep && (prep.difficulte === 'facile' ? 'Facile' : 'Moyen'), plats.length > 1 && `+ ${plats.length - 1} plat${plats.length > 2 ? 's' : ''}`].filter(Boolean).join(' · ')
  return (
    <section className="mx-4 mt-[13px]" aria-labelledby="home-ce-soir">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 px-1">
        <h2 id="home-ce-soir" className="font-rond text-titre3">{plat ? `Au menu ${quand}` : <>{majuscule(quand)}, on mange quoi{'\u202F'}?</>}</h2>
        {/* la zone à toucher garde ses 44 px sans écarter le titre de ce qui l'entoure */}
        <button type="button" onClick={() => setToutes(true)} className="presse -my-2.5 min-h-11 rounded-lg px-1 text-note font-bold text-teinte-fonce" aria-label="Toutes les recettes">
          Recettes
        </button>
      </div>
      <div className="rounded-groupe bg-carte p-2 shadow-carte" aria-busy={!pret}>
        {!pret ? (
          <div role="status" aria-label="Je regarde tes repas…" className="flex min-h-[128px] items-start gap-3">
            <span className="h-[72px] w-[72px] shrink-0 animate-pulse rounded-[18px] bg-doux motion-reduce:animate-none" aria-hidden="true" />
            <span className="flex-1 space-y-2.5 pt-3" aria-hidden="true">
              <span className="block h-4 w-2/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none" />
              <span className="block h-3 w-1/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none" />
            </span>
          </div>
        ) : (
          <>
            {/* rien de prévu de toute la semaine : on invite à commencer, la proposition est juste dessous */}
            {premier && (
              <p className="anim-fondu flex items-center gap-1.5 px-1.5 pb-2 pt-1 text-note font-bold text-teinte-fonce">
                <Sparkles size={15} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> Planifie ton premier repas de la semaine
              </p>
            )}
            {(r || plat) ? (
              <div className="flex items-center gap-1 pr-0.5">
                <button type="button" onClick={() => (r ? setOuverte(r) : mesRepas())} className="presse flex min-w-0 flex-1 items-center gap-3 rounded-[16px] text-left"
                  aria-label={plat ? `${majuscule(quand)} : ${nom}. ${r ? 'Voir la recette' : 'Voir mes repas'}` : `${n ? 'Une idée' : 'L’idée du jour'} : ${nom}. Voir la recette`}>
                  <span key={r?.id ?? nom} className={n || pose ? 'idee-visuel block' : 'block'}>
                    <Vignette r={r} titre={plat?.titre} taille={72} batch={plat?.batch} pret={!!plat?.pret} />
                  </span>
                  {/* une hauteur qui ne change pas d'une idée à l'autre (« De saison », un nom sur deux lignes, la durée :
                      tout tient) : rien ne saute dessous ; en très grand texte, la carte peut grandir */}
                  <span key={`t-${r?.id ?? nom}`} className={`${n ? 'idee-texte ' : ''}flex min-h-[80px] min-w-0 flex-1 flex-col justify-center`}>
                    {alerte?.grave ? (
                      <span className="flex items-center gap-1 text-mini font-bold text-[#C0392B]"><TriangleAlert size={12} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /> {alerte.texte}</span>
                    ) : plat?.batch && plat.pret ? (
                      <span className="flex items-center gap-1 text-mini font-bold text-vert-fonce"><Check size={12} strokeWidth={3.2} aria-hidden="true" /> Prêt, à réchauffer</span>
                    ) : r && estDeSaison(r, dateDe(jour)) ? (
                      <span className="flex items-center gap-1 text-mini font-bold text-vert-fonce"><Leaf size={12} strokeWidth={2.6} aria-hidden="true" /> De saison</span>
                    ) : null}
                    <span className="idee-nom font-rond text-appel font-bold leading-[1.22] text-encre">{nom}</span>
                    {details && <span className="mt-0.5 text-note text-brume">{details}</span>}
                  </span>
                </button>
                {!plat && idees.length > 1 && (
                  <button
                    type="button"
                    data-haptique="choix"
                    onClick={() => setChoix({ repas: cleRepas, n: n + 1 })}
                    aria-label="Une autre idée"
                    className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neutre text-encre/80"
                  >
                    <span key={n} className={n ? 'idee-melange inline-flex' : 'inline-flex'}>
                      <Shuffle size={18} strokeWidth={2.4} aria-hidden="true" />
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <p className="px-1.5 py-3 text-note text-brume">Aucune idée ne convient à toute la maison aujourd’hui. Choisis parmi toutes les recettes.</p>
            )}
            {/* le lien avec l'onglet « Repas » : mettre l'idée au menu, ou voir la semaine */}
            <div className="mt-2 flex items-center gap-2 border-t border-trait pt-1.5">
              {plat ? (
                pose && pose.id === plat.id ? (
                  <button type="button" onClick={annuler} className="presse anim-fondu flex min-h-10 items-center gap-1.5 rounded-full bg-neutre px-3.5 text-note font-bold text-encre">
                    <Undo2 size={15} strokeWidth={2.5} aria-hidden="true" /> Annuler
                  </button>
                ) : (
                  <span className="px-1.5 text-note text-brume">{aVenir > 1 ? `${aVenir} repas à venir` : 'Et les autres jours ?'}</span>
                )
              ) : r && !erreur && (
                <button type="button" onClick={(e) => mettreAuMenu(e.currentTarget)} className="presse flex min-h-10 items-center gap-1.5 rounded-full bg-teinte px-4 text-note font-bold text-white">
                  <CalendarPlus size={16} strokeWidth={2.4} aria-hidden="true" /> Mettre au menu
                </button>
              )}
              <button type="button" onClick={mesRepas} className="presse ml-auto flex min-h-10 items-center gap-0.5 rounded-full pl-2.5 pr-1 text-note font-bold text-teinte-fonce">
                Mes repas <ChevronRight size={16} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>
      <AuDessus>
        {/* la liste des recettes reste montée sous la recette ouverte : au retour, rien ne bouge */}
        {toutes && (
          <div className="contents" aria-hidden={ouverte ? true : undefined}>
            <RecettesPage
              retour="Maison"
              onClose={() => setToutes(false)}
              onChoisir={(x) => {
                if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
                setOuverte(x)
              }}
            />
          </div>
        )}
        {ouverte && (
          <RecetteSheet
            key={ouverte.id}
            recette={ouverte}
            onClose={() => setOuverte(null)}
            dejaDansLaListe={(nom) => courses.some((i) => memeArticle(lireArticle(i.title).nom, nom))}
            // les ingrédients partent dans la liste de courses, qui les range à sa façon ; on y va pour les voir arriver
            onAjouter={(articles) => {
              demanderOrganiser({ seg: 'course', ajouter: { recette: ouverte.id, articles } })
              setOuverte(null)
              setToutes(false)
              go('organiser')
            }}
            // l'ingrédient en plus d'une astuce : ajouté tout de suite, sans quitter la recette
            onAjouterUn={(nom) => void run((api) => api.addItem(state.family.id, state.me.id, 'course', ecrireArticle({ nom, qte: '' }), null, null))}
          />
        )}
      </AuDessus>
    </section>
  )
}
