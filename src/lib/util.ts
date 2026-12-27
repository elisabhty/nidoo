import { heureLocale } from '../langues/dates'
import { aussiMaison, ecrireA, horlogeDe, lireA } from './fuseau'
import { cielDe, lieuDuCiel, type Ciel } from './soleil'
import type { Repete } from './types'

export const todayKey = (d = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export const isToday = (iso: string | null) => !!iso && todayKey(new Date(iso)) === todayKey()

export function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'à l’instant'
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`
  // des jours du calendrier, pas des tranches de 24 h : vendredi soir, lu dimanche matin, n'était pas « hier »
  const d = joursAvantDate(new Date(), new Date(iso))
  if (d === 1) return 'hier'
  if (d < 7) return `il y a ${d} j`
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
}

/** La même chose en début de ligne : « Hier », « Il y a 5 min », « À l’instant » (Elisa, 30 nov. : « Hier » avec
 *  une majuscule). Au milieu d'une phrase (« modifiée hier »), on garde ago(). */
export const Ago = (iso: string): string => {
  const t = ago(iso)
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** Ce qu'il faut savoir d'un événement pour placer ses dates. */
type Quand = { starts_at: string; yearly: boolean; weekly?: boolean; repete?: Repete | null; ends_on?: string | null; all_day?: boolean; fuseau?: string | null }

/** Le rythme d'un événement qui revient (null s'il n'a lieu qu'une fois). Les anciens événements n'ont que weekly / yearly. */
export const repeteDe = (q: Quand): Repete | null => q.repete ?? (q.yearly ? 'annee' : q.weekly ? 'semaine' : null)
/** Les choix de « Répéter », dans l'ordre de la liste. */
export const REPETITIONS: { v: Repete | null; label: string }[] = [
  { v: null, label: 'Jamais' },
  { v: 'jour', label: 'Chaque jour' },
  { v: 'semaine', label: 'Chaque semaine' },
  { v: '2semaines', label: 'Toutes les 2 semaines' },
  { v: 'mois', label: 'Chaque mois' },
  { v: 'annee', label: 'Chaque année' },
]

export const minuit = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const plusJours = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes())

/** Combien de jours en plus du premier (0 pour un événement d'un seul jour). */
export function joursEnPlus(e: Quand): number {
  if (!e.ends_on) return 0
  const [y, m, j] = e.ends_on.split('-').map(Number)
  return Math.max(0, Math.round((new Date(y, m - 1, j).getTime() - minuit(new Date(e.starts_at)).getTime()) / 86400000))
}

/**
 * La prochaine fois d'un événement, ou celle qui est en cours : un anniversaire revient chaque année,
 * une activité chaque semaine, et un week-end en cours compte encore jusqu'à son dernier jour.
 * Accepte aussi l'ancienne forme (starts_at, yearly).
 */
export function nextOccurrence(e: Quand | string, yearly = false, from = new Date()): Date {
  const q: Quand = typeof e === 'string' ? { starts_at: e, yearly } : e
  // il revient à l'heure de là où il a été noté (ou de la maison, vu de loin) : ses dates se comptent sur cette horloge-là, puis
  // se lisent ici. Le plus souvent c'est la même, et rien de tout ça ne sert.
  const zone = q.all_day || !repeteDe(q) || typeof e === 'string' ? null : horlogeDe(q.fuseau)
  if (!zone) return prochaineFois(q, from)
  const la: Quand = { ...q, starts_at: lireA(new Date(q.starts_at), zone).toISOString() }
  const jour = minuit(from), duree = joursEnPlus(la)
  let n = prochaineFois(la, plusJours(lireA(jour, zone), -1))
  for (let i = 0; i < 4; i++) {
    const ici = ecrireA(n, zone)
    if (plusJours(minuit(ici), duree) >= jour) return ici
    n = prochaineFois(la, plusJours(minuit(n), duree + 1))
  }
  return ecrireA(n, zone)
}
function prochaineFois(q: Quand, from: Date): Date {
  const d = new Date(q.starts_at)
  const duree = joursEnPlus(q)
  const jour = minuit(from)
  const r = repeteDe(q)
  const encore = (n: Date) => plusJours(minuit(n), duree) >= jour // cette fois-là touche encore aujourd'hui
  if (r === 'annee') {
    // Le 29 février revient le 28 les années non bissextiles, sans perdre le 29 d’origine.
    const le = (a: number) => new Date(a, d.getMonth(), Math.min(d.getDate(), new Date(a, d.getMonth() + 1, 0).getDate()), d.getHours(), d.getMinutes())
    // celle de l'an dernier, si elle a passé le Nouvel An : « Au ski, du 28 décembre au 3 janvier »
    const avant = le(jour.getFullYear() - 1)
    if (duree && avant >= minuit(d) && encore(avant)) return avant
    const n = le(jour.getFullYear())
    return encore(n) ? n : le(jour.getFullYear() + 1)
  }
  if (minuit(d) >= jour || !r) return d
  if (r === 'mois') {
    // le même jour chaque mois (le 31 tombe le dernier jour des mois plus courts)
    const le = (a: number, m: number) => new Date(a, m, Math.min(d.getDate(), new Date(a, m + 1, 0).getDate()), d.getHours(), d.getMinutes())
    const ce = le(jour.getFullYear(), jour.getMonth())
    if (minuit(ce) > jour) {
      const avant = le(jour.getFullYear(), jour.getMonth() - 1)
      return encore(avant) ? avant : ce
    }
    return encore(ce) ? ce : le(jour.getFullYear(), jour.getMonth() + 1)
  }
  // tous les jours, chaque semaine, une semaine sur deux : la dernière fois qui touche encore aujourd'hui, sinon la prochaine
  const pas = r === 'jour' ? 1 : r === '2semaines' ? 14 : 7
  const ecart = Math.round((jour.getTime() - minuit(d).getTime()) / 86400000)
  let n = plusJours(d, ecart - (ecart % pas))
  if (!encore(n)) n = plusJours(n, pas)
  return n
}

/** Le dernier jour d'une fois de l'événement (le même jour s'il ne dure qu'un jour). */
export function finDe(e: Quand, at: Date): Date {
  return plusJours(minuit(at), joursEnPlus(e))
}

/** L'événement a-t-il lieu ce jour-là ? Renvoie alors l'heure de début de cette fois-là. */
export function occursOn(e: Quand, day: Date): Date | null {
  const n = nextOccurrence(e, false, day)
  const debut = minuit(n)
  const j = minuit(day)
  if (j < debut || j > finDe(e, n)) return null
  return new Date(j.getFullYear(), j.getMonth(), j.getDate(), n.getHours(), n.getMinutes())
}

/** Retrouve le début de l’occurrence choisie, même si la case ouverte est son dernier jour. */
export function dateEvenementAffichee(e: Quand, choisie?: Date): Date {
  return choisie && occursOn(e, choisie) ? nextOccurrence(e, false, choisie) : nextOccurrence(e)
}

/** « Du 28 au 29 novembre », « Tous les mercredis »… : la petite ligne qui dit quand ça revient ou combien ça dure. */
export function rythme(e: Quand, at: Date): string | null {
  const r = repeteDe(e)
  const jourSemaine = at.toLocaleDateString('fr-FR', { weekday: 'long' })
  if (r === 'jour') return 'Tous les jours'
  if (r === 'semaine') return `Tous les ${jourSemaine}s`
  if (r === '2semaines') return `Un ${jourSemaine} sur deux`
  if (r === 'mois') {
    const n = new Date(e.starts_at).getDate()
    return `Tous les mois, le ${n === 1 ? '1er' : n}`
  }
  const n = joursEnPlus(e)
  if (!n) return null
  // (`at` peut être un jour au milieu : le 26 décembre, les vacances de Noël restent « Du 19 décembre au 3 janvier »)
  const debut = nextOccurrence(e, false, at), fin = finDe(e, debut)
  const memeMois = fin.getMonth() === debut.getMonth() && fin.getFullYear() === debut.getFullYear()
  return `Du ${debut.toLocaleDateString('fr-FR', memeMois ? { day: 'numeric' } : { day: 'numeric', month: 'long' })} au ${fin.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
}

/** Jours civils locaux : ni l’heure ni le passage à l’heure d’été ne changent le compte. */
export function joursAvantDate(date: Date, reference = new Date()): number {
  const jour = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return (jour(date) - jour(reference)) / 86400000
}

/** Pour l’occurrence réellement montrée (pas le prochain anniversaire si l’on consulte une date passée). */
export function libelleCompteAReboursAnniversaire(date: Date, reference = new Date()): string | null {
  const jours = joursAvantDate(date, reference)
  if (!Number.isFinite(jours) || jours < 0 || jours > 30) return null
  return jours === 0 ? 'Aujourd’hui 🎉' : jours === 1 ? 'Demain' : `Dans ${jours} jours`
}

export function dayLabel(d: Date): string {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(d) - start(new Date())) / 86400000)
  if (diff === 0) return 'Aujourd’hui'
  if (diff === 1) return 'Demain'
  if (diff > 1 && diff < 7) return d.toLocaleDateString('fr-FR', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase())
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
}
/** L'heure à la française, sans espace : « 9h30 », « 12h00 » (Elisa, 21 novembre). */
export const timeLabel = (d: Date) => heureLocale(d.getHours(), d.getMinutes()) ?? `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`

