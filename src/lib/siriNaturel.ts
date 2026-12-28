// Comme on parle (Elisa, 28 déc. : l'audit de Siri) : on se reprend (« à 14 h, non, à 16 h »), on refuse (« du lait, mais pas de
// beurre »), on hésite (« euh, attends »), et on demande deux choses d'un coup (« ajoute du pain et supprime le lait »). Avant, « maïs pas
// de beurre » et « Euh attends » finissaient dans les courses. Ici, seulement les mots : ce qu'ils veulent dire se lit dans
// siriCerveau.ts et siriDemande.ts. Pur, comme eux.
import { plat } from './orthographe'

const JOURS_DITS = 'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche'
const MOIS_DITS = 'janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[ûu]t|septembre|octobre|novembre|d[ée]cembre'
const NB_DITS = 'une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix-sept|dix-huit|dix-neuf|vingt|vingt et une|vingt-deux|vingt-trois'
const HEURE = `(?:(?:[àa]|vers|pour)\\s+)?(?:\\d{1,2}\\s*(?:h(?:eures?)?|:)(?:\\s*\\d{2}(?!\\d))?(?:\\s+(?:et demie?|et quart|moins le quart))?|(?:${NB_DITS})\\s+heures?(?:\\s+(?:et demie?|et quart|moins le quart|trente|quinze))?|midi(?:\\s+et demie?)?|minuit)(?![\\p{L}\\d])`
const JOUR = `(?:(?:le|ce|pour|pour le|[àa])\\s+)?(?:(?:${JOURS_DITS})(?:\\s+prochain|\\s+(?:\\d{1,2}|1er)(?:\\s+(?:${MOIS_DITS}))?)?|(?:\\d{1,2}|1er)\\s+(?:${MOIS_DITS})|apr[èe]s[- ]demain|demain|aujourd’hui)(?:\\s+(?:matin|midi|soir|apr[èe]s-midi))?(?![\\p{L}\\d])`
/** « non », « pardon », « enfin non », « je veux dire », « plutôt » : la suite remplace ce qui vient d'être dit. */
const NON = '\\s*,?\\s+(?:(?:euh+|heu+|ah|oh|mais),?\\s+)*(?:(?:non|nan|pardon|plut[ôo]t|ou plut[ôo]t|enfin|oups|je (?:veux|voulais) dire|en fait),?\\s+)+(?:c’est\\s+)?'
const PART = `(?:du|de la|des|une?|le|la|les|\\d+|${NB_DITS})\\s+|(?:de )?l’`

/** Le dernier morceau de `t` qui suit ce motif, enlevé ; null : il n'y en a pas. */
function oter(t: string, motif: string): string | null {
  const l = [...t.matchAll(new RegExp(motif, 'giu'))].filter((m) => !m.index || /\s/.test(t[m.index - 1]))
  const m = l[l.length - 1]
  return m ? `${t.slice(0, m.index)} ${t.slice(m.index! + m[0].length)}`.replace(/\s+/g, ' ').trim() : null
}

/** « Dentiste demain à 14 h, non, à 16 h » → « Dentiste demain à 16 h » ; « du lait, non, du beurre » → « du beurre ». */
export function reprendre(dit: string): string {
  let t = dit
  for (let i = 0; i < 3; i++) {
    const m = new RegExp(NON, 'iu').exec(t)
    if (!m || !m.index) break
    const avant = t.slice(0, m.index).trim(), apres = t.slice(m.index + m[0].length).trim()
    const x = new RegExp(`^(${JOUR})?\\s*(${HEURE})?\\s*(${JOUR})?`, 'iu').exec(apres), jour = x?.[1] ?? x?.[3], heure = x?.[2]
    let neuf: string | null = null
    if (jour || heure) {
      const sansJour = jour ? oter(avant, JOUR) : null, sansHeure = heure ? oter(sansJour ?? avant, HEURE) : null
      if (sansJour !== null || sansHeure !== null) neuf = `${sansHeure ?? sansJour} ${apres}`
    }
    // « pour Léa, non, pour Tom » ; « du lait, non, du beurre »
    const mot = /^(?:pour|chez|avec)(?=\s)/i.exec(apres)?.[0]
    if (neuf === null && mot) { const a = new RegExp(`^(.+\\s)${mot}\\s+(?:(?:le|la|les|mon|ma|mes)\\s+|l’)?[^\\s,]+(.*)$`, 'i').exec(avant); if (a) neuf = `${a[1]}${apres}${a[2]}` }
    if (neuf === null && new RegExp(`^(?:${PART})`, 'i').test(apres)) {
      const a = new RegExp(`^(.*(?:^|\\s))(?:${PART})[^,]+$`, 'i').exec(avant)
      if (a) neuf = `${a[1]}${apres}`
    }
    if (neuf === null) break
    t = neuf.replace(/\s+/g, ' ').trim()
  }
  // « à 16 h plutôt »
  return t.replace(new RegExp(`(${HEURE}|${JOUR})\\s*,?\\s+plut[ôo]t$`, 'iu'), '$1')
}

const DE = '(?:de la\\s+|de l’|du\\s+|des\\s+|de\\s+|d’|les?\\s+|la\\s+|l’|une?\\s+)'
/** « Du lait, mais pas de beurre », « des fruits sauf des bananes » : seulement ce qu'on veut. (« Un yaourt sans lactose » reste entier.) */
export const sansRefus = (t: string) => t
  .replace(new RegExp(`(?:\\s*,)?\\s+(?:mais|ma[iï]s|et|par contre)\\s+(?:surtout\\s+)?pas\\s+${DE}[^,]+?(?=\\s*,|\\s+(?:et|puis|mais)\\s|\\s+(?:dans|sur)\\s|\\s+(?:[àa] la|aux) (?:liste|courses)|$)`, 'gi'), '')
  .replace(new RegExp(`\\s*,\\s*(?:surtout\\s+)?pas\\s+${DE}[^,]+?(?=\\s*,|\\s+(?:et|puis|mais)\\s|$)`, 'gi'), '')
  .replace(new RegExp(`(?:\\s*,)?\\s+(?:sauf|except[ée]|[àa] part)\\s+${DE}[^,]+$`, 'i'), '').trim()

