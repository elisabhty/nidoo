// « Trouver ma plateforme scolaire » (Elisa, 28 déc.) : ce que chaque plateforme permet vraiment à un parent, vérifié dans son aide le
// 28 décembre 2026. `lien` : elle donne un lien de calendrier, Nidoo suit l'emploi du temps tout seul. `agenda` : elle range ses dates dans
// le calendrier du téléphone. `document` : elle ne donne qu'une page à voir ou un PDF. Les mots entre guillemets sont ceux de la plateforme,
// dans sa langue : ils ne se traduisent pas (« \u00a0 » : l'espace qui les tient).

export type Moyen = 'lien' | 'agenda' | 'document'
export type Plateforme = {
  id: string; nom: string; /** où on s'en sert ; vide : partout */ pays: string[]; moyen: Moyen
  /** ce qu'il faut toucher, dans l'ordre (sans « colle le lien ici ») */ etapes?: string[]
  /** elle donne les dates (devoirs, évènements), pas les heures de cours */ datesSeulement?: boolean
  /** les feuilles n'y sont pas en lettres latines : une photo ne se lit pas encore */ autreEcriture?: boolean
  /** l'aide où on l'a lu */ source?: string
}
const g = (t: string) => `«\u00a0${t}\u00a0»`

export const PLATEFORMES: readonly Plateforme[] = [
  // ───── France ─────
  { id: 'pronote', nom: 'PRONOTE', pays: ['FR'], moyen: 'lien', etapes: ['Ouvre PRONOTE sur l’ordinateur, puis « Informations personnelles › Compte ».', 'Cherche « Export au format iCal » et choisis le bon enfant.'], source: 'https://doc.index-education.com/en/pronote/parents/Student_Administration/Timetable.htm' },
  { id: 'ecoledirecte', nom: 'ÉcoleDirecte', pays: ['FR'], moyen: 'lien', etapes: ['Ouvre l’emploi du temps dans ÉcoleDirecte.', 'Cherche « Exporter » ou « Synchroniser mon calendrier ».'] },
  { id: 'skolengo', nom: 'Skolengo', pays: ['FR'], moyen: 'lien', etapes: ['Ouvre l’emploi du temps dans ton ENT.', 'Cherche « Exporter » ou « Synchroniser mon calendrier ».'] },
  // ───── Partout ─────
  { id: 'managebac', nom: 'ManageBac', pays: [], moyen: 'lien', etapes: [`Sur l’ordinateur, ouvre ${g('My Workspace')}, puis ${g('View All')} sur le calendrier du jour.`, `Touche ${g('Subscribe to Calendar')}.`], source: 'https://help.managebac.com/hc/en-us/articles/360018804712' },
  { id: 'veracross', nom: 'Veracross', pays: [], moyen: 'lien', etapes: [`Ouvre le portail des parents, puis ${g('Calendar Subscriptions')}.`, 'Copie le lien de l’emploi du temps de ton enfant.'], source: 'https://support.blakeschool.org/hc/en-us/articles/360049114492-Calendar-Subscriptions-in-the-myBlake-Portal' },
  { id: 'timeedit', nom: 'TimeEdit', pays: ['SE', 'NO', 'DK', 'NL'], moyen: 'lien', etapes: ['Ouvre ton emploi du temps dans TimeEdit.', 'Choisis « Subscribe ».'], source: 'https://internt.slu.se/globalassets/mw/stod-serv/utbildning/ld/system/timeedit/manual-te-viewer-view-schedules-and-make-reservations-students-eng.pdf#page=11' },
  { id: 'mytimetable', nom: 'MyTimetable', pays: ['NL', 'GB'], moyen: 'lien', etapes: ['Ouvre ton emploi du temps dans MyTimetable.', 'Choisis « Connect an external calendar ».'], source: 'https://manuals.uu.nl/en/manual/mytimetable-koppelen-aan-office-365/' },
  { id: 'moodle', nom: 'Moodle', pays: [], moyen: 'lien', datesSeulement: true, etapes: ['Ouvre le calendrier de Moodle et descends tout en bas.', `Touche ${g('Export calendar')}, puis ${g('Get calendar URL')}.`], source: 'https://docs.moodle.org/en/Calendar_export' },
  { id: 'finalsite', nom: 'Finalsite', pays: [], moyen: 'lien', datesSeulement: true, etapes: ['Ouvre le calendrier sur le site de l’école.', `Touche l’icône d’abonnement et choisis ${g('Standard iCal URL')}.`], source: 'https://www.chca-oh.org/my-all-school/ical-feed' },
  { id: 'canvas', nom: 'Canvas', pays: [], moyen: 'lien', datesSeulement: true, etapes: [`Ouvre ${g('Calendar')} dans le menu.`, `Touche ${g('Calendar Feed')}, à droite.`], source: 'https://community.canvaslms.com/docs/DOC-10691' },
  { id: 'google', nom: 'Google Agenda', pays: [], moyen: 'lien', etapes: ['Sur l’ordinateur, ouvre les paramètres du calendrier de l’école.', 'Copie l’« Adresse secrète au format iCal ».'] },
  { id: 'outlook', nom: 'Outlook', pays: [], moyen: 'lien', etapes: ['Sur l’ordinateur, ouvre les paramètres d’Outlook, puis « Calendriers partagés ».', 'Publie le calendrier et copie le lien ICS.'] },
  { id: 'brightspace', nom: 'Brightspace', pays: ['US'], moyen: 'lien', datesSeulement: true, etapes: [`Ouvre ${g('Calendar')}.`, `Touche ${g('Subscribe')} et garde ${g('All Calendars and Tasks')}.`], source: 'https://www.cdli.ca/help-centre/student/brightspace/calendar-subscriptions.html' },
  // ───── Amérique du Nord ─────
  { id: 'schoology', nom: 'Schoology', pays: ['US'], moyen: 'lien', datesSeulement: true, etapes: [`Ouvre ${g('Account Settings')}, en haut à droite.`, `Sous ${g('Share Your Schoology Calendar')}, touche ${g('Enable')}.`], source: 'https://docs.powerschool.com/SGYH/students/parents/personal-account-parent-settings' },
  { id: 'parentsquare', nom: 'ParentSquare', pays: ['US'], moyen: 'agenda', datesSeulement: true, etapes: [`Dans l’appli ParentSquare, active ${g('Automatically add events to the calendar')}.`], source: 'https://support.iusd.org/hc/en-us/articles/4881984339603' },
  { id: 'powerschool', nom: 'PowerSchool', pays: ['US'], moyen: 'document', etapes: [`Ouvre ${g('My Schedule')} et fais une capture de la semaine (${g('Week View')}).`], source: 'https://wsfcs.k12.nc.us/o/phs/page/powerschool-student-and-parent-users-guide' },
  // ───── Royaume-Uni ─────
  { id: 'arbor', nom: 'Arbor', pays: ['GB'], moyen: 'document', etapes: [`Ouvre ${g('Printable Timetable')} dans le portail des parents.`, `Choisis la semaine, puis ${g('Download')} : tu as un PDF.`], source: 'https://support.arbor-education.com/hc/en-us/articles/203791992' },
  { id: 'classcharts', nom: 'Class Charts', pays: ['GB'], moyen: 'document' },
  { id: 'sims', nom: 'SIMS', pays: ['GB'], moyen: 'document' },
  // ───── Allemagne, Autriche, Suisse, Pays nordiques ─────
  { id: 'webuntis', nom: 'WebUntis', pays: ['DE', 'AT', 'CH'], moyen: 'lien', etapes: ['Ouvre WebUntis sur l’ordinateur, puis ton profil.', `Dans l’accès aux données, touche ${g('Publish the calendar')}.`], source: 'https://webhelp.untis.at/HTML/WebHelp/uk/untis/wu_ical_kalender_abonnement.htm' },
  { id: 'schulmanager', nom: 'Schulmanager Online', pays: ['DE'], moyen: 'lien', datesSeulement: true, etapes: [`Ouvre ${g('Kalender')}.`, `Touche ${g('Kalender abonnieren')}, en bas à gauche.`], source: 'https://thg.pcom.de/images/sj24_25/SMO_Handout_für_Eltern.pdf' },
  { id: 'iserv', nom: 'IServ', pays: ['DE'], moyen: 'document' },
  { id: 'itslearning', nom: 'itslearning', pays: ['DE', 'NO', 'SE', 'DK', 'NL'], moyen: 'lien', etapes: [`Ouvre ${g('Calendar')}, puis les trois points en haut à droite.`, `Touche ${g('Get iCal feed')}.`], source: 'https://support.itslearning.com/en/support/solutions/articles/7000030560-calendar-overview-parent-' },
  // ───── Afrique et Moyen-Orient ─────
  { id: 'massar', nom: 'Massar', pays: ['MA'], moyen: 'document', etapes: ['Dans l’espace des parents, ouvre l’emploi du temps par semaine et fais une capture.'], source: 'https://moutamadris.ma' },
  { id: 'd6', nom: 'd6 Connect', pays: ['ZA'], moyen: 'document' },
  { id: 'edadmin', nom: 'Ed-admin', pays: ['ZA'], moyen: 'document' },
  { id: 'schooltry', nom: 'SchoolTry', pays: ['NG'], moyen: 'document' },
  { id: 'noor', nom: 'Noor (نور)', pays: ['SA'], moyen: 'document', autreEcriture: true, etapes: [`Ouvre ${g('الجدول المدرسي')}, puis l’icône d’impression : tu as un PDF.`], source: 'https://moe.gov.sa/ar/knowledgecenter/eservices' },
  { id: 'madrasati', nom: 'Madrasati (مدرستي)', pays: ['SA'], moyen: 'document', autreEcriture: true, etapes: [`Ouvre ${g('الجدول المدرسي')} dans le menu.`], source: 'https://www.moe.gov.sa/ar/services/unified-services-guide/schoolschedule' },
  { id: 'alef', nom: 'Alef Education', pays: ['AE'], moyen: 'document' },
  // ───── Asie ─────
  { id: 'fedena', nom: 'Fedena', pays: ['IN', 'NG'], moyen: 'document', etapes: [`Dans l’appli, ouvre ${g('Student Timetable')} et fais une capture.`], source: 'https://apps.apple.com/app/id1283163618' },
  { id: 'teachmint', nom: 'Teachmint', pays: ['IN'], moyen: 'document' },
  { id: 'entab', nom: 'Entab CampusCare', pays: ['IN'], moyen: 'document' },
  { id: 'parentsgateway', nom: 'Parents Gateway', pays: ['SG'], moyen: 'agenda', datesSeulement: true, etapes: [`Dans l’appli, ouvre une activité et touche ${g('Add to Calendar')}.`], source: 'https://www.silingpri.moe.edu.sg/parents/parents-gateway-app/' },
  { id: 'classi', nom: 'Classi', pays: ['JP'], moyen: 'document', autreEcriture: true },
  { id: 'c4th', nom: 'C4th', pays: ['JP'], moyen: 'document', autreEcriture: true },
  { id: 'neis', nom: 'NEIS (나이스)', pays: ['KR'], moyen: 'document', autreEcriture: true, etapes: [`Dans l’appli des parents, ouvre ${g('시간표')}.`], source: 'https://apps.apple.com/us/app/id6446389541' },
  { id: 'ealimi', nom: 'e알리미', pays: ['KR'], moyen: 'document', autreEcriture: true },
  { id: 'dingtalk', nom: 'DingTalk (钉钉)', pays: ['CN'], moyen: 'document', autreEcriture: true },
  { id: 'wecom', nom: 'WeCom (企业微信)', pays: ['CN'], moyen: 'document', autreEcriture: true },
]

