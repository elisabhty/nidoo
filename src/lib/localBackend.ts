import { lireLienEcole } from '../../supabase/functions/sync-ical/liens'
import type { HumeurPrivee } from './types'
import { accesCreation, evenementVisible, preparatifAutorise } from './accesAgenda'
import { peutModifierEvenement } from './droits'
import { auVraiJour } from './fuseau'
import { apresGeste, avecReaction, enviesVisibles, type EnvieLieu, type Envies } from './envies'
import type { CategoriePerso } from './categoriesTaches'
import { accesDe, peutModifierTache, peutReglerAcces, tacheVisible, type Acces } from './accesTaches'
import { isoDe } from './moisGrille'
import { prochaineFois } from './tachesRepetees'
import { creneauxDuJour, isoJour, lundi, peutModifierCours, peutVoirCours, plusJours, type Cours, type CoursEnfant, type CoursNouveau, type ExceptionCours, type PartageCours, type Pret, type Seance, type Zone } from './cours'
import type { CalendrierEcole } from './calendrierScolaire'
import { demoAgir, demoCalendrier, demoFuseau, demoHistorique, demoDocument, demoCopies, demoEffacerCopie, demoApercu, demoListe, demoRejoindre, demoRelier } from './deuxDemo'
import { etatNuit, fuseauDici, gardesDe, nomLibre, nuitDerniere, pourMoi, type Nuits, type Reveil } from './nuits'
import type { Menu } from './menus'
import { aReporter, depenseVisible, peutCorriger, peutRetirer, regleBudget, voitBudget, type Depense, type Mensuelle, type Poste } from './budget'
import { NOM_MAX, type SaisieEnveloppe } from './enveloppes'
import type { PrefsCuisine } from './cuisine'
import type { FicheHabitudes } from './habitudes'
import { noter } from './journalPartage'
import type { PartageDemo } from './partages'
import { ficheVisible, peutGererAllergies, peutReglerAllergies, SAISIE_VIDE, type FicheAllergies } from './allergies'
import { activerCompagnon, prixCompagnon } from './collectionCompagnons'
import { BROSSAGE_RECOMPENSE, SPECIES } from './data'
import { folderAsset } from './folderMedia'
import { ANIMALS, CARE, DECOS, FOOD, GONE_AFTER, PET_COST, PLAN_LIMITS, shopItem, THOUGHTS } from './data'
import { demoDrawing, type DemoArt } from './drawing'
import { DEMO_LOOKS } from './look'
import { applyMove, botMorpion, botPuissance4, jeuConnu, newState, type Side } from './jeux'
import type { MotMaison } from './parties'
import { sansDoublons } from './partiesUniques'
import { partiesDemo, type Cache } from './partiesDemo'
import { DEUX_TEMPS, ecritAuHasard, reponseAuHasard, type ContenuDirect, type ReponseDirect, type SalonDirect } from './soireesDirect'
import type { AnneeState } from './parties'
import { etoilesDe, aujourdhuiMaison } from './avent'
import { ENDROITS_MAX, nomPris, nomPropre, RAYON } from './endroits'
import { prochaineScene } from './scenesRegles'
import { numeroPropre } from './telephone'
import type { AdventDoor, AppFlag, Backend, Billet, DemandePassee, PersonneBloquee, Drawing, Ecrit, Endroit, Game, Family, FamilyState, Folder, FolderItem, JoinRequest, LiveEvent, ListItem, Repete, Member, Moment, MyRequest, RecetteAjoutee, ReglagesNotifications, StarEntry, Sticker, ThoughtKind } from './types'
import { blobToDataUrl, compressImage, daysAgoKey, todayKey, uid } from './util'
import { challenge, nextReward, WEEKLY, weekIndex, weekKey, weekStart, type WeeklyCounts, type WeeklyKey } from './weekly'
import { evenementDuLienAgenda } from './agendaLu'
import { lireTournee } from './tournee'

/** Ce qui lit les photos et les documents dans le téléphone, chargé à la première lecture. */
const lecteur = () => import('./lecture/lecteur')

// Mode démo : toute la maison vit sur l'appareil, avec des proches fictifs
// qui répondent aux attentions. Même contrat que le backend Supabase.

/** Un budget à part, comme la base le garde (20261227170000_plusieurs_budgets.sql). */
type EnveloppeGardee = Omit<SaisieEnveloppe, 'acces'> & { par: string | null; acces: Acces; range: string | null }
type Raw = { journalHumeurs?: Record<string, HumeurPrivee[]>; categoriesTaches?: CategoriePerso[]; envies?: Envies; lieux?: EnvieLieu[]; nuits?: Nuits; recettes?: RecetteAjoutee[]; menus?: Menu[]; budget?: { repere: number | null; par: string | null; acces: Acces } | null; enveloppes?: EnveloppeGardee[]; depenses?: (Depense & { serie?: string })[]; mensuelles?: Mensuelle[]; cuisine?: PrefsCuisine; allergies?: FicheAllergies[]; habitudes?: FicheHabitudes[]; partages?: PartageDemo[] } & Omit<FamilyState, 'me' | 'weekly' | 'houseSince' | 'mot' | 'flags' | 'advent' | 'positions' | 'endroits' | 'endroitsPartages'> & { houseSince?: Record<string, string>; advent?: AdventDoor[] }
  & { endroits?: Endroit[]; numerosDemo?: boolean; bloquees?: PersonneBloquee[]; demandesPassees?: DemandePassee[] }
  & { caches?: Record<string, Cache>; motDemo?: MotMaison } & { dossiersDemo?: boolean; enfantsDemo?: boolean; commentairesDemo?: boolean; weeklyClaims?: Record<string, string>; aventDemo?: number }
  & { jeuxDemo?: boolean; decks?: Record<string, { deck: number[]; pending: number | null }> } & { accesDemo?: boolean }
  & { porte?: Record<string, Record<number, { e: number; t: number }>> }
  /** les plannings scolaires : les cours de la semaine, et ceux « lus dans Pronote » (les séances en sont tirées) */
  & { coursDemo?: { cours: Cours[]; enfants: CoursEnfant[]; prets: Pret[]; zone: Zone | null; calendriers?: CalendrierEcole[]; pronote: Record<string, Cours[]>; /** lues par le vrai moteur (sync-ical/ical.ts) dans un fichier donné */ lues?: Record<string, Seance[]>; liens?: Record<string, string>; partages?: PartageCours[]; exceptions?: ExceptionCours[] } }
type Pending = MyRequest & { profile: { displayName: string; avatar: string; color: string } }
type Db = { userId: string; families: Record<string, Raw>; pending?: Pending[] }
const KEY = 'nidoo.demo.v2'
/** (démo) la base tire les vrais elle-même */
function aleaPartage() {
  const o = crypto.getRandomValues(new Uint8Array(32))
  return { jeton: [...o].map((b) => b.toString(16).padStart(2, '0')).join(''), code: String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0') }
}
/** Dessiner à deux en démo : la séance et le proche invité. */
const seances = new Map<string, string>()
/** les séances qui sont un jeu en direct (pas un dessin) */
const seancesJeu = new Set<string>()
const DINER = 'À partir de 19h30. Chacun apporte un plat : Léa s’occupe du dessert, Mamie Jo du gratin.'

// Démo : ce que répondent les proches fictifs à la question du jour (des réponses qui collent à la question).
const REPONSES_QUESTIONS: Record<string, string[]> = {
  q01: ['Le gratin dauphinois du dimanche', 'La soupe de Mamie quand il pleut'],
  q02: ['La Bretagne, quand on a raté le ferry !', 'Le camping dans les Landes'],
  q03: ['Papa, sans aucun doute', 'Léa sous la douche…'],
  q04: ['« On n’est pas pressés »', '« Qui a pris mon chargeur ? »'],
  q05: ['Le Roi Lion', 'Les Visiteurs, évidemment'],
  q06: ['Les crêpes du mercredi', 'Le chocolat chaud de Mamie'],
  q07: ['Noé, au Uno', 'Papa au Monopoly'],
  q08: ['L’Écosse !', 'Un chalet à la montagne'],
  q09: ['Le vase cassé, c’était moi…', 'Les bonbons cachés sous mon lit'],
  q10: ['« Les Champs-Élysées »', 'Une chanson de Goldman'],
  q11: ['Le dessin de Noé', 'Un rayon de soleil ce matin'],
  q12: ['Le vieux fauteuil de Papi', 'L’album photo rouge'],
  q13: ['Mamie Jo, son gratin !', 'Papa et ses crêpes'],
  q14: ['La galette des rois tous ensemble', 'Les crêpes de la Chandeleur'],
  q15: ['Le pull de Noël qui clignote', 'Une plante en plastique'],
  q16: ['Une famille de pingouins, toujours collés !', 'Des loutres : on joue tout le temps'],
  q17: ['« Petit loup »', '« Mon poussin »'],
  q18: ['Grasse matinée, puis crêpes', 'Une balade et un bon goûter'],
  q19: ['Léa, et de loin !', 'Papa avec sa barbe'],
  q20: ['La patience de Mamie', 'L’humour de Papa'],
  q21: ['Le gâteau tombé par terre à Noël', 'Papa dans la piscine tout habillé'],
  q22: ['Celle de la plage en 2019', 'Le mariage de tonton'],
  q23: ['Mamie qui jongle !', 'Noé qui imite tout le monde'],
  q24: ['La mousse au chocolat', 'Le fraisier de Mamie'],
  q25: ['Le tricot avec Mamie', 'Les tours de magie de Papa'],
  q26: ['Cache-cache dans le jardin', 'Le Uno, tous les soirs'],
  q27: ['« Mange, tu es tout maigre ! »', '« De mon temps… »'],
  q28: ['Papa, toujours', 'Moi… pardon !'],
  q29: ['La maison de Mamie à Annecy', 'La plage en Bretagne'],
  q30: ['Pour le dîner de dimanche', 'Pour les petits messages du matin'],
}


// ───── Les plannings scolaires, en démo : Léa au collège (semaines A et B, « Pronote » branché), Noé en CE2 ─────
type CoursModele = [jour: number, debut: string, fin: string, titre: string, salle: string | null, semaine?: 'A' | 'B', preparatifs?: string[]]
const COURS_LEA: CoursModele[] = [
  [1, '08:00', '10:00', 'Mathématiques', 'Salle B12'],
  [1, '10:15', '12:15', 'Histoire-Géographie', 'Salle A04'],
  [1, '12:15', '13:15', 'Cantine', null],
  [1, '14:00', '16:00', 'SVT (TP)', 'Labo 2', 'A', ['Blouse']],
  [1, '14:00', '15:00', 'Vie de classe', 'Salle A04', 'B'],
  [2, '09:00', '11:00', 'Français', 'Salle A08'],
  [2, '11:00', '12:00', 'Espagnol', 'Salle C03'],
  [2, '13:30', '15:30', 'EPS · Badminton', 'Halle des sports', undefined, ['Raquette', 'Baskets']],
  [3, '08:00', '10:00', 'Physique-Chimie', 'Labo 1'],
  [3, '10:15', '12:15', 'Anglais', 'Salle C01'],
  [4, '08:00', '09:00', 'Technologie', 'Atelier T1'],
  [4, '09:00', '11:00', 'Mathématiques', 'Salle B12'],
  [4, '12:00', '13:00', 'Cantine', null],
  [4, '13:30', '15:30', 'Arts plastiques', 'Salle Art', 'A', ['Pochette à dessin']],
  [4, '13:30', '14:30', 'Éducation musicale', 'Salle Musique', 'B'],
  [5, '09:00', '11:00', 'Français', 'Salle A08'],
  [5, '11:00', '12:00', 'Anglais', 'Salle C01'],
  [5, '13:30', '15:30', 'Histoire-Géographie', 'Salle A04'],
]
const COURS_NOE: CoursModele[] = [
  ...[1, 2, 4, 5].flatMap((j): CoursModele[] => [
    ...(j === 4
      ? ([[4, '08:30', '10:00', 'Classe du matin', 'Classe 4'], [4, '10:15', '11:30', 'Piscine', 'Piscine municipale', undefined, ['Maillot de bain', 'Bonnet', 'Serviette']]] as CoursModele[])
      : ([[j, '08:30', '11:30', 'Classe du matin', 'Classe 4']] as CoursModele[])),
    [j, '11:30', '13:30', 'Cantine', 'Réfectoire'],
    j === 2 ? [2, '13:30', '16:30', 'Classe et sport', 'Gymnase', undefined, ['Baskets', 'Gourde']] : [j, '13:30', '16:30', 'Classe de l’après-midi', 'Classe 4'],
  ]),
  [3, '08:30', '11:30', 'Classe du matin', 'Classe 4'],
  [3, '11:30', '12:30', 'Atelier lecture', 'BCD', undefined, ['Livre de bibliothèque']],
]
const depuisModele = (fid: string, memberId: string, l: CoursModele[]): Cours[] =>
  l.map(([jour, debut, fin, titre, salle, semaine, preparatifs]) => ({ id: uid(), family_id: fid, member_id: memberId, jour, debut, fin, titre, salle, semaine: semaine ?? 'toutes', preparatifs: preparatifs ?? [] }))

/** Les séances « lues dans Pronote » : trois semaines tirées des cours, et le premier cours du prochain jour de classe annulé. */
function seancesDemo(cours: Cours[], memberId: string, semaineA: string | null): Seance[] {
  const res: Seance[] = []
  const debutSemaine = plusJours(lundi(new Date()), -7)
  const d = { cours, seances: [], enfants: [{ member_id: memberId, semaine_a: semaineA, ical_nom: null, ical_sync: null, ical_erreur: null }], prets: [], zone: null }
  let annule = false
  const maintenant = new Date()
  for (let n = 0; n < 28; n++) {
    const jour = plusJours(debutSemaine, n)
    for (const c of creneauxDuJour(d, memberId, jour)) {
      const [h1, m1] = c.debut.split(':').map(Number)
      const [h2, m2] = c.fin.split(':').map(Number)
      const debut = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate(), h1, m1)
      const fin = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate(), h2, m2)
      // le premier cours (hors cantine) du prochain jour de classe : « Prof absent »
      const coupe = !annule && fin > maintenant && !/cantine/i.test(c.titre) && isoJour(jour) !== isoJour(maintenant)
      if (coupe) annule = true
      res.push({ id: `${memberId}-${isoJour(jour)}-${c.debut}`, member_id: memberId, uid: `${c.cle}@demo`, debut: debut.toISOString(), fin: fin.toISOString(), titre: c.titre, salle: c.salle, annule: coupe, motif: coupe ? 'Prof absent' : null })
    }
  }
  return res
}

const iso = (minsAgo: number) => new Date(Date.now() - minsAgo * 60000).toISOString()
/** En démo, le calendrier de l'Avent suit la même période qu'en vrai : du 1er décembre au 1er janvier. */
function demoFlag(): AppFlag {
  const { y, m } = aujourdhuiMaison()
  const an = m <= 2 ? y - 1 : y
  return { enabled: true, starts_at: `${an}-12-01T00:00:00+01:00`, ends_at: `${an + 1}-01-01T00:00:00+01:00` }
}
/** En démo, les proches ont déjà ouvert les cases d'avant (sauf une, à rattraper). */
function demoAdvent(f: Raw, meId: string) {
  const { y, m, d } = aujourdhuiMaison()
  if (m !== 12 || f.aventDemo === y) return
  f.aventDemo = y
  f.advent ??= []
  const proches = f.members.filter((x) => x.user_id && x.id !== meId)
  const today = Math.min(d, 24)
  for (let k = 1; k < today; k++) {
    if (k === today - 2 || f.advent.some((x) => x.year === y && x.day === k) || !proches.length) continue
    const who = proches[k % proches.length]
    f.advent.push({ year: y, day: k, opened_by: who.id, opened_at: new Date(Date.UTC(y, 11, k, 8 + (k % 10))).toISOString() })
  }
}
const inWeek = () => new Date(Date.now() + 7 * 86400000).toISOString()
const newCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('')
// Un cousin qui a tapé le code et attend qu'on lui ouvre : pour voir l'acceptation en mode démo.
const demoRequest = (fid: string): JoinRequest => ({
  id: uid(), family_id: fid, user_id: uid(), display_name: 'Cousin Hugo', avatar: DEMO_LOOKS['Cousin Hugo'], color: 'ciel', status: 'attente', created_at: iso(8),
})
const inDays = (days: number, h = 9, m = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

type OldFolder = { id: string; family_id: string; owner_id: string; name: string; is_private: boolean; created_at: string }

// Dossiers d'exemple : chacun a ses membres, et un dossier dont Mamie est exclue (la surprise).
function demoDossiers(f: Raw) {
  const by = (name: string) => f.members.find((m) => m.display_name === name)?.id
  const moi = f.members.find((m) => !['Mamie Jo', 'Papa', 'Léa'].includes(m.display_name))?.id ?? f.members[0].id
  const mamie = by('Mamie Jo'), papa = by('Papa'), lea = by('Léa')
  const fid = f.family.id
  const folder = (name: string, owner: string | undefined, minsAgo: number, parent?: Folder): Folder => {
    const id = uid()
    const d: Folder = { id, family_id: fid, parent_id: parent?.id ?? null, root_id: parent?.root_id ?? id, owner_id: owner ?? moi, name, cover_path: null, created_at: iso(minsAgo), updated_at: iso(minsAgo) }
    f.folders.push(d)
    return d
  }
  const members = (d: Folder, ids: (string | undefined)[]) => {
    for (const id of new Set(ids.filter((x): x is string => !!x))) f.folderMembers.push({ folder_id: d.id, member_id: id })
  }
  const item = (d: Folder, author: string | undefined, kind: FolderItem['kind'], body: string, minsAgo: number, title: string | null = null) => {
    if (!author) return
    f.folderItems.push({ id: uid(), folder_id: d.id, root_id: d.root_id, family_id: fid, author_id: author, kind, title, body, image_path: null, created_at: iso(minsAgo), updated_at: iso(minsAgo) })
  }

  const recettes = folder('Recettes de Mamie', mamie, 60 * 72)
  members(recettes, [moi, mamie, papa, lea])
  item(recettes, mamie, 'note', '250 g de farine\n3 œufs\n50 cl de lait\nUne pincée de sel\n\nLaisser reposer une heure avant de cuire.', 60 * 70, 'Pâte à crêpes')
  item(recettes, mamie, 'note', '1 kg de pommes de terre\n50 cl de crème\nUne gousse d’ail\n\n1 h au four à 160 °C.', 60 * 69, 'Gratin dauphinois')
  item(recettes, mamie, 'message', 'J’ai rangé mes recettes ici, servez-vous !', 60 * 68)
  item(recettes, lea, 'message', 'Je teste les crêpes ce week-end', 60 * 30)
  const desserts = folder('Desserts', mamie, 60 * 67, recettes)
  item(desserts, mamie, 'note', '6 pommes\nUne pâte brisée\n50 g de sucre\n\n35 min à 180 °C.', 60 * 66, 'Tarte aux pommes')

  if (mamie) {
    const surprise = folder('Surprise pour Mamie', papa, 60 * 26)
    members(surprise, [moi, papa, lea])
    item(surprise, papa, 'message', 'On organise quelque chose pour ses 80 ans ? Elle ne voit pas ce dossier.', 60 * 26)
    item(surprise, lea, 'message', 'Oui ! Je m’occupe du gâteau.', 60 * 25)
    item(surprise, papa, 'note', 'Un album photo de famille\nUn week-end à la mer\nUn dîner chez Lucien', 60 * 24, 'Idées de cadeaux')
    folder('Invitations', lea, 60 * 20, surprise)
  }

  const vacances = folder('Vacances en Bretagne', moi, 60 * 5)
  members(vacances, [moi, lea])
  item(vacances, lea, 'message', 'Juste toi et moi pour organiser, je te laisse choisir les dates', 60 * 4)
  item(vacances, lea, 'note', 'Maillots\nCrème solaire\nCirés\nJeux de cartes', 60 * 3, 'À emporter')
  f.dossiersDemo = true
}

// Mise à niveau des maisons créées avec l'ancienne version des dossiers.
function migrate(f: Raw, userId: string) {
  f.pollVotes ??= []
  for (const d of f.folders ?? []) d.description ??= null
  f.folderMembers ??= []
  f.folderItems ??= []
  f.folders = ((f.folders ?? []) as (Folder | OldFolder)[]).map((d) => {
    if (!('is_private' in d)) return d
    for (const id of d.is_private ? [d.owner_id] : f.members.map((m) => m.id)) f.folderMembers.push({ folder_id: d.id, member_id: id })
    return { id: d.id, family_id: d.family_id, parent_id: null, root_id: d.id, owner_id: d.owner_id, name: d.name, cover_path: null, created_at: d.created_at, updated_at: d.created_at }
  })
  // Les moments rangés dans un ancien dossier deviennent son contenu.
  const keep: Moment[] = []
  for (const m of f.moments as (Moment & { folder_id?: string | null })[]) {
    const d = m.folder_id ? f.folders.find((x) => x.id === m.folder_id) : undefined
    if (d) {
      f.folderItems.push({
        id: m.id, folder_id: d.id, root_id: d.root_id, family_id: d.family_id, author_id: m.member_id,
        kind: m.image_path ? 'photo' : 'note', title: null, body: m.body, image_path: m.image_path, created_at: m.created_at, updated_at: m.created_at,
      })
    } else {
      delete m.folder_id
      keep.push(m)
    }
  }
  f.moments = keep
  if (!f.dossiersDemo) demoDossiers(f)
  // Le fil devient un fil d'actualité : la démo a ses premiers commentaires et ses premières réactions.
  if (!f.commentairesDemo) {
    f.commentairesDemo = true
    const par = (name: string) => f.members.find((m) => m.display_name === name && m.user_id !== userId)
    const mamie = par('Mamie Jo'), papa = par('Papa'), lea = par('Léa')
    const gateau = f.moments.find((m) => m.body?.startsWith('Devinez qui rentre'))
    const neige = f.moments.find((m) => m.body?.startsWith('Le jardin est tout blanc'))
    const dit = (m: Member | undefined, sous: Moment | undefined, body: string, minsApres: number) => {
      if (!m || !sous) return
      f.moments.unshift({ id: uid(), family_id: f.family.id, member_id: m.id, image_path: null, body, challenge: null, reply_to: sous.id, created_at: new Date(new Date(sous.created_at).getTime() + minsApres * 60000).toISOString() })
    }
    dit(mamie, gateau, 'Moi je sais ! Et je prépare le café 😉', 6)
    dit(papa, gateau, 'Au chocolat, j’espère 🙏', 12)
    dit(lea, neige, 'Trop beau ! Mets une photo 😍', 25)
    const aime = (m: Member | undefined, sous: Moment | undefined, emoji: string) => m && sous && f.reactions.push({ moment_id: sous.id, member_id: m.id, emoji })
    aime(mamie, gateau, 'amour')
    aime(papa, gateau, 'rire')
    aime(lea, neige, 'coeur')
    aime(papa, neige, 'coeur')
  }
  // Les proches fictifs passent des animaux aux personnages.
  // les proches de la démo prennent leur figurine (et les anciens personnages dessinés de la démo aussi)
  for (const m of f.members) if (DEMO_LOOKS[m.display_name] && m.user_id !== userId && !/\.k[1-9]/.test(m.avatar)) m.avatar = DEMO_LOOKS[m.display_name]
  for (const r of f.requests ?? []) if (DEMO_LOOKS[r.display_name] && !/\.k[1-9]/.test(r.avatar)) r.avatar = DEMO_LOOKS[r.display_name]
  // La guirlande lumineuse a quitté la boutique : ses étoiles sont rendues.
  if (f.houseItems.includes('guirlande')) {
    f.houseItems = f.houseItems.filter((k) => k !== 'guirlande')
    f.family.stars += 25
  }
  // Les tâches privées ou partagées avec certains (11 déc.) : une à moi, rien qu'à moi ; une de Papa, partagée avec moi
  // et Léa (Mamie Jo ne la voit pas : c'est pour son anniversaire).
  if (!f.accesDemo) {
    f.accesDemo = true
    const moi = f.members.find((m) => m.user_id === userId)
    const papa = f.members.find((m) => m.display_name === 'Papa' && m.user_id !== userId)
    const lea = f.members.find((m) => m.display_name === 'Léa' && m.user_id !== userId)
    const il = (h: number) => new Date(Date.now() - h * 3600000).toISOString()
    const base = { family_id: f.family.id, kind: 'tache' as const, done: false, done_by: null, assigned_to: null, event_id: null }
    if (moi && papa) {
      f.items.push(
        { ...base, id: uid(), title: 'Trouver le cadeau de Papa', created_by: moi.id, created_at: il(2), visibilite: 'prive', visible_par: [] },
        { ...base, id: uid(), title: 'Commander le gâteau de Mamie Jo', created_by: papa.id, assigned_to: papa.id, created_at: il(3), visibilite: 'selection', visible_par: [moi.id, ...(lea ? [lea.id] : [])] },
      )
    }
  }
  // Les petits arrivent dans les maisons de démo déjà créées.
  if (!f.enfantsDemo) {
    f.enfantsDemo = true
    const papa = f.members.find((m) => m.display_name === 'Papa' && m.user_id !== userId)
    if (papa) {
      const kid = (name: string, color: string): Member => ({
        id: uid(), family_id: f.family.id, user_id: null, managed_by: papa.id, display_name: name, avatar: DEMO_LOOKS[name], color,
        mood: null, mood_note: null, mood_at: null, joined_at: new Date().toISOString(), role: 'membre',
      })
      f.members.push(kid('Noé', 'soleil'), kid('Bébé Lou', 'rose'))
      const lea = f.members.find((m) => m.display_name === 'Léa' && m.user_id !== userId)
      if (lea) lea.avatar = DEMO_LOOKS['Léa']
    }
  }
  // Rôles : le créateur est responsable ; une famille garde toujours au moins un responsable.
  for (const m of f.members) m.role ??= m.user_id === f.family.created_by ? 'responsable' : 'membre'
  if (f.members.length && !f.members.some((m) => m.role === 'responsable')) f.members[0].role = 'responsable'
  f.family.invite_expires_at ??= inWeek()
  f.family.devise ??= null
  f.cares ??= []
  f.family.food ??= 0
  f.houseSince ??= {}
  for (const k of f.houseItems) f.houseSince[k] ??= new Date().toISOString()
  f.stock ??= {}
  f.owned ??= []
  if (f.pet === undefined) f.pet = null
  // Le chat du jardin devient le compagnon de la famille.
  if (f.houseItems.includes('chat')) {
    f.pet ??= { species: 'chat', name: 'Moka', love: 0, outfit: null, bed: null, adopted_at: f.houseSince.chat ?? new Date().toISOString() }
    f.houseItems = f.houseItems.filter((k) => k !== 'chat')
  }
  if (f.pet || f.starLog.some(s => s.reason === 'adoption')) f.family.pet_adopted_once = true
  for (const c of f.cares) if (c.item_key === 'chat') c.item_key = 'compagnon'
  const diner = f.events.find((e) => e.title === 'Dîner tous ensemble' && e.description === undefined)
  if (diner) diner.description = DINER
  const dentiste = f.events.find((e) => e.title === 'Dentiste de Léa' && e.members === undefined)
  if (dentiste) dentiste.members = f.members.filter((m) => ['Léa', 'Papa'].includes(m.display_name)).map((m) => m.id)
  f.requests ??= [demoRequest(f.family.id)]
  // le memory photos est retiré (21 déc.) : ses parties et ses paquets de cartes s'en vont de la démo
  f.games = (f.games ?? []).filter(jeuConnu)
  delete f.decks
  f.parties ??= []
  if (!f.jeuxDemo) {
    // Léa a lancé un morpion et joué au centre : à toi de répondre.
    f.jeuxDemo = true
    const lea = f.members.find((m) => m.display_name === 'Léa' && m.user_id && m.user_id !== userId)
    const moi = f.members.find((m) => m.user_id === userId)
    if (lea && moi) {
      const g = [0, 0, 0, 0, 1, 0, 0, 0, 0]
      f.games.unshift({ id: uid(), family_id: f.family.id, kind: 'morpion', p1: lea.id, p2: moi.id, turn: moi.id, status: 'en_cours', winner: null, state: { g, last: 4, line: null }, created_at: iso(40), updated_at: iso(38) })
    }
  }
  if (!f.endroits) {
    // Nos lieux : le bureau de Papa et chez Mamie Jo (des proches fictifs, à Annecy)
    const lieu = (nom: string, adresse: string, lat: number, lon: number, il: number): Endroit => ({ id: uid(), family_id: f.family.id, nom, adresse, lat, lon, rayon_m: RAYON, created_at: iso(il) })
    f.endroits = [lieu('Bureau de Papa', 'Avenue de Brogny, Annecy', 45.9135, 6.13, 5000), lieu('Chez Mamie Jo', 'Rue Sainte-Claire, Annecy', 45.8993, 6.1244, 4990)]
  }
  if (!f.numerosDemo) {
    // Les numéros des proches fictifs (06 39 98… : une plage que l'Arcep réserve à la fiction) et celui de la crèche
    f.numerosDemo = true
    const NUMEROS: Record<string, string> = { Papa: '0639981204', 'Mamie Jo': '0639981877', Léa: '0639983512' }
    for (const m of f.members) if (m.user_id && m.user_id !== userId && NUMEROS[m.display_name] && m.telephone === undefined) m.telephone = NUMEROS[m.display_name]
  }
  if (!f.drawings) {
    // Un premier dessin de Léa pour toute la famille, pour voir le widget rempli.
    const lea = f.members.find((m) => m.display_name === 'Léa') ?? f.members[f.members.length - 1]
    f.drawings = [{ id: uid(), family_id: f.family.id, from_member: lea.id, to_member: null, data: demoDrawing('coeurs', 3), created_at: iso(150) }]
  }
}

function read(): Db {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const db = JSON.parse(raw) as Db
      for (const f of Object.values(db.families)) migrate(f, db.userId)
      return db
    }
  } catch {
    /* stockage indisponible : on repart d'une maison vide */
  }
  return { userId: uid(), families: {} }
}

