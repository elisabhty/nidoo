// Ce que Siri a entendu → ce qui s'ajoute dans Nidoo (Elisa, 23 déc. : « pareil pour le reste de l'application : un
// rendez-vous, un événement, un truc dans la wishlist »). La même intelligence que dans l'appli : la phrase se lit avec
// lib/phrase.ts, la catégorie avec lib/categories.ts, les courses avec lib/courses.ts, les plats avec lib/recettes.ts.
//
// Ce module tourne à deux endroits : dans la page, et dans l'iPhone sans la page (scripts/siri_cerveau.mjs en fait un petit
// fichier que Siri lit avec JavaScriptCore : ios/App/Partage/Cerveau.swift). Donc rien ici ne touche à l'écran, au réseau
// ni au stockage.
//
// La règle : ce qui manque se demande (« C'est quand ? »), et rien ne s'invente.
import { suggererCategorie, categorieDe } from './categories'
import { devinerCategorie } from './categoriesTaches'
import { completer, comprendre, decouperParle, ecrireArticle, emojiDe, lireArticle, memeArticle, rayonDe } from './courses'
import type { CleAllergie } from './allergies'
import { allergiesDuPlat, nomAllergie } from './cuisine'
import { JOUR_DIT, NOM_ENTENDU, sansDemande, sansPolitesse } from './demande'
import { elideDe } from './elision'
import { formaterPrixEnvie, occasionDuMoment } from './envies'
import { ailleurs, decalage, instantA, lireA, vraiJour } from './fuseau'
import { chezNousDit, fuseauDit } from './fuseauDit'
import { fuseauDici } from './nuits'
import { coursesDeLaSemaine, type Menu } from './menus'
import { plat } from './orthographe'
import { dernierPareil, lirePhrase, avecLesMemes, memeEvenement, titreCourtRdv, type Phrase } from './phrase'
import { recetteDe, type Recette } from './recettes'
import { aProposer, type Reprise } from './rythmeCourses'
import { depenseDite, noterNuit, sourcePour, changerCe, intentionDe, JE_NE_SAIS_PAS, repondre, secret, type Changement, type Intention } from './siriDemande'
import { aHeure, deISO, heureDite, heureISO, jourDit, jourISO, LE_TITRE, liste, majuscule, minuscule, MOIS, NB } from './siriDire'
import { demandes, hesite, montre, politesse, refuse, reprendre, rienDePlus, sansRefus } from './siriNaturel'
import type { CategoriePerso } from './categoriesTaches'
import type { Poste } from './budget'
import { prix } from './devise'
import type { AppelSiri, BudgetsSiri, DeuxSiri, NuitsSiri, SourceSiri } from './siriMaison'
import type { Endroit, EventKind, FamEvent, Repete, ThoughtKind } from './types'

export { jourDit }

export type Genre = 'course' | 'tache' | 'evenement' | 'envie' | 'lieu' | 'repas' | 'mot'
export type DemandeSiri = {
  /** « auto » : « note dans Nidoo », la phrase dit elle-même où elle va */ genre: Genre | 'auto'
  texte: string
  /** les réponses aux questions déjà posées */ quand?: string | null; heure?: string | null; combien?: string | null
  /** l'appli installée sait demander « Pour combien de personnes ? » */ demander?: boolean
  /** le moment où c'est dit (« demain » se compte de là) */ le?: string
  /** l'appli installée sait répondre, cocher, déplacer et supprimer (26 déc.) */ peut?: boolean
  /** l'appli installée fait sonner une tâche à son heure ; false : les notifications de Nidoo sont coupées sur cet iPhone */ sonne?: boolean
  /** l'appli installée sait poser une question avant d'écrire (une allergie), et une autre après (les courses du plat) (27 déc.) */ dialogue?: boolean
  /** la langue de Siri (src/langues/siriLangue.ts) : la garde, les nuits et le budget ne se demandent qu'en français pour l'instant */ langue?: string
  /** l'appli installée sait relire la garde, les nuits et le budget, noter une nuit, et faire deux choses dites ensemble (28 déc.) */ sait?: readonly string[]
  /** la maison vient d'être relue sur le serveur ; « non » : pas de réseau, ce que l'iPhone savait déjà */ frais?: 'oui' | 'non'
}
export type EvtSiri = Pick<FamEvent, 'id' | 'title' | 'kind' | 'starts_at' | 'all_day' | 'lieu' | 'members' | 'repete' | 'fuseau' | 'ends_on'> & { par?: string | null; modifiable?: boolean }
export type TacheSiri = { id: string; titre: string; echeance: string | null; heure?: string | null; repete?: Repete | null; qui?: string[]; par?: string | null; modifiable?: boolean }
export type ContexteSiri = {
  moi: string
  /** Siri parle une autre langue : « RDV » ne s'y dit pas (« Dentist », et non « RDV dentist ») */ horsFrance?: boolean
  membres: readonly { id: string; nom: string; /** a son téléphone, donc sa propre wishlist */ compte?: boolean }[]
  endroits?: readonly Endroit[]
  evenements?: readonly (Pick<FamEvent, 'id' | 'title' | 'kind' | 'starts_at' | 'all_day' | 'lieu' | 'members' | 'repete'> & Partial<EvtSiri>)[]
  /** le fuseau de la maison (« Europe/Paris ») : en voyage, ce n'est pas celui du téléphone */ maison?: string | null
  /** ce qui reste à faire, à acheter, au menu, et ce que je viens d'ajouter (public.widget_siri_etat) */
  taches?: readonly TacheSiri[]
  courses?: readonly { id: string; titre: string }[]
  menus?: readonly { id: string; jour: string; repas: 'midi' | 'soir'; nom: string | null; bebe?: boolean }[]
  /** les envies de chacun */ envies?: readonly { titre: string; pour: string }[]
  /** les adresses à essayer */ lieux?: readonly { titre: string; sorte: 'resto' | 'lieu' }[]
  widget_deux?: DeuxSiri | null; widget_nuits?: NuitsSiri | null; widget_budgets?: BudgetsSiri | null
  derniers?: readonly { sorte: 'tache' | 'course' | 'evenement' | 'repas'; id: string; titre: string; le: string }[]
  /** les rappels de tâches sont coupés dans les réglages : rien ne sonne */ rappels?: boolean
  /** pour combien on cuisine d'habitude */ personnes?: number
  /** leurs âges (0 adulte, 1 ado, 2 enfant, 3 tout-petit) : la taille des parts */ ages?: readonly number[]
  /** les repas où l'on n'est pas comme d'habitude (un enfant chez l'autre parent) : « 2026-12-28|soir » → qui reste, en âges. Jamais
   *  de prénom, jamais où il est. */
  tablee?: Readonly<Record<string, readonly number[]>>
  /** ce planning n'est vu que par ce parent : le nombre s'écrit alors sur le plat, les autres ne peuvent pas le deviner */ planPrive?: boolean
  /** les allergies de la maison, sans dire qui (Siri parle tout haut) */ allergies?: readonly CleAllergie[]
  /** les courses qui reviennent (lib/rythmeCourses.ts) */ reprises?: readonly Reprise[]
  perso?: readonly CategoriePerso[]
  enfants?: readonly string[]
}
/** Une ligne à écrire, telle que la base la garde (public.widget_noter, et lib/siri.ts à l'ouverture de l'appli). */
export type LigneSiri =
  | { genre: 'course'; titre: string; /** « encore deux pommes » : en plus de celles de la liste */ plus?: true }
  | { genre: 'tache'; titre: string; echeance: string | null; repete: Repete | null; categorie: string | null; qui: string[]
      /** « 18:00 », le jour de l'échéance */ heure: string | null }
  | { genre: 'evenement'; titre: string; kind: EventKind; starts_at: string; all_day: boolean; ends_on: string | null; repete: Repete | null; lieu: string | null; description: string | null; members: string[]
      /** le fuseau de l'heure dite ; null : toute la journée */ fuseau: string | null }
  | { genre: 'envie'; titre: string; occasion: string; prix: string; pour: string }
  | { genre: 'lieu'; titre: string; sorte: 'resto' | 'lieu'; adresse: string }
  | { genre: 'repas'; titre: string; jour: string; repas: 'midi' | 'soir'; recette: string | null; /** seulement si ce n'est pas comme d'habitude */ portions?: number }
  | { genre: 'mot'; titre: string }
  /** un petit mot à une seule personne (« Dis à Papa que… dans Nidoo ») : l'appli l'envoie en s'ouvrant, jamais dans le fil */
  | { genre: 'petitmot'; titre: string; pour: string }
  /** un câlin à plusieurs que l'un d'eux n'a pas reçu : l'iPhone seul l'écrit (SiriListe.swift) */
  | { genre: 'geste'; titre: string; pour: string; k: ThoughtKind }
  /** « Note une dépense de 35 euros pour les courses » : le budget s'écrit avec le compte, l'appli la note en s'ouvrant */
  | { genre: 'depense'; titre: string; total: number; poste: Poste; jour: string }
/** Ce que seule l'appli sait écrire, quand elle s'ouvre : l'iPhone le garde (SiriListe.swift). */
export const POUR_L_APPLI: readonly LigneSiri['genre'][] = ['petitmot', 'geste', 'depense']
export type ComprisSiri = {
  lignes: LigneSiri[]
  manque: 'quoi' | 'genre' | 'quand' | 'heure' | 'combien' | null
  question: string
  /** ce qui était déjà dit quand il manque le nom : le jour et l'heure, à redonner dans `quand` */ garde?: string
  emoji: string
  /** « Dentiste de Léa » */ titre: string
  /** « Mardi 29 décembre à 15 h » */ detail: string
  /** ce que Siri dit une fois que c'est fait */ dit: string
  /** la même chose sous la carte, qui montre déjà quoi et quand : « C'est noté dans l'agenda. » */ court: string
  /** une question, une correction : l'iPhone relit d'abord la maison, puis redemande avec `frais` */ besoin?: boolean
  /** … et, en plus de la maison, ce que cette question demande (la garde, les nuits, le budget) */ plus?: SourceSiri[]
  /** ce que l'iPhone écrit lui-même : un biberon dans les nuits du bébé */ appels?: AppelSiri[]
  /** pas sur un téléphone verrouillé (l'agenda, supprimer…) */ prive?: boolean
  /** la réponse est dans `dit` : rien à écrire */ reponse?: boolean
  /** ce que Siri change (public.widget_changer) ; `confirmer` : seulement après un oui */ changements?: Changement[]
  confirmer?: string
  /** ce que Siri propose une fois que c'est écrit, une seule chose : les courses du plat, ou un article qui revient */ suite?: { question: string; lignes: LigneSiri[]; dit: string }
  /** « ajoute du pain et supprime le lait » : la deuxième chose, faite après la première */ puis?: ComprisSiri
  /** ce qui sonne sur ce téléphone, une fois écrit : la ligne, et le moment */ rappels?: { ligne: number; a: string; titre: string }[]
}

