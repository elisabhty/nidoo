import type { HouseType, ThoughtKind } from './types'

/** color : la pastille de l'humeur dans la bulle au-dessus de chacun, devant la maison. */
export const MOODS: { key: string; label: string; color: string }[] = [
  { key: 'heureux', label: 'Au top', color: '#F5B700' },
  { key: 'serein', label: 'Zen', color: '#12A594' },
  { key: 'motive', label: 'Enthousiaste', color: '#F76B15' },
  { key: 'fete', label: 'En joie', color: '#D6409F' },
  { key: 'nostalgique', label: 'Un brin nostalgique', color: '#6E56CF' },
  { key: 'bof', label: 'Bof', color: '#9A94A8' },
  { key: 'fatigue', label: 'Fatigue', color: '#8E8AA6' },
  { key: 'malade', label: 'Pas en forme', color: '#6FA36B' },
  { key: 'stresse', label: 'Stress', color: '#E5484D' },
  { key: 'agace', label: 'Agacé', color: '#EF7D3C' },
  { key: 'triste', label: 'Coup de mou', color: '#3E9BE9' },
  { key: 'chagrin', label: 'Triste', color: '#4F7BD9' },
]
/** Pour la figurine de la maison, qui n'a que les huit premiers visages : la plus proche des nouvelles humeurs. */
export const VISAGE_PROCHE: Record<string, string> = { malade: 'fatigue', agace: 'stresse', chagrin: 'triste' }
export const moodOf = (key: string | null) => MOODS.find((m) => m.key === key) ?? null

export const AVATARS: { key: string; label: string }[] = [
  { key: 'panda', label: 'Panda' }, { key: 'renard', label: 'Renard' }, { key: 'ours', label: 'Ours' },
  { key: 'lapin', label: 'Lapin' }, { key: 'chat', label: 'Chat' }, { key: 'chien', label: 'Chien' },
  { key: 'hibou', label: 'Hibou' }, { key: 'koala', label: 'Koala' }, { key: 'lion', label: 'Lion' },
  { key: 'pingouin', label: 'Pingouin' }, { key: 'grenouille', label: 'Grenouille' }, { key: 'licorne', label: 'Licorne' },
]

export const COLORS: Record<string, { bg: string; deep: string; ring: string }> = {
  lavande: { bg: '#EFE8FD', deep: '#D5C6F7', ring: '#9B7FEA' },
  peche: { bg: '#FFEEE2', deep: '#FFD0B3', ring: '#F58B5C' },
  mousse: { bg: '#E6F5E9', deep: '#C3E6CB', ring: '#62B67A' },
  ciel: { bg: '#E3F1FC', deep: '#BDDDF7', ring: '#5AA3E0' },
  rose: { bg: '#FDE6EE', deep: '#F9C4D5', ring: '#E77BA0' },
  soleil: { bg: '#FDF3D2', deep: '#F9E19B', ring: '#E0B02F' },
}
export const COLOR_KEYS = Object.keys(COLORS)

export const HOUSES: { key: HouseType; label: string; hint: string }[] = [
  { key: 'maison', label: 'Le Cocon', hint: 'Doux et plein de tendresse' },
  { key: 'appartement', label: 'La Vie Citadine', hint: 'Un petit monde à partager' },
  { key: 'chalet', label: 'Le Refuge', hint: 'Plein de chaleur et de moments ensemble' },
]

export const THOUGHTS: { key: ThoughtKind; label: string; said: string }[] = [
  { key: 'coeur', label: 'Je pense à toi', said: 'pense à toi' },
  { key: 'calin', label: 'Un gros câlin', said: 't’envoie un gros câlin' },
  { key: 'courage', label: 'Courage !', said: 't’envoie du courage' },
  { key: 'bisou', label: 'Bisous', said: 't’envoie des bisous' },
]
export const thoughtOf = (k: string) => THOUGHTS.find((t) => t.key === k) ?? { key: 'mot' as ThoughtKind, label: 'Petit mot', said: 't’a écrit un petit mot' }

export const REACTIONS: { key: string; art: string; label: string }[] = [
  { key: 'coeur', art: 'geste-coeur', label: 'J’aime' },
  { key: 'rire', art: 'reaction-rire', label: 'Trop drôle' },
  { key: 'amour', art: 'reaction-amour', label: 'J’adore' },
  { key: 'emu', art: 'humeur-nostalgique', label: 'Touché' },
  { key: 'bravo', art: 'reaction-bravo', label: 'Bravo' },
]

export type Deco = { key: string; name: string; cost: number }
// Les coûts doivent rester alignés avec la table house_catalog côté Supabase.
export const DECOS: Deco[] = [
  { key: 'fleurs', name: 'Massif de fleurs', cost: 5 },
  { key: 'boite', name: 'Boîte aux lettres', cost: 8 },
  { key: 'lanterne', name: 'Lanterne', cost: 12 },
  { key: 'arbre', name: 'Grand arbre', cost: 18 },
  { key: 'fumee', name: 'Feu de cheminée', cost: 20 },
  { key: 'balancoire', name: 'Balançoire', cost: 40 },
  { key: 'cabane', name: 'Cabane à oiseaux', cost: 70 },
  { key: 'fontaine', name: 'Fontaine', cost: 90 },
  { key: 'montgolfiere', name: 'Montgolfière', cost: 120 },
]

