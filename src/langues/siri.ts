// Siri dans les autres langues (Elisa, 27 déc. : « Et Siri aussi »). Le cerveau (lib/siriCerveau.ts) lit le français : ce qui est dit
// en anglais, en espagnol, en portugais, en italien ou en allemand est d'abord remis dans ses mots à lui (« add milk to my grocery
// list » → « ajoute lait à ma liste de courses », « tomorrow at 3 pm » → « demain à 15 h »). Seul ce qui guide se traduit : le nom
// d'un rendez-vous ou d'une tâche reste dans la langue où il a été dit. La réponse, elle, se dit dans la langue de Siri côté iPhone
// (ios/App/Partage/Langue.swift). Pur : l'iPhone lit ceci sans page, comme le reste du cerveau.
import type { Langue } from './moteur'

type Autre = Exclude<Langue, 'fr'>
type Regle = [RegExp, string]
type Mots = {
  /** ce qu'on dit par politesse, enlevé */ poli: RegExp
  /** « dans Nidoo », à la fin */ appli: RegExp
  /** les phrases entières, dans l'ordre : la première qui va l'emporte */ phrases: Regle[]
  /** où ça va, et ce qui se dit partout dans la phrase */ partout: Regle[]
  jours: string[]; mois: string[]
  /** « one » … « twelve » */ nombres: string
  heures: (t: string, n: (x: string) => number | null) => string
  /** petits mots devant un nom */ article: RegExp
  /** « call the bank » : une chose à faire */ verbe: RegExp
}
const NIDOO = '(?:nidoo|nidou|niloo|nido|nidu|needoo|nidoh)'
/** « dentist at 3 » : sans rien d'autre, c'est l'après-midi (de 1 h à 6 h). */
const jour = (v: number) => (v >= 1 && v <= 6 ? v + 12 : v)
const h = (heure: number, min = 0) => `${heure % 24} h${min ? ` ${String(min).padStart(2, '0')}` : ''}`

const EN: Mots = {
  verbe: /^(?:call|phone|pay|book|clean|wash|vacuum|fix|repair|send|return|pick up|drop off|take out|take|bring|empty|water|feed|walk|mow|iron|fold|tidy|cook|bake|prepare|make|order|renew|cancel|sign|fill|print|check|find|schedule|email|text|mail|register|finish|do|change|sort|charge|get|wrap|write|reply|ask|help|meet|go)(?:\s|$)/i,
  poli: /^(?:(?:hey|ok|okay|hi)[ ,]+siri[ ,]+)?(?:please\s+|(?:can|could|would|will) you (?:please )?|i(?:’d| would) like you to |i want you to )|(?:,?\s+(?:please|thanks|thank you))+$/gi,
  appli: new RegExp(`\\s+(?:in|into|on|to|with|using|from)\\s+${NIDOO}$`, 'i'),
  phrases: [
    [/^what (?:do|does) (?:we|i) (?:have|need) to do\s*(.*)$/i, 'qu’est-ce que je dois faire $1'],
    [/^what(?:’s| is) (?:left )?(?:on (?:the|my|our) (?:grocery|shopping) list|to buy).*$/i, 'qu’est-ce qu’il reste à acheter'], [/^what(?:’s| is) left to do\s*(.*)$/i, 'qu’est-ce qu’il reste à faire $1'], [/^what(?:’s| is) on the menu\s*(.*)$/i, 'qu’est-ce qu’on mange $1'],
    [/^what(?:’s| is) (?:the plan|happening|going on|on|planned|on the (?:calendar|agenda|schedule))(?: for)?\s*(.*)$/i, 'qu’est-ce qu’on a $1'],
    [/^what (?:do (?:we|i) have|have we got|are we doing)(?: on| planned)?\s*(.*)$/i, 'qu’est-ce qu’on a $1'],
    [/^what(?:’s| is) (?:my|the|our) (?:schedule|calendar|programme|program)(?: for)?\s*(.*)$/i, 'qu’est-ce qu’on a $1'],
    [/^(?:do (?:we|i) have|is there) (?:anything|something)(?: on| planned)?\s*(.*)$/i, 'est-ce qu’on a quelque chose $1'],
    [/^what(?:’s| is) (?:for )?(?:dinner|supper)\s*(.*)$/i, 'qu’est-ce qu’on mange ce soir $1'], [/^what(?:’s| is) for lunch\s*(.*)$/i, 'qu’est-ce qu’on mange ce midi $1'],
    [/^what are we (?:eating|having)(?: for dinner)?\s*(.*)$/i, 'qu’est-ce qu’on mange $1'], [/^what(?:’s| is) on the menu\s*(.*)$/i, 'qu’est-ce qu’on mange $1'],
    [/^what(?:’s| is) (?:left )?(?:on (?:the|my|our) (?:grocery|shopping) list|to buy).*$/i, 'qu’est-ce qu’il reste à acheter'], [/^what do (?:we|i) (?:need to buy|have to buy|need from the (?:store|shop)).*$/i, 'qu’est-ce qu’il faut acheter'],
    [/^what(?:’s| is) left to do\s*(.*)$/i, 'qu’est-ce qu’il reste à faire $1'], [/^what do i (?:have|need) to do\s*(.*)$/i, 'qu’est-ce que je dois faire $1'], [/^what are my tasks\s*(.*)$/i, 'quelles sont mes tâches $1'],
    [/^when(?:’s| is) my next appointment.*$/i, 'c’est quand mon prochain rendez-vous'], [/^(?:when|what time)(?:’s| is) (?:the |my |our )?(.+)$/i, 'c’est quand $1'], [/^where(?:’s| is) (?:the |my |our )?(.+)$/i, 'c’est où $1'],
    [/^who(?:’s| is)(?: going to| getting| in charge of)?\s+(.+)$/i, 'qui s’occupe de $1'], [/^(?:is|are) there (?:any |some )?(.+?) on (?:the|my|our) (?:grocery |shopping )?list$/i, 'est-ce qu’il y a du $1 sur la liste'],
    [/^(?:i(?:’d like| want) to |we should )?try(?: out)?\s+(?:the |a )?(?=.*\b(?:restaurant|pizzeria|brunch|café|bistro)\b)(.+)$/i, 'tester $1'],
    [/^(?:delete|remove|cancel|erase)\s+(?:that|it|the last one)$/i, 'annule ça'], [/^(?:cancel|call off)\s+(.+)$/i, 'annule $1'], [/^(?:delete|remove|erase)\s+(?:the |my )?(.+?)(?:\s+(?:from|off) (?:the|my|our) .*)?$/i, 'supprime $1'], [/^take\s+(.+?)\s+off (?:the|my|our) .*list$/i, 'supprime $1'],
    [/^(?:move|reschedule|postpone|push|shift)\s+(.+?)\s+to\s+(.+)$/i, 'déplace $1 à $2'], [/^(?:move|reschedule|postpone)\s+(.+)$/i, 'déplace $1'],
    [/^(?:check off|tick off|check|tick|mark)\s+(.+?)(?:\s+(?:as )?(?:done|complete[d]?|off))?$/i, 'coche $1'], [/^i(?:’ve| have)? (?:already )?(?:bought|got|picked up)\s+(?:the |some )?(.+)$/i, 'j’ai acheté le $1'], [/^i(?:’ve| have)? (?:already )?(?:done|finished)\s+(.+)$/i, 'j’ai fait $1'],
    [/^(.+?) (?:is|are) done$/i, '$1 c’est fait'],
    [/^remind me\s+(.+?)\s+to\s+(.+)$/i, 'rappelle-moi de $2 $1'], [/^remind me (?:to|about)\s+(.+)$/i, 'rappelle-moi de $1'], [/^(?:don’t|do not) (?:let me )?forget (?:to\s+)?(.+)$/i, 'n’oublie pas de $1'], [/^remember to\s+(.+)$/i, 'n’oublie pas de $1'],
    [/^(?:we|i)(?:’re| are|’m| am) (?:almost )?out of\s+(.+)$/i, 'on n’a plus de $1'], [/^(?:there(?:’s| is) no more|no more)\s+(.+)$/i, 'il n’y a plus de $1'],
    [/^(?:we|i) (?:need|have) to buy\s+(?:some )?(.+)$/i, 'il faut acheter $1'], [/^buy\s+(?:some )?(.+)$/i, 'acheter $1'], [/^(?:we|i) (?:need|have) to\s+(.+)$/i, 'je dois $1'], [/^(?:we|i) need\s+(?:some )?(.+)$/i, 'il faut $1'],
    [/^(?:tell|let) (?:everyone|everybody|the family|my family)(?: know)?(?: that)?\s+(.+)$/i, 'dis à tout le monde que $1'], [/^(?:write|post|say)\s+(?:to )?(?:the |my )?family(?: that|:)?\s+(.+)$/i, 'écris à la famille : $1'], [/^tell\s+(\S+(?: \S+)?)\s+(?:that\s+|to\s+)(.+)$/i, 'dis à $1 que $2'],
    [/^(?:add|create|put|make|schedule|book)\s+(?:an? |my |the )?(?!new )(\S+(?: \S+)?) appointment\s*(.*)$/i, 'ajoute un rendez-vous $1 $2'],
    [/^(?:add|create|put|make|new|schedule|book)\s+(?:an? |my )?(?:new )?(?:appointment|meeting)\s*(?:(?:with|at|for|:)\s+)?(.*)$/i, 'ajoute un rendez-vous $1'],
    [/^(?:add|create|put|make|new|schedule)\s+(?:an? )?(?:new )?event\s*(?:(?:for|called|named|:)\s+)?(.*)$/i, 'ajoute un événement $1'], [/^(?:add|create|new|make)\s+(?:an? )?(?:new )?(?:task|to-?do|chore)\s*(?:(?:to|for|:)\s+)?(.*)$/i, 'ajoute une tâche $1'],
    [/^(?:i(?:’d| would) (?:like|love)|i want)\s+(?:an?\s+)?(.+)$/i, 'je voudrais $1'],
    [/^(?:i|we)(?:’ve| have)(?: got)?\s+(?:an? )?(.+)$/i, 'j’ai $1'],
    [/^(?:add|put|note(?: down)?|write(?: down)?|save|log|jot down)\s+(?:that\s+)?(?:some )?(.+)$/i, 'ajoute $1'],
  ],
  partout: [
    [/\s+(?:to|on|onto|in) (?:the|my|our) (?:grocery|groceries|shopping|food)(?: list)?/gi, ' à ma liste de courses'], [/\s+(?:to|on|in) (?:the|my|our) wish ?list/gi, ' à ma wishlist'], [/\s+(?:to|on|in) (?:the|my|our) (?:to-?do|task|chore)s?(?: list)?/gi, ' à mes tâches'],
    [/\s+(?:to|on|in) (?:the|my|our) (?:family )?(?:calendar|agenda|schedule|diary)/gi, ' à l’agenda'], [/\s+(?:to|on) (?:the|our|my|this week’s) menu/gi, ' au menu'],
    [/(^|\s)(?:the )?(\S+)’s? birthday(?=\s|$)/gi, '$1anniversaire de $2'], [/(^|\s)(?:the )?birthday of\s+/gi, '$1anniversaire de '], [/(^|\s)(?:an? )?appointment(?: (?:with|at|for))?(?=\s|$)/gi, '$1rendez-vous'],
    [/(^|\s)for (\S+) people(?=\s|$)/gi, '$1pour $2 personnes'], [/(^|\s)for (?:dinner|supper)(?=\s|$)/gi, '$1pour le dîner'], [/(^|\s)for lunch(?=\s|$)/gi, '$1pour le déjeuner'], [/(^|\s)for Christmas(?=\s|$)/gi, '$1pour Noël'], [/(^|\s)for my birthday(?=\s|$)/gi, '$1pour mon anniversaire'],
    [/(^|\s)(?:the )?day after tomorrow(?=\s|$)/gi, '$1après-demain'], [/(^|\s)tomorrow night(?=\s|$)|(^|\s)tomorrow evening(?=\s|$)/gi, ' demain soir'], [/(^|\s)tomorrow morning(?=\s|$)/gi, '$1demain matin'], [/(^|\s)tomorrow afternoon(?=\s|$)/gi, '$1demain après-midi'], [/(^|\s)tomorrow(?=\s|$)/gi, '$1demain'],
    [/(^|\s)(?:tonight|this evening)(?=\s|$)/gi, '$1ce soir'], [/(^|\s)this morning(?=\s|$)/gi, '$1ce matin'], [/(^|\s)this afternoon(?=\s|$)/gi, '$1cet après-midi'], [/(^|\s)today(?=\s|$)/gi, '$1aujourd’hui'],
    [/(^|\s)next week-?end(?=\s|$)/gi, '$1le week-end prochain'], [/(^|\s)(?:this |at the |on the |the )?week-?end(?=\s|$)/gi, '$1ce week-end'], [/(^|\s)next week(?=\s|$)/gi, '$1la semaine prochaine'], [/(^|\s)this week(?=\s|$)/gi, '$1cette semaine'],
    [/(^|\s)in (\S+) days?(?=\s|$)/gi, '$1dans $2 jours'], [/(^|\s)in (\S+) weeks?(?=\s|$)/gi, '$1dans $2 semaines'], [/(^|\s)in (?:an|one|1) hour(?=\s|$)/gi, '$1dans une heure'], [/(^|\s)in (\S+) hours(?=\s|$)/gi, '$1dans $2 heures'], [/(^|\s)in (\S+) minutes(?=\s|$)/gi, '$1dans $2 minutes'],
    [/(^|\s)every day(?=\s|$)/gi, '$1tous les jours'], [/(^|\s)every week(?=\s|$)/gi, '$1toutes les semaines'], [/(^|\s)every month(?=\s|$)/gi, '$1tous les mois'], [/(^|\s)every year(?=\s|$)/gi, '$1tous les ans'], [/(^|\s)every other week(?=\s|$)/gi, '$1toutes les deux semaines'],
    [/(^|\s)in the morning(?=\s|$)/gi, '$1le matin'], [/(^|\s)in the evening(?=\s|$)|(^|\s)at night(?=\s|$)/gi, ' le soir'], [/(^|\s)in the afternoon(?=\s|$)/gi, '$1l’après-midi'], [/(^|\s)all day(?=\s|$)/gi, '$1toute la journée'],
  ],
  jours: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], mois: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
  nombres: 'one two three four five six seven eight nine ten eleven twelve', article: /^(?:the|a|an|my|our|some)\s+/i,
  heures: (t, n) => t
    .replace(/(^|\s)(?:at |by |around )?noon(?=\s|$)/gi, '$1à midi').replace(/(^|\s)(?:at |by )?midnight(?=\s|$)/gi, '$1à minuit')
    .replace(/(^|\s)(?:at |by |around |from )?half past (\S+)(\s*[ap]\.?m\.?)?(?=\s|$)/gi, (x, a: string, b: string, p?: string) => { const v = n(b); return v === null ? x : `${a}à ${h(p ? (/p/i.test(p) && v < 12 ? v + 12 : v) : jour(v), 30)}` })
    .replace(/(^|\s)(?:at |by |around |from )?(\d{1,2}|[a-z]+)(?:[:.](\d{2}))?\s*([ap])\.?\s?m\.?(?=\s|$)/gi, (x, a: string, b: string, m: string | undefined, p: string) => { const v = n(b); return v === null ? x : `${a}à ${h(/p/i.test(p) ? (v % 12) + 12 : v % 12, Number(m ?? 0))}` })
    .replace(/(^|\s)(?:at|by|around)\s+(\d{1,2})[:.](\d{2})(?=\s|$)/gi, (_, a: string, b: string, m: string) => `${a}à ${h(b.startsWith('0') ? Number(b) : jour(Number(b)), Number(m))}`)
    .replace(/(^|\s)(?:at|by|around)\s+(\d{1,2}|[a-z]+)(?: o’clock)?(?=\s|$)/gi, (x, a: string, b: string) => { const v = n(b); return v === null || v > 24 ? x : `${a}à ${h(jour(v))}` }),
}

