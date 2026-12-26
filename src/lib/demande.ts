// « Est-ce que tu peux m'ajouter un rendez-vous chez le médecin demain à 14 h ? » → « Rendez-vous chez le médecin demain à
// 14 h » (Elisa, 23 déc. : dit comme ça à Siri, toute la phrase était devenue le titre). On parle à Siri comme à quelqu'un :
// tout ce qui sert à demander s'en va, et ce qui reste est la chose à noter. Sert à Siri (siriCerveau.ts) et à la dictée.
// (Pas de « (?<= » ici : l'iPhone d'avant iOS 16.4 ne le connaît pas.)

/** Où la personne a dit de le ranger : « … dans l'agenda », « … à ma wishlist ». */
export type Rangement = 'course' | 'tache' | 'evenement' | 'envie' | 'lieu' | 'repas'
export type Demande = { /** la chose, sans la demande */ texte: string; ou: Rangement | null }

/** « Nidoo », comme l'iPhone l'entend (« Niloo », « Nidou », « Nido »…). */
export const NOM_ENTENDU = 'n[iy]dd?(?:oo?s?|ou[xtsp]?|ôt?)|nil(?:oo|oux?)|need(?:oo?|ô)|ni doux?'
const FIN = '(?=$|[\\s,.;:!?])'
const PLAIT = 's’il (?:te|vous) pla[iî]t|stp|svp|please'
/** Ce qu'on dit avant de demander. (« Bon d'achat » est un cadeau, « Ben » un prénom.) */
const AVANT = new RegExp(`^(?:(?:(?:dis|ok|okay|hey|h[ée]|eh|salut|bonjour|bonsoir|coucou)[\\s,]+)?(?:siri|${NOM_ENTENDU}|panda|mochi)${FIN}|(?:${PLAIT}|alors|euh+|heu+|hum+|bah|donc|du coup|en fait|ah|oui|voil[àa]|ok|okay|d’accord|bonjour|bonsoir|salut|coucou|et aussi|et puis|puis|ensuite|aussi)${FIN}|et(?!\\s+si\\b)(?=\\s)|bon(?=,)|non(?=[\\s,]+(?:d[eu]|des|une?)\\s)|que(?=\\s)|qu’)[\\s,:!.]*`, 'i')
const APRES = new RegExp(`[\\s,]+(?:${PLAIT}|merci(?: beaucoup| bien| d’avance)?|siri|panda|d’accord|ok|okay|hein|voil[àa]|quoi|aussi|[ée]galement|en plus|encore|euh+|heu+|si (?:c’est possible|tu peux|tu veux bien|possible))$`, 'i')
/** « Est-ce que tu peux », « tu pourrais », « peux-tu », « c'est possible de », « j'aimerais que tu »… */
const PEUX = new RegExp(`^(?:est[- ]ce qu(?:e\\s+|’))?(?:(?:je|j’)\\s*(?:peux|pourrais)(?=\\s)|(?:tu|vous|on)\\s+(?:peux|pourrais|peut|pourrait|pouvez|pourriez|pourrez|pourras|sais|saurais|veux bien|voudrais bien|voudrais|accepterais de)|(?:peux|pourrais|pourras|sais|veux|voudrais)[- ]tu|(?:pouvez|pourriez|voulez)[- ]vous|(?:peut|pourrait)[- ]on|puis[- ]je|(?:c’est|c’était|ce serait|[çc]a serait|serait[- ]il|est[- ]il|il est|il serait|il te serait) possible (?:de\\s|d’|que tu\\s)|(?:j’aimerais|je voudrais|je veux|je souhaite|je souhaiterais|il faudrait|il faut|faudrait|faut|j’ai besoin|j’aurais besoin)(?: bien)? que tu\\s)\\s*(?:bien\\s+|aussi\\s+|juste\\s+|encore\\s+|(?:${PLAIT})\\s+)*`, 'i')
/** « Je voudrais ajouter… », « il faut noter… » : l'envie, seulement devant un verbe qui range. */
const VEUX = /^(?:j’aimerais|j’aurais aim[ée]|je voudrais|je veux|je souhaite|je souhaiterais|j’ai envie d[e’]|j’ai besoin d[e’]|il faudrait|il faut|faudrait|faut|on doit|je dois|on va|je vais|on pourrait|n’oublie pas d[e’]|pense [àa]|merci d[e’])(?: bien| juste| aussi)?\s*/i
const POUR = '(?:(?:me|nous|moi|y|lui)\\s+|m’|l’)?'
/** Toujours une demande : ajouter, rajouter. */
const AJOUTE = 'r?ajoute[rsz]?|r?ajoutiez|r?ajouterais'
/** Des verbes qui sont aussi des choses à faire (« mettre la table », « noter les devoirs », « inscrire Tom au judo »). */
const RANGE = 'mets|met|mettre|mettes|mettez|remets|remettre|notes?|noter|notez|cr[ée]e[rsz]?|enregistre[rsz]?|programme[rsz]?|planifie[rsz]?|pr[ée]vo(?:is|ir|ies|yez)|marque[rsz]?|cale[rsz]?|bloque[rsz]?|ins[èeé]re[rsz]?|retiens|retenir|retiennes'
/** Ceux-là seulement s'ils disent où (« écris du lait sur la liste », « pose un rendez-vous »). */
const RANGE_OU = 'rentre[rsz]?|pose[rsz]?|place[rsz]?|garde[rsz]?|inscri(?:s|re|ves|vez)|[ée]cri(?:s|re|ves|vez)'
const SUITE = `(?:[- ](?:moi|nous|le|la|les|lui|y)(?=\\s))?(?:\\s+(?:aussi|encore|juste|bien|vite|vite fait|[ée]galement|en plus|${PLAIT}))*(?:\\s*:\\s*|\\s+|$)(?:que\\s+|qu’)?`
const V_AJOUTE = new RegExp(`^(?:tu\\s+)?${POUR}(?:${AJOUTE})${SUITE}`, 'i')
const V_RANGE = new RegExp(`^(?:tu\\s+)?${POUR}(?:${RANGE}|${RANGE_OU})${SUITE}`, 'i')
const V_RANGE_OU = new RegExp(`^(?:tu\\s+)?${POUR}(?:${RANGE_OU})(?=[\\s-]|$)`, 'i')
/** « mets-moi », « m'enregistrer », « nous noter » : on demande à Siri, pas une chose à faire. */
const V_RANGE_MOI = new RegExp(`^(?:tu\\s+)?(?:(?:(?:me|nous)\\s+|m’)(?:${RANGE}|${RANGE_OU})|(?:${RANGE}|${RANGE_OU})[- ](?:moi|nous))${FIN}`, 'i')
/** « note », « mets du lait » : l'ordre donné à Siri. (« Mets la table » est pour quelqu'un.) */
const V_ORDRE = /^(?:note|notes|enregistre|mets|met|cr[ée]e|planifie|programme|cale|bloque|pr[ée]vois)\s+(?!(?:la table|le couvert|la nappe|le lave|la machine|le chauffage|la musique|de c[ôo]t[ée]|en )(?:\s|$|-))/i
const MAISON = /^(?:mettre|mets|met)\s+(?:la table|le couvert|la nappe|le lave|la machine|le chauffage|la musique|le r[ée]veil|une alarme|(?:le |du )?linge|les draps|la couette|(?:les?|la) poubelles?|de l’ordre|de c[ôo]t[ée]|en )/i
/** Ce qu'on range : un rendez-vous, une tâche… */
const CHOSE = /^(?:une?|le|la|les|des|mon|ma|mes|notre|nos|l’)?\s*(?:nouve(?:l|au|lle)\s+|petite?\s+)*(?:rendez-vous|rdv|[ée]v[ée]nement|[ée]v[èe]nement|anniversaire|r[ée]union|t[âa]che|course|article|envie|id[ée]e (?:de )?cadeau|resto|restaurant|sortie|repas|plat)s?(?=$|[\s,:])/i

