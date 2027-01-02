import type { CalendrierEcole, FicheEcole } from './calendrierScolaire'
import type { ApercuLienPersonnalise } from './lienMedia'
import type { Envies, Envie, EnvieLieu, EnvieLue, NouvelleEnvie, NouvelleEnvieLieu, GesteReservation } from './envies'
import type { CoursLu, CoursNouveau, DonneesCours, ExceptionCours, ModePartage, Zone } from './cours'
import type { Acces, AccesTache } from './accesTaches'
import type { CategoriePerso } from './categoriesTaches'
import type { ActionDeux, ApercuDeux, Deux, CopieDeux, Historique, Piece } from './deuxMaisons'
import type { Nuits, ReglageNuits, Reveil } from './nuits'
import type { Menu } from './menus'
import type { EtatBudget, SaisieDepense } from './budget'
import type { SaisieEnveloppe } from './enveloppes'
import type { PrefsCuisine } from './cuisine'
import type { FicheAllergies, SaisieAllergies } from './allergies'
import type { FicheHabitudes, Habitude } from './habitudes'
import type { LigneJournal } from './journalPartage'
import type { ClesPartage, Partage, SaisiePartage } from './partages'
import type { DocumentALire, EvenementLu, LectureLien, PourLien } from './lienImport'
import type { ApercuDistant } from './apercuLien'
import type { Age, Barbe, Cheveux, Coiffure, Genre, Longueur, Texture } from './presentation'
import type { Fournisseur } from './connexionRegles'

export type PhotoLue = {
  style: Genre; age: Age; cheveux: Cheveux; teint: number; lunettes: boolean
  // (la lecture plus fine du 22 déc. : absents si le serveur est plus ancien)
  longueur?: Longueur; texture?: Texture; coiffure?: Coiffure; barbe?: Barbe
  /** son grain de beauté (src/lib/lecture/grain.ts) : en écarts entre les yeux, puis des yeux (0) à la bouche (1) */ grain?: { u: number; w: number }
  yeux?: string; rousseur?: boolean; forme?: string; monture?: string; voile?: string; nuance?: 'clair' | 'moyen' | 'fonce'
}
import type { GameKind, GameState } from './jeux'
import type { Langue } from '../langues/moteur'
import type { MotMaison, PartieKind, PartieState, Secret } from './parties'
import type { MsgPorte } from './porte'
import type { WeeklyState } from './weekly'

export type Compte = { fournisseur: Fournisseur | null; email: string | null }

export type HouseType = 'maison' | 'appartement' | 'chalet'
export type ThoughtKind = 'coeur' | 'calin' | 'courage' | 'bisou' | 'mot'
export type ListKind = 'course' | 'tache'
/** Les catégories de l'agenda (src/lib/categories.ts). */
export type EventKind = 'anniversaire' | 'rdv' | 'activite' | 'repas' | 'sortie' | 'vacances' | 'evenement' | 'ecole' | 'autre'

export type Family = {
  id: string
  name: string
  house_type: HouseType
  /** null : dernières photos ; [] : aucune photo accrochée. */
  house_photo_ids?: string[] | null
  invite_code: string
  plan: 'free' | 'plus'
  stars: number
  created_by: string
  /** Sa monnaie (« EUR », « GBP »), la même pour tous ; null : pas encore donnée ; absente : une base qui ne la connaît pas. */
  devise?: string | null
  /** Son fuseau (« America/Martinique ») : sa journée change à minuit, chez elle ; null : pas encore donné (Paris) ; absent : une base qui ne le connaît pas. */
  fuseau?: string | null
  /** Le code d'invitation ne marche plus après cette date. */
  invite_expires_at: string
  /** Repas de croquettes en stock, pour le chat et les oiseaux. */
  food: number
  /** Le cadeau de bienvenue est utilisé une seule fois par maison. */
  pet_adopted_once?: boolean
  /** qui voit et partage le code */ qui_invite?: 'responsables' | 'tous'
  /** qui répond aux demandes */ qui_accepte?: 'responsables' | 'createur'
  /** nos personnages (sans prénom) sur l'invitation ouverte */ invitation_proches?: boolean
}
/** Une personne qui ne peut plus demander à entrer (son compte, pas son pseudo). */
export type PersonneBloquee = { id: string; display_name: string; avatar: string; color: string; bloque_par: string | null; created_at: string }
export type DemandePassee = { id: string; display_name: string; avatar: string; color: string; issue: 'acceptee' | 'refusee' | 'bloquee'; repondu_par: string | null; repondu_le: string }
export type ReglagesAcces = Partial<Pick<Family, 'qui_invite' | 'qui_accepte' | 'invitation_proches'>>

export type Member = {
  id: string
  family_id: string
  /** null : un enfant ou un bébé sans téléphone, ajouté par un proche */
  user_id: string | null
  managed_by?: string | null
  display_name: string
  avatar: string
  color: string
  mood: string | null
  mood_note: string | null
  mood_at: string | null
  joined_at: string
  /** Les responsables acceptent les nouveaux venus et gèrent le code d'invitation. */
  role: 'responsable' | 'membre'
  /** Son numéro (il le donne lui-même) : pour l'appeler ou lui écrire depuis sa fiche et la carte. */
  telephone?: string | null
}

/** Quelqu'un qui a tapé le code et attend qu'un responsable l'accepte (vu par les responsables). */
export type JoinRequest = {
  id: string
  family_id: string
  user_id: string
  display_name: string
  avatar: string
  color: string
  status: 'attente' | 'refusee'
  created_at: string
}
/** Mes propres demandes : la famille n'est pas encore lisible, on n'en connaît que le nom. */
export type Apercu =
  | { etat: 'inconnu' | 'expire' }
  | { etat: 'dedans'; id: string; nom: string; maison: HouseType }
  | { etat: 'ouverte' | 'pleine'; nom: string; maison: HouseType; personnes: number; /** les personnages de ceux qui ont un compte, sans prénom */ proches?: { avatar: string; color: string }[]; compagnon: { espece: string; nom: string } | null }
export type MyRequest = { id: string; family_id: string; family_name: string; house_type: HouseType; status: 'attente' | 'refusee'; created_at: string; /** moi, tel que je l'ai envoyé : le même personnage de la demande à la maison */ moi?: { display_name: string; avatar: string; color: string } }

export type Moment = {
  id: string
  family_id: string
  member_id: string
  image_path: string | null
  image_url?: string | null
  body: string | null
  challenge: string | null
  apercu_lien_masque?: string | null
  apercu_lien?: ApercuLienPersonnalise | null
  created_at: string
  /** un vocal : le fichier, sa durée (s) et son onde (0 à 100) */
  audio_path?: string | null
  audio_url?: string | null
  duree?: number | null
  ondes?: number[] | null
  /** un sticker envoyé seul (clé de src/lib/stickers.ts) */
  sticker?: string | null
  /** Sondage intégré au message : 2 à 6 choix, un vote par proche. */
  poll_options?: string[] | null
  /** Un commentaire : la publication à laquelle il répond (le fil façon Facebook, 27 novembre). Absent : une publication. */
  reply_to?: string | null
  /** Une réponse : le message précis du fil auquel elle répond, quand ce n'est pas le commentaire qui porte le fil
   *  (Elisa, 14 déc. : « comment savoir à qui je réponds »). Il est cité au-dessus de la réponse. */
  vise?: string | null
  /** Une vidéo (préparée sur le téléphone : 720p, 1 minute au plus), sa durée dans `duree`, et une image pour l'afficher. */
  video_path?: string | null
  video_url?: string | null
  poster_path?: string | null
  poster_url?: string | null
  /** Un défi photo gardé dans le défi du jour, sans paraître dans le fil (Elisa, 29 nov.) */
  hors_fil?: boolean | null
  /** sur les widgets de la famille (« Photos et dessins ») */
  widget?: boolean | null
  /** Les photos en plus de la première (image_path), dans l'ordre : une publication en a jusqu'à 10 (29 nov.). */
  photos?: string[] | null
  photo_urls?: (string | null)[]
  /** à la corbeille (« Suppressions récentes ») depuis cette date, par ce proche ; effacé pour de bon après 30 jours */
  deleted_at?: string | null
  deleted_by?: string | null
  /** un commentaire dont son auteur a changé le texte, à cette date (« modifié ») */
  modifie_le?: string | null
}