const ES: Mots = {
  verbe: /^(?:(?!(?:taller|mujer|alquiler|lugar|bar|mar|hogar|collar|ayer)(?:\s|$))[a-záéíóú]{2,}(?:ar|er|ir|arlo|arla|erlo|irlo))(?:\s|$)/i,
  poli: /^(?:(?:oye|hola|ok)[ ,]+siri[ ,]+)?(?:por favor\s+|¿?(?:puedes|podrías|me puedes|quieres)\s+|quiero que\s+)|(?:,?\s+(?:por favor|gracias))+$/gi,
  appli: new RegExp(`\\s+(?:en|a|con|de)\\s+${NIDOO}$`, 'i'),
  phrases: [
    [/^¿?qué (?:tengo|hay|tenemos) que hacer\s*(.*)$/i, 'qu’est-ce que je dois faire $1'],
    [/^¿?qué (?:cenamos|hay para cenar|hay de cena)\s*(.*)$/i, 'qu’est-ce qu’on mange ce soir $1'], [/^¿?qué (?:hay de comer|hay para comer|hay en el menú)\s*(.*)$/i, 'qu’est-ce qu’on mange $1'],
    [/^¿?qué (?:queda|falta|hay|tenemos|tengo)(?: por| que)? comprar.*$/i, 'qu’est-ce qu’il reste à acheter'],
    [/^¿?qué (?:tenemos|tengo|hay|hacemos|planes hay)(?: previsto| en la agenda| en el calendario)?\s*(?:para\s+)?(.*)$/i, 'qu’est-ce qu’on a $1'], [/^¿?(?:tenemos|tengo|hay) algo\s*(.*)$/i, 'est-ce qu’on a quelque chose $1'],
    [/^¿?qué (?:cenamos|hay para cenar|hay de cena)\s*(.*)$/i, 'qu’est-ce qu’on mange ce soir $1'], [/^¿?qué (?:comemos|hay de comer|hay para comer|hay en el menú)\s*(.*)$/i, 'qu’est-ce qu’on mange $1'],
    [/^¿?qué (?:queda|falta|hay)(?: por| que)? comprar.*$/i, 'qu’est-ce qu’il reste à acheter'], [/^¿?qué hay en la (?:lista de la )?compra.*$/i, 'qu’est-ce qu’il reste à acheter'],
    [/^¿?qué (?:queda|falta) por hacer\s*(.*)$/i, 'qu’est-ce qu’il reste à faire $1'], [/^¿?cuáles son mis tareas\s*(.*)$/i, 'quelles sont mes tâches $1'],
    [/^¿?cuándo es mi próxima cita.*$/i, 'c’est quand mon prochain rendez-vous'], [/^¿?(?:cuándo|a qué hora) (?:es|tengo|tenemos) (?:el |la |mi |lo del )?(.+)$/i, 'c’est quand $1'], [/^¿?dónde es (?:el |la |mi )?(.+)$/i, 'c’est où $1'],
    [/^¿?quién (?:va a |se encarga de |se ocupa de )?(.+)$/i, 'qui s’occupe de $1'], [/^¿?hay (.+?) en la lista(?: de la compra)?$/i, 'est-ce qu’il y a du $1 sur la liste'], [/^(?:quiero |hay que )?probar\s+(?:el |la )?(?=.*\b(?:restaurante|pizzería|brunch)\b)(.+)$/i, 'tester $1'],
    [/^(?:borra|elimina|quita|cancela)(?: eso|lo|la)$/i, 'annule ça'], [/^(?:cancela|anula)\s+(.+)$/i, 'annule $1'], [/^(?:borra|elimina|quita)\s+(.+?)(?:\s+de (?:la|mi) lista.*)?$/i, 'supprime $1'],
    [/^(?:mueve|cambia|pasa|aplaza|retrasa)\s+(.+?)\s+(?:al?|para el|para)\s+(.+)$/i, 'déplace $1 à $2'], [/^(?:mueve|cambia|aplaza)\s+(.+)$/i, 'déplace $1'],
    [/^(?:marca|tacha)\s+(.+?)(?:\s+como hech[oa])?$/i, 'coche $1'], [/^(?:ya )?he comprado\s+(?:el |la |los |las )?(.+)$/i, 'j’ai acheté le $1'], [/^(?:ya )?he (?:hecho|terminado)\s+(.+)$/i, 'j’ai fait $1'],
    [/^recuérdame\s+(?:que\s+)?(.+)$/i, 'rappelle-moi de $1'], [/^(?:no olvides|no te olvides de|acuérdate de)\s+(.+)$/i, 'n’oublie pas de $1'],
    [/^(?:no (?:nos )?queda|se ha acabado|ya no hay)\s+(?:el |la )?(.+)$/i, 'on n’a plus de $1'], [/^(?:hay|tengo|tenemos) que comprar\s+(.+)$/i, 'il faut acheter $1'], [/^compra(?:r)?\s+(.+)$/i, 'acheter $1'], [/^(?:falta|hace falta|necesitamos|necesito)\s+(.+)$/i, 'il faut $1'], [/^(?:hay|tengo|tenemos) que\s+(.+)$/i, 'je dois $1'],
    [/^(?:di|dile|diles|avisa) a (?:todos|toda la familia|la familia|mi familia)(?: de)?(?: que)?\s+(.+)$/i, 'dis à tout le monde que $1'], [/^escribe a (?:la|mi) familia(?: que|:)?\s+(.+)$/i, 'écris à la famille : $1'], [/^dile a (\S+)(?: que)?\s+(.+)$/i, 'dis à $1 que $2'],
    [/^(?:añade|agrega|crea|pon|apunta|nueva)\s+(?:una )?(?:nueva )?cita\s*(?:(?:con|en|para)\s+)?(?:el |la )?(.*)$/i, 'ajoute un rendez-vous $1'], [/^(?:añade|agrega|crea|pon|nuevo)\s+(?:un )?(?:nuevo )?evento\s*(.*)$/i, 'ajoute un événement $1'], [/^(?:añade|agrega|crea|pon|nueva)\s+(?:una )?(?:nueva )?tarea\s*(?:(?:para|de|:)\s+)?(.*)$/i, 'ajoute une tâche $1'],
    [/^(?:me gustaría|quiero|quisiera)\s+(?:una? )?(.+)$/i, 'je voudrais $1'], [/^(?:tengo|tenemos)\s+(?:una? )?(.+)$/i, 'j’ai $1'], [/^(?:añade|agrega|pon|apunta|anota|mete)\s+(.+)$/i, 'ajoute $1'],
  ],
  partout: [
    [/\s+(?:a|en) (?:la|mi|nuestra) (?:lista de (?:la )?compra(?:s)?|compra)/gi, ' à ma liste de courses'], [/\s+(?:a|en) mi (?:wishlist|lista de deseos)/gi, ' à ma wishlist'], [/\s+(?:a|en) (?:mis|las|la lista de) tareas/gi, ' à mes tâches'], [/\s+(?:a|en) (?:la agenda|el calendario|mi agenda|mi calendario)|\s+al calendario/gi, ' à l’agenda'], [/\s+(?:al|en el) menú/gi, ' au menu'],
    [/(^|\s)(?:el )?cumpleaños de\s+/gi, '$1anniversaire de '], [/(^|\s)(?:una )?cita(?: (?:con|en))?(?: el| la)?(?=\s|$)/gi, '$1rendez-vous'], [/(^|\s)para (\S+) personas(?=\s|$)/gi, '$1pour $2 personnes'], [/(^|\s)para (?:la cena|cenar)(?=\s|$)/gi, '$1pour le dîner'], [/(^|\s)para (?:la comida|comer|el almuerzo)(?=\s|$)/gi, '$1pour le déjeuner'], [/(^|\s)para Navidad(?=\s|$)/gi, '$1pour Noël'],
    [/(^|\s)pasado mañana(?=\s|$)/gi, '$1après-demain'], [/(^|\s)mañana por la noche(?=\s|$)/gi, '$1demain soir'], [/(^|\s)mañana por la mañana(?=\s|$)/gi, '$1demain matin'], [/(^|\s)mañana por la tarde(?=\s|$)/gi, '$1demain après-midi'],
    [/(^|\s)(?:esta noche|hoy por la noche)(?=\s|$)/gi, '$1ce soir'], [/(^|\s)esta mañana(?=\s|$)/gi, '$1ce matin'], [/(^|\s)esta tarde(?=\s|$)/gi, '$1cet après-midi'], [/(^|\s)hoy(?=\s|$)/gi, '$1aujourd’hui'],
    [/(^|\s)(?:el )?(?:próximo fin de semana|fin de semana que viene)(?=\s|$)/gi, '$1le week-end prochain'], [/(^|\s)(?:este |el )?(?:fin de semana|finde)(?=\s|$)/gi, '$1ce week-end'], [/(^|\s)(?:la )?(?:próxima semana|semana que viene)(?=\s|$)/gi, '$1la semaine prochaine'], [/(^|\s)esta semana(?=\s|$)/gi, '$1cette semaine'],
    [/(^|\s)(?:en|dentro de) (\S+) días(?=\s|$)/gi, '$1dans $2 jours'], [/(^|\s)(?:en|dentro de) (\S+) semanas?(?=\s|$)/gi, '$1dans $2 semaines'], [/(^|\s)(?:en|dentro de) una hora(?=\s|$)/gi, '$1dans une heure'], [/(^|\s)(?:en|dentro de) (\S+) horas(?=\s|$)/gi, '$1dans $2 heures'], [/(^|\s)(?:en|dentro de) (\S+) minutos(?=\s|$)/gi, '$1dans $2 minutes'],
    [/(^|\s)(?:todos los días|cada día)(?=\s|$)/gi, '$1tous les jours'], [/(^|\s)(?:todas las semanas|cada semana)(?=\s|$)/gi, '$1toutes les semaines'], [/(^|\s)(?:todos los meses|cada mes)(?=\s|$)/gi, '$1tous les mois'], [/(^|\s)(?:todos los años|cada año)(?=\s|$)/gi, '$1tous les ans'], [/(^|\s)todo el día(?=\s|$)/gi, '$1toute la journée'],
  ],
  jours: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], mois: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  nombres: 'una dos tres cuatro cinco seis siete ocho nueve diez once doce', article: /^(?:el|la|los|las|un|una|unos|unas|mi|nuestro|nuestra)\s+/i,
  heures: (t, n) => t.replace(/(^|\s)(?:al|a) mediodía(?=\s|$)/gi, '$1à midi').replace(/(^|\s)a medianoche(?=\s|$)/gi, '$1à minuit')
    .replace(/(^|\s)(?:a|sobre) las? (\d{1,2}|[a-zé]+)(?:[:.h](\d{2})|\s+y (media|cuarto|\d{1,2}))?(?:\s+horas?)?(?:\s+de la (mañana|tarde|noche))?(?=\s|$)/gi, (x, a: string, b: string, m?: string, y?: string, d?: string) => {
      const v = n(b); if (v === null) return x
      return `${a}à ${h(d ? (!/mañana/i.test(d) && v < 12 ? v + 12 : v) : b.startsWith('0') ? v : jour(v), m ? Number(m) : y ? (/media/i.test(y) ? 30 : /cuarto/i.test(y) ? 15 : Number(y)) : 0)}`
    }).replace(/(^|\s)mañana(?=\s|$)/gi, '$1demain'),
}

