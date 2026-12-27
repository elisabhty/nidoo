// Les démonstrations : une étape, une phrase courte, et les vrais écrans qui la montrent. Les images, l'endroit que touche
// le doigt et ce que regarde la caméra viennent des prises (demosPlans.json) ; ici, seulement l'ordre et les mots.
import PLANS from './demosPlans.json'

export type Plan = { img: string; /** où la caméra regarde (x, y, de 0 à 1), et de combien elle s'approche (0 : tout l'écran) */ vue?: [number, number, number]; doigt?: [number, number]; /** un glissé finit là */ vers?: [number, number]; geste?: 'touche' | 'appui' | 'glisse'; ms?: number }
/** `page` : un écran de Nidoo, presque en grand ; `tel` : tout l'écran de l'iPhone ; `widget` : le widget seul. */
export type Format = 'page' | 'tel' | 'widget' | 'widget-petit'
type Brut = { format: Format; ratio: number; plans: Record<string, Omit<Plan, 'img'> & { img: string }> }
const BRUTS = PLANS as unknown as Record<string, Brut>
/** Les prises d'une langue : où touche le doigt sur chaque écran, et où sont les images (src/lib/demosLangue.ts). */
export type Prises = { brut: Record<string, Brut>; base: string }
export const FRANCAISES: Prises = { brut: BRUTS, base: './art/demo/' }
type Etape = { dit: string; plans: string[] }

