// « Chez qui dort Tom ce soir ? », « Qui veille cette nuit ? », « Combien on a dépensé ce mois-ci ? », « Note un biberon » (Elisa,
// 28 déc. : l'audit de Siri, « avec toutes les fonctionnalités de Nidoo »). Avant, ces phrases créaient un rendez-vous « Chez qui dort
// Tom » ou une course « Dépense de 35 euros ». Les réponses sont celles des pages et des widgets (lib/garde.ts, lib/nuits.ts,
// lib/budget.ts), sur ce que le serveur donne déjà aux widgets de cette personne : un planning ou un budget qu'elle ne voit pas dans
// l'appli, Siri ne le voit pas non plus. Pur, comme siriDemande.ts.
import { ecart, nuit, ouEnEst, plus, type Cote, type Echange, type Garde, type Rythme, type Vacance } from './garde'
import { aLHeureDe, etatNuit, heureDe, ilYA, nomCote, pourLaReleve, reglageDuMoment, sansTour, type Changement as HeuresChangees, type GenreReveil, type ReglageNuits, type Reveil } from './nuits'
import { mlEcrits } from './biberons'
import { POSTES, posteDe, type Poste } from './budget'
import { affiner } from './postes'
import { prix } from './devise'
import { plat } from './orthographe'
import { deISO, jourDit, jourISO, JOURS, liste, majuscule } from './siriDire'
import { lirePrix } from './devise'

/** Ce que l'iPhone doit relire en plus de la maison : les fonctions du serveur que les widgets utilisent déjà. */
export type SourceSiri = 'widget_deux' | 'widget_nuits' | 'widget_budgets'
export type DeuxSiri = { enfants: { id: string; n: string; cote: Cote; decide?: boolean; autre: string; rythme?: Rythme | null; vacances?: { debut: string; fin: string }[]; echanges?: Echange[] }[] }
export type NuitsSiri = { moi: string; bebes: { id: string; n: string; debut: number; releve: number; fin: number; premier: string; ref: string; repas: ReglageNuits['repas']; fuseau?: string | null; parents: { id: string; n: string; la: boolean }[]; apart?: Record<string, [string, string]>; autres?: { id: string; n: string }[]; changements?: { at: string; debut: number; releve: number; fin: number }[]; reveils?: { id: string; k: GenreReveil; c?: 'g' | 'd' | null; at: string; de: string }[] }[] }
export type BudgetsSiri = { jour: string; devise: string; budgets: { id: string; n: string | null; m: number | null; mois: boolean; d: number; p?: { k: Poste; t: number }[]; l?: { ou: string; k: Poste; t: number; j: string } | null }[] }
/** Un appel que l'iPhone fait lui-même (seulement ceux qu'il connaît : SiriListe.swift) ; « UUID » : il choisit l'identifiant. */
export type AppelSiri = { fonction: 'widget_nuit_noter'; args: Record<string, string | null> }
export type ReponseMaison = { emoji: string; titre: string; detail: string; dit: string; appels?: AppelSiri[] }
type Periode = { jours: string[]; dite: string } | null
type Qui = { now: Date; moi: string; nom: (id: string) => string | null; periode: (t: string) => Periode; /** « 3 h 10 », dit dans la phrase */ heure: (t: string) => string | null }

const r = (emoji: string, titre: string, detail: string, dit: string, appels?: AppelSiri[]): ReponseMaison => ({ emoji, titre, detail, dit, ...(appels ? { appels } : {}) })

// ───────── De quoi parle-t-on ? (`t` : sans accents ni apostrophes, comme lib/siriDemande.ts) ─────────