/** Les animaux et les plantes du jardin : il faut s'en occuper chaque jour, en famille. */
export type Care = {
  verb: string; need: string; done: string; stars: number; kind: 'nourrir' | 'arroser'; adopt: string; act: string; warn: string
  /** « le chat », « les oiseaux » : pour les phrases */
  who: string; plural: boolean
}
export const CARE: Record<string, Care> = {
  // le compagnon : ses phrases prennent son prénom (voir careFor)
  compagnon: {
    verb: 'Nourrir le compagnon', need: 'Le compagnon a faim', done: 'a nourri le compagnon', stars: 3, kind: 'nourrir', who: 'le compagnon', plural: false,
    adopt: 'Adopter un compagnon ?', act: 'Adopter', warn: '',
  },
  cabane: {
    verb: 'Nourrir les oiseaux', need: 'Les oiseaux ont faim', done: 'a nourri les oiseaux', stars: 3, kind: 'nourrir', who: 'les oiseaux', plural: true,
    adopt: 'Accueillir les oiseaux ?', act: 'Accueillir', warn: 'Ils viendront nicher dans la cabane. Il faudra les nourrir chaque jour, en famille : n’importe qui peut le faire, et ça rapporte 3 étoiles à la maison.',
  },
  fleurs: {
    verb: 'Arroser les fleurs', need: 'Les fleurs ont soif', done: 'a arrosé les fleurs', stars: 1, kind: 'arroser', who: 'les fleurs', plural: true,
    adopt: 'Planter les fleurs ?', act: 'Planter', warn: 'Il faudra les arroser chaque jour, en famille : n’importe qui peut le faire, et ça rapporte 1 étoile à la maison.',
  },
}

/** Les croquettes : un stock commun au chat et aux oiseaux. */
export const FOOD = { meals: 10, cost: 15, max: 100 }
export const ANIMALS = ['compagnon', 'cabane']
/** Pour qui sont les croquettes : le compagnon par son prénom, et les oiseaux seulement s'ils ont leur cabane. */
export const pourQuiCroquettes = (nom: string | undefined, decos: readonly string[]) =>
  [nom || (decos.includes('cabane') ? '' : 'le compagnon'), decos.includes('cabane') ? 'les oiseaux' : ''].filter(Boolean).join(' et ')

/** Un animal oublié : triste (pas mangé hier), déprimé (deux jours), parti au 4e jour sans repas. */
export const GONE_AFTER = 4

export const STAR_REASONS: Record<string, string> = {
  moment: 'a partagé un instant',
  test: 'a reçu des étoiles pour tester la boutique',
  attention: 'a envoyé une attention',
  dessin: 'a envoyé un dessin',
  humeur: 'a partagé son humeur',
  defi: 'a relevé le défi de la semaine',
  question: 'a répondu à la question du jour',
  mission: 'a terminé une tâche',
  caresse: 'a caressé un animal',
  jeu: 'a joué avec le compagnon',
  brossage: 'a brossé le compagnon',
  // (le potager est parti le 20 déc. : ses lignes d'avant restent dans le carnet, dites sans lui)
  'cuisine:salade': 'a gagné des étoiles',
  'cuisine:tomate': 'a gagné des étoiles',
  'cuisine:citrouille': 'a gagné des étoiles',
  'soin:potager': 'a arrosé le jardin',
  partie: 'a gagné une partie',
  tour: 'a tenu bon à la tour',
  porte: 'a porté sans rien casser',
  accord: 'était d’accord avec toute la famille',
  trouve: 'a deviné un dessin',
  moitie: 'a fini un Moitié-moitié',
  mot: 'a trouvé le mot mystère',
  album: 'a fini un téléphone dessiné',
  avent: 'a ouvert une case du calendrier de l’Avent',
  jour: 'a pris son étoile du jour',
  ...Object.fromEntries(['carotte', 'salade', 'tournesol', 'tomate', 'fraise', 'citrouille'].map((k) => [`recolte:${k}`, 'a gagné des étoiles'])),
  ...Object.fromEntries(Object.entries(CARE).map(([k, c]) => [`soin:${k}`, c.done])),
}

