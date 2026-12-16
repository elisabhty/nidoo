// « Ce soir, on mange quoi ? » sur la Maison (Elisa, 2 déc. : « les recettes sur la Maison… une carte avec une recette
// de saison y donnerait accès d'un toucher »), reliée à l'onglet « Repas » (Elisa, 15 déc. : « faire le lien avec
// l'onglet repas… planifier votre premier repas, avec une proposition »). Le titre suit l'heure (ce midi, ce soir,
// demain). Le repas est prévu : la carte le dit (« Au menu ce soir »). Sinon, l'idée du jour, la même pour toute la
// famille et qui va avec les préférences de la maison ; « une autre idée » fait défiler les suivantes. Sa maquette du
// 15 déc. : « Mettre au menu » demande quand et pour combien, « ⋮ » modifie ou retire le plat prévu, « Mes repas »
// montre ceux à venir et mène à l'onglet (repasMaison.tsx) ; chaque changement peut s'annuler. Depuis sa maquette de la
// Maison (15 déc., le soir), c'est le premier onglet de la pile du moment (pileMaison.tsx) : les idées défilent avec ‹ et
// ›, et quand le repas est prévu, les convives se règlent là, d'un toucher.
// La recette et la liste des recettes s'ouvrent ici, sur la Maison ; « Ajouter à mes courses » confie les ingrédients à
// la liste de courses et y emmène, pour les voir arriver.
import { CalendarPlus, ChevronLeft, ChevronRight, EllipsisVertical, Leaf, Minus, Pencil, Plus, Sprout, Trash2, TriangleAlert } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Go } from '../App'
import { ecrireArticle, lireArticle, memeArticle } from '../lib/courses'
import { plusJours } from '../lib/cours'
import { avertissement, conflitsDe, personnesDe, useCuisine } from '../lib/cuisine'
import { demanderOrganiser } from '../lib/demandes'
import { petille } from '../lib/fete'
import { choc, select, success, tap } from '../lib/haptic'
import { creneauEnClair, dateDe, ideesPourLaMaison, jourDuProchainRepas, lundiDe, nombreDeRepas, platsDu, prochainRepas, recetteDe, repasAVenir, useMenus, type Creneau, type Menu } from '../lib/menus'
import { recolteDans } from '../lib/potager'
import { estDeSaison, type Recette } from '../lib/recettes'
import { useHome } from '../lib/store'
import { Vignette } from './menus'
import { useMaintenant } from './nuits'
import { RecetteSheet, RecettesPage } from './recettes'
import { detailsDe, MenuBulle, MettreAuMenuSheet, RepasAVenirSheet } from './repasMaison'
import { AuDessus, Nombre } from './ui'

