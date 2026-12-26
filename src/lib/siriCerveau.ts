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
import { comprendre, decouperListe, ecrireArticle, emojiDe, lireArticle, rayonDe } from './courses'
import { sansDemande, sansPolitesse } from './demande'
import { elideDe } from './elision'
import { formaterPrixEnvie, occasionDuMoment } from './envies'
import { plat } from './orthographe'
import { dernierPareil, lirePhrase, memeEvenement, type Phrase } from './phrase'
import { recetteDe } from './recettes'
import type { CategoriePerso } from './categoriesTaches'
import type { Endroit, EventKind, FamEvent, Repete } from './types'

export type Genre = 'course' | 'tache' | 'evenement' | 'envie' | 'lieu' | 'repas' | 'mot'
export type DemandeSiri = {
  /** « auto » : « note dans Nidoo », la phrase dit elle-même où elle va */ genre: Genre | 'auto'
  texte: string
  /** les réponses aux questions déjà posées */ quand?: string | null; heure?: string | null
  /** le moment où c'est dit (« demain » se compte de là) */ le?: string
}
export type ContexteSiri = {
  moi: string
  membres: readonly { id: string; nom: string; /** a son téléphone, donc sa propre wishlist */ compte?: boolean }[]
  endroits?: readonly Endroit[]
  evenements?: readonly Pick<FamEvent, 'id' | 'title' | 'kind' | 'starts_at' | 'all_day' | 'lieu' | 'members' | 'repete'>[]
  perso?: readonly CategoriePerso[]
  enfants?: readonly string[]
}
/** Une ligne à écrire, telle que la base la garde (public.widget_noter, et lib/siri.ts à l'ouverture de l'appli). */
export type LigneSiri =
  | { genre: 'course'; titre: string }
  | { genre: 'tache'; titre: string; echeance: string | null; repete: Repete | null; categorie: string | null; qui: string[] }
  | { genre: 'evenement'; titre: string; kind: EventKind; starts_at: string; all_day: boolean; ends_on: string | null; repete: Repete | null; lieu: string | null; description: string | null; members: string[] }
  | { genre: 'envie'; titre: string; occasion: string; prix: string; pour: string }
  | { genre: 'lieu'; titre: string; sorte: 'resto' | 'lieu'; adresse: string }
  | { genre: 'repas'; titre: string; jour: string; repas: 'midi' | 'soir'; recette: string | null }
  | { genre: 'mot'; titre: string }
  /** un petit mot à une seule personne (« Dis à Papa que… dans Nidoo ») : l'appli l'envoie en s'ouvrant, jamais dans le fil */
  | { genre: 'petitmot'; titre: string; pour: string }
export type ComprisSiri = {
  lignes: LigneSiri[]
  manque: 'quoi' | 'genre' | 'quand' | 'heure' | null
  question: string
  emoji: string
  /** « Dentiste de Léa » */ titre: string
  /** « Mardi 29 décembre à 15 h » */ detail: string
  /** ce que Siri dit une fois que c'est fait */ dit: string
  /** la même chose sous la carte, qui montre déjà quoi et quand : « C'est noté dans l'agenda. » */ court: string
}