/** Quand a lieu un événement, sur une seule ligne dans « À venir ». Le jour et le mois se lisent déjà à gauche et en
 *  titre : plus loin qu'une semaine, la ligne dit dans combien de temps, à la place de la date (Elisa, 17 déc. : le
 *  « Dans 25 jours » violet, sur sa ligne à lui, se confondait avec le lieu qui se touche).
 *  « Demain · 10h00 · Tous les jeudis », « Dans 8 jours · 16h00 », « Du 28 au 29 novembre · dans 11 jours ».
 *  `premier` : le premier événement de ce jour-là ; les suivants ne redisent pas le jour (« 12h00 »).
 *  `date` : rien d'autre ne dit le mois (le filtre Anniversaires) : « 11 janvier 2027 · dans 25 jours ». */
export function quandListe(e: Quand & { kind: string; all_day: boolean }, at: Date, o: { auj: Date; premier: boolean; date?: boolean }): string {
  // à la suite d'une date : en minuscules, et jamais coupé en deux lignes
  const petit = (t: string) => (t.charAt(0).toLowerCase() + t.slice(1)).replace(/ /g, '\u00a0')
  const suite = (...t: (string | null | undefined | false)[]) => t.filter(Boolean).join(' · ')
  if (e.kind === 'anniversaire') {
    const compte = libelleCompteAReboursAnniversaire(at, o.auj)
    if (compte && !o.date) return compte
    return suite(at.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(o.date && at.getFullYear() !== o.auj.getFullYear() ? { year: 'numeric' } : {}) }), compte && petit(compte))
  }
  const dans = joursAvantDate(at, o.auj)
  const loin = o.premier && dans >= 7 && dans <= 60 ? `Dans ${dans} jours` : null
  const enCours = at < o.auj ? 'En ce moment' : null
  // (en voyage, l'heure de la maison à côté : « 20h00 (14h00 à Paris) »)
  const heure = e.all_day ? '' : timeLabel(at) + aussiMaison(at, e.fuseau)
  const r = rythme(e, at)
  const rep = repeteDe(e)
  // plusieurs jours : les deux dates restent, la seconde n'est écrite nulle part ailleurs
  if (r && (!rep || rep === 'annee')) return suite(enCours, r, loin && petit(loin))
  const quand = o.premier ? suite(enCours ?? loin ?? dayLabel(at), heure) : heure || 'Toute la journée'
  return suite(quand, rep === 'annee' ? 'chaque année' : r)
}

