// Les astuces des recettes (Elisa, 2 déc. : « pour les quiches c'est mieux d'étaler de la moutarde sur la pâte,
// c'est ce genre d'astuce que je veux… ajout de bouillons, épices spéciales ; cherche sur internet les meilleures »).
// Tirées d'une recherche (blogs et presse culinaires, Serious Eats, America's Test Kitchen, Santé publique France,
// ANSES), réécrites avec nos mots, au « tu ». Une à trois par recette, accrochées à l'étape qu'elles concernent.
//
// Une recette : « # id », puis une astuce par ligne : « ancre | catégorie | texte | ingrédients à ajouter ».
//   ancre : un bout du texte de l'étape (le premier qui le contient) ; « ^ » la première étape, « $ » la dernière
//   catégories : G goût · T texture · GM grand-mère · C chef · TPS gain de temps · E assaisonnement · AG anti-gaspi ·
//                R pour réussir · S sécurité
//   « =U1 » : une astuce de tous les jours (en bas), la même partout
//   ingrédients : ce qu'il faut en plus (on peut l'ajouter aux courses d'un toucher), séparés par des virgules
// Les recettes pour bébé : ni sel, ni sucre, ni miel, ni cube de bouillon (Santé publique France).

const TOUS_LES_JOURS: Record<string, string> = {
  U1: "R | Garde une louche d'eau de cuisson avant d'égoutter : elle lie la sauce et la rend crémeuse.",
  U2: 'G | Fais dorer la viande en petites quantités : trop serrée dans la poêle, elle bout au lieu de colorer.',
  U3: "G | Déglace les sucs du fond avec un trait d'eau, de vin ou de bouillon : c'est là qu'est le goût.",
  U4: "R | Laisse reposer la viande quelques minutes sous une feuille d'alu avant de la couper : elle reste juteuse.",
  U5: 'E | Sale la viande au moins 40 min avant de la cuire, ou juste avant, mais jamais entre les deux.',
  U6: 'E | Fais revenir les épices 1 min dans la matière grasse chaude avant le liquide : elles libèrent leurs arômes.',
  U7: 'G | Au moment de servir, un trait de citron et des herbes fraîches réveillent tout le plat. | Citron',
  U8: 'R | Ajoute le fromage hors du feu : il fond sans grainer ni filer en paquets.',
  U9: 'E | Rectifie le sel à la toute fin : en réduisant, la sauce se concentre.',
  U10: "TPS | Fais-le la veille : réchauffé, c'est encore meilleur, et le gras se retire facilement une fois froid.",
  U11: 'R | Enfourne sur la grille du bas : le fond de pâte cuit bien et reste croustillant.',
}

