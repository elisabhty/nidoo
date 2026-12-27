import type { FamEvent } from './types'

// Les fêtes que l'agenda de l'iPhone apporte (Elisa, 27 déc. : « l'agenda synchronisé fait des dégâts »). Son calendrier « Jours fériés »
// en avait envoyé sept d'un coup, rangées comme des rendez-vous de toute la maison : elles prenaient les trois places de l'accueil,
// avec le même réveil. Une fête n'est pas un rendez-vous : personne n'y est attendu, elle n'a ni heure ni lieu. On la reconnaît à son
// nom, dans les six langues de Nidoo (les noms d'Apple, de Google et d'Outlook), et elle se montre en petit, avec son image à elle.
//
// « Jour de l'An chez Mamie », ou une fête à laquelle on a mis une heure, un lieu, une note ou des proches : c'est un vrai rendez-vous.

const FETES: [image: string, noms: string][] = [
  ['stickers/chapeau', 'saint sylvestre|st sylvestre|reveillon du nouvel an|reveillon de la saint sylvestre|new year s eve|nochevieja|fin de ano|vespera de ano novo|san silvestro|vigilia di capodanno|silvester'],
  ['stickers/ballons', 'jour de l an|nouvel an|premier de l an|new year s day|new year|ano nuevo|ano novo|capodanno|neujahr|neujahrstag|confraternizacao universal'],
  ['stickers/couronne', 'epiphanie|fete des rois|jour des rois|epiphany|reyes|dia de reyes|reyes magos|epifania del senor|epifania|dia de reis|befana|heilige drei konige|dreikonigstag'],
  ['stickers/soleil', 'chandeleur|candlemas|candelaria|candelora|maria lichtmess'],
  ['stickers/lunettes', 'mardi gras|lundi gras|shrove tuesday|martes de carnaval|lunes de carnaval|terca feira de carnaval|martedi grasso|faschingsdienstag|fastnacht|rosenmontag'],
  ['stickers/nuage', 'mercredi des cendres|ash wednesday|miercoles de ceniza|quarta feira de cinzas|mercoledi delle ceneri|aschermittwoch|ascension|jeudi de l ascension|ascension day|ascension del senor|ascensao|ascensione|christi himmelfahrt'],
  ['stickers/coeurs', 'saint valentin|st valentin|valentine s day|san valentin|dia de los enamorados|dia de sao valentim|dia dos namorados|san valentino|valentinstag'],
  ['stickers/fleurs', 'fete des grands meres|fete des meres|mother s day|dia de la madre|dia das maes|dia da mae|festa della mamma|muttertag|journee internationale des femmes|journee internationale des droits des femmes|international women s day|dia internacional de la mujer|dia internacional da mulher|festa della donna|internationaler frauentag'],
  ['stickers/moustache', 'fete des peres|fete des grands peres|father s day|dia del padre|dia dos pais|dia do pai|festa del papa|vatertag'],
  ['pet-lapin', 'rameaux|dimanche des rameaux|palm sunday|domingo de ramos|domenica delle palme|palmsonntag|jeudi saint|maundy thursday|jueves santo|vendredi saint|good friday|viernes santo|sexta feira santa|paixao de cristo|venerdi santo|karfreitag|samedi saint|paques|dimanche de paques|easter|easter sunday|easter day|pascua|domingo de pascua|domingo de resurreccion|pascoa|domingo de pascoa|pasqua|domenica di pasqua|ostern|ostersonntag|lundi de paques|easter monday|lunes de pascua|segunda feira de pascoa|pasquetta|lunedi dell angelo|lunedi di pasqua|ostermontag'],
  ['stickers/soleil', 'heure d ete|passage a l heure d ete|debut de l heure d ete|daylight saving time begins|daylight saving time starts|british summer time begins|comienza el horario de verano|inicio del horario de verano|horario de verano|inicio do horario de verao|hora de verao|inizio ora legale|ora legale|inizio dell ora legale|beginn der sommerzeit|sommerzeit|sommerzeit beginnt|assomption|assomption de marie|assumption|assumption of mary|asuncion|asuncion de la virgen|assuncao de nossa senhora|assunzione|assunzione di maria|ferragosto|maria himmelfahrt|saint jean|saint jean baptiste'],
  ['stickers/lune', 'heure d hiver|passage a l heure d hiver|debut de l heure d hiver|fin de l heure d ete|daylight saving time ends|british summer time ends|termina el horario de verano|fin del horario de verano|horario de invierno|fim do horario de verao|hora de inverno|fine ora legale|fine dell ora legale|ora solare|ende der sommerzeit|sommerzeit endet|winterzeit|ramadan|debut du ramadan|premier jour du ramadan|ramadan begins|ramadan start|inicio del ramadan|aid el fitr|aid al fitr|eid al fitr|eid ul fitr|zuckerfest|aid el adha|aid al adha|aid el kebir|eid al adha|eid ul adha|opferfest|nouvel an musulman|nouvel an hegirien|islamic new year|muharram|achoura|ashura|mawlid|mouloud|laylat al qadr'],
  ['stickers/fleur', 'fete du travail|fete du muguet|1er mai|premier mai|labour day|labor day|early may bank holiday|international workers day|dia del trabajo|dia del trabajador|fiesta del trabajo|dia do trabalho|dia do trabalhador|festa del lavoro|festa dei lavoratori|tag der arbeit|maifeiertag|toussaint|all saints day|dia de todos los santos|todos los santos|dia de todos os santos|tutti i santi|ognissanti|allerheiligen|jour des morts|commemoration des defunts|all souls day|dia de muertos|dia de los muertos|finados|dia de finados'],
  ['stickers/etoile', 'victoire 1945|victoire de 1945|fete de la victoire|fete de la victoire 1945|8 mai|8 mai 1945|armistice|armistice 1918|armistice de 1918|11 novembre|veterans day|remembrance day|roch hachana|rosh hashanah|yom kippour|yom kippur|hanoucca|hanukkah|chanukah|pessah|passover|pourim|purim|souccot|sukkot|chavouot|shavuot'],
  ['stickers/papillon', 'pentecote|dimanche de pentecote|lundi de pentecote|pentecost|whit sunday|whit monday|pentecostes|lunes de pentecostes|pentecoste|lunedi di pentecoste|pfingsten|pfingstsonntag|pfingstmontag|spring bank holiday'],
  ['stickers/notes', 'fete de la musique|world music day'],
  ['picto-fete', '14 juillet|fete nationale|fete nationale francaise|bastille day|independence day|4th of july|fiesta nacional|fiesta nacional de espana|dia de la hispanidad|dia de la constitucion|dia da independencia|independencia do brasil|dia de portugal|dia da liberdade|festa della repubblica|festa della liberazione|anniversario della liberazione|tag der deutschen einheit|summer bank holiday'],
  ['citrouille', 'halloween|veille de la toussaint|thanksgiving|thanksgiving day'],
  ['stickers/cadeau-noel', 'reveillon de noel|veille de noel|christmas eve|nochebuena|vespera de natal|vigilia di natale|heiligabend|saint etienne|lendemain de noel|boxing day|st stephen s day|san esteban|santo stefano|zweiter weihnachtstag|2 weihnachtstag|2 weihnachtsfeiertag|saint nicolas|st nicolas|nikolaustag|nikolaus'],
  ['stickers/sapin', 'noel|jour de noel|christmas|christmas day|navidad|natividad del senor|natal|dia de natal|natale|weihnachten|weihnachtstag|erster weihnachtstag|1 weihnachtstag|1 weihnachtsfeiertag'],
  ['stickers/trefle', 'saint patrick|st patrick s day'],
  ['deco-lanterne', 'nouvel an chinois|nouvel an lunaire|chinese new year|lunar new year|ano nuevo chino|ano novo chines|capodanno cinese|chinesisches neujahr'],
]
const PAR_NOM = new Map(FETES.flatMap(([image, noms]) => noms.split('|').map((n) => [n, image] as const)))

