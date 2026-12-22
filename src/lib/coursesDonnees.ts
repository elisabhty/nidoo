// Les données des courses (Elisa, 21 novembre : « améliorer la liste des liens entre aliments, regarde sur internet » ;
// « faire en sorte que tous les articles soient reconnus par quantité »). Tirées d'une recherche : recettes de
// référence (750g, Marmiton, Bonial, Coursesu), quantités d'achat courantes en grande surface (meslistesdecourses.fr),
// et les « souvent achetés ensemble » publics (baromètre Picnic, jeu de données Groceries).
//
// Une ligne d'article : nom | rayon | unité | quantité par défaut | pas du − / +
//   rayons : FL fruits et légumes · BOUL boulangerie · VIA viande, poisson, charcuterie · CREM crèmerie ·
//            EPS épicerie salée · EPSU épicerie sucrée · BOI boissons · BEBE bébé · HYG hygiène · ENT entretien ·
//            ANI animaux · SURG surgelés
//   unités : kg, g, l, tr (tranches), dz (douzaines) ; vide = un nombre (pièces, paquets, pots, briques…)

export const ARTICLES = `
pomme|FL|kg|1|0.5
poire|FL|kg|1|0.5
banane|FL|kg|1|0.5
bananes plantains|FL||2|1
pousses de soja|FL||1|1
orange|FL|kg|2|1
clémentine|FL|kg|1|0.5
mandarine|FL|kg|1|0.5
citron|FL||3|1
citron vert|FL||2|1
pamplemousse|FL||2|1
kiwi|FL||6|1
raisin|FL|kg|0.5|0.5
fraise|FL||1|1
framboise|FL||1|1
myrtille|FL||1|1
cerise|FL|kg|0.5|0.5
abricot|FL|kg|1|0.5
pêche|FL|kg|1|0.5
nectarine|FL|kg|1|0.5
prune|FL|kg|0.5|0.5
melon|FL||1|1
pastèque|FL||1|1
ananas|FL||1|1
mangue|FL||1|1
avocat|FL||2|1
fruit de la passion|FL||4|1
figue|FL||1|1
fruits|FL||1|1
légumes|FL||1|1
pomme de terre|FL|kg|2.5|0.5
patate douce|FL|kg|1|0.5
carotte|FL|kg|1|0.5
oignon|FL|kg|1|0.5
oignon rouge|FL||2|1
échalote|FL||1|1
ail|FL||1|1
tomate|FL|kg|1|0.5
tomate cerise|FL||1|1
concombre|FL||1|1
courgette|FL|kg|1|0.5
aubergine|FL||2|1
poivron|FL||2|1
salade|FL||1|1
mâche|FL||1|1
roquette|FL||1|1
épinards frais|FL||1|1
poireau|FL||1|1
brocoli|FL||1|1
chou-fleur|FL||1|1
chou|FL||1|1
haricots verts|FL|kg|0.5|0.25
champignons de Paris|FL|g|250|250
endive|FL|kg|1|0.5
navet|FL|kg|0.5|0.5
radis|FL||1|1
petits pois|FL|kg|0.5|0.5
rhubarbe|FL|kg|0.5|0.5
betterave cuite|FL||1|1
céleri|FL||1|1
fenouil|FL||1|1
potimarron|FL||1|1
potiron|FL|kg|1|0.5
butternut|FL||1|1
artichaut|FL||2|1
asperges|FL||1|1
maïs épi|FL||4|2
persil|FL||1|1
coriandre|FL||1|1
ciboulette|FL||1|1
basilic|FL||1|1
menthe|FL||1|1
aneth|FL||1|1
romarin|FL||1|1
bouquet garni|FL||1|1
gingembre|FL||1|1
marrons|FL||1|1
baguette|BOUL||2|1
pain|BOUL||1|1
pain de campagne|BOUL||1|1
pain complet|BOUL||1|1
pain de mie|BOUL||1|1
croissant|BOUL||6|1
pain au chocolat|BOUL||6|1
brioche|BOUL||1|1
pains burger|BOUL||1|1
pains hot-dog|BOUL||1|1
tortillas|BOUL||1|1
pain pita|BOUL||1|1
biscottes|BOUL||1|1
pain d’épices|BOUL||1|1
galette des rois|BOUL||1|1
blinis|BOUL||1|1
lait|CREM||2|1
œufs|CREM||12|6
beurre|CREM||1|1
beurre demi-sel|CREM||1|1
crème fraîche|CREM||1|1
crème liquide|CREM||1|1
yaourt nature|CREM||8|4
yaourt aux fruits|CREM||8|4
yaourt à boire|CREM||1|1
fromage blanc|CREM||1|1
petits-suisses|CREM||1|1
skyr|CREM||4|1
crème dessert|CREM||1|1
crème chantilly|CREM||1|1
fromage|CREM||1|1
fromage râpé|CREM|g|200|100
mozzarella|CREM||2|1
parmesan|CREM|g|100|50
comté|CREM|g|250|50
beaufort|CREM|g|250|50
emmental|CREM|g|250|50
camembert|CREM||1|1
brie|CREM||1|1
chèvre|CREM||1|1
feta|CREM||1|1
reblochon|CREM||1|1
fromage à raclette|CREM|g|800|200
fromage à fondue|CREM|g|800|200
cheddar|CREM||1|1
fromage en tranches|CREM||1|1
fromage frais|CREM||1|1
mascarpone|CREM||1|1
ricotta|CREM||1|1
pâte brisée|CREM||1|1
pâte feuilletée|CREM||1|1
pâte sablée|CREM||1|1
pâte à pizza|CREM||1|1
pâtes fraîches|CREM||1|1
raviolis|CREM||1|1
gnocchis|CREM||1|1
houmous|CREM||1|1
tarama|CREM||1|1
tzatziki|CREM||1|1
guacamole|CREM||1|1
levure boulangère|CREM||1|1
lait végétal|CREM||1|1
compote|CREM||1|1
jambon|VIA|tr|4|2
jambon cru|VIA||1|1
blanc de poulet tranches|VIA||1|1
lardons|VIA|g|200|100
dés de jambon|VIA||1|1
charcuterie|VIA|g|400|100
saucisson|VIA||1|1
chorizo|VIA||1|1
rosette|VIA||1|1
pâté|VIA||1|1
rillettes|VIA||1|1
lard|VIA||1|1
poitrine de porc|VIA|g|300|100
chair à saucisse|VIA|g|400|100
bacon|VIA||1|1
choucroute|VIA|kg|1|0.5
saucisses de Strasbourg|VIA||1|1
saucisses de Montbéliard|VIA||2|1
saucisses|VIA||1|1
surimi|VIA||1|1
poulet entier|VIA||1|1
poulet|VIA||1|1
blanc de poulet|VIA|g|300|150
cuisses de poulet|VIA||4|1
escalope de dinde|VIA||1|1
cordon bleu|VIA||1|1
steak haché|VIA||4|2
viande hachée|VIA|g|500|250
steak|VIA||2|1
entrecôte|VIA||2|1
rôti de bœuf|VIA|kg|1|0.5
bœuf à fondue|VIA|kg|1|0.5
bœuf bourguignon|VIA|kg|1|0.5
plat de côtes|VIA|kg|1.5|0.5
os à moelle|VIA||2|1
veau blanquette|VIA|kg|1|0.5
escalope de veau|VIA||4|1
rôti de porc|VIA|kg|1|0.5
côte de porc|VIA||4|2
travers de porc|VIA|kg|1|0.5
filet mignon|VIA||1|1
merguez|VIA||1|1
chipolatas|VIA||1|1
saucisses de Toulouse|VIA||1|1
brochettes|VIA||1|1
gigot d’agneau|VIA|kg|2|0.5
épaule d’agneau|VIA|kg|1.5|0.5
magret de canard|VIA||2|1
lapin|VIA||1|1
chapon|VIA||1|1
dinde|VIA||1|1
foie gras|VIA||1|1
saumon|VIA||4|2
saumon fumé|VIA||1|1
thon frais|VIA|g|300|100
poisson fumé|VIA||1|1
cabillaud|VIA||4|2
colin|VIA||4|2
poisson|VIA||4|2
truite fumée|VIA||1|1
crevettes|VIA|g|250|250
moules|VIA|kg|2|0.5
huîtres|VIA|dz|1|1
noix de Saint-Jacques|VIA|g|300|100
pâtes|EPS||2|1
spaghetti|EPS||1|1
lasagnes|EPS||1|1
cannellonis|EPS||1|1
riz|EPS||1|1
riz basmati|EPS||1|1
riz rond|EPS||1|1
riz arborio|EPS||1|1
haricots blancs|EPS||1|1
citron confit|EPS||1|1
confit de canard|EPS||1|1
thym|EPS||1|1
laurier|EPS||1|1
origan|EPS||1|1
curcuma|EPS||1|1
piment|EPS||1|1
baies de genièvre|EPS||1|1
épices paella|EPS||1|1
semoule|EPS||1|1
quinoa|EPS||1|1
boulgour|EPS||1|1
nouilles|EPS||1|1
lentilles|EPS||1|1
pois chiches|EPS||1|1
haricots rouges|EPS||1|1
flageolets|EPS||1|1
maïs|EPS||2|1
petits pois carottes|EPS||1|1
thon|EPS||3|1
sardines|EPS||2|1
anchois|EPS||1|1
tomates concassées|EPS||2|1
coulis de tomate|EPS||1|1
sauce tomate|EPS||1|1
sauce bolognaise|EPS||1|1
pesto|EPS||1|1
concentré de tomate|EPS||1|1
huile d’olive|EPS||1|1
huile de tournesol|EPS||1|1
huile|EPS||1|1
vinaigre|EPS||1|1
vinaigrette|EPS||1|1
moutarde|EPS||1|1
mayonnaise|EPS||1|1
ketchup|EPS||1|1
sauce barbecue|EPS||1|1
sauce soja|EPS||1|1
harissa|EPS||1|1
sel|EPS||1|1
gros sel|EPS||1|1
poivre|EPS||1|1
herbes de Provence|EPS||1|1
cumin|EPS||1|1
frik|EPS||1|1
câpres|EPS||1|1
nuoc-mâm|EPS||1|1
garam masala|EPS||1|1
feuilles de brick|EPS||1|1
galettes de riz|EPS||1|1
vermicelles de riz|EPS||1|1
nouilles de riz|EPS||1|1
huile de palme|EPS||1|1
pâte d’arachide|EPS||1|1
pâte de noix de palme|EPS||1|1
attiéké|EPS||1|1
haricots noirs|EPS||1|1
curry|EPS||1|1
paprika|EPS||1|1
ras el hanout|EPS||1|1
muscade|EPS||1|1
épices tex-mex|EPS||1|1
bouillon cube|EPS||1|1
bouillon de légumes|EPS||1|1
bouillon de volaille|EPS||1|1
bouillon de bœuf|EPS||1|1
safran|EPS||1|1
fond de veau|EPS||1|1
lait de coco|EPS||1|1
cornichons|EPS||1|1
oignons grelots|EPS||1|1
olives|EPS||1|1
confit d’oignons|EPS||1|1
chips|EPS||2|1
cacahuètes|EPS||1|1
biscuits apéritifs|EPS||1|1
crackers|EPS||1|1
chips tortilla|EPS||1|1
soupe|EPS||1|1
purée en flocons|EPS||1|1
chapelure|EPS||1|1
vermicelles|EPS||1|1
kirsch|BOI||1|1
farine|EPSU||1|1
farine de sarrasin|EPSU||1|1
fécule de maïs|EPSU||1|1
sucre|EPSU||1|1
sucre glace|EPSU||1|1
cassonade|EPSU||1|1
sucre vanillé|EPSU||1|1
vanille|EPSU||1|1
extrait de vanille|EPSU||1|1
fleur d’oranger|EPSU||1|1
extrait d’amande amère|EPSU||1|1
arôme rhum|EPSU||1|1
levure chimique|EPSU||1|1
chocolat pâtissier|EPSU||1|1
pépites de chocolat|EPSU||1|1
cannelle|EPSU||1|1
quatre-épices|EPS||1|1
fève|EPSU||1|1
chocolat|EPSU||2|1
cacao|EPSU||1|1
chocolat en poudre|EPSU||1|1
poudre d’amande|EPSU||1|1
céréales|EPSU||1|1
flocons d’avoine|EPSU||1|1
muesli|EPSU||1|1
confiture|EPSU||1|1
pâte à tartiner|EPSU||1|1
miel|EPSU||1|1
crème de marrons|EPSU||1|1
sirop d’érable|EPSU||1|1
caramel|EPSU||1|1
biscuits|EPSU||2|1
gâteaux goûter|EPSU||2|1
madeleines|EPSU||1|1
biscuits cuillère|EPSU||1|1
compote bébé|BEBE||1|1
barres de céréales|EPSU||1|1
café|EPSU||1|1
capsules café|EPSU||1|1
café soluble|EPSU||1|1
thé|EPSU||1|1
tisane|EPSU||1|1
bonbons|EPSU||1|1
fruits secs|EPSU||1|1
fruits confits|EPSU||1|1
amandes|EPSU||1|1
noix|EPSU||1|1
pop-corn|EPSU||1|1
crêpes|EPSU||1|1
œufs en chocolat|EPSU||1|1
lapins en chocolat|EPSU||1|1
bougies d’anniversaire|ENT||1|1
légumes surgelés|SURG||1|1
haricots verts surgelés|SURG||1|1
petits pois surgelés|SURG||1|1
épinards surgelés|SURG||1|1
feuilles de manioc|SURG||1|1
brocolis surgelés|SURG||1|1
poêlée|SURG||1|1
frites|SURG||1|1
pizza surgelée|SURG||1|1
pizza|SURG||1|1
poisson pané|SURG||1|1
nuggets|SURG||1|1
steaks hachés surgelés|SURG||1|1
fruits rouges|SURG||1|1
glace|SURG||1|1
glace à la vanille|SURG||1|1
bâtonnets glacés|SURG||1|1
bûche glacée|SURG||1|1
glaçons|SURG||1|1
encornets|SURG||1|1
croissants surgelés|SURG||1|1
eau|BOI||1|1
eau gazeuse|BOI||1|1
jus d’orange|BOI||2|1
jus de pomme|BOI||1|1
jus de fruits|BOI||1|1
soda|BOI||1|1
sirop|BOI||1|1
sirop de Liège|EPSU||1|1
thé glacé|BOI||1|1
bière|BOI||1|1
vin rouge|BOI||1|1
vin blanc|BOI||1|1
vin|BOI||1|1
rosé|BOI||1|1
champagne|BOI||1|1
cidre|BOI||1|1
porto|BOI||1|1
rhum|BOI||1|1
amaretto|BOI||1|1
couches|BEBE||1|1
lingettes|BEBE||1|1
lait infantile|BEBE||1|1
petits pots|BEBE||4|2
céréales bébé|BEBE||1|1
liniment|BEBE||1|1
crème change|BEBE||1|1
sérum physiologique|BEBE||1|1
biberon|BEBE||1|1
papier toilette|HYG||1|1
mouchoirs|HYG||1|1
gel douche|HYG||1|1
shampoing|HYG||1|1
après-shampoing|HYG||1|1
savon|HYG||1|1
dentifrice|HYG||1|1
brosse à dents|HYG||1|1
fil dentaire|HYG||1|1
bain de bouche|HYG||1|1
déodorant|HYG||1|1
cotons|HYG||1|1
coton-tiges|HYG||1|1
rasoirs|HYG||1|1
mousse à raser|HYG||1|1
serviettes hygiéniques|HYG||1|1
tampons|HYG||1|1
protège-slips|HYG||1|1
crème hydratante|HYG||1|1
crème solaire|HYG||1|1
pansements|HYG||1|1
essuie-tout|ENT||1|1
liquide vaisselle|ENT||1|1
éponges|ENT||1|1
pastilles lave-vaisselle|ENT||1|1
sel régénérant|ENT||1|1
liquide de rinçage|ENT||1|1
lessive|ENT||1|1
adoucissant|ENT||1|1
détachant|ENT||1|1
sacs poubelle|ENT||1|1
nettoyant multi-usage|ENT||1|1
javel|ENT||1|1
nettoyant WC|ENT||1|1
vinaigre ménager|ENT||1|1
bicarbonate|ENT||1|1
lingettes ménagères|ENT||1|1
gants de ménage|ENT||1|1
papier aluminium|ENT||1|1
film alimentaire|ENT||1|1
papier cuisson|ENT||1|1
sacs congélation|ENT||1|1
filtres à café|ENT||1|1
piles|ENT||1|1
ampoule|ENT||1|1
allumettes|ENT||1|1
charbon de bois|ENT||1|1
allume-feu|ENT||1|1
bougies|ENT||1|1
croquettes chat|ANI||1|1
pâtée chat|ANI||1|1
litière|ANI||1|1
friandises chat|ANI||1|1
croquettes chien|ANI||1|1
pâtée chien|ANI||1|1
friandises chien|ANI||1|1
sacs à crottes|ANI||1|1
graines oiseaux|ANI||1|1
`

