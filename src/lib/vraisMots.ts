// Les vrais mots du français (et des prénoms) qui ressemblent, à une ou deux lettres près, à un mot que l'appli connaît :
// ce ne sont pas des fautes de frappe. Sans cette liste, « Magazine » devenait « Margarine » dans les courses, « Lunettes »
// des « Lingettes », « Couches taille 4 » des « Couches caille », et « Léa malade » une sortie (« balade ») dans l'agenda.
// Tirée des 60 000 mots les plus courants (l'épreuve du 22 déc., refaite le 23 avec 3 200 articles) : ceux que la correction changeait, sous leur forme plate
// (orthographe.ts). Un mot mal tapé (« dentite », « carrote ») n'y est pas : il se corrige toujours. Quelques vrais mots n'y
// sont pas exprès, parce que dans une liste de courses ce sont des fautes : « petits poids », « pattes », « basilique ».
import { MOTS_AILLEURS } from './motsAilleurs'

export const VRAIS_MOTS: ReadonlySet<string> = new Set(
  `
  abandonnee abats abba abel able abois aboli abolis abondant abondante abondantes abondants abordons aboutissant aboutissants abreuver abri abris absente
  absentes abus abyme academia acajou accordee accordees accordons accouche accro accroissant accros accru accrus achat acheton achetons acid acide acides
  acidulee acoustique acoustiques acquiert acres acrobatique acrobatiques actes actu actus acuite adeline adhesion adieux admirateur adressee adressons
  adriatique adrienne advienne aere aeriennes affilee affilie affiliee affiliees affilies africain after aftershave agacante agace agate agathon
  agenouille agent aggrave aggravee aggravees aggraves agiles agissons agite agneaux agre agres agressee agressif agressifs agression agressions agrumes
  aidee aiden aider aidez aient aigle aiglefin aigles aigrette aigrettes aigri aigrie aigue aigues aiguille aiguiller aiguilles aile ailee ailerons
  ailettes aiment aimes ainees aines aire aisement aises aisselle aisselles ajoure ajout ajouta ajoutee ajoutees ajoutent ajouter ajoutera ajoutez
  ajoutons ajouts alarmante albanai albanais albert albertine alcoolo alembert alertes algerien algeriens aligne alignee alimentait alimentee aliments
  alison alive alle allee allegre allegue allergie alles alliance allison allon allonge allongee allongees allongent allonger allonges allons allouees
  allumage allumee allumees allument allumer allumez allure alone along alonzo alouette alouettes alourdi alpin alpins aman amanda amandier amandiers
  amandine amandines amant amante amarrage amber ambiant ambiante amboise ambre ambulance amen amenage amenagees amenager amende amendes amene amer
  america americaine americaines american americano americans amerique amers ames amiante amiel amin amiraute amis amman amont amore amour ampere amperes
  amulette amulettes amusante amusantes amusee anais analysee analysees analysent analyser analyseur analysez analysis analyste analystes ancien ancient
  ancre andalou andalous andalousie andes andre andres anes ange angel angele angeles anges angevine angie angine anglade angle angles anglet anglois
  angolais angulaire animent anisette anna annale annales anne anneau annee annees annexe annexes annuelle annuelles annule annules antenne antennes
  anticosti antienne antigene antigenes antillaise antille antilles antimites antin antirides aortique apaisement apelle apercue apero aperos apnee
  apollon appelees appelles appetits apposition apre aprem apres apte aptes aquariu aquarius aquatique arabe arabes arabique arables aragon aram arborait
  arbore arceaux archange archie archive ardent ares arete aretes argeles argens argentan argente argentee argentes argentier argentin argon argue
  argument aride arides aris arlequin arles arlette aromatique arra arracha arrangee arrangees arrangent arranger arrangera arrangeur arras arret arrete
  arretee arretees arretes arretons arrets arrondir arroser arroseur artagnan arte artisanal artisanat artisanaux arts asiles aspartame asperger asperite
  asperites aspirait aspirant aspirante aspirants aspire aspirent asse assiege assiegee assieges assignee assis assiste assistee assistes assourdissant
  assumer assure assuree assurees assurent assurer assurera assures assurez asti asticot asticots atheisme athletique atome atomique atout attachant
  attachants attendre atterre aube aubepine auberge auberges aubergiste aubert aubes auge aune aupres aura auras aure aurier auteur auteure auteures
  auteurs automate automates automatique automatiques automatisee autrice autriche auvent auvergnat auvergne avances avant aven avera avere avide avocate
  avoir avoirs avoisine avon avons avranches azteque azteques babel babies babiole babioles baccarat bache baches bacle bacterie bacterien bacteries bade
  badin badine bagarres bagel bagne baie baignait baignant baignee baignent bailleul baillon baionnette baionnettes bais baisee baiser baises baisse
  baisses baissiere baklavas balade baladent balader balades baladeur balaie balancee balances balaye balayee balcon balcons bale bali balkanique ball
  balla balladur ballet ballon ballot ballotin balls bamba banale banales banalise banana bananier banc bancaire bancs band banda bandage bandante
  bandeaux bander banque banquet banquets banquette banquettes banquier banquiere banquise barba barbade barbara barbare barbarin barbe barbeau barbecue
  barbecues barbele barbes barbie barbouze barbouzes barbu barbus barde bareme baremes barges barillet barnes baron baronne baronnie baronnies barons
  baroques barque barques barquette barrages barras barreau barreaux barree barrees barrent barrer barrett barrettes barrez barrie barrique barton base
  basee basel baser bases basin basique basque basques bass basse basses basset bassin bassins bassiste bastard bastille baston bataille batarde batavia
  bateau bateaux baties batista baton batons battante batte batteries battery battes batteuse battista battre baudin baudrier baudruche baule bautista
  bavard bavards bayard bayer bayle bayonnai bayonnais bazin beacon bearnais beaumont beauport beauvoir beaux beche begle begles beige belette belfort
  belle belles benef benignes benisse benitier benito bennet bent benton bequille bequilles beranger berceuse bergame berger bergere bergeres bergerie
  bergers berline berlines berre best bestial betement beton betons bette bettes beurette beurettes biaise bible bibles biche biches bicolore bidon bidons
  bieres bievre bifteck biftecks bigot bile bill billet billets billie billion billions billon billy binaire binaires bionique bios bipolaire biron
  biscuit bise biseau bisou bisous bisson bitch bite bizarres blade blain blais blaise blanchet blancheur blanchi blanchie blanchir blanchis blanchit
  blandine blank blanquer bled bleds blesse blessees blette bleue bleues bleute blin blind blinde blindee blindees blindes bling blink bloch block blois
  blond blondel blondie bloqueur blot blouson blousons blue blues bobine boca bodies bodin bodys boeuf boeufs boire boisee boises boisseau boisson
  boissons boit boiteuse boitiers bolets bolide bolton bomb bombee bomber bonbonne bonbonnes bonde bondes bondy bones bonis bonne bonnes bonnets bonte
  boogie boone borde bordelai bordelais bordereau bordes bore boreales borges boris borne bornes boson bosquet bosquets bossant bosse bosses boston botte
  bottes bouche boucherie boucheries bouchers bouches bouchet boucle bouclee boucles boude boue bouee bouees boues bouffant bouffe bouffees bouffes bouge
  bouges bougon bougre bouillant bouillante bouille bouilli bouillir bouilloire bouillon bouillonne bouillons bouin boul boulangerie boulangeries boulard
  bouleau bouleaux boulet boulets boulette boulimie boulin boulogne boulon boulons boulot boulots bouquin bouquins bourbon bourde bourdes bourdin bourge
  bourgoin bourguignonne bourre bourreau bourreaux bourres bourses boursier boursiers bouse bouseux bousquet boutade boute bouter boutin boutique
  boutiques bouygues boxer boyaux boycotte boyd boyle braguette brailler brain braise braises branch branchement brancher branches branchez brandao brando
  branles branlette braque braqueur braqueurs bras brasier brasil brasilia brass brasse brassee brassens brasses brasseur brasseurs braun brave braver
  breche breches bredouille bree breme brent bresse bresson brestois bret bretelle bretelles brett breuil breve breves brevete brevetee brevetes briancon
  briand bribes bric brice bride brides brief briere brigand brigands brigue brillait brillant brillante brillants brillent briller brin brins briochee
  brique briques bris brisa brise brisee brisees brises brisson brive brochant broche broches brochet brochette brock brode brodes brody broie brome
  bronche broncher bronzes brossage brosser brothers brouette brouille brouillee brouiller brouilles brouillon brouillons brousse broutille broutilles
  browning browns bruce bruin bruins bruit bruits brulante bruler brulez brume brune bruneau brunei brunel brunes brunet brunette brussel brussels
  bruxelloi bruxellois bruyante bruyere bruyeres bruyne bucco buches buchettes buffle buffles bufflonne bugne buick bulbe bull bulle bullet bulls bully
  bunch bureau bureaux burgess burin burlat burn burne burnes burns burt bush butane buteur buteurs buvette cabale cabas cable cables caca cache cachee
  cacher caches cachet cachets cachette cachettes cacique caciques cade cadeaux cadence cadences cadette cadettes cadi cadre cadres cafard cafards cafeine
  cagnes cagnotte cagoules caine caire caisse caisses caissier caissiere caisson caissons calabre calais calcine calcite calcules calderon cale calee
  caler californie californien calin calins calle calma calmar calme calmer calotte calvaire calvi cambon camille campagnard campagnards campagne
  campagnes campaign campanie campe campements camu camus canadian canado canaille canailles canal canari canarie canaries canaris candie candy canin
  canine canneberge cannele cannelloni cannet cannette canoe cantat cantines cantique canton cantona cantonal cantonale cantonales cantonne cantonnes
  cantons cape capelle capes capitaine capotes capri caprices captation capte capucin capucine capucines capucins cara carambolage caravane caravelle
  carbon carbonara carbonate carbone carbonise carcasse carcasses card cardan cardin cards care careme carence carences carene caresses carie caries
  carillon carine carle carles carleton carlotta carlton carly carme carmel carmes carne carnet carnets carney carnival carole caron carotide carpe
  carpentier carpes carr carre carree carrees carrement carrere carres carrey carrie carrosse carry carson cart carta carte cartel cartels cartes cartier
  carton cartonne cartons cartoon cartouche carvajal caser casier casiers casilla casillas casque casques casquettes cassage casse cassee cassees cassel
  casser casses cassette cassettes casseur casseurs cassez cassie cassin cassiu cassius casso cassos caste castes castillan castille castillo castillon
  catalan catalans catalina catalogne catalyse catane catch cate catin caton caune caunes causee causes causette causeur causse causses caustique caveau
  caves cebette cebettes cedes cedille cedre cedres ceint ceinture ceintures celerite celestins celle cellier cellophane cendre cendrier centaine centaure
  centieme centiemes centime centimes centre centree centrees centres centriste cents ceps ceramique ceramiques cerbere cercles cercueil cercueils
  cerealier cerealiers cerebrale cerebrales ceres cerisier cerisiers cerne cernes certes cerveau cerveaux cervelet cervelle cesare cesson cessons chad
  chain chaire chais chaise chaleur chaleurs chalon chalons chamane chambon champignon champigny champion champions chance chandelle chandelles chang
  changea changee changees changent changer changera changez chanoine chanoines chanson chansons chant chantage chantai chantais chantal chante chantes
  chanteur chantons chantre chantres chapeaux chapelier chapelle chapelles chaperon chapo char chardon charenton charette charge chargea chargee chargees
  chargent charger chargera charges chargeur chargez chariots charlot charlotte charmante charmantes charmer charmeur charnelle charnue charnues charon
  charpente charpentes charrette charrettes charron charrue charrues charte charter chartes chartreuse chasse chassee chassent chasser chasses chasseur
  chasseurs chasseuse chassez chassi chassis chataignier chataigniers chatain chatains chatillon chaton chatons chats chatte chattes chau chaude chaudron
  chaudrons chauffant chauffants chauffard chauffee chauffees chauffent chauffer chauffeur chaume chausse chaussee chausser chaussette chaussettes
  chaussure chauve chaux cheat chemise chemises chen chenal chene chenille cherches chere cheres cheri cherry chevalet chevaux chevelu chevelure cheveu
  cheveux chevreau chevreuse chevrier cheyenne chicanes chicha chichi chichis chics chie chief chient chier chiffre chiffree chiffrees chiffrer chiffres
  child chill chimere chimeres chimerique chimie chimique chimiques chimiste chin china chine chinese ching chino chinoise chinoises chinon chiotte
  chiottes chipoter chir chirurgical chirurgicale chloe chlorure choco chocolate chocolatier chocolatine chocolatines choeur choeurs chomeurs choquantes
  choque choral chorus chouchou chouette chouettes christophine chromatique chromatiques churro chypre cible ciboules ciel ciels cierge ciment ciments
  cinquante cinque cintree circe circuits cire ciree cirees cirer cirque ciseaux cisse citadine citadines citation cite citeaux citons citrique citroen
  citrouille cives civique clair claire clairs clamart clameur claque claques claquette claquettes clarinette clarisse clarte class classe classee
  classees classent classer classes classeur classics classique classiques clau claudel claudette claudie claudine claus clause clemente cliche cliches
  cligne clin clinique clins clique clisson clive clochers clochette clochettes clone clones clopes cloque clos clotaire cloud clouds cloue cloues cnes
  coache coaches coagulation coal coast coauteur coche cocher cochet cochin cochonne cochons cocon cocos cocteau code codes coen coffre coffres cogne
  coherence coherente coherentes cohue coiffe coiffee coiffees coiffer coiffes coiffure coiffures coins cole colere colette coli coliques colis coll colla
  collabo collabos collage collages collait collant collante collation collations collecte collee collees collegien collegue collegues collent coller
  collet collez collin collines collins collocation colmar coloc colocation colomb colombe colombes colombie colombier colomier colomiers colon colonies
  colonne colons color colorado colorant colorants coloree colorees colorer colores colorier colossal coltiner colton coluche columbo colza coma combe
  combes comble comblee comblement comblent combles combo combos come comeau comes comete cometes comic comics coming comique comiques comite comites
  commande commandes comme commet commets commette committee commotion communier community comp compacte compactes compagne compagnes compagnie compaore
  comparable compare comparee compares comparse compas compati compatible compatis compense compensee compenses compere comperes competents competitif
  competitifs competitive compiler compiles complete completee completees completes complex complexe complexes complexite complexites complices compliment
  complimente compliments complot comploter compo comporte comporter compos composa compose composee composees composent composer composera composes
  composez composite composites composition compost comprenne comprennes compresser compresseur compresseurs comprise comprises compta comptage comptai
  comptais compte comptees comptent comptes comptons computer comtesse concedee concedees concentra concentree concentrees concentrent concentrer
  concentrez concept concepts concerne concernes concertation concerte concertee concerter concertes concerto concertos concerts concile conciles concour
  concours concourt concouru concret concrete concrets conde condense conduite conduites conduits cone confere conferee conferencier conferent conferes
  confia confiait confiante confiants confidence confie confiee confiees confient confier confies confiez config configure configurer confine confinee
  confiner confines confins confirme confirmes conflit conflits confluence confuse confuses confusion confusions conge congele congeler congeles congenere
  congeneres conges congestion congregation congres congress conique coniques connasse connasses conne connerie conneries connes connexe connexes conque
  conques cons consecration conseille conseilles consentie conserva conservee conservees conservent conserver conservera conservez conservon conservons
  consolation consonne constable constant consternation consterne contacte contactee contacter contactes contactez contant contente contentee contenter
  conteur conteurs continua continue contourne contract contracte contre contrees contres converge convergence convers conversation converse converti
  convertis convie convies convive convives cooke coon coordonne copa cope coproduit cops copte coptes coquet coquette coquillage coquillages coquille
  coquilles coquines coral coran coranique coraniques corbeille corbiere corbieres cordeau cordee cordiale cordiales cordon cordons core coree corinne
  corne corneille corneilles cornes cornet cornette corniche corniches cornu corogne corona corp corporation corporations corporelle corpus correct
  corrects correlation correle correlee corrige corriges cors corsa corse corses corso corte cortisol corvette cosaques cosette cosmique cosmiques cosse
  costa coste costes cotation cote coteau cotee cotees cotes cotiere cotieres cotoyant cotton couchage couche couchee couchent coucher couchers couchette
  couchettes couchez coucou coucous coude coudes coudre couette couettes couille couilles couillon couillons coula coulant coule couler couleur couleurs
  couleuvre coulisses country coup coupa coupable coupe coupee couper couperet coupes coupez couple couplee couples couplet couplets coupons cour courage
  courant courante courants courbe courbes coureur coureurs courges courier couronnee couronnees couronner courre courrier courriers courroie course
  coursier coursiers courson courte courtes courtier courtiers courtine courts couru courue courut cous cousines coussins cousteau cousu cousus cout couta
  coute couter couteux couve couvent couvents couver couverte couvertes couvrant couvre couvrent couvreur covers crache cracher crade craie craignez
  craindre crains craintes crame crane cranes craquant craque craques crase crasse crasses crasseux creant creation creative cree creee creees crees creme
  creneaux creoles crepu crepus crest crete cretes creusant creuse creuses crevant crevasse crevasses creve crevee crevent creves crevette crie cries
  crime crique criques criquet criquets crise crises crisse cristal critique critiques croate croates croche croches crochet crochets croco crois croisait
  croisant croisee croisees croisent croissance croissances croissante croissantes croissent croquer croquette croqui croquis crosse crotte crottes crou
  croule croupion crous croustillante croustillantes croyable croyante croyon croyons cruche crudites cruelle cruelles cruels crunch crus cubaine cubaines
  cubs cueille cueillette cuiller cuilleree cuillerees cuir cuirasse cuirasses cuisiniere cuisinieres cuisson cuivre culasse culot culte cultes cupcake
  curacao curage cute cuves cuvette cynique cypres cyrille dalai dalle dames dance danser dansez dante danube datation date datee datees dates dauphin
  dauphins davoir debaucher debouche debouchent deboucher debouches debouler debranche deceleration decerner decevant decevants dechaine dechaines
  decharge decharger decharges deche declaration declarations declasse declasses decocher decoder decoller decoloration decomposee deconfiture deconner
  decoratif decoratifs decorative decoratives decoree decorees decorer decortique decortiquer decoudre decoule decouler decoupe decoupee decoupees
  decoupent decoupes decouvert decouverts decouvre decroissance decroissant defaire defilant defile defiles deformation deformations defouler degagees
  degenerent degouter dejeune dejeuners dejouer delaissant delicieuse delicieuses delle delon demandes demaquiller demarrage demasque demele demeles
  demenage demenager dement demente demeurant demeurer demie demoniaque demoniaques denature denigrement denis denise dennis denouer dense densement
  densite dent dentelle dentelles dentier dentifrices denys depeches deplaire deplorant deportation deportations deposition deprimante deraille derangee
  deranger derogation derogations derouler deroules derouter desert deserte deserts desktop desolant desperados desquels desseins desserte dessertes
  desservant desservis dessins destine destines detachants detachent detaillant detaille detailles detartrant detenant detendre deteste detonation
  detonations detruite detruites dette dettes deutsche deux deuxieme developpe developpes devenant deville devinette devisage devorant devouer diabolo
  didot dieu diffuse diffusee diffusees diffusent diffuser diffusera diffuses diffusez diffusion diffusions digue digues dilatees dine dinner diode diodes
  dion dios dirigees discutes disette dison disons disputes dissert dites dits dixon docteure doctrine doing doit dolce dolls domaine domaines dommage
  dommages dompteur donat donataire donateur donneuse dont donut dorian dorsale dorsales doses dotation dotes doubleur douces doucet douche doucher
  douches doudou doudoune doue douee douille douilles douleur douleurs doute douter douteux douton doutons douzaine douze doyenne drago drague dragues
  draine dramatique dramatiques drape draps drastique drastiques dresse dressee dressees dressent dressing dreux drian droiture drome dube ducasse duce
  duchesne dujardin dura duran duras durban dure duree durees dures durocher dynastique early eaton eboueur eboueurs ecaille ecailles ecarlate ecarte
  ecartee ecartees ecartes echange echangee echanger echangeur echangeurs echarpe echarpes echasse echasses echauffe echauffer echelon echelons eclairci
  eclaire eclairee eclairees eclairer eclaires eclectique ecoliers economic economics economie economies economise economy ecope ecorcher ecosse ecoule
  ecouler ecourter ecoute ecoutee ecoutees ecoutent ecouter ecoutera ecoutes ecoutez ecreme ecrevisse ecriture edge edifiant edifie edifies edile ediles
  effacee effacees effigie effigies effusion eglise eglises egoistes egorge eine einer elaine elastique electricite electronique element elementaire
  elementaires elements elephant elle elles elon emaux emballage emballee emballent emballer embellie embrasse embuches embuscade embuscades emerveille
  emerveillee emerveiller emerveilles eminence emmena emmenage emmenager empeches empiler emplette emplettes empressa empresse empresses emulateur
  emulation encaisse encan encense enchaine enchainement enchaines enchere encheres encombre encore encornet encourent endiable endosser enfantine
  enfantines enfle enfoires enivre enneigement ennis enracine enracinement enrobe enrobes enrole enroles entaille entailles entasse entasses entendre
  enter enterre enterree enterrees enterres entiere entieres entiers entite entites entoure entoures entracte entraille entrailles entrainaient entrainent
  entraineront entrait entrant entrants entraver entre entrecoupe entree entrees entrepose entreposes entrepot entrepots entrer entres entretenu
  entretient entretuer enumere enumeres enveloppee envelopper envier envisage envolee envolees envoyee envoyees eolienne eoliennes epaisse epaisses
  epaisseur epaissir epaissit epate epauler epave epeler eperon eperons epicea epicee epicees epicier epiciers epier epinard epines epinette epingler
  epingles epique epiques epluche eplucher eponger epouses epoux epuisees epuises epuree epurees equateur equation equide equides eradique eres erick erre
  errone erronee erronees errones escadron escadrons escalade escalader escale escalope escapade escapades escape escargot escarpe esclave escorte
  escortes escouade eskimo espagne espanol espanyol esperes esport espresso esquisse esquisses essaie essart essarts essentiel essentielles essentiels
  essouffle essuye estelle estival estivale etables etablies etablis etageres etales etamines etanches etatique etatiques eteindre eteint etendait etendit
  etendre eternelle eternite ethnique ethnographie etiquetage etiquete etiqueter etiquetes etiquette etirable etire etoilee etole etonnes etouffes
  etranger etrangle etre etrique etude eustache eveille eveiller eveilles evenement evenements evier evince evocateur evoque evra exageres exchange
  excitation excroissance exercait exile exiler exiles exotique exotiques expedition expresse expressif expresso extraire extraite extraites eyrolles
  fable fables fabre fabrique face faces facette fache fachee facher faches facheuse facheuses facie facies facon facons fades faille failles fais faisai
  faisais faisant faisiez faisions faison faisons faisselles faite faites faits fajita falafel falaises fallon falsifie falsifies famine famines fane
  fange fans farage farc farci farcie farcies farcis fardeaux farfelue farfelues farid farouches fascination fascine fascines fasse fasses fassions
  fatigues fauches faucille faune faure faussee faute fautes fauteur fauteurs feat feature features federaliste feerique fees feint felice felicite
  felicitent feliciter felicites felicity femelle femelles fendre fendue fenetre fenetres fente fenton ferais fermant ferme fermee fermees ferment
  fermenter fermer fermete fermiere fermiers ferre ferrie ferrier ferriere ferries ferte ferule fervent fervente fervents fessiers festive festives feter
  fetes fetiches feuillage feuillages feuille feuilles feuillet feuilletee feuilleter feuilleton feuilletons feuillets feuillus feutree ficele fiche
  fiches fiere fieres fievre fievres fige figee figees figes figure figures filantes filature filatures file filent filer filez filieres filles fillette
  fillettes filleul filleule filme filment filon filons filou filous filtrage filtrant finance financee financees financer finances financeur financeurs
  financial financiere financieres finement fines finger fini finie finies finirent finis finish finnois fins fion fitch fitness fixe fixes flacon flacons
  flamande flamandes flamant flamants flambe flambeau flamber flanc flancs flandres flaque flaques flatterie flatteur flatteurs flemme fleure fleuret
  fleuri fleuries fleuris fleuriste fleurons fleurus fleury flocon flottait flottant flottants flotte flottent flottes flou flour flous flush focal foire
  foires foireux folie folies folio folle folles fomente fomenter fonce fonda fondait fondante fonde fondee fondent fondes fondre fondu fondus fons font
  fontaine fontaines fontana fonte fontenay fonts food foods forages foraine force forces forer forest foresterie forestier forestiers forex forez forge
  forges forget forme forment formes fouche foudre foudres fouet fouets fouette fougeres fouillee foulard foulards found fouquet fourbe fourbes fourgons
  fourier fourmi fourmis fourneau fourneaux fourni fournier fournies fournis fourniture fourrage fourrages fourre fourreau fourree fourrer fourres
  fourrures foutaise foutaises foute foutrai foutrais foutre fracasse fracture fragiles fraisse francai francais france frances francine francise
  francoise frange franges frangin frangins frankfurt frans frappa frappe frappees fraser frasques fraternelle fraternite frazier freine fret friche
  friches friend friends fries frime fringues frire frisbee frisquet frissons fritz froideur froissee froisser fromager frottant frousse fruitier
  fruitiers frustre frustres fugue fugues fuit fuite fuites fument fund funds funeste funestes fuseau fuseaux fusee fusilles fusion fusions fute gabelle
  gabon gache gachee gacher gachette gachi gachis gaelle gaie gaies gaillarde gainage gaine gaines gaite galante galantes galeres galeries galets galle
  gallon gallons galon galons gama games gametes gamma gamme gammes gange gangs gant garante garantie garanties garantir garce garces garde gardiens
  gardiner gardiste gardon gardons gariguette garner garnisons garrett gars gatee gates gatineau gauche gauches gaules gavage gave gavent gazelle gazelles
  gazette gaziere geant geants gele geler geles gemme gemmes gencive gencives gendre gendron genee generale generalise generalisee generalisees
  generaliser generalises generalite generalites generant genere geneve gentille gentilles gentilly geoliers george gerable gerance gerante gerbe gerbes
  gere geree gerees geres germaine germains germe germes ghana giant giants gilet gilets gilles gillette ginette giraumon girofle girolle gites givre
  glacee glacees glacer glaciaire glaciaires glaciale glacier glaciere glaciers glacis glacon glaise glane glas glass glaucome glee glisse glisses
  gobelins goelette going gombos gome gomes gommer gommes gones gonzo gordon gore gorge gorgee gorges gorilla gorille gorilles gosier gotta gouffres
  goulet gourmand gourmande gourmandes gourmandise gourmet gousse gousses goute goutez grace graces gradins graisser graisseux gram graminees gran granby
  grand grande grandes grandisse grange granger granges grant granulat granulats granville graphe grappe grappes grass gratien gratis grattage grattant
  gratte grattent grattes grave graver graveurs graviers gravures grece greco grenache grenadier grenadiers grenadine grenelle grenier greniers grenouille
  grenouilles gressin grevistes griffes griffin griffon grill grilladin grillage grillages grille grillee grillees griller grilles grimes grimpeur
  griottes grippe grisaille grison grognon gronde gross grosse grosses grossier grossiers grossis grossiste grosso grottes grouille grues guenievre
  guerande guerisons guette guetter guichets guillon guirlande guirlandes guitar guitares habilles hachette hackers haies haillon haillons hair hall
  hallal halle hamburgers hanche hanches handi hanna hannibal happe haram haricot hariri harpe haussant hausse hausser hausses haute hautes hauteur
  hauteurs hava havane havas hectare hedge heine herb herbie herbiers here heretique heretiques herge hermes hermetique heroes heroine heroines herpes
  herse herve hetre hirsch hoche holden hollandais home homeopathique hommage hommages homologue honey honor honorant honoree honorees honorent honorer
  honteuse honteuses hopitaux horaire horaires horde hordes horse hospital hotes hotte houda houde houille houillere houilleres houilles houlette houleuse
  houleux hours house housse housses houx howard huguette huiles huileux hulot humidite humus hurle husson hydratant hygienique iberique iceberg icones
  iconique identite ides idiot idiots igloo ignace ignare ignares illettre illettres illusion illusions imaginees imagines imbert immeubles implante
  implantes imposee imposition impriment imprimeur inchange incision inclusion inclusions incolore incomplet incomplete incompletes incomplets incursion
  incursions inde indes index indie indienne indiennes individu individus indre industriels inegal inegale ines infant infante inference infiltre
  infiltres infime infimes infirme infirmer infirmerie infirmes infirmite informer infusions inge inique initiee initiees innocent inondable insoluble
  inspirateur instantane instaurant insucce insucces integrale integrales integrant integre integree integrer integres intimide intimides intimite into
  intox intrusion intrusions inuit inutile inutiles inutilisable inutilisables invasion invasions ionique ioniques irais irakienne irakiennes iranienne
  iraniennes irlande ironique irreelle isabelle isole isolee isolees isoles italien italiens ivre ivres ixelle ixelles jacquet jadis jamel james jane
  janis japonais jaque jaques jardim jardiner jardins jarre jarres jarvi jarvis jaser jatte jauge jaunisse jaure jaures jeuner jeunesse jeunet jockey
  joelle joker joliette jones jorge josette josue jouable jouables joue jouee jouees jouent jouer joues jouez jouir jouissant jouit journ journaleux
  journaux joute joutes jouve joyeux judeo julien juliette jullien jumelle jumelles june juree kakis karate karine karite keita keufs king kings kiosques
  kitsch kleenex klein knack kris labor laboratory lace lacets lache lachee lacher laches lactation lactee lactique lafayette lagrange laide laine laique
  laiques laird laissa laissee laissees laissent laisser laissera laissez laissons laiterie laitiere laitieres laitiers lalande lamas lambert lame
  lamelles lampe lampes lance lancee lancees lancement lancements lances lanceur lanceurs lancon lancons lande landes lando landon lane lang lange langer
  langlois langoureux langoustine language languages languette langueur laniere lanieres lapierre lapine lapis large larges largeur largeurs largue
  largues larissa larme larmes larousse larron larson larue larve laser lassalle lasse lasser lasses late lateraux latin latine latines latins latitude
  latte lattes laure laurette lausanne lavait lavallee lavee lavent lavergne lavez lavoie lavoir laye leave lebel lebreton leche lecteur lecteurs legendre
  leger legerete legue leguee leguer lejeune lelievre lemme lemonde lenteur lenteurs lents leroux letale letales letchi letchis leur leurre leurres leurs
  levai levais levait levant levees lever levesque levre levres levrette levrier levriers lhomme liaison liait liane liasse liasses libanaise libanaises
  libelle libelles liberale liberatoire libre libres licorne licornes liee liegeoise lierre lieue lieues lievres ligament ligaments light ligne lignee
  ligue ligues lille limbe limes limitent limpide limpides line liner lines ling linge lingerie linges linguiste linguistes linne lipide lipides lips
  liquid liquidite liquidites lire lires lisette lisiere lison lisons lisse lisses lisseur litre litres live lives livra livree livrees livrer livres
  livret livrets livrez livron livrons local location locations locaux locuteur locuteurs locution locutions lodge loge loger loing loire loiseau lone
  longe longeant longue longues longuet longueur longueurs lopin loque lorde losanges loss lothaire lotto lotus louables louche louches louis loukoum
  loulous lounge lourde lourdes louvre loyal loyale loyer lubrique lucette lucienne luminaire lumineuse lunaire lunaires lunch lunette lunettes lupin
  lutte luttes lutteur lutteurs lyceen lychee lychees lynch lyonnaise lyonnaises mabel macadam macaire macao macaroni mace macedonien macedoniens mach
  macha machette machettes machin machination machine machines machins macho machos macon macons macro macron macros macs madame madelin madeline madere
  madison madre mafieuse magasin magasine magasiner magasines magasins magazine magazines magdeleine mage maggie magiques magnat magne magnum magouille
  magouilles mahe maher maigre maigret maillage maille mailles maillet maillon maillons main mainte maintes maints maire mairesse maison maitrise maizena
  makrouts malabar malade malades maladie maladies malais males malette malienne maliennes malignes malin maline malines malins mallet mallette malte
  maman mamba mamelles mamere mamie manager managers manche manches manchot manchots mandant mandarines mande mandement mandoline mandrin manege manette
  manettes manga mange mangeais mangee mangees mangeon mangeons manger manges mangez mango mania maniant maniaque manie maniement manier manies manif
  manifs manille manip mann manne manosque manouche manque manquees manquer manques manquon manquons mans manson mante manteau manteaux mantes manuelle
  manuelles maquettes maquille maquillee maracudja maracuja maraudeur maraudeurs marbre marceau marcelle marcello marcellus march marcha marche marcher
  marchera marches marcheur marcheurs marchon marchons marcotte marde mare marecage marees margaret margarita marge marginale marginales marguerite
  mariage mariages marianne marie mariee marielle maries mariette marignane marin marina marinade marine marines marini marino marins marion marissa
  mariton marlon marmande marmite marmites marmotte marmottes marnes marocaine marocaines marquage marquantes marque marquee marquees marquent marquer
  marquera marques marquet marquette marqueur marquez marraine marraines marrante marrantes marrants marriage marseillais marseille marshmallow
  marshmallows marteau martiale martiaux martigny martin martina martine martineau martinet martinez martino martins mascarade mascotte mascottes mason
  masquee masquees masquent masquer massacre massacres massage massages masse masses masseur masseuse masson massue match matches matchs mateo mater
  materielle materielles maternel maternels maternise matez matiere matieres matignon matinale matinales matine matinee matinees matins matrices matte
  maturite maude maur maura maure maurel maures mauro maury maussade mauve maux mayenne mayer mayotte mean means medecine medecines medellin median
  mediane medians mediatique medicalement medicamenteux medicine mefiant mefiants megere meilleure meilleures melangee melangees melangent melanger
  melangeur melangez melanie melanine melanome melant melee melees melissa melle melo melun menacant menacants menace menacees menacer menaces menaient
  menant mendiant meninge meninges menons menstruel mensuelle mensuelles mental mentant mente mention mentions mentor ments meprise meprises mercurochrome
  merdique mere meres meritees merle merles merlin merveille merveilles merveilleuse merveilleuses mesange message messager messagers messages messin
  messins mestre metairie metaux metisse metissee metisses metrique metro mette mettes mettrait mettre meublee meubler meufs meule meules meure meurtre
  meurtres mexicain miche michelle miches micron microns mielleux mignon mignonne mignons migraine migraines migre mikel milanai milanais mile miles
  milice milicien mill milla mille miller milles millie millot mills milly milne milon mime mimes minage mince minces mine miner minerai minerais mineral
  mineraux minerve mines minette minettes minimale minister mins minute mirabel mirage mirages mireille miro miron miserable mises mitaine mitaines mitch
  mixtes mlle mobile mobiles moche moches model modele modeles modeliser modem moderer modernite modique modulation module moduler modules moelleux moeurs
  moin moindre moindres moins moire moise moisson moissons moite mole molette molins molle molles mollet mollets monastere monastique monastiques monceau
  monceaux mondaine mondaines monet money monge mongoles moniale moniales monique moniteur monnet monnier monologue monstre monstres monta montage
  montages montagneux montaigne montana montant montante monte monter monteur month monti montigny montmagny monty moque moques moquette moqueur moqueurs
  moraine morale morales moraux morbides mordue more moreau morelle moret moretti morgue morin morne morse morte mortelle mortelles mortes mortier
  mortiers mortimer morton morty morve morveux mosaique mosaiques moselle moses mosquee mosquees motard motards motion motions motta motte mottes mouche
  moucher mouches mouchoir moudre moue mouette mouettes mouillage mouille mouillee mouillees mouiller mouilles mouise moulages moulant moulin moult moulu
  moulure mount mourant mouscron mouse moussa mousse mousser mousses mousson moustique mouton moutons mouture mouvant mouvoir much muer muet muets muettes
  muffin mufti mule mules mulot multicolores multiplie multipliee multipliees multiplies munch mundo muni munich munis munro muraille mural mureaux mures
  muret muscat museler museo muses musicale musicales musique mutation myriade mystique mystiques nadal nadeau nage nais naisse nana nanas nando nanti
  naple naples napolitaine napolitains narcisse narine narines narration narre nasa nasale nash nashis nasri nasse natal nation natte nattes natura
  natural naturelle naval navales navette navettes navire nectaire negation neiger nelle nerveuse nerveuses nettoient neuchatel neufchateau neufs neutre
  neutres neuville neville niche niches nicoi nicois nicosie nicotine nievre nigerienne nique niques nitrate nitrates nitrique niveaux nivelle noaille
  noailles nobel noelle noie noire noires noise noisetier nomade nommes nonce noranda nordiste normale norman normand normandie normands norvegien
  norvegiens notables notaire notaires notarie notation notations notes notion notions notoire notoires notons notre notres nouri nourries nouveaute
  nouvelle nouvelles novel nuisette nulle nulles nutritionnel nutritionnels oasis observation observe observes odieux oeillet oeillets oeuvre ogive ogives
  ogre ogres olivet oliviers once oncles onde ones ongle ongles opaques opere operes operette opposee opposition oppresse option options optique optiques
  orage orangee oranger orangerie orangers ordonnance oreille oreiller oreillers oreilles oreillette oreillettes oreillon oreillons orgie orgies orgue
  orgues oriental orientale orientant origin original origins orion orleanai orleanais ormesson orne ornes orson oscille osciller osera oses osier osseux
  othon ouate ouessant ouille ourse oussama outer outre outreau ouvert ouverte ouverts ouverture ouvertures ouvrez ouvrons ovation ovide oxygene packers
  pacotille pacte pactes paddock pagaille pages pagne pagnol paiement paien paiens paieront paillette paillettes paint paire paires pairie palai palais
  pale palette palettes palier paliers pallas pallier palm palma palmares palmiers panacee pancarte pancartes panda panel panier paniquer paniques
  panneaux pannes pans panse panser pantins panzer paon papale paper papes papiers papille papilles papineau paque paques paquet paquets parabole
  paraboles parai parais paraisse paraitre paralyse parano paras parce parceque parcs pardon pardonnee paree pareille parement parements parfaire parfume
  parfumee parfumees parfumer parfumerie parfumes parfums pari paria parias parier parion parions parite parks parlante parlement parlements parleron
  parlerons parleront parlion parlions parmi parmis parois parque parques parquets parrain parraine parrains pars parsemee parsement partante partes parti
  partielles parties partiron partirons partis partisan partisans partner parton partons parts parue parues parus parution parutions parvis pasque
  pasquier passable passage passager passages passante passants passation passe passerent passeron passerons passeront passes passeur passeurs passibles
  passionne passons passport past pasta pasteur pasteurs pastiche pastille pastilles patates patch patchs patel paternelle paternite pathe patin patine
  patiner patins patissiere patit patronage patti pattinson paturage pature paule paulette pauline paumee paupiere paupieres pavane pavees pavel pavement
  pavie pavillon pavillons payables payai payais payee payees payement payer payeront payes payne payot paysanne peage pean pearl peaux pecher pecheurs
  pecho peck pecresse pecule pedestre pediatrie pedigree pedoncule peignent peillon peinard peindre peine peines peint peinte peintes peintre peintres
  peladeau pelage pelee peler peluches penalise penalises pence penche penches pendant pendants pendre pendu peniche peniches pensant pensants pentecote
  perce percee percees perces perche perchee perches percu percue percues percus percute perd perde perdrai perdrais perdrait perds perdue pere peres
  peril perilleuse perilleuses perils perimee perimees periple perit perl perle perles permette permise permises perou perouse perrine perruche perruque
  perruques persan persans perse persique persiste perte pertes perverse perverses pesanteur peso pesos peste pestes pesto petales petasse petasses petee
  petes peuplees pharmacie phone phonique phyllis physiologie physiologiste piaule piazza picards picole picture pictures pieces piegee pieger piemontais
  pierce pierre pierres piete pietonnes pietre pige pigment pigments pignon pignons pilastres pilate pillages pille pillee pillees pilot pilotes pilou
  pimenter pinard pincee pincees pincement pincette pincettes pine pino pinot pins pinte pintes pioche pioches pion pions pipeau piper pipes piquait
  piquant piquants piquee piquent piquer piques piquet piquets piqueur piqure piqures pirates pire piree pires pissent pisses pitas pitaya piton pitre
  pivot placage place placee places placon plage plagie plagne plaie plaies plain plaine plaines plains plainte plaintes plaire plais plait planche
  plancher plane planer planes planet planete planetes planeur planquer planques plans plant planta plantain plantaire plantait plantant plantations
  plantee plantees plantent planter plantes planteurs plantez plants plaque plaques plaquette plaquettes plastique plastiques plate plateaux plates
  platine platines platre player plays pleine pleure pleures pleuron pleurons pleurote pleurs pliage plie pliee pliees plier plies pliez pline plombe
  plombee plomber plombes plon plonge plonges plongeur plongeurs pluie pluies poche poches pochette pochettes pochoir poele poeles poeme poemes poete
  poetes pognon poigne poignets poils poincon poincons poing poings pointage pointe pointeur pointeurs points pointue pointues pointure pointures poirier
  poison poisons poisse poissons poker polarise polarite poles polie polies poliment polis polluant polluants polluee polluees polluent polonaise pommette
  pommettes pommier pommiers pompe pompes pompier pompiers ponce pondre pondu ponta ponton pontons ponty populaire population porche pores poreuse poreux
  porno pornos port porta porte portes porteuse porteuses portier portiers portillon portique portons ports posement poses position positions posologie
  post postale posts potache potence potes potin potins potion potions potirons poto potro pouce pouces poucet poudlard pouet pouille poul poulain poulets
  poulette poulie poulies poulin pouls pourpre pourpres pourrie pourries pourriez pourrion pourrions pourrir pourriture pourritures poussait poussant
  poussee poussees pousser poussera pousseront poussez poutine poutre pouvions pouvoirs pouvons pradel prairie prairies pratique pratiques precaire
  precaires preche preches precieuse precieuses precites prefaces preferee preferees preferes preleves premier preneuse prepara preparatifs prepas
  preposes pres presages presence preservation presse pressee pressees pressing pression pressions presto pretres prevente prevenue prieur primaire
  primaires primates primer prince princeps princess print prion prions pris prisee prisees prises priseur prisons probante proc proche proches procurer
  product products produira produire produis produise produisit produite produites profit profiteront profits projette prologue promenais promenait
  promenant promene prone prononce propagation propagee propane propre propres prose prost prot protegee protegent proteger protegera protegez proteine
  proteique proteste prothese proto protons prouesse prouesses provenance provencal provencale provenir proverbe providence provienne province provinces
  prude prudence prunelle ptain ptit ptite ptits puante puantes puanteur puce pucelle pues puission puissions pulp pulpe pulse punie punies pupilles pure
  pures purete purge purger purges putin quai quais quarante quarto quartz quatorze quelle quelles quelque quelques querelle querelles ques quete quetes
  quiberon quiet quil quils quite rabot racaille racailles racer rachete rachetee rachetes rachid rachida rachis raciales racing raclee racolage radeau
  radeaux radie radin radio radios radis radisson radius raffinee rager raide raides raille railler rainier raisonnee rajoute rajouter rajoutes rajoutez
  raler rales rallonger rallume rallumer ramassage ramasse ramasses rame ramena ramene ramener ramenes ramer rames rameur ramon ramona rampe rampes rana
  randall random randonneur randy rang range rangement ranger ranges rangs rapid rappeles raquette raquettes rarete rase rasees rassasie rassi rassis
  rassurer rateau ratees rater rates raticide ratio ratisser raton ratte ravage ravel raven ravens ravie ravies ravis ravoir rayee rayer rayon rayonne
  rayonner rayons reagisse realise realisee realisees realises realisme realiste realistes reamenage rebelle rebelles recadrer recette recettes rechange
  rechauffe rechigne recoupe recouper recourir recouvert recouverts recouvrer recreatif recruter recruteur recruteurs recto recule reculer recupere
  recuperer recurent recuser redis reducteur reduit reduits refoules regal regale regie regies regine reglee reglees regler reglez reglo regne regnes
  regresse regrette regule rehaussee rein reina reinvente reis rejette relative relatives relecture reli religieuses religieux relis remariage remballe
  remballer remette remettez remettre remi remis remodeler remontage remplisse rend rendant rende rendrais rendre rendrons rendront rends rene renie renne
  renouveau rentable rentables rentier rentiers rentrais rentrait rentre rentrent rentrer rentrera rentres rentrez reouverture reparation reparations
  repare reparee reparees reparer repares reparez reparle repars reparte repeche repeches reperee reperees reperes replonge reponde repondes reponses
  repos repousse repousses reprise reprises reproduit reproduits requete requetes requi requis resille resine resource respirateur ressens ressente
  ressorts rest resta reste resto restos retable retablie retablies retablis retine retranche retranches reussie reussies reveilla reveillant reveille
  reveillee reveillent reveiller reveilles reveillez revelant revente reves revetement revetements revetue revise revises rhode rhume rhumes riad ricain
  riche richer riches richesse rick rider riders ries rigby rigole rigoles rime rimes rince rinceaux riner ringo rios riot rioux ripoux rire rires risee
  risque risquees risques rite rites rituelle rituelles rive rives robes robot robotique rocaille roche rochefort rochelle roches rochet rochette rocheuse
  rocheux rocker rode roger rogne rogner rogue role roles rolin roll romain romains roman romande romane romantique romantiques rome rondelle rondelles
  rondes rongee rongeur rongeurs ronronne rookie roque roquettes roseaux rosee rosen rosetta rosie ross rossa rossi rosso rotation roti rotie roties rotir
  rotis rotule rotules rouage rouages rouble roubles roue roues rouet rougeole rougeurs rough rougis rougit rouillee rouiller roulant roulants rouleau
  roulee roulees rouler roulette roulettes roulez rouli roulis roulotte roumain roumaine roumaines roumains roumanie round rounds rousse rousseau roussel
  rousses rousset rousseur routard route routes routeur routeurs routiers rouvert rouverte rouvre rowling royan ruben rubin rubrique ruche rude rudes
  ruelle ruelles rues ruffin ruine rule rules rumba rune runes rurale rusee ruses russel russo rustique rustiques sabatier saber sableux sablier sabre
  sabres sache sachent saches sachez sachon sachons sachs sacra sacre sacres saens sage sages saharien saignee saigon saillies sain saines saintete
  saisisse sait salade salades saladier saladin salaire salaires salam salarie salariee salariees salaries sale salee salees saleh salem sales salete
  saletes salicornes salin salines salinite salir salis salit sall salle salles sally salmon salon salons salope salt salua saluee saluer salvador salves
  samba sambre samosa samosas samoussa samson samurai sander sanders sandra sandrine sandro sands sandwiche sandwiches sangle sangles sangs sangsues
  sanguin sanguine sanguines sanguins sansa sanson sant santal santi saone saper sapeur sapin sapins sardaigne sarde sardes sarin sarrazin sarre sartre
  sasha sata satan satiete sature saturee saturees sauce sauces sault saupiquet saurai saurin sauron saurons saut sauta saute sauter sautes sauteuse
  sautez sauve sauvee sauvees sauves sauvetage sauvette savage savant savante savantes savants savent savions savoir savoirs savonneuse savoy saxon saxons
  scale scander scanne scans sceau sceaux scelle scelles scene scenes sciatique scolaire scolaires scoot scope score scores scorsese scotche scott seals
  sechage seche seches seconde secondes secouer secretes sectaire sectaires sectes sedentaire seducteur seiches seille seine sejourna sejourne selfies
  selle selles sellette selon semblant semblants semble sembles seme semee semences semes semis sensible sentier sentiers separation separe separee
  separees separes sequelle sequelles serbe serbes sereine serenade serieuse serieuses seringue seringues serment serments serpente serrant serre serres
  serrure serrures serveuse serveuses serviette seuls seum seville sevres sexuelle sexuelles shake shaker share shells shooting short sick sigle signal
  silicone since singe singer singulier singuliers sint sion sites sketches skoda slade slate slave slide slip smooth snake sobre sobres sobriete
  sobriquet societal societale society socle socles soeur soeurs softball soirs soissons solde soldes solid solidaire solidite solitaire solitude solvable
  solvant solvants sommaire sommes sonde sondes songe songer sonic sonja sonnet sonnette sonnettes sonore sorciere sordides sort sorte sorti sortie
  sorties sortiron sortirons sortis sorton sortons sosie sotte souche souches souchon soucis soude soudee soudees souder soudes souffla soufflent soufflet
  soufflets souffleur souffre souffres souffrez souille soul soulager souls soumis souper soupers souple souples sourcils sourde sourdes sourdine sourds
  souriciere sourit sournois sousa sousse soute space spaghettis spain spark sparte speak spec speciale speciales speciaux spectral spectrale specule
  speculer spin spiral spire spitz spock spot spots stabilise stable stables stack starlette starting station statique stay steam sterile steriles
  steriliser sterilite stevie stickers stock stocks stone stones stout strabon stranger stressee stresser stresses style styles subisse subisson subissons
  succes success suce sucer suces sucree sucrees sucrettes sucriere sudistes suedoise suedoises suggere suggeree suggerees suggeres suinte suisse suisses
  suissesse suite suites suivrons sujette sujettes sulfure sulfureuse sulfurique sundance sunday sunrise super supprime sure sureleve sures surfe
  surligneur surligneurs surpasse surpri surpris surprit tabac table tabler tables tablette tablettes tabouret tabourets tache tachee tacher taches tacle
  tactiles tagliatelle tahiti taie taies taille taillee taillent tailler tailles tailleur tailleurs tain taire tais taise takes tale tales tamara tami
  tamis tampon tamponne tangelo tanne tannerie tanneries tannique tante tantes tantinet tapa tapai tapais tapas tape tapee tapes tapette tapettes tapie
  tapisserie tapisseries tapissier tappe taquiner tarascon tarbe tarbes tarde tare taree tares tarot tarse tartiflette tartinable tartre tartuffe taser
  tassement tasser tasses taste tate tati tatie taule taureau taureaux taxation taxi taxis tchat tchou technicite teigne teindre teinte teintee teintees
  teintes teinturier televise televises telle telles tempe tempes temporal tenaille tenais tenancier tendant tende tender tendon tendue tente tenture
  tentures terme termine terminee terminees terminer termines terminez terne terra terrains terre terrence terres terreux terri terrible terribles terrien
  terrienne terriens terrifie terrifies terry tertre testa testeur testeurs teter tetue texte textile textiles texture textures theater theatral theatrale
  therme thermes therrien thorn thriller thrombose tibre tiendrez tiendrons tiendront tient tier tige tigers tignes tigre tigres timbre timbree times tint
  tique tiques tirade tirades tirage tirages tiraille tiree tirer tires tiret tirez tisanes tison tisse tisses tissu titane titres toile toilettage
  toilette toilettes toiture toitures tolerant tolle tombale tombales tombe tombes tombon tombons tome tomes tommy tondre toni topic topics topique toque
  torche torches tordue tori tornade tornades torpille torpiller torpilles torre torride torse torses tort tortiller torts tortueux torture torturee
  torturer tortures touche touchee touchees touches touchon touchons touffe touffes touquet touraine tourelle tourelles tourette tournai tournais tournait
  tourne tournee tournees tournent tourner tournera tournes tournesol tournesols tourneur tournevis tournez tourni tournier tournis tournoi tournois
  tournon tournons tours tourte tourtereaux toussaint tousse toute toutous toxic toxique toxiques tracasse tracee tracees tracer traces trachee tracker
  trader traders traduit traduite traduites traduits trafique tragique tragiques traine trainee trainer traines trains traire traite traites traitre
  traitres trance transfert transparent transpire transporte transportee transporter transportes transpose trappe traqueur travee travees travel traversa
  traverse traversee traverser traverses traversez treille treilli treillis trempette trepas tresor tresse tresses triade triades triage trice tricheur
  trick trie tries tringle trip triple tripler triples triplex trips trique trognon trois trolls trombe trombes trombone tromperie tromperies trompeuse
  trompeuses trompon trompons tronche tronches trond tropicale tropicales tropicaux tropique troque troubles trouille troupeaux trousse trousses trouville
  trouvons truc truie tubes tueur tueurs tuile tuiles tulle tumeur tumeurs tunique tuniques tupperwares turbines turbo turco turgot turin tuteur typique
  typiques ultra union unit unitaire urbaines urban uree urgent urinaire usager usines utilisable utilisables utopique vacance vacanciers vacante vacants
  vacation vaccine vaccinee vaccines vache vacher vaches vacille vaciller vaisselle valables valais valence valencia valentine valets valette valeur valle
  valley vallon vallonne vallons valse valut vanier vanilla vanne varicelle variees variete varietes vaseux vasque vasseur vaste vastes vegeta vegetalien
  vegetarienne vegetation veillant veillee veillees veiller veilles veilleur veilleurs veine veines veineuse velocite vendant vende vendeen vendeens
  vendeuse vendeuses vendez vendront vendue ventes ventiler vepre vepres verbales verbe verbes verde verge verges vergne verifiant verifies verite verites
  verlaine verlan vermine vermines vermont verne verneuil verra verras verre verres verrez verrier verriere verrieres verriez verron verrons verrue
  verrues vers versa verse versement versements verses verte vertement vertes vertiges verve veste vestes veufs veuille veuilles vibre vicaire vicaires
  vichy victime victimes videe video vider vieille vieilles vieillesse vielle vielles viennes viennoise viennoiserie vient vigie vignette vignettes
  vilaine vilaines ville villes villette villon vince vine violee violees violence violences violent violente violentes violes violet violetta violettes
  viollet virage virages virale virales vire virement virements vires vison visons visuelle vitae vitalite vite vitree vitrees vitrine vitrines vitro
  vitrolles vitry vivez vivres vocal vocaux voeu voire voisin voisines voitures volage volant volants volatile voltaire votation votes votons votre votres
  voulu voulue voyagent voyager voyageur voyagez vraie vraies vrais vrille wales wallon wallonie wallonne wallonnes wallons wanna watch welle welles while
  whiskey willi williamson willis witch witness wrap write yacine yaourts yassine yates yoghourt yogourt ypres zappe zones
  `.trim().concat(' ', MOTS_AILLEURS).split(/\s+/),
)