/** court : la question en quelques mots, pour la carte de l'accueil (Elisa, 3 déc. : « raccourcir les textes ») */
export const QUESTIONS: { key: string; text: string; court: string }[] = [
  { key: 'q01', text: 'Quel plat te rappelle le plus la maison ?', court: 'Un souvenir gourmand' },
  { key: 'q02', text: 'Ton meilleur souvenir de vacances en famille ?', court: 'Souvenir de vacances' },
  { key: 'q03', text: 'Qui chante le plus faux à la maison ?', court: 'Qui chante faux ?' },
  { key: 'q04', text: 'Quelle expression répète-t-on tout le temps chez nous ?', court: 'Notre expression culte' },
  { key: 'q05', text: 'Le film que toute la famille devrait revoir ensemble ?', court: 'Le film de la famille' },
  { key: 'q06', text: 'Quelle odeur te ramène direct en enfance ?', court: 'Une odeur d’enfance' },
  { key: 'q07', text: 'Qui est le plus mauvais perdant aux jeux de société ?', court: 'Le mauvais perdant' },
  { key: 'q08', text: 'Qui a toujours faim juste après le repas ?', court: 'Toujours faim' },
  { key: 'q09', text: 'Quelle bêtise d’enfance n’as-tu jamais avouée ?', court: 'Une bêtise d’enfance' },
  { key: 'q10', text: 'La chanson qui te fait penser à la famille ?', court: 'Notre chanson' },
  { key: 'q11', text: 'Qu’est-ce qui t’a fait sourire aujourd’hui ?', court: 'Ton sourire du jour' },
  { key: 'q12', text: 'Quel bruit de la maison reconnais-tu les yeux fermés ?', court: 'Un bruit de la maison' },
  { key: 'q13', text: 'Qui cuisine le mieux, et quel est son plat signature ?', court: 'Le chef de la famille' },
  { key: 'q14', text: 'Quelle règle de la maison tout le monde contourne en douce ?', court: 'La règle contournée' },
  { key: 'q15', text: 'Le cadeau le plus drôle reçu dans la famille ?', court: 'Le cadeau le plus drôle' },
  { key: 'q16', text: 'Qui prend la dernière part en disant “je goûte juste” ?', court: 'Je goûte juste' },
  { key: 'q17', text: 'Quel surnom te donnait-on quand tu étais petit ?', court: 'Ton surnom d’enfant' },
  { key: 'q18', text: 'Le dimanche idéal en famille, c’est quoi ?', court: 'Le dimanche idéal' },
  { key: 'q19', text: 'Qui met le plus de temps à se préparer ?', court: 'Le plus long à se préparer' },
  { key: 'q20', text: 'Qui fait semblant de ne pas entendre quand il faut mettre la table ?', court: 'Il n’entend pas' },
  { key: 'q21', text: 'Le fou rire de famille dont tu te souviens encore ?', court: 'Un fou rire de famille' },
  { key: 'q22', text: 'Quelle photo de famille préfères-tu, et pourquoi ?', court: 'Ta photo préférée' },
  { key: 'q23', text: 'Quel talent caché a quelqu’un de la famille ?', court: 'Un talent caché' },
  { key: 'q24', text: 'Le dessert qui met tout le monde d’accord ?', court: 'Le dessert préféré' },
  { key: 'q25', text: 'Quelle phrase dit-on chez nous quand on a perdu quelque chose ?', court: 'On a perdu quoi ?' },
  { key: 'q26', text: 'Quel jeu faisait-on tout le temps quand on était petits ?', court: 'Un jeu d’enfance' },
  { key: 'q27', text: 'La phrase culte de mamie ou de papi ?', court: 'La phrase de mamie ou papi' },
  { key: 'q28', text: 'Qui est toujours en retard ?', court: 'Toujours en retard' },
  { key: 'q29', text: 'Qui s’endort toujours devant le film choisi par les autres ?', court: 'Endormi devant le film' },
  { key: 'q30', text: 'Quel petit truc t’a fait rire aujourd’hui ?', court: 'Ton fou rire du jour' },
  { key: 'q31', text: 'Qui arrive toujours le dernier à table, quand tout le monde est déjà assis ?', court: 'Le dernier à table' },
  { key: 'q32', text: 'Qui garde la télécommande comme un trésor ?', court: 'Le gardien de la télécommande' },
  { key: 'q33', text: 'Où finissent toujours les chaussettes perdues, à ton avis ?', court: 'Les chaussettes perdues' },
  { key: 'q34', text: 'Qui ouvre le frigo, regarde dedans, et le referme sans rien prendre ?', court: 'Le frigo ouvert pour rien' },
  { key: 'q35', text: 'Qui chante le plus fort sous la douche ?', court: 'Le concert sous la douche' },
  { key: 'q36', text: 'Qui dit “encore cinq minutes” le matin, tous les matins ?', court: 'Encore cinq minutes' },
  { key: 'q37', text: 'Qui cherche ses clés alors qu’elles sont dans sa poche ?', court: 'Les clés dans la poche' },
  { key: 'q38', text: 'Le plat de mamie ou de papi que personne ne réussit comme eux ?', court: 'Le plat de mamie ou papi' },
  { key: 'q39', text: 'Qui connaît le prénom de tous les voisins ?', court: 'Le prénom des voisins' },
  { key: 'q40', text: 'Dans quel rayon du supermarché fonces-tu en premier ?', court: 'Ton rayon préféré' },
  { key: 'q41', text: 'Qui négocie la taille de sa part de dessert au millimètre ?', court: 'La part de dessert' },
  { key: 'q42', text: 'Qui laisse la porte du frigo ouverte en cherchant quoi manger ?', court: 'Le frigo grand ouvert' },
  { key: 'q43', text: 'Qui laisse le tube de dentifrice ouvert à tous les coups ?', court: 'Le dentifrice ouvert' },
  { key: 'q44', text: 'Qui éteint la lumière de l’escalier en courant, comme si quelqu’un le poursuivait ?', court: 'La course dans l’escalier' },
  { key: 'q45', text: 'Qui dit “je sors les poubelles” et oublie pendant trois jours ?', court: 'Les poubelles oubliées' },
  { key: 'q46', text: 'Qui range le lave-vaisselle comme un puzzle, et qui jette tout dedans ?', court: 'Le lave-vaisselle en puzzle' },
  { key: 'q47', text: 'Quelle est la meilleure place du canapé, et qui la prend toujours ?', court: 'La meilleure place du canapé' },
  { key: 'q48', text: 'Qui choisit le programme télé et s’endort cinq minutes après ?', court: 'Le programme télé' },
  { key: 'q49', text: 'Qui souffle les bougies avant même qu’on ait fini de chanter ?', court: 'Les bougies soufflées trop tôt' },
  { key: 'q50', text: 'La grimace que fait toujours quelqu’un de la famille sur les photos ?', court: 'La grimace des photos' },
  { key: 'q51', text: 'Qui parle à l’animal de la maison comme à une vraie personne ?', court: 'On parle à l’animal' },
  { key: 'q52', text: 'Qui oublie toujours son parapluie les jours de pluie ?', court: 'Le parapluie oublié' },
  { key: 'q53', text: 'Qui remplit la valise comme s’il partait un mois, même pour un week-end ?', court: 'La valise énorme' },
  { key: 'q54', text: 'Qui appelle tout le monde par le mauvais prénom avant de trouver le bon ?', court: 'Le mauvais prénom' },
  { key: 'q55', text: 'Chez le coiffeur, qui demande “juste les pointes” et ressort transformé ?', court: 'Juste les pointes' },
  { key: 'q56', text: 'Au pique-nique, qui finit toujours avec une fourmi dans son sandwich ?', court: 'La fourmi du pique-nique' },
  { key: 'q57', text: 'Qui met toujours trop de sauce et le regrette à la première bouchée ?', court: 'Trop de sauce' },
  { key: 'q58', text: 'Qui oublie d’acheter le lait et s’en rend compte au petit-déjeuner ?', court: 'Plus de lait' },
  { key: 'q59', text: 'Qui dit “on y va” et reste assis encore dix minutes ?', court: 'On y va, ou pas' },
  { key: 'q60', text: 'Qui goûte dans l’assiette des autres “juste pour comparer” ?', court: 'Juste pour comparer' },
]

