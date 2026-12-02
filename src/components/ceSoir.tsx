// « Ce soir, on mange quoi ? » sur la Maison (Elisa, 2 déc. : « les recettes sur la Maison… une carte avec une recette
// de saison y donnerait accès d'un toucher » ; jusque-là, il fallait passer par Organiser › Courses › Recettes).
// L'idée du jour est la même pour toute la famille et change chaque jour (lib/recettes.ts, ideesDuSoir) ; « une autre
// idée » fait défiler les suivantes. La recette et la liste des recettes s'ouvrent ici, sur la Maison ; « Ajouter à
// mes courses » confie les ingrédients à la liste de courses et y emmène, pour les voir arriver.
import { Leaf, Shuffle } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Go } from '../App'
import { ecrireArticle, lireArticle, memeArticle } from '../lib/courses'
import { demanderOrganiser } from '../lib/demandes'
import { duree, preparationDe } from '../lib/etapes'
import { estDeSaison, ideesDuSoir, photoDe, type Recette } from '../lib/recettes'
import { useHome } from '../lib/store'
import { RecetteSheet, RecettesSheet } from './recettes'
import { AuDessus } from './ui'

export function CeSoir({ go }: { go: (t: Go) => void }) {
  const { state, run } = useHome()
  // passé 21 h, le dîner est derrière nous : on pense à celui de demain
  const maintenant = new Date()
  const demain = maintenant.getHours() >= 21
  const cleJour = `${maintenant.toDateString()}${demain ? '+' : ''}`
  const soir = useMemo(() => {
    const d = new Date()
    if (demain) d.setDate(d.getDate() + 1)
    d.setHours(19, 0, 0, 0)
    return d
  }, [cleJour]) // eslint-disable-line react-hooks/exhaustive-deps
  const idees = useMemo(() => ideesDuSoir(soir), [soir])
  // l'idée qu'on regarde : la première est celle du jour ; un autre jour, on repart de la sienne
  const [choix, setChoix] = useState({ jour: cleJour, n: 0 })
  const n = choix.jour === cleJour ? choix.n : 0
  const [ouverte, setOuverte] = useState<Recette | null>(null)
  const [toutes, setToutes] = useState(false)
  if (!idees.length) return null
  const r = idees[n % idees.length]
  const prep = preparationDe(r.id)
  const photo = photoDe(r)
  const courses = state.items.filter((i) => i.kind === 'course' && !i.done)
  return (
    <section className="mx-4 mt-[17px]" aria-labelledby="home-ce-soir">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 px-1">
        <h2 id="home-ce-soir" className="font-rond text-titre3">{demain ? 'Demain' : 'Ce soir'}, on mange quoi{' '}?</h2>
        <button type="button" onClick={() => setToutes(true)} className="presse min-h-11 rounded-lg px-1 text-note font-bold text-teinte-fonce" aria-label="Tout voir : toutes les recettes">
          Tout voir
        </button>
      </div>
      <div className="flex items-center gap-1 rounded-groupe bg-carte p-2 pr-2.5 shadow-carte">
        <button type="button" onClick={() => setOuverte(r)} className="presse flex min-w-0 flex-1 items-center gap-3 rounded-[16px] text-left" aria-label={`${n ? 'Une idée' : 'L’idée du jour'} : ${r.nom}. Voir la recette`}>
          <span key={r.id} className={`${n ? 'idee-visuel ' : ''}flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[16px] bg-peche-doux text-[38px]`} aria-hidden="true">
            {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : r.emoji}
          </span>
          {/* une hauteur qui ne change pas d'une idée à l'autre (« De saison », un nom sur deux lignes, la durée : tout
              tient) : rien ne saute dessous ; en très grand texte, la carte peut grandir */}
          <span key={`t-${r.id}`} className={`${n ? 'idee-texte ' : ''}flex min-h-[80px] min-w-0 flex-1 flex-col justify-center`}>
            {estDeSaison(r, soir) && (
              <span className="flex items-center gap-1 text-mini font-bold text-vert-fonce">
                <Leaf size={12} strokeWidth={2.6} aria-hidden="true" /> De saison
              </span>
            )}
            <span className="idee-nom font-rond text-appel font-bold leading-[1.22] text-encre">{r.nom}</span>
            {prep && <span className="mt-0.5 text-note text-brume">{duree(prep.minutes)} · {prep.difficulte === 'facile' ? 'Facile' : 'Moyen'}</span>}
          </span>
        </button>
        {idees.length > 1 && (
          <button
            type="button"
            data-haptique="choix"
            onClick={() => setChoix({ jour: cleJour, n: n + 1 })}
            aria-label="Une autre idée"
            className="presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F1EFF6] text-encre/80"
          >
            <span key={n} className={n ? 'idee-melange inline-flex' : 'inline-flex'}>
              <Shuffle size={18} strokeWidth={2.4} aria-hidden="true" />
            </span>
          </button>
        )}
      </div>
      <AuDessus>
        {/* la liste des recettes reste montée sous la recette ouverte : au retour, rien ne bouge */}
        {toutes && (
          <div className="contents" style={ouverte ? { visibility: 'hidden' } : undefined} aria-hidden={ouverte ? true : undefined}>
            <RecettesSheet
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
