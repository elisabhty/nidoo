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
import { enFrancais, MOMENTS, phraseTapee } from './siri'
import { sansBesoin } from '../lib/besoin'
import type { Langue } from './parole'

const M = '(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)'
/** Une date restée dans un nom : « du 3 juillet au 18 juillet », « le 5 mars ». */
const DATES = new RegExp(`(?:du \\d+(?:er)?(?: ${M})? au|le) \\d+(?:er)? ${M}`, 'g')

/** Les verbes d'achat que « il faut » laisse devant le produit : « we need to get milk », « ich muss Milch holen ». */
const ACHATS: Partial<Record<Langue, RegExp>> = {
  en: /^(?:(?:get|grab|pick up|buy|order|have|restock)\s+)?(?:(?:some|more|any|an?|the)\s+)?/i, es: /^(?:(?:comprar|coger|traer|pillar|pedir)\s+)?(?:m[áa]s\s+)?/i, pt: /^(?:(?:comprar|pegar|trazer|pedir)\s+)?(?:mais\s+)?/i,
  it: /^(?:(?:comprare|prendere|portare|ordinare)\s+)?(?:altr[oaie]\s+)?/i, de: /^(?:(?:noch|mehr)\s+)?|\s+(?:kaufen|holen|besorgen|mitbringen|bestellen)$/gi,
}
/** « I need a razor », dit au micro du clavier : la phrase se lit comme Siri la lit, il ne reste que le produit (besoin.ts). */
function besoinDit(t: string, l: Exclude<Langue, 'fr'>, mots: ReturnType<typeof lexiqueDe>): string {
  if (!/\s/.test(t.trim()) || mots.vers(t)) return t
  const x = enFrancais(t, l, 'course', { vers: mots.vers, preparer: mots.preparer, prenoms: (y) => y })
  if (!/^(?:il faut|acheter|ajoute|on n’a plus|il n’y a plus|je voudrais|je dois|n’oublie pas|rappelle-moi)\s/.test(x)) return t
  const y = sansBesoin(x, () => true)
  if (y === x) return t
  const nu = y.replace(ACHATS[l]!, '').trim()
  return mots.vers(nu) ?? (nu || y)
}

surLangue((l) => {
  if (l === 'fr') { parlerCourses(null); parlerCategories(null); parlerPhrases(null); parlerPlats(null); return }
  const mots = lexiqueDe(l, exact)
  parlerCourses({ ...mots, phrase: (t) => besoinDit(t, l, mots) })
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
