// Les jeux de soirée en direct (Elisa, 10 déc. : ses maquettes « T’avoues ou pas ? », « Classe-moi ça ! »,
// « Donne les rôles », « Grave à combien ? », et « Temps réel »). Chacun joue sur son téléphone, dans le salon de la
// famille pour ce jeu ; la base garde les réponses cachées jusqu'à la révélation
// (supabase/migrations/20261210020000_soirees_direct.sql). Version famille : pas d'ambiance « Spicy » ni de
// « Red flags » amoureux, et les pourcentages sont ceux de la famille, pas des chiffres inventés.

import { DILEMMES, QUESTIONS, TRIOS } from './jeuxSoiree'

// probable, trio, dilemme : les anciens jeux « sur un seul téléphone », passés en direct (Elisa, 12 déc.)
export type JeuDirect = 'avoues' | 'classe' | 'roles' | 'grave' | 'ecrit' | 'verites' | 'connait' | 'probable' | 'trio' | 'dilemme'
/** Les jeux en deux temps : on écrit en secret, puis on vote (ou la vedette valide). */
export const DEUX_TEMPS: JeuDirect[] = ['ecrit', 'verites', 'connait']
export type ActionDirect = 'entrer' | 'repondre' | 'reveler' | 'suivante' | 'quitter' | 'lire'
/** Ce qu'on joue à cette manche : le texte voyage avec le salon, pour que tous voient la même chose. */
export type ContenuDirect = {
  q?: string; titre?: string; items?: string[]; roles?: string[]; amb?: string; n?: number; vedette?: string
  /** une partie (Elisa, 12 déc. : « ils choisissent 10, 15 ou 20 questions, tirées au hasard ») : combien, l'ordre
   *  tiré, et où on en est. Sans total : on est encore aux réglages. */
  total?: number; tirage?: number[]; k?: number
}
export type ReponseDirect = boolean | number | string | number[] | string[] | (string | null)[] | { phrases: string[]; mensonge: number } | Record<string, number>
/** Ce que la base publie à l'étape 2, sans rien trahir. */
export type VueDirect = { cartes?: string[]; profils?: Record<string, string[]>; reponses?: Record<string, string> }
export interface SalonDirect {
  id: string
  family_id: string
  jeu: JeuDirect
  joueurs: string[]
  manche: number
  contenu: ContenuDirect
  ont_repondu: string[]
  /** null tant que ce n'est pas révélé. Jeux en deux temps : le secret (auteurs, mensonges) + votes */
  reponses: Record<string, ReponseDirect> | null
  etape?: number
  vue?: VueDirect | null
  revision: number
  maj: string
  ma_reponse: ReponseDirect | null
}

export type AmbianceDirect = { cle: string; label: string; emoji: string; fond: string }
type Manche = ContenuDirect

const titreQ = (amb: string, liste: string[]): Manche[] => liste.map((q, n) => ({ q, amb, n }))