export const PHOTO_CHALLENGES: string[] = [
  'Ce que tu vois par ta fenêtre',
  'Ton petit-déjeuner du jour',
  'Tes chaussettes les plus drôles',
  'Ta grimace la plus ridicule',
  'Un objet qui te fait penser à la famille',
  'La tête que tu fais au réveil',
  'Le bazar de ta chambre ou de ton bureau, sans ranger avant',
  'Ce que tu cuisines ce soir',
  'Ton coin préféré de chez toi',
  'Un truc qui t’a fait rire',
  'Ce qu’il y a dans ton frigo en ce moment',
  'La plus belle plante autour de toi',
  'Quelqu’un de la famille en pleine grimace',
  'Un souvenir retrouvé dans un tiroir',
  'Ta place habituelle à table, vue de ta chaise',
  'Le canapé, avec celui qui prend toute la place',
  'Ton goûter du jour, avant de le manger',
  'La porte de ta chambre ou de ton bureau',
  'Un objet que tout le monde cherche toujours à la maison',
  'Tes clés, là où elles sont vraiment',
  'Le dessert que tu rêves de manger ce soir',
  'Une photo floue mais drôle de ta galerie',
  'Ce que tu vois en levant les yeux, là, maintenant',
  'Ton sac ou ton cartable, prêt pour demain',
  'La fenêtre la plus proche de toi, de l’intérieur',
  'Un truc rouge, un truc bleu, dans la même photo',
  'Le coin où tout le monde pose ses affaires en rentrant',
  'Ta main à côté de celle de quelqu’un de la famille',
  'Le ciel par la fenêtre, sans sortir',
  'Quelque chose qui sent bon chez toi',
]

/** Le défi photo en quelques mots, pour la carte de l'accueil (le défi lui-même ne change pas : il range les photos). */
export const DEFI_PHOTO_COURT: Record<string, string> = {
  'Ce que tu vois par ta fenêtre': 'Vue de ta fenêtre',
  'Ton petit-déjeuner du jour': 'Ton petit-déjeuner',
  'Tes chaussettes les plus drôles': 'Chaussettes drôles',
  'Ta grimace la plus ridicule': 'Ta plus belle grimace',
  'Un objet qui te fait penser à la famille': 'Un objet de famille',
  'La tête que tu fais au réveil': 'Tête au réveil',
  'Le bazar de ta chambre ou de ton bureau, sans ranger avant': 'Le bazar sans tricher',
  'Ce que tu cuisines ce soir': 'Ton plat du soir',
  'Ton coin préféré de chez toi': 'Ton coin préféré',
  'Un truc qui t’a fait rire': 'Ce qui t’a fait rire',
  'Ce qu’il y a dans ton frigo en ce moment': 'Dans le frigo',
  'La plus belle plante autour de toi': 'Une jolie plante',
  'Quelqu’un de la famille en pleine grimace': 'Grimace de famille',
  'Un souvenir retrouvé dans un tiroir': 'Un souvenir de tiroir',
  'Ta place habituelle à table, vue de ta chaise': 'Ma place à table',
  'Le canapé, avec celui qui prend toute la place': 'Toute la place du canapé',
  'Ton goûter du jour, avant de le manger': 'Mon goûter',
  'La porte de ta chambre ou de ton bureau': 'Ma porte',
  'Un objet que tout le monde cherche toujours à la maison': 'L’objet introuvable',
  'Tes clés, là où elles sont vraiment': 'Mes clés retrouvées',
  'Le dessert que tu rêves de manger ce soir': 'Le dessert de mes rêves',
  'Une photo floue mais drôle de ta galerie': 'Photo floue et drôle',
  'Ce que tu vois en levant les yeux, là, maintenant': 'En levant les yeux',
  'Ton sac ou ton cartable, prêt pour demain': 'Prêt pour demain',
  'La fenêtre la plus proche de toi, de l’intérieur': 'Ma fenêtre',
  'Un truc rouge, un truc bleu, dans la même photo': 'Rouge et bleu',
  'Le coin où tout le monde pose ses affaires en rentrant': 'Le coin des affaires',
  'Ta main à côté de celle de quelqu’un de la famille': 'Nos mains',
  'Le ciel par la fenêtre, sans sortir': 'Le ciel par la fenêtre',
  'Quelque chose qui sent bon chez toi': 'Ça sent bon',
}