const PT: Mots = {
  verbe: /^(?:(?!(?:jantar|bar|mar|lugar|lar|mulher|colar)(?:\s|$))[a-zãõáéíóúâêô]{2,}(?:ar|er|ir|ôr)|pôr)(?:\s|$)/i,
  poli: /^(?:(?:e aí|oi|ei|ok)[ ,]+siri[ ,]+)?(?:por favor\s+|(?:você )?(?:pode|poderia)(?: me)?\s+|quero que você\s+)|(?:,?\s+(?:por favor|obrigad[oa]))+$/gi,
  appli: new RegExp(`\\s+(?:no|na|em|ao|com|do)\\s+${NIDOO}$`, 'i'),
  phrases: [
    [/^o que (?:eu )?(?:tenho|preciso|temos)(?: que| para| de)? fazer\s*(.*)$/i, 'qu’est-ce que je dois faire $1'],
    [/^o que (?:tem|temos|vamos ter|vamos comer)?\s*(?:para|no|de) (?:o )?jantar\s*(.*)$/i, 'qu’est-ce qu’on mange ce soir $1'], [/^o que (?:tem para comer|tem no cardápio)\s*(.*)$/i, 'qu’est-ce qu’on mange $1'], [/^o que (?:tem|temos) (?:na lista de compras|para comprar).*$/i, 'qu’est-ce qu’il reste à acheter'],
    [/^o que (?:eu |a gente )?(?:temos|tenho|tem|vamos fazer|vai fazer)(?: marcado| planejado| na agenda)?\s*(?:para\s+)?(.*)$/i, 'qu’est-ce qu’on a $1'], [/^(?:temos|tenho|tem) (?:algo|alguma coisa)\s*(.*)$/i, 'est-ce qu’on a quelque chose $1'],
    [/^o que (?:tem|vamos ter|vamos comer)?\s*(?:para|no|de) (?:o )?jantar\s*(.*)$/i, 'qu’est-ce qu’on mange ce soir $1'], [/^o que (?:vamos comer|a gente vai comer|tem para comer|tem no cardápio)\s*(.*)$/i, 'qu’est-ce qu’on mange $1'],
    [/^o que (?:falta|precisamos|preciso|tem para) comprar.*$/i, 'qu’est-ce qu’il reste à acheter'], [/^o que tem na lista de compras.*$/i, 'qu’est-ce qu’il reste à acheter'],
    [/^o que (?:eu )?(?:tenho|preciso)(?: que| para)? fazer\s*(.*)$/i, 'qu’est-ce que je dois faire $1'], [/^o que falta fazer\s*(.*)$/i, 'qu’est-ce qu’il reste à faire $1'], [/^quais são (?:as )?minhas tarefas\s*(.*)$/i, 'quelles sont mes tâches $1'],
    [/^quando é (?:o )?meu próximo compromisso.*$/i, 'c’est quand mon prochain rendez-vous'], [/^(?:quando|a que horas|que horas) é (?:o |a |meu |minha )?(.+)$/i, 'c’est quand $1'], [/^onde é (?:o |a )?(.+)$/i, 'c’est où $1'],
    [/^quem (?:vai |cuida de |está )?(.+)$/i, 'qui s’occupe de $1'], [/^tem (.+?) na lista(?: de compras)?$/i, 'est-ce qu’il y a du $1 sur la liste'], [/^(?:quero )?(?:testar|experimentar|provar)\s+(?:o |a )?(?=.*\b(?:restaurante|pizzaria|brunch)\b)(.+)$/i, 'tester $1'],
    [/^(?:apaga|apague|exclui|exclua|cancela|cancele)(?: isso)$/i, 'annule ça'], [/^(?:cancela|cancele|cancelar)\s+(.+)$/i, 'annule $1'], [/^(?:apaga|apague|exclui|exclua|remove|remova|tira|tire)\s+(.+?)(?:\s+da (?:minha )?lista.*)?$/i, 'supprime $1'],
    [/^(?:muda|mude|move|mova|adia|adie|passa|passe)\s+(.+?)\s+para\s+(?:o |a )?(.+)$/i, 'déplace $1 à $2'], [/^(?:muda|mude|adia|adie)\s+(.+)$/i, 'déplace $1'],
    [/^(?:marca|marque|risca|risque)\s+(.+?)(?:\s+como feit[oa])?$/i, 'coche $1'], [/^(?:já )?(?:eu )?comprei\s+(?:o |a |os |as )?(.+)$/i, 'j’ai acheté le $1'], [/^(?:já )?(?:eu )?(?:fiz|terminei)\s+(.+)$/i, 'j’ai fait $1'],
    [/^(?:me )?lembr(?:a|e|ar)(?:-me)?\s+(?:de\s+)?(.+)$/i, 'rappelle-moi de $1'], [/^não (?:esqueça|esquece|deixe de esquecer)(?: de)?\s+(.+)$/i, 'n’oublie pas de $1'],
    [/^(?:acabou|não tem mais|estamos sem)\s+(?:o |a )?(.+)$/i, 'on n’a plus de $1'], [/^(?:precisamos|preciso|temos que|tenho que) comprar\s+(.+)$/i, 'il faut acheter $1'], [/^compr(?:a|e|ar)\s+(.+)$/i, 'acheter $1'], [/^(?:temos|tenho) que\s+(.+)$/i, 'je dois $1'], [/^(?:falta|precisamos de|preciso de)\s+(.+)$/i, 'il faut $1'],
    [/^(?:diz|diga|avisa|avise) (?:para |a |pra )?(?:todos|todo mundo|toda a família|a família|minha família)(?: que)?\s+(.+)$/i, 'dis à tout le monde que $1'], [/^escrev(?:a|e) (?:para |à |pra )(?:a )?(?:minha )?família(?: que|:)?\s+(.+)$/i, 'écris à la famille : $1'], [/^(?:diz|diga) (?:para |a |ao |à |pra )(?:o |a )?(\S+)(?: que)?\s+(.+)$/i, 'dis à $1 que $2'],
    [/^(?:adiciona|adicione|cria|crie|marca|marque|novo)\s+(?:um )?(?:novo )?(?:compromisso|horário)\s*(?:(?:com|no|na|em)\s+)?(?:o |a )?(.*)$/i, 'ajoute un rendez-vous $1'], [/^(?:adiciona|adicione|cria|crie|novo)\s+(?:um )?(?:novo )?evento\s*(.*)$/i, 'ajoute un événement $1'], [/^(?:adiciona|adicione|cria|crie|nova)\s+(?:uma )?(?:nova )?tarefa\s*(?:(?:para|de|:)\s+)?(.*)$/i, 'ajoute une tâche $1'],
    [/^(?:eu )?(?:gostaria de|queria|quero)\s+(?:uma? )?(.+)$/i, 'je voudrais $1'], [/^(?:tenho|temos)\s+(?:uma? )?(.+)$/i, 'j’ai $1'], [/^(?:adiciona|adicione|coloca|coloque|anota|anote|põe|ponha|bota)\s+(.+)$/i, 'ajoute $1'],
  ],
  partout: [
    [/\s+(?:na|à|a) (?:minha |nossa )?lista de compras/gi, ' à ma liste de courses'], [/\s+(?:na|à) (?:minha )?(?:wishlist|lista de desejos)/gi, ' à ma wishlist'], [/\s+(?:nas|às) (?:minhas )?tarefas|\s+na lista de tarefas/gi, ' à mes tâches'], [/\s+(?:na|à) (?:minha )?agenda|\s+(?:no|ao) (?:meu )?calendário/gi, ' à l’agenda'], [/\s+(?:no|ao) (?:cardápio|menu)/gi, ' au menu'],
    [/(^|\s)(?:o )?aniversário d[aeo]\s+/gi, '$1anniversaire de '], [/(^|\s)(?:um )?compromisso(?: (?:com|no|na))?(?=\s|$)/gi, '$1rendez-vous'], [/(^|\s)para (\S+) pessoas(?=\s|$)/gi, '$1pour $2 personnes'], [/(^|\s)(?:para|no) (?:o )?jantar(?=\s|$)/gi, '$1pour le dîner'], [/(^|\s)(?:para|no) (?:o )?almoço(?=\s|$)/gi, '$1pour le déjeuner'], [/(^|\s)(?:para|no) (?:o )?Natal(?=\s|$)/gi, '$1pour Noël'],
    [/(^|\s)depois de amanhã(?=\s|$)/gi, '$1après-demain'], [/(^|\s)amanhã à noite(?=\s|$)/gi, '$1demain soir'], [/(^|\s)amanhã (?:de|pela) manhã(?=\s|$)/gi, '$1demain matin'], [/(^|\s)amanhã à tarde(?=\s|$)/gi, '$1demain après-midi'], [/(^|\s)amanhã(?=\s|$)/gi, '$1demain'],
    [/(^|\s)(?:hoje à noite|esta noite)(?=\s|$)/gi, '$1ce soir'], [/(^|\s)hoje de manhã(?=\s|$)/gi, '$1ce matin'], [/(^|\s)hoje à tarde(?=\s|$)/gi, '$1cet après-midi'], [/(^|\s)hoje(?=\s|$)/gi, '$1aujourd’hui'],
    [/(^|\s)(?:no )?próximo fim de semana|(^|\s)fim de semana que vem(?=\s|$)/gi, ' le week-end prochain'], [/(^|\s)(?:neste |este |no )?fim de semana(?=\s|$)/gi, '$1ce week-end'], [/(^|\s)(?:na )?(?:próxima semana|semana que vem)(?=\s|$)/gi, '$1la semaine prochaine'], [/(^|\s)(?:nesta|esta) semana(?=\s|$)/gi, '$1cette semaine'],
    [/(^|\s)(?:em|daqui a) (\S+) dias(?=\s|$)/gi, '$1dans $2 jours'], [/(^|\s)(?:em|daqui a) (\S+) semanas?(?=\s|$)/gi, '$1dans $2 semaines'], [/(^|\s)(?:em|daqui a) uma hora(?=\s|$)/gi, '$1dans une heure'], [/(^|\s)(?:em|daqui a) (\S+) horas(?=\s|$)/gi, '$1dans $2 heures'], [/(^|\s)(?:em|daqui a) (\S+) minutos(?=\s|$)/gi, '$1dans $2 minutes'],
    [/(^|\s)todos os dias(?=\s|$)/gi, '$1tous les jours'], [/(^|\s)toda semana(?=\s|$)/gi, '$1toutes les semaines'], [/(^|\s)todo mês(?=\s|$)/gi, '$1tous les mois'], [/(^|\s)todo ano(?=\s|$)/gi, '$1tous les ans'], [/(^|\s)o dia (?:todo|inteiro)(?=\s|$)/gi, '$1toute la journée'],
  ],
  jours: ['domingo', 'segunda(?:-feira)?', 'terça(?:-feira)?', 'quarta(?:-feira)?', 'quinta(?:-feira)?', 'sexta(?:-feira)?', 'sábado'], mois: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  nombres: 'uma duas três quatro cinco seis sete oito nove dez onze doze', article: /^(?:o|a|os|as|um|uma|uns|umas|meu|minha|nosso|nossa)\s+/i,
  heures: (t, n) => t.replace(/(^|\s)(?:ao )?meio-dia(?=\s|$)/gi, '$1à midi').replace(/(^|\s)(?:à )?meia-noite(?=\s|$)/gi, '$1à minuit')
    .replace(/(^|\s)(?:às|as|à|lá pelas) (\d{1,2}|[a-zê]+)(?:[:.h](\d{2})?|\s+e (meia|\d{1,2}))?(?:\s*horas?)?(?:\s+d[ae] (manhã|tarde|noite))?(?=\s|$)/gi, (x, a: string, b: string, m?: string, y?: string, d?: string) => {
      const v = n(b); if (v === null) return x
      return `${a}à ${h(d ? (!/manhã/i.test(d) && v < 12 ? v + 12 : v) : b.startsWith('0') ? v : jour(v), m ? Number(m) : y ? (/meia/i.test(y) ? 30 : Number(y)) : 0)}`
    }),
}

