// Les numéros d'urgence (Elisa, 3 déc. : « pouvoir également mettre les téléphones d'urgence, genre 17, 18 »), derrière
// le bouton « Urgences » de la Carte. Ceux de service-public.fr. Les secours d'abord, le 112 en tête (« en cas de
// doute »), puis, repliés, les autres numéros utiles. Le 114 se joint par écrit (pour qui ne peut pas parler ou
// entendre). Le centre antipoison : celui de Paris, qu'on peut joindre de partout en France.
import { lienAppel, lienMessage, numeroPropre } from './telephone'

export type Urgence = {
  numero: string
  nom: string
  /** pour quoi l'appeler, en quelques mots */
  pour: string
  /** le 114 : un SMS, pas un appel */
  sms?: boolean
  /** la pastille : le fond, puis le texte (neutre pour les numéros utiles) */
  fond: string
  encre: string
}

const NEUTRE = { fond: '#F0EFF3', encre: '#5B5670' }

/** Appeler les secours (gratuits, 24 h/24). */
export const SECOURS: readonly Urgence[] = [
  { numero: '112', nom: 'Urgence européenne', pour: 'En cas de doute', fond: '#FDE8E8', encre: '#C9252C' },
  { numero: '15', nom: 'SAMU', pour: 'Urgence médicale', fond: '#FDE8E8', encre: '#C9252C' },
  { numero: '17', nom: 'Police secours', pour: 'Danger, agression', fond: '#E3EEFB', encre: '#1F63B6' },
  { numero: '18', nom: 'Pompiers', pour: 'Incendie, accident', fond: '#FFE9DC', encre: '#C2410C' },
  { numero: '114', nom: 'Urgence par écrit', pour: 'Si tu ne peux pas parler ou entendre', sms: true, fond: '#E6F4EA', encre: '#1E7A3C' },
]

// Ailleurs qu'en France (27 déc. : l'appli parle six langues, on n'y vit pas toujours en France) : seulement les pays dont
// les numéros sont sûrs. Le 112 marche dans toute l'Union européenne ; pour les autres pays, l'écran dit d'appeler le numéro
// des secours de là-bas.
const ROUGE = { fond: '#FDE8E8', encre: '#C9252C' }, BLEU = { fond: '#E3EEFB', encre: '#1F63B6' }, ORANGE = { fond: '#FFE9DC', encre: '#C2410C' }
const TOUT = (numero: string): Urgence => ({ numero, nom: 'Urgences', pour: 'Police, pompiers, ambulance', ...ROUGE })
const police = (numero: string): Urgence => ({ numero, nom: 'Police', pour: 'Danger, agression', ...BLEU })
const pompiers = (numero: string): Urgence => ({ numero, nom: 'Pompiers', pour: 'Incendie, accident', ...ORANGE })
const ambulance = (numero: string): Urgence => ({ numero, nom: 'Ambulance', pour: 'Urgence médicale', ...ROUGE })
const AILLEURS: Record<string, readonly Urgence[]> = {
  ...Object.fromEntries(['DK', 'ES', 'GR', 'IE', 'IT', 'NL', 'PL', 'PT', 'RO', 'SE'].map((c) => [c, [TOUT('112')]])),
  DE: [{ ...TOUT('112'), pour: 'Pompiers et ambulance' }, police('110')],
  AT: [TOUT('112'), ambulance('144'), police('133'), pompiers('122')],
  BE: [TOUT('112'), police('101')],
  LU: [TOUT('112'), police('113')],
  CH: [TOUT('112'), ambulance('144'), police('117'), pompiers('118')],
  GB: [TOUT('999')],
  US: [TOUT('911')],
  BR: [police('190'), ambulance('192'), pompiers('193')],
}
/** Les secours de ce pays ; null : on ne les connaît pas. (La France et l'outre-mer : SECOURS.) */
export const secoursDe = (pays: string): readonly Urgence[] | null => AILLEURS[pays] ?? null

/** Les autres numéros utiles (repliés sous « Autres numéros utiles »). */
export const UTILES: readonly Urgence[] = [
  { numero: '0140054848', nom: 'Centre antipoison', pour: 'Produit, plante ou médicament avalé', ...NEUTRE },
  { numero: '3237', nom: 'Pharmacie de garde', pour: 'Numéro payant, 0,35 € la minute', ...NEUTRE },
  { numero: '119', nom: 'Enfance en danger', pour: 'Un enfant en danger ou maltraité', ...NEUTRE },
  { numero: '3018', nom: 'Harcèlement', pour: 'À l’école ou en ligne', ...NEUTRE },
  { numero: '3919', nom: 'Violences femmes info', pour: 'Écoute et conseils, anonyme', ...NEUTRE },
  { numero: '3114', nom: 'Prévention du suicide', pour: 'Pour soi ou pour un proche', ...NEUTRE },
  { numero: '115', nom: 'Samu social', pour: 'Une personne à la rue', ...NEUTRE },
]

/** Tous les numéros (pour les vérifier). */
export const URGENCES: readonly Urgence[] = [...SECOURS, ...UTILES]

