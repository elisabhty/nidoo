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

/** « Rendez-vous », tel que l'appli l'a lu en français : le mot de chaque langue, l'élan (« I have… ») et les articles. */
const RDV_DIT: Record<Exclude<Langue, 'fr'>, { mot: string; elan: RegExp; article: RegExp }> = {
  en: { mot: 'appointment', elan: /^(?:(?:i|we)(?:[’']ve got| have(?: got)?)|there[’']s)\s+/i, article: /^(?:the|an?|my|our)\s+/i },
  es: { mot: 'cita', elan: /^(?:tengo|tenemos|hay)\s+/i, article: /^(?:el|la|los|las|mi|una?)\s+/i },
  pt: { mot: 'compromisso', elan: /^(?:tenho|temos|tem)\s+/i, article: /^(?:os?|as?|meu|minha|uma?)\s+/i },
  it: { mot: 'appuntamento', elan: /^(?:ho|abbiamo|c[’']è)\s+/i, article: /^(?:(?:il|lo|la|i|gli|le|mio|mia|una?)\s+|l[’'])/i },
  de: { mot: 'Termin', elan: /^(?:ich habe|wir haben|es gibt)\s+/i, article: /^(?:der|die|das|dem|den|mein(?:e[mnr]?)?|unser(?:e[mnr]?)?)\s+/i },
}
/** Un titre court dans chaque langue (Elisa, 29 déc.) : « I have an appointment with the dentist » → « Dentist », « Make an
 *  appointment with the dentist » → « Make dentist appointment ». Le mot français n'y reste jamais. */
export function rdvDit(t: string, l: Exclude<Langue, 'fr'>): string {
  if (!/rendez[- ]vous/i.test(t)) return t
  const { mot, elan, article } = RDV_DIT[l], grand = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
  const [, avant, apres] = /^(.*?)\s*rendez[- ]vous\s*(.*)$/i.exec(`${t} `.replace(elan, '').trim())!
  const chez = apres.replace(article, '')
  // « Termin beim Zahnarzt machen » : en allemand, le verbe est à la fin, et le mot compte
  if (!avant && chez && !(l === 'de' && /\s(?:machen|ausmachen|vereinbaren|buchen|absagen|verschieben|bestätigen)$/i.test(chez))) return grand(chez)
  return grand([avant, ...(l === 'en' ? [chez, mot] : [mot, chez])].filter(Boolean).join(' '))
}

surLangue((l) => {
  if (l === 'fr') { parlerCourses(null); parlerCategories(null); parlerPhrases(null); parlerPlats(null); return }
  const mots = lexiqueDe(l, exact)
  parlerCourses({ ...mots, phrase: (t) => besoinDit(t, l, mots) })
  parlerCategories((t) => versMotsFrancais(t, l))
  parlerPlats({ vers: platsDe(l, LES_RECETTES.map((r) => r.nom), exact), dit: exact })
  parlerPhrases({
    lire: (t) => phraseTapee(t, l),
    rendre: (brut) => {
      const t = rdvDit(brut, l)
      const nu = t.replace(/^(?:.* doit )?faire (?=\S)/i, '')
      const r = nu.replace(MOMENTS, (x) => exact(x.toLowerCase()) ?? x).replace(DATES, (x) => exact(x) ?? x)
      return nu === t ? r : r.charAt(0).toUpperCase() + r.slice(1)
    },
  })
})