/** « Lundi de Pâques (Alsace) », « L’Assomption », « Noël 2026 » : le nom nu. */
const nu = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()
  .replace(/ (?:20\d\d|jour ferie|ferie|holiday|bank holiday observed|observed|regional holiday)$/, '').replace(/^(?:le|la|les|l|the|el|los|las|il|o|a|der|die|das) (?=[a-z0-9]{3})/, '')
const vus = new Map<string, string | null>()

type Vu = Pick<FamEvent, 'title'> & Partial<Pick<FamEvent, 'all_day' | 'members' | 'lieu' | 'description' | 'visio' | 'ends_on' | 'starts_at' | 'kind'>>
/** L'image d'une fête du calendrier ; null : un rendez-vous de la maison. */
export function imageDeFete(e: Vu): string | null {
  if (!e.all_day || e.members?.length || e.lieu || e.description || e.visio || e.kind === 'anniversaire' || (e.ends_on && e.starts_at && e.ends_on > e.starts_at.slice(0, 10))) return null
  let image = vus.get(e.title)
  if (image === undefined) vus.set(e.title, (image = PAR_NOM.get(nu(e.title)) ?? PAR_NOM.get(nu(e.title.replace(/[’']/g, ' '))) ?? null))
  return image
}
export const estFete = (e: Vu) => !!imageDeFete(e)

/** Les fêtes où l'on n'a rien prévu. Une tâche, un album ou une liste d'envies relié à la fête : la maison s'en occupe, elle
 *  redevient un rendez-vous comme les autres. */
export function fetesDuCalendrier(s: { events: readonly FamEvent[]; items: readonly { event_id?: string | null }[]; folders: readonly { event_id?: string | null }[] }): Set<string> {
  const occupees = new Set([...s.items, ...s.folders].map((x) => x.event_id).filter(Boolean))
  return new Set(s.events.filter((e) => estFete(e) && !occupees.has(e.id)).map((e) => e.id))
}