const propre = (t: string) => t.replace(/[ʼ']/g, '’').replace(/\s+/g, ' ').trim().replace(/[\s.,;:!]+$/, '')
const couper = (t: string, n: number) => (t.length <= n ? t : t.slice(0, n + 1).replace(/\s+\S*$/, '').slice(0, n))
const enleve = (t: string, ...motifs: RegExp[]) => motifs.reduce((x, m) => x.replace(m, ''), t).trim()

const ARTICLE = /^(?:(?:une?|le|la|les|des|du|de la|mon|ma|mes|notre|nos)\s+|l’|de l’)/i

/** « du 12 au 19 juillet », « du 28 décembre au 3 janvier » */
const periode = (a: string, b: string) => {
  const x = deISO(a), y = deISO(b), n = (d: Date) => (d.getDate() === 1 ? '1er' : String(d.getDate()))
  return `du ${n(x)}${x.getMonth() === y.getMonth() ? '' : ` ${MOIS[x.getMonth()]}`} au ${n(y)} ${MOIS[y.getMonth()]}`
}
const RYTHMES: Record<Repete, string> = { jour: 'chaque jour', semaine: 'chaque semaine', '2semaines': 'toutes les deux semaines', mois: 'chaque mois', annee: 'chaque année' }

const EMOJIS: Record<EventKind, string> = { anniversaire: '🎂', rdv: '📌', activite: '⚽️', repas: '🍽️', sortie: '🎡', vacances: '🏖️', evenement: '🎉', ecole: '🎒', autre: '🗓️' } as Record<EventKind, string>
/** L'emoji de chaque chose qu'on peut dire à Siri (la page « Dis Siri » montre les mêmes). */
export const EMOJI_GENRE: Record<Genre, string> = { course: '🥭', evenement: '🗓️', tache: '✅', envie: '🎁', lieu: '🍕', repas: '🍲', mot: '💬' }

/** Un rendez-vous a son image quand son nom la donne. */
const EMOJIS_RDV: [RegExp, string][] = [
  [/\bdentiste|orthodon|\bdents?\b/, '🦷'], [/\bvaccin|\bpiqure|prise de sang/, '💉'], [/veterinaire|\bveto\b/, '🐾'], [/\bopticien|ophtalmo|lunettes/, '👓'],
  [/medecin|docteur|pediatre|\bkine\b|osteo|gyneco|hopital|clinique|dermato|cardio|sage[ -]femme|orthophoniste|\binfirmi/, '🩺'], [/coiffeu|barbier/, '💇'],
  [/garagiste|garage|controle technique/, '🚗'], [/\bpsy(?:chologue)?\b/, '💬'], [/reunion|entretien/, '💼'], [/plombier|electricien|chauffagiste/, '🔧'],
]
/** Quelqu'un qu'on va voir : « dentiste » tout court, « le coiffeur ». (« Brosse à dents » et « lunettes » s'achètent.) */
const METIER = /^(?:le |la |l’|l |un |une |mon |ma |chez (?:le |la |l’|l )?)?(?:dentiste|orthodontiste|medecin|docteur|pediatre|kine(?:sitherapeute)?|osteo(?:pathe)?|gyneco(?:logue)?|dermato(?:logue)?|cardiologue|ophtalmo(?:logue)?|opticien(?:ne)?|sage femme|sage-femme|orthophoniste|infirmiere?|veterinaire|veto|coiffeu(?:r|se)|barbier|garagiste|psy(?:chologue)?|plombier|electricien|chauffagiste|notaire|controle technique|vaccin|prise de sang)(?: de? .+| d’.+)?$/
const emojiRdv = (titre: string) => { const p = plat(titre); return EMOJIS_RDV.find(([m]) => m.test(p))?.[1] ?? null }

const vide = (manque: ComprisSiri['manque'], question: string, emoji = '✨'): ComprisSiri => ({ lignes: [], manque, question, emoji, titre: '', detail: '', dit: '', court: '' })
const rendre = (lignes: LigneSiri[], emoji: string, titre: string, detail: string, dit: string, court: string): ComprisSiri => ({ lignes, manque: null, question: '', emoji, titre, detail, dit, court })

/** « acheter du lait » : l'article, pas la tâche. */
const ACHETER = /^(?:r?achete[rz]?|r?ach[èe]te|prendre|reprendre|prends)\s+/i
/** « Est-ce une course ? » : chaque morceau est un aliment (ou un produit) connu. */
const estCourse = (t: string) => {
  const l = decouperParle(t)
  // « un cadeau pour Mamie » n'est pas du papier cadeau
  return l.length > 0 && !/^(?:une? |des |les? )?cadeaux?(?: |$)/i.test(t) && !/(?:^|\s)(?:rendez-vous|rdv)(?=\s|$)/i.test(t) && l.every((x) => { const n = comprendre(enleve(x, ARTICLE)).nom; return n.split(' ').length <= 5 && rayonDe(n).key !== 'autres' })
}
const TACHE = /^(?:il (?:faut|faudra(?:it)?)(?: qu[e’]\s?(?:je\s|on\s)?)?|(?:n’)?oublie[sz]? pas (?:de(?=\s)|d’)|(?:pense[rz]?|penser) [àa]|(?:me |m’)?rappell?e[rsz]?(?:[- ]moi)? (?:de(?=\s)|d’|qu[e’])(?:\s?(?:je|on) (?:dois|doit))?|(?:un |le )?rappel(?: ?:| pour| de(?=\s)| d’)|je dois|on doit|faut|une? (?:nouvelle )?t[âa]che(?: ?:| pour| de(?=\s)| d’)?|(?:tu )?(?:me )?fai[st](?:[- ]moi|[- ]nous)? penser [àa]|(?:on|je) (?:va|vais) devoir)\s*/i
/** « Il faut », « n'oublie pas » : ce qui suit dit si c'est une course ou une tâche. */
const FAUT = /^(?:il (?:faut|faudra|faudrait)|faut|faudrait|(?:n’)?oublie[sz]? pas|pense[rz]? [àa]|rappell?e[sz]?[- ]moi|je veux|je voudrais)\s+/i
const METIER_SEUL = /^(?:une? |le |la |l )?(?:rendez vous|rdv|dentiste|medecin|docteur|coiffeur)/
/** « On n'a plus de lait », « il manque du pain » : à racheter. */
const MANQUE = /^(?:(?:on |j’|je |nous )?(?:n’|ne )?(?:ai|a|avons) (?:presque )?plus d[e’u]|il (?:n’)?y a (?:presque )?plus d[e’u]|y a (?:presque )?plus d[e’u]|il (?:ne )?reste (?:presque )?plus d[e’u]|il (?:nous |me )?manque(?:rait)?|manque|(?:j’ai|on a|nous avons) besoin d[e’u]|il (?:nous |me )faut)\s*/i
/** « J'ai dentiste demain », « on a une réunion jeudi » : le nom suffit. */
const AVOIR = /^(?:j’ai|on a|nous avons|j’aurai|on aura|nous aurons|il y a|il y aura|y a|je vais avoir|on va avoir)\s+/i
const ENVIE = /^(?:j’ai (?:tr[èe]s )?envie d[e’]|je (?:voudrais|veux|r[êe]ve d[e’])(?: bien)?|j’aimerais(?: bien)?(?: avoir)?|j’adorerais(?: avoir)?|(?:une )?id[ée]e (?:de )?cadeau(?: ?:)?|un cadeau(?: ?:)?|avoir(?= une? | des )|une envie(?: ?:| de(?=\s)| d’)?)\s*/i
const RESTO = /(?:^|\s)(?:resto|restau|restaurant|pizz[ée]ria|brasserie|bistrot?|cr[êe]perie|trattoria|bar [àa] |salon de th[ée]|coffee shop)(?=\s|$)/i
/** « Prendre rendez-vous chez le dentiste » : à faire ; avec une heure, c'est qu'on l'a. */
const PRENDRE = /^(?:prendre|prends|fixer|fixe)(?:[- ]moi)?\s+(?=(?:un |le |mon )?(?:rendez-vous|rdv)(?:\s|$))/i
const MOT = /^(?:(?:note|ajoute|mets|publie|poste) )?(?:dis|dire|[ée]cri(?:s|re)|annonce[rz]?|pr[ée]ven(?:ir|ez)|pr[ée]viens|envoie|envoyer|publie[rz]?)\s+(?:(?:[àa] |un (?:petit )?(?:mot|message) (?:[àa] |pour ))?(?:la |ma |toute la |toute ma )?(?:famille|maison)|[àa] tout le monde|[àa] tous|aux autres)\s*(?:qu[e’]\s?|:\s*)?|^(?:(?:leur|nous) (?:dire|[ée]crire|annoncer)|(?:dis|[ée]cris|annonce)[- ]leur)\s+(?:qu[e’]\s?|:\s*)?|^(?:(?:note|ajoute|mets)(?:[- ]moi)?\s+)?(?:pour )?(?:toute )?(?:la |ma |notre )?famille\s*(?:[:,]\s*|que\s+|qu’)?(?=(?:je|j’|on|nous|il|elle|ils|elles|c’est|ce|ça|n’oubliez|n’oublie|pensez|bon|bonne|bonjour|bonsoir|merci|qui|est-ce|venez|à table|joyeux|joyeuse)(?![a-zà-ÿ]))/i
const REPAS = /(?:^|\s)(?:on mange|on d[îi]ne|manger|au menu|un (?:repas|plat)|pour (?:le |ce |demain )?(?:d[îi]ner|d[ée]jeuner|soir|midi)|[àa] manger)(?=\s|$)/i
/** « Un plat de pâtes » : des pâtes. (« Plat de résistance » garde son nom.) */
const PLAT_DE = /^(?:une? |le |la |mon |notre )?(?:bon(?:ne)? |petite? |grande? |gros(?:se)? )?(?:plat|assiette) d(?:e (?:la |l’)?|’)(?!r[ée]sistance)/i
/** Un moment dit sans le jour : c'est aujourd'hui (« au dîner », « ce soir »). */
const MOMENT = /\b(?:soir|soiree|midi|diner|dejeuner|aujourd hui|tout a l heure|maintenant)\b/
/** « À mon menu de demain soir », « comme repas », « pour le dîner » : où et quand, jamais le nom du plat. (« Pour le repas de
 *  Noël » garde Noël.) */
const OU_REPAS = new RegExp(`(?:^|\\s)(?:[àa]|aux?|dans|sur|pour|en|comme)\\s+(?:(?:ma|mes|mon|la|le|les|ce|notre|nos|une?)\\s+)?(?:liste\\s+d(?:e|es)\\s+)?(?:repas|menus?|plannings?(?:\\s+des\\s+repas)?|d[îi]ner|d[ée]jeuner|plat)(?:\\s+(?:de la semaine|du jour))?(?:\\s+(?:de|du)(?=\\s+(?:${JOUR_DIT})))?(?=\\s+(?!d[eu]\\s|d’)|$)`, 'gi')
const LE_SOIR = new RegExp(`(?:^|\\s)(?:au|le|en|dans la|pour la|en fin de)\\s+(?:soir(?:[ée]e)?|midi)(?:\\s+de(?=\\s+(?:${JOUR_DIT})))?(?=\\s|$)`, 'gi')
const N = '(?:\\d{1,2}|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|cent)'
const GENS = '(?:personnes?|pers|convives?|adultes?|enfants?|ados?|invit[ée]s?|b[ée]b[ée]s?)'
/** « Pour quatre personnes », « pour 2 adultes et un enfant », « on sera six » : jamais le nom du plat. */
const POUR_COMBIEN = new RegExp(`\\s*(?:(?:pour|[àa])\\s+(?:nous\\s+)?(?:${N}(?:\\s+${GENS})(?:\\s*(?:,|et|plus)\\s*${N}\\s+${GENS})*|(?!une?\\s)${N}(?!\\s*(?:h|heures?|jours?|repas|soirs?|midis?)(?:\\s|$)))|(?:on|nous)\\s+(?:est|sera|serons|sommes)\\s+${N}(?:\\s+(?:${GENS}|[àa] table))?)(?=\\s|$)`, 'gi')
const nombreDit = (x: string) => (/^une?$/i.test(x) ? 1 : /^cent$/i.test(x) ? 100 : chiffre(x))
/** Combien de personnes, dans la phrase ou en réponse à « Pour combien de personnes ? » ; 'habitude' : comme la maison ; null : pas dit. */
function combienDit(texte: string, reponse: string | null, maison: number | undefined): number | 'habitude' | null {
  const compter = (t: string) => [...t.matchAll(new RegExp(`(?:^|[\\s,’])(${N})(?=[\\s,]|$)`, 'gi'))].reduce((s, m) => s + nombreDit(m[1]), 0)
  if (reponse) {
    const t = propre(sansPolitesse(propre(reponse)))
    const plus = new RegExp(`(${N})\\s+(?:${GENS}\\s+)?(?:de|en)\\s+plus`, 'i').exec(t)
    if (plus) return (maison ?? 0) + nombreDit(plus[1])
    if (/dizaine/i.test(t)) return 10
    if (/douzaine/i.test(t)) return 12
    if (/^(?:(?:juste|que|seulement|pour)\s+)*(?:moi|moi (?:toute? )?seule?|toute? seule?)$/i.test(t)) return 1
    // une réponse qu'on ne comprend pas : comme d'habitude, et Siri dit le nombre
    return compter(t) || 'habitude'
  }
  const dits = ` ${texte} `.match(POUR_COMBIEN)
  return dits ? compter(dits.join(' ')) || null : null
}
/** « On va manger », « demain soir ce sera », « je fais » : ce qui annonce le plat. */
const ANNONCE = /^(?:c’est|ce sera|[çc]a sera|il y a(?:ura)?|y a(?:ura)?|(?:on |je |j’|nous )?(?:(?:va|vais|veux|voudrais|aimerais|allons|peut|pourrait|a envie de|ai envie de|ai pr[ée]vu(?: de)?|a pr[ée]vu(?: de)?)\s+)?(?:bien\s+)?(?:se\s+)?(?:mang(?:e|er|era|erait|erai)|d[îi]ne(?:r|ra)?|d[ée]jeune(?:r|ra)?|fais|fait|faire|fera|ferai|cuisine(?:r|ra|rai)?|pr[ée]pare(?:r|ra|rai)?|pr[ée]voi[st]|pr[ée]voir))(?:\s+(?:un|le) (?:repas|plat)(?!\s+d[e’]))?\s*:?\s+/i
/** « On mange chez Mamie dimanche » : une sortie, pas un plat. */
const DEHORS = /(?:^|\s)(?:mang\S*|d[îi]n\S*|d[ée]jeun\S*)\s+(?:chez|avec|dehors|au rest\S*|[àa] l’ext[ée]rieur)(?=\s|$)/i
/** « Au réveillon », « pour Noël » : un repas a son jour. */
const FETE = /(?:^|\s)(?:[àa]|au|pour|pour le|pour la|[àa] la|le soir du)\s+((?:r[ée]veillon|veille)(?: de no[ëe]l| du (?:nouvel an|jour de l’an)| de la saint[- ]sylvestre)?|saint[- ]sylvestre|no[ëe]l|nouvel an|jour de l’an)(?=\s|$)/gi
/** Le plat, sans rien de ce qui l'entoure, et le jour. */
function platDit(tout: string, ctx: ContexteSiri, now: Date) {
  const net = ` ${tout} `.replace(new RegExp(`(?:^|\\s)(?:dans|sur|avec)\\s+(?:${NOM_ENTENDU})(?=\\s|$)`, 'gi'), ' ').replace(OU_REPAS, ' ').replace(OU_REPAS, ' ').replace(POUR_COMBIEN, ' ').replace(LE_SOIR, ' ')
    .replace(FETE, (_, x: string) => ` le ${/no[ëe]l$/i.test(x) ? (/r[ée]veillon|veille/i.test(x) ? '24 décembre' : '25 décembre') : /r[ée]veillon|sylvestre/i.test(x) ? '31 décembre' : '1er janvier'} `).replace(/\s+/g, ' ').trim()
  const p = phraseDe(net, ctx, now)
  let nom = p.titre
  for (let i = 0; i < 3; i++) nom = enleve(nom.replace(LE_SOIR, ' ').replace(/\s+/g, ' ').trim(), ANNONCE, /^(?:un (?:repas|plat)(?! d[e’])|au menu|[àa] manger|repas(?!\s+d[eu]\s))\s*:?\s*/i, PLAT_DE,
    /\s*(?:pour (?:le |ce |demain )?|au |ce )?(?:d[îi]ner|d[ée]jeuner|soir|midi)(?: de (?:demain|ce soir|ce midi|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche))?$/i, /\s+(?:au menu|[àa] manger|euh+|heu+)$/i,
    /^(?:pour (?:le |ce |demain )?|au |ce )?(?:d[îi]ner|d[ée]jeuner|soir|midi)(?=[\s:]|$)\s*:?\s*/i, /^(?:pour|euh+|heu+)\s+/i, /\s+(?:pour|de|du|s’il te pla[iî]t|stp)$/i, ARTICLE)
  return { p, nom, r: nom ? recetteDe(nom) : null }
}
/** Un verbe d'abord (« appeler le plombier ») : c'est à faire. */
const INFINITIF = /^(?:se |s’|re)?[a-zà-ÿœ-]{2,}(?:er|ir|dre|tre|oir|ire|cre|vre|ure)$/i
const PAS_VERBES = new Set(['beurre', 'sucre', 'poivre', 'concombre', 'gingembre', 'confiture', 'diner', 'gouter', 'dejeuner', 'petit-dejeuner', 'poire', 'livre', 'theatre', 'soir', 'miroir', 'couverture', 'lettre', 'biere', 'yaourtiere', 'hiver', 'cuir', 'plaisir', 'voiture', 'chaussure', 'peinture', 'cancer', 'laser', 'poker', 'papier', 'panier', 'cahier', 'collier', 'premier', 'atelier', 'quartier', 'hier', 'fer', 'mer', 'ver', 'levure', 'friture', 'epicer', 'elixir', 'cidre', 'coudre', 'octobre', 'novembre', 'decembre', 'septembre', 'chambre', 'montre', 'ventre', 'centre', 'bain', 'dessert', 'histoire', 'memoire', 'baignoire', 'rasoir', 'arrosoir', 'mouchoir', 'tiroir', 'bouilloire', 'laboratoire', 'psychiatre', 'maitre', 'foire', 'seminaire', 'conservatoire', 'affaire', 'notaire', 'anniversaire', 'theatre', 'dermatologiste', 'kermesse', 'cimetiere', 'frontiere'])

const EN_ROUTE = /\s(?:en (?:rentrant|passant|revenant|sortant|partant|y allant)|au retour|sur le (?:chemin|retour)|avant de rentrer)(?=\s|$)/i
/** « Quand j'arrive à la maison », « la prochaine fois que je passe au magasin » : un endroit, pas un moment. */
const QUAND_LA = /(?:^|\s)(?:(?:quand|lorsque|lorsqu’|d[èe]s que|d[èe]s qu’)\s*(?:j’|je |on )(?:arrive|rentre|serai?|suis|passe|pars|sors|quitte|reviens|revient)|la prochaine fois (?:que|qu’)|en arrivant (?:[àa]|au|chez))/i

/** « Note dans Nidoo : … » : où va cette phrase ? null : on demande. */
export function devinerGenre(texte: string, ctx: ContexteSiri, now = new Date()): Genre | null {
  const poli = sansPolitesse(propre(texte))
  if (MOT.test(poli) || AU_FIL.test(poli)) return 'mot'
  const d = sansDemande(propre(texte))
  // un plat de l'appli et son moment : au menu, même « dans le planning » (« faire des crêpes samedi » reste à faire)
  const x = platDit(d.texte, ctx, now), dit = MOMENT.test(plat(d.texte)), dehors = DEHORS.test(d.texte)
  if (x.r && !dehors && (!d.ou || d.ou === 'evenement') && (dit || (x.p.jour && !/^(?:faire|pr[ée]parer|cuisiner)\s/i.test(d.texte)))) return 'repas'
  if (d.ou) return d.ou
  const t = d.texte
  if (!t) return null
  if (dehors && (x.p.jour || x.p.heure || dit)) return 'evenement'
  if (PRENDRE.test(t)) return phraseDe(t, ctx, now).heure && /\d|heure|\bmidi\b/i.test(t) ? 'evenement' : 'tache'
  if (MANQUE.test(t) && estCourse(enleve(t, MANQUE))) return 'course'
  if (ENVIE.test(t)) return RESTO.test(t) ? 'lieu' : 'envie'
  // « prendre le pain en rentrant » : une chose à faire, pas l'article « pain en rentrant »
  if (ACHETER.test(enleve(t, TACHE)) && (EN_ROUTE.test(t) || QUAND_LA.test(t))) return 'tache'
  if (ACHETER.test(enleve(t, TACHE)) && estCourse(enleve(t, TACHE, ACHETER))) return 'course'
  // « il faut un avocat », « n'oublie pas du beurre » : un article derrière, pas une chose à faire
  const apres = enleve(t, FAUT)
  if (apres !== t && ARTICLE.test(apres) && !METIER_SEUL.test(plat(apres)) && estCourse(apres)) return 'course'
  if (TACHE.test(t)) return 'tache'
  if (/(?:^|\s)(?:rendez-vous|rdv|anniversaire|r[ée]union|[ée]v[ée]nement|consultation|visite m[ée]dicale|visite (?:chez|avec) (?:le|la|mon|ma|un|une))(?=\s|$)/i.test(t)) return 'evenement'
  const p = phraseDe(enleve(t, AVOIR), ctx, now)
  if (REPAS.test(t) || PLAT_DE.test(t) || (p.jour && recetteDe(enleve(p.titre, ARTICLE)))) return 'repas'
  if (RESTO.test(t) && !p.jour && !p.heure) return 'lieu'
  const premier = plat(t.split(' ')[0])
  if (INFINITIF.test(premier) && !PAS_VERBES.has(premier) && !METIER.test(premier)) return 'tache'
  if (/\s(?:doit|doivent|devra)\s/i.test(t)) return 'tache'
  if (p.heure || p.fin || (p.jour && (suggererCategorie(p.titre) || p.titre))) return 'evenement'
  // (« dentiste » ressemble à du dentifrice : un métier, un soin, c'est un rendez-vous)
  if (METIER.test(plat(t))) return 'evenement'
  // (« judo de Tom » ressemble à du jus de tomate)
  if (suggererCategorie(enleve(t, ARTICLE).split(' ')[0]) === 'activite') return 'evenement'
  if (estCourse(t)) return 'course'
  if (suggererCategorie(t)) return 'evenement'
  return null
}

const CHIFFRES: Record<string, number> = { une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, 'dix-sept': 17, 'dix-huit': 18, 'dix-neuf': 19, vingt: 20, 'vingt et une': 21, 'vingt-deux': 22, 'vingt-trois': 23, 'vingt-cinq': 25, trente: 30, 'trente-cinq': 35, quarante: 40, 'quarante-cinq': 45, cinquante: 50, 'cinquante-cinq': 55 }
const EN_LETTRES = Object.keys(CHIFFRES).sort((a, b) => b.length - a.length).map((x) => x.replace(/[ -]/g, '[ -]')).join('|')
const chiffre = (x: string) => CHIFFRES[x.toLowerCase().replace(/^vingt[ -]et[ -]une$/, 'vingt et une').replace(/^(dix|vingt|trente|quarante|cinquante) (?!et)/, '$1-')] ?? Number(x)
const HEURE_DITE = new RegExp(`(^|[\\s’])(${EN_LETTRES}|\\d{1,2})\\s*heures?(?:\\s+(${EN_LETTRES})(?=\\s|$)(?!\\s+(?:minutes?\\s+)?(?:personnes|jours)))?(?=\\s|$)`, 'gi')
/** « Midi et demi », « dix-sept heures trente » : l'iPhone l'écrit parfois en lettres. */
const enChiffres = (t: string) => t
  .replace(/(^|\s)(midi|minuit)\s+(et demie?|et quart|moins le quart|trente|quinze)(?=\s|$)/gi, (_, a: string, m: string, q: string) => {
    const h = /midi/i.test(m) ? 12 : 0
    return `${a}${/moins/i.test(q) ? `${(h + 23) % 24}h45` : `${h}h${/quart|quinze/i.test(q) ? 15 : 30}`}`
  })
  .replace(HEURE_DITE, (tout, a: string, h: string, mn?: string) => (chiffre(h) > 24 || (mn && !(chiffre(mn) >= 5 && chiffre(mn) < 60)) ? tout : /^\d+$/.test(h) && !mn ? tout : chiffre(h) < 13 && !mn ? tout : `${a}${chiffre(h)}h${mn ? String(chiffre(mn)).padStart(2, '0') : ''}`))
const phraseDe = (t: string, ctx: ContexteSiri, now: Date, genre: 'evenement' | 'tache' = 'evenement', heures: 'dites' | 'moments' = 'dites'): Phrase =>
  lirePhrase(enChiffres(t), { maintenant: now, membres: ctx.membres.map((m) => ({ id: m.id, display_name: m.nom })), moi: ctx.moi, endroits: ctx.endroits, repete: true, heures, enFrancais: !ctx.horsFrance }, genre)

/** « midi », « 15 h », « à trois heures et demie » → HH:MM ; « je ne sais pas », « toute la journée » → pas d'heure. */
function lireHeure(dite: string, ctx: ContexteSiri, now: Date): string | 'journee' | null {
  const t = enChiffres(sansDemande(dite, true).texte || dite)
  const p = plat(t)
  if (/\bjournee\b|\bsais pas\b|\bsais plus\b|\baucune\b|^non\b|pas d heure|pas encore|peu importe|n importe|on verra/.test(p)) return 'journee'
  const h = phraseDe(t, ctx, now).heure ?? phraseDe(`à ${t}`, ctx, now).heure
  if (h) return h
  if (/\bmidi\b/.test(p)) return '12:00'
  if (/\bminuit\b/.test(p)) return '00:00'
  const n = /^(?:a |vers )?(\d{1,2})(?: (\d{2}))?$/.exec(p)
  return n && Number(n[1]) < 24 ? `${n[1].padStart(2, '0')}:${n[2] ?? '00'}` : null
}

/** `dit` : le fuseau de l'heure, quand on l'a dit (« heure de Paris ») ; sinon c'est l'heure d'ici, comme partout dans l'iPhone. */
function evenement(texte: string, d: DemandeSiri, ctx: ContexteSiri, now: Date, dit: string | null): ComprisSiri {
  // « Léa a dentiste mardi » : Dentiste de Léa
  const elle = ctx.membres.find((m) => plat(texte).startsWith(`${plat(m.nom)} a `) || plat(texte).startsWith(`${plat(m.nom)} aura `))
  const dite = elle ? texte.replace(/^.*?\s(?:a|aura)\s+/i, '') : enleve(texte, PRENDRE, AVOIR, /^pris\s+(?=(?:un\s+)?(?:rendez-vous|rdv))/i)
  const p = phraseDe(dite, ctx, now)
  // la réponse à « C'est quand ? » : elle peut donner le jour, l'heure, le rythme
  const q = d.quand ? phraseDe(propre(d.quand), ctx, now) : null
  const jour = p.jour ?? q?.jour ?? null
  const fin = p.fin ?? q?.fin ?? null
  const fete = /(?:^|\s|’)anniversaire(?!\s+de\s+(?:mariage|rencontre))/i.test(p.titre)
  // « Anniversaire de mariage » : une fête de chaque année, sans heure
  const annuel = fete || /anniversaire de (?:mariage|rencontre)/i.test(p.titre)
  let titre = enleve(p.titre, ARTICLE)
  if (elle && !p.qui.includes(elle.id) && titre) titre = `${titre} ${elideDe(elle.nom)}`
  const membres = [...new Set([...(elle ? [elle.id] : []), ...p.qui])]
  if (fete) {
    // « L'anniversaire de Mamie » : son prénom, la fiche dit déjà que c'est un anniversaire
    titre = enleve(titre, /^anniversaire\s*(?:de\s+la\s+|de\s+l’|de\s+|du\s+|d’|pour\s+|[àa]\s+)?/i)
    if (!titre) return vide('quoi', 'L’anniversaire de qui ?', '🎂')
  } else titre = enleve(titre, /^(?:[ée]v[ée]nement|rendez-vous|rdv)\s*:?\s*$/i, /^[ée]v[ée]nement\s*(?::|pour\s|appel[ée]\s|nomm[ée]\s|intitul[ée]\s|qui s’appelle\s)?\s*(?!d[eu]\s|d’)(?=\S)/i)
  titre = couper(majuscule(fete ? titre : titreCourtRdv(enleve(titre, ARTICLE), ctx.membres.map((m) => m.nom), 'evenement', !ctx.horsFrance)), 60)
  // (« un rendez-vous demain à 7 h » : le jour et l'heure se gardent pour la réponse)
  if (!titre) return { ...vide('quoi', 'Quel rendez-vous ?', '🗓️'), ...(p.jour || p.heure ? { garde: texte } : {}) }
  const kind: EventKind = fete ? 'anniversaire' : /(?:^|\s)(?:r[ée]union|entretien|visio|consultation)(?=\s|$)/i.test(texte) && ['autre', undefined, null].includes(suggererCategorie(texte) as string | null | undefined) ? 'rdv' : suggererCategorie(texte) ?? (p.heure || q?.heure || /rendez-vous|rdv/i.test(texte) ? 'rdv' : 'autre')
  const emoji = (kind === 'rdv' || kind === 'autre' ? emojiRdv(titre) : null) ?? EMOJIS[kind] ?? '🗓️'
  if (!jour) return { ...vide('quand', d.quand ? 'Je n’ai pas compris le jour. C’est quand ?' : fete ? 'C’est quel jour ?' : 'C’est quand ?', emoji), titre }

  const cat = categorieDe(kind)
  // comme la dernière fois : le lieu, les participants, et l'heure de ce qui revient (le judo, pas le dentiste)
  const pareil = fete ? null : dernierPareil(titre, (ctx.evenements ?? []) as FamEvent[])
  const connus = new Set(ctx.membres.map((m) => m.id))
  if (!membres.length && pareil?.members?.length) membres.push(...pareil.members.filter((id) => connus.has(id)))
  let heure: string | null = p.heure ?? q?.heure ?? null
  const ici = fuseauDici(), maison = ctx.maison ?? null
  let zone = dit
  if (!heure && pareil && !pareil.all_day && ['activite', 'repas', 'ecole'].includes(kind)) {
    // (le judo de 14 h à Paris, redit de Bangkok : 14 h à Paris. Le restaurant de 20 h à Bangkok, redit à Paris : 20 h ici)
    const la = pareil.fuseau && decalage(pareil.fuseau, now) !== null ? pareil.fuseau : maison
    const x = lireA(new Date(pareil.starts_at), la)
    if (la && maison && decalage(la, now) === decalage(maison, now)) zone ??= maison
    heure = `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`
  }
  if (!heure && !fin && !annuel && !cat.journee) {
    const dite = d.heure ? lireHeure(d.heure, ctx, now) : null
    if (!dite) return { ...vide('heure', d.heure ? 'Je n’ai pas compris l’heure. À quelle heure ?' : 'À quelle heure ?', emoji), titre }
    if (dite !== 'journee') heure = dite
  }
  const journee = fete || !heure
  let debut = deISO(jour)
  if (heure) debut.setHours(Number(heure.slice(0, 2)), Number(heure.slice(3)))
  else debut.setHours(9)
  // « dentiste à Paris », dit de Bangkok : à l'heure de Paris
  if (heure && !zone && maison && ailleurs(debut, ici, maison) && chezNousDit(texte, maison, debut, ctx.membres.map((m) => m.nom))) zone = maison
  if (heure && zone && zone !== ici) {
    const la = instantA(jour, heure, zone)
    if (Number.isNaN(la.getTime())) zone = null
    else debut = la
  }
  const repete: Repete | null = annuel ? 'annee' : p.repete ?? q?.repete ?? ((p.habituel || q?.habituel) && cat.repete ? cat.repete : null)
  const jusqua = p.jusqua ?? q?.jusqua ?? null
  const lieu = p.lieu?.nom ?? pareil?.lieu ?? null
  const ligne: LigneSiri = { genre: 'evenement', titre, kind, starts_at: debut.toISOString(), all_day: journee, ends_on: fin && fin > jour ? fin : null, repete, lieu, description: jusqua ? `Jusqu’à ${heureDite(jusqua)}` : null, fuseau: heure ? zone ?? ici : null, members: [...new Set(membres)] }

  const quand = fin && fin > jour ? periode(jour, fin) : `${jourDit(jour, now)}${heure ? ` ${aHeure(heure, debut, zone, ici, maison)}` : ''}`
  const detail = majuscule([quand, repete && !annuel ? RYTHMES[repete] : '', lieu ?? ''].filter(Boolean).join(' · '))
  const nom = fete ? `l’anniversaire de ${titre}` : minuscule(titre)
  // déjà noté ce jour-là, ou quelque chose au même moment : Siri le dit
  const jourDe = (e: { starts_at: string; all_day: boolean }) => {
    if (!e.all_day) return jourISO(lireA(new Date(e.starts_at), zone))
    const { a, m, j } = vraiJour(e.starts_at)
    return jourISO(new Date(a, m, j))
  }
  const leJour = (ctx.evenements ?? []).filter((e) => jourDe(e) === jour)
  // (l'anniversaire de Mamie est noté à sa naissance : c'est le jour de l'année qui compte)
  const memes = (fete ? (ctx.evenements ?? []).filter((e) => jourDe(e).slice(5) === jour.slice(5)) : leJour).filter((e) => (e.kind === 'anniversaire') === fete && avecLesMemes(e.members, membres) && memeEvenement(e.title, titre))
  // le même, à la même heure (ou toute la journée) : déjà noté. À une autre heure, c'en est un autre (28 déc. : le dentiste de 16 h se
  // perdait quand il y en avait un à 9 h) : il se note, et Siri dit qu'il y en a deux.
  const ecart = (e: { starts_at: string }) => Math.abs(new Date(e.starts_at).getTime() - debut.getTime())
  const deja = memes.find((e) => fete || journee || e.all_day || ecart(e) < 10 * 6e4)
  if (deja) return rendre([], emoji, fete ? `Anniversaire de ${titre}` : titre, detail, `${majuscule(nom)}, ${quand} : c’est déjà dans l’agenda.`, 'C’est déjà dans l’agenda.')
  const autre = memes.map((e) => new Date(e.starts_at)).sort((a, b) => a.getTime() - b.getTime())[0]
  const enMemeTemps = heure ? leJour.find((e) => !e.all_day && Math.abs(new Date(e.starts_at).getTime() - debut.getTime()) < 45 * 6e4) : null
  const attention = autre ? ` Il y en a déjà un ce jour-là ${aHeure(heureISO(autre), autre, null, ici, maison)}.` : enMemeTemps ? ` Attention, il y a aussi « ${enMemeTemps.title} » à ce moment-là.` : ''
  return rendre([ligne], emoji, fete ? `Anniversaire de ${titre}` : titre, detail, `C’est noté : ${nom}, ${quand}${repete && !annuel ? `, ${RYTHMES[repete]}` : ''}.${attention}`, `C’est noté dans l’agenda.${attention}`)
}

/** « Rappelle-moi à 18 h » sonne à 18 h (Elisa, 26 déc.). `rappel` : on demande un rappel, « ce soir » est alors une heure aussi (19 h).
 *  `zone` : « heure de Paris », dit de Bangkok. */
function tache(texte: string, d: DemandeSiri, ctx: ContexteSiri, now: Date, rappel = false, zone: string | null = null): ComprisSiri {
  const t = majuscule(enleve(texte, TACHE))
  if (!t) return vide('quoi', 'Qu’est-ce qu’il y a à faire ?', '✅')
  const p = phraseDe(d.quand ? `${t} ${propre(d.quand)}` : t, ctx, now, 'tache', rappel || d.quand ? 'moments' : 'dites')
  if (p.heure) {
    // sans jour : aujourd'hui, ou demain si c'est passé
    const a = (v: string) => (zone ? instantA(v, p.heure!, zone) : new Date(deISO(v).getFullYear(), deISO(v).getMonth(), deISO(v).getDate(), Number(p.heure!.slice(0, 2)), Number(p.heure!.slice(3))))
    let at = a(p.jour ?? jourISO(now))
    if (!p.jour && at.getTime() <= now.getTime()) at = a(jourISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)))
    if (!Number.isNaN(at.getTime())) (p.jour = jourISO(at), p.heure = heureISO(at))
  }
  const titre = couper(majuscule(p.titre), 80)
  if (!titre) return vide('quoi', 'Qu’est-ce qu’il y a à faire ?', '✅')
  const noms = p.qui.filter((id) => id !== ctx.moi).map((id) => ctx.membres.find((m) => m.id === id)?.nom ?? '').filter(Boolean)
  // (« sortir les poubelles ce soir » le dit déjà : pas « ce soir, aujourd'hui »)
  const jour = p.jour && !(!p.heure && jourDit(p.jour, now) === 'aujourd’hui' && /\bce (?:soir|midi|matin)|\bcet apr/i.test(titre)) ? jourDit(p.jour, now) : ''
  const suite = [[jour, p.heure ? `à ${heureDite(p.heure)}` : ''].filter(Boolean).join(' '), p.repete ? RYTHMES[p.repete] : '', noms.length ? `pour ${liste(noms)}` : ''].filter(Boolean)
  const pourMoi = !p.qui.length || p.qui.includes(ctx.moi)
  const sonne = d.sonne && p.jour && p.heure && pourMoi && ctx.rappels !== false ? new Date(deISO(p.jour).getFullYear(), deISO(p.jour).getMonth(), deISO(p.jour).getDate(), Number(p.heure.slice(0, 2)), Number(p.heure.slice(3))) : null
  const bientot = sonne && sonne.getTime() > now.getTime() ? sonne : null
  const fin = QUAND_LA.test(titre) ? ' Je ne sais pas encore te le rappeler selon l’endroit.' : bientot ? ' Je te préviens à ce moment-là.'
    : p.jour && p.heure && pourMoi && d.sonne === false ? ' Par contre, les notifications de Nidoo sont coupées : ton iPhone ne sonnera pas.'
      : p.jour && p.heure && pourMoi && d.sonne && ctx.rappels === false ? ' Par contre, les rappels de tâches sont coupés dans Nidoo : ton iPhone ne sonnera pas.' : ''
  return {
    ...rendre([{ genre: 'tache', titre, echeance: p.jour, repete: p.repete, categorie: devinerCategorie(titre, ctx.perso ?? [], ctx.enfants ?? []), qui: p.qui, heure: p.heure }], '✅', titre, majuscule(suite.join(' · ')) || 'Dans les tâches de la maison',
      `C’est noté : ${[minuscule(titre), ...suite].join(', ')}.${fin}`, `C’est noté dans les tâches.${fin}`),
    ...(bientot ? { rappels: [{ ligne: 0, a: bientot.toISOString(), titre }] } : {}),
  }
}

