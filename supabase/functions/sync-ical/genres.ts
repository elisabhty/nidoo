// Ce que l'école a écrit, quelle que soit sa langue (Elisa, 28 déc. : « 中間試験 », « School closed », « Unterricht fällt aus ») : un examen,
// une sortie, une réunion, l'école fermée… Le texte de l'école ne change jamais ; Nidoo sait seulement ce que c'est, et le dit à côté.

export type Genre = 'cours' | 'examen' | 'devoir' | 'reunion' | 'sortie' | 'sport' | 'vacances' | 'ferme' | 'evenement'

/** Les accents ne comptent pas en écriture latine ; les autres écritures restent telles quelles. */
export const nu = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/[’‘`´]/g, "'")
// en écriture latine, des mots entiers (« test » n'est pas dans « contest ») ; ailleurs, les mots ne sont pas toujours séparés
// (sans regarder en arrière : l'appli s'en sert aussi pour importer des vacances, et les iPhone d'avant iOS 16.4 ne savent pas le faire)
const re = (latin: string, autres: string) => new RegExp(`(?:^|[^a-z])(?:${latin})(?![a-z])|${autres}`)

const ANNULE = re(
  "annule(?:e|s|es)?|supprime(?:e|s|es)?|prof(?:esseur|\\.)? absente?|absence (?:du |de )?prof(?:esseur)?|pas (?:de )?cours|"
  + 'cancell?ed|cancell?ation of class|no class(?:es)?(?: today)?|class dismissed|'
  + "cancelad[oa]s?|suspendid[oa]s?|no hay clases?|sin clases?|"
  + 'suspens[oa]s?|nao ha aulas?|sem aulas?|'
  + 'annullat[oaie]|sospes[oaie]|cancellat[oaie]|'
  + 'fallt aus|entfallt|entfallen|ausgefallen|unterrichtsausfall|stundenausfall|ausfall|abgesagt|'
  + 'vervalt|vervallen|uitgevallen|valt uit|geannuleerd|afgelast|odwolan[eya]|installd|aflyst|avlyst|iptal(?: edildi)?',
  '休講|中止|取り消し|キャンセル|휴강|취소|停课|停課|取消|ملغى|ملغاة|ملغي|الغاء|إلغاء|отмен')

const VACANCES = re(
  "vacances|conges scolaires|"
  + '(?:school|summer|winter|spring|autumn|fall|christmas|easter|thanksgiving|mid-?term|half-?term|term|february|october) (?:holidays?|break|vacation|recess)|half[- ]term|school holidays?|holidays|vacation|'
  + 'vacaciones|ferias|recesso(?: escolar)?|receso|vacanze|(?:schul|sommer|winter|herbst|oster|weihnachts|pfingst|fruhjahrs)?ferien|'
  + '(?:zomer|herfst|kerst|voorjaars|mei)?vakantie|ferie(?: zimowe| letnie)?|sportlov|(?:host|jul|sommar|pask)lov|tatili?|(?:somestr|yariyil|yaz|ara) tatili',
  '休暇|春休み|夏休み|冬休み|秋休み|방학|寒假|暑假|假期|春假|秋假|عطلة مدرسية|إجازة|اجازة|عطلة الربيع|عطلة الصيف|каникул|छुट्टियाँ|अवकाश')
const FERME = re(
  "(?:ecole|college|lycee|etablissement|creche) ferm(?:e|ee|es)|fermeture|jour ferie|ferie|pas d'ecole|pont (?:de |du )|journee pedagogique|"
  + '(?:school|campus|building|office)s? (?:is |are |will be )?closed|closed|no school|school closure|(?:public|bank|federal|national|state) holiday|holiday|day off|inset(?: day)?|staff (?:development|training|work) day|teacher work ?day|pupil[- ]free day|student[- ]free day|professional development day|snow day|'
  + 'cerrad[oa]|festivo|dia no lectivo|no lectivo|feriado|asueto|puente|fechad[oa]|dia nao letivo|recesso|chius[oa]|chiusura|festivita|'
  + 'geschlossen|schulfrei|unterrichtsfrei|feiertag|beweglicher ferientag|gesloten|vrije dag|studiedag|lesvrij|feestdag|dzien wolny|zamknieta|lovdag|studiedag|resmi tatil|kapali',
  '祝日|休業日|休校|代休|振替休日|휴교|공휴일|휴업일|放假|停學|闭校|عطلة|مغلقة|مغلق|выходной|अवकाश दिवस')
const EXAMEN = re(
  "examens?|exam|partiels?|controle|interro(?:gation)?|evaluations?|eval|devoir surveille|devoir sur table|ds|dst|bac blanc|brevet blanc|brevet|baccalaureat|epreuves?|oral de|"
  + 'exams?|examinations?|tests?|quiz(?:zes)?|mid-?terms?|finals?|assessments?|mocks?|sats?|gcses?|a-levels?|'
  + 'examen|examenes|pruebas?|parciales?|evaluacion(?:es)?|provas?|testes?|avaliac(?:ao|oes)|exames?|vestibular|verific(?:a|he)|esam[ei]|interrogazion[ei]|compito in classe|'
  + '(?:klassen|schul|probe|kurs)arbeit(?:en)?|klausur(?:en)?|prufung(?:en)?|abitur|schulaufgabe|toets(?:en)?|proefwerk|tentamen|repetitie|sprawdzian|egzamin|kartkowka|prov|sinav(?:i|lar|lari)?|yazili',
  '試験|テスト|考査|模試|시험|고사|평가|考试|考試|测验|測驗|期中|期末|امتحان|اختبار|экзамен|контрольн|परीक्षा')
const REUNION = re(
  "reunions?(?: parents)?|rencontre parents|conseil de classe|rendez-vous avec|entretien|"
  + "parents?'? ?s?'? (?:evening|night|meeting|teacher)|parent[- ]teacher(?: conference| meeting| association)?|conferences?|ptc|pta(?: meeting)?|open (?:house|evening|day)|back[- ]to[- ]school night|meeting|orientation|"
  + 'reunion(?:es)? de padres|tutoria|junta de padres|reuni(?:ao|oes)(?: de pais)?|colloqui(?:o)?|riunion[ei]|ricevimento|'
  + 'elternabend|elternsprechtag|elterngesprach|sprechtag|sprechstunde|lernentwicklungsgesprach|ouderavond|oudergesprek|rapportgesprek|zebranie|wywiadowka|foraldramote|utvecklingssamtal|veli toplantisi',
  '保護者会|懇談会?|面談|説明会|授業参観|학부모|상담|家长会|家長會|اجتماع|لقاء أولياء|родительск|अभिभावक')
const SORTIE = re(
  "sorties?(?: scolaire)?|voyage(?: scolaire)?|visite(?: de| du| au)?|classe (?:verte|de neige|decouverte|de mer)|"
  + '(?:field|school|class|day|residential) trips?|excursions?|outing|camp|'
  + "excursion(?:es)?|salida(?: escolar| didactica)?|visita|paseo|passeio|visita de estudo|gita(?: scolastica)?|uscita(?: didattica)?|viaggio(?: d'istruzione)?|"
  + '(?:klassen|schul|studien)(?:fahrt|ausflug|reise)|wandertag|ausflug|exkursion|schoolreis|excursie|kamp|wycieczka|utflykt|studiebesok|gezi(?:si)?',
  '遠足|修学旅行|社会科見学|校外学習|宿泊|수학여행|소풍|현장체험|春游|秋游|校外|رحلة|экскурс')
const SPORT = re(
  "journee (?:sportive|du sport)|fete du sport|cross(?: du college)?|"
  + 'sports? day|field day|swim(?:ming)? gala|athletics day|dia del deporte|jornada deportiva|dia do desporto|gincana|giornata (?:dello sport|sportiva)|sportfest|bundesjugendspiele|sportdag|dzien sportu|spor bayrami',
  '運動会|体育祭|球技大会|マラソン大会|운동회|체육대회|运动会|運動會|اليوم الرياضي')
const DEVOIR = re(
  "a rendre|devoirs?(?: maison)?|dm|"
  + 'homework|assignments?|due|is due|deadline|coursework|deberes|tareas?|entregas?|licao de casa|dever de casa|tpc|compiti|consegna|hausaufgaben?|abgabe|huiswerk|inleveren|praca domowa|laxa|odev(?:i|ler)?',
  '宿題|提出|숙제|과제|作业|作業|واجب|домашн')

/** Un cours annulé, dans la langue de l'école. */
export const annuleDit = (t: string) => ANNULE.test(nu(t))
/** Ce que c'est. `journee` : toute la journée (un cours, lui, a une heure). Une école fermée passe avant tout : « No school: exam grading ». */
export function genreDe(titre: string, journee: boolean): Genre {
  const t = nu(titre)
  if (/devoir (?:surveille|sur table|commun)/.test(t)) return 'examen'
  if (VACANCES.test(t) && (journee || !/cours|lesson|class/.test(t))) return 'vacances'
  if (journee && FERME.test(t)) return 'ferme'
  if (SPORT.test(t)) return 'sport'
  if (REUNION.test(t)) return 'reunion'
  if (EXAMEN.test(t)) return 'examen'
  if (SORTIE.test(t)) return 'sortie'
  if (DEVOIR.test(t)) return 'devoir'
  return journee ? 'evenement' : 'cours'
}