/** Toutes les photos d'une publication (la première, puis les autres), avec leur lien. */
export const photosDe = (m: Pick<Moment, 'image_url' | 'photo_urls'>): string[] => [m.image_url, ...(m.photo_urls ?? [])].filter((u): u is string => !!u)

/** `choix` : toutes les réponses à un « Qui veut quoi ? » (vide : retirées). Absent : une seule, `option_index`. */
export type PollVote = { moment_id: string; member_id: string; family_id: string; option_index: number; choix?: number[] | null }
export const reponsesDe = (v: Pick<PollVote, 'option_index' | 'choix'>): readonly number[] => v.choix ?? [v.option_index]

/** Ce qu'un proche est en train de faire dans le fil (« écrit… », « enregistre un vocal… »). */
export type Ecrit = 'texte' | 'vocal' | 'photo' | 'sticker'

/** Un dossier racine a ses membres ; un sous-dossier (parent_id) hérite des membres de sa racine. */
export type Folder = {
  id: string
  family_id: string
  parent_id: string | null
  root_id: string
  owner_id: string | null
  name: string
  cover_path: string | null
  cover_url?: string | null
  created_at: string
  updated_at: string
  deleted_at?: string | null
  deleted_by?: string | null
  /** L'événement de l'agenda dont c'est l'album (20261215220655_liens_evenements.sql ; absent avant) */
  event_id?: string | null
  /** Quelques mots sur l'album (20261225120000_albums_description.sql ; absent avant) */
  description?: string | null
  /** Réservé à son créateur et aux personnes de folderMembers (20261215225612_albums_prives.sql ; absent avant) : pas à
   *  toute la maison. */
  reserve?: boolean
  /** un album à la corbeille : ce qu'il contient (pour dire ce qu'on supprime définitivement) */
  contenu?: Contenu
}
/** Une wishlist reliée à un événement de l'agenda : à qui elle est, laquelle (la clé de la liste), et l'événement. */
export type LienListe = { owner_id: string; cle: string; event_id: string }
export type Contenu = { photos: number; videos: number; notes: number }
export type FolderMember = { folder_id: string; member_id: string }
export type ItemKind = 'photo' | 'note' | 'message' | 'dessin' | 'audio' | 'video'
export type FolderItem = {
  id: string
  folder_id: string
  root_id: string
  family_id: string
  author_id: string | null
  kind: ItemKind
  title: string | null
  body: string | null
  image_path: string | null
  image_url?: string | null
  media_path?: string | null
  media_url?: string | null
  source_moment_id?: string | null
  created_at: string
  updated_at: string
  deleted_at?: string | null
  deleted_by?: string | null
}
/** Ce qui peut aller à la corbeille. */
export type Jetable = 'moments' | 'folder_items' | 'folders'
export type FolderCover = { blob: Blob } | { path: string } | null

export type Reaction = { moment_id: string; member_id: string; emoji: string }

/** Dessins : enregistrés trait par trait sur une feuille de 1000 × DRAW_H (forme d'un widget moyen). */
/** Dessiner à deux : une invitation reçue. */
/** `jeu` : l'invitation est pour un jeu en direct (« À deux, on porte ! »), pas pour dessiner. */
export type LiveInvite = { session: string; from: string; to: string; at: number; jeu?: 'porte' | 'salle'; salle?: SalleInvite }
/** Une invitation à rejoindre une salle de jeu en direct (Puissance 4, la tour…) : la partie et son nom. */
export type SalleInvite = { id: string; nom: string }
/** Ce qui passe entre les deux téléphones pendant qu'on dessine à deux. */
export type LiveEvent =
  /** je suis là (le premier arrivé renvoie alors toute la feuille) */
  | { t: 'hello'; who: string }
  | { t: 'bye'; who: string }
  /** des points d'un trait en cours (le premier envoi porte l'outil, la couleur et l'épaisseur) */
  | { t: 'pt'; who: string; id: string; s?: { o: DrawTool; c: string; w: number }; p: number[] }
  | { t: 'end'; who: string; id: string }
  | { t: 'undo'; who: string; id: string }
  /** les stickers, en entier */
  | { t: 'k'; who: string; k: Sticker[] }
  /** toute la feuille, pour celui qui arrive (ou après « tout effacer ») */
  | { t: 'state'; who: string; s: (Stroke & { id: string })[]; k: Sticker[]; bg: string; fr?: string; col?: string }
  | { t: 'fond'; who: string; bg: string; fr?: string }
  /** le dessin est envoyé : la séance est finie */
  | { t: 'fin'; who: string }
  /** une réaction pendant un jeu (😂, 👏…), qui s'envole sur l'écran de chacun */
  | { t: 'reac'; who: string; e: string }
  /** « À deux, on porte ! » en direct (le même canal sert aux deux) */
  | MsgPorte
export interface LiveRoom {
  send(e: LiveEvent): void
  leave(): void
}

export type DrawTool = 'crayon' | 'feutre' | 'arcenciel' | 'paillettes' | 'coeurs' | 'remplir' | 'gomme'
export type Stroke = { o: DrawTool; c: string; w: number; p: number[] }
/** Un sticker collé : i = sa clé (« coeur », « mot:coucou »…), x/y = son centre, s = sa largeur (unités de la feuille), r = sa rotation en degrés */
export type Sticker = { i: string; x: number; y: number; s: number; r: number; /** mot écrit soi-même (i = « mot:perso ») */ t?: string; /** sa couleur */ c?: number }
/**
 * py : hauteur gardée de la photo de fond (0 : le haut, 1 : le bas) ; k : les stickers, collés par-dessus le dessin ;
 * fr : le cadre ; col : la page de coloriage (son trait passe par-dessus les couleurs) ;
 * h : la hauteur de la feuille, quand ce n'est pas la bande de 1000 × 467 (avec une photo, lib/drawing.ts)
 */
export type DrawingData = { v: 1; bg: string; s: Stroke[]; py?: number; k?: Sticker[]; fr?: string; col?: string; h?: number }
export type Drawing = {
  id: string
  family_id: string
  from_member: string
  /** null : envoyé à toute la famille */
  to_member: string | null
  data: DrawingData
  /** photo de fond (photo seule ou photo dessinée) */
  photo_path?: string | null
  photo_url?: string | null
  created_at: string
}

export type Thought = {
  id: string
  family_id: string
  from_member: string
  to_member: string
  kind: ThoughtKind
  message: string | null
  /** laquelle de ses scènes : elles passent chacune à leur tour (lib/scenesRegles.ts) */
  scene?: number | null
  created_at: string
  seen_at: string | null
}

export type FamEvent = {
  visibilite?: AccesTache
  visible_par?: string[]
  id: string
  family_id: string
  title: string
  kind: EventKind
  sticker?: string | null
  starts_at: string
  all_day: boolean
  yearly: boolean
  created_by: string | null
  /** Où ça se passe (l'adresse, « chez Mamie »…) */
  lieu?: string | null
  /** Le lien de la réunion en visio (Zoom, Meet, Teams…), à rejoindre d'un toucher (Elisa, 18 déc.) */
  visio?: string | null
  /** Ce qu'il faut savoir : l'adresse, qui apporte quoi… */
  description?: string | null
  /** Les proches concernés (vide : toute la famille). */
  members?: string[]
  /** Dernier jour (« AAAA-MM-JJ ») d'un événement sur plusieurs jours : week-end, vacances… */
  ends_on?: string | null
  /** Revient chaque semaine (activités des enfants…). */
  weekly?: boolean
  /** Le rythme, s'il revient (Elisa, 21 novembre : « Répéter » avec plusieurs fréquences). weekly et yearly restent
   *  remplis pour « semaine » et « annee » (les anciennes versions de l'appli les lisent). */
  repete?: Repete | null
  /** Le fuseau de l'heure qu'on a dite en le notant (« Asia/Bangkok ») : ceux qui sont ailleurs la lisent à côté de la leur, et
   *  un événement qui revient garde cette heure-là toute l'année. Absent : noté avant le 26 déc. 2026, ou une journée entière. */
  fuseau?: string | null
}
export type Repete = 'jour' | 'semaine' | '2semaines' | 'mois' | 'annee'
/** Un billet gardé avec un événement (photo, capture ou PDF), à montrer à l'entrée le jour J. */
export type Billet = { id: string; event_id: string; chemin: string; type: string; nom: string; ajoute_par: string | null; created_at: string; url: string | null }
/** Un billet pas encore envoyé : le fichier (une photo déjà réduite, ou le PDF), son type et son nom. */
export type BilletALier = { blob: Blob; type: string; nom: string; apercu: string | null }