const ASTUCES = `
# Q01
mijoter | G | En fin de cuisson, ajoute 1 cuillère à café de nuoc-mâm : plus de goût, et aucun goût de poisson. | Nuoc-mâm
spaghetti | =U1
$ | T | Finis de mélanger pâtes et sauce dans la sauteuse, avec une louche d'eau de cuisson.

# Q02
lardons | G | Pars d'une poêle froide : les lardons fondent doucement et leur gras parfume les pâtes.
hors du feu | R | Verse les œufs hors du feu et remue vite : la sauce devient crémeuse sans faire d'omelette.

# Q03
pâtes | T | Cuis les pâtes 2 min de moins qu'indiqué : elles finissent de cuire au four sans devenir molles.
crème | G | Ajoute 1 cuillère à café de moutarde dans la crème : ça relève sans masquer. | Moutarde

# Q04
Écrase | T | Écrase au presse-purée, jamais au mixeur, et ajoute le beurre bien froid en morceaux.
viande hachée | G | Déglace la viande avec un trait de sauce Worcestershire. | Sauce Worcestershire

# Q05
étale la pâte | C | Étale une fine couche de moutarde sur le fond de pâte : plus de goût, et elle ne détrempe pas. | Moutarde
à blanc | R | Couvre la pâte de papier cuisson et de légumes secs pendant la cuisson à blanc : elle ne gonfle pas.
Verse sur les lardons | =U11

# Q06
Beurre | T | Beurre l'extérieur des tranches, pas l'intérieur : la croûte devient bien dorée.
Pose une tranche | G | Tartine l'intérieur d'un voile de moutarde. | Moutarde

# Q07
champignons | T | Ne sale les champignons qu'à la fin : salés trop tôt, ils rendent leur eau.
Bats | C | Glisse une noisette de beurre froid dans les œufs battus juste avant de cuire : plus moelleux.

# Q08
^ | T | La veille, sale le poulet et laisse-le au frigo sans le couvrir : la peau sèche et devient croustillante.
Frotte le poulet | G | Glisse aussi un peu de beurre au thym sous la peau des blancs : ils restent moelleux.
pommes de terre | T | Précuis les pommes de terre 10 min dans l'eau avec une pincée de bicarbonate, secoue-les, puis rôtis : ultra croustillantes. | Bicarbonate

# Q09
curry | =U6
riz | R | Rince le riz jusqu'à ce que l'eau soit claire : les grains restent bien détachés.
$ | G | Finis par un filet de citron vert. | Citron vert

# Q10
cumin | E | Fais griller le cumin 1 min à sec avant de l'utiliser : il devient bien plus parfumé.
mijoter | G | Ajoute un carré de chocolat noir en fin de cuisson : la sauce est plus ronde. | Chocolat noir

# Q11
béchamel | R | Verse le lait chaud sur le roux en fouettant : pas de grumeaux.
$ | R | Attends 15 min avant de couper : les parts se tiennent.

# Q12
bouillon | R | Garde le bouillon frémissant : froid, il casse la cuisson du riz.
$ | C | Hors du feu, ajoute le beurre froid en dés et le parmesan, puis remue vivement : c'est la mantecatura.

# Q13
riz | R | Prends du riz cuit la veille et gardé au frigo : les grains restent séparés.
sauce soja | G | Verse la sauce soja tout à la fin, à feu vif.

# Q14
courgettes | R | Taille les courgettes très fin : elles cuisent en même temps que le saumon.
$ | G | Râpe un zeste de citron sur le saumon au moment de servir.

# Q15
farine | T | Sèche bien le poisson, et garde une main pour la farine et la chapelure, l'autre pour l'œuf.
chapelure | G | Mélange un zeste de citron à la chapelure.

# Q16
marmite | G | Fais d'abord suer poireaux et oignon au beurre 5 min, avant d'ajouter l'eau.
Laisse cuire | AG | Plonge une croûte de parmesan dans la soupe pendant la cuisson : elle donne du goût. | Parmesan

# Q17
potiron | G | Rôtis le potiron 30 min au four avant de le cuire : le goût est plus profond.

# Q18
œufs | R | Plonge les œufs cuits dans l'eau glacée : ils s'écalent mieux et le jaune ne verdit pas.
Dispose | G | Ajoute quelques filets d'anchois, comme dans la vraie niçoise. | Anchois

# Q19
semoule | T | Fais gonfler la semoule à froid dans le jus de citron, l'huile et le jus des tomates, 1 h au frais.
persil | G | Mets bien plus d'herbes que de semoule, ciselées au couteau.

# Q20
tomates | R | Sale les rondelles de tomate et laisse-les égoutter 20 min sur du papier absorbant.
moutarde | T | Sur la moutarde, parsème d'abord un peu de fromage : il fait barrière au jus des tomates. | Fromage râpé

# Q21
poulet | G | Fais mariner le poulet 30 min avec les épices et un jus de citron vert. | Citron vert
tortillas | T | Chauffe les tortillas 20 s par face dans une poêle sèche : elles ne craquent pas.

# Q22
viande | E | Ajoute un fond d'eau avec les épices et laisse réduire : la viande devient juteuse.
$ | G | Finis avec du citron vert et de la coriandre. | Citron vert, Coriandre

# Q23
steak | T | Écrase la boule de viande dans une poêle très chaude dès la première minute : croûte garantie.
pain | T | Toaste le côté mie des pains au beurre.
frites | T | À la friteuse, fais deux bains : 150 °C pour cuire, puis 180 °C pour dorer.

# Q24
^ | T | Fais chauffer une plaque dans le four au maximum et glisse la pizza dessus.
champignons | R | Poêle les champignons et sèche la mozzarella avant : la pâte ne détrempe pas.

# Q25
sans les rincer | T | Ne rince jamais les pommes de terre tranchées : leur amidon lie le gratin.
lait et la crème | R | Fais frémir les tranches 10 min dans le lait et la crème avant d'enfourner.

# Q26
endives | R | Retire le petit cône amer à la base, et presse bien les endives cuites.
endives | GM | Une pincée de sucre en cuisant les endives adoucit leur amertume. | Sucre

# Q27
bouquet garni | R | Ne sale les lentilles qu'en fin de cuisson : salées trop tôt, elles restent fermes.
oignon | E | Pique l'oignon d'un clou de girofle. | Clous de girofle

# Q28
olives | GM | Roule les olives et le jambon dans un peu de farine : ils ne tombent pas au fond.
farine | T | Mélange juste assez : trop travaillée, la pâte donne un cake dense.

# Q29
reposer | T | Laisse reposer la pâte une nuit au frigo : les galettes sont plus fines et plus souples.
casse un œuf | R | Couvre la poêle 1 min après avoir cassé l'œuf : le blanc prend sans brûler la galette.

# Q30
courgettes | R | Fais bien revenir les courgettes pour évaporer leur eau : le gratin ne baigne pas.

# Q31
gnocchis | T | Poêle les gnocchis dans le gras des lardons au lieu de les bouillir : ils deviennent croustillants.

# Q32
curry | =U6
$ | E | Au service, verse dessus de l'ail et du cumin grésillés dans l'huile chaude : c'est le tadka. | Graines de cumin
$ | G | Finis avec un filet de citron. | Citron

# Q33
chapelure | T | Fais une double panure, œuf puis chapelure, deux fois : encore plus croustillant.
$ | R | Au four, pose-les sur une grille : le dessous ne ramollit pas.

# Q34
saumon | T | Pas plus de 3 min pour le saumon : il doit juste devenir opaque, sinon il sèche.
pâtes | =U1
$ | G | Ajoute le zeste de citron et l'aneth au dernier moment.

# Q35
puis les poivrons | G | Fais revenir chaque légume séparément, puis réunis-les pour mijoter : chacun garde son goût.
$ | TPS | Elle est encore meilleure le lendemain, tiède ou froide.

# Q36
Mélange | G | Assaisonne les pâtes encore tièdes : elles absorbent mieux la vinaigrette.

# Q37
pesto | R | Ne chauffe jamais le pesto : détends-le hors du feu avec un peu d'eau de cuisson.

# Q38
escalopes | T | Saisis la dinde 2 à 3 min par face seulement, puis remets-la dans la sauce au dernier moment.
crème | G | Déglace les sucs, puis ajoute 1 cuillère à café de moutarde dans la crème. | Moutarde

# Q39
chou-fleur | R | Égoutte très bien le chou-fleur : sinon le gratin rend de l'eau.

# Q40
poireaux | R | Fais fondre les poireaux jusqu'à ce qu'il ne reste plus de liquide.
moule | C | Étale une fine couche de moutarde sur le fond de pâte : plus de goût, et elle ne détrempe pas. | Moutarde
Verse sur la pâte | =U11

# Q41
pâte | R | Travaille la pâte bien froide : les bandelettes gardent leur forme à la cuisson.

# Q42
chapeau | R | Sale l'intérieur des tomates et laisse-les égoutter 20 min à l'envers.
riz cru | GM | Le riz cru au fond du plat boit le jus des tomates et cuit en même temps.

# Q43
poivrons | R | Précuis les poivrons vides 10 min au four : ils seront fondants.
paprika | E | Remplace une partie du paprika par du paprika fumé. | Paprika fumé

# Q44
chair | AG | La chair retirée des courgettes va dans la farce : rien ne se perd.

# Q45
^ | T | Cuis les pommes de terre entières au four plutôt qu'à l'eau : la peau se tient mieux.

# Q46
quadrille | T | Rôtis les aubergines face coupée vers le bas : la chair devient fondante.

# Q47
Garnis | TPS | Remplis les cannellonis avec un sac de congélation dont tu coupes un coin.
$ | R | Recouvre-les entièrement de sauce : sinon les bords restent durs.

# W01
semoule | T | Passe la semoule 2 à 3 fois à la vapeur en l'égrenant entre chaque passage, puis ajoute le beurre.
courgettes | R | Ajoute les légumes selon leur cuisson : les courgettes en dernier.

# W02
gingembre | E | Ajoute une pincée de safran avec les épices. | Safran
citron confit | G | Rince l'écorce du citron confit et coupe-la en lanières : elle parfume sans amertume.

# W03
crème | R | Lie la sauce hors du feu et ne la fais plus bouillir : sinon elle tranche.

# W04
mariner | G | Une nuit de marinade, et la viande est plus tendre et plus parfumée.
mijoter | C | Hors du feu, fais fondre un carré de chocolat noir dans la sauce : elle devient ronde et brillante. | Chocolat noir
$ | =U10

# W05
^ | G | Démarre la viande à l'eau froide et écume souvent : le bouillon reste clair.
^ | GM | Fais noircir à sec la face coupée d'un oignon : le bouillon prend une belle couleur dorée.

# W06
^ | G | Fais revenir 1 cuillère à soupe de concentré de tomate avant de mouiller. | Concentré de tomate
$ | =U10

# W07
pommes de terre | R | Prends des pommes de terre à chair ferme : elles se tiennent à la cuisson.
reblochon | T | Croûte vers le haut, le reblochon fond dans le plat et gratine dessus.

# W08
^ | G | Sors le fromage 30 min avant le repas, et garde les pommes de terre au chaud dans un torchon.

# W09
Coupe la baguette | R | Prends du pain de la veille : il tient mieux sur la fourchette.
fromage râpé | R | Ajoute le fromage poignée par poignée, en attendant que la précédente ait fondu : la fondue reste lisse.

# W10
saucisses | R | Fais seulement frémir les saucisses : bouillies, elles éclatent.
choucroute | G | Rince la choucroute une seule fois, et seulement si elle est trop acide.

# W11
moules | S | Une moule ouverte qui ne se referme pas quand tu la tapotes part à la poubelle.
vin blanc | C | Jette aussi celles qui restent fermées après la cuisson.

# W12
bouillon chaud | R | Une fois le bouillon versé, ne touche plus au riz : il cuit sans coller.
crevettes | T | Monte le feu 1 à 2 min à la fin : le fond devient croustillant, c'est le socarrat.

# W13
précuire | R | Pas de sel pendant la précuisson : salés trop tôt, les haricots restent fermes.
croûte | GM | Casse la croûte et enfonce-la plusieurs fois : c'est ce qui donne un cassoulet fondant.

# W14
$ | E | Finis avec du piment d'Espelette : il parfume sans trop piquer. | Piment d'Espelette

# W15
saucisses | R | Ne saute pas le blanchiment : les saucisses fumées sont moins salées et moins grasses.
ail | E | Pile l'ail, le gingembre et le sel en pâte avant de les faire revenir.

# W16
crème | G | Déglace au vin blanc avant d'ajouter la crème. | Vin blanc

# W17
échalotes | G | Fais revenir les échalotes dans la graisse du confit.

# W18
oignons | G | Ne te presse pas : 30 à 40 min à feu doux, les oignons caramélisent et donnent tout le goût.

# W19
reposer | R | Plus il repose, plus il est juteux : jusqu'à autant de temps qu'il a cuit.
remuant les pommes de terre | G | En remuant, enrobe bien les pommes de terre du jus du rôti : elles en prennent tout le goût.

# W20
chair | AG | Précuis les légumes vidés et garde leur chair hachée pour la farce.

# W21
feuilles | R | Retire la grosse côte des feuilles blanchies : elles se roulent sans se casser.

# D01
farine | T | Laisse reposer la pâte au moins 1 h : les crêpes sont plus souples.
beurre fondu | G | Fais cuire le beurre jusqu'à ce qu'il soit noisette avant de l'ajouter.
lait | T | Remplace un quart du lait par de la bière blonde : des crêpes plus légères. | Bière blonde

# D02
œufs | T | Sépare les œufs, monte les blancs en neige et ajoute-les à la fin : des gaufres aériennes.

# D03
Fouette | G | Ajoute 1 cuillère à café de café soluble et une pincée de sel : le chocolat ressort. | Café soluble
$ | T | Sors le gâteau quand le centre tremble encore un peu.

# D04
^ | G | Ajoute le zeste d'un citron dans la pâte. | Citron

# D05
Forme des boules | G | Si tu peux, laisse reposer la pâte une nuit au frigo, jusqu'à 3 jours : plus de goût, meilleure texture.
$ | G | Parsème les cookies de fleur de sel à la sortie du four. | Fleur de sel

# D06
Sable | T | Sable le beurre froid du bout des doigts et ne tasse pas le crumble.

# D07
^ | R | Saupoudre le fond de tarte de poudre d'amande : elle boit le jus des pommes. | Poudre d'amande
pommes | G | Mélange deux variétés de pommes, une fondante et une ferme.

# D08
Trempe | T | Trempe les biscuits 1 seconde seulement, et laisse reposer le tiramisu une nuit.

# D09
chocolat | R | Incorpore les blancs à un chocolat tiède, pas chaud : la mousse reste aérienne.

# D10
laisse cuire 35 | T | Tout petit feu : c'est l'amidon du riz qui fait le crémeux, laisse-le faire.

# D11
lait | T | Mélange à peine, quelques grumeaux c'est normal, et laisse reposer 10 min.

# D12
Dore | R | Dore deux fois, et perce une petite cheminée : la galette ne gonfle pas de travers.
$ | G | À la sortie du four, badigeonne d'un sirop de sucre pour qu'elle brille. | Sucre

# D13
cerises | G | Garde les noyaux, ils parfument à l'amande ; préviens tout le monde, et dénoyaute pour les petits.

# D14
mascarpone | T | Fouette le mascarpone bien froid : la crème se tient mieux.

# D15
crème | T | Verse la crème chaude en 3 fois sur le chocolat, et roule les truffes vite, mains froides.

# D17
Étale la pâte | R | Si la pâte colle, remets-la 15 min au frais : les formes restent nettes.

# D18
chocolat | T | Verse le lait chaud en 3 fois sur le chocolat haché en fouettant : il est bien lisse.

# D19
beurre | T | Ajoute le beurre en fin de pétrissage, et laisse pousser la pâte une nuit au frigo si tu peux.

# D20
poires | R | Égoutte et sèche bien les poires : la pâte ne détrempe pas.

# D21
$ | G | Laisse macérer 1 h au frais avec quelques feuilles de menthe ciselées. | Menthe

# D22
farine | R | Dessèche bien la pâte sur le feu, et n'ouvre pas le four pendant la cuisson.

# D23
frire | R | Garde l'huile autour de 170 °C, et égoutte les beignets sur du papier absorbant.

# D24
Verse | R | Mets les ramequins garnis 30 min au congélateur avant la cuisson : le cœur coulant est garanti.

# D25
fraises | GM | Lave les fraises avant de les équeuter : elles ne se gorgent pas d'eau.

# D26
^ | TPS | Cuis le gâteau la veille, et décore au dernier moment.

# D27
caissettes | T | Démarre à 220 °C 5 min, puis baisse à 180 °C : les muffins font un beau dôme.

# D28
pommes | R | Poêle d'abord les pommes quelques minutes : leur jus s'évapore et la pâte reste croustillante.

# F01
Fais-le rôtir | T | Cuis doucement à 160 °C et arrose toutes les 20 min, jusqu'à ce que le jus de la cuisse soit clair.
$ | =U4

# F02
^ | R | Roule le biscuit encore chaud dans un torchon humide : il ne casse pas.

# F03
^ | R | Sors le gigot du frigo 1 h avant de le cuire : il cuit plus régulièrement.
flageolets | G | Rince les flageolets et réchauffe-les dans le jus du gigot.

# F04
bacon | T | Tu peux aussi cuire le bacon au four à 200 °C sur une plaque : croustillant, sans éclaboussures.
œufs brouillés | T | Brouille les œufs à feu doux et ajoute un peu de beurre à la fin.

# F05
^ | G | Sors le fromage et le saucisson 30 min avant de servir : ils ont plus de goût.

# F06
^ | S | Pour les moins de 5 ans, coupe les grains de raisin en quatre : risque d'étouffement.

# F07
^ | R | Arrose souvent, vérifie que le jus de la cuisse est clair, puis laisse reposer 30 min.

# F08
épinards | R | Essore à fond les épinards : la pâte ne détrempe pas.

# F09
moutarde | R | Laisse le filet refroidir complètement avant de l'emballer : la pâte reste feuilletée.
$ | =U4

# F10
côté peau | T | Démarre côté peau dans une poêle froide : la graisse fond doucement et la peau croustille.
côté peau | AG | Garde la graisse retirée : elle fait les meilleures pommes de terre sautées.

# F11
Saisis | T | Sèche bien les noix avec du papier absorbant avant : elles dorent au lieu de bouillir.

# F12
Couvre et fais cuire | T | Plus c'est long et doux, plus c'est fondant : ne monte pas le four pour aller plus vite.

# F13
bœuf | R | Sèche la viande et n'en plonge que quelques morceaux à la fois : l'huile reste chaude.

# F14
pommes restantes | G | Choisis des pommes acidulées, et arrose la dinde avec le jus au cidre du plat.

# E01
^ | T | Tranche le foie gras avec un couteau trempé dans l'eau chaude, et toaste le pain d'épices.

# E02
^ | G | Jette la première eau de l'huître : elle en refait une, plus douce.

# E03
crème fraîche | T | Fouette un peu la crème avec le citron : elle se tient mieux sur les blinis.

# E04
avocat | R | Si tu prépares à l'avance, filme l'avocat au contact : il ne noircit pas.

# E05
^ | T | Toaste le pain et laisse-le refroidir avant de garnir : il ne ramollit pas.

# E06
farine | R | Dessèche bien la pâte sur le feu, et n'ouvre pas le four avant 20 min : les gougères ne retombent pas.

# E07
pâte | T | Garde la pâte bien froide jusqu'au dernier moment : elle feuillette mieux.

# E08
œufs | R | Plonge les œufs cuits dans l'eau glacée : ils s'écalent tout seuls.
écrase | G | Ajoute une pointe de moutarde ou de paprika dans la farce. | Paprika

# E09
marrons | G | Fais d'abord rissoler les marrons au beurre avant de mouiller.

# E10
^ | G | Fais griller les noix à sec, et mets le miel sur le chèvre avant de le passer au four.

# E11
Garnis | R | Précuis les chapeaux 10 min à l'envers : ils rendent leur eau avant d'être farcis.
pieds | AG | Les pieds hachés vont dans la farce : rien ne se perd.

# MA1
$ | G | Ajoute de la coriandre fraîche avec le citron. | Coriandre

# MA2
réduire | R | Fais bien réduire la sauce : elle ne détrempe pas les feuilles de brick.

# MA3
œufs | R | Couvre jusqu'à ce que le blanc soit pris, le jaune encore coulant.

# DZ1
$ | G | Ajoute la menthe séchée et un filet de citron au service. | Citron

# DZ2
$ | G | Arrose d'un filet d'huile d'olive crue et d'une pincée de cumin au service.

# DZ3
tiédir | R | Laisse bien refroidir la farce avant de rouler : les feuilles ne se déchirent pas.

# DZ4
creuse | AG | Hache la chair retirée des courgettes et ajoute-la à la sauce.

# TN1
œuf | R | Casse l'œuf au dernier moment et plie vite ; pour les enfants, laisse cuire jusqu'à ce que le blanc soit bien pris.

# TN2
harissa | =U6

# TN3
poivrons | G | Fais griller et peler les poivrons avant : ils sont plus doux.

# FR1
mariner | G | Une nuit de marinade dans le vin, et la sauce a tout son goût.
champignons | R | Cuis les champignons et les lardons à part : ils restent fermes.

# FR2
petits pois | R | Pas plus de 10 min pour les petits pois : ils restent bien verts.

# FR3
steak | =U5
$ | G | En fin de cuisson, arrose le steak de beurre mousseux, puis laisse-le reposer. | Beurre

# BE1
$ | =U10

# BE2
Fouette | R | Lie la sauce hors du feu : elle reste lisse et ne tranche pas.

# BE3
oignons | G | Fais compoter longuement les oignons avant d'ajouter le sirop de Liège.

# DE1
ketchup | E | Ajoute une pincée de paprika dans la sauce au curry. | Paprika

# DE2
Aplatis | T | Aplatis la viande à 4 mm, ne presse pas la panure, et secoue la poêle : elle gonfle.

# CI2
secouant | C | Ne soulève pas le couvercle : c'est la vapeur des légumes qui cuit le poulet, à l'étouffée.

# CI3
plantains | G | Prends des plantains bien mûrs, à la peau tachée de noir : ils sont plus sucrés.

# CD1
mijoter | T | C'est prêt quand la sauce nappe la cuillère.

# CD2
^ | S | Cuis longuement les feuilles de manioc : la cuisson élimine leurs composés toxiques.

# SN1
mariner | G | Une nuit de marinade, et le poulet est parfumé jusqu'au cœur.
confire | G | Prends ton temps : 20 à 30 min à feu doux, les oignons caramélisent.

# SN2
rof | G | Le rof (persil, ail, piment pilés) glissé dans le poisson, c'est tout le goût du plat.
$ | T | Sers aussi le riz gratiné du fond : c'est le morceau préféré.

# SN3
arachide | R | Délaie bien la pâte d'arachide et laisse mijoter jusqu'à ce que l'huile remonte en surface.

# US1
lait | T | Remplace le lait par du lait concentré non sucré : la sauce reste lisse. | Lait concentré non sucré
cheddar | G | Ajoute ½ cuillère à café de moutarde : le fromage a plus de goût. | Moutarde

# US2
$ | T | Sors-les encore humides au centre, et fais griller les noix avant.

# US3
caraméliser | R | Ne mets la sauce qu'à la fin : sinon elle brûle.

# UK1
bière | T | Prends une bière bien glacée, et farine le poisson séché avant de le tremper dans la pâte.

# AR1
refroidir | R | Laisse refroidir la farce avant de garnir : la pâte ne ramollit pas.

# BR1
$ | G | Sers-la avec des quartiers d'orange : ils allègent le plat. | Oranges

# MX1
fais sauter | =U2

# VN1
galette | R | Trempe les galettes 2 secondes seulement : elles finissent de ramollir sur le plan de travail.

# VN2
sauce | E | Pour la sauce : 1 part de sucre, 1 de citron vert, 1 de nuoc-mâm et 3 d'eau, puis goûte.

# IN1
mariner | T | Une nuit de marinade dans le yaourt, et le poulet est très tendre.
crème | E | Garde un peu de garam masala pour la fin : il parfume davantage.

# TH1
nouilles | R | Ne fais jamais bouillir les nouilles de riz : un bain d'eau chaude suffit.

# ES1
huile | T | Fais confire les pommes de terre doucement, sans les dorer : elles restent fondantes.
Bats | C | Laisse reposer les pommes de terre dans les œufs battus avant de cuire : la tortilla est plus moelleuse.

# VG01
Écrase | T | Ajoute une louche d'eau de cuisson en écrasant la feta : la sauce devient crémeuse.

# VG02
Coupe le concombre | T | Sale le concombre écrasé 15 min et égoutte-le avant d'assaisonner : il reste croquant.

# VG03
pois chiches | T | Sèche bien les pois chiches avant de les rôtir : ils croustillent.
tahini | T | Détends le tahini avec de l'eau bien froide et du citron : la sauce devient lisse.

# VG04
épinards | R | Ajoute les épinards hors du feu : ils tombent en 1 min et restent bien verts.

# VG05
tremper | R | Prends des pois chiches secs trempés, jamais en conserve : les falafels se tiennent à la cuisson.
houmous | T | Pour le houmous, mixe d'abord le reste, puis ajoute le tahini : il est plus crémeux.

# VG06
tofu | T | Presse le tofu 20 min et roule-le dans la fécule : il devient croustillant. | Fécule de maïs

# VG07
épinards | R | Essore à fond les épinards cuits : les lasagnes ne baignent pas.

# VG08
mijoter | G | Un trait de sauce soja apporte du goût, comme la viande. | Sauce soja

# VG09
cottage | T | Chauffe doucement : trop chaud, le cottage cheese graine.

# VG10
mijoter | R | C'est prêt quand l'huile d'arachide remonte en surface.

# VG11
riz | T | Pour un riz croustillant, fais-le dorer quelques minutes au fond d'une poêle avec l'huile de sésame.

# VG12
miso | R | Coupe le feu avant d'ajouter le miso, et ne le fais jamais bouillir : il garde tout son goût.

# VG13
^ | G | Ajoute une pincée de sel et une banane écrasée : elle sucre naturellement. | Banane

# VG14
bananes | G | Prends des bananes très mûres, et cuis de petits pancakes à feu moyen.

# VG15
Remue | R | Remue une deuxième fois au bout de 5 min : pas de grumeaux.

# VG16
dattes | T | Si les dattes sont sèches, trempe-les 10 min dans l'eau chaude.

# VG17
vinaigre | R | Ajoute le vinaigre en dernier et enfourne aussitôt : le gâteau lève mieux.

# VG18
curry | G | Pour plus de goût, rôtis d'abord la butternut 30 min au four avec le curry.

# VG19
oignons | G | Fais frire les oignons bien bruns et garde-en la moitié pour le dessus.

# VG20
plaque | T | Plus la plaque est brûlante, plus la socca est grillée : laisse-la bien chauffer.

# VG21
^ | G | Pose la feta en bloc, saupoudrée d'origan et arrosée d'huile d'olive.

# SG01
vinaigre de riz | G | Assaisonne le riz encore tiède : il prend mieux le vinaigre.

# SG02
citron vert | S | Le citron rend le poisson blanc, mais ne le rend pas plus sûr : seule la congélation le fait.

# SG03
basilic | G | Ajoute le basilic hors du feu, et sers avec un œuf frit bien croustillant.

# SG04
pâte de curry | G | Fais frire la pâte de curry dans la crème de coco jusqu'à ce que l'huile se sépare.

# SG05
fais-le dorer | =U2

# SG06
mariner | G | Une nuit de marinade, c'est encore mieux : le colombo parfume jusqu'au cœur.

# SG07
Tzatziki | R | Sale le concombre râpé 10 min avant de le presser : il rend son eau, le tzatziki reste épais.

# SG08
$ | E | Au service, verse dessus un peu d'huile chaude au paprika, avec le citron.

# KT01
fais sauter le chou-fleur | T | Fais sécher les grains de chou-fleur à la poêle chaude, sans couvercle.

# KT02
brocoli | T | Rôtis le brocoli à 220 °C : il caramélise.

# KT03
poulet | G | Saisis le poulet dans l'huile des tomates séchées.

# KT04
épinards | R | Essore les épinards : les muffins ne sont pas mouillés.

# KT05
courgettes | T | Sale les spaghettis de courgette 10 min et égoutte-les : ils ne rendent plus d'eau.

# KT06
bœuf | T | Taille le bœuf finement et roule-le dans la fécule avant de le saisir : il reste tendre. | Fécule de maïs

# KT07
thon | G | Arrose l'avocat de citron, et relève la mayonnaise d'une pointe de moutarde. | Moutarde

# KT08
mayonnaise | G | Ajoute des cornichons hachés dans la sauce : comme une vraie sauce burger.

# EQ01
quinoa | R | Rince le quinoa avant de le cuire : il perd son amertume.

# EQ02
papillotes | R | Ferme bien les papillotes : le poisson cuit à la vapeur dans son jus.

# EQ03
lentilles tièdes | G | Assaisonne les lentilles encore tièdes : elles boivent la vinaigrette.

# EQ04
^ | G | Fais griller les amandes 3 min à sec : elles sont bien plus parfumées.

# BB01
saumon | R | Vérifie du bout des doigts qu'il ne reste aucune arête.
$ | G | L'huile de colza crue ajoutée à la fin apporte les bons gras dont bébé a besoin.

# BB02
viande | R | La viande hachée se cuit bien à cœur, sans aucune trace rosée.

# BB03
cuit-vapeur | T | À la vapeur, les légumes gardent plus de goût et de vitamines qu'à l'eau.

# BB04
presse | R | Presse bien les légumes râpés : les galettes se tiennent et cuisent à cœur.

# BB05
Mixe | TPS | Congèle des portions dans un bac à glaçons : un repas prêt en quelques minutes.

# BB06
beurre | G | Ajoute le beurre à la fin, hors du feu.

# BB07
banane | G | Choisis une banane bien tachetée : plus elle est mûre, plus le pancake est doux.

# DV01
Mixe | T | Détends la purée avec l'eau de cuisson plutôt qu'avec du lait.

# DV02
Épluche | T | Au début, pèle les courgettes et retire les graines : la purée est plus douce.

# DV03
cuire | G | Tu peux aussi rôtir la patate douce entière au four : elle a plus de goût.

# DV04
cuire | E | Ajoute une demi-gousse de vanille pendant la cuisson. | Vanille

# DV05
cuit-vapeur | T | 8 à 10 min de vapeur pour le brocoli : il garde sa belle couleur.

# DV06
poulet | R | Mixe le poulet avec un peu d'eau de cuisson maison, sans sel.

# DV07
arêtes | R | Vérifie les arêtes du bout des doigts avant de mixer.

# DV09
Mixe | E | À partir de 8 à 10 mois, ajoute une pincée de cumin ou de curcuma doux. | Cumin

# DV10
semoule | T | Fais gonfler la semoule dans l'eau de cuisson des légumes : elle a plus de goût.

# DV11
^ | G | Prends une mangue bien mûre, souple sous le doigt : la compote est plus douce.

# DV12
flocons | E | Une pincée de cannelle donne du goût, sans rien ajouter d'autre. | Cannelle
`