function courses(texte: string, d: DemandeSiri, ctx: ContexteSiri, now: Date): ComprisSiri {
  if (montre(texte)) return vide('quoi', 'Qu’est-ce qu’il faut acheter ?', '🛒')
  // « encore deux pommes », dit tout seul à « Et avec ça ? »
  const l = [...new Set(decouperParle(texte.replace(/(^|,\s*|\s(?:et|puis)\s+)(?:encore|aussi)\s+(?=\S)/gi, '$1')).map((x) => ecrireArticle(comprendre(x))).filter(Boolean))].slice(0, 20)
  if (!l.length) return vide('quoi', 'Qu’est-ce qu’il faut acheter ?', '🛒')
  // « 6 œufs », « 2 kg de pommes » : comme on le dit
  const noms = l.map((x) => { const a = lireArticle(x), n = minuscule(a.nom); return !a.qte ? n : /^\d+$/.test(a.qte) ? `${a.qte} ${n}` : `${a.qte} ${elideDe(n)}` })
  // « Et avec ça ? » : ce qui revient ces jours-ci, s'il n'est ni dit ni déjà dans la liste (Elisa, 27 déc.)
  const r = d.dialogue && ctx.reprises?.length ? aProposer([...ctx.reprises], jourISO(now), [...l, ...(ctx.courses ?? []).map((x) => x.titre)].map((x) => lireArticle(x).nom)) : null
  const encore = /(?:^|\s)(?:encore|en plus|de plus|suppl[ée]mentaires?)(?=\s|$)/i.test(d.texte)
  const c = rendre(l.map((titre) => ({ genre: 'course', titre, ...(encore && lireArticle(titre).qte ? { plus: true as const } : {}) })), l.length > 1 ? '🛒' : emojiDe(lireArticle(l[0]).nom), l.length > 3 ? `${l.length} articles` : l.length > 1 ? majuscule(liste(noms)) : lireArticle(l[0]).nom,
    l.length > 3 ? majuscule(liste(noms)) : (l.length === 1 && lireArticle(l[0]).qte) || 'Dans les courses', `C’est noté : ${liste(noms)}.`, 'C’est noté dans les courses.')
  return r ? { ...c, suite: { question: `${r.nom}, comme d’habitude ?`, lignes: [{ genre: 'course', titre: ecrireArticle(completer(comprendre(r.nom))) }], dit: `C’est noté : ${minuscule(r.nom)}.` } } : c
}