const dayIndex = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
export const questionOfDay = (d = new Date()) => QUESTIONS[dayIndex(d) % QUESTIONS.length]
export const challengeOfDay = (d = new Date()) => PHOTO_CHALLENGES[dayIndex(d) % PHOTO_CHALLENGES.length]

export const PLAN_LIMITS = { free: 5, plus: 15 }

// ───────── Le compagnon ─────────

/** Les huit compagnons, chacun avec son prénom (Elisa, 26 novembre : « le nom est déjà donné ») : on choisit Moka,
 *  Biscuit ou Glaçon. À l'adoption, la famille peut garder ce prénom ou en choisir un autre (Elisa, 3 déc.) : idees,
 *  d'autres prénoms qui lui vont. */
export const SPECIES: { key: string; name: string; prenom: string; idees: string[] }[] = [
  { key: 'chat', name: 'Chaton', prenom: 'Moka', idees: ['Caramel', 'Pistache'] },
  { key: 'chien', name: 'Chiot', prenom: 'Biscuit', idees: ['Gaufre', 'Praline'] },
  { key: 'lapin', name: 'Lapin', prenom: 'Flocon', idees: ['Guimauve', 'Pompon'] },
  { key: 'renard', name: 'Renardeau', prenom: 'Paprika', idees: ['Cannelle', 'Roux'] },
  { key: 'panda', name: 'Panda', prenom: 'Mochi', idees: ['Bambou', 'Domino'] },
  { key: 'koala', name: 'Koala', prenom: 'Kiwi', idees: ['Nuage', 'Eucalyptus'] },
  { key: 'pingouin', name: 'Pingouin', prenom: 'Glaçon', idees: ['Banquise', 'Igloo'] },
  { key: 'hibou', name: 'Hibou', prenom: 'Plume', idees: ['Noisette', 'Hulotte'] },
]
/** Le caractère de chaque compagnon (Elisa, 21 novembre : « un cadre au début avec son caractère »). */
/** devise : une phrase courte sous son prénom, qui ne répète pas ses trois traits (Elisa, 3 déc. : « Le curieux »,
 *  « Moka est très curieux » et « Curieux » se répétaient). */
export type Caractere = { titre: string; adjectif: string; texte: string; devise: string; traits: [string, string, string]; fond: string; encre: string }
export const CARACTERES: Record<string, Caractere> = {
  chat: { titre: 'Le curieux', adjectif: 'curieux', texte: 'Malin, joueur et toujours partant pour une aventure !', devise: 'Toujours partant pour une aventure !', traits: ['Joueur', 'Curieux', 'Câlin'], fond: '#EFE7FF', encre: '#6B4FD8' },
  chien: { titre: 'Le fidèle', adjectif: 'fidèle', texte: 'Toujours joyeux, il adore la compagnie et veille sur la famille.', devise: 'Toujours joyeux, il veille sur la famille.', traits: ['Loyal', 'Énergique', 'Protecteur'], fond: '#FFF1D6', encre: '#B86A14' },
  lapin: { titre: 'Le doux', adjectif: 'doux', texte: 'Calme, tendre et très gourmand, il apporte de la douceur.', devise: 'Il apporte de la douceur à la maison.', traits: ['Paisible', 'Affectueux', 'Gourmand'], fond: '#FFE6EE', encre: '#C2477A' },
  renard: { titre: 'Le malin', adjectif: 'malin', texte: 'Astucieux et débrouillard, il adore résoudre des petits défis !', devise: 'Il adore résoudre des petits défis !', traits: ['Intelligent', 'Aventurier', 'Créatif'], fond: '#FFE7D9', encre: '#C8571F' },
  panda: { titre: 'Le zen', adjectif: 'zen', texte: 'Calme et bienveillant, il apporte de la sérénité à la maison.', devise: 'Il apporte du calme à la maison.', traits: ['Serein', 'Bienveillant', 'Positif'], fond: '#E6F4DF', encre: '#3F7F33' },
  koala: { titre: 'Le câlinou', adjectif: 'câlin', texte: 'Tout doux et tranquille, il adore les câlins et les moments calmes.', devise: 'Il adore les câlins et les moments calmes.', traits: ['Tranquille', 'Doux', 'Dormeur'], fond: '#E3EEFB', encre: '#3B67AD' },
  pingouin: { titre: 'Le téméraire', adjectif: 'téméraire', texte: 'Toujours partant pour explorer, il a un grand esprit d’équipe !', devise: 'Il a un grand esprit d’équipe !', traits: ['Explorateur', 'Sociable', 'Patient'], fond: '#E0F0FA', encre: '#24759F' },
  hibou: { titre: 'Le sage', adjectif: 'sage', texte: 'Observateur et réfléchi, il adore apprendre de nouvelles choses !', devise: 'Il adore apprendre de nouvelles choses !', traits: ['Intelligent', 'Curieux', 'Conseiller'], fond: '#EEE6FA', encre: '#7A4FC2' },
}
/** Des prénoms rigolos pour le bouton « Surprise ». */
export const PET_COST = 30
/** Il grandit avec l'amour : bébé, puis jeune (20 ♥), puis adulte (60 ♥). scale : sa taille au jardin ; même bébé, il se
 *  voit bien (Elisa, 16 déc. : « pourquoi l'animal est petit »). */
