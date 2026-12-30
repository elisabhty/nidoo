// Le pont natif « Nidoo » de l'appli iPhone (ios/App/App/NidooPlugin.swift), déclaré une seule fois.
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

import type { Autorisation, PositionLue } from './localisation'
import type { PieceCarte } from './piecesAgenda'
import type { Morceau } from './ticket'
import type { DemandeSonCourt } from './sons'

export type EvenementCalendrier = { titre: string; debut: number; fin: number; journee: boolean; lieu?: string; notes?: string; repete?: string; rappel?: boolean }

/** Les mots du ticket et leur place (lib/ticket.ts), et une petite vue pour relire le total à côté. */
export type TicketPhoto = { mots?: Morceau[]; vue?: string | null; annule?: boolean; indisponible?: boolean }

export type Pont = {
  configurer(o: { url: string; apikey: string; cle: string; famille: string; moi: string }): Promise<{ refusee?: boolean }>
  /** La langue de l'appli, pour les widgets, les activités et Siri (Elisa, 27 déc.) ; rend celles du téléphone, dans son ordre.
   *  Sans `code` : seulement lire. `noms` : les prénoms de la maison, qui ne se traduisent pas. */
  langue(o: { code?: string; noms?: string[] }): Promise<{ telephone: string[] }>
  personnages(o: { images: Record<string, string>; garder: string[] }): Promise<void>
  rafraichir(): Promise<void>
  oublier(): Promise<void>
  depart(): Promise<{ chemin?: string }>
  /** La fiche « Nouvel événement » du calendrier de l'iPhone, déjà remplie (iOS 17 et plus). */
  calendrier(o: EvenementCalendrier): Promise<{ action: 'ajoute' | 'annule' }>
  /** « Où est la famille » : l'autorisation de l'iPhone, la position maintenant, suivre en arrière-plan (ou arrêter). */
  positionAutorisation(): Promise<{ etat: Autorisation }>
  positionMaintenant(): Promise<PositionLue>
  positionSuivre(o: { oui: boolean }): Promise<{ etat: Autorisation }>
  /** L'activité en direct « prochain rendez-vous » (écran verrouillé, île dynamique) : la lancer ou la mettre à jour,
   *  la retirer, savoir lesquelles sont à l'écran. */
  activite(o: { id: string; genre: string; titre: string; debut: number; lieu?: string; avec?: string; apres?: 'billet' | 'visio' | 'route'; piece?: PieceCarte; /** ceux qui viennent : leurs têtes */ gens?: string[] }): Promise<{ etat: 'lancee' | 'refusee' | 'indisponible' }>
  activiteFin(o: { id?: string }): Promise<void>
  /** Les prochains, que l'iPhone lancera lui-même à l'heure dite (iOS 26 ; `prevues` : combien, 0 avant iOS 26), même l'appli fermée. */
  activitesPrevoir(o: { liste: { id: string; genre: string; titre: string; debut: number; montrer: number; annonce: string; lieu?: string; avec?: string; apres?: 'billet' | 'visio' | 'route'; piece?: PieceCarte; gens?: string[] }[] }): Promise<{ prevues: number }>
  activites(): Promise<{ possible: boolean; ids: string[] }>
  /** Un geste reçu qui attend sa réponse (Elisa, 25 déc.) : dans l'île dynamique et sur l'écran verrouillé, avec le bouton
   *  pour le rendre ; puis le retirer (`sauf` : celui-là reste). Une coque d'avant ne les connaît pas (pontSait). */
  geste(o: { id: string; k: string; de: string; nom: string; moi: string; monNom: string; mot?: string; /** la scène */ s?: number }): Promise<{ etat: 'lancee' | 'refusee' | 'indisponible' }>
  gesteFin(o: { sauf?: string }): Promise<void>
  /** Les images des personnages déjà dans l'iPhone ; une coque qui sait répondre montre les scènes des attentions, chacune à
   *  son tour (lib/posesVoulues.ts). */
  scenes(): Promise<{ noms: string[] }>
  /** Où est la maison, à une dizaine de kilomètres près (« 48.6,2.5 » ; vide : pas d'adresse) : le ciel des widgets. */
  ciel(o: { maison: string }): Promise<void>
  /** La déco de « Notre maison » (decoWidget.ts) ; rend les images qui manquent encore. */
  deco(o: { json: string; images?: Record<string, string> }): Promise<{ manquent: string[] }>
  /** Cette coque sait qu'une déco peut n'être que pour une maison (un anniversaire) : il suffit qu'elle la connaisse. */
  decoParMaison(): Promise<void>
  /** Le coude de chacun (en part de son image), pour la famille qui fait coucou devant la maison (lib/scenesVivantes.ts) ; vide : il
   *  n'a plus d'image de coucou. */
  coucou(o: { coudes: Record<string, number[]> }): Promise<void>
  /** Les gestes déjà rendus depuis le widget ou l'île dynamique. */
  gestesRendus(): Promise<{ ids: string[] }>
  /** Les nuits du bébé ont été lues, ou changées : l'iPhone les relit avec sa clé pour le widget « Les nuits », et si c'est ma
   *  garde, l'allume dans l'île dynamique et sur l'écran verrouillé (src/lib/nuitsDirect.ts). */
  nuits(): Promise<void>
  /** Toutes mes maisons (src/lib/maisonsWidgets.ts) : un widget peut en montrer une précise, avec sa propre clé ; celles qu'on a
   *  quittées s'effacent de l'iPhone. Rend celles dont le serveur a refusé la clé. */
  maisons(o: { maisons: { id: string; n: string; m: string; t: number; moi: string; cle?: string }[] }): Promise<{ refusees?: string[] }>
  /** Le planning d'un enfant et de ses deux maisons a changé : le widget « Ses deux maisons » le relit (src/lib/deuxDirect.ts). */
  deux(): Promise<void>
  /** Une dépense, un montant, un budget a changé : le widget « Budget » les relit (src/lib/budgetDirect.ts). */
  budget(): Promise<void>
  /** Pareil, avec les trois widgets du mois (« Budget du mois », « Mochi et le budget », « Noter une dépense »). */
  budgetMois(): Promise<void>
  widgetsVerrou(): Promise<void>
  widgetRepasPetit(): Promise<void>
  /** Le jeton d'Apple qui ouvre l'île dynamique à distance (iOS 17.2 ; absent avant). */
  jetonDirect(): Promise<{ jeton?: string }>
  /** « Choisir dans mes contacts » (contacts d'urgence) : la fiche Contacts d'Apple, sans autorisation à demander ; on
   *  ne reçoit que la personne et le numéro choisis. */
  choisirContact(): Promise<{ nom?: string; numero?: string; annule?: boolean }>
  /** « Choisir dans la photothèque », directement (sans le petit menu d'iOS) : la photothèque d'Apple, par-dessus
   *  l'appli, sans autorisation à demander ; chaque photo choisie est rendue en JPEG dans un fichier temporaire. */
  choisirPhotos(o: { max: number }): Promise<{ annule: boolean; fichiers: { chemin: string; nom: string; type: string }[] }>
  /** Le diaporama sur la télé : le lecteur vidéo d'Apple, plein écran, qui joue l'adresse en ligne `url` (un flux HLS,
   *  ou la vidéo MP4) ; son bouton AirPlay donne cette adresse à la télé, qui va la chercher elle-même. Rendu dès qu'il
   *  est ouvert. (Une première version, « lecteurTele », jouait la vidéo téléchargée : une Samsung restait à 0:00.) */
  lireSurTele(o: { url: string; titre: string }): Promise<{ etat: 'ouvert' }>
  /** Le diaporama en plein écran : l'appli se couche (et la recopie sur la télé avec elle), puis se remet debout ; `allume` :
   *  l'écran ne s'éteint pas tant que le film joue. */
  ecran(o: { couche: boolean; allume: boolean }): Promise<{ couche: boolean }>
  /** La traduction d'Apple, dans l'iPhone (iOS 18 ; src/lib/traduction.ts) : les deux langues y sont-elles, puis les textes, dans
   *  l'ordre. S'il en manque une, l'iPhone propose lui-même de la télécharger. */
  traductionEtat(o: { de: string; vers: string }): Promise<{ etat: 'prete' | 'a-telecharger' | 'non' }>
  traduire(o: { textes: string[]; de: string; vers: string }): Promise<{ textes: string[] }>
  /** La coque déclare la reconnaissance vocale : le micro de l'appli peut écouter lui-même (src/lib/dictee.ts). */
  /** `partager` : NIDOO est dans le menu Partager de l'iPhone (l'extension NidooPartager, 26 déc.) ; absent : coque d'avant. */
  ecouteDirecte(): Promise<{ ok: boolean; partager?: boolean }>
  /** Le widget « Urgences » : le prénom de mon contact principal (null : pas encore de contact). */
  urgences(o: { principal: string | null }): Promise<void>
  /** « Ajouter un ticket » : le scanner d'Apple, ou des photos et un PDF déjà là ; lus sur l'iPhone, rien ne part ailleurs. */
  ticketScanner(): Promise<TicketPhoto>
  ticketLire(o: { fichiers: string[]; pdf: boolean }): Promise<TicketPhoto>
  /** « Synchroniser mon agenda » : les calendriers de l'iPhone (demande l'accès la première fois), puis les rendez-vous
   *  de ceux que j'ai choisis, d'aujourd'hui à dans `jours` jours. Lecture seule. */
  agendas(): Promise<{ etat: 'oui' | 'refuse'; liste?: { id: string; nom: string; compte: string; couleur: string }[] }>
  agendaEvenements(o: { ids: string[]; jours: number }): Promise<{ evenements: { cle: string; titre: string; debut: number; fin: number; journee: boolean; lieu?: string; repete?: string }[] }>
  /** Le compte de cet iPhone, dans le trousseau d'Apple : il survit à une réinstallation (src/lib/trousseau.ts). */
  compteGarder(o: { jeton: string }): Promise<{ ok: boolean }>
  compteLire(): Promise<{ jeton?: string }>
  compteOublier(): Promise<void>
  /** « Continuer avec Apple » : la feuille d'Apple ; le jeton d'identité signé, ou `annule`. */
  connexionApple(o: { nonce: string }): Promise<{ jeton?: string; code?: string; annule?: boolean }>
  /** Une page de connexion (Google) dans la fenêtre sûre d'iOS, jusqu'à l'adresse de retour `schema:/…`. */
  connexionWeb(o: { url: string; schema: string }): Promise<{ url?: string; annule?: boolean }>
  /** « Dis Siri » : l'autorisation de la phrase libre (`demander` : la question d'Apple, la première fois seulement), et ce
   *  qui a été dit à Siri sans réseau, que l'appli ajoute à son ouverture (src/lib/siri.ts). */
  siri(o: { demander: boolean }): Promise<{ etat: 'oui' | 'non' | 'demander' }>
  siriAttente(): Promise<{ liste: { id: string; ligne: string; famille: string; moi?: string }[] }>
  /** Les prénoms, les lieux, les derniers événements : ce que Siri a besoin de savoir pour comprendre (il reste dans l'iPhone). */
  siriContexte(o: { json: string }): Promise<void>
  /** Le cerveau de Siri du moment (`code`), gardé s'il marche ; rend celui qu'il a. */
  siriCerveau(o: { empreinte: string; code?: string }): Promise<{ empreinte: string }>
  siriFait(o: { ids: string[] }): Promise<void>
  /** (depuis le 26 déc.) cette appli sait répondre, cocher, déplacer, supprimer, et faire sonner une tâche */
  siriRepond(): Promise<{ ok: boolean }>
  /** La liste « Courses » des Rappels d'Apple (src/lib/rappels.ts) : l'accès, ce qui y attend, et ce que la famille a déjà. */
  rappels(o: { demander: boolean }): Promise<{ etat: 'oui' | 'refuse' | 'demander'; nom?: string }>
  rappelsLire(): Promise<{ liste: { id: string; titre: string }[] }>
  rappelsPris(o: { ids: string[] }): Promise<void>
  /** Les sons doux des nuits du bébé (src/lib/sonsNuit.ts) : joués par l'iPhone lui-même, ils continuent écran verrouillé.
   *  `jouer` reçoit le fichier (`donnees`, en base64), la partie qui boucle (`debut`, `duree`), et dans combien de
   *  `secondes` il s'éteint, avec un `fondu` de fin. Rend toujours ce qui joue (`id` vide : rien). */
  sonCourt(o: DemandeSonCourt): Promise<{ joue: boolean }>
  sonNuit(o:
    | { action: 'jouer'; id: string; titre: string; donnees: string; debut: number; duree: number; secondes: number; fondu: number }
    | { action: 'minuterie'; secondes: number }
    | { action: 'pause' | 'reprendre' | 'arreter' | 'etat' }): Promise<{ id: string; pause: boolean; reste: number }>
  /** Le son a changé sans l'appli : écran verrouillé, appel, écouteurs retirés, fin de la minuterie. */
  addListener(nom: 'sonNuit', f: (e: { id: string; pause: boolean; reste: number }) => void): Promise<PluginListenerHandle>
  /** Le ticket est photographié : l'iPhone le lit (une à deux secondes). */
  addListener(nom: 'ticketPris', f: () => void): Promise<PluginListenerHandle>
  addListener(nom: 'ouvrir', f: (e: { chemin: string }) => void): Promise<PluginListenerHandle>
  /** Apple a changé le jeton de l'île dynamique. */
  addListener(nom: 'jetonDirect', f: (e: { jeton: string }) => void): Promise<PluginListenerHandle>
}

/** Vrai dans l'appli iPhone (le pont existe) ; sur le web et en démo, rien de tout ceci ne tourne. */
export const NATIF_IOS = Capacitor.getPlatform() === 'ios' && Capacitor.isNativePlatform()
export const pont = NATIF_IOS ? registerPlugin<Pont>('Nidoo') : null

/** L'appli installée connaît-elle cette méthode du pont ? La page web arrive par mise à jour à distance sur des
 *  applis construites avant qu'une méthode existe : on regarde la liste que la coque annonce, et on fait sans sinon. */
export function pontSait(methode: keyof Pont): boolean {
  if (!pont) return false
  type Entete = { name: string; methods?: { name: string }[] }
  const entetes = (window as unknown as { Capacitor?: { PluginHeaders?: Entete[] } }).Capacitor?.PluginHeaders
  return !!entetes?.find((e) => e.name === 'Nidoo')?.methods?.some((m) => m.name === methode)
}
