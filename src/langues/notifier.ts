// Les notifications qui partent de Supabase (Elisa, 27 déc. : « widget, activité, notification également ») : la base les compose
// en français, la fonction « notifier » les dit dans la langue de chaque iPhone, avec le même moteur que les écrans.
// scripts/langues-notifier.mjs en fait un seul fichier pour la fonction : supabase/functions/notifier/langues.js.
import { datesDites } from './dates'
import { sansMajuscule } from './majuscules'
import { parPhrases, traducteur, type Dico, type Langue } from './moteur'

/** Un prénom, une tâche, un message : la fonction ne sait pas lesquels, tout ce qui n'est pas dans le dictionnaire reste tel quel. */
const TOUT = { tout: true, has: () => true, [Symbol.iterator]: function* () { /* rien à parcourir */ } } as unknown as ReadonlySet<string>
const citer = (l: Langue) => (t: string) => (l === 'es' ? `«${t}»` : l === 'de' ? `„${t}“` : `“${t}”`)

/** `ou` : la langue de l'iPhone et son pays (« en-US »), donnés par l'appli. En français, ou dans une langue inconnue : rien ne change. */
export function dire(dicos: Record<string, Dico>, texte: string, ou: string | null | undefined): string {
  const l = (ou ?? 'fr').slice(0, 2).toLowerCase() as Langue, d = dicos[l]
  if (!d || !texte) return texte
  let lieu = ou!
  try { new Intl.DateTimeFormat(lieu) } catch { lieu = l }
  const t = traducteur(d, () => new Set<string>(), datesDites(lieu), (x) => sansMajuscule(x, l), () => TOUT, citer(l))
  // phrase par phrase : si l'une n'est pas de nous, c'est ce que quelqu'un a écrit, et on n'y touche pas
  try {
    const p = parPhrases(texte).map((x) => t.phrase(x))
    return p.every((x) => x !== null) ? p.join(' ') : texte
  } finally { datesDites(null) }
}