// ───────────── T’avoues ou pas ? ─────────────
const AVOUES: Record<string, string[]> = {
  quotidien: [
    'As-tu déjà dit « je viens de voir ton message » alors que tu l’avais lu la veille ?',
    'As-tu déjà fait semblant d’être au téléphone pour éviter de saluer quelqu’un dans la rue ?',
    'As-tu déjà ri à une blague que tu n’avais pas du tout comprise ?',
    'As-tu déjà ouvert le frigo quatre fois de suite en espérant qu’un nouveau plat apparaisse ?',
    'As-tu déjà dit « j’arrive dans 5 minutes » alors que tu n’étais même pas habillé ?',
    'As-tu déjà tapé un calcul tout simple sur la calculatrice, juste pour être sûr ?',
    'As-tu déjà fait semblant de chercher quelque chose dans ton sac après t’être trompé de chemin ?',
    'As-tu déjà répondu « vous aussi » au serveur qui te souhaitait bon appétit ?',
    'As-tu déjà lu un message dans les notifications pour ne pas afficher « Vu » ?',
    'As-tu déjà fait semblant de dormir dans le train pour ne pas discuter ?',
    'As-tu déjà répété à voix haute une conversation imaginaire sous la douche ?',
    'As-tu déjà envoyé un message à la mauvaise personne… en parlant d’elle ?',
    'As-tu déjà gardé un vêtement neuf avec l’étiquette pendant des mois sans le porter ?',
    'As-tu déjà dit « on se fait ça très vite ! » en sachant que ça n’arriverait jamais ?',
    'As-tu déjà regardé l’heure sur ton téléphone et oublié l’heure deux secondes après ?',
    'As-tu déjà poussé une porte où il était écrit « Tirer » en gros ?',
    'As-tu déjà fait coucou à quelqu’un qui saluait la personne derrière toi ?',
    'As-tu déjà mangé directement dans la casserole pour éviter la vaisselle ?',
    'As-tu déjà baissé la musique en voiture pour mieux voir où te garer ?',
    'As-tu déjà mis cinq alarmes le matin… et toutes les éteindre ?',
    'As-tu déjà accepté des conditions générales sans en lire un seul mot ?',
    'As-tu déjà fait semblant de connaître une chanson pour suivre l’ambiance ?',
    'As-tu déjà enregistré 50 recettes sans jamais en cuisiner une seule ?',
    'As-tu déjà compté sur tes doigts un calcul pourtant évident ?',
    'As-tu déjà dit « j’ai plus de batterie » pour arrêter de répondre ?',
    'As-tu déjà porté un bas de pyjama en visio avec un haut tout propre ?',
    'As-tu déjà fait semblant de comprendre ce que le garagiste t’expliquait ?',
    'As-tu déjà envoyé un vocal de 4 minutes pour raconter un tout petit détail ?',
  ],
  famille: [
    'As-tu déjà mangé le dernier gâteau en cachette et remis la boîte vide dans le placard ?',
    'As-tu déjà accusé quelqu’un de la famille d’une bêtise que tu avais faite ?',
    'As-tu déjà fait semblant d’aimer un plat de la famille, par pure politesse ?',
    'As-tu déjà fouillé dans les cadeaux cachés avant Noël ou ton anniversaire ?',
    'As-tu déjà fait semblant de dormir quand quelqu’un entrait dans ta chambre le soir ?',
    'As-tu déjà cassé quelque chose à la maison et l’avoir recollé sans rien dire ?',
    'As-tu déjà dit « j’ai pas entendu mon téléphone » quand la famille t’appelait ?',
    'As-tu déjà emprunté les affaires d’un proche sans lui demander ?',
    'As-tu déjà filé aux toilettes pile au moment de débarrasser la table ?',
    'As-tu déjà menti sur l’heure à laquelle tu étais rentré à la maison ?',
    'As-tu déjà oublié l’anniversaire d’un proche et improvisé un cadeau à la dernière minute ?',
    'As-tu déjà donné en cachette un reste de ton assiette au chien ou au chat ?',
    'As-tu déjà raconté un souvenir d’enfance gênant d’un proche devant ses amis ?',
    'As-tu déjà fait semblant d’être malade pour éviter une sortie ou l’école ?',
    'As-tu déjà touché au chauffage alors qu’on t’avait dit de ne pas y toucher ?',
    'As-tu déjà écouté une conversation des grands derrière la porte ?',
    'As-tu déjà offert un cadeau que tu avais toi-même reçu ?',
    'As-tu déjà juré « c’est pas moi » alors que tout t’accusait ?',
    'As-tu déjà laissé trois gouttes au fond de la bouteille pour ne pas avoir à la jeter ?',
    'As-tu déjà regardé la suite d’une série en cachette avant tout le monde ?',
    'As-tu déjà imité quelqu’un de la famille dans son dos ?',
    'As-tu déjà caché une mauvaise note ou une lettre embêtante ?',
    'As-tu déjà gardé un secret de famille pendant des années ?',
  ],
  enfance: [
    'As-tu déjà fait semblant de dormir pour qu’on te porte jusqu’au lit ?',
    'As-tu déjà caché des légumes sous ta serviette ?',
    'As-tu déjà coupé les cheveux d’une poupée… ou les tiens ?',
    'As-tu déjà fait une cabane avec tous les coussins du salon ?',
    'As-tu déjà imité la signature de tes parents ?',
    'As-tu déjà goûté de la pâte à modeler ou de la colle ?',
    'As-tu déjà eu peur de quelque chose caché sous ton lit ?',
    'As-tu déjà parlé à tes peluches comme à de vrais amis ?',
    'As-tu déjà eu un ami imaginaire ?',
    'As-tu déjà dessiné sur un mur de la maison ?',
    'As-tu déjà essayé de rester éveillé pour voir le Père Noël ou la petite souris ?',
    'As-tu déjà perdu exprès à un jeu pour faire plaisir à quelqu’un ?',
    'As-tu déjà eu un fou rire impossible à arrêter en classe ?',
    'As-tu déjà cru qu’un arbre allait pousser dans ton ventre après avoir avalé un pépin ?',
    'As-tu déjà joué à « le sol, c’est de la lave » ?',
    'As-tu déjà enterré un trésor dans le jardin ?',
    'As-tu déjà appelé ta maîtresse ou ton maître « maman » ou « papa » ?',
    'As-tu déjà mangé un bonbon tombé par terre ?',
    'As-tu déjà boudé une journée entière pour une broutille ?',
    'As-tu déjà échangé ton goûter contre un meilleur à la récré ?',
  ],
}

