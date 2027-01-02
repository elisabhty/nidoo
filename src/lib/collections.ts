// Les collections de recettes (Elisa, 6 déc., la revue de l'espace recettes : « rendre les recettes plus familiales »),
// en rangées sur l'accueil d'« À table ! », chacune avec « Voir tout ». Choisies à la main parmi les recettes de
// l'appli, sauf « en 20 minutes » (calculée d'après leur préparation) et les deux genres (desserts, entrées).
// Seules les recettes de saison ce mois-ci y paraissent (pas de raclette en juillet, ni de sablés de Noël en mars) ;
// les recettes de toute l'année restent toujours là.

import { preparationDe } from './etapes'
import { LES_RECETTES, type Recette } from './recettes'

export type CleCollection = 'vite' | 'reseaux' | 'ensemble' | 'enfants' | 'budget' | 'dimanche' | 'reconfort' | 'desserts' | 'entrees' | 'boissons'

export const COLLECTIONS: { key: CleCollection; titre: string; ids?: string[]; filtre?: (r: Recette) => boolean }[] = [
  {
    key: 'vite',
    titre: 'Les repas en 20 minutes',
    filtre: (r) => {
      const p = preparationDe(r.id)
      // des repas : les plats (pas le foie gras, les huîtres ni le chocolat chaud)
      return (r.cat === 'quotidien' || r.cat === 'weekend') && !!p && p.minutes <= 20 && (!p.repos || p.reposFacultatif)
    },
  },
  // ce que tout le monde refait après l'avoir vu en vidéo (Elisa, 27 déc. : « des recettes TikTok à insérer ? genre tomate mozza »)
  { key: 'reseaux', titre: 'Vu sur les réseaux', ids: ['TK02', 'TK15', 'TK06', 'VG01', 'TK08', 'TK23', 'TK17', 'TK13', 'TK05', 'TK07', 'TK09', 'TK12', 'TK01', 'TK03', 'TK04', 'TK20', 'TK11', 'TK10', 'KT03', 'TK18', 'VG02', 'TK16', 'TK14', 'TK19', 'TK21', 'VG09', 'KT08', 'VG13', 'TK22'] },
  // à faire avec les enfants : on étale, on garnit, on roule, on façonne
  { key: 'ensemble', titre: 'Ce soir, on cuisine ensemble', ids: ['Q24', 'D01', 'Q23', 'D17', 'Q22', 'D05', 'Q33', 'MX1', 'D04', 'Q41', 'D27', 'Q29', 'VN1', 'E08'] },
  { key: 'enfants', titre: 'Les incontournables des enfants', ids: ['Q01', 'Q03', 'Q06', 'Q04', 'Q15', 'US1', 'Q11', 'Q13', 'FR3', 'Q31', 'D09', 'D03'] },
  // des légumes secs, des œufs, des pâtes, des légumes de saison : peu de viande, rien de cher
  { key: 'budget', titre: 'Les petits budgets', ids: ['Q27', 'Q32', 'Q16', 'ES1', 'Q37', 'VG08', 'VG19', 'TN3', 'Q26', 'DZ2', 'VG04', 'Q07', 'Q17', 'Q36'] },
  // les plats qui prennent leur temps, à partager : le rôti, les mijotés, le couscous…
  { key: 'dimanche', titre: 'Les dimanches en famille', ids: ['Q08', 'W19', 'W04', 'W03', 'W05', 'W01', 'W02', 'FR1', 'W16', 'W14', 'W12', 'SN3', 'W13', 'BE1'] },
  { key: 'reconfort', titre: 'Les repas réconfortants', ids: ['W07', 'W18', 'Q25', 'W08', 'W09', 'Q12', 'W17', 'Q10', 'W06', 'MA1', 'E09', 'D06', 'D18'] },
  { key: 'desserts', titre: 'Desserts et goûters', filtre: (r) => r.cat === 'dessert' },
  { key: 'entrees', titre: 'Entrées et apéros', filtre: (r) => r.cat === 'entree' },
  // (Elisa, 2 janv. : « expresso, cappuccino dans les recettes »)
  { key: 'boissons', titre: 'Cafés, thés et boissons', filtre: (r) => r.cat === 'boisson' },
]

const deSaison = (r: Recette, m: number) => r.mois.includes(m)

/** Les recettes d'une collection, ce mois-ci : celles de saison d'abord (la plus courte saison en premier), puis
 *  celles de toute l'année, dans l'ordre choisi. */
export function recettesDeCollection(key: CleCollection, d = new Date()): Recette[] {
  const c = COLLECTIONS.find((x) => x.key === key)
  if (!c) return []
  const m = d.getMonth() + 1
  const toutes = c.ids ? c.ids.map((id) => LES_RECETTES.find((r) => r.id === id)).filter((r): r is Recette => !!r) : LES_RECETTES.filter(c.filtre!)
  const ici = toutes.filter((r) => deSaison(r, m))
  // de saison (moins de 12 mois) en tête, sans changer l'ordre choisi au sein de chaque groupe
  return [...ici.filter((r) => r.mois.length < 12), ...ici.filter((r) => r.mois.length >= 12)]
}

export const titreCollection = (key: CleCollection) => COLLECTIONS.find((c) => c.key === key)?.titre ?? ''