export function greeting(d = new Date()): string {
  const h = d.getHours()
  if (h < 5) return 'Encore debout'
  if (h < 12) return 'Bonjour'
  if (h < 18) return 'Coucou'
  return 'Bonsoir'
}
export type Season = 'printemps' | 'ete' | 'automne' | 'hiver' | 'noel'
/** La saison de la maison : Noël du 1er décembre au 6 janvier. */
export function season(d = new Date()): Season {
  const m = d.getMonth() + 1
  const day = d.getDate()
  if (m === 12 || (m === 1 && day <= 6)) return 'noel'
  if (m <= 2) return 'hiver'
  if (m < 6 || (m === 6 && day < 21)) return m === 3 && day < 20 ? 'hiver' : 'printemps'
  if (m < 9 || (m === 9 && day < 22)) return 'ete'
  return 'automne'
}
export const SEASON_LABEL: Record<Season, string> = { printemps: 'Printemps', ete: 'Été', automne: 'Automne', hiver: 'Hiver', noel: 'Noël' }

/** Le ciel de la maison : le vrai soleil, là où on habite (src/lib/soleil.ts). */
export const dayPhase = (d = new Date(), endroits?: Parameters<typeof lieuDuCiel>[0]): Ciel => cielDe(d, lieuDuCiel(endroits))

