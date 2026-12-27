// « J'ai besoin d'un rasoir », « on n'a plus de lait », « pense à acheter du pain » : la chose à acheter, sans la phrase autour
// (Elisa, 27 déc., avec le micro du clavier : toute la phrase était devenue l'article). Sert au champ des courses.
// (Pas de « (?<= » ici : l'iPhone d'avant iOS 16.4 ne le connaît pas.)
import { sansDemande } from './demande'

const QUI = '(?:j’|je |on |nous |tu |il |elle |ils |elles |[çc]a |papa |maman |les enfants )'
const ENCORE = '(?:bien |vraiment |aussi |encore |juste |vite |absolument |trop |grave |toujours |surtout |plut[ôo]t )*'
/** « de », « d'un », « du », « des » : ce qui relie au produit. */
const DE = '(?:de la |de l’|du |des |de |d’)'
/** « J'ai besoin de », « il y a besoin de », « besoin d'un ». (« J'ai plus besoin de lait » dit le contraire.) */
const BESOIN = new RegExp(`^(?:(?:${QUI})?(?:n’)?(?:ai|as|a|avons|avez|ont|aurais?|aurait|aurons|aura|aurai|aurions)\\s+|(?:il )?y ?’? ?(?:a|aurait|aura)\\s+)?${ENCORE}besoin (?:de |d’)(?:l’|la )?`, 'i')
/** « On n'a plus de », « il ne reste presque plus de », « j'ai pas de », « plus de lait ». */
const PLUS = new RegExp(`^(?:(?:(?:${QUI})?(?:n’|ne )?(?:ai|as|a|avons|avez|ont|aurai|aura|aurons)\\s+|(?:il )?(?:n’|ne )?y ?’? ?(?:a|aura)\\s+|(?:il )?(?:n’|ne )?(?:me |nous |te |lui |en |m’en |nous en )?rest(?:e|era)\\s+|(?:il |on |j’)?(?:n’)?(?:y )?en (?:a|ai)\\s+)(?:(?:presque|bient[ôo]t|quasi(?:ment)?|d[ée]j[àa]|vraiment)\\s+)*(?:plus|pas)|(?:(?:presque|bient[ôo]t|quasi(?:ment)?) )?plus)\\s+(?:(?:beaucoup|assez|trop|du tout|une seule?|un seul|aucune?)\\s+)?${DE}`, 'i')
/** « Il manque du sucre », « on manque de », « on est à court de », « on a fini le café ». */
const MANQUE = new RegExp(`^(?:(?:il )?(?:me |nous |te |lui )?manque(?:ra|rait)?\\s+(?:encore |aussi |juste |plus que )?(?:${DE}|(?=l[ea]s? |l’|une? |\\d))|(?:${QUI})(?:manqu(?:e|ons|ent|es)|(?:suis|est|sommes) (?:bient[ôo]t |presque )?(?:[àa] court|en rade|en panne|en manque))\\s+${DE}|(?:${QUI})(?:ai|a|avons)\\s+(?:presque |bient[ôo]t |tout |d[ée]j[àa] )*(?:fini|termin[ée])\\s+(?=l[ea]s? |l’|mon |ma |mes |notre |nos |${DE}))`, 'i')
/** « Il faut », « il nous faudrait », « va falloir ». */
const FAUT = new RegExp(`^(?:il |y )?(?:(?:me |nous |te |vous |lui |leur )?(?:faut|faudra|faudrait)|(?:va|vas|vont) (?:me |nous )?falloir|ne pas oublier|[àa] ne pas oublier ?:?|pas oublier|(?:n’)?oubli(?:e|es|ez|ons)(?:[- ]moi)? ${ENCORE}pas|(?:il faut )?pens(?:e|es|er|ez|ons)(?:[- ]y)? ${ENCORE}[àa]|penser aux?|pense aux?|pensez aux?|rappelle[- ]moi|rappelle[- ]nous)(?=\\s)\\s*${ENCORE}(?:(?:de |d’)(?=r?achet|(?:re)?prend|ramen|rapport|commander|r[ée]cup)|que (?:je|tu|on|nous) |qu’on |que j’)?`, 'i')
/** « Je voudrais », « j'ai envie de », « on doit », « je vais », « tu peux ». */
const VEUT = new RegExp(`^(?:est[- ]ce (?:que |qu’))?(?:(?:${QUI}(?:me |m’|nous )?(?:voudrais|voudrait|voudrions|veux|veut|voulons|veulent|aimerais|aimerait|aimerions|souhaite|souhaiterais|dois|doit|devons|devrais|devrait|vais|vas|va|allons|peux|peut|pouvons|pourrais|pourrait|compte|prendrais|prendrai|prendra)|(?:peux|pourrais|veux)[- ]tu|(?:pouvez|pourriez)[- ]vous|(?:${QUI})?(?:ai |a |avons )?(?:trop |tr[èe]s )?envie (?=d))(?=\\s|$|d)\\s*${ENCORE}(?:avoir\\s+)?(?:me |m’|nous |lui )?)`, 'i')
/** Des verbes d'achat : ce qui suit est la chose. */
const ACHETE = new RegExp(`^(?:${QUI}(?:me |m’|nous )?)?(?:me |m’|nous )?(?:r?achet(?:er|ez|ons|erai|era|erait)|r?ach[èe]te(?:s|rai|ra)?|r?ajout(?:er|e|es|ez|ons)|commander|recommander|commande|r[ée]cup[ée]r(?:er|ez)|r[ée]cup[èe]re|ram[èe]ne|ramener|rapporter?|racheter|refaire le (?:plein|stock)|faire le (?:plein|stock)|refais le (?:plein|stock))(?:[- ](?:moi|nous|lui))?(?=\\s)\\s*${ENCORE}(?:(?:de |d’)(?=l[ea]s? |une? ))?`, 'i')
/** Ceux qui veulent aussi dire autre chose (« prendre rendez-vous », « aller chercher Tom ») : seulement devant un produit. */
const PREND = new RegExp(`^(?:${QUI}(?:me |m’|nous )?)?(?:me |m’|nous )?(?:(?:re)?prend(?:re|s|rai|ra)?|(?:re)?prenez|(?:re)?prenons|(?:aller |va |vas |passer |passe )?(?:chercher|cherche|trouver|trouve|acheter)|remettre|remets|mettre|mets|noter|note|apporter|apporte|pr[ée]voir|pr[ée]vois)(?:[- ](?:moi|nous|lui))?(?=\\s)\\s*${ENCORE}`, 'i')
/** Dit à la fin : « le lait est fini », « du lait, y en a plus », « des couches à acheter ». */
const FINI = /^(.+?),?\s+(?:(?:il |elle |c’|[çc]a )?(?:est|sont)\s+(?:presque |bient[ôo]t |d[ée]j[àa] |tout |toute )*(?:finie?s?|vides?|termin[ée]e?s?|[ée]puis[ée]e?s?)|(?:il |y )?(?:n’)?(?:y )?en (?:a|reste) (?:presque |bient[ôo]t )?plus|(?:il )?(?:n’)?y en a (?:presque |bient[ôo]t )?plus|[àa] (?:r?acheter|prendre|reprendre|commander))$/i
/** « … sur la liste », « … au supermarché » : où, jamais le produit. */
const OU = /\s+(?:[àa]|dans|sur|pour|au|aux|en)\s+(?:(?:la |ma |notre |les |mes |nos |le |mon |notre )?(?:liste(?: d(?:e|es) courses)?|courses|panier|caddie|supermarch[ée]|magasin|supérette|sup[ée]rette|carrefour|leclerc|lidl|auchan|intermarch[ée]|monoprix|super u|casino|picard|march[ée]))$/i
const UN = /^(?:(?:une?|le|la|les|des|du|de la|mon|ma|mes|notre|nos|quelques|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|\d+(?:[.,]\d+)?\s?(?:kg|g|l|cl|ml)?)\s|l’|de l’|d’|de )/i

