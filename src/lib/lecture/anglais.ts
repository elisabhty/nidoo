// L'anglais d'une recette (Elisa, 27 déc. : « c'est en anglais, on peut traduire dans la langue de l'user ? », « il a pas compris le
// with ») → le français, sans aucune IA : les aliments, les façons de les préparer et les plats, avec leurs accords. « Garlic Butter Steak
// Bites w/Creamy Tomato Orzo » → « Bouchées de steak au beurre à l'ail avec de l'orzo crémeux à la tomate ». Un mot inconnu, et rien
// n'est traduit : on garde ce qui est écrit, plutôt que d'inventer. Testé dans tests/recettesEtrangeres.test.mjs.
import { majuscule } from './texte'

// ───── Les noms : « anglais=français », par genre ; les pluriels se font tout seuls ─────
const M = `pepperoni=pepperoni|salami=salami|beef=bœuf|beef mince,ground beef,minced beef,mince,lean ground beef=bœuf haché|steak=steak|sirloin steak,sirloin=faux-filet|ribeye,ribeye steak,rib eye=entrecôte|flank steak=bavette|roast beef=rôti de bœuf|beef stock,beef broth,beef bouillon=bouillon de bœuf|chicken=poulet|chicken breast,chicken breast fillet=blanc de poulet|chicken thigh=haut de cuisse de poulet|chicken drumstick,drumstick=pilon de poulet|ground chicken,chicken mince,minced chicken=poulet haché|rotisserie chicken=poulet rôti|chicken stock,chicken broth,chicken bouillon=bouillon de volaille|stock,broth,bouillon=bouillon|stock cube,bouillon cube=cube de bouillon|vegetable stock,vegetable broth,veggie broth,veg stock,vegetable bouillon=bouillon de légumes|bone broth=bouillon d’os|pork=porc|ground pork,pork mince,minced pork=porc haché|pulled pork=porc effiloché|pork tenderloin=filet mignon de porc|pork shoulder=épaule de porc|ham=jambon|prosciutto,parma ham=jambon cru|bacon=bacon|turkey bacon=bacon de dinde|chorizo=chorizo|lamb=agneau|ground lamb,lamb mince=agneau haché|duck=canard|rabbit=lapin|salmon=saumon|smoked salmon=saumon fumé|salmon fillet=filet de saumon|tuna=thon|canned tuna,tinned tuna=thon en boîte|cod=cabillaud|fish=poisson|white fish=poisson blanc|crab=crabe|lobster=homard|squid=calamar|tofu=tofu|firm tofu,extra firm tofu=tofu ferme|tempeh=tempeh|seitan=seitan|egg=œuf|egg white=blanc d’œuf|egg yolk=jaune d’œuf|milk=lait|whole milk=lait entier|almond milk=lait d’amande|oat milk=lait d’avoine|soy milk=lait de soja|coconut milk=lait de coco|buttermilk=lait ribot|condensed milk,sweetened condensed milk=lait concentré sucré|evaporated milk=lait concentré|butter=beurre|unsalted butter=beurre doux|salted butter=beurre salé|garlic butter=beurre à l’ail|peanut butter=beurre de cacahuète|almond butter=beurre d’amande|ghee=ghee|cheese=fromage|cream cheese=fromage frais|garlic and herb spreadable cheese,garlic herb spreadable cheese,garlic and herb cheese=fromage frais à l’ail et aux fines herbes|cottage cheese=fromage cottage|goat cheese,goats cheese=fromage de chèvre|blue cheese=fromage bleu|parmesan,parmesan cheese,parm,parmigiano,parmigiano reggiano,parmigiano regianno=parmesan|cheddar,cheddar cheese,sharp cheddar=cheddar|gruyere,gruyere cheese=gruyère|halloumi,halloumi cheese=halloumi|mascarpone=mascarpone|pecorino=pecorino|provolone=provolone|brie=brie|quark=fromage blanc|skyr=skyr|yogurt,yoghurt,plain yogurt,natural yogurt=yaourt|greek yogurt,greek yoghurt,greek style yogurt=yaourt grec|garlic=ail|garlic powder,granulated garlic=ail en poudre|onion=oignon|red onion=oignon rouge|yellow onion,white onion,brown onion=oignon|onion powder=oignon en poudre|leek=poireau|bell pepper,capsicum,pepper bell=poivron|red bell pepper,red pepper,red capsicum=poivron rouge|green bell pepper,green pepper=poivron vert|yellow bell pepper,yellow pepper=poivron jaune|orange bell pepper,orange pepper=poivron orange|chili,chilli,chile,red chili,red chilli=piment|green chili,green chilli=piment vert|chili powder,chilli powder=piment en poudre|gochugaru=piment coréen|chili flakes,chilli flakes,red pepper flakes,crushed red pepper,pepper flakes,red chili flakes=piment en flocons|cayenne,cayenne pepper=piment de Cayenne|jalapeno=piment jalapeño|celery=céleri|broccoli=brocoli|broccolini,tenderstem broccoli=broccolini|cauliflower=chou-fleur|cauliflower rice=riz de chou-fleur|cabbage,white cabbage,green cabbage=chou|red cabbage=chou rouge|kale=chou kale|bok choy,pak choi=pak choï|cucumber=concombre|fennel=fenouil|radish=radis|corn,sweetcorn,sweet corn=maïs|butternut squash,butternut=butternut|pumpkin=potiron|pumpkin puree=purée de potiron|mushroom=champignon|portobello mushroom,portobello=champignon portobello|asparagus=asperge|ginger=gingembre|ground ginger=gingembre en poudre|avocado=avocat|lemon=citron|lime=citron vert|lemon juice=jus de citron|lime juice=jus de citron vert|orange juice=jus d’orange|lemon zest,lemon rind=zeste de citron|pineapple=ananas|grapefruit=pamplemousse|melon=melon|kiwi=kiwi|apricot=abricot|grape=raisin|raisin=raisin sec|coconut=noix de coco|bean=haricot|green bean=haricot vert|black bean,blackbean,blackbeans=haricot noir|kidney bean,red kidney bean=haricot rouge|white bean,cannellini bean,butter bean=haricot blanc|chickpea,garbanzo bean=pois chiche|pea=petit pois|snow pea,sugar snap pea=pois gourmand|edamame,shelled edamame=edamame|hummus=houmous|rice=riz|white rice=riz blanc|brown rice=riz complet|basmati rice,basmati=riz basmati|jasmine rice=riz jasmin|arborio rice,risotto rice=riz à risotto|sushi rice=riz à sushi|quinoa=quinoa|couscous=couscous|bulgur=boulgour|orzo=orzo|bread=pain|sourdough,sourdough bread=pain au levain|garlic bread=pain à l’ail|pita,pita bread,pitta bread=pain pita|flatbread=pain plat|burger bun,brioche bun,bun=pain à burger|naan,naan bread=naan|crouton=croûton|panko,panko breadcrumb=panko|oat,rolled oat,porridge oat=flocon d’avoine|sugar,caster sugar,granulated sugar,white sugar=sucre|brown sugar,light brown sugar,dark brown sugar=sucre roux|powdered sugar,icing sugar,confectioners sugar=sucre glace|baking soda,bicarbonate of soda=bicarbonate|gelatin=gélatine|agave,agave syrup,agave nectar=sirop d’agave|honey=miel|hot honey=miel pimenté|maple syrup=sirop d’érable|syrup=sirop|salt=sel|sea salt,kosher salt,flaky salt,table salt=sel|pepper,black pepper,ground black pepper,cracked black pepper,white pepper=poivre|peppercorn,crushed peppercorn=grain de poivre|paprika,sweet paprika=paprika|smoked paprika,smoky paprika,smokey paprika=paprika fumé|cumin,ground cumin=cumin|turmeric,ground turmeric=curcuma|curry powder,curry=curry|garam masala=garam masala|coriander,cilantro,fresh coriander=coriandre|oregano,dried oregano=origan|thyme,dried thyme=thym|rosemary=romarin|basil=basilic|parsley=persil|dill=aneth|bay leaf=laurier|sesame=sésame|sesame seed=graine de sésame|italian seasoning,italian herb=mélange d’herbes italiennes|everything bagel seasoning=mélange à bagel|taco seasoning=mélange d’épices à tacos|cajun seasoning,cajun=mélange d’épices cajun|seasoning=assaisonnement|vinegar=vinaigre|balsamic vinegar,balsamic=vinaigre balsamique|apple cider vinegar,cider vinegar=vinaigre de cidre|rice vinegar,rice wine vinegar=vinaigre de riz|red wine vinegar=vinaigre de vin rouge|white wine vinegar=vinaigre de vin blanc|white wine=vin blanc|red wine=vin rouge|ketchup=ketchup|pesto=pesto|tahini=tahini|miso,miso paste,white miso=miso|gochujang=gochujang|sriracha=sriracha|sambal oelek=sambal oelek|tomato paste,tomato puree,tomato concentrate=concentré de tomate|passata=coulis de tomate|marinara,marinara sauce=coulis de tomate|chocolate=chocolat|dark chocolate=chocolat noir|milk chocolate=chocolat au lait|white chocolate=chocolat blanc|cocoa,cocoa powder,cacao powder,cacao,unsweetened cocoa powder=cacao|caramel=caramel|vanilla extract=extrait de vanille|coffee=café|espresso=expresso|biscuit=biscuit|graham cracker=biscuit sec|spinach=épinard|baby spinach=jeune épinard|artichoke=artichaut|caper=câpre|pickle,gherkin=cornichon|pickle juice=jus de cornichon|marshmallow=marshmallow|protein powder=poudre de protéines|bowl,buddha bowl=bowl|poke bowl=poke bowl|stew=ragoût|curry sauce=curry|sandwich=sandwich|burger=burger|cheeseburger=cheeseburger|taco=taco|burrito=burrito|wrap=wrap|risotto=risotto|casserole=gratin|gratin=gratin|kebab=kebab|meatloaf=pain de viande|ramen=ramen|chili con carne=chili con carne|fried rice=riz sauté|smoothie=smoothie|cheesecake=cheesecake|cake=gâteau|carrot cake=carrot cake|chocolate cake=gâteau au chocolat|cupcake=cupcake|cookie=cookie|chocolate chip cookie=cookie aux pépites de chocolat|muffin=muffin|pancake=pancake|brownie=brownie|banana bread=banana bread|crumble=crumble|dip=dip|omelette,omelet=omelette|toast=toast|nugget=nugget|roll=roulé|spring roll=rouleau de printemps|granola=granola|bagel=bagel|roast chicken=poulet rôti|butter chicken=butter chicken|orange chicken=poulet à l’orange|mac and cheese,mac & cheese,mac n cheese=macaroni au fromage|stir fry,stir-fry=sauté|couscous salad=taboulé|topping=garniture|noodle soup=bouillon aux nouilles|bread flour=farine de blé`
const F = `brisket=poitrine de bœuf|veal=viande de veau|meat=viande|ground meat,minced meat=viande hachée|sausage=saucisse|turkey=dinde|ground turkey,turkey mince=dinde hachée|turkey breast=escalope de dinde|chicken wing=aile de poulet|wing=aile de poulet|chicken sausage=saucisse de poulet|pancetta=pancetta|pork belly=poitrine de porc|pork chop=côte de porc|lamb chop=côtelette d’agneau|shrimp,prawn=crevette|scallop=noix de Saint-Jacques|mussel=moule|anchovy=anchois|sardine=sardine|trout=truite|double cream,heavy cream,whipping cream,heavy whipping cream,single cream,cooking cream,light cream=crème liquide|cream=crème|sour cream,creme fraiche=crème fraîche|whipped cream=chantilly|mozzarella,mozzarella cheese=mozzarella|feta,feta cheese=feta|ricotta,ricotta cheese=ricotta|burrata=burrata|shallot=échalote|green onion,spring onion,scallion=ciboule|chive=ciboulette|tomato=tomate|cherry tomato,grape tomato=tomate cerise|sun dried tomato,sundried tomato,sun-dried tomato=tomate séchée|canned tomato,tinned tomato=tomate en conserve|crushed tomato,chopped tomato,diced tomato,can chopped tomato=tomate concassée|tomato sauce=sauce tomate|potato=pomme de terre|baby potato,new potato=pomme de terre grenaille|sweet potato=patate douce|mashed potato=purée de pommes de terre|carrot=carotte|zucchini,courgette=courgette|eggplant,aubergine=aubergine|beet,beetroot=betterave|squash=courge|lettuce=salade|romaine,romaine lettuce=laitue romaine|iceberg lettuce=laitue iceberg|arugula,rocket=roquette|salad leaf=feuille de salade|apple=pomme|banana=banane|orange=orange|strawberry=fraise|raspberry=framboise|blueberry=myrtille|blackberry=mûre|cherry=cerise|peach=pêche|pear=poire|plum=prune|mango=mangue|pomegranate=grenade|date=datte|fig=figue|cranberry=canneberge|lentil=lentille|red lentil=lentille corail|green lentil=lentille verte|rice noodle=nouille de riz|noodle=nouille|egg noodle=nouille aux œufs|pasta=!pâtes|tortilla,flour tortilla=tortilla|corn tortilla=tortilla de maïs|tortilla chip=chips tortilla|breadcrumb,bread crumb=chapelure|panko bread crumb=chapelure panko|flour,all purpose flour,all-purpose flour,plain flour,ap flour=farine|self raising flour,self-raising flour,self rising flour=farine à gâteau|almond flour,ground almond=poudre d’amande|oat flour=farine d’avoine|whole wheat flour,wholemeal flour=farine complète|cornstarch,cornflour,corn starch=fécule de maïs|baking powder=levure chimique|yeast,dry yeast,active dry yeast,instant yeast=levure boulangère|sauce=sauce|soy sauce,dark soy sauce,light soy sauce,low sodium soy sauce=sauce soja|fish sauce=sauce nuoc-mâm|oyster sauce=sauce huître|worcestershire sauce,worcestershire=sauce Worcestershire|hot sauce=sauce piquante|bbq sauce,barbecue sauce=sauce barbecue|teriyaki sauce,teriyaki=sauce teriyaki|hoisin sauce,hoisin=sauce hoisin|sweet chili sauce=sauce sweet chili|buffalo sauce,buffalo=sauce buffalo|alfredo sauce,alfredo=sauce Alfredo|salsa=salsa|guacamole,guac=guacamole|mayonnaise,mayo=mayonnaise|kewpie mayo=mayonnaise japonaise|mustard,yellow mustard=moutarde|dijon mustard,dijon=moutarde de Dijon|wholegrain mustard,whole grain mustard=moutarde à l’ancienne|oil,vegetable oil,neutral oil,sunflower oil,canola oil,cooking oil,avocado oil=huile|olive oil,extra virgin olive oil,evoo=huile d’olive|sesame oil,toasted sesame oil=huile de sésame|coconut oil=huile de coco|chili oil,chilli oil,chili crisp=huile pimentée|vanilla=vanille|cinnamon,ground cinnamon=cannelle|nutmeg=muscade|mint=menthe|sage=sauge|herb=herbe|chocolate chip=pépite de chocolat|chocolate spread,nutella=pâte à tartiner|jam=confiture|almond=amande|walnut=noix|pecan=noix de pécan|cashew,cashew nut=noix de cajou|peanut=cacahuète|hazelnut=noisette|pistachio=pistache|pine nut=pignon de pin|nut=noix|olive=olive|black olive=olive noire|kalamata olive=olive kalamata|chia seed=graine de chia|flax seed,flaxseed=graine de lin|pumpkin seed=graine de courge|sunflower seed=graine de tournesol|water=eau|warm water=eau tiède|beer=bière|puff pastry=pâte feuilletée|shortcrust pastry,pie crust=pâte brisée|pizza dough=pâte à pizza|filo pastry,phyllo dough=pâte filo|dough=pâte|curry paste,red curry paste=pâte de curry|mirin=mirin|bite=bouchée|steak bite=bouchée de steak|soup=soupe|salad=salade|caesar salad=salade César|pasta salad=salade de pâtes|skewer=brochette|meatball=boulette|pie=tarte|shepherds pie,cottage pie=parmentier de bœuf|tart=tarte|quiche=quiche|frittata=frittata|quesadilla=quesadilla|enchilada=enchilada|lasagna,lasagne=!lasagnes|pizza=pizza|bolognese=sauce bolognaise|carbonara=carbonara|french toast=pain perdu|waffle=gaufre|crepe=crêpe|ice cream=glace|mousse=mousse|patty=galette|fritter=galette|fry,french fry,chip=frite|sweet potato fry=frite de patate douce|puree,mash=purée|slaw,coleslaw=salade de chou|dressing,vinaigrette=vinaigrette|caesar dressing=sauce César|ranch,ranch dressing=sauce ranch|gravy=sauce|spice=épice|red chimichurri,chimichurri=sauce chimichurri|tzatziki=sauce tzatziki|bruschetta=bruschetta`
const MP = `spaghetti=spaghettis|gnocchi=gnocchis|macaroni=macaronis|ravioli=raviolis|tortellini=tortellinis|vegetable,veggie,veg=légumes|mixed vegetable,mixed veg=légumes mélangés|stir fry vegetable=légumes à poêler|berry,mixed berry=fruits rouges|nacho=nachos|overnight oat=overnight oats|scrambled egg=œufs brouillés|egg noodle nest=nids de nouilles|lardon=lardons`
const FP = `fettuccine=fettuccines|linguine=linguines|tagliatelle=tagliatelles|penne=pennes|rigatoni=rigatonis|fusilli=fusillis|green=!herbes et salade|mixed green,salad green=!jeunes pousses|sprout,brussels sprout,brussel sprout=!choux de Bruxelles|bean sprout=!pousses de soja|fajita=fajitas`
// « * » : garde sa place devant le nom ; « ! » : invariable
const ADJ = `roasted,roast,oven roasted=rôti|grilled,chargrilled=grillé|fried,pan fried,sauteed,sautéed,pan-fried=sauté|deep fried=frit|baked,oven baked=!au four|smoked,smoky,smokey=fumé|glazed=laqué|sticky=caramélisé|caramelized,caramelised=caramélisé|stuffed=farci|loaded=garni|seared,pan seared,pan-seared=poêlé|steamed=!à la vapeur|boiled,hard boiled=dur|cooked=cuit|raw=cru|toasted=grillé|pickled=!au vinaigre|marinated=mariné|breaded=pané|grated=râpé|shredded=râpé|dried=séché|frozen=surgelé|canned,tinned=!en conserve|fresh=frais/fraîche|whipped=fouetté|crumbled=émietté|creamy=crémeux/crémeuse|crispy,crunchy,crisp=croustillant|spicy=épicé|sweet=sucré|savory,savoury=salé|cheesy=!au fromage|garlicky=!à l’ail|lemony=!au citron|buttery=!au beurre|homemade,home made=!maison|classic=classique|simple=simple|easy=facile|quick=rapide|healthy=sain|warm=tiède|cold=froid|hot=chaud|red=rouge|green=vert|white=blanc/blanche|black=noir|yellow=jaune|brown=complet/complète|purple=violet/violette|vegan=!vegan|vegetarian,veggie=végétarien/végétarienne|high protein,high-protein=!riche en protéines|protein,protein packed=protéiné|low carb=!pauvre en glucides|low fat,reduced fat,light=allégé|fat free=!0 %|keto=!keto|gluten free,gluten-free,gf=!sans gluten|dairy free,dairy-free=!sans lactose|no bake,no-bake=!sans cuisson|one pot,one-pot,one pan,one-pan=!one pot|air fryer,airfryer,air fried=!à l’airfryer|slow cooker,crockpot,slow cooked=mijoté|sheet pan,tray bake,traybake,sheet-pan=!au four|marry me=!« marry me »|mediterranean=méditerranéen/méditerranéenne|greek=!à la grecque|mexican=!à la mexicaine|italian=!à l’italienne|thai=thaï/thaïe|korean=coréen/coréenne|japanese=japonais|chinese=chinois|vietnamese=vietnamien/vietnamienne|indian=indien/indienne|asian=asiatique|moroccan=marocain|french=français|american=américain|spanish=espagnol|cajun=!cajun|breakfast=!du petit-déjeuner|tuscan=!à la toscane|caesar=!César|cuban=cubain|jamaican=jamaïcain|hawaiian=hawaïen/hawaïenne|mongolian=mongol|low sodium,reduced sodium=!pauvre en sel|crusted=pané|blackened=!cajun|charred=grillé|braised=braisé|rich=riche|teriyaki=!teriyaki|buffalo=!buffalo|bbq,barbecue=!barbecue|honey garlic=!miel et ail|lean=maigre|ripe=mûr|unsweetened=!sans sucre|unsalted=!sans sel|sugar free=!sans sucre|sweetened=sucré|whole wheat,wholewheat,wholemeal,whole grain,wholegrain=complet/complète|mini=!mini|giant=géant|tender=tendre|juicy=juteux/juteuse|fluffy=moelleux/moelleuse|chewy=moelleux/moelleuse|gooey=fondant|melted=fondu|mashed=écrasé|pulled=effiloché|rainbow=!arc-en-ciel|leftover=!de restes`
/** Ce qui se dit en faisant la cuisine, et ne change pas ce qu'on achète. */
const TAIRE = new Set('large medium small finely freshly roughly thinly thickly chopped diced sliced minced cubed crushed peeled trimmed halved quartered julienned softened melted beaten cut into cubes pieces chunks strips wedges slices rings florets boneless skinless skin on bone in optional taste serving serve garnish topping drizzle to for about approx approximately of the a an your my our some extra more plus favorite favourite favorit choice good quality organic room temperature drained rinsed packed heaped heaping level generous divided washed deseeded seeded pitted uncooked precooked pre pack-of store bought ground lightly well at as needed each both long bite sized size thick thin torn ripped fully grass fed free range pasteurized virgin only just little bit super ultimate best ever perfect delicious amazing viral famous favourite recipe recipes style inspired version night weeknight dinner lunch meal ready minute min'.split(' '))
/** Ces plats disent de quoi ils sont faits avec « de » : « brochettes de poulet » ; les autres, avec « au » : « salade au poulet ». */
const AVEC_DE = /^(?:bouchée|brochette|boulette|ragoût|curry|purée|galette|gratin|kebab|frite|nugget|tartare|filet|lasagnes|quiche)/
/** Dits au pluriel quand ils parfument un plat : « aux champignons », « aux lentilles ». */
const EN_NOMBRE = /^(?:champignon|fraise|framboise|myrtille|lentille|pois |petit pois|pomme(?! de terre)|haricot|légume|noix|amande|cacahuète|olive|crevette|oignon|œuf|épinard|herbe|épice|pépite|cerise|pêche|poire|noisette|pistache|datte|figue|asperge|carotte|courgette|aubergine|poireau|poivron|pomme de terre|patate|nouille|artichaut|marshmallow|fruits)/
/** Une tasse américaine, en grammes, quand ce n'est pas un liquide. */
const TASSE: [RegExp, number][] = [[/farine|cacao|fécule/, 125], [/sucre glace/, 120], [/sucre/, 200], [/beurre/, 225], [/riz|lentilles|quinoa|orzo/, 185], [/flocons|chapelure|panko/, 90], [/fromage|parmesan|mozzarella|cheddar|feta|gruyère/, 110], [/pépites|chocolat|noix|amandes|raisins/, 150], [/myrtilles|framboises|fraises|épinards|petits pois|maïs|haricots|pois chiches|edamame/, 140]]

