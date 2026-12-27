// Une phrase du dictionnaire commence par une majuscule ; au milieu d'une autre phrase, elle la perd… sauf quand la langue
// la garde : les noms en allemand (« ein Termin »), les jours et les mois en anglais (« on Monday »), les noms propres partout.
import type { Langue } from './moteur'

const PARTOUT = new Set(['Nidoo', 'NIDOO', 'Mochi', 'Bambou', 'Famille+', 'Siri', 'Apple', 'Google', 'Spotify', 'TikTok', 'Instagram', 'YouTube', 'Facebook', 'WhatsApp', 'iPhone', 'QR', 'PDF', 'GPS', 'SMS', 'TV', 'OK', 'Halloween', 'Wi-Fi', 'Lego', 'Tetris', 'Noël'])
const PROPRES: Record<Langue, Set<string>> = {
  fr: new Set(),
  en: new Set(['I', 'I’m', 'I’ll', 'I’ve', 'I’d', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'Christmas', 'Easter', 'Advent', 'Mom', 'Dad', 'Grandma', 'Grandpa', 'Santa', 'Face', 'France', 'Paris', 'Europe', 'European', 'French', 'English', 'Spanish', 'Italian', 'Portuguese', 'German', 'Epiphany', 'Candlemas', 'Pentecost', 'Ramadan', 'Eid', 'Hanukkah', 'Diwali', 'Valentine’s', 'Mother’s', 'Father’s', 'New']),
  es: new Set(['Navidad', 'Pascua', 'Adviento', 'Nochebuena', 'Nochevieja', 'Papá', 'Mamá', 'Francia', 'París', 'Europa', 'Ramadán', 'San', 'Santa', 'Reyes']),
  pt: new Set(['Natal', 'Páscoa', 'Advento', 'Ano-Novo', 'Réveillon', 'Papai', 'França', 'Paris', 'Europa', 'Ramadã', 'São', 'Carnaval']),
  it: new Set(['Natale', 'Pasqua', 'Avvento', 'Capodanno', 'Babbo', 'Francia', 'Parigi', 'Europa', 'San', 'Santa', 'Ramadan', 'Epifania', 'Ognissanti', 'Ferragosto']),
  de: new Set(),
}
// En allemand, tout nom garde la sienne : on ne la retire qu'aux petits mots, aux adjectifs et aux verbes reconnus.
const PETITS = new Set(('ab aber alle allein allem allen aller alles als also am an andere anderen anderer anderes auch auf aufs aus außer bald bei beide beiden beim bereits bis bist da dabei dafür damit danach dann daran das dass dein deine deinem deinen deiner deines dem den denn der des dich die dies diese diesem diesen dieser dieses dir doch dort du durch ein eine einem einen einer eines einfach einige er erst erste ersten erster erstes es etwa etwas euch euer eure eurem euren eurer fast fertig für fürs ganz gar gegen gemeinsam genau gerade gern gestern gibt gleich gut gute guten guter gutes halb hallo hast hat habt hier hinter hin ich ihm ihn ihr ihre ihrem ihren ihrer im immer in ins ist ja jede jedem jeden jeder jedes jemand jemandem jetzt kein keine keinem keinen keiner klein kleine kleinen kleiner kleines kommt kurz lang lange länger leer letzte letzten letzter letztes links los man manchmal mein meine meinem meinen meiner mehr mehrere mich mir mit morgen morgens nach nachher nächste nächsten nächster nächstes nah neben nein neu neue neuen neuer neues nicht nichts nie niemand noch nur ob oben oder offen oft ohne pro rechts schon sehr sein seine seinem seinen seiner seit selbst sich sie sind so sobald sofort sogar später statt teils über übermorgen um und unser unsere unserem unseren unserer unten unter uns viel viele vielen von vom vor vorher vorgestern wann war warum was weg weil weiter wem wen wenig weniger wenn wer werden wie wieder wir wird wo zu zuerst zum zur zurück zusammen zwei zwischen heute abends mittags nachts täglich wöchentlich monatlich jährlich ab mindestens höchstens ungefähr circa drei vier fünf sechs sieben acht neun zehn elf zwölf bitte danke willkommen müde krank wütend stolz froh gestresst ruhig entspannt besorgt verliebt nervös kaputt super schlecht toll happy gerührt zufrieden aufgeregt gelangweilt einsam wach leise laut warm kalt süß lecker rot blau grün gelb rosa lila weiß schwarz grau braun dunkel hell frisch').split(' '))
const NOMS_EN_T = /^(?:Quiche|Lasagne|Mousse|Suppe|Tarte|Pasta|Gerät|Gericht|Gesicht|Gewicht|Geburt|Gebiet|Geschäft|Geist|Gestalt|Gewalt|Gast|Verlust|Verbot|Vertrag|Bericht|Bett|Besuch|Bedarf|Betrag|Erfolg|Ergebnis|Erlaubnis|Unterricht|Aufsicht|Übersicht|Nachricht|Ansicht|Absicht|Schicht|Licht|Woche|Zeit|Zeitig)/
const ADJ = /(?:lich|liche|lichen|licher|liches|ig|ige|igen|iger|iges|isch|ische|ischen|ischer|isches|bar|bare|baren|los|lose|losen|voll|volle|vollen|sam|frei|freie|freien)$/
const PARTICIPE = /^(?:ge|be|er|ver|ent|zer|ab|an|auf|aus|ein|hin|mit|nach|vor|weg|zu|zurück|zusammen|über|unter|hinzu).*(?:t|te|ten|ter|tes)$|^(?:ge|abge|ange|aufge|ausge|einge|hinge|mitge|nachge|vorge|wegge|zuge|zurückge|hinzuge|ver|be|ent|er)[a-zäöüß]+en$/

/** Les noms allemands du dictionnaire (scripts/langues-dico.mjs). */
let NOMS: ReadonlySet<string> = new Set()
export const apprendreNoms = (l: string) => { NOMS = new Set(l.split(' ')) }

const premier = (t: string) => /^[\p{L}\p{M}\d’'+-]+/u.exec(t)?.[0] ?? ''
/** « Heute Abend » → « heute Abend » ; « Termin » reste « Termin » ; « Monday » reste « Monday ». */
export function sansMajuscule(t: string, l: Langue): string {
  const m = premier(t)
  if (!m || PARTOUT.has(m) || PROPRES[l].has(m) || /^.[\p{L}’'+-]*\p{Lu}/u.test(m)) return t
  const bas = t.charAt(0).toLowerCase() + t.slice(1)
  if (l !== 'de') return bas
  const b = m.toLowerCase()
  if (PETITS.has(b)) return bas
  if (NOMS.has(m) || NOMS_EN_T.test(m) || /(?:beeren?|feigen?|honig|essig|teig|fisch|tisch|fleisch)$/.test(b)) return t
  // « Rote Zwiebel », « Neuer Termin » : un adjectif devant un nom
  if (/^\S+(?:e|en|er|es) \p{Lu}/u.test(t)) return bas
  if (/(?:ung|heit|keit|schaft|tion|nis|tät|chen|lein|ling|ment)(?:en|s|e)?$/.test(b)) return t
  // (un mot seul, ou suivi d'un point : « Gesendet », « Fertig », « Erledigt »)
  if (ADJ.test(b) || (PARTICIPE.test(b) && b.length > 5 && (/^\S+[.…!]?$/.test(t) || /^\S+(?:te|ten|ter|tes|ene|enen|ener|enes) \p{Lu}/u.test(t)))) return bas
  return t
}