function envie(texte: string, ctx: ContexteSiri, now: Date): ComprisSiri {
  let t = enleve(texte, ENVIE)
  let occasion = occasionDuMoment(now)
  if (/\s+pour (?:le )?no[ëe]l$/i.test(t)) (occasion = 'noel', t = enleve(t, /\s+pour (?:le )?no[ëe]l$/i))
  else if (/\s+pour (?:mon |l’)anniversaire$/i.test(t)) (occasion = 'anniversaire', t = enleve(t, /\s+pour (?:mon |l’)anniversaire$/i))
  // « pour Tom » : la liste d'un enfant sans téléphone (les autres tiennent la leur)
  let pour = ctx.moi
  const enfant = ctx.membres.find((m) => !m.compte && m.id !== ctx.moi && plat(t).endsWith(` pour ${plat(m.nom)}`))
  if (enfant) (pour = enfant.id, t = t.slice(0, t.toLowerCase().lastIndexOf(' pour ')))
  const prix = /\s+(?:[àa]|pour|environ|autour de)\s+(\d+(?:[.,]\d+)?)\s*(?:€|euros?)$/i.exec(t)
  if (prix) t = t.slice(0, prix.index)
  const titre = couper(majuscule(enleve(t, ARTICLE)), 100)
  if (!titre || montre(t)) return vide('quoi', 'Qu’est-ce qui te ferait plaisir ?', '🎁')
  const p = prix ? formaterPrixEnvie(`${prix[1]} €`) ?? '' : ''
  const ou = pour === ctx.moi ? (occasion === 'noel' ? 'ta liste de Noël' : occasion === 'anniversaire' ? 'ta liste d’anniversaire' : 'ta wishlist') : `la liste de ${enfant!.nom}`
  return rendre([{ genre: 'envie', titre, occasion, prix: p, pour }], '🎁', titre, [majuscule(ou), p].filter(Boolean).join(' · '), `C’est noté dans ${ou} : ${minuscule(titre)}${prix ? `, ${prix[1].replace('.', ',')} euros` : ''}.`, `C’est noté dans ${ou}.`)
}