// ───────────── Classe-moi ça ! ─────────────
const CLASSE: Record<string, { titre: string; rondes: [string, string, string][] }> = {
  genant: {
    titre: 'Du moins gênant au pire…',
    rondes: [
      ['Dire « vous aussi » au serveur qui te souhaite bon appétit', 'Faire coucou à quelqu’un qui saluait derrière toi', 'Appeler ta maîtresse « maman »'],
      ['Se dire au revoir puis marcher dans la même direction pendant 3 minutes', 'Pousser une porte où il est écrit « Tirer » devant tout le monde', 'Envoyer un vocal où tu râles sur quelqu’un… à cette personne'],
      ['Rire à une blague que tu n’as pas entendue', 'Avoir un bout de salade entre les dents toute la journée', 'Se tromper de prénom deux fois de suite'],
      ['Tendre la main alors que l’autre fait la bise', 'Se recoiffer dans la vitre d’une voiture… où quelqu’un est assis', 'Oublier de couper son micro en visio en râlant'],
      ['Dire « à demain » à ton coiffeur', 'Trébucher sur du plat en traversant la rue', 'Avoir le ventre qui gargouille pendant une minute de silence'],
      ['Ouvrir la portière de la voiture d’un inconnu', 'Applaudir tout seul à la fin d’un film au cinéma', 'Faire un bruit bizarre en retenant un éternuement'],
      ['Rester coincé dans les toilettes chez quelqu’un', 'Ne pas reconnaître quelqu’un qui te parle comme à un vieil ami', 'Envoyer la capture d’une conversation à la personne de la conversation'],
      ['Faire un check du poing alors que l’autre tape dans la main', 'Raconter une très longue histoire que personne n’écoute', 'Faire répéter trois fois puis répondre « oui oui haha »'],
      ['Sortir des toilettes avec du papier collé sous la chaussure', 'Dire « bisous » par réflexe au livreur', 'Arroser la table voisine en ouvrant une bouteille secouée'],
      ['Attendre 10 minutes devant une caisse fermée', 'Voir sa carte refusée pour un café devant toute la file', 'Se faire surprendre en train de danser seul au feu rouge'],
      ['Garder la braguette ouverte pendant tout un exposé', 'Souffler 30 secondes sur une bougie magique', 'Dire « merci » quand quelqu’un te dit « pardon »'],
      ['Faire un clin d’œil sans faire exprès à un inconnu', 'Offrir le même cadeau que la personne juste avant toi', 'Laisser un message sur répondeur sans savoir raccrocher'],
    ],
  },
  manies: {
    titre: 'De la moins agaçante à la pire…',
    rondes: [
      ['Ne jamais mettre de majuscules dans ses messages', 'Applaudir quand l’avion atterrit', 'Mettre le lait avant les céréales'],
      ['Regarder des vidéos sans écouteurs dans le train', 'Manger la pizza au couteau et à la fourchette', 'Dormir avec des chaussettes en plein mois de juillet'],
      ['Garder 14 000 notifications non lues', 'Être toujours en retard de 45 minutes', 'Répondre « ok. » avec un point à un long message'],
      ['Laisser deux gouttes de lait dans la brique', 'Ranger la boîte de céréales vide dans le placard', 'Ne jamais remplacer le rouleau de papier toilette'],
      ['Envoyer des vocaux de 5 minutes', 'Écrire « mdr » dans un mail sérieux', 'Mettre six alarmes le week-end'],
      ['Mâcher la bouche ouverte', 'Faire craquer ses doigts toutes les 5 minutes', 'Siffler la même chanson toute la journée'],
      ['Lire la fin d’un livre en premier', 'Regarder la suite d’une série sans les autres', 'Raconter la fin d’un film pendant le film'],
      ['Laisser la vaisselle « tremper » quatre jours', 'Prendre une douche de 40 minutes', 'Laisser toutes les lumières allumées'],
      ['Couper la parole à tout le monde', 'Tout ramener à soi', 'Avoir toujours raison, même avec la preuve du contraire'],
      ['Monter le chauffage à 25 °C', 'Ouvrir toutes les fenêtres en hiver', 'Changer de chaîne toutes les 30 secondes'],
    ],
  },
  galeres: {
    titre: 'Du moins pire à la galère ultime…',
    rondes: [
      ['Un chargeur qui ne marche que penché à 43°', 'Marcher en chaussettes dans une flaque dans la cuisine', 'Découvrir que ton téléphone n’a pas chargé, 5 minutes avant de partir'],
      ['Éternuer juste après s’être maquillé', 'Faire tomber sa tartine côté confiture sur le tapis', 'Rater son train de 12 secondes sous les yeux du conducteur'],
      ['Un moustique à l’oreille dès que tu éteins la lumière', 'Se cogner le petit orteil contre le lit en pleine nuit', 'Un avis de passage alors que tu attendais le colis à la maison'],
      ['La manche qui glisse dans l’eau en se lavant les mains', 'Une lessive avec un mouchoir oublié dans une poche', 'Plus de papier toilette… une fois assis'],
      ['Une chanson agaçante dans la tête pendant 48 heures', 'Se brûler le palais à la première bouchée de pizza', 'Perdre 2 heures de travail non enregistré'],
      ['Renverser tout le paquet de chips sur le canapé', 'Se réveiller 4 minutes avant le réveil', 'Rester bloqué dans l’ascenseur avec 1 % de batterie'],
      ['Un bouton qui fait mal pile dans le nez', 'Sortir sans parapluie juste avant l’averse du siècle', 'Oublier ses écouteurs avant 4 heures de train'],
      ['Se couper avec une feuille de papier', 'Avoir le hoquet pendant un moment sérieux', 'Faire tomber ses clés dans une grille d’égout'],
      ['Une fermeture éclair bloquée à mi-chemin', 'Boire une gorgée de café froid en le croyant chaud', 'Des travaux à la perceuse à 7 h 30 un samedi'],
      ['Casser la mine de son crayon trois fois de suite', 'Faire la queue 40 minutes dans la mauvaise file', 'Une araignée géante au plafond, juste au-dessus du lit'],
      ['Un lacet qui se défait toutes les 5 minutes sous la pluie', 'Une livraison sans couverts ni sauce', 'Le Wi-Fi qui coupe pile au moment d’envoyer un devoir'],
      ['Se mordre la joue deux fois au même endroit', 'Le pied tout endormi au moment de se lever', 'Faire tomber son téléphone écran contre le gravier'],
    ],
  },
}