/** Les abréviations : on écrit le vrai nom à la place. */
export const ABREGES = `
pq,p q,papier wc,papier toilettes,rouleaux pq,pécu=Papier toilette
sopalin,essuie tout,papier essuie-tout=Essuie-tout
pdt,patate,pommes de terres,pomme-de-terre=Pommes de terre
alu,papier alu=Papier aluminium
deo,déo=Déodorant
jus d’o,jus d’orange,jus orange=Jus d’orange
champi,champis=Champignons de Paris
croiss=Croissants
tradi,une tradition,baguette tradition=Baguettes
pdc=Pain de campagne
cf=Crème fraîche
basilique=Basilic
sossisse,sossisses,socisse,socisses=Saucisses
raison,raisons=Raisin
petits poids,petit poids=Petits pois
`

/** Les autres façons de dire (marques, pluriels, synonymes) : on garde ce qui est écrit, mais on sait ce que c'est. */
export const ALIAS = `
oeuf,oeufs bio,douzaine d’oeufs=œufs
yaourts,yaourt,yogourt,yoghourt,yaourts nature,danone=yaourt nature
kleenex,mouchoir=mouchoirs
nutella=pâte à tartiner
épinards,épinard=épinards frais
fève des rois,fèves=fève
glace vanille=glace à la vanille
coca,coca-cola,coca cola,pepsi,orangina,fanta,sprite,ice tea=soda
knacki,saucisses knacki,knack=saucisses de Strasbourg
kiri,vache qui rit,st moret,saint moret,boursin,philadelphia=fromage frais
gruyère râpé,emmental râpé,fromage rapé=fromage râpé
gruyère=emmental
steack,steak hache,steaks hachés,hachés=steak haché
jambon blanc,jambon de paris=jambon
creme,crème=crème fraîche
champignon,champignons=champignons de Paris
tomates cerise,tomate cerises=tomate cerise
coquillettes,penne,tagliatelles,fusilli,macaronis=pâtes
spaghettis=spaghetti
cannelloni=cannellonis
nesquik,banania,poulain=chocolat en poudre
maïzena,maizena=fécule de maïs
sucre en poudre,sucre semoule=sucre
capsules,dosettes,nespresso,tassimo=capsules café
ricoré=café soluble
pampers,couche=couches
danette,crème au chocolat=crème dessert
actimel=yaourt à boire
paic,produit vaisselle=liquide vaisselle
omo,ariel,skip,le chat,x-tra=lessive
eau de javel=javel
shampooing=shampoing
sac poubelle,sacs-poubelle=sacs poubelle
film étirable,cellophane=film alimentaire
cristaline,evian,volvic,eau plate,contrex,vittel=eau
perrier,badoit,san pellegrino,eau pétillante=eau gazeuse
kro,biere,bières=bière
chocolatine,chocolatines,pains au chocolat=pain au chocolat
croissants=croissant
salade verte,laitue,batavia,iceberg,feuille de chêne=salade
whiskas,felix,sheba,gourmet=pâtée chat
croquettes,croquette=croquettes chat
bouillon de poule,cube de poule,bouillon poule,bouillon de poulet,cube volaille=bouillon de volaille
bouillon de legumes,cube de legumes,cube legumes,bouillon legumes=bouillon de légumes
bouillon de boeuf,cube de boeuf,cube boeuf,bouillon boeuf,pot au feu cube=bouillon de bœuf
gousse de vanille,gousses de vanille,vanille en gousse,vanille bourbon=vanille
arome vanille,vanille liquide,extrait vanille=extrait de vanille
eau de fleur d’oranger,eau de fleur d'oranger,fleur d'oranger=fleur d’oranger
amande amere,arome amande amere,arome amande=extrait d’amande amère
rhum ambre,rhum brun,rhum blanc=rhum
lait d’avoine,lait d’amande,lait de soja,lait de riz=lait végétal
lait demi-écrémé,lait entier,lait écrémé=lait
petit suisse,petits suisses=petits-suisses
frites surgelées=frites
haricots=haricots verts
jus=jus de fruits
glaces=glace
glaçon=glaçons
saucisse=saucisses
poissons=poisson
mandarines=mandarine
patates douces=patate douce
huitres=huîtres
saint jacques,st jacques=noix de Saint-Jacques
dentifrices=dentifrice
`