const NB = '\u00a0'
const majuscule = (t: string) => (t ? t[0].toLocaleUpperCase('fr-FR') + t.slice(1) : t)
const minuscule = (t: string) => (/^[A-ZÀ-Ý][a-zà-ÿ'’]/.test(t) || /^[ÀÂÉÈÊÎÔŒ][a-zà-ÿ]/.test(t) ? t[0].toLocaleLowerCase('fr-FR') + t.slice(1) : t)
const propre = (t: string) => t.replace(/[ʼ']/g, '’').replace(/\s+/g, ' ').trim().replace(/[\s.,;:!]+$/, '')
const couper = (t: string, n: number) => (t.length <= n ? t : t.slice(0, n + 1).replace(/\s+\S*$/, '').slice(0, n))
const enleve = (t: string, ...motifs: RegExp[]) => motifs.reduce((x, m) => x.replace(m, ''), t).trim()
const liste = (l: string[]) => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`)

const ARTICLE = /^(?:(?:une?|le|la|les|des|du|de la|mon|ma|mes|notre|nos)\s+|l’|de l’)/i

const jourISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const deISO = (v: string) => { const [a, m, j] = v.split('-').map(Number); return new Date(a, m - 1, j) }
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
/** « demain », « samedi », « mardi 12 janvier », « le 3 mars 2028 » : comme on le dit. (Écrit à la main : l'iPhone lit ceci
 *  sans page, on ne compte pas sur ses réglages de langue.) */
export function jourDit(v: string, now: Date): string {
  const d = deISO(v)
  const ecart = Math.round((d.getTime() - deISO(jourISO(now)).getTime()) / 864e5)
  if (ecart === 0) return 'aujourd’hui'
  if (ecart === 1) return 'demain'
  if (ecart === 2) return 'après-demain'
  const date = `${JOURS[d.getDay()]} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}`
  return ecart > 330 || ecart < 0 ? `${date} ${d.getFullYear()}` : date
}
/** « du 12 au 19 juillet », « du 28 décembre au 3 janvier » */
const periode = (a: string, b: string) => {
  const x = deISO(a), y = deISO(b), n = (d: Date) => (d.getDate() === 1 ? '1er' : String(d.getDate()))
  return `du ${n(x)}${x.getMonth() === y.getMonth() ? '' : ` ${MOIS[x.getMonth()]}`} au ${n(y)} ${MOIS[y.getMonth()]}`
}
const heureDite = (h: string) => `${Number(h.slice(0, 2))}${NB}h${h.slice(3) === '00' ? '' : `${NB}${h.slice(3)}`}`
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
  const l = decouperListe(t)
  // « un cadeau pour Mamie » n'est pas du papier cadeau
  return l.length > 0 && !/^(?:une? |des |les? )?cadeaux?(?: |$)/i.test(t) && l.every((x) => { const n = comprendre(enleve(x, ARTICLE)).nom; return n.split(' ').length <= 5 && rayonDe(n).key !== 'autres' })
}
const TACHE = /^(?:il (?:faut|faudra(?:it)?)(?: qu[e’]\s?(?:je\s|on\s)?)?|(?:n’)?oublie pas d[e’]|(?:pense[rz]?|penser) [àa]|(?:me |m’)?rappell?e[rsz]?(?:[- ]moi)? (?:d[e’]|qu[e’])(?:\s?(?:je|on) (?:dois|doit))?|(?:un |le )?rappel(?: ?:| pour| d[e’])|je dois|on doit|faut|une? (?:nouvelle )?t[âa]che(?: ?:| pour| d[e’])?)\s*/i
/** « On n'a plus de lait », « il manque du pain » : à racheter. */
const MANQUE = /^(?:(?:on |j’|je |nous )?(?:n’|ne )?(?:ai|a|avons) (?:presque )?plus d[e’u]|il (?:n’)?y a (?:presque )?plus d[e’u]|y a (?:presque )?plus d[e’u]|il (?:ne )?reste (?:presque )?plus d[e’u]|il (?:nous |me )?manque(?:rait)?|manque|(?:j’ai|on a|nous avons) besoin d[e’u]|il (?:nous |me )faut)\s*/i
/** « J'ai dentiste demain », « on a une réunion jeudi » : le nom suffit. */
const AVOIR = /^(?:j’ai|on a|nous avons|j’aurai|on aura|nous aurons|il y a|il y aura|y a|je vais avoir|on va avoir)\s+/i
const ENVIE = /^(?:j’ai (?:tr[èe]s )?envie d[e’]|je (?:voudrais|veux|r[êe]ve d[e’])(?: bien)?|j’aimerais(?: bien)?(?: avoir)?|j’adorerais(?: avoir)?|(?:une )?id[ée]e (?:de )?cadeau(?: ?:)?|un cadeau(?: ?:)?|avoir(?= une? | des )|une envie(?: ?:| d[e’])?)\s*/i
const RESTO = /(?:^|\s)(?:resto|restau|restaurant|pizz[ée]ria|brasserie|bistrot?|cr[êe]perie|trattoria|bar [àa] |salon de th[ée]|coffee shop)(?=\s|$)/i
/** « Prendre rendez-vous chez le dentiste » : à faire ; avec une heure, c'est qu'on l'a. */
const PRENDRE = /^(?:prendre|prends|fixer|fixe)(?:[- ]moi)?\s+(?=(?:un |le |mon )?(?:rendez-vous|rdv)(?:\s|$))/i
const MOT = /^(?:dis|dire|[ée]cri(?:s|re)|annonce[rz]?|pr[ée]ven(?:ir|ez)|pr[ée]viens|envoie|envoyer|publie[rz]?)\s+(?:(?:[àa] |un (?:mot|message) [àa] )?(?:la |ma |toute la |toute ma )?(?:famille|maison)|[àa] tout le monde|[àa] tous|aux autres)\s*(?:qu[e’]\s?|:\s*)?|^(?:(?:leur|nous) (?:dire|[ée]crire|annoncer)|(?:dis|[ée]cris|annonce)[- ]leur)\s+(?:qu[e’]\s?|:\s*)?|^(?:pour )?(?:toute )?(?:la |ma |notre )?famille\s*(?:[:,]\s*|que\s+|qu’)?(?=(?:je|j’|on|nous|il|elle|ils|elles|c’est|ce|ça|n’oubliez|n’oublie|pensez|bon|bonne|bonjour|bonsoir|merci|qui|est-ce|venez|à table|joyeux|joyeuse)(?![a-zà-ÿ]))/i
const REPAS = /(?:^|\s)(?:on mange|on d[îi]ne|manger|au menu|un (?:repas|plat)|pour (?:le |ce |demain )?(?:d[îi]ner|d[ée]jeuner|soir|midi)|[àa] manger)(?=\s|$)/i
/** « Un plat de pâtes » : des pâtes. (« Plat de résistance » garde son nom.) */
const PLAT_DE = /^(?:une? |le |la |mon |notre )?(?:bon(?:ne)? |petite? |grande? |gros(?:se)? )?(?:plat|assiette) d(?:e (?:la |l’)?|’)(?!r[ée]sistance)/i
/** Un moment dit sans le jour : c'est aujourd'hui (« au dîner », « ce soir »). */
const MOMENT = /\b(?:soir|soiree|midi|diner|dejeuner|aujourd hui|tout a l heure|maintenant)\b/
/** Un verbe d'abord (« appeler le plombier ») : c'est à faire. */
const INFINITIF = /^(?:se |s’|re)?[a-zà-ÿœ-]{2,}(?:er|ir|dre|tre|oir|ire|cre|vre|ure)$/i
const PAS_VERBES = new Set(['beurre', 'sucre', 'poivre', 'concombre', 'gingembre', 'confiture', 'diner', 'gouter', 'dejeuner', 'petit-dejeuner', 'poire', 'livre', 'theatre', 'soir', 'miroir', 'couverture', 'lettre', 'biere', 'yaourtiere', 'hiver', 'cuir', 'plaisir', 'voiture', 'chaussure', 'peinture', 'cancer', 'laser', 'poker', 'papier', 'panier', 'cahier', 'collier', 'premier', 'atelier', 'quartier', 'hier', 'fer', 'mer', 'ver', 'levure', 'friture', 'epicer', 'elixir', 'cidre', 'coudre', 'octobre', 'novembre', 'decembre', 'septembre', 'chambre', 'montre', 'ventre', 'centre', 'bain', 'dessert', 'histoire', 'memoire', 'baignoire', 'rasoir', 'arrosoir', 'mouchoir', 'tiroir', 'bouilloire'])

/** « Note dans Nidoo : … » : où va cette phrase ? null : on demande. */
export function devinerGenre(texte: string, ctx: ContexteSiri, now = new Date()): Genre | null {
  if (MOT.test(sansPolitesse(propre(texte)))) return 'mot'
  const d = sansDemande(propre(texte))
  if (d.ou) return d.ou
  const t = d.texte
  if (!t) return null
  if (PRENDRE.test(t)) return phraseDe(t, ctx, now).heure ? 'evenement' : 'tache'
  if (MANQUE.test(t) && estCourse(enleve(t, MANQUE))) return 'course'
  if (ENVIE.test(t)) return RESTO.test(t) ? 'lieu' : 'envie'
  if (ACHETER.test(enleve(t, TACHE)) && estCourse(enleve(t, TACHE, ACHETER))) return 'course'
  if (TACHE.test(t)) return 'tache'
  if (/(?:^|\s)(?:rendez-vous|rdv|anniversaire|r[ée]union|[ée]v[ée]nement)(?=\s|$)/i.test(t)) return 'evenement'
  const p = phraseDe(enleve(t, AVOIR), ctx, now)
  if (REPAS.test(t) || PLAT_DE.test(t) || (p.jour && recetteDe(enleve(p.titre, ARTICLE)))) return 'repas'
  if (RESTO.test(t) && !p.jour && !p.heure) return 'lieu'
  const premier = plat(t.split(' ')[0])
  if (INFINITIF.test(premier) && !PAS_VERBES.has(premier)) return 'tache'
  if (/\s(?:doit|doivent|devra)\s/i.test(t)) return 'tache'
  if (p.heure || p.fin || (p.jour && (suggererCategorie(p.titre) || p.titre))) return 'evenement'
  // (« dentiste » ressemble à du dentifrice : un métier, un soin, c'est un rendez-vous)
  if (METIER.test(plat(t))) return 'evenement'
  if (estCourse(t)) return 'course'
  if (suggererCategorie(t)) return 'evenement'
  return null
}

const phraseDe = (t: string, ctx: ContexteSiri, now: Date, genre: 'evenement' | 'tache' = 'evenement'): Phrase =>
  lirePhrase(t, { maintenant: now, membres: ctx.membres.map((m) => ({ id: m.id, display_name: m.nom })), moi: ctx.moi, endroits: ctx.endroits, repete: true }, genre)

/** « midi », « 15 h », « à trois heures et demie » → HH:MM ; « je ne sais pas », « toute la journée » → pas d'heure. */
function lireHeure(t: string, ctx: ContexteSiri, now: Date): string | 'journee' | null {
  const p = plat(t)
  if (/\bjournee\b|\bsais pas\b|\baucune\b|^non\b|pas d heure|peu importe|n importe/.test(p)) return 'journee'
  const h = phraseDe(t, ctx, now).heure ?? phraseDe(`à ${t}`, ctx, now).heure
  if (h) return h
  if (/\bmidi\b/.test(p)) return '12:00'
  if (/\bminuit\b/.test(p)) return '00:00'
  const n = /^(?:a |vers )?(\d{1,2})(?: (\d{2}))?$/.exec(p)
  return n && Number(n[1]) < 24 ? `${n[1].padStart(2, '0')}:${n[2] ?? '00'}` : null
}

function evenement(texte: string, d: DemandeSiri, ctx: ContexteSiri, now: Date): ComprisSiri {
  // « Léa a dentiste mardi » : Dentiste de Léa
  const elle = ctx.membres.find((m) => plat(texte).startsWith(`${plat(m.nom)} a `) || plat(texte).startsWith(`${plat(m.nom)} aura `))
  const dite = elle ? texte.replace(/^.*?\s(?:a|aura)\s+/i, '') : enleve(texte, PRENDRE, AVOIR)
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
  } else titre = enleve(titre, /^(?:rendez-vous|rdv)\s+(?!(?:chez|avec|au|aux|[àa]|pour|de|du|d’)(?:\s|$))/i, /^(?:[ée]v[ée]nement|rendez-vous|rdv)\s*:?\s*$/i, /^[ée]v[ée]nement\s*(?::|pour\s|appel[ée]\s|nomm[ée]\s|intitul[ée]\s|qui s’appelle\s)?\s*(?!d[eu]\s|d’)(?=\S)/i)
  titre = couper(majuscule(titre), 60)
  if (!titre) return vide('quoi', 'Quel rendez-vous ?', '🗓️')
  const kind: EventKind = fete ? 'anniversaire' : suggererCategorie(texte) ?? (p.heure || q?.heure || /rendez-vous|rdv/i.test(texte) ? 'rdv' : 'autre')
  const emoji = (kind === 'rdv' || kind === 'autre' ? emojiRdv(titre) : null) ?? EMOJIS[kind] ?? '🗓️'
  if (!jour) return { ...vide('quand', d.quand ? 'Je n’ai pas compris le jour. C’est quand ?' : fete ? 'C’est quel jour ?' : 'C’est quand ?', emoji), titre }

  const cat = categorieDe(kind)
  // comme la dernière fois : le lieu, les participants, et l'heure de ce qui revient (le judo, pas le dentiste)
  const pareil = fete ? null : dernierPareil(titre, (ctx.evenements ?? []) as FamEvent[])
  const connus = new Set(ctx.membres.map((m) => m.id))
  if (!membres.length && pareil?.members?.length) membres.push(...pareil.members.filter((id) => connus.has(id)))
  let heure: string | null = p.heure ?? q?.heure ?? null
  if (!heure && pareil && !pareil.all_day && ['activite', 'repas', 'ecole'].includes(kind)) {
    const x = new Date(pareil.starts_at)
    heure = `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`
  }
  if (!heure && !fin && !annuel && !cat.journee) {
    const dite = d.heure ? lireHeure(d.heure, ctx, now) : null
    if (!dite) return { ...vide('heure', d.heure ? 'Je n’ai pas compris l’heure. À quelle heure ?' : 'À quelle heure ?', emoji), titre }
    if (dite !== 'journee') heure = dite
  }
  const journee = fete || !heure
  const debut = deISO(jour)
  if (heure) debut.setHours(Number(heure.slice(0, 2)), Number(heure.slice(3)))
  else debut.setHours(9)
  const repete: Repete | null = annuel ? 'annee' : p.repete ?? q?.repete ?? ((p.habituel || q?.habituel) && cat.repete ? cat.repete : null)
  const jusqua = p.jusqua ?? q?.jusqua ?? null
  const lieu = p.lieu?.nom ?? pareil?.lieu ?? null
  const ligne: LigneSiri = { genre: 'evenement', titre, kind, starts_at: debut.toISOString(), all_day: journee, ends_on: fin && fin > jour ? fin : null, repete, lieu, description: jusqua ? `Jusqu’à ${heureDite(jusqua)}` : null, members: [...new Set(membres)] }

  const quand = fin && fin > jour ? periode(jour, fin) : `${jourDit(jour, now)}${heure ? ` à ${heureDite(heure)}` : ''}`
  const detail = majuscule([quand, repete && !annuel ? RYTHMES[repete] : '', lieu ?? ''].filter(Boolean).join(' · '))
  const nom = fete ? `l’anniversaire de ${titre}` : minuscule(titre)
  // déjà noté ce jour-là, ou quelque chose au même moment : Siri le dit
  const leJour = (ctx.evenements ?? []).filter((e) => jourISO(new Date(e.starts_at)) === jour)
  if (leJour.some((e) => (e.kind === 'anniversaire') === fete && memeEvenement(e.title, titre)))
    return rendre([], emoji, fete ? `Anniversaire de ${titre}` : titre, detail, `${majuscule(nom)}, ${quand} : c’est déjà dans l’agenda.`, 'C’est déjà dans l’agenda.')
  const enMemeTemps = heure ? leJour.find((e) => !e.all_day && Math.abs(new Date(e.starts_at).getTime() - debut.getTime()) < 45 * 6e4) : null
  const attention = enMemeTemps ? ` Attention, il y a aussi « ${enMemeTemps.title} » à ce moment-là.` : ''
  return rendre([ligne], emoji, fete ? `Anniversaire de ${titre}` : titre, detail, `C’est noté : ${nom}, ${quand}${repete && !annuel ? `, ${RYTHMES[repete]}` : ''}.${attention}`, `C’est noté dans l’agenda.${attention}`)
}

function tache(texte: string, d: DemandeSiri, ctx: ContexteSiri, now: Date): ComprisSiri {
  const t = majuscule(enleve(texte, TACHE))
  if (!t) return vide('quoi', 'Qu’est-ce qu’il y a à faire ?', '✅')
  const p = phraseDe(d.quand ? `${t} ${propre(d.quand)}` : t, ctx, now, 'tache')
  const titre = couper(majuscule(p.titre), 80)
  if (!titre) return vide('quoi', 'Qu’est-ce qu’il y a à faire ?', '✅')
  const noms = p.qui.filter((id) => id !== ctx.moi).map((id) => ctx.membres.find((m) => m.id === id)?.nom ?? '').filter(Boolean)
  const suite = [p.jour ? jourDit(p.jour, now) : '', p.repete ? RYTHMES[p.repete] : '', noms.length ? `pour ${liste(noms)}` : ''].filter(Boolean)
  return rendre([{ genre: 'tache', titre, echeance: p.jour, repete: p.repete, categorie: devinerCategorie(titre, ctx.perso ?? [], ctx.enfants ?? []), qui: p.qui }], '✅', titre, majuscule(suite.join(' · ')) || 'Dans les tâches de la maison',
    `C’est noté : ${[minuscule(titre), ...suite].join(', ')}.`, 'C’est noté dans les tâches.')
}

function courses(texte: string): ComprisSiri {
  const l = [...new Set(decouperListe(texte).map((x) => ecrireArticle(comprendre(x))).filter(Boolean))].slice(0, 20)
  if (!l.length) return vide('quoi', 'Qu’est-ce qu’il faut acheter ?', '🛒')
  // « 6 œufs », « 2 kg de pommes » : comme on le dit
  const noms = l.map((x) => { const a = lireArticle(x), n = minuscule(a.nom); return !a.qte ? n : /^\d+$/.test(a.qte) ? `${a.qte} ${n}` : `${a.qte} ${elideDe(n)}` })
  return rendre(l.map((titre) => ({ genre: 'course', titre })), l.length > 1 ? '🛒' : emojiDe(lireArticle(l[0]).nom), l.length > 3 ? `${l.length} articles` : l.length > 1 ? majuscule(liste(noms)) : lireArticle(l[0]).nom,
    l.length > 3 ? majuscule(liste(noms)) : (l.length === 1 && lireArticle(l[0]).qte) || 'Dans les courses', `C’est noté : ${liste(noms)}.`, 'C’est noté dans les courses.')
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
  if (!titre) return vide('quoi', 'Qu’est-ce qui te ferait plaisir ?', '🎁')
  const p = prix ? formaterPrixEnvie(prix[1]) ?? '' : ''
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
  if (!titre) return vide('quoi', 'Quel resto, ou quelle sortie ?', '🍕')
  return rendre([{ genre: 'lieu', titre, sorte: resto ? 'resto' : 'lieu', adresse: ville?.[1] ?? '' }], resto ? '🍕' : '🎡', titre, [resto ? 'Resto à tester' : 'Sortie à faire', ville?.[1] ?? ''].filter(Boolean).join(' · '),
    `C’est noté dans vos envies : ${titre}${ville ? `, à ${ville[1]}` : ''}.`, 'C’est noté dans vos envies.')
}

function repas(texte: string, d: DemandeSiri, ctx: ContexteSiri, now: Date): ComprisSiri {
  const tout = [texte, propre(d.quand ?? '')].filter(Boolean).join(' ')
  const p = phraseDe(tout, ctx, now)
  const midi = /\bmidi\b|\bdejeuner\b/.test(plat(tout)) || (!!p.heure && p.heure >= '10:00' && p.heure < '16:00')
  const nom = enleve(p.titre, /^(?:on mange|on d[îi]ne|manger|au menu|[àa] manger|un (?:repas|plat)(?! d[e’]))\s*:?\s*/i, PLAT_DE, /\s*(?:pour (?:le |ce |demain )?|au |ce )?(?:d[îi]ner|d[ée]jeuner|soir|midi)(?: de (?:demain|ce soir|ce midi|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche))?$/i, /\s+(?:au menu|[àa] manger)$/i, /^(?:pour (?:le |ce |demain )?|au |ce )?(?:d[îi]ner|d[ée]jeuner|soir|midi)\s*:?\s*/i, ARTICLE)
  if (!nom) return vide('quoi', 'Quel plat ?', '🍲')
  const r = recetteDe(nom)
  const titre = couper(r?.nom ?? majuscule(nom), 80)
  // ni jour ni moment : on demande (Elisa, 26 déc. : « demain soir » s'était perdu en route, et le plat était allé à ce soir)
  if (!p.jour && !MOMENT.test(plat(tout))) return { ...vide('quand', d.quand ? 'Je n’ai pas compris le jour. C’est pour quand ?' : 'C’est pour quand ?', r?.emoji ?? '🍲'), titre }
  // un moment sans jour : aujourd'hui, ou demain midi si le midi est passé
  const jour = p.jour ?? jourISO(midi && now.getHours() >= 15 ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) : now)
  const j = jourDit(jour, now)
  const quand = j === 'aujourd’hui' ? (midi ? 'ce midi' : 'ce soir') : j === 'demain' ? `demain ${midi ? 'midi' : 'soir'}` : `${j}${midi ? ' à midi' : ' au soir'}`
  return rendre([{ genre: 'repas', titre, jour, repas: midi ? 'midi' : 'soir', recette: r?.id ?? null }], r?.emoji ?? '🍲', titre, majuscule(quand), `C’est au menu : ${minuscule(titre)}, ${quand}.`, 'C’est au menu.')
}

function mot(texte: string): ComprisSiri {
  const t = majuscule(enleve(texte, MOT))
  return t ? rendre([{ genre: 'mot', titre: couper(t, 1000) }], '💬', 'Dans le fil de la famille', t, `C’est envoyé à la famille : « ${t} »`, 'C’est envoyé à la famille.') : vide('quoi', 'Qu’est-ce que tu veux leur dire ?', '💬')
}

/** Lire ce qui a été dit. Ce qui manque se demande : Siri pose `question`, et on relit avec la réponse. */
export function lireSiri(d: DemandeSiri, ctx: ContexteSiri): ComprisSiri {
  const now = d.le ? new Date(d.le) : new Date()
  const brut = propre(d.texte)
  if (!brut) return vide('quoi', 'Je t’écoute.')
  // ce qu'on dit l'emporte : « … dans l'agenda », ou un rendez-vous dit à la question des courses
  const dite = sansDemande(brut, d.genre !== 'auto' && d.genre !== 'tache')
  // (avec le jour que Siri a déjà compris : « dentiste » demain à 14 h est un rendez-vous, « lasagnes » samedi soir un repas)
  const genre = d.genre === 'auto' ? devinerGenre(d.quand ? `${brut} ${propre(d.quand)}` : brut, ctx, now) : d.genre === 'mot' ? 'mot' : dite.ou ?? (/^(?:une? |mon |le )?(?:rendez-vous|rdv)(?=\s|$)/i.test(dite.texte) ? 'evenement' : d.genre)
  if (!genre && !dite.texte) return vide('quoi', 'Je t’écoute.')
  if (!genre) return { ...vide('genre', 'C’est pour les courses, l’agenda, les tâches ou la wishlist ?'), titre: majuscule(brut) }
  // un mot à la famille garde ses mots ; le reste perd la demande (« est-ce que tu peux m'ajouter… »)
  const poli = sansPolitesse(brut)
  const t = genre === 'mot' ? (MOT.test(poli) ? poli : brut) : d.genre === 'auto' && genre !== 'tache' ? sansDemande(brut, true).texte : dite.texte
  if (!t) return genre === 'evenement' ? vide('quoi', 'Quel rendez-vous ?', '🗓️') : genre === 'mot' ? mot('') : vide('quoi', { course: 'Qu’est-ce qu’il faut acheter ?', tache: 'Qu’est-ce qu’il y a à faire ?', envie: 'Qu’est-ce qui te ferait plaisir ?', lieu: 'Quel resto, ou quelle sortie ?', repas: 'Quel plat ?' }[genre], EMOJI_GENRE[genre])
  switch (genre) {
    case 'course': return courses((MANQUE.test(t) ? enleve(t, MANQUE).replace(/\s+ni\s+(?:de?\s+|d’)?/gi, ' et ') : enleve(t, TACHE, ACHETER)) || t)
    case 'tache': return tache(t, d, ctx, now)
    case 'evenement': return evenement(t, d, ctx, now)
    case 'envie': return envie(t, ctx, now)
    case 'lieu': return lieu(t)
    case 'repas': return repas(t, d, ctx, now)
    case 'mot': return mot(t)
  }
}