type Nom = { fr: string; f: boolean; pl: boolean }
type Adj = { m: string; f: string; fixe: boolean }
const cleEn = (t: string) => t.toLowerCase().replace(/[’`´]/g, "'").replace(/'s?\b/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
/** « gousse d'ail » → « gousses d'ail » : ce qui est avant le premier petit mot. */
function auPluriel(t: string): string {
  let fini = false
  return t.split(' ').map((m) => {
    if (fini || /^(?:de|d’|au|aux|à|en|sauce)$|^[dl]’/.test(m)) { fini = true; return m }
    return /[sxz]$/.test(m) || /^\p{Lu}/u.test(m) ? m : /(?:eau|eu)$/.test(m) ? `${m}x` : /[^i]al$/.test(m) ? `${m.slice(0, -1)}ux` : `${m}s`
  }).join(' ')
}
let noms: Map<string, Nom> | null = null, adjs: Map<string, Adj> | null = null, plusLong = 1
function tables() {
  if (noms) return { noms, adjs: adjs! }
  noms = new Map(); adjs = new Map()
  for (const [liste, f, pl] of [[M, false, false], [F, true, false], [MP, false, true], [FP, true, true]] as const) for (const l of liste.split('|')) {
    const [en, dit] = l.split('='), fixe = dit.startsWith('!'), fr = dit.replace('!', '')
    for (const e of en.split(',')) {
      const k = cleEn(e), n = { fr, f, pl: pl || fixe }, s = /[^aeiou]y$/.test(k) ? `${k.slice(0, -1)}ies` : /(?:ch|sh|ss|x|o)$/.test(k) && !/(?:taco|burrito|avocado|jalapeno|portobello|chorizo|poblano)$/.test(k) ? `${k}es` : /leaf$/.test(k) ? k.replace(/leaf$/, 'leaves') : `${k}s`
      noms.set(k, n)
      if (!noms.has(s)) noms.set(s, n.pl ? n : { fr: auPluriel(fr), f, pl: true })
      plusLong = Math.max(plusLong, k.split(' ').length)
    }
  }
  // (l'anglais ne compte pas ces mots-là ; le français, si)
  for (const [k, v] of [['spinach', 'épinards'], ['baby spinach', 'jeunes pousses d’épinards'], ['asparagus', 'asperges'], ['rolled oats', 'flocons d’avoine'], ['oats', 'flocons d’avoine'], ['chives', 'ciboulette'], ['greens', 'jeunes pousses']] as const) noms.set(k, { fr: v, f: /asperges|pousses|ciboulette/.test(v), pl: v !== 'ciboulette' })
  for (const l of ADJ.split('|')) {
    const [en, dit] = l.split('='), fixe = dit.startsWith('!'), [m, f] = dit.replace('!', '').split('/')
    for (const e of en.split(',')) adjs.set(cleEn(e), { m, f: fixe ? m : f ?? (/e$/.test(m) ? m : `${m}e`), fixe })
  }
  return { noms, adjs }
}
const accorde = (a: Adj, n: Nom) => { const x = n.f ? a.f : a.m; return a.fixe || !n.pl || /[sx]$/.test(x) ? x : `${x}s` }
const VOYELLE = /^[aeiouyhéèêâàîôœ]/i
/** (« le houmous », « le halloumi » : ceux-là ne se lient pas) */
const DUR = /^(?:houmous|halloumi|haricots?|homard|yaourt)/
const lie = (t: string) => VOYELLE.test(t) && !DUR.test(t)
const de = (t: string) => (lie(t) ? `d’${t}` : `de ${t}`)
const au = (n: Nom) => { const x = !n.pl && EN_NOMBRE.test(n.fr) ? { ...n, fr: auPluriel(n.fr), pl: true } : n; return x.pl ? `aux ${x.fr}` : lie(x.fr) ? `à l’${x.fr}` : n.f ? `à la ${x.fr}` : `au ${x.fr}` }
const du = (n: Nom, fr = n.fr) => (n.pl ? `des ${fr}` : lie(fr) ? `de l’${fr}` : n.f ? `de la ${fr}` : `du ${fr}`)

type Groupe = { dit: string; nom: Nom }
/** Un groupe de mots anglais (« creamy tomato orzo ») → « orzo crémeux à la tomate ». `plat` : un titre ; sinon un ingrédient. */
function groupe(texte: string, plat: boolean): Groupe | null {
  const { noms: N, adjs: A } = tables(), mots = cleEn(texte.replace(/[^\p{L}\d\s'’%&-]/gu, ' ')).split(' ').filter(Boolean)
  const lus: { nom?: Nom; adj?: Adj; part?: string }[] = []
  for (let i = 0; i < mots.length;) {
    // « 5% beef mince » : la matière grasse suit le nom
    const p = /^(\d{1,2})%?$/.exec(mots[i])
    if (p && (mots[i].endsWith('%') || mots[i + 1] === '%')) { lus.push({ part: `${p[1]} %` }); i += mots[i].endsWith('%') ? 1 : 2; if (/^(?:fat|lean)$/.test(mots[i] ?? '')) i++; continue }
    let pris = 0
    for (let n = Math.min(plusLong, mots.length - i); n > 0 && !pris; n--) {
      const k = mots.slice(i, i + n).join(' '), nom = N.get(k), adj = A.get(k), reste = mots.slice(i + n).some((m) => N.has(m) || N.has(`${m}s`))
      // « orange chicken », « veggie burger », « teriyaki salmon » : devant un autre nom, c'est l'adjectif s'il existe
      if (adj && (!nom || reste)) lus.push({ adj })
      else if (nom) lus.push({ nom })
      else continue
      pris = n
    }
    if (!pris && TAIRE.has(mots[i])) pris = 1
    if (!pris) return null
    i += pris
  }
  const tete = lus.map((x) => x.nom).filter((x): x is Nom => !!x).pop()
  if (!tete) return null
  const autres = lus.filter((x) => x.nom && x.nom !== tete).map((x) => x.nom!), a = lus.filter((x) => x.adj && !tete.fr.includes(x.adj.m)).map((x) => accorde(x.adj!, tete)), parts = lus.filter((x) => x.part).map((x) => x.part!)
  // un ingrédient n'a qu'un nom : « chicken avocado » en serait deux
  if (!plat && autres.length > 1) return null
  let dit = tete.fr, avec = [...autres]
  if (AVEC_DE.test(tete.fr) && avec.length && !/ d[e’]/.test(tete.fr)) { const pres = avec.pop()!; dit += ` ${de(EN_NOMBRE.test(pres.fr) && !pres.pl ? auPluriel(pres.fr) : pres.fr)}` }
  const souples = [...new Set(a.filter((x) => !/^(?:au |à |sans |riche |pauvre |maison$|de |du )/.test(x)))], fixes = [...new Set(a.filter((x) => !souples.includes(x)))]
  avec = avec.reverse()
  // « garni au bœuf et au miel pimenté »
  dit = [dit, ...parts, ...souples, avec.map(au).join(' et '), ...fixes].filter(Boolean).join(' ')
  return { dit, nom: tete }
}
/** Les raccourcis des légendes : « w/ », « w/o », « & », « n' ». */
export const raccourcis = (t: string) => t.replace(/\bw\/o\s?/gi, 'without ').replace(/\bw\/\s?/gi, 'with ').replace(/\s?&\s?/g, ' and ').replace(/\s\+\s/g, ' and ').replace(/\s['’]?n['’]\s/gi, ' and ')

/** Le nom d'un plat : « Crispy Parmesan Chicken » → « Poulet croustillant au parmesan » ; null si un seul mot nous échappe. */
export function platAnglais(titre: string): string | null {
  const t = raccourcis(titre).replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim(), entier = /mac and cheese/i.test(t) ? groupe(t.replace(/mac and cheese/i, 'mac n cheese'), true) : null
  if (entier) return majuscule(entier.dit)
  // Les titres anglais gardent parfois la façon de faire française (« chicken au poivre »).
  const poivre = /^(.+?) au poivre$/i.exec(t)
  if (poivre) {
    const base = groupe(poivre[1], true)
    if (base) return `${majuscule(base.dit)} au poivre`
  }
  if (t.split(' ').length > 14) return null
  const [tete, ...suites] = t.split(/\s+(with|without|in|on|over)\s+(?:a |an |the |some )?/i)
  const suiteDe = (x: string) => x.split(/\s*,\s*(?:and\s+)?|\s+and\s+/i).filter(Boolean).map((y) => groupe(y, true))
  const a = suiteDe(tete)
  if (!a.length || a.some((x) => !x)) return null
  const liste = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`)
  let dit = liste(a.map((x) => x!.dit))
  for (let i = 0; i < suites.length; i += 2) {
    const b = suiteDe(suites[i + 1]), lien = suites[i].toLowerCase()
    if (!b.length || b.some((x) => !x)) return null
    dit += lien === 'without' ? ` sans ${liste(b.map((x) => x!.dit))}` : lien === 'with' ? ` avec ${liste(b.map((x) => du(x!.nom, x!.dit)))}` : lien === 'in' ? ` à la ${b[0]!.dit}`.replace(/ à la (?!sauce|crème)/, ' et ') : ` et ${liste(b.map((x) => x!.dit))}`
  }
  return majuscule(dit)
}