/** Ce qui va avec (Table A de la recherche), dans l'ordre de pertinence. */
export const AVEC = `
pain=Beurre,Confiture,Jambon,Camembert
baguette=Beurre,Camembert,Jambon,Saucisson
pain de mie=Jambon,Fromage en tranches,Beurre,Pâte à tartiner
brioche=Pâte à tartiner,Confiture,Lait
croissant=Pains au chocolat,Jus d’orange,Café
pain au chocolat=Croissants,Lait,Jus d’orange
céréales=Lait,Bananes,Yaourts
lait=Céréales,Café,Chocolat en poudre
café=Lait,Sucre,Filtres à café,Biscuits
capsules café=Lait,Sucre,Biscuits
thé=Citrons,Miel,Biscuits
chocolat en poudre=Lait,Brioche,Céréales
confiture=Pain,Beurre,Biscottes
pâte à tartiner=Pain de mie,Brioche,Crêpes,Bananes
beurre=Pain,Confiture,Farine
biscottes=Confiture,Beurre,Thé
miel=Thé,Citrons,Yaourt nature
jus d’orange=Croissants,Céréales,Oranges
œufs=Lait,Farine,Beurre,Jambon
yaourt nature=Miel,Fruits rouges,Confiture,Céréales
fromage blanc=Miel,Fruits rouges,Sucre
compote=Biscuits,Yaourts,Gâteaux goûter
biscuits=Lait,Compote,Jus de pomme
madeleines=Compote,Lait,Jus d’orange
banane=Céréales,Yaourts,Lait,Pâte à tartiner
chips=Cacahuètes,Bière,Soda,Olives
saucisson=Cornichons,Pain,Olives,Bière
olives=Chips,Saucisson,Tomates cerises
cacahuètes=Chips,Bière,Olives
tomate cerise=Concombre,Mozzarella,Basilic
houmous=Carottes,Crackers,Pain pita,Concombre
guacamole=Chips tortilla,Tomates,Citron vert
tarama=Blinis,Citron,Pain
crackers=Fromage frais,Houmous
bière=Chips,Cacahuètes,Saucisson
rosé=Chips,Olives,Glaçons
champagne=Foie gras,Saumon fumé,Blinis
blinis=Saumon fumé,Crème fraîche,Citron,Aneth
saumon fumé=Blinis,Citron,Crème fraîche,Aneth
merguez=Chipolatas,Pain,Moutarde,Ketchup
chipolatas=Merguez,Moutarde,Charbon de bois
charbon de bois=Allume-feu,Saucisses,Brochettes
brochettes=Poivrons,Oignons,Courgettes
travers de porc=Sauce barbecue,Maïs,Pommes de terre
sauce barbecue=Travers de porc,Poulet,Maïs
ketchup=Frites,Steaks hachés,Saucisses,Mayonnaise
mayonnaise=Frites,Œufs,Thon,Moutarde
moutarde=Saucisses,Jambon,Cornichons
fromage à raclette=Pommes de terre,Jambon cru,Cornichons,Oignons grelots
charcuterie=Fromage à raclette,Cornichons,Pain
cornichons=Jambon,Fromage à raclette,Saucisson
oignons grelots=Fromage à raclette,Cornichons
jambon cru=Melon,Fromage à raclette,Pain
melon=Jambon cru,Porto,Menthe
fromage à fondue=Pain,Vin blanc,Ail,Kirsch
comté=Pain,Vin blanc,Raisin
reblochon=Pommes de terre,Lardons,Oignons,Crème fraîche
lardons=Pâtes,Crème fraîche,Œufs,Oignons
crème fraîche=Lardons,Champignons,Pâtes,Oignons
pâte brisée=Œufs,Crème fraîche,Lardons,Fromage râpé
pâte feuilletée=Poudre d’amande,Œufs,Beurre,Sucre
galette des rois=Cidre
poudre d’amande=Pâte feuilletée,Beurre,Œufs,Sucre
farine=Œufs,Lait,Sucre,Beurre
sucre=Farine,Œufs,Beurre
levure chimique=Farine,Sucre,Œufs,Sucre vanillé
chocolat pâtissier=Beurre,Œufs,Sucre,Farine
crêpes=Pâte à tartiner,Sucre,Confiture,Citron
farine de sarrasin=Jambon,Fromage râpé,Œufs,Cidre
cidre=Farine de sarrasin,Crêpes
mascarpone=Biscuits cuillère,Café,Œufs,Cacao
crème liquide=Lardons,Champignons,Pâtes,Sucre glace
pâte à pizza=Sauce tomate,Mozzarella,Jambon,Champignons
mozzarella=Tomates,Basilic,Huile d’olive,Pâte à pizza
champignons de Paris=Crème fraîche,Persil,Ail,Lardons
steak haché=Pains burger,Cheddar,Frites,Ketchup
pains burger=Steaks hachés,Cheddar,Tomates,Salade
cheddar=Pains burger,Steaks hachés,Cornichons
frites=Ketchup,Mayonnaise,Steaks hachés,Nuggets
nuggets=Frites,Ketchup
tortillas=Poulet,Poivrons,Fromage râpé,Crème fraîche
avocat=Citron vert,Tomates,Coriandre
haricots rouges=Viande hachée,Riz,Tomates concassées,Maïs
pâtes=Sauce tomate,Fromage râpé,Viande hachée,Lardons
spaghetti=Viande hachée,Sauce tomate,Parmesan,Oignons
sauce tomate=Pâtes,Viande hachée,Oignons,Mozzarella
parmesan=Pâtes,Pesto,Roquette
pesto=Pâtes,Parmesan,Tomates cerises
lasagnes=Viande hachée,Coulis de tomate,Fromage râpé
viande hachée=Pâtes,Sauce tomate,Oignons,Fromage râpé
fromage râpé=Pâtes,Jambon,Crème fraîche,Pâte à pizza
raviolis=Parmesan,Sauce tomate
gnocchis=Sauce tomate,Parmesan,Pesto
riz=Poulet,Haricots verts,Sauce soja,Œufs
sauce soja=Riz,Nouilles,Saumon
curry=Lait de coco,Poulet,Riz,Oignons
lait de coco=Curry,Poulet,Riz,Crevettes
nouilles=Sauce soja,Poulet,Poêlée
semoule=Pois chiches,Merguez,Courgettes,Ras el hanout
pois chiches=Semoule,Cumin,Citron
salade=Tomates,Concombre,Vinaigrette
tomate=Mozzarella,Concombre,Huile d’olive,Basilic
concombre=Tomates,Feta,Yaourt nature
feta=Tomates,Concombre,Olives,Oignon rouge
thon=Riz,Maïs,Tomates,Mayonnaise
maïs=Thon,Tomates,Salade
vinaigrette=Salade,Tomates
huile d’olive=Vinaigre,Sel,Poivre
poireau=Pommes de terre,Carottes,Crème fraîche
carotte=Pommes de terre,Oignons,Poireaux
potimarron=Crème fraîche,Oignons,Pommes de terre,Bouillon cube
bouillon cube=Poireaux,Carottes,Vermicelles
plat de côtes=Carottes,Poireaux,Navets,Os à moelle
os à moelle=Plat de côtes,Gros sel,Pain
veau blanquette=Champignons,Crème fraîche,Carottes,Riz
pomme de terre=Beurre,Crème fraîche,Lardons,Fromage râpé
courgette=Tomates,Oignons,Feta,Ail
aubergine=Courgettes,Tomates,Poivrons,Mozzarella
brocoli=Crème fraîche,Fromage râpé,Pâtes
endive=Jambon,Fromage râpé
choucroute=Saucisses de Montbéliard,Pommes de terre,Lard,Bière
lentilles=Saucisses,Lardons,Carottes,Oignons
saucisses=Moutarde,Lentilles,Pommes de terre
haricots verts=Steak,Beurre,Ail
épinards frais=Crème fraîche,Œufs,Saumon
purée en flocons=Jambon,Steaks hachés,Saucisses
moules=Frites,Vin blanc,Crème fraîche,Échalotes
huîtres=Citrons,Échalotes,Vinaigre,Pain de campagne
jambon=Pâtes,Pain de mie,Fromage râpé,Beurre
poulet=Pommes de terre,Riz,Citron,Herbes de Provence
saumon=Riz,Citron,Aneth,Crème fraîche
cabillaud=Citron,Riz,Pommes de terre,Beurre
crevettes=Citron,Mayonnaise,Avocats,Riz
citron=Saumon,Sucre,Miel,Thé
oignon=Ail,Carottes,Pommes de terre,Tomates
ail=Oignons,Persil,Huile d’olive
camembert=Baguette,Vin rouge,Raisin
fraise=Crème chantilly,Sucre,Bananes
fruits rouges=Bananes,Yaourts,Lait
pomme=Cannelle,Pâte brisée,Sucre
flocons d’avoine=Lait,Bananes,Miel
foie gras=Pain d’épices,Confit d’oignons,Champagne
chapon=Marrons,Champignons,Pommes de terre
dinde=Marrons,Champignons,Pommes de terre
bûche glacée=Champagne,Chocolat,Clémentines
gigot d’agneau=Flageolets,Ail,Romarin,Haricots verts
œufs en chocolat=Lapins en chocolat,Gigot d’agneau
bougies d’anniversaire=Bonbons,Soda,Chips
bonbons=Soda,Chips
couches=Lingettes,Liniment,Lait infantile
lait infantile=Couches,Petits pots,Biberon
petits pots=Compote bébé,Couches,Lait infantile
lingettes=Couches,Cotons,Liniment
papier toilette=Essuie-tout,Mouchoirs,Gel douche
dentifrice=Brosse à dents,Bain de bouche,Fil dentaire
shampoing=Après-shampoing,Gel douche
gel douche=Shampoing,Déodorant,Savon
serviettes hygiéniques=Tampons,Protège-slips
rasoirs=Mousse à raser,Gel douche
liquide vaisselle=Éponges,Pastilles lave-vaisselle,Essuie-tout
lessive=Adoucissant,Détachant
pastilles lave-vaisselle=Sel régénérant,Liquide de rinçage
éponges=Liquide vaisselle,Nettoyant multi-usage
sacs poubelle=Essuie-tout,Nettoyant multi-usage
javel=Nettoyant WC,Gants de ménage
croquettes chat=Litière,Pâtée chat,Friandises chat
litière=Croquettes chat,Pâtée chat
croquettes chien=Friandises chien,Pâtée chien,Sacs à crottes
`