/** Un jour qui suit : « dans mon menu de demain soir ». */
export const JOUR_DIT = 'ce|cette|demain|apr[èe]s-demain|aujourd’hui|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|la semaine prochaine|le \\d'
const DE_LA_MAISON = '(?:\\s+(?:de (?:la |notre )?(?:famille|maison)|familiale?|commune?|partag[ée]e?|(?:de |dans |sur )?(?:l’appli(?:cation)?\\s+)?(?:' + NOM_ENTENDU + ')))*'
const PREP = '(?:dans|sur|parmi)\\s+'
const LE = '(?:(?:le|la|les|mon|ma|mes|notre|nos|votre|vos)\\s+|l’)'
/** « à ma liste », « aux courses » : le même endroit, seulement quand on demande de ranger (« aller aux courses samedi »,
 *  « dîner au restaurant » n'en sont pas). */
const VERS = `(?:(?:[àa]|pour)\\s+${LE}|aux?\\s+)`
const lieuDit = (mots: string, prep: string) => new RegExp(`(?:^|[\\s,]+)(?:${prep})(?:${mots})${DE_LA_MAISON}${FIN}[\\s,:]*`, 'i')
const LISTE_DE = '(?:listes? (?:de |des |d’)?)'
/** « dans l'agenda », « sur notre wishlist », « au menu » : où ça va. */
const LIEUX: [Rangement, string][] = [
  ['course', `${LISTE_DE}?(?:courses|achats)`],
  ['envie', `wish ?lists?|${LISTE_DE}(?:cadeaux?|no[ëe]l|envies|souhaits|anniversaire)|envies(?: de cadeaux?)?|cadeaux`],
  ['tache', `${LISTE_DE}?(?:t[âa]ches|choses [àa] faire|to[- ]?do(?:[- ]?list)?|corv[ée]es)`],
  ['evenement', `(?:agenda|calendrier(?! de l’avent)|planning(?! des repas))(?: d[eu](?=\\s+(?:${JOUR_DIT})))?`],
  ['repas', `(?:${LISTE_DE}(?:repas|plats|menus?)|menus?|planning des repas|repas de la semaine|repas(?=\\s+(?:de |du )?(?:${JOUR_DIT}))|repas(?=$))(?: de la semaine| du (?:soir|midi|jour))?(?: d[eu](?=\\s+(?:${JOUR_DIT})))?`],
  ['lieu', `${LISTE_DE}(?:restos?|restaurants?|sorties|adresses)|(?:restos|restaurants|sorties|adresses)(?: [àa] (?:tester|essayer|faire))?`],
]
const DANS = LIEUX.map(([r, m]) => [r, lieuDit(m, r === 'repas' ? `${PREP}${LE}|au\\s+` : `${PREP}${LE}`)] as const)
const AUX = LIEUX.map(([r, m]) => [r, lieuDit(m, VERS)] as const)
/** « dans Nidoo », « sur l'application » : partout pareil. */
const NIDOO = new RegExp(`[\\s,]+(?:dans|sur|avec|via|de)\\s+(?:l’appli(?:cation)?(?:\\s+(?:${NOM_ENTENDU}))?|${NOM_ENTENDU})${FIN}[\\s,:]*`, 'i')
/** « … le 3 janvier Nidou » : le nom seul, au bout. */
const NOM_SEUL = /[\s,]+(?:nidoo|nidoux?|niloo)$/i
const LISTE = new RegExp(`[\\s,]+(?:dans|sur|[àa])\\s+(?:la|ma|notre)\\s+liste$`, 'i')