const CHIFFRES: Record<string, string> = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', ten: '10', twelve: '12' }
const UNITE_EN = /^(cups?|c\b|pints?|tbsps?|tbs|tablespoons?|tsps?|teaspoons?|oz|ounces?|lbs?|pounds?|grams?|g|kgs?|kilos?|ml|l|liters?|litres?|cloves?|sticks?|pinch(?:es)?|dash(?:es)?|splash|handfuls?|cans?|tins?|jars?|packs?|packets?|packages?|bags?|slices?|bunch(?:es)?|heads?|knobs?|drizzle|sprinkle|scoops?|pieces?|sprigs?|stalks?|fillets?|blocks?|box(?:es)?|cartons?|bottles?|tubs?|balls?)\.?(?![a-z])/
export type Mesure = { n: number; u: string; reste: string }
/** « 1 2/3 cups plain flour » → 1,67 · cup · « plain flour ». */
export function mesureAnglaise(ligne: string): Mesure {
  let t = raccourcis(ligne).toLowerCase().replace(/^[\s•·*–—-]+/, '').replace(/\s*\([^)]*\)?/g, ' ').replace(/½/g, ' 1/2').replace(/¼/g, ' 1/4').replace(/¾/g, ' 3/4').replace(/⅓/g, ' 1/3').replace(/⅔/g, ' 2/3').replace(/\s+/g, ' ').trim()
  t = t.replace(/^(?:a |an |one )?half (?:of )?(?:an? )?/, '1/2 ').replace(/^(?:a )?quarter (?:of )?(?:an? )?/, '1/4 ').replace(/^(?:a )?couple (?:of )?/, '2 ').replace(/^(?:a |an )(?=\S)/, '1 ').replace(/^([a-z]+)(?= )/, (m) => CHIFFRES[m] ?? m)
  const q = /^(\d+(?:[.,]\d+)?(?!\s?[\/%]))?\s?(?:(\d)\s?\/\s?(\d+))?\s?(?:(?:-|–|to|x)\s?\d+(?:[.,/]\d+)?(?:\s+\d+\s?\/\s?\d+)?)?\s*/.exec(t)!
  const n = (Number(q[1]?.replace(',', '.')) || 0) + (q[2] ? Number(q[2]) / Number(q[3]) : 0)
  let reste = n ? t.slice(q[0].length).replace(/^(?:large|heaped|heaping|level|small|medium|big|good|generous)\s(?=(?:cup|tbsp|tablespoon|tsp|teaspoon|handful|can|clove|bunch|head|pinch|knob)s?\b)/, '') : t
  if (n && /^garlic cloves?\b/.test(reste)) return { n, u: 'cloves', reste: reste.replace(/^garlic cloves?\b/, 'garlic') }
  const u = UNITE_EN.exec(reste)
  if (u) reste = reste.slice(u[0].length).trim()
  return { n: n || (u ? 1 : 0), u: u?.[1] ?? '', reste: reste.replace(/^of\s+/, '') }
}
/** La mesure, comme on l'écrit ici : « 210 g », « 2 c. à soupe » ; '' : on en a, sans compter. `fr` : l'aliment, pour les tasses. */
export function mesureDite({ n, u }: Mesure, fr = ''): string {
  if (!n) return ''
  const dix = (x: number) => (x > 40 ? Math.round(x / 5) * 5 : Math.round(x)), v = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')
  if (/^pint/.test(u)) return `${Math.round(n*48)} cl`
  if (/^c(?:up|$)/.test(u)) { const g = TASSE.find(([r]) => r.test(fr))?.[1]; return g ? `${dix(n * g)} g` : `${Math.round(n * 24)} cl` }
  if (/^tb|^table/.test(u)) return `${v(n)} c. à soupe`
  if (/^ts|^tea/.test(u)) return `${v(n)} c. à café`
  if (/^(?:oz|ounce)/.test(u)) return `${dix(n * 28)} g`
  if (/^(?:lb|pound)/.test(u)) return `${dix(n * 454)} g`
  if (/^stick/.test(u)) return `${dix(n * 113)} g`
  if (/^clove/.test(u)) return `${v(n)} gousses`
  if (/^slice/.test(u)) return `${v(n)} tranches`
  if (/^bunch/.test(u)) return `${v(n)} bottes`
  if (/^(?:jar|tub)/.test(u)) return `${v(n)} pots`
  if (/^ball/.test(u)) return `${v(n)} boules`
  if (/^(?:g|gram)/.test(u)) return `${v(n)} g`
  if (/^k/.test(u)) return `${v(n)} kg`
  if (u === 'ml') return `${v(n)} ml`
  if (/^l/.test(u)) return `${v(n)} l`
  if (/^(?:can|tin|box)/.test(u)) return `${v(n)} boîtes`
  if (/^(?:bag|packet)/.test(u)) return `${v(n)} sachets`
  if (/^(?:pack|package|carton)/.test(u)) return `${v(n)} paquets`
  if (/^bottle/.test(u)) return `${v(n)} bouteilles`
  if (/^pinch/.test(u)) return `${v(n)} pincées`
  if (/^(?:head|block|piece|fillet|stalk)/.test(u)) return v(n)
  return u ? '' : v(n)
}
const COUPE = /\s*,\s*(?:(?:finely|roughly|thinly|freshly|very)\s+){0,2}(?:chopped|diced|sliced|minced|cubed|crushed|peeled|grated|shredded|halved|quartered|softened|melted|beaten|cut|pressed|drained|rinsed|trimmed|divided|optional|to taste|at room|room temp|for |plus |or |prepared according to |according to |cooked|torn|juiced|zested|deseeded|seeded|cooled|thawed|packed|washed|sifted).*$/i
/** Une ligne d'ingrédient en anglais → une ou plusieurs lignes en français (« smokey paprika seasoned 5% beef mince » en est deux) ;
 *  null : un mot nous échappe, on garde ce qui est écrit. */