export type ListItem = {
  id: string
  family_id: string
  kind: ListKind
  title: string
  done: boolean
  done_by: string | null
  assigned_to: string | null
  /** Les autres personnes à qui elle est confiée (20261211150000_taches_plusieurs.sql ; absent avant) : assigned_to
   *  reste la première. */
  aussi_a?: string[]
  created_by: string | null
  created_at: string
  /** Une chose à faire liée à un événement de l'agenda (« Acheter le gâteau » → l'anniversaire de Léa). */
  event_id?: string | null
  /** Qui voit une tâche (20261211130000_taches_acces.sql ; absent avant) : toute la maison, son auteur seulement, ou
   *  les personnes choisies (visible_par). La personne à qui elle est confiée la voit toujours. */
  visibilite?: AccesTache
  visible_par?: string[]
  /** L'échéance d'une tâche, « AAAA-MM-JJ » (20261214220000_taches_echeance.sql ; absent avant, ou sans échéance). */
  echeance?: string | null
  /** Son heure, « 18:00 », le jour de l'échéance : le téléphone sonne à ce moment-là (20261226230000_siri_repond_et_change.sql ;
   *  absente avant). */
  heure?: string | null
  /** Sa catégorie (20261221001000_categories_taches.sql) : « menage »… ou « perso:<id> » (voir categoriesTaches.ts). */
  categorie?: string | null
  /** Son rythme, quand elle revient (20261222120000_taches_repetees.sql ; absent avant). La base tient les deux autres : le
   *  premier jour du rythme, et la série (vide pour la première fois). */
  repete?: Repete | null
  repete_origine?: string | null
  serie?: string | null
}

export type Answer = {
  id: string; member_id: string; day: string; question_key: string; answer: string; photo_path?: string | null; photo_url?: string | null
  /** quand elle a été envoyée (« À 09:03 ») */
  created_at?: string
  /** qui a mis un cœur (les proches de l'auteur) */
  coeurs?: string[]
}
/** On a nourri le chat, arrosé les fleurs… (une fois par jour pour toute la famille). */
export type HouseCare = { item_key: string; day: string; member_id: string | null; created_at: string }
/** Le compagnon de la famille : il grandit avec l'amour qu'on lui donne. */
export type PetSnapshot = { species: string; name: string; love: number; outfit: string | null; bed: string | null; adopted_at: string }
export type Pet = PetSnapshot & { collection?: Record<string, PetSnapshot> }
/** Une partie entre deux proches (p1 a invité et joue le premier). */
export type Game = {
  id: string
  family_id: string
  kind: GameKind
  p1: string
  p2: string
  /** À qui de jouer (null : partie finie). */
  turn: string | null
  status: 'en_cours' | 'fini'
  /** Le gagnant ; null si égalité (ou partie en cours). */
  winner: string | null
  state: GameState
  created_at: string
  updated_at: string
}
/** Un jeu à plusieurs (players[0] l'a lancé). */
export type Partie = {
  id: string
  family_id: string
  kind: PartieKind
  players: string[]
  turn: string | null
  status: 'en_cours' | 'fini'
  winner: string | null
  state: PartieState
  created_at: string
  updated_at: string
  /** Devine l'année : les photos, lisibles par la famille. */
  photos?: (string | null)[]
}
/** « Où est la famille » : la dernière position qu'un proche a choisi de partager (une seule, jamais d'historique). */
/** « Nos adresses » : un endroit de la famille qui a un nom (École, Travail, Chez Mamie). Dans l'agenda,
 *  on écrit « École » au lieu de « Rue André Lalande, Évry ». */
export type Endroit = { id: string; family_id: string; nom: string; adresse: string | null; lat: number; lon: number; rayon_m: number; created_at: string; telephone?: string | null }
/** Ce qu'on enregistre : sans id, une nouvelle adresse ; avec, celle qu'on modifie. */
export type EndroitSaisi = { id?: string; nom: string; adresse: string | null; lat: number; lon: number; rayon_m?: number; telephone?: string | null }
export type StarEntry = { id: string | number; member_id: string | null; reason: string; amount: number; created_at: string }

export type FamilyState = {
  family: Family
  me: Member
  members: Member[]
  /** Demandes d'entrée en attente (vides si je ne suis pas responsable). */
  requests: JoinRequest[]
  moments: Moment[]
  pollVotes: PollVote[]
  folders: Folder[]
  folderMembers: FolderMember[]
  folderItems: FolderItem[]
  reactions: Reaction[]
  thoughts: Thought[]
  drawings: Drawing[]
  events: FamEvent[]
  items: ListItem[]
  answers: Answer[]
  houseItems: string[]
  /** Les soins du jardin des derniers jours. */
  cares: HouseCare[]
  /** Date d'arrivée de chaque décoration (pour savoir depuis quand un animal n'a pas mangé). */
  houseSince: Record<string, string>
  pet: Pet | null
  /** Le placard : les friandises (combien il en reste). */
  stock: Record<string, number>
  /** Ce que la famille a acheté et garde (coins, jeux, vêtements, accessoires). */
  owned: string[]
  starLog: StarEntry[]
  /** Défi de la semaine : progression de toute la famille, et récompense déjà reçue. */
  weekly: WeeklyState
  /** Les parties en cours, et celles finies depuis moins d'une semaine. */
  games: Game[]
  /** Les jeux à plusieurs (bataille navale, Qui de nous ?, dessine et devine, devine l'année, téléphone dessiné). */
  parties: Partie[]
  /** Le mot mystère du jour : la grille de la maison, que tout le monde remplit (null : personne n'a encore joué). */
  mot: MotMaison | null
  /** La langue du mot mystère, pour toute la maison : la plus parlée chez nous, d'après les réglages de chacun. */
  motLangue?: { langue: Langue } | null
  /** Les interrupteurs à distance (table app_flags), par clé. */
  flags: Record<string, AppFlag>
  /** Calendrier de l'Avent : les cases déjà ouvertes par la maison. */
  advent: AdventDoor[]
  /** Qui a encore une position gardée par la maison, d'avant le 25 déc. (components/finDuPartage.tsx) ; jamais où. */
  positions: { member_id: string }[]
  /** Nos adresses : les endroits qui ont un nom (École, Travail…). */
  endroits: Endroit[]
  /** Faux : la maison ne sait pas encore les garder, elles restent sur ce téléphone (les autres ne les voient pas). */
  endroitsPartages: boolean
  /** Faux : la maison ne sait pas encore garder les numéros ; le mien reste sur ce téléphone en attendant. */
  numerosPartages?: boolean
  /** La base sait garder les commentaires d'une publication (la colonne moments.reply_to). */
  commentaires?: boolean
  /** Les vidéos du fil : la base sait les garder (colonne moments.video_path) ; sinon, pas de vidéo dans le fil. */
  videos?: boolean
  /** La corbeille de 30 jours : la base la connaît (colonnes deleted_at) ; sinon, supprimer efface tout de suite. */
  corbeille?: boolean
  /** Plusieurs photos dans une publication : la base sait les garder (colonne moments.photos) ; sinon, une seule. */
  photos?: boolean
  /** Un défi photo peut rester hors du fil (colonne moments.hors_fil) ; sinon, il va toujours dans le fil. */
  defiHorsFil?: boolean
  /** La question du jour vivante : des cœurs sur les réponses, et sa réponse qu'on modifie ou retire (migration
   *  20261204090000_reponses_vivantes) ; absent tant que la base ne le sait pas. */
  reponsesVivantes?: boolean
  /** Son auteur peut modifier un commentaire (colonne moments.modifie_le, fonction commentaire_modifier). */
  modifiables?: boolean
  /** Ce que j'ai mis à la corbeille (moins de 30 jours) : seulement moi le vois. */
  jetes?: { moments: Moment[]; folderItems: FolderItem[]; folders: Folder[] }
}

