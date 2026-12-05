// « Le petit + Nidoo » : les astuces des recettes (Elisa, 2 déc. : « pour les quiches c'est mieux d'étaler de la
// moutarde sur la pâte, c'est ce genre d'astuce que je veux… ajout de bouillons, épices spéciales »). Le texte est
// celui du document « Nidoo — Le petit + Nidoo » qu'Elisa a relu (222 recettes, 302 astuces, 11 de tous les jours),
// accroché à l'étape qu'il concerne. Les catégories et les ingrédients en plus viennent de son annexe : les
// catégories ne s'affichent pas. Quelques retouches pour coller aux étapes (durées, températures), et les astuces
// que l'étape dit déjà mot pour mot sont laissées de côté. Le 5 déc. (une relecture UX : « le petit + Nidoo répète
// quasiment l'étape 3, il doit apporter une véritable information »), 13 astuces qui redisaient leur étape sont
// remplacées par une vraie info en plus (la muscade du parmentier, le reblochon fermier…) ; un test y veille.
//
// Une recette : « # id », puis une astuce par ligne : « ancre | catégorie | texte | ingrédients à ajouter ».
//   ancre : un bout du texte de l'étape (le premier qui le contient) ; « ^ » la première étape, « $ » la dernière
//   catégories : G goût · T texture · GM grand-mère · C chef · TPS gain de temps · E assaisonnement · AG anti-gaspi ·
//                R pour réussir · S sécurité
//   « =U1 » : une astuce de tous les jours (en bas), la même partout
//   ingrédients : ce qu'il faut en plus (on peut l'ajouter aux courses d'un toucher), séparés par des virgules
// Les recettes pour bébé : ni sel, ni sucre, ni miel, ni cube de bouillon (Santé publique France).

const TOUS_LES_JOURS: Record<string, string> = {
  U1: "R | Sale modérément l'eau des pâtes et réserve une louche de leur eau de cuisson pour lier la sauce.",
  U2: "G | Fais dorer la viande en plusieurs petites portions : elle colorera mieux et rendra moins d'eau.",
  U3: "G | Après avoir fait dorer la viande, verse un peu de vin, de bouillon ou d'eau dans la poêle pour récupérer les sucs de cuisson.",
  U4: 'R | Laisse la viande reposer quelques minutes avant de la découper : environ 5 minutes pour un steak et 15 à 30 minutes pour un rôti.',
  U5: 'E | Pour un steak épais, sale-le au moins 40 minutes avant la cuisson ou juste avant de le saisir.',
  U6: "E | Fais revenir les épices environ 1 minute dans un peu de matière grasse avant d'ajouter le liquide, sans les laisser brûler.",
  U7: 'G | Au moment de servir, ajoute un filet de citron ou de vinaigre et quelques herbes fraîches pour équilibrer les saveurs.',
  U8: 'R | Ajoute le fromage hors du feu en remuant pour obtenir une sauce bien lisse.',
  U9: "E | Goûte la sauce une fois qu'elle a réduit avant de rectifier le sel : ses saveurs se concentrent pendant la cuisson.",
  U10: 'TPS | Prépare les plats mijotés la veille, refroidis-les rapidement et conserve-les au réfrigérateur : ils seront encore plus savoureux une fois réchauffés.',
  U11: 'R | Place les tartes et quiches dans le bas du four pour aider la pâte à bien cuire.',
}

