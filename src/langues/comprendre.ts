// Ce qu'on tape dans une autre langue, l'appli le comprend comme en français : le jour et l'heure (« Dentist Tuesday at 3 pm »),
// les courses (« two bottles of milk »), les plats (« lasagna »), la catégorie (« soccer practice » : une activité). Les courses et
// les plats prennent leur nom français, le même pour toute la maison ; chaque téléphone les relit dans sa langue.
import { parlerCategories } from '../lib/categoriesLangue'
import { parlerCourses } from '../lib/courses'
import { parlerPhrases } from '../lib/phrase'
import { LES_RECETTES, parlerPlats } from '../lib/recettes'
import { lexiqueDe, platsDe } from './lexique'
import { versMotsFrancais } from './motsDuJour'
import { exact, surLangue } from './parole'
import { MOMENTS, phraseTapee } from './siri'

const M = '(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)'
/** Une date restée dans un nom : « du 3 juillet au 18 juillet », « le 5 mars ». */
const DATES = new RegExp(`(?:du \\d+(?:er)?(?: ${M})? au|le) \\d+(?:er)? ${M}`, 'g')

surLangue((l) => {
  if (l === 'fr') { parlerCourses(null); parlerCategories(null); parlerPhrases(null); parlerPlats(null); return }
  parlerCourses(lexiqueDe(l, exact))
  parlerCategories((t) => versMotsFrancais(t, l))
  parlerPlats({ vers: platsDe(l, LES_RECETTES.map((r) => r.nom), exact), dit: exact })
  parlerPhrases({
    lire: (t) => phraseTapee(t, l),
    rendre: (t) => {
      const nu = t.replace(/^(?:.* doit )?faire (?=\S)/i, '')
      const r = nu.replace(MOMENTS, (x) => exact(x.toLowerCase()) ?? x).replace(DATES, (x) => exact(x) ?? x)
      return nu === t ? r : r.charAt(0).toUpperCase() + r.slice(1)
    },
  })
})