const IT: Mots = {
  verbe: /^(?:(?!(?:mare|cellulare|cameriere|carabiniere)(?:\s|$))[a-zàèéìòù]{2,}(?:are|ere|ire|arlo|erlo)|portare fuori)(?:\s|$)/i,
  poli: /^(?:(?:ehi|ciao|ok)[ ,]+siri[ ,]+)?(?:per favore\s+|(?:puoi|potresti)\s+|vorrei che (?:tu )?)|(?:,?\s+(?:per favore|per piacere|grazie))+$/gi,
  appli: new RegExp(`\\s+(?:in|su|a|con|di)\\s+${NIDOO}$`, 'i'),
  phrases: [
    [/^(?:che )?(?:cosa|che) (?:devo|dobbiamo|ho da|abbiamo da) fare\s*(.*)$/i, 'qu’est-ce que je dois faire $1'],
    [/^(?:che )?(?:cosa|che) c’è (?:per|a|di) cena\s*(.*)$/i, 'qu’est-ce qu’on mange ce soir $1'], [/^(?:che )?(?:cosa|che) c’è da mangiare\s*(.*)$/i, 'qu’est-ce qu’on mange $1'], [/^(?:che )?(?:cosa|che) (?:c’è|abbiamo) da comprare.*$/i, 'qu’est-ce qu’il reste à acheter'],
    [/^(?:che )?(?:cosa|che) (?:abbiamo|ho|c’è|facciamo)(?: in programma| in agenda| in calendario)?\s*(?:per\s+)?(.*)$/i, 'qu’est-ce qu’on a $1'], [/^(?:abbiamo|ho|c’è) qualcosa\s*(.*)$/i, 'est-ce qu’on a quelque chose $1'],
    [/^(?:che )?(?:cosa|che) (?:c’è|si mangia|mangiamo) (?:per|a) cena\s*(.*)$/i, 'qu’est-ce qu’on mange ce soir $1'], [/^(?:che )?(?:cosa|che) (?:c’è|si mangia|mangiamo) (?:per|a) pranzo\s*(.*)$/i, 'qu’est-ce qu’on mange ce midi $1'], [/^(?:che )?(?:cosa|che) (?:mangiamo|si mangia|c’è nel menu)\s*(.*)$/i, 'qu’est-ce qu’on mange $1'],
    [/^(?:che )?(?:cosa|che) (?:manca|resta|dobbiamo|devo|c’è)(?: da)? comprare.*$/i, 'qu’est-ce qu’il reste à acheter'], [/^(?:che )?(?:cosa|che) c’è (?:sulla|nella) lista della spesa.*$/i, 'qu’est-ce qu’il reste à acheter'],
    [/^(?:che )?(?:cosa|che) (?:devo|ho da) fare\s*(.*)$/i, 'qu’est-ce que je dois faire $1'], [/^(?:che )?(?:cosa|che) (?:resta|manca) da fare\s*(.*)$/i, 'qu’est-ce qu’il reste à faire $1'], [/^quali sono i miei compiti\s*(.*)$/i, 'quelles sont mes tâches $1'],
    [/^quand(?:’è|o è) il mio prossimo appuntamento.*$/i, 'c’est quand mon prochain rendez-vous'], [/^(?:quand(?:’è|o è|o ho|o abbiamo)|a che ora (?:è|ho)) (?:il |la |lo |l’|i )?(.+)$/i, 'c’est quand $1'], [/^dov(?:’è|e è) (?:il |la |lo |l’)?(.+)$/i, 'c’est où $1'],
    [/^chi (?:va a |si occupa di |deve )?(.+)$/i, 'qui s’occupe de $1'], [/^c’è (?:il |la |lo |l’|del |della |dell’)?(.+?) (?:nella|sulla) lista(?: della spesa)?$/i, 'est-ce qu’il y a du $1 sur la liste'], [/^(?:voglio )?provare\s+(?:il |la )?(?=.*\b(?:ristorante|pizzeria|brunch)\b)(.+)$/i, 'tester $1'],
    [/^(?:cancella|elimina|togli|annulla)(?:lo|la| questo| quello)$/i, 'annule ça'], [/^(?:annulla|disdici)\s+(.+)$/i, 'annule $1'], [/^(?:cancella|elimina|togli|rimuovi)\s+(.+?)(?:\s+dalla lista.*)?$/i, 'supprime $1'],
    [/^(?:sposta|rimanda|rinvia)\s+(.+?)\s+(?:a|al|alla|alle|all’)\s*(.+)$/i, 'déplace $1 à $2'], [/^(?:sposta|rimanda|rinvia)\s+(.+)$/i, 'déplace $1'],
    [/^(?:spunta|segna)\s+(.+?)\s+(?:come )?fatt[oaie]$/i, 'coche $1'], [/^spunta\s+(.+)$/i, 'coche $1'], [/^(?:ho|abbiamo) (?:già )?comprato\s+(?:il |la |lo |i |le |gli |l’)?(.+)$/i, 'j’ai acheté le $1'], [/^ho (?:già )?(?:fatto|finito)\s+(.+)$/i, 'j’ai fait $1'],
    [/^ricorda(?:mi|rmi)\s+(?:di\s+)?(.+)$/i, 'rappelle-moi de $1'], [/^non dimenticare(?: di)?\s+(.+)$/i, 'n’oublie pas de $1'],
    [/^(?:(?:ho|abbiamo) bisogno (?:di|del|della|dello|dei|degli|delle)|(?:mi |ci )?serv(?:e|ono))\s+(?:un[ao]?\s+|un’|il |la |lo |i |gli |le |l’)?(?!per |a )(.+)$/i, 'il faut $1'],
    [/^(?:è finito|è finita|sono finiti|sono finite|non c’è più|non abbiamo più)\s+(?:il |la |lo |i |le |gli |l’)?(.+)$/i, 'on n’a plus de $1'], [/^(?:dobbiamo|devo|bisogna) comprare\s+(.+)$/i, 'il faut acheter $1'], [/^compra(?:re)?\s+(.+)$/i, 'acheter $1'], [/^(?:devo|dobbiamo|bisogna)\s+(.+)$/i, 'je dois $1'], [/^(?:manca|mancano|serve|servono|ci serve|ci servono)\s+(.+)$/i, 'il faut $1'],
    [/^(?:di’|dì|dici|avvisa) (?:a )?(?:tutti|tutta la famiglia|la famiglia|alla famiglia|la mia famiglia)(?: che)?\s+(.+)$/i, 'dis à tout le monde que $1'], [/^scrivi alla (?:mia )?famiglia(?: che|:)?\s+(.+)$/i, 'écris à la famille : $1'], [/^(?:di’|dì) a (\S+)(?: che| di)?\s+(.+)$/i, 'dis à $1 que $2'],
    [/^(?:aggiungi|crea|metti|segna|nuovo)\s+(?:un )?(?:nuovo )?appuntamento\s*(?:(?:con|dal|dalla|da|per|in)\s+)?(?:il |la |lo |l’)?(.*)$/i, 'ajoute un rendez-vous $1'], [/^(?:aggiungi|crea|metti|nuovo)\s+(?:un )?(?:nuovo )?evento\s*(.*)$/i, 'ajoute un événement $1'], [/^(?:aggiungi|crea|metti|nuovo)\s+(?:un )?(?:nuovo )?compito\s*(?:(?:per|di|:)\s+)?(.*)$/i, 'ajoute une tâche $1'],
    [/^(?:vorrei|voglio|mi piacerebbe)\s+(?:una?|uno )?\s*(.+)$/i, 'je voudrais $1'], [/^(?:ho|abbiamo)\s+(?:una?|uno )?\s*(.+)$/i, 'j’ai $1'], [/^(?:aggiungi|metti|segna|annota|scrivi)\s+(.+)$/i, 'ajoute $1'],
  ],
  partout: [
    [/\s+(?:alla|nella|sulla) (?:mia |nostra )?(?:lista della )?spesa/gi, ' à ma liste de courses'], [/\s+(?:alla|nella) (?:mia )?(?:wishlist|lista dei desideri)/gi, ' à ma wishlist'], [/\s+(?:ai|nei|alla lista dei) (?:miei )?compiti/gi, ' à mes tâches'], [/\s+(?:all’|nell’|in )agenda|\s+(?:al|nel) calendario/gi, ' à l’agenda'], [/\s+(?:al|nel) men[uù]/gi, ' au menu'],
    [/(^|\s)(?:il )?compleanno (?:di|della|del)\s+/gi, '$1anniversaire de '], [/(^|\s)(?:un )?appuntamento(?: (?:con|dal|dalla|da))?(?=\s|$)/gi, '$1rendez-vous'], [/(^|\s)per (\S+) persone(?=\s|$)/gi, '$1pour $2 personnes'], [/(^|\s)(?:per|a) cena(?=\s|$)/gi, '$1pour le dîner'], [/(^|\s)(?:per|a) pranzo(?=\s|$)/gi, '$1pour le déjeuner'], [/(^|\s)(?:per|a) Natale(?=\s|$)/gi, '$1pour Noël'],
    [/(^|\s)dopodomani(?=\s|$)/gi, '$1après-demain'], [/(^|\s)domani sera(?=\s|$)/gi, '$1demain soir'], [/(^|\s)(?:domani mattina|domattina)(?=\s|$)/gi, '$1demain matin'], [/(^|\s)domani pomeriggio(?=\s|$)/gi, '$1demain après-midi'], [/(^|\s)domani(?=\s|$)/gi, '$1demain'],
    [/(^|\s)(?:stasera|questa sera)(?=\s|$)/gi, '$1ce soir'], [/(^|\s)(?:stamattina|questa mattina)(?=\s|$)/gi, '$1ce matin'], [/(^|\s)(?:oggi|questo) pomeriggio(?=\s|$)/gi, '$1cet après-midi'], [/(^|\s)oggi(?=\s|$)/gi, '$1aujourd’hui'],
    [/(^|\s)(?:il )?(?:prossimo (?:weekend|fine settimana)|weekend prossimo|fine settimana prossimo)(?=\s|$)/gi, '$1le week-end prochain'], [/(^|\s)(?:questo |nel |il )?(?:weekend|week-end|fine settimana)(?=\s|$)/gi, '$1ce week-end'], [/(^|\s)(?:la )?(?:prossima settimana|settimana prossima)(?=\s|$)/gi, '$1la semaine prochaine'], [/(^|\s)questa settimana(?=\s|$)/gi, '$1cette semaine'],
    [/(^|\s)(?:tra|fra) (\S+) giorni(?=\s|$)/gi, '$1dans $2 jours'], [/(^|\s)(?:tra|fra) (\S+) settiman[ae](?=\s|$)/gi, '$1dans $2 semaines'], [/(^|\s)(?:tra|fra) un’ora(?=\s|$)/gi, '$1dans une heure'], [/(^|\s)(?:tra|fra) (\S+) ore(?=\s|$)/gi, '$1dans $2 heures'], [/(^|\s)(?:tra|fra) (\S+) minuti(?=\s|$)/gi, '$1dans $2 minutes'],
    [/(^|\s)(?:ogni giorno|tutti i giorni)(?=\s|$)/gi, '$1tous les jours'], [/(^|\s)ogni settimana(?=\s|$)/gi, '$1toutes les semaines'], [/(^|\s)ogni mese(?=\s|$)/gi, '$1tous les mois'], [/(^|\s)ogni anno(?=\s|$)/gi, '$1tous les ans'], [/(^|\s)tutto il giorno(?=\s|$)/gi, '$1toute la journée'],
  ],
  jours: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], mois: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  nombres: 'una due tre quattro cinque sei sette otto nove dieci undici dodici', article: /^(?:(?:il|la|lo|i|gli|le|un|una|uno|del|della|dello|dei|degli|delle|mio|mia)\s+|l’|un’|dell’)/i,
  heures: (t, n) => t.replace(/(^|\s)a mezzogiorno(?=\s|$)/gi, '$1à midi').replace(/(^|\s)a mezzanotte(?=\s|$)/gi, '$1à minuit')
    .replace(/(^|\s)(?:alle|verso le|all’)\s?(\d{1,2}|[a-z]+)(?:[:.](\d{2})|\s+e (mezza|mezzo|un quarto|\d{1,2}))?(?:\s+(?:di|del) (mattina|mattino|pomeriggio|sera))?(?=\s|$)/gi, (x, a: string, b: string, m?: string, y?: string, d?: string) => {
      const v = n(b); if (v === null) return x
      return `${a}à ${h(d ? (!/matt/i.test(d) && v < 12 ? v + 12 : v) : b.startsWith('0') ? v : jour(v), m ? Number(m) : y ? (/mezz/i.test(y) ? 30 : /quarto/i.test(y) ? 15 : Number(y)) : 0)}`
    }),
}