/** Réduit une photo avant l'envoi : JPEG, grand côté limité. */
export async function compressImage(file: Blob, max = 1280, quality = 0.8): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = () => rej(new Error('IMAGE_ILLISIBLE'))
      i.src = url
    })
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k)
    c.height = Math.round(img.height * k)
    const ctx = c.getContext('2d')!
    // le JPEG n'a pas de transparence : un fond blanc (sinon un PNG détouré devient noir)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('IMAGE_ILLISIBLE'))), 'image/jpeg', quality))
  } finally {
    URL.revokeObjectURL(url)
  }
}
export const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = () => rej(r.error)
    r.readAsDataURL(b)
  })

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)

const ERRORS: Record<string, string> = {
  ACCES_PREPARATIFS: 'Seules les personnes qui voient cet événement peuvent voir ses préparatifs.',
  LIMITE_BILLETS: 'Cet événement a déjà 12 pièces jointes.',
  AUTEUR_SEUL: 'Seule la personne qui l’a ajouté peut le changer.',
  CORBEILLE_REFUSEE: 'Seuls son auteur et la personne qui a créé la maison peuvent le supprimer.',
  NOTE_PAS_A_TOI: 'Seule la personne qui a écrit cette note peut la modifier.',
  SUPPRESSION_REFUSEE: 'Seuls son auteur et la personne qui a créé la maison peuvent le supprimer.',
  MODIFICATION_REFUSEE: 'Seule la personne qui l’a écrit peut modifier ce commentaire.',
  COMMENTAIRE_VIDE: 'Écris quelques mots avant d’enregistrer.',
  FORMAT_SOUVENIR_INVALIDE: 'Ce format n’est pas pris en charge. Choisis un autre fichier.',
  FICHIER_VIDE: 'Ce fichier est vide. Choisis-en un autre.',
  VIDEO_TROP_LOURDE: 'Choisis une vidéo de moins de 25 Mo.',
  VOCAL_TROP_LOURD: 'Choisis un audio de moins de 10 Mo.',
  IMAGE_TROP_LOURDE: 'Choisis une image de moins de 8 Mo.',
  PHOTO_DU_FIL_INACCESSIBLE: 'Cette photo n’est plus disponible dans le fil. Actualise puis réessaie.',
  MICRO_INDISPONIBLE: 'L’enregistrement n’est pas disponible ici. Tu peux importer un audio.',

  PAS_ADMIN: 'Seul le créateur du dossier peut faire ça.',
  DOSSIER_INCONNU: 'Ce dossier n’existe plus ou tu n’y as plus accès.',
  STOCKAGE_PLEIN: 'La mémoire de démo de ce téléphone est pleine. Supprime quelques photos.',
  CODE_INCONNU: 'Oups, ce code ne semble pas fonctionner. Vérifie-le ou demande un nouveau code à ton proche.',
  FAMILLE_PLEINE: 'Cette maison est complète. Avec Famille+, elle accueille jusqu’à 15 membres.',
  LIMITE_MAISONS: 'La version gratuite permet de créer une seule maison. Famille+ en débloque plusieurs.',
  PAS_ASSEZ_ETOILES: 'Pas encore assez d’étoiles pour cette décoration.',
  NON_CONNECTE: 'Connexion impossible pour le moment.',
  IMAGE_ILLISIBLE: 'Cette photo n’a pas pu être lue.',
  ANONYME_DESACTIVE: 'La connexion sans compte n’est pas encore activée sur le serveur.',
  CODE_EXPIRE: 'Ce code a expiré. Demande un nouveau code à ton proche.',
  TROP_D_ESSAIS: 'Trop de codes essayés. Réessaie dans une heure.',
  TROP_DE_DEMANDES: 'Trop de demandes en attente pour le moment.',
  PAS_RESPONSABLE: 'Seul un responsable de la famille peut faire ça.',
  DEMANDE_INCONNUE: 'Cette demande a déjà reçu sa réponse.',
  TROP_DE_REFUS: 'Tu as déjà demandé plusieurs fois à rejoindre cette maison. Parles-en avec tes proches avant de réessayer.',
  PAS_CREATEUR: 'Seule la personne qui a créé la maison peut changer ce réglage.',
  DERNIER_RESPONSABLE: 'La famille doit garder au moins un responsable. Nommes-en un autre d’abord.',
  UTILISE_QUITTER: 'Pour partir toi-même, utilise « Quitter cette maison ».',
  BLOCAGE_CREATEUR: 'La personne qui a créé la maison ne peut pas être bloquée.',
  BLOCAGE_SANS_COMPTE: 'Un proche sans téléphone n’a pas de compte à bloquer.',
  MEMBRE_INCONNU: 'Ce membre n’est plus dans la famille.',
  DESSIN_VIDE: 'Ajoute une photo ou dessine quelque chose avant d’envoyer.',
  TROP_D_ENFANTS: 'Dix enfants et bébés au maximum par maison.',
  PROFIL_SANS_COMPTE: 'Un proche sans téléphone ne peut pas être responsable.',
  DEFI_INCOMPLET: 'Le défi n’est pas encore relevé : encore un petit effort !',
  DEFI_DEJA_RECU: 'La récompense de cette semaine a déjà été reçue.',
  DEJA_FAIT: 'Quelqu’un de la famille s’en est déjà occupé aujourd’hui.',
  PAS_INSTALLE: 'Il n’est pas encore dans votre jardin.',
  PAS_DE_SOIN: 'Celui-là n’a besoin de rien.',
  REPONSE_VIDE: 'Écris une réponse ou ajoute une photo.',
  PLUS_DE_CROQUETTES: 'Plus de croquettes ! Il y en a à la supérette.',
  STOCK_PLEIN: 'Le placard est plein : utilisez d’abord ce qu’il y a dedans.',
  DEJA_ACHETE: 'La famille l’a déjà.',
  PRIX_COMPAGNON_CHANGE: 'Le prix a changé. Ferme puis rouvre cette fiche pour vérifier les étoiles.',
  DEJA_UN_COMPAGNON: 'La famille a déjà un compagnon.',
  PRENOM_VIDE: 'Donne-lui un prénom.',
  PAS_DE_COMPAGNON: 'La famille n’a pas encore de compagnon.',
  PAS_ACHETE: 'Il faut d’abord l’acheter au centre commercial.',
  PLUS_DE_FRIANDISES: 'Plus de friandises : il y en a à la supérette.',
  AVENT_FERME: 'Le calendrier de l’Avent est fermé pour le moment.',
  CASE_INCONNUE: 'Cette case n’existe pas.',
  CASE_PAS_ENCORE: 'Patience : cette case s’ouvrira le jour venu.',
  RESEAU: 'Impossible de joindre ton proche pour l’instant. Vérifie ta connexion et réessaie.',
  // (avant PAS_TON_TOUR : la première clé contenue dans le message l'emporte)
  MOT_PAS_TON_TOUR: 'Laisse la main à un proche pour ce mot.',
  MOT_GRILLE_CHANGEE: 'Un proche vient de jouer : regarde son mot avant de valider le tien.',
  MOT_LANGUE_CHANGEE: 'La langue du mot vient de changer : essaie avec le nouveau clavier.',
  MOT_DEJA_ESSAYE: 'Ce mot est déjà dans la grille.',
  MOT_ENSEMBLE_FINI: 'La grille du jour est finie : rendez-vous demain !',
  PAS_TON_TOUR: 'Patience, c’est à l’autre de jouer.',
  COLONNE_PLEINE: 'Cette colonne est pleine, choisis-en une autre.',
  COUP_INTERDIT: 'Ce coup n’est pas possible.',
  PARTIE_FINIE: 'Cette partie est terminée.',
  PARTIE_INCONNUE: 'Cette partie n’existe plus.',
  PAS_JOUEUR: 'Tu regardes cette partie : seuls les deux joueurs peuvent jouer.',
  ADVERSAIRE_INCONNU: 'Choisis un proche qui a l’appli sur son téléphone.',
  JEU_INCONNU: 'Ce jeu n’existe pas.',
  TROP_DE_PARTIES: 'Beaucoup de parties en cours : terminez-en quelques-unes d’abord.',
  PHOTO_INCONNUE: 'Une des photos n’a pas pu être envoyée. Réessaie.',
  DEJA_TIRE: 'Tu as déjà tiré sur cette case.',
  JOUEURS: 'Ce jeu ne se joue pas avec ce nombre de joueurs.',
  ANNEE_INVALIDE: 'Choisis une année entre 1850 et aujourd’hui pour chaque photo.',
  PERSONNE_N_A_REPONDU: 'Personne n’a encore répondu.',
  PAS_ENCORE: 'Pas encore : attends le premier trait du dessin.',
  MOT_5_LETTRES: 'Il faut un mot de 5 lettres.',
  ALLERGIES_PRIVEES: 'Un proche a déjà noté ces allergies, sans les partager avec toi. Demande-lui.',
  FICHE_VIDE: 'Remplis d’abord sa fiche « En cas d’urgence ».',
  HABITUDES_PRIVEES: 'Un proche a déjà noté ces habitudes, sans les partager avec toi. Demande-lui.',
  HABITUDES_INVALIDES: 'Une de ces habitudes est trop longue. Raccourcis-la un peu.',
  PARTAGE_VIDE: 'Choisis au moins une information à partager.',
  PARTAGE_DATE: 'Choisis une fin dans l’année qui vient.',
  PARTAGE_COMPLET: 'Douze accès au plus : retires-en un d’abord.',
  CONTACT_INVALIDE: 'Un des contacts n’a pas de nom ou de numéro valable.',
  ALLERGIES_VIDES: 'Choisis au moins une allergie, ou « Aucune allergie connue ».',
  ENDROIT_NOM: 'Donne un nom à cette adresse.',
  ENDROIT_EXISTE: 'Une de vos adresses porte déjà ce nom.',
  // la même règle, dite par la base (un nom ne sert qu'une fois par maison)
  endroits_nom_idx: 'Une de vos adresses porte déjà ce nom.',
  ENDROITS_COMPLET: 'Trente adresses au plus : retirez-en une d’abord.',
}
/** Le jour d'il y a n jours, au format AAAA-MM-JJ. */
export const daysAgoKey = (n: number) => todayKey(plusJours(new Date(), -n))
export function errorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e)
  const key = Object.keys(ERRORS).find((k) => msg.includes(k))
  if (key) return ERRORS[key]
  // « Load failed » : ce que dit l'iPhone quand il n'y a pas de réseau
  if (/fetch|network|load failed/i.test(msg)) return 'Pas de connexion. Réessaie dans un instant.'
  return 'Petit souci, réessaie dans un instant.'
}