export const PET_STAGES = [
  { key: 'bebe', label: 'Bébé', min: 0, scale: 0.95 },
  { key: 'jeune', label: 'Jeune', min: 20, scale: 1.1 },
  { key: 'adulte', label: 'Adulte', min: 60, scale: 1.2 },
]
export const petStage = (love: number) => [...PET_STAGES].reverse().find((s) => love >= s.min) ?? PET_STAGES[0]
export const nextStage = (love: number) => PET_STAGES.find((s) => s.min > love) ?? null
export const LOVE = { feed: 2, pet: 1, treat: 3, play: 2, brush: 1 }
/** Le brossage (maquette d'Elisa, 15 déc.) rapporte +1 ★ et +1 ♥ par personne et par jour (brush_pet, dans la base). */
export const BROSSAGE_RECOMPENSE = true

// ───────── Le centre commercial ─────────

export type Shop = 'superette' | 'animalerie' | 'boutique'
export type ShopItem = { key: string; name: string; cost: number; art: string; shop: Shop; group: string; qty?: number; text?: string; /** arrivé avec la dernière collection */ neuf?: boolean }
/** Les mêmes prix que la base (private.shop_catalog). */
export const SHOP: ShopItem[] = [
  { key: 'friandises', name: 'Friandises', cost: 8, qty: 5, art: 'shop-friandises', shop: 'superette', group: 'Pour le compagnon', text: '5 friandises · +3 ♥ chacune' },
  { key: 'lit:coussin', name: 'Coussin moelleux', cost: 15, art: 'lit-coussin', shop: 'animalerie', group: 'Son coin', text: 'Un nuage moelleux dans l’herbe' },
  { key: 'lit:panier', name: 'Panier douillet', cost: 20, art: 'lit-panier', shop: 'animalerie', group: 'Son coin', text: 'Pour s’y pelotonner' },
  { key: 'lit:arbre', name: 'Arbre à grimper', cost: 35, art: 'lit-arbre', shop: 'animalerie', group: 'Son coin', text: 'Pour grimper et jouer' },
  { key: 'lit:niche', name: 'Niche', cost: 40, art: 'lit-niche', shop: 'animalerie', group: 'Son coin', text: 'Sa petite maison à lui' },
  { key: 'jeu:balle', name: 'Balle', cost: 10, art: 'jeu-balle', shop: 'animalerie', group: 'Jeux', text: 'Elle rebondit partout' },
  { key: 'jeu:pelote', name: 'Pelote de laine', cost: 10, art: 'jeu-pelote', shop: 'animalerie', group: 'Jeux', text: 'À dérouler sans fin' },
  { key: 'jeu:souris', name: 'Petite souris', cost: 10, art: 'jeu-souris', shop: 'animalerie', group: 'Jeux', text: 'À attraper, si possible' },
  { key: 'jeu:os', name: 'Os à mâcher', cost: 12, art: 'jeu-os', shop: 'animalerie', group: 'Jeux', text: 'À mâchouiller tranquillement' },
  { key: 'jeu:plumeau', name: 'Canne à plumes', cost: 12, art: 'jeu-plumeau', shop: 'animalerie', group: 'Jeux', text: 'Pour sauter très haut' },
  { key: 'habit:noeud', name: 'Nœud papillon', cost: 12, art: 'habit-noeud-icone', shop: 'animalerie', group: 'Vêtements', text: 'Chic pour les repas de famille' },
  { key: 'habit:bandana', name: 'Bandana', cost: 12, art: 'habit-bandana-icone', shop: 'animalerie', group: 'Vêtements', text: 'Un air d’explorateur' },
  { key: 'habit:bonnet', name: 'Bonnet à pompon', cost: 15, art: 'habit-bonnet-icone', shop: 'animalerie', group: 'Vêtements', text: 'La tête bien au chaud' },
  { key: 'habit:pull', name: 'Petit pull', cost: 20, art: 'habit-pull-icone', shop: 'animalerie', group: 'Vêtements', text: 'Tout doux pour l’hiver' },
  { key: 'gamelle:or', name: 'Gamelle dorée', cost: 25, art: 'shop-gamelle', shop: 'animalerie', group: 'Sa gamelle', text: 'Elle brille dans la prairie' },
  { key: 'mode:noeud', name: 'Barrette nœud', cost: 8, art: 'mode-noeud', shop: 'boutique', group: 'Accessoires' },
  { key: 'mode:bonnet', name: 'Bonnet à pompon', cost: 10, art: 'mode-bonnet', shop: 'boutique', group: 'Chapeaux' },
  { key: 'mode:casquette', name: 'Casquette', cost: 10, art: 'mode-casquette', shop: 'boutique', group: 'Chapeaux' },
  { key: 'mode:echarpe', name: 'Écharpe rayée', cost: 10, art: 'mode-echarpe', shop: 'boutique', group: 'Accessoires' },
  { key: 'mode:paille', name: 'Chapeau de paille', cost: 12, art: 'mode-paille', shop: 'boutique', group: 'Chapeaux' },
  { key: 'mode:lunettes', name: 'Lunettes de star', cost: 12, art: 'mode-lunettes', shop: 'boutique', group: 'Accessoires' },
  { key: 'mode:fleurs', name: 'Couronne de fleurs', cost: 15, art: 'mode-fleurs', shop: 'boutique', group: 'Chapeaux' },
  { key: 'mode:couronne', name: 'Couronne dorée', cost: 30, art: 'mode-couronne', shop: 'boutique', group: 'Chapeaux' },
  { key: 'mode:boucles', name: 'Boucles d’oreilles cœur', cost: 10, art: 'mode-boucles', shop: 'boutique', group: 'Accessoires' },
  { key: 'mode:montre', name: 'Montre dorée', cost: 20, art: 'mode-montre', shop: 'boutique', group: 'Accessoires' },
  { key: 'mode:colroule', name: 'Pull col roulé', cost: 20, art: 'mode-colroule', shop: 'boutique', group: 'Hauts' },
  { key: 'mode:torsade', name: 'Pull torsadé', cost: 20, art: 'mode-torsade', shop: 'boutique', group: 'Hauts' },
  { key: 'mode:chemise', name: 'Chemise rayée', cost: 18, art: 'mode-chemise', shop: 'boutique', group: 'Hauts' },
  { key: 'mode:gilet', name: 'Gilet à perles', cost: 18, art: 'mode-gilet', shop: 'boutique', group: 'Hauts' },
  { key: 'mode:mariniere', name: 'Marinière', cost: 16, art: 'mode-mariniere', shop: 'boutique', group: 'Hauts' },
  { key: 'mode:sweat', name: 'Sweat gris', cost: 14, art: 'mode-sweat', shop: 'boutique', group: 'Hauts' },
  { key: 'mode:losanges', name: 'Pull à losanges', cost: 22, art: 'mode-losanges', shop: 'boutique', group: 'Hauts', neuf: true },
  { key: 'mode:polo', name: 'Polo en maille', cost: 18, art: 'mode-polo', shop: 'boutique', group: 'Hauts', neuf: true },
  { key: 'mode:demizip', name: 'Polaire zippée', cost: 18, art: 'mode-demizip', shop: 'boutique', group: 'Hauts', neuf: true },
  { key: 'mode:blouse', name: 'Blouse à nœud', cost: 20, art: 'mode-blouse', shop: 'boutique', group: 'Hauts', neuf: true },
  { key: 'mode:capuche', name: 'Sweat à capuche', cost: 18, art: 'mode-capuche', shop: 'boutique', group: 'Hauts', neuf: true },
  { key: 'mode:noel', name: 'Pull de Noël', cost: 20, art: 'mode-noel', shop: 'boutique', group: 'Hauts', neuf: true },
  { key: 'mode:manteau', name: 'Manteau à brandebourgs', cost: 25, art: 'mode-manteau', shop: 'boutique', group: 'Manteaux et vestes' },
  { key: 'mode:fourrure', name: 'Manteau fausse fourrure', cost: 30, art: 'mode-fourrure', shop: 'boutique', group: 'Manteaux et vestes' },
  { key: 'mode:trench', name: 'Trench ceinturé', cost: 28, art: 'mode-trench', shop: 'boutique', group: 'Manteaux et vestes' },
  { key: 'mode:blazer', name: 'Blazer oversize', cost: 24, art: 'mode-blazer', shop: 'boutique', group: 'Manteaux et vestes' },
  { key: 'mode:bomber', name: 'Bomber façon daim', cost: 30, art: 'mode-bomber', shop: 'boutique', group: 'Manteaux et vestes', neuf: true },
  { key: 'mode:chevrons', name: 'Long manteau à chevrons', cost: 34, art: 'mode-chevrons', shop: 'boutique', group: 'Manteaux et vestes', neuf: true },
  { key: 'mode:doudoune', name: 'Doudoune bordeaux', cost: 30, art: 'mode-doudoune', shop: 'boutique', group: 'Manteaux et vestes', neuf: true },
  { key: 'mode:perfecto', name: 'Blouson de motard', cost: 28, art: 'mode-perfecto', shop: 'boutique', group: 'Manteaux et vestes', neuf: true },
  { key: 'mode:robe', name: 'Robe à bretelles', cost: 22, art: 'mode-robe', shop: 'boutique', group: 'Robes et salopettes' },
  { key: 'mode:robemaille', name: 'Robe en maille', cost: 24, art: 'mode-robemaille', shop: 'boutique', group: 'Robes et salopettes', neuf: true },
  { key: 'mode:velours', name: 'Robe en velours', cost: 28, art: 'mode-velours', shop: 'boutique', group: 'Robes et salopettes', neuf: true },
  { key: 'mode:salopette', name: 'Salopette en jean', cost: 26, art: 'mode-salopette', shop: 'boutique', group: 'Robes et salopettes', neuf: true },
  { key: 'mode:jupe', name: 'Jupe plissée', cost: 18, art: 'mode-jupe', shop: 'boutique', group: 'Bas' },
  { key: 'mode:short', name: 'Short en jean', cost: 16, art: 'mode-short', shop: 'boutique', group: 'Bas' },
  { key: 'mode:jean', name: 'Jean large', cost: 22, art: 'mode-jean', shop: 'boutique', group: 'Bas' },
  { key: 'mode:tonneau', name: 'Jean tonneau écru', cost: 22, art: 'mode-tonneau', shop: 'boutique', group: 'Bas', neuf: true },
  { key: 'mode:cotele', name: 'Pantalon côtelé', cost: 22, art: 'mode-cotele', shop: 'boutique', group: 'Bas', neuf: true },
  { key: 'mode:satin', name: 'Jupe en satin', cost: 22, art: 'mode-satin', shop: 'boutique', group: 'Bas', neuf: true },
  { key: 'mode:tailleur', name: 'Pantalon tailleur', cost: 24, art: 'mode-tailleur', shop: 'boutique', group: 'Bas', neuf: true },
  { key: 'mode:minijupe', name: 'Mini-jupe noire', cost: 18, art: 'mode-minijupe', shop: 'boutique', group: 'Bas', neuf: true },
  { key: 'mode:bottes', name: 'Bottes de pluie', cost: 14, art: 'mode-bottes', shop: 'boutique', group: 'Chaussures' },
  { key: 'mode:baskets', name: 'Baskets roses', cost: 12, art: 'mode-baskets', shop: 'boutique', group: 'Chaussures' },
  { key: 'mode:mocassins', name: 'Mocassins bordeaux', cost: 18, art: 'mode-mocassins', shop: 'boutique', group: 'Chaussures', neuf: true },
  { key: 'mode:babies', name: 'Babies rouges', cost: 16, art: 'mode-babies', shop: 'boutique', group: 'Chaussures', neuf: true },
  { key: 'mode:bottines', name: 'Bottines noires', cost: 20, art: 'mode-bottines', shop: 'boutique', group: 'Chaussures', neuf: true },
  { key: 'mode:retro', name: 'Baskets rétro', cost: 20, art: 'mode-retro', shop: 'boutique', group: 'Chaussures', neuf: true },
  { key: 'mode:sabots', name: 'Sabots en daim', cost: 18, art: 'mode-sabots', shop: 'boutique', group: 'Chaussures', neuf: true },
  { key: 'mode:cavalieres', name: 'Bottes cavalières', cost: 24, art: 'mode-cavalieres', shop: 'boutique', group: 'Chaussures', neuf: true },
]
/** Les looks de la collection (la boutique les montre sur son propre personnage) : des pièces qui vont ensemble.
 *  `pour` : à qui on les propose d'abord (tout le monde peut tout porter, dans les rayons). */