const ASTUCES = `
# Q01
mijoter | G | En fin de cuisson, ajoute une petite cuillère de nuoc-mâm à la sauce, avec le parmesan, pour lui donner plus de profondeur. | Nuoc-mâm
$ | T | Mélange les pâtes et la sauce dans la sauteuse avec une louche d'eau de cuisson pour obtenir une sauce bien onctueuse.

# Q02
hors du feu | R | Hors du feu, incorpore les œufs et le parmesan aux pâtes avec 3 à 4 cuillères à soupe d'eau de cuisson. Mélange rapidement pour obtenir une sauce crémeuse.
lardons | G | Commence la cuisson des lardons dans une poêle froide et conserve un peu de leur gras pour donner du goût aux pâtes.

# Q03
couvre de fromage | T | Mélange une poignée de fromage râpé directement aux pâtes et garde le reste pour le dessus : le gratin sera fondant à cœur.
crème | G | Une cuillère à café de moutarde dans la crème suffit à relever le gratin tout en douceur. | Moutarde

# Q04
Écrase | T | Utilise un presse-purée plutôt qu'un mixeur pour éviter une texture collante. Ajoute ensuite le beurre froid en morceaux.
viande hachée | G | Verse un filet de sauce Worcestershire dans la poêle après avoir fait dorer la viande pour enrichir sa saveur. | Sauce Worcestershire

# Q05
étale la pâte | T | Étale une fine couche de moutarde à l'ancienne sur le fond de pâte pour apporter du goût et limiter l'humidité. | Moutarde
à blanc | R | Précuis la pâte avec du papier cuisson et des légumes secs avant d'ajouter la garniture.
Verse sur les lardons | R | Place la quiche dans le bas du four pour obtenir un fond bien cuit.

# Q06
Beurre | T | Beurre l'extérieur des tranches de pain pour un croque-monsieur bien doré et croustillant.
Pose une tranche | G | Une fine couche de moutarde à l'intérieur apporte une petite note relevée. | Moutarde

# Q07
champignons | T | Fais revenir les champignons à feu vif et sale-les en fin de cuisson pour éviter qu'ils ne rendent trop d'eau.
Bats | C | Glisse une noisette de beurre froid dans les œufs battus juste avant la cuisson pour une omelette plus moelleuse.

# Q08
^ | T | Pour une peau croustillante, sale le poulet la veille et laisse-le sécher au réfrigérateur, à l'écart des autres aliments.
Frotte le poulet | G | Glisse un peu de beurre au thym sous la peau des blancs pour les parfumer.
pommes de terre | T | Précuis les pommes de terre 10 minutes dans de l'eau salée avec une demi-cuillère à café de bicarbonate pour 2 kg. Égoutte-les, secoue-les légèrement puis passe-les au four. | Bicarbonate

# Q09
curry | E | Fais revenir le curry avec les oignons dans l'huile pendant 1 minute avant de verser le lait de coco.
riz | R | Rince le riz basmati jusqu'à ce que l'eau soit claire pour obtenir des grains bien séparés.
$ | G | Au moment de servir, ajoute quelques gouttes de citron vert pour une touche de fraîcheur. | Citron vert

# Q10
cumin | E | Fais chauffer le cumin quelques instants dans une poêle sèche pour libérer ses arômes.
mijoter | G | En fin de cuisson, laisse fondre un carré de chocolat noir dans le chili pour une sauce plus riche et équilibrée. | Chocolat noir

# Q11
béchamel | R | Pour une béchamel sans grumeaux, verse progressivement le lait chaud sur le mélange beurre-farine refroidi en fouettant.
$ | R | Laisse reposer les lasagnes 15 minutes à la sortie du four : les parts se découperont plus facilement.

# Q12
Ajoute le bouillon | G | Réserve quelques champignons bien dorés pour les déposer sur le risotto au dernier moment.
$ | C | Hors du feu, incorpore le parmesan et le beurre froid en dés, puis mélange énergiquement pour rendre le risotto crémeux.

# Q13
riz | R | Étale le riz cuit en couche fine dans un récipient peu profond pour le refroidir rapidement.
sauce soja | G | Verse la sauce soja au dernier moment, à feu vif, pour bien enrober le riz.

# Q14
courgettes | R | Coupe les courgettes en tranches très fines pour qu'elles soient prêtes en même temps que le saumon.
$ | G | Ajoute un peu de zeste de citron juste avant de servir pour parfumer le poisson.

# Q15
farine | T | Éponge le poisson avant de le paner. Utilise une main pour l'œuf et l'autre pour la farine et la chapelure : ce sera plus facile.
chapelure | G | Ajoute un peu de zeste de citron à la chapelure pour une panure délicatement parfumée.

# Q16
marmite | G | Fais revenir les poireaux et les oignons 5 minutes dans le beurre avant de verser le bouillon pour donner plus de goût à la soupe.
Laisse cuire | AG | Ne jette pas tes croûtes de parmesan : laisse-en infuser une pendant la cuisson, puis retire-la avant de servir. | Parmesan

# Q17
potiron | G | Fais rôtir le potiron 30 minutes au four avant de le mixer pour intensifier sa saveur.
$ | E | Une pincée de muscade fraîchement râpée apporte une note chaleureuse au velouté.

# Q18
œufs | R | Après cuisson, plonge les œufs dans de l'eau glacée pour faciliter l'épluchage.
Dispose | G | Quelques filets d'anchois apportent une touche salée typique de la salade niçoise. | Anchois

# Q19
semoule | T | Laisse la semoule gonfler dans l'huile, le citron et le jus des tomates pendant 1 heure au réfrigérateur.
persil | G | Pour un taboulé plein de fraîcheur, privilégie une belle quantité d'herbes fraîches, finement coupées au couteau.

# Q20
tomates | R | Sale les rondelles de tomate et laisse-les dégorger 20 minutes sur du papier absorbant pour limiter l'eau dans la tarte.
moutarde | T | Ajoute une couche de fromage entre la moutarde et les tomates pour protéger le croustillant de la pâte.

# Q21
poulet | G | Laisse le poulet mariner 30 minutes au réfrigérateur avec les épices et du jus de citron vert. | Citron vert
tortillas | T | Réchauffe les tortillas 20 secondes de chaque côté dans une poêle sans matière grasse pour les assouplir avant de les rouler.

# Q22
viande | E | Verse un petit fond d'eau avec les épices et laisse réduire pour garder la viande juteuse.
$ | G | Termine avec un filet de citron vert et un peu de coriandre fraîche. | Citron vert, Coriandre

# Q23
steak | T | Écrase la boule de viande dès le début de la cuisson dans une poêle très chaude pour créer une jolie croûte dorée. Cuis la viande hachée à cœur.
pain | T | Fais dorer la mie des pains à burger dans un peu de beurre pour qu'elle résiste mieux à la sauce.
frites | T | Pour des frites croustillantes, utilise deux bains d'huile : un premier à 150 °C, puis un second à 180 °C.

# Q24
^ | T | Fais préchauffer une plaque dans le four à sa température maximale avant d'y déposer la pizza.
champignons | R | Fais revenir les champignons et égoutte soigneusement la mozzarella avant de garnir pour que la pâte reste croustillante.

# Q25
sans les rincer | T | Une fois les pommes de terre tranchées, ne les rince pas : leur amidon aide à épaissir naturellement la crème.
lait et la crème | R | Fais précuire les pommes de terre 10 à 15 minutes dans le mélange lait-crème avant de les passer au four.

# Q26
endives | R | Retire le cœur amer des endives et presse-les après cuisson pour éviter d'allonger la béchamel avec leur eau.
endives | G | Une pincée de sucre pendant la cuisson des endives peut adoucir leur amertume. | Sucre

# Q27
bouquet garni | R | Goûte et ajuste le sel en fin de cuisson des lentilles, lorsqu'elles sont fondantes.
oignon | E | Pique un clou de girofle dans l'oignon pour parfumer doucement le bouillon. | Clous de girofle

# Q28
olives | R | Enrobe légèrement les morceaux de jambon et les olives de farine pour mieux les répartir dans le cake.
farine | T | Arrête de mélanger dès que la pâte est homogène pour garder une texture moelleuse.

# Q29
reposer | T | Prépare la pâte à galettes la veille et laisse-la reposer une nuit au réfrigérateur.
casse un œuf | R | Casse l'œuf sur la galette encore dans la poêle et couvre environ 1 minute pour aider le blanc à cuire.

# Q30
courgettes | R | Fais revenir les courgettes avant de les mettre au four pour éliminer leur excès d'eau et obtenir un gratin plus crémeux.

# Q31
gnocchis | T | Pour des gnocchis dorés et croustillants, fais-les revenir directement dans le gras des lardons si leur mode de cuisson le permet.

# Q32
$ | E | Fais revenir de l'ail et des graines de cumin dans un peu d'huile chaude, puis verse le tout sur le dahl au moment de servir. | Graines de cumin
$ | G | Un filet de citron juste avant de déguster équilibre les saveurs du plat. | Citron
curry | =U6

# Q33
chapelure | T | Passe deux fois les morceaux de poulet dans l'œuf puis dans la chapelure pour une panure encore plus croustillante.
$ | R | Fais cuire les nuggets sur une grille au-dessus d'une plaque pour éviter que le dessous ne ramollisse. Vérifie la cuisson à cœur.

# Q34
saumon | T | Ajoute les dés de saumon en fin de cuisson pour éviter qu'ils se dessèchent, et cuis-les à cœur.
$ | G | Au dernier moment, ajoute du zeste de citron et de l'aneth pour une touche fraîche et parfumée.
pâtes | =U1

# Q35
puis les poivrons | G | Fais revenir les légumes séparément avant de les réunir pour préserver leur texture et développer leurs saveurs.
$ | TPS | Prépare la ratatouille la veille et conserve-la au frais : ses saveurs auront le temps de se mélanger.

# Q36
Mélange | G | Verse la vinaigrette sur les pâtes encore tièdes pour qu'elles s'imprègnent mieux des saveurs.

# Q37
pesto | G | Fais griller une poignée de pignons à sec et parsème-les sur les pâtes au moment de servir. | Pignons de pin

# Q38
crème | G | Verse un peu de liquide dans la poêle pour récupérer les sucs, puis ajoute une cuillère à café de moutarde à la crème. | Moutarde
escalopes | T | Fais dorer les escalopes de chaque côté, puis termine leur cuisson dans la sauce sans les laisser mijoter trop longtemps.

# Q39
chou-fleur | R | Préfère une cuisson vapeur et égoutte bien le chou-fleur avant le montage pour éviter un gratin trop liquide.

# Q40
poireaux | R | Laisse les poireaux fondre dans le beurre jusqu'à évaporation de leur eau pour ne pas détremper la pâte.
moule | T | Étale un peu de moutarde sur le fond de tarte avant d'ajouter les poireaux pour une saveur plus relevée. | Moutarde
Verse sur la pâte | =U11

# Q41
pâte | R | Utilise une pâte feuilletée bien froide et laisse une ouverture entre les bandelettes pour dessiner les yeux avec du ketchup ou de la moutarde après cuisson.

# Q42
chapeau | R | Choisis des tomates de taille comparable pour qu'elles cuisent au même rythme.
riz cru | G | Mélange une cuillère à café de concentré de tomate à l'eau du riz pour une garniture plus parfumée. | Concentré de tomate

# Q43
poivrons | R | Enfourne les poivrons vidés 10 minutes avant de les garnir pour qu'ils soient bien fondants.
paprika | E | Remplace une partie du paprika classique par du paprika fumé pour parfumer la farce. | Paprika fumé

# Q44
chair | R | Laisse environ 5 mm de chair contre la peau des courgettes pour qu'elles gardent leur forme.

# Q45
^ | T | Fais cuire les pommes de terre entières au four plutôt qu'à l'eau pour conserver une peau assez solide pour être garnie.

# Q46
quadrille | T | Entaille la chair des aubergines en croisillons et précuis-les au four, face coupée vers le bas, avant de les garnir.

# Q47
Garnis | TPS | Utilise un sac de congélation propre dont tu coupes un coin pour remplir facilement les cannellonis.
$ | R | Recouvre entièrement les cannellonis de sauce pour que les bords restent tendres après cuisson.

# W01
semoule | T | Passe la semoule 2 à 3 fois à la vapeur, sépare les grains entre chaque passage puis incorpore le beurre à chaud.
courgettes | R | Ajoute les légumes progressivement selon leur durée de cuisson, en gardant les courgettes pour la fin.

# W02
citron confit | G | Rince l'écorce du citron confit, coupe-la en fines lanières et ajoute-la en fin de cuisson pour éviter une saveur trop forte.
gingembre | E | Une pincée de safran dans les oignons fondus parfume délicatement le tajine. | Safran

# W03
bouquet garni | G | Pique un ou deux clous de girofle dans l'oignon pour parfumer doucement le bouillon. | Clous de girofle

# W04
viande égouttée | T | Sèche les morceaux de viande égouttés avec du papier absorbant avant de les faire dorer : ils coloreront mieux.
mijoter | C | Hors du feu, laisse fondre un carré de chocolat noir à 70 % dans la sauce pour lui donner plus de rondeur. | Chocolat noir
$ | =U10

# W05
^ | G | Commence la cuisson de la viande dans l'eau froide et retire régulièrement l'écume pour obtenir un bouillon clair.
^ | GM | Fais brunir la face coupée d'un oignon dans une poêle sèche pour donner une jolie couleur dorée au bouillon.

# W06
^ | G | Fais revenir une cuillère à soupe de concentré de tomate avant de verser le liquide pour apporter plus de profondeur à la sauce. | Concentré de tomate
$ | =U10

# W07
reblochon | G | Choisis un reblochon fermier, reconnaissable à sa pastille verte : il est plus fondant et plus parfumé.
pommes de terre | R | Fais précuire des pommes de terre à chair ferme avec leur peau pour qu'elles gardent leur forme.

# W08
^ | G | Sors le fromage 30 minutes avant le repas et enveloppe les pommes de terre chaudes dans un torchon propre pour conserver leur chaleur.

# W09
Frotte le caquelon | G | Frotte le caquelon avec une gousse d'ail et mélange la fécule au kirsch avant de l'incorporer.
fromage râpé | R | Remue le fromage en formant des huit et utilise du pain de la veille, qui se tient mieux dans la fondue.

# W10
saucisses | R | Laisse les saucisses cuire dans un liquide juste frémissant pour éviter qu'elles éclatent.
choucroute | G | Si le chou est trop acide, rince-le une fois avant de le cuisiner.

# W11
moules | S | Avant cuisson, élimine les moules cassées ou ouvertes qui ne se referment pas lorsqu'on les tapote.
Fais fondre le beurre | G | Ajoute une branche de thym et une feuille de laurier avec les échalotes pour parfumer le jus des moules. | Thym, Laurier

# W12
bouillon chaud | R | Une fois le riz réparti dans le bouillon, évite de remuer pour respecter sa texture.
crevettes | T | En toute fin de cuisson, augmente le feu 1 à 2 minutes en surveillant pour former une fine croûte dorée au fond.

# W13
^ | R | Laisse les haricots tremper une nuit, puis ajuste le sel vers la fin de leur cuisson.
croûte | GM | En cours de cuisson, enfonce doucement la croûte qui se forme sur le cassoulet pour renouveler le dessus gratiné.

# D01
farine | T | Tamise la farine au-dessus du saladier pour limiter les grumeaux.
beurre fondu | G | Fais chauffer le beurre jusqu'à ce qu'il prenne une couleur noisette, puis incorpore-le à la pâte une fois tiédi.
lait | T | Tu peux remplacer un quart du lait par de la bière blonde pour une pâte plus légère. | Bière blonde

# D02
œufs | T | Monte les blancs d'œufs en neige et ajoute-les délicatement à la pâte en dernier pour des gaufres légères et aériennes.

# D03
Fouette | G | Ajoute une cuillère à café de café soluble et une pincée de sel pour intensifier la saveur du chocolat. | Café soluble
$ | T | Surveille la fin de cuisson et évite de trop cuire le gâteau si tu souhaites garder un centre moelleux.

# D04
^ | G | Râpe le zeste d'un citron dans la pâte pour parfumer naturellement ton gâteau au yaourt. | Citron

# D05
Forme des boules | G | Laisse la pâte à cookies reposer au réfrigérateur une nuit, idéalement 24 heures, pour développer les arômes et obtenir une meilleure texture.
$ | G | Utilise du beurre noisette refroidi dans la pâte, puis ajoute quelques grains de fleur de sel à la sortie du four. | Fleur de sel

# D06
Sable | T | Travaille le beurre froid du bout des doigts pour former de petites miettes, puis répartis-les sur les pommes sans les tasser.

# D07
^ | R | Saupoudre la pâte de poudre d'amande avant d'ajouter les pommes pour absorber une partie de leur jus. | Poudre d'amande
pommes | G | Associe une variété de pommes fondantes à une variété plus ferme pour varier les textures.

# D08
Trempe | T | Trempe très rapidement les biscuits dans le café froid, puis laisse le tiramisu reposer au réfrigérateur.
^ | S | Si tu utilises des œufs crus, conserve le tiramisu au frais et consomme-le dans les 24 heures suivant sa préparation. Pour les jeunes enfants et les femmes enceintes, préfère une version sans œufs crus.

# D09
chocolat | R | Attends que le chocolat soit tiède avant d'incorporer délicatement les blancs en neige et une pincée de sel.
^ | S | Si ta mousse contient des œufs crus, conserve-la au frais et consomme-la dans les 24 heures suivant sa préparation. Pour les jeunes enfants et les femmes enceintes, préfère une mousse sans œufs crus.

# D10
laisse cuire 35 | T | Ne rince pas le riz avant cuisson et laisse-le mijoter à feu très doux : son amidon donnera naturellement de l'onctuosité au dessert.

# D11
lait | T | Mélange la pâte sans trop la travailler, même s'il reste quelques petits grumeaux, et laisse-la reposer 10 minutes.

# D12
Dore | R | Applique deux fines couches de dorure et perce un petit trou au centre pour laisser la vapeur s'échapper sans faire éclater la galette.
$ | G | À la sortie du four, badigeonne la galette d'un peu de sirop de sucre pour une finition brillante.

# D13
cerises | S | La tradition consiste à conserver les noyaux pour leur parfum. Si tu prépares ce dessert pour des enfants, dénoyaute soigneusement les cerises.

# F01
Fais-le rôtir | T | Fais cuire le chapon doucement en l'arrosant régulièrement, environ toutes les 20 minutes, et vérifie la cuisson à cœur avant de servir.
$ | R | Laisse reposer le chapon 15 à 20 minutes avant de le découper, et récupère le jus pour le service.

# F02
^ | R | Prépare un torchon propre et une seconde feuille de papier cuisson avant d'enfourner le biscuit : il se roule encore chaud.
Déroule | T | Laisse la ganache refroidir jusqu'à ce qu'elle soit souple avant de l'étaler.

# F03
Pique le gigot | R | Sors le gigot du réfrigérateur 1 heure avant de le cuire : il cuira plus régulièrement jusqu'au cœur.
flageolets | G | Rince les flageolets et réchauffe-les dans un peu de jus de cuisson du gigot pour les parfumer.

# F04
bacon | T | Fais cuire le bacon sur une plaque au four à 200 °C pour des tranches croustillantes sans éclabousser la cuisine.
œufs brouillés | T | Fais cuire les œufs brouillés à feu doux et ajoute une noisette de beurre en fin de cuisson.

# F05
^ | G | Sors le comté et le saucisson environ 30 minutes avant l'apéritif pour mieux apprécier leurs saveurs.

# F06
^ | S | Pour les enfants de moins de 5 ans, coupe les grains de raisin en quatre dans la longueur pour limiter le risque d'étouffement.

# E01
^ | T | Passe la lame du couteau sous l'eau chaude avant de découper le foie gras et fais légèrement griller le pain d'épices.

# E02
^ | G | Vider la première eau des huîtres juste après ouverture permet de laisser se former une nouvelle eau plus douce.
^ | S | Pour les femmes enceintes et les jeunes enfants, évite les huîtres crues.

# E03
crème fraîche | T | Réchauffe les blinis 2 minutes au four, puis garnis-les d'une crème fouettée au citron et à l'aneth.

# E04
avocat | R | Arrose l'avocat de citron vert, couvre directement sa surface avec un film alimentaire et conserve-le au réfrigérateur pour limiter le brunissement.

# E05
^ | T | Fais griller les tranches de pain de mie et attends qu'elles refroidissent avant de les garnir pour préserver leur croustillant.

# E06
farine | R | Fais bien évaporer l'humidité de la pâte à choux dans la casserole et évite d'ouvrir le four pendant les 20 premières minutes.

# E07
pâte | T | Travaille avec une pâte froide et ajoute une fine couche de moutarde avant d'y enrouler les saucisses.

# E08
œufs | R | Après 10 minutes dans l'eau bouillante, plonge les œufs dans de l'eau glacée pour les écaler plus facilement.
écrase | G | Une pointe de moutarde ou de paprika dans les jaunes écrasés donne du caractère à la garniture. | Paprika

# E09
marrons | G | Fais dorer les châtaignes dans un peu de beurre avant de verser le bouillon pour obtenir un velouté plus parfumé.

# E10
^ | G | Fais griller les noix à sec et verse un peu de miel sur le chèvre avant de le passer sous le gril.

# E11
Garnis | R | Fais précuire les chapeaux des champignons 10 minutes à l'envers pour évacuer leur eau.
pieds | R | Essuie les champignons avec un papier absorbant humide plutôt que de les laver : ils ne se gorgeront pas d'eau.

# W14
$ | E | En fin de cuisson, ajoute une pincée de piment d'Espelette pour une touche basque et délicatement relevée. | Piment d'Espelette

# W15
saucisses | R | Fais blanchir les saucisses fumées pour éliminer une partie de leur sel et de leur gras.
ail | E | Écrase l'ail, le gingembre et le sel ensemble avant de les faire revenir pour mieux répartir leurs saveurs.

# W16
crème | G | Ajoute quelques feuilles d'estragon à la crème en fin de cuisson. | Estragon

# W17
presse-purée | G | Ajoute une pincée de noix de muscade à la purée pour relever son goût. | Noix de muscade

# W18
oignons | G | Laisse les oignons cuire à feu doux environ 40 minutes pour développer une belle couleur dorée et une saveur douce.

# W19
Fais cuire 30 | R | Avec un thermomètre de cuisson, sors le rôti vers 50 °C à cœur pour un rôti saignant, vers 55 °C pour un rôti à point : il gagne encore quelques degrés en reposant.
$ | T | Tranche le rôti perpendiculairement aux fibres pour une viande plus tendre.

# W20
chair | R | Précuis les légumes évidés et récupère leur chair pour l'incorporer à la farce.

# W21
feuilles | R | Après avoir plongé les feuilles de chou dans l'eau bouillante, retire leur nervure centrale pour les rouler facilement.

# F07
^ | R | Arrose régulièrement la dinde pendant la cuisson, vérifie qu'elle et sa farce sont bien cuites à cœur, puis laisse-la reposer 30 minutes.

# F08
épinards | R | Presse soigneusement les épinards cuits avant d'envelopper le saumon dans la pâte pour garder celle-ci croustillante.

# F09
moutarde | R | Fais d'abord dorer le filet mignon, puis refroidis-le rapidement et conserve-le au frais avant de l'envelopper dans la pâte.
$ | R | Tranche avec un couteau à lame dentelée pour ne pas écraser la croûte.

# F10
côté peau | T | Entaille la peau du magret en croisillons sans couper la chair, puis commence la cuisson côté peau dans une poêle froide.
côté peau | AG | Conserve un peu de graisse rendue par le magret pour faire dorer les pommes de terre.

# F11
Saisis | T | Éponge les noix de Saint-Jacques avant de les saisir rapidement sur chaque face dans une poêle très chaude.

# F12
Couvre et fais cuire | T | Fais cuire l'épaule lentement et à couvert, sans monter le four : plus la cuisson est douce, plus la viande est tendre.

# F13
bœuf | R | Éponge les morceaux de viande et plonge-les dans l'huile par petites quantités pour éviter que sa température ne baisse trop.

# F14
pommes restantes | G | Verse un peu de cidre dans le plat pour récupérer les sucs de cuisson et choisis des pommes légèrement acidulées.

# D14
mascarpone | T | Utilise un mascarpone bien froid pour le fouetter avec la crème de marrons et obtenir une garniture qui se tient.

# D15
crème | T | Verse la crème chaude sur le chocolat haché en trois fois en mélangeant, puis roule les truffes rapidement avec les mains froides.

# D17
Ajoute la farine | R | Si tu as le temps, laisse la pâte 1 heure au réfrigérateur avant d'utiliser les emporte-pièces pour que les sablés gardent de belles formes.

# D18
chocolat | T | Ajoute le lait chaud au chocolat haché en trois fois, en fouettant à chaque ajout pour obtenir une boisson bien lisse.

# D19
beurre | T | Ajoute le beurre en fin de pétrissage et laisse la pâte lever une nuit au réfrigérateur pour une brioche moelleuse.

# D20
poires | R | Égoutte et éponge les poires avant de garnir la galette pour éviter que leur jus ne ramollisse la pâte.

# D28
pommes | R | Fais revenir les morceaux de pomme à la poêle avant de garnir la galette pour éliminer leur excès de jus.

# D21
$ | G | Ajoute quelques feuilles de menthe ciselées et laisse la salade de fruits reposer 1 heure au réfrigérateur. | Menthe

# D22
farine | R | Fais sécher la pâte à choux quelques instants dans la casserole, puis garde la porte du four fermée pendant la cuisson.

# D23
frire | R | Maintiens l'huile autour de 170 °C, puis dépose les beignets sur du papier absorbant pour éliminer le surplus d'huile.

# D24
Verse | R | Place les moules garnis au congélateur 30 minutes avant cuisson pour favoriser un cœur coulant.
^ | S | Si le cœur contient des œufs peu cuits, préfère un dessert bien cuit pour les femmes enceintes et les jeunes enfants.

# D25
fraises | R | Lave et égoutte les fraises avant de retirer leur queue pour éviter qu'elles n'absorbent trop d'eau.

# D26
^ | TPS | Prépare le gâteau la veille et ajoute les décorations le jour même pour gagner du temps.

# D27
caissettes | T | Commence la cuisson à 220 °C pendant 5 minutes, puis baisse à 180 °C pour favoriser la jolie forme bombée des muffins.

# MA1
$ | G | Ajoute un filet de citron et de la coriandre fraîche juste avant de servir. | Coriandre

# MA2
réduire | R | Laisse la garniture réduire jusqu'à ce qu'elle contienne très peu de liquide pour que les feuilles de brick restent croustillantes.

# MA3
œufs | R | Casse les œufs directement dans la sauce en fin de cuisson, puis couvre le tajine jusqu'à obtenir la cuisson souhaitée. Pour les jeunes enfants et les femmes enceintes, cuis aussi le jaune à cœur.

# DZ1
$ | G | Une pincée de menthe séchée et un filet de citron au moment de servir apportent une note fraîche à la chorba. | Citron

# DZ2
$ | G | Ajoute un filet d'huile d'olive et une pincée de cumin directement dans l'assiette pour relever les haricots.

# DZ3
tiédir | R | Laisse refroidir la farce avant d'enrouler les feuilles de brick pour éviter qu'elles se déchirent.

# DZ4
creuse | AG | Garde la chair retirée des courgettes, coupe-la finement et incorpore-la à la sauce.

# TN1
œuf | S | Ajoute l'œuf au dernier moment, referme aussitôt la brick et fais-la frire. Pour les enfants, veille à ce que l'œuf soit bien cuit.

# TN2
harissa | E | Fais chauffer la harissa et le cumin quelques instants dans l'huile avant d'ajouter les tomates pour intensifier leurs arômes.

# TN3
poivrons | G | Fais griller les poivrons et retire leur peau pour obtenir une chakchouka à la texture plus fondante.

# FR1
mariner | G | Laisse le poulet mariner une nuit au réfrigérateur dans le vin. Fais dorer séparément les lardons et les champignons pour préserver leur texture.

# FR2
petits pois | G | Une poignée de persil frais ciselé au moment de servir apporte une note herbacée. | Persil

# FR3
$ | G | En fin de cuisson, arrose le steak de beurre fondu légèrement mousseux, puis laisse-le reposer quelques minutes avant de le servir. | Beurre
steak | =U5

# BE1
$ | =U10

# BE2
$ | G | Au moment de servir, parsème de persil frais haché et ajoute quelques gouttes de jus de citron pour alléger la sauce. | Persil, Citron

# BE3
oignons | G | Laisse les oignons devenir bien fondants avant d'ajouter le sirop de Liège pour une sauce riche en saveurs.

# DE1
ketchup | E | Fais chauffer doucement le ketchup avec le curry et une pincée de paprika pour préparer une sauce parfumée. | Paprika

# DE2
Aplatis | T | Aplatis l'escalope à environ 4 mm et évite de trop presser la chapelure. Remue doucement la poêle pendant la cuisson pour obtenir une panure légère.

# CI2
secouant | G | Ajoute une branche de thym frais avec les légumes pour parfumer le jus. | Thym

# CI3
plantains | G | Choisis des bananes plantains bien mûres, à la peau tachetée de noir, puis fais-les dorer dans une huile à 170 °C.

# CD1
mijoter | T | Laisse la sauce à la noix de palme mijoter doucement jusqu'à ce qu'elle soit assez épaisse pour recouvrir le dos d'une cuillère.

# CD2
^ | S | Utilise des feuilles de manioc préparées pour la consommation et respecte leur méthode de préparation et de cuisson : ne les consomme jamais crues.

# SN1
mariner | G | Pour un poulet bien parfumé, laisse-le mariner une nuit au réfrigérateur avec le citron, la moutarde et les oignons.
confire | G | Fais cuire les oignons à feu doux pendant 20 à 30 minutes pour développer leur douceur et leur belle couleur dorée.

# SN2
rof | G | Garnis le poisson d'un mélange de persil, d'ail et de piment écrasés pour le parfumer de l'intérieur.
$ | T | Au moment de servir, récupère aussi les grains de riz dorés et croustillants au fond de la marmite.

# SN3
arachide | R | Délaye la pâte d'arachide dans le bouillon avant de laisser mijoter, jusqu'à ce que l'huile commence à remonter à la surface.

# US1
lait | T | Pour une sauce au fromage bien lisse, remplace le lait classique par du lait concentré non sucré. | Lait concentré non sucré
cheddar | G | Ajoute une demi-cuillère à café de moutarde en poudre pour relever délicatement le goût du fromage. | Moutarde

# US2
$ | T | Sors les brownies lorsque leur centre est encore moelleux, sans laisser de pâte crue. Fais griller les noix au préalable pour développer leur saveur.

# US3
caraméliser | R | Fais cuire les travers de porc à couvert et à basse température pendant environ 2 heures. Badigeonne-les de sauce barbecue en fin de cuisson pour éviter qu'elle brûle.

# UK1
bière | T | Prépare la pâte à frire avec de la bière bien froide. Éponge le poisson et farine-le légèrement avant de le plonger dans la pâte.

# AR1
refroidir | R | Laisse refroidir la farce avant de garnir les empanadas, puis replie leurs bords sur eux-mêmes pour bien les fermer.

# BR1
$ | G | Parsème de coriandre fraîche au moment de servir pour une note herbacée. | Coriandre

# MX1
fais sauter | T | Fais revenir le poulet et les poivrons à feu vif en plusieurs petites portions pour les dorer sans qu'ils rendent trop d'eau.

# VN1
galette | R | Trempe les feuilles de riz brièvement, environ 2 secondes : elles continueront de ramollir sur le plan de travail.

# VN2
sauce | E | Pour une sauce équilibrée, mélange 1 dose de sucre, 1 de citron vert, 1 de nuoc-mâm et 3 d'eau, puis ajuste selon ton goût.

# IN1
fais dorer le poulet | G | Fais dorer le poulet mariné à feu vif sans trop le remuer : les petites traces grillées rappellent la cuisson au four tandoor.
crème | E | Ajoute le garam masala vers la fin de la cuisson pour préserver ses arômes.

# TH1
nouilles | R | Laisse les nouilles de riz ramollir dans l'eau tiède avant de les faire sauter, en suivant les indications du paquet.

# ES1
huile | T | Fais cuire doucement les pommes de terre dans l'huile sans les laisser dorer pour qu'elles restent fondantes.
Bats | C | Mélange les pommes de terre aux œufs battus et laisse reposer 10 minutes avant de cuire la tortilla.

# VG01
Mets la feta | G | Saupoudre la feta d'origan ou d'une pincée de piment d'Espelette avant d'enfourner pour relever le plat. | Piment d'Espelette

# VG02
Coupe le concombre | T | Écrase légèrement le concombre avec un rouleau à pâtisserie, sale-le et laisse-le dégorger 15 minutes avant de l'assaisonner.

# VG03
pois chiches | T | Éponge bien les pois chiches avant de les faire rôtir au paprika pour qu'ils deviennent croustillants.
tahini | T | Ajoute progressivement un peu d'eau glacée et de jus de citron au tahini pour obtenir une sauce bien souple.

# VG04
épinards | G | Un filet de citron au moment de servir réveille la sauce au lait de coco. | Citron

# VG05
tremper | R | Pour les falafels, utilise des pois chiches secs trempés une nuit plutôt que des pois chiches en conserve. Mixe-les égouttés et cuis complètement les falafels.
houmous | T | Pour un houmous bien lisse, mixe les autres ingrédients avant d'incorporer le tahini.

# VG06
tofu | T | Presse le tofu environ 20 minutes pour retirer son eau, puis enrobe-le d'un peu de fécule de maïs avant de le faire dorer. | Fécule de maïs

# VG07
épinards | R | Presse soigneusement les épinards cuits pour éviter que leur eau ne dilue la garniture des lasagnes.

# VG08
mijoter | G | Verse un filet de sauce soja pendant la cuisson pour enrichir la saveur du chili sans viande. | Sauce soja

# VG09
cottage | T | Mixe le cottage cheese avec les poivrons rôtis, puis réchauffe la sauce à feu doux pour éviter qu'elle devienne granuleuse.

# VG10
mijoter | R | Laisse le mafé mijoter doucement jusqu'à ce qu'un peu d'huile d'arachide remonte à la surface de la sauce.

# VG11
riz | T | Pour obtenir une fine couche de riz croustillant, laisse-le dorer au fond d'une poêle avec un peu d'huile de sésame.

# VG12
miso | R | Retire la soupe du feu avant de délayer la pâte de miso pour conserver ses arômes sans la faire bouillir.

# VG13
^ | G | Ajoute une banane mûre écrasée et une petite pincée de sel pour donner naturellement plus de goût aux flocons d'avoine. | Banane

# VG14
bananes | G | Utilise une banane bien mûre et forme de petits pancakes dans une poêle à feu moyen : ils seront plus faciles à retourner.

# VG15
Remue | R | Mélange à nouveau les graines de chia 5 minutes après le premier mélange pour éviter la formation de petits amas.

# VG16
dattes | T | Si tes dattes sont trop sèches, laisse-les tremper 10 minutes dans de l'eau chaude pour les rendre plus faciles à mixer.

# VG17
vinaigre | R | Incorpore le vinaigre en dernier et enfourne immédiatement la pâte pour profiter de son effet sur la levée.

# VG18
curry | G | Fais rôtir la courge butternut avec le curry avant de la mixer pour obtenir un velouté plus parfumé.

# VG19
oignons | G | Fais bien dorer les oignons et réserve-en la moitié pour apporter une touche caramélisée sur le plat au moment du service.

# VG20
plaque | T | Laisse la pâte reposer 1 heure, puis verse-la sur une plaque bien chaude dans un four préchauffé à température maximale.

# VG21
^ | G | Dispose la feta en bloc sur les légumes, puis ajoute un filet d'huile d'olive et une pincée d'origan.

# SG01
Fais cuire le riz | R | Rince le riz rond plusieurs fois à l'eau froide avant de le cuire : il sera moins collant et plus agréable dans le bol.
^ | S | Pour préparer le saumon cru à la maison, congèle-le au préalable pendant 7 jours dans un congélateur domestique. Cela limite le risque parasitaire, sans éliminer tous les risques. Pour les jeunes enfants et les femmes enceintes, préfère du saumon bien cuit.

# SG02
citron vert | S | Le citron ne suffit pas à sécuriser le poisson cru. Congèle-le au préalable pendant 7 jours dans un congélateur domestique pour limiter le risque parasitaire. Pour les jeunes enfants et les femmes enceintes, préfère une version au poisson bien cuit.

# SG03
basilic | G | Ajoute le basilic thaï hors du feu pour garder son parfum et accompagne le poulet d'un œuf frit.

# SG04
pâte de curry | G | Fais revenir la pâte de curry dans la partie épaisse de la crème de coco pendant environ 2 minutes, jusqu'à ce que l'huile commence à se séparer.

# SG05
fais-le dorer | =U2

# SG06
mariner | G | Laisse le poulet mariner au réfrigérateur avec du jus de citron vert, de l'ail et des épices à colombo pour qu'il s'imprègne de leurs arômes.

# SG07
Tzatziki | R | Râpe le concombre, sale-le légèrement et presse-le bien avant de le mélanger au yaourt pour un tzatziki épais.

# SG08
$ | E | Fais chauffer une pincée de paprika dans un peu de beurre ou d'huile et verse le mélange sur la soupe avec un filet de citron.

# KT01
fais sauter le chou-fleur | T | Fais revenir les grains de chou-fleur dans une poêle chaude sans couvercle pour évacuer l'humidité.

# KT02
brocoli | T | Fais rôtir le brocoli dans un four bien chaud pour obtenir des pointes légèrement dorées et plus savoureuses.

# KT03
poulet | G | Utilise un peu de l'huile des tomates séchées pour faire dorer le poulet et lui donner plus de goût.

# KT04
épinards | R | Presse les épinards avant de les incorporer aux œufs pour éviter que les muffins ne deviennent trop humides.

# KT05
courgettes | T | Sale légèrement les courgettes coupées en filaments, laisse-les dégorger 10 minutes, puis fais-les sauter 2 minutes maximum.

# KT06
bœuf | T | Coupe le bœuf en fines lamelles dans le sens opposé aux fibres et enrobe-les de fécule avant de les saisir. | Fécule de maïs

# KT07
thon | G | Arrose l'avocat de citron pour ralentir son brunissement et ajoute une pointe de moutarde à la mayonnaise. | Moutarde

# KT08
mayonnaise | G | Une pincée de paprika fumé donne à la sauce une note légèrement grillée. | Paprika fumé

# EQ01
quinoa | R | Rince le quinoa à l'eau claire avant de le cuire pour atténuer son amertume naturelle.

# EQ02
papillotes | R | Ferme bien la papillote pour retenir la vapeur et garder le cabillaud tendre pendant la cuisson.

# EQ03
lentilles tièdes | G | Verse la vinaigrette sur les lentilles encore tièdes pour qu'elles s'imprègnent davantage de ses arômes.

# EQ04
^ | G | Fais dorer les amandes environ 3 minutes dans une poêle sans matière grasse pour renforcer leur parfum et leur croquant.

# EQ05
soba | T | Passe les nouilles soba sous l'eau froide après cuisson pour retirer l'excès d'amidon et éviter qu'elles collent.

# EQ06
Chermoula | G | Réserve la moitié de la chermoula avant tout contact avec le poisson cru : elle pourra servir de sauce fraîche au moment du repas.

# EQ07
^ | G | Fais griller légèrement l'oignon et le gingembre, puis les épices dans une poêle sèche avant de les faire infuser dans le bouillon.

# BB01
saumon | S | Cuis le saumon à cœur et vérifie soigneusement qu'il ne reste aucune arête. Ajoute l'huile de colza après cuisson.

# BB02
viande | S | Fais cuire la viande hachée complètement, sans partie rosée, avant de l'incorporer à la patate douce.

# BB03
cuit-vapeur | T | Privilégie la cuisson vapeur des courgettes pour conserver leur goût et obtenir une texture fondante adaptée à bébé.

# BB04
presse | S | Presse les courgettes râpées avant de former les galettes et veille à ce que l'œuf soit bien cuit à cœur. Adapte la texture aux capacités de bébé.

# BB05
Mixe | TPS | Prépare plusieurs petites portions de purée, refroidis-les rapidement puis congèle-les dans un bac à glaçons propre et couvert.

# BB06
presse-purée | T | Garde un peu d'eau du cuit-vapeur pour ajuster la texture de la purée à l'âge de bébé.

# BB07
banane | G | Choisis une banane bien mûre : elle suffit à apporter une saveur sucrée aux pancakes, sans ajouter de sucre ni de sirop.

# DV01
Mixe | T | Ajoute progressivement un peu d'eau de cuisson non salée pour ajuster la texture de la purée de carottes.

# DV02
Épluche | T | Au début de la diversification, retire la peau et les graines des courgettes pour faciliter l'obtention d'une purée lisse.

# DV03
cuire | G | Fais rôtir la patate douce entière au four, puis récupère sa chair fondante pour une purée naturellement savoureuse.

# DV04
cuire | E | Fais infuser une demi-gousse de vanille avec les fruits pendant la cuisson, puis retire-la avant de mixer la compote. | Vanille

# DV05
Mixe | T | Garde un peu d'eau du cuit-vapeur pour détendre la purée si elle est trop épaisse : elle contient une partie des vitamines des légumes.

# DV06
poulet | S | Cuis le poulet à cœur et mixe-le avec un peu d'eau ou de bouillon maison sans sel pour une purée souple.

# DV07
arêtes | S | Passe soigneusement les doigts sur le cabillaud cuit pour vérifier l'absence d'arêtes avant de le mixer.

# DV08
œuf | S | Fais cuire l'œuf 10 minutes pour que le jaune et le blanc soient bien durs, puis écrase-le avec les courgettes.
part d'œuf | T | Écrase l'œuf dur à part avec un peu de purée pour éviter les petits morceaux secs.

# DV09
Mixe | E | Une petite pincée de cumin ou de curcuma doux peut faire découvrir de nouvelles saveurs à bébé, progressivement, sans ajouter de sel. | Cumin

# DV10
semoule | T | Utilise un peu d'eau de cuisson non salée des légumes pour faire gonfler la semoule et la parfumer naturellement.

# DV11
$ | TPS | Répartis la compote en petites portions, refroidis-les rapidement et conserve-les au congélateur dans un bac propre et couvert.

# DV12
flocons | E | Une petite pincée de cannelle suffit à parfumer le porridge à la pomme sans ajouter de sucre. | Cannelle
`

/** Les bons réflexes pour bébé (le même document, d'après Santé publique France) : en tête de la préparation. */
export const BONS_REFLEXES_BEBE =
  "Pas de sel, de sucre ni de cube de bouillon ajouté, et aucun miel avant 1 an, même cuit. Le lait maternel ou infantile reste la base de son alimentation. Fais bien cuire la viande, le poisson et les œufs. Ajoute un peu de matière grasse crue à la portion servie (une cuillère à café d'huile de colza, de noix ou d'olive). Adapte les textures à l'âge et aux capacités de bébé : pas de fruits à coque entiers ni d'aliments petits, durs et ronds."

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
  securite: { label: 'Sécurité', emoji: '⚠️' },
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