/** Le référentiel élargi (Elisa, 29 novembre : « la reconnaissance des produits ne se fait pas bien » ; « Mont d'or »
 *  tombait dans « Autres »). Une ligne : un rayon, une famille (l'icône et l'émoji), puis les articles, séparés par des
 *  virgules. « nom=kg/1/0.5 » : l'unité, la quantité habituelle et le pas. « !nom » : l'article existait, il change de rayon.
 *  Ce qui existe déjà garde sa fiche. Les rayons ont les noms des grandes surfaces françaises. */
export const PLUS = `
FL fruit: mirabelle=kg/0.5/0.5, reine-claude=kg/0.5/0.5, quetsche=kg/1/0.5, groseille, cassis, mûre, litchi=kg/0.5/0.5, kaki, grenade, coing, papaye, goyave, physalis, fruit du dragon, pomelo, nashi, kumquat, noix de coco, datte fraîche, figue de Barbarie, carambole, melon jaune, pomme golden=kg/1/0.5, pomme granny=kg/1/0.5, pomme gala=kg/1/0.5, pomme pink lady=kg/1/0.5, poire conférence=kg/1/0.5, banane bio=kg/1/0.5, citron bio
FL legume: panais=kg/0.5/0.5, topinambour=kg/0.5/0.5, salsifis, betterave crue, chou rouge, chou blanc, chou kale, chou chinois, pak choï, chou romanesco, chou pointu, chou-rave, céleri-rave, céleri branche, courge spaghetti, pâtisson, cardon, blettes, cresson, pourpier, jeunes pousses, mesclun, laitue, frisée, scarole, trévise, roquette, pois gourmands, haricots plats=kg/0.5/0.5, haricots beurre=kg/0.5/0.5, fèves=kg/0.5/0.5, edamame, radis noir, oignon blanc, oignons nouveaux, ail des ours, grenaille=kg/1/0.5, pommes de terre primeur=kg/1/0.5, pommes de terre à purée=kg/2/1, pommes de terre à frites=kg/2/1, poivron rouge, poivron vert, poivron jaune, piment vert, jalapeño, shiitakés, pleurotes, girolles, cèpes, champignons de saison, truffe, maïs doux, gingembre frais, curcuma frais, citronnelle, ciboule, oseille, estragon, cerfeuil, sauge, thym frais, laurier frais, menthe fraîche, coriandre fraîche, persil plat, persil frisé, herbes fraîches, avocat bio, tomates anciennes, tomates grappe, tomates cœur de bœuf, tomates allongées, concombre bio, mini concombres, carottes fanes, carottes bio=kg/1/0.5, salade de saison, potimarron bio, châtaignes
BOUL pain: pain aux céréales, pain de seigle, pain sans gluten, pain aux noix, pain aux olives, pain viennois, pain au lait, ficelle, flûte, fougasse, ciabatta, focaccia, bagels, muffins anglais, pain nordique, pain naan, pain azyme, pain polaire, pain bagnat, pain brioché, brioche tressée, pain de mie complet, pain de mie sans croûte, pain à hamburger, pain spécial, pain tranché, demi-baguette, baguette tradition, baguette viennoise, pain de campagne tranché, pain bio, pain complet tranché, pain grillé, toasts
BOUL gateau: gâteau d’anniversaire, tarte, tarte aux pommes, tarte aux fraises, tarte au citron, tartelettes, flan pâtissier, éclair, éclairs, chouquettes, chausson aux pommes, pain aux raisins, kouign-amann, beignets, donuts, macarons, mille-feuille, paris-brest, fraisier, forêt-noire, opéra, bûche de Noël, bûche pâtissière, viennoiseries, pâtisseries, cookies frais, muffins, brownies frais, gâteau basque, far breton, kugelhof, couronne des rois
CREM fromage: mont d’or, vacherin, munster, roquefort, bleu d’Auvergne, bleu, fourme d’Ambert, gorgonzola, saint-agur, saint-nectaire, tomme, tomme de Savoie, tomme de brebis, cantal, salers, morbier, abondance, coulommiers, carré de l’Est, pont-l’évêque, livarot, maroilles, langres, époisses, chaource, neufchâtel, brillat-savarin, saint-marcellin, saint-félicien, rocamadour, crottin de chèvre, crottin de Chavignol, bûche de chèvre, sainte-maure, valençay, ossau-iraty, fromage de brebis, manchego, pecorino, grana padano, gouda, edam, mimolette, maasdam, leerdammer, babybel, cancoillotte, burrata, halloumi, provolone, scamorza, gruyère suisse, raclette fumée, fromage à tartiner, fromage de chèvre frais, chèvre frais, emmental en tranches, comté râpé=g/200/100, parmesan râpé=g/100/50, mozzarella râpée=g/200/100, cheddar en tranches, raclette en tranches=g/800/200, plateau de fromages, fromages
CREM lait: lait fermenté, lait ribot, lait de chèvre, lait sans lactose, lait bio, lait frais, lait UHT, lait d’avoine, lait d’amande, lait de soja, lait de riz, lait de coco frais
CREM yaourt: yaourt grec, yaourt au soja, yaourt de brebis, yaourt à la vanille, yaourt au chocolat, yaourt brassé, yaourt sans lactose, faisselle, cottage cheese, flan, île flottante, mousse au chocolat, riz au lait, gâteau de riz, semoule au lait, panna cotta, tiramisu, liégeois, crème brûlée, crème anglaise, crème caramel, profiteroles, petits pots de crème, desserts lactés, compote en gourde, gourdes de compote, compote sans sucre
CREM creme: crème épaisse, crème légère, crème fouettée, crème de soja, crème d’avoine, beurre doux, beurre salé, beurre de baratte, margarine, beurre allégé, œufs bio, œufs plein air, œufs de caille, blancs d’œufs
CREM: pâte à tarte, pâte à crêpes, pâte à cookies, pâte à pain, pâte filo, pâte à pizza fraîche, galettes de sarrasin, crêpes fraîches, tortellinis, ravioles, quenelles, tofu, tofu fumé, seitan, tempeh, steak végétal, galettes végétales, nuggets végétaux, burger végétarien, saucisses végétales, levure de boulanger, beurre de ghee, ghee
TRAIT: taboulé, salade piémontaise, salade de pâtes, salade de riz, salade composée, carottes râpées, céleri rémoulade, macédoine, quiche, quiche lorraine, tarte salée, tarte aux poireaux, pizza fraîche, hachis parmentier, gratin dauphinois, gratin de pâtes, lasagnes à la bolognaise, lasagnes préparées, plat cuisiné, plats préparés, poulet rôti, paëlla, couscous préparé, sushis, makis, california rolls, nems, samoussas, accras, falafels, wraps préparés, sandwich, sandwichs, croque-monsieur, croques, feuilletés apéritifs, mini quiches, olives marinées, antipasti, salade de fruits frais, soupe fraîche, velouté frais, gaspacho, purée fraîche, poke bowl, bento, rôti cuit, poulet cuit, !houmous, !tarama, !tzatziki, !guacamole
VIA steak: côte de bœuf, bavette, onglet, faux-filet, rumsteck, paleron, joue de bœuf, carpaccio, steak tartare, tartare, bœuf haché, bœuf pour pot-au-feu, pot-au-feu, bourguignon, hampe, tournedos, filet de bœuf, rôti de veau, côte de veau, tendron de veau, sauté de veau, osso buco, jarret de veau, paupiettes, rognons, foie de veau, foie de volaille, tête de veau, langue de bœuf, côtelettes d’agneau, carré d’agneau, navarin, souris d’agneau, sauté d’agneau, viande de cheval, chevreuil, sanglier, viande à kebab, boulettes de viande, boulettes de bœuf, haché de veau, sauté de porc, échine de porc, palette de porc, jambonneau, filet de porc, longe de porc, côtes de porc, travers, ribs, spare ribs, porc au caramel
VIA poulet: filet de poulet, filets de poulet, aiguillettes de poulet, pilons de poulet, ailes de poulet, hauts de cuisse, haut de cuisse de poulet, poulet fermier, poulet label rouge, pintade, caille, cailles, oie, canette, canard, cuisses de canard, aiguillettes de canard, rôti de dinde, sauté de dinde, cuisse de dinde, blanc de dinde, escalope de poulet, poulet mariné, brochettes de poulet, chipolatas de volaille, merguez de volaille, saucisses de volaille
VIA jambon: jambon de Bayonne, jambon de Parme, jambon sec, jambon fumé, jambon braisé, jambon à l’os, jambon de dinde, jambon de poulet, blanc de dinde tranches, coppa, bresaola, pancetta, mortadelle, salami, chorizo doux, chorizo fort, saucisson sec, saucisson à l’ail, saucisson brioché, saucisse sèche, pâté en croûte, terrine, terrine de campagne, mousse de canard, mousse de foie, galantine, boudin noir, boudin blanc, andouille, andouillette, cervelas, saucisse de Morteau, saucisse fumée, saucisse de Francfort, knackis, lardons fumés, lardons nature, allumettes de jambon, poitrine fumée, lard fumé, viande des Grisons, rillettes de porc, rillettes de canard, rillettes de poulet, magret fumé, gésiers, foie gras de canard
VIA poisson: bar, loup, dorade, daurade, sole, lieu noir, lieu jaune, merlu, maquereau, maquereaux, sardines fraîches, truite, rouget, raie, lotte, flétan, haddock, hareng, harengs, églefin, tilapia, pangasius, espadon, saumon frais, pavé de saumon, pavés de saumon, filet de saumon, dos de cabillaud, filet de cabillaud, filets de poisson, filet de lieu, thon rouge, crabe, tourteau, homard, langouste, langoustines, gambas, crevettes roses, crevettes grises, crevettes cuites, crevettes crues, calamars, calmars, seiche, poulpe, bulots, coques, palourdes, couteaux, bigorneaux, oursins, œufs de lump, œufs de saumon, caviar, saumon fumé tranches, truite fumée tranches, maquereaux fumés, haddock fumé, anguille fumée, surimi râpé, fruits de mer, plateau de fruits de mer
EPS pates: pâtes complètes, pâtes sans gluten, macaronis, coquillettes, penne, fusilli, farfalle, tagliatelles, linguine, rigatoni, conchiglie, orzo, pâtes alphabet, pâtes à lasagnes, feuilles de lasagnes, nouilles chinoises, nouilles udon, nouilles soba, ramen, nouilles instantanées, vermicelles chinois
EPS riz: riz brisé, pois chiches secs, riz complet, riz thaï, riz sauvage, riz parfumé, riz long, riz pour risotto, riz pour paella, riz rouge, riz noir, riz cantonais, riz en sachets, blé, ebly, orge, épeautre, sarrasin, millet, fonio, tapioca, polenta, couscous, graine de couscous, semoule de couscous, purée, flocons de pommes de terre, purée mousseline, lentilles corail, lentilles vertes, lentilles beluga, pois cassés, haricots secs, fèves sèches, haricots mungo, flocons de quinoa
EPS conserve: conserves, conserve, champignons en conserve, haricots verts en conserve, petits pois en conserve, carottes en conserve, maïs en boîte, ratatouille, cassoulet, raviolis en boîte, chili con carne, lentilles cuisinées, choucroute garnie, petit salé aux lentilles, couscous en boîte, saucisses lentilles, maquereaux en conserve, maquereaux à la tomate, rillettes de thon, rillettes de saumon, miettes de thon, miettes de crabe, thon au naturel, thon à l’huile, sardines à l’huile, tomates pelées, purée de tomates, passata, tomates séchées, poivrons grillés, artichauts marinés, cœurs de palmier, cœurs d’artichaut, asperges en bocal, pickles, oignons frits, piments au vinaigre, salsifis en conserve, betteraves en bocal, fruits au sirop, salade de fruits en boîte, pêches au sirop, ananas au sirop, compote en bocal
EPS sauce: pâte de tamarin, sauce carbonara, sauce curry, sauce béarnaise, sauce hollandaise, sauce samouraï, sauce algérienne, sauce blanche, sauce burger, sauce piquante, sauce aigre-douce, sauce teriyaki, sauce worcestershire, sauce au poivre, sauce chasseur, sauce napolitaine, sauce arrabbiata, sauce pour pâtes, sauce pizza, sauce salade, sauce tartare, tabasco, sriracha, crème de balsamique, vinaigre balsamique, vinaigre de cidre, vinaigre de vin, vinaigre de riz, vinaigre de framboise, huile de colza, huile de sésame, huile de noix, huile de coco, huile de friture, huile de pépins de raisin, huile pimentée, aïoli, rouille, tapenade, tahini, tamari, gochujang, pâte miso, pâte de curry, pâte de piment, mirin, wasabi, gingembre mariné, algues nori, feuilles de nori, sauce poisson, crème de coco, fond de volaille, fumet de poisson, aide culinaire, sel fin, fleur de sel, sel de Guérande, sel aux herbes, poivre noir, poivre en grains, poivre blanc, mélange cinq baies, gingembre moulu, clou de girofle, clous de girofle, cardamome, anis étoilé, badiane, coriandre moulue, cumin moulu, piment d’Espelette, piment de Cayenne, paprika fumé, cannelle moulue, noix de muscade, ail en poudre, oignon en poudre, ail semoule, herbes séchées, persil séché, ciboulette séchée, estragon séché, aneth séché, sauge séchée, épices à couscous, épices à colombo, colombo, tandoori, zaatar, sumac, mélange d’épices, levure maltée, graines de chia, graines de lin, graines de courge, graines de tournesol, graines de sésame, sésame, graines germées
EPS apero: noix de cajou, pistaches, mélange apéritif, apéritif, gressins, bretzels, curly, tuc, crackers apéritif, tortillas chips, chips nature, chips au paprika, chips à l’ancienne, biscuits salés, olives vertes, olives noires, olives dénoyautées, croûtons, chapelure panko, panko, cacahuètes grillées, amandes grillées, graines apéritives, pop-corn salé
EPS soupe: velouté, soupe en brique, soupe déshydratée, soupe miso, bouillon de poule, bouillon déshydraté, cubes de bouillon
EPSU biscuits: gâteau, gâteaux, gâteaux secs, cookies, galettes bretonnes, palets bretons, sablés, petits beurre, boudoirs, langues de chat, spéculoos, financiers, cakes, quatre-quarts, brownies, gaufres, gaufrettes, pancakes, crêpes industrielles, barres chocolatées, biscuits fourrés, biscuits au chocolat, biscuits petit-déjeuner, biscuits sans gluten, pain d’épices tranché, roulés, madeleines longues, cake aux fruits, panettone, stollen, brioches individuelles, pains au lait, pitch, petits pains au lait, goûters, gâteaux individuels
EPSU chocolat: chocolat noir, chocolat au lait, chocolat blanc, chocolat noisettes, chocolat à cuire, tablette de chocolat, chocolats, boîte de chocolats, truffes en chocolat, rochers, bouchées chocolat, bonbons chocolat, pâte d’amande, pralin, praliné, noix de coco râpée, vermicelles en chocolat, sucre perlé, colorant alimentaire, gélatine, agar-agar, nappage, coulis de fruits, coulis de framboise, préparation pour gâteau, préparation pancakes, préparation crêpes, préparation brownie, chocolat chaud, poudre de cacao
EPSU: farine de pois chiche, farine de riz, farine de maïs, sucre roux, sucre de canne, sucre complet, sucre en morceaux, édulcorant, stévia, sirop d’agave, sirop de glucose, mélasse, chewing-gum, chewing-gums, sucettes, guimauve, guimauves, chamallows, nougat, nougats, pâtes de fruits, réglisse, dragées, calissons, marrons glacés, caramels, bonbons acidulés, bonbons gélifiés, fraises Tagada, oursons, sucre d’orge, cotillons, lait concentré, lait concentré sucré, lait en poudre, café moulu, café en grains, café décaféiné, café en dosettes, dosettes café, chicorée, infusion, thé vert, thé noir, thé à la menthe, rooibos, verveine, camomille, cappuccino, marmelade, marmelade d’orange, confiture de fraises, confiture d’abricots, confiture de framboises, gelée, beurre de cacahuète, purée d’amande, purée de noisette, crème de pistache, pruneaux, abricots secs, raisins secs, dattes, figues sèches, cranberries séchées, noisettes, noix de pécan, noix du Brésil, noix de macadamia, mélange de fruits secs, corn flakes, granola, porridge, céréales au chocolat, galettes de riz soufflé, riz soufflé, biscottes complètes, pain grillé suédois, tartines craquantes, compote de pommes en bocal, sirop de grenadine, miel de fleurs, miel d’acacia, sucre glace vanillé
BOI: eau aromatisée, eau minérale, eau de source, bouteille d’eau, bouteilles d’eau, pack d’eau, limonade, tonic, ginger ale, ginger beer, jus multifruits, jus d’ananas, jus de raisin, jus de pamplemousse, jus de tomate, jus de carotte, jus de citron, nectar, nectar d’abricot, smoothie, kombucha, boisson énergisante, café glacé, thé froid, soda zéro, cola, cola zéro, eau de coco, boisson végétale, whisky, vodka, gin, pastis, liqueur, limoncello, crème de cassis, crémant, prosecco, mousseux, vin rosé, vin pétillant, bière sans alcool, bière blonde, bière blanche, bière ambrée, panaché, martini, apérol, Lillet, cognac, armagnac, calvados, tequila, saké, vin chaud, sangria, spritz, vin de table, bordeaux, bourgogne, côtes-du-rhône, muscadet, beaujolais
BEBE: lait 1er âge, lait 2e âge, lait 3e âge, lait de croissance, lait bébé, purée bébé, gourdes bébé, compotes bébé, biscuits bébé, petits pots bébé, pots bébé, tétine, tétines, sucette bébé, crème bébé, shampoing bébé, gel lavant bébé, lait de toilette, eau nettoyante bébé, cotons bébé, couches culottes, couches lavables, mouche-bébé, dosettes de sérum, sérum phy, bavoirs, lingettes bébé, liniment oléo-calcaire, eau minérale bébé, céréales infantiles, crème pour le change
HYG: gel lavant intime, démaquillant, lait démaquillant, eau micellaire, lingettes démaquillantes, cotons démaquillants, disques démaquillants, crème mains, crème pour les mains, baume à lèvres, stick à lèvres, rouge à lèvres, mascara, fond de teint, maquillage, vernis à ongles, dissolvant, laque, gel coiffant, cire coiffante, mousse coiffante, coloration, élastiques à cheveux, chouchous, brosse à cheveux, peigne, lime à ongles, coupe-ongles, pince à épiler, préservatifs, test de grossesse, test d’ovulation, paracétamol, doliprane, ibuprofène, sirop pour la toux, pastilles pour la gorge, vitamines, compléments alimentaires, lames de rasoir, rasoir jetable, rasoirs jetables, crème à raser, gel à raser, après-rasage, baume après-rasage, parfum, eau de toilette, eau de parfum, crème visage, crème de jour, crème de nuit, sérum visage, masque visage, gommage, lait corps, lait pour le corps, huile corps, huile pour le corps, crème corps, savon liquide, savon mains, gel hydroalcoolique, masques chirurgicaux, masques, cup menstruelle, culottes menstruelles, bain moussant, sels de bain, autobronzant, après-soleil, lait solaire, spray solaire, anti-moustique, spray anti-moustiques, crème anti-moustiques, désinfectant, antiseptique, compresses, sparadrap, thermomètre, brosse à dents électrique, recharges brosse à dents, brossettes, pommade, crème dépilatoire, bandes de cire, rasoir femme, mouchoirs en papier, papier toilette humide, serviettes de bain, gants de toilette, éponge de bain, fleur de douche, déodorant spray, déodorant bille, déodorant stick, shampoing sec, après-shampooing, masque cheveux, huile cheveux, sérum cheveux, gel douche homme, savon solide, shampoing solide
ENT: spray dégraissant, dégraissant, nettoyant vitres, lave-vitres, nettoyant sol, nettoyant salle de bain, nettoyant cuisine, nettoyant four, nettoyant inox, crème à récurer, poudre à récurer, cif, serpillière, balai, balai-brosse, balai espagnol, pelle et balayette, seau, chiffons, chiffon microfibre, microfibres, lingettes désinfectantes, désodorisant, parfum d’ambiance, diffuseur, bougie parfumée, bougie, anticalcaire, déboucheur, destop, sacs aspirateur, insecticide, anti-mites, piège à mouches, raid, ampoules, piles AA, piles AAA, piles bouton, scotch, ruban adhésif, papier cadeau, enveloppes, timbres, stylos, stylo, crayons, cahier, cahiers, cartouches d’encre, ramette de papier, papier imprimante, boîtes de conservation, boîtes hermétiques, gobelets, gobelets en carton, assiettes en carton, couverts jetables, serviettes en papier, serviettes de table, pailles, nappe, cure-dents, briquet, bouteille de gaz, bois de chauffage, granulés de bois, désherbant, terreau, engrais, bouquet de fleurs, fleurs, plante, capsules de lessive, lessive liquide, lessive en poudre, assouplissant, tablettes lave-vaisselle, capsules lave-vaisselle, sel lave-vaisselle, produit lave-vaisselle, liquide lave-vaisselle, savon noir, savon de Marseille, cristaux de soude, percarbonate, vinaigre blanc, alcool ménager, pierre d’argent, cire pour meubles, produit parquet, produit WC, gel WC, bloc WC, brosse WC, pastilles WC, torchons, essuie-mains, gants jetables, sacs zip, sacs congélation zip, papier sulfurisé, moules en papier, caissettes, bougies chauffe-plat, allume-gaz, lave-glace, liquide lave-glace, antigel, sac de courses, sacs réutilisables, cintres, pinces à linge, étendoir, filtre à eau, cartouches filtrantes
ANI: nourriture chat, nourriture chien, nourriture poisson, nourriture oiseaux, nourriture lapin, granulés lapin, foin, sable à chat, litière agglomérante, os à mâcher, bâtonnets à mâcher, shampoing chien, anti-puces, pipette anti-puces, collier anti-puces, vermifuge, jouet chat, jouet chien, gamelle, laisse, collier, harnais, sachets fraîcheur, croquettes chaton, croquettes chiot, pâtée chaton, lait pour chat, herbe à chat, cage, aquarium, copeaux, graines perroquet, graisse pour oiseaux, boules de graisse
SURG: crevettes surgelées, poisson surgelé, filets de cabillaud surgelés, saumon surgelé, colin surgelé, moules surgelées, noix de Saint-Jacques surgelées, fruits de mer surgelés, galettes de légumes, plats cuisinés surgelés, lasagnes surgelées, pain surgelé, baguettes surgelées, viennoiseries surgelées, pains au chocolat surgelés, sorbet, sorbets, cônes glacés, esquimaux, glace au chocolat, pot de glace, crème glacée, mochis glacés, tarte surgelée, quiche surgelée, pommes noisettes, pommes dauphines, rösti, croquettes de pommes de terre, potatoes, wedges, frites au four, galettes de pommes de terre, mangue surgelée, avocat surgelé, fruits surgelés, framboises surgelées, myrtilles surgelées, herbes surgelées, oignons surgelés, ail surgelé, échalotes surgelées, wok de légumes, ratatouille surgelée, poêlée de légumes, poêlée de champignons, champignons surgelés, chou-fleur surgelé, carottes surgelées, mélange de légumes, soupe surgelée, nems surgelés, samoussas surgelés, pizzas surgelées, burgers surgelés, cordons bleus surgelés, nuggets surgelés, poulet pané, aiguillettes panées, poisson pané surgelé, bâtonnets de poisson, fish sticks, gratin surgelé, hachis parmentier surgelé, paëlla surgelée, risotto surgelé, légumes pour soupe, purée surgelée, épinards hachés surgelés, petits pois carottes surgelés, glace vanille fraise, bûche glacée chocolat, vacherin glacé, profiteroles surgelées
`