// ───────────── Donne les rôles ─────────────
const ROLES: Record<string, { q: string; roles: [string, string, string] }[]> = {
  vacances: [
    { q: 'Vous partez en vacances. Qui gère le budget, qui choisit le logement et qui a déjà perdu son passeport ?', roles: ['💰 Gère le budget', '🏡 Choisit le logement', '🛂 A déjà perdu son passeport'] },
    { q: 'Road-trip improvisé de 1 200 km. Qui conduit toute la nuit, qui gère la musique et qui s’endort dès le péage ?', roles: ['🚗 Conduit toute la nuit', '🎵 Gère la musique', '😴 S’endort dès le péage'] },
    { q: 'Départ à l’aéroport à 6 h du matin. Qui arrive 3 h en avance, qui a une valise trop lourde et qui court à l’embarquement ?', roles: ['⏰ Arrive 3 h en avance', '🧳 Valise trop lourde', '🏃 Court à l’embarquement'] },
    { q: 'Journée plage sous 36 °C. Qui oublie la crème solaire, qui trouve la meilleure place et qui surveille les sacs ?', roles: ['🦞 Oublie la crème solaire', '🕶️ Trouve la meilleure place', '🎒 Surveille les sacs'] },
    { q: 'Randonnée en montagne. Qui lit la carte à l’envers, qui porte tout le pique-nique et qui abandonne après 15 minutes ?', roles: ['🗺️ Lit la carte à l’envers', '🥪 Porte le pique-nique', '🏳️ Abandonne après 15 min'] },
    { q: 'Vacances dans un pays inconnu. Qui sympathise avec tout le monde, qui commande au hasard et qui se perd dans le métro ?', roles: ['🗣️ Sympathise avec tout le monde', '🍽️ Commande au hasard', '🚇 Se perd dans le métro'] },
    { q: 'Séjour au ski. Qui filme tout sur la piste verte, qui tombe devant le télésiège et qui file direct à la raclette ?', roles: ['📸 Filme sur la piste verte', '⛷️ Tombe au télésiège', '🧀 File à la raclette'] },
    { q: 'Camping sous la tente. Qui monte la tente en 3 minutes, qui panique pour un insecte et qui allume le feu ?', roles: ['⛺ Monte la tente en 3 min', '🕷️ Panique pour un insecte', '🔥 Allume le feu de camp'] },
    { q: 'Visite d’une grande ville. Qui veut faire six musées par jour, qui repère les cafés et qui prend 400 photos ?', roles: ['🏛️ Veut faire six musées', '☕ Repère les cafés', '📱 Prend 400 photos'] },
    { q: 'Dernier jour avant le retour. Qui dépense tout en souvenirs, qui oublie son chargeur et qui organise le ménage ?', roles: ['🛍️ Dépense tout en souvenirs', '🔌 Oublie son chargeur', '🧹 Organise le ménage'] },
  ],
  famille: [
    { q: 'Grand repas du dimanche. Qui cuisine comme un chef, qui sort les souvenirs gênants et qui échappe à la vaisselle ?', roles: ['👨‍🍳 Cuisine comme un chef', '📸 Sort les souvenirs gênants', '🙈 Échappe à la vaisselle'] },
    { q: 'Une fête surprise à organiser. Qui gère tout, qui gaffe sur la surprise et qui arrive les mains vides ?', roles: ['📋 Gère tout', '🙊 Gaffe sur la surprise', '🎁 Arrive les mains vides'] },
    { q: 'Panne d’électricité à la maison. Qui garde son calme, qui panique à 4 % de batterie et qui vide le congélateur ?', roles: ['🔦 Garde son calme', '🪫 Panique à 4 % de batterie', '🍦 Vide le congélateur'] },
    { q: 'Déménagement à 8 h du matin. Qui porte le canapé, qui emballe chaque verre et qui supervise les bras croisés ?', roles: ['💪 Porte le canapé', '📦 Emballe chaque verre', '🧐 Supervise les bras croisés'] },
    { q: 'Courses sans liste. Qui compare tous les prix, qui remplit le chariot de bonbons et qui oublie l’essentiel ?', roles: ['🧮 Compare tous les prix', '🍪 Remplit de bonbons', '🤦 Oublie l’essentiel'] },
    { q: 'Un secret de famille tombe. Qui enquête comme un détective, qui le répète en 10 minutes et qui ne dit rien ?', roles: ['🕵️ Enquête comme un détective', '🗣️ Le répète en 10 minutes', '🤐 Ne dit rien'] },
    { q: 'Montage d’un meuble en kit. Qui lit toute la notice, qui monte une planche à l’envers et qui perd la dernière vis ?', roles: ['📖 Lit toute la notice', '🔨 Monte à l’envers', '🔩 Perd la dernière vis'] },
    { q: 'Le groupe de la famille déborde. Qui envoie des vocaux de 5 minutes, qui répond trois jours après et qui met juste des pouces ?', roles: ['🎙️ Vocaux de 5 minutes', '🐢 Répond trois jours après', '👍 Met juste des pouces'] },
    { q: 'Après-midi jeux de société. Qui lit les règles pendant 20 minutes, qui triche en douce et qui est mauvais perdant ?', roles: ['📜 Lit toutes les règles', '🃏 Triche en douce', '🌋 Mauvais perdant'] },
    { q: 'Un chiot arrive à la maison. Qui le gâte en cachette, qui nettoie les bêtises et qui lui parle comme à un bébé ?', roles: ['🦴 Le gâte en cachette', '🧽 Nettoie les bêtises', '🥺 Lui parle comme à un bébé'] },
  ],
  fetes: [
    { q: 'Grande fête d’anniversaire. Qui met l’ambiance sur la piste, qui disparaît sans dire au revoir et qui parle une heure au DJ ?', roles: ['💃 Met l’ambiance', '👻 Disparaît en douce', '🎧 Parle une heure au DJ'] },
    { q: 'Soirée karaoké en famille. Qui garde le micro, qui filme tout et qui refuse de chanter ?', roles: ['🎤 Garde le micro', '📹 Filme tout', '🙅 Refuse de chanter'] },
    { q: 'Réveillon de Noël. Qui ouvre ses cadeaux avant l’heure, qui s’endort sur le canapé et qui reprend trois fois du dessert ?', roles: ['🎁 Ouvre avant l’heure', '😴 S’endort sur le canapé', '🍰 Reprend trois fois du dessert'] },
    { q: 'Soirée déguisée. Qui prépare son costume deux mois avant, qui improvise avec un drap et qui vient sans déguisement ?', roles: ['🎭 Prépare deux mois avant', '👻 Improvise avec un drap', '👕 Vient sans déguisement'] },
    { q: 'Blind-test acharné. Qui trouve le titre en une demi-seconde, qui invente les paroles et qui conteste tous les points ?', roles: ['⚡ Trouve en une demi-seconde', '🎶 Invente les paroles', '⚖️ Conteste tous les points'] },
    { q: 'Mariage d’un cousin. Qui pleure pendant les discours, qui lance la chenille et qui attrape le bouquet ?', roles: ['😭 Pleure aux discours', '🐛 Lance la chenille', '💐 Attrape le bouquet'] },
    { q: 'Lendemain de fête. Qui est en forme dès 8 h, qui finit les restes au petit-déjeuner et qui range tout seul ?', roles: ['☀️ En forme dès 8 h', '🍕 Finit les restes', '🧹 Range tout seul'] },
    { q: 'Soirée pyjama. Qui raconte des histoires qui font peur, qui s’endort le premier et qui pille les bonbons ?', roles: ['👻 Histoires qui font peur', '💤 S’endort le premier', '🍬 Pille les bonbons'] },
    { q: 'Feu d’artifice du 14 juillet. Qui trouve la meilleure place, qui a peur du bruit et qui filme tout le spectacle ?', roles: ['📍 Trouve la meilleure place', '🙉 A peur du bruit', '📱 Filme tout le spectacle'] },
    { q: 'Galette des rois. Qui triche pour avoir la fève, qui garde la couronne toute la journée et qui fait le service sous la table ?', roles: ['👀 Triche pour la fève', '👑 Garde la couronne', '🙋 Fait le service sous la table'] },
  ],
}