const DE: Mots = {
  verbe: /^.+\s[a-zäöüß]{3,}(?:en|ern|eln)$/i,
  poli: /^(?:(?:hey|ok|hallo)[ ,]+siri[ ,]+)?(?:bitte\s+|(?:kannst|könntest|würdest) du (?:bitte )?(?:mir )?|ich möchte, dass du\s+)|(?:,?\s+(?:bitte|danke))+$/gi,
  appli: new RegExp(`\\s+(?:in|bei|zu|mit|auf)\\s+${NIDOO}(?=\\s+(?:hinzu|ein|auf|an)$|$)`, 'i'),
  phrases: [
    [/^was (?:gibt es|gibt’s) (?:zum abendessen|heute abend zu essen|heute abend)\s*(.*)$/i, 'qu’est-ce qu’on mange ce soir $1'], [/^was (?:gibt es|gibt’s)\s*(.*?)\s*zu essen$/i, 'qu’est-ce qu’on mange $1'], [/^was steht auf dem (?:menü|speiseplan)\s*(.*)$/i, 'qu’est-ce qu’on mange $1'], [/^was steht auf (?:der|meiner|unserer) einkaufsliste.*$/i, 'qu’est-ce qu’il reste à acheter'],
    [/^was ist noch zu tun\s*(.*)$/i, 'qu’est-ce qu’il reste à faire $1'],
    [/^was (?:haben wir|habe ich|steht|ist|machen wir|gibt es)(?: (?:an|geplant|los))?\s*(?:für\s+)?(.*?)(?: (?:an|vor|geplant|los))?$/i, 'qu’est-ce qu’on a $1'], [/^(?:haben wir|habe ich|ist) (?:etwas|was)\s*(.*?)(?: (?:vor|geplant))?$/i, 'est-ce qu’on a quelque chose $1'],
    [/^was (?:gibt es|gibt’s) (?:zum abendessen|heute abend(?: zu essen)?)\s*(.*)$/i, 'qu’est-ce qu’on mange ce soir $1'], [/^was (?:essen wir|gibt es zu essen|gibt’s zu essen|steht auf dem (?:menü|speiseplan))\s*(.*)$/i, 'qu’est-ce qu’on mange $1'],
    [/^was (?:müssen wir|muss ich|müssen wir noch|muss ich noch|ist noch|fehlt noch)(?: noch)?\s*(?:zu )?(?:ein)?kaufen.*$/i, 'qu’est-ce qu’il reste à acheter'], [/^was steht auf (?:der|meiner|unserer) einkaufsliste.*$/i, 'qu’est-ce qu’il reste à acheter'],
    [/^was muss ich\s*(.*?)\s*(?:noch )?(?:machen|tun|erledigen)$/i, 'qu’est-ce que je dois faire $1'], [/^was ist noch zu tun\s*(.*)$/i, 'qu’est-ce qu’il reste à faire $1'], [/^was sind meine aufgaben\s*(.*)$/i, 'quelles sont mes tâches $1'],
    [/^wann ist mein nächster termin.*$/i, 'c’est quand mon prochain rendez-vous'], [/^(?:wann|um wie viel uhr) (?:ist|habe ich|haben wir) (?:der |die |das |mein |meine |den )?(.+)$/i, 'c’est quand $1'], [/^wo ist (?:der |die |das )?(.+)$/i, 'c’est où $1'],
    [/^wer (?:geht |kümmert sich um |holt )?(.+?)(?: ab)?$/i, 'qui s’occupe de $1'], [/^(?:ist|sind|steht|stehen) (.+?) auf der (?:einkaufs)?liste$/i, 'est-ce qu’il y a du $1 sur la liste'], [/^(?:das |ein )?(?=.*\b(?:restaurant|pizzeria|brunch)\b)(.+) (?:ausprobieren|testen)$/i, 'tester $1'],
    [/^(?:lösche|entferne|streiche)(?: das| es)$/i, 'annule ça'], [/^sage?\s+(.+?)\s+ab$/i, 'annule $1'], [/^storniere\s+(.+)$/i, 'annule $1'], [/^(?:lösche|lösch|entferne|streiche|nimm)\s+(.+?)(?:\s+von (?:der|meiner) .*liste.*)?$/i, 'supprime $1'],
    [/^(?:verschiebe|verschieb|verlege)\s+(.+?)\s+auf\s+(?:den |die |das )?(.+)$/i, 'déplace $1 à $2'], [/^(?:verschiebe|verschieb|verlege)\s+(.+)$/i, 'déplace $1'],
    [/^(?:hake|hak)\s+(.+?)(?:\s+ab)?$/i, 'coche $1'], [/^markiere\s+(.+?)\s+als erledigt$/i, 'coche $1'], [/^ich habe\s+(?:schon )?(?:den |die |das )?(.+?)\s+(?:schon )?gekauft$/i, 'j’ai acheté le $1'], [/^ich habe\s+(.+?)\s+(?:gemacht|erledigt)$/i, 'j’ai fait $1'],
    [/^erinner(?:e)? mich\s+(.+?)\s+(?:daran|an)[ ,]+(.+)$/i, 'rappelle-moi de $2 $1'], [/^erinner(?:e)? mich\s+(?:daran[ ,]+|an\s+)?(.+)$/i, 'rappelle-moi de $1'], [/^vergiss nicht[ ,]+(.+)$/i, 'n’oublie pas de $1'],
    [/^(?:wir haben|ich habe) (?:kein|keine|keinen)\s+(.+?)\s+mehr$/i, 'on n’a plus de $1'], [/^(?:wir müssen|ich muss)\s+(.+?)\s+(?:ein)?kaufen$/i, 'il faut acheter $1'], [/^(?:kauf|kaufe)\s+(.+)$/i, 'acheter $1'], [/^(.+?)\s+kaufen$/i, 'acheter $1'], [/^(?:wir brauchen|ich brauche|es fehlt|es fehlen)\s+(.+)$/i, 'il faut $1'], [/^(?:wir müssen|ich muss)\s+(.+)$/i, 'je dois $1'],
    [/^sag(?:e)? (?:allen|der ganzen familie|der familie|meiner familie)[ ,]+(?:dass\s+)?(.+)$/i, 'dis à tout le monde que $1'], [/^schreib(?:e)? (?:der|meiner) familie[ ,:]*(?:dass\s+)?(.+)$/i, 'écris à la famille : $1'], [/^sag(?:e)? (\S+)[ ,]+dass\s+(.+)$/i, 'dis à $1 que $2'],
    [/^(?:füge|füg|erstelle|erstell|neuer|trage|trag)\s+(?:einen )?(?:neuen )?termin\s*(?:(?:mit|beim|bei|bei der|zum|für)\s+)?(?:der |dem )?(.*?)(?:\s+(?:hinzu|ein))?$/i, 'ajoute un rendez-vous $1'], [/^(?:füge|füg|erstelle|erstell|neues)\s+(?:ein )?(?:neues )?(?:ereignis|event)\s*(.*?)(?:\s+(?:hinzu|ein))?$/i, 'ajoute un événement $1'], [/^(?:füge|füg|erstelle|erstell|neue)\s+(?:eine )?(?:neue )?aufgabe\s*(?:(?:für|:)\s+)?(.*?)(?:\s+(?:hinzu|ein))?$/i, 'ajoute une tâche $1'],
    [/^(?:ich (?:hätte gern|möchte|wünsche mir|will))\s+(?:ein(?:e|en)? )?(.+)$/i, 'je voudrais $1'], [/^(?:ich habe|wir haben)\s+(?:ein(?:e|en)? )?(.+)$/i, 'j’ai $1'],
    [/^(?:füge|füg|setze|setz|schreib|schreibe|notiere|notier|pack|trage|trag|tu)\s+(.+?)(?:\s+(?:hinzu|ein|drauf|auf))?$/i, 'ajoute $1'],
  ],
  partout: [
    [/\s+(?:zu|auf|in) (?:meiner|meine|der|die|unserer|unsere) einkaufsliste/gi, ' à ma liste de courses'], [/\s+(?:zum|in den) einkauf/gi, ' à ma liste de courses'], [/\s+(?:zu|auf) (?:meiner|meine|die) (?:wunschliste|wishlist)/gi, ' à ma wishlist'], [/\s+(?:zu|auf|in) (?:meinen|meine|den|die|der) (?:aufgaben|aufgabenliste|to-?do-liste)/gi, ' à mes tâches'],
    [/\s+(?:zum|in den|im) kalender/gi, ' à l’agenda'], [/\s+(?:zum|auf das|aufs) (?:menü|speiseplan)|\s+auf den speiseplan/gi, ' au menu'],
    [/(^|\s)(?:den |der )?geburtstag von\s+/gi, '$1anniversaire de '], [/(^|\s)(\S+)s geburtstag(?=\s|$)/gi, '$1anniversaire de $2'], [/(^|\s)(?:einen )?termin(?: (?:mit|beim|bei))?(?=\s|$)/gi, '$1rendez-vous'], [/(^|\s)für (\S+) (?:personen|leute)(?=\s|$)/gi, '$1pour $2 personnes'], [/(^|\s)zum abendessen(?=\s|$)/gi, '$1pour le dîner'], [/(^|\s)zum mittagessen(?=\s|$)/gi, '$1pour le déjeuner'], [/(^|\s)(?:zu|für) weihnachten(?=\s|$)/gi, '$1pour Noël'],
    [/(^|\s)übermorgen(?=\s|$)/gi, '$1après-demain'], [/(^|\s)morgen abend(?=\s|$)/gi, '$1demain soir'], [/(^|\s)morgen (?:früh|vormittag)(?=\s|$)/gi, '$1demain matin'], [/(^|\s)morgen nachmittag(?=\s|$)/gi, '$1demain après-midi'], [/(^|\s)morgen(?=\s|$)/gi, '$1demain'],
    [/(^|\s)heute abend(?=\s|$)/gi, '$1ce soir'], [/(^|\s)heute (?:morgen|früh|vormittag)(?=\s|$)/gi, '$1ce matin'], [/(^|\s)heute nachmittag(?=\s|$)/gi, '$1cet après-midi'], [/(^|\s)heute(?=\s|$)/gi, '$1aujourd’hui'],
    [/(^|\s)(?:am )?nächste[ns]? wochenende(?=\s|$)/gi, '$1le week-end prochain'], [/(^|\s)(?:am |dieses |an diesem )?wochenende(?=\s|$)/gi, '$1ce week-end'], [/(^|\s)nächste woche(?=\s|$)/gi, '$1la semaine prochaine'], [/(^|\s)diese woche(?=\s|$)/gi, '$1cette semaine'],
    [/(^|\s)in (\S+) tagen(?=\s|$)/gi, '$1dans $2 jours'], [/(^|\s)in (\S+) wochen?(?=\s|$)/gi, '$1dans $2 semaines'], [/(^|\s)in einer stunde(?=\s|$)/gi, '$1dans une heure'], [/(^|\s)in (\S+) stunden(?=\s|$)/gi, '$1dans $2 heures'], [/(^|\s)in (\S+) minuten(?=\s|$)/gi, '$1dans $2 minutes'],
    [/(^|\s)jeden tag(?=\s|$)|(^|\s)täglich(?=\s|$)/gi, ' tous les jours'], [/(^|\s)jede woche(?=\s|$)/gi, '$1toutes les semaines'], [/(^|\s)jeden monat(?=\s|$)/gi, '$1tous les mois'], [/(^|\s)jedes jahr(?=\s|$)/gi, '$1tous les ans'], [/(^|\s)den ganzen tag(?=\s|$)/gi, '$1toute la journée'],
  ],
  jours: ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', '(?:samstag|sonnabend)'], mois: ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'],
  nombres: '(?:eins|ein) zwei drei vier fünf sechs sieben acht neun zehn elf zwölf', article: /^(?:der|die|das|den|dem|ein|eine|einen|mein|meine|meinen|unser|unsere)\s+/i,
  heures: (t, n) => t.replace(/(^|\s)(?:um )?(?:mittags|zwölf uhr mittags)(?=\s|$)/gi, '$1à midi').replace(/(^|\s)um mitternacht(?=\s|$)/gi, '$1à minuit')
    .replace(/(^|\s)(?:um|gegen) halb (\S+)(?:\s+(morgens|nachmittags|abends))?(?=\s|$)/gi, (x, a: string, b: string, d?: string) => { const v = n(b); return v === null ? x : `${a}à ${h(d ? (/morgens/i.test(d) ? 0 : 12) + v - 1 : jour(v - 1), 30)}` })
    .replace(/(^|\s)(?:um|gegen|ab) (\d{1,2}|[a-zäöü]+)(?:[:.](\d{2}))?(?:\s*uhr(?:\s+(\d{1,2}))?)?(?:\s+(morgens|nachmittags|abends))?(?=\s|$)/gi, (x, a: string, b: string, m?: string, u?: string, d?: string) => { const v = n(b); return v === null ? x : `${a}à ${h(d ? (!/morgens/i.test(d) && v < 12 ? v + 12 : v) : b.startsWith('0') || /\buhr\b/i.test(x) ? v : jour(v), Number(m ?? u ?? 0))}` })
    .replace(/(^|\s)(\d{1,2})(?:[:.](\d{2}))?\s*uhr(?:\s+(\d{2}))?(?=\s|$)/gi, (_, a: string, b: string, m?: string, u?: string) => `${a}à ${h(Number(b), Number(m ?? u ?? 0))}`),
}