const net = (t: string) => t.replace(/[ʼ']/g, '’').replace(/rendez vous(?=\s|$)/gi, 'rendez-vous').replace(/\s+/g, ' ').trim().replace(/[\s.,;:!?]+$/, '').replace(/^[\s.,;:!?]+/, '')

/** « Est-ce que tu peux dire à la famille que… » → « dire à la famille que… » : la politesse seule, le reste mot pour mot. */
export function sansPolitesse(brut: string): string {
  let t = net(brut)
  for (let i = 0; i < 4; i++) {
    const avant = t
    t = net(t.replace(AVANT, '').replace(PEUX, ''))
    if (t === avant) break
  }
  return t
}

/**
 * Enlève la demande. `range` : on sait déjà que ce n'est pas une tâche, donc « mettre », « prévoir », « noter » sont toujours
 * une façon de demander (« prévoir des lasagnes samedi »).
 */
export function sansDemande(brut: string, range = false): Demande {
  let t = net(brut)
  let ou: Rangement | null = null
  const debut = sansPolitesse(t)
  const parVerbe = (x: string) => V_AJOUTE.test(x) || V_RANGE.test(x)
  const verbe = parVerbe(debut) || parVerbe(debut.replace(VEUX, ''))
  // où ça va, dit n'importe où dans la phrase (« dans mon agenda demain à 14 h »)
  for (const [r, m] of verbe ? [...DANS, ...AUX] : DANS) {
    const x = m.exec(t)
    if (!x) continue
    ou = r
    t = net(`${t.slice(0, x.index)} ${t.slice(x.index + x[0].length)}`)
    break
  }
  const liste = verbe && LISTE.test(t)
  let demande = false
  for (let tour = 0; tour < 8; tour++) {
    const avant = t
    t = net(t.replace(AVANT, '').replace(APRES, '').replace(NIDOO, ' ').replace(NOM_SEUL, '').replace(LISTE, ''))
    const p = PEUX.exec(t)
    if (p && p[0].length < t.length + 1) {
      demande = true
      // « tu peux m'acheter du lait » : acheter du lait
      t = net(t.slice(p[0].length).replace(/^(?:(?:me|nous)\s+|m’)(?=r?achet|r?ach[èe]t|pren|fixer|trouver|commander|r[ée]server|appeler)/i, ''))
    }
    const v = VEUX.exec(t)
    if (v && (V_AJOUTE.test(t.slice(v[0].length)) || V_RANGE.test(t.slice(v[0].length)))) {
      const suite = t.slice(v[0].length)
      const m = (V_AJOUTE.exec(suite) ?? V_RANGE.exec(suite))!
      // « il faut noter les devoirs » reste à faire ; « je voudrais noter un rendez-vous » est une demande
      if (V_AJOUTE.test(suite) || range || ou || CHOSE.test(suite.slice(m[0].length)) || /^(?:j’aimerais|je voudrais|je veux|je souhait)/i.test(v[0])) (demande = true, t = suite)
    }
    const a = V_AJOUTE.exec(t)
    if (a) t = net(t.slice(a[0].length))
    else {
      const m = V_RANGE.exec(t)
      const sur = !!ou || liste || V_RANGE_MOI.test(t) || (!!m && CHOSE.test(t.slice(m[0].length)))
      if (m && !MAISON.test(t) && (sur || !V_RANGE_OU.test(t) && (range || demande && !/^pr[ée]vo/i.test(m[0]) || V_ORDRE.test(t)))) t = net(t.slice(m[0].length))
    }
    if (t === avant) break
  }
  return { texte: t, ou }
}

/** Pour un champ qu'on dicte : le texte tel quel, ou la chose seule quand on l'a demandée comme à quelqu'un. */
export function dicteNette(t: string, range = false): string {
  const nu = sansDemande(t, range).texte
  if (nu.length >= net(t).length) return t
  const x = range ? nu.replace(/^(?:une? |le |la |l’|mon |ma )/i, '') : nu
  return x && x[0].toLocaleUpperCase('fr-FR') + x.slice(1)
}