/** « N'ajoute pas de beurre », « ne mets rien » : rien à noter. */
export const refuse = (t: string) => /^(?:(?:non|surtout|finalement|et|mais|ah)[\s,]+)*(?:n’|ne\s+)?(?:r?ajoute[sz]?|mets?|note[sz]?|ach[èe]te[sz]?)(?:[- ]moi)?\s+(?:surtout\s+)?(?:pas|rien)(?=\s|$)/i.test(t)

const HESITATIONS = 'e+u+h+|h+e+u+|hum+|mm+|ah|oh|ben|bah|bon|alors|attends?|attendez|une (?:petite )?(?:seconde|minute)|deux (?:secondes|minutes)|un instant|quoi|hein|comment|pardon|je (?:ne )?sais (?:pas|plus)(?: trop)?|aucune idee|laisse(?: moi)?(?: (?:reflechir|voir|chercher))?|je (?:reflechis|cherche|regarde)|voyons(?: voir)?|repete[rz]?|redis(?: le)?|tu (?:peux|as) (?:repeter|dit quoi)|qu est ce que tu (?:as )?dis|allo|non mais|en fait|non mais en fait|c est quoi deja'
/** « Euh, attends », « je sais pas », « répète » : on cherche encore ses mots. */
export const hesite = (t: string) => new RegExp(`^(?:(?:${HESITATIONS})(?: |$))+$`).test(net(t)) && !/^(?:non|bon|alors|en fait|ah|oh|ben|bah)$/.test(net(t))
/** « Rien pour l'instant », « ça ira pour aujourd'hui » : c'est fini. */
export const rienDePlus = (t: string) => /^(?:(?:non|ben|bah|euh) )*(?:rien|plus rien|c est (?:tout|bon)|ca (?:ira|va|suffit)|ce sera tout|j ai (?:tout|fini))(?: (?:de plus|d autre|du tout|pour (?:l instant|le moment|aujourd hui|ce soir)|merci|je crois|je pense))*$/.test(net(t))
/** « Merci », « super » : rien à noter non plus. */
export const politesse = (t: string) => /^(?:(?:merci|beaucoup|bien|super|parfait|genial|top|cool|ok|okay|d accord|bravo|c est gentil|bonne nuit|a demain|au revoir)(?: |$))+$/.test(net(t)) && !/^bien$/.test(net(t))
const net = (t: string) => plat(t).replace(/['’-]/g, ' ').replace(/[?!.,;:]+/g, ' ').replace(/\s+/g, ' ').trim()

/** Un verbe qu'on dit à Siri : là commence une autre demande. */
const ORDRE = '(?:r?ajoute[rz]?|mets|note[rz]?|enregistre[rz]?|cr[ée]e[rz]?|programme[rz]?|supprime[rz]?|enl[èe]ve[rz]?|retire[rz]?|efface[rz]?|annule[rz]?|d[ée]cale[rz]?|d[ée]place[rz]?|reporte[rz]?|coche[rz]?|rappelle[- ]moi|envoie[rz]?|dis(?:[- ]moi)?|pr[ée]viens)(?:[- ]moi)?\\s'
/** « Ajoute du pain et supprime le lait » → les deux demandes. Une seule : elle-même. */
export function demandes(t: string): string[] {
  const morceaux = t.split(new RegExp(`\\s*(?:,|;|\\.)\\s+(?:(?:et|puis|ensuite|apr[èe]s)\\s+)?(?:aussi\\s+)?(?=${ORDRE})|\\s+(?:et|puis|ensuite)\\s+(?:(?:puis|aussi|ensuite|apr[èe]s)\\s+)?(?=${ORDRE})`, 'i')).map((x) => x.trim()).filter(Boolean)
  // (« bon, ajoute… », « dis Siri, note… » : une façon de commencer, pas une demande)
  const l = morceaux.filter((x) => !new RegExp(`^(?:(?:${HESITATIONS}|non|oui|ok|okay|d accord|dis|dis moi|he|hey|siri|nidoo|s il te plait|s il vous plait|stp|merci|coucou|salut|bonjour|allez|tiens|super|parfait)(?: |$))+$`).test(net(x)))
  if (l.length < 2 || l.length > 5) return [t]
  // (« appelle Paul et dis-lui que… » : une seule)
  return l.slice(1).some((x) => /^(?:dis|envoie|pr[ée]viens)[- ](?:lui|leur|le|la|les)(?=\s|$)/i.test(x)) ? [t] : l
}

/** « Ce restaurant », « ça », « cette recette » : Siri ne voit pas ce qu'on montre. */
export const montre = (t: string) => /^(?:(?:[àa]|de)\s+)?(?:[çc]a|cela|celui-(?:l[àa]|ci)|celle-(?:l[àa]|ci)|(?:ce(?:t|tte)?|ces)\s+(?:petite?s?\s+|super\s+)?(?:restos?|restaurants?|lieux?|endroits?|adresses?|sorties?|recettes?|plats?|repas|livres?|articles?|produits?|trucs?|choses?|jouets?|cadeaux?|films?|rendez-vous|[ée]v[ée]nements?|t[âa]ches?)(?:-l[àa]|\s+l[àa])?)$/i.test(t.trim())