const LIRE = (moi: string, autre: string): Etape[] => [
  { dit: `En ${moi}, les nuits chez toi. En ${autre}, celles chez l’autre parent.`, plans: ['1'] },
  { dit: 'Touche un jour pour savoir où ton enfant dort.', plans: ['2', '3'] },
  { dit: 'Plus bas, les prochains relais, avec l’heure et le lieu.', plans: ['4'] },
]
const CHANGER: Etape[] = [
  { dit: 'Touche « Proposer un changement ».', plans: ['1'] },
  { dit: 'Choisis la nuit que tu aimerais.', plans: ['2', '3'] },
  { dit: 'Nidoo te suggère une date pour l’autre parent. Tu peux aussi ne garder que ta nuit.', plans: ['4'] },
  { dit: 'Relis, puis envoie. Rien ne change sans son accord.', plans: ['5', '6', '7'] },
]
const REPONDRE: Etape[] = [
  { dit: 'Sa demande t’attend en haut de la page : touche « Voir ».', plans: ['1'] },
  { dit: 'Regarde ce qui changerait, nuit par nuit.', plans: ['2'] },
  { dit: 'Accepte, propose d’autres dates, ou décline.', plans: ['4', '5', '3'] },
  { dit: 'Si tu acceptes, le calendrier se met à jour pour vous deux.', plans: ['6'] },
]
const DOCUMENT: Etape[] = [
  { dit: 'Touche « Voir l’historique ».', plans: ['1'] },
  { dit: 'Tout en bas, touche « Préparer le récapitulatif ».', plans: ['2'] },
  { dit: 'Vérifie les noms, choisis la période, puis télécharge.', plans: ['3', '4'] },
  { dit: 'Ton PDF est prêt à être imprimé ou envoyé.', plans: ['5'] },
]
const AGENDA: Etape[] = [
  { dit: 'Touche « Ajouter à mon agenda ».', plans: ['1'] },
  { dit: 'Choisis Apple ou Google.', plans: ['3'] },
  { dit: 'Touche « Ajouter », puis confirme l’abonnement.', plans: ['2'] },
]
const ETAPES = {
  'lire-a': LIRE('lilas', 'vert'), 'lire-b': LIRE('vert', 'lilas'),
  'changer-a': CHANGER, 'changer-b': CHANGER,
  'repondre-a': REPONDRE, 'repondre-b': REPONDRE,
  'code-a': [
    { dit: 'Envoie le lien à l’autre parent. Il n’a rien à installer.', plans: ['1'] },
    { dit: 'Sur son téléphone, un code s’affiche. L’autre parent te le donne.', plans: ['2'] },
    { dit: 'Écris ce code dans Nidoo, puis valide l’accès.', plans: ['3', '4'] },
    { dit: 'C’est fait : tu peux préparer votre planning.', plans: ['5'] },
  ],
  'document-a': DOCUMENT, 'document-b': DOCUMENT,
  'agenda-a': AGENDA, 'agenda-b': AGENDA,
  // le guide (« Comment ça marche »)
  'guide-geste': [
    { dit: 'Dans la Maison, touche un proche.', plans: ['1'] },
    { dit: 'Choisis un geste : un câlin, un bisou, un dessin…', plans: ['2'] },
    { dit: 'C’est parti : il le reçoit sur son téléphone.', plans: ['3', '6'] },
  ],
  'guide-fil': [
    { dit: 'Dans le Fil, touche « Qu’as-tu envie de partager ? ».', plans: ['1'] },
    { dit: 'Écris un mot, ajoute une photo, puis « Publier ».', plans: ['2', '3'] },
    { dit: 'Toute la maison le voit, et peut réagir.', plans: ['4'] },
  ],
  'guide-courses': [
    { dit: 'Dans Organiser, ouvre les Courses.', plans: ['1', '2'] },
    { dit: 'Écris ce qu’il manque, par exemple « lait ».', plans: ['3', '4'] },
    { dit: 'Nidoo le range dans son rayon. La liste est la même pour tous.', plans: ['5'] },
  ],
  // poser un widget, filmé sur un iPhone (le nom du widget choisi remplace la phrase, voir PoserUnWidget)
  'widget-accueil': [
    { dit: 'Reste appuyé sur un coin vide de ton écran d’accueil.', plans: ['1'] },
    { dit: 'En haut à gauche, touche « Modifier » (ou « + »), puis « Ajouter un widget ».', plans: ['2', '3'] },
    { dit: 'Cherche Nidoo.', plans: ['4', '5'] },
    { dit: 'Balaye pour choisir ton widget et sa taille, puis « Ajouter le widget ».', plans: ['6', '7', '8', '9', '10'] },
  ],
  'widget-verrou': [
    { dit: 'Reste appuyé sur ton écran verrouillé, puis touche « Personnaliser ».', plans: ['1', '2'] },
    { dit: 'Touche « Ajouter des widgets », puis Nidoo.', plans: ['3', '4'] },
    { dit: 'Touche ton widget : il se pose tout seul.', plans: ['5'] },
    { dit: 'Ferme avec la croix, puis touche « OK ».', plans: ['6', '7', '8', '9'] },
  ],
  // « Sans dire Nidoo » : un raccourci à soi, filmé dans l'appli Raccourcis
  'siri-raccourci': [
    { dit: 'Dans l’appli Raccourcis, touche le + en haut.', plans: ['1'] },
    { dit: 'Cherche Nidoo et choisis « Noter dans Nidoo ».', plans: ['2', '3'] },
    { dit: 'Touche son nom, puis « Renommer » : écris « Note maison ».', plans: ['4', '5', 'nom', '6', '7'] },
  ],
  // les jeux dont le geste ne se devine pas (les phrases de La tour et de la Bataille navale sont celles d'Elisa, 21 déc.)
  'jeu-tour': [
    { dit: 'Fais glisser ta pièce, tourne‑la et dépose‑la délicatement.', plans: ['1', 'rot', '2', '3'] },
    { dit: 'Chacun son tour, la tour monte.', plans: ['4', '5', '6'] },
    { dit: 'Attention, si tu fais tomber une seule pièce, tu perds la partie !', plans: ['8', '9', '20'] },
  ],
  'jeu-bataille': [
    { dit: 'Tes 4 bateaux sont placés au hasard. Tu peux modifier leur disposition avant de commencer.', plans: ['0', '1'] },
    { dit: 'Ensuite, à vous de tirer à tour de rôle !', plans: ['4', '4x', '5'] },
    { dit: 'Ça éclate, c’est touché. Des ronds dans l’eau, c’est raté.', plans: ['8', '8x'] },
  ],
  'jeu-dessin': [
    { dit: 'Dessine le mot, sans écrire de lettres.', plans: ['1', '2', '3', '4', '5'] },
    { dit: 'L’autre te voit dessiner. Il a trois essais pour trouver.', plans: ['6'] },
    { dit: 'Ensuite, c’est à toi de deviner. Il y a quatre manches.', plans: ['7', '8', '9'] },
  ],
  'jeu-moitie': [
    { dit: 'Un même dessin, chacun sa moitié.', plans: ['1'] },
    { dit: 'Tu as 25 secondes, sans voir celle de l’autre.', plans: ['2', '3', '4', '5', '6'] },
    { dit: 'Puis on recolle les deux. Il y a trois dessins.', plans: ['8'] },
  ],
  // chaque widget, avant et après le toucher (pris sur un iPhone, avec une famille d'exemple)
  'NidooMaison-moyen': [{ dit: 'Touche un proche : un cœur part, sans ouvrir Nidoo.', plans: ['1', '2'] }],
  'NidooMaison-petit': [{ dit: 'Touche un proche : un cœur part, sans ouvrir Nidoo.', plans: ['1', '2'] }],
  'NidooFamille-moyen': [{ dit: 'Touche un proche : un cœur part, sans ouvrir Nidoo.', plans: ['1', '2'] }],
  'NidooFamille-grand': [{ dit: 'Coche une tâche : la suivante prend sa place.', plans: ['1', '2'] }],
  'NidooGestes-moyen': [{ dit: 'Touche « Rendre le câlin » : il part, sans ouvrir Nidoo.', plans: ['1', '2'] }],
  'NidooGestes-petit': [{ dit: 'Touche « Rendre le câlin » : il part, sans ouvrir Nidoo.', plans: ['1', '2'] }],
  'NidooPhoto-petit': [{ dit: 'La flèche passe à la suivante. Le cœur, pour réagir. La photo, pour répondre.', plans: ['1', '2', '3'] }],
  'NidooPhoto-grand': [
    { dit: 'La flèche passe à la suivante. Le cœur, pour réagir. La photo, pour répondre.', plans: ['1', '2', '3'] },
    { dit: 'En bas, choisis quelqu’un ou tout le monde, puis « Capturer ».', plans: ['4', '5'] },
  ],
  'NidooHumeur-petit': [{ dit: 'Touche ton humeur. Les flèches montrent les autres.', plans: ['1', '2', '3'] }],
  'NidooHumeur-moyen': [{ dit: 'Touche ton humeur : ta famille la voit.', plans: ['1', '2'] }],
  'NidooNuits-petit': [{ dit: 'Touche « Noter à droite » : c’est noté, avec l’heure.', plans: ['1', '2'] }],
  'NidooNuits-moyen': [{ dit: 'Touche ce que tu viens de faire : c’est noté, sans ouvrir Nidoo.', plans: ['1', '2'] }],
  'NidooDeux-petit': [{ dit: 'Où il dort ce soir. Le jour du relais, l’heure et l’endroit.', plans: ['1', '2', '3'] }],
  'NidooDeux-moyen': [{ dit: 'En violet, ses nuits chez toi. En vert, celles chez l’autre parent.', plans: ['1', '2', '3'] }],
  'NidooUrgences-petit': [{ dit: 'Touche‑le, puis choisis qui appeler.', plans: ['1'] }],
  'NidooUrgences-moyen': [{ dit: '« Appeler » : choisis un proche ou les secours.', plans: ['1'] }],
  'NidooDates-petit': [{ dit: 'Le jour venu, « Rejoindre » ouvre la visio.', plans: ['1', '2'] }],
  'NidooDates-moyen': [{ dit: 'Le jour venu, « Rejoindre » ouvre la visio.', plans: ['1', '2'] }],
  'NidooAFaire-moyen': [{ dit: 'Coche ce qui est fait, sans ouvrir Nidoo.', plans: ['1', '2'] }],
  'NidooBudget-petit': [{ dit: 'Les flèches passent d’un budget à l’autre.', plans: ['1', '2'] }],
  'NidooBudget-moyen': [{ dit: 'Touche un budget pour l’ouvrir. Plus de quatre ? Les flèches montrent la suite.', plans: ['1', '2'] }],
  'NidooBudget-grand': [{ dit: 'Touche un autre budget : il passe en haut.', plans: ['1', '2'] }],
  'NidooBudgetMois-petit': [{ dit: 'Le violet descend au fil du mois : c’est ce qu’il reste.', plans: ['1', '2', '3'] }],
  'NidooBudgetMois-moyen': [{ dit: 'Ce qu’il reste, et ce que la maison dépense le plus.', plans: ['1', '2'] }],
  'NidooBudgetMochi-petit': [{ dit: 'Mochi sourit, ou te dit d’y aller doucement. Sans un chiffre.', plans: ['1', '2'] }],
  'NidooBudgetNoter-moyen': [{ dit: 'Touche + : c’est noté, sans ouvrir Nidoo. « Annuler » reste deux minutes.', plans: ['1', '2'] }],
  'NidooRepas-moyen': [{ dit: 'Touche‑le pour ouvrir vos menus.', plans: ['1'] }],
  'NidooRepas-grand': [{ dit: 'Coche ce que tu as acheté, sans ouvrir Nidoo.', plans: ['1', '2'] }],
  'NidooSondage-moyen': [{ dit: 'Touche ta réponse : ton vote compte tout de suite.', plans: ['1', '2'] }],
  'NidooSondage-grand': [{ dit: 'Touche ta réponse : ton vote compte tout de suite.', plans: ['1', '2'] }],
  'NidooCompagnon-petit': [{ dit: 'Touche un bouton : il réagit tout de suite.', plans: ['1', '2'] }],
  'NidooCompagnon-moyen': [{ dit: 'Touche « Nourrir » : il se régale.', plans: ['1', '2'] }],
} satisfies Record<string, Etape[]>

export type NomDemo = keyof typeof ETAPES
export const DEMOS = Object.fromEntries(Object.entries(ETAPES).map(([nom, etapes]) => [nom, { format: BRUTS[nom].format, ratio: BRUTS[nom].ratio, etapes }])) as Record<NomDemo, { format: Format; ratio: number; etapes: Etape[] }>
/** La démonstration d'un widget, à cette taille. */
export const demoDuWidget = (kind: string, taille: string) => { const n = `${kind}-${taille}`; return n in ETAPES ? n as NomDemo : null }
export const planDe = (nom: NomDemo, id: string, { brut, base }: Prises = FRANCAISES): Plan => { const p = brut[nom].plans[id]; return { ...p, img: `${base}${nom}/${p.img}.webp` } }
/** La démonstration est-elle filmée en entier dans cette langue ? (sinon, celle en français) */
export const filmee = (nom: NomDemo, { brut }: Prises) => !!brut[nom] && ETAPES[nom].every((e: Etape) => e.plans.every((id) => brut[nom].plans[id]))