export const ingredientsAnglais = (ligne: string): string[] | null => lignesAnglaises(ligne)?.map((x) => x.fr) ?? null
/** Les mêmes, chacune avec ses mots d'origine (« beef mince ») : un téléphone en anglais les garde. */
export function lignesAnglaises(ligne: string): { fr: string; en: string }[] | null {
  const m = mesureAnglaise(ligne), net = m.reste.replace(/\bgrape or cherry tomatoes\b/i,'grape tomatoes').replace(/\s+such as\s+.*$/i,'').replace(/\b(avocado|olive|coconut|sesame|sunflower|vegetable)\s+or\s+(?:neutral|vegetable|sunflower|canola|cooking)\s+oil\b/i, '$1 oil').replace(COUPE, '').replace(/\s+(?:for (?:serving|garnish|topping|the .*|drizzl\w+|frying)|to (?:taste|serve|garnish|top)|as needed|if needed|or .*)$/i, '')
  // « juice of 1 lemon » : c'est un citron qu'on achète
  const jus = /^(?:the )?(?:juice|zest)(?: and (?:juice|zest))? of (.+)$/i.exec(raccourcis(ligne).replace(/^[\s•·*–—-]+/, ''))
  if (jus) return lignesAnglaises(jus[1])
  // « smokey paprika seasoned beef », « beef seasoned with paprika », « salt and pepper »
  const melange = /^(.+?)[\s-]seasoned\s+(?!with\b|in\b)(.+)$/.exec(net), epice = /^(.+?)\s+(?:seasoned|cooked|tossed|marinated|mixed|topped)\s+(?:with|in)\s+(.+)$/.exec(net)
  const entier = groupe(net,false)
  const bouts = entier && /^garlic and herb (?:spreadable )?cheese$/i.test(net) ? [net] : melange ? [melange[2], melange[1]] : epice ? [epice[1], ...epice[2].split(/\s*,\s*(?:and\s+)?|\s+and\s+/)] : net.split(/\s*,\s*(?:and\s+)?|\s+and\s+|\s*\/\s*/).filter(Boolean)
  const lus = bouts.map((b) => groupe(b, false))
  if (!lus.length || lus.some((x) => !x)) return null
  return lus.map((x, i) => {
    const q = i ? '' : mesureDite(m, x!.dit), nu = x!.dit
    return { fr: !q ? nu : /\d$/.test(q) ? `${q} ${nu}` : `${q} ${de(nu)}`, en: bouts[i].trim() }
  })
}
/** Un aliment dans une ligne qu'on ne comprend pas en entier : la page d'un site, où mieux vaut « farine » que « bob's red mill flour ». */
export function ingredientAnglais(ligne: string): string | null {
  const tout = ingredientsAnglais(ligne)
  if (tout) return tout.join(', ')
  const m = mesureAnglaise(ligne), { noms: N } = tables(), mots = cleEn(m.reste.replace(COUPE, '').replace(/[^\p{L}\d\s'’-]/gu, ' ')).split(' ')
  let garde: Nom | null = null
  for (let i = 0; i < mots.length;) {
    let n = Math.min(plusLong, mots.length - i)
    for (; n > 0; n--) { const x = N.get(mots.slice(i, i + n).join(' ')); if (x) { garde = x; break } }
    i += Math.max(1, n)
  }
  if (!garde) return null
  const q = mesureDite(m, garde.fr)
  return !q ? garde.fr : /\d$/.test(q) ? `${q} ${garde.fr}` : `${q} ${de(garde.fr)}`
}
/** Les mots d'un plat, en anglais : pour reconnaître une liste de plats. */
export const estPlatAnglais = (t: string) => /\b(?:bowls?|bites|salads?|soups?|stews?|curry|curries|wraps?|sandwich(?:es)?|burgers?|tacos?|burritos?|pasta|orzo|gnocchi|risotto|casserole|skillet|stir[- ]?fry|meatballs?|skewers|kebabs?|lasagn[ae]|pizza|meatloaf|chili|ramen|noodles|fried rice|omelette?|frittata|quesadillas?|enchiladas?|fajitas?|nachos|pie|bake|traybake|sheet pan|one pot|one pan|bolognese|carbonara|alfredo|mac and cheese|pancakes|waffles|toast|nuggets|sliders|flatbreads?|chowder|parmesan chicken)\b/i.test(raccourcis(t)) || /\b(?:with|and)\b/i.test(raccourcis(t)) || (t.split(/\s+/).length > 1 && /\b(?:crispy|creamy|loaded|stuffed|sticky|glazed|baked|roasted|grilled|spicy|honey)\b.*\b(?:chicken|beef|steak|salmon|shrimp|prawns|pork|turkey|tofu|potato(?:es)?|cod|fish)\b/i.test(t))
/** Le titre d'une liste (« What I eat in a week », « 5 easy high protein dinners ») ; '' : on ne sait pas le dire, on s'en passe. */
export function titreAnglais(t: string): string {
  const x = cleEn(t).replace(/[^a-z0-9 ]/g, '').trim(), mange = /\bwhat (?:i|we) (?:eat|ate|cook|cooked) (?:in|for) (?:a|the|one|this) (week|day|month)/.exec(x)
  if (mange) return `Ce ${/\bwe\b/.test(x) ? 'qu’on' : 'que je'} mange en ${{ week: 'une semaine', day: 'une journée', month: 'un mois' }[mange[1] as 'week']}`
  const liste = /^(?:my |our |the )?(\d+)? ?((?:easy|quick|healthy|simple|high protein|cozy|cheap|budget|family|weeknight|vegetarian|vegan|low carb)\s)*(dinners?|lunch(?:es)?|breakfasts?|meals?|recipes?)(?: (?:ideas?|recipes?|plan|prep))?(?: (?:for|of|this) (?:the |this )?(week|month|family))?/.exec(x)
  if (!liste) return ''
  const quoi = { d: 'dîners', l: 'déjeuners', b: 'petits-déjeuners', m: 'repas', r: 'recettes' }[liste[3][0] as 'd'], f = quoi === 'recettes'
  const adj = [[/easy|simple/, 'faciles'], [/quick/, 'rapides'], [/healthy/, f ? 'saines' : 'sains'], [/high protein/, 'riches en protéines'], [/vegetarian/, f ? 'végétariennes' : 'végétariens'], [/vegan/, 'vegan'], [/cheap|budget/, 'pas chers']].filter(([r]) => (r as RegExp).test(x)).map(([, a]) => a as string).slice(0, 2)
  return [liste[1] ?? 'Idées de', quoi, adj.join(' et '), liste[4] ? { week: 'pour la semaine', month: 'pour le mois', family: 'en famille' }[liste[4] as 'week'] : ''].filter(Boolean).join(' ')
}