const GARDE = /\bchez qui\b(?!.*\b(?:mange|dine|dejeune|va|vont|part)\b)|\bou (?:dort|dorment)\b|\b(?:dort|dorment) ou\b|\bqui a (?:la garde|les? (?:petite?s?|enfants?))\b|\bgarde alternee\b|\b(?:changement|change) de maison\b|\bprochain (?:relais|changement|echange)\b|\bcombien de (?:nuits?|dodos?|jours?) avant (?:de )?(?:retrouver|revoir|recuperer|d etre|qu)|\bquand (?:est ce qu(?:e|on)?|on|je) ?(?:je |on )?(?:recupere|retrouve|revoi[st]|rend)\b/
const NUITS = /\bqui (?:veille|se leve|est de garde|commence la nuit|prend la (?:premiere |deuxieme |seconde )?(?:garde|nuit)|fait la nuit|s occupe de la nuit)\b|\bmon (?:prochain )?tour\b(?! de)|\b(?:a qui le tour|c est a qui le tour)\b|\bderni(?:er|ere) (?:tetee|biberon|couche)\b|\b(?:tetee|tete|biberon)\b.*\b(?:quand|heure|depuis)\b|\b(?:quand|heure|depuis)\b.*\b(?:tetee|tete|biberon)\b|\bquel sein\b|\bquel cote\b(?=$|.*\b(?:tete|tetee|sein|donne|commence)\b)/
const BUDGET = /\bbudgets?\b|\bdepens(?:e|es|ee|ees|er)\b|\bcombien\b.*\b(?:a|ai|avons|avez|ont)\b.*\b(?:coute|paye|debourse)\b/
/** « Note un biberon de 120 ml », « Lou a tété à gauche », « j'ai changé la couche ». Une course (« un paquet de couches ») n'en est pas une. */
const REVEIL = /^(?:(?:note[rz]?|marque[rz]?|enregistre[rz]?|ajoute[rz]?|rajoute[rz]?) (?:une? |la |le |son |sa )?|(?:(?:il|elle|bebe|le petit|la petite|[a-z]+) )?(?:a|vient de|vient d) (?:bu |boire |pris |prendre |avoir |eu )?(?:une? |le |la |son |sa )?|(?:j ai|on a) (?:donne |change |fait )(?:une? |le |la |son |sa )?)(biberon|tetee|teter|tete|sein|couche)\b(.*)$/

export function sourceDe(t: string, enfants: readonly string[]): SourceSiri | null {
  if (NUITS.test(t)) return 'widget_nuits'
  if (GARDE.test(t) || (/\b(?:qui (?:a|garde|recupere)|ou est|quand (?:rentre|revient|part|est ce que))\b/.test(t) && /\b(?:la garde|week end|chez (?:son|sa|papa|maman))\b/.test(t) && enfants.some((n) => t.includes(plat(n))))) return 'widget_deux'
  return BUDGET.test(t) ? 'widget_budgets' : null
}

/** Un repas ou une couche du bébé à noter maintenant (ou à l'heure dite). */
export function reveilDit(t: string): { kind: GenreReveil; cote: 'g' | 'd' | null; ml: number | null; /** « 120 millilitres », « 4 onces » : comme on l'a dit */ combien: string } | null {
  const m = REVEIL.exec(t)
  // (« une couche de peinture », « il a la tête qui tourne »)
  if (!m || !/^(?: (?:a|vers|il y a|de \d.*|de lait|pour|cote|sein|du (?:cote|sein|biberon)|gauche|droite?|maintenant|ce matin|cette nuit|hier|tout a l heure|\d+)(?: .*)?)?$/.test(m[2]) || (m[1] === 'tete' && /\b(?:la|une|sa|le) tete\b/.test(t))) return null
  if (/\b(?:courses|liste|paquets?|acheter|achats?)\b/.test(t)) return null
  const kind: GenreReveil = m[1] === 'biberon' ? 'biberon' : m[1] === 'couche' ? 'couche' : 'tetee'
  const ml = /(\d{1,3}) ?(?:ml|millilitres?|cc)\b/.exec(m[2]), cl = /(\d{1,2}) ?(?:cl|centilitres?)\b/.exec(m[2])
  // « 4 onces », « 3,5 oz », « 3 onces et demie » : gardées en millilitres, comme les autres (lib/biberons.ts)
  const oz = /\b(\d{1,2}|une)(?:[.,](\d))? ?(?:oz|onces?)\b( et demie?)?/.exec(m[2])
  const onces = oz ? `${oz[1] === 'une' ? 1 : Number(oz[1])}.${oz[3] ? 5 : oz[2] ?? 0}` : ''
  const volume = kind !== 'biberon' ? null : mlEcrits(oz ? onces : ml ? ml[1] : cl ? String(Number(cl[1]) * 10) : '', oz ? 'oz' : 'ml')
  // « ajoute un biberon » : à acheter, sauf s'il est rempli
  if (/^r?ajoute/.test(t) && kind !== 'tetee' && !ml && !cl && !oz) return null
  return { kind, cote: kind !== 'tetee' ? null : /\bgauche\b/.test(m[2]) ? 'g' : /\bdroite?\b/.test(m[2]) ? 'd' : null, ml: volume, combien: !volume ? '' : oz ? `${Number(onces).toString().replace('.', ',')} once${Number(onces) >= 2 ? 's' : ''}` : `${volume} millilitre${volume > 1 ? 's' : ''}` }
}