// ───────────── Grave à combien ? ─────────────
const GRAVE: Record<string, string[]> = {
  quotidien: [
    'Quelqu’un regarde l’épisode suivant de votre série sans toi.',
    'Un proche te raconte la fin d’un film que tu devais voir ce soir.',
    'Quelqu’un mange la dernière part de gâteau que tu t’étais gardée.',
    'Un ami dit « j’arrive dans 5 minutes » alors qu’il n’est pas encore parti.',
    'Toute la bande sort sans toi, par oubli.',
    'Quelqu’un t’emprunte ton pull préféré et te le rend six mois plus tard.',
    'Un proche dit « j’ai pas faim » au resto, puis mange la moitié de tes frites.',
    'Quelqu’un annule un plan prévu depuis deux semaines, 10 minutes avant.',
    'Un ami lit ton message, reste en ligne, mais répond deux jours plus tard.',
    'Quelqu’un répond juste « ok. » à ton message de douze lignes.',
  ],
  famille: [
    'Quelqu’un de la famille raconte une anecdote gênante sur toi devant tes amis.',
    'Quelqu’un laisse deux gouttes de lait dans la brique au frigo.',
    'Un proche lit ton écran par-dessus ton épaule.',
    'Quelqu’un laisse sa vaisselle sale « tremper » quatre jours.',
    'Quelqu’un laisse sonner six alarmes à 6 h 30 le week-end.',
    'On oublie ton anniversaire jusqu’à 22 h.',
    'Quelqu’un prend une douche de 40 minutes et vide toute l’eau chaude.',
    'Un proche mange le plat que tu t’étais préparé pour le lendemain.',
    'Quelqu’un t’accuse d’une bêtise devant tout le monde alors que c’était lui.',
    'Un proche utilise ta brosse à dents par erreur.',
  ],
  copains: [
    'Un copain raconte à tout le monde un secret que tu lui avais confié.',
    'Un ami te laisse en « Vu » et publie une story deux minutes après.',
    'Quelqu’un publie une photo de groupe où tu as les yeux fermés, parce que lui est bien dessus.',
    'Un ami envoie la capture de votre conversation dans un autre groupe.',
    'Ton meilleur ami part en vacances sans te prévenir.',
    'Quelqu’un gagne à un jeu en trichant et refuse de l’avouer.',
    'Un ami t’emprunte ton jeu préféré et le perd.',
    'Quelqu’un choisit toujours le film… et c’est toujours un film d’horreur.',
    'Un copain répond « fais comme tu veux » alors qu’il est clairement vexé.',
    'Un ami copie ta tenue le lendemain du jour où tu l’as portée.',
  ],
}