/** les billets de la démo (en mémoire, le temps de la visite) */
const billetsDemo: Billet[] = []
export function createLocalBackend(): Backend {
  let db = read()
  const listeners = new Set<() => void>()
  const rappelees = new Set<string>()
  // les salons des jeux de soirée en direct (en mémoire : un salon dure le temps de la soirée)
  const salons = new Map<string, SalonDirect>()
  // les réponses cachées, par salon et par étape (« id:1 », « id:2 »), et le secret des jeux en deux temps
  const cachees = new Map<string, Record<string, ReponseDirect>>()
  const secrets = new Map<string, Record<string, unknown>>()
  const ecouteursSalon = new Map<string, Set<() => void>>()
  const cleEtape = (s: SalonDirect) => `${s.id}:${s.etape ?? 1}`
  const vueSalon = (s: SalonDirect, moi: string): SalonDirect => ({ ...s, ma_reponse: cachees.get(cleEtape(s))?.[moi] ?? null })
  const bougeSalon = (s: SalonDirect) => {
    s.revision += 1
    s.maj = new Date().toISOString()
    ecouteursSalon.get(s.id)?.forEach((f) => f())
  }
  const melange = <T,>(l: T[]) => [...l].sort(() => Math.random() - 0.5)
  const etape2Salon = (s: SalonDirect) => {
    const r = cachees.get(`${s.id}:1`) ?? {}
    if (s.jeu === 'ecrit') {
      const ordre = melange(Object.keys(r))
      s.vue = { cartes: ordre.map((k) => String(r[k])) }
      secrets.set(s.id, { auteurs: ordre })
    } else if (s.jeu === 'verites') {
      const profils: Record<string, string[]> = {}
      const mensonges: Record<string, number> = {}
      for (const [k, v] of Object.entries(r)) {
        const x = v as { phrases: string[]; mensonge: number }
        const perm = melange([0, 1, 2])
        profils[k] = perm.map((p) => x.phrases[p])
        mensonges[k] = perm.indexOf(x.mensonge)
      }
      s.vue = { profils }
      secrets.set(s.id, { mensonges })
    } else {
      s.vue = { reponses: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v)])) }
      secrets.set(s.id, {})
    }
    s.etape = 2
    s.ont_repondu = []
    bougeSalon(s)
    for (const j of s.joueurs) planifierSalon(s, j)
  }
  const finirSalon = (s: SalonDirect) => {
    s.reponses = { ...(secrets.get(s.id) ?? {}), votes: { ...(cachees.get(`${s.id}:2`) ?? {}) } } as Record<string, ReponseDirect>
    bougeSalon(s)
  }
  const suiteSalon = (s: SalonDirect) => {
    if (!DEUX_TEMPS.includes(s.jeu)) {
      s.reponses = { ...(cachees.get(`${s.id}:1`) ?? {}) }
      bougeSalon(s)
    } else if ((s.etape ?? 1) === 1) etape2Salon(s)
    else finirSalon(s)
  }
  const repondreSalon = (s: SalonDirect, qui: string, v: ReponseDirect) => {
    cachees.set(cleEtape(s), { ...(cachees.get(cleEtape(s)) ?? {}), [qui]: v })
    if (!s.ont_repondu.includes(qui)) s.ont_repondu = [...s.ont_repondu, qui]
    if (s.jeu === 'connait' && s.etape === 2) finirSalon(s)
    else if (s.joueurs.length >= 2 && s.joueurs.every((j) => s.ont_repondu.includes(j))) suiteSalon(s)
    else bougeSalon(s)
  }
  // le vote d'un proche fictif, à l'étape 2
  const voteAuHasard = (s: SalonDirect, qui: string): ReponseDirect => {
    const autres = s.joueurs.filter((j) => j !== qui)
    const au = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)]
    if (s.jeu === 'ecrit') {
      const auteurs = (secrets.get(s.id)?.auteurs as string[]) ?? []
      return (s.vue?.cartes ?? []).map((_, i) => (auteurs[i] === qui ? null : au(autres)))
    }
    if (s.jeu === 'verites') return Object.fromEntries(Object.keys(s.vue?.profils ?? {}).filter((k) => k !== qui).map((k) => [k, Math.floor(Math.random() * 3)]))
    return Object.keys(s.vue?.reponses ?? {}).filter((k) => k !== qui && Math.random() < 0.55)
  }
  const planifierSalon = (s: SalonDirect, qui: string) => {
    const manche = s.manche
    const etape = s.etape ?? 1
    if (qui === s.joueurs[0] && etape === 2) return // moi : je vote moi-même (le premier joueur du salon démo, c'est toi)
    if (s.jeu === 'connait' && etape === 2 && s.contenu.vedette !== qui) return
    window.setTimeout(() => {
      if (s.manche !== manche || (s.etape ?? 1) !== etape || s.reponses || s.ont_repondu.includes(qui) || !s.joueurs.includes(qui)) return
      const v = etape === 2 ? voteAuHasard(s, qui) : DEUX_TEMPS.includes(s.jeu) ? ecritAuHasard(s.jeu, s.joueurs.indexOf(qui), s.manche * 2 + s.id.charCodeAt(0)) : reponseAuHasard(s.jeu, s.joueurs)
      repondreSalon(s, qui, v)
    }, 1800 + Math.random() * 4200)
  }
  // « X écrit… » en démo : les proches fictifs écrivent pour de vrai sous tes yeux, puis répondent.
  const ecrivains = new Set<(e: { m: string; quoi: Ecrit | null }) => void>()
  const signale = (m: string, quoi: Ecrit | null) => ecrivains.forEach((f) => f({ m, quoi }))
  const REPONSES: Record<'texte' | 'photo' | 'vocal' | 'sticker' | 'video', string[]> = {
    video: ['J’adore cette vidéo 😍', 'Je l’ai regardée trois fois !', 'Trop mignon, ça me donne envie de venir'],
    sticker: ['emo-amoureux', 'emo-mdr', 'emo-calin', 'emo-bisou', 'emo-coucou', 'emo-fete', 'panda-amour'],
    texte: ['Oh trop bien ! On en parle dimanche ?', 'Hâte de te voir 🥰', 'Haha, je savais que tu dirais ça !', 'Bisous à toute la maison', 'Tu me manques déjà…', 'Bonne idée, je m’en occupe 😉'],
    photo: ['Trop belle cette photo ! 😍', 'Oh, j’adore. Tu me l’envoies en grand ?', 'C’est où ? On dirait des vacances !'],
    vocal: ['Ça fait du bien d’entendre ta voix 🥰', 'Haha, j’ai écouté deux fois !', 'Je te rappelle ce soir, promis.'],
  }
  // un proche répond : sous la publication, en commentaire (le fil façon Facebook)
  const repondre = (fid: string, quoi: 'texte' | 'photo' | 'vocal' | 'sticker' | 'video', sous?: string) => {
    const f = db.families[fid]
    const autres = f?.members.filter((x) => x.user_id && x.user_id !== db.userId) ?? []
    const qui = autres[Math.floor(Math.random() * autres.length)]
    if (!f || !qui) return
    window.setTimeout(() => signale(qui.id, 'texte'), 900)
    window.setTimeout(() => {
      // une fois sur trois (et toujours pour un sticker), le proche répond par un sticker
      const parSticker = quoi === 'sticker' || Math.random() < 0.3
      const textes = REPONSES[parSticker ? 'sticker' : quoi]
      const choix = textes[Math.floor(Math.random() * textes.length)]
      // en commentaire : du texte (un sticker seul n'est pas un commentaire)
      if (sous) {
        if (!f.moments.some((m) => m.id === sous)) return signale(qui.id, null)
        const mots = REPONSES[quoi === 'sticker' ? 'texte' : quoi]
        f.moments.unshift({ id: uid(), family_id: fid, member_id: qui.id, image_path: null, body: mots[Math.floor(Math.random() * mots.length)], challenge: null, created_at: new Date().toISOString(), reply_to: sous })
      } else f.moments.unshift({ id: uid(), family_id: fid, member_id: qui.id, image_path: null, body: parSticker ? null : choix, sticker: parSticker ? choix : null, challenge: null, created_at: new Date().toISOString() })
      signale(qui.id, null)
      save()
    }, 3800)
  }
  const save = (prune = true): boolean => {
    let ok = true
    try {
      localStorage.setItem(KEY, JSON.stringify(db))
    } catch {
      if (!prune) ok = false
      else {
      // Stockage plein : on allège en retirant les plus anciennes photos du fil.
      for (const f of Object.values(db.families)) {
        f.moments = f.moments.slice(0, 6)
        f.drawings = f.drawings.filter((d, i) => i < 8 && (!d.photo_path || i < 3))
      }
      try {
        localStorage.setItem(KEY, JSON.stringify(db))
      } catch {
        ok = false // l'état reste en mémoire
      }
      }
    }
    listeners.forEach((l) => l())
    return ok
  }
  const photo = async (blob: Blob) => blobToDataUrl(await compressImage(blob, 1024, 0.72))
  const folderById = (id: string) => {
    for (const f of Object.values(db.families)) {
      const d = f.folders.find((x) => x.id === id)
      if (d) return { f, d }
    }
    throw new Error('DOSSIER_INCONNU')
  }
  const myId = (f: Raw) => f.members.find((m) => m.user_id === db.userId)!.id
  const subtree = (f: Raw, id: string) => {
    const ids = new Set([id])
    for (let grew = true; grew; ) {
      grew = false
      for (const d of f.folders) if (d.parent_id && ids.has(d.parent_id) && !ids.has(d.id)) ids.add(d.id), (grew = true)
    }
    return ids
  }
  // Un proche du dossier répond à un message, pour que la démo vive.
  const replies = ['Trop bien !', 'Merci de l’avoir mis ici', 'Je regarde ça ce soir', 'Super idée', 'Ça me va !']
  const answerIn = (f: Raw, d: Folder) => {
    const me = myId(f)
    const others = f.folderMembers.filter((x) => x.folder_id === d.root_id && x.member_id !== me).map((x) => x.member_id)
    const recent = f.folderItems.some((i) => i.root_id === d.root_id && i.kind === 'message' && i.author_id !== me && Date.now() - new Date(i.created_at).getTime() < 120000)
    if (!others.length || recent) return
    window.setTimeout(() => {
      if (!f.folders.some((x) => x.id === d.id)) return
      const now = new Date().toISOString()
      f.folderItems.push({
        id: uid(), folder_id: d.id, root_id: d.root_id, family_id: d.family_id, author_id: others[Math.floor(Math.random() * others.length)],
        kind: 'message', title: null, body: replies[Math.floor(Math.random() * replies.length)], image_path: null, created_at: now, updated_at: now,
      })
      save()
    }, 3500)
  }
  const moiDe = (f: Raw) => f.members.find((m) => m.user_id === db.userId)?.display_name ?? null
  const noterDemande = (f: Raw, r: JoinRequest, issue: DemandePassee['issue']) => {
    f.demandesPassees = [{ id: uid(), display_name: r.display_name, avatar: r.avatar, color: r.color, issue, repondu_par: moiDe(f), repondu_le: new Date().toISOString() }, ...(f.demandesPassees ?? [])]
  }
  const fam = (id: string) => {
    const f = db.families[id]
    if (!f) throw new Error('PAS_MEMBRE')
    return f
  }
  /** Le budget de la démo, préparé à la première visite : la maison d'exemple seulement. */
  const budgetDemo = (fid: string) => {
    const f = fam(fid)
    if (f.budget !== undefined) {
      // un nouveau mois : ce qui revient « chaque mois » se remet
      const mois = todayKey().slice(0, 7)
      for (const m of f.mensuelles ?? []) {
        for (const jour of aReporter(m, mois)) f.depenses = [...(f.depenses ?? []), { id: uid(), ou: m.ou, total: m.total, jour, poste: m.poste, articles: [], prive: m.prive, enveloppe: m.enveloppe ?? null, mensuel: true, par: m.par, le: new Date().toISOString(), serie: m.id }]
        if (m.dernier < mois) m.dernier = mois
      }
      return f
    }
    f.budget = null
    const autre = f.members.find((m) => m.display_name === 'Papa' && m.user_id && m.user_id !== db.userId), moi = myId(f)
    if (autre && f.members.some((m) => m.display_name === 'Noé')) {
      const debut = `${todayKey().slice(0, 7)}-01`
      const d = (n: number, ou: string, total: number, poste: Poste, par: string, articles: [string, number][] = [], prive = false, serie?: string): Depense & { serie?: string } => ({ id: uid(), ou, total, jour: daysAgoKey(n) < debut && n < 12 ? debut : daysAgoKey(n), poste, articles: articles.map(([a, p]) => ({ n: a, p })), prive, mensuel: !!serie, serie, par, le: new Date(Date.now() - n * 86400000).toISOString() })
      const elec = uid()
      f.mensuelles = [{ id: elec, ou: 'Électricité', total: 6200, poste: 'energie', prive: false, jour: Number(daysAgoKey(11).slice(8)), par: moi, dernier: todayKey().slice(0, 7) }]
      f.budget = { repere: 60000, par: moi, acces: { visibilite: 'selection', visible_par: [autre.id] } }
      f.depenses = [
        d(0, 'Boulangerie des Lilas', 1240, 'courses', moi),
        d(2, 'Jouets et Merveilles', 3490, 'cadeaux', moi, [], true),
        d(3, 'Le Grand Panier', 7265, 'courses', autre.id, [['LAIT 1/2 ECR 6X1L', 654], ['OEUFS PLEIN AIR X12', 389], ['PATES PENNE 500G', 175], ['TOM GRAPPE', 298], ['YAOURT NATURE X12', 320], ['POULET FERMIER', 940], ['PAIN DE MIE', 189], ['BEURRE DOUX', 265], ['BANANES', 212], ['COUCHES T5', 1899], ['FROMAGE RAPE', 245], ['LESSIVE LIQUIDE', 1679]]),
        d(7, 'Patinoire', 3200, 'sorties', moi),
        d(10, 'Le Grand Panier', 9410, 'courses', moi, [['LAIT 1/2 ECR 6X1L', 654], ['RIZ BASMATI', 315], ['SAUMON', 1299], ['POMMES GALA', 289]]),
        d(9, 'Chaussures de Noé', 3900, 'shopping', autre.id),
        d(11, 'Électricité', 6200, 'energie', moi, [], false, elec),
        d(34, 'Le Grand Panier', 11830, 'courses', autre.id), d(38, 'Électricité', 6200, 'energie', moi, [], false, elec), d(41, 'Pharmacie du Marché', 1865, 'sante', moi), d(44, 'Anniversaire de Léa', 7450, 'cadeaux', autre.id),
      ]
      // un budget à part, pour montrer qu'on peut en avoir plusieurs
      const ski = uid()
      f.enveloppes = [{ id: ski, nom: 'Vacances au ski', image: 'montagne', montant: 180000, mensuel: false, par: moi, acces: { visibilite: 'selection', visible_par: [autre.id] }, range: null }]
      f.depenses.push(...[d(5, 'Location du chalet', 74000, 'vacances', moi), d(8, 'Forfaits de ski', 28600, 'sport', autre.id), d(12, 'Train aller-retour', 19640, 'transports', moi)].map((x) => ({ ...x, enveloppe: ski })))
    }
    save()
    return f
  }
  /** Les plannings de la démo, préparés à la première visite. */
  const coursDemo = (fid: string) => {
    const f = fam(fid)
    if (!f.coursDemo) {
      const lea = f.members.find((m) => m.display_name === 'Léa')
      const noe = f.members.find((m) => m.display_name === 'Noé')
      f.coursDemo = {
        cours: noe ? depuisModele(fid, noe.id, COURS_NOE) : [],
        enfants: lea ? [{ member_id: lea.id, semaine_a: null, ical_nom: 'Pronote', ical_sync: new Date().toISOString(), ical_erreur: null }] : [],
        prets: [],
        zone: 'C',
        pronote: lea ? { [lea.id]: depuisModele(fid, lea.id, COURS_LEA) } : {},
      }
      save()
    }
    // Léa a son compte : son emploi du temps est à elle, et elle le montre à toute la maison (sinon la démo n'aurait
    // rien de Pronote à montrer)
    if (!f.coursDemo.partages) {
      const lea = f.members.find((m) => m.display_name === 'Léa' && m.user_id && m.user_id !== db.userId)
      f.coursDemo.partages = lea ? [{ member_id: lea.id, mode: 'famille', avec: [] }] : []
      save()
    }
    return f.coursDemo
  }
  /** Les mêmes règles que la base (20261211120000_cours_partage.sql) : voir selon le partage ; modifier, l'élève lui-même
   *  (ou la maison, pour un enfant sans téléphone). */
  const peutCours = (fid: string, memberId: string, droit: 'voir' | 'modifier') => {
    const f = fam(fid)
    const m = f.members.find((x) => x.id === memberId)
    const moi = { id: myId(f) }
    return !!m && (droit === 'modifier' ? peutModifierCours(m, moi) : peutVoirCours(m, moi, coursDemo(fid).partages?.find((p) => p.member_id === memberId)))
  }
  const droitCours = (fid: string, memberId: string, droit: 'voir' | 'modifier') => {
    if (!peutCours(fid, memberId, droit)) throw new Error('proprietaire')
  }
  /** L'accès d'une tâche, rangé comme le fait la base : la liste ne sert qu'en « selection », sans son auteur, et
   *  seulement des gens de la maison. */
  const rangerAcces = (f: Raw, a: Acces, auteur: string | null): Acces => {
    if (a.visibilite === 'selection' && a.visible_par.some((id) => !f.members.some((m) => m.id === id))) throw new Error('Ce proche n’est plus dans la maison.')
    return { visibilite: a.visibilite, visible_par: a.visibilite === 'selection' ? [...new Set(a.visible_par)].filter((id) => id !== auteur) : [] }
  }
  const visible = (f: Raw, id: string) => f.events.find(e => e.id === id && evenementVisible(e, myId(f)))
  /** Les tâches qui reviennent, comme la base (20261222120000_taches_repetees.sql) : un rythme a toujours un jour, et son
   *  origine suit le jour qu'on choisit. */
  const rangerRythme = (it: ListItem, repete: Repete | null, avant?: { repete?: Repete | null; echeance?: string | null }) => {
    it.repete = repete
    if (!repete) return void (it.repete_origine = null)
    it.echeance = it.echeance ?? isoDe(new Date())
    if (!it.repete_origine || avant?.repete !== repete || avant.echeance !== it.echeance) it.repete_origine = it.echeance
  }
  /** Cochée : la suivante s'écrit, à sa date. Décochée (« Annuler ») : elle repart. */
  const faireRevenir = (f: Raw, it: ListItem) => {
    if (it.kind !== 'tache' || !it.repete || !it.echeance) return
    const serie = it.serie ?? it.id
    if (!it.done) {
      f.items = f.items.filter((i) => i.serie !== serie || i.done || i.id === it.id || (i.echeance ?? '') <= it.echeance!)
      return
    }
    if (f.items.some((i) => i.serie === serie && !i.done && i.id !== it.id)) return
    const evt = f.events.find((e) => e.id === it.event_id)
    f.items = f.items.filter((i) => i.id === it.id || !i.done || (i.serie !== serie && i.id !== serie))
    f.items.push({
      ...it, id: uid(), done: false, done_by: null, created_at: new Date().toISOString(), serie,
      event_id: evt && (evt.repete || evt.weekly || evt.yearly) ? evt.id : null,
      echeance: prochaineFois(it.repete, it.repete_origine ?? it.echeance, it.echeance),
    })
  }
  const verifierPreparation = (f: Raw, t: Pick<ListItem, 'event_id' | 'created_by' | 'visibilite' | 'visible_par' | 'assigned_to' | 'aussi_a'>) => {
    if (!t.event_id) return
    const e = visible(f, t.event_id)
    if (!e || !preparatifAutorise(e, t)) throw new Error('ACCES_PREPARATIFS')
  }
  const famOfMember = (memberId: string) => {
    const f = Object.values(db.families).find((x) => x.members.some((m) => m.id === memberId))
    if (!f) throw new Error('PAS_MEMBRE')
    return f
  }
  // ───── Jouer ensemble, en démo : les proches répondent après un petit temps de réflexion ─────
  const play = (f: Raw, g: Game, who: string, move: number) => {
    if (g.status !== 'en_cours') throw new Error('PARTIE_FINIE')
    if (g.turn !== who) throw new Error('PAS_TON_TOUR')
    const side: Side = who === g.p1 ? 1 : 2
    const r = applyMove(g.kind, g.state, side, move)
    g.state = r.state
    g.updated_at = new Date().toISOString()
    if (r.next === 'other') g.turn = side === 1 ? g.p2 : g.p1
    if (r.next === 'end') {
      g.status = 'fini'
      g.turn = null
      g.winner = r.winner === 1 ? g.p1 : r.winner === 2 ? g.p2 : null
      if (g.winner) award(f, g.winner, 'partie', 2, 5)
    }
  }
  const thinking = new Set<string>()
  const botTurn = (f: Raw, g: Game) => {
    if (g.status !== 'en_cours' || !g.turn || g.turn === myId(f) || thinking.has(g.id)) return
    const bot = g.turn
    const side: Side = bot === g.p1 ? 1 : 2
    thinking.add(g.id)
    window.setTimeout(() => {
      thinking.delete(g.id)
      if (g.status !== 'en_cours' || g.turn !== bot) return
      const st = g.state
      const move = g.kind === 'puissance4' ? botPuissance4(st.g, side) : botMorpion(st.g, side)
      try {
        play(f, g, bot, move)
      } catch {
        return
      }
      save()
      botTurn(f, g)
    }, 1500)
  }

  /** `ref` : ce qui a valu l'étoile (une tâche), pour pouvoir la reprendre (comme star_log.ref dans la base). */
  const award = (f: Raw, memberId: string, reason: string, amount: number, cap?: number, ref?: string) => {
    if (cap != null) {
      const n = f.starLog.filter((s) => s.member_id === memberId && s.reason === reason && todayKey(new Date(s.created_at)) === todayKey()).length
      if (n >= cap) return
    }
    f.starLog.unshift({ id: uid(), member_id: memberId, reason, amount, created_at: new Date().toISOString(), ...(ref ? { ref } : {}) })
    f.family.stars += amount
  }
  /** Une tâche décochée (« Annuler ») rend son étoile (Elisa, 20 déc.). */
  const reprendre = (f: Raw, reason: string, ref: string) => {
    const i = f.starLog.findIndex((s) => s.reason === reason && (s as StarEntry & { ref?: string }).ref === ref)
    if (i < 0) return
    f.family.stars = Math.max(0, f.family.stars - f.starLog[i].amount)
    f.starLog.splice(i, 1)
  }
  const pd = partiesDemo({ award, save, myId })

  /** joined : on arrive dans une famille existante (Papa en est le responsable), sinon on la crée. */
  function seed(name: string, houseType: Family['house_type'], me: { displayName: string; avatar: string; color: string }, joined = false, fid = uid()): string {
    const mk = (display_name: string, avatar: string, color: string, mood: string | null, note: string | null, user = uid()): Member => ({
      id: uid(), family_id: fid, user_id: user, display_name, avatar, color, mood, mood_note: note,
      mood_at: mood ? iso(90) : null, joined_at: new Date().toISOString(), role: 'membre',
    })
    const moi = mk(me.displayName, me.avatar, me.color, null, null, db.userId)
    const mamie = mk('Mamie Jo', DEMO_LOOKS['Mamie Jo'], 'peche', 'nostalgique', 'Je trie de vieilles photos')
    const papa = mk('Papa', DEMO_LOOKS.Papa, 'mousse', 'fatigue', 'Grosse semaine')
    const lea = mk('Léa', DEMO_LOOKS['Léa'], 'rose', 'heureux', 'Partiels terminés !')
    // les petits, sans téléphone : ajoutés par Papa
    const noe = { ...mk('Noé', DEMO_LOOKS['Noé'], 'soleil', 'fete', 'C’est mercredi !', null as unknown as string), user_id: null, managed_by: papa.id }
    const lou = { ...mk('Bébé Lou', DEMO_LOOKS['Bébé Lou'], 'rose', 'serein', 'Grosse sieste', null as unknown as string), user_id: null, managed_by: papa.id }
    ;(joined ? papa : moi).role = 'responsable'
    // rejointe : la famille était là bien avant moi (la porte s'ouvre alors sur « Bienvenue chez toi »)
    if (joined) for (const m of [mamie, papa, lea, noe, lou]) m.joined_at = iso(60 * 24 * 40)
    db.families[fid] = {
      family: { id: fid, name, house_type: houseType, invite_code: 'DEMO42', plan: 'free', stars: 14, created_by: joined ? papa.user_id! : db.userId, invite_expires_at: inWeek(), food: 0, devise: null, fuseau: null },
      members: [moi, mamie, papa, lea, noe, lou],
      enfantsDemo: true,
      games: [],
      parties: [],
      requests: joined ? [] : [demoRequest(fid)],
      pollVotes: [],
      moments: [
        { id: uid(), family_id: fid, member_id: lea.id, image_path: null, body: 'Devinez qui rentre ce week-end avec un gâteau ?', challenge: null, created_at: iso(55) },
        { id: uid(), family_id: fid, member_id: mamie.id, image_path: null, body: 'Le jardin est tout blanc ce matin. Pensées pour vous tous.', challenge: null, created_at: iso(60 * 20) },
      ],
      folders: [],
      folderMembers: [],
      folderItems: [],
      reactions: [],
      thoughts: [
        { id: uid(), family_id: fid, from_member: mamie.id, to_member: moi.id, kind: 'coeur', message: null, created_at: iso(3), seen_at: null },
      ],
      drawings: [{ id: uid(), family_id: fid, from_member: lea.id, to_member: null, data: demoDrawing('coeurs', 3), created_at: iso(150) }],
      events: [
        { id: uid(), family_id: fid, title: 'Anniversaire de Mamie Jo', kind: 'anniversaire', starts_at: inDays(4), all_day: true, yearly: true, created_by: papa.id },
        { id: uid(), family_id: fid, title: 'Dîner tous ensemble', kind: 'evenement', starts_at: inDays(1, 19, 30), all_day: false, yearly: false, created_by: lea.id, lieu: 'Chez Papa, 3 rue des Lilas, Annecy', description: DINER },
        { id: uid(), family_id: fid, title: 'Dentiste de Léa', kind: 'rdv', starts_at: inDays(2, 14, 0), all_day: false, yearly: false, created_by: lea.id, lieu: 'Cabinet du Dr Martin, Annecy', members: [lea.id, papa.id] },
        // une réunion en visio (Elisa, 18 déc.) : « Rejoindre » d'un toucher
        { id: uid(), family_id: fid, title: 'Réunion parents-profs', kind: 'ecole', starts_at: inDays(3, 18, 30), all_day: false, yearly: false, created_by: papa.id, visio: 'https://meet.google.com/nid-dooa-gen', members: [papa.id, moi.id] },
      ],
      items: [
        { id: uid(), family_id: fid, kind: 'course', title: 'Farine et œufs', done: false, done_by: null, assigned_to: null, created_by: papa.id, created_at: iso(200) },
        { id: uid(), family_id: fid, kind: 'course', title: 'Bougies d’anniversaire', done: false, done_by: null, assigned_to: null, created_by: lea.id, created_at: iso(180) },
        { id: uid(), family_id: fid, kind: 'tache', title: 'Appeler Mamie Jo', done: false, done_by: null, assigned_to: moi.id, created_by: papa.id, created_at: iso(170) },
        { id: uid(), family_id: fid, kind: 'tache', title: 'Réserver le restaurant', done: true, done_by: papa.id, assigned_to: papa.id, created_by: papa.id, created_at: iso(400) },
      ],
      answers: [],
      houseItems: ['fleurs'],
      cares: [],
      houseSince: { fleurs: new Date().toISOString() },
      pet: null,
      stock: {},
      owned: [],
      starLog: [
        { id: uid(), member_id: lea.id, reason: 'moment', amount: 3, created_at: iso(55) },
        { id: uid(), member_id: mamie.id, reason: 'attention', amount: 1, created_at: iso(3) },
      ],
    }
    demoDossiers(db.families[fid])
    migrate(db.families[fid], db.userId)
    return fid
  }

  // Un proche fictif répond quelques secondes plus tard, pour voir l'animation de réception.
  function echo(f: Raw, from: Member, to: Member) {
    if (to.user_id === db.userId) return
    // Pas de ping-pong sans fin : il ne répond pas à une réponse.
    if (f.thoughts.some((t) => t.from_member === to.id && Date.now() - new Date(t.created_at).getTime() < 600000)) return
    window.setTimeout(() => {
      const kinds: ThoughtKind[] = THOUGHTS.map((t) => t.key)
      const kind = kinds[Math.floor(Math.random() * kinds.length)]
      f.thoughts.unshift({
        id: uid(), family_id: f.family.id, from_member: to.id, to_member: from.id, kind, message: null, scene: prochaineScene(f.thoughts, to.id, from.id, kind),
        created_at: new Date().toISOString(), seen_at: null,
      })
      save()
    }, 7500)
  }

  // Démo : chaque matin, les proches fictifs donnent leur humeur du jour (toujours la même pour un jour donné).
  const MOOD_NOTES: Record<string, string[]> = {
    heureux: ['Belle journée !', 'Rien ne peut m’arrêter'], serein: ['Tranquille', 'Thé et plaid'], motive: ['Séance de sport ce matin', 'Plein de projets'],
    fete: ['Ce soir on fête ça', 'Anniversaire d’une amie'], fatigue: ['Nuit trop courte', 'Grosse semaine'], stresse: ['Rendu à finir', 'Grosse journée'],
    nostalgique: ['Je trie de vieilles photos', 'Ça me rappelle l’été'], triste: ['Petit coup de mou', 'Journée grise'],
  }
  function dailyMoods(f: Raw) {
    const day = todayKey()
    const keys = Object.keys(MOOD_NOTES)
    for (const m of f.members) {
      // les enfants sans téléphone (Noé, Bébé Lou) n'ont pas d'humeur d'adulte au hasard
      if (m.user_id === db.userId || !m.user_id || (m.mood_at && todayKey(new Date(m.mood_at)) === day)) continue
      const h = [...(day + m.id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
      const mood = keys[h % keys.length]
      const at = new Date()
      at.setHours(7 + (h % 3), (h >> 3) % 60, 0, 0)
      m.mood = mood
      m.mood_note = MOOD_NOTES[mood][(h >> 5) % 2]
      m.mood_at = (at.getTime() < Date.now() ? at : new Date()).toISOString()
    }
  }

  /** Le compagnon n'est pas une décoration : il est là si la famille en a un. */
  const has = (f: Raw, key: string) => (key === 'compagnon' ? !!f.pet : f.houseItems.includes(key))

  // Les oiseaux oubliés trop longtemps s'envolent (même règle que la base : au 4e jour sans graines). Le compagnon ne
  // part jamais (Elisa, 3 déc. : « par affection, et non par culpabilité »).
  function checkGarden(f: Raw) {
    const today = todayKey()
    const diff = (a: string) => {
      const [y, m, d] = a.split('-').map(Number)
      const [ty, tm, td] = today.split('-').map(Number)
      return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(y, m - 1, d)) / 86400000)
    }
    let changed = false
    for (const key of ANIMALS.filter((k) => k !== 'compagnon' && has(f, k))) {
      const last = f.cares.filter((c) => c.item_key === key).reduce<string | null>((a, c) => (!a || c.day > a ? c.day : a), null)
      const since = key === 'compagnon' ? f.pet!.adopted_at : f.houseSince?.[key]
      const base = last ?? todayKey(new Date(since ?? Date.now()))
      if (diff(base) >= GONE_AFTER) {
        const reason = key === 'compagnon' ? `parti:compagnon:${f.pet!.species}:${f.pet!.name}` : `parti:${key}`
        if (key === 'compagnon') f.pet = null
        else f.houseItems = f.houseItems.filter((k) => k !== key)
        f.starLog.unshift({ id: uid(), member_id: null, reason, amount: 0, created_at: new Date().toISOString() })
        changed = true
      }
    }
    if (changed) {
      try {
        localStorage.setItem(KEY, JSON.stringify(db))
      } catch {
        /* l'état reste en mémoire */
      }
    }
  }

  // Démo : une fois par visite, un proche s'occupe d'un animal ou d'une plante (jamais du dernier
  // qui reste à faire) : on voit son « +3 » ou son « +1 » arriver en direct dans le jardin.
  let demoCareSent = false
  function demoCare(f: Raw, meId: string) {
    if (demoCareSent) return
    const day = todayKey()
    const todo = Object.keys(CARE).filter((k) => has(f, k) && !f.cares.some((c) => c.item_key === k && c.day === day) && (!ANIMALS.includes(k) || f.family.food > 1))
    const helpers = f.members.filter((m) => m.user_id && m.id !== meId)
    if (todo.length < 2 || !helpers.length) return
    demoCareSent = true
    window.setTimeout(() => {
      const left = todo.filter((k) => !f.cares.some((c) => c.item_key === k && c.day === todayKey()))
      if (left.length < 2) return
      const key = left[left.length - 1]
      const who = helpers[Math.floor(Math.random() * helpers.length)]
      if (ANIMALS.includes(key)) {
        if (f.family.food <= 0) return
        f.family.food -= 1
      }
      f.cares.unshift({ item_key: key, day: todayKey(), member_id: who.id, created_at: new Date().toISOString() })
      grow(f, key)
      award(f, who.id, `soin:${key}`, CARE[key].stars)
      save()
    }, 25000)
  }

  /** Un repas fait grandir le compagnon. */
  function grow(f: Raw, key: string) {
    if (key === 'compagnon' && f.pet) f.pet.love += 2
  }

  // Le proche répond par un dessin quelques secondes plus tard, pour voir la réception en direct.
  const arts: DemoArt[] = ['soleil', 'fleur', 'maison', 'coeurs']
  function drawBack(f: Raw, from: Member, to: Member | null) {
    const others = f.members.filter((m) => m.user_id !== db.userId)
    const who = to && to.user_id !== db.userId ? to : others[Math.floor(Math.random() * others.length)]
    if (!who || f.drawings.some((d) => d.from_member === who.id && Date.now() - new Date(d.created_at).getTime() < 90000)) return
    window.setTimeout(() => {
      const art = arts[Math.floor(Math.random() * arts.length)]
      f.drawings.unshift({ id: uid(), family_id: f.family.id, from_member: who.id, to_member: from.id, data: demoDrawing(art, Date.now() % 997), created_at: new Date().toISOString() })
      save()
    }, 4000)
  }

  function acceptLater(req: Pending) {
    window.setTimeout(() => {
      if (!db.pending?.some((r) => r.id === req.id)) return // demande annulée entre-temps
      db.pending = db.pending.filter((r) => r.id !== req.id)
      // Flocon y habite : il était devant la maison quand on l'a trouvée
      db.families[seed(req.family_name, req.house_type, req.profile, true, req.family_id)].pet = activerCompagnon(null, 'lapin', 'Flocon', iso(60 * 24 * 30))
      save()
    }, 3500)
  }
  // Une demande restée en attente (application fermée) est acceptée à la réouverture.
  for (const r of db.pending ?? []) if (r.status === 'attente') acceptLater(r)

  // Défi de la semaine : ce que la famille a fait depuis lundi. En démo, les proches fictifs ont déjà fait une partie du chemin.
  const weeklyCounts = (f: Raw): WeeklyCounts => {
    const since = weekStart()
    const after = (iso: string) => new Date(iso).getTime() >= since
    const logged = (reason: string) => f.starLog.filter((x) => x.reason === reason && after(x.created_at)).length
    const c: WeeklyCounts = {
      photos:
        f.moments.filter((m) => m.image_path && after(m.created_at)).length +
        f.folderItems.filter((i) => i.kind === 'photo' && after(i.created_at)).length +
        f.drawings.filter((d) => d.photo_path && after(d.created_at)).length,
      calins: f.thoughts.filter((t) => after(t.created_at)).length,
      dessins: f.drawings.filter((d) => d.data.s.length > 0 && after(d.created_at)).length,
      missions: logged('mission'),
      humeurs: logged('humeur'),
      questions: logged('question'),
    }
    for (const [k, n] of Object.entries(WEEKLY[weekIndex()].goals) as [WeeklyKey, number][]) c[k] += Math.max(0, n - 1)
    return c
  }

  /** Un enfant arrive dans l'autre maison (ou y est déjà, sous le même prénom). */
  const arrive = (autre: string, fiche: { prenom: string; avatar: string; color: string }) => {
    const f = fam(autre), net = (s: string) => s.trim().toLowerCase(), deja = f.members.find((m) => !m.user_id && net(m.display_name) === net(fiche.prenom))
    if (deja) Object.assign(deja, { avatar: fiche.avatar, color: fiche.color })
    const id = deja?.id ?? uid()
    if (!deja) f.members.push({ id, family_id: autre, user_id: null, display_name: fiche.prenom, avatar: fiche.avatar, color: fiche.color, mood: null, mood_note: null, mood_at: null, joined_at: new Date().toISOString(), role: 'membre', managed_by: myId(f) } as Member)
    save()
    return id
  }
  return {
    mode: 'local',
    async envies(fid) {
      const f = fam(fid)
      if (!f.envies) {
        const proche = f.members.find(m => m.id !== myId(f) && m.user_id)
        f.envies = { wishes: proche ? [
          { id: uid(), family_id: fid, owner_id: proche.id, occasion: 'noel', title: 'Un jeu de société', price: '30 €', link: '', photo: null, favorite: true, received: false, created_at: new Date().toISOString() },
          { id: uid(), family_id: fid, owner_id: proche.id, occasion: 'quotidien', title: 'Un joli carnet', price: '15 €', link: '', photo: null, favorite: false, received: false, created_at: new Date().toISOString() },
        ] : [], reservations: [] }
        save()
      }
      return enviesVisibles(f.envies, myId(f))
    },
    async ajouterEnvie(fid, wish) {
      const f = fam(fid)
      const owner = f.members.find(m => m.id === wish.owner_id)
      if (!owner || (owner.id !== myId(f) && !!owner.user_id)) throw new Error('Non autorisé')
      f.envies ??= { wishes: [], reservations: [] }
      const id = uid()
      f.envies.wishes.unshift({ ...wish, id, family_id: fid, received: false, created_at: new Date().toISOString() })
      save()
      return id
    },
    async modifierEnvie(fid, id, patch) {
      const f = fam(fid), w = f.envies?.wishes.find(w => w.id === id)
      const owner = f.members.find(m => m.id === w?.owner_id)
      if (!w || !owner || (owner.id !== myId(f) && !!owner.user_id)) throw new Error('Non autorisé')
      Object.assign(w, patch)
      save()
    },
    async retirerEnvie(fid, id) {
      const f = fam(fid), w = f.envies?.wishes.find(w => w.id === id)
      const owner = f.members.find(m => m.id === w?.owner_id)
      if (!w || !owner || (owner.id !== myId(f) && !!owner.user_id)) throw new Error('Non autorisé')
      f.envies!.wishes = f.envies!.wishes.filter(w => w.id !== id)
      f.envies!.reservations = f.envies!.reservations.filter(r => r.wish_id !== id)
      save()
    },
    async ecrireListeEnvie(fid, ownerId, cle, etat) {
      const f = fam(fid)
      const owner = f.members.find(m => m.id === ownerId)
      if (!owner || (owner.id !== myId(f) && !!owner.user_id)) throw new Error('Non autorisé')
      f.envies ??= { wishes: [], reservations: [] }
      const autres = (f.envies.listes ?? []).filter(l => l.owner_id !== ownerId || l.cle !== cle)
      const avant = (f.envies.listes ?? []).find(l => l.owner_id === ownerId && l.cle === cle)
      f.envies.listes = etat ? [...autres, { owner_id: ownerId, cle, masquee: etat.masquee, event_id: avant?.event_id ?? null }] : autres
      save()
    },
    async liensEvenements(fid) {
      return (fam(fid).envies?.listes ?? []).flatMap(l => l.event_id ? [{ owner_id: l.owner_id, cle: l.cle, event_id: l.event_id }] : [])
    },
    async lierListe(fid, ownerId, cle, eventId) {
      const f = fam(fid)
      const owner = f.members.find(m => m.id === ownerId)
      if (!owner || (owner.id !== myId(f) && !!owner.user_id)) throw new Error('Non autorisé')
      if (eventId && !f.events.some(e => e.id === eventId)) throw new Error('EVENEMENT_AILLEURS')
      f.envies ??= { wishes: [], reservations: [] }
      const l = (f.envies.listes ??= []).find(x => x.owner_id === ownerId && x.cle === cle)
      if (l) l.event_id = eventId
      else if (eventId) f.envies.listes.push({ owner_id: ownerId, cle, masquee: false, event_id: eventId })
      save()
    },
    async reserverEnvie(fid, id, memberId, geste) {
      const f = fam(fid), w = f.envies?.wishes.find(w => w.id === id)
      if (!w || w.owner_id === myId(f) || memberId !== myId(f) || w.received) throw new Error('Non autorisé')
      const l = apresGeste(f.envies!.reservations, w, memberId, geste)
      if (!l) throw new Error('Ce cadeau est déjà réservé.')
      f.envies!.reservations = l
      save()
    },

    async lirePhoto(image) {
      return (await lecteur()).lirePhotoIci(image)
    },

    // Une recette lue, en démo : le gratin de pâtes au Boursin d'une vidéo TikTok (le vrai travail : lire-lien)
    async lireRecette(url, texte) {
      if (url) {
        try {
          new URL(url)
        } catch {
          throw new Error('lien')
        }
      }
      await new Promise((ok) => setTimeout(ok, 2200))
      return {
        recette: {
          nom: 'Gratin de pâtes au Boursin', emoji: '🧀', cat: 'quotidien', plat: false, parts: 4, minutes: 35, difficulte: 'facile', site: url ? new URL(url).hostname.replace(/^www\./, '') : '',
          ingredients: [
            { nom: 'Pâtes (coquillettes)', qty: 400, unit: 'g', placard: false },
            { nom: 'Boursin ail et fines herbes', qty: 1, unit: 'pce', placard: false },
            { nom: 'Lardons', qty: 200, unit: 'g', placard: false },
            { nom: 'Crème fraîche', qty: 20, unit: 'cl', placard: false },
            { nom: 'Emmental râpé', qty: 100, unit: 'g', placard: false },
            { nom: 'Sel, poivre', qty: 0, unit: '', placard: true },
          ],
          etapes: [
            'Préchauffe le four à 200 °C.',
            'Fais cuire les pâtes 8 min dans l’eau bouillante salée, puis égoutte-les.',
            'Fais revenir les lardons 5 min dans une poêle.',
            'Mélange les pâtes, les lardons, la crème et le Boursin émietté dans un plat.',
            'Parsème d’emmental et fais gratiner 15 min au four.',
          ],
        },
        image: texte && !url ? null : new URL('./art/plat-importe.webp', location.href).href,
        lien: url,
      }
    },
    async lireRecetteDocument(fichiers) {
      return (await lecteur()).lireRecetteIci(fichiers)
    },
    async recettesAjoutees(fid) {
      return [...(fam(fid).recettes ?? [])]
    },
    async garderRecette(fid, r) {
      const f = fam(fid)
      const a: RecetteAjoutee = { id: uid(), family_id: fid, added_by: r.added_by, recette: r.recette, image: r.image, lien: r.lien, created_at: new Date().toISOString() }
      f.recettes = [a, ...(f.recettes ?? [])]
      save()
      return a
    },
    async corrigerRecette(fid, id, recette) {
      const a = fam(fid).recettes?.find((x) => x.id === id)
      if (!a) throw new Error('Introuvable')
      a.recette = recette
      save()
    },
    async retirerRecette(fid, id) {
      const f = fam(fid)
      f.recettes = (f.recettes ?? []).filter((x) => x.id !== id)
      save()
    },

    // Les plannings scolaires, en démo (le vrai travail : les tables cours*, et la fonction sync-ical)
    async cours(fid) {
      const c = coursDemo(fid)
      const voit = (id: string) => peutCours(fid, id, 'voir')
      const enfants = c.enfants.filter((e) => voit(e.member_id)).map((e) => (e.ical_nom ? { ...e, ical_sync: c.liens && Object.values(c.liens).includes(e.member_id) ? e.ical_sync : new Date(Date.now() - 20 * 60000).toISOString() } : e))
      const seances = Object.entries(c.pronote).filter(([id]) => voit(id)).flatMap(([id, l]) => seancesDemo(l, id, c.enfants.find((e) => e.member_id === id)?.semaine_a ?? null))
        .concat(Object.entries(c.lues ?? {}).filter(([id]) => voit(id)).flatMap(([, l]) => l))
      const moi = myId(fam(fid))
      return {
        cours: c.cours.filter((x) => voit(x.member_id)), seances, enfants, prets: c.prets.filter((p) => voit(p.member_id)), zone: c.zone,
        partage: c.partages?.find((p) => p.member_id === moi) ?? null,
        exceptions: (c.exceptions ?? []).filter((x) => voit(x.member_id)),
        calendriers: (c.calendriers ?? []).filter((x) => voit(x.member_id)),
      }
    },
    async ajouterCours(fid, liste) {
      for (const x of liste) droitCours(fid, x.member_id, 'modifier')
      coursDemo(fid).cours.push(...liste.map((x: CoursNouveau) => ({ ...x, id: uid(), family_id: fid })))
      save()
    },
    async modifierCours(fid, id, patch) {
      const f = fam(fid)
      if (!f.coursDemo) return
      const avant = f.coursDemo.cours.find((x) => x.id === id)
      if (avant) droitCours(fid, avant.member_id, 'modifier')
      f.coursDemo.cours = f.coursDemo.cours.map((x) => (x.id === id ? { ...x, ...patch } : x))
      save()
    },
    async retirerCours(fid, ids) {
      const f = fam(fid)
      if (!f.coursDemo) return
      for (const x of f.coursDemo.cours) if (ids.includes(x.id)) droitCours(fid, x.member_id, 'modifier')
      f.coursDemo.cours = f.coursDemo.cours.filter((x) => !ids.includes(x.id))
      f.coursDemo.exceptions = (f.coursDemo.exceptions ?? []).filter((x) => !ids.includes(x.cours_id))
      save()
    },
    async changerCoursCeJour(fid, e) {
      const c = coursDemo(fid)
      const cours = c.cours.find((x) => x.id === e.cours_id)
      if (!cours) throw new Error('COURS_INCONNU')
      droitCours(fid, cours.member_id, 'modifier')
      c.exceptions = [...(c.exceptions ?? []).filter((x) => !(x.cours_id === e.cours_id && x.jour === e.jour)), { ...e, member_id: cours.member_id }]
      save()
    },
    async retablirCoursCeJour(fid, coursId, jour) {
      const c = coursDemo(fid)
      const cours = c.cours.find((x) => x.id === coursId)
      if (cours) droitCours(fid, cours.member_id, 'modifier')
      c.exceptions = (c.exceptions ?? []).filter((x) => !(x.cours_id === coursId && x.jour === jour))
      save()
    },
    async reglerSemaineA(fid, memberId, l) {
      droitCours(fid, memberId, 'modifier')
      const c = coursDemo(fid)
      const e = c.enfants.find((x) => x.member_id === memberId)
      if (e) e.semaine_a = l
      else c.enfants.push({ member_id: memberId, semaine_a: l, ical_nom: null, ical_sync: null, ical_erreur: null })
      save()
    },
    async cocherPret(fid, memberId, jour, libelle, oui) {
      const f = fam(fid)
      droitCours(fid, memberId, 'voir')
      const c = coursDemo(fid)
      c.prets = c.prets.filter((p) => !(p.member_id === memberId && p.jour === jour && p.libelle === libelle))
      if (oui) c.prets.push({ member_id: memberId, jour, libelle, par: myId(f) })
      save()
    },
    async reglerZone(fid, zone) {
      coursDemo(fid).zone = zone
      save()
    },
    async reglerCalendrier(fid, memberId, fiche, vu) {
      droitCours(fid, memberId, 'modifier')
      const c = coursDemo(fid), avant = c.calendriers?.find((x) => x.member_id === memberId)
      if ((avant?.maj_at ?? null) !== vu) throw new Error('CHANGE')
      const neuf: CalendrierEcole | null = fiche && { ...fiche, member_id: memberId, maj_at: new Date().toISOString() }
      c.calendriers = [...(c.calendriers ?? []).filter((x) => x.member_id !== memberId), ...(neuf ? [neuf] : [])]
      // ses deux maisons ont le même ; le nom de l'école reste où il a été écrit
      const la = demoCalendrier(memberId, fiche), f = la ? Object.values(db.families).find((x) => x.members.some((m) => m.id === la)) : undefined
      if (la && f) { const d = coursDemo(f.family.id), l = d.calendriers ?? []; d.calendriers = [...l.filter((x) => x.member_id !== la), ...(neuf ? [{ ...neuf, member_id: la, etablissement: l.find((x) => x.member_id === la)?.etablissement ?? null }] : [])] }
      save()
      return neuf
    },
    async reglerPartageCours(fid, { mode, avec }) {
      const f = fam(fid)
      const c = coursDemo(fid)
      const moi = myId(f)
      if (mode === 'selection' && avec.some((id) => !f.members.some((m) => m.id === id))) throw new Error('maison')
      c.partages = [...(c.partages ?? []).filter((p) => p.member_id !== moi), { member_id: moi, mode, avec: mode === 'selection' ? avec.filter((id) => id !== moi) : [] }]
      save()
    },
    async lireEmploiDuTemps(image) {
      return (await lecteur()).lireEmploiIci(image)
    },
    // Le lien Pronote, en démo : un lien valable (ou un fichier .ics) « branche » les cours déjà saisis de l'enfant
    async synchroniserCours(fid, memberId, o = {}) {
      droitCours(fid, memberId, o.url || o.ics !== undefined || o.oublier ? 'modifier' : 'voir')
      const c = coursDemo(fid)
      await new Promise((ok) => setTimeout(ok, o.url ? 1500 : 300))
      const e = c.enfants.find((x) => x.member_id === memberId) ?? (c.enfants.push({ member_id: memberId, semaine_a: null, ical_nom: null, ical_sync: null, ical_erreur: null }), c.enfants[c.enfants.length - 1])
      if (o.oublier) {
        delete c.pronote[memberId]
        delete c.lues?.[memberId]
        c.liens = Object.fromEntries(Object.entries(c.liens ?? {}).filter(([, m]) => m !== memberId))
        Object.assign(e, { ical_nom: null, ical_sync: null, ical_erreur: null, ical_fichier: false })
      } else if (o.ics !== undefined) {
        if (!o.ics.includes('BEGIN:VCALENDAR')) throw new Error('pas-calendrier')
        // (un vrai fichier se lit pour de vrai, avec le moteur du serveur)
        const { lireCalendrier, sourceDuCalendrier } = await import('../../supabase/functions/sync-ical/ical')
        const lues = lireCalendrier(o.ics, new Date(Date.now() - 7 * 864e5), new Date(Date.now() + 56 * 864e5), { max: 2000, fuseau: Intl.DateTimeFormat().resolvedOptions().timeZone })
        if (lues.length) {
          delete c.pronote[memberId]
          c.lues = { ...c.lues, [memberId]: lues.map((x) => ({ ...x, id: uid(), member_id: memberId })) }
          Object.assign(e, { ical_nom: o.nom || (sourceDuCalendrier(o.ics) ?? 'Fichier de l’école'), ical_sync: new Date().toISOString(), ical_erreur: null, ical_fichier: true })
          save()
          return
        }
        const siens = c.pronote[memberId] ?? c.cours.filter((x) => x.member_id === memberId)
        if (!siens.length) throw new Error('vide')
        c.liens = Object.fromEntries(Object.entries(c.liens ?? {}).filter(([, m]) => m !== memberId))
        c.pronote[memberId] = siens
        c.cours = c.cours.filter((x) => x.member_id !== memberId)
        Object.assign(e, { ical_nom: /ecole.?directe/i.test(o.ics.slice(0, 4000)) ? 'ÉcoleDirecte' : 'Pronote', ical_sync: new Date().toISOString(), ical_erreur: null, ical_fichier: true })
      } else if (o.url) {
        const lu = lireLienEcole(o.url)
        if ('erreur' in lu) throw new Error('lien')
        if (c.liens?.[lu.lien] && c.liens[lu.lien] !== memberId) throw new Error('autre-enfant')
        c.liens = { ...c.liens, [lu.lien]: memberId }
        const siens = c.cours.filter((x) => x.member_id === memberId)
        if (!siens.length) throw new Error('pas-calendrier')
        c.pronote[memberId] = siens
        c.cours = c.cours.filter((x) => x.member_id !== memberId)
        Object.assign(e, { ical_nom: o.nom || lu.source || 'Calendrier de l’école', ical_sync: new Date().toISOString(), ical_erreur: null, ical_fichier: false })
      }
      save()
    },
    // Les restos à tester et les lieux à faire, en démo : deux d'exemple, ajoutés par un proche
    async enviesLieux(fid) {
      const f = fam(fid)
      if (!f.lieux) {
        const proche = f.members.find(m => m.id !== myId(f) && m.user_id) ?? f.members[0]
        const il = (j: number) => new Date(Date.now() - j * 86400000).toISOString()
        const base = { family_id: fid, note: '', photo: null, added_by: proche?.id ?? null, moment_id: null, fait_at: null }
        f.lieux = [
          { ...base, id: uid(), genre: 'resto', titre: 'Chez Lulu, brunch du dimanche', adresse: 'Le Marais, Paris', lien: 'https://www.tiktok.com/@exemple/video/1', photo: './art/picto-repas.webp', created_at: il(2), aussi: [myId(f)], lat: 48.8589, lon: 2.3621 },
          { ...base, id: uid(), genre: 'lieu', titre: 'Le jardin des papillons', adresse: 'Parc floral, Vincennes', lien: '', note: 'Pour les petits, au printemps', photo: './art/picto-sortie.webp', created_at: il(5), lat: 48.8378, lon: 2.4408 },
          { ...base, id: uid(), genre: 'resto', titre: 'La crêperie du port', adresse: 'Saint-Malo', lien: '', photo: './art/picto-repas.webp', created_at: il(30), fait_at: il(9), verdict: 'pepite', avis: 'La galette complète, et réserver le samedi' },
        ]
        save()
      }
      return [...f.lieux].sort((a, b) => b.created_at.localeCompare(a.created_at))
    },
    async ajouterEnvieLieu(fid, e) {
      const f = fam(fid)
      const l: EnvieLieu = { ...e, id: uid(), family_id: fid, fait_at: null, verdict: null, avis: '', aussi: [], created_at: new Date().toISOString() }
      f.lieux = [l, ...(f.lieux ?? [])]
      save()
      return l
    },
    async modifierEnvieLieu(fid, id, patch) {
      const f = fam(fid)
      // comme la base : qui le met dans « Déjà testés » y est noté ; « Y retourner » l'efface
      const moi = myId(f)
      f.lieux = (f.lieux ?? []).map((x) => {
        if (x.id !== id) return x
        const y = { ...x, ...patch }
        if ('fait_at' in patch) y.fait_par = !patch.fait_at ? null : x.fait_at ? x.fait_par ?? null : moi
        return y
      })
      save()
    },
    async envieLieuAussi(fid, id, oui) {
      const f = fam(fid)
      const moi = myId(f)
      f.lieux = (f.lieux ?? []).map((x) => (x.id === id ? { ...x, aussi: oui ? [...new Set([...(x.aussi ?? []), moi])] : (x.aussi ?? []).filter((m) => m !== moi) } : x))
      save()
    },
    async reagirEnvieLieu(fid, id, emoji) {
      const f = fam(fid)
      const moi = myId(f)
      if (emoji !== null && (emoji.length < 1 || [...emoji].length > 8)) throw new Error('REACTION_INVALIDE')
      f.lieux = (f.lieux ?? []).map((x) => (x.id === id ? { ...x, reactions: avecReaction(x.reactions, moi, emoji) } : x))
      save()
    },
    async retirerEnvieLieu(fid, id) {
      const f = fam(fid)
      f.lieux = (f.lieux ?? []).filter((x) => x.id !== id)
      save()
    },
    // Les jeux de soirée en direct, en démo : trois proches fictifs rejoignent le salon quand tu les invites (comme
    // pour de vrai : une notification, un toucher), puis répondent sous tes yeux.
    async soiree(fid, jeu, action, id, manche, valeur, partenaireDemo) {
      const f = db.families[fid]
      const moi = f?.members.find((m) => m.user_id === db.userId)
      if (!f || !moi) throw new Error('PAS_MEMBRE')
      const cle = `${fid}:${jeu}`
      let s = salons.get(cle)
      if (action === 'entrer') {
        if (!s) {
          s = { id: uid(), family_id: fid, jeu, joueurs: [moi.id], manche: 1, contenu: valeur as ContenuDirect, ont_repondu: [], reponses: null, etape: 1, vue: null, revision: 0, maj: new Date().toISOString(), ma_reponse: null }
          salons.set(cle, s)
        } else if (!s.joueurs.includes(moi.id)) s.joueurs = [...s.joueurs, moi.id]
        return vueSalon(s, moi.id)
      }
      if (!s || s.id !== id) throw new Error('SALON_INCONNU')
      if (['repondre', 'reveler', 'suivante'].includes(action) && manche !== s.manche) return vueSalon(s, moi.id)
      if (action === 'repondre' && !s.reponses) {
        if (!s.joueurs.includes(moi.id)) s.joueurs = [...s.joueurs, moi.id]
        repondreSalon(s, moi.id, valeur as ReponseDirect)
      } else if (action === 'reveler' && !s.reponses) {
        // jeux en deux temps : il faut au moins deux réponses pour passer aux votes
        if (!(DEUX_TEMPS.includes(jeu) && (s.etape ?? 1) === 1 && Object.keys(cachees.get(`${s.id}:1`) ?? {}).length < 2)) suiteSalon(s)
      }
      else if (action === 'suivante') {
        const enDuo = s.contenu.amb === 'couple'
        s.manche += 1
        s.contenu = valeur as ContenuDirect
        // Seuls les joueurs simulés changent de place. Un salon réel reste commun à la maison.
        if (s.contenu.amb === 'couple' && partenaireDemo && f.members.some((m) => m.id === partenaireDemo && m.user_id && m.id !== moi.id)) {
          s.joueurs = [moi.id, partenaireDemo]
          if (jeu === 'connait') s.contenu.vedette = partenaireDemo
        } else if (enDuo && s.contenu.amb !== 'couple') {
          s.joueurs = [moi.id, ...f.members.filter((m) => m.user_id && m.id !== moi.id).slice(0, 3).map((m) => m.id)]
          if (jeu === 'connait' && !s.joueurs.includes(s.contenu.vedette ?? '')) s.contenu.vedette = moi.id
        }
        s.ont_repondu = []
        s.reponses = null
        s.etape = 1
        s.vue = null
        cachees.delete(`${s.id}:1`)
        cachees.delete(`${s.id}:2`)
        secrets.delete(s.id)
        bougeSalon(s)
        for (const j of s.joueurs) if (j !== moi.id) planifierSalon(s, j)
      } else if (action === 'quitter') {
        salons.delete(cle)
        cachees.delete(`${s.id}:1`)
        cachees.delete(`${s.id}:2`)
        secrets.delete(s.id)
        ecouteursSalon.delete(s.id)
      }
      return vueSalon(s, moi.id)
    },
    suivreSoiree(id, actualiser) {
      const set = ecouteursSalon.get(id) ?? new Set<() => void>()
      set.add(actualiser)
      ecouteursSalon.set(id, set)
      return () => void set.delete(actualiser)
    },
    async inviterJeu(fid, jeu, _nom, a) {
      // les proches invités arrivent un à un, le temps de voir la notification et de la toucher
      const f = db.families[fid]
      const cle = `${fid}:${jeu}`
      const proches = (f?.members ?? []).filter((m) => m.user_id && m.user_id !== db.userId).slice(0, 3).map((m) => m.id)
      a.filter((id) => proches.includes(id)).forEach((id, i) => window.setTimeout(() => {
        const x = salons.get(cle)
        if (!x || x.joueurs.includes(id) || (x.contenu.amb === 'couple' && x.joueurs.length >= 2)) return
        x.joueurs = [...x.joueurs, id]
        bougeSalon(x)
        planifierSalon(x, id)
      }, 1800 + i * 1300))
      return a.length
    },
    async soireesActives(fid) {
      return [...salons.values()].filter((s) => s.family_id === fid).map((s) => ({ jeu: s.jeu, joueurs: s.joueurs }))
    },
    // Ce que dit un lien, en démo : un resto, un lieu ou un cadeau d'exemple selon ses mots (le vrai travail est fait
    // par lire-lien, mode « envie »)
    async chercherArticle(code) {
      await new Promise((ok) => setTimeout(ok, 1300))
      // (en exemple : un code qui finit par 0 n'est pas reconnu)
      return code.endsWith('0') ? null : { nom: 'Veilleuse lapin en bois', prix: '', marchand: '', image: null }
    },
    async lireEnvie(url) {
      const ecrit = evenementDuLienAgenda(url)
      if (ecrit) return (await import('./lecture/envie')).envieDeLAgenda(ecrit)
      await new Promise((ok) => setTimeout(ok, 900))
      let u: URL
      try { u = new URL(url) } catch { throw new Error('lien') }
      const site = u.hostname.replace(/^www\./, '')
      if (/^maps\.app\.goo\.gl$|^maps\.apple/.test(u.hostname)) {
        if (/vide/.test(url)) throw new Error('carte')
        return { genre: 'lieu', titre: 'Jardin des Plantes', adresse: '57 Rue Cuvier, 75005 Paris', prix: '', image: null, lien: url, site, lat: 48.8437, lon: 2.3596 }
      }
      if (/marmiton|750g|recette|recipe/i.test(url)) return { genre: 'rien', titre: 'Pâte à crêpes', adresse: '', prix: '', image: null, lien: url, site, recette: true }
      if (/ikea|amazon|fnac|lego|decathlon|darty|boulanger|cultura|zara|etsy|shop|boutique|produit|product/i.test(url))
        return { genre: 'cadeau', titre: 'Veilleuse lapin en bois', adresse: '', prix: '29 €', image: new URL('./art/picto-cadeau.webp', location.href).href, lien: url, site }
      if (/diaporama/i.test(url))
        return { genre: 'resto', titre: 'Café Mirabelle', adresse: 'Paris 11e', prix: '', image: new URL('./art/picto-repas.webp', location.href).href, lien: url, site, liste: ['Café Mirabelle', 'Le Petit Moulin', 'Maison Kiwa', 'Atelier Noisette', 'Bouillon Vert', 'La Table du Lac'].map((titre, i) => ({ genre: 'resto' as const, titre, adresse: `Paris ${[11, 9, 3, 18, 10, 15][i]}e` })) }
      if (/top|meilleur|best|selection/i.test(url))
        return { genre: 'resto', titre: 'Kozy Bosquet', adresse: 'Paris 7e', prix: '', image: new URL('./art/picto-repas.webp', location.href).href, lien: url, site, liste: [
          { genre: 'resto', titre: 'Kozy Bosquet', adresse: 'Paris 7e' }, { genre: 'resto', titre: 'Holybelly', adresse: 'Rue Lucien Sampaix, Paris 10e' }, { genre: 'resto', titre: 'Café Mirabelle', adresse: 'Paris 11e' } ] }
      if (/musee|parc|plage|visite|balade|expo|zoo|lieu|sortie/i.test(url))
        return { genre: 'lieu', titre: 'Expo des dinosaures', adresse: 'Grande Galerie, Paris 5e', prix: '', image: new URL('./art/picto-sortie.webp', location.href).href, lien: url, site }
      if (!/(^|\.)(tiktok|instagram)\.com$/.test(u.hostname) && !/resto|restaurant|brunch|cafe|food|pizza/i.test(url)) return { genre: 'rien', titre: '', adresse: '', prix: '', image: null, lien: url, site }
      return { genre: 'resto', titre: 'Pizzeria Mamma Rosa', adresse: 'Rue de la Roquette, Paris 11e', prix: '', image: new URL('./art/picto-repas.webp', location.href).href, lien: url, site }
    },

    // Un événement lu dans un lien, en démo : un concert samedi prochain (le vrai travail est fait par la
    // fonction lire-lien)
    async lireEvenementDocument(doc) {
      return (await lecteur()).lireEvenementIci(doc)
    },
    async lireEnvieDocument(doc) {
      return (await lecteur()).lireEnvieIci(doc)
    },
    async lireEvenement(url) {
      const ecrit = evenementDuLienAgenda(url)
      if (ecrit) return (await import('./lecture/evenement')).avecGenre(ecrit)
      await new Promise((ok) => setTimeout(ok, 900))
      let u: URL
      try { u = new URL(url) } catch { throw new Error('lien') }
      const site = u.hostname.replace(/^www\./, '')
      const d = new Date()
      d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7))
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      if (/resto|restaurant|table|brunch|thefork|lafourchette/i.test(url)) return { genre: 'repas', titre: 'Dîner chez Mamma Rosa', date, heure: '20:00', date_fin: '', heure_fin: '', lieu: 'Pizzeria Mamma Rosa, Paris 11e', note: 'Réservation pour 4', image: null, lien: url, site }
      if (/recette|marmiton|produit|product/i.test(url)) return { genre: 'rien', titre: '', date: '', heure: '', date_fin: '', heure_fin: '', lieu: '', note: '', image: null, lien: url, site }
      if (/expo|musee/i.test(url)) return { genre: 'sortie', titre: 'Monet au musée d’Orsay', date: '', heure: '', date_fin: `${d.getFullYear() + (d.getMonth() > 2 ? 1 : 0)}-05-04`, heure_fin: '', lieu: 'Musée d’Orsay, Paris', note: '', image: null, lien: url, site }
      return { genre: 'sortie', titre: 'Concert de Louane', date, heure: '20:30', date_fin: '', heure_fin: '', lieu: 'Zénith, Paris', note: 'Ouverture des portes à 19 h', image: null, lien: url, site }
    },

    // L'aperçu d'un lien du Fil, en démo : une vidéo TikTok d'exemple (le vrai travail est fait par lire-lien)
    async apercuLien(url) {
      await new Promise((ok) => setTimeout(ok, 900))
      if (/ikea|amazon|fnac|lego|decathlon|darty|boulanger|cultura|zara|etsy|shop|boutique|produit|product/i.test(url))
        return { titre: 'Veilleuse lapin en bois - Boutique', auteur: '', image: './art/picto-cadeau.webp', lien: url }
      if (!/(^|\.)tiktok\.com$/.test(new URL(url).hostname)) throw new Error('page')
      return { titre: 'Pâtes crémeuses au citron, prêtes en 10 minutes 🍋', auteur: '@cuisine.maison', image: './art/picto-repas.webp', lien: url }
    },

    // Depuis un lien, en démo : une recette ou un cadeau d'exemple, selon le lien (le vrai travail est fait par la
    // fonction lire-lien, avec le serveur)
    async lireLien(url, pour) {
      let u: URL
      try {
        u = new URL(url)
      } catch {
        throw new Error('lien')
      }
      await new Promise((ok) => setTimeout(ok, 1600))
      const site = u.hostname.replace(/^www\./, '')
      const boutique = /ikea|amazon|fnac|lego|decathlon|darty|boulanger|cultura|zara|etsy|shop|boutique|produit|product/i.test(url)
      if (pour === 'wishlist' || boutique)
        return { pour: 'wishlist', titre: 'Veilleuse lapin en bois', site, lien: u.href, image: './art/picto-cadeau.webp', articles: [], cadeaux: [{ nom: 'Veilleuse lapin en bois', prix: '34,90 €' }], via: 'ia' }
      // un diaporama photo : les noms sont sur les images
      if (/diaporama/i.test(url)) return { pour: 'rien', titre: 'Mes cafés préférés à Paris', site, lien: u.href, image: './art/picto-repas.webp', articles: [], cadeaux: [], via: 'page', vers: 'resto' }
      // un resto, une sortie, un concert : la suite se passe dans leur formulaire ; une page muette ou inconnue : on choisit
      if (/prive|bloque/i.test(url)) throw new Error('page')
      const vers = /concert|billet|festival/i.test(url) ? 'evenement' as const : /resto|restaurant|brunch|cafe|pizza/i.test(url) ? 'resto' as const : /expo|musee|parc|zoo|sortie/i.test(url) ? 'lieu' as const : undefined
      if (vers || /inconnu/i.test(url)) return { pour: 'rien', titre: vers ? '' : 'Un dimanche à la campagne', site, lien: u.href, image: null, articles: [], cadeaux: [], via: 'page', vers }
      return {
        pour: 'courses',
        titre: 'Pâtes crémeuses au citron',
        site,
        lien: u.href,
        image: './art/picto-repas.webp',
        articles: [
          { nom: 'Spaghetti', qte: '400 g' },
          { nom: 'Citron', qte: '2' },
          { nom: 'Parmesan', qte: '80 g' },
          { nom: 'Crème fraîche', qte: '20 cl' },
          { nom: 'Ail', qte: '2 gousses' },
          { nom: 'Basilic', qte: '1 botte' },
          { nom: 'Huile d’olive', qte: '2 c. à soupe' },
          { nom: 'Lait', qte: '' },
        ],
        cadeaux: [],
        via: 'ia',
      }
    },

    // Un enfant, deux maisons : les règles de la base, sur l'appareil (deuxDemo.ts).
    async deuxMaisons(fid) {
      const f = db.families[fid]
      if (f) demoFuseau(fid, f.family.fuseau)
      return f ? demoListe(fid, (id) => { const m = f.members.find((x) => x.id === id); return m ? { prenom: m.display_name, avatar: m.avatar, color: m.color } : null }, myId(f)) : []
    },
    async relierEnfant(fid, enfant, moi, autre, lien) {
      const m = fam(fid).members.find((x) => x.id === enfant)
      if (!m || m.user_id) throw new Error('A_UN_COMPTE')
      return demoRelier(fid, enfant, { prenom: m.display_name, avatar: m.avatar, color: m.color }, moi, autre, lien, arrive, myId(fam(fid)))
    },
    async deuxAgir(id, fid, action, x = {}) {
      demoAgir(id, fid, action, x, arrive)
    },
    async deuxHistorique(id) {
      return demoHistorique(id)
    },
    async deuxDocument(id, du, au) {
      return demoDocument(id, Object.keys(db.families), du, au)
    },
    async deuxCopies() {
      return demoCopies(Object.keys(db.families))
    },
    async effacerCopieDeux(id) {
      demoEffacerCopie(id, Object.keys(db.families))
    },
    async deuxApercu(jeton) {
      return demoApercu(jeton, Object.keys(db.families))
    },
    async deuxRejoindre(jeton, fid, enfants) {
      return demoRejoindre(jeton, fid, fam(fid).members.find((m) => m.user_id === db.userId)!.id, enfants)
    },
    // Les nuits du bébé : sur l'appareil. À la première nuit réglée, la démo raconte la nuit dernière (et le début de
    // celle-ci), comme si les deux parents l'avaient notée.
    async nuits(fid) {
      const f = fam(fid)
      const n = f.nuits ?? { reglages: [], reveils: [] }
      // les mêmes règles que la base : ses deux parents, personne d'autre
      return pourMoi({ reglages: n.reglages.map((r) => ({ ...r, parents: [...r.parents], apart: r.apart ?? {} })), reveils: n.reveils.map((r) => ({ ...r })), changements: [...(n.changements ?? [])], trace: true }, myId(f))
    },
    async reglerNuits(fid, r) {
      const f = fam(fid)
      const bebe = f.members.find((m) => m.id === r.bebe_id && m.user_id === null)
      const parents = r.parents.filter((p) => f.members.some((m) => m.id === p && m.user_id))
      const ancien = f.nuits?.reglages.find((x) => x.bebe_id === r.bebe_id)
      if (!bebe || !parents.length || parents.length > 2 || parents.length !== r.parents.length || parents[0] === parents[1] || !parents.includes(r.premier) || !parents.includes(myId(f)) || (ancien && !ancien.parents.includes(myId(f)))) throw new Error('Non autorisé')
      f.nuits ??= { reglages: [], reveils: [] }
      // les mêmes règles que la base : deux noms par nuit, des membres de la maison ou un prénom
      for (const t of Object.values(r.apart ?? {})) if (t.length !== 2 || t.some((id) => !nomLibre(id) && !f.members.some((m) => m.id === id && m.id !== r.bebe_id))) throw new Error('Non autorisé')
      const premiere = !ancien
      if (ancien) {
        const net = ({ parents, debut, releve, fin, premier, ref, repas, allaite }: typeof r) => ({ parents: [...parents], debut, releve, fin, premier, ref, repas, allaite })
        const avant = net(ancien), apres = net(r)
        if (JSON.stringify(avant) !== JSON.stringify(apres)) f.nuits.changements = [{ id: uid(), bebe_id: r.bebe_id, par: myId(f), at: new Date().toISOString(), avant, apres }, ...(f.nuits.changements ?? [])].slice(0, 30)
      }
      f.nuits.reglages = [...f.nuits.reglages.filter((x) => x.bebe_id !== r.bebe_id), { ...r, family_id: fid }]
      if (premiere && parents.length === 2) {
        const now = new Date()
        const repas = r.repas === 'biberon' ? 'biberon' : 'tetee'
        const note = (at: Date, member_id: string, kind: Reveil['kind'], cote: Reveil['cote'] = null) => {
          if (at < now) f.nuits!.reveils.push({ id: uid(), family_id: fid, bebe_id: r.bebe_id, member_id, kind, cote: kind === 'tetee' ? cote : null, at: at.toISOString() })
        }
        const apres = (d: Date, min: number) => new Date(d.getTime() + min * 60000)
        const hier = gardesDe(r, nuitDerniere(r, now))
        note(apres(hier.debut, 100), hier.premier, repas, 'g')
        note(apres(hier.debut, 108), hier.premier, 'couche')
        note(apres(hier.releve, 70), hier.second, repas, 'd')
        note(apres(hier.releve, 84), hier.second, 'calin')
        const ce = etatNuit(r, now)
        if (ce.enCours) {
          note(apres(ce.debut, 80), ce.premier, repas, 'g')
          note(apres(ce.debut, 88), ce.premier, 'couche')
        }
      }
      save()
    },
    async noterReveil(fid, r) {
      const f = fam(fid)
      const t = Date.parse(r.at) - Date.now()
      if (r.member_id !== myId(f) || !f.nuits?.reglages.some((x) => x.bebe_id === r.bebe_id && x.parents.includes(r.member_id)) || t > 600000 || t < -36 * 3600000) throw new Error('Non autorisé')
      f.nuits ??= { reglages: [], reveils: [] }
      if (!f.nuits.reveils.some((x) => x.id === r.id)) f.nuits.reveils.push({ ...r, family_id: fid })
      save()
    },
    async retirerReveil(fid, id) {
      const f = fam(fid)
      const r = f.nuits?.reveils.find((x) => x.id === id)
      if (!r || r.member_id !== myId(f)) throw new Error('Non autorisé')
      f.nuits!.reveils = f.nuits!.reveils.filter((x) => x.id !== id)
      save()
    },
    ecouterNuits() {
      return () => undefined
    },

    // Les préférences cuisine : sur l'appareil.
    async cuisine(fid) {
      return fam(fid).cuisine ?? null
    },
    async garderCuisine(fid, prefs) {
      fam(fid).cuisine = prefs
      save()
    },
    ecouterCuisine() {
      return () => undefined
    },
    // Les allergies de chacun : sur l'appareil, avec les mêmes droits que la base.
    async allergies(fid) {
      const f = fam(fid)
      const moi = myId(f)
      return (f.allergies ?? []).flatMap((x) => {
        const m = f.members.find((y) => y.id === x.membre)
        if (!m) return []
        return [ficheVisible(x, moi) ? { ...x, nom: m.display_name } : { ...x, ...SAISIE_VIDE, nom: m.display_name, masquee: true }]
      })
    },
    async garderAllergies(membre, s) {
      const f = Object.values(db.families).find((x) => x.members.some((m) => m.id === membre))
      const m = f?.members.find((x) => x.id === membre)
      const moi = f?.members.find((x) => x.id === myId(f))
      if (!f || !m || !moi || !peutGererAllergies(m, moi)) throw new Error('Non autorisé')
      const avant = f.allergies?.find((x) => x.membre === membre) ?? null
      if (avant && !ficheVisible(avant, moi.id)) throw new Error('ALLERGIES_PRIVEES')
      const regle = peutReglerAllergies(avant, moi.id)
      f.allergies = [...(f.allergies ?? []).filter((x) => x.membre !== membre), { ...s, liste: s.statut === 'liste' ? s.liste : [], consigne: s.consigne.trim(), prevenir: s.prevenir.filter((c) => !('m' in c) || (c.m !== membre && f.members.some((y) => y.id === c.m && y.user_id))).slice(0, 6), acces: regle ? s.acces : avant!.acces, membre, nom: m.display_name, par: regle ? moi.id : avant!.par, maj_le: new Date().toISOString() }]
      save()
    },
    async effacerAllergies(membre) {
      const f = Object.values(db.families).find((x) => x.members.some((m) => m.id === membre))
      const m = f?.members.find((x) => x.id === membre)
      const moi = f?.members.find((x) => x.id === myId(f))
      const avant = f?.allergies?.find((x) => x.membre === membre)
      if (!f || !m || !moi || !peutGererAllergies(m, moi) || (avant && !ficheVisible(avant, moi.id))) throw new Error('Non autorisé')
      f.allergies = (f.allergies ?? []).filter((x) => x.membre !== membre)
      // les accès donnés à cette fiche s'arrêtent ; celui qui montrait aussi ses habitudes n'a plus qu'elles
      f.partages = (f.partages ?? []).filter((p) => p.membre !== membre || p.quoi.includes('habitudes')).map((p) => (p.membre === membre ? { ...p, quoi: ['habitudes' as const], contacts: [] } : p))
      save()
    },
    async habitudes(fid) {
      const f = fam(fid), moi = f.members.find((m) => m.id === myId(f))!
      return (f.habitudes ?? []).flatMap((x) => {
        const m = f.members.find((y) => y.id === x.membre)
        return !m ? [] : ficheVisible(x, moi.id) ? [{ ...x }] : peutGererAllergies(m, moi) ? [{ ...x, liste: [], acces: { visibilite: 'prive' as const, visible_par: [] }, masquee: true }] : []
      })
    },
    async garderHabitudes(membre, liste, acces) {
      const f = Object.values(db.families).find((x) => x.members.some((m) => m.id === membre))
      const m = f?.members.find((x) => x.id === membre)
      const moi = f?.members.find((x) => x.id === myId(f))
      if (!f || !m || !moi || !peutGererAllergies(m, moi)) throw new Error('Non autorisé')
      const avant = f.habitudes?.find((x) => x.membre === membre) ?? null
      if (avant && !ficheVisible(avant, moi.id)) throw new Error('HABITUDES_PRIVEES')
      const regle = peutReglerAllergies(avant, moi.id)
      f.habitudes = [...(f.habitudes ?? []).filter((x) => x.membre !== membre), ...(liste.length ? [{ membre, liste, par: regle ? moi.id : avant!.par, acces: regle ? acces : avant!.acces, maj_le: new Date().toISOString() }] : [])]
      if (!liste.length) f.partages = (f.partages ?? []).filter((p) => p.membre !== membre || p.contacts.length > 0 || p.quoi.some((k) => k !== 'habitudes'))
        .map((p) => (p.membre === membre ? { ...p, quoi: p.quoi.filter((k) => k !== 'habitudes') } : p))
      save()
    },
    // La fiche confiée à quelqu'un : partage.html la relit sur cet appareil (lib/partages.ts)
    async partages(fid) {
      return (fam(fid).partages ?? []).filter((p) => Date.parse(p.fin) > Date.now() - 30 * 864e5).map(({ jeton: _, code: __, appareil: ___, journal: ____, ...p }) => p)
    },
    async partagerFiche(id, membre, s) {
      const f = Object.values(db.families).find((x) => x.members.some((m) => m.id === membre))
      const fiche = f?.allergies?.find((x) => x.membre === membre)
      if (!f || (!fiche && (s.contacts.length > 0 || s.quoi.some((k) => k !== 'habitudes'))) || (!fiche && !f.habitudes?.some((x) => x.membre === membre))) throw new Error('FICHE_VIDE')
      const { nouveau, ...x } = s
      const avant = f.partages?.find((p) => p.id === id)
      const neuf = !avant || nouveau ? aleaPartage() : null
      // un nouveau code : le lien déjà envoyé ne change pas
      const cles = neuf && avant && nouveau === 'code' ? { code: neuf.code } : neuf
      const p: PartageDemo = { ...(avant ?? { id: uid(), membre, par: myId(f), cree: new Date().toISOString(), ouvert_le: null, vu_le: null, bloque: false, annonce: false, signale: null, signale_le: null, essais: 0, appareil: null, jeton: '', code: '' }), ...x, ...(cles ? { ...cles, essais: 0, bloque: false, appareil: null, annonce: false, ouvert_le: null, vu_le: null } : {}) }
      f.partages = [...(f.partages ?? []).filter((y) => y.id !== p.id), noter(avant ?? null, p)]
      save()
      return { id: p.id, ...(cles ?? {}) }
    },
    async retirerPartage(id) {
      for (const f of Object.values(db.families)) f.partages = (f.partages ?? []).filter((p) => p.id !== id)
      save()
    },
    async suspendrePartage(id, oui) {
      for (const f of Object.values(db.families)) f.partages = (f.partages ?? []).map((p) => (p.id === id ? noter(p, { ...p, pause: oui }) : p))
      save()
    },
    async historiquePartage(id) {
      return [...(Object.values(db.families).flatMap((f) => f.partages ?? []).find((p) => p.id === id)?.journal ?? [])].reverse()
    },
    async partagesVus(membre, correction) {
      for (const f of Object.values(db.families)) for (const p of f.partages ?? []) {
        if (p.membre !== membre) continue
        if (!correction) p.annonce = false
        else if (p.id === correction) (p.signale = null, p.signale_le = null)
      }
      save()
    },
    // Les menus de la semaine : sur l'appareil.
    async menus(fid, du, au) {
      return (fam(fid).menus ?? []).filter((m) => m.jour >= du && m.jour <= au).map((m) => ({ ...m })).sort((a, b) => a.jour.localeCompare(b.jour) || a.ordre - b.ordre)
    },
    async poserMenus(fid, plats) {
      const f = fam(fid)
      f.menus = [...(f.menus ?? []).filter((m) => !plats.some((p) => p.id === m.id)), ...plats.map((p) => ({ ...p, family_id: fid, added_by: myId(f) }))]
      save()
    },
    async changerMenu(fid, id, o) {
      const f = fam(fid)
      f.menus = (f.menus ?? []).map((m) => (m.id === id ? { ...m, ...o } : m))
      save()
    },
    async retirerMenus(fid, ids) {
      const f = fam(fid)
      f.menus = (f.menus ?? []).filter((m) => !ids.includes(m.id))
      save()
    },
    ecouterMenus() {
      return () => undefined
    },
    // Le budget, sur l'appareil : les mêmes droits que la base (20261226203000_budget.sql).
    async budget(fid, depuis) {
      const f = budgetDemo(fid), moi = myId(f), b = f.budget ?? null, voit = voitBudget(b, moi), env = (f.enveloppes ?? []).filter((e) => voitBudget(e, moi))
      return {
        autres: env.map((e) => ({ ...e, regle: regleBudget(e, moi), voient: f.members.filter((m) => m.user_id && voitBudget(e, m.id)).map((m) => m.id), total: (f.depenses ?? []).reduce((s, d) => s + (d.enveloppe === e.id && !d.prive ? d.total : 0), 0) })),
        ouvert: !!b, voient: f.members.filter((m) => m.user_id && voitBudget(b, m.id)).map((m) => m.id), budget: voit && b ? { ...b, acces: { ...b.acces }, regle: regleBudget(b, moi) } : null,
        depenses: (f.depenses ?? []).filter((d) => { const e = env.find((x) => x.id === d.enveloppe); return d.enveloppe ? !!e && (d.jour >= depuis || (!e.mensuel && !e.range)) && depenseVisible(d, true, moi) : d.jour >= depuis && depenseVisible(d, voit, moi) }).map(({ serie, ...d }) => ({ ...d, mensuel: !!serie && !!f.mensuelles?.some((m) => m.id === serie) })).sort((a, z) => z.jour.localeCompare(a.jour) || z.le.localeCompare(a.le)),
      }
    },
    async noterDepense(fid, d) {
      const f = budgetDemo(fid), moi = myId(f), avant = f.depenses?.find((x) => x.id === d.id), dans = d.enveloppe ?? null, source = avant?.enveloppe ? f.enveloppes?.find((x) => x.id === avant.enveloppe) : f.budget, voit = voitBudget(source, moi)
      if (dans && !voitBudget(f.enveloppes?.find((x) => x.id === dans), moi)) throw new Error('Non autorisé')
      if (avant && (avant.enveloppe ?? null) !== dans && !peutRetirer(avant, regleBudget(source, moi), moi)) throw new Error('Non autorisé')
      if (avant && (!peutCorriger(avant, voit, moi) || (d.prive && avant.par !== moi))) throw new Error('Non autorisé')
      if (!avant && !f.budget && !d.prive && !dans && f.members.find((m) => m.id === moi)?.role === 'responsable') f.budget = { repere: null, par: moi, acces: { visibilite: 'prive', visible_par: [] } }
      const mois = d.jour.slice(0, 7), m = f.mensuelles?.find((x) => x.id === avant?.serie), par = avant ? avant.par : moi
      let serie = m?.id
      if (!d.mensuel) (f.mensuelles = f.mensuelles?.filter((x) => x !== m), serie = undefined)
      else if (!m) f.mensuelles = [...(f.mensuelles ?? []), { id: (serie = uid()), ou: d.ou, total: d.total, poste: d.poste, prive: d.prive, enveloppe: dans, jour: Number(d.jour.slice(8)), par, dernier: mois }]
      else if (avant!.jour.slice(0, 7) >= m.dernier) Object.assign(m, { ou: d.ou, total: d.total, poste: d.poste, prive: d.prive, enveloppe: dans, jour: Number(d.jour.slice(8)), dernier: mois > m.dernier ? mois : m.dernier })
      f.depenses = [...(f.depenses ?? []).filter((x) => x.id !== d.id), { ...d, serie, par, modif: avant && par !== moi ? moi : null, le: avant?.le ?? new Date().toISOString() }]
      save()
    },
    async retirerDepense(fid, id, suite) {
      const f = budgetDemo(fid), moi = myId(f), d = f.depenses?.find((x) => x.id === id)
      if (!d) return
      if (!peutRetirer(d, regleBudget(d.enveloppe ? f.enveloppes?.find((x) => x.id === d.enveloppe) : f.budget, moi), moi)) throw new Error('Non autorisé')
      if (suite) f.mensuelles = f.mensuelles?.filter((m) => m.id !== d.serie)
      f.depenses = f.depenses!.filter((x) => x.id !== id)
      save()
    },
    async reglerRepere(fid, repere) {
      const f = budgetDemo(fid)
      if (!f.budget || !voitBudget(f.budget, myId(f))) throw new Error('Non autorisé')
      f.budget = { ...f.budget, repere }
      save()
    },
    async reglerAccesBudget(fid, a) {
      const f = budgetDemo(fid), moi = myId(f)
      if (!f.budget || !regleBudget(f.budget, moi)) throw new Error('Non autorisé')
      const avec = a.visibilite === 'selection' ? f.members.filter((m) => m.user_id && m.id !== moi && a.visible_par.includes(m.id)).map((m) => m.id) : []
      f.budget = { ...f.budget, par: f.budget.par ?? moi, acces: a.visibilite === 'selection' && !avec.length ? { visibilite: 'prive', visible_par: [] } : { visibilite: a.visibilite, visible_par: avec } }
      save()
    },
    async garderEnveloppe(fid, x) {
      const f = budgetDemo(fid), moi = myId(f), e = f.enveloppes?.find((y) => y.id === x.id), nom = x.nom.trim().slice(0, NOM_MAX)
      if (!nom) throw new Error('NOM_INVALIDE')
      if (e && (!voitBudget(e, moi) || (x.acces && !regleBudget(e, moi)))) throw new Error('Non autorisé')
      const par = e ? e.par ?? (x.acces ? moi : null) : moi, avec = x.acces?.visibilite === 'selection' ? f.members.filter((m) => m.user_id && m.id !== par && x.acces!.visible_par.includes(m.id)).map((m) => m.id) : []
      const acces: Acces = !x.acces ? e?.acces ?? { visibilite: 'prive', visible_par: [] } : x.acces.visibilite === 'selection' && !avec.length ? { visibilite: 'prive', visible_par: [] } : { visibilite: x.acces.visibilite, visible_par: avec }
      const neuf: EnveloppeGardee = { id: x.id, nom, image: x.image, montant: x.montant, mensuel: x.mensuel, par, acces, range: e?.range ?? null }
      f.enveloppes = e ? f.enveloppes!.map((y) => (y === e ? neuf : y)) : [...(f.enveloppes ?? []), neuf]
      save()
    },
    async rangerEnveloppe(fid, id, ranger) {
      const f = budgetDemo(fid), e = f.enveloppes?.find((x) => x.id === id)
      if (!e) return
      if (!voitBudget(e, myId(f))) throw new Error('Non autorisé')
      e.range = ranger ? e.range ?? new Date().toISOString() : null
      if (ranger) f.mensuelles = f.mensuelles?.filter((m) => m.enveloppe !== id)
      save()
    },
    async supprimerEnveloppe(fid, id) {
      const f = budgetDemo(fid), moi = myId(f), e = f.enveloppes?.find((x) => x.id === id)
      if (!e) return
      if (!regleBudget(e, moi)) throw new Error('Non autorisé')
      // (ce que les autres y gardent pour eux seuls leur reste)
      f.depenses = f.depenses?.flatMap((d) => (d.enveloppe !== id ? [d] : d.prive && d.par !== moi ? [{ ...d, enveloppe: null }] : []))
      f.mensuelles = f.mensuelles?.flatMap((m) => (m.enveloppe !== id ? [m] : m.prive && m.par !== moi ? [{ ...m, enveloppe: null }] : []))
      f.enveloppes = f.enveloppes!.filter((x) => x !== e)
      save()
    },
    ecouterBudget() {
      return () => undefined
    },

    async start() {
      return db.userId
    },
    async circles() {
      return Object.values(db.families).map((f) => ({ family: f.family, me: f.members.find((m) => m.user_id === db.userId)! }))
    },
    async createFamily(i) {
      if (Object.values(db.families).some((f) => f.family.created_by === db.userId && f.family.plan === 'free')) throw new Error('LIMITE_MAISONS')
      if (i.compagnon && (!SPECIES.some(s => s.key === i.compagnon!.species) || !i.compagnon.name.trim())) throw new Error('PRENOM_VIDE')
      const id = seed(i.name, i.houseType, i)
      if (i.compagnon) {
        const f = fam(id)
        f.pet = activerCompagnon(null, i.compagnon.species, i.compagnon.name, new Date().toISOString())
        f.family.pet_adopted_once = true
      }
      save()
      return id
    },
    // Démo : DEMO42 ouvre une maison ; VKPRES et VKPASS montrent une maison complète et un code trop vieux.
    async apercuInvitation(code) {
      const c = code.trim().toUpperCase()
      if (c === 'VKPASS') return { etat: 'expire' }
      if (c !== 'DEMO42' && c !== 'VKPRES') return { etat: 'inconnu' }
      return { etat: c === 'VKPRES' ? 'pleine' : 'ouverte', nom: 'des Tilleuls', maison: 'chalet', personnes: c === 'VKPRES' ? 5 : 3, proches: ['Papa', 'Mamie Jo'].map((n, i) => ({ avatar: DEMO_LOOKS[n] ?? 'panda', color: ['ciel', 'rose'][i] })), compagnon: { espece: 'lapin', nom: 'Flocon' } }
    },
    // Démo : la demande part, puis Papa (responsable fictif) l'accepte quelques secondes plus tard.
    async joinFamily(i) {
      if (i.code.trim().toUpperCase() !== 'DEMO42') throw new Error('CODE_INCONNU')
      const existing = Object.values(db.families)[0]
      if (existing && existing.members.filter((m) => m.user_id).length >= PLAN_LIMITS[existing.family.plan]) throw new Error('FAMILLE_PLEINE')
      const req: Pending = {
        id: uid(), family_id: uid(), family_name: 'des Tilleuls', house_type: 'chalet', status: 'attente', created_at: new Date().toISOString(),
        profile: { displayName: i.displayName, avatar: i.avatar, color: i.color },
      }
      db.pending = [...(db.pending ?? []), req]
      save()
      acceptLater(req)
      return req.family_id
    },
    async myRequests() {
      return (db.pending ?? []).map(({ profile: p, ...r }) => ({ ...r, moi: { display_name: p.displayName, avatar: p.avatar, color: p.color } }))
    },
    async cancelRequest(id) {
      db.pending = (db.pending ?? []).filter((r) => r.id !== id)
      save()
    },
    // (la démo : le premier part, les suivants attendent)
    async rappelerDemande(id) {
      if (rappelees.has(id)) return 'trop-tot'
      rappelees.add(id)
      return 'envoye'
    },
    async previentAcceptation() {
      return null
    },
    async answerRequest(id, accept) {
      for (const f of Object.values(db.families)) {
        const r = f.requests.find((x) => x.id === id)
        if (!r) continue
        if (f.members.find((m) => m.user_id === db.userId)?.role !== 'responsable') throw new Error('PAS_RESPONSABLE')
        if (accept) {
          if (f.members.filter((m) => m.user_id).length >= PLAN_LIMITS[f.family.plan]) throw new Error('FAMILLE_PLEINE')
          f.members.push({
            id: uid(), family_id: f.family.id, user_id: r.user_id, display_name: r.display_name, avatar: r.avatar, color: r.color,
            mood: null, mood_note: null, mood_at: null, joined_at: new Date().toISOString(), role: 'membre',
          })
        }
        noterDemande(f, r, accept ? 'acceptee' : 'refusee')
        f.requests = f.requests.filter((x) => x.id !== id)
        save()
        return
      }
      throw new Error('DEMANDE_INCONNUE')
    },
    async refuserEtProteger(id, o) {
      for (const f of Object.values(db.families)) {
        const r = f.requests.find((x) => x.id === id)
        if (!r) continue
        if (o.bloquer) f.bloquees = [{ id: uid(), display_name: r.display_name, avatar: r.avatar, color: r.color, bloque_par: moiDe(f), created_at: new Date().toISOString() }, ...(f.bloquees ?? [])]
        noterDemande(f, r, o.bloquer ? 'bloquee' : 'refusee')
        f.requests = f.requests.filter((x) => x.id !== id)
        if (o.nouveauCode) {
          f.family.invite_code = newCode()
          f.family.invite_expires_at = inWeek()
        }
        save()
        return o.nouveauCode ? f.family.invite_code : null
      }
      throw new Error('DEMANDE_INCONNUE')
    },
    async personnesBloquees(fid) {
      return [...(fam(fid).bloquees ?? [])]
    },
    async debloquerPersonne(id) {
      for (const f of Object.values(db.families)) f.bloquees = (f.bloquees ?? []).filter((x) => x.id !== id)
      save()
    },
    async historiqueDemandes(fid) {
      return [...(fam(fid).demandesPassees ?? [])]
    },
    async reglerAcces(fid, r) {
      Object.assign(fam(fid).family, r)
      save()
    },
    async renewInvite(fid) {
      const f = fam(fid)
      f.family.invite_code = newCode()
      f.family.invite_expires_at = inWeek()
      save()
    },
    async setRole(memberId, role) {
      const f = famOfMember(memberId)
      const m = f.members.find((x) => x.id === memberId)!
      if (role === 'membre' && m.role === 'responsable' && f.members.filter((x) => x.role === 'responsable').length <= 1) throw new Error('DERNIER_RESPONSABLE')
      m.role = role
      save()
    },
    async addChild(fid, i) {
      const f = fam(fid)
      if (f.members.filter((m) => !m.user_id).length >= 10) throw new Error('TROP_D_ENFANTS')
      const me = f.members.find((m) => m.user_id === db.userId)!
      f.members.push({
        id: uid(), family_id: fid, user_id: null, managed_by: me.id, display_name: i.displayName.trim(), avatar: i.avatar, color: i.color,
        mood: null, mood_note: null, mood_at: null, joined_at: new Date().toISOString(), role: 'membre',
      })
      save()
    },
    async removeMember(memberId) {
      const f = famOfMember(memberId)
      const m = f.members.find((x) => x.id === memberId)!
      if (m.user_id === db.userId) throw new Error('UTILISE_QUITTER')
      const me = f.members.find((x) => x.user_id === db.userId)!
      if (me.role !== 'responsable' && !(m.user_id === null && m.managed_by === me.id)) throw new Error('PAS_RESPONSABLE')
      f.members = f.members.filter((x) => x.id !== memberId)
      f.folderMembers = f.folderMembers.filter((x) => x.member_id !== memberId)
      save()
    },
    async retirerEtBloquer(memberId, nouveauCode) {
      const f = famOfMember(memberId), m = f.members.find((x) => x.id === memberId)!
      if (m.user_id === db.userId) throw new Error('UTILISE_QUITTER')
      if (f.members.find((x) => x.user_id === db.userId)?.role !== 'responsable') throw new Error('PAS_RESPONSABLE')
      if (!m.user_id) throw new Error('BLOCAGE_SANS_COMPTE')
      if (m.user_id === f.family.created_by) throw new Error('BLOCAGE_CREATEUR')
      f.bloquees = [{ id: uid(), display_name: m.display_name, avatar: m.avatar, color: m.color, bloque_par: moiDe(f), created_at: new Date().toISOString() }, ...(f.bloquees ?? [])]
      f.members = f.members.filter((x) => x.id !== memberId)
      f.folderMembers = f.folderMembers.filter((x) => x.member_id !== memberId)
      if (nouveauCode) {
        f.family.invite_code = newCode()
        f.family.invite_expires_at = inWeek()
      }
      save()
      return nouveauCode ? f.family.invite_code : null
    },
    async load(fid) {
      const f = fam(fid)
      const me = f.members.find((m) => m.user_id === db.userId)
      if (!me) throw new Error('PAS_MEMBRE')
      const day = todayKey()
      dailyMoods(f)
      checkGarden(f)
      demoCare(f, me.id)
      for (const g of f.games) botTurn(f, g)
      pd.bots(f)
      pd.motProche(f)
      demoAdvent(f, me.id)
      for (const d of f.folders.filter(d => d.parent_id)) {
        const inherited = f.folderMembers.filter(m => m.folder_id === d.root_id)
        for (const m of inherited) if (!f.folderMembers.some(x => x.folder_id === d.id && x.member_id === m.member_id)) f.folderMembers.push({...m,folder_id:d.id})
        d.parent_id = null; d.root_id = d.id
        for (const item of f.folderItems.filter(i => i.folder_id === d.id)) item.root_id = d.id
      }
      // tout le monde dans la famille voit tous les albums (Elisa, 28 nov.), sauf ceux réservés à certains (15 déc.)
      const mine = { has: (id: string) => {
        const d = f.folders.find((x) => x.id === id)
        return !d?.reserve || d.owner_id === me.id || f.folderMembers.some((x) => x.folder_id === id && x.member_id === me.id)
      } }
      // plus de corbeille (Elisa, 19 déc. : « il n'y aura pas les trucs de 30 jours conservés ») : ce qui y était encore
      // part pour de bon
      const perime = (x: { deleted_at?: string | null }) => !!x.deleted_at
      if ([...f.moments, ...f.folders, ...f.folderItems].some(perime)) {
        const albums = new Set(f.folders.filter(perime).map((d) => d.id))
        f.moments = f.moments.filter((m) => !perime(m))
        f.folderItems = f.folderItems.filter((i) => !perime(i) && !albums.has(i.root_id))
        f.folders = f.folders.filter((d) => !albums.has(d.root_id))
        f.folderMembers = f.folderMembers.filter((x) => f.folders.some((d) => d.id === x.folder_id))
        save()
      }
      const albumsJetes = new Set(f.folders.filter((d) => d.deleted_at).map((d) => d.id))
      const vivant = (d: { deleted_at?: string | null; root_id: string }) => !d.deleted_at && !albumsJetes.has(d.root_id)
      const aMoi = (x: { deleted_at?: string | null; deleted_by?: string | null }) => !!x.deleted_at && x.deleted_by === me.id
      const avecUrl = (m: Moment) => ({ ...m, image_url: m.image_path, audio_url: m.audio_path ?? null, video_url: m.video_path ?? null, poster_url: m.poster_path ?? null, ...(m.photos?.length ? { photo_urls: m.photos } : {}) })
      return structuredClone({
        ...f,
        journalHumeurs: undefined,
        me,
        requests: me.role === 'responsable' ? f.requests.filter((r) => r.status === 'attente') : [],
        weekly: { counts: weeklyCounts(f), claimed: f.weeklyClaims?.[weekKey()] ?? null },
        weeklyClaims: undefined,
        answers: f.answers.filter((a) => a.day === day).map((a) => ({ ...a, photo_url: a.photo_path ?? null })),
        events: f.events.filter(e => evenementVisible(e, me.id)).map(auVraiJour),
        coursDemo: undefined,
        // les tâches privées des autres, ou partagées sans moi, n'arrivent pas
        items: f.items.filter((i) => tacheVisible(i, me.id)),
        cares: f.cares.filter((c) => c.day >= daysAgoKey(6)),
        houseSince: { ...f.houseSince, ...(f.pet ? { compagnon: f.pet.adopted_at } : {}) },
        pet: f.pet,
        moments: f.moments.filter((m) => !m.deleted_at).map(avecUrl),
        drawings: f.drawings.filter((d) => !d.to_member || d.to_member === me.id || d.from_member === me.id).slice(0, 30).map((d) => ({ ...d, photo_url: d.photo_path ?? null })),
        folders: f.folders.filter((d) => mine.has(d.root_id) && vivant(d)).map((d) => ({ ...d, cover_url: d.cover_path })),
        folderMembers: f.folderMembers.filter((x) => mine.has(x.folder_id)),
        folderItems: f.folderItems.filter((i) => mine.has(i.root_id) && vivant(i)).map((i) => ({ ...i, image_url: i.image_path, media_url: i.media_path ?? null })),
        jetes: {
          moments: f.moments.filter(aMoi).map(avecUrl),
          folders: f.folders.filter((d) => aMoi(d) && mine.has(d.root_id)).map((d) => {
            const l = f.folderItems.filter((i) => !i.deleted_at && (i.folder_id === d.id || i.root_id === d.id))
            return { ...d, cover_url: d.cover_path, contenu: { photos: l.filter((i) => i.kind === 'photo').length, videos: l.filter((i) => i.kind === 'video').length, notes: l.filter((i) => i.kind === 'note' || i.kind === 'dessin').length } }
          }),
          folderItems: f.folderItems.filter((i) => aMoi(i) && mine.has(i.root_id)).map((i) => ({ ...i, image_url: i.image_path, media_url: i.media_path ?? null })),
        },
        dossiersDemo: undefined,
        commentairesDemo: undefined,
        decks: undefined,
        jeuxDemo: undefined,
        games: f.games
          // le memory photos est retiré (21 déc.) : ses anciennes parties ne sont plus montrées
          .filter((g) => jeuConnu(g) && (g.status === 'en_cours' || Date.now() - new Date(g.updated_at).getTime() < 7 * 86400000)),
        parties: sansDoublons(f.parties)
          .filter((p) => p.status === 'en_cours' || Date.now() - new Date(p.updated_at).getTime() < 7 * 86400000)
          .map((p) => ({ ...p, photos: p.kind === 'annee' ? (p.state as AnneeState).photos : undefined })),
        caches: undefined,
        motDemo: undefined,
        mot: pd.motMaison(f),
        motLangue: { langue: pd.motLangue() },
        aventDemo: undefined,
        flags: { avent: demoFlag() },
        advent: f.advent ?? [],
        positions: [],
        commentaires: true,
        videos: true,
        photos: true,
        defiHorsFil: true,
        reponsesVivantes: true,
        modifiables: true,
        corbeille: false,
        endroits: f.endroits ?? [],
        endroitsPartages: true,
        numerosPartages: true,
      })
    },
    subscribe(_fid, onChange) {
      listeners.add(onChange)
      return () => void listeners.delete(onChange)
    },
    async mesHumeurs(membre, debut, fin) {
      const f = famOfMember(membre)
      if (myId(f) !== membre) return []
      return structuredClone((f.journalHumeurs?.[membre] ?? []).filter(x => x.jour >= debut && x.jour < fin))
    },
    async humeurPassee(membre, jour, humeur, note) {
      const f = famOfMember(membre)
      if (myId(f) !== membre || jour >= todayKey()) throw new Error('HUMEUR_DATE')
      garderHumeur(f, membre, jour, humeur, note)
      save()
    },
    async setMood(memberId, mood, note) {
      const f = famOfMember(memberId)
      const m = f.members.find((x) => x.id === memberId)!
      if (myId(f) === memberId) garderHumeur(f, memberId, todayKey(), mood, note)
      m.mood = mood
      m.mood_note = mood ? note : null
      m.mood_at = new Date().toISOString()
      if (mood) award(f, memberId, 'humeur', 1, 1)
      save()
    },
    async updateMember(memberId, patch) {
      Object.assign(famOfMember(memberId).members.find((x) => x.id === memberId)!, patch)
      save()
    },
    async enregistrerNumero(memberId, numero) {
      famOfMember(memberId).members.find((x) => x.id === memberId)!.telephone = numeroPropre(numero)
      save()
    },
    // (la démo n'a pas de compte : la date reste sur ce téléphone, dans naissance.ts)
    async naissanceGardee() {
      return null
    },
    async garderNaissance() {},
    async reglerFuseau(fid, fuseau, trouve = false, avant = null) {
      const f = fam(fid)
      if (f.members.find((m) => m.id === myId(f))?.role !== 'responsable') { if (trouve) return; throw new Error('Non autorisé') }
      if ((trouve && f.family.fuseau) || f.family.fuseau === fuseau) return
      if (f.family.fuseau && avant !== f.family.fuseau) throw new Error('CONFIRMER')
      f.family.fuseau = fuseau
      save()
    },
    async reglerDevise(fid, devise, { detectee, de, taux, rond } = {}) {
      const f = budgetDemo(fid), avant = f.family.devise ?? null, u = rond ? 100 : 1
      if (!/^[A-Z]{3}$/.test(devise)) throw new Error('Monnaie inconnue')
      if (f.members.find((m) => m.id === myId(f))?.role !== 'responsable') { if (detectee) return; throw new Error('Non autorisé') }
      if (avant === devise || (detectee && avant)) return
      if (taux) {
        if (avant && avant !== de) throw new Error('La monnaie vient de changer')
        const c = (x: number) => Math.round((x * taux) / u) * u, plein = (x: number) => Math.sign(x) * Math.max(u, c(Math.abs(x)))
        f.depenses = f.depenses?.map((d) => ({ ...d, total: plein(d.total), articles: d.articles.map((x) => ({ ...x, p: c(x.p) })) }))
        f.mensuelles = f.mensuelles?.map((m) => ({ ...m, total: plein(m.total) }))
        if (f.budget?.repere) f.budget = { ...f.budget, repere: Math.max(100, Math.round((f.budget.repere * taux) / 100) * 100) }
        f.enveloppes = f.enveloppes?.map((e) => (e.montant ? { ...e, montant: Math.max(100, Math.round((e.montant * taux) / 100) * 100) } : e))
      }
      f.family = { ...f.family, devise }
      save()
    },
    async updateFamily(familyId, patch) {
      if (patch.house_photo_ids && patch.house_photo_ids.length > 6) throw new Error('La maison peut afficher 6 photos maximum.')
      const family = fam(familyId).family
      const before = {...family}
      Object.assign(family,patch)
      if (!save(false)) {Object.assign(family,before); if(before.house_photo_ids === undefined) delete family.house_photo_ids; throw new Error('STOCKAGE_PLEIN')}
    },
    async deleteAccount() {
      localStorage.removeItem(KEY)
    },

    async leave(memberId) {
      delete db.families[famOfMember(memberId).family.id]
      save()
    },
    async attachHouseMemory(fid, memberId, m) {
      const f = fam(fid)
      const image = await blobToDataUrl(m.blob)
      const before = f.family.house_photo_ids
      if (JSON.stringify(before ?? null) !== JSON.stringify(m.attendu)) throw new Error('La corde a changé. Réessaie.')
      if (m.places.length > 5 || !m.places.includes(`m:${m.id}`)) throw new Error('La corde est pleine.')
      const moment: Moment = { id: m.id, family_id: fid, member_id: memberId, image_path: image, body: null, challenge: null, hors_fil: !m.partager, created_at: new Date().toISOString() }
      f.moments.unshift(moment)
      f.family.house_photo_ids = m.places
      if (!save(false)) {
        f.moments = f.moments.filter(x => x.id !== m.id)
        if (before === undefined) delete f.family.house_photo_ids
        else f.family.house_photo_ids = before
        throw new Error('STOCKAGE_PLEIN')
      }
    },
    async postMoment(fid, memberId, m) {
      const f = fam(fid)
      const moment: Moment = {
        id: uid(), family_id: fid, member_id: memberId, image_path: m.blob ? await blobToDataUrl(m.blob) : null,
        body: m.body?.trim() || null, apercu_lien_masque: m.apercuLienMasque ?? null, apercu_lien: m.apercuLien ?? null, challenge: m.challenge ?? null, created_at: new Date().toISOString(),
        audio_path: m.audio ? await blobToDataUrl(m.audio.blob) : null, duree: m.audio ? Math.round(m.audio.duree) : null, ondes: m.audio?.ondes ?? null,
        sticker: m.sticker ?? null, poll_options: m.pollOptions ?? null, reply_to: m.replyTo ?? null,
        // la démo garde la vidéo le temps de la session (trop lourde pour le stockage du navigateur), et son affiche
        ...(m.video ? { video_path: URL.createObjectURL(m.video.blob), poster_path: m.video.affiche ? await blobToDataUrl(m.video.affiche) : null, duree: Math.round(m.video.duree) } : {}),
        // (la démo les réduit : elles vivent dans le stockage du navigateur)
        ...(m.horsFil && m.challenge ? { hors_fil: true } : {}),
        ...(m.widget && m.blob ? { widget: true } : {}),
        ...(m.blob && m.photos?.length ? { photos: await Promise.all(m.photos.slice(0, 9).map(async (b) => blobToDataUrl(await compressImage(b, 1024, 0.72)))) } : {}),
      }
      // un commentaire répond à une publication, une réponse à un commentaire (un seul étage, comme dans la base)
      if (m.replyTo) {
        const cible = f.moments.find((x) => x.id === m.replyTo)
        const ok = !!cible && (!cible.reply_to || f.moments.some((x) => x.id === cible.reply_to && !x.reply_to))
        if (!ok) throw new Error('COMMENTAIRE_INVALIDE')
        // le message précis auquel on répond : une réponse du même fil (comme dans la base), sinon rien
        if (m.vise && m.vise !== m.replyTo && f.moments.some((x) => x.id === m.vise && x.reply_to === m.replyTo)) moment.vise = m.vise
      }
      f.moments.unshift(moment)
      award(f, memberId, 'moment', 3, 5)
      // une publication : un proche la commente ; un commentaire : parfois, on lui répond
      if (m.replyTo) {
        if (Math.random() < 0.5) repondre(fid, 'texte', m.replyTo)
      } else if (!m.pollOptions) repondre(fid, m.video ? 'video' : m.audio ? 'vocal' : m.blob ? 'photo' : m.sticker ? 'sticker' : 'texte', moment.id)
      else {
        // un sondage : les proches de la démo votent, l'un après l'autre
        const votants = f.members.filter((x) => x.user_id && x.user_id !== db.userId), n = m.pollOptions.length, plusieurs = !!lireTournee(moment.body, 'fr')
        votants.forEach((v, k) => {
          window.setTimeout(() => {
            f.pollVotes = f.pollVotes.filter((x) => !(x.moment_id === moment.id && x.member_id === v.id))
            const i = Math.floor(Math.random() * n), choix = k % 2 ? [i] : [i, (i + 1) % n].sort((a, b) => a - b)
            f.pollVotes.push({ moment_id: moment.id, member_id: v.id, family_id: fid, option_index: i, ...(plusieurs ? { choix, option_index: choix[0] } : {}) })
            save()
          }, 2200 + k * 1700)
        })
      }
      // Un proche réagit à la photo, comme dans une vraie famille.
      const other = f.members.find((x) => x.user_id !== db.userId)
      if (other && !m.sticker && !m.pollOptions && !m.replyTo) {
        window.setTimeout(() => {
          f.reactions.push({ moment_id: moment.id, member_id: other.id, emoji: 'amour' })
          save()
        }, 3500)
      }
      save()
    },
    ecrit() {
      /* en démo, personne d'autre ne lit ce que tu tapes */
    },
    onEcrit(_fid, me, cb) {
      const f = (e: { m: string; quoi: Ecrit | null }) => e.m !== me && cb(e)
      ecrivains.add(f)
      return () => void ecrivains.delete(f)
    },
    async votePoll(moment, memberId, choix) {
      const f = fam(moment.family_id)
      const n = f.moments.find((m) => m.id === moment.id)?.poll_options?.length ?? 0, liste = typeof choix === 'number' ? [choix] : [...choix]
      if (!n || liste.some((i) => !(i >= 0 && i < n)) || !f.members.some((m) => m.id === memberId)) throw new Error('SONDAGE_INVALIDE')
      const avant = f.pollVotes.find((v) => v.moment_id === moment.id && v.member_id === memberId)
      f.pollVotes = f.pollVotes.filter((v) => v !== avant)
      if (liste.length || avant) f.pollVotes.push({ moment_id: moment.id, member_id: memberId, family_id: moment.family_id, option_index: liste[0] ?? avant!.option_index, ...(typeof choix === 'number' ? {} : { choix: liste }) })
      save()
    },
    async jeter(table, id) {
      const at = new Date().toISOString()
      for (const f of Object.values(db.families)) {
        const me = f.members.find((x) => x.user_id === db.userId)
        const l: { id: string; deleted_at?: string | null; deleted_by?: string | null }[] = table === 'moments' ? f.moments : table === 'folders' ? f.folders : f.folderItems
        const x = l.find((y) => y.id === id && !y.deleted_at) as ({ id: string; deleted_at?: string | null; deleted_by?: string | null; member_id?: string; author_id?: string | null; owner_id?: string | null } | undefined)
        const chef = f.family.created_by === db.userId
        const auteur = table === 'moments' ? x?.member_id : table === 'folder_items' ? x?.author_id : x?.owner_id
        if (x && me && !chef && auteur !== me.id && table !== 'folders') throw new Error('CORBEILLE_REFUSEE')
        if (x && me) {
          x.deleted_at = at
          x.deleted_by = me.id
          save()
          return
        }
      }
      throw new Error('CORBEILLE_REFUSEE')
    },
    async restaurer(table, id) {
      for (const f of Object.values(db.families)) {
        const l: { id: string; deleted_at?: string | null; deleted_by?: string | null }[] = table === 'moments' ? f.moments : table === 'folders' ? f.folders : f.folderItems
        const x = l.find((y) => y.id === id && y.deleted_at)
        if (x) {
          x.deleted_at = null
          x.deleted_by = null
          save()
          return
        }
      }
      throw new Error('CORBEILLE_REFUSEE')
    },
    async modifierCommentaire(moment, body) {
      const f = fam(moment.family_id)
      const t = body.trim().slice(0, 1000)
      if (!t) throw new Error('COMMENTAIRE_VIDE')
      // comme dans la base : un commentaire ou une réponse, et seulement le sien
      const m = f.moments.find((x) => x.id === moment.id)
      if (!m || !m.reply_to || m.member_id !== myId(f)) throw new Error('MODIFICATION_REFUSEE')
      m.body = t
      m.modifie_le = new Date().toISOString()
      save()
    },
    async deleteMoment(moment) {
      const f = fam(moment.family_id)
      // son auteur, ou la personne qui a créé la maison
      if (moment.member_id !== myId(f) && f.family.created_by !== db.userId) throw new Error('SUPPRESSION_REFUSEE')
      // la publication part avec ses commentaires (comme dans la base : on delete cascade)
      const coms = f.moments.filter((m) => m.reply_to === moment.id).map((m) => m.id)
      const partis = new Set([moment.id, ...coms, ...f.moments.filter((m) => !!m.reply_to && coms.includes(m.reply_to)).map((m) => m.id)])
      f.moments = f.moments.filter((m) => !partis.has(m.id))
      f.reactions = f.reactions.filter((r) => !partis.has(r.moment_id))
      f.pollVotes = f.pollVotes.filter((v) => v.moment_id !== moment.id)
      save()
    },
    async createFolder(fid, x) {
      if (x.parentId) throw new Error('Les dossiers imbriqués ne sont plus disponibles.')
      const f = fam(fid)
      const me = myId(f)
      const parent = x.parentId ? f.folders.find((d) => d.id === x.parentId) : undefined
      if (x.parentId && !parent) throw new Error('DOSSIER_INCONNU')
      const id = uid()
      const now = new Date().toISOString()
      f.folders.push({ id, family_id: fid, parent_id: parent?.id ?? null, root_id: parent?.root_id ?? id, owner_id: me, name: x.name.trim(), cover_path: null, reserve: !!x.reserve, description: null, created_at: now, updated_at: now })
      if (!parent) {
        const ids = new Set([me, ...(x.memberIds ?? []).filter((m) => f.members.some((y) => y.id === m))])
        for (const m of ids) f.folderMembers.push({ folder_id: id, member_id: m })
      }
      save()
      return id
    },
    async renameFolder(id, name) {
      folderById(id).d.name = name.trim()
      save()
    },
    async decrireAlbum(id, description) {
      folderById(id).d.description = description
      save()
    },
    async albumsDecrits() {
      return true
    },
    async setFolderCover(folder, cover) {
      const { d } = folderById(folder.id)
      const before = d.cover_path
      d.cover_path = cover === null ? null : 'blob' in cover ? await photo(cover.blob) : cover.path
      if (!save()) {
        d.cover_path = before
        save()
        throw new Error('STOCKAGE_PLEIN')
      }
    },
    async lierAlbum(id, eventId) {
      const { f, d } = folderById(id)
      if (eventId && !f.events.some((e) => e.id === eventId)) throw new Error('EVENEMENT_AILLEURS')
      d.event_id = eventId
      save()
    },
    async reglerAccesAlbum(id, a) {
      const { f, d } = folderById(id)
      if (d.owner_id && d.owner_id !== myId(f)) throw new Error('PAS_ADMIN')
      if (a.reserve) d.owner_id ??= myId(f)
      d.reserve = a.reserve
      const garde = new Set([d.owner_id ?? myId(f), ...a.memberIds.filter((m) => f.members.some((y) => y.id === m))])
      f.folderMembers = [...f.folderMembers.filter((x) => x.folder_id !== id), ...[...garde].map((m) => ({ folder_id: id, member_id: m }))]
      save()
    },
    async albumsPrives() {
      return true
    },
    async setFolderMembers(rootId, memberIds) {
      const { f, d } = folderById(rootId)
      const keep = new Set([...memberIds.filter((m) => f.members.some((y) => y.id === m)), myId(f), ...(d.owner_id ? [d.owner_id] : [])])
      f.folderMembers = [...f.folderMembers.filter((x) => x.folder_id !== rootId), ...[...keep].map((m) => ({ folder_id: rootId, member_id: m }))]
      save()
    },
    async leaveFolder(rootId, memberId) {
      const { f, d } = folderById(rootId)
      if (d.owner_id === memberId) throw new Error('PAS_ADMIN')
      f.folderMembers = f.folderMembers.filter((x) => !(x.folder_id === rootId && x.member_id === memberId))
      save()
    },
    async deleteFolder(folder) {
      const { f } = folderById(folder.id)
      const ids = subtree(f, folder.id)
      f.folders = f.folders.filter((d) => !ids.has(d.id))
      f.folderItems = f.folderItems.filter((i) => !ids.has(i.folder_id))
      f.folderMembers = f.folderMembers.filter((x) => !ids.has(x.folder_id))
      save()
    },
    // sans serveur, pas d'adresse à donner à la télé : la vidéo reste dans le téléphone
    async lienTele() {
      return null
    },
    async addFolderItem(folder, memberId, x) {
      if (x.blob) folderAsset(x.kind, x.blob)
      const { f, d } = folderById(folder.id)
      const now = new Date().toISOString()
      const item: FolderItem = {
        id: uid(), folder_id: d.id, root_id: d.root_id, family_id: d.family_id, author_id: memberId, kind: x.kind,
        title: x.title?.trim() || null, body: x.body?.trim() || null, image_path: x.blob && (x.kind === 'photo' || x.kind === 'dessin') ? await photo(x.blob) : null,
        media_path: x.blob && (x.kind === 'audio' || x.kind === 'video') ? await blobToDataUrl(x.blob) : null,
        source_moment_id: x.sourceMomentId ?? null, created_at: now, updated_at: now,
      }
      f.folderItems.push(item)
      d.updated_at = now
      if (!save(false)) {
        f.folderItems = f.folderItems.filter((i) => i.id !== item.id)
        save(false)
        throw new Error('STOCKAGE_PLEIN')
      }
      if (x.kind === 'message') answerIn(f, d)
      return item.id
    },
    async updateFolderItem(id, patch) {
      for (const f of Object.values(db.families)) {
        const i = f.folderItems.find((x) => x.id === id)
        if (!i) continue
        if (i.kind !== 'note') throw new Error('Seules les notes écrites peuvent être modifiées.')
        // seulement la personne qui l'a écrite
        if (i.author_id !== myId(f)) throw new Error('NOTE_PAS_A_TOI')
        i.title = patch.title?.trim() || null
        i.body = patch.body?.trim() || null
        i.updated_at = new Date().toISOString()
      }
      save()
    },
    async deleteFolderItem(item) {
      for (const f of Object.values(db.families)) {
        if (f.folderItems.some((i) => i.id === item.id) && item.author_id !== myId(f) && f.family.created_by !== db.userId) throw new Error('SUPPRESSION_REFUSEE')
        f.folderItems = f.folderItems.filter((i) => i.id !== item.id)
        if (item.image_path) for (const d of f.folders) if (d.cover_path === item.image_path) d.cover_path = null
      }
      save()
    },
    async react(moment, memberId, emoji) {
      const f = fam(moment.family_id)
      f.reactions = f.reactions.filter((r) => !(r.moment_id === moment.id && r.member_id === memberId))
      if (emoji) f.reactions.push({ moment_id: moment.id, member_id: memberId, emoji })
      save()
    },
    async sendThought(fid, from, to, kind, message, scene) {
      const f = fam(fid)
      f.thoughts.unshift({
        id: uid(), family_id: fid, from_member: from, to_member: to, kind, message: message?.trim() || null,
        scene: scene ?? prochaineScene(f.thoughts, from, to, kind, message), created_at: new Date().toISOString(), seen_at: null,
      })
      award(f, from, 'attention', 1, 5)
      echo(f, f.members.find((m) => m.id === from)!, f.members.find((m) => m.id === to)!)
      save()
    },
    async sendThoughts(fid, from, to, kind, message, scenes) {
      const f = fam(fid)
      const de = f.members.find((m) => m.id === from)!
      const ids: string[] = []
      for (const t of to) {
        const id = uid()
        ids.push(id)
        f.thoughts.unshift({ id, family_id: fid, from_member: from, to_member: t, kind, message: message?.trim() || null, scene: scenes?.[t] ?? prochaineScene(f.thoughts, from, t, kind, message), created_at: new Date().toISOString(), seen_at: null })
        award(f, from, 'attention', 1, 5)
        const pour = f.members.find((m) => m.id === t)
        if (pour) echo(f, de, pour)
      }
      save()
      return ids
    },
    async sendDrawing(fid, from, to, data, image) {
      const f = fam(fid)
      if (!data.s.length && !data.k?.length && !image) throw new Error('DESSIN_VIDE')
      const d: Drawing = {
        id: uid(), family_id: fid, from_member: from, to_member: to, data: structuredClone(data),
        photo_path: image ? await photo(image) : null, created_at: new Date().toISOString(),
      }
      f.drawings.unshift(d)
      if (image) award(f, from, 'moment', 3, 5)
      else award(f, from, 'dessin', 1, 5)
      if (!save()) {
        f.drawings.shift()
        throw new Error('STOCKAGE_PLEIN')
      }
      drawBack(f, f.members.find((m) => m.id === from)!, to ? (f.members.find((m) => m.id === to) ?? null) : null)
    },
    async deleteDrawing(id) {
      for (const f of Object.values(db.families)) f.drawings = f.drawings.filter((d) => d.id !== id)
      save()
    },
    async markSeen(ids) {
      const now = new Date().toISOString()
      for (const f of Object.values(db.families)) for (const t of f.thoughts) if (ids.includes(t.id)) t.seen_at = now
      save()
    },
    async addEvent(fid, memberId, e) {
      const f = fam(fid)
      const id = uid()
      if (memberId !== myId(f)) throw new Error('AUTEUR_SEUL')
      const a = rangerAcces(f, accesCreation({ visibilite: e.visibilite ?? 'famille', visible_par: e.visible_par ?? [] }, memberId), memberId)
      f.events.push({ ...e, fuseau: e.all_day ? null : e.fuseau ?? fuseauDici(), id, family_id: fid, created_by: memberId, ...a, members: f.members.filter((m) => e.members?.includes(m.id)).map((m) => m.id) })
      save()
      return id
    },
    // la démo : les billets restent en mémoire, le temps de la visite
    async billets(fid, eventId) {
      if (!visible(fam(fid), eventId)) return []
      return billetsDemo.filter((b) => b.event_id === eventId)
    },
    async billetsDeLaMaison(fid) {
      return billetsDemo.filter(b => visible(fam(fid), b.event_id)).map((b) => ({ event_id: b.event_id, type: b.type, nom: b.nom }))
    },
    async ajouterBillet(fid, memberId, eventId, f) {
      if (!visible(fam(fid), eventId) || myId(fam(fid)) !== memberId) throw new Error('AUTEUR_SEUL')
      if (billetsDemo.filter(b => b.event_id === eventId).length >= 12) throw new Error('LIMITE_BILLETS')
      const b: Billet = { id: uid(), event_id: eventId, chemin: `${eventId}/${uid()}`, type: f.type, nom: f.nom, ajoute_par: memberId, created_at: new Date().toISOString(), url: URL.createObjectURL(f.blob) }
      billetsDemo.push(b)
      return b
    },
    async retirerBillet(fid, b) {
      const f = fam(fid)
      const e = visible(f, b.event_id)
      if (!e) return
      const i = billetsDemo.findIndex(x => x.id === b.id && x.event_id === e.id && (x.ajoute_par === myId(f) || e.created_by === myId(f)))
      if (i >= 0) billetsDemo.splice(i, 1)
    },
    async reglerAccesEvenement(id, acces) {
      // comme regler_acces_evenement dans la base : l'auteur décide ; les préparatifs suivent ou se détachent
      let detaches = 0
      let liens = 0
      for (const f of Object.values(db.families)) {
        const e = f.events.find((x) => x.id === id)
        if (!e) continue
        const moi = myId(f)
        if (!(e.created_by === moi || (!e.created_by && (e.visibilite ?? 'famille') === 'famille'))) throw new Error('AUTEUR_SEUL')
        const auteur = e.created_by ?? moi
        let vis = acces.visibilite
        let par = vis === 'selection' ? [...new Set(acces.visible_par)].filter((x) => x !== auteur && f.members.some((m) => m.id === x)) : []
        if (vis === 'selection' && !par.length) vis = 'prive'
        e.visibilite = vis
        e.visible_par = par
        if (vis !== 'famille') {
          e.created_by = auteur
          for (const d of f.folders) if (d.event_id === id) (d.event_id = null), liens++
        } else par = []
        const permis = [auteur, ...par]
        for (const t of f.items.filter((x) => x.event_id === id)) {
          if (vis === 'famille') {
            t.visibilite = 'famille'
            t.visible_par = []
          } else if ([t.created_by, t.assigned_to, ...(t.aussi_a ?? [])].every((x) => !x || permis.includes(x))) {
            const reste = permis.filter((x) => x !== t.created_by)
            t.visibilite = reste.length ? 'selection' : 'prive'
            t.visible_par = reste
          } else {
            t.event_id = null
            detaches++
          }
        }
      }
      save()
      return { preparatifs_detaches: detaches, liens_retires: liens }
    },
    async updateEvent(id, patch) {
      for (const f of Object.values(db.families)) {
        const e = f.events.find((x) => x.id === id)
        if (e && !peutModifierEvenement(e, f.members, { id: myId(f) })) throw new Error('AUTEUR_SEUL')
        if (e && patch.title !== undefined) e.title = patch.title.trim()
        if (e && patch.kind !== undefined) e.kind = patch.kind
        if (e && patch.sticker !== undefined) e.sticker = patch.sticker
        if (e && patch.starts_at !== undefined) e.starts_at = patch.starts_at
        if (e && patch.all_day !== undefined) e.all_day = patch.all_day
        if (e && patch.yearly !== undefined) e.yearly = patch.yearly
        if (e && patch.weekly !== undefined) e.weekly = patch.weekly
        if (e && patch.repete !== undefined) e.repete = patch.repete
        if (e && patch.ends_on !== undefined) e.ends_on = patch.ends_on
        if (e && patch.fuseau !== undefined) e.fuseau = patch.fuseau
        if (e && patch.description !== undefined) e.description = patch.description?.trim() || null
        if (e && patch.lieu !== undefined) e.lieu = patch.lieu?.trim() || null
        if (e && patch.visio !== undefined) e.visio = patch.visio?.trim() || null
        if (e && patch.members) e.members = f.members.filter((m) => patch.members!.includes(m.id)).map((m) => m.id)
      }
      save()
    },
    async deleteEvent(id) {
      for (const f of Object.values(db.families)) {
        const ev = f.events.find(e => e.id === id)
        if (!ev) continue
        if (!peutModifierEvenement(ev, f.members, { id: myId(f) })) throw new Error('AUTEUR_SEUL')
        f.events = f.events.filter((e) => e.id !== id)
        for (const t of f.items) if (t.event_id === id) t.event_id = null
        // son album et sa wishlist restent, sans événement (on delete set null)
        for (const d of f.folders) if (d.event_id === id) d.event_id = null
        for (const l of f.envies?.listes ?? []) if (l.event_id === id) l.event_id = null
      }
      save()
    },
    async addItem(fid, memberId, kind, title, assignedTo, eventId, acces, echeance, categorie, repete, heure, id) {
      const f = fam(fid)
      const a = kind === 'tache' && acces ? rangerAcces(f, acces, memberId) : { visibilite: 'famille' as const, visible_par: [] }
      const item: ListItem = {
        echeance: kind === 'tache' ? echeance ?? null : null,
        heure: kind === 'tache' && echeance ? heure ?? null : null,
        id: id ?? uid(), family_id: fid, kind, title: title.trim(), done: false, done_by: null, categorie: kind === 'tache' ? categorie ?? null : null,
        ...(() => { const ids = assignedTo == null ? [] : typeof assignedTo === 'string' ? [assignedTo] : [...new Set(assignedTo)]; return { assigned_to: ids[0] ?? null, aussi_a: ids.slice(1) } })(), created_by: memberId, created_at: new Date().toISOString(), event_id: eventId ?? null, ...a,
      }
      if (repete && kind === 'tache') rangerRythme(item, repete)
      verifierPreparation(f, item)
      f.items.push(item)
      save()
    },
    async linkItem(id, eventId) {
      for (const f of Object.values(db.families)) {
        const it = f.items.find((x) => x.id === id)
        if (it) {
          verifierPreparation(f, { ...it, event_id: eventId })
          it.event_id = eventId
        }
      }
      save()
    },
    async repetitions() {
      return true
    },
    async lienTaches() {
      return true
    },
    async tachesRepetees() {
      return true
    },
    async accesTaches() {
      return true
    },
    async categoriesTaches(fid) {
      return [...(fam(fid).categoriesTaches ?? [])]
    },
    async ajouterCategorieTache(fid, memberId, c) {
      const f = fam(fid)
      const nouvelle: CategoriePerso = { id: uid(), family_id: fid, nom: c.nom.trim().slice(0, 24), emoji: c.emoji || '🏷️', created_by: memberId, created_at: new Date().toISOString() }
      f.categoriesTaches = [...(f.categoriesTaches ?? []), nouvelle]
      save()
      return nouvelle
    },
    async modifierCategorieTache(fid, id, c) {
      const f = fam(fid)
      f.categoriesTaches = (f.categoriesTaches ?? []).map((x) => (x.id === id ? { ...x, nom: c.nom.trim().slice(0, 24), emoji: c.emoji || x.emoji } : x))
      save()
    },
    async retirerCategorieTache(fid, id) {
      const f = fam(fid)
      f.categoriesTaches = (f.categoriesTaches ?? []).filter((x) => x.id !== id)
      // comme la base : ses tâches restent, sans catégorie
      for (const it of f.items) if (it.categorie === `perso:${id}`) it.categorie = null
      save()
    },
    async updateTask(id, patch) {
      for (const f of Object.values(db.families)) {
        const it = f.items.find((x) => x.id === id && x.kind === 'tache')
        if (!it) continue
        // les mêmes règles que la base (20261211130000_taches_acces.sql)
        const moi = myId(f)
        if (!tacheVisible(it, moi)) break
        const regle = patch.visibilite !== undefined && (patch.visibilite !== accesDe(it) || String(patch.visible_par ?? []) !== String(it.visible_par ?? []))
        if (regle && !peutReglerAcces(it, moi)) throw new Error('Seule la personne qui a écrit cette tâche choisit qui la voit.')
        if (!peutModifierTache(it, moi) && ((patch.title ?? it.title).trim().slice(0, 80) !== it.title || (patch.event_id !== undefined && patch.event_id !== (it.event_id ?? null)))) throw new Error('Seule la personne qui a écrit cette tâche peut la modifier.')
        if ([patch.assigned_to, ...(patch.aussi_a ?? [])].some(p => p && !f.members.some(m => m.id === p))) throw new Error('Ce proche n’est plus disponible.')
        // la confier à quelqu'un qui ne la voit pas : c'est la partager, donc à son auteur
        const permis = [moi, it.created_by, it.assigned_to, ...(it.aussi_a ?? []), ...(it.visible_par ?? [])]
        if (!peutModifierTache(it, moi) && [patch.assigned_to, ...(patch.aussi_a ?? [])].some(p => p && !permis.includes(p))) throw new Error('Seule la personne qui a écrit cette tâche choisit qui la voit.')
        if (patch.event_id && !f.events.some(e => e.id === patch.event_id)) throw new Error('Cet événement n’est plus disponible.')
        // l'échéance d'une tâche privée ou partagée : son auteur seulement (comme la base, private.tache_echeance)
        if (patch.echeance !== undefined && patch.echeance !== (it.echeance ?? null) && accesDe(it) !== 'famille' && it.created_by !== moi) throw new Error('Seule la personne qui a écrit cette tâche en change l’échéance.')
        if (patch.heure !== undefined && patch.heure !== (it.heure ?? null) && accesDe(it) !== 'famille' && it.created_by !== moi) throw new Error('Seule la personne qui a écrit cette tâche en change l’heure.')
        if (patch.repete !== undefined && patch.repete !== (it.repete ?? null) && accesDe(it) !== 'famille' && it.created_by !== moi) throw new Error('Seule la personne qui a écrit cette tâche en change la répétition.')
        const { visibilite, visible_par, repete, ...reste } = patch
        const avant = { repete: it.repete ?? null, echeance: it.echeance ?? null }
        verifierPreparation(f, { ...it, ...patch })
        Object.assign(it, reste, { title: (patch.title ?? it.title).trim().slice(0, 80) }, visibilite !== undefined && peutReglerAcces(it, moi) ? rangerAcces(f, { visibilite, visible_par: visible_par ?? [] }, it.created_by) : {})
        rangerRythme(it, repete === undefined ? it.repete ?? null : repete, avant)
        if (!it.echeance) it.heure = null
        save()
        return
      }
      throw new Error('Cette tâche n’est plus disponible.')
    },
    async toggleItem(item, memberId) {
      const f = fam(item.family_id)
      const it = f.items.find((x) => x.id === item.id && tacheVisible(x, myId(f)))
      if (!it) {
        if (item.kind === 'tache') throw new Error('Cette tâche n’est plus disponible.')
        return
      }
      const avant = it.done
      if (it.done === !item.done) return // un proche vient de la cocher : c'est lui qui l'a faite
      it.done = !item.done
      it.done_by = it.done ? memberId : null
      if (it.kind === 'tache' && !avant && it.done && !f.starLog.some((x) => x.reason === 'mission' && (x as StarEntry & { ref?: string }).ref === it.id)) award(f, memberId, 'mission', 1, 8, it.id)
      if (it.kind === 'tache' && avant && !it.done) reprendre(f, 'mission', it.id)
      if (avant !== it.done) faireRevenir(f, it)
      save()
    },
    async renameItem(id, title) {
      for (const f of Object.values(db.families)) {
        const it = f.items.find((x) => x.id === id)
        if (it) it.title = title.trim().slice(0, 80)
      }
      save()
    },
    async deleteItem(id) {
      // comme la base : une tâche privée ou partagée avec certains, son auteur seulement (sinon rien n'est retiré)
      let retire = false
      for (const f of Object.values(db.families)) f.items = f.items.filter((e) => { const garde = e.id !== id || !peutModifierTache(e, myId(f)); if (!garde) retire = true; return garde })
      save()
      return retire
    },
    async answer(fid, memberId, questionKey, answer, image) {
      const f = fam(fid)
      const day = todayKey()
      if (f.answers.some((a) => a.member_id === memberId && a.day === day)) return
      if (!answer.trim() && !image) throw new Error('REPONSE_VIDE')
      f.answers.push({ id: uid(), member_id: memberId, day, question_key: questionKey, answer: answer.trim(), photo_path: image ? await photo(image) : null, created_at: new Date().toISOString() })
      award(f, memberId, 'question', 2, 1)
      const samples = REPONSES_QUESTIONS[questionKey] ?? ['Bonne question… je réfléchis encore', 'Je te dis ça ce soir !']
      f.members.filter((m) => m.user_id !== db.userId).slice(0, 2).forEach((m, i) => {
        if (!f.answers.some((a) => a.member_id === m.id && a.day === day)) {
          f.answers.push({ id: uid(), member_id: m.id, day, question_key: questionKey, answer: samples[i % samples.length], created_at: new Date(Date.now() - (i + 1) * 47 * 60000).toISOString() })
        }
      })
      save()
    },
    // la démo : pas d'iPhone à inscrire ; les réglages restent sur cet appareil
    async enregistrerAppareil() {},
    async reglagesNotifications() {
      try {
        const r = JSON.parse(localStorage.getItem('nidoo.demo.notifications') ?? 'null') as ReglagesNotifications | null
        return { cours: true, taches: true, reponses: true, gestes: true, demandes: true, maisons: true, nuits: true, relais: false, jeux: true, mot: true, ...r }
      } catch {
        return { cours: true, taches: true, reponses: true, gestes: true, demandes: true, maisons: true, nuits: true, relais: false, jeux: true, mot: true }
      }
    },
    async reglerNotifications(r) {
      try {
        localStorage.setItem('nidoo.demo.notifications', JSON.stringify(r))
      } catch {
        /* sans conséquence */
      }
    },
    async coeurReponse(_fid, answer, memberId, on) {
      for (const f of Object.values(db.families)) {
        const a = f.answers.find((x) => x.id === answer.id)
        if (!a) continue
        const autres = (a.coeurs ?? []).filter((m) => m !== memberId)
        a.coeurs = on ? [...autres, memberId] : autres
        save()
        return
      }
    },
    async modifierReponse(_fid, answer, texte, image) {
      for (const f of Object.values(db.families)) {
        const a = f.answers.find((x) => x.id === answer.id)
        if (!a) continue
        const photoPath = image === 'garder' ? (a.photo_path ?? null) : image ? await photo(image) : null
        if (!texte.trim() && !photoPath) throw new Error('REPONSE_VIDE')
        a.answer = texte.trim().slice(0, 140)
        a.photo_path = photoPath
        save()
        return
      }
    },
    async supprimerReponse(answer) {
      for (const f of Object.values(db.families)) f.answers = f.answers.filter((x) => x.id !== answer.id)
      save()
    },
    async care(fid, key) {
      const f = fam(fid)
      const c = CARE[key]
      if (!c) throw new Error('PAS_DE_SOIN')
      if (!has(f, key)) throw new Error(key === 'compagnon' ? 'PAS_DE_COMPAGNON' : 'PAS_INSTALLE')
      const day = todayKey()
      if (f.cares.some((x) => x.item_key === key && x.day === day)) throw new Error('DEJA_FAIT')
      if (ANIMALS.includes(key)) {
        if (f.family.food <= 0) throw new Error('PLUS_DE_CROQUETTES')
        f.family.food -= 1
      }
      const me = myId(f)
      f.cares.unshift({ item_key: key, day, member_id: me, created_at: new Date().toISOString() })
      grow(f, key)
      award(f, me, `soin:${key}`, c.stars)
      save()
      return c.stars
    },
    async buyFood(fid) {
      const f = fam(fid)
      if (f.family.food > FOOD.max - FOOD.meals) throw new Error('STOCK_PLEIN')
      if (f.family.stars < FOOD.cost) throw new Error('PAS_ASSEZ_ETOILES')
      f.family.stars -= FOOD.cost
      f.family.food += FOOD.meals
      f.starLog.unshift({ id: uid(), member_id: myId(f), reason: 'croquettes', amount: -FOOD.cost, created_at: new Date().toISOString() })
      save()
      return f.family.food
    },
    async pet(fid, key) {
      const f = fam(fid)
      if (!ANIMALS.includes(key)) throw new Error('PAS_DE_SOIN')
      if (!has(f, key)) throw new Error(key === 'compagnon' ? 'PAS_DE_COMPAGNON' : 'PAS_INSTALLE')
      const me = myId(f)
      if (f.starLog.some((x) => x.reason === 'caresse' && x.member_id === me && todayKey(new Date(x.created_at)) === todayKey())) return 0
      if (key === 'compagnon' && f.pet) f.pet.love += 1
      award(f, me, 'caresse', 1)
      save()
      return 1
    },
    async buyItem(fid, key) {
      const f = fam(fid)
      const it = shopItem(key)
      if (!it) throw new Error('OBJET_INCONNU')
      if (!it.qty && f.owned.includes(key)) throw new Error('DEJA_ACHETE')
      if (it.qty && (f.stock[key] ?? 0) + it.qty > 99) throw new Error('STOCK_PLEIN')
      if (f.family.stars < it.cost) throw new Error('PAS_ASSEZ_ETOILES')
      f.family.stars -= it.cost
      if (it.qty) f.stock[key] = (f.stock[key] ?? 0) + it.qty
      else f.owned.push(key)
      f.starLog.unshift({ id: uid(), member_id: myId(f), reason: `achat:${key}`, amount: -it.cost, created_at: new Date().toISOString() })
      save()
    },
    async adoptPet(fid, species, name, prixAttendu) {
      const f = fam(fid)
      if (!SPECIES.some(s => s.key === species)) throw new Error('COMPAGNON_INCONNU')
      if (f.pet?.species === species) return
      const deja = !!f.family.pet_adopted_once || f.starLog.some(s => s.reason === 'adoption')
      const prix = prixCompagnon(species, f.pet, deja, PET_COST)
      if (prixAttendu !== undefined && prixAttendu !== prix) throw new Error("PRIX_COMPAGNON_CHANGE")
      if (!f.pet?.collection?.[species] && !name.trim()) throw new Error('PRENOM_VIDE')
      if (f.family.stars < prix) throw new Error('PAS_ASSEZ_ETOILES')
      const avant = { pet: f.pet, family: { ...f.family }, log: [...f.starLog] }
      f.family.stars -= prix
      f.family.pet_adopted_once = true
      f.pet = activerCompagnon(f.pet, species, name, new Date().toISOString())
      if (prix) f.starLog.unshift({ id: uid(), member_id: myId(f), reason: 'adoption', amount: -prix, created_at: new Date().toISOString() })
      if (!save(false)) { f.pet = avant.pet; f.family = avant.family; f.starLog = avant.log; throw new Error('STOCKAGE_PLEIN') }
    },
    async dressPet(fid, patch) {
      const f = fam(fid)
      if (!f.pet) throw new Error('PAS_DE_COMPAGNON')
      if ((patch.outfit && !f.owned.includes(patch.outfit)) || (patch.bed && !f.owned.includes(patch.bed))) throw new Error('PAS_ACHETE')
      f.pet.outfit = patch.outfit || null
      f.pet.bed = patch.bed || null
      if (patch.name.trim()) f.pet.name = patch.name.trim().slice(0, 24)
      save()
    },
    async giveTreat(fid) {
      const f = fam(fid)
      if (!f.pet) throw new Error('PAS_DE_COMPAGNON')
      if (!f.stock.friandises) throw new Error('PLUS_DE_FRIANDISES')
      f.stock.friandises -= 1
      f.pet.love += 3
      save()
      return f.pet.love
    },
    async playPet(fid, toy) {
      const f = fam(fid)
      if (!f.pet) throw new Error('PAS_DE_COMPAGNON')
      if (!toy.startsWith('jeu:') || !f.owned.includes(toy)) throw new Error('PAS_ACHETE')
      const me = myId(f)
      if (f.starLog.some((x) => x.reason === 'jeu' && x.member_id === me && todayKey(new Date(x.created_at)) === todayKey())) return 0
      f.pet.love += 2
      award(f, me, 'jeu', 1)
      save()
      return 1
    },
    async brushPet(fid) {
      const f = fam(fid)
      if (!f.pet) throw new Error('PAS_DE_COMPAGNON')
      const me = myId(f)
      if (!BROSSAGE_RECOMPENSE || f.starLog.some((x) => x.reason === 'brossage' && x.member_id === me && todayKey(new Date(x.created_at)) === todayKey())) return 0
      f.pet.love += 1
      award(f, me, 'brossage', 1)
      save()
      return 1
    },
    async openAdvent(fid, day) {
      const f = fam(fid)
      const { y, m, d } = aujourdhuiMaison()
      const flag = demoFlag()
      if (Date.now() < Date.parse(flag.starts_at!) || Date.now() >= Date.parse(flag.ends_at!)) throw new Error('AVENT_FERME')
      if (!(day >= 1 && day <= 24)) throw new Error('CASE_INCONNUE')
      if (m !== 12 || d < day) throw new Error('CASE_PAS_ENCORE')
      f.advent ??= []
      if (f.advent.some((x) => x.year === y && x.day === day)) return
      const me = myId(f)
      f.advent.push({ year: y, day, opened_by: me, opened_at: new Date().toISOString() })
      award(f, me, 'avent', etoilesDe(day))
      save()
    },
    async unlock(fid, key) {
      const f = fam(fid)
      const deco = DECOS.find((d) => d.key === key)
      if (!deco || f.houseItems.includes(key)) return
      if (f.family.stars < deco.cost) throw new Error('PAS_ASSEZ_ETOILES')
      f.family.stars -= deco.cost
      f.houseItems.push(key)
      f.houseSince = { ...f.houseSince, [key]: new Date().toISOString() }
      const me = f.members.find((m) => m.user_id === db.userId)!
      f.starLog.unshift({ id: uid(), member_id: me.id, reason: `deco:${key}`, amount: -deco.cost, created_at: new Date().toISOString() })
      save()
    },
    async claimWeekly(fid) {
      const f = fam(fid)
      const wk = weekKey()
      if (f.weeklyClaims?.[wk]) throw new Error('DEFI_DEJA_RECU')
      if (!challenge(weeklyCounts(f)).complete) throw new Error('DEFI_INCOMPLET')
      const me = f.members.find((m) => m.user_id === db.userId)!
      const deco = nextReward(f.houseItems)
      if (deco) {
        f.houseItems.push(deco.key)
        f.houseSince = { ...f.houseSince, [deco.key]: new Date().toISOString() }
        f.starLog.unshift({ id: uid(), member_id: me.id, reason: 'defi', amount: 0, created_at: new Date().toISOString() })
      } else award(f, me.id, 'defi', 20)
      f.weeklyClaims = { ...f.weeklyClaims, [wk]: deco?.key ?? 'etoiles' }
      save()
      return deco?.key ?? 'etoiles'
    },
    async compte() {
      return { fournisseur: null, email: null }
    },
    async connecter() {
      throw new Error('DEMO')
    },
    async deconnecter() {
      throw new Error('DEMO')
    },
    async startGame(fid, opponent, kind) {
      const f = fam(fid)
      const me = myId(f)
      const opp = f.members.find((m) => m.id === opponent)
      if (!opp || opp.id === me || !opp.user_id) throw new Error('ADVERSAIRE_INCONNU')
      const cur = f.games.find((g) => g.kind === kind && g.status === 'en_cours' && [g.p1, g.p2].includes(me) && [g.p1, g.p2].includes(opponent))
      if (cur) return cur.id
      const now = new Date().toISOString()
      const g: Game = { id: uid(), family_id: fid, kind, p1: me, p2: opponent, turn: me, status: 'en_cours', winner: null, state: newState(kind), created_at: now, updated_at: now }
      f.games.unshift(g)
      save()
      return g.id
    },
    async playGame(game, move) {
      const f = fam(game.family_id)
      const g = f.games.find((x) => x.id === game.id)
      if (!g) throw new Error('PARTIE_INCONNUE')
      play(f, g, myId(f), move)
      save()
      botTurn(f, g)
    },
    async startPartie(fid, kind, players, setup = {}, photos) {
      const f = fam(fid)
      const paths = await Promise.all((photos ?? []).map(async (b) => blobToDataUrl(await compressImage(b, 600, 0.75))))
      const id = pd.start(f, kind, players, setup, paths)
      save()
      pd.bots(f)
      return id
    },
    async actPartie(partie, action) {
      const f = fam(partie.family_id)
      const p = f.parties.find((x) => x.id === partie.id)
      if (!p) throw new Error('PARTIE_INCONNUE')
      const r = pd.act(f, p, myId(f), action)
      save()
      pd.bots(f)
      return r
    },
    async secretPartie(partie) {
      const f = fam(partie.family_id)
      const p = f.parties.find((x) => x.id === partie.id)
      return p ? pd.secret(f, p, myId(f)) : {}
    },
    async quitPartie(id) {
      for (const f of Object.values(db.families)) {
        if (!f.parties?.some((p) => p.id === id)) continue
        pd.quit(f, id)
        save()
      }
    },
    async motProposer(fid, mot, rang) {
      const f = fam(fid)
      const r = pd.motProposer(f, mot, rang)
      save()
      return r
    },
    async quitGame(id) {
      for (const f of Object.values(db.families)) {
        const g = f.games.find((x) => x.id === id)
        if (!g) continue
        const me = myId(f)
        if (g.status === 'fini' || ![g.p1, g.p2].includes(me)) return
        g.status = 'fini'
        g.turn = null
        g.winner = me === g.p1 ? g.p2 : g.p1
        g.state = { ...g.state, abandon: true }
        g.updated_at = new Date().toISOString()
        save()
        return
      }
      throw new Error('PARTIE_INCONNUE')
    },
    // ───── « À deux, on porte ! » : comme la base (un niveau ne compte que si le précédent est fini, étoiles nouvelles seulement) ─────
    async etoileDuJour(fid) {
      const f = fam(fid)
      const me = myId(f)
      const mes = f.starLog.filter((s) => s.member_id === me && s.amount > 0)
      if (mes.some((s) => s.reason === 'jour' && todayKey(new Date(s.created_at)) === todayKey())) return { gain: 0 }
      award(f, me, 'jour', 1)
      save()
      return { gain: 1 }
    },
    async porteRecords(fid, memberId) {
      return { ...(fam(fid).porte?.[memberId] ?? {}) }
    },
    async arreterPosition() {
      /* en démo, personne ne partage sa position */
    },
    // ───── Nos adresses : comme la base (un nom ne sert qu'une fois, 30 adresses au plus) ─────
    async enregistrerEndroit(fid, e) {
      const f = fam(fid)
      const liste = (f.endroits ??= [])
      const nom = nomPropre(e.nom)
      if (!nom) throw new Error('ENDROIT_NOM')
      if (nomPris(nom, liste, e.id)) throw new Error('ENDROIT_EXISTE')
      const champs = { nom, adresse: e.adresse?.trim().slice(0, 200) || null, lat: Math.round(e.lat * 1e5) / 1e5, lon: Math.round(e.lon * 1e5) / 1e5, rayon_m: e.rayon_m ?? RAYON, telephone: numeroPropre(e.telephone) }
      const deja = e.id ? liste.find((x) => x.id === e.id) : undefined
      if (deja) Object.assign(deja, champs)
      else {
        if (liste.length >= ENDROITS_MAX) throw new Error('ENDROITS_COMPLET')
        liste.push({ id: uid(), family_id: fid, ...champs, created_at: new Date().toISOString() })
      }
      save()
    },
    async supprimerEndroit(fid, id) {
      const f = fam(fid)
      f.endroits = (f.endroits ?? []).filter((x) => x.id !== id)
      save()
    },
    async widgetCle() {
      return ''
    },
    async widgetFuseau() {
      /* pas de widgets en démo */
    },
    async porteFini(fid, niveau, etoiles, temps) {
      const f = fam(fid)
      const me = myId(f)
      const mes = ((f.porte ??= {})[me] ??= {})
      if (!Number.isInteger(niveau) || niveau < 0 || niveau > 7) throw new Error('NIVEAU_INCONNU')
      if (![1, 2, 3].includes(etoiles)) throw new Error('ETOILES_INVALIDES')
      if (niveau > 0 && !mes[niveau - 1]) throw new Error('NIVEAU_FERME')
      const avant = mes[niveau]
      const gain = Math.max(0, etoiles - (avant?.e ?? 0))
      if (!avant || etoiles > avant.e || (etoiles === avant.e && temps < avant.t)) mes[niveau] = { e: etoiles, t: Math.round(temps * 10) / 10 }
      if (gain > 0) award(f, me, 'porte', gain)
      save()
      return { gain }
    },
    // ───── Dessiner à deux, en démo : le proche invité arrive et dessine pour de vrai sous tes yeux ─────
    async inviteLive(_fid, _from, to, jeu) {
      const session = uid()
      seances.set(session, to)
      if (jeu === 'porte') seancesJeu.add(session)
      return session
    },
    onLiveInvite() {
      return () => {}
    },
    joinLive(fid, session, me, on) {
      const who = seances.get(session)
      const timers: number[] = []
      let fini = false
      let leurs: Sticker[] = []
      const later = (ms: number, f: () => void) => timers.push(window.setTimeout(() => !fini && f(), ms))
      if (session.startsWith('reac-')) {
        // les réactions d'un jeu en direct : les proches fictifs du salon en envoient de temps en temps, et répondent aux
        // tiennes
        const salon = () => [...salons.values()].find((x) => `reac-${x.id}` === session)
        const auHasard = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]
        const EMOJIS = ['😂', '😱', '😍', '👏', '🔥', '🤔'] as const
        const reagir = () => {
          const autres = (salon()?.joueurs ?? []).filter((j) => j !== me)
          if (autres.length) on({ t: 'reac', who: auHasard(autres), e: auHasard(EMOJIS) } as LiveEvent)
        }
        const boucle = () => later(7000 + Math.random() * 6000, () => { reagir(); boucle() })
        later(2500, reagir)
        boucle()
        return {
          send(e: LiveEvent) { if (e.t === 'reac' && Math.random() < 0.7) later(900 + Math.random() * 900, reagir) },
          leave() { fini = true; timers.forEach((x) => window.clearTimeout(x)) },
        }
      }
      if (who && who !== me && seancesJeu.has(session)) {
        // un jeu en direct : le proche arrive, puis joue (c'est le jeu lui-même qui le fait jouer, en démo)
        later(1500, () => on({ t: 'hello', who }))
      } else if (who && who !== me) {
        // un dessin de démo, tracé petit à petit sur la droite de la feuille
        const arts: DemoArt[] = ['fleur', 'soleil', 'coeurs', 'maison']
        const art = demoDrawing(arts[Math.floor(Math.random() * arts.length)], Date.now() % 997)
        const tr = (p: number[]) => p.map((v, i) => Math.round(i % 2 ? 60 + v * 0.75 : 470 + v * 0.5))
        let t = 1800
        later(t, () => on({ t: 'hello', who }))
        t += 900
        art.s.forEach((s, j) => {
          const id = `demo-${session}-${j}`
          const p = tr(s.p)
          const w = Math.max(6, Math.round(s.w * 0.6))
          for (let i = 0; i < p.length; i += 8) {
            const part = p.slice(i, i + 8)
            const first = i === 0
            later(t, () => on({ t: 'pt', who, id, ...(first ? { s: { o: s.o, c: s.c, w } } : {}), p: part }))
            t += 45
          }
          later(t, () => on({ t: 'end', who, id }))
          t += 420
        })
        // pour finir, il colle un petit cœur à côté de ce que tu as mis
        later(t + 600, () => on({ t: 'k', who, k: [...leurs, { i: 'coeur', x: 900, y: 90, s: 120, r: 12 }] }))
      }
      return {
        send(e: LiveEvent) {
          if (e.t === 'k' || e.t === 'state') leurs = e.k
          if (e.t === 'fin') fini = true
        },
        leave() {
          fini = true
          timers.forEach((x) => window.clearTimeout(x))
          void fid
        },
      }
    },

    async demoDecos(fid, all) {
      const f = fam(fid)
      f.houseItems = all ? DECOS.map((d) => d.key) : ['fleurs']
      f.houseSince = Object.fromEntries(f.houseItems.map((k) => [k, new Date().toISOString()]))
      if (all) f.family.food = Math.max(f.family.food, FOOD.meals)
      save()
    },
  }
}

function garderHumeur(f: Raw, membre: string, jour: string, humeur: string | null, note: string | null) {
  f.journalHumeurs ??= {}
  const liste = (f.journalHumeurs[membre] ?? []).filter(x => x.jour !== jour)
  if (humeur) liste.push({ jour, humeur, note })
  f.journalHumeurs[membre] = liste
}