function lieu(texte: string): ComprisSiri {
  const t0 = enleve(texte, ENVIE, /^(?:d’)?(?:aller|manger|tester|essayer|visiter|voir)\s+(?:au |[àa] la |[àa] l’|[àa] |dans |le |la |les |l’)?/i, /\s+[àa] (?:tester|essayer|faire|visiter)$/i)
  const resto = RESTO.test(texte) || (suggererCategorie(texte) !== 'sortie' && !/\b(?:parc|mus[ée]e|ch[âa]teau|plage|zoo|expo|jardin|for[êe]t|lac|sortie)\b/i.test(texte))
  // « le resto Chez Marcel » : Chez Marcel ; « le resto italien » et « Le Petit Marché » gardent leurs mots
  let t = enleve(t0, /^(?:une?|des|mon|ma|notre)\s+/i, /^(?:le |la )?(?:resto|restau|restaurant|sortie)\s+(?=[A-ZÉÈÀÂÎÔ])/, /^(?:le |la )(?=resto|restau|mus[ée]e|parc|zoo|ch[âa]teau|jardin|plage|for[êe]t|lac)/i)
  const ville = /\s+[àa]\s+([A-ZÉÈÀÂÎÔ][\p{L}’-]*(?:[ -][A-ZÉÈÀÂÎÔ][\p{L}’-]*)*)$/u.exec(t)
  if (ville) t = t.slice(0, ville.index)
  const titre = couper(majuscule(t.trim()), 80)
  if (!titre || montre(t)) return vide('quoi', 'Quel resto, ou quelle sortie ?', '🍕')
  return rendre([{ genre: 'lieu', titre, sorte: resto ? 'resto' : 'lieu', adresse: ville?.[1] ?? '' }], resto ? '🍕' : '🎡', titre, [resto ? 'Resto à tester' : 'Sortie à faire', ville?.[1] ?? ''].filter(Boolean).join(' · '),
    `C’est noté dans vos envies : ${titre}${ville ? `, à ${ville[1]}` : ''}.`, 'C’est noté dans vos envies.')
}

function repas(texte: string, d: DemandeSiri, ctx: ContexteSiri, now: Date): ComprisSiri {
  const tout = [texte, sansPolitesse(propre(d.quand ?? '')).replace(/\s+s’il te pla[iî]t$/i, '')].filter(Boolean).join(' ')
  const { p, nom, r } = platDit(tout, ctx, now)
  const midi = /\bmidi\b|\bdejeuner\b/.test(plat(tout)) || (!!p.heure && p.heure >= '10:00' && p.heure < '16:00')
  if (!nom) return vide('quoi', 'Quel plat ?', '🍲')
  // « carbonara et tiramisu » : deux recettes, deux plats du même repas
  const plusieurs = r ? [] : nom.split(/\s*(?:,|\s+et\s+|\s+avec\s+)\s*/i).map((x) => recetteDe(enleve(x, PLAT_DE, ARTICLE)))
  const tous = r ? [r] : plusieurs.length > 1 && plusieurs.length < 5 && plusieurs.every(Boolean) ? (plusieurs as NonNullable<typeof r>[]) : []
  const titre = tous.length > 1 ? majuscule(liste(tous.map((x) => minuscule(x.nom)))) : couper(r?.nom ?? majuscule(nom), 80)
  // ni jour ni moment : on demande (Elisa, 26 déc. : « demain soir » s'était perdu en route, et le plat était allé à ce soir)
  if (!p.jour && !MOMENT.test(plat(tout))) return { ...vide('quand', d.quand ? 'Je n’ai pas compris le jour. C’est pour quand ?' : 'C’est pour quand ?', tous[0]?.emoji ?? '🍲'), titre }
  // un moment sans jour : aujourd'hui, ou demain midi si le midi est passé
  const jour = p.jour ?? jourISO(midi && now.getHours() >= 15 ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) : now)
  const j = jourDit(jour, now)
  const quand = j === 'aujourd’hui' ? (midi ? 'ce midi' : 'ce soir') : j === 'demain' || j === 'après-demain' ? `${j} ${midi ? 'midi' : 'soir'}` : `${j}${midi ? ' à midi' : ' au soir'}`
  // pour combien (Elisa, 26 déc. : « pourquoi tu poses pas pour combien de personnes ? ») : dit, demandé, sinon comme d'habitude ; et
  // d'habitude, c'est ceux qui sont là ce jour-là (27 déc. : les enfants chez l'autre parent ne sont pas à table)
  const la = ctx.tablee?.[`${jour}|${midi ? 'midi' : 'soir'}`], dHabitude = la?.length ?? ctx.personnes
  const dit = combienDit(tout, d.combien ? propre(d.combien) : null, dHabitude)
  if (typeof dit === 'number' && dit > 30) { if (d.demander) return { ...vide('combien', 'Je vais jusqu’à 30 personnes. C’est pour combien ?', '🍽️'), titre } }
  else if (dit === null && d.demander) return { ...vide('combien', dHabitude ? `Pour combien de personnes ? ${la ? majuscule(quand) : 'D’habitude'}, c’est ${dHabitude}.` : 'Pour combien de personnes ?', tous[0]?.emoji ?? '🍲'), titre }
  const portions = typeof dit === 'number' && dit <= 30 ? dit : null, combien = portions ?? dHabitude
  // (le planning privé d'un parent : sur les autres téléphones, le plat serait encore pour toute la maison)
  const suite = portions && portions !== dHabitude ? { portions } : dit !== null && la && ctx.planPrive && combien && combien !== ctx.personnes ? { portions: combien } : {}
  // une allergie de la maison : Siri demande avant (27 déc.). Une appli d'avant ne sait pas demander : elle le dit après.
  const a = ctx.allergies?.length ? [...new Set((tous.length ? tous : [null]).flatMap((x) => allergiesDuPlat(x, titre, [...ctx.allergies!])))].map((k) => minuscule(nomAllergie(k))) : []
  const attention = a.length ? `Attention, allergie à la maison : ${liste(a)}.` : ''
  const c = rendre((tous.length ? tous : [null]).map((x) => ({ genre: 'repas' as const, titre: x?.nom ?? titre, jour, repas: midi ? 'midi' as const : 'soir' as const, recette: x?.id ?? null, ...suite })), tous[0]?.emoji ?? '🍲', titre,
    [majuscule(quand), combien ? `${combien} personne${combien > 1 ? 's' : ''}` : '', a.length ? `Allergie : ${liste(a)}` : ''].filter(Boolean).join(' · '),
    [`C’est au menu : ${minuscule(titre)}, ${quand}${combien ? `, pour ${combien}` : ''}.`, d.dialogue ? '' : attention].filter(Boolean).join(' '), ['C’est au menu.', d.dialogue ? '' : attention].filter(Boolean).join(' '))
  const aAcheter = d.dialogue ? coursesDuPlat(tous, jour, midi ? 'midi' : 'soir', combien, la ?? ctx.ages, ctx) : null
  return { ...c, ...(a.length && d.dialogue ? { confirmer: `${titre}, ${quand}. ${attention} Je mets quand même ce plat au menu ?` } : {}), ...(aAcheter ? { suite: aAcheter } : {}) }
}