/** Les autres façons de dire, pour le référentiel élargi. */
export const ALIAS_PLUS = `
macaroni,macaronis,macaronni=pâtes
raclette,fromage raclette,fromage pour raclette=fromage à raclette
mont d’or chaud,mont dor,boîte chaude=mont d’or
pommes golden,golden=pomme golden
granny smith,pomme granny smith=pomme granny
pink lady=pomme pink lady
purée en flocons,purée mousseline,mousseline=purée
levure=levure chimique
chocolat en tablette,tablettes de chocolat=tablette de chocolat
kinder,milka,côte d’or,lindt=chocolat au lait
mars,twix,snickers,kitkat,bounty,lion=barres chocolatées
haribo,dragibus,carambar=bonbons
mentos,hollywood,freedent=chewing-gum
schweppes,indian tonic=tonic
red bull,monster=boisson énergisante
ricard,pastis 51=pastis
coca zéro,coca zero,pepsi max=soda zéro
doliprane 1000,efferalgan,dafalgan=paracétamol
advil,nurofen=ibuprofène
cif crème=crème à récurer
sanytol,dettol=désinfectant
st marc=nettoyant sol
mr propre,monsieur propre=nettoyant multi-usage
lave vitre=lave-vitres
sopalin cuisine=essuie-tout
ebly blé=ebly
corn flakes kellogg’s,kellogg’s,special k,chocapic,trésor,miel pops=céréales
ricoré instantané=chicorée
pom’potes,pompotes=gourdes de compote
babybell,mini babybel=babybel
saint nectaire=saint-nectaire
pont l’évêque=pont-l’évêque
st agur=saint-agur
st marcellin=saint-marcellin
gruyère suisse aop=gruyère suisse
bleu d’auvergne aop=bleu d’Auvergne
tagada=fraises Tagada
petit beurre,lu petit beurre=petits beurre
prince,pépito,granola biscuit,petits écoliers=biscuits au chocolat
belvita=biscuits petit-déjeuner
bonne maman=confiture
st michel=galettes bretonnes
pitch brioche=pitch
harrys,harry’s=pain de mie
jacquet=pain de mie
heudebert=biscottes
cracotte,cracottes=tartines craquantes
wasa=pain grillé suédois
knorr=soupe déshydratée
liebig=soupe en brique
herta=jambon
fleury michon=jambon
justin bridou=saucisson sec
cochonou=saucisson sec
daunat=sandwich
sushi=sushis
maki=makis
nem=nems
samoussa,samosa,samosas=samoussas
accra=accras
falafel=falafels
quiches=quiche
pizza fraiche,pizza à cuire=pizza fraîche
poulet rôti cuit,poulet roti=poulet rôti
crevette=crevettes
gambas surgelées=crevettes surgelées
saint-jacques=noix de Saint-Jacques
bâtonnets de surimi=surimi
tofu nature=tofu
yaourt grec nature=yaourt grec
fromage blanc nature=fromage blanc
faisselles=faisselle
crème glacée vanille=glace à la vanille
magnum,cornetto=cônes glacés
eskimo=esquimaux
mochi=mochis glacés
fraises surgelées=fruits surgelés
eau en bouteille=bouteille d’eau
bière pression=bière blonde
heineken,kronenbourg,1664,leffe,desperados,corona=bière
`
