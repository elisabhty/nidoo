// « IDÉES DE RECETTES POUR LA SEMAINE • Saumon laqué, riz & brocoli • Bœuf grillé, purée maison… » (Elisa, 27 déc. : « il a pas compris ») :
// six repas, pas une recette de quatorze ingrédients. On les reconnaît à leur façon d'être écrits, une ligne chacun, sans quantité, et le
// menu de la semaine les reçoit.
import './ancien'
import { alimentsDans, accentsCuisine } from './aliments'
import { estPlatAnglais } from './anglais'
import { langueLue, platDit, type LangueLue } from './etranger'
import { lignesDeLegende, sansEmojis, sansHashtags } from './legende'
import { majuscule, platNet, sansCrier } from './texte'

/** `jour` : 0 pour lundi, quand la vidéo le dit (« Mardi : tacos »). */
export type PlatLu = { nom: string; jour?: number; repas?: 'midi' | 'soir'; /** resté dans la langue de la vidéo : à traduire */ brut?: string }
const ANNONCE = /(?:id[ée]es?|menus?|repas|plats?|recettes?|d[îi]ners?)\s[^\n.!?]{0,34}(?:semaines?|mois\b|soirs?\b|jours\b|rapides?|faciles?|simples?|rentr[ée]e|hiver|automne|printemps|[ée]t[ée]\b|famille|enfants)|id[ée]es? (?:de |d['’])?(?:recettes?|repas|menus?|d[îi]ners?|plats?)|\b\d+ (?:recettes|repas|d[îi]ners|plats|id[ée]es|menus)\b|what (?:i|we) (?:eat|ate|cook)|meal ?(?:plan|prep|ideas?)|(?:dinner|lunch|meal|recipe) ideas?|\b\d+ (?:easy |healthy |quick |high protein )*(?:dinners|meals|recipes|lunches)\b|\b(?:easy|healthy|quick|simple|high[- ]protein|cozy|weeknight|family|budget|favou?rite)\b[^\n.!?]{0,20}\b(?:dinners|meals|lunches|breakfasts|recipes)\b|what['’]?s for dinner|(?:weekly|week of|dinners? for the week|this week)|\b(?:dinners?|meals?)\b[^\n.!?]{0,40}\bfor the week\b|ideas de (?:cenas?|comidas?|recetas?)|men[úu] (?:semanal|de la semana)|card[áa]pio|ideias? de (?:jantar|refei|receita)|idee (?:per|cena|pranzo)|men[ùu] (?:settimanale|della settimana)|wochenplan|essensplan|(?:rezept|essens)ideen/i
export const annonceRepas = (t: string) => ANNONCE.test(sansHashtags(t))
const CUISINE = /(?:^|[^\p{L}])(?:laqu[ée]e?s?|r[ôo]tie?s?|grill[ée]e?s?|farcie?s?|pan[ée]e?s?|cr[ée]meu(?:x|ses?)|saut[ée]e?s?|brais[ée]e?s?|mijot[ée]e?s?|croustillante?s?|marin[ée]e?s?|express|maison|one ?pot|one ?pan|au four|airfryer|[àa] la cr[èe]me|[àa] l['’]ail|fa[çc]on|bowl|gratin[ée]?e?s?|po[êe]l[ée]e?|parmentier|lasagnes?|quiche|tarte|gratin|curry|risotto|wraps?|burgers?|tacos|fajitas|chili|couscous|tajine|maf[ée]|soupe|velout[ée]|salade|omelette|pizza|croque|pudding|granola|bolognaise|carbonara|gnocchis?|ramen|nouilles|p[âa]tes|raclette|tartiflette|hachis|boulettes|brochettes|nuggets|cordon bleu|blanquette|bourguignon|riz (?:cantonais|saut[ée])|poke|buddha|crumble|flan|cake|sandwich)(?![\p{L}])/iu
const QUANTITE = /(?:^|\s)\d+(?:[.,/]\d+)?\s?(?:g|gr|kg|ml|cl|l|cas|cac|c[àa]s|c[àa]c|c\.|cs|cc|tbsp|tsp|cups?|oz|lbs?|gousses?|cuill\S*|el|tl|cucharad\S*|colher\S*|cucchia\S*)(?=\s|$)|^(?:\d|[½¼¾])/i
const JOURS = [/^(?:lundi|monday|mon|lunes|segunda(?:-feira)?|luned[iì]|montag)$/, /^(?:mardi|tuesday|tue|tues|martes|ter[cç]a(?:-feira)?|marted[iì]|dienstag)$/, /^(?:mercredi|wednesday|wed|miercoles|quarta(?:-feira)?|mercoled[iì]|mittwoch)$/, /^(?:jeudi|thursday|thu|thurs|jueves|quinta(?:-feira)?|gioved[iì]|donnerstag)$/, /^(?:vendredi|friday|fri|viernes|sexta(?:-feira)?|venerd[iì]|freitag)$/, /^(?:samedi|saturday|sat|sabado|sabato|samstag)$/, /^(?:dimanche|sunday|sun|domingo|domenica|sonntag)$/]
const PAS_LISTE = /(?:^|\n)\W*(?:les |the )?(?:ingr[ée]dients?|ingredientes|ingredienti|zutaten|what you(?:'ll)? need|il (?:te |vous )?(?:faut|faudra)|pr[ée]paration|[ée]tapes?|method|instructions?|directions?|preparaci[óo]n|modo de preparo|zubereitung)\b/i

/** « Dinner 1: », « Breakfast: », « Idée 2 : », « Jour 3 - » : le plat vient après. */
const ETIQUETTE = /^[-\s]*(?:(?:breakfast|brunch|lunch|dinner|supper|snack|dessert|meal|recipe|idea|day|petit[- ]d[ée]j(?:euner|’)?|d[ée]jeuner|d[îi]ner|go[ûu]ter|midi|soir|repas|recette|id[ée]e|plat|jour|desayuno|almuerzo|comida|cena|merienda|receta|d[íi]a|caf[ée] da manh[ãa]|almo[çc]o|jantar|lanche|receita|dia|colazione|pranzo|ricetta|giorno|fr[üu]hst[üu]ck|mittagessen|abendessen|rezept|tag)\s?(?:n?°?\s?\d{1,2})?)\s*[:–—-]\s+(?=\S)/i
/** Ce nom est-il celui d'un repas, plutôt que d'un seul aliment ? */
function estUnPlat(t: string, l: LangueLue): boolean {
  const mots = t.split(/\s+/).length
  if (mots > 13) return false
  if (l === 'en') return estPlatAnglais(t) || (/,|&/.test(t) && mots > 2)
  if (l !== 'fr') return mots > 2 && /\s(?:con|com|mit|y|e|und|al|alla|a la|in|im)\s|,/i.test(t)
  return (mots > 1 && CUISINE.test(t)) || alimentsDans(t).length > 1
}
const net = (t: string) => majuscule(sansCrier(accentsCuisine(sansEmojis(t).replace(/^[-\s•]+|^\d{1,2}\s?[.)/-]\s*/g, '').replace(/\s*\((?:recette|voir|lien|full|recipe)[^)]*\)/gi, '').replace(/[\s.,;:!…]+$/, '').replace(/\s*&\s*/g, ' et ').replace(/\s+/g, ' ').trim()))).slice(0, 80)

/** Le titre d'une vidéo annonce plusieurs repas plutôt qu'une recette individuelle. */
export const collectionRepas = (t: string) => /(?:\b(?:[3-9]|1[0-4])\s+(?:[\p{L},-]+\s+){0,5}(?:dinners|meals|recipes|lunches|recettes|repas|plats|d[îi]ners)\b|(?:meal prep|batch ?cooking)[^\n]{0,60}(?:semaine|week|id[ée]es|recettes|repas|dinners|meals)|(?:semaine|week)[^\n]{0,60}(?:meal prep|batch ?cooking)|\b(?:id[ée]es? (?:de )?(?:repas|recettes)|menus? de la semaine)\b|\d+\s+(?:ужин|обед|рецепт)\p{L}*)/iu.test(t)

/** Les chapitres d'une vidéo multi-recettes, ou ses titres juste avant les listes d'ingrédients.
 * Aucun ingrédient d'un plat ne doit être assemblé avec ceux du suivant. */
export function platsDeVideo(titre: string, legende: string): PlatLu[] {
  if (!collectionRepas(titre)) return []
  const l = langueLue(titre+'\n'+legende)
  const dire = (x: string) => platDit(net(x), l)
  const lignes = sansHashtags(legende).split('\n').map(x => sansEmojis(x).trim()).filter(Boolean)
  const ignore = /^(?:intro(?:duction)?|outro|conclusion|welcome|bienvenue|pr[ée]sentation|fin|r[ée]cap(?:itulatif)?|abonne|merci|ingredients?|ingr[ée]dients?|shopping|courses|liste|assemblage|garnitures?|sauce|assaisonnements?|seasonings?|pr[ée]paration|method|instructions?|directions?)\b/i
  const valide = (x: string) => x.length >= 3 && x.length <= 110 && /\p{L}{3}/u.test(x) && !ignore.test(x) && !/^(?:вступление|заключение|меню.*готово)/iu.test(x) && !/https?:|@|[€£$]|^\d|\b(?:minutes?|kcal|calories)\b/i.test(x)
  const uniques = (a: string[]) => [...new Set(a.map(x => x.trim()).filter(valide))].map(dire).slice(0,14)
  const chapitres = lignes.flatMap(x => { const m = /^(?:\d{1,2}:)?\d{1,2}:\d{2}\s*(?:[-–—:]\s*)?(.{3,110})$/.exec(x); return m ? [m[1]] : [] })
  const cp = uniques(chapitres)
  // Un nom explicite suivi d'au moins deux ingrédients mesurés, sur des lignes distinctes.
  const mesure = /^(?:[-*•]\s*)?(?:\d|[½¼¾]|(?:un|une|one|two|half)\s)/i
  const titres = lignes.flatMap((x,k) => {
    if (/^[-*•]|[.!?]$/.test(x) || !valide(x) || gesteFrancais(x)) return []
    let j=k+1
    if (/^(?:ingr[ée]dients?|ingredients?|ингредиенты)\s*:?$/iu.test(lignes[j]??'')) j++
    const suivantes = lignes.slice(j,j+6), liste = suivantes.filter(y=>/^[\-*•]/.test(y)), quantites = liste.length >= 2 ? liste.filter(y=>mesure.test(y)).length : suivantes.slice(0,2).filter(y=>mesure.test(y)).length
    return quantites >= 2 && !/^(?:assemblage|garniture|sauce|assaisonnement|liste|courses)\b/i.test(x) && (estUnPlat(x,l) || /\b(?:granola|pudding|pesto|houmous|soupe|velout[ée]|salade|pur[ée]e)\b/i.test(x)) ? [x.replace(/:$/,'')] : []
  })
  const noms = uniques(titres)
  // Les deux ou trois plats annoncés clairement avant la liste de courses. Une phrase générique
  // sur la variété ou les ingrédients partagés n'est pas le nom d'un plat.
  const debut = lignes.findIndex(x=>/^(?:on pr[ée]pare|au menu|voici (?:les|nos) (?:repas|plats)|we(?:'re| are) making)\s*:?$/i.test(x))
  if(debut>=0) {
    const puces:string[]=[]
    for(let k=debut+1;k<lignes.length&&k<=debut+8;k++){
      const m=/^[-*•]\s*(.+)$/.exec(lignes[k]);if(!m)break
      const x=m[1].replace(/^(?:un|une|des)\s+/i,'').replace(/\s+pour (?:les matins|les midis|le soir|les soirs|la semaine).*$/i,'').trim()
      if(!/^(?:vari[ée]t[ée]|ensemble|plusieurs|diff[ée]rents?)\b/i.test(x)&&estUnPlat(x,l))puces.push(x)
    }
    const vus=uniques(puces)
    if(vus.length>=2)return vus
  }
  if (cp.length >= 3) return cp
  return noms.length >= 2 ? noms : []
}
const gesteFrancais = (x:string) => /^(?:mettre|ajouter|faire|verser|m[ée]langer|peler|[ée]plucher|couper|port[ée]r|porter|pr[ée]chauffer|chauffer|cuire|laisser|retirer|servir|dorer|mixer|dans |puis |une fois|pour la|si vous|vous pouvez|cook|add|mix|heat|bake|remove|serve|place|put)\b/i.test(x)

/** Les plats d'une liste, ou rien : ce n'en est pas une. `photos` : ce que le téléphone a lu sur les images d'un diaporama. */
export function platsDe({ titre, legende, photos = [] }: { titre: string; legende: string; photos?: string[] }): PlatLu[] {
  const tout = `${titre}\n${legende}`, l = langueLue(tout)
  if (PAS_LISTE.test(sansHashtags(legende))) return []
  const annonce = annonceRepas(tout)
  // « On a pris : • burger • frites • tiramisu » : ce qu'on mange dans un resto ne va pas au menu
  if (!annonce && /restos?\b|restaurant|brunch|adresse|📍|[àa] la carte|€|£|\bspot\b/i.test(tout)) return []
  const dire = (t: string) => platDit(l === 'fr' ? net(t) : net(t).replace(/ et /g, ' & '), l)
  const lignes = lignesDeLegende(legende).texte.split('\n').map((x) => x.replace(/\s+/g, ' ').trim().replace(ETIQUETTE, '- ')).filter((x) => /\p{L}{2}/u.test(x))
  // « Lundi : poulet rôti », « Monday - Tacos » : chacun a son jour
  const dates = lignes.flatMap((x) => { const m = /^[-\s]*(\p{L}+(?:-feira)?)(?:\s(?:soir|midi|night))?\s*[:–—-]\s*(.{3,80})$/u.exec(x), j = m ? JOURS.findIndex((r) => r.test(platNet(m[1]))) : -1; return m && j >= 0 ? [{ ...dire(m[2]), jour: j }] : [] })
  if (dates.length > 2 && !dates.some((x) => QUANTITE.test(x.nom))) return dates.slice(0, 14)
  const puces = lignes.filter((x) => /^(?:-|\d{1,2}\s?[.)]\s)/.test(x)), nus = (puces.length > 2 ? puces : lignes.filter((x) => !ANNONCE.test(x) && x.split(' ').length < 13)).map((x) => x.replace(/^[-\s]+/, '').replace(/^\d{1,2}\s?[.)]\s*/, ''))
  const bons = nus.filter((x) => estUnPlat(x, l)), part = nus.length ? bons.length / nus.length : 0
  const compte = nus.filter((x) => QUANTITE.test(x)).length
  if (bons.length > 2 && compte <= nus.length * 0.15 && part >= (annonce ? 0.5 : bons.length < 4 ? 2 : puces.length > 2 ? 0.75 : 1)) return (puces.length > 2 ? nus : bons).map((x) => dire(x)).filter((x, i, a) => x.nom.length > 2 && a.findIndex((y) => y.nom === x.nom) === i).slice(0, 14)
  // Plusieurs idées dans une phrase. « et » reste dans le plat (« steak et purée »).
  if (annonce && l === 'fr') {
    const phrase = sansHashtags(tout).match(/\b(?:bowls|repas|plats|menus|recettes|d[îi]ners|id[ée]es)\b[^:!?.…\n]{0,50}:\s*([^.!?…\n]{5,500})/iu)?.[1]
    if (phrase && !QUANTITE.test(phrase) && !/ingr[ée]dients?|€|📍/i.test(phrase)) {
      const idees = phrase.split(/[,;]|\s+ou encore\s+/i).map(net).filter(Boolean)
      if (idees.length >= 3 && idees.every((x) => x.split(' ').length <= 8) &&
          idees.filter((x) => estUnPlat(x, l) || (/ et /i.test(x) && alimentsDans(x).length > 0)).length >= Math.max(2, idees.length / 2)) {
        const uniques = [...new Set(idees)]
        if (uniques.length >= 3) return uniques.slice(0, 14).map((nom) => ({ nom }))
      }
    }
  }
  // Un diaporama : les titres des plats sont souvent sur une seule ligne.
  // Les mots autour (jour, prix, ingrédients, publicité et bruit OCR) ne font pas partie du titre.
  if (annonce && photos.length > 2) {
    const vus = photos.flatMap((p) => {
      const lignes = p.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 15)
      if (lignes.slice(0, 7).some(x => /(?:screenshot|download (?:the|our) app|use (?:our|the) app|no need to save|capture d['’][ée]cran|t[ée]l[ée]charge (?:l['’]app|notre app)|lien en bio|link in bio|code promo)/i.test(x))) return []
      for (let k = 0; k < lignes.length; k++) {
        const brut = lignes[k]
        if (/^(?:ingr[ée]dients?|ingredientes|ingredienti|zutaten|method|preparation|pr[ée]paration)\s*:?$/i.test(brut)) break
        const x = net(brut.replace(/\s*[-–—]+$/, '').replace(/\s*[€£$]\s*\d+(?:[.,]\d+)?\s*$/, ''))
        const mots = x.split(/\s+/)
        if (x.length < 5 || x.length > 70 || mots.length > 10 || mots.length < 2 || ANNONCE.test(x) || QUANTITE.test(x) || /[\d€£$@#]|(?:\b(?:save|screenshot|shop|download|ingredients?|recette|abonne|enregistre|grocery|panier|price|prix|promo|adverts?|calories)\b)/i.test(x)) continue
        // Une ligne OCR pleine de symboles ou de fragments isolés est trop incertaine.
        if (brut.replace(/[\p{L}\s'’,.&-]/gu, '').length > brut.length / 5 || mots.filter(m => /^\p{L}{1,2}$/u.test(m) && !/^(?:a|à|au|de|du|la|le|et|en|to|of|in|an)$/i.test(m)).length > 1 || !estUnPlat(x, l)) continue
        const j = k > 0 ? JOURS.findIndex(r => r.test(platNet(lignes[k-1].replace(/:$/, '')))) : -1
        return [{ ...dire(x), ...(j >= 0 ? { jour: j } : {}) }]
      }
      return []
    })
    const uniques = vus.filter((x, i, a) => a.findIndex((y) => platNet(y.nom) === platNet(x.nom)) === i)
    if (uniques.length > 2) return uniques.slice(0, 14)
  }
  return []
}