/** « Je mets aussi dans les courses : lardons et parmesan ? » (Elisa, 27 déc.) : ce qu'il faut pour le plat, aux bonnes quantités, sans
 *  ce qui est déjà dans la liste ni ce qu'on a sûrement (sel, huile). On ne sait pas ce qu'il y a dans les placards : Siri ne dit
 *  jamais qu'il « manque » quelque chose. null : pas de recette, ou tout est déjà dans la liste. */
function coursesDuPlat(plats: Recette[], jour: string, repas: 'midi' | 'soir', combien: number | undefined, ages: readonly number[] | undefined, ctx: ContexteSiri): ComprisSiri['suite'] | null {
  const n = combien ?? ages?.length ?? 2
  const menus = plats.map((r, i): Menu => ({ id: String(i), family_id: '', jour, repas, recette: r.id, titre: null, ordre: i, portions: r.cat === 'bebe' ? 1 : n, batch: false, added_by: null }))
  const deja = (ctx.courses ?? []).map((x) => lireArticle(x.titre).nom)
  const l = coursesDeLaSemaine(menus, ages?.length ? [...ages] : Array<number>(n).fill(0)).filter((x) => x.coche && !x.placard && !deja.some((y) => memeArticle(y, x.nom)))
  if (!l.length) return null
  const noms = l.map((x) => minuscule(x.nom)), dits = noms.length > 5 ? [...noms.slice(0, 4), `${noms.length - 4} autres`] : noms
  return { question: `Je mets aussi dans les courses : ${liste(dits)} ?`, lignes: l.slice(0, 40).map((x) => ({ genre: 'course' as const, titre: ecrireArticle({ nom: x.nom, qte: x.qte }) })), dit: l.length > 1 ? `C’est fait : ${l.length} articles dans les courses.` : `C’est fait : ${noms[0]} dans les courses.` }
}

/** « Publie je rentre tard dans le fil », « écris dans le fil : bonne nuit ». */
const AU_FIL = /^(?:publie[rz]?|poste[rz]?|[ée]cri(?:s|re)|partage[rz]?|note|ajoute|mets)\s+(?:(?:dans|sur) (?:le|notre) fil(?: de la famille)?\s*:?\s*(.+)|(.+?)\s+(?:dans|sur) (?:le|notre) fil(?: de la famille)?)$/i
function mot(brut: string): ComprisSiri {
  const m = AU_FIL.exec(brut), texte = m ? m[1] ?? m[2] : brut
  const t = majuscule(enleve(texte, MOT))
  return t ? rendre([{ genre: 'mot', titre: couper(t, 1000) }], '💬', 'Dans le fil de la famille', t, `C’est envoyé à la famille : « ${t} »`, 'C’est envoyé à la famille.') : vide('quoi', 'Qu’est-ce que tu veux leur dire ?', '💬')
}

/** « Rappelle-moi que j'ai dentiste », « n'oublie pas la réunion » : ce qui suit dit ce que c'est. */
const RAPPEL = /^(?:(?:tu )?(?:me |nous |m’)rappell?e[rsz]?|rappell?e[rsz]?[- ](?:moi|nous)|(?:n’)?oublie[sz]?(?:[- ]moi)? pas|(?:un |le )?rappel(?:\s*:|\s+pour)?)\s+(?:que\s+|qu’)?/i
/** « Demain il faut sortir les poubelles », « rappelle-moi lundi de payer la cantine », « à 14 h j'ai dentiste » : le moment
 *  dit d'abord passe derrière, et la phrase se lit comme les autres. */
function remettre(t0: string, ctx: ContexteSiri, now: Date): string {
  const m0 = RAPPEL.exec(t0)
  const t = m0 ? t0.slice(m0[0].length) : t0
  const suite = /\s(?=(?:de |d’)[a-zà-ÿœ-]+(?:er|ir|re)(?:\s|$)|(?:il (?:faut|faudra|faudrait)|on doit|je dois|faut|pense[rz]? à|n’oublie pas|j’ai|on a|nous avons|j’aurai|on aura|il y a(?:ura)?|y a)\s)/gi
  for (let m = suite.exec(t); m; m = suite.exec(t)) {
    const moment = t.slice(0, m.index).replace(/[\s,]+$/, ''), reste = t.slice(m.index + 1)
    const p = phraseDe(moment, ctx, now)
    if (QUAND_LA.test(moment) && /^(?:de |d’)/i.test(reste)) return `il faut ${reste.replace(/^(?:de |d’)/i, '')} ${moment}`
    if ((p.jour || p.heure) && !p.titre) return `${/^(?:de |d’)/i.test(reste) ? 'il faut ' + reste.replace(/^(?:de |d’)/i, '') : reste} ${moment}`
    if (p.titre) break
  }
  // un rappel de faire quelque chose reste une chose à faire ; sinon, c'est la chose elle-même (« dentiste demain à 14 h »)
  return m0 && !/^(?:de |d’)/i.test(t) ? t : t0
}
const LIEU_DE: Record<NonNullable<ReturnType<typeof sansDemande>['ou']>, string> = { course: 'dans la liste de courses', tache: 'dans mes tâches', evenement: 'dans l’agenda', envie: 'dans ma wishlist', lieu: 'dans mes restos', repas: 'dans le menu' }
/** « Casque à ma wishlist », « dentiste à mon calendrier lundi » : Siri a gardé l'endroit et mangé le verbe. On le lui rend, sinon
 *  « à ma wishlist » resterait dans le nom. (« Aller aux courses » reste une chose à faire.) */
const ENDROIT = /\s(?:[àa]\s+(?:la|ma|mon|mes|notre|nos|l’)\s*|aux?\s+)(?:listes?\s+d(?:e\s|es\s|’)|courses|achats|wish ?list|envies|cadeaux|agenda|calendrier|menus?|repas(?=\s|$)|t[âa]ches|restos?|restaurants|sorties|planning)/i
const A_FAIRE = /^(?:aller|passer|partir|retourner|emmener|amener|accompagner|penser|faire|sortir|aider|pr[ée]parer|on\s|je\s|j’)/i
const verbeRendu = (t: string) => {
  const m = ENDROIT.exec(t)
  if (!m || V_DEMANDE.test(sansPolitesse(t))) return t
  return A_FAIRE.test(t) && !/listes?\s|t[âa]ches|agenda|calendrier/i.test(m[0]) ? t : `ajoute ${t}`
}
const V_DEMANDE = /^(?:r?ajout|mets|met|note|cr[ée]e|enregistre|programme|planifie|pr[ée]vo|inscri|[ée]cri|dis|envoie|publie)/i
/** « Demande à Léa de ranger sa chambre », « pour Léa ranger la chambre » : à faire, pour Léa. */
function pourQui(t: string, ctx: ContexteSiri): string {
  const m = /^(?:(?:demande[rz]?|dis|dire|rappelle|rappeler) [àa] (.+?) (?:de |d’)|pour (.+?) )([a-zà-ÿœ’-]+(?:er|ir|re)(?:\s.*)?)$/i.exec(t)
  const nom = m && ctx.membres.find((x) => plat(x.nom) === plat(m[1] ?? m[2]))?.nom
  if (nom) return `${nom} doit ${m![3]}`
  // « rappelle-nous à Papa et moi de nourrir le chat », « rappelle à Papa et Léa de… »
  const n = /^(?:(?:rappelle|rappeler|demande[rz]?|dis|dire)(?:[- ]nous)? )?(?:[àa] )(.+?) et (?:[àa] )?(.+?) (?:de |d’)([a-zà-ÿœ’-]+(?:er|ir|re)(?:\s.*)?)$/i.exec(t)
  const deux = n && [n[1], n[2]].map((x) => (/^moi$/i.test(x) ? 'moi' : ctx.membres.find((y) => plat(y.nom) === plat(x))?.nom ?? null))
  return deux && deux.every(Boolean) ? `${deux[0] === 'moi' ? `${deux[1]} et moi` : `${deux[0]} et ${deux[1]}`} doivent ${n![3]}` : t
}

/** Lire ce qui a été dit. Ce qui manque se demande : Siri pose `question`, et on relit avec la réponse. « Heure de Paris » s'en va
 *  de la phrase d'un rendez-vous ; ailleurs (« mettre la montre à l'heure de Paris »), chaque mot reste. */
export function lireSiri(d: DemandeSiri, maison: ContexteSiri): ComprisSiri {
  const ctx = horsFrance(d) ? { ...maison, horsFrance: true } : maison
  if (d.genre === 'mot') return lire(d, ctx, null)
  if (!['auto', 'course', 'tache', 'evenement', 'repas'].includes(d.genre) || estUnMot(d.texte)) return une(d, ctx)
  const dit = propre(d.texte), pm = petitMot(dit, d, ctx)
  if (pm) return pm
  // « à 14 h, non, à 16 h » : ce qu'on dit en dernier
  const t = reprendre(dit), e = t === dit ? d : { ...d, texte: t }
  if (refuse(t)) return dire('D’accord, je n’ajoute rien.')
  if (!d.quand && !d.heure && d.genre !== 'evenement' && d.genre !== 'repas') {
    // (à « Et avec ça ? », l'iPhone d'avant prenait « Euh, attends » pour un article : la phrase le fait redemander)
    if (hesite(t)) return d.genre === 'course' && !d.dialogue && d.peut ? dire('Prends ton temps.') : vide('quoi', d.genre === 'course' ? 'Prends ton temps. Qu’est-ce qu’il faut acheter ?' : 'Prends ton temps, je t’écoute.')
    if (d.genre !== 'tache' && rienDePlus(t)) return dire('D’accord.')
    if (d.genre === 'auto' && politesse(t)) return dire('Avec plaisir.')
  }
  // « du lait, mais pas de beurre » : pour les courses seulement
  const sans = d.genre === 'auto' || d.genre === 'course' ? sansRefus(t) : t
  if (sans && sans !== t) {
    const r = plusieurs({ ...e, texte: sans }, ctx)
    if (r.lignes.length && r.lignes.every((l) => l.genre === 'course')) return r
  }
  return plusieurs(e, ctx)
}
const dire = (t: string, titre = 'Nidoo', emoji = '✨'): ComprisSiri => ({ ...vide(null, '', emoji), titre, dit: t, reponse: true })
const VERSION = 'Pour ça, il me faut la dernière version de Nidoo.'

/** « Ajoute du pain et supprime le lait », « rappelle-moi d'appeler Paul et ajoute du lait » (28 déc.) : chacune se lit à part, puis tout
 *  se fait, dans l'ordre : ce qui s'ajoute, ce qui change, ce qui se demande. */