// ───────────── Qui l’a écrit ? ─────────────
const ECRIT: Record<string, string[]> = {
  dossiers: [
    'Ton pire souvenir de vacances en 5 mots max ?',
    'Ton excuse la plus bidon pour éviter une sortie ?',
    'Ce que tu fais dès que tu es seul à la maison ?',
    'Ton achat le plus inutile ?',
    'Ta recherche internet la plus gênante ?',
    'Le truc le plus bizarre dans le frigo en ce moment ?',
    'Ton talent totalement inutile ?',
    'Ce qui t’énerve en une demi-seconde ?',
    'Ton mensonge d’enfant le plus culotté ?',
    'Le titre de ta biographie en 4 mots ?',
  ],
  voyages: [
    'L’objet que tu mets toujours en premier dans ta valise ?',
    'Ta plus grosse galère dans les transports ?',
    'Ta règle d’or en vacances ?',
    'Le plat le plus étrange que tu aies goûté ?',
    'Ce que tu oublies à chaque départ ?',
    'Ton voisin idéal dans le train ou l’avion ?',
    'La ville où tu pourrais vivre demain ?',
    'Ton pire réflexe de touriste ?',
    'Le souvenir le plus kitsch que tu aies rapporté ?',
    'Ce que tu fais 10 minutes avant de fermer la valise ?',
  ],
  pepites: [
    'Ton avis impopulaire assumé ?',
    'La chanson qui te fait lever d’un coup ?',
    'Ton super-pouvoir rêvé au quotidien ?',
    'La première chose que tu ferais en gagnant au loto ?',
    'Ce qui t’agace le plus chez les autres ?',
    'Le film ou dessin animé que tu connais par cœur ?',
    'Ton grignotage préféré du soir ?',
    'La chose la plus « adulte » que tu aies faite récemment ?',
    'Ton mot ou ton tic de langage préféré ?',
    'Ce qu’on dirait de toi dans un documentaire animalier ?',
  ],
}

// ───────────── Deux vérités, un mensonge ─────────────
const VERITES: Record<string, string[]> = {
  insolite: [
    'Anecdotes et expériences improbables', 'Talents cachés et petites manies', 'Souvenirs d’enfance et d’école',
    'Voyages et galères mémorables', 'Nourriture et cuisine', 'Sport et aventures', 'Téléphone et écrans',
    'Peurs et phobies improbables', 'Films, séries et musique', 'Habitudes du quotidien',
  ],
  famille: [
    'Secrets et souvenirs de famille', 'À la maison', 'À table', 'Les vacances en famille', 'Nos fêtes et anniversaires',
    'Les animaux de la maison', 'Les trajets en voiture', 'Les cadeaux', 'Nos week-ends', 'Les bêtises en famille',
  ],
  enfance: [
    'À l’école', 'Mes jouets préférés', 'Mes plus grosses bêtises', 'Les copains d’avant', 'Mes peurs d’enfant',
    'Les vacances d’été', 'Ce que je voulais faire plus tard', 'Les dessins animés', 'Les sorties scolaires',
    'Mes anniversaires d’enfance',
  ],
}

// ───────────── Qui me connaît ? ─────────────
const CONNAIT: Record<string, string[]> = {
  gouts: [
    'Mon plat préféré absolu ?', 'Ma boisson préférée au café ?', 'Mon dessert préféré ?', 'Ma saison préférée ?',
    'La musique que je mets en voiture ?', 'Mon film ou dessin animé culte ?', 'Mon parfum de glace préféré ?',
    'Mon fast-food préféré ?', 'Ma couleur préférée pour m’habiller ?', 'La ville de mes rêves ?',
  ],
  habitudes: [
    'La première chose que je fais au réveil ?', 'Mon activité préférée un dimanche de pluie ?',
    'Ma plus grande qualité, selon mes proches ?', 'Mon petit défaut assumé ?', 'Ce qui me fait rire à coup sûr ?',
    'Mon appli préférée sur le téléphone ?', 'Mon réflexe quand je suis stressé ?', 'Mon heure idéale pour aller dormir ?',
    'Mon moyen de transport préféré ?', 'Ce que je commande toujours au restaurant ?',
  ],
  secrets: [
    'Ma plus grande peur ?', 'Le métier dont je rêvais petit ?', 'Mon talent caché ?',
    'Ce que j’emporterais sur une île déserte ?', 'La personne de la famille que j’appelle en premier en cas de galère ?',
    'Mon grand rêve pour les 5 prochaines années ?', 'Le cadeau qui me ferait plaisir à coup sûr ?',
    'Ma chanson « honteuse » préférée ?', 'Mon super-pouvoir rêvé ?', 'Ma devise dans la vie ?',
  ],
}