const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export function CeSoir({ go, onQuand }: { go: (t: Go) => void; /** de quel repas on parle (« ce soir ») : le nom de l'onglet */ onQuand?: (quand: string) => void }) {
  const { state, api, run, toast } = useHome()
  const fid = state.family.id
  const maintenant = useMaintenant()
  // cette semaine et la suivante : le dimanche aussi, « Mes repas » montre ce qui vient
  const lundi = lundiDe(jourDuProchainRepas(maintenant))
  const semaine = useMenus(api, fid, lundi)
  const suivante = useMenus(api, fid, plusJours(lundi, 7))
  // (un plat passé d'une semaine à l'autre est dans les deux le temps que tout se relise)
  const menus = useMemo(() => [...new Map([...suivante.menus, ...semaine.menus].map((m) => [m.id, m])).values()], [semaine.menus, suivante.menus])
  const cote = (jour: string) => (jour > semaine.jours[6] ? suivante : semaine)
  const { erreur } = semaine
  const { prefs, charge: prefsLues } = useCuisine(api, fid)
  // sans réponse des préférences (pas de réseau), on n'attend pas pour toujours
  const [patience, setPatience] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setPatience(false), 4000)
    return () => window.clearTimeout(t)
  }, [])
  const pret = semaine.charge && suivante.charge && (prefsLues || !patience)

  const { jour, repas, quand } = prochainRepas(maintenant, menus)
  const cleRepas = `${jour}|${repas}`
  useEffect(() => onQuand?.(quand), [quand]) // eslint-disable-line react-hooks/exhaustive-deps
  const plats = platsDu(menus, jour, repas)
  const plat = plats[0] ?? null
  const auMenu = menus.map((m) => m.recette).join()
  const idees = useMemo(() => ideesPourLaMaison(jour, repas, prefs, auMenu.split(',')), [jour, repas, prefs, auMenu])
  // l'idée qu'on regarde : la première est celle du jour ; pour un autre repas, on repart de la sienne
  const [choix, setChoix] = useState({ repas: cleRepas, n: 0 })
  const n = choix.repas === cleRepas ? choix.n : 0
  const [ouverte, setOuverte] = useState<{ r: Recette; pour?: number } | null>(null)
  const [toutes, setToutes] = useState(false)
  /** la feuille ouverte : mettre l'idée au menu, modifier le plat prévu, ou les repas à venir */
  const [feuille, setFeuille] = useState<{ k: 'poser'; recette: Recette } | { k: 'modifier'; plat: Menu } | { k: 'repas' } | null>(null)
  const [options, setOptions] = useState<HTMLElement | null>(null)
  useEffect(() => { if (!plat) setOptions(null) }, [plat])
  /** le dernier plat ajouté : repéré dans « Mes repas », jusqu'à ce qu'on l'ait vu */
  const [ajoute, setAjoute] = useState<string | null>(null)

  const r = plat ? recetteDe(plat) : idees.length ? idees[((n % idees.length) + idees.length) % idees.length] : null
  const [sens, setSens] = useState<1 | -1>(1)
  const idee = (pas: 1 | -1) => (setSens(pas), setChoix({ repas: cleRepas, n: n + pas }))
  const alerte = plat && r ? avertissement(conflitsDe(r, prefs)) : null
  const courses = state.items.filter((i) => i.kind === 'course' && !i.done)
  const personnes = prefs.fait ? personnesDe(prefs) : Math.max(1, state.members.length)
  const aVenir = repasAVenir(menus, maintenant)
  const nbAVenir = nombreDeRepas(aVenir)

  // le serveur a refusé ce qu'on vient de faire (la carte est revenue comme avant) : on le dit
  const agi = useRef(0)
  const refuse = semaine.erreur || suivante.erreur
  useEffect(() => {
    if (!refuse || Date.now() - agi.current > 15000) return
    agi.current = 0
    toast('Ça n’a pas été enregistré. Réessaie.', 'err')
  }, [refuse, toast])

  const fermer = () => setFeuille(null)
  const ordreAu = (c: Creneau, sauf?: string) => Math.max(-1, ...platsDu(menus, c.jour, c.repas).filter((m) => m.id !== sauf).map((m) => m.ordre)) + 1
  const mettreAuMenu = (recette: Recette, c: Creneau, portions: number | null, bouton: Element) => {
    petille(bouton)
    success()
    agi.current = Date.now()
    const ici = cote(c.jour)
    const [id] = ici.poser([{ ...c, recette: recette.id, titre: null, ordre: ordreAu(c), portions, batch: false }], state.me.id)
    const avant = { repas: cleRepas, n }
    setAjoute(id)
    fermer()
    toast(`Ajouté au menu de ${creneauEnClair(c, maintenant)}`, 'ok', {
      label: 'Annuler',
      run: () => {
        ici.retirer([id])
        setChoix(avant)
      },
    })
  }
  const modifier = (p: Menu, c: Creneau, portions: number | null) => {
    fermer()
    const bouge = c.jour !== p.jour || c.repas !== p.repas
    if (!bouge && portions === p.portions) return
    success()
    agi.current = Date.now()
    const ici = cote(p.jour)
    ici.changer(p.id, { ...c, portions, ...(bouge ? { ordre: ordreAu(c, p.id) } : {}) })
    toast(bouge ? `Déplacé à ${creneauEnClair(c, maintenant)}` : `Au menu pour ${portions ?? personnes} personne${(portions ?? personnes) > 1 ? 's' : ''}`, 'ok', {
      label: 'Annuler',
      run: () => ici.changer(p.id, { jour: p.jour, repas: p.repas, ordre: p.ordre, portions: p.portions }),
    })
  }
  const retirer = (p: Menu) => {
    choc()
    agi.current = Date.now()
    const ici = cote(p.jour)
    ici.retirer([p.id])
    const { id: _id, family_id: _f, added_by: _par, created_at: _quand, ...plat } = p
    toast('Retiré du menu', 'ok', { label: 'Annuler', run: () => void ici.poser([plat], p.added_by ?? state.me.id) })
  }
  const maSemaine = () => {
    tap()
    fermer()
    demanderOrganiser({ seg: 'repas', jour })
    go('organiser')
  }
  const voirLesRepas = () => setFeuille({ k: 'repas' })
  // les convives du plat prévu : le chiffre suit le doigt, l'enregistrement part quand on a fini de toucher
  const [convives, setConvives] = useState<{ id: string; n: number } | null>(null)
  const combien = plat ? (convives?.id === plat.id ? convives.n : plat.portions ?? personnes) : personnes
  const aGarder = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (!convives || !plat || convives.id !== plat.id) return
    const ecrire = () => {
      aGarder.current = null
      window.clearTimeout(t)
      setConvives(null)
      if (convives.n === (plat.portions ?? personnes)) return
      agi.current = Date.now()
      cote(plat.jour).changer(plat.id, { portions: convives.n })
    }
    aGarder.current = ecrire
    const t = window.setTimeout(ecrire, 700)
    return () => window.clearTimeout(t)
  }, [convives]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => aGarder.current?.(), [])
  const regler = (pas: 1 | -1) => {
    if (!plat) return
    const k = combien + pas
    if (k < 1 || k > 30) return choc()
    select()
    setConvives({ id: plat.id, n: k })
  }
  const duPotager = r ? recolteDans(r.ingredients.map((i) => i.nom), state.recoltes ?? {}) : null
  const nom = r?.nom ?? plat?.titre ?? ''
  const details = [detailsDe(r), plats.length > 1 && `+ ${plats.length - 1} plat${plats.length > 2 ? 's' : ''}`].filter(Boolean).join(' · ')
  const FLECHE = 'presse cible grid h-9 w-9 shrink-0 place-items-center rounded-full bg-neutre text-encre/75'
  return (
    <>
      <h3 className="sr-only">{plat ? `Au menu ${quand}` : `${majuscule(quand)}, on mange quoi\u202F?`}</h3>
      <div aria-busy={!pret}>
        {!pret ? (
          <div role="status" aria-label="Je regarde tes repas…" className="flex min-h-[145px] items-start gap-3.5">
            <span className="h-[72px] w-[72px] shrink-0 animate-pulse rounded-[20px] bg-doux motion-reduce:animate-none" aria-hidden="true" />
            <span className="flex-1 space-y-2.5 pt-4" aria-hidden="true">
              <span className="block h-4 w-2/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none" />
              <span className="block h-3 w-1/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none" />
            </span>
          </div>
        ) : (
          <>
            {(r || plat) ? (
              <div className="flex items-center gap-2">
                {!plat && idees.length > 1 && (
                  <button type="button" data-haptique="choix" onClick={() => idee(-1)} aria-label="L’idée d’avant" className={`${FLECHE} -ml-1`}><ChevronLeft size={18} strokeWidth={2.6} aria-hidden="true" /></button>
                )}
                <button type="button" onClick={() => (r ? setOuverte({ r, pour: plat ? combien : undefined }) : voirLesRepas())} className="presse flex min-w-0 flex-1 items-center gap-3 rounded-[20px] text-left"
                  aria-label={plat ? `Au menu ${quand}, pour ${combien} : ${nom}. ${r ? 'Voir la recette' : 'Voir mes repas'}` : `${n ? 'Une idée' : 'L’idée du jour'} : ${nom}. Voir la recette`}>
                  <span key={r?.id ?? nom} className={n || ajoute ? 'idee-visuel block' : 'block'}>
                    <Vignette r={r} titre={plat?.titre} taille={72} valide={!!plat} batch={plat?.batch} pret={!!plat?.pret} />
                  </span>
                  {/* une hauteur qui ne change pas d'une idée à l'autre (la pastille, un nom sur deux lignes, la durée :
                      tout tient) : rien ne saute dessous ; en très grand texte, la carte peut grandir */}
                  <span key={`t-${r?.id ?? nom}`} className={`${n ? (sens > 0 ? 'anim-glisse-g ' : 'anim-glisse-d ') : ''}flex min-h-[88px] min-w-0 flex-1 flex-col items-start justify-center`}>
                    {alerte?.grave ? (
                      <span className="flex items-center gap-1 text-mini font-bold text-[#C0392B]"><TriangleAlert size={13} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /> {alerte.texte}</span>
                    ) : plat ? (
                      // au menu : la coche ronde sur l'image le dit, l'onglet dit de quel repas ; ici, seulement s'il est déjà cuisiné
                      plat.batch && plat.pret ? <span className="text-mini font-bold text-vert-fonce">Prêt, à réchauffer</span> : null
                    ) : duPotager ? (
                      <span className="flex items-center gap-1 rounded-full bg-vert-doux px-2 py-0.5 text-mini font-bold text-vert-fonce"><Sprout size={13} strokeWidth={2.5} aria-hidden="true" /> {duPotager} du potager</span>
                    ) : r && estDeSaison(r, dateDe(jour)) ? (
                      <span className="flex items-center gap-1 rounded-full bg-vert-doux px-2 py-0.5 text-mini font-bold text-vert-fonce"><Leaf size={12} strokeWidth={2.5} aria-hidden="true" /> De saison</span>
                    ) : null}
                    <span className="idee-nom font-rond [&:not(:first-child)]:mt-1 text-[17.5px] font-bold leading-[1.2] text-encre">{nom}</span>
                    {details && <span className="mt-0.5 text-note text-brume">{details}</span>}
                  </span>
                </button>
                {plat ? (
                  <button type="button" onClick={(e) => (tap(), setOptions(e.currentTarget))} aria-haspopup="menu" aria-expanded={!!options} aria-label={`Options : ${nom}`} className="presse -mr-2 grid h-11 w-10 shrink-0 place-items-center rounded-full text-brume">
                    <EllipsisVertical size={20} strokeWidth={2.4} aria-hidden="true" />
                  </button>
                ) : idees.length > 1 && (
                  <button type="button" data-haptique="choix" onClick={() => idee(1)} aria-label="Une autre idée" className={`${FLECHE} -mr-1`}><ChevronRight size={18} strokeWidth={2.6} aria-hidden="true" /></button>
                )}
              </div>
            ) : (
              <p className="py-3 text-note text-brume">Aucune idée ne convient à toute la maison aujourd’hui. Choisis parmi toutes les recettes.</p>
            )}
            <div className="pile-pied">
              {plat && !erreur ? (
                <div role="group" aria-label="Les convives" className="flex min-h-11 items-center gap-0.5">
                  <button type="button" onClick={() => regler(-1)} aria-label="Un convive de moins" className="presse cible grid h-8 w-8 place-items-center rounded-full bg-neutre text-encre"><Minus size={15} strokeWidth={2.8} aria-hidden="true" /></button>
                  <span className="min-w-[74px] max-[379px]:min-w-[66px] text-center text-note font-bold tabular-nums" aria-live="polite"><Nombre n={combien} /> convive{combien > 1 ? 's' : ''}</span>
                  <button type="button" onClick={() => regler(1)} aria-label="Un convive de plus" className="presse cible grid h-8 w-8 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><Plus size={15} strokeWidth={2.8} aria-hidden="true" /></button>
                </div>
              ) : r && !erreur ? (
                <button type="button" onClick={() => setFeuille({ k: 'poser', recette: r })} className="presse flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-teinte px-3 text-note font-bold text-white max-[379px]:px-3.5">
                  <CalendarPlus size={16} strokeWidth={2.3} className="max-[379px]:hidden" aria-hidden="true" /> Mettre au menu
                </button>
              ) : null}
              <span className="ml-auto flex items-center">
                <button type="button" onClick={() => setToutes(true)} className="pile-lien presse" aria-label="Toutes les recettes">Recettes <ChevronRight size={14} strokeWidth={2.8} className="mt-px shrink-0" aria-hidden="true" /></button>
                <button type="button" onClick={voirLesRepas} className="pile-lien presse" aria-label={nbAVenir ? `Mes repas, ${nbAVenir} à venir` : 'Mes repas'}>Mes repas <ChevronRight size={14} strokeWidth={2.8} className="mt-px shrink-0" aria-hidden="true" /></button>
              </span>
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
              // les courses du batch ou de la semaine (Elisa, 16 déc. : la liste s'ouvrait d'ici sans rien pour l'envoyer)
              onCourses={(articles) => {
                success()
                demanderOrganiser({ seg: 'course', ajouter: { articles } })
                setToutes(false)
                go('organiser')
              }}
              onChoisir={(x, pour) => {
                if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
                setOuverte({ r: x, pour })
              }}
            />
          </div>
        )}
        {ouverte && (
          <RecetteSheet
            key={ouverte.r.id}
            recette={ouverte.r}
            pour={ouverte.pour}
            onClose={() => setOuverte(null)}
            dejaDansLaListe={(nom) => courses.some((i) => memeArticle(lireArticle(i.title).nom, nom))}
            // les ingrédients partent dans la liste de courses, qui les range à sa façon ; on y va pour les voir arriver
            onAjouter={(articles) => {
              demanderOrganiser({ seg: 'course', ajouter: { recette: ouverte.r.id, articles } })
              setOuverte(null)
              setToutes(false)
              go('organiser')
            }}
            // l'ingrédient en plus d'une astuce : ajouté tout de suite, sans quitter la recette
            onAjouterUn={(nom) => void run((api) => api.addItem(state.family.id, state.me.id, 'course', ecrireArticle({ nom, qte: '' }), null, null))}
          />
        )}
        {feuille?.k === 'poser' && (
          <MettreAuMenuSheet key="poser" recette={feuille.recette} depart={{ jour, repas }} menus={menus} personnes={personnes} maintenant={maintenant} onClose={fermer}
            onValider={(c, portions, bouton) => mettreAuMenu(feuille.recette, c, portions, bouton)} />
        )}
        {feuille?.k === 'modifier' && (
          <MettreAuMenuSheet key="modifier" recette={recetteDe(feuille.plat)} plat={feuille.plat} depart={{ jour: feuille.plat.jour, repas: feuille.plat.repas }} menus={menus} personnes={personnes} maintenant={maintenant} onClose={fermer}
            onValider={(c, portions) => modifier(feuille.plat, c, portions)} />
        )}
        {feuille?.k === 'repas' && (
          <RepasAVenirSheet
            menus={aVenir}
            personnes={personnes}
            maintenant={maintenant}
            ajoute={ajoute}
            idee={plat ? null : r}
            onRecette={(m) => {
              const x = recetteDe(m)
              if (!x) return
              fermer()
              setOuverte({ r: x, pour: m.portions ?? personnes })
            }}
            onPlanifier={() => r && setFeuille({ k: 'poser', recette: r })}
            onSemaine={maSemaine}
            onClose={() => (fermer(), setAjoute(null))}
          />
        )}
        {options && plat && (
          <MenuBulle bouton={options} label={`Options : ${nom}`} onClose={() => setOptions(null)} actions={[
            { label: 'Modifier les convives', icone: <Pencil size={17} strokeWidth={2.3} />, go: () => setFeuille({ k: 'modifier', plat }) },
            { label: 'Retirer du menu', icone: <Trash2 size={17} strokeWidth={2.3} />, go: () => retirer(plat), rouge: true },
          ]} />
        )}
      </AuDessus>
    </>
  )
}