// (les pays que src/lib/pays.ts ne connaît pas)
const FUSEAUX: Record<string, string> = { 'Asia/Seoul': 'KR', 'Asia/Riyadh': 'SA', 'Africa/Johannesburg': 'ZA', 'Africa/Lagos': 'NG', 'Asia/Singapore': 'SG', 'Asia/Dubai': 'AE' }
export const paysDuFuseau = (fuseau: string | undefined): string | null => FUSEAUX[fuseau ?? ''] ?? null
/** Les pays où on en connaît une, celui de la maison d'abord. L'outre-mer a les plateformes de la France. */
const DOM: Record<string, string> = { GP: 'FR', GF: 'FR', MQ: 'FR', RE: 'FR', NC: 'FR', PF: 'FR', MC: 'FR', YT: 'FR', PM: 'FR', CA: 'US' }
export const paysEcole = (code: string | null | undefined) => DOM[code ?? ''] ?? code ?? ''
export const PAYS_ECOLE = [...new Set(PLATEFORMES.flatMap((p) => p.pays))]

const alias: Record<string, string[]> = {
  google: ['Google Calendar', 'Google Kalender', 'Google カレンダー', 'Google 日历', 'تقويم Google', 'calendariodegoogle'],
  outlook: ['microsoft365', 'Office 365'], canvas: ['Instructure'], brightspace: ['D2L', 'Desire2Learn'],
}
const nu = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
/** Celles du pays (un lien d'abord), puis celles qu'on trouve partout ; une recherche regarde dans toutes. */
export function plateformesDe(pays: string, recherche = ''): { ici: Plateforme[]; partout: Plateforme[] } {
  const q = nu(recherche), rang = { lien: 0, agenda: 1, document: 2 }
  if (q) return { ici: PLATEFORMES.filter((p) => [p.nom, ...(alias[p.id] ?? [])].some(n => nu(n).includes(q))), partout: [] }
  return {
    ici: PLATEFORMES.filter((p) => p.pays.includes(paysEcole(pays))).sort((a, b) => rang[a.moyen] - rang[b.moyen]),
    partout: PLATEFORMES.filter((p) => !p.pays.length),
  }
}