export type CategorieAstuce = 'gout' | 'texture' | 'grand-mere' | 'chef' | 'temps' | 'epice' | 'anti-gaspi' | 'reussite' | 'securite'
export type Astuce = { texte: string; etape: number; cat: CategorieAstuce; ajouts: string[] }

const CATS: Record<string, CategorieAstuce> = { G: 'gout', T: 'texture', GM: 'grand-mere', C: 'chef', TPS: 'temps', E: 'epice', AG: 'anti-gaspi', R: 'reussite', S: 'securite' }
export const LIBELLE_ASTUCE: Record<CategorieAstuce, { label: string; emoji: string }> = {
  gout: { label: 'Plus de goût', emoji: '✨' },
  texture: { label: 'Texture', emoji: '👌' },
  'grand-mere': { label: 'Astuce de grand-mère', emoji: '👵' },
  chef: { label: 'Astuce de chef', emoji: '👨‍🍳' },
  temps: { label: 'Gain de temps', emoji: '⏱️' },
  epice: { label: 'Assaisonnement', emoji: '🌶️' },
  'anti-gaspi': { label: 'Anti-gaspi', emoji: '♻️' },
  reussite: { label: 'Pour réussir', emoji: '💡' },
  securite: { label: 'Prudence', emoji: '⚠️' },
}