function plusieurs(d: DemandeSiri, ctx: ContexteSiri): ComprisSiri {
  const l = demandes(d.texte)
  if (l.length < 2) return une(d, ctx)
  const lues = l.map((texte, i) => {
    const e: DemandeSiri = { ...d, texte, genre: i ? 'auto' : d.genre, quand: null, heure: null, combien: null }
    const c = une(e, ctx)
    // la réponse à « C'est quand ? » est pour celle à qui il manquait le jour
    return (c.manque === 'quand' || c.manque === 'heure') && (d.quand || d.heure) ? une({ ...e, quand: d.quand, heure: d.heure }, ctx) : c.manque === 'combien' && d.combien ? une({ ...e, combien: d.combien }, ctx) : c
  })
  if (lues.some((c) => c.besoin)) return { ...vide(null, ''), besoin: true, prive: lues.some((c) => c.prive), ...(lues.some((c) => c.plus) ? { plus: [...new Set(lues.flatMap((c) => c.plus ?? []))] } : {}) }
  // la phrase libre de Siri ne peut ni redemander ni changer : ce qu'elle ne sait pas faire devient une chose à faire, rien ne se perd
  if (!d.peut) l.forEach((texte, i) => { if (lues[i].manque) lues[i] = tache(propre(texte), d, ctx, d.le ? new Date(d.le) : new Date()) })
  const manque = lues.find((c) => c.manque && c.manque !== 'quoi' && c.manque !== 'genre')
  if (manque) return manque
  const pris = lues.filter((c) => !c.manque)
  if (!pris.length) return lues[0]
  // ce qui n'a pas de nom ne s'invente pas : Siri fait le reste, et le dit
  const perdus = l.filter((_, i) => lues[i].manque).map((x) => `Je n’ai pas compris ${LE_TITRE(x)}.`).join(' ')
  const ecrits = pris.filter((c) => c.lignes.length), changes = pris.filter((c) => !c.lignes.length && c.changements?.length), dites = pris.filter((c) => !c.lignes.length && !c.changements?.length)
  const suite: ComprisSiri[] = []
  if (ecrits.length) {
    let n = 0
    const rappels = ecrits.flatMap((c) => { const k = n; n += c.lignes.length; return (c.rappels ?? []).map((r) => ({ ...r, ligne: r.ligne + k })) })
    const confirmer = ecrits.map((c) => c.confirmer).filter(Boolean).join(' ')
    suite.push(ecrits.length === 1 ? ecrits[0] : { ...rendre(ecrits.flatMap((c) => c.lignes), '✨', liste(ecrits.map((c, i) => (i ? minuscule(c.titre) : c.titre))), ecrits.map((c) => c.detail).filter(Boolean).join(' · '), ecrits.map((c) => c.dit).join(' '), 'Tout est noté.'), ...(rappels.length ? { rappels } : {}), ...(confirmer ? { confirmer } : {}) })
  }
  if (changes.length) {
    const confirmer = changes.map((c) => c.confirmer).filter(Boolean).join(' ')
    const { confirmer: _, ...c0 } = changes[0]
    suite.push({ ...c0, titre: liste(changes.map((c, i) => (i ? minuscule(c.titre) : c.titre))), dit: changes.map((c) => c.dit).join(' '), changements: changes.flatMap((c) => c.changements!), ...(confirmer ? { confirmer } : {}) })
  }
  suite.push(...dites)
  if (perdus) suite.push(dire(perdus))
  if (suite.length > 1 && !d.sait?.includes('puis')) {
    // une appli d'avant ne fait qu'une chose à la fois : elle fait la première, et le dit
    const c = suite[0], reste = l.filter((_, i) => !(ecrits.length ? ecrits : changes.length ? changes : dites.slice(0, 1)).includes(lues[i]) && !lues[i].manque).map(LE_TITRE)
    const fin = [reste.length ? `Redis-moi ${reste.length > 1 ? 'ensuite' : 'à part'} : ${liste(reste)}.` : '', perdus].filter(Boolean).join(' ')
    return { ...c, dit: `${c.dit} ${fin}`, court: c.court ? `${c.court} ${fin}` : '' }
  }
  return suite.reduceRight((puis, c) => (puis ? { ...c, puis } : c), null as ComprisSiri | null)!
}

const GESTE = /^(?:(?:r?ajoute[rz]?|envoie[rz]?|fai[st]|donne[rz]?|mets|note[rz]?)(?:[- ]moi)?\s+)?(?:(?:une?|des|du|plein de|beaucoup de|mille|tout plein de|gros|grosse|grand|petit|petits|doux)\s+)*(c[âa]lins?|bisous?|bizous?|bises?|c(?:œ|oe)urs?|courage|bon courage)\s+(?:[àa]|pour|aux?)\s+(.+)$/i
/** À qui ? « Paul » ; deux Paul dans la maison : on ne choisit pas à sa place. */
function proche(nom: string, ctx: ContexteSiri): { m?: ContexteSiri['membres'][number]; dit?: string } {
  const n = plat(nom).replace(/^(?:mon |ma |mes |notre |le |la )/, '').trim()
  const l = ctx.membres.filter((m) => m.id !== ctx.moi && (plat(m.nom) === n || plat(m.nom).split(' ')[0] === n)), exact = l.filter((m) => plat(m.nom) === n)
  const m = l.length === 1 ? l[0] : exact.length === 1 ? exact[0] : undefined
  if (m) return m.compte ? { m } : { dit: `${m.nom} n’a pas Nidoo sur son téléphone : ça ne lui arriverait pas.` }
  return { dit: l.length > 1 ? `Il y a plusieurs ${LE_TITRE(majuscule(nom))} dans ta maison. Envoie-le depuis Nidoo, pour choisir le bon.` : `Je ne trouve pas ${LE_TITRE(majuscule(nom))} dans ta maison.` }
}
/** « Dis à Paul que je rentre à 19 heures », « envoie un petit mot à Maman : … » : à une seule personne, jamais dans le fil de la famille,
 *  et plus dans l'agenda (28 déc.). Un câlin à quelqu'un qu'on ne trouve pas ne devient pas un article. */
const A_QUI = /^(?:(?:dis|dire|[ée]cri(?:s|re)|annonce[rz]?)\s+[àa]\s+|pr[ée]vien(?:s|s[- ]moi|ir)\s+|(?:envoie[rz]?|[ée]cri(?:s|re)|note|laisse[rz]?)\s+un\s+(?:petit\s+)?(?:mot|message)\s+(?:[àa]|pour)\s+)([\p{L}’-]+(?:\s[\p{L}’-]+)??)\s*(?:\s(?:que\s|qu’)|\s?:\s*|\s?,\s*)(.+)$/iu
/** Un câlin que l'iPhone n'a pas su envoyer lui-même (GesteDit.separer) : deux Paul, quelqu'un sans téléphone… Jamais un article. */
function gesteDit(t: string, d: DemandeSiri, ctx: ContexteSiri): ComprisSiri | null {
  const poli = sansPolitesse(t), g = GESTE.exec(poli)
  if (!g || !ctx.membres.length) return null
  const x = proche(g[2], ctx), k: ThoughtKind = /^c[âa]/i.test(g[1]) ? 'calin' : /^bi/i.test(g[1]) ? 'bisou' : /courage$/i.test(g[1]) ? 'courage' : 'coeur'
  if (!x.m) return /^(?:envoie|fais|donne)/i.test(poli) || ctx.membres.some((m) => plat(m.nom).split(' ')[0] === plat(g[2])) ? dire(`Rien n’est parti. ${x.dit}`, 'Rien n’est parti', '🤗') : null
  if (!d.sait?.includes('appli')) return dire('Rien n’est parti. Dis plutôt : « Envoie un câlin avec Nidoo ».', 'Rien n’est parti', '🤗')
  const nom = { calin: 'Câlin', bisou: 'Bisou', coeur: 'Cœur', courage: 'Courage' }[k as 'calin']
  return rendre([{ genre: 'geste', titre: nom, pour: x.m.id, k }], '🤗', `${nom} pour ${x.m.nom}`, '', `${nom} pour ${x.m.nom} : il partira quand tu ouvriras Nidoo.`, 'Il partira quand tu ouvriras Nidoo.')
}
function petitMot(t: string, d: DemandeSiri, ctx: ContexteSiri): ComprisSiri | null {
  const m = A_QUI.exec(sansPolitesse(t))
  if (!m || /^(?:la|ma|toute|tous|nous|moi|siri|nidoo)(?:\s|$)/i.test(m[1])) return null
  const x = proche(m[1], ctx), texte = couper(majuscule(m[2].trim()), 280)
  if (!x.m) return dire(x.dit!, 'Rien n’est parti', '💌')
  if (!d.sait?.includes('appli')) return dire(VERSION, 'Rien n’est parti', '💌')
  return rendre([{ genre: 'petitmot', titre: texte, pour: x.m.id }], '💌', `Petit mot pour ${x.m.nom}`, texte, `C’est prêt : ${LE_TITRE(texte)}, pour ${x.m.nom}. Ton petit mot partira dès que tu ouvriras Nidoo.`, 'Il partira dès que tu ouvriras Nidoo.')
}

/** « Ajoute les ingrédients de cette recette », « … des lasagnes » : ce qu'il faut pour le plat, dans les courses. */
const INGREDIENTS = /^(?:r?ajoute[rz]?|mets|note[rz]?|il (?:me |nous )?faut)?(?:[- ]moi)?\s*(?:tous\s+)?(?:les?\s+)?ingr[ée]dients?(?:\s+(?:de\s+la\s|de\s+l’|des\s|du\s|de\s|d’|pour\s+faire\s|pour\s)\s*(.+?))?(?:\s+(?:dans|sur|[àa]|aux)\s+(?:(?:la|ma|les|mes|notre)\s+)?(?:liste.*|courses))?$/i
function ingredients(t: string, d: DemandeSiri, ctx: ContexteSiri, now: Date): ComprisSiri | null {
  const m = INGREDIENTS.exec(sansPolitesse(t))
  if (!m) return null
  const nom = (m[1] ?? '').replace(/^(?:(?:la|le|les)\s+|l’)/i, ''), celui = !nom || montre(nom) || /^(?:repas|menu|plat|recette)?\s*(?:de |du )?(?:ce soir|soir|jour|derni[èe]re?)?$/i.test(nom)
  let r = celui ? null : recetteDe(nom)
  if (celui) {
    if (!d.frais && d.peut) return { ...vide(null, ''), besoin: true }
    // le plat qu'on vient de mettre, sinon celui de ce soir
    const der = (ctx.derniers ?? []).find((x) => x.sorte === 'repas')
    r = [der?.titre, ...(ctx.menus ?? []).filter((x) => x.jour === jourISO(now) && !x.bebe).sort((a) => (a.repas === 'soir' ? -1 : 1)).map((x) => x.nom)].map((x) => (x ? recetteDe(x) : null)).find(Boolean) ?? null
    if (!r) return vide('quoi', 'Les ingrédients de quel plat ?', '🍲')
  }
  if (!r) return dire(`Je n’ai pas la recette de ${LE_TITRE(majuscule(nom))}. Dis-moi ce qu’il faut acheter.`, majuscule(nom), '🍲')
  const s = coursesDuPlat([r], jourISO(now), 'soir', ctx.personnes, ctx.ages, ctx)
  if (!s) return dire(`Tout est déjà dans les courses pour : ${minuscule(r.nom)}.`, r.nom, r.emoji)
  return rendre(s.lignes, r.emoji, r.nom, `${s.lignes.length} article${s.lignes.length > 1 ? 's' : ''} dans les courses`, `C’est noté pour : ${minuscule(r.nom)}. ${s.dit}`, 'C’est noté dans les courses.')
}