export const AMBIANCES_DIRECT: Record<JeuDirect, AmbianceDirect[]> = {
  probable: [
    { cle: 'classique', label: 'Classique', emoji: '⭐', fond: '#FFFFFF' },
    { cle: 'famille', label: 'Famille', emoji: '🏠', fond: '#DDD6FE' },
    { cle: 'couples', label: 'En couple', emoji: '💞', fond: '#FDA4AF' },
  ],
  // une seule pioche : pas de choix d'ambiance à l'écran
  trio: [{ cle: 'tout', label: 'Tout', emoji: '🎁', fond: '#FFFFFF' }],
  dilemme: [{ cle: 'tout', label: 'Tout', emoji: '🤔', fond: '#FFFFFF' }],
  ecrit: [
    { cle: 'dossiers', label: 'Dossiers', emoji: '😂', fond: '#FFFFFF' },
    { cle: 'voyages', label: 'Voyages', emoji: '✈️', fond: '#DDD6FE' },
    { cle: 'pepites', label: 'Pépites', emoji: '🔥', fond: '#FDA4AF' },
  ],
  verites: [
    { cle: 'insolite', label: 'Insolite', emoji: '🎭', fond: '#FFFFFF' },
    { cle: 'famille', label: 'Famille', emoji: '🏠', fond: '#DDD6FE' },
    { cle: 'enfance', label: 'Enfance', emoji: '🧸', fond: '#FDA4AF' },
  ],
  connait: [
    { cle: 'gouts', label: 'Goûts', emoji: '🍔', fond: '#FFFFFF' },
    { cle: 'habitudes', label: 'Habitudes', emoji: '🧠', fond: '#DDD6FE' },
    { cle: 'secrets', label: 'Secrets', emoji: '🔮', fond: '#FDA4AF' },
  ],
  avoues: [
    { cle: 'quotidien', label: 'Quotidien', emoji: '📱', fond: '#FFFFFF' },
    { cle: 'famille', label: 'Famille', emoji: '🏠', fond: '#DDD6FE' },
    { cle: 'enfance', label: 'Enfance', emoji: '🧸', fond: '#FDA4AF' },
  ],
  classe: [
    { cle: 'genant', label: 'Gênant', emoji: '😬', fond: '#FFFFFF' },
    { cle: 'manies', label: 'Manies', emoji: '🙃', fond: '#FDA4AF' },
    { cle: 'galeres', label: 'Galères', emoji: '💀', fond: '#DDD6FE' },
  ],
  roles: [
    { cle: 'vacances', label: 'Vacances', emoji: '✈️', fond: '#FFFFFF' },
    { cle: 'famille', label: 'Famille', emoji: '🏠', fond: '#DDD6FE' },
    { cle: 'fetes', label: 'Fêtes', emoji: '🎉', fond: '#FDA4AF' },
  ],
  grave: [
    { cle: 'quotidien', label: 'Quotidien', emoji: '📺', fond: '#FFFFFF' },
    { cle: 'famille', label: 'Famille', emoji: '🏠', fond: '#DDD6FE' },
    { cle: 'copains', label: 'Copains', emoji: '🤝', fond: '#FDA4AF' },
  ],
}

/** Toutes les manches d'une ambiance, dans l'ordre. */
export function manches(jeu: JeuDirect, amb: string): Manche[] {
  if (jeu === 'avoues') return titreQ(amb, AVOUES[amb] ?? [])
  if (jeu === 'grave') return titreQ(amb, GRAVE[amb] ?? [])
  if (jeu === 'ecrit') return titreQ(amb, ECRIT[amb] ?? [])
  if (jeu === 'verites') return titreQ(amb, VERITES[amb] ?? [])
  if (jeu === 'connait') return titreQ(amb, CONNAIT[amb] ?? [])
  if (jeu === 'probable') return titreQ(amb, QUESTIONS[amb as keyof typeof QUESTIONS] ?? [])
  if (jeu === 'trio') return TRIOS.map((t, n) => ({ items: t.map((c) => c.nom), amb, n }))
  if (jeu === 'dilemme') return DILEMMES.map((d, n) => ({ items: [d.a, d.b], amb, n }))
  if (jeu === 'classe') {
    const c = CLASSE[amb]
    return c ? c.rondes.map((items, n) => ({ titre: c.titre, items: [...items], amb, n })) : []
  }
  return (ROLES[amb] ?? []).map((r, n) => ({ q: r.q, roles: [...r.roles], amb, n }))
}
export const unite: Record<JeuDirect, string> = { avoues: 'questions', classe: 'manches', roles: 'scénarios', grave: 'situations', ecrit: 'questions', verites: 'thèmes', connait: 'questions', probable: 'questions', trio: 'trios', dilemme: 'dilemmes' }

/** La manche suivante de la même ambiance (au hasard pour commencer, ou après une manche écrite par la famille). */
export function prochaine(jeu: JeuDirect, c: ContenuDirect | null, amb?: string): ContenuDirect {
  const a = amb ?? c?.amb ?? AMBIANCES_DIRECT[jeu][0].cle
  const liste = manches(jeu, a)
  const n = !amb && c && typeof c.n === 'number' && c.amb === a ? (c.n + 1) % liste.length : Math.floor(Math.random() * liste.length)
  return liste[n]
}

/** Les longueurs de partie qu'on propose. */
export const LONGUEURS = [10, 15, 20] as const