// ───────── Une dépense ─────────

const MOTS_POSTES: [Poste, RegExp][] = [
  ['courses', /\b(?:courses|supermarche|marche|boulangerie|alimentation|nourriture)\b/], ['logement', /\b(?:loyer|logement|electricite|eau|gaz|internet|assurance|maison)\b/],
  ['enfants', /\b(?:enfants?|cantine|creche|nounou|ecole|couches)\b/], ['transports', /\b(?:essence|transports?|train|taxi|parking|peage|metro|voiture|billets?)\b/],
  ['sante', /\b(?:pharmacie|sante|medecin|dentiste|mutuelle)\b/], ['sorties', /\b(?:resto|restaurant|cinema|sorties?|vacances|loisirs?)\b/], ['cadeaux', /\bcadeaux?\b/],
]
/** Le grand genre, puis lequel exactement : « 40 € d'essence » est du carburant, « 60 € chez Zara » du shopping. */
const posteParle = (t: string): Poste | null => { const T = t.toUpperCase(), g = MOTS_POSTES.find(([, x]) => x.test(t))?.[0] ?? null; return affiner(g, T, T) ?? POSTES.find((p) => new RegExp(`\\b${plat(p.nom)}s?\\b`).test(t) && p.k !== 'autres')?.k ?? null }
export type DepenseDite = { ou: string; total: number; poste: Poste }
/** « Note une dépense de 35 euros pour les courses », « j'ai dépensé 12,50 € chez Lidl » ; null : pas une dépense, ou pas de montant. */
export function depenseDite(dite: string): DepenseDite | null {
  const t = dite.replace(/’/g, '\'').replace(/\s+/g, ' ').trim(), p = plat(t)
  if (!/\bdepens|\bpaye\b/.test(p) || /^(?:combien|quel|qu )/.test(p)) return null
  const m = /(\d[\d\s]*(?:[.,]\d{1,2})?)\s*(?:€|euros?|dollars?|\$|£|livres?|francs?|chf|cad)(?:\s*(\d{1,2})(?=\s|$))?/i.exec(t)
  if (!m) return null
  const total = lirePrix(`${m[1].replace(/\s/g, '')}${m[2] ? `,${m[2].padStart(2, '0')}` : ''}`)
  if (!total) return null
  const apres = /\s(?:chez|[àa]|au|aux|pour|en|dans)\s+(?:l'|le\s|la\s|les\s|du\s|des\s|mes\s|mon\s|ma\s)?(.+)$/i.exec(t.slice(m.index + m[0].length))
  const nom = (apres?.[1] ?? '').replace(/\s+(?:dans|sur)\s+(?:le|notre|mon)\s+budget.*$/i, '').trim()
  const poste = posteParle(plat(nom || t)) ?? 'autres'
  return { ou: majuscule(nom).slice(0, 60) || posteDe(poste).nom, total, poste }
}

// ───────── La garde ─────────

const soir = (j: string, now: Date) => { const d = jourDit(j, now); return d === 'aujourd’hui' ? 'ce soir' : d }
/** « Papa », « ma sœur » → chez Papa ; ma maison : « à la maison ». */
const chez = (c: Cote, e: DeuxSiri['enfants'][number]) => (c === e.cote ? 'à la maison' : `chez ${e.autre}`)

export function repondreGarde(t: string, d: DeuxSiri | null | undefined, q: Qui): ReponseMaison {
  const tous = (d?.enfants ?? []).filter((e) => e.rythme)
  if (!tous.length) return r('🏡', 'Pas de planning', '', 'Je ne vois pas de planning de garde ici. S’il y en a un, il n’est peut-être pas partagé avec toi.')
  const nommes = tous.filter((e) => new RegExp(`(?:^| )${plat(e.n)}(?: |$)`).test(t)), l = nommes.length ? nommes : tous
  const g = (e: (typeof l)[number]): Garde => ({ rythme: e.rythme!, vacances: (e.vacances ?? []).map((v): Vacance => ({ nom: '', ...v })), echanges: e.echanges ?? [] })
  const auj = jourISO(q.now)
  // ceux qui suivent le même planning se disent ensemble
  const groupes = l.reduce<{ e: (typeof l)[number]; noms: string[] }[]>((s, e) => {
    const meme = s.find((x) => x.e.autre === e.autre && Array.from({ length: 21 }, (_, i) => plus(auj, i)).every((j) => nuit(g(x.e), j) === nuit(g(e), j)))
    if (meme) meme.noms.push(e.n)
    else s.push({ e, noms: [e.n] })
    return s
  }, [])
  const dire = (f: (x: { e: (typeof l)[number]; noms: string[] }) => string) => groupes.map(f).join(' ')
  const dort = (n: string[]) => `${liste(n)} ${n.length > 1 ? 'dorment' : 'dort'}`
  if (/\bcombien de (?:nuits?|dodos?|jours?)\b/.test(t)) {
    return r('🌙', liste(l.map((e) => e.n)), '', dire(({ e, noms }) => {
      // « avant de retrouver Maman » : elle, ou l'autre maison ; sinon, la prochaine fois que ça change
      const autre = new RegExp(`(?:^| )${plat(e.autre)}(?: |$)`).test(t), ici = /\b(?:maison|moi|me)\b/.test(t) || (!autre && /\b(?:papa|maman|mon pere|ma mere)\b/.test(t))
      const vers: Cote = autre ? (e.cote === 'a' ? 'b' : 'a') : ici ? e.cote : nuit(g(e), auj) === 'a' ? 'b' : 'a'
      const n = Array.from({ length: 60 }, (_, i) => i).find((i) => nuit(g(e), plus(auj, i)) === vers)
      if (n === undefined) return `Je ne vois pas de nuit ${chez(vers, e)} dans les deux mois qui viennent.`
      return n === 0 ? `${majuscule(dort(noms))} déjà ${chez(vers, e)} ce soir.` : `Encore ${n} nuit${n > 1 ? 's' : ''} : ${dort(noms)} ${chez(vers, e)} ${soir(plus(auj, n), q.now)}.`
    }))
  }
  if (/\b(?:changement|change|relais|echange|recupere|retrouve|rend|rentre|revient|part|revoi[st])\b/.test(t)) {
    return r('🔁', liste(l.map((e) => e.n)), 'Prochain changement', dire(({ e, noms }) => {
      const p = ouEnEst(g(e), q.now).prochain
      if (!p) return `Rien ne change bientôt pour ${liste(noms)}.`
      const h = p.heure.replace(/^0/, '').replace(':00', '\u00a0h').replace(':', '\u00a0h\u00a0')
      return `Le prochain changement, c’est ${jourDit(p.jour, q.now)} à ${h}${p.lieu === 'ecole' ? ', à la sortie de l’école' : ''} : ${liste(noms)} ${noms.length > 1 ? 'vont' : 'va'} ${chez(p.vers, e)}.`
    }))
  }
  const p = q.periode(t), jours = p?.jours ?? [auj]
  return r('🏡', liste(l.map((e) => e.n)), '', dire(({ e, noms }) => {
    if (jours.length === 1) return `${majuscule(soir(jours[0], q.now))}, ${dort(noms)} ${chez(nuit(g(e), jours[0]), e)}.`
    // les nuits qui se suivent dans la même maison ensemble
    const s = jours.reduce<{ c: Cote; j: string[] }[]>((x, j) => { const c = nuit(g(e), j), der = x[x.length - 1]; if (der?.c === c) der.j.push(j); else x.push({ c, j: [j] }); return x }, [])
    if (s.length === 1) return `${majuscule(p!.dite)}, ${dort(noms)} ${chez(s[0].c, e)}.`
    const jour = (j: string) => (ecart(auj, j) < 2 ? soir(j, q.now) : JOURS[deISO(j).getDay()])
    return `${majuscule(p!.dite)}, ${dort(noms)} ${liste(s.map((x) => `${chez(x.c, e)} ${x.j.length > 2 ? `de ${jour(x.j[0])} à ${jour(x.j[x.j.length - 1])}` : liste(x.j.map(jour))}`))}.`
  }))
}

// ───────── Les nuits du bébé ─────────

export function repondreNuits(t: string, d: NuitsSiri | null | undefined, q: Qui): ReponseMaison {
  const l = d?.bebes ?? [], b = l.find((x) => new RegExp(`(?:^| )${plat(x.n)}(?: |$)`).test(t)) ?? l[0]
  if (!b) return r('🌙', 'Pas de nuits partagées', '', 'Je ne vois pas de nuits de bébé ici : elles ne sont visibles que par ses deux parents.')
  const base: ReglageNuits = { bebe_id: b.id, family_id: '', parents: b.parents.filter((p) => p.la && p.id).map((p) => p.id), debut: b.debut, releve: b.releve, fin: b.fin, premier: b.premier, ref: b.ref, repas: b.repas, allaite: null, fuseau: b.fuseau ?? null, apart: b.apart ?? null } as ReglageNuits
  const avant = (b.changements ?? []).map((c, i) => ({ id: String(i), bebe_id: b.id, par: null, at: c.at, avant: { ...base, debut: c.debut, releve: c.releve, fin: c.fin }, apres: base })) as unknown as HeuresChangees[]
  // les heures sont celles de là où dort le bébé
  const now = aLHeureDe(q.now, b.fuseau), v = reglageDuMoment(base, avant, now), e = etatNuit(v, now)
  const nom = (id: string) => (id === q.moi ? 'toi' : [...b.parents, ...(b.autres ?? [])].find((p) => p.id === id)?.n || q.nom(id) || 'l’autre parent')
  if (/\b(?:dernier|derniere|depuis|cote|sein)\b|\b(?:quand|heure)\b.*\b(?:tetee|tete|biberon|mange|bu)\b/.test(t)) {
    const x = pourLaReleve((b.reveils ?? []).map((y): Reveil => ({ id: y.id, family_id: '', bebe_id: b.id, member_id: y.de, kind: y.k, cote: y.c ?? null, at: y.at }) as Reveil), b.id, q.now)
    const c = /\bcouche\b/.test(t) ? x.couche : x.repas
    if (!c) return r('🍼', b.n, 'Rien de noté', `Rien de noté ces dernières heures pour ${b.n}.`)
    const quoi = c.kind === 'biberon' ? 'Le dernier biberon' : c.kind === 'couche' ? 'La dernière couche' : 'La dernière tétée'
    const suite = c.kind === 'tetee' && x.coteSuivant ? ` La prochaine, c’est côté ${nomCote(x.coteSuivant)}.` : ''
    return r('🍼', b.n, `${heureDe(aLHeureDe(new Date(c.at), b.fuseau))}`, `${quoi} de ${b.n}, c’était à ${heureDe(aLHeureDe(new Date(c.at), b.fuseau))}, ${ilYA(c.at, q.now)}.${suite}`)
  }
  if (sansTour(base, e.cle)) return r('🌙', b.n, '', `Cette nuit, c’est ${nom(base.parents[0] ?? q.moi)}.`)
  const de = heureDe(e.debut), re = heureDe(e.releve), a = heureDe(e.fin)
  if (e.entiere) return r('🌙', b.n, `Jusqu’à ${a}`, `Cette nuit, c’est ${nom(e.premier)}, jusqu’à ${a}.`)
  if (/\bmon (?:prochain )?tour\b/.test(t)) {
    const premier = e.premier === q.moi
    if (!premier && e.second !== q.moi) return r('🌙', 'Ton tour', 'Pas cette nuit', `Tu te reposes cette nuit : c’est ${nom(e.premier)} jusqu’à ${re}, puis ${nom(e.second)}.`)
    if (e.enCours && e.garde === q.moi) return r('🌙', 'Ton tour', `Jusqu’à ${premier ? re : a}`, `C’est ton tour maintenant, jusqu’à ${premier ? re : a}.`)
    return r('🌙', 'Ton tour', premier ? `De ${de} à ${re}` : `De ${re} à ${a}`, e.enCours && premier ? `Tu as déjà fait ton tour cette nuit. ${majuscule(nom(e.second))} prend jusqu’à ${a}.` : `Ton tour, c’est de ${premier ? de : re} à ${premier ? re : a}.`)
  }
  if (e.enCours) return r('🌙', b.n, `Jusqu’à ${e.avantReleve ? re : a}`, `En ce moment, c’est ${nom(e.garde!)}, jusqu’à ${e.avantReleve ? re : a}.${e.avantReleve ? ` Ensuite, c’est ${nom(e.second)}.` : ''}`)
  return r('🌙', b.n, `Relève à ${re}`, `Cette nuit, c’est ${nom(e.premier)} de ${de} à ${re}, puis ${nom(e.second)} jusqu’à ${a}.`)
}

const REVEILS: Record<GenreReveil, string> = { biberon: 'un biberon', tetee: 'une tétée', couche: 'une couche', calin: 'un câlin', reveil: 'un réveil', rendormi: 'un retour au sommeil' }
export function noterReveil(x: NonNullable<ReturnType<typeof reveilDit>>, t: string, d: NuitsSiri | null | undefined, q: Qui): ReponseMaison {
  const l = d?.bebes ?? [], nommes = l.filter((b) => new RegExp(`(?:^| )${plat(b.n)}(?: |$)`).test(t)), b = nommes[0] ?? (l.length === 1 ? l[0] : null)
  if (!l.length) return r('🍼', 'Rien n’a changé', '', 'Je ne vois pas de nuits de bébé ici : elles ne sont visibles que par ses deux parents.')
  if (!b) return r('🍼', 'Rien n’a changé', '', `C’est pour ${l.map((y) => y.n).join(' ou ')} ? Redis-le avec son prénom.`)
  // « à 3 h 10 » : la dernière fois qu'il était cette heure-là
  const h = q.heure(t), at = new Date(q.now)
  if (h) { at.setHours(Number(h.slice(0, 2)), Number(h.slice(3)), 0, 0); if (at.getTime() > q.now.getTime() + 5 * 6e4) at.setDate(at.getDate() - 1) }
  const cote = x.cote ? `, côté ${nomCote(x.cote)}` : ''
  return r('🍼', b.n, majuscule(REVEILS[x.kind]), `C’est noté pour ${b.n} : ${REVEILS[x.kind]}${x.combien ? ` de ${x.combien}` : ''}${cote}, à ${heureDe(aLHeureDe(at, b.fuseau))}.`,
    [{ fonction: 'widget_nuit_noter', args: { p_id: 'UUID', p_bebe: b.id, p_kind: x.kind, p_cote: x.cote, p_at: at.toISOString(), ...(x.ml ? { p_ml: String(x.ml) } : {}) } }])
}

// ───────── Le budget ─────────

export function repondreBudget(t: string, d: BudgetsSiri | null | undefined, q: Qui): ReponseMaison {
  const l = d?.budgets ?? []
  if (!d || !l.length) return r('💶', 'Pas de budget', '', 'Je ne vois pas de budget ici. S’il y en a un, il n’est peut-être pas partagé avec toi.')
  const euros = (c: number) => prix(c, c % 100 === 0, d.devise)
  const nomme = l.find((b) => b.n && new RegExp(`(?:^| )${plat(b.n)}(?: |$)`).test(t)), b = nomme ?? l.find((x) => x.id === 'maison') ?? l[0]
  const titre = b.n ?? 'Budget de la maison', quand = b.mois ? 'Ce mois-ci' : 'En tout'
  const ailleurs = b.mois && /\b(?:mois dernier|mois passe|semaine|hier|annee|aujourd hui)\b|\ben (?:janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b/.test(t) ? 'Ici, je ne connais que le mois en cours. ' : ''
  if (/\bderniere depense\b/.test(t)) return b.l ? r('💶', b.l.ou, euros(b.l.t), `La dernière dépense, c’est ${euros(b.l.t)}, ${b.l.ou}, ${jourDit(b.l.j, q.now)}.`) : r('💶', titre, '', 'Aucune dépense n’est notée.')
  // « … pour les courses » : cette catégorie seulement
  const poste = nomme ? undefined : posteParle(t.replace(/\b(?:de|a) la maison\b/, '')) ?? undefined
  if (poste) {
    const p = (b.p ?? []).find((x) => x.k === poste), nom = POSTES.find((x) => x.k === poste)!.nom
    return p ? r('💶', nom, euros(p.t), `${ailleurs}${quand}, pour « ${nom} » : ${euros(p.t)}.`) : r('💶', nom, '', `${ailleurs}« ${nom} » n’est pas dans vos quatre plus grosses dépenses : le détail est dans Nidoo.`)
  }
  const reste = b.m ? b.m - b.d : null
  const suite = reste === null ? '' : reste >= 0 ? ` Il reste ${euros(reste)} sur ${euros(b.m!)}.` : ` C’est ${euros(-reste)} de plus que prévu.`
  return r('💶', titre, reste === null ? euros(b.d) : reste >= 0 ? `Il reste ${euros(reste)}` : `Dépassé de ${euros(-reste)}`, `${ailleurs}${quand}, vous avez dépensé ${euros(b.d)}${nomme ? ` pour « ${b.n} »` : ''}.${suite}`)
}