/** « Note une dépense de 35 euros pour les courses », « note un biberon » : le budget, les nuits du bébé. */
const horsFrance = (d: DemandeSiri) => !!d.langue && d.langue !== 'fr'
function autrePage(t: string, d: DemandeSiri, ctx: ContexteSiri, now: Date): ComprisSiri | null {
  if (horsFrance(d)) return null
  const x = depenseDite(t)
  if (x) {
    if (!d.sait?.includes('appli')) return dire(VERSION, 'Rien n’est noté', '💶')
    const somme = prix(x.total, x.total % 100 === 0)
    return rendre([{ genre: 'depense', titre: x.ou, total: x.total, poste: x.poste, jour: jourISO(phraseDe(t, ctx, now).jour ? deISO(phraseDe(t, ctx, now).jour!) : now) }], '💶', x.ou, somme, `C’est prêt : ${somme}, ${LE_TITRE(x.ou)}. Ta dépense sera dans le budget dès que tu ouvriras Nidoo.`, 'Elle sera dans le budget dès que tu ouvriras Nidoo.')
  }
  const o = { ctx, now, lire: (y: string) => phraseDe(y, ctx, now), quand: null, dite: t }, r = noterNuit(t, o)
  if (!r) return null
  if (!d.sait?.includes('nuits')) return dire(VERSION, 'Rien n’est noté', '🍼')
  if (!d.frais) return { ...vide(null, ''), besoin: true, plus: ['widget_nuits'], prive: true }
  return d.frais === 'non' ? dire('Je n’ai pas de réseau, rien n’a changé. Réessaie dans un instant.', 'Pas de réseau') : r
}

function une(d: DemandeSiri, ctx: ContexteSiri): ComprisSiri {
  const now = d.le ? new Date(d.le) : new Date()
  if (['auto', 'course', 'tache'].includes(d.genre) && !estUnMot(d.texte)) {
    const x = petitMot(propre(d.texte), d, ctx) ?? gesteDit(propre(d.texte), d, ctx) ?? autrePage(propre(d.texte), d, ctx, now) ?? (d.genre === 'tache' ? null : ingredients(propre(d.texte), d, ctx, now))
    if (x) return x
  }
  const i = ['auto', 'course', 'tache', 'evenement', 'repas'].includes(d.genre) && !estUnMot(d.texte) ? intentionDe(propre(d.texte)) : null
  return (i && parler(i, d, ctx)) ?? (d.genre === 'auto' || d.genre === 'course' ? deuxChoses(d, ctx) : null) ?? noter(d, ctx)
}
const estUnMot = (t: string) => { const p = sansPolitesse(propre(t)); return MOT.test(p) || AU_FIL.test(p) }

/** Une question, une correction. null : tout compte fait, une chose à noter (« j'ai pris rendez-vous mardi »). */
function parler(i: Intention, d: DemandeSiri, ctx: ContexteSiri): ComprisSiri | null {
  const now = d.le ? new Date(d.le) : new Date(), t = propre(d.texte)
  const p = phraseDe(t, ctx, now)
  const peutEtre = i.sorte === 'plutot' || ('siTrouve' in i && !!i.siTrouve && !!(p.jour || p.heure))
  if (peutEtre && /(?:^|\s)(?:rendez-vous|rdv)(?=\s|$)/i.test(t)) return null
  // une appli d'avant ne sait qu'ajouter : elle le dit, et ne note plus la question dans les courses
  if (!d.peut) return peutEtre ? null : vide('quoi', 'Pour ça, il me faut la dernière version de Nidoo. Qu’est-ce que je note ?')
  if (i.sorte === 'question' && horsFrance(d) && sourcePour(t, ctx)) return JE_NE_SAIS_PAS
  if (!d.frais) {
    const source = i.sorte === 'question' ? sourcePour(t, ctx) : null
    if (source && !d.sait?.includes(source)) return dire(VERSION)
    return { ...vide(null, ''), besoin: true, prive: secret(i, t), ...(source ? { plus: [source] } : {}) }
  }
  const o = { ctx, now, lire: (x: string) => phraseDe(x, ctx, now), quand: d.quand ?? null, dite: t }
  if (i.sorte === 'question') {
    // la garde, les nuits, le budget : l'iPhone les relit aussi (sans réseau, il ne les a pas)
    const source = sourcePour(t, ctx)
    if (source && d.frais === 'non') return dire('Je n’ai pas de réseau : je ne peux pas te le dire maintenant.', 'Pas de réseau')
    const r = repondre(t, o)
    return d.frais === 'non' && !/sans réseau/.test(r.dit) ? { ...r, dit: `${r.dit} Je n’ai pas de réseau : c’est ce que je savais à ta dernière visite.` } : r
  }
  if (d.frais === 'non') return peutEtre ? null : { ...vide(null, ''), reponse: true, titre: 'Pas de réseau', dit: 'Je n’ai pas de réseau, rien n’a changé. Réessaie dans un instant.' }
  return changerCe(i, o)
}

/** Ce qui ne peut pas être un article : un rappel, un verbe, un métier, une activité. */
const autreChose = (t: string) => RAPPEL.test(t) || TACHE.test(t) || METIER.test(plat(t.split(' ')[0])) || /^(?:un |le |mon )?(?:rendez-vous|rdv|r[ée]union)(?=\s|$)/i.test(t)
  || (INFINITIF.test(plat(t.split(' ')[0])) && !PAS_VERBES.has(plat(t.split(' ')[0])) && !ACHETER.test(t)) || suggererCategorie(enleve(t, ARTICLE).split(' ')[0]) === 'activite'
/** « Du lait et dentiste mardi à 15 h » (Elisa, 26 déc.) : deux choses qui vont à deux endroits. null : une seule. */
function deuxChoses(d: DemandeSiri, ctx: ContexteSiri): ComprisSiri | null {
  if (d.quand || d.heure) return null
  const t = propre(d.texte)
  for (const m of t.matchAll(/\s*(?:,\s*(?:et\s+|puis\s+)?|\s(?:et|puis)(?:\s(?:aussi|puis))?\s)\s*/gi)) {
    const a = t.slice(0, m.index), b = t.slice(m.index! + m[0].length), A = sansDemande(a).texte, B = sansDemande(b).texte
    // « dentiste mardi à 15 h et coiffeur jeudi à 10 h » (28 déc.) : deux rendez-vous, chacun son jour
    const now = d.le ? new Date(d.le) : new Date(), deuxJours = !!A && !!B && !!phraseDe(A, ctx, now).jour && !!phraseDe(B, ctx, now).jour
    if (!A || !B || (autreChose(A) === autreChose(B) && !deuxJours)) continue
    const [x, y] = [a, b].map((z) => noter({ ...d, genre: 'auto', texte: z }, ctx))
    // (déjà dans l'agenda : rien à écrire, Siri le dit)
    if (x.manque || y.manque || x.reponse || y.reponse || !(x.lignes.length || y.lignes.length)) continue
    const genres = [x, y].map((z) => z.lignes[0]?.genre ?? 'evenement')
    if (!(deuxJours && genres.every((g) => g === 'evenement' || g === 'tache')) && (genres.filter((g) => g === 'course').length !== 1 || !genres.some((g) => g === 'tache' || g === 'evenement'))) continue
    return { ...rendre([...x.lignes, ...y.lignes], '✨', liste([x.titre, minuscule(y.titre)]), liste([x.detail, y.detail].filter(Boolean)), `${x.dit} ${y.dit.replace(/^C’est noté : /, 'Et aussi : ')}`, 'Les deux sont notés.'),
      ...(y.rappels || x.rappels ? { rappels: [...(x.rappels ?? []), ...(y.rappels ?? []).map((r) => ({ ...r, ligne: r.ligne + x.lignes.length }))] } : {}) }
  }
  return null
}

function noter(d: DemandeSiri, ctx: ContexteSiri): ComprisSiri {
  const lieux = { ici: fuseauDici(), maison: ctx.maison, prenoms: ctx.membres.map((m) => m.nom) }
  const [texte, quand, heure] = [d.texte, d.quand, d.heure].map((t) => (t ? fuseauDit(t, lieux) : null))
  const dit = heure ?? texte ?? quand
  if (!dit) return lire(d, ctx, null)
  // (« Etc/GMT-1 », venu de l'iPhone : c'est l'heure de la maison)
  const la = (zone: string) => lire({ ...d, texte: texte?.texte ?? d.texte, quand: quand?.texte ?? d.quand, heure: heure?.texte ?? d.heure }, ctx, zone)
  let r = la(dit.zone)
  if (ctx.maison && dit.zone.startsWith('Etc/')) {
    // le décalage du jour du rendez-vous, pas celui d'aujourd'hui : en mars, « GMT+1 » pour le 5 janvier est bien l'heure de Paris
    const l0 = r.lignes[0], jour = l0?.genre === 'evenement' ? new Date(l0.starts_at) : new Date()
    if (decalage(dit.zone, jour) === decalage(ctx.maison, jour)) r = la(ctx.maison)
  }
  const l = r.lignes[0]
  return l && l.genre !== 'evenement' && !(l.genre === 'tache' && l.heure) ? lire(d, ctx, null) : r
}

function lire(d: DemandeSiri, ctx: ContexteSiri, zone: string | null): ComprisSiri {
  const now = d.le ? new Date(d.le) : new Date()
  const entendu = verbeRendu(propre(d.texte))
  if (!entendu) return vide('quoi', 'Je t’écoute.')
  const seul = sansDemande(entendu).texte
  const range = pourQui(remettre(seul || entendu, ctx, now), ctx)
  // (seulement si l'ordre a changé : le reste se lit tel quel)
  const brut = d.genre === 'mot' || range === (seul || entendu) || MOT.test(sansPolitesse(entendu)) || AU_FIL.test(sansPolitesse(entendu)) ? entendu : range + (sansDemande(entendu).ou ? ` ${LIEU_DE[sansDemande(entendu).ou!]}` : '')
  // « pâtes carbonara demain soir » à la question des courses : c'est un repas
  const auMenu = (t: string) => { const x = platDit(t, ctx, now); return !!x.r && !!x.p.jour }
  // ce qu'on dit l'emporte : « … dans l'agenda », ou un rendez-vous dit à la question des courses
  const dite = sansDemande(brut, d.genre !== 'auto' && d.genre !== 'tache')
  // (avec le jour que Siri a déjà compris : « dentiste » demain à 14 h est un rendez-vous, « lasagnes » samedi soir un repas)
  const genre = d.genre === 'auto' ? devinerGenre(d.quand ? `${brut} ${propre(d.quand)}` : brut, ctx, now) : d.genre === 'mot' ? 'mot' : d.genre === 'repas' && dite.ou === 'evenement' && /planning/i.test(brut) ? 'repas' : dite.ou ?? (d.genre === 'course' && auMenu(dite.texte) ? 'repas' : /^(?:une? |mon |le )?(?:rendez-vous|rdv)(?=\s|$)/i.test(dite.texte) ? 'evenement' : d.genre)
  if (!genre && !dite.texte) return vide('quoi', 'Je t’écoute.')
  if (!genre) return { ...vide('genre', 'C’est pour les courses, l’agenda, les tâches ou la wishlist ?'), titre: majuscule(brut) }
  // un mot à la famille garde ses mots ; le reste perd la demande (« est-ce que tu peux m'ajouter… »)
  const poli = sansPolitesse(brut)
  const t = genre === 'mot' ? (MOT.test(poli) || AU_FIL.test(poli) ? poli : brut) : d.genre === 'auto' && genre !== 'tache' ? sansDemande(brut, true).texte : dite.texte
  if (!t) return genre === 'evenement' ? vide('quoi', 'Quel rendez-vous ?', '🗓️') : genre === 'mot' ? mot('') : vide('quoi', { course: 'Qu’est-ce qu’il faut acheter ?', tache: 'Qu’est-ce qu’il y a à faire ?', envie: 'Qu’est-ce qui te ferait plaisir ?', lieu: 'Quel resto, ou quelle sortie ?', repas: 'Quel plat ?' }[genre], EMOJI_GENRE[genre])
  switch (genre) {
    case 'course': return courses((MANQUE.test(t) ? enleve(t, MANQUE).replace(/\s+ni\s+(?:de?\s+|d’)?/gi, ' et ') : enleve(t, TACHE, FAUT, ACHETER)) || t, d, ctx, now)
    case 'tache': return tache(t, d, ctx, now, /rappel/i.test(d.texte), zone)
    case 'evenement': return evenement(t, d, ctx, now, zone)
    case 'envie': return envie(t, ctx, now)
    case 'lieu': return lieu(t)
    case 'repas': return repas(t, d, ctx, now)
    case 'mot': return mot(t)
  }
}