/** Le nom affiché d'une maison : « Martin » ou « des Tilleuls » deviennent « Famille Martin », « Famille des Tilleuls » ;
 *  un nom déjà complet (« Notre maison », « Chez Mamie », « Famille Martin ») reste tel quel. */
export function familyLabel(name: string) {
  const n = name.trim()
  if (/^(de|des|du)\s/.test(n) || /^d[’']/.test(n)) return `Famille ${n}`
  if (!/\s/.test(n) && /^[A-ZÀ-ÖØ-Ý]/.test(n) && !/^(famille|maison|chez|nid|cocon|foyer)/i.test(n)) return `Famille ${n}`
  return n
}

/** Les mots au-dessus du nom d'une maison (les 20 familles, 22 déc.) : « Bienvenue chez / Les Martin », mais « Bienvenue
 *  dans / La tribu de Sandra » et « Bienvenue / Chez Élise » : « Bienvenue chez Chez Élise » bégayait, « chez Notre petit
 *  cocon » ne se dit pas. */
export function bienvenueA(nom: string) {
  const n = nom.trim().toLowerCase()
  if (/^(chez|autour|entre|loin|sous|sur|à|au|aux|en|un|une|ici|bienvenue)(\s|$)/.test(n)) return 'Bienvenue'
  if (/^(famille|maison|tribu|coloc|colocation)(\s|$)/.test(n)) return 'Bienvenue dans la'
  if (/^(nid|cocon|foyer|refuge)(\s|$)/.test(n)) return 'Bienvenue dans le'
  if (/^(notre|votre|mon|ma|le|la|ce|cette)\s|^l[’']/.test(n)) return 'Bienvenue dans'
  return 'Bienvenue chez'
}