/** Les lignes brutes d'une recette : { ancre, cat, texte, ajouts }. */
export type AstuceBrute = { ancre: string; cat: CategorieAstuce; texte: string; ajouts: string[] }
let brutes: Map<string, AstuceBrute[]> | null = null
export function astucesBrutes(): Map<string, AstuceBrute[]> {
  if (brutes) return brutes
  brutes = new Map()
  let id = ''
  for (const ligne of ASTUCES.split('\n')) {
    const l = ligne.trim()
    if (!l) continue
    if (l.startsWith('# ')) {
      id = l.slice(2).trim()
      brutes.set(id, [])
      continue
    }
    const [ancre, reste] = [l.slice(0, l.indexOf('|')).trim(), l.slice(l.indexOf('|') + 1).trim()]
    const corps = reste.startsWith('=') ? TOUS_LES_JOURS[reste.slice(1).trim()] : reste
    if (!corps) throw new Error(`Astuce inconnue : ${reste}`)
    const [cat, texte, ajouts = ''] = corps.split('|').map((x) => x.trim())
    brutes.get(id)!.push({ ancre, cat: CATS[cat], texte, ajouts: ajouts ? ajouts.split(',').map((x) => x.trim()) : [] })
  }
  return brutes
}

const plat = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, "'")
/** L'étape d'une ancre : « ^ » la première, « $ » la dernière, sinon la première qui contient le texte ; -1 sinon. */
export function etapeDeLAncre(ancre: string, etapes: string[]): number {
  if (ancre === '^') return 0
  if (ancre === '$') return etapes.length - 1
  const a = plat(ancre)
  return etapes.findIndex((e) => plat(e).includes(a))
}

/** Les astuces d'une recette, accrochées à leurs étapes (dans l'ordre des étapes). */
export function astucesPour(id: string, etapes: string[]): Astuce[] {
  const l = astucesBrutes().get(id) ?? []
  return l
    .map((b) => ({ texte: b.texte, cat: b.cat, ajouts: b.ajouts, etape: etapeDeLAncre(b.ancre, etapes) }))
    .filter((a) => a.etape >= 0)
    .sort((x, y) => x.etape - y.etape)
}