const net = (t: string) => t.replace(/[ʼ']/g, '’').replace(/\s+/g, ' ').trim().replace(/[\s.,;:!?…]+$/, '')

/** `connu` : ce nom est-il un produit ? Rend le texte tel quel s'il n'y a pas de phrase autour. */
export function sansBesoin(brut: string, connu: (nom: string) => boolean): string {
  const depart = net(brut)
  if (!depart || !depart.includes(' ')) return brut
  let t = depart
  const poli = net(sansDemande(t).texte)
  // « notes adhésives », « mets chinois » : pas un ordre ; il en faut un article derrière, ou un produit connu
  if (poli && poli !== t && (!t.endsWith(poli) || (UN.test(poli) && !/^de /i.test(poli)) || connu(poli))) t = poli
  for (let tour = 0; tour < 6; tour++) {
    const avant = t
    const fini = FINI.exec(t)
    if (fini) t = fini[1]
    for (const m of [PLUS, BESOIN, MANQUE, FAUT, VEUT, ACHETE]) {
      const x = m.exec(t)
      if (x && x[0].length < t.length) t = t.slice(x[0].length).trim()
    }
    const p = PREND.exec(t), reste = p && t.slice(p[0].length)
    if (reste && connu(reste)) t = reste
    if (t !== depart) t = t.replace(OU, '').replace(/^(?:de |d’)/i, '')
    t = net(t)
    if (t === avant) break
  }
  // (rien de compréhensible derrière : la phrase reste, plutôt que d'en perdre un bout)
  return t === depart || t.length < 2 || /^(?:que|qu’|ce|cela|[çc]a|rien|quoi|tout|toi|moi)(?:\s|$)/i.test(t) ? brut : t
}
