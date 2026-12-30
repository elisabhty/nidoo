// Les verbes de la cuisine, sous toutes leurs formes : « j'ai mis », « on vient ajouter », « vous allez verser » → « Mets », « Ajoute », « Verse ».
import { plat } from './texte'

const EN_ER = `ajouter mélanger verser couper éplucher peler émincer hacher râper presser écraser mixer fouetter incorporer déposer disposer placer poser étaler dérouler rouler plier replier badigeonner
saupoudrer parsemer assaisonner saler poivrer sucrer arroser napper enfourner préchauffer chauffer réchauffer griller dorer gratiner mijoter égoutter rincer laver sécher essuyer enlever retirer réserver laisser reposer congeler décongeler
démouler découper tailler trancher dresser décorer glisser piquer percer séparer casser monter tamiser peser transvaser transférer beurrer huiler fariner chemiser tapisser façonner former malaxer masser mouler tremper plonger enrober paner
rissoler poêler colorer caraméliser déglacer flamber infuser filtrer passer remuer touiller secouer émietter effilocher déchirer concasser broyer torréfier toaster tartiner superposer empiler lisser égaliser tasser écosser dénoyauter épépiner
évider creuser ciseler effeuiller mariner refermer fermer souder retourner vider compléter terminer continuer augmenter baisser allumer programmer lancer diluer délayer rajouter zester gratter goûter ajuster rectifier diviser doser scotcher
imbiber sceller ficeler préparer prélever récupérer ôter réfrigérer renverser écumer blanchir_ clarifier inciser entailler masquer pocher braiser snacker saisir_ vérifier surveiller recommencer répéter renouveler hydrater dégazer enrouler chevaucher abaisser lustrer humidifier mouiller essorer frotter tresser torsader équeuter graisser nettoyer rafraîchir napper rassembler dessiner pincer rabattre_ sauter emballer envelopper filmer`.split(/\s+/).filter((v) => v && !v.endsWith('_'))
/** infinitif, impératif, puis les autres formes : présent (je/tu/il), nous, vous, ils, participe. */
const AUTRES: [string, string, string][] = [
  ['mettre', 'mets', 'mets met mettons mettez mettent mis mise'], ['remettre', 'remets', 'remets remet remettons remettez remettent remis'], ['prendre', 'prends', 'prends prend prenons prenez prennent pris'],
  ['faire', 'fais', 'fais fait faite faisons faites font'], ['sortir', 'sors', 'sors sort sortons sortez sortent sorti'], ['refaire', 'refais', 'refais refait refaites'], ['battre', 'bats', 'bats bat battons battez battent battu'], ['cuire', 'fais cuire', 'cuis cuit cuisons cuisez cuisent'], ['fondre', 'fais fondre', 'fonds fond fondez'],
  ['étendre', 'étends', 'étends étend étendez étendu'], ['couvrir', 'couvre', 'couvre couvres couvrons couvrez couvrent couvert'], ['recouvrir', 'recouvre', 'recouvre recouvres recouvrons recouvrez recouvrent recouvert'], ['ouvrir', 'ouvre', 'ouvre ouvres ouvrons ouvrez ouvert'],
  ['garnir', 'garnis', 'garnis garnit garnissons garnissez garnissent garni'], ['remplir', 'remplis', 'remplis remplit remplissons remplissez remplissent rempli'], ['farcir', 'farcis', 'farcis farcit farcissez farci'], ['servir', 'sers', 'sers sert servons servez servent servi'],
  ['pétrir', 'pétris', 'pétris pétrit pétrissons pétrissez pétri'], ['aplatir', 'aplatis', 'aplatis aplatit aplatissons aplatissez aplati'], ['répartir', 'répartis', 'répartis répartit répartissons répartissez réparti'], ['saisir', 'saisis', 'saisis saisit saisissez saisi'],
  ['réduire', 'fais réduire', 'réduis réduit réduisez'], ['bouillir', 'fais bouillir', 'bouillez bouilli'], ['frire', 'fais frire', 'fris frit frisez'], ['éteindre', 'éteins', 'éteins éteint éteignez'], ['dissoudre', 'dissous', 'dissous dissout'], ['finir', 'finis', 'finis finit finissons finissez fini'],
  ['attendre', 'attends', 'attends attend attendons attendez attendu'], ['tordre', 'tords', 'tords tord tordez'], ['détendre', 'détends', 'détends détend détendez détendu'], ['blanchir', 'fais blanchir', 'blanchis blanchissez'], ['épaissir', 'fais épaissir', 'épaissis'], ['refroidir', 'fais refroidir', 'refroidissez'], ['rôtir', 'fais rôtir', 'rôtis rôtissez rôti'],
  ['revenir', 'fais revenir', ''],
]
export type Forme = { inf: string; tu: string; forme: 'present' | 'infinitif' | 'participe' }
const FORMES = new Map<string, Forme>()
const mettre = (k: string, f: Forme) => { const p = plat(k); if (!FORMES.has(p)) FORMES.set(p, f) }
for (const inf of EN_ER) {
  const r = inf.slice(0, -2), nous = /g$/.test(r) ? `${r}eons` : /c$/.test(r) ? `${r.slice(0, -1)}çons` : `${r}ons`
  // « peler » → « pèle », « essuyer » → « essuie », « découper » → « découpe »
  const muet = /(?:^|[^e])e[lmpsv]$/.test(plat(r)) && !/ell$/.test(r) ? r.replace(/e([lmpsv])$/, 'è$1') : r.replace(/([ou])y$/, '$1i').replace(/é([lmnprtcg]{1,2})$/, 'è$1')
  const tu = `${muet}e`
  mettre(inf, { inf, tu, forme: 'infinitif' })
  for (const k of [tu, `${muet}es`, `${muet}ent`, nous, `${r}ez`]) mettre(k, { inf, tu, forme: 'present' })
  for (const k of [`${r}é`, `${r}ée`, `${r}és`, `${r}ées`]) if (!FORMES.has(plat(k)) || plat(k) !== plat(tu)) FORMES.set(`*${plat(k)}`, { inf, tu, forme: 'participe' })
}
for (const [inf, tu, autres] of AUTRES) {
  mettre(inf, { inf, tu, forme: 'infinitif' })
  for (const k of autres.split(' ').filter(Boolean)) { mettre(k, { inf, tu, forme: 'present' }); FORMES.set(`*${plat(k)}`, { inf, tu, forme: 'participe' }) }
}
/** Le verbe de cuisine que dit ce mot, ou null. `apresAvoir` : « j'ai coupé » (un participe seul est un adjectif : « oignon coupé »). */
export function verbeDe(mot: string, apresAvoir = false): Forme | null {
  const p = plat(mot).replace(/-(?:le|la|les|en|y|moi)$/, '')
  if (apresAvoir) return FORMES.get(`*${p}`) ?? null
  // « râpé » s'écrit sans accent comme « râpe » : l'accent final dit que c'est un participe
  if (/[éè]e?s?$/i.test(mot) && !/ès$/.test(mot)) return null
  return FORMES.get(p) ?? null
}
export const estInfinitif = (mot: string) => /(?:er|ir|re)$/i.test(mot)
/** Les gestes bien écrits, avec leurs accents : « prechauffez » → « préchauffez ». */
export const gestesAccentues = (): string[] => [...EN_ER.flatMap((v) => { const f = FORMES.get(plat(v))!; return [v, `${v.slice(0, -2)}ez`, f.tu, `${v.slice(0, -2)}é`] }), ...AUTRES.flatMap(([i, t]) => [i, ...t.split(' ')])]