/** Une recette ajoutée par la famille (un lien TikTok, Instagram, un site, ou un texte collé), relue avant d'être
 *  gardée. Les quantités sont pour « parts » personnes (ou pour un plat entier, si « plat »). */
export type IngredientEcrit = { nom: string; qty: number; unit: string; placard: boolean; /** resté dans la langue de la vidéo : ce que l'iPhone peut traduire (jamais enregistré) */ brut?: string }
export type RecetteEcrite = {
  nom: string; emoji: string; cat: 'quotidien' | 'weekend' | 'entree' | 'dessert' | 'fete'; plat: boolean; parts: number
  minutes: number; difficulte: 'facile' | 'moyen'; partsEstimees?: boolean; minutesEstimees?: boolean; ingredients: IngredientEcrit[]; etapes: string[]; site: string
  /** Écrite dans une autre langue que celle du téléphone (`langue`) : son nom et ses étapes, s'ils restent à traduire (src/lib/traduction.ts). */
  langue?: string; nomBrut?: string; etapesBrutes?: boolean
}
export type RecetteLue = { recette: RecetteEcrite; image: string | null; lien: string }
/** Lue sur une photo ou un PDF : `plat` dit où est la photo du plat fini (la page, à partir de 1, et son cadre [haut,
 *  gauche, bas, droite] de 0 à 1000), que l'appli découpe elle-même. */
export type RecetteDocumentLue = { recette: RecetteEcrite; plat: { page: number; boite: number[] } | null }
export type RecetteAjoutee = { id: string; family_id: string; added_by: string | null; recette: RecetteEcrite; image: string | null; lien: string; created_at: string }

/** Un interrupteur à distance : allumé, et éventuellement borné dans le temps. */
export type AppFlag = { enabled: boolean; starts_at: string | null; ends_at: string | null }
export type AdventDoor = { year: number; day: number; opened_by: string | null; opened_at: string }

export type Circle = { family: Family; me: Member }

export type NewEvent = Partial<Acces> & { sticker?: string | null; title: string; kind: EventKind; starts_at: string; all_day: boolean; yearly: boolean; weekly?: boolean; repete?: Repete | null; ends_on?: string | null; lieu?: string | null; visio?: string | null; description?: string | null; members?: string[]; fuseau?: string | null }

/** Les notifications des proches, sur l'iPhone : quand on me confie une tâche, quand on me répond. */
/** gestes : un câlin, un bisou, une photo envoyée (absent : la base ne les connaît pas encore) */
export type ReglagesNotifications = { cours?: boolean; taches: boolean; reponses: boolean; gestes?: boolean; /** quelqu'un demande à entrer */ demandes?: boolean; /** un enfant qui a deux maisons */ maisons?: boolean; /** les nuits d'un bébé, à ses deux parents */ nuits?: boolean; /** au moment du relais, en pleine nuit : seulement si on le demande */ relais?: boolean; /** une partie en direct */ jeux?: boolean; /** le mot mystère */ mot?: boolean }

export type HumeurPrivee = { jour: string; humeur: string; note: string | null }