const melange = (n: number) => {
  const t = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[t[i], t[j]] = [t[j], t[i]]
  }
  return t
}

/** Une partie neuve : « total » manches de l'ambiance, tirées au hasard, sans doublon. */
export function demarrer(jeu: JeuDirect, amb: string, total: number): ContenuDirect {
  const liste = manches(jeu, amb)
  const tirage = melange(liste.length).slice(0, Math.max(1, Math.min(total, liste.length)))
  return { ...liste[tirage[0]], total: tirage.length, tirage, k: 0 }
}

/** La manche d'après dans la partie, ou null : c'était la dernière. */
export function suivanteDansPartie(jeu: JeuDirect, c: ContenuDirect): ContenuDirect | null {
  const { tirage, total, k = 0, amb } = c
  if (!tirage || !total || !amb || k + 1 >= total) return null
  const liste = manches(jeu, amb)
  const m = liste[tirage[k + 1]]
  return m ? { ...m, total, tirage, k: k + 1 } : null
}

/** Garde le fil de la partie sur une manche écrite par la famille (elle ne compte pas dans le total). */
export const dansLaPartie = (c: ContenuDirect, de: ContenuDirect): ContenuDirect =>
  de.total ? { ...c, amb: c.amb ?? de.amb, total: de.total, tirage: de.tirage, k: de.k } : c

/** Le titre de l'échelle d'une manche « Classe-moi » écrite par la famille. */
export const titreClasse = (amb: string | undefined) => CLASSE[amb ?? 'genant']?.titre ?? 'Du moins pire au pire…'

/** Les badges des rangs, du moins pire au pire. */
export const RANGS = [
  { label: 'Ça passe', fond: '#6EE7B7', rot: '-4deg' },
  { label: 'Malaise', fond: '#FDE047', rot: '3deg' },
  { label: 'Le pire', fond: '#FB7185', rot: '-3deg' },
]

export function thermo(n: number) {
  if (n <= 2) return { fond: '#6EE7B7', label: 'Chill absolu 🧊' }
  if (n <= 4) return { fond: '#A7F3D0', label: 'Pas très grave 😎' }
  if (n <= 6) return { fond: '#FDE047', label: 'Moyen 😬' }
  if (n <= 8) return { fond: '#FB923C', label: 'Vraiment limite 🔥' }
  return { fond: '#FB7185', label: 'Impardonnable 🚨' }
}

/** Le joueur le plus « chaos » : celui dont le classement s'éloigne le plus des autres (la maquette). */
export function chaos(classements: [string, number[]][]): string | null {
  if (classements.length < 2) return null
  let max = -1
  let qui: string | null = null
  for (const [a, ra] of classements) {
    let d = 0
    for (const [b, rb] of classements) if (a !== b) d += ra.reduce((s, r, i) => s + Math.abs(r - (rb[i] ?? r)), 0)
    if (d > max) {
      max = d
      qui = a
    }
  }
  return max > 0 ? qui : null
}

const DEMO_ECRIT = ['Valise perdue à la gare', 'Je plaide coupable !', 'Demandez à ma mère', 'Une chaussette orpheline', 'Toujours en retard mais stylé', 'Trop de goûters, zéro plan']
const DEMO_VERITES = [
  { phrases: ['J’ai déjà dormi dans un aéroport', 'Je n’ai jamais cassé un os', 'J’ai gagné un concours de chant'], mensonge: 2 },
  { phrases: ['Je sais jongler avec 3 mandarines', 'J’ai peur des pigeons', 'J’ai déjà sauté en parachute'], mensonge: 2 },
  { phrases: ['Je trie mes livres par couleur', 'J’ai vécu un an au Canada', 'Je déteste les olives'], mensonge: 1 },
]
const DEMO_CONNAIT = ['Des pâtes', 'La raclette', 'Aucune idée !', 'Un bon gâteau', 'Le chocolat chaud']
/** Ce que dit un proche fictif du mode démo, à l'étape 1 des jeux en deux temps. */
export function ecritAuHasard(jeu: JeuDirect, rang = 0, graine = 0): ReponseDirect {
  // rang : la place du proche dans le salon, pour que deux proches n'écrivent jamais la même chose
  const pris = <T,>(l: T[]) => l[(graine + rang) % l.length]
  if (jeu === 'ecrit') return pris(DEMO_ECRIT)
  if (jeu === 'verites') return pris(DEMO_VERITES)
  return pris(DEMO_CONNAIT)
}

/** Une réponse au hasard, pour les proches fictifs du mode démo. */
export function reponseAuHasard(jeu: JeuDirect, joueurs: string[]): ReponseDirect {
  if (jeu === 'avoues') return Math.random() < 0.6
  if (jeu === 'grave') return Math.floor(Math.random() * 11)
  if (jeu === 'classe' || jeu === 'trio') return [1, 2, 3].sort(() => Math.random() - 0.5)
  if (jeu === 'dilemme') return Math.random() < 0.5 ? 0 : 1
  if (jeu === 'probable') return joueurs[Math.floor(Math.random() * joueurs.length)]
  const m = [...joueurs].sort(() => Math.random() - 0.5)
  return joueurs.length >= 3 ? m.slice(0, 3) : [0, 1, 2].map(() => joueurs[Math.floor(Math.random() * joueurs.length)])
}