export type LookBoutique = { nom: string; pieces: string[]; pour?: 'femme' | 'homme' }
export const LOOKS: LookBoutique[] = [
  { nom: 'Week-end', pieces: ['losanges', 'tonneau', 'mocassins'] },
  { nom: 'En ville', pieces: ['trench', 'mariniere', 'jean', 'retro'] },
  { nom: 'Réveillon', pieces: ['velours', 'babies'], pour: 'femme' },
  { nom: 'Réveillon', pieces: ['blazer', 'colroule', 'tailleur', 'bottines'], pour: 'homme' },
  { nom: 'Rock', pieces: ['perfecto', 'blouse', 'minijupe', 'cavalieres'], pour: 'femme' },
  { nom: 'Rock', pieces: ['perfecto', 'sweat', 'jean', 'bottines'], pour: 'homme' },
  { nom: 'Cocooning', pieces: ['capuche', 'cotele', 'sabots'] },
  { nom: 'Grand froid', pieces: ['doudoune', 'torsade', 'tonneau', 'bottines'] },
  { nom: 'Sous le sapin', pieces: ['noel', 'satin', 'bottines'], pour: 'femme' },
  { nom: 'Sous le sapin', pieces: ['noel', 'cotele', 'mocassins'], pour: 'homme' },
  { nom: 'Bureau', pieces: ['chevrons', 'polo', 'tailleur', 'mocassins'] },
  { nom: 'Atelier', pieces: ['salopette', 'retro'] },
  { nom: 'Automne', pieces: ['bomber', 'demizip', 'jean', 'retro'] },
]
/** Ceux qu'on montre à cette figurine (son groupe : femme, fille, homme, garcon, bebe). */
export const looksPour = (groupe: string) => LOOKS.filter((l) => !l.pour || l.pour === (groupe === 'femme' || groupe === 'fille' ? 'femme' : 'homme'))
export const shopItem = (k: string) => SHOP.find((i) => i.key === k)