export interface Backend {
  mode: 'supabase' | 'local'
  envies(familyId: string): Promise<Envies>
  /** Les restos à tester et les lieux à faire de la famille, le plus récent d'abord. */
  enviesLieux(familyId: string): Promise<EnvieLieu[]>
  ajouterEnvieLieu(familyId: string, e: NouvelleEnvieLieu): Promise<EnvieLieu>
  modifierEnvieLieu(familyId: string, id: string, patch: Partial<Pick<EnvieLieu, 'genre' | 'titre' | 'adresse' | 'note' | 'fait_at' | 'verdict' | 'avis' | 'lat' | 'lon' | 'event_id'>>): Promise<void>
  /** « Moi aussi j'en ai envie » (ou plus) */
  envieLieuAussi(familyId: string, id: string, oui: boolean): Promise<void>
  /** Ma réaction à une adresse (null : la retirer) */
  reagirEnvieLieu(familyId: string, id: string, emoji: string | null): Promise<void>
  retirerEnvieLieu(familyId: string, id: string): Promise<void>
  /** Ce que dit un lien (lire-lien, mode « envie ») : un resto, un lieu, un cadeau ; son nom, son adresse, sa photo. */
  lireEnvie(url: string): Promise<EnvieLue>
  /** L'article d'un code-barres scanné en boutique (fonction chercher-prix, des bases libres) : son nom et une photo ; code
   *  inconnu : null. Lève « limite » ou « reseau ». */
  chercherArticle(code: string): Promise<{ nom: string; prix: string; marchand: string; image: string | null } | null>
  /** Un billet, un concert, une réservation : l'événement à mettre dans l'agenda (lire-lien, puis src/lib/lecture). */
  lireEvenement(url: string): Promise<EvenementLu>
  /** Une photo, une capture, un PDF ou un texte, lus dans le téléphone (src/lib/lecture) : l'événement qu'il annonce. Erreurs :
   *  « document », « gros », « limite », « indisponible », « connexion » ou le réseau. */
  lireEvenementDocument(doc: DocumentALire): Promise<EvenementLu>
  /** La même chose pour la Wishlist : un resto, une sortie, un cadeau (sans lien ni image : l'appli garde la photo). */
  lireEnvieDocument(doc: DocumentALire): Promise<EnvieLue>
  ajouterEnvie(familyId: string, wish: NouvelleEnvie): Promise<string>
  modifierEnvie(familyId: string, id: string, patch: Partial<Pick<Envie, 'favorite' | 'received' | 'title' | 'price' | 'link' | 'photo' | 'occasion'>>): Promise<void>
  retirerEnvie(familyId: string, id: string): Promise<void>
  /** Garder une liste de cadeaux (créée vide, Noël masquée…) ou l'oublier (null) : une ligne par liste et par personne. */
  ecrireListeEnvie(familyId: string, ownerId: string, cle: string, etat: { masquee: boolean } | null): Promise<void>
  /** Les wishlists reliées à un événement ; null : la base ne sait pas encore relier (ni les listes, ni les albums). */
  liensEvenements(familyId: string): Promise<LienListe[] | null>
  /** Relier une liste à un événement de l'agenda (elle est créée si besoin) ; null : l'en détacher. */
  lierListe(familyId: string, ownerId: string, cle: string, eventId: string | null): Promise<void>
  /** `dejaMoi` : j'ai déjà réservé ce cadeau (je l'ouvre aux autres, au lieu de le prendre) */
  reserverEnvie(familyId: string, id: string, memberId: string, geste: GesteReservation, dejaMoi?: boolean): Promise<void>
  /** « Depuis un lien » : les ingrédients d'une recette ou d'une vidéo, ou le cadeau d'une fiche produit (fonction
   *  lire-lien). Échoue avec le message « lien », « page », « limite », « connexion » ou une erreur de réseau. */
  lireLien(url: string, pour: PourLien): Promise<LectureLien>
  /** L'aperçu d'un lien partagé dans le Fil (titre, auteur, vignette), cherché par le serveur. Échoue avec « page »,
   *  « limite », « lien » ou une erreur de réseau. */
  apercuLien(url: string): Promise<ApercuDistant>
  /** Une recette à garder, lue depuis un lien ou un texte collé (lire-lien, mode « recette »). Erreurs : « lien »,
   *  « page », « pas-assez » (la vidéo ne donne pas la recette par écrit), « limite », « indisponible », « reseau ». */
  lireRecette(url: string, texte?: string): Promise<RecetteLue>
  /** La même, sur une photo (la page d'un livre, une fiche écrite à la main), jusqu'à 4 pages, ou un PDF (fonction
   *  src/lib/lecture). Erreurs : « document », « gros », « pas-assez », « indisponible », « reseau » (la première fois). */
  lireRecetteDocument(fichiers: { type: string; donnees: string }[]): Promise<RecetteDocumentLue>
  /** Les recettes ajoutées par la famille (« Ajoutées par nous »), la plus récente d'abord. */
  recettesAjoutees(familyId: string): Promise<RecetteAjoutee[]>
  garderRecette(familyId: string, r: { recette: RecetteEcrite; image: string | null; lien: string; added_by: string }): Promise<RecetteAjoutee>
  corrigerRecette(familyId: string, id: string, recette: RecetteEcrite): Promise<void>
  retirerRecette(familyId: string, id: string): Promise<void>
  /** Une photo de soi (data:image/jpeg) : ce qu'il faut pour choisir la figurine qui ressemble (src/lib/lecture/visage.ts).
   *  La photo ne quitte pas le téléphone. Erreurs : « visage » (pas un seul visage), « indisponible », « reseau » (la première fois). */
  lirePhoto(image: string): Promise<PhotoLue>
  // ───── Les plannings scolaires (supabase/migrations/20261210050000_cours.sql) ─────
  /** Les cours de la semaine des enfants, les séances lues dans Pronote, ce qui est prêt, la zone des vacances. */
  abonnementsCours?(familyId: string): Promise<Pick<DonneesCours, 'enfants'>>
  cours(familyId: string): Promise<DonneesCours>
  ajouterCours(familyId: string, c: CoursNouveau[]): Promise<void>
  modifierCours(familyId: string, id: string, patch: Partial<Omit<CoursNouveau, 'member_id'>>): Promise<void>
  retirerCours(familyId: string, ids: string[]): Promise<void>
  /** Un cours changé (ou retiré : annule) pour un seul jour ; le reste des semaines ne bouge pas. Remplace ce qui était
   *  déjà changé ce jour-là. */
  changerCoursCeJour(familyId: string, e: ExceptionCours): Promise<void>
  /** Ce jour-là redevient comme les autres semaines. */
  retablirCoursCeJour(familyId: string, coursId: string, jour: string): Promise<void>
  /** Le lundi d'une semaine A pour cet enfant (« Inverser A et B »). */
  reglerSemaineA(familyId: string, memberId: string, lundi: string): Promise<void>
  /** « À glisser dans le sac » : coché ou décoché pour ce jour. */
  cocherPret(familyId: string, memberId: string, jour: string, libelle: string, oui: boolean): Promise<void>
  reglerZone(familyId: string, zone: Zone): Promise<void>
  /** Le calendrier scolaire d'un enfant (src/lib/calendrierScolaire.ts) ; null : on l'efface. `vu` : la version qu'on avait sous les yeux.
   *  Erreurs : « CHANGE » (quelqu'un l'a changé entre-temps), « PARENT_SEUL » (il a deux maisons, seul le parent qui partage sa garde). */
  reglerCalendrier(familyId: string, memberId: string, fiche: FicheEcole | null, vu: string | null): Promise<CalendrierEcole | null>
  /** Qui voit mon emploi du temps (le mien seulement : un élève qui a son compte le règle lui-même). avec : les
   *  membres de la maison, en mode « selection ». */
  reglerPartageCours(familyId: string, p: { mode: ModePartage; avec: string[] }): Promise<void>
  /** Une photo d'emploi du temps (data:image/jpeg) lue dans le téléphone (src/lib/lecture/emploi.ts).
   *  Erreurs : « pas-emploi », « limite », « photo », « indisponible », « reseau ». */
  lireEmploiDuTemps(image: string): Promise<CoursLu[]>
  /** Le lien iCal de Pronote ou d'ÉcoleDirecte (sync-ical) : url pour le brancher, rien pour relire, oublier pour
   *  le retirer ; ics, le texte d'un fichier .ics téléchargé, quand le site de l'école refuse le serveur (lu une fois).
   *  Erreurs : « lien », « injoignable », « perime », « refuse », « pas-calendrier », « trop-gros », « vide »,
   *  « autre-enfant » (ce lien est déjà celui d'un autre enfant de la maison), « reseau ». */
  synchroniserCours(familyId: string, memberId: string, o?: { auto?: boolean; url?: string; ics?: string; /** le nom du calendrier (celui de l'iPhone) */ nom?: string; oublier?: boolean }): Promise<void>
  /** Les nuits des bébés de la maison : les gardes et les réveils des 8 derniers jours (null : la base ne les connaît pas encore). */
  historiqueNuits?(familyId: string, bebe: string, debut: string, fin: string): Promise<Pick<Nuits, 'reveils' | 'changements'>>
  nuits(familyId: string): Promise<Nuits | null>
  reglerNuits(familyId: string, r: ReglageNuits): Promise<void>
  /** Un réveil noté par moi (son identifiant est donné par l'appli : il s'affiche avant la réponse du serveur). */
  noterReveil(familyId: string, r: Reveil): Promise<void>
  retirerReveil(familyId: string, id: string): Promise<void>
  /** Appelé quand l'autre parent note un réveil ou change les gardes. */
  ecouterNuits(familyId: string, cb: () => void): () => void
  /** Les enfants reliés à leur autre maison (null : la base ne les connaît pas encore). */
  deuxMaisons(familyId: string): Promise<Deux[] | null>
  /** Relier un enfant : « chez moi » et « chez l'autre », et le lien à envoyer est créé. */
  /** (`lien` : avec un parent déjà relié pour un frère ou une sœur, rien à renvoyer) */
  relierEnfant(familyId: string, enfantId: string, moi: string, autre: string, lien?: string): Promise<string>
  /** `id` : l'enfant relié (Deux.id) */
  deuxAgir(id: string, familyId: string, action: ActionDeux, x?: Record<string, unknown>): Promise<void>
  /** Toutes les demandes et les accès, depuis le début (null : la base ne sait pas encore les donner). */
  deuxHistorique(id: string): Promise<Historique | null>
  /** Un document à télécharger, avec sa référence ; sans dates : depuis le début (null : la base ne sait pas encore le faire). */
  deuxDocument(id: string, du: string | null, au: string | null): Promise<Piece | null>
  /** Mes copies d'historique, quand un planning partagé a été supprimé. */
  deuxCopies(): Promise<CopieDeux[]>
  effacerCopieDeux(id: string): Promise<void>
  /** Ce qu'ouvre un lien reçu, puis, pour chaque enfant, qui il est chez moi (null : il arrive). L'autre confirme ensuite. */
  deuxApercu(jeton: string): Promise<ApercuDeux | null>
  deuxRejoindre(jeton: string, familyId: string, enfants: Record<string, string | null>): Promise<string>
  /** Les préférences cuisine de la maison (allergies, aliments à éviter, régimes, appareils…), partagées. */
  cuisine(familyId: string): Promise<PrefsCuisine | null>
  garderCuisine(familyId: string, prefs: PrefsCuisine): Promise<void>
  ecouterCuisine(familyId: string, cb: () => void): () => void
  /** Les allergies de chacun ; celles qu'on n'a pas partagées avec moi arrivent `masquee`, sans rien d'autre. */
  allergies(familyId: string): Promise<FicheAllergies[]>
  garderAllergies(memberId: string, s: SaisieAllergies): Promise<void>
  /** Effacer pour de bon les informations de santé de quelqu'un. */
  effacerAllergies(memberId: string): Promise<void>
  /** Les petites habitudes de chacun, celles qu'on me montre. Vide : on n'en garde rien. */
  habitudes(familyId: string): Promise<FicheHabitudes[]>
  garderHabitudes(memberId: string, liste: Habitude[], acces: Acces): Promise<void>
  /** Les fiches confiées à quelqu'un qui n'est pas sur Nidoo : celles que je peux gérer, en cours ou finies depuis moins de 30 jours. */
  partages(familyId: string): Promise<Partage[]>
  /** `id` : on modifie un accès. Le lien et le code ne sont donnés qu'une fois, à la création ou avec `nouveau`. */
  partagerFiche(id: string | null, memberId: string, s: SaisiePartage): Promise<ClesPartage>
  retirerPartage(id: string): Promise<void>
  /** Suspendre l'accès, ou le rétablir : le lien, le code et le téléphone restent les mêmes. */
  suspendrePartage(id: string, oui: boolean): Promise<void>
  /** Ouvertures, visites et changements, le plus récent d'abord. */
  historiquePartage(id: string): Promise<LigneJournal[]>
  /** « Papa a ouvert la fiche » est lu ; avec `correction` : ce signalement est noté. */
  partagesVus(memberId: string, correction?: string): Promise<void>
  /** Les menus de la semaine (Elisa, 14 déc.) : les plats posés du jour `du` au jour `au` (AAAA-MM-JJ, compris). */
  menus(familyId: string, du: string, au: string): Promise<Menu[]>
  /** Poser des plats (leurs identifiants sont donnés par l'appli : ils s'affichent avant la réponse du serveur). */
  poserMenus(familyId: string, plats: Menu[]): Promise<void>
  /** Déplacer, changer les portions, marquer « batch cooking ». */
  changerMenu(familyId: string, id: string, o: Partial<Pick<Menu, 'jour' | 'repas' | 'ordre' | 'portions' | 'batch' | 'pret' | 'conservation'>>): Promise<void>
  retirerMenus(familyId: string, ids: string[]): Promise<void>
  /** Appelé quand un proche change la semaine. */
  ecouterMenus(familyId: string, cb: () => void): () => void
  /** Le budget de la maison (Elisa, 26 déc.) : ce que je peux en voir, depuis ce jour (AAAA-MM-JJ). */
  budget(familyId: string, depuis: string): Promise<EtatBudget>
  /** Une dépense nouvelle, ou corrigée (son identifiant est donné par l'appli). La première dépense commune d'un responsable ouvre le budget. */
  noterDepense(familyId: string, d: SaisieDepense): Promise<void>
  /** `suite` : une dépense « chaque mois » ne revient plus non plus. */
  retirerDepense(familyId: string, id: string, suite?: boolean): Promise<void>
  /** Le montant qu'on se donne pour le mois, en centimes ; null : on n'en veut plus. */
  reglerRepere(familyId: string, repere: number | null): Promise<void>
  reglerAccesBudget(familyId: string, a: Acces): Promise<void>
  /** Un budget à part (« Vacances ») : le créer, ou le changer. */
  garderEnveloppe(familyId: string, e: SaisieEnveloppe): Promise<void>
  /** Fini : il quitte la liste, ses dépenses restent. */
  rangerEnveloppe(familyId: string, id: string, ranger: boolean): Promise<void>
  /** Avec ses dépenses. */
  supprimerEnveloppe(familyId: string, id: string): Promise<void>
  /** Appelé quand une dépense commune, le repère ou les personnes changent (pour ceux qui voient le budget). */
  ecouterBudget(familyId: string, cb: () => void): () => void
  start(): Promise<string>
  circles(): Promise<Circle[]>
  createFamily(i: { name: string; houseType: HouseType; displayName: string; avatar: string; color: string; compagnon?: { species: string; name: string } }): Promise<string>
  /** Ce qu'une invitation ouvre : la maison et ceux qui l'habitent, ou ce qui empêche d'y entrer. */
  apercuInvitation(code: string): Promise<Apercu>
  /** Envoie une demande d'entrée (ou renvoie la famille si on en fait déjà partie). */
  joinFamily(i: { code: string; displayName: string; avatar: string; color: string }): Promise<string>
  myRequests(): Promise<MyRequest[]>
  cancelRequest(id: string): Promise<void>
  /** la base sait prévenir celui qui attend sa réponse ; `inscrit` : elle connaît cet iPhone. null : elle ne sait pas encore */
  previentAcceptation(): Promise<{ inscrit: boolean } | null>
  /** « Envoyer un petit rappel » : une notification à ceux qui peuvent m'ouvrir. null : elle ne peut pas partir (personne à
   *  prévenir, ou la base ne sait pas encore le faire) */
  rappelerDemande(id: string): Promise<'envoye' | 'trop-tot' | null>
  answerRequest(id: string, accept: boolean): Promise<void>
  /** « Je ne connais pas cette personne » : refusée, et au choix son compte bloqué et le code changé (le nouveau est renvoyé) */
  refuserEtProteger(id: string, o: { bloquer: boolean; nouveauCode: boolean }): Promise<string | null>
  personnesBloquees(familyId: string): Promise<PersonneBloquee[]>
  debloquerPersonne(id: string): Promise<void>
  historiqueDemandes(familyId: string): Promise<DemandePassee[]>
  reglerAcces(familyId: string, r: ReglagesAcces): Promise<void>
  renewInvite(familyId: string): Promise<void>
  setRole(memberId: string, role: Member['role']): Promise<void>
  removeMember(memberId: string): Promise<void>
  /** la retirer et bloquer son compte ; le nouveau code d'invitation, si on l'a changé */
  retirerEtBloquer(memberId: string, nouveauCode: boolean): Promise<string | null>
  /** Ajoute un enfant ou un bébé sans téléphone. */
  addChild(familyId: string, i: { displayName: string; avatar: string; color: string }): Promise<void>
  load(familyId: string): Promise<FamilyState>
  subscribe(familyId: string, onChange: () => void): () => void
  mesHumeurs(membre: string, debut: string, fin: string): Promise<HumeurPrivee[]>
  humeurPassee(membre: string, jour: string, humeur: string | null, note: string | null): Promise<void>
  setMood(memberId: string, mood: string | null, note: string | null, jourPersonnel?: string): Promise<void>
  updateMember(memberId: string, patch: Partial<Pick<Member, 'display_name' | 'avatar' | 'color'>>): Promise<void>
  /** Mon numéro (null : le retirer). Sans la colonne en base, il reste sur ce téléphone et monte plus tard. */
  enregistrerNumero(memberId: string, numero: string | null): Promise<void>
  /** Mon anniversaire (« MM-JJ »), gardé avec mon compte (Elisa, 3 déc. : celui de l'accueil, retrouvé sur tous mes
   *  appareils). Moi seul le lis : il n'est ni dans ma fiche ni dans l'agenda tant que je ne l'y mets pas. */
  naissanceGardee(): Promise<string | null>
  garderNaissance(mmjj: string | null): Promise<void>
  /** La monnaie de la maison, un responsable seulement. `detectee` : celle du pays de ce téléphone, seulement si elle n'en a pas encore ; `de` et `taux` :
   *  les montants déjà notés se convertissent (« 1 € = 0,84 £ »), une seule fois. */
  reglerDevise(familyId: string, devise: string, o?: { detectee?: boolean; de?: string; taux?: number; rond?: boolean }): Promise<void>
  /** Le fuseau de la maison, un responsable seulement. `trouve` : celui de ce téléphone, seulement si elle n'en a pas encore. Pour en changer,
   *  il faut dire celui qu'on remplace (`avant`), que la personne a vu et accepté de quitter : un voyage ne change jamais une maison. */
  reglerFuseau(familyId: string, fuseau: string, trouve?: boolean, avant?: string | null): Promise<void>
  updateFamily(familyId: string, patch: Partial<Pick<Family, 'name' | 'house_type' | 'house_photo_ids'>>): Promise<void>
  leave(memberId: string): Promise<void>
  /** Efface mon compte : mes profils dans toutes mes maisons (messages, photos, vocaux…), puis le compte lui-même. */
  deleteAccount(): Promise<void>
  /** replyTo : un commentaire sous cette publication (seulement si la base les connaît : state.commentaires). */
  attachHouseMemory(familyId: string, memberId: string, m: { id: string; blob: Blob; partager: boolean; attendu: string[] | null; places: string[] }): Promise<void>
  postMoment(familyId: string, memberId: string, m: { blob?: Blob; photos?: Blob[]; horsFil?: boolean; widget?: boolean; body?: string; apercuLienMasque?: string | null; apercuLien?: ApercuLienPersonnalise | null; challenge?: string; audio?: { blob: Blob; duree: number; ondes: number[] }; video?: { blob: Blob; affiche: Blob | null; duree: number }; sticker?: string; pollOptions?: string[]; replyTo?: string; /** avec replyTo : le message précis du fil auquel on répond (cité au-dessus de la réponse) */ vise?: string }): Promise<void>
  /** Dire à la famille qu'on écrit (ou qu'on a arrêté : null), en direct, sans rien enregistrer. */
  ecrit(familyId: string, memberId: string, quoi: Ecrit | null): void
  onEcrit(familyId: string, me: string, cb: (e: { m: string; quoi: Ecrit | null }) => void): () => void
  deleteMoment(moment: Moment): Promise<void>
  /** Changer le texte d'un commentaire ou d'une réponse : seulement le sien (si la base le sait : state.modifiables). */
  modifierCommentaire(moment: Moment, body: string): Promise<void>
  /** Mettre à la corbeille (30 jours), ou en sortir. Effacer pour de bon : deleteMoment, deleteFolderItem, deleteFolder. */
  jeter(table: Jetable, id: string): Promise<void>
  restaurer(table: Jetable, id: string): Promise<void>
  /** Un membre peut modifier son vote. Un nombre : sa seule réponse ; une liste : toutes ses réponses à un « Qui veut quoi ? » (vide : plus rien). */
  votePoll(moment: Moment, memberId: string, choix: number | readonly number[]): Promise<void>
  // Dossiers
  createFolder(familyId: string, f: { name: string; parentId?: string | null; memberIds?: string[]; /** pas pour toute la maison : moi et memberIds */ reserve?: boolean }): Promise<string>
  renameFolder(id: string, name: string): Promise<void>
  /** Quelques mots sur l'album (null : plus rien). */
  decrireAlbum(id: string, description: string | null): Promise<void>
  /** La base sait-elle garder une description (folders.description) ? */
  albumsDecrits(): Promise<boolean>
  setFolderCover(folder: Folder, cover: FolderCover): Promise<void>
  /** Relier un album à un événement de l'agenda (null : l'en détacher) : la personne qui gère l'album. */
  lierAlbum(id: string, eventId: string | null): Promise<void>
  /** Qui voit un album : toute la maison, ou son créateur et ces personnes. */
  reglerAccesAlbum(id: string, a: { reserve: boolean; memberIds: string[] }): Promise<void>
  /** La base sait-elle réserver un album à certains (folders.reserve) ? */
  albumsPrives(): Promise<boolean>
  setFolderMembers(rootId: string, memberIds: string[]): Promise<void>
  leaveFolder(rootId: string, memberId: string): Promise<void>
  deleteFolder(folder: Folder): Promise<void>
  addFolderItem(folder: Folder, memberId: string, i: { kind: ItemKind; title?: string; body?: string; blob?: Blob; sourceMomentId?: string }): Promise<string>
  /** Une vidéo mise en ligne le temps de la regarder sur la télé : AirPlay a besoin d'une vraie adresse (une vidéo
   *  restée dans le téléphone n'y envoie que le son). Lien privé de 3 h, retiré quand on a fini ; null sans serveur. */
  /** `hls` : la vidéo redécoupée en flux HLS (src/lib/teleHls.ts), ce que lisent les télés AirPlay ; l'adresse rendue est
   *  alors celle de sa liste principale (`hls: true`). Si le découpage échoue, c'est la vidéo MP4. */
  lienTele(folder: Folder, blob: Blob, o?: { hls?: boolean; signal?: AbortSignal }): Promise<{ url: string; hls: boolean; retirer: () => Promise<void> } | null>
  updateFolderItem(id: string, patch: { title: string | null; body: string | null }): Promise<void>
  deleteFolderItem(item: FolderItem): Promise<void>
  react(moment: Moment, memberId: string, emoji: string | null): Promise<void>
  /** `scene` : celle qu'on vient de lui montrer ; sans elle, la suivante (lib/scenesRegles.ts, thoughts_scene) */
  sendThought(familyId: string, from: string, to: string, kind: ThoughtKind, message?: string, scene?: number): Promise<void>
  /** Le même petit mot à plusieurs proches d'un coup (« Je suis en route ») : leurs identifiants. */
  sendThoughts(familyId: string, from: string, to: readonly string[], kind: ThoughtKind, message?: string, scenes?: Readonly<Record<string, number>>): Promise<string[]>
  markSeen(ids: string[]): Promise<void>
  /** to = null : pour toute la famille */
  sendDrawing(familyId: string, from: string, to: string | null, data: DrawingData, photo?: Blob | null): Promise<void>
  deleteDrawing(id: string): Promise<void>
  /** rend l'identifiant du nouvel événement (pour y lier un rappel, une liste de préparation) */
  addEvent(familyId: string, memberId: string, e: NewEvent): Promise<string | void>
  updateEvent(id: string, patch: Partial<NewEvent>): Promise<void>
  /** Changer qui voit un événement (son auteur) : les préparatifs suivent ; ceux qui ne peuvent pas suivre se détachent,
   *  un album ou une liste de cadeaux liés à une date devenue restreinte ne le sont plus (regler_acces_evenement). */
  reglerAccesEvenement(id: string, acces: Acces): Promise<{ preparatifs_detaches: number; liens_retires: number }>
  /** Les billets d'un événement, avec leur adresse (signée) pour les ouvrir. */
  billets(familyId: string, eventId: string): Promise<Billet[]>
  /** Quels événements ont un billet (et de quel type) : la pastille « Billet » des cartes de l'agenda. */
  billetsDeLaMaison(familyId: string): Promise<{ event_id: string; type: string; nom: string }[]>
  ajouterBillet(familyId: string, memberId: string, eventId: string, f: BilletALier): Promise<Billet>
  retirerBillet(familyId: string, b: Billet): Promise<void>
  deleteEvent(id: string): Promise<void>
  /** acces : qui voit la tâche (rien : toute la maison). */
  addItem(familyId: string, memberId: string, kind: ListKind, title: string, assignedTo?: string | readonly string[] | null, eventId?: string | null, acces?: Acces, echeance?: string | null, categorie?: string | null, repete?: Repete | null, /** « 18:00 » */ heure?: string | null, /** choisi par l'iPhone : sa notification la reconnaît */ id?: string): Promise<void>
  /** Les catégories de tâches créées par la maison (les proposées sont dans l'appli). */
  categoriesTaches(familyId: string): Promise<CategoriePerso[]>
  ajouterCategorieTache(familyId: string, memberId: string, c: { nom: string; emoji: string }): Promise<CategoriePerso>
  modifierCategorieTache(familyId: string, id: string, c: { nom: string; emoji: string }): Promise<void>
  /** Ses tâches restent, sans catégorie. */
  retirerCategorieTache(familyId: string, id: string): Promise<void>
  /** Lier (ou délier) une chose à faire à un événement. */
  linkItem(id: string, eventId: string | null): Promise<void>
  /** Le lien tâche ↔ événement est-il possible (la base le connaît) ? */
  lienTaches(): Promise<boolean>
  /** La base connaît-elle les rythmes « tous les jours », « un sur deux », « tous les mois » (la colonne repete) ? */
  repetitions(): Promise<boolean>
  /** La base sait-elle faire revenir une tâche cochée (la colonne repete des tâches) ? */
  tachesRepetees(): Promise<boolean>
  /** La base connaît-elle l'accès des tâches (privée, partagée avec certains) ? */
  accesTaches(): Promise<boolean>
  /** Seulement ce qui change (le reste garde ce qu'un proche vient d'y mettre). visibilite, visible_par : par son auteur seulement. */
  updateTask(id: string, patch: { title?: string; assigned_to?: string | null; aussi_a?: string[]; event_id?: string | null; echeance?: string | null; heure?: string | null; categorie?: string | null; repete?: Repete | null } & Partial<Acces>): Promise<void>
  toggleItem(item: ListItem, memberId: string): Promise<void>
  /** Changer le nom d'un article (sa quantité vit dedans : « Lait · 2 »). */
  renameItem(id: string, title: string): Promise<void>
  /** Vrai : c'est nous qui l'avons retiré (un proche a pu le faire juste avant). */
  deleteItem(id: string): Promise<boolean>
  answer(familyId: string, memberId: string, questionKey: string, answer: string, photo?: Blob | null): Promise<void>
  /** un cœur sur la réponse d'un proche (ou on le retire) */
  coeurReponse(familyId: string, answer: Answer, memberId: string, on: boolean): Promise<void>
  /** L'iPhone où arrivent mes notifications des proches (son jeton Apple) ; sans effet tant que la base ne les connaît pas. */
  enregistrerAppareil(jeton: string): Promise<void>
  /** Ce que je veux recevoir des proches (tout, par défaut) ; null : la base ne les connaît pas encore. */
  reglagesNotifications(): Promise<ReglagesNotifications | null>
  reglerNotifications(r: ReglagesNotifications): Promise<void>
  /** modifier sa réponse : photo = une nouvelle, 'garder' l'actuelle, null aucune */
  modifierReponse(familyId: string, answer: Answer, texte: string, photo: Blob | 'garder' | null): Promise<void>
  supprimerReponse(answer: Answer): Promise<void>
  /** Nourrit un animal ou arrose une plante du jardin ; renvoie les étoiles gagnées. */
  care(familyId: string, key: string): Promise<number>
  /** Un sac de croquettes : 10 repas pour 15 étoiles. Renvoie le stock. */
  buyFood(familyId: string): Promise<number>
  /** Caresser un animal : 1 étoile la première fois de la journée, pour chacun. */
  pet(familyId: string, key: string): Promise<number>
  /** Le centre commercial : un objet qu'on garde, ou un lot pour le placard. */
  buyItem(familyId: string, key: string): Promise<void>
  adoptPet(familyId: string, species: string, name: string, prixAttendu?: number): Promise<void>
  dressPet(familyId: string, patch: { outfit: string | null; bed: string | null; name: string }): Promise<void>
  /** Une friandise : renvoie son amour. */
  giveTreat(familyId: string): Promise<number>
  /** Jouer : 1 étoile (et de l'amour) la première fois de la journée, pour chacun. */
  playPet(familyId: string, toy: string): Promise<number>
  /** le brosser : les étoiles gagnées (0 si c'est déjà fait aujourd'hui, ou si la base ne connaît pas encore le brossage) */
  brushPet(familyId: string): Promise<number>
  /** Ouvre une case du calendrier de l'Avent (pour toute la maison). */
  openAdvent(familyId: string, day: number): Promise<void>
  unlock(familyId: string, key: string): Promise<void>
  /** Réclame la récompense du défi de la semaine ; renvoie la décoration offerte (ou « etoiles »). */
  claimWeekly(familyId: string): Promise<string>
  /** À quoi mon compte est relié (Apple, Google), et son adresse si on la connaît. */
  compte(): Promise<Compte>
  /** « Continuer avec… ». `relier` : garde ce compte et sa maison, et y attache Apple ou Google. Sinon, ouvre le compte
   *  déjà relié (sa maison revient avec lui), ou en commence un. Faux : la feuille a été refermée. */
  connecter(f: Fournisseur, relier?: boolean): Promise<boolean>
  /** Quitte ce compte sur cet appareil (il reste relié, on y revient par Apple ou Google). */
  deconnecter(): Promise<void>
  /** Dessiner à deux : inviter un proche sur une feuille partagée (renvoie le numéro de la séance). */
  inviteLive(familyId: string, from: string, to: string, jeu?: 'porte' | 'salle', salle?: SalleInvite): Promise<string>
  /** L'invitation gardée, qui part aussi en notification sur l'iPhone des invités (même l'appli fermée) ; rend combien */
  inviterJeu?(familyId: string, jeu: string, nom: string, a: string[]): Promise<number>
  /** La dernière invitation à jouer encore valable (moins de 10 minutes, la salle est toujours ouverte), ou null */
  invitationJeu?(familyId: string): Promise<{ id: string; de: string; jeu: string; nom: string; cree: string } | null>
  /** Être prévenu quand un proche nous invite à dessiner à deux. */
  onLiveInvite(familyId: string, me: string, cb: (inv: LiveInvite) => void): () => void
  /** Rejoindre la feuille partagée : on y envoie et on y reçoit les traits en direct. */
  joinLive(familyId: string, session: string, me: string, on: (e: LiveEvent) => void): LiveRoom
  /** Jouer ensemble : lancer une partie de Puissance 4 ou de morpion contre un proche ; renvoie la partie. */
  /** Les jeux de soirée en direct : le salon de la famille pour un jeu (soireesDirect.ts). */
  soiree?(famille: string, jeu: import('./soireesDirect').JeuDirect, action: import('./soireesDirect').ActionDirect, id?: string | null, manche?: number | null, valeur?: unknown, partenaireDemo?: string): Promise<import('./soireesDirect').SalonDirect>
  suivreSoiree?(id: string, actualiser: () => void): () => void
  /** Les salons où quelqu'un joue en ce moment (pour « en direct » sur les tuiles). */
  soireesActives?(famille: string): Promise<{ jeu: import('./soireesDirect').JeuDirect; joueurs: string[] }[]>
  startGame(familyId: string, opponent: string, kind: GameKind): Promise<string>
  /** Un coup : la colonne (Puissance 4) ou la case (morpion). */
  playGame(game: Game, move: number): Promise<void>
  /** Abandonner la partie : l'autre gagne. */
  quitGame(gameId: string): Promise<void>
  /** Lancer un jeu à plusieurs ; setup : les questions de Qui de nous ?, les années de devine l'année. */
  startPartie(familyId: string, kind: PartieKind, players: string[], setup?: Record<string, unknown>, photos?: Blob[]): Promise<string>
  /** Jouer : un tir, un vote, un dessin, une réponse… */
  actPartie(partie: Partie, action: Record<string, unknown>): Promise<Record<string, unknown>>
  /** Ce que je suis seul à voir dans une partie. */
  secretPartie(partie: Partie): Promise<Secret>
  quitPartie(partieId: string): Promise<void>
  /** proposer un mot à la ligne `rang` de la grille de la maison (refusé si un proche a joué entre-temps, ou changé la langue) */
  motProposer(familyId: string, mot: string, rang: number, langue: Langue): Promise<MotMaison>
  /** L'étoile du jour, une fois par jour, en passant à la maison : +1 (0 si déjà prise). */
  etoileDuJour(familyId: string): Promise<{ gain: number }>
  /** « À deux, on porte ! » : mes records sur le compte, par niveau (e : étoiles, t : temps). */
  porteRecords(familyId: string, memberId: string): Promise<Record<number, { e: number; t: number }>>
  /** Une partie gagnée : garde le meilleur résultat, et renvoie les étoiles gagnées pour la maison (les nouvelles seulement). */
  porteFini(familyId: string, niveau: number, etoiles: number, temps: number): Promise<{ gain: number }>
  /** Ne plus partager ma position avec cette maison : elle disparaît tout de suite. */
  arreterPosition(familyId: string): Promise<void>
  /** Nos adresses : enregistrer un endroit qui a un nom (École, Travail…), ou le modifier. */
  enregistrerEndroit(familyId: string, e: EndroitSaisi): Promise<void>
  /** Retirer une de nos adresses. */
  supprimerEndroit(familyId: string, id: string): Promise<void>
  /** La clé des widgets de ce téléphone pour cette maison ('' en démo : pas de widgets). */
  widgetCle(familyId: string): Promise<string>
  /** Le fuseau de ce téléphone : ses widgets disent l'heure d'ici, pas celle de Paris. */
  widgetFuseau(familyId: string, fuseau: string): Promise<void>
  /** Mode démo uniquement : installe toutes les décorations, ou revient à la maison de départ. */
  demoDecos?(familyId: string, all: boolean): Promise<void>
}