/** Un brouillon à vérifier et compléter, même sans accès à la géolocalisation.
 *  Ne présume ni de la situation ni de l’identité de la victime. */
export function messageSms114(ici: { adresse: string | null; lat: number; lon: number } | null): string {
  const adresse = ici?.adresse?.trim()
  const lignes = [
    'J’ai besoin de secours.',
    'Situation : ',
    `Lieu (adresse à vérifier et compléter) : ${adresse ?? ''}`,
    'Étage / accès : ',
    'Nom et âge de la victime : ',
  ]
  if (ici && Number.isFinite(ici.lat) && Number.isFinite(ici.lon)) {
    lignes.push(`Position GPS approximative : ${ici.lat.toFixed(5)}, ${ici.lon.toFixed(5)}`)
  }
  return lignes.join('\n')
}

/** Le lien ouvre Messages. Le corps est une tentative de préremplissage : Safari peut l’ignorer.
 *  L’utilisateur garde la main sur le contenu et l’envoi. */
export const lienUrgence = (u: Urgence, texte?: string | null) =>
  u.sms ? `${lienMessage(u.numero)}&body=${encodeURIComponent(texte || messageSms114(null))}` : lienAppel(u.numero)

/** Ce que VoiceOver lit : « Appeler le 15, SAMU : urgence médicale ». */
export function libelleUrgence(u: Urgence, affiche: string): string {
  const pour = u.pour.charAt(0).toLowerCase() + u.pour.slice(1)
  if (u.sms) return `Écrire un SMS au ${u.numero}, ${u.nom} : ${pour}`
  if (u.numero.length <= 4) return `Appeler le ${u.numero}, ${u.nom} : ${pour}`
  return `Appeler le ${u.nom.toLowerCase()}, ${affiche} : ${pour}`
}

/** Un point sur une carte, que tout le monde peut ouvrir (Elisa, 15 déc. : « et si la personne n'a pas Plans ? ») :
 *  un lien Google Maps s'ouvre dans l'appli Google Maps si elle est là, sinon dans le navigateur, sur iPhone comme sur
 *  Android. Rien que des chiffres : il ne se coupe pas en deux dans un SMS. */
export const lienCarte = (lat: number, lon: number) => `https://maps.google.com/?q=${lat.toFixed(5)},${lon.toFixed(5)}`

/** « Prévenir mes proches » : Messages s'ouvre, mes contacts d'urgence déjà en destinataires, le message écrit
 *  (rien ne part tout seul). Plusieurs destinataires : la forme « sms://open?addresses= » de l'iPhone. */
export function lienPrevenir(numeros: readonly string[], texte: string): string {
  const n = numeros.map((x) => numeroPropre(x)).filter((x): x is string => !!x)
  const corps = encodeURIComponent(texte)
  if (n.length <= 1) return `sms:${n[0] ?? ''}&body=${corps}`
  return `sms://open?addresses=${n.join(',')}/&body=${corps}`
}

export const SMS_PAR_DEFAUT = 'J’ai besoin d’aide. Peux-tu m’appeler tout de suite ?'

/** Le modèle seul reste sur ce téléphone. La position n'est jamais enregistrée avec lui. */
export function lireModeleSms(cle: string): string | null {
  try { return localStorage.getItem(cle) || null } catch { return null }
}

export function ecrireModeleSms(cle: string, texte: string): boolean {
  try {
    if (texte.trim()) localStorage.setItem(cle, texte)
    else localStorage.removeItem(cle)
    return true
  } catch { return false }
}

export const DUREE_DERNIERE_POSITION_URGENCE = 5 * 60 * 1000

/** Même brouillon pour chaque contact. Seul un relevé autorisé et récent peut y figurer. */
export function messagePrevenir(
  ici: { adresse: string | null; lat: number; lon: number; quand: string } | null,
  maintenant = Date.now(),
  modele = '',
  traduire: (texte: string) => string = (texte) => texte,
): string {
  const aide = modele.trim() || traduire(SMS_PAR_DEFAUT)
  if (!ici) return aide
  const age = maintenant - Date.parse(ici.quand)
  if (!(age >= 0 && age < DUREE_DERNIERE_POSITION_URGENCE && Math.abs(ici.lat) <= 90 && Math.abs(ici.lon) <= 180)) return aide
  return [aide, '', traduire('Ma position actuelle'), ici.adresse?.trim() || null, lienCarte(ici.lat, ici.lon)]
    .filter((ligne) => ligne != null).join('\n')
}

/** Ce qu'« Urgences » montre en s'ouvrant : « Qui appeler ? » (le bouton de la Carte, et le widget), le message prêt pour
 *  mon contact principal, ou le formulaire d'un contact (le widget « Urgences », Elisa, 3 déc.). */
export type ModeUrgences = 'appeler' | 'prevenir' | 'contact'

/** Le lien d'un widget (« urgences/prevenir ») en ce qu'il faut montrer ; null : pas pour « Urgences ». */
export function urgenceDuChemin(chemin: string): ModeUrgences | null {
  const [quoi, mode] = chemin.split('/')
  if (quoi !== 'urgences') return null
  return mode === 'prevenir' || mode === 'contact' ? mode : 'appeler'
}

