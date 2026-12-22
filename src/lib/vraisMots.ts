// Les vrais mots du français (et des prénoms) qui ressemblent, à une ou deux lettres près, à un mot que l'appli connaît :
// ce ne sont pas des fautes de frappe. Sans cette liste, « Magazine » devenait « Margarine » dans les courses, « Lunettes »
// des « Lingettes », « Couches taille 4 » des « Couches caille », et « Léa malade » une sortie (« balade ») dans l'agenda.
// Tirée des 60 000 mots les plus courants (l'épreuve du 22 déc.) : ceux que la correction changeait, sous leur forme plate
// (orthographe.ts). Un mot mal tapé (« dentite », « carrote ») n'y est pas : il se corrige toujours. Quelques vrais mots n'y
// sont pas exprès, parce que dans une liste de courses ce sont des fautes : « petits poids », « pattes », « basilique ».
export const VRAIS_MOTS: ReadonlySet<string> = new Set(
  `
  abandonnee abel able abois aboli abolis abondant abondante abondantes abondants abordons aboutissant aboutissants abyme academia acajou accordons
  accouche accro accros accru accrus achat acide acides acoustique acoustiques acres actes acuite adeline adhesion admirateur adressee adressons
  adrienne advienne aere aeriennes agace agathon agent agiles agissons agressee agressif agressifs agression agressions aiden aigle aigles aigri aigue
  aigues aiguille aiguiller aiguilles aile ailettes aiment aimes ainees aines aire aisement aises aisselle aisselles ajoutons albert albertine alembert
  alertes algerien algeriens alimentee aliments alison alive alle allee allegre allegue allergie alles alliance allison allongent allouees allumage
  allumee allumees allument allure along alouette alouettes alpin alpins aman amanda amandine amant amante amarrage amber ambiant ambiante amboise
  ambulance amen amenage amenagees amenager amende amendes amene amer ames amiante amiel amis amman amont amore ampere amusee anais analysee analysees
  analysent analyser analyseur analysez analysis analyste analystes ancien ancient ancre andes anes anglade angles anglet anglois angolais angulaire
  animent anna anne anneau annuelle annuelles antenne antennes anticosti antigene antilles antin aortique apaisement apelle apero aperos appelees
  appelles appetits apposition apre aprem apres apte aptes aquarius arabe arabes arables aragon aram arborait archange archie archive ardent ares
  argeles argens argentin argument aride aris arles arlette aromatique arrangee arrangees arranger arret arretons artagnan arte asiles assieges assis
  assistes assourdissant assumer assure assuree assurees assurent assurer assurera assures assurez asti atheisme athletique atome atout attachant
  attachants atterre auberge auberges aubergiste aubert aubes auge aune aupres aure aurier automate automates automatisee auvergnat auvergne avances
  avant avere avide avocate avoir avoirs avoisine avon avons avranches azteque azteques babel babies bache baches bacterie bacterien bacteries badine
  bagarres baie baignant baignent baillon baisee baises baisse baisses balade baladent balader balades baladeur balaie balances balaye balayee balcon
  balcons bali balkanique balladur bamba banale banales banalise banana bananier banc bancaire bancs bandeaux banque banquet banquets banquette
  banquettes banquiere banquise barbade barbara barbare barbarin barbeau barbele barbes barbie barges barillet barnes baron baronne baronnie barons
  baroques barque barquette barrages barras barreaux barrettes barrie barrique barton basel baser bases basique basque basques basse basses basset
  bastille bateau bateaux baties baton batons batte battery battes batteuse battre baudin baule bazin beacon bearnais beaumont beauport beauvoir beche
  belette belfort benignes benito bent benton bequille bequilles beranger berger bergeres bergers berre best bestial beton betons bette biaise bible
  biche biches bievre bigot bile bill billie billon billy binaire binaires bios bipolaire bise bisson bitch bite bizarres blade blain blais blaise
  blanchet blancheur blanchi blanchir blanchit blank blanquer blessees blin blind blinde bling blink bloch block blois blondel blondie bloqueur blot
  blue blues boca bodin boeuf boeufs boire boisee boises boisson boissons boit boitiers bolide bolton bonde bondes bones bonis bonnets bonte boogie
  bordelais bordereau bore boreales borges boris bosquet bosquets bossant bosse boston botte bottes bouche boucheries bouchers bouches bouchet boucle
  bouclee boucles boude bouees boues bouffees bouge bouges bougon bougre bouillant bouille bouilli bouillir bouillon bouillonne bouin boulangerie
  boulangeries boulet boulets boulogne boulon boulot boulots bourde bourdes bourdin bourgoin bourguignonne bourre bourreau bourreaux bourres bourses
  boursier boursiers bouseux bousquet boutade boute bouter boutique boutiques bouygues boxer boycotte braguette brain braise braises branch brando
  branles branlette braque bras brasier brasil brasilia brass brassens brave braver breche breches breme brent bresson brestois bret brett breuil
  brevete bribes bric brice bride brides brief briere brigue brillait brillant brillante brillants brillent brique briques bris brisa brise brisee
  brisees brises brisson brive brochant broche broches brochet brock broie brome bronche broncher bronzes brossage brothers brouille brouiller brouilles
  brouillon brouillons brousse browning browns bruit bruits brulante brume brune bruneau brunes bruyante bruyere bruyeres bucco buick bulle bunch
  bureaux burgess buvette cable cables caca cache cachee cacher caches cachets cachette cachettes cadette cadres cafard cafards cafeine cagnes cagoules
  caine caire caisse caisses caissier caissiere caisson caissons calabre calais calcules calderon calee caler californie californien calin calins calle
  calma calme calmer calotte calvaire cambon camille campagne campagnes campaign campanie campe campements canal canari canaris canine cannet canoe
  cantat cantines cantique canton cantona cantonal cantonale cantonales cantonne cantonnes cantons cape capelle capes capotes capri caprices captation
  capte capucin capucine capucins carbon carbonate cardan cardin care careme carene caresses carillon carine carleton carlotta carlton carly carmel
  carnet carney carnival carole caron carotide carpe carpentier carpes carr carre carres carrey carrie carrosse carry carson carte cartes cartier carton
  cartonne cartons cartoon carvajal caser casier casiers casque casques casquettes casse cassel casses cassette cassettes casseur cassin cassius cassos
  castes castille castillon catalyse catch caton causes causeur causses caustique caveau caves cedes cedre cedres ceint ceinture ceintures celerite
  celle cellier centaine centaure centre centree centrees centres centriste cents cercles cercueil cercueils cerealiers cerebrale cerebrales ceres
  cerisier cerisiers cerne certes cerveau cervelle cesson cessons chad chain chais chaleur chalon chalons chambon champigny champion champions chance
  chandelle chandelles changea changent changera chanoine chanoines chanson chant chantage chantal chante chanteur chantons chantres chapeaux chapelier
  chapelle chapelles chaperon chapo char chardon charge chargent charges chargeur chariots charlotte charmeur charnelle charon charron chasse chassee
  chassent chasser chasses chasseuse chassez chassis chataignier chataigniers chatain chatillon chaton chatons chaudron chauffant chauffard chauffent
  chauffeur chausse chaussee chaussette chaussettes chaux cheat chen chenal cherches chere cheres chevalet chevaux chevelure chevreau chevreuse chevrier
  cheyenne chicanes chichi chichis chics chie chief chient chier chiffre chiffree chiffrees chiffres child chill chimie chimique chimiste chin china
  chine ching chir chirurgical chirurgicale choco chocolatier choeur choeurs chomeurs choquantes choque choral chorus chouette chouettes ciment ciments
  cinquante cinque circe circuits cire ciree cirees ciseaux cisse citadine citadines citation cite citeaux citons citrique citroen civique clair claire
  clairs clamart claque claques claquettes clarisse class classee classees classent classer classes classeur classics classiques claudel claudie
  claudine clause clemente cliche cliches clin clinique clins clique clisson clive clochers clochette clochettes clones clotaire cloud cnes coaches
  coagulation coal coast coche cocher cochonne cochons cocon cocteau coffre coherence cohue coiffe coiffee coiffees coiffer coiffes coins colette coli
  coliques colis colla collage collages collant collation collations collecte collee collegien collegue collegues coller collin collines collins colmar
  coloc colocation colomb colombe colombes colombie colombier colomiers colon colonies colonne colons color colorado colorier colton coluche columbo
  colza combe combes come comeau comes comete cometes coming comique comiques comite comites commande commandes committee commotion communier community
  compacte compactes compagne compagnes compagnie compaore comparable comparee compas compatible compense compensee compenses comperes competents
  competitif competitifs competitive compiler compiles complete completes complex complexes complices compliment compliments complot comporte comporter
  compos composa compose composee composees composent composer composes composez composite composites composition compost comprenne comprennes
  compresseur compresseurs comprise comprises comptage comptees comptent comptes comptons computer comtesse concentrent concept concepts concerne
  concernes concertation concerte concertee concerter concertes concerto concertos concerts concourt concret concrete concrets conduits cone confere
  conferencier conferent conferes confia confiait confiante confiants confidence confie confiees confient confies config configure configurer confines
  confins conflit conflits confluence confusion confusions conge congeles conges congestion congregation conique coniques conne connerie conneries
  connes conques cons consecration conseille conseilles consentie conserva conservent conservera conservons consolation consonne constable consternation
  consterne contente contentee contenter conteurs continue contre contrees contres converge convergence convers conversation converse converti convertis
  cooke coon coordonne copa cope coproduit cops copte coptes coquet coquette coquillage coquillages coquille coquilles coquines coral coran corbiere
  corbieres cordon cordons corinne cornes cornet corniche corniches cornu corogne corp corporation corporations corpus correlation corrige corriges cors
  corses corte corvette cosaques cosette cosmique costa coste costes cotation cote coteau cotes cotton couchage couchent couchers couchette couchettes
  coucou coudre couille couilles couillon couillons coula coule couleurs coulisses coup coupa coupable coupe coupes couple couplet coupons cour courage
  courant courante courbe courbes coureurs courier courre courrier courriers courroie coursier coursiers courson courte courtes courtier courtiers
  courts courue cousines coussins cousteau coute couter couteux couve couvent couvents couver couvrant covers crache cracher crade craindre crains
  craintes crame crane cranes craque craques crase crasse crasseux creant cree creee creees crees creme creneaux creoles crepus crest crete cretes
  creusant crevant creve crevee crevent creves crie cries crime crique criquet criquets crise crises crisse cristal critique croate croates croche
  croches crochets croco crois croisait croisant croisent croissance croissent croquis crosse crotte crottes croule croyante croyons cruche crudites
  cruels crunch crus cubs cuiller cuir cuirasse cuirasses cuisson cuivre culasse culot culte cultes cute cuves cuvette cynique cypres cyrille dalai
  dalle dames dance danser dansez dante datation date datee datees dates davoir debaucher debouche debouchent deboucher debouches debranche decerner
  dechaine decharge decharger decharges deche declasse decoloration deconfiture decouverts decroissance defaire degagees degouter dejeuners dejouer
  delaissant delle delon demandes demarrage demasque demenage demenager demeurer denature denis denise dennis dense densement densite dent dentelle
  dentelles dentier denys depeches deplaire deplorant deposition deprimante derangee deranger deroules desert deserte deserts desktop desquels desseins
  desservant desservis dessins detachent detaillant deteste detruite detruites dette dettes deutsche developpe developpes devorant diffuse diffusee
  diffusees diffusent diffuser diffusera diffuses diffusion diffusions digue digues dilatees dine dinner diode diodes dirigees discutes disette disputes
  dissert dites docteure doctrine doing dolce dolls dommage dommages dompteur donat donataire donateur dont doses dotation dotes doucet douche douches
  doudou doue douee douille douilles doute douter douteux douze drago drague dragues draine drape draps drastiques dressee dressees dressent dressing
  droiture drome duree durees durocher dynastique ecaille ecailles echange echangee echanger echarpes echauffe echauffer eclairci eclectique ecope
  ecoule ecreme ecriture edge effusion eglise eglises egoistes egorge eine einer elaine electricite electronique elementaire elementaires elle elon
  embrasse embuches embuscade emmena emmenage emmenager empeches empiler empresse emulation encaisse enchaine enchainement encombre encore enfantine
  enfantines enfoires ennis enracinement entaille entailles enter entiere entieres entiers entite entracte entrainaient entrainent entraineront entrait
  entraver entre entrecoupe entree entreposes entrepot entrepots entrer entretenu entretient entretuer envier envisage epaisse epaisses epaisseur
  epaissit epate epave epier epines epingler epingles epouses epuisees epuises epuree equation erick erre escadron escadrons escalade escalader escale
  escalope escapade escapades escape escarpe esclave escouade espagne espanol espanyol esperes esport esquisse esquisses essaie essouffle essuye estival
  estivale etables etablies etablis etageres etales etamines etanches etatiques eteint etendait etendit eternelle eternite ethnographie etole etonnes
  etouffes etranger eustache evoque exageres exchange excitation exercait exiler expedition extraire eyrolles fable fables fabrique faces facette fache
  fachee facher faches facon facons fades faille failles fais faisiez faisions faite faites faits falaises falsifie famine famines fane fans farage
  farfelue farfelues farouches fascination fasses fassions fatigues fauches faucille faune faure faute fautes feat federaliste fees feint felice
  felicite felicitent feliciter felicity femelles fendue fente ferais fermant ferme fermee fermees fermer fermete fermiere fermiers ferre ferrier
  ferriere ferte ferule fervent fervente fervents fessiers festive festives feter fetes fetiches feuillage feuilletons feuillus ficele fiches fiere
  fieres fige figee figees figes figure figures filantes filature filatures file filent filer filez filieres filles fillette fillettes filon filons
  filou filtrage finance financee financees financer finances financial finement fines finger finirent finnois fion fitch flacon flacons flamande
  flamandes flanc flancs flandres flaque flaques flatterie flemme fleuri fleuries fleuris fleurons fleurus fleury flottait flotte flottent flottes flour
  focal foire foires foireux folie folio fonda fonde fondee fondre fondu fondus forages foraine forer forest forex forez forge forges forget forme
  forment fouche foudre foudres fouets fouette fougeres found fouquet fourbe fourbes fourgons fourier fourmi fourneau fourneaux fournier fournies
  fourniture fourreau fourrures foutaise foutaises foute fracture fragiles fraisse francoise frange franges frankfurt frans frappe frappees fraser
  frasques fraternelle fraternite frazier freine fret friche friches fries fringues frire frisbee frissons fritz froisser frottant fruitier fruitiers
  fugue fugues fuit fuite fuites fument fusee fusilles fusion fusions fute gache gachee gacher gachette gachis gaelle gainage gaine gaines galante
  galeres galeries galets galle gama games gametes gamma gangs gant garantie garanties gardiens gardiner gardiste gardons garnisons gars gatee gates
  gatineau gaules gavage gave gazelle gazelles gazette geants gemme gendron genee generale generalise generalisee generalisees generaliser generalises
  generalite generalites generant genere geneve gentille gentilles gentilly geoliers george gerable gerance gerante gerbe gerbes geree gerees germaine
  germains ghana giants gilet gilets gilles gillette ginette girofle gites glaciere glaciers glacis glane glaucome glee glisse gobelins goelette going
  gommes gones gordon gore gorge gorges gorilla gorille gorilles gosier gotta gouffres goulet gourmandise gousse gousses goute goutez grace graces
  gradins graisser graisseux gram graminees gran granby grand grande grandes grandisse grange granger granges grant granville graphe grass gratien
  gratis grave graver graveurs graviers gravures greco grenache grenadier grenadiers grenadine grenelle greniers grenouille grenouilles grevistes
  griffes grillage grimes grimpeur grippe grognon gross grosse grosses grossis grossiste grottes grouille grues guenievre guerisons guette guichets
  guillon guirlande guitar guitares habilles hachette hackers haies hair halle hamburgers hanche hanches handi hanna hannibal haram harpe hectare hedge
  heine herb herbie herbiers here heretique heretiques herge hermes heroes herpes herse herve hirsch hoche holden hollandais home hommage hommages
  homologue honey hopitaux hospital hotes hotte houda houde houille houilles houleuse hours housse housses howard huguette hulot humidite hurle husson
  iberique icones identite illettre illettres illusion illusions imaginees imagines imbert immeubles implante implantes imposee imposition impriment
  imprimeur inchange incision inclusion inclusions incomplet incompletes incursion incursions inde indes indienne indiennes individus industriels
  inegale infante infiltre infiltres infime infirme infirmer infirmerie infirmes infirmite informer inique insoluble inspirateur instaurant intimide
  intimite intox intrusion intrusions inuit inutilisables invasion invasions irais isabelle isole isoles jadis jamel james jane janis jaques jardiner
  jardins jaser jauge jeuner jeunesse joelle joliette jones jorge josette josue jouent jouir jouissant jouit journ jouve judeo june juree karine karite
  keufs kiosques kitsch klein labor laboratory lace lacets lache lachee lacher laches lactation lafayette laide laique laiques laird laissa laissent
  laissera laissons laiterie laitiere laitieres laitiers lamas lambert lame lamelles lampe lampes lancement lancements landes lando landon lange langer
  langlois language languages lanieres lapierre lapis largue largues larissa larme larmes larson larue larve laser lasse lasses lateraux latin latine
  latines latins laure laurette lausanne lavait lavallee lavent lavergne lavoie lavoir leave lebel lebreton leche legendre leger legerete legue leguee
  lejeune lelievre lemme lemonde lents leur leurre leurres leurs levant levees levesque lhomme liaison liait liasse liasses liberale liberatoire liee
  liegeoise lierre lievres ligament ligaments ligne ligue ligues lille limbe limitent line liner ling lingerie linguiste linguistes linne lips liquidite
  lisette lisiere lisse lisses litres live lives livrer livres local locuteur lodge loge loing loire lone longuet longueur longueurs lopin loque
  losanges lothaire lotto louables louche louches loulous lounge lourde lourdes lucette lucienne luminaire lunette lunettes lupin lutte luttes lyceen
  lyonnaise lyonnaises mabel macadam macaire macao mace macedonien macedoniens mach macha machette machination machines macho machos macon macons macron
  macros madelin madeline madre magasine magazine magazines magdeleine magiques magnat magouille magouilles mahe maher maigre maigret maillage mailles
  maillet main mainte maintes maints maire maison maitrise malade malades malais males malette malignes maline malines malins mallet mallette mamelles
  mamere manager manche manches manchots mande mandement mandoline mandrin manette manettes mange mangeais mangee mangees manges mango maniement manille
  mann manne manosque manouche manque manquees manquer manques mans manteaux manuelle manuelles maquettes maquille maquillee marceau marcelle marcello
  marcellus march marche marcher marchera marches marcheur marcotte mare marecage marees margaret margarita marianne marie mariee marielle maries marin
  marina marinade marine marines marini marino marins marion marissa mariton marlon marmande marmotte marnes marquage marquantes marque marquent marques
  marquet marraine marrants marriage marseille marteau martiale martigny martin martina martine martinet martinez martino martins mascarade mascotte
  mascottes masquent masses masseur massue matches materielle materielles maternel maternels matignon matinale matinee matinees matins matrices matte
  maturite maude maur maura maure maurel maures mauro maury maussade mauve mayenne medecine medecines medellin mediatique medicine megere melangent
  melanie melanome melee melees melo melun menace menacees menacer menons mensuelle mensuelles mental mente ments merdique mere meritees merle merveille
  messager metairie mettes mettrait meufs meule meules meure michelle miches microns mignon mignonne mignons migraine migraines migre mikel mile miles
  milicien mill milla mille miller milles millie millot milly milne milon mince minces miner minerai minerais mineraux minerve mines minette minimale
  minister mins mirabel miron miserable mises mitaine mitch mixtes mlle moche moches modernite modique modulation module modules moelleux moeurs moins
  moire moisson moissons moite mole molette molins molle molles mollet mollets monastique monastiques monceau mondaine mondaines monet money monge
  mongoles moniteur monnier monologue monta monteur month monti monty moque moques moquette moraux morbides moreau moret morin mortelles mortier
  mortiers mortimer morveux mosaique mosaiques moselle moses mosquees motard motards motta motte mottes mouche moucher mouches moudre moue mouette
  mouettes mouillage mouille mouillees mouilles moulages moulant moult moulu mount mourant mouse moussa mousse mousser mousses mousson moustique mouton
  moutons mouture mouvant mouvoir muettes mufti mule mules mundo munro muraille mureaux muret muscat museo muses musicale musicales musique mutation
  mystique mystiques nadeau nais naisse nana nanas nando naples narcisse narine narines narration narre nash nasri nation natte nattes natura natural
  naturelle navales navette navettes nectaire negation nelle nettoient neuchatel neufchateau neufs neuville nievre niveaux noailles nobel noelle noie
  noire noires noise nommes nordiste normands notables notaire notaires notarie notation notations notes notoire notoires notons notre notres nouri
  nourries nouveaute nouvelle nouvelles novel nulles observation observe observes ogive ogives ogre ogres olivet oliviers oncles ones ongle ongles
  opaques opere operes opposee opposition orangerie oreille oreiller oreillers oreilles oreillette oreillettes orgie orgies orgue orgues origin origins
  ormesson orson oscille osciller osera oses osseux othon ouessant ouille ourse outer outreau ouvert ouverte ouverts ouvrons ovation packers pacte
  pactes paddock pagaille pages pagne pagnol paiement paien paiens paieront paillettes paint paire paires pairie palais pale palette palettes pallas
  pallier palm palma palmares palmiers panacee pancarte pancartes panda panel panier paniques panneaux pannes pans panse pantins papale paper papes
  papiers papilles paque paques paquet paquets parabole paraboles parais paraisse paralyse parano paras parce parceque parcs pardon pardonnee paree
  pareille parement parfumerie pari paria parias parier parks parlante parlement parlements parlerons parleront parmi parmis parois parque parques
  parquets parrain parraine parrains pars parsemee parsement partante partes parti partielles parties partirons partis partisan partisans partner parts
  parue parues parus parvis pasque pasquier passante passants passation passerent passerons passeront passes passeur passibles passionne passons
  passport pasta pasteur pasteurs pastiche pastille pastilles patch patchs patel paternelle paternite pathe patin patine patiner patins patissiere
  patronage patti pattinson paturage pature paule paulette paumee paupiere paupieres pavees pavel pavie payables payais payee payees payement payeront
  payes payne peage pecheurs pecho pecule pedestre pediatrie peinard peine peines peint peintre peintres peladeau pelage peluches pence penche penches
  pentecote perce perche perches perde pere peril perils perit perl permette perrine perruque perruques perse perte pertes peso pesos peste pesto
  petales petee petes peuplees phone phyllis physiologie piazza picards picole pieces piemontais pierce piete pietonnes pietre pige pigment pigments
  pignon pignons pilastres pilate pillages pillee pilotes pinard pincement pincettes pine pins pinte pintes pions pipes piquait piquent piques piqueur
  pirates pire piree pires pisses place placee places plagie plagne plaie plain plains plainte plaintes plaire plais plait planche plancher plane planes
  planet planete planetes planques plans planta plantaire plantant plantations plantent planteurs plaque plaques plaquette plastique plastiques plate
  plates platine platines plays pleure pleures pleurs pliage plie plies plombe plombee plomber plombes plonge plonges poche poches pochette pochettes
  poele poeles poeme poemes pognon poigne poignets poils poing poings pointage pointe pointeur points pointure poirier poison poisons poisse polarise
  polarite poles poliment polis polonaise pommier pommiers pompe pompes pompier pompiers ponce pondre ponty populaire population pores poreux porno
  pornos port porta porte portes portier portillon portique portons ports poses position posologie post posts potache potence potion potions poto potro
  pouce pouces poucet pouet pouille poulette poulie poulies pourpre pourpres pourrie pourries pourriez pourrir pourriture pourritures poussait poussant
  poussera poutine poutre pouvions pouvoirs pouvons pradel precaire precaires preche preches precites prefaces preferees preferes preleves prepara
  preparatifs prepas preposes pres presages presence preservation pressee pressees pressing pressions presto pretres prevenue prieur primates primer
  princeps princess pris prisee prisees prises priseur prisons probante proc proches procurer product products produira produire produis produise
  produisit profiteront projette prologue promenais promenait promenant promene prone prononce propagation propres prose protegent protegera proteine
  proteste prothese proto protons prouesses provenance provencal provencale provenir proverbe providence province provinces prude prudence prunelle
  ptain ptit ptits puante puce pucelle pues puissions pulpe pupilles pure purete purge purger purges quartz quatorze quelle quelles querelle querelles
  quiberon quite rabot racaille racailles racer rachete rachetee rachetes rachid rachida rachis raciales raclee racolage radeau radie radin radio radios
  radis radisson radius rager raille rainier raisonnee raler rales rallume rallumer rame ramena ramener ramer rames rameur ramon ramona rampe rampes
  rana randall random randonneur randy range rangement ranger ranges rapid rappeles raquette raquettes rase rasees rassurer rateau ratees rater rates
  ratio ratisser ravage ravel raven ravens ravie ravis ravoir rayee rayer rayon rayonne rayonner rayons reagisse realise realisee realisees realises
  realisme realiste realistes reamenage recadrer recette recettes rechauffe rechigne recouper recourir recouverts recouvrer recruter recto recule
  reculer recupere recuperer recurent redis refoules regine regne regresse rein reina rejette relative relatives relecture remariage remette remettez
  remettre remontage remplisse rendrais rendrons rendront rene renie renne rentable rentables rentier rentiers rentrais rentrait rentre rentrent rentrer
  rentrera rentres rentrez reparation reparations repare reparer repares reparez repars reperees reperes replonge reponses repos repousse repousses
  reproduit requete requetes resine resource ressens ressorts rest resta reste resto restos retable retablie retablis retine retranche retranches
  reveilla reveillant reveille reveillee reveillent reveiller reveilles reveillez revente reves revetue revise revises rhode riad richer rick rigby
  rince riner rios riot rioux risee risquees risques rite rites robes robot roche rochefort roches rochette rocheuse rocheux rocker rogue role roles
  rolin roll romain romains rome rookie roque rosen rosetta rosie ross rossi rosso rotation rotir rotule rotules rouage rouages rouble roubles roue
  roues rouet rougeurs rough rougis rougit roulette roulettes roulis round rousse rousseau rousses rousseur route routes routeurs routiers rouvert
  rouverte rowling ruben rubin rubrique ruche rues ruffin ruine rule rules rumba rune runes rusee ruses rustique rustiques saber sableux sablier sabre
  sabres sache saches sachs sacre sacres saens sage sages saigon saillies sain saines saintete saisisse sait salade saladier salaire salaires salam
  salee salees saleh salem salete saletes salines salinite salir salis sall salle salles sally salmon salon salons salope saluee saluer salvador salves
  samba samson samurai sandrine sands sangle sangles sangs sangsues sanguine sanguines sansa sanson sant santi saper sapin sapins sardaigne sardes
  sarrazin sarre sature sauce sauces saurai sauron saurons saut sauta saute sautes sauve sauves sauvetage savage savant savions savoir savoirs savoy
  saxon saxons scale scander scanne scans sceau sceaux scolaire scolaires scoot scott seals secretes sectaire sectaires sectes sedentaire seille seine
  sejourna sejourne selfies sellette selon sentier sentiers separation separe separees separes serbe serbes sereine serenade serment serments serpente
  serre serrure serrures seuls seum sevres shake share shooting short sick sigle since singe singer singulier singuliers sint sites sketches skoda slade
  slave slide slip smooth snake sobriquet socle socles soeur soeurs softball soirs soissons solde soldes solidaire solidite solitaire solitude sommaire
  sommes sonde songe sonic sonja sordides sotte souche souches soucis soude soudes soufflent soufflet souffleur souffre souffres souffrez souille
  soulager soumis soupers souple souples sourcils sourdes sourdine sourds sourit sournois sousse soute space spain spark sparte speak speciale speciaux
  spectrale speculer spire spitz spots stable stables stack starlette starting station steam stevie stickers stock stocks stout strabon stranger
  stressee stresser stresses style styles subisse subissons succes suce sucer suces sudistes suedoise suedoises suggeree suisse suisses suite suites
  suivrons sujette sujettes sulfure sulfureuse sulfurique sure sureleve sures surfe table tables tablette tablettes tabouret tabourets tache tacher
  taches tacle tactiles tahiti taille tailles takes tale tales tamara tanne tante tantes tantinet tapette tapisserie tapisseries tapissier tappe
  taquiner tarascon tarbes tarde tare taree tares tarse tartuffe taser tassement tasses taste tate taule taureau taureaux taxation tchat tchou
  technicite teigne televise televises telle tempe tempes tenaille tenais tendon tente terme termine terminee terminees terminer termines terminez terne
  terra terrains terrence terreux terri terrible terribles terrien terrienne terriens terrifie terrifies terry tertre testa tetue texte theater theatral
  theatrale therrien thorn tibre tiendrons tiendront tient tige tigers tignes tigre tigres times tint tires titane titres toile toilette toilettes
  tolerant tombe tombes tomes tommy toni topic topics toque torches torpille torpilles torre torride touche touchee touchees touches touchons touffe
  touffes touquet touraine tourelle tourette tournai tournais tournait tourne tournee tournees tournent tourner tournera tournes tournesol tourneur
  tournevis tournez tournier tournon tournons tours tourte tourtereaux toussaint tousse toutous toxic tracees tracer traces trachee tracker trader
  traders traduite traduites traine trainer trains traite traites trance trappe travee travees travel traversa traverse traversee traverser traverses
  traversez trepas tricheur trick trique trois trolls tronche trond troubles trouille trousses trouville trouvons truie tubes tuile tuiles turbines unit
  unitaire urbaines urban uree urgent urinaire usines utilisables vacance vacanciers vacante vacants vacation vaccine vaccinee vaccines vache vaches
  vacille vaciller vaisselle valables valais valence valencia valentine valets valette valle valley vanilla vanne varicelle variees vasque vasseur
  vegeta vegetalien vegetarienne vegetation veillant veillees veilles veine velocite ventes verbales verbe verges vergne verifies verites verlaine
  vermine verneuil verre verres vers verses vertiges vestes veufs veuille veuilles vicaire viennes vignette vignettes vilaine vilaines villette villon
  vince violes violettes virage vires visuelle vitalite vitrine vitrines vitrolles vivres vocal voire voisines voitures volage volatile voltaire
  votation votes votons votres voulu voulue voyagent voyager voyageur voyagez vraie vraies vrais vrille wales wanna watch whiskey witch witness wrap
  write yates ypres zappe zones
  `.trim().split(/\s+/),
)