const TOUS: Record<Autre, Mots> = { en: EN, es: ES, pt: PT, it: IT, de: DE }
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const NOMBRES = ['', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze']

const nombre = (m: Mots) => { const l = m.nombres.split(' '); return (x: string): number | null => { if (/^\d+$/.test(x)) return Number(x); const i = l.findIndex((y) => new RegExp(`^${y}$`, 'i').test(x)); return i < 0 ? null : i + 1 } }

/** Les dates et les heures, partout dans la phrase. */
function quand(t: string, l: Autre): string {
  const m = TOUS[l], n = nombre(m)
  let r = ` ${t} `
  for (const [de, vers] of m.partout) r = r.replace(de, vers)
  r = m.heures(r, n)
  const jour = m.jours.map((x) => `(?:${x})`).join('|'), mois = m.mois.join('|')
  const trouve = (x: string, liste: string[]) => liste.findIndex((y) => new RegExp(`^${y}$`, 'i').test(x))
  // « March 3rd », « 3 de marzo », « 3. März », « il 3 marzo »
  r = r.replace(new RegExp(`(\\s)(?:on |the |le |el |il |am |den |no dia |em )?(${mois}) (?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?=\\s)`, 'gi'), (_, a: string, b: string, c: string) => `${a}le ${c === '1' ? '1er' : c} ${MOIS[trouve(b, m.mois)]}`)
    .replace(new RegExp(`(\\s)(?:on |the |le |el |il |am |den |no dia |em )*(\\d{1,2})(?:st|nd|rd|th|\\.|º)? (?:of |de )?(${mois})(?=\\s)`, 'gi'), (_, a: string, c: string, b: string) => `${a}le ${c === '1' ? '1er' : c} ${MOIS[trouve(b, m.mois)]}`)
  // « every Monday », « cada lunes », « next Friday », « on Tuesday »
  r = r.replace(new RegExp(`(\\s)(?:every |todos los |cada |toda |todo |ogni |jeden )(${jour})s?(?=\\s)`, 'gi'), (_, a: string, b: string) => `${a}tous les ${JOURS[trouve(b.replace(/s$/i, ''), m.jours) < 0 ? trouve(b, m.jours) : trouve(b.replace(/s$/i, ''), m.jours)]}s`)
    .replace(new RegExp(`(\\s)(?:next |el próximo |la próxima |próxima |próximo |il prossimo |la prossima |nächsten |am nächsten )(${jour})(?=\\s)`, 'gi'), (_, a: string, b: string) => `${a}${JOURS[trouve(b, m.jours)]} prochain`)
    .replace(new RegExp(`(\\s)(?:on |this |el |este |na |no |esta |questo |questa |il |la |am |diesen )?(${jour})(\\s+(?:evening|night|abend|por la noche|à noite|sera)|\\s+(?:morning|por la mañana|de manhã|mattina|früh|vormittag)|\\s+(?:afternoon|por la tarde|à tarde|pomeriggio|nachmittag))?(?=\\s)`, 'gi'), (_, a: string, b: string, p?: string) => `${a}${JOURS[trouve(b, m.jours)]}${!p ? '' : /evening|night|abend|noche|noite|sera/i.test(p) ? ' soir' : /morning|por la mañana|manhã|mattina|früh|vormittag/i.test(p) ? ' matin' : ' après-midi'}`)
  // « from March 6 to March 13 », « del 6 al 13 de marzo », « von Montag bis Freitag »
  const DE = '(?:from |between |del? |desde el |desde |do |dal |da |vom |von )', A = ' (?:to|until|till|through|and|al?|hasta el|hasta|ao|até o|até|bis zum|bis) ', J = '(?:le )?(\\d{1,2}(?:er)?\\.?(?: (?:' + MOIS.join('|') + '))?|(?:' + JOURS.join('|') + '))'
  r = r.replace(new RegExp(`(\\s)${DE}${J}${A}${J}(?=\\s)`, 'gi'), (x, a: string, b: string, c: string) => (/[a-zéû]{3}/i.test(b + c) ? `${a}du ${b.replace('.', '')} au ${/^\d+$/.test(c) ? `${c} ${b.replace(/^\S+ /, '')}` : c}` : x))
  // (« dans deux jours », « pour quatre personnes »)
  r = r.replace(/(dans|pour) (\S+) (jours|semaines|heures|minutes|personnes)/g, (x, a: string, b: string, c: string) => { const v = n(b); return v === null ? x : `${a} ${NOMBRES[v] ?? v} ${c}` })
  return r.replace(/\s+/g, ' ').trim()
}

/** Les produits dits (« two bottles of milk and eggs »), sous leur nom français quand on les connaît. */
function produits(t: string, l: Autre, p: Produits): string {
  const et = { en: 'and', es: '(?:y|e)', pt: 'e', it: '(?:e|ed)', de: 'und' }[l], m = TOUS[l]
  if (p.vers(t)) return p.vers(t)!.toLowerCase()
  const morceaux = t.split(new RegExp(`\\s*,\\s*(?:${et}\\s+)?|\\s+${et}\\s+`, 'i')).filter(Boolean)
  const dits = morceaux.map((x) => {
    const nu = x.replace(m.article, ''), direct = p.vers(x) ?? p.vers(nu)
    if (direct) return direct
    const q = /^(\d+(?:[.,]\d+)? (?:\S+ de )?)(.+)$/.exec(p.preparer(nu)), y = q && p.vers(q[2])
    return y ? `${q![1]}${y}`.replace(/ de (?=[aeiouyéèêhœ])/i, ' d’') : null
  })
  if (dits.every((x) => x === null)) return t
  return morceaux.map((x, i) => (dits[i] ? dits[i]!.toLowerCase() : x)).join(' et ')
}

/** Les produits et les plats, comme la page les lit : `vers` donne le nom français (null : inconnu), `preparer` met la quantité devant. */
export type Produits = { vers: (nom: string) => string | null; preparer: (t: string) => string; /** « for Léa » → « pour Léa » */ prenoms: (t: string) => string }
const DATE = /(?:^| )(?:demain|aujourd’hui|après-demain|ce soir|ce midi|ce matin|cet après-midi|ce week-end|le week-end prochain|la semaine prochaine|(?:tous les )?(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)s?|le \d+(?:er)? [a-zéû]+|à (?:\d{1,2} h|midi|minuit)|dans \S+ (?:jours|semaines|heures?|minutes)|tous les (?:jours|mois|ans)|toutes les (?:deux )?semaines)(?= |$)/
const MOMENT_DEVANT = /^rappelle-moi de ((?:(?:demain|aujourd’hui|après-demain|ce soir|ce midi|ce matin|cet après-midi|(?:tous les )?(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)s?|le \d+(?:er)? [a-zéû]+|à \d{1,2} h(?: \d{2})?|à midi|dans \S+ (?:jours|semaines|heures?|minutes))(?: |$))+?)(?!(?:demain|aujourd’hui|après-demain|ce soir|ce midi|ce matin|cet après-midi|à \d|le \d))(?:de |di |to |daran,? |que |che )?(?=\S)(.+)$/
const PRIX = /\s+(?:for|at|about|around|por|a|da|per|für|um|à)\s+(?:[€$£]\s?)?(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?|dollars?|pounds?|reais)$/i
const IL_FAUT = /^(?:(?:i|we) (?:need|have) to|(?:hay|tengo|tenemos) que|(?:precisamos|preciso|temos que|tenho que)|(?:dobbiamo|devo|bisogna)|(?:wir müssen|ich muss))\s+/i
/** « Dinner Saturday at 8 » : le soir. */
const SOIREE = /\b(?:dinner|supper|evening|tonight|party|cena|cenar|noche|fiesta|jantar|noite|festa|sera|stasera|abendessen|abend|feier)\b/i
/** Un verbe du cerveau, puis ce qu'il prend. */
const FAIRE = /^(?:ajoute(?: un rendez-vous| un événement| une tâche)?|acheter|il faut(?: acheter)?|on n’a plus de|il n’y a plus de|j’ai acheté le|supprime|coche|je voudrais|c’est quand|c’est où|déplace|annule|rendez-vous)\s+/
/** « with the doctor », « beim Arzt », « dall’oculista » : chez qui, sans le petit mot */
const CHEZ = /^(ajoute un rendez-vous|rendez-vous) (?:(?:with|at|for|to|con|en|com|no|na|nos|nas|para|dal|dallo|dalla|dai|da|in|al|allo|alla|a|per|beim|bei|im|am|mit|zum|zur|für)\s+|(?:dall|all|nell)’)?(?:(?:the|an?|my|el|la|los|las|mi|os?|as?|il|lo|gli|le|der|dem|den|die|das|einer?|einem|meiner|meinem)\s+|l’)?(?=\S)/i
/** Une question que Nidoo ne connaît pas (« what's the weather ») : il le dit, il ne la note pas. */
const QUESTION = /^¿|^(?:what|when|where|who|how|why|which|qué|cuándo|dónde|quién|cómo|cuánto|por qué|o que|quando|onde|quem|como|quanto|por que|che cosa|cosa|dove|chi|come|perché|was|wann|wo|wer|wie|warum|welche[rsn]?)(?=\s|’|$)/i

/** Ce qui a été dit, dans les mots du cerveau. `genre` : celui de la demande ; « quand », « heure », « combien » pour une réponse. */
export function enFrancais(texte: string, l: Langue, genre: string, p: Produits): string {
  if (l === 'fr' || !(l in TOUS)) return texte
  const m = TOUS[l as Autre]
  let t = texte.replace(/[ʼ']/g, '’').replace(/\s+/g, ' ').trim().replace(/[?!.]+$/g, '').trim()
  t = t.replace(m.poli, '').trim().replace(m.poli, '').trim()
  const dansNidoo = m.appli.test(t)
  t = t.replace(m.appli, '').trim()
  if (genre === 'mot') return t
  if (genre === 'quand' || genre === 'heure' || genre === 'combien') return quand(genre === 'heure' && /^\d|^\p{L}+$/u.test(t) && !DATE.test(quand(t, l as Autre)) ? aHeureDite(t, l as Autre) : t, l as Autre)
  const brut = t
  let connue = false, produit = false
  for (const [de, r] of m.phrases) if (de.test(t)) { t = t.replace(de, r); connue = true; break }
  // un mot à la famille garde ses mots
  if (/^(?:dis à|écris à)/.test(t)) return l === 'de' && /\bdass\b/i.test(brut) ? t.replace(/(que |: )(ich|wir|er|sie|es|du|ihr) (.+) (\S+)$/i, '$1$2 $4 $3') : t
  if (!connue && genre === 'auto' && QUESTION.test(t)) return `comment ${t.replace(/^¿/, '')}`
  const prix = PRIX.exec(t)
  t = quand(p.prenoms(t.replace(PRIX, '')), l as Autre)
  if (prix) t += ` à ${prix[1]} euros`
  if (SOIREE.test(brut) && !/\d\s?a\.?m|\b(?:morning|mañana|manhã|mattina|morgens)\b/i.test(brut)) t = t.replace(/ à ([7-9]|1[01]) h(?= |$)/, (_, x: string) => ` à ${Number(x) + 12} h`)
  // ce qui s'achète et ce qui se mange a un nom français, le même pour toute la maison
  const ou = / à ma liste de courses| au menu| sur la liste/.exec(t), verbe = /^(?:est-ce qu’il y a du|ajoute|acheter|il faut(?: acheter)?|on n’a plus de|il n’y a plus de|j’ai acheté le|supprime|coche)\s+/.exec(t)
  if (genre === 'course' || genre === 'repas' || genre === 'auto' || ou) {
    const a = verbe ? verbe[0].length : 0, b = ou ? ou.index : t.length
    const dedans = t.slice(a, b), fin = / (?:pour (?:le |mon |\S+ personnes)|demain|ce soir|ce midi|aujourd’hui|après-demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|le \d|à \d)/.exec(` ${dedans}`)
    const nom = fin ? dedans.slice(0, Math.max(0, fin.index - 1)) : dedans, x = produits(nom.trim(), l as Autre, p)
    // « buy a gift for Mom » : rien qu'on connaisse, c'est une chose à faire, dans ses mots
    if (x === nom.trim() && /^(?:il faut )?acheter /.test(t) && genre !== 'course') return `ajoute une tâche ${quand(brut.replace(IL_FAUT, ''), l as Autre)}`
    produit = x !== nom.trim()
    if (produit) t = `${t.slice(0, a)}${x}${dedans.slice(nom.length)}${t.slice(b)}`.replace(/^il faut(?! acheter) /, 'il faut acheter ').replace(/plus de (?=[aeiouyéèêhœ])/i, 'plus d’')
  }
  // « remind me tomorrow at 9 to pay the rent » : le moment passe derrière
  t = t.replace(MOMENT_DEVANT, (_, a: string, b: string) => `rappelle-moi de ${b} ${a}`)
  // « den Klempner anzurufen » : « Klempner anrufen »
  if (l === 'de' && /^rappelle-moi de |^n’oublie pas de /.test(t)) t = t.replace(/^(\S+(?: \S+)? de )(?:den|die|das|der|dem) /, '$1').replace(/ ((?:an|ab|auf|aus|ein|mit|weg|raus|rein|vor|her|hin|nach|um|zurück|vorbei)?)zu ?(\p{L}+(?:en|ern|eln))(?= |$)/u, ' $1$2')
  // « the dentist » → « dentist » : le nom, sans son petit mot
  const v = FAIRE.exec(t), tete = v ? v[0] : '', suite = t.slice(tete.length)
  if (v || !connue) t = tete + suite.replace(m.article, '')
  t = t.replace(CHEZ, '$1 ')
  if (l === 'de') t = t.replace(/^((?:ajoute un )?rendez-vous \S*?)(ologen|therapeuten|orthopäden)(?=\s|$)/, (_, a: string, b: string) => a + b.replace(/n$/, '').replace(/therapeute$/, 'therapeut'))
  // « call the bank » est une chose à faire, « soccer practice Wednesday at 5 » un événement : le cerveau ne lit que les verbes français
  if (genre === 'auto' && (!connue || /^ajoute (?!un |une )/.test(t)) && !/ à (?:ma |mes |l’)| au menu/.test(t)) {
    const nu = t.replace(/^ajoute /, ''), dit = brut.replace(/^\S+ /, '')
    if (m.verbe.test(connue ? dit : brut)) t = `ajoute une tâche ${nu}`
    else if (!produit && DATE.test(nu) && !/^anniversaire|^rendez-vous/.test(nu) && !/ pour \S+ personnes/.test(nu)) t = `ajoute un événement ${nu}`
  }
  return dansNidoo && /^ajoute|^supprime|^coche/.test(t) ? `${t} dans Nidoo` : t
}
const JOURS_COURTS: Partial<Record<Autre, [RegExp, string[], string]>> = {
  en: [/(^|\s)(Mon|Tue|Tues|Wed|Thu|Thur|Thurs|Fri|Sat|Sun)\.?(?=\s|$)/g, ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], 'Su Mo Tu We Th Fr Sa'],
  de: [/(^|\s)(Mo|Di|Mi|Do|Fr|Sa|So)\.(?=\s|$)/g, ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], 'So Mo Di Mi Do Fr Sa'],
}
const DOIT: Record<Autre, RegExp> = {
  en: /^(\p{Lu}[\p{L}’-]*(?: (?:and )?\p{Lu}[\p{L}’-]*)?) (?:has to|have to|needs to|need to|must|should) /u, es: /^(\p{Lu}[\p{L}’-]*) (?:tiene que|debe|debería) /u, pt: /^(\p{Lu}[\p{L}’-]*) (?:tem que|tem de|precisa|deve) /u,
  it: /^(\p{Lu}[\p{L}’-]*) (?:deve|dovrebbe) /u, de: /^(\p{Lu}[\p{L}’-]*) (?:muss|soll|sollte) /u,
}
/** Ce qu'on tape dans l'appli (un événement, une tâche) : seulement le moment et la personne ; le nom reste dans ses mots. */
export function phraseTapee(t: string, l: Autre): string {
  const c = JOURS_COURTS[l]
  let x = t.replace(/[ʼ']/g, '’')
  if (c) x = x.replace(c[0], (_, a: string, b: string) => `${a}${c[1][c[2].split(' ').indexOf(b.slice(0, 2))]}`)
  // (« faire » : le cerveau de l'appli attend un verbe français ; il s'en va avec le reste)
  return quand(x, l).replace(DOIT[l], '$1 doit faire ')
}
/** Les moments qu'une phrase lue en français peut laisser dans un nom (« take out the trash ce soir »). */
export const MOMENTS = /(?:ce (?:soir|midi|matin)|cet après-midi|demain (?:soir|midi|matin|après-midi)|après-demain|demain|aujourd’hui|ce week-end|le week-end prochain|la semaine prochaine|cette semaine)(?=\s|$)/gi

/** « 3 », « half past four », « three thirty pm » en réponse à « At what time? » : avec le petit mot qui annonce l'heure. */
const aHeureDite = (t: string, l: Autre) => ({ en: 'at ', es: 'a las ', pt: 'às ', it: 'alle ', de: 'um ' }[l]) + t.replace(/^(?:at|a las?|às|as|alle|all’|um|gegen)\s+/i, '')
