import{gi as I,ep as Ba,dt as ia,cH as ta,cZ as Oa,cI as Oe,a4 as Va,cu as Da}from"./vieilIphone-BS7vOJty.js";import{aZ as Ga}from"./boutonGuide-BcafXzme.js";const P=e=>Ba[e]??{s:e,d:2,pas:50},he=Object.fromEntries(Object.entries({GBP:"GB",USD:"US PR EC SV PA",CAD:"CA",CHF:"CH LI",BRL:"BR",MAD:"MA-EH",DZD:"DZ",TND:"TN",XOF:"SN CI ML BF BJ TG NE GW",XAF:"CM GA CG TD CF GQ",XPF:"NC PF WF",KMF:"KM",MGA:"MG",HTG:"HT",EGP:"EG",LBP:"LB",ILS:"IL-PS",TRY:"TR",DKK:"DK",SEK:"SE",NOK:"NO",PLN:"PL",RON:"RO",RUB:"RU",CNY:"CN",JPY:"JP",INR:"IN",VND:"VN",AUD:"AU-KI-NR-TV",NZD:"NZ",ZAR:"ZA",SGD:"SG",MXN:"MX",ARS:"AR",COP:"CO",CLP:"CL",PEN:"PE",UYU:"UY",AOA:"AO",MZN:"MZ",CVE:"CV",CDF:"CD",GNF:"GN",CZK:"CZ",HUF:"HU",UAH:"UA"}).flatMap(([e,s])=>s.split(/[ -]/).map(a=>[a,e]))),_a=[[/^America\/(?:Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Calgary|Whitehorse|Yellowknife|Iqaluit)$|^Canada\//,"CAD"],[/^America\/(?:Phoenix|Detroit|Anchorage|Boise|Juneau|Puerto_Rico|Indiana|Kentucky|Guayaquil|El_Salvador|Panama)|^Pacific\/Honolulu$|^US\//,"USD"],[/^America\/(?:Fortaleza|Recife|Manaus|Bahia|Belem|Cuiaba|Campo_Grande|Maceio|Araguaina|Porto_Velho|Rio_Branco|Boa_Vista|Santarem|Noronha)$/,"BRL"],[/^America\/(?:Mexico_City|Tijuana|Monterrey|Cancun|Merida|Hermosillo|Chihuahua|Mazatlan|Ciudad_Juarez|Matamoros|Ojinaga|Bahia_Banderas)$/,"MXN"],[/^America\/(?:Argentina|Buenos_Aires)/,"ARS"],[/^America\/Bogota$/,"COP"],[/^America\/(?:Santiago|Punta_Arenas)$/,"CLP"],[/^America\/Lima$/,"PEN"],[/^America\/Montevideo$/,"UYU"],[/^Australia\//,"AUD"],[/^Pacific\/Auckland$/,"NZD"],[/^Africa\/Johannesburg$/,"ZAR"],[/^Asia\/Singapore$/,"SGD"],[/^Africa\/(?:Ouagadougou|Porto-Novo|Lome|Niamey|Bissau)$/,"XOF"],[/^Africa\/(?:Libreville|Brazzaville|Ndjamena|Bangui|Malabo)$/,"XAF"],[/^Pacific\/Wallis$/,"XPF"],[/^Africa\/Luanda$/,"AOA"],[/^Africa\/Maputo$/,"MZN"],[/^Atlantic\/Cape_Verde$/,"CVE"],[/^Africa\/(?:Kinshasa|Lubumbashi)$/,"CDF"],[/^Africa\/Conakry$/,"GNF"],[/^Europe\/Prague$/,"CZK"],[/^Europe\/Budapest$/,"HUF"],[/^Europe\/(?:Kyiv|Kiev)$/,"UAH"]];function Ha(e,s,a=(r=>(r=ta())==null?void 0:r.code)()??null){var o,l,n;try{e??(e=Intl.DateTimeFormat().resolvedOptions().timeZone),s??(s=navigator.language)}catch{}const i=(o=_a.find(([u])=>u.test(e??"")))==null?void 0:o[1],t=((l=/[-_]([A-Z]{2})\b/.exec(s??""))==null?void 0:l[1])??"";if(a){if(a==="US"&&(i==="CAD"||t==="CA"))return"CAD";if(!(a==="FR"&&i&&t!=="FR"))return he[a]??"EUR"}return i??he[((n=Oe(e,void 0))==null?void 0:n.code)??""]??(Oe(e,void 0)?"EUR":he[t])??"EUR"}const dr=e=>{var s,a;return Ha(void 0,void 0,((s=ta())==null?void 0:s.code)??(e!=null&&e.trim().startsWith("+")?(a=Oa(e))==null?void 0:a.code:null)??null)};let x="EUR";const gr=()=>x,br=e=>{x=e&&/^[A-Z]{3}$/.test(e)?e:"EUR"},hr=(e=x)=>P(e).s,fr=(e=x)=>P(e).d,vr=(e=x)=>P(e).pas*100,Ya=(e=x)=>Math.min(1e11,1e8*Math.max(1,P(e).pas/50));function qr(e){try{const s=new Intl.DisplayNames([I()],{type:"currency"}).of(e)??e;return s.charAt(0).toUpperCase()+s.slice(1)}catch{return e}}const te=(e,s)=>String(e).replace(/\B(?=(\d{3})+$)/g,s==="en"?",":" ");function oa(e,s=!1,a=x,r=I()){const i=Math.abs(e),t=s?0:P(a).d,o=r==="en"?".":",";return t?`${te(Math.trunc(Math.round(i)/100),r)}${o}${String(Math.round(i)%100).padStart(2,"0")}${t===3?"0":""}`:te(Math.round(i/100),r)}function na(e,s=!1,a=x,r=I()){const i=P(a).s,t=oa(e,s,a,r);return(e<0&&!/^[0,.]+$/.test(t)?"−":"")+(r==="en"&&!/[A-Za-zÀ-ž]$/.test(i)?i+(i.length>1?" ":"")+t:r==="pt"&&a==="BRL"?`${i} ${t}`:`${t} ${i}`)}const Ja=(e,s=x)=>na(e,!0,s).replace("F CFA","F").replace("F CFA","F");function yr(e,s=x){const a=Ja(e,s),r=Math.abs(e)/100;return a.length<9?a:r<1e6?oa(e,!0,s):`${(Math.round(r/1e5)/10).toString().replace(".",ia())} M`}const kr=(e=x)=>/^\D/.test(na(100,!1,e));function xr(e,s=x){const a=P(s).d,r=e.replace(/[^\d.,]/g,"").replace(/^\d{1,3}(?:,\d{3})+(?=$|\.)/,l=>I()==="en"?l.replace(/,/g,""):l),i=a?r.replace(/[.,](?=\d{3}[.,])/g,""):r.replace(/[.,](?=\d{3}(?:\D|$))/g,"").replace(/[.,]\d{0,2}$/,"");if(/^\s*[-−]/.test(e))return null;const t=/^(\d{1,10})(?:[.,](\d{0,3}))?$/.exec(i);if(!t||a<3&&(t[2]??"").length>2)return null;const o=Number(t[1])*100+Number((t[2]??"").slice(0,2).padEnd(2,"0"));return o>0&&o<=Ya(s)?o:null}const zr=(e,s=x)=>P(s).d?e%100?`${Math.trunc(e/100)}${ia()}${String(e%100).padStart(2,"0")}`:String(Math.round(e/100)):te(Math.round(e/100),I());function jr(e,s=x){if(P(s).d)return e.replace(/[^\d.,]/g,"").slice(0,14);const a=e.replace(/\D/g,"").replace(/^0+(?=\d)/,"").slice(0,10);return a&&te(Number(a),I())}const oe=e=>e.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();function Ve(e){const s=e.trim();if(/^(?:bitcoin|lightning|lnurl|payto|upi|ethereum|monero|solana|pix):/i.test(s)||/^(?:lnbc|lntb|lnbcrt|lnurl)[a-z0-9]{20,}$/i.test(s)||/^BCD\s+\d{3}\s+\d\s+SCT(?:\s|$)/i.test(s)||/^000201[\s\S]*BR\.GOV\.BCB\.PIX/i.test(s))return!0;if(!/^https?:\/\/[^\s]+$/i.test(s))return!1;try{const a=new URL(s),r=a.hostname.toLowerCase(),i=a.pathname;if(/^(?:pay\.paypal\.com|(?:www\.)?paypal\.me|checkout\.stripe\.com|buy\.stripe\.com)$/.test(r))return!0;const t=/\/(?:checkout|payment|pay|paiement)(?:\/|$)/i.test(i),o=/^(?:pay|payments?|checkout|paiement)\./i.test(r),l=[...a.searchParams.keys()].some(n=>/^(?:amount|montant|total|payment_amount)$/i.test(n));return t&&(o||l)}catch{return!1}}function Wa(e){return e.slice(0,20).some(s=>s.split(/\s{2,}/).some(a=>/^(?:(?:VOTRE |YOUR )?(?:FACTURE|INVOICE)|RECHNUNG|FATURA|FACTURA|FATTURA|NOTE D['’]HONORAIRES|QUITTANCE|AVIS DES SOMMES A PAYER|AVIS D['’](?:ECHEANCE|IMPOT)|AVIS DE (?:REDEVANCE|COTISATION|PAIEMENT)|APPEL DE (?:FONDS|CHARGES|COTISATION)|AVOIR|DEVIS|RECU|RECEIPT)(?:\b|\s|$)/.test(oe(a))||/\b(?:TICKET DE CAISSE|TICKET DE PAIEMENT|SCONTRINO FISCALE|KASSENBON|CUPOM FISCAL)\b/.test(oe(a))))}function Er(e){if(Ve(e.join(`
`)))return!0;const s=e.slice(0,6).some(i=>/^(?:DEMANDE DE (?:PAIEMENT|VIREMENT)|LIEN DE PAIEMENT|PAYMENT REQUEST|REQUEST (?:FOR )?PAYMENT|PAYMENT LINK)(?:\b|\s|$)/.test(oe(i))),a=Wa(e),r=e.some(i=>/\b(?:TOTAL HT|TOTAL TTC|TVA|VAT|DESIGNATION|PRIX UNITAIRE|FACTURE ACQUITTEE|TICKET DE CAISSE|QUANTITY|QTY|UNIT PRICE)\b/.test(oe(i)));return s&&(!a||!r)?!0:!a&&e.some(Ve)}const Ka=`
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
fève des rois|EPSU||1|1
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
`,Za=`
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
`,Qa=`
oeuf,oeufs bio,douzaine d’oeufs=œufs
yaourts,yaourt,yogourt,yoghourt,yaourts nature=yaourt nature
mouchoir=mouchoirs
épinards,épinard=épinards frais
glace vanille=glace à la vanille
saucisses knacki,knack=saucisses de Strasbourg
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
sucre en poudre,sucre semoule=sucre
capsules,dosettes=capsules café
couche=couches
crème au chocolat=crème dessert
produit vaisselle=liquide vaisselle
eau de javel=javel
shampooing=shampoing
sac poubelle,sacs-poubelle=sacs poubelle
film étirable,cellophane=film alimentaire
eau plate=eau
eau pétillante=eau gazeuse
biere,bières=bière
chocolatine,chocolatines,pains au chocolat=pain au chocolat
croissants=croissant
salade verte,laitue,batavia,iceberg,feuille de chêne=salade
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
`,Xa=`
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
`,es=`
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
VIA poisson: bar, loup, dorade, daurade, sole, lieu noir, lieu jaune, merlu, maquereau, maquereaux, sardines fraîches, truite, rouget, raie, lotte, flétan, haddock, hareng, harengs, églefin, tilapia, pangasius, espadon, saumon frais, pavé de saumon, pavés de saumon, filet de saumon, dos de cabillaud, filet de cabillaud, filets de poisson, filet de lieu, thon rouge, crabe, tourteau, homard, langouste, langoustines, gambas, crevettes roses, crevettes grises, crevettes cuites, crevettes crues, calamars, calmars, seiche, poulpe, bulots, coques, palourdes, couteaux de mer, bigorneaux, oursins, œufs de lump, œufs de saumon, caviar, saumon fumé tranches, truite fumée tranches, maquereaux fumés, haddock fumé, anguille fumée, surimi râpé, fruits de mer, plateau de fruits de mer
EPS pates: pâtes complètes, pâtes sans gluten, macaronis, coquillettes, penne, fusilli, farfalle, tagliatelles, linguine, rigatoni, conchiglie, orzo, pâtes alphabet, pâtes à lasagnes, feuilles de lasagnes, nouilles chinoises, nouilles udon, nouilles soba, ramen, nouilles instantanées, vermicelles chinois
EPS riz: riz brisé, pois chiches secs, riz complet, riz thaï, riz sauvage, riz parfumé, riz long, riz pour risotto, riz pour paella, riz rouge, riz noir, riz cantonais, riz en sachets, blé, ebly, orge, épeautre, sarrasin, millet, fonio, tapioca, polenta, couscous, graine de couscous, semoule de couscous, purée, flocons de pommes de terre, purée mousseline, lentilles corail, lentilles vertes, lentilles beluga, pois cassés, haricots secs, fèves sèches, haricots mungo, flocons de quinoa
EPS conserve: conserves, conserve, champignons en conserve, haricots verts en conserve, petits pois en conserve, carottes en conserve, maïs en boîte, ratatouille, cassoulet, raviolis en boîte, chili con carne, lentilles cuisinées, choucroute garnie, petit salé aux lentilles, couscous en boîte, saucisses lentilles, maquereaux en conserve, maquereaux à la tomate, rillettes de thon, rillettes de saumon, miettes de thon, miettes de crabe, thon au naturel, thon à l’huile, sardines à l’huile, tomates pelées, purée de tomates, passata, tomates séchées, poivrons grillés, artichauts marinés, cœurs de palmier, cœurs d’artichaut, asperges en bocal, pickles, oignons frits, piments au vinaigre, salsifis en conserve, betteraves en bocal, fruits au sirop, salade de fruits en boîte, pêches au sirop, ananas au sirop, compote en bocal
EPS sauce: pâte de tamarin, sauce carbonara, sauce curry, sauce béarnaise, sauce hollandaise, sauce samouraï, sauce algérienne, sauce blanche, sauce burger, sauce piquante, sauce aigre-douce, sauce teriyaki, sauce worcestershire, sauce au poivre, sauce chasseur, sauce napolitaine, sauce arrabbiata, sauce pour pâtes, sauce pizza, sauce salade, sauce tartare, tabasco, sriracha, crème de balsamique, vinaigre balsamique, vinaigre de cidre, vinaigre de vin, vinaigre de riz, vinaigre de framboise, huile de colza, huile de sésame, huile de noix, huile de coco, huile de friture, huile de pépins de raisin, huile pimentée, aïoli, rouille, tapenade, tahini, tamari, gochujang, pâte miso, pâte de curry, pâte de piment, mirin, wasabi, gingembre mariné, algues nori, feuilles de nori, sauce poisson, crème de coco, fond de volaille, fumet de poisson, aide culinaire, sel fin, fleur de sel, sel de Guérande, sel aux herbes, poivre noir, poivre en grains, poivre blanc, mélange cinq baies, gingembre moulu, clou de girofle, clous de girofle, cardamome, anis étoilé, badiane, coriandre moulue, cumin moulu, piment d’Espelette, piment de Cayenne, paprika fumé, cannelle moulue, noix de muscade, ail en poudre, oignon en poudre, ail semoule, herbes séchées, persil séché, ciboulette séchée, estragon séché, aneth séché, sauge séchée, épices à couscous, épices à colombo, colombo, tandoori, zaatar, sumac, mélange d’épices, levure maltée, graines de chia, graines de lin, graines de courge, graines de tournesol, graines de sésame, sésame, graines germées
EPS apero: noix de cajou, pistaches, mélange apéritif, apéritif, gressins, bretzels, curly, tuc, crackers apéritif, tortillas chips, chips nature, chips au paprika, chips à l’ancienne, biscuits salés, olives vertes, olives noires, olives dénoyautées, croûtons, chapelure panko, panko, cacahuètes grillées, amandes grillées, graines apéritives, pop-corn salé
EPS soupe: velouté, soupe en brique, soupe déshydratée, soupe miso, bouillon de poule, bouillon déshydraté, cubes de bouillon
EPSU biscuits: gâteau, gâteaux, gâteaux secs, cookies, galettes bretonnes, palets bretons, sablés, petits beurre, boudoirs, langues de chat, spéculoos, financiers, cakes, quatre-quarts, brownies, gaufres, gaufrettes, pancakes, crêpes industrielles, barres chocolatées, biscuits fourrés, biscuits au chocolat, biscuits petit-déjeuner, biscuits sans gluten, pain d’épices tranché, roulés, madeleines longues, cake aux fruits, panettone, stollen, brioches individuelles, pains au lait, pitch, petits pains au lait, goûters, gâteaux individuels
EPSU chocolat: chocolat noir, chocolat au lait, chocolat blanc, chocolat noisettes, chocolat à cuire, tablette de chocolat, chocolats, boîte de chocolats, truffes en chocolat, rochers, bouchées chocolat, bonbons chocolat, pâte d’amande, pralin, praliné, noix de coco râpée, vermicelles en chocolat, sucre perlé, colorant alimentaire, gélatine, agar-agar, nappage, coulis de fruits, coulis de framboise, préparation pour gâteau, préparation pancakes, préparation crêpes, préparation brownie, chocolat chaud, poudre de cacao
EPSU: farine de pois chiche, farine de riz, farine de maïs, sucre roux, sucre de canne, sucre complet, sucre en morceaux, édulcorant, stévia, sirop d’agave, sirop de glucose, mélasse, chewing-gum, chewing-gums, sucettes, guimauve, guimauves, chamallows, nougat, nougats, pâtes de fruits, réglisse, dragées, calissons, marrons glacés, caramels, bonbons acidulés, bonbons gélifiés, fraises Tagada, oursons, sucre d’orge, cotillons, lait concentré, lait concentré sucré, lait en poudre, café moulu, café en grains, café décaféiné, café en dosettes, dosettes café, chicorée, infusion, thé vert, thé noir, thé à la menthe, rooibos, verveine, camomille, cappuccino, marmelade, marmelade d’orange, confiture de fraises, confiture d’abricots, confiture de framboises, gelée, beurre de cacahuète, purée d’amande, purée de noisette, crème de pistache, pruneaux, abricots secs, raisins secs, dattes, figues sèches, cranberries séchées, noisettes, noix de pécan, noix du Brésil, noix de macadamia, mélange de fruits secs, corn flakes, granola, porridge, céréales au chocolat, galettes de riz soufflé, riz soufflé, biscottes complètes, pain grillé suédois, tartines craquantes, compote de pommes en bocal, sirop de grenadine, miel de fleurs, miel d’acacia, sucre glace vanillé
BOI: eau aromatisée, eau minérale, eau de source, bouteille d’eau, bouteilles d’eau, pack d’eau, limonade, tonic, ginger ale, ginger beer, jus multifruits, jus d’ananas, jus de raisin, jus de pamplemousse, jus de tomate, jus de carotte, jus de citron, nectar, nectar d’abricot, smoothie, kombucha, boisson énergisante, café glacé, thé froid, soda zéro, soda à l’orange, soda au citron, cola, cola zéro, eau de coco, boisson végétale, whisky, vodka, gin, pastis, liqueur, limoncello, crème de cassis, crémant, prosecco, mousseux, vin rosé, vin pétillant, bière sans alcool, bière blonde, bière blanche, bière ambrée, panaché, martini, apérol, Lillet, cognac, armagnac, calvados, tequila, saké, vin chaud, sangria, spritz, vin de table, bordeaux, bourgogne, côtes-du-rhône, muscadet, beaujolais
BEBE: lait 1er âge, lait 2e âge, lait 3e âge, lait de croissance, lait bébé, purée bébé, gourdes bébé, compotes bébé, biscuits bébé, petits pots bébé, pots bébé, tétine, tétines, sucette bébé, crème bébé, shampoing bébé, gel lavant bébé, lait de toilette, eau nettoyante bébé, cotons bébé, couches culottes, couches lavables, mouche-bébé, dosettes de sérum, sérum phy, bavoirs, lingettes bébé, liniment oléo-calcaire, eau minérale bébé, céréales infantiles, crème pour le change
HYG: gel lavant intime, démaquillant, lait démaquillant, eau micellaire, lingettes démaquillantes, cotons démaquillants, disques démaquillants, crème mains, crème pour les mains, baume à lèvres, stick à lèvres, rouge à lèvres, mascara, fond de teint, maquillage, vernis à ongles, dissolvant, laque, gel coiffant, cire coiffante, mousse coiffante, coloration, élastiques à cheveux, chouchous, brosse à cheveux, peigne, lime à ongles, coupe-ongles, pince à épiler, préservatifs, test de grossesse, test d’ovulation, paracétamol, doliprane, ibuprofène, sirop pour la toux, pastilles pour la gorge, vitamines, compléments alimentaires, lames de rasoir, rasoir jetable, rasoirs jetables, crème à raser, gel à raser, après-rasage, baume après-rasage, parfum, eau de toilette, eau de parfum, crème visage, crème de jour, crème de nuit, sérum visage, masque visage, gommage, lait corps, lait pour le corps, huile corps, huile pour le corps, crème corps, savon liquide, savon mains, gel hydroalcoolique, masques chirurgicaux, masques, cup menstruelle, culottes menstruelles, bain moussant, sels de bain, autobronzant, après-soleil, lait solaire, spray solaire, anti-moustique, spray anti-moustiques, crème anti-moustiques, désinfectant, antiseptique, compresses, sparadrap, thermomètre, brosse à dents électrique, recharges brosse à dents, brossettes, pommade, crème dépilatoire, bandes de cire, rasoir femme, mouchoirs en papier, papier toilette humide, serviettes de bain, gants de toilette, éponge de bain, fleur de douche, déodorant spray, déodorant bille, déodorant stick, shampoing sec, après-shampooing, masque cheveux, huile cheveux, sérum cheveux, gel douche homme, savon solide, shampoing solide
ENT: spray dégraissant, dégraissant, nettoyant vitres, lave-vitres, nettoyant sol, nettoyant salle de bain, nettoyant cuisine, nettoyant four, nettoyant inox, crème à récurer, poudre à récurer, cif, serpillière, balai, balai-brosse, balai espagnol, pelle et balayette, seau, chiffons, chiffon microfibre, microfibres, lingettes désinfectantes, désodorisant, parfum d’ambiance, diffuseur, bougie parfumée, bougie, anticalcaire, déboucheur, destop, sacs aspirateur, insecticide, anti-mites, piège à mouches, raid, ampoules, piles AA, piles AAA, piles bouton, scotch, ruban adhésif, papier cadeau, enveloppes, timbres, stylos, stylo, crayons, cahier, cahiers, cartouches d’encre, ramette de papier, papier imprimante, boîtes de conservation, boîtes hermétiques, gobelets, gobelets en carton, assiettes en carton, couverts jetables, serviettes en papier, serviettes de table, pailles, nappe, cure-dents, briquet, bouteille de gaz, bois de chauffage, granulés de bois, désherbant, terreau, engrais, bouquet de fleurs, fleurs, plante, capsules de lessive, lessive liquide, lessive en poudre, assouplissant, tablettes lave-vaisselle, capsules lave-vaisselle, sel lave-vaisselle, produit lave-vaisselle, liquide lave-vaisselle, savon noir, savon de Marseille, cristaux de soude, percarbonate, vinaigre blanc, alcool ménager, pierre d’argent, cire pour meubles, produit parquet, produit WC, gel WC, bloc WC, brosse WC, pastilles WC, torchons, essuie-mains, gants jetables, sacs zip, sacs congélation zip, papier sulfurisé, moules en papier, caissettes, bougies chauffe-plat, allume-gaz, lave-glace, liquide lave-glace, antigel, sac de courses, sacs réutilisables, cintres, pinces à linge, étendoir, filtre à eau, cartouches filtrantes
ANI: nourriture chat, nourriture chien, nourriture poisson, nourriture oiseaux, nourriture lapin, granulés lapin, foin, sable à chat, litière agglomérante, os à mâcher, bâtonnets à mâcher, shampoing chien, anti-puces, pipette anti-puces, collier anti-puces, vermifuge, jouet chat, jouet chien, gamelle, laisse, collier, harnais, sachets fraîcheur, croquettes chaton, croquettes chiot, pâtée chaton, lait pour chat, herbe à chat, cage, aquarium, copeaux, graines perroquet, graisse pour oiseaux, boules de graisse
SURG: crevettes surgelées, poisson surgelé, filets de cabillaud surgelés, saumon surgelé, colin surgelé, moules surgelées, noix de Saint-Jacques surgelées, fruits de mer surgelés, galettes de légumes, plats cuisinés surgelés, lasagnes surgelées, pain surgelé, baguettes surgelées, viennoiseries surgelées, pains au chocolat surgelés, sorbet, sorbets, cônes glacés, esquimaux, glace au chocolat, pot de glace, crème glacée, mochis glacés, tarte surgelée, quiche surgelée, pommes noisettes, pommes dauphines, rösti, croquettes de pommes de terre, potatoes, wedges, frites au four, galettes de pommes de terre, mangue surgelée, avocat surgelé, fruits surgelés, framboises surgelées, myrtilles surgelées, herbes surgelées, oignons surgelés, ail surgelé, échalotes surgelées, wok de légumes, ratatouille surgelée, poêlée de légumes, poêlée de champignons, champignons surgelés, chou-fleur surgelé, carottes surgelées, mélange de légumes, soupe surgelée, nems surgelés, samoussas surgelés, pizzas surgelées, burgers surgelés, cordons bleus surgelés, nuggets surgelés, poulet pané, aiguillettes panées, poisson pané surgelé, bâtonnets de poisson, fish sticks, gratin surgelé, hachis parmentier surgelé, paëlla surgelée, risotto surgelé, légumes pour soupe, purée surgelée, épinards hachés surgelés, petits pois carottes surgelés, glace vanille fraise, bûche glacée chocolat, vacherin glacé, profiteroles surgelées
FL fruit: jujube, arbouse, bergamote, bigarreau=kg/0.5/0.5, brugnon=kg/1/0.5, canneberges, cédrat, combawa, corossol, durian, feijoa, fruit du jacquier, longane=kg/0.5/0.5, mangoustan, nèfles=kg/0.5/0.5, ramboutan, baies de sureau, tamarillo, tamarin frais, yuzu, aloe vera, main de bouddha, sapotille, tangerine=kg/1/0.5, fruit à pain, kiwi jaune, citron caviar, citron de Menton, airelles, groseilles à maquereau, grenadille, melon charentais, melon vert, melon galia, fraises gariguettes, fraises des bois, pêche plate=kg/1/0.5, pêche blanche=kg/1/0.5, pêche jaune=kg/1/0.5, pêche de vigne=kg/1/0.5, nectarine blanche=kg/1/0.5, orange sanguine=kg/1/0.5, oranges à jus=kg/2/1, clémentines corses=kg/1/0.5, raisin blanc=kg/0.5/0.5, raisin noir=kg/0.5/0.5, raisin rosé=kg/0.5/0.5, noix fraîches=kg/0.5/0.5, noisettes fraîches, amandes fraîches, pomme reinette=kg/1/0.5, pomme boskoop=kg/1/0.5, pomme canada=kg/1/0.5, pomme fuji=kg/1/0.5, pomme jonagold=kg/1/0.5, poire williams=kg/1/0.5, poire comice=kg/1/0.5, prune jaune=kg/0.5/0.5, prune rouge=kg/0.5/0.5, petite banane, banane rose
FL legume: betterave, brocoletti, brèdes, chayotte, portobello, trompettes de la mort, mousserons, morilles, chanterelles, pieds-de-mouton, pleurotes du panicaut, champignons bruns, chicorée frisée, chicorée rouge, choucroute crue, cornichons frais, crosnes, daïkon, échalion, endives rouges, fanes de radis, fleurs de courgette, gombo, haricots coco=kg/0.5/0.5, haricots à écosser=kg/0.5/0.5, igname=kg/1/0.5, manioc=kg/1/0.5, taro=kg/1/0.5, mini poivrons, piment rouge, piment oiseau, piment antillais, piment doux, piment végétarien, pommes de terre rattes=kg/1/0.5, pommes de terre charlotte=kg/1/0.5, pommes de terre amandine=kg/1/0.5, pommes de terre bintje=kg/2/1, pommes de terre nouvelles=kg/1/0.5, vitelottes=kg/1/0.5, radis rose, rutabaga=kg/0.5/0.5, laitue romaine, sucrine, tétragone, salicorne, ail noir, ail rose, ail nouveau, oignon jaune=kg/0.5/0.5, oignon doux, asperges vertes=kg/0.5/0.5, asperges blanches=kg/0.5/0.5, courgette ronde, courgette jaune, carottes violettes, carottes râpées fraîches, chou vert, chou cabus, chou rouge râpé, blettes à carde, courge musquée, courge patidou, kabocha, tomates olivettes, tomates roma, tomates vertes, tomates noires, cerfeuil tubéreux, persil racine, pissenlit, poireaux crayons, mizuna, haricots mange-tout=kg/0.5/0.5, radis blanc, concombre libanais, oignon rosé, salsifis frais, champignons bio
FL herbe: marjolaine, sarriette, livèche, feuilles de combava, hysope, shiso, mélisse, verveine fraîche, romarin frais, origan frais, basilic thaï, basilic pourpre, thym citron, lavande, feuilles de curry, feuilles de citronnier, herbes aromatiques, menthe poivrée, salade d’herbes
EPS epices: cinq épices, cinq baies, massalé, graines de pavot, anis vert, carvi, macis, fenugrec, baies de sumac, berbéré, baharat, dukkah, chimichurri, togarashi, furikake, gomasio, galanga, vadouvan, asa foetida, arôme maggi, viandox, sambal oelek, baies roses, épices à pizza, épices à merguez, épices à poulet, épices à poisson, épices à guacamole, épices à kebab, épices à grillades, épices barbecue, épices à chili, épices à fajitas, épices à tajine, épices à pain d’épices, épices à riz, épices cajun, curry madras, curry de Madras, graines de coriandre, graines de fenouil, graines de moutarde, graines de cumin, graines de nigelle, graines de fenugrec, graines de carvi, herbes italiennes, romarin séché, basilic séché, origan séché, thym séché, menthe séchée, marjolaine séchée, laurier séché, citronnelle séchée, gingembre en poudre, curcuma en poudre, piment en poudre, piment en flocons, piment chipotle, piment séché, paprika doux, poivre de Sichuan, poivre vert, poivre gris, poivre long, poivre moulu, poivre de Timut, sel rose, sel de l’Himalaya, sel iodé, sel fumé, sel de céleri, sel de mer, sel fou, muscade moulue, safran en filaments, échalotes séchées
EPS pates: capellini, cheveux d’ange, fettuccine, fregola, risoni, spaghettini, pappardelle, orecchiette, torsades, papillons, torti, pâtes farcies, coquilles à farcir, mac and cheese, nouilles yakisoba, nouilles aux œufs, spaghetti complets, vermicelles de soja
EPS riz: risotto, blé tendre, kasha, riz gluant, riz à sushi, riz blanc, riz étuvé, riz micro-ondable, quinoa rouge, semoule fine, semoule moyenne, semoule de maïs, semoule de blé, lentilles blondes, lentilles noires, haricots azuki, haricots pinto, haricots cornilles, haricots coco secs, petit épeautre, protéines de soja, amarante, feuilles de riz
EPS conserve: corned beef, foie de morue, fonds d’artichauts, macédoine de légumes, maquereaux au vin blanc, maquereaux à la moutarde, marrons sous vide, marrons en boîte, haricots blancs à la tomate, piments farcis, poivrons marinés, aubergines grillées, aubergines marinées, tomates confites, tomates en dés, pulpe de tomate, tomates cerises en conserve, feuilles de vigne, pousses de bambou, châtaignes d’eau, kimchi, choucroute en bocal, oignons au vinaigre, ail au vinaigre, thon à la tomate, thon à la catalane, saumon en boîte, crabe en boîte, moules à l’escabèche, blanquette en boîte, confit de gésiers, anchois à l’huile, olives farcies, olives kalamata, truffes en bocal, algues
EPS sauce: sauce, marinade, béchamel, relish, tartinade de légumes, ketjap manis, purée de sésame, purée de piment, sauce andalouse, sauce au fromage, sauce huître, sauce hoisin, sauce miel moutarde, sauce nem, sauce pommes frites, sauce yaourt, sauce roquefort, sauce gribiche, sauce ravigote, sauce ponzu, sauce cocktail, sauce caesar, sauce chili, sauce kebab, sauce fajitas, sauce satay, sauce tikka masala, sauce forestière, sauce bourguignonne, sauce pesto rosso, sauce crevettes, sauce thaï, jus de viande, moutarde à l’ancienne, moutarde de Dijon, moutarde au miel, mayonnaise légère, huile d’arachide, huile de lin, huile d’avocat, huile de truffe, huile de coco vierge, huile de noisette, huile de maïs, huile de soja, vinaigre de Xérès, vinaigre de vin rouge, vinaigre de vin blanc, vinaigre d’alcool, spray d’huile, court-bouillon, fond brun, anchoïade, houmous en bocal, caviar de tomates, levure nutritionnelle, crème de sésame, miso, sel nitrité, graisse végétale, kit fajitas, kit tacos
EPS apero: allumettes au fromage, soufflés au fromage, chips de légumes, chips de crevettes, chips barbecue, chips au vinaigre, chips au fromage, chips de maïs, monster munch, pois au wasabi, croustilles de maïs, mélange de noix, noix grillées, bâtonnets salés, pistaches grillées, fèves grillées, olives apéritif, cacahuètes enrobées, popcorn sucré, maïs à pop-corn, torsades au fromage, mini toasts, tortillas à garnir
EPS soupe: soupe de poisson, soupe de légumes, soupe de tomate, soupe à l’oignon, soupe de potiron, soupe chinoise, soupe instantanée, bisque de homard, bouillon de crustacés, soupe froide, velouté de légumes, harira, chorba
EPSU biscuits: oreo, mikado, biscuits roses de Reims, crêpes dentelle, figolu, napolitain, cigarettes russes, shortbread, cantuccini, amaretti, macarons secs, meringues, barres protéinées, galettes au beurre, moelleux au chocolat individuel, brownie emballé, brioche tranchée, gâteau marbré, savane, financiers aux amandes, rochers coco, tartelettes en sachet, fonds de tarte, fonds de tartelettes
EPSU chocolat: chocolat praliné, chocolats de Noël, chocolats de Pâques, œufs de Pâques, lapin de Pâques, calendrier de l’avent, papillotes, nougatine, sauce au chocolat, rocher praliné, orangettes, mendiants, mousse au chocolat en poudre, fondue au chocolat, chocolat de couverture, chocolat caramel, spray colorant, pâte à sucre, glaçage, décorations en sucre, billes en sucre, bougies chiffres, pâte de pistache, crème pâtissière en poudre, préparation flan, préparation muffins, préparation cookies, préparation mousse
EPSU: baies de goji, baies séchées, mangue séchée, ananas séché, bananes séchées, pommes séchées, figues de Barbarie séchées, gingembre confit, écorces d’orange confites, cerises confites, marrons confits, farine complète, farine de blé, farine T45, farine T55, farine T65, farine à pain, farine à pizza, farine de châtaigne, farine d’épeautre, farine de coco, farine de seigle, farine d’avoine, farine sans gluten, fécule de pomme de terre, tapioca express, son d’avoine, sucre brun, sucre muscovado, sucre de coco, sucre candi, sucre gélifiant, sucre blanc, xylitol, sirop de riz, sirop de coco, confiture de lait, confiture de myrtilles, confiture de cerises, confiture de figues, crème de caramel, caramel au beurre salé, caramel liquide, coulis de caramel, thé matcha, thé earl grey, thé blanc, thé oolong, thé en vrac, thé glacé en poudre, infusion verveine, infusion menthe, tilleul, hibiscus, maté, café filtre, café lyophilisé, café en capsules, café moka, loukoums, halva, roudoudous, bonbons au miel, bonbons sans sucre, bonbons au chocolat, sucre pétillant, sucre coloré, bananes en guimauve, protéines en poudre, gelée royale, pollen, eau de rose, arôme citron, arôme pistache, arôme fleur d’oranger, pectine, crème de tartre, poudre de noisette, amandes effilées, amandes entières, noisettes en poudre, pignons de pin, noix décortiquées, noix de coco séchée, purée de cacahuète, compote sans sucre ajouté en pot, muesli croustillant, céréales pour enfants, céréales complètes, blé soufflé, crème de riz, crème de noisette, miel de lavande, miel de châtaignier, miel de montagne, miel liquide
CREM fromage: labneh, brousse, fontina, picodon, tête de moine, chaussée aux moines, port-salut, saint-paulin, etorki, p’tit basque, caprice des dieux, apéricubes, fromage à burger, fromage en grains, fromage ail et fines herbes, fromage végétal, fromage à griller, raclette au poivre, fromage de vache, fromage pour salade, fromage à la coupe, mozzarella di bufala, mozzarella en billes, stracciatella, stracchino, pavé d’Affinois, brie de Meaux, comté vieux, bleu de Bresse, fourme, laguiole, tomme de chèvre, fromage corse, fromage basque, bûchette de chèvre, emmental en bloc, cheddar râpé, feta en dés, fromage à pizza, mascarpone léger, ricotta salée
CREM lait: lait de brebis, lait caillé, babeurre, kéfir, kéfir de lait, lait fraise, lait chocolaté, lait demi-écrémé bio, lait de noisette, lait de chanvre, lait d’épeautre, lait microfiltré, lait barista, crème de lait
CREM yaourt: crème aux œufs, viennois, yaourt vanille, yaourt citron, yaourt framboise, yaourt aux céréales, yaourt végétal, yaourt au lait de coco, yaourt au bifidus, yaourt protéiné, fromage blanc aux fruits, clafoutis frais, café viennois, dessert soja, crème dessert vanille, crème dessert chocolat, crème dessert caramel, œufs à la neige, compote pomme, compote poire, gelée de fruits
CREM creme: crème entière, crème fleurette, crème allégée, crème végétale, crème à fouetter, beurre tendre, beurre bio, beurre en portions, beurre de cuisson, jaunes d’œufs, œufs frais, œufs de poule, œufs liquides
CREM: pâte à raviole, pâte à gyoza, pâte à brioche, pâte à burger, pâte à beignets, gnocchis à poêler, tortellini, ravioli frais, tofu soyeux, protéines végétales, falafels végétaux, boulettes végétales, haché végétal
TRAIT: rouleaux de printemps, rouleaux d’été, samoussas aux légumes, bricks, tartinables, caviar d’aubergine, ktipiti, rillettes de poisson, verrines, terrine de légumes, terrine de poisson, tempura, tortilla espagnole, omelette, œufs durs, œufs mimosa, salade niçoise, salade césar, salade grecque, salade de lentilles, salade de betteraves, salade de choux, salade de riz au thon, coleslaw, salade de quinoa, plateau de sushis, plateau apéritif, cannellonis farcis, moussaka, couscous royal, riz cantonais préparé, nouilles sautées, poulet curry riz, tajine, pastilla, bouchée à la reine, vol-au-vent, crêpes salées, galettes complètes, tarte à l’oignon, tarte au fromage, tarte au saumon, pissaladière, cake salé, feuilletés, friands, pâté lorrain, burger préparé, tacos préparés, burrito, hot-dog, panini, paninis, club sandwich, sandwich triangle, tomates farcies, courgettes farcies, chou farci, gratin de légumes, gratin de choux-fleurs, purée maison, ratatouille fraîche, soupe thaï, raviolis chinois, guacamole frais, sauce fraîche, pâtes à la bolognaise, pâtes carbonara, blanquette préparée, poisson en sauce, acras, plateau de charcuterie
VIA steak: basse-côte, fricandeau, caillettes, blanquette, blanquette de veau, chair à farcir, farce, viande de mouton, viande de bœuf, viande de porc, viande de veau, viande d’agneau, crépinette, daube, échine, faisan, foie, foie de porc, foies de volaille, foie de génisse, gibier, gigot, tranche de gigot, gîte de bœuf, grillades, grillade de porc, jarret, jarret de porc, joue de porc, joues de bœuf, langue, kefta, kebab, lièvre, macreuse, pied de porc, museau, os, os à soupe, perdrix, pigeon, chevreau, cabri, poitrine de veau, poitrine d’agneau, tripes, wagyu, cervelle, ris de veau, rosbif, tripoux, tripes à la mode de Caen, boulettes, boulettes d’agneau, carbonade, colombo de porc, rouelle de porc, rouelle, quasi de veau, noix de veau, grenadin de veau, foie d’agneau, émincé de bœuf, émincé de porc, émincé de veau, araignée de porc, bavette d’aloyau, tranche de bœuf, gîte à la noix, jumeau, bœuf à braiser, queue de bœuf, viande à fondue, pierrade, viande pour couscous, viande pour tajine, côtelette, côtelettes de porc, côte d’agneau, côtelettes de veau, tomahawk, T-bone, bison, autruche, kangourou, cerf, biche, filet américain
VIA poulet: magret, aiguillettes, ailes de poulet marinées, pilons, coq, coquelet, poule, poule au pot, poularde, manchons de poulet, manchons de canard, émincé de poulet, émincé de dinde, sauté de poulet, cœurs de canard, dinde farcie, chapon farci, farce de volaille, cordons bleus de dinde, escalope milanaise, escalope panée, poulet jaune, poulet bio, gésiers de volaille, graisse de canard, graisse d’oie
VIA jambon: jambon de pays, jambon serrano, jambon ibérique, jambon persillé, jambon d’Aoste, jambon de Vendée, jambon aux herbes, jambon végétal, jambon halal, speck, lomo, pastrami, bœuf séché, viande séchée, filet de dinde fumé, pâté de campagne, pâté de foie, pâté de tête, pâté de lapin, pâté Hénaff, fromage de tête, boudin, boudin antillais, mini boudins, saucisses cocktail, saucisse de foie, saucisse aux herbes, saucisse de volaille, saucisson de cheval, saucisses de bœuf, saucisses apéritif, diots, figatelli, lonzo, saindoux, poitrine salée, lard paysan, haggis, chiffonnade de jambon, bœuf des Grisons, rillettes d’oie, rillettes du Mans, mousse de foie de canard, bloc de foie gras, terrine de canard, plateau raclette
VIA poisson: moules de bouchot, brandade de morue, morue, merlan, lieu, carpe, chinchard, écrevisses, éperlans, grenadier, mulet, perche, perche du Nil, brochet, sandre, silure, congre, rascasse, sabre, saint-pierre, turbot, barbue, vive, mérou, julienne, limande, carrelet, plie, anguille, anchois frais, filets d’anchois frais, ormeaux, praires, amandes de mer, pétoncles, étrille, araignée de mer, œufs de truite, œufs de poisson, tobiko, saumon gravlax, tartare de saumon, crevettes décortiquées, queues de crevettes, cocktail de fruits de mer, coquilles Saint-Jacques, poisson entier, poisson blanc, dos de colin, filet de merlan, filet de sole, filet de truite, filet de perche, filet de poisson, brochettes de poisson, brochettes de crevettes, pain de poisson, requin, bar de ligne, !encornets
BOUL pain: naan, naans au fromage, pain libanais, pain turc, pain marocain, batbout, msemen, baghrir, matlouh, chapati, pain au levain, pain de maïs, pain suédois, pain intégral, pain au sésame, pain aux graines, pain perdu, boule de pain, bâtard, petits pains, pain ciabatta, pain de Noël, pain surprise, pains ronds, crackers de seigle, chapatis, galettes de blé, wraps
BOUL gateau: chausson, cramique, craquelin, cupcakes, merveilleux, oranais, pogne, religieuse, saint-honoré, scones, gâche, bugnes, oreillettes, cannelés, navettes, palmier, brioche aux pralines, brioche des rois, galette frangipane, galette, tarte aux fruits, tarte tropézienne, tarte normande, tarte tatin, tarte au chocolat, tarte aux abricots, tarte aux framboises, tarte aux poires, tarte aux myrtilles, cheesecake, charlotte, charlotte aux fraises, baba au rhum, moelleux au chocolat, fondant au chocolat, gâteau au chocolat, gâteau au yaourt, gâteau marocain, gâteaux orientaux, baklava, makrout, cornes de gazelle, strudel, trianon, royal chocolat, succès, financier, sablé, meringue de boulanger, croissant aux amandes, pain suisse, chinois, drops, bretzel frais, beignet aux pommes, tartelette au citron, layer cake, number cake
BOI: !sirop de grenadine, jus de pomme pétillant, jus de légumes, jus tropical, jus de mangue, jus de poire, jus de grenade, jus de cranberry, jus de gingembre, jus de pruneaux, jus d’abricot, jus ACE, jus frais, citronnade, orangeade, boisson à l’aloe vera, boisson isotonique, kéfir de fruits, eau pétillante aromatisée, eau à la menthe, thé glacé pêche, café froid, sirop de menthe, sirop de fraise, sirop de citron, sirop de pêche, sirop de framboise, sirop d’orgeat, sirop de violette, sirop de cassis, sirop de canne, cocktail, cocktail sans alcool, mojito, punch, kir, planteur, vermouth, liqueur de café, liqueur d’orange, liqueur de poire, eau-de-vie, grappa, absinthe, triple sec, rhum arrangé, hydromel, poiré, clairette, blanquette de limoux, vin cuit, vin doux, vin moelleux, vin blanc sec, vin sans alcool, pineau des Charentes, bière brune, bière rousse, bière artisanale, bière aux fruits, cidre brut, cidre doux, champagne rosé, campari
BEBE: body bébé, langes, talc, veilleuse, bouillie bébé, coussinets d’allaitement, tire-lait, carrés de coton bébé, eau bébé, thermomètre bébé, hochet, doudou, chauffe-biberon, goupillon à biberon, tétines de biberon, couches de bain, couches taille 1, couches taille 2, couches taille 3, couches taille 4, couches taille 5, couches taille 6, savon bébé, huile de massage bébé, soupe bébé, desserts bébé, assiette bébé, gigoteuse, bain bébé, brosse à dents bébé, dentifrice bébé
HYG: médicaments, aspirine, antiseptique spray, alcool à 70, eau oxygénée, crème cicatrisante, arnica, homéopathie, collyre, spray nasal, spray gorge, probiotiques, magnésium, mélatonine, vitamine C, vitamine D, spiruline, charbon actif, pilule, tensiomètre, autotest, bouillotte, bouchons d’oreilles, boules quies, lentilles de contact, produit pour lentilles, lunettes de lecture, colle dentaire, bandes, coton hydrophile, ciseaux à ongles, semelles, patchs, crème anti-rides, crème de rasage, crème pieds, crème pour les pieds, crème hydratante corps, crème chauffante, beurre de karité, lait corporel, lotion, tonique visage, eau de rose visage, acide hyaluronique, contour des yeux, patchs yeux, patchs anti-boutons, huile essentielle, huile de ricin, huile d’argan, huile d’amande douce, huile de massage, huile de jojoba, huile sèche, vaseline, baume du tigre, blush, fard à paupières, crayon yeux, eyeliner, gloss, poudre visage, anticernes, pinceaux maquillage, faux cils, faux ongles, éponge maquillage, démêlant, soin cheveux, teinture, gel antibactérien, shampoing anti-poux, produit anti-poux, peigne anti-poux, shampoing antipelliculaire, shampoing enfant, dentifrice enfant, dentifrice blanchiment, brosse, bandeau cheveux, barrettes, bonnet de douche, élastiques, talc corps, tondeuse, épilateur, cire à épiler, lingettes intimes, déodorant sans aluminium, pierre d’alun, déodorant homme, parfum homme, gel douche enfant, bombe de bain, savon noir corps, gants exfoliants, pierre ponce, savonnette
ENT: !cotillons, aérosol, produits ménagers, spray multi-usage, spray salle de bain, eau de Javel en pastilles, pastilles de javel, eau déminéralisée, ammoniaque, acétone, white spirit, soude, acide citrique, crème pour cuir, cirage, produit antirouille, lubrifiant, lingettes anti-décoloration, lingettes pour lunettes, recharge balai, éponge magique, éponge grattante, paille de fer, brosse à vaisselle, brosse à récurer, raclette vitre, raclette sol, pelle, poubelle, bassine, arrosoir, gants, gants de jardin, sacs plastique, sac cadeau, sacs à vêtements, film plastique, papier bulle, papier A4, papier de soie, papier peint, essuie-tout réutilisable, filtres à thé, ficelle de cuisine, cure-pipes, piques en bois, piques apéritif, barquettes alu, moules à muffins, moule à gâteau, bac à glaçons, tupperware, bocaux, ouvre-boîte, tire-bouchon, économe, couteau, couverts, assiettes, assiettes jetables, verres, verres jetables, tasses, cuillères jetables, poêle, casserole, couvercle, planche à découper, saladier, vase, barbecue jetable, ballons, guirlande, boules de Noël, sapin de Noël, décorations de Noël, décorations d’anniversaire, bougies de Noël, cadeau, carte d’anniversaire, carte cadeau, cartes de vœux, livre, journal, magazine, agenda, calendrier, gomme, crayons de couleur, feutres, marqueurs, règle, compas, taille-crayon, colle, bâton de colle, trombones, agrafes, agrafeuse, punaises, étiquettes, post-it, classeur, pochettes plastiques, peinture, pinceau, pâte à modeler, kit créatif, jouets, jeu de société, jeu de cartes, puzzle, peluche, chaussettes, collants, chaussons, clous, vis, marteau, tournevis, cheville murale, mètre ruban, perceuse, colle forte, rallonge, multiprise, lampe, lampe de poche, ampoule LED, chargeur, câble USB, écouteurs, cadenas, corde, ruban cadeau, essence, chlore piscine, pastilles pour piscine, graines à semer, graines de fleurs, gazon, pot de fleurs, tuteurs, orchidée, rosier, roses, muguet, chrysanthèmes, plante verte, cactus, cyprès, orties en purin, piège à souris, piège à fourmis, mort aux rats, tapette à mouches, spirales anti-moustiques, encens, cigarettes, sel adoucisseur, sel de déneigement, housse de couette, oreiller, draps, serviettes de toilette, tapis, balai à franges, sac à dos, parapluie, sac de sport, sac isotherme, glacière, pains de glace, thermos, gourde, boîte à goûter, lunch box
ANI: aliment lapin, foin pour lapin, nourriture tortue, nourriture poules, blé pour poules, graines pour poules, nourriture hamster, nourriture cochon d’Inde, nourriture cheval, paille pour lapin, os à ronger, friandises lapin, brosse chien, brosse chat, griffoir, arbre à chat, panier chien, panier chat, transport chat, bac à litière, litière lapin, litière végétale, litière silice, pâtée chiot, croquettes chat stérilisé, croquettes sans céréales, mousse chat, terrine chien, balle pour chien, harnais chat, muselière, tapis éducateur, filtre aquarium, nid, abreuvoir, laisse chien, collier chien, gouttes anti-puces, graines pour canari
SURG: gyozas, dim sum, bouchées vapeur, raviolis vapeur, brioches vapeur, onion rings, churros, cônes, cornets de glace, cuisses de grenouille, flammekueche, tarte flambée, escargots, omelette norvégienne, beignets de calamar, beignets de crevettes, crevettes panées, calamars à la romaine, croquettes de poisson, croquettes de poulet, croquettes de fromage, bâtonnets de mozzarella, pommes duchesse, pommes de terre rissolées, pommes rissolées, pommes sautées, galettes de pommes de terre râpées, gâteau glacé, glace à l’eau, glace au café, glace au caramel, glace à la fraise, glace à la pistache, glace au citron, glace rhum raisin, bac de glace, sundae, nougat glacé, sorbet citron, sorbet framboise, sorbet mangue, pâte feuilletée surgelée, haricots beurre surgelés, brocoli surgelé, courgettes surgelées, poivrons surgelés, potiron surgelé, fèves surgelées, edamame surgelés, choux de Bruxelles surgelés, cèpes surgelés, basilic surgelé, persil surgelé, ciboulette surgelée, riz surgelé, soupe de poisson surgelée, noix de Saint-Jacques congelées, steak végétal surgelé, pizza 4 fromages, pizza margherita, pizza reine, tarte aux pommes surgelée, pain au chocolat surgelé, gaufres surgelées, pancakes surgelés, macarons surgelés, éclairs surgelés, poêlée campagnarde, poêlée asiatique, fish and chips, tacos surgelés, naans surgelés
`,as=`
macaroni,macaronis,macaronni=pâtes
raclette,fromage raclette,fromage pour raclette=fromage à raclette
mont d’or chaud,mont dor,boîte chaude=mont d’or
pommes golden,golden=pomme golden
granny smith,pomme granny smith=pomme granny
pink lady=pomme pink lady
purée en flocons,purée mousseline,mousseline=purée
levure=levure chimique
chocolat en tablette,tablettes de chocolat=tablette de chocolat
doliprane 1000=paracétamol
lave vitre=lave-vitres
sopalin cuisine=essuie-tout
ebly blé=ebly
ricoré instantané=chicorée
babybell,mini babybel=babybel
saint nectaire=saint-nectaire
pont l’évêque=pont-l’évêque
st agur=saint-agur
st marcellin=saint-marcellin
gruyère suisse aop=gruyère suisse
bleu d’auvergne aop=bleu d’Auvergne
petit beurre,lu petit beurre=petits beurre
granola biscuit=biscuits au chocolat
pain à hot dog,pains à hot dog,pain hot dog,petits pains hot dog,buns hot dog,bun hot dog,hot dog buns,pain pour hot dog,pains pour hot dog=pains hot-dog
pain à burger,pains à burger,pain pour burger,pains pour burger,pain hamburger brioché=pains burger
pitch brioche=pitch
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
eskimo=esquimaux
mochi=mochis glacés
fraises surgelées=fruits surgelés
eau en bouteille=bouteille d’eau
bière pression=bière blonde
vin rose=vin rosé
sureau=baies de sureau
tamarin=tamarin frais
fondant=fondant au chocolat
cheval=viande de cheval
mouton=viande de mouton
gîte,gîte de bœuf à braiser=gîte de bœuf
aiglefin=églefin
fallue,fallues=brioche
monaco=panaché
sérum=sérum visage
cire=cire à épiler
antimites=anti-mites
cartes=jeu de cartes
mètre=mètre ruban
ouate=coton hydrophile
graines=graines à semer
colle dentier=colle dentaire
galettes saint michel=galettes bretonnes
galettes de maïs soufflé,galettes de maïs=galettes de riz soufflé
frites fraîches=frites
jacque,jaque,jackfruit,jacquier=fruit du jacquier
burlat,cerises burlat,griottes,cerises noires=cerise
maracuja,maracudja,passion,fruits de la passion=fruit de la passion
lychee,lychees,letchi,letchis,litchee=litchi
pitaya,pitahaya,dragon fruit=fruit du dragon
nashis,poire asiatique=nashi
coco,noix coco=noix de coco
cranberries,cranberry,canneberge=canneberges
mandarinette,tangelo,minneola=tangerine
gariguette,gariguettes,mara des bois=fraises gariguettes
granny=pomme granny
melon d’eau=pastèque
corbeille de fruits,panier de fruits,fruits exotiques,fruits de saison,fruits frais,fruits bio=fruits
légumes de saison,légumes frais,légumes bio,légumes pot-au-feu,légumes pour couscous,panier de légumes,crudités=légumes
physalys,amour en cage=physalis
kaki persimon,persimon,kakis=kaki
raisins blancs=raisin blanc
raisins noirs=raisin noir
bettes,bette,blette,côtes de blette,côtes de bette=blettes
bok choy,pak choi,pak choy=pak choï
chou de chine,choux chinois=chou chinois
christophine,chouchou légume=chayotte
kale,chou frisé=chou kale
cœur de bœuf,tomate cœur de bœuf=tomates cœur de bœuf
épis de maïs,épi de maïs,maïs frais=maïs épi
radis daikon,mooli=daïkon
germes de soja,soja,soja frais,germes de haricot mungo=pousses de soja
okra,okras,gombos,gumbo=gombo
cocos de paimpol,coco de paimpol,cocos plats=haricots coco
lollo rossa,lollo,feuille de chêne rouge,cœur de laitue,cœurs de laitue,salades=salade
romaine,cœurs de romaine,salade romaine=laitue romaine
sucrines,cœurs de sucrine,salade sucrine=sucrine
radicchio=trévise
roquettes,salade roquette=roquette
cébettes,cébette,cives,cive,ciboules,oignon nouveau,oignon vert,oignons verts=oignons nouveaux
mange-tout,pois mange-tout,pois gourmand=pois gourmands
rattes,pommes de terre ratte=pommes de terre rattes
amandines=pommes de terre amandine
charlotte pomme de terre=pommes de terre charlotte
piments antillais,piment habanero,habanero=piment antillais
piments oiseaux=piment oiseau
madère légume,dachine=taro
plantain,plantains,banane plantain=bananes plantains
épinards en branches,pousses d’épinard,jeunes pousses d’épinard,feuilles d’épinard=épinards frais
citrouille,potirons,giraumon=potiron
courge,courges,courge butternut,doubeurre=butternut
panais frais=panais
oca,oca du pérou=topinambour
trompettes de la mort fraîches,trompettes=trompettes de la mort
shiitake,shiitakes,shitake,shitaké=shiitakés
pleurote=pleurotes
girolle=girolles
cèpe,bolets=cèpes
châtaigne=châtaignes
kaffir,combava,feuilles de kaffir,citron kaffir,feuilles de citron kaffir=feuilles de combava
herbes,fines herbes,bouquet d’herbes=herbes aromatiques
perilla=shiso
salicornes=salicorne
aneth frais=aneth
ail frais=ail nouveau
tomates mûres,tomates rondes,tomates bio=tomate
massala,masala,garam=garam masala
massale=massalé
cinq parfums,5 épices,5 parfums=cinq épices
5 baies,mélange 5 baies,quatre baies=cinq baies
4 épices,mélange 4 épices,mélange quatre épices=quatre-épices
pavot,graine de pavot,pavot bleu=graines de pavot
anis,grains d’anis,graines d’anis=anis vert
graine de carvi=carvi
girofle,clous girofle=clou de girofle
genièvre,baie de genièvre=baies de genièvre
za’atar,zahtar=zaatar
aromat,arome maggi=arôme maggi
sambal=sambal oelek
baies rouges,poivre rose=baies roses
nigelle,habba sawda,cumin noir=graines de nigelle
fleurs d’hibiscus,bissap=hibiscus
bâton de cannelle,bâtons de cannelle,cannelle en bâton,cannelle en bâtons,cannelle en poudre=cannelle
noix muscade=noix de muscade
kub,cubes kub,cube or=bouillon cube
piments secs=piment séché
flocons de piment=piment en flocons
épices guacamole=épices à guacamole
épices poulet,épices poulet rôti=épices à poulet
épices merguez=épices à merguez
épices pizza=épices à pizza
épices fajitas=épices à fajitas
épices tajine=épices à tajine
épices grillades=épices à grillades
épices kebab=épices à kebab
épices chili=épices à chili
épices à barbecue=épices barbecue
sel rose de l’himalaya=sel rose
vanille en poudre=vanille
algues séchées,wakame,kombu,nori,dulse,spaghetti de mer=algues
avoine,flocon d’avoine=flocons d’avoine
tagliatelle fraîches=pâtes fraîches
yakisoba=nouilles yakisoba
macaroni and cheese,macaroni cheese,mac’n’cheese=mac and cheese
purée instantanée=purée en flocons
sauce béchamel=béchamel
tacos,taco shells,coquilles à tacos=kit tacos
fajitas,fajita=kit fajitas
tartinade=tartinade de légumes
soupe miso instantanée,bouillon miso=soupe miso
papier de riz,galette de riz pour rouleaux=feuilles de riz
soja texturé,protéine de soja=protéines de soja
levure maltée en paillettes=levure nutritionnelle
haricots azukis=haricots azuki
pois chiche=pois chiches
cœur d’artichaut,fond d’artichaut=fonds d’artichauts
maquereau au vin blanc=maquereaux au vin blanc
tomates concassées en boîte,polpa=tomates concassées
dolmas,feuilles de vigne farcies=feuilles de vigne
oignons vinaigre=oignons au vinaigre
buitoni ravioli=raviolis en boîte
monaco belin,triangolini=crackers apéritif
nachos,tortilla chips=tortillas chips
croustilles=chips
popcorn,pop corn,pop-corn sucré=pop-corn
wasabi peas,pois wasabi=pois au wasabi
mélange exotique,mendiant fruits secs=mélange de fruits secs
bâtonnets apéritif=bâtonnets salés
biscuit=biscuits
speculoos,spéculos,speculos=spéculoos
gâteau marbré,marbré savane=savane
cake=cakes
pop tarts=biscuits fourrés
vichy pastilles,krema régal’ad,fisherman’s=bonbons
stimorol=chewing-gum
fève de galette,fève pour galette,fèves des rois=fève des rois
marshmallow,marshmallows=guimauves
meringue=meringues
loukoum=loukoums
halwa=halva
baklavas,baklawa=baklava
makroud,makrouts=makrout
corne de gazelle=cornes de gazelle
canelés,cannelé,canelé=cannelés
ballotin,ballotin de chocolats=boîte de chocolats
chocolats de noel=chocolats de Noël
pâques,œuf de pâques,oeufs de paques=œufs de Pâques
calendrier avent=calendrier de l’avent
bûche,bûches=bûche de Noël
topping chocolat,nappage chocolat,coulis de chocolat=sauce au chocolat
pate a sucre,fondant blanc=pâte à sucre
vermicelles multicolores,vermicelles colorés,billes multicolores=décorations en sucre
pétales de maïs,pétales de blé=corn flakes
aspartame,sucralose=édulcorant
dulce de leche=confiture de lait
ovaltine=chocolat en poudre
matcha=thé matcha
earl grey=thé earl grey
dosettes senseo,carte noire dosettes=café en dosettes
capsules nespresso=capsules café
pagès=tisane
infusions,tisanes,tisane nuit=tisane
levure alsa=levure chimique
levure de bière fraîche,levure fraîche=levure boulangère
mix cookies=préparation cookies
préparation muffin=préparation muffins
goji=baies de goji
gelatine=gélatine
caprices,caprice=caprice des dieux
coco râpée,poudre de coco=noix de coco râpée
whey,protéine en poudre,shaker protéiné=protéines en poudre
bifidus=yaourt au bifidus
vrai yaourt=yaourt nature
danio=yaourt protéiné
viennoiserie=viennoiseries
café liégeois,chocolat liégeois,liégeois chocolat=liégeois
bufflonne,bufala,mozzarella de bufflonne=mozzarella di bufala
mozza,mozzarela=mozzarella
billy=chèvre frais
tartare fromage=fromage frais
petit basque,p’tit basque fromage=p’tit basque
parmigiano,parmigiano reggiano,parmesan en copeaux=parmesan
president camembert=camembert
demi-sel,beurre salé en motte=beurre demi-sel
fromages à burger=fromage à burger
p’tit louis,pik et croq=babybel
halloumi grillé=halloumi
sauce césar=sauce caesar
salade de fruits,fruits en salade=salade de fruits frais
lait vegetal,végétal=lait végétal
lait 1/2 écrémé=lait
leben,lben=lait fermenté
bifteck,biftecks,steacks,steaks=steak
basses côtes,basse côte=basse-côte
steak de soja,steaks de soja,steak végé,steaks végétaux=steak végétal
saucisse végé,saucisses végé,saucisse végétale=saucisses végétales
tofu ferme=tofu
wings,ailerons de poulet,ailes de poulet épicées=ailes de poulet
roast beef,roastbeef,roti de boeuf cuit=rosbif
grilladin=grillades
chair à saucisses=chair à saucisse
viande de grison,viande des grisons séchée=viande des Grisons
brochette=brochettes
côtelettes=côtelette
abats=foie
poitrine=poitrine de porc
boulette=boulettes
langue de veau=langue
poulets,poulet prêt à cuire=poulet entier
brandade=brandade de morue
panga=pangasius
calamar,calmar=calamars
encornet=encornets
seiches=seiche
langoustine=langoustines
écrevisse=écrevisses
coquille saint-jacques,coquilles=coquilles Saint-Jacques
saint-jacques fraîches=noix de Saint-Jacques
anchois marinés=anchois
tzatziki frais=tzatziki
houmos,humus=houmous
sushi box=plateau de sushis
rouleau de printemps=rouleaux de printemps
paella=paëlla
paninis jambon=panini
poke,poké,poké bowl=poke bowl
hot dog,hot dogs=hot-dog
tartinable=tartinables
buns,bun,burger buns,buns burger,pain hamburger,pains hamburger,pain burger=pains burger
pain hot dog,pains hot dog=pains hot-dog
naans,cheese naan=naan
pitas,pita=pain pita
wrap,tortilla,tortilla de blé,tortillas de maïs,tortilla de maïs=tortillas
bagel=bagels
cupcake=cupcakes
gressin=gressins
bugne,merveilles,oreillette=bugnes
scone=scones
religieuses=religieuse
palmiers=palmier
donut,doughnut,doughnuts=donuts
galette des rois frangipane,galette des rois briochée=galette des rois
gâteau de fête=gâteau d’anniversaire
jet 27,amarula,picon=liqueur
bourbon,whiskey,scotch whisky=whisky
martini rouge,martini blanc=martini
ricard anisette,anisette=pastis
rhum vieux=rhum
apérol spritz=spritz
infusion glacée=thé glacé
rauch=jus de fruits
pepsi max zéro=soda
diabolo=limonade
grenadine=sirop de grenadine
hépar pétillante=eau gazeuse
monaco bière=bière
pineau=pineau des Charentes
rouge,vin de pays=vin rouge
lime,limes=citron vert
yerba maté=maté
naturnes=petits pots
céréales blédine=céréales infantiles
lait maternisé,lait en poudre bébé=lait infantile
lait 1er age,lait premier âge=lait 1er âge
lait 2ème âge,lait 2eme age,lait deuxième âge=lait 2e âge
lait 3ème âge,lait 3eme age=lait 3e âge
bouillie=bouillie bébé
body,bodys,bodies=body bébé
lange=langes
aloplast=crème change
coton bébé,carré coton,carrés coton=carrés de coton bébé
couche piscine,couches piscine=couches de bain
aftershave,after shave=après-rasage
apres shampoing,apres-shampooing=après-shampoing
bétadine,betadine,chlorhexidine,biseptine=antiseptique
pastilles strepsils,toplexil,ordonnance,pharmacie=médicaments
dolipran,doliprane enfant=paracétamol
capotes=préservatifs
gel cheveux=gel coiffant
lames=rasoirs
baume lèvres,baume levres,stick lèvres=baume à lèvres
crème nivea,cicalait=crème hydratante
serviette hygiénique=serviettes hygiéniques
tampon=tampons
protège slip,protège slips=protège-slips
carrés démaquillants,disques à démaquiller,cotons à démaquiller,disques coton,coton démaquillant=disques démaquillants
coton tige,cotons-tiges,cotons tiges,coton-tige=coton-tiges
multivitamines=vitamines
crème anti rides,crème antirides=crème anti-rides
crème à raser peau sensible=crème à raser
lait hydratant=lait corporel
huiles essentielles=huile essentielle
voltarène,voltarene,gel anti-douleur=pommade
baume=baume à lèvres
strips,bandes cire=bandes de cire
crème depilatoire,dépilatoire=crème dépilatoire
élastique=élastiques
bandeau=bandeau cheveux
papier hygiénique,papier cul=papier toilette
produit lentilles,liquide lentilles=produit pour lentilles
masque ffp2,masque chirurgical=masques
dreft=liquide vaisselle
le chat machine,lessive bébé=lessive
sels détachants=détachant
anti-calcaire,détartrant=anticalcaire
cuvette wc,gel toilette=nettoyant WC
lingettes swiffer=lingettes ménagères
spray nettoyant=nettoyant multi-usage
débouche évier,déboucheur évier=déboucheur
pastille lave vaisselle,pastilles lave vaisselle,tablettes de lave-vaisselle,lave-vaisselle=pastilles lave-vaisselle
aluminium,feuille d’alu,papier d’alu=papier aluminium
sac congélation,sacs de congélation,congélation sacs=sacs congélation
sacs aspirateur aspirateur,sac aspirateur=sacs aspirateur
papier sulfu,papier four=papier cuisson
filtre café,filtres café,filtres à cafe=filtres à café
filtre à thé=filtres à thé
serviettes,serviette,serviettes papier,serviettes en tissu=serviettes en papier
batteries,piles duracell=piles
lampes=lampe
bois,bûches de bois,bûchettes=bois de chauffage
charbon,charbon barbecue=charbon de bois
barquette alu=barquettes alu
moule à muffins,moules muffins=moules à muffins
boîte tupperware,boîte hermétique,boîtes alimentaires=tupperware
cahier de texte=cahiers
papier,feuilles a4,ramette=ramette de papier
cartouche encre,cartouche d’encre,cartouches,encre imprimante=cartouches d’encre
rouleau adhésif,adhésif,ruban adhésif transparent=scotch
marqueur,surligneurs,surligneur=marqueurs
colle uhu,glu=colle
crayon de couleur=crayons de couleur
étiquette=étiquettes
trombone=trombones
timbre=timbres
ballon,ballons de baudruche=ballons
guirlandes,guirlande lumineuse=guirlande
sapin,sapin de noel=sapin de Noël
boule de noël=boules de Noël
cadeaux=cadeau
carte anniversaire,carte postale=carte d’anniversaire
livres=livre
jouet,jeu,jeux=jouets
gants vaisselle=gants de ménage
sac de course,cabas,tote bag,sac cabas=sac de courses
fleur,bouquet=fleurs
plantes=plante
semences,semis=graines à semer
tuteur=tuteurs
chlore=chlore piscine
piège souris,souricière=piège à souris
raticide=mort aux rats
tapettes=piège à souris
wd40,wd-40=lubrifiant
gaz,butane,propane=bouteille de gaz
tabac,clopes=cigarettes
sel pour adoucisseur=sel adoucisseur
lampe torche=lampe de poche
housse=housse de couette
bobine,fil à coudre=kit créatif
pedigree pâtée,canigou=pâtée chien
brit=croquettes chien
croquettes chats,one chat=croquettes chat
pâté pour chat,pâté chat,pâté pour chien=pâtée chat
sable,sable chat=sable à chat
aliments lapin,granulés pour lapin=granulés lapin
os pour chien=os à ronger
kong=jouet chien
gyoza,gyosa,raviolis japonais=gyozas
bao,buns bao,bao buns=brioches vapeur
oignon rings,rondelles d’oignon=onion rings
hash brown,hash browns,rostis=rösti
glaces à l’eau,bâtonnets de glace à l’eau=glace à l’eau
cône,cornet=cônes
churro=churros
escargot,escargots de bourgogne=escargots
pizzas=pizza
steaks surgelés=steaks hachés surgelés
pomme duchesse=pommes duchesse
`,ss=`
panier-fruits: fruits, fruit, corbeille de fruits
cagette-legumes: légumes, légume, crudités, panier de légumes, brèdes
abricot: abricot, nèfle
ail: ail
ananas: ananas
asperges: asperge
aubergine: aubergine
avocat: avocat, avocats
banane: banane, petite banane
cassis: cassis, baies de sureau, sureau, airelles
cerise: cerise, bigarreau, burlat, griottes, canneberges, cranberries
citron: citron, cédrat, yuzu, main de bouddha, bergamote, combawa, citron confit, citrons confits
citron-vert: citron vert, lime, citron caviar
clementine: clémentine, mandarine, tangerine
coing: coing
figue: figue
figue-barbarie: figue de Barbarie
fraise: fraise, gariguette, arbouse, fraises surgelées
framboise: framboise
fruit-dragon: fruit du dragon, pitaya
fruit-passion: fruit de la passion, fruits de la passion, grenadille, maracuja, tamarillo
goyave: goyave, feijoa, corossol
grenade: grenade
groseille: groseille
kaki: kaki
kiwi: kiwi
kumquat: kumquat
carambole: carambole
litchi: litchi, ramboutan, longane, mangoustan, lychee, letchi
mangue: mangue
melon: melon
pasteque: melon d’eau, pastèque
mirabelle: mirabelle, prune jaune, prune blanche
mure: mûre
myrtille: myrtille
noix-coco: noix de coco, coco, eau de coco
orange: orange
pamplemousse: pamplemousse, pomelo
papaye: papaye, fruit à pain
peche: pêche
physalis: physalis
poire: poire, nashi
pomme: pomme
prune: prune, reine-claude, quetsche, jujube
raisin: raisin
raisin-blanc: raisin blanc
rhubarbe: rhubarbe
dattes: datte, sapotille, tamarin frais, pâte de tamarin
chataigne: châtaigne, marrons, marron
fruits-rouges: fruit rouge
artichaut: artichaut, cardon
betterave: betterave
blettes: blettes, bettes, tétragone
brocoli: brocoli, brocoletti
butternut: butternut, courge, courge butternut, courge musquée, pâtisson, courge spaghetti, chayotte, christophine
potiron: potiron, potimarron, citrouille, courge patidou, kabocha
carotte: carotte
celeri: céleri, céleri branche, livèche
celeri-rave: céleri-rave, persil racine, cerfeuil tubéreux
cepes: cèpes, portobello, pieds-de-mouton, morilles, pleurotes du panicaut
girolles: girolles, chanterelles, mousserons, pleurotes
champignon: champignon, poêlée de champignons
shiitake: shiitaké, trompettes de la mort, champignons noirs, champignons bruns
truffe: truffe, truffes en bocal
chou: chou, choux, chou vert
chou-chinois: chou chinois, pak choï, bok choy
chou-fleur: chou-fleur, choux-fleurs
chou-rouge: chou rouge, trévise, radicchio, chicorée rouge, endives rouges
choux-bruxelles: choux de Bruxelles, chou de Bruxelles
kale: chou kale, kale, chou frisé
romanesco: chou romanesco, romanesco
concombre: concombre, mini concombres
cornichons: cornichon
courgette: courgette, fleurs de courgette
echalote: échalote, échalion
endive: endive
epinards: épinard
fenouil: fenouil
feves: fèves, edamame, mange-tout, haricots coco, haricots à écosser
gingembre: gingembre, galanga, curcuma frais, crosnes
haricots-beurre: haricots beurre
haricots-verts: haricots verts, haricot vert, salicorne, haricots verts surgelés, haricots verts extra-fins surgelés
mais: maïs
manioc: manioc, igname, taro
navet: navet, rutabaga
radis: radis, fanes de radis
oignon: oignon, confit d’oignons
oignon-nouveau: oignons nouveaux, oignon nouveau, cébettes, cives, ciboule, oignon vert
oignon-rouge: oignon rouge, oignon rosé
panais: panais, salsifis, daïkon, radis blanc
patate-douce: patate douce
petits-pois: petits pois, petit pois
piment: piment, jalapeño
poireau: poireau
poivron: poivron, mini poivrons
pomme-de-terre: pomme de terre, grenaille, vitelottes, rattes, amandines
pousses-soja: pousses de soja, germes de soja, graines germées, pousses de bambou
roquette: roquette, cresson, pissenlit, oseille, mizuna
salade: salade, laitue, mesclun, frisée, scarole, batavia, sucrine, romaine, chicorée frisée, iceberg
tomate: tomate
tomates-cerises: tomate cerise, tomates cerises, tomates grappe
topinambour: topinambour, oca
aneth: aneth, cerfeuil, estragon
basilic: basilic, herbes fraîches, shiso, bouquet garni, herbes aromatiques, herbes, herbe, salade d’herbes
ciboulette: ciboulette, ail des ours
coriandre: coriandre
laurier: laurier, feuilles de laurier, feuilles de curry, feuilles de combava, feuilles de citronnier, feuilles de manioc
menthe: menthe, mélisse, verveine fraîche
persil: persil, herbes surgelées
romarin: romarin, lavande, hysope
sauge: sauge, origan frais, marjolaine, sarriette
thym: thym
paprika: paprika, piment d’Espelette, piment de Cayenne, piment en poudre, piment en flocons, piment séché, piment chipotle, épices tex-mex, épices à chili, épices à fajitas, épices cajun, épices à merguez, berbéré, sumac, baies de sumac, togarashi, tandoori, épices à grillades, épices barbecue, épices à kebab, épices à poulet
curcuma: curcuma, curcuma moulu, curcuma en poudre, curry, colombo, massalé, garam masala, ras el hanout, vadouvan, épices paella, épices à couscous, épices à colombo, épices à tajine, épices à riz, gingembre en poudre, gingembre moulu
epices: épices, mélange d’épices, quatre-épices, cinq épices, baharat, épices à pain d’épices
cumin: cumin, carvi, graines de cumin, graines de carvi, anis vert, graines de fenouil, graines de coriandre, graines de fenugrec, fenugrec, coriandre moulue, cumin moulu
cannelle: cannelle, bâton de cannelle, bâtons de cannelle
muscade: muscade, noix de muscade, macis
poivre: poivre, baies roses, mélange cinq baies, cinq baies, baies de genièvre, genièvre
vanille: vanille, extrait de vanille, arôme vanille, gousse de vanille, gousses de vanille
anis-etoile: anis étoilé, badiane
clou-girofle: clou de girofle, clous de girofle, girofle, cardamome
safran: safran
herbes-sechees: herbes de Provence, herbes séchées, herbes italiennes, origan, origan séché, thym séché, romarin séché, basilic séché, persil séché, ciboulette séchée, estragon séché, aneth séché, sauge séchée, menthe séchée, marjolaine séchée, laurier séché, citronnelle séchée, zaatar, chimichurri, épices à pizza, épices à poisson, épices à guacamole, ail en poudre, oignon en poudre, ail semoule, échalotes séchées, dukkah, furikake, gomasio
graines: graines, graines de chia, graines de lin, graines de courge, graines de tournesol, graines de sésame, sésame, graines de pavot, pavot, graines de moutarde, graines de nigelle, nigelle, graines apéritives, pignons de pin, millet, fonio, amarante
sel: sel, gros sel, fleur de sel, bicarbonate alimentaire
bouillon: bouillon, cubes de bouillon, fond de volaille, fond de veau, fond brun, fumet de poisson, court-bouillon, aide culinaire, kub, jus de viande, miso, pâte miso
levure: levure, gélatine, agar-agar, crème de tartre, pectine, sucre gélifiant, préparation flan, préparation mousse, crème pâtissière en poudre, levure nutritionnelle, levure maltée
levure-boulangere: levure boulangère, levure de boulanger
harissa: harissa, sambal oelek, purée de piment, pâte de piment, gochujang, pâte de curry, curry vert, sauce tikka masala, piments au vinaigre, piments farcis, poivrons grillés, poivrons marinés
sauce-soja: sauce soja, tamari, sauce teriyaki, sauce worcestershire, sauce hoisin, ketjap manis, mirin, arôme maggi, viandox, sauce ponzu, sauce nem
vinaigre: vinaigre, crème de balsamique, sauce salade, vinaigre ménager
mayonnaise: mayonnaise, aïoli, sauce tartare, sauce béarnaise, sauce hollandaise, sauce burger, sauce blanche, sauce caesar, sauce samouraï, sauce algérienne, sauce andalouse, sauce cocktail, sauce yaourt, sauce roquefort, sauce gribiche, sauce ravigote, sauce kebab, sauce pommes frites, sauce curry, sauce au fromage, béchamel, sauce carbonara, rouille, sauce crevettes, wasabi, tahini, sauce miel moutarde, sauce mousseline
pesto: pesto, sauce pesto, tapenade, chimichurri frais, tartinade de légumes, cornichons sucrés, relish, feuilles de vigne
sauce: sauce, sauce barbecue, marinade, sauce burger barbecue, sauce piquante bouteille, sauce aigre-douce
sauce-tomate: sauce tomate, sauce bolognaise, coulis de tomate, passata, sauce napolitaine, sauce arrabbiata, sauce pour pâtes, sauce pizza, purée de tomates, sauce pesto rosso, tomates concassées, tomates pelées, tomates en dés, pulpe de tomate, tomates cerises en conserve
concentre-tomate: concentré de tomate
ketchup: ketchup
moutarde: moutarde
huile: huile d’olive, huile d’olive vierge extra, spray d’huile
olives: olive
lentilles: lentille, pois cassés, haricots mungo, haricots azuki
pois-chiches: pois chiche
haricots-rouges: haricots rouges, haricots pinto
haricots-blancs: haricots blancs, haricots secs, fèves sèches, haricots cornilles, haricots coco secs
semoule: semoule, couscous, graine de couscous, polenta, attiéké, protéines de soja, tapioca, crème de riz
quinoa: quinoa, flocons de quinoa
riz: riz
pates: pâtes, pâte alphabet, penne, tagliatelles, macaronis, fusilli, farfalle, rigatoni, conchiglie, orzo, fettuccine, fregola, risoni, pappardelle, orecchiette, torsades, papillons, torti, coquilles à farcir
nouilles: nouilles, ramen
lasagnes: lasagne, pâtes à lasagnes, feuilles de lasagnes, moussaka, cannellonis farcis
gnocchi: gnocchi, quenelles
ravioli: ravioli, tortellini, pâtes farcies, pâte à raviole, raviolis en boîte, raviole
soupe: soupe, velouté, gaspacho, bisque
lait-coco: lait de coco, crème de coco
conserve: conserve, conserves, cœurs de palmier, cœurs d’artichaut, fonds d’artichauts, artichauts marinés, châtaignes d’eau, corned beef, couscous en boîte, lentilles cuisinées, aubergines grillées, aubergines marinées, salsifis en conserve, asperges en bocal, betteraves en bocal, champignons en conserve, haricots verts en conserve, carottes en conserve, marrons en boîte, confit de gésiers, confit de canard, tomates cerises en boîte
thon: thon, miettes de thon, crabe en boîte, miettes de crabe, foie de morue, saumon en boîte
sardines: sardine, maquereaux en conserve, maquereaux à la tomate, maquereaux au vin blanc, maquereaux à la moutarde, anchoïade, moules à l’escabèche
algues: algue, feuilles de nori
cacahuetes: cacahuète, pâte d’arachide, sauce satay
beurre-cacahuete: beurre de cacahuète, purée de cacahuète, purée d’amande, purée de noisette, purée de sésame, crème de sésame, crème de noisette
pistaches: pistache, pâte de pistache, crème de pistache
amandes: amande, extrait d’amande amère
noisettes: noisette
noix-cajou: noix de cajou, mélange apéritif, mélange de noix, noix de macadamia
noix: noix, cerneaux
pop-corn: pop-corn, popcorn, maïs à pop-corn
bretzel: bretzel, apéritif
crackers: cracker, biscuits apéritifs, biscuits salés, tuc, curly, soufflés au fromage, monster munch, pois au wasabi, mini toasts, croûtons, fèves grillées
chips: chip, chips, croustilles
houmous: houmous, tahin
guacamole: guacamole
tarama: tarama, ktipiti, tartinables
fromage-frais: fromage frais, labneh, tzatziki, fromage à tartiner, fromage ail et fines herbes, ricotta, mascarpone, cottage cheese, brousse, caviar d’aubergine, sauce fraîche, stracciatella
quiche: quiche, mini quiches, tarte salée, tarte aux poireaux, tarte à l’oignon, tarte au fromage, tarte au saumon, pissaladière
sushi: sushi, maki, california rolls, plateau de sushis
nems: nem
samoussa: samoussa, bricks
sandwich: sandwich, club sandwich, panini
croque-monsieur: croque-monsieur, croques, croque
plat-cuisine: plat cuisiné, plats cuisinés, plats préparés, bento, poisson en sauce, wok de légumes, poêlée, traiteur, wok, plats cuisinés surgelés
gratin: gratin, brandade de morue
burger: burger, burger préparé
taboule: taboulé, salade de lentilles, salade de quinoa, salade de betteraves, antipasti
paella: paëlla
couscous: couscous préparé, couscous royal
falafel: falafel, boulettes végétales, galettes de légumes, galettes végétales
croquettes-pdt: accras, acras, croquettes de pommes de terre, pommes noisettes, pommes dauphines, pommes duchesse, croquettes de fromage, bâtonnets de mozzarella
charcuterie: charcuterie, plateau de charcuterie, plateau apéritif, plateau raclette, coppa, bresaola, mortadelle, salami, lonzo, lomo, pastrami, museau, fromage de tête
choucroute: choucroute, choucroute garnie, kimchi
fromage: fromage, emmental, gruyère, gouda, edam, mimolette, maasdam, leerdammer, plateau de fromages, fontina, provolone, scamorza, babybel, apéricubes
tomme: tomme, reblochon, saint-nectaire, morbier, munster, pont-l’évêque, livarot, maroilles, mont d’or, vacherin, langres, époisses, port-salut, saint-paulin, chaussée aux moines, tête de moine, etorki, ossau-iraty, p’tit basque, fromage de brebis, manchego, cancoillotte, fromage corse, fromage basque
camembert: camembert, coulommiers, chaource, neufchâtel, saint-marcellin, saint-félicien, caprice des dieux, carré de l’Est, pavé d’Affinois
chevre: chèvre, bûche de chèvre, bûchette de chèvre, crottin de chèvre, crottin de Chavignol, rocamadour, sainte-maure, valençay, picodon, fromage de chèvre, tomme de chèvre, chèvre frais, fromage de chèvre frais
feta: feta, halloumi, fromage à griller, fromage en grains, fromage pour salade
bleu: bleu, roquefort, fourme, gorgonzola, saint-agur
parmesan: parmesan, pecorino, grana padano
cheddar: cheddar, fromage en tranches, fromage à burger, emmental en tranches
mozzarella: mozzarella, burrata, stracchino
yaourt: yaourt, viennois, dessert soja, desserts lactés, café viennois
creme-dessert: crème dessert, liégeois, petits pots de crème, sundae, crème aux œufs, dessert
flan: flan, crème caramel, crème brûlée, panna cotta, île flottante, œufs à la neige, crème anglaise
compote: compote, gourdes de compote, gourde de compote
oeufs: œuf, jaunes d’œufs, blancs d’œufs, jaune d’œuf, blanc d’œuf
beurre: beurre, margarine, ghee, saindoux, graisse de canard, graisse d’oie, graisse végétale
creme: crème
lait: lait, babeurre, petit-lait
lait-vegetal: lait végétal, lait d’avoine, lait d’amande, lait de soja, lait de riz, lait de noisette, lait de chanvre, lait d’épeautre, boisson végétale, crème de soja, crème d’avoine, crème végétale, lait de coco frais
tofu: tofu, tempeh, seitan, protéines végétales
pate-tarte: pâte brisée, pâte feuilletée, pâte sablée, pâte à tarte, pâte à cookies, pâte à crêpes, pâte à pain, pâte à brioche, pâte à burger, pâte à beignets, pâte à gyoza, pâte à sucre, fonds de tarte, fond de tarte, fonds de tartelettes, pâte feuilletée surgelée
crepes: crêpe, crêpes industrielles, préparation crêpes
steak: steak, bœuf, viande, entrecôte, bavette, onglet, faux-filet, rumsteck, paleron, tournedos, hampe, tartare, filet de bœuf, basse-côte, macreuse, gîte, jumeau, wagyu, pierrade, tartare de bœuf, bison, autruche, kangourou, filet américain, T-bone, viande de cheval
viande-hachee: caillettes, viande hachée, bœuf haché, haché de veau, chair à saucisse, chair à farcir, farce, farce de volaille, haché végétal
roti: fricandeau, rôti, rosbif, filet mignon, palette de porc, échine, rouelle, quasi de veau, paupiettes, jarret, jambonneau, filet de porc, longe de porc, tendron de veau, poitrine de veau, gibier, chevreuil, sanglier, cerf, biche, lièvre, agneau, veau, mouton, porc, crépinette, tête de veau, museau de porc
cotelette: côte, côtes, côtelette, carré d’agneau, travers, ribs, spare ribs, grillades, grillade de porc, tomahawk, araignée de porc, porc au caramel, côte de porc
magret: magret, aiguillettes de canard
poulet: poulet, cuisse, cuisses, pilon, pilons, ailes de poulet, haut de cuisse, hauts de cuisse, manchons, volaille
poulet-roti: poulet rôti, poulet cuit, chapon farci, dinde farcie, poule au pot
pane: cordon bleu, cordons bleus, escalope milanaise, escalope panée, poulet pané, aiguillettes panées
brochette: brochette
jambon: jambon, blanc de dinde tranches, blanc de poulet tranches, rôti cuit, allumettes de jambon, dés de jambon, chiffonnade de jambon, bacon de dinde, filet de dinde fumé
jambon-cru: jambon cru, jambon de Bayonne, jambon de Parme, jambon sec, jambon fumé, jambon de pays, jambon serrano, jambon ibérique, jambon d’Aoste, jambon de Vendée, viande des Grisons, bœuf des Grisons, bœuf séché, viande séchée, speck, magret fumé
lardons: lardon, poitrine, pancetta, allumettes de lardons, poitrine salée
saucisses: saucisse, knackis, andouillette, andouille, diots
chipolatas: chipolata, saucisses de Toulouse
saucisson: saucisson, rosette, saucisse sèche
boudin: boudin, mini boudins, haggis
terrine: terrine, pâté, mousse de foie, mousse de canard, galantine, terrine de légumes, terrine de poisson
foie-gras: foie gras, bloc de foie gras, mousse de foie de canard
poisson: poisson, truite, bar, loup, dorade, daurade, rouget, merlu, carpe, brochet, sandre, silure, perche, mulet, chinchard, anguille, congre, rascasse, saint-pierre, mérou, grenadier, sabre, vive, requin, tilapia, pangasius, thon frais
filet-poisson: cabillaud, colin, filet de poisson, filets de poisson, filet de lieu, filet de cabillaud, dos de cabillaud, dos de colin, filet de merlan, filet de sole, filet de truite, filet de perche, lieu, lieu noir, lieu jaune, merlan, églefin, haddock, morue, raie, lotte, flétan, sole, turbot, barbue, limande, julienne, carrelet, plie, espadon, poisson blanc, poisson fumé, filets de cabillaud surgelés, pain de poisson, perche du Nil
saumon: saumon, pavé de saumon, pavés de saumon, filet de saumon, tartare de saumon
crevettes: crevette, gambas, langoustines, queues de crevettes, cocktail de fruits de mer
surimi: surimi, bâtonnets de surimi
moules: moules, coques, palourdes, praires, amandes de mer, bulots, bigorneaux, ormeaux, oursins, fruits de mer, plateau de fruits de mer, couteaux de mer
huitres: huître
saint-jacques: noix de Saint-Jacques, coquilles Saint-Jacques, pétoncles, noix de Saint-Jacques congelées
crabe: crabe, tourteau, araignée de mer, étrille
homard: homard, langouste, écrevisses
calamar: calamar, calmar, seiche, encornets
oeufs-poisson: œufs de lump, œufs de saumon, œufs de truite, œufs de poisson, caviar, tobiko
escargots: escargot
baguette: baguette, ficelle, flûte, demi-baguette
pain-campagne: pain de campagne, boule de pain, pain au levain, pain de maïs, pain marocain, pain de Noël, pain de campagne tranché
pain-de-mie: pain de mie, pain tranché de mie, toasts, pain grillé, pain perdu, muffins anglais, pain surprise
pain-burger: pains burger, pain à hamburger, pains ronds
pain-pita: pain pita, pain libanais, pain turc, pain azyme, pain polaire, batbout, msemen, baghrir, matlouh, chapati, pain suédois, pain d’algue
tortillas: tortilla, wrap, galettes de blé
pain-epices: pain d’épices
pain-chocolat: pain au chocolat, pains au chocolat, viennoiserie, viennoiseries, oranais, pain suisse, pains au chocolat surgelés
pain-raisins: pain aux raisins, chinois, kouign-amann, drops
pain-au-lait: pain au lait, pains au lait, petits pains au lait, pitch, pain brioché, pain viennois, baguette viennoise, brioches individuelles
croissant: croissant
brioche: brioche, cramique, craquelin, gâche, navettes
bagel: bagel
biscottes: biscotte, tartines craquantes, pain grillé suédois, crackers de seigle
galette-rois: galette des rois, couronne des rois, brioche des rois, galette frangipane, galette, fève des rois, kouign, pastis landais
gateau-anniversaire: gâteau d’anniversaire, layer cake, number cake, merveilleux
eclair: éclair, pâtisserie, pâtisseries
tarte-pommes: tarte, pâtissière, tourte
donut: donut
beignets: beignet, oreillettes, scones
macarons: macaron
muffin: muffin, cupcake, préparation muffins
buche: bûche
gaufre: gaufre, gaufrette
cookies: cookie, préparation cookies
brownie: brownie, préparation brownie
nougat: nougat, nougatine, halva, loukoums, pâte d’amande
biscuits: biscuit, petits beurre, sablé, palets bretons, galettes bretonnes, galettes au beurre, langues de chat, gâteaux secs, mikado, crêpes dentelle, figolu, cigarettes russes, shortbread, cantuccini, amaretti, roulés, fonio soufflé, macarons secs
madeleines: madeleine, financier
farine: farine, fécule, préparation
cereales: céréales, riz soufflé, blé soufflé, céréales au chocolat
avoine: flocons d’avoine, avoine, porridge, son d’avoine
barre-cereales: barre, barres, galettes de riz soufflé
sucre: sucre, édulcorant, stévia, xylitol, sucre perlé
sucre-roux: sucre roux, cassonade, sucre de canne, sucre complet, sucre brun, sucre muscovado, sucre de coco, sucre candi
cacao: cacao, poudre de cacao
pepites-chocolat: pépites de chocolat, vermicelles en chocolat
chocolat: chocolat, tablette de chocolat, pralin, praliné, orangettes, mendiants, calendrier de l’avent, nappage, sauce au chocolat, fondue au chocolat, glaçage, bonbons au chocolat
oeufs-chocolat: œufs en chocolat, lapins en chocolat, lapin de Pâques, œufs de Pâques, chocolats de Pâques
bonbons: bonbon, dragées, oursons, fraises Tagada, sucre pétillant, sucre coloré, décorations en sucre, billes en sucre, colorant alimentaire, spray colorant, roudoudous
sucette: sucette, sucre d’orge
guimauve: guimauve, chamallows, bananes en guimauve
caramel: caramel, calissons, crème de caramel, coulis de caramel, caramel au beurre salé, confiture de lait
reglisse: réglisse
pates-fruits: pâtes de fruits, pâte de fruits, fruits confits, marrons glacés, marrons confits, écorces d’orange confites, cerises confites, gingembre confit, gelée de fruits, pâte de coing
meringue: meringue
fruits-secs: fruits secs, figues sèches, mélange de fruits secs, ananas séché, bananes séchées, pommes séchées, figues de Barbarie séchées
pruneaux: pruneau
confiture: confiture, gelée, coulis de fruits, coulis de framboise
miel: miel, gelée royale, pollen, mélasse
sirop-erable: sirop d’érable, sirop d’agave, sirop de riz, sirop de coco, sirop de Liège, caramel liquide
lait-concentre: lait concentré, lait en poudre
pate-a-tartiner: pâte à tartiner, nutella, pâte de noix de palme
huile-essentielle: huile essentielle, huile d’argan, huile de ricin, huile de jojoba, huile d’amande douce, huile de massage, huile sèche, huile corps, huile pour le corps, huile cheveux, sérum, sérum visage, sérum cheveux, acide hyaluronique, arôme, arôme citron, arôme pistache, arôme rhum, arôme vanille liquide, extrait d’amande, huile de massage bébé
fleur-oranger: fleur d’oranger, eau de fleur d’oranger, eau de rose, arôme fleur d’oranger, infusion fleur d’oranger
cafe: café, chicorée, cappuccino
capsules-cafe: capsules café, café en dosettes, dosettes café, café en capsules, capsules, dosettes
the: thé
infusion: infusion, tisane, verveine, camomille, rooibos, tilleul, hibiscus, maté, thé en sachets, infusion verveine
eau: eau, bouteille d’eau, bouteilles d’eau, pack d’eau
eau-gazeuse: eau gazeuse, eau pétillante
jus-pomme: jus de pomme, jus de poire, jus de carotte
smoothie: smoothie, jus de grenade, jus de cranberry
limonade: limonade, citronnade, jus de citron
soda: soda, cola, coca
sirop: sirop, sirop de grenadine
the-glace: thé glacé, thé froid
biere: bière
vin: vin, bordeaux, bourgogne, côtes-du-rhône, beaujolais, vin rouge, vin chaud, crème de cassis, kir
vin-blanc: vin blanc, muscadet, vin moelleux, blanquette de limoux tranquille
rose: rosé, vin rosé
champagne: champagne, crémant, prosecco, mousseux, vin pétillant, clairette, blanquette de limoux, jus de pomme pétillant
cidre: cidre, hydromel, poiré
alcool: whisky, cognac, armagnac, calvados, amaretto
cocktail: cocktail, punch, sangria, spritz, planteur
glacons: glaçon, pains de glace, pain de glace
glace: glace, bac de glace, pot de glace, crème glacée
cornet-glace: cônes, cône, cônes glacés, cornets de glace
esquimau: esquimau, bâtonnets glacés, glace à l’eau, esquimaux
sorbet: sorbet
frites: frite, pommes de terre à frites
nuggets: nugget, croquettes de poulet, beignets de crevettes, tempura, crevettes panées, cuisses de grenouille
legumes-surgeles: légumes surgelés, poêlée de légumes, mélange de légumes, petits pois carottes surgelés, légumes pour soupe, surgelés
poisson-pane: poisson pané, bâtonnets de poisson, fish sticks, croquettes de poisson
pizza: pizza, pâte à pizza
couches: couche, langes, couches culottes
biberon: biberon, chauffe-biberon, goupillon, eau bébé, eau minérale bébé
petit-pot: petit pot, petits pots, purée bébé, pots bébé, soupe bébé, desserts bébé, biscuits bébé, bébé
lingettes: lingette
lait-poudre: lait infantile, lait 1er âge, lait 2e âge, lait 3e âge, lait de croissance, lait bébé
cereales-bebe: céréales bébé, céréales infantiles, bouillie bébé
gourde-bebe: gourdes bébé, compote bébé, compotes bébé
assiette-bebe: assiette bébé
mouche-bebe: mouche-bébé
serum-dosettes: sérum physiologique, sérum phy, dosettes de sérum
body-bebe: body bébé
gigoteuse: gigoteuse
bavoir: bavoirs
veilleuse: veilleuse
hochet: hochet
doudou: doudou
tetine: tétine, sucette bébé
creme-soin: crème change, crème pour le change, crème bébé, liniment, crème hydratante, crème visage, crème mains, crème pour les mains, crème de jour, crème de nuit, crème corps, crème anti-rides, crème pieds, crème pour les pieds, crème cicatrisante, crème chauffante, crème hydratante corps, pommade, vaseline, baume du tigre, baume, contour des yeux, masque visage, gommage, beurre de karité, arnica, crème pour cuir, cirage, crème dépilatoire, crème anti-moustiques, talc
creme-solaire: crème solaire, lait solaire, spray solaire, après-soleil, autobronzant
mousse-raser: mousse à raser, crème à raser, crème de rasage, gel à raser, après-rasage, baume après-rasage, mousse coiffante
rasoir: rasoir, lames de rasoir, tondeuse, épilateur, cire à épiler, bandes de cire
deodorant: déodorant, pierre d’alun
parfum: parfum, eau de toilette, eau de parfum
maquillage: maquillage, rouge à lèvres, fond de teint, blush, fard à paupières, gloss, poudre visage, anticernes, pinceaux maquillage
vernis: vernis, faux ongles
brosse-cheveux: brosse à cheveux, peigne, brosse
laque: laque, coloration, teinture, shampoing sec, aérosol, antiseptique spray, bombe
coton: coton, cotons, disques démaquillants, cotons démaquillants, carrés de coton bébé, coussinets d’allaitement, compresses, éponge maquillage, cotons bébé
coton-tiges: coton-tige
serviettes-hygieniques: serviettes hygiéniques, protège-slips, culottes menstruelles
tampons: tampon, cup menstruelle
gel-douche: gel douche, gel lavant, bain moussant, gel lavant bébé, lait corps, lait pour le corps, lait corporel, lait de toilette, lotion, bain bébé, gel coiffant, cire coiffante
savon: savon, savonnette, pierre ponce, bombe de bain, sels de bain, savon de Marseille
savon-liquide: savon liquide, savon mains, gel hydroalcoolique, gel antibactérien, savon noir
shampoing: shampoing, après-shampooing, shampoing bébé, shampoing chien, produit anti-poux
dentifrice: dentifrice, brossettes, colle dentaire
fil-dentaire: fil dentaire
bain-bouche: bain de bouche
pansements: pansement, sparadrap, bandes, patchs
medicaments: médicament, paracétamol, doliprane, ibuprofène, aspirine, pilule, homéopathie, préservatifs, antigel médical, charbon actif, vermifuge, pastilles pour la gorge
vitamines: vitamine, compléments alimentaires, magnésium, probiotiques, mélatonine, spiruline
thermometre: thermomètre, autotest, tensiomètre
mouchoirs: mouchoir
papier-toilette: papier toilette
essuie-tout: essuie-tout, papier de soie
eponge: éponge, paille de fer, éponge de bain
lessive: lessive, détachant, lingettes anti-décoloration, lessive en poudre, produit parquet
liquide-vaisselle: liquide vaisselle, liquide de rinçage, produit lave-vaisselle, liquide lave-vaisselle
pastilles-lave-vaisselle: pastilles lave-vaisselle, tablettes lave-vaisselle, capsules lave-vaisselle, capsules de lessive, pastilles WC, pastilles de javel, bloc WC, pastilles pour piscine, eau de Javel en pastilles, chlore piscine
spray-nettoyant: nettoyant, produit, produits ménagers, spray, lave-vitres, dégraissant, anticalcaire, désinfectant, spray multi-usage, spray salle de bain, antiseptique, lave-glace, détergent, démoustiquant
javel: javel, eau de javel, eau déminéralisée, eau oxygénée, alcool ménager, gel WC, déboucheur, destop, antigel, liquide lave-glace, crème à récurer, cif, poudre à récurer, ammoniaque, white spirit, soude, lubrifiant, essence, engrais, orties en purin, produit antirouille, pierre d’argent, cire pour meubles, désherbant
sac-poubelle: sac poubelle, poubelle, sacs aspirateur
sacs-congelation: sacs congélation, sacs zip, sac congélation
papier-alu: papier aluminium, barquettes alu
film-alimentaire: film alimentaire, film plastique, papier bulle, housse de protection
papier-cuisson: papier cuisson, papier sulfurisé, papier peint, moules en papier, caissettes, ficelle de cuisine
filtres-cafe: filtres à café, filtres à thé, filtre à eau, cartouches filtrantes
boite-conservation: boîtes de conservation, boîtes hermétiques, tupperware, boîte à goûter, lunch box, bac à glaçons
gobelets: gobelet, assiettes en carton, assiettes jetables, verres jetables, vase
serviettes-papier: serviettes en papier, serviettes de table
torchon: torchon, chiffon, microfibres, nappe, tapis
gants-menage: gants de ménage, gants, gants jetables, gants de jardin
balai: balai, pelle, pelle et balayette, raclette vitre, raclette sol, brosse à vaisselle, brosse à récurer
seau: seau, bassine, piscine
piles: pile
ampoule: ampoule, lampe, guirlande lumineuse
allumettes: allumette, cure-pipes, cigarettes, bouteille de gaz, allume-feu
charbon: charbon, barbecue jetable
bougie: bougie, encens, bougies chauffe-plat
papier-cadeau: papier cadeau, cadeau, ruban cadeau, carte cadeau, sac cadeau
enveloppe: enveloppe, timbre, carte d’anniversaire, cartes de vœux, étiquettes, post-it, carte
scotch: scotch, ruban adhésif
cahier: cahier, cartouches d’encre
journal: journal, magazine
jouet: jouet, peluche, puzzle, jeu
chaussettes: chaussette, collants
ballons: ballons, cotillons, décorations d’anniversaire
sapin: sapin de Noël, boules de Noël, guirlande, décorations de Noël
poele: poêle
bricolage: marteau, cheville murale, mètre ruban, perceuse, écouteurs, cadenas, corde
pinces-linge: pinces à linge, étendoir
sac-cabas: sac de courses, sacs réutilisables, sac de sport, sacs plastique, sacs à vêtements
fleurs: fleur, bouquet de fleurs, roses, muguet, chrysanthèmes, orchidée, rosier
plante: plante, terreau, pot de fleurs, graines à semer, graines de fleurs, gazon, tuteurs, cactus, cyprès, herbe à chat, aloe vera
insecticide: insecticide, raid, anti-mites, piège, spray anti-moustiques, anti-moustique, spirales anti-moustiques, tapette
croquettes: croquettes, nourriture chien, nourriture tortue, sachets fraîcheur sec
patee: pâtée, sachets fraîcheur, mousse chat, terrine chien, lait pour chat
os-chien: friandises chien, os à mâcher, os à ronger, bâtonnets à mâcher, jouet chien, balle pour chien
litiere: litière, sable à chat, bac à litière, transport chat
graines-oiseaux: graines oiseaux, nourriture oiseaux, graines perroquet, graines pour, graisse pour oiseaux, boules de graisse, blé pour poules, nourriture poules, nourriture hamster, nourriture cochon d’Inde, nourriture cheval, nid
foin: foin, nourriture lapin, granulés lapin, aliment lapin, litière lapin, copeaux, friandises lapin, paille pour, paille chevaux
escalope: blanc de poulet, filet de poulet, filets de poulet, escalope de poulet, escalope, blanc de dinde, sauté de poulet, émincé de poulet, sauté de dinde, émincé de dinde, aiguillettes de poulet, aiguillettes, poulet mariné
gyoza: gyozas, raviolis vapeur, raviolis chinois
lentilles-contact: lentilles de contact, produit pour lentilles, collyre
bouchons-oreilles: bouchons d’oreilles, boules quies
lunettes: lunettes
cake: cake, quatre-quarts, gâteau, gâteau basque, far breton, gâteau marbré, savane, napolitain, gâteaux individuels, baba au rhum, préparation pour gâteau, stollen
cheesecake: cheesecake
laisse: laisse, collier, harnais, muselière, collier anti-puces
gamelle: gamelle, abreuvoir
capres: câpres
couverts: couverts, couverts jetables, cuillères jetables, fourchettes
baklava: baklava, makrout, cornes de gazelle, gâteaux orientaux, gâteau marocain
feuilletes: feuilletés, friands, feuilletés apéritifs, vol-au-vent, bouchée à la reine, allumettes au fromage
os-moelle: os à moelle, os à soupe, os, plat de côtes, queue de bœuf, osso buco
viande-morceaux: bœuf pour pot-au-feu, pot-au-feu, bourguignon, bœuf bourguignon, blanquette, daube, carbonade, navarin, sauté, émincé, veau blanquette, bœuf à fondue, bœuf à braiser, colombo de porc, viande pour, joue, joues, viande à kebab, viande à fondue, kebab, lapin, râble de lapin, cuisses de lapin, lapin entier
foie: foie, rognons, tripes, tripoux, cervelle, ris de veau, gésiers, foies de volaille, cœurs de canard, langue, abats
puree: purée, flocons de pommes de terre, purée fraîche, purée surgelée
tomates-sechees: tomates séchées, tomates confites, caviar de tomates
livre: livre
stylos: stylo
soda-zero: soda zéro, cola zéro
soda-orange: soda à l’orange, orangeade
soda-citron: soda au citron
boisson-energisante: boisson énergisante
boisson-sport: boisson isotonique
tonic: tonic, ginger ale, ginger beer
jus-orange: jus d’orange, jus d’orange sanguine, jus de pamplemousse, jus de clémentine, jus de gingembre
jus-multifruits: jus multifruits, jus de fruits, jus ACE, nectar, jus frais, jus
jus-raisin: jus de raisin, jus de pruneaux
jus-ananas: jus d’ananas, jus tropical
jus-tomate: jus de tomate, jus de légumes
jus-mangue: jus de mangue, nectar d’abricot, jus d’abricot
kombucha: kombucha, kéfir de fruits, boisson à l’aloe vera
eau-aromatisee: eau aromatisée, eau pétillante aromatisée, eau à la menthe
sirop-menthe: sirop de menthe
sirop-citron: sirop de citron, sirop de pêche, sirop d’orgeat
sirop-canne: sirop de canne, sirop de glucose
lait-chocolate: lait chocolaté
cafe-glace: café glacé, café froid
porto: porto, vin cuit, vin doux, pineau des Charentes
eau-de-vie: kirsch, eau-de-vie, grappa, liqueur de poire, triple sec
vodka: vodka
gin: gin
pastis: pastis, absinthe
rhum: rhum, rhum arrangé
tequila: tequila
liqueur: liqueur, liqueur d’orange, apérol, campari, limoncello
martini: martini, vermouth, Lillet
sake: saké
mojito: mojito
biere-pression: bière blonde, bière blanche, panaché, bière sans alcool, bière pression
buche-glacee: bûche glacée, bûche glacée chocolat
brioche-vapeur: brioches vapeur, bouchées vapeur, dim sum
pain-hot-dog: pains hot-dog
churros: churros
tacos: tacos surgelés, tacos préparés, kit tacos, kit fajitas
onion-rings: onion rings, beignets de calamar, calamars à la romaine
glace-chocolat: glace au chocolat, glace au café
glace-fraise: glace à la fraise, glace vanille fraise
glace-pistache: glace à la pistache
mochi-glace: mochis glacés
vacherin-glace: vacherin glacé, omelette norvégienne, gâteau glacé, nougat glacé
profiteroles: profiteroles, profiteroles surgelées
pain-complet: pain complet, pain complet tranché, pain de seigle, pain nordique, pain intégral, pain de mie complet
pain-cereales: pain aux céréales, pain aux graines, pain au sésame, pain aux noix, pain sans gluten
blinis: blinis
naan: pain naan, naan, naans au fromage, naans surgelés
fougasse: fougasse, pain aux olives
focaccia: focaccia
ciabatta: ciabatta, pain ciabatta, petits pains, pain bagnat
chausson-pommes: chausson aux pommes, chausson, strudel
palmier: palmier
chouquettes: chouquettes
mille-feuille: mille-feuille
paris-brest: paris-brest, succès
religieuse: religieuse, saint-honoré
tarte-citron: tarte au citron, tartelette au citron
tarte-fraises: tarte aux fraises, fraisier, tartelettes, tarte aux framboises, tarte aux fruits
canele: cannelés
panettone: panettone, kugelhof, brioche aux pralines, pogne
pain-long: pain, bâtard, pain surgelé, pain tranché, pain spécial, pain bio
dinde: dinde, poulet entier, chapon, poulet fermier, poulet label rouge, pintade, poule, poularde, coq, coquelet, poulet jaune, poulet bio, oie, caille, faisan, perdrix, pigeon, canette, canard
merguez: merguez, merguez de volaille, figatelli
knacks: saucisses de Strasbourg, saucisse de Francfort, saucisses cocktail, saucisses apéritif, cervelas, saucisses de volaille, saucisses végétales
chorizo: chorizo, chorizo doux, chorizo fort
steak-hache: steak haché, steaks hachés surgelés, steak végétal, steak végétal surgelé
bacon: bacon, poitrine de porc, poitrine fumée, lard
escalope-veau: escalope de veau, carpaccio, noix de veau, grenadin de veau, tranche de bœuf
gigot: gigot d’agneau, gigot, épaule d’agneau, souris d’agneau, tranche de gigot, jarret d’agneau, chevreau, cabri
rillettes: rillettes, rillettes de porc, rillettes de canard, rillettes de poulet, rillettes d’oie, rillettes du Mans, rillettes de saumon, rillettes de poisson, rillettes de thon
pate-croute: pâté en croûte, pâté lorrain
saumon-fume: saumon fumé, saumon fumé tranches, truite fumée, truite fumée tranches, saumon gravlax
comte: comté, beaufort, abondance, comté vieux, gruyère suisse, cantal, salers, laguiole, fromage à fondue
fromage-rape: fromage râpé, comté râpé, mozzarella râpée, cheddar râpé, parmesan râpé, fromage à pizza
raclette: fromage à raclette, raclette fumée, raclette en tranches, raclette au poivre, raclette
yaourt-boire: yaourt à boire, lait fermenté, kéfir
fromage-blanc: fromage blanc, skyr, faisselle, yaourt nature, yaourt grec, yaourt végétal, yaourt au soja, yaourt protéiné
petits-suisses: petits-suisses
creme-liquide: crème liquide, crème fleurette, crème légère, crème entière, crème à fouetter
chantilly: crème chantilly, crème fouettée
brie: brie, brie de Meaux, brillat-savarin
pates-fraiches: pâtes fraîches
macedoine: macédoine, macédoine de légumes, petits pois carottes
salade-fruits: salade de fruits frais, salade de fruits en boîte, salade de fruits
wrap: wraps préparés, burrito
hot-dog: hot-dog
rouleaux-printemps: rouleaux de printemps, rouleaux d’été
oeufs-durs: œufs durs
sardines-fraiches: sardines fraîches, anchois frais, filets d’anchois frais, éperlans, hareng, maquereau
poulpe: poulpe
spaghetti: spaghetti, linguine, capellini, spaghettini, spaghetti complets
cannelloni: cannellonis
vermicelles-riz: vermicelles de riz, vermicelles de soja, vermicelles chinois, vermicelles, cheveux d’ange, nouilles de riz
galettes-riz: galettes de riz, feuilles de riz
boulgour: boulgour, blé, blé tendre, ebly, épeautre, petit épeautre, orge, frik, sarrasin, kasha
chapelure: chapelure, chapelure panko, panko
haricots-noirs: haricots noirs
flageolets: flageolets
anchois: anchois, anchois à l’huile
vinaigrette: vinaigrette
huile-tournesol: huile de tournesol, huile, huile de colza, huile de friture, huile d’arachide, huile de maïs, huile de soja, huile de pépins de raisin, huile de palme
sauce-piquante: sauce piquante, tabasco, sriracha, sauce chili
chips-tortilla: chips tortilla, tortillas chips, chips de maïs, croustilles de maïs
gressins: gressins, bâtonnets salés, torsades au fromage
feuille-brick: feuilles de brick, pâte filo
nuoc-mam: nuoc-mâm, sauce poisson, sauce huître
muesli: muesli, muesli croustillant, granola
boudoirs: biscuits cuillère, boudoirs, biscuits roses de Reims
speculoos: spéculoos
biscuits-fourres: biscuits fourrés, biscuits au chocolat, biscuits petit-déjeuner, gâteaux goûter, goûters
biscuits-noirs: oreo
barre-chocolat: barres chocolatées, barres protéinées
chewing-gum: chewing-gum
rochers: rochers, boîte de chocolats, rocher praliné, bonbons chocolat, bouchées chocolat, papillotes, chocolats de Noël
sucre-glace: sucre glace, sucre glace vanillé
poudre-amande: poudre d’amande, poudre de noisette, noisettes en poudre
creme-marrons: crème de marrons
fecule: fécule de maïs, fécule de pomme de terre
chocolat-poudre: chocolat en poudre, chocolat chaud, protéines en poudre
sucre-vanille: sucre vanillé
brosse-dents: brosse à dents, brosse à dents électrique, recharges brosse à dents, brosse à dents bébé
apres-shampoing: après-shampoing, démêlant, masque cheveux, soin cheveux
serviettes-bain: serviettes de bain, serviettes de toilette, gants de toilette, essuie-mains, bonnet de douche
eau-micellaire: eau micellaire, démaquillant, lait démaquillant, tonique visage, eau nettoyante bébé
coupe-ongles: coupe-ongles, lime à ongles, ciseaux à ongles, pince à épiler
dissolvant: dissolvant, acétone, alcool à 70, alcool à 90
adoucissant: adoucissant, assouplissant
bicarbonate: bicarbonate, cristaux de soude, percarbonate, acide citrique
sel-lave-vaisselle: sel régénérant, sel lave-vaisselle, sel adoucisseur, sel de déneigement
desodorisant: désodorisant
diffuseur: parfum d’ambiance, diffuseur
nettoyant-wc: nettoyant WC, produit WC
brosse-wc: brosse WC
cintre: cintres
assiettes: assiettes
verres: verres
couteau: couteau, économe
tasse: tasses
gourde: gourde, thermos
casserole: casserole, couvercle
moule-gateau: moule à gâteau, moules à muffins
cable: chargeur, câble USB
multiprise: multiprise, rallonge
tournevis: tournevis, vis, clous
lampe-poche: lampe de poche
parapluie: parapluie
oreiller: oreiller
draps: draps, housse de couette
bouillotte: bouillotte
buches-bois: bois de chauffage, granulés de bois
croquettes-chat: croquettes chat, croquettes chaton, croquettes chat stérilisé, nourriture chat
friandises-chat: friandises chat
pipette-puces: anti-puces, pipette anti-puces, gouttes anti-puces
jouet-chat: jouet chat
arbre-chat: arbre à chat, griffoir
aquarium: aquarium, filtre aquarium, nourriture poisson
cage: cage, graines pour canari
brosse-animal: brosse chien, brosse chat
tapis-educateur: tapis éducateur
sacs-crottes: sacs à crottes
panier-animal: panier chien, panier chat
tire-lait: tire-lait
plantain: bananes plantains
nectarine: nectarine, nectarine blanche, brugnon
mache: mâche, pourpier, jeunes pousses
carottes-rapees: carottes râpées fraîches, carottes râpées
pomme-golden: pomme golden, pomme canada
pomme-granny: pomme granny
pois-gourmands: pois gourmands, haricots plats, haricots mange-tout
durian: durian, fruit du jacquier
gombo: gombo
citronnelle: citronnelle
chou-rave: chou-rave
radis-noir: radis noir
test-grossesse: test de grossesse, test d’ovulation
semelles: semelles
bougies-chiffres: bougies chiffres, bougies d’anniversaire
briquet: briquet, allume-gaz
ramette: ramette de papier, papier imprimante, papier A4
cure-dents: cure-dents, piques en bois, piques apéritif
risotto: risotto, risotto surgelé
riz-cantonais: riz cantonais, riz cantonais préparé
hachis-parmentier: hachis parmentier, hachis parmentier surgelé
cassoulet: cassoulet
chili: chili con carne
ratatouille: ratatouille, ratatouille fraîche, ratatouille surgelée
tiramisu: tiramisu
riz-au-lait: riz au lait, semoule au lait, gâteau de riz
mousse-chocolat: mousse au chocolat, mousse au chocolat en poudre
gateau-chocolat: gâteau au chocolat, moelleux au chocolat, fondant au chocolat, forêt-noire
charlotte: charlotte aux fraises, charlotte
pastilla: pastilla
tortilla-espagnole: tortilla espagnole
omelette: omelette
verrines: verrines
salade-pates: salade de pâtes
salade-nicoise: salade niçoise, salade composée
salade-cesar: salade césar
salade-grecque: salade grecque
poke: poke bowl
tomates-farcies: tomates farcies
chou-farci: chou farci
courgettes-farcies: courgettes farcies
blanquette: blanquette préparée, blanquette en boîte
tajine: tajine
poulet-curry: poulet curry riz
pates-bolognaise: pâtes à la bolognaise
pates-carbonara: pâtes carbonara
mac-cheese: mac and cheese
oeufs-mimosa: œufs mimosa
fish-and-chips: fish and chips
nouilles-sautees: nouilles sautées, nouilles yakisoba
cake-sale: cake salé
truffes-chocolat: truffes en chocolat
saucisses-lentilles: saucisses lentilles, petit salé aux lentilles
galette-complete: galettes complètes, crêpes salées, galettes de sarrasin
soupe-miso: soupe miso, soupe chinoise, soupe thaï
soupe-legumes: soupe de légumes, chorba, harira
soupe-oignon: soupe à l’oignon
pancakes: pancakes, pancakes surgelés, préparation pancakes
gateau-yaourt: gâteau au yaourt
clafoutis: clafoutis frais
bugnes: bugnes
confiture-abricot: confiture d’abricots, marmelade d’orange, marmelade, confiture de pêches, confiture de mirabelles, confiture d’oranges
confiture-myrtille: confiture de myrtilles, confiture de figues, confiture de mûres, confiture de cassis, confiture de prunes, confiture de cerises noires
raisins-secs: raisins secs, cranberries séchées, baies séchées, baies de goji
abricots-secs: abricots secs, mangue séchée, pêches séchées
noix-pecan: noix de pécan
chocolat-blanc: chocolat blanc
chocolat-noir: chocolat noir, chocolat pâtissier, chocolat à cuire, chocolat de couverture
the-vert: thé vert, thé matcha, thé à la menthe, thé blanc
corn-flakes: corn flakes
lentilles-corail: lentilles corail
poivron-jaune: poivron jaune
poivron-vert: poivron vert
chou-blanc: chou blanc, chou cabus, chou pointu
coquillettes: coquillettes
riz-complet: riz complet, riz brun, riz rouge
mais-boite: maïs en boîte
petits-pois-boite: petits pois en conserve
fruits-sirop: fruits au sirop, pêches au sirop, ananas au sirop, abricots au sirop, poires au sirop
olives-noires: olives noires, olives kalamata
yaourt-vanille: yaourt vanille, yaourt à la vanille, crème dessert vanille
opera: opéra, trianon, royal chocolat
tarte-chocolat: tarte au chocolat
tarte-myrtilles: tarte aux myrtilles
coleslaw: coleslaw, salade de choux, céleri rémoulade
salade-piemontaise: salade piémontaise, salade de pommes de terre
salade-riz: salade de riz, salade de riz au thon
pizza-fromages: pizza 4 fromages, flammekueche, tarte flambée
rosti: rösti, galettes de pommes de terre, galettes de pommes de terre râpées
potatoes: potatoes, wedges, pommes sautées, pommes rissolées, pommes de terre rissolées
boulettes: boulettes, boulettes de bœuf, boulettes d’agneau, boulettes de viande, kefta
gomme: gomme
regle: règle, compas, équerre
agrafeuse: agrafeuse, agrafes
trombones: trombones, punaises
classeur: classeur, pochettes plastiques, intercalaires
peinture: peinture, kit créatif, pinceau
pate-modeler: pâte à modeler
feutres: feutres, marqueurs, surligneur
calendrier: calendrier, agenda
ciseaux: ciseaux, ciseaux de cuisine
colle: colle, bâton de colle, colle forte
crayons: crayons, crayons de couleur, taille-crayon, crayon
pailles: pailles
saladier: saladier
sirop-toux: sirop pour la toux, sirop contre la toux
planche-decouper: planche à découper
ouvre-boite: ouvre-boîte
tire-bouchon: tire-bouchon
glaciere: glacière, sac isotherme
bocaux: bocaux, bocal
sac-dos: sac à dos, cartable
serpillere: serpillière, balai espagnol, balai à franges, recharge balai
piege-souris: piège à souris, mort aux rats
arrosoir: arrosoir
baume-levres: baume à lèvres, stick à lèvres
mascara: mascara, eyeliner, faux cils, crayon yeux
masque: masques, masques chirurgicaux
chouchous: chouchous, élastiques à cheveux, élastiques, bandeau cheveux, barrettes
fleur-douche: fleur de douche, gants exfoliants
spray-nasal: spray nasal, spray gorge
`,F={fruits:"cagette-legumes",boulangerie:"pain-campagne",boucherie:"charcuterie",cremerie:"fromage-frais",traiteur:"plat-cuisine",epicerie:"conserve",sucre:"biscuits",boissons:"limonade",bebe:"biberon",hygiene:"savon-liquide",maison:"spray-nettoyant",animaux:"croquettes",surgeles:"glacons",autres:"sac-courses"},rs={fruits:[["Fruits","panier-fruits pomme pomme-golden pomme-granny poire banane plantain orange clementine citron citron-vert pamplemousse kiwi raisin raisin-blanc fraise framboise myrtille mure groseille cassis cerise fruits-rouges abricot peche nectarine prune mirabelle melon pasteque ananas mangue litchi fruit-passion papaye durian goyave grenade kaki figue figue-barbarie coing noix-coco noix dattes kumquat carambole fruit-dragon physalis noisettes amandes rhubarbe"],["Légumes","cagette-legumes pomme-de-terre patate-douce frites carotte carottes-rapees tomate tomates-cerises salade mache roquette oignon oignon-rouge oignon-nouveau echalote ail courgette aubergine poivron poivron-vert poivron-jaune concombre avocat champignon brocoli chou-fleur chou chou-blanc haricots-verts pois-gourmands petits-pois epinards poireau radis radis-noir chou-rave gombo *"],["Herbes fraîches","persil coriandre basilic menthe ciboulette citronnelle thym romarin laurier aneth sauge"]],boulangerie:[["Pains","baguette pain-long pain-campagne pain-complet pain-cereales pain-de-mie pain-burger pain-hot-dog pain-pita naan blinis tortillas fougasse focaccia ciabatta biscottes bagel pain-epices bretzel"],["Viennoiseries","croissant pain-chocolat pain-raisins chausson-pommes palmier chouquettes brioche panettone pain-au-lait"],["Gâteaux et desserts","*"]],boucherie:[["Viandes","steak steak-hache escalope-veau viande-hachee boulettes viande-morceaux roti gigot cotelette brochette os-moelle foie"],["Volailles","poulet dinde escalope poulet-roti magret pane"],["Charcuterie","jambon jambon-cru lardons bacon saucisses knacks merguez chipolatas saucisson chorizo boudin terrine rillettes pate-croute foie-gras charcuterie choucroute beurre"],["Poissons et fruits de mer","poisson sardines-fraiches filet-poisson saumon saumon-fume thon crevettes moules poulpe *"]],cremerie:[["Lait, beurre et œufs","lait lait-vegetal lait-chocolate beurre creme creme-liquide chantilly oeufs"],["Fromages","fromage fromage-rape comte raclette mozzarella chevre feta camembert brie tomme bleu parmesan cheddar fromage-frais"],["Yaourts et desserts","yaourt yaourt-vanille fromage-blanc yaourt-boire petits-suisses creme-dessert mousse-chocolat tiramisu riz-au-lait profiteroles clafoutis flan compote pates-fruits"],["Pâtes fraîches et végétal","pates pates-fraiches ravioli gnocchi pate-tarte feuille-brick pizza *"]],traiteur:[["Salades et tartinades","taboule coleslaw salade-riz salade-piemontaise salade-pates salade-nicoise salade-cesar salade-grecque carottes-rapees poke macedoine houmous tarama guacamole fromage-frais terrine olives charcuterie conserve panier-fruits salade-fruits verrines rillettes"],["Cuisines du monde","sushi nems rouleaux-printemps samoussa gyoza nouilles nouilles-sautees riz-cantonais poulet-curry soupe-miso tajine pastilla falafel croquettes-pdt nuggets couscous paella"],["Plats, tartes et sandwichs","*"]],epicerie:[["Pâtes, riz et légumes secs","pates coquillettes spaghetti cannelloni riz riz-complet riz-cantonais risotto semoule boulgour chapelure quinoa nouilles nouilles-sautees vermicelles-riz galettes-riz lasagnes gnocchi mac-cheese ravioli puree lentilles lentilles-corail pois-chiches haricots-blancs flageolets haricots-rouges haricots-noirs samoussa feuille-brick tacos sandwich"],["Conserves et soupes","conserve mais-boite petits-pois-boite fruits-sirop macedoine salade-fruits ratatouille cassoulet chili blanquette saucisses-lentilles sauce-tomate concentre-tomate tomates-sechees mais thon sardines anchois rillettes soupe soupe-legumes soupe-oignon soupe-miso bouillon lait-coco pousses-soja chataigne algues choucroute compote terrine truffe"],["Sauces, huiles et condiments","huile huile-tournesol vinaigre vinaigrette sauce-soja nuoc-mam moutarde mayonnaise ketchup sauce sauce-piquante pesto harissa olives olives-noires cornichons capres citron oignon ail confiture pates-fruits beurre beurre-cacahuete pate-a-tartiner dattes"],["Épices et herbes","sel poivre epices paprika curcuma cumin herbes-sechees thym laurier muscade cannelle clou-girofle anis-etoile safran graines gingembre piment levure"],["Apéritif","chips chips-tortilla crackers bretzel gressins cacahuetes pistaches noix-cajou amandes noix pop-corn feuilletes houmous tortillas"],["Et aussi","*"]],sucre:[["Gâteaux et biscuits","biscuits biscuits-fourres biscuits-noirs speculoos boudoirs cookies madeleines brownie gateau-chocolat cake gaufre pain-epices crepes pancakes barre-cereales barre-chocolat brioche panettone pain-au-lait tarte-pommes"],["Petit déjeuner","cafe capsules-cafe the the-vert infusion the-glace cacao chocolat-poudre cereales corn-flakes avoine muesli confiture confiture-abricot confiture-myrtille creme-marrons miel pate-a-tartiner beurre-cacahuete biscottes sirop-erable compote"],["Chocolat et bonbons","chocolat chocolat-noir chocolat-blanc rochers truffes-chocolat oeufs-chocolat bonbons chewing-gum sucette guimauve caramel reglisse nougat meringue pates-fruits pop-corn"],["Pour la pâtisserie","farine fecule sucre sucre-glace sucre-roux levure vanille sucre-vanille fleur-oranger cannelle pepites-chocolat lait-concentre pate-tarte muffin huile-essentielle semoule galette-rois gateau-anniversaire bougies-chiffres mousse-chocolat tarte-fraises poudre-amande sirop-canne"],["Fruits secs","fruits-secs raisins-secs abricots-secs pruneaux dattes amandes pistaches noix noix-pecan noisettes noix-cajou noix-coco graines"],["Et aussi","*"]],boissons:[["Sans alcool","eau eau-gazeuse eau-aromatisee tonic jus-orange jus-multifruits jus-pomme jus-raisin jus-ananas jus-mangue jus-tomate smoothie limonade soda soda-zero soda-orange soda-citron boisson-energisante boisson-sport the-glace cafe-glace kombucha sirop sirop-menthe sirop-citron sirop-canne sirop-erable lait-vegetal"],["Avec alcool","vin vin-blanc rose champagne biere biere-pression cidre cocktail mojito martini *"]],bebe:[["Le change","couches lingettes coton creme-soin"],["Les repas","lait-poudre biberon tire-lait petit-pot cereales-bebe gourde-bebe bavoir assiette-bebe"],["Le bain et les soins","gel-douche shampoing savon huile-essentielle serum-dosettes mouche-bebe thermometre dentifrice brosse-dents eau-micellaire"],["Dodo, habits et jeux","tetine doudou veilleuse gigoteuse body-bebe hochet *"]],hygiene:[["Toilette","papier-toilette mouchoirs savon savon-liquide gel-douche shampoing apres-shampoing dentifrice brosse-dents bain-bouche fil-dentaire deodorant coton coton-tiges rasoir mousse-raser serviettes-hygieniques tampons lingettes eponge fleur-douche torchon serviettes-bain"],["Soins et beauté","creme-soin creme-solaire eau-micellaire parfum maquillage mascara baume-levres vernis dissolvant coupe-ongles brosse-cheveux chouchous laque huile-essentielle fleur-oranger chaussettes semelles"],["Pharmacie","medicaments sirop-toux spray-nasal masque pansements vitamines thermometre test-grossesse *"]],maison:[["Ménage","essuie-tout liquide-vaisselle pastilles-lave-vaisselle sel-lave-vaisselle eponge lessive adoucissant bicarbonate spray-nettoyant javel nettoyant-wc vinaigre sac-poubelle gants-menage balai serpillere brosse-wc seau torchon serviettes-bain draps oreiller insecticide piege-souris savon savon-liquide lingettes pinces-linge cintre parfum diffuseur desodorisant laque vernis dissolvant creme-soin"],["Cuisine et table","papier-alu film-alimentaire papier-cuisson sacs-congelation boite-conservation bocaux glaciere filtres-cafe gobelets pailles couverts couteau planche-decouper ouvre-boite tire-bouchon ciseaux assiettes saladier verres tasse gourde serviettes-papier poele casserole moule-gateau cure-dents sac-cabas sac-dos glacons"],["Papeterie, cadeaux et fêtes","cahier classeur calendrier ramette stylos feutres crayons gomme regle colle agrafeuse trombones peinture pate-modeler livre journal enveloppe scotch papier-cadeau jouet ballons gateau-anniversaire bougies-chiffres sapin"],["Maison et jardin","piles ampoule bougie allumettes briquet bricolage tournevis cable multiprise lampe-poche charbon buches-bois fleurs plante arrosoir parapluie *"]],surgeles:[["Légumes et frites","legumes-surgeles frites potatoes rosti croquettes-pdt onion-rings puree ratatouille petits-pois haricots-verts epinards brocoli chou-fleur carotte courgette poivron champignon cepes haricots-beurre feves choux-bruxelles potiron oignon echalote ail basilic persil ciboulette avocat manioc laurier"],["Viandes et poissons","poisson-pane fish-and-chips filet-poisson poisson saumon crevettes calamar moules saint-jacques nuggets pane steak steak-hache viande-hachee escargots"],["Plats tout prêts","pizza pizza-fromages lasagnes quiche plat-cuisine gratin burger tacos brioche-vapeur risotto hachis-parmentier *"],["Pains et desserts","baguette pain-long croissant pain-chocolat pain-pita naan pate-tarte tarte-pommes gaufre crepes pancakes macarons eclair churros brownie beignets"],["Glaces","glace glace-chocolat glace-fraise glace-pistache buche-glacee vacherin-glace mochi-glace esquimau cornet-glace sorbet creme-dessert profiteroles glacons buche"],["Fruits","fruits-rouges framboise myrtille mangue panier-fruits fraise"]]},is=`
coca,coca-cola,coca cola,cocacola,coke,pepsi,coca cherry,cherry coke,coca vanille,dr pepper,breizh cola,corsica cola,royal crown cola,inca kola,mecca cola,selecto,hamoud,hamoud boualem,big red,irn bru,barr,chinotto,almdudler,vita cola,afri cola,fritz kola,fritz cola,guarana antarctica=soda
coca zéro,coca zero,coca cola zéro,coca-cola zéro,coca cola zero,coca light,coca cola light,diet coke,coke zero,coca sans sucre,pepsi max,pepsi zéro,pepsi light,pepsi black,cola light,cola zero,coca-cola sin azúcar,coca sin azúcar=soda zéro
fanta,fanta orange,orangina,orangina rouge,fanta zéro,sunkist,san pellegrino aranciata,aranciata,mirinda,crush,tango*,sumol,trina,trinaranjus,bitter san pellegrino=soda à l’orange
sprite,seven up,7up,7 up,fanta citron,fanta lemon,gini,mountain dew,schweppes agrumes,schweppes citron,schweppes lemon,sprite zéro,lilt,kas*,mezzo mix,limonata san pellegrino,san pellegrino limonata,finley*,starry*,fanta limón,fanta limon,fanta limone,fanta limão,fanta zitrone=soda au citron
schweppes,indian tonic,fever tree,fever-tree,thomas henry,schweppes tonic=tonic
canada dry,schweppes ginger ale=ginger ale
lorina,la mortuacienne,elixia,geyser,fanta blanc,fentimans=limonade
oasis,oasis tropical,oasis pomme cassis framboise,tropico,banga,capri-sun,capri sun,caprisun,capri-sonne,sunny delight,sunny d,tropicana,innocent*,joker*,minute maid,pago,pulco,andros jus,granini,réa,rea*,cidou,jafaden,pressade,vitabio jus,ocean spray,j2o,ribena,robinsons,hohes c,zuegg,santal,compal,yoo-hoo,welch’s,mott’s,simply orange,paquito,fruit shoot,jumex=jus de fruits
lipton,lipton ice tea,lipton green,ice tea,icetea,ice-tea,ice tea pêche,ice tea mangue,fuze tea,fuzetea,nestea,may tea,maytea,arizona,arizona tea,pure leaf,snapple,estathé,san benedetto thé=thé glacé
red bull,redbull,monster,monster energy,rockstar*,burn*,dark dog,crazy tiger,battery*,celsius*,prime energy,bang energy,nos*,effect*,v energy,relentless,5 hour energy=boisson énergisante
powerade,gatorade,isostar,vitaminwater,vitamin water,prime hydration,prime*,aquarius*,lucozade,energade,overstim’s,overstims,liquid iv=boisson isotonique
evian,volvic,vittel,contrex,cristaline,cristalline,montcalm,wattwiller,rozana,sidi ali,ain saiss,saida,ifri,smartwater,dasani,aquafina,fiji water,volvic juicy,highland spring,buxton,spa reine,bru plate,gerolsteiner naturell,font vella,bezoya,solan de cabras,luso,levissima,sant’anna,acqua panna=eau
perrier,badoit,san pellegrino,salvetat,la salvetat,quézac,quezac,saint-yorre,saint yorre,st yorre,vichy célestins,vichy saint-yorre,vichy catalan,rozana gazeuse,san benedetto,gerolsteiner,topo chico,la croix*,oulmès,oulmes,ferrarelle,pedras salgadas,spa intense,sodastream=eau gazeuse
volvic citron,volvic fraise,badoit bulles de fruits,perrier citron,vittel fruits,contrex green,hint water=eau aromatisée
teisseire,moulin de valdonne,monin,sirop sport,routin,bigallet,giffard=sirop
karma*,karma kombucha,captain kombucha,gt’s=kombucha
cacolac,candy up,candy’up,candyup,lactel max,mars drink,yazoo,chocomel,cécémel,cecemel,cola cao drink=lait chocolaté
starbucks,starbucks caffè latte,emmi caffè latte,emmi caffe latte,nescafé frappé=café glacé
alpro,bjorg,sojasun boisson,oatly,provamel,isola bio,califia,califia farms,silk*,rude health,la mandorle,hafer die alternative=lait végétal

heineken,kronenbourg,kro,1664,seize,leffe,corona*,corona extra,hoegaarden,grimbergen,carlsberg,affligem,stella artois,pelforth,pelforth brune,guinness,chimay,duvel,desperados,despe,despé,skoll,chouffe,la chouffe,kwak,karmeliet,tripel karmeliet,delirium,delirium tremens,jupiler,maes,jenlain,ch’ti,la goudale,goudale,pietra,meteor,fischer*,adelscott,budweiser,bud light,bud*,coors,coors light,miller lite,modelo,modelo especial,tecate,dos equis,sol*,san miguel,estrella*,estrella damm,estrella galicia,mahou,cruzcampo,alhambra*,moretti,peroni,nastro azzurro,ichnusa,super bock,sagres,brahma,skol,antarctica,beck’s,becks,warsteiner,krombacher,bitburger,paulaner,erdinger,franziskaner,augustiner,veltins,radeberger,asahi,sapporo,kirin,tsingtao,singha,chang*,bintang,kingfisher*,cobra*,brewdog,punk ipa,ipa,lagunitas,blue moon,newcastle brown ale,john smith’s,tennent’s,foster’s,castel*,flag*,33 export,casablanca bière,celtia,tango bière=bière
tourtel,tourtel twist,buckler,heineken 0.0,heineken zéro,1664 sans alcool,leffe sans alcool,corona cero,bavaria 0.0=bière sans alcool
ricard,pastis 51,51*,pernod,casanis,duval,henri bardouin,janot,pastis duval=pastis
jack daniel’s,jack daniels,jack daniel,jim beam,johnnie walker,johnny walker,chivas,chivas regal,ballantine’s,ballantines,jameson,william lawson’s,william lawson,label 5,j&b,glenfiddich,glenlivet,the glenlivet,lagavulin,laphroaig,talisker,aberlour,cardhu,macallan,nikka,famous grouse,clan campbell,maker’s mark,four roses,bulleit,wild turkey,grant’s=whisky
bacardi,havana club,captain morgan,old nick,saint james,negrita,la mauny,diplomatico,don papa,kraken,trois rivières,clément rhum,rhum clément,damoiseau,dillon*,bacardi breezer=rhum
absolut,absolut vodka,smirnoff,grey goose,poliakov,eristoff,belvedere,sobieski,zubrowka,żubrówka,ciroc,cîroc,stolichnaya,skyy vodka,tito’s=vodka
bombay sapphire,bombay,hendrick’s,hendricks,gordon’s,gordons,tanqueray,beefeater,citadelle,larios,puerto de indias,monkey 47,gibson’s=gin
malibu,get 27,get 31,baileys,bailey’s,jägermeister,jagermeister,jäger,suze,soho*,passoa,manzana,manzana verde,chartreuse,bénédictine,benedictine,génépi,genepi,fernet branca,licor 43,sheridan’s,disaronno liqueur=liqueur
kahlua,kahlúa,tia maria=liqueur de café
cointreau,grand marnier,curaçao=liqueur d’orange
disaronno=amaretto
aperol=apérol
martini bianco,martini rosso,cinzano,noilly prat,dubonnet,byrrh=martini
jose cuervo,josé cuervo,sierra tequila,patron*,patrón,don julio,olmeca,casamigos=tequila
hennessy,rémy martin,remy martin,courvoisier,martell=cognac
porto cruz,sandeman,offley=porto
moët,moet,moët et chandon,moët & chandon,veuve clicquot,ruinart,dom pérignon,dom perignon,mumm,taittinger,pommery,nicolas feuillatte,bollinger,laurent perrier,laurent-perrier,piper heidsieck,krug,mercier*,lanson*=champagne
café de paris,freixenet,martini asti,asti,cava,veuve ambal,kriter,wolfberger=mousseux
champomy,robby bubble=jus de pomme pétillant
savanna*,strongbow,magners,kopparberg,somersby,val de rance,loïc raison,loic raison,écusson,ecusson=cidre
jp chenet,jp. chenet,mouton cadet,cellier des dauphins,yellow tail,vieux papes,la villageoise=vin
listel,gris de gris,mateus=rosé

lactel,candia,lait candia,lait lactel,lactel bio,viva*,grandlait,grandlait,cœur de lait,régilait liquide,parmalat,puleva,central lechera asturiana,pascual,mimosa*,agros,müllermilch,weihenstephan,cravendale,fairlife,horizon organic,matin léger=lait
régilait,regilait,france lait=lait en poudre
gloria*,lait gloria,nestlé sucré,nestlé concentré,régilait concentré,carnation*,leche condensada=lait concentré
président beurre,elle & vire beurre,elle et vire beurre,paysan breton,lurpak,kerrygold,bridel*,bordeau chesnel beurre,échiré,echire,grand fermage,land o lakes,land o’lakes,le gall=beurre
st hubert,saint hubert,saint-hubert,fruit d’or,planta fin,plantafin,planta,primevère,becel,flora*,rama*,tulipan,proactiv,i can’t believe it’s not butter=margarine
elle & vire,elle et vire,elle-et-vire,bridélice,bridelice,fleurette président,yoplait crème,isigny,isigny sainte-mère=crème liquide
président*,camembert président,le rustique,lepetit,cœur de lion,coeur de lion,gillot,lanquetot=camembert
kiri,kiri goûter,vache qui rit,la vache qui rit,saint môret,saint moret,st moret,st môret,boursin,philadelphia,tartare ail et fines herbes,tartare*,cantadou,rondelé,madame loïk,madame loik,carré frais,samos,laughing cow,dairylea,boursin cuisine=fromage frais
entremont,entremont râpé,président râpé,giovanni ferrari râpé=fromage râpé
rippoz,richesmonts,raclette richesmonts,raclette entremont=fromage à raclette
galbani,mozzarella galbani,santa lucia,maestrella=mozzarella
giovanni ferrari=parmesan
soignon,chavroux,petit billy=chèvre
salakis,islos=feta
port salut,saint paulin=port-salut
hochland,toastinette,toastinettes,kraft singles,leerdammer toastissimo,croque-emmental=fromage en tranches
ficello,kiri dippi,kiri pic,vache qui rit pik et croq,cheestrings,babybel mini=babybel
activia,yoplait,danone,velouté danone,la laitière,mamie nova,perle de lait,rians,les 2 vaches,les deux vaches,malo,weight watchers yaourt,taillefine,sveltesse,oikos,chobani,fage,müller yaourt,ehrmann,yaourt malo,bio danone,activia nature,nova*=yaourt nature
panier de yoplait,la laitière fraise,danone fruits,recette crémeuse,yoplait panier=yaourt aux fruits
yop,actimel,danonino à boire,p’tit yop,danao,yakult,danup,hipro boire=yaourt à boire
petits filous,petit filou,petits gervais,gervais*,danonino,petits musclés,petit suisse,kiri lait frais,paturages petits suisses=petits-suisses
calin+,jockey*,calin fromage blanc,fjord*,milky food fromage blanc=fromage blanc
isey skyr,arla skyr,skyr danone,siggi,siggi’s=skyr
hipro,hi pro,hipro danone,arla protein,ehrmann high protein=yaourt protéiné
sojasun,sojasun nature,alpro yaourt,andros gourmand et végétal,sojade=yaourt végétal
danette,danette chocolat,danette vanille,mont blanc crème,mont blanc*,la laitière crème,liégeois la laitière,viennois,milky way dessert,paturette,daim mousse,flanby,la laitière petits pots=crème dessert
bonne maman mousse,mousse nestlé,nestlé mousse au chocolat=mousse au chocolat
pom’potes,pom potes,pom’pote,pompotes,pompote,materne,andros*,compote andros,charles et alice,charles & alice,vergers gourmands,gogo squeez=gourdes de compote
loué*,œufs loué,matines,mâtines,lustucru œufs,cocorette=œufs
tofutti,sojami,taifun=tofu
céréal bio,cereal bio,garden gourmet,beyond meat,impossible burger,hari&co,hari & co,la vie bacon,happyvore,heura,quorn=steak végétal
lustucru pâtes fraîches,lustucru frais,giovanni rana,rana*=pâtes fraîches
lustucru gnocchi,gnocchi lustucru=gnocchis
croustipâte,croustipate,herta pâte,pâte herta,trésor de grand mère=pâte brisée

charal,steak charal,bigard,socopa,jean rozé,convivial*=steak haché
père dodu,pere dodu,maître coq,maitre coq,croustibat poulet=cordon bleu
le gaulois,duc*,loué poulet,poulet de loué,poulet loué,label rouge=poulet
herta,fleury michon,madrange,brocéliande,broceliande,paul prédault,paul predault,monique ranou,jean caby jambon,aoste blanc,campofrío,campofrio,el pozo,oscar mayer=jambon
aoste*,jambon aoste,parma ham=jambon cru
knacki,knackis,knacki ball,strasbourg herta=saucisses de Strasbourg
justin bridou,cochonou,bâton de berger,baton de berger,bastides,salaisons lyonnaises,mirepoix*=saucisson sec
mini saucissons,jean caby=saucisses cocktail
bordeau chesnel,bordeau-chesnel=rillettes
hénaff,henaff,pâté henaff,mère poulard pâté=pâté
delpeyrat,labeyrie,montfort,comtesse du barry=foie gras
labeyrie saumon,saumon labeyrie,delpeyrat saumon=saumon fumé
coraya,fleury michon surimi=surimi
tipiak brochettes=brochettes

harrys,harry’s,jacquet,pain harrys,la boulangère pain de mie,100% mie,wonder bread,hovis,warburtons,bimbo*,mulino bianco pane,golden toast=pain de mie
brioche pasquier,la boulangère,la boulangere,doowap,brioche harrys,la fournée dorée=brioche
pitch,pasquier pitch,pitch pasquier=pitch
old el paso,old el paso tortillas,mission tortillas,santa maria tex mex=kit fajitas
heudebert,pasquier biscottes,chabrior biscottes=biscottes
wasa,krisprolls,krisprolls complets,finn crisp,ryvita=pain grillé suédois
cracotte,gerblé cracottes,le pain des fleurs=tartines craquantes

barilla,panzani,lustucru,rummo,de cecco,buitoni pâtes,garofalo,rivoire et carret,rivoire & carret,alpina savoie,de cecco spaghetti,gallo*,la molisana,birkel=pâtes
uncle ben’s,uncle bens,ben’s original,taureau ailé,taureau aile,lustucru riz,riz perliflor,perliflor,vivien paille,tilda,sos*,riso gallo,reis fit,minute rice=riz
tipiak couscous,tipiak,ferrero couscous,dari*,garbit couscous=semoule
garbit*,garbit couscous royal=couscous en boîte
mousline,purée mousline=purée en flocons
bonduelle,cassegrain,d’aucy,daucy,géant vert,geant vert,green giant,saint éloi=conserves
géant vert maïs,maïs géant vert,maïs bonduelle=maïs
william saurin,zapetti,raviolis buitoni,panzani raviolis=raviolis en boîte
raynal et roquelaure,raynal & roquelaure=cassoulet
petit navire,saupiquet,thon petit navire,thon saupiquet,john west,starkist,bumble bee,rio mare,calvo*,isabel*,nixe=thon
connétable,connetable,la belle-iloise,la belle iloise,parmentier sardines,les mouettes d’arvor,phare d’eckmühl=sardines
heinz beans,heinz beanz,baked beans=haricots blancs à la tomate
knorr,royco,royco minute,maggi soupe=soupe déshydratée
liebig,pursoup’,pursoup,knorr soupe,créaline,campbell’s,campbells=soupe en brique
alvalle,gazpacho alvalle=gaspacho
kub or,kub maggi,maggi kub,bouillon kub,knorr bouillon,cube maggi,cubes maggi,cube knorr,jumbo cube,jumbo bouillon,oxo=bouillon cube
maggi=arôme maggi
bolino,yum yum,yumyum,indomie,cup noodles,nissin,sam yang,samyang,buldak,shin ramyun,nongshim,mama nouilles,top ramen,maruchan,pot noodle=nouilles instantanées
suzi wan,suzi-wan,ayam nouilles,tanoshi=nouilles chinoises
kikkoman,suzi wan soja,lee kum kee,la choy=sauce soja
ayam,aroy-d,chaokoh=lait de coco
heinz,heinz ketchup,ketchup heinz,ketchup amora,hunt’s=ketchup
amora mayonnaise,mayonnaise amora,bénédicta,benedicta,hellmann’s,hellmanns,lesieur mayonnaise,thomy=mayonnaise
amora,maille,savora,moutarde amora,moutarde maille,fallot,grey poupon,french’s,colman’s=moutarde
maille cornichons,cornichons amora=cornichons
amora vinaigrette,puget vinaigrette,lesieur vinaigrette=vinaigrette
tabasco,sriracha tuong ot,cholula,frank’s red hot,franks red hot,nando’s,valentina*=sauce piquante
hp sauce,sweet baby ray’s,a1 sauce=sauce barbecue
lea & perrins,lea et perrins,lea perrins=sauce worcestershire
barilla sauce,sauce barilla,sauce panzani,panzani sauce,panzani tomacouli,tomacouli,heinz tomato frito,dolmio,ragu*,prego*,rao’s,zapetti sauce,buitoni sauce=sauce tomate
pesto barilla,barilla pesto,pesto panzani=pesto
puget,carapelli,terra delyssa,alexis munoz,bertolli,carbonell=huile d’olive
lesieur,isio 4,isio4,cœur de tournesol,fruit d’or huile,oliol,rustica*,végétaline,crisco,mazola,wesson=huile de tournesol
ducros,ducros épices,mccormick,albert ménès,albert menes=mélange d’épices
la baleine,cérébos,cerebos,sel la baleine,morton salt,maldon=sel
lay’s,lays,pringles,vico,bret’s,brets,tyrrell’s,tyrrells,kettle chips,walkers,ruffles,cheetos,utz,san carlo,tayto,chio chips,funny-frisch,super u chips=chips
doritos,tostitos,santitas,takis=tortillas chips
bénénuts,benenuts,menguy’s,menguys,planters,daco bello=cacahuètes
belin,triscuits,minizza,crackers belin,ritz*,ritz crackers,cheez-it,cheez it,goldfish*,michel et augustin,michel & augustin,michel et augustin apéro,tuc,croustilles belin=crackers apéritif
curly,snacky,wotsits,bugles,3d’s,3d’s bugles,twinuts=curly
monster munch,croky*=monster munch
apérivrais,aperivrais,apéricube,apericube,apéricubes=apéricubes
sodebo*,sodebo sandwich,daunat,sandwich sodebo=sandwich
sodebo pizza,pizza sodebo=pizza fraîche
lunch box sodebo,pastabox,pasta box,box sodebo,weight watchers plat,marie*,plat marie,fleury michon plat,william saurin plat=plat cuisiné

nutella,nocciolata,nutella biready,ovomaltine crunchy,milka tartinable,bonne maman tartiner,duo penotti,nocilla=pâte à tartiner
skippy,jif*,peter pan peanut butter,menguy’s beurre de cacahuète,reese’s beurre=beurre de cacahuète
bonne maman,andros confiture,saint dalfour,st dalfour,lucien georgelin,smucker’s,hero confiture=confiture
clément faugier,clement faugier,crème clément faugier=crème de marrons
lune de miel,les compagnons du miel,langnese miel=miel
nesquik,banania,poulain,van houten,ovomaltine,milo*,benco,cola cao,colacao,cadbury drinking chocolate,suchard express,swiss miss,horlicks=chocolat en poudre
ricoré,nescafé,nescafe,nescafé gold,maxwell house instant=café soluble
carte noire,grand mère,grand’mère,café grand mère,l’or*,l’or café,l’or espresso,jacques vabre,jacques vabre café,legal*,méo,meo*,malongo,lavazza,illy,segafredo,san marco,douwe egberts,jacobs,tchibo,dallmayr,folgers,maxwell house,dunkin,café royal,velours noir=café
nespresso,nespresso capsules,dolce gusto,nescafé dolce gusto,tassimo,capsules l’or,starbucks capsules,k-cup,k-cups,keurig=capsules café
senseo=dosettes café
twinings,lipton yellow,lipton thé,éléphant*,thé éléphant,kusmi,kusmi tea,mariage frères,dammann,palais des thés,yogi tea,tetley,pg tips,yorkshire tea,ahmad tea,thé lipton=thé
la tisanière,la tisaniere,éléphant tisane,tisane éléphant,les 2 marmottes,les deux marmottes,romon nature=tisane
kellogg’s,kelloggs,special k,chocapic,trésor*,frosties,miel pops,smacks,lion céréales,cheerios,golden grahams,cini minis,cinnamon toast crunch,froot loops,fruit loops,frosted flakes,lucky charms,rice krispies,coco pops,weetabix,fitness*,fitness nestlé,country crisp,corn flakes kellogg’s=céréales
jordans,jordan’s,bjorg muesli,alpen*,country store,quaker cruesli,cruesli=muesli
quaker,quaker oats=flocons d’avoine
special k barres,grany,sundy,nature valley,clif bar,kind bar,lu grany,cereal bar=barres de céréales
gerblé,gerble,gerlinéa,belvita,lu belvita,belvita petit déjeuner,vitabis=biscuits petit-déjeuner
prince,prince lu,prince de lu,pépito,pepito,granola lu,petit écolier,petits écoliers,petit ecolier,figolu,mikado*,balisto biscuit,hobnobs,mcvitie’s,mcvities,digestive*,chocoprince,kinder cards,leibniz=biscuits au chocolat
oreo,oreos,oréo=oreo
lu*,petit lu,véritable petit beurre,petit beurre lu,thé lu=petits beurre
lotus biscuit,lotus biscoff,biscoff,lotus spéculoos,speculoos lotus=spéculoos
st michel,saint michel,saint-michel,galettes st michel,bonne maman galettes,la mère poulard,mère poulard,traou mad,ker cadélac galettes=galettes bretonnes
bonne maman madeleines,madeleines st michel,madeleines bonne maman,ker cadélac=madeleines
savane,savane brossard,papy brossard,brossard*,papi brossard=savane
napolitain,napolitain lu=napolitain
pepperidge farm,chips ahoy,cookies granola,cookies lu,tate’s=cookies
finger*,fingers*,cadbury fingers,kitkat,kit kat,twix,mars*,snickers,bounty*,lion*,nuts*,milky way,balisto,kinder country,kinder maxi,hershey’s,hersheys,reese’s,reeses,butterfinger,3 musketeers,toffifee,daim*,wispa,crunch*,crunch nestlé,feastables=barres chocolatées
kinder,kinder chocolat,kinder bueno,bueno,kinder surprise,kinder délice,kinder delice,milka,lindt,lindor,côte d’or,cote d’or,toblerone,suchard,nestlé noir,poulain tablette,poulain noir extra,ritter sport,galaxy*,cadbury,dairy milk,merveilles du monde,alter eco,ethiquable,valrhona,ghirardelli,godiva,tony’s chocolonely,tonys chocolonely,galak,milkybar,after eight,novi*=chocolat au lait
nestlé dessert noir,poulain dessert,lindt dessert,nestlé dessert,menier=chocolat pâtissier
ferrero rocher,ferrero,rocher suchard,rochers suchard,mon chéri,mon cheri,raffaello,ferrero collection,quality street,célébrations,celebrations,merci chocolat,merci*,guylian=rochers
m&m’s,m&ms,mms,m et m’s,smarties,maltesers,treets,schoko-bons,kinder schoko-bons,schokobons,skittles choco=bonbons chocolat
haribo,dragibus,carambar,tic tac,tictac,schtroumpfs,schtroumpf haribo,malabar,kréma,krema,régal’ad,regalad,têtes brûlées,tetes brulees,lutti,ricola,vichy*,pastilles vichy,cachou lajaunie,werther’s original,werthers,starburst,skittles,sour patch kids,jelly belly,trolli,katjes,nimm2,air heads,m. poulard,la vosgienne,pulmoll,fisherman’s friend,fishermans friend,vicks*,arlequin,pez,nerds*=bonbons
chupa chups,chupachups,pierrot gourmand,dum dums=sucettes
hollywood,hollywood chewing gum,freedent,mentos,mentos gum,airwaves,extra gum,orbit*,trident*,5 gum=chewing-gum
chamallows,chamallow,haribo chamallows,jet-puffed=guimauve
daddy,béghin say,beghin say,saint louis,saint louis sucre,la perruche,domino sugar=sucre
canderel,pure via,sucrettes,splenda,equal*,truvia,sweet’n low=édulcorant
francine,gruau d’or,treblec,king arthur flour,gold medal flour,bob’s red mill=farine
maïzena,maizena=fécule de maïs
alsa,ancel*,alsa levure,baking powder alsa,dr oetker,dr. oetker,vahiné levure=levure chimique
vahiné,vahine=décorations en sucre
betty crocker,duncan hines=préparation pour gâteau

findus,captain igloo,capitaine igloo,iglo,croustibat,croustibats,birds eye,gorton’s,pescanova=poisson pané
mccain,mccain frites,ore-ida=frites
picard,picard surgelés=plats cuisinés surgelés
buitoni*,buitoni pizza,pizza buitoni,fraîch’up,fraich’up,four à pierre,la grandiosa,ristorante,dr oetker pizza,digiorno,red baron*,totino’s,wagner pizza=pizza surgelée
tipiak surgelé,marie surgelé,hot pockets,stouffer’s,lean cuisine=plats cuisinés surgelés
bonduelle surgelé,findus légumes=légumes surgelés
ben & jerry’s,ben et jerry’s,ben and jerry’s,ben & jerrys,ben et jerry,ben jerry,ben jerry’s,häagen-dazs,haagen-dazs,haagen dazs,häagen dazs,carte d’or,la laitière glace,breyers,talenti,sammontana,grom,mövenpick,movenpick=glace
magnum,magnum amande,extrême esquimau,pirulo,rocket pop,twister*,twister glace,mystère*,klondike,drumstick*=bâtonnets glacés
cornetto,extrême*,cônes extrême,extrême vanille,cornets extrême=cônes glacés
viennetta,vienetta=bûche glacée
yooji surgelé=purée surgelée

pampers,huggies,love & green,love and green,love et green,lotus baby,pommette,joone,luvs,dodot,lillydoo,moltex,tidoo,mots d’enfants=couches
waterwipes,water wipes,pampers sensitive,lingettes pampers=lingettes bébé
weleda bébé,klorane bébé,mitosyl,bepanthen,bépanthène,bepanthene,sudocrem,penaten,desitin,aquaphor=crème change
blédina,bledina,hipp,babybio,good goût,good gout,nestlé bébé,p’tit pot,popote*,yooji,gerber,beech-nut,cow & gate,ella’s kitchen,plasmon,mellin,hero baby=petits pots
blédilait céréales=céréales bébé
gallia,gallia calisma,guigoz,milumel,blédilait,bledilait,nidal,aptamil,novalac,modilac,picot*,kendamil,similac,enfamil,nan*,nestlé nan,physiolac,biostime,jolivia,capricare=lait infantile
avent*,philips avent,mam*,tommee tippee,dodie*,dr brown’s=biberon
physiodose,physiologica,gilbert sérum=sérum physiologique

lotus*,moltonel,lotus papier,lotus moltonel,lotus confort,charmin,okay papier toilette,le trèfle,cottonelle,andrex,scottex papier toilette,zewa papier toilette,renova,tempo papier toilette=papier toilette
kleenex,tempo*,lotus mouchoirs,puffs*=mouchoirs
dove,le petit marseillais,petit marseillais,axe*,sanex,tahiti*,tahiti douche,palmolive,fa*,ushuaïa douche,ushuaia douche,cadum,cottage*,monsavon,adidas gel douche,old spice gel douche,rogé cavaillès,roge cavailles,lactacyd,saforelle,nivea douche,le chat douche,body wash dove=gel douche
savon dove,dove savon,ivory soap,dial soap,savon le petit marseillais,persavon=savon solide
rogé cavaillès intime,hydralin=gel lavant intime
garnier,garnier ultra doux,ultra doux,ultradoux,fructis,elsève,elseve,l’oréal elsève,head & shoulders,head and shoulders,head et shoulders,pantene,pantène,dop*,dop shampoing,timotei,schwarzkopf,franck provost,jean louis david,klorane,dessange,petrole hahn,pétrole hahn,aussie*,herbal essences,john frieda,batiste,tresemmé,tresemme=shampoing
l’oréal,loréal,l’oreal,nivea,nivea crème,mixa,neutrogena,la roche posay,la roche-posay,avène,avene,cerave,eucerin,bioderma,vichy crème,caudalie,nuxe,garnier skinactive,diadermine,weleda,topicrem,dexeryl,olay,aveeno,cetaphil,diprobase,embryolisse,labello crème,atrix=crème hydratante
biafine,cicalfate,homéoplasmine,homeoplasmine,cicaplast=crème cicatrisante
colgate,signal*,sensodyne,elmex,vademecum,email diamant,émail diamant,parodontax,fluocaril,oral b dentifrice,oral-b dentifrice,aquafresh,crest*,mentadent,meridol,teraxyl,tonigencyl=dentifrice
oral-b,oral b,oralb,gum*,inava,sonicare,philips sonicare,signal brosse=brosse à dents
listerine,eludril,elgydium bain,hextril,oral b bain de bouche=bain de bouche
narta,rexona,sure*,mennen,axe déodorant,ushuaïa,ushuaia,etiaxil,rogé cavaillès déodorant,degree*,secret*,old spice,speed stick,dove déodorant,nivea déodorant,sanex déodorant,schmidt’s=déodorant
gillette,gillette venus,venus*,bic rasoir,rasoir bic,rasoirs bic,wilkinson,wilkinson sword,schick=rasoirs
veet,nair*,acorelle,nads=crème dépilatoire
gillette mousse,williams mousse=mousse à raser
always*,nana*,vania,always ultra,carefree,kotex,stayfree,evax,serviettes always,saugella=serviettes hygiéniques
tampax,o.b.,ob*,nett*,playtex=tampons
durex,manix,control*,trojan*,skyn=préservatifs
ambre solaire,garnier ambre solaire,hawaiian tropic,coppertone,banana boat,nivea sun,biarritz crème solaire=crème solaire
labello,carmex,chapstick,blistex,burt’s bees,eos*=baume à lèvres
maybelline,gemey maybelline,gemey,bourjois,l’oréal paris maquillage,rimmel,essence*,nyx,kiko*,mac cosmetics,sephora*=maquillage
elnett,l’oréal elnett,schwarzkopf laque,taft*,got2b=laque
demak’up,demakup,demak up=cotons
q-tips,q tips=coton-tiges
boules quiès,quies,quiès*,ohropax=bouchons d’oreilles
hansaplast,urgo*,mercurochrome,band-aid,band aid,compeed,elastoplast=pansements
doliprane,dafalgan,efferalgan,tylenol,panadol,calpol,paracétamol biogaran=paracétamol
nurofen,advil,spedifen,antadys,motrin=ibuprofène
strepsils,drill*,lysopaïne,lysopaine,humex*,smecta,gaviscon,spasfon,imodium,maalox,rennie*,rhinadvil,actifed,fervex,vicks vaporub,zyrtec,claritin,pepto-bismol,alka-seltzer=médicaments
berocca,supradyn,juvamine,bion 3,arkopharma,centrum*,azinc,forté pharma=vitamines
cinq sur cinq,insect écran,insect ecran,mousti-tique,moustidose,apaisyl,autan,off!,mosquito guard=anti-moustique
stérimar,sterimar,physiomer=sérum physiologique
acuvue,opti-free,biotrue,renu*=produit pour lentilles

ariel,skip,le chat*,le chat lessive,omo,dash*,x-tra,xtra*,persil lessive,lessive persil,super croix,génie*,tide*,gain*,bold*,surf*,all detergent,arm & hammer,woolite,mir laine,rainett lessive,l’arbre vert lessive,dixan,dalli=lessive
ariel pods,skip capsules,tide pods,ariel capsules,persil caps=capsules de lessive
lenor,soupline,cajoline,downy,snuggle*,comfort*,vernel,minidou=adoucissant
vanish,eau écarlate,k2r,ace délicat,dr beckmann,oxiclean,shout*=détachant
paic,paic citron,fairy,mir vaisselle,dawn*,palmolive vaisselle,l’arbre vert,l’arbre vert vaisselle,rainett,rainett vaisselle,maison verte vaisselle,joy*,svelto,pril=liquide vaisselle
finish*,sun*,sun tablettes,finish tablettes,sun pastilles,calgonit,somat,cascade*,finish powerball,sun all in 1=pastilles lave-vaisselle
sun rinçage,finish rinçage=liquide de rinçage
calgon,antikal,viakal,starwax,durgol=anticalcaire
ajax*,ajax fête des fleurs,mr propre,monsieur propre,mr. propre,mir*,mr clean,pledge*,lysol,sanytol multi-usage,cillit bang,saint marc,st marc,mrs meyer’s,method*,flash*,dettol spray,astonish,carolin,sols et surfaces=nettoyant multi-usage
cif,cif crème,jif cream=crème à récurer
harpic,canard wc,canard*,wc net,w5 wc,domestos,wc eend,lysol toilet=nettoyant WC
bref wc,bref*,canard bloc=bloc WC
destop,drano,déboucheur=destop
la croix javel,javel la croix,javel lacroix,lacroix*,clorox=javel
windex,ajax vitres,glassex,ajax triple action,sidolin=nettoyant vitres
décap’four,decap’four,decap four,easy off=nettoyant four
sanytol,dettol,mercryl=désinfectant
febreze,air wick,airwick,brise*,glade*,ambi pur,oust*,bolsius parfum=désodorisant
swiffer,swiffer sols=lingettes ménagères
o’cedar,ocedar,vileda,spontex balai,leifheit=balai
sopalin,okay*,okay essuie-tout,essuie tout okay,bounty essuie-tout,plenty*,scottex essuie-tout,brawny,viva papier,zewa*=essuie-tout
spontex,scotch-brite,scotch brite,gratounette,tampon jex,jex*,mapa éponge=éponges
mapa*,gants mapa,mapa gants=gants de ménage
handy bag,handybag,alfapac,glad*,hefty,albal poubelle,tradi sac=sacs poubelle
albal,albal alu,reynolds wrap=papier aluminium
albal film,saran wrap,cling wrap,foodsaver=film alimentaire
ziploc,zip loc,albal zip=sacs congélation zip
tupperware,pyrex,curver,rubbermaid=boîtes de conservation
melitta,brita*,filtres brita=filtres à café
duracell,energizer,varta,rayovac,eneloop=piles
philips*,osram,ampoule philips=ampoule
raid,baygon,catch*,kapo,fly tox,barrière à insectes=insecticide
scotch*,patafix,uhu,pritt,cléopâtre,tesa,sellotape,elmer’s,gorilla glue=colle
bic*,bic cristal,stylo bic,pilot*,frixion,reynolds stylo,sharpie,crayola,posca,faber castell,faber-castell,maped,conté=stylos
clairefontaine,oxford*,moleskine,canson=cahier
post-it,post it=post-it
compo*,terreau compo,or brun,miracle-gro,algoflash=terreau
zip allume feu=allume-feu
durable cartouches,hp cartouche,cartouche hp,cartouche epson,cartouche canon=cartouches d’encre
lego,playmobil,play-doh,play doh,barbie*,pokémon,pokemon,hot wheels=jouets
decathlon*,ikea*,yankee candle,bolsius*=bougie parfumée

whiskas,felix*,félix,sheba,gourmet*,gourmet gold,cat chow pâtée,fancy feast,kitekat pâtée=pâtée chat
friskies,kitekat,purina one,perfect fit,cat chow,royal canin chat,ultima chat,meow mix,iams chat=croquettes chat
pedigree,royal canin,purina*,purina pro plan,pro plan,frolic,dog chow,hill’s,hills science plan,eukanuba,ultima*,edgard & cooper,virbac,blue buffalo,iams,milk-bone kibble=croquettes chien
cesar*,césar*,fido*,caesar chien=pâtée chien
dreamies,temptations*,catisfactions=friandises chat
dentastix,milk-bone,milk bone,rodéo pedigree=friandises chien
catsan,biokat’s,biokats,tidy cats,fresh step=litière
frontline,seresto,advantage*,advantix,bravecto=anti-puces
vitakraft,versele laga,versele-laga,trill*=graines oiseaux
tetra*,tetramin=nourriture poisson
tagada,fraises tagada,fraise tagada=fraises Tagada
mister freeze,mr freeze=glace à l’eau
mustela,biolane=crème bébé
aspégic,aspegic,aspro*,aspirine du rhône=aspirine
super glue,superglue,loctite=colle forte
stabilo,stabilo boss=marqueurs
bn*,choco bn,bn chocolat=biscuits fourrés
mutti,polpa=tomates concassées
zip*=sacs congélation
blédine,bledine=céréales infantiles
hépar,hepar,thonon,courmayeur,mont roucous=eau minérale
herta knacki,knacki herta=knackis
finish sel,sel finish,sun sel,sel sun=sel régénérant
tropicana orange,minute maid orange,innocent orange,joker orange=jus d’orange
joker pomme,pampryl pomme,apfelschorle=jus de pomme
mulino bianco=biscuits
`,ne="n[iy]dd?(?:oo?s?|ou[xtsp]?|ôt?)|nil(?:oo|oux?)|need(?:oo?|ô)|ni doux?",D="(?=$|[\\s,.;:!?])",ge="s’il (?:te|vous) pla[iî]t|stp|svp|please",la=new RegExp(`^(?:(?:(?:dis|ok|okay|hey|h[ée]|eh|salut|bonjour|bonsoir|coucou)[\\s,]+)?(?:siri|${ne}|panda|mochi)${D}|(?:${ge}|alors|euh+|heu+|hum+|bah|donc|du coup|en fait|ah|oui|voil[àa]|ok|okay|d’accord|bonjour|bonsoir|salut|coucou|et aussi|et puis|puis|ensuite|aussi)${D}|et(?!\\s+si\\b)(?=\\s)|bon(?=,)|non(?=[\\s,]+(?:d[eu]|des|une?)\\s)|que(?=\\s)|qu’)[\\s,:!.]*`,"i"),ts=new RegExp(`[\\s,]+(?:${ge}|merci(?: beaucoup| bien| d’avance)?|siri|panda|d’accord|ok|okay|hein|voil[àa]|quoi|aussi|[ée]galement|en plus|encore|euh+|heu+|si (?:c’est possible|tu peux|tu veux bien|possible))$`,"i"),ca=new RegExp(`^(?:est[- ]ce qu(?:e\\s+|’))?(?:(?:je|j’)\\s*(?:peux|pourrais)(?=\\s)|(?:tu|vous|on)\\s+(?:peux|pourrais|peut|pourrait|pouvez|pourriez|pourrez|pourras|sais|saurais|veux bien|voudrais bien|voudrais|accepterais de)|(?:peux|pourrais|pourras|sais|veux|voudrais)[- ]tu|(?:pouvez|pourriez|voulez)[- ]vous|(?:peut|pourrait)[- ]on|puis[- ]je|(?:c’est|c’était|ce serait|[çc]a serait|serait[- ]il|est[- ]il|il est|il serait|il te serait) possible (?:de\\s|d’|que tu\\s)|(?:j’aimerais|je voudrais|je veux|je souhaite|je souhaiterais|il faudrait|il faut|faudrait|faut|j’ai besoin|j’aurais besoin)(?: bien)? que tu\\s)\\s*(?:bien\\s+|aussi\\s+|juste\\s+|encore\\s+|(?:${ge})\\s+)*`,"i"),De=/^(?:j’aimerais|j’aurais aim[ée]|je voudrais|je veux|je souhaite|je souhaiterais|j’ai envie d[e’]|j’ai besoin d[e’]|il faudrait|il faut|faudrait|faut|on doit|je dois|on va|je vais|on pourrait|n’oublie pas d[e’]|pense [àa]|merci d[e’])(?: bien| juste| aussi)?\s*/i,Re="(?:(?:me|nous|moi|y|lui)\\s+|m’|l’)?",os="r?ajoute[rsz]?|r?ajoutiez|r?ajouterais",ye="mets|met|mettre|mettes|mettez|remets|remettre|notes?|noter|notez|cr[ée]e[rsz]?|enregistre[rsz]?|programme[rsz]?|planifie[rsz]?|pr[ée]vo(?:is|ir|ies|yez)|marque[rsz]?|cale[rsz]?|bloque[rsz]?|ins[èeé]re[rsz]?|retiens|retenir|retiennes",le="rentre[rsz]?|pose[rsz]?|place[rsz]?|garde[rsz]?|inscri(?:s|re|ves|vez)|[ée]cri(?:s|re|ves|vez)",ua=`(?:[- ](?:moi|nous|le|la|les|lui|y)(?=\\s))?(?:\\s+(?:aussi|encore|juste|bien|vite|vite fait|[ée]galement|en plus|${ge}))*(?:\\s*:\\s*|\\s+|$)(?:que\\s+|qu’)?`,U=new RegExp(`^(?:tu\\s+)?${Re}(?:${os})${ua}`,"i"),K=new RegExp(`^(?:tu\\s+)?${Re}(?:${ye}|${le})${ua}`,"i"),ns=new RegExp(`^(?:tu\\s+)?${Re}(?:${le})(?=[\\s-]|$)`,"i"),ls=new RegExp(`^(?:tu\\s+)?(?:(?:(?:me|nous)\\s+|m’)(?:${ye}|${le})|(?:${ye}|${le})[- ](?:moi|nous))${D}`,"i"),cs=/^(?:note|notes|enregistre|mets|met|cr[ée]e|planifie|programme|cale|bloque|pr[ée]vois)\s+(?!(?:la table|le couvert|la nappe|le lave|la machine|le chauffage|la musique|de c[ôo]t[ée]|en )(?:\s|$|-))/i,us=/^(?:mettre|mets|met)\s+(?:la table|le couvert|la nappe|le lave|la machine|le chauffage|la musique|le r[ée]veil|une alarme|(?:le |du )?linge|les draps|la couette|(?:les?|la) poubelles?|de l’ordre|de c[ôo]t[ée]|en )/i,Ge=/^(?:une?|le|la|les|des|mon|ma|mes|notre|nos|l’)?\s*(?:nouve(?:l|au|lle)\s+|petite?\s+)*(?:rendez-vous|rdv|[ée]v[ée]nement|[ée]v[èe]nement|anniversaire|r[ée]union|t[âa]che|course|article|envie|id[ée]e (?:de )?cadeau|resto|restaurant|sortie|repas|plat)s?(?=$|[\s,:])/i,fe="ce|cette|demain|apr[èe]s-demain|aujourd’hui|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|la semaine prochaine|le \\d",ps="(?:\\s+(?:de (?:la |notre )?(?:famille|maison)|familiale?|commune?|partag[ée]e?|(?:de |dans |sur )?(?:l’appli(?:cation)?\\s+)?(?:"+ne+")))*",_e="(?:dans|sur|parmi)\\s+",ke="(?:(?:le|la|les|mon|ma|mes|notre|nos|votre|vos)\\s+|l’)",ms=`(?:(?:[àa]|pour)\\s+${ke}|aux?\\s+)`,pa=(e,s)=>new RegExp(`(?:^|[\\s,]+)(?:${s})(?:${e})${ps}${D}[\\s,:]*`,"i"),T="(?:listes? (?:de |des |d’)?)",ma=[["course",`${T}?(?:courses|achats)`],["envie",`wish ?lists?|${T}(?:cadeaux?|no[ëe]l|envies|souhaits|anniversaire)|envies(?: de cadeaux?)?|cadeaux`],["tache",`${T}?(?:t[âa]ches|choses [àa] faire|to[- ]?do(?:[- ]?list)?|corv[ée]es)`],["evenement",`(?:agenda|calendrier(?! de l’avent)|planning(?! des repas))(?: d[eu](?=\\s+(?:${fe})))?`],["repas",`(?:${T}(?:repas|plats|menus?)|menus?|planning des repas|repas de la semaine|repas(?=\\s+(?:de |du )?(?:${fe}))|repas(?=$))(?: de la semaine| du (?:soir|midi|jour))?(?: d[eu](?=\\s+(?:${fe})))?`],["lieu",`${T}(?:restos?|restaurants?|sorties|adresses)|(?:restos|restaurants|sorties|adresses)(?: [àa] (?:tester|essayer|faire))?`]],He=ma.map(([e,s])=>[e,pa(s,e==="repas"?`${_e}${ke}|au\\s+`:`${_e}${ke}`)]),ds=ma.map(([e,s])=>[e,pa(s,ms)]),gs=new RegExp(`[\\s,]+(?:dans|sur|avec|via|de)\\s+(?:l’appli(?:cation)?(?:\\s+(?:${ne}))?|${ne})${D}[\\s,:]*`,"i"),bs=/[\s,]+(?:nidoo|nidoux?|niloo)$/i,Ye=new RegExp("[\\s,]+(?:dans|sur|[àa])\\s+(?:la|ma|notre)\\s+liste$","i"),E=e=>e.replace(/[ʼ']/g,"’").replace(/rendez vous(?=\s|$)/gi,"rendez-vous").replace(/\s+/g," ").trim().replace(/[\s.,;:!?]+$/,"").replace(/^[\s.,;:!?]+/,"");function hs(e){let s=E(e);for(let a=0;a<4;a++){const r=s;if(s=E(s.replace(la,"").replace(ca,"")),s===r)break}return s}function da(e,s=!1){let a=E(e),r=null;const i=hs(a),t=u=>U.test(u)||K.test(u),o=t(i)||t(i.replace(De,""));for(const[u,p]of o?[...He,...ds]:He){const m=p.exec(a);if(m){r=u,a=E(`${a.slice(0,m.index)} ${a.slice(m.index+m[0].length)}`);break}}const l=o&&Ye.test(a);let n=!1;for(let u=0;u<8;u++){const p=a;a=E(a.replace(la,"").replace(ts,"").replace(gs," ").replace(bs,"").replace(Ye,""));const m=ca.exec(a);m&&m[0].length<a.length+1&&(n=!0,a=E(a.slice(m[0].length).replace(/^(?:(?:me|nous)\s+|m’)(?=r?achet|r?ach[èe]t|pren|fixer|trouver|commander|r[ée]server|appeler)/i,"")));const f=De.exec(a);if(f&&(U.test(a.slice(f[0].length))||K.test(a.slice(f[0].length)))){const d=a.slice(f[0].length),h=U.exec(d)??K.exec(d);(U.test(d)||s||r||Ge.test(d.slice(h[0].length))||/^(?:j’aimerais|je voudrais|je veux|je souhait)/i.test(f[0]))&&(n=!0,a=d)}const z=U.exec(a);if(z)a=E(a.slice(z[0].length));else{const d=K.exec(a),h=!!r||l||ls.test(a)||!!d&&Ge.test(a.slice(d[0].length));d&&!us.test(a)&&(h||!ns.test(a)&&(s||n&&!/^pr[ée]vo/i.test(d[0])||cs.test(a)))&&(a=E(a.slice(d[0].length)))}if(a===p)break}return{texte:a,ou:r}}function Sr(e,s=!1){const a=da(e,s).texte;if(a.length>=E(e).length)return e;const r=s?a.replace(/^(?:une? |le |la |l’|mon |ma )/i,""):a;return r&&r[0].toLocaleUpperCase("fr-FR")+r.slice(1)}const C="(?:j’|je |on |nous |tu |il |elle |ils |elles |[çc]a |papa |maman |les enfants )",L="(?:bien |vraiment |aussi |encore |juste |vite |absolument |trop |grave |toujours |surtout |plut[ôo]t )*",X="(?:de la |de l’|du |des |de |d’)",fs=new RegExp(`^(?:(?:${C})?(?:n’)?(?:ai|as|a|avons|avez|ont|aurais?|aurait|aurons|aura|aurai|aurions)\\s+|(?:il )?y ?’? ?(?:a|aurait|aura)\\s+)?${L}besoin (?:de |d’)(?:l’|la )?`,"i"),vs=new RegExp(`^(?:(?:(?:${C})?(?:n’|ne )?(?:ai|as|a|avons|avez|ont|aurai|aura|aurons)\\s+|(?:il )?(?:n’|ne )?y ?’? ?(?:a|aura)\\s+|(?:il )?(?:n’|ne )?(?:me |nous |te |lui |en |m’en |nous en )?rest(?:e|era)\\s+|(?:il |on |j’)?(?:n’)?(?:y )?en (?:a|ai)\\s+)(?:(?:presque|bient[ôo]t|quasi(?:ment)?|d[ée]j[àa]|vraiment)\\s+)*(?:plus|pas)|(?:(?:presque|bient[ôo]t|quasi(?:ment)?) )?plus)\\s+(?:(?:beaucoup|assez|trop|du tout|une seule?|un seul|aucune?)\\s+)?${X}`,"i"),qs=new RegExp(`^(?:(?:il )?(?:me |nous |te |lui )?manque(?:ra|rait)?\\s+(?:encore |aussi |juste |plus que )?(?:${X}|(?=l[ea]s? |l’|une? |\\d))|(?:${C})(?:manqu(?:e|ons|ent|es)|(?:suis|est|sommes) (?:bient[ôo]t |presque )?(?:[àa] court|en rade|en panne|en manque))\\s+${X}|(?:${C})(?:ai|a|avons)\\s+(?:presque |bient[ôo]t |tout |d[ée]j[àa] )*(?:fini|termin[ée])\\s+(?=l[ea]s? |l’|mon |ma |mes |notre |nos |${X}))`,"i"),ys=new RegExp(`^(?:il |y )?(?:(?:me |nous |te |vous |lui |leur )?(?:faut|faudra|faudrait)|(?:va|vas|vont) (?:me |nous )?falloir|ne pas oublier|[àa] ne pas oublier ?:?|pas oublier|(?:n’)?oubli(?:e|es|ez|ons)(?:[- ]moi)? ${L}pas|(?:il faut )?pens(?:e|es|er|ez|ons)(?:[- ]y)? ${L}[àa]|penser aux?|pense aux?|pensez aux?|rappelle[- ]moi|rappelle[- ]nous)(?=\\s)\\s*${L}(?:(?:de |d’)(?=r?achet|(?:re)?prend|ramen|rapport|commander|r[ée]cup)|que (?:je|tu|on|nous) |qu’on |que j’)?`,"i"),ks=new RegExp(`^(?:est[- ]ce (?:que |qu’))?(?:(?:${C}(?:me |m’|nous )?(?:voudrais|voudrait|voudrions|veux|veut|voulons|veulent|aimerais|aimerait|aimerions|souhaite|souhaiterais|dois|doit|devons|devrais|devrait|vais|vas|va|allons|peux|peut|pouvons|pourrais|pourrait|compte|prendrais|prendrai|prendra)|(?:peux|pourrais|veux)[- ]tu|(?:pouvez|pourriez)[- ]vous|(?:${C})?(?:ai |a |avons )?(?:trop |tr[èe]s )?envie (?=d))(?=\\s|$|d)\\s*${L}(?:avoir\\s+)?(?:me |m’|nous |lui )?)`,"i"),xs=new RegExp(`^(?:${C}(?:me |m’|nous )?)?(?:me |m’|nous )?(?:r?achet(?:er|ez|ons|erai|era|erait)|r?ach[èe]te(?:s|rai|ra)?|r?ajout(?:er|e|es|ez|ons)|commander|recommander|commande|r[ée]cup[ée]r(?:er|ez)|r[ée]cup[èe]re|ram[èe]ne|ramener|rapporter?|racheter|refaire le (?:plein|stock)|faire le (?:plein|stock)|refais le (?:plein|stock))(?:[- ](?:moi|nous|lui))?(?=\\s)\\s*${L}(?:(?:de |d’)(?=l[ea]s? |une? ))?`,"i"),zs=new RegExp(`^(?:${C}(?:me |m’|nous )?)?(?:me |m’|nous )?(?:(?:re)?prend(?:re|s|rai|ra)?|(?:re)?prenez|(?:re)?prenons|(?:aller |va |vas |passer |passe )?(?:chercher|cherche|trouver|trouve|acheter)|remettre|remets|mettre|mets|noter|note|apporter|apporte|pr[ée]voir|pr[ée]vois)(?:[- ](?:moi|nous|lui))?(?=\\s)\\s*${L}`,"i"),js=/^(.+?),?\s+(?:(?:il |elle |c’|[çc]a )?(?:est|sont)\s+(?:presque |bient[ôo]t |d[ée]j[àa] |tout |toute )*(?:finie?s?|vides?|termin[ée]e?s?|[ée]puis[ée]e?s?)|(?:il |y )?(?:n’)?(?:y )?en (?:a|reste) (?:presque |bient[ôo]t )?plus|(?:il )?(?:n’)?y en a (?:presque |bient[ôo]t )?plus|[àa] (?:r?acheter|prendre|reprendre|commander))$/i,Es=/\s+(?:[àa]|dans|sur|pour|au|aux|en)\s+(?:(?:la |ma |notre |les |mes |nos |le |mon |notre )?(?:liste(?: d(?:e|es) courses)?|courses|panier|caddie|supermarch[ée]|magasin|supérette|sup[ée]rette|carrefour|leclerc|lidl|auchan|intermarch[ée]|monoprix|super u|casino|picard|march[ée]))$/i,Ss=/^(?:(?:une?|le|la|les|des|du|de la|mon|ma|mes|notre|nos|quelques|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|\d+(?:[.,]\d+)?\s?(?:kg|g|l|cl|ml)?)\s|l’|de l’|d’|de )/i,ve=e=>e.replace(/[ʼ']/g,"’").replace(/\s+/g," ").trim().replace(/[\s.,;:!?…]+$/,"");function Ps(e,s){const a=ve(e);if(!a||!a.includes(" "))return e;let r=a;const i=ve(da(r).texte);i&&i!==r&&(!r.endsWith(i)||Ss.test(i)&&!/^de /i.test(i)||s(i))&&(r=i);for(let t=0;t<6;t++){const o=r,l=js.exec(r);l&&(r=l[1]);for(const p of[vs,fs,qs,ys,ks,xs]){const m=p.exec(r);m&&m[0].length<r.length&&(r=r.slice(m[0].length).trim())}const n=zs.exec(r),u=n&&r.slice(n[0].length);if(u&&s(u)&&(r=u),r!==a&&(r=r.replace(Es,"").replace(/^(?:de |d’)/i,"")),r=ve(r),r===o)break}return r===a||r.length<2||/^(?:que|qu’|ce|cela|[çc]a|rien|quoi|tout|toi|moi)(?:\s|$)/i.test(r)?e:r}const Cs="acafrao alimentare amaciante amendoas amendoim anacardi arachidi arce aspirator avelas avena babybrei bagnetto balas berries biscoito biscoitos biscotti biscuits bolinhos bomba breast brioche briochine brochetas bucal buddha buns cabra candele candles cani canned caprese caracoles caramelos carbonella carbonnade cartoccio castagne cenar cerezas cerillas cerveja cervejas cerveza cervezas charcoal chard chives chops chourico cipolle ciruelas clothes coarse cocoa compresas coppette coquetel cornetti costillas cotoletta cotonetes cotti cotto coulants crema crostatine cubos cured cuscus dende dente doce erbe especias essencia feige feijao feines fertiger fertiggericht fertiggerichte festa filetes finas finos fisch floss fondente fregona frios frita frito fritters galletas gassata gelati gelatina gelatine gesalzene glutine gorda gougeres granada granadina grano greca haferflocken harina harira hefeflocken heisse helle homemade infantil instantanea instantaneo integrais integrali istantanea jabon jabones jamon jamones jarred kasekuchen kastenkuchen kirschen kuverture lanches langostinos leber limette limone limones linguica liver lompo macarons macarrao macarrones macedonia macia macios manchas marinated marinato menta merienda meriendas mermelada misto moras morcilla musli nanna nappies natron nizza novelle olio omelet ossa paleta paletilla panales pancarre panceta panino papilla passierte pastas pasteles pastete pastina pastries patate patatine pavo peito pepino pera perfume pernil peru pesca pesce pesche petto pflaster pianta piatti piatto pickled picoles pimenta pimentao pimiento pimientos pirulitos plancha plantillas platter polpette pompelmo porro porto portwein potato potitos pronti pronto prugne reino rohes rosbife rotwein rucola sabonete sacchetti salad salada salados salat salate salati salgados salsichas salsinha salted salumi salviette sauger sausage sausages schokoladeneier schokoladeneis scopa secas secos seife seifen selos sementes semillas sode solette sprudel straccio succo tacchino tahin tahina tamaras tangerina tarro tarts tinto toilet torradas torta tortilla tortillas tortinhas tortitas trout trufa truta turca ungesalzene unsalted untables vegetable vegetables velas verdinas weisse wings wipes",G=new Set(`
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
  `.trim().concat(" ",Cs).split(/\s+/)),ga=/[^\p{L}\p{M}\p{N} ]|[\u064b-\u065f\u0670\u0640]/gu,ce=(e,s)=>e||s.trim().toLowerCase(),ws={ß:"ss",œ:"oe",æ:"ae",ø:"o",ł:"l",đ:"d",ı:"i",þ:"th",ð:"d"},ba=e=>e.replace(/[ßœæøłđıþð]/g,s=>ws[s]);function v(e){return ba(e.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")).replace(/['’\-_/]/g," ").replace(ga,"").replace(/\s+/g," ").trim()}function ue(e,s,a=3){if(e===s)return 0;if(Math.abs(e.length-s.length)>a)return a+1;let r=[],i=Array.from({length:s.length+1},(t,o)=>o);for(let t=1;t<=e.length;t++){const o=[t];let l=t;for(let n=1;n<=s.length;n++){const u=e[t-1]===s[n-1]?0:1;let p=Math.min(i[n]+1,o[n-1]+1,i[n-1]+u);t>1&&n>1&&e[t-1]===s[n-2]&&e[t-2]===s[n-1]&&(p=Math.min(p,r[n-2]+1)),o[n]=p,l=Math.min(l,p)}if(l>a)return a+1;r=i,i=o}return i[s.length]}const As=e=>e<5?0:e<8?1:2,Rs=(e,s)=>{if(e.length!==s.length||e.length<3)return!1;const a=[...e].findIndex((r,i)=>r!==s[i]);return a>=0&&a<e.length-1&&e[a]===s[a+1]&&e[a+1]===s[a]&&e.slice(a+2)===s.slice(a+2)},Z=e=>e.replace(/(.)\1+/g,"$1");function Le(e,s){if(e===s)return 0;if(/\d/.test(e)||/\d/.test(s)||/[^a-z]/.test(e)||/[^a-z]/.test(s))return null;const a=As(Math.max(e.length,s.length));if(!a)return Rs(e,s)?1:null;const r=Z(e)!==e||Z(s)!==s?ue(Z(e),Z(s),a)+1:1/0,i=Math.min(ue(e,s,a),r);return i<=a?i:null}function _(e,s){if(e===s)return 0;const a=e.split(" "),r=s.split(" ");if(a.length!==r.length)return null;let i=0;for(let t=0;t<a.length;t++){const o=Le(a[t],r[t]);if(o===null)return null;i+=o}return i}function ha(e,s){const a=e.split(" "),r=s.split(" ");return a.length===r.length&&a.some((i,t)=>i!==r[t]&&(G.has(i)||G.has(r[t])))}const Pr=(e,s)=>{const[a,r]=[ce(v(e),e),ce(v(s),s)];return _(a,r)!==null&&!ha(a,r)};function Je(e,s,a,r=(i,t)=>i===t){const i=v(e);if(!i)return null;let t=null,o=1/0,l=!1;for(const n of s){const u=_(i,a(n));u===null||u>o||(u<o?(t=n,o=u,l=!1):t!==null&&!r(t,n)&&(l=!0))}return l?null:t}class Ls{constructor(s){this.parForme=new Map,this.parLongueur=new Map;for(const a of s)for(const r of a.toLowerCase().split(/[\s'’\-,()/]+/)){const i=v(r);if(i.length<4||/\d/.test(i))continue;const t=r.replace(/[^a-zà-ÿœæ]/g,"");if(this.parForme.has(i)){this.parForme.get(i)!==t&&this.parForme.set(i,null);continue}this.parForme.set(i,t);const o=this.parLongueur.get(i.length)??[];o.push(i),this.parLongueur.set(i.length,o)}}mot(s,a=!1){const r=v(s);if(r.length<4)return null;if(this.parForme.has(r)){const n=this.parForme.get(r)??null;return n&&/ée?s?$/i.test(s)&&!/ée?s?$/.test(n)?null:n}if(a||G.has(r))return null;const i=[];for(let n=r.length-2;n<=r.length+2;n++)for(const u of this.parLongueur.get(n)??[])Le(r,u)!==null&&i.push(u);if(!i.length)return null;const t=Math.min(...i.map(n=>ue(r,n,3))),o=i.filter(n=>ue(r,n,3)===t);if(o.length!==1)return null;const l=this.parForme.get(o[0])??null;return l&&r===`${o[0]}s`?`${l}s`:l&&o[0]===`${r}s`?l.slice(0,-1):l}phrase(s){return s.replace(/[A-Za-zÀ-ÿŒœÆæ]+/g,(r,i)=>{const t=this.mot(r,i>0&&/^[A-ZÀ-ÝŒ][a-zà-ÿœ]/.test(r));return!t||v(t)===v(r)&&t.toLowerCase()===r.toLowerCase()?r:r[0]===r[0].toUpperCase()&&r[0]!==r[0].toLowerCase()?t.charAt(0).toUpperCase()+t.slice(1):t})}}const y=e=>e&&e.charAt(0).toUpperCase()+e.slice(1);function Ms(e){const s=e.lastIndexOf(" · ");return s>0?{nom:e.slice(0,s).trim(),qte:e.slice(s+3).trim()}:{nom:e.trim(),qte:""}}function Cr(e){const s=e.qte.trim(),a=e.nom.trim();return(s&&s!=="1"?`${a} · ${s}`:a).slice(0,80)}const $s=e=>ba(e.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")),Is=/(^|[^a-zà-ÿ])(p[âa]t|sabl|ros|poir)és?(?![a-zà-ÿ])/g,c=e=>$s(e.toLowerCase().normalize("NFC").replace(Is,(s,a,r)=>`${a}${r.startsWith("p")&&r.endsWith("t")?"pat":r}eh`)).replace(/['’]s\b/g,"s").replace(/['’-]/g," ").replace(ga,"").replace(/(eau|eu|ou)x\b/g,"$1").replace(/([a-z0-9]{2})s\b/g,"$1").replace(/\bst(e?)\b/g,"saint$1").replace(/\s+/g," ").trim(),fa={FL:"fruits",BOUL:"boulangerie",VIA:"boucherie",CREM:"cremerie",TRAIT:"traiteur",EPS:"epicerie",EPSU:"sucre",BOI:"boissons",BEBE:"bebe",HYG:"hygiene",ENT:"maison",ANI:"animaux",SURG:"surgeles"},va={kg:"kg",g:"g",l:"l",tr:"tranche",dz:"douzaine","":""},g=new Map;for(const e of Ka.trim().split(`
`)){const[s,a,r,i,t]=e.split("|");g.set(c(s),{nom:s,rayon:fa[a]??"autres",u:va[r]??"",d:Number(i),p:Number(t)})}const qa=new Set(g.values()),ya=e=>{const s=new Map;for(const a of e.trim().split(`
`)){const[r,i]=a.split("=");for(const t of r.split(","))s.set(c(t),i.trim())}return s},S=ya(`${Qa.trim()}
${as.trim()}`),N=ya(Za);for(const e of es.trim().split(`
`)){const s=/^([A-Z]+)(?:\s+([a-z-]+))?\s*:\s*(.+)$/.exec(e.trim());if(!s)continue;const[,a,r,i]=s,t=fa[a]??"autres";for(const o of i.split(",")){let l=o.trim();if(!l)continue;const n=l.startsWith("!");n&&(l=l.slice(1));const[u,p=""]=l.split("="),m=c(u),f=g.get(m);if(f){n?g.set(m,{...f,rayon:t,fam:r??f.fam}):r&&!f.fam&&(f.fam=r);continue}const z=S.get(m)??N.get(m);if(z&&c(z)!==m)continue;const[d="",h="1",W="1"]=p.split("/");g.set(m,{nom:u.trim(),rayon:t,u:va[d]??"",d:Number(h)||1,p:Number(W)||1,fam:r})}}const H=[...g.values()],j=new Map,Me=new Set,ka=H.map(e=>e.nom).filter(e=>e.includes(" et ")),pe=new Map;for(const e of is.trim().split(`
`)){const s=e.lastIndexOf("=");if(!(s<0))for(const a of e.slice(0,s).split(",")){const r=c(a);!r||g.has(r)||(j.set(r,e.slice(s+1)),S.set(r,e.slice(s+1)),a.endsWith("*")?Me.add(r):r.length>3&&!pe.has(r)&&pe.set(r,a),/ (?:et|&) /.test(a)&&ka.push(a.replace("*","")))}}const xa=/^(?:biscuit|gateau|cookie|madeleine|brownie|muffin|confiture|compote|soupe|veloute|pizza|quiche|lasagne|sauce|pesto|ketchup|mayonnaise|moutarde|vinaigrette|beurre|yaourt|creme|mousse|glace|sorbet|pate|spaghetti|coquillette|penne|riz|semoule|puree|gnocchi|ravioli|jambon|lardon|saucisse|saucisson|nugget|cordon|poisson|frite|pain|brioche|biscotte|cereale|muesli|granola|chip|cracker|lessive|adoucissant|assouplissant|shampoing|apres shampoing|gel douche|deodorant|dentifrice|savon|couche|lingette|serviette|mouchoir|papier|croquette|patee|litiere|cafe moulu|cafe en grain|cafe soluble|capsule|infusion|tisane|sirop|jus|eau|biere|haricot|petit pois|mais|thon|sardine|maquereau|bouillon|farine|levure|sucre|huile|vinaigre|fromage|camembert|emmental|mozzarella|liquide|eponge|sac|spray|gourde|tablette|barre|bonbon|chewing gum|lait demi|lait entier|lait ecreme|lait infantile|lait corps)(?: |$)/;function w(e){const s=e.split(" ");for(let a=Math.min(s.length,6);a>0;a--){const r=s.slice(0,a).join(" ");if(j.has(r)&&(a===s.length||!Me.has(r)))return r}return null}function za(e){const s=g.has(e)?null:w(e),a=s&&e.slice(s.length+1);return a&&xa.test(a)?a:null}const Ns=[...[...g].map(([e,s])=>[e,s]),...[...S,...N].map(([e,s])=>[e,g.get(c(s))]).filter(e=>!!e[1])].filter(([e])=>!Me.has(e)).sort((e,s)=>s[0].length-e[0].length),Us=[...g.keys()].filter(e=>!e.includes(" ")&&e.length>=5),Ts=(e,s)=>e[0]===s[0]&&Le(e,s)!==null;let b=null;function wr(e){b=e;for(const s of[ee,xe,Pe,Ce])s.clear()}const be=e=>!b||b.connait(e)||!k(c(e)),Ar=()=>b?H.filter(e=>b.connait(e.nom)).length:H.length,ee=new Map;function q(e){const s=c(e);if(!s)return null;if(ee.has(s))return ee.get(s);let a=b&&(!k(s)||j.has(s))?Fs(b,e,s)??B(s):B(s);if(!a&&!b&&!Ea(s)&&!ja.test(e)){const r=c(M(e));a=(r!==s?B(r):null)??Gs(s)}return ee.set(s,a),a}function Fs(e,s,a){const r=e.vers(s);if(r)return R(c(r));const i=w(a);if(i){const o=e.vers(a.slice(i.length+1));return R(o&&xa.test(c(o))?c(o):i)}const t=e.dedans(s);return t?R(c(t)):null}function B(e){let s=g.get(e)??null;if(!s){const r=S.get(e)??N.get(e);s=g.get(c(r??""))??g.get(e.replace(/\bpate\b/,"pateh"))??null}const a=s?null:za(e);if(a)return B(a);if(!s){const r=` ${e} `;let i=1/0,t=0;for(const[o,l]of Ns){const n=r.indexOf(` ${o} `);n>=0&&(n<i||n===i&&o.length>t)&&(s=l,i=n,t=o.length)}}return s}const k=e=>g.has(e)||S.has(e)||N.has(e),R=e=>g.get(e)??g.get(c(S.get(e)??N.get(e)??""))??null,O=e=>e.replace(/^(?:la|le|les|l) /,"").replace(/^coca ?cola/,"coca").replace(/^seven/,"7").replace(/ /g,"");function Bs(e,s){const a=c(e),r=c(s);if(a===r)return ce(a,e)===ce(r,s);const i=j.has(a)||!k(a)?w(a):null,t=j.has(r)||!k(r)?w(r):null;if(i&&t&&O(i)!==O(t))return!1;const o=R(a),l=R(r);if(o&&l)return o===l;const n=c(M(e)),u=c(M(s));if(n===u)return!0;const p=R(n),m=R(u);return p&&m?p===m:_(n,u)!==null&&!ha(v(e),v(s))}function Os(e,s){return Bs(e,s)?!w(c(e))==!w(c(s)):!1}const ae=new Map;for(const e of g.values()){const s=v(e.nom);ae.set(s,ae.has(s)&&ae.get(s)!==e.nom?null:e.nom)}const Vs=new Ls([...g.values()].map(e=>e.nom)),xe=new Map;function M(e){const s=e.trim().replace(/\s+/g," ");if(!s)return e;const a=xe.get(s);if(a!==void 0)return a;const r=Ds(s);return xe.set(s,r),r}const ja=/[áíóúñãõìòäößøåłąęśźżćńčšžřěůđğışőűțșăā]/i;function Ds(e){const s=c(e);if(!s)return e;const a=ae.get(v(e));if(a)return y(a);if(k(s))return e;if(b)return y(b.vers(e)??e);if(ja.test(e))return e;if(!v(e).split(" ").some(r=>G.has(r))){const r=Je(s,g.entries(),([o])=>o,(o,l)=>o[1]===l[1]),i=Je(s,[...pe].filter(([o])=>o.length>4),([o])=>o,(o,l)=>j.get(o[0])===j.get(l[0])),t=i&&_(v(s),v(i[0]));if(i&&t!==null&&![...g.keys()].some(o=>(_(v(s),v(o))??9)<=t))return y(i[1]);if(r)return y(r[1].nom)}return w(s)?e:y(Vs.phrase(e))}function Gs(e){for(const s of e.split(" ")){if(s.length<5||G.has(s))continue;const a=Us.find(r=>Ts(s,r));if(a)return g.get(a)}return null}const se=[{key:"fruits",label:"Fruits et légumes",emoji:"🍎",mots:["fruit","legume","pomme","poire","banane","orange","citron","fraise","raisin","tomate","salade","carotte","courgette","oignon","ail","champignon","chou","herbe","potiron","courge"]},{key:"boulangerie",label:"Boulangerie",emoji:"🥖",mots:["pain","baguette","viennoiserie","wrap","tarte","brioche","patisserie"]},{key:"boucherie",label:"Viande et poisson",emoji:"🥩",mots:["viande","boeuf","porc","veau","agneau","canard","poisson","charcuterie","saucisse","filet","roti","bacon","escalope"]},{key:"cremerie",label:"Crèmerie",emoji:"🥛",mots:["lait","fromage","yaourt","creme","oeuf","dessert","kefir","tomme","brebis","chevre"]},{key:"traiteur",label:"Traiteur",emoji:"🥗",mots:["traiteur","quiche","plat cuisine","plat prepare","sushi","salade composee"]},{key:"epicerie",label:"Épicerie salée",emoji:"🥫",mots:["sauce","conserve","boite","epice","huile","pate","riz","apero","soupe","bocal"]},{key:"sucre",label:"Épicerie sucrée",emoji:"🍪",mots:["chocolat","biscuit","gateau","gouter","cafe","the","sucre","bonbon","confiserie"]},{key:"boissons",label:"Boissons",emoji:"🧃",mots:["eau","jus","boisson","vin","biere","limonade","sirop"]},{key:"bebe",label:"Bébé",emoji:"🍼",mots:["bebe","tetine","biberon"]},{key:"hygiene",label:"Hygiène et beauté",emoji:"🧴",mots:["savon","douche","shampoing","dent","deodorant","coton","rasoir","creme visage","maquillage","vernis","brosse"]},{key:"maison",label:"Entretien et maison",emoji:"🧽",mots:["nettoyant","menage","lessive","vaisselle","poubelle","ampoule","pile","sac","produit","detergent","desinfectant"]},{key:"animaux",label:"Animaux",emoji:"🐾",mots:["chat","chien","croquette","litiere","patee","oiseau","poisson rouge"]},{key:"surgeles",label:"Surgelés",emoji:"🧊",mots:["surgele","glace","congele","picard"]}],We={key:"autres",label:"Autres",emoji:"🛒",mots:[]};function Y(e){const s=c(e);if(!k(s)){const r=` ${s} `;if(/ (surgelee?|congelee?) /.test(r))return se.find(i=>i.key==="surgeles");if(/ en (conserve|boite|bocal) /.test(r))return se.find(i=>i.key==="epicerie")}const a=q(e);return a?se.find(r=>r.key===a.rayon)??We:Ea(c(e))??We}function Ea(e){const s=` ${e} `;let a=null;for(const r of se)for(const i of r.mots){const t=c(i);s.includes(` ${t}`)&&(!a||t.length>a.l)&&(a={r,l:t.length})}return(a==null?void 0:a.r)??null}const $e=["kg","g","l","cl","ml"],Ke={kg:"kg",kilo:"kg",kilos:"kg",kilogramme:"kg",kilogrammes:"kg",g:"g",gr:"g",gramme:"g",grammes:"g",l:"l",litre:"l",litres:"l",cl:"cl",ml:"ml",tranche:"tranche",tranches:"tranche",tr:"tranche",douzaine:"douzaine",douzaines:"douzaine",piece:"",pieces:"",pièce:"",pièces:"",unite:"",unites:"",unité:"",unités:"",boite:"boîte",boites:"boîte",boîte:"boîte",boîtes:"boîte",bocal:"bocal",bocaux:"bocal",rouleau:"rouleau",rouleaux:"rouleau",tete:"tête",tetes:"tête",tête:"tête",têtes:"tête"};function ze(e){const s=e.toLowerCase().replace(/\.$/,"");if(s in Ke)return Ke[s];const a=s.replace(/s$/,"");return/^(paquet|sachet|pot|brique|bouteille|canette|pack|lot|barquette|botte|filet|tube|flacon|tablette|plaquette|bidon|sac|boule|gousse|part|livre|verre|portion|pavé|pave|bouquet|carton|bombe|recharge|dosette|capsule)$/.test(a)?a==="pave"?"pavé":a:null}const _s={bocal:"bocaux",rouleau:"rouleaux",boîte:"boîtes",tête:"têtes"},Sa=e=>_s[e]??(/[sx]$/.test(e)?e:`${e}s`),V=e=>String(Math.round(e*100)/100).replace(".",",");function J(e){const s=e.trim();if(!s)return{n:1,u:""};const a=/^(\d+(?:[.,]\d+)?)\s*([a-zàâçéèêëîïôûü.]*)$/i.exec(s);if(!a)return null;const r=Number(a[1].replace(",","."));if(!a[2])return{n:r,u:""};const i=ze(a[2]);return i===null?null:{n:r,u:i}}function $(e){const s=V(e.n);return e.u?$e.includes(e.u)?`${s} ${e.u}`:`${s} ${e.n>1?Sa(e.u):e.u}`:s}function Pa(e){return e.u==="g"&&e.n>=1e3?`${V(e.n/1e3)} kg`:e.u==="ml"&&e.n>=1e3?`${V(e.n/1e3)} l`:e.u==="cl"&&e.n>=100?`${V(e.n/100)} l`:null}function Rr(e){const s=J(e);return(s&&Pa(s))??e}function Lr(e){const s=Pa(e);if(s)return s;const a=V(e.n);return e.u?$e.includes(e.u)?`${a} ${e.u}`:`${a} ${{tranche:"tr.",douzaine:"douz.",bouteille:"bout.",paquet:"paq.",barquette:"barq.",boîte:"bte",sachet:"sach.",brique:"briq.",rouleau:"roul.",plaquette:"plaq.",tablette:"tabl.",canette:"can."}[e.u]??(e.n>1?Sa(e.u):e.u)}`:a}function Ca(e,s){const a=q(e);if(a&&a.u===s.u)return a.p;switch(s.u){case"kg":case"l":return .5;case"g":return s.n<=250?50:s.n<=1e3?100:250;case"cl":return 25;case"ml":return 50;case"tranche":return 2;default:return 1}}const Hs={kg:50,g:2e4,l:50,cl:500,ml:5e3};function Mr(e,s){const a=J(s);if(!a)return null;const r=Math.min(Hs[a.u]??99,Math.round((a.n+Ca(e,a))*100)/100);return $({n:r,u:a.u})}function $r(e,s){const a=J(s);if(!a)return null;const r=Ca(e,a);let i=Math.round((a.n-r)*100)/100;if(i<r-1e-9)if(a.n>r+1e-9)i=r;else return null;return $({n:i,u:a.u})}function Ir(e,s){const a=J(e),r=J(s);if(!a||!r)return null;const i={kg:["g",1e3],g:["g",1],l:["ml",1e3],cl:["ml",10],ml:["ml",1]};if(a.u===r.u)return $({n:Math.round((a.n+r.n)*100)/100,u:a.u});const t=i[a.u],o=i[r.u];if(t&&o&&t[0]===o[0]){const l=a.n*t[1]+r.n*o[1];return $({n:Math.round(l/t[1]*100)/100,u:a.u})}return null}const Ze={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,quinze:15,vingt:20,trente:30},wa="(?:kg|kilos?|kilogrammes?|g|gr|grammes?|l|litres?|cl|ml|paquets?|sachets?|bo[iî]tes?|pots?|briques?|bouteilles?|canettes?|packs?|lots?|barquettes?|bottes?|filets?|tranches?|rouleaux?|tubes?|flacons?|bocal|bocaux|tablettes?|plaquettes?|bidons?|sacs?|boules?|t[eê]tes?|gousses?|parts?|pi[eè]ces?|unit[eé]s?|douzaines?|livres?|verres?|portions?|pav[eé]s?|bouquets?|cartons?)",Ys=new RegExp(`^(\\d+(?:[.,]\\d+)?)(?:\\s*(${wa})\\.?(?=\\s|d['’]|$)|(?=\\s))\\s*(?:de\\s+|d['’]\\s*|des\\s+|du\\s+)?(.+)$`,"i"),Js=new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${wa})\\.?$`,"i"),Ws=/(?:^|\s)(?:[x×*]\s?(\d+)|(\d+)\s?[x×*]|\((\d+)\)|(\d+)\s?fois)(?=\s|$)/i,Qe=/(\d+)\s?[x×]\s?(\d+(?:[.,]\d+)?)\s?(l|cl|g|kg)\b/i,Ks=e=>!!q(e.replace(/^(?:(?:une?|le|la|les|des|du|de la|\d+)\s+|de l’|l’|d’|de )/i,"")),Ie=e=>{var s;return k(c(e))?e:b?((s=b.phrase)==null?void 0:s.call(b,e))??e:Ps(e,Ks)};function Aa(e){var W,Ue,Te,Fe;const s=Ie(e);let a=(b?b.preparer(s):s).trim().replace(/\s+/g," ");const r=Ms(a);if(r.qte)return{nom:M(y(r.nom)),qte:r.qte};if(Qe.test(a))return{nom:y(a.replace(Qe,(A,Ta,Fa,Be)=>`${Ta} × ${Fa.replace(".",",")} ${Be.toUpperCase()==="L"?"L":Be}`)),qte:""};a=a.replace(/^(?:un |une )?demi[- ]kilos?\b/i,"0,5 kg").replace(/^1\/2\s*(kg|l)\b/i,"0,5 $1").replace(/^(?:une )?demi[- ]douzaines?\b/i,"0,5 douzaine").replace(/^(\d+)\s+ou\s+(\d+)\b/,"$2"),j.has(c(a))||(a=a.replace(/^(?:quelques|des|du|de la|les|le|la)\s+|^(?:de l|l)['’]\s*/i,""));const i=(Ue=(W=/^([a-zéè]+)\b/i.exec(a))==null?void 0:W[1])==null?void 0:Ue.toLowerCase();i&&i in Ze&&a.length>i.length+1&&(a=`${Ze[i]}${a.slice(i.length)}`);let t=1;const o=Ws.exec(a);o&&(t=Number(o[1]??o[2]??o[3]??o[4]),a=(a.slice(0,o.index)+a.slice(o.index+o[0].length)).trim());let l=a,n=null;const u=/\d/.test(a)&&j.has(c(a));let p=u?null:Ys.exec(a);if(p&&!/^\d+\s*(?:ans?|h|min)\b/i.test(a)?(l=p[3],n={n:Number(p[1].replace(",",".")),u:p[2]?ze(p[2])??"":""}):!u&&(p=Js.exec(a))&&(l=p[1],n={n:Number(p[2].replace(",",".")),u:ze(p[3])??""}),!n&&t===1&&!u){const A=/^(.+?)\s+(\d{1,2})$/.exec(l);A&&Number(A[2])>=1&&!/(?:^|\s)(?:taille|t|n°|numéro|numero|pointure|calibre|indice|âge|age|type|force)$/i.test(A[1])&&B(c(A[1]))&&(l=A[1],n={n:Number(A[2]),u:""})}l=l.replace(/^(?:de |d['’]|des |du )/i,"").trim();const m=b?b.vers(l):N.get(c(l));m&&(l=m);const f=((Te=q(l))==null?void 0:Te.u)==="tranche";if(n?(n.u==="livre"&&(n={n:n.n*500,u:"g"}),n.u==="douzaine"&&((Fe=q(l))==null?void 0:Fe.u)!=="douzaine"&&(n={n:n.n*12,u:""}),n={n:n.n*t,u:!n.u&&f?"tranche":n.u}):t>1&&(n={n:t,u:f?"tranche":""}),!l)return{nom:y(a),qte:""};const z=n&&n.n===1&&!$e.includes(n.u)&&n.u!=="tranche"&&n.u!=="douzaine",d=z?q(l):null,h=!!d&&(d.d!==1||!!d.u);return{nom:M(y(l)),qte:n&&(!z||h)?$(n)||"1":""}}function Nr(e){if(e.qte||/^\d+\/\d/.test(e.nom))return e;const s=q(e.nom);return!s||s.d===1&&!s.u?e:{nom:e.nom,qte:$({n:s.d,u:s.u})}}const Xe=new Map(Xa.trim().split(`
`).map(e=>{const[s,a]=e.split("=");return[c(s),a.split(",").map(r=>r.trim())]}));function Ur(e,s=2){const a=new Set;for(const l of e){a.add(c(l));const n=q(l);n&&a.add(c(n.nom))}const r=` ${e.map(c).join(" ")} `,i=l=>{const n=c(l),u=q(l);return a.has(n)||!!u&&a.has(c(u.nom))||r.includes(` ${n} `)},t=new Set,o=[];for(const l of[...e].reverse()){const n=q(l),p=(Xe.get(c((n==null?void 0:n.nom)??l))??Xe.get(c(l))??[]).filter(m=>be(m)&&!i(m)&&!t.has(c(m))).slice(0,4);if(p.length&&(p.forEach(m=>t.add(c(m))),o.push({avec:l,idees:p}),o.length>=s))break}return o}const je=e=>e===12||e<=2?0:e<=5?1:e<=8?2:3,Ee=[["Carottes","Poireaux","Endives","Potiron","Choux de Bruxelles","Pommes de terre"],["Asperges","Radis","Petits pois","Épinards","Carottes","Salade"],["Tomates","Courgettes","Aubergines","Poivrons","Haricots verts","Concombre"],["Potiron","Champignons","Poireaux","Brocolis","Carottes","Courge butternut"]],Zs=["Tomates","Courgettes","Salade","Concombre","Oignons","Pommes de terre"],Se=[["Clémentines","Oranges","Pommes","Poires","Kiwis","Bananes"],["Fraises","Pommes","Bananes","Kiwis","Rhubarbe","Citrons"],["Pêches","Abricots","Melon","Pastèque","Cerises","Fraises"],["Pommes","Poires","Raisin","Clémentines","Figues","Bananes"]],Qs=["Bananes","Pommes","Citrons","Kiwis"],ea=e=>e.filter((s,a)=>e.findIndex(r=>c(r)===c(s))===a),Xs=[[["légumes","légume"],e=>ea(["Carottes","Avocats",...Ee[je(e)],...Zs]).slice(0,10)],[["fruits","fruit"],e=>ea([...Se[je(e)],...Qs]).slice(0,8)],[["légumes surgelés"],()=>["Haricots verts surgelés","Épinards surgelés","Petits pois surgelés","Brocolis surgelés"]],[["viande","viandes"],()=>["Poulet","Viande hachée","Saucisses","Lardons","Jambon"]],[["poisson","poissons"],()=>["Saumon","Cabillaud","Thon","Crevettes"]],[["fromage","fromages"],()=>["Emmental","Mozzarella","Camembert","Comté"]],[["charcuterie"],()=>["Jambon","Saucisson","Lardons","Saucisses"]],[["boisson","boissons"],()=>["Eau","Jus d’orange","Lait","Sirop","Thé"]],[["surgelés","surgelé"],()=>["Haricots verts surgelés","Épinards surgelés","Petits pois surgelés","Pizza surgelée","Glace"]],[["conserves","conserve"],()=>["Thon","Maïs","Tomates concassées"]],[["desserts","dessert"],()=>["Yaourts","Compote","Crème dessert","Glace"]],[["produits laitiers","laitages","laitage"],()=>["Lait","Yaourts","Beurre","Crème fraîche","Emmental"]],[["féculents","féculent"],()=>["Pâtes","Riz","Pommes de terre"]],[["crudités","crudité"],()=>["Carottes","Concombre","Tomates cerises","Radis"]]],Ra=Object.fromEntries(Xs.flatMap(([e,s])=>e.map(a=>[c(a),s])));function La(e){const s=c(e);if(Ra[s])return s;if(!/^(legume|fruit)\b/.test(s))return null;const a=q(e),r=a?c(a.nom):"";return r==="legume"||r==="fruit"?r:null}function Tr(e,s=new Date().getMonth()+1){const a=La(e);return a?Ra[a](s).filter(be):null}const Ma=e=>!!La(e);function $a(e=new Date().getMonth()+1){const s=je(e);return["Pain","Lait","Œufs",Se[s][0],Ee[s][0],"Beurre","Fromage râpé","Yaourts","Café","Pâtes","Riz",Se[s][1],Ee[s][1],"Papier toilette","Lessive"]}$a();const Ia=e=>`nidoo.courses.${e}`;function Ne(e){try{return JSON.parse(localStorage.getItem(Ia(e))??"{}")}catch{return{}}}function Fr(e,s){var i;const a=Ne(e),r=c(s);if(r){a[r]={nom:s,n:(((i=a[r])==null?void 0:i.n)??0)+1,le:Date.now()};try{localStorage.setItem(Ia(e),JSON.stringify(a))}catch{}}}function Br(e,s="recents"){return Na(Object.values(Ne(e))).filter(a=>!Ma(a.nom)).sort((a,r)=>s==="frequents"&&r.n-a.n||r.le-a.le)}function Na(e){const s=[];for(const a of[...e].sort((r,i)=>i.n-r.n||i.le-r.le)){if(!a.nom)continue;const r=M(a.nom),i=s.find(t=>Os(t.nom,r));i?(i.n+=a.n,i.le=Math.max(i.le,a.le)):s.push({nom:r,n:a.n,le:a.le})}return s}const er=new RegExp(`(^|[^a-zà-ÿ])(${ka.map(e=>e.split(/ (?:et|&) /).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/[’']/g,"[’']")).join("\\s+(?:et|and|y|e|und|&)\\s+")).join("|")})(?![a-zà-ÿ])`,"gi"),ar=/^(?:(?:une?|des|du|de la|le|la|les|\d+)\s+)?(?:pizzas?|raviolis?|tortellinis?|quiches?|sandwichs?|yaourts?|glaces?|soupes?|velout[ée]s?|chips|tartes?|confitures?|jus|salades?|sauces?|cakes?|gratins?|compotes?|smoothies?|sirops?|infusions?|lasagnes?|cr[êe]pes?|wraps?|chocolats?|muesli|barres?|gnocchis?|nems?|croquettes?|omelettes?)\s+(?:.+\s)?(\S+)$/i,sr=new Set(["lait","beurre","pain","oeuf","sucre","sel","eau","cafe","riz","pate","farine","huile"]),rr=(e,s)=>{const a=ar.exec(e);return!!a&&k(c(a[1]))&&k(c(s))&&!sr.has(c(s))};function ir(e){const s=Ie(e);if(k(c(s)))return[s];const a=s.split(/\s+(et|ni|puis|plus(?!\s+(?:de\s(?!la\s|l['’])|d['’]))|aussi)\s+/i),r=[a[0]];for(let i=1;i<a.length;i+=2){const t=r[r.length-1];/^et$/i.test(a[i])&&rr(t,a[i+1])?r[r.length-1]=`${t} et ${a[i+1]}`:r.push(a[i+1])}return s===e||!/(?:besoin|plus|pas|court|manqu\S*|envie) d/i.test(e)?r:r.flatMap(i=>{const t=i.replace(/^(?:de\s|d['’])/i,"").split(/\s+(?:de\s+|d['’])/i);return t.length>1&&!k(c(i))&&t.every(o=>k(c(o)))?t:[i]})}const tr=/^(?:(?:il|on|j['’])\s?)?(?:n['’])?(?:y\s)?en (?:a|ai|reste) (?:presque |bient[ôo]t )?plus$/i;function or(e){return e.replace(er,(s,a,r)=>a+r.replace(/\s+(\S+)\s+/,"$1")).split(/\s*(?:;|,(?!\d)|\n|\.\s+)\s*/).filter(s=>!tr.test(s.trim())).flatMap(s=>ir(s.trim())).flatMap(s=>b?b.couper(s):s).map(s=>Ie(s.trim().replace(/^(?:et|puis|plus(?!\s+(?:de\s|d['’]))|aussi)\s+/i,"").replace(/[.!?]+$/,"")).replace(/\u0001/g," ")).filter(s=>s.length>1)}function Or(e,s=!1){const a=Ga(e),r=nr(a);return r.length<2||s||/;|,(?!\d)|\n/.test(a)||r.every(i=>Y(Aa(i).nom).key!=="autres")?r:[a.trim()]}const Q=e=>k(c(e)),aa=/^(?:(?:de la|du|des|une?|le|la|les|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|\d+)\s+|(?:de l’|l’)\s*)/i;function nr(e){return or(e.replace(/[ʼ']/g,"’")).flatMap(s=>{if(Q(s.replace(aa,"")))return[s];if(aa.test(s)){const t=s.split(/\s+(?!(?:des (?:bois|champs|îles|iles|alpes)|du (?:jardin|pays|jour|terroir|marché)|de la (?:mer|ferme|maison)|de l’océan)(?=\s|$))(?=(?:de la|du|des|une?|deux|trois|quatre|cinq|six|\d+)\s|de l’)/i).filter(Boolean);return t.length>1&&t.every(o=>{const l=Aa(o.replace(/^(?:de la|de l’|du|des|une?)\s*/i,"")).nom;return l.split(" ").length<=4&&(Q(l)||Q(l.replace(/s$/,"")))})?t:[s]}const a=s.split(/\s+/);if(a.length<3||a.length>9)return[s];const r=[[]];for(let t=1;t<=a.length;t++){r[t]=null;for(let o=Math.min(3,t);o>0;o--){const l=r[t-o],n=a.slice(t-o,t).join(" ");l&&Q(n)&&(!r[t]||l.length+1<r[t].length)&&(r[t]=[...l,n])}}const i=r[a.length];return i&&i.length>2?i:[s]})}function Vr(e,s,a,r=10){var l;const i=new Set(s.flatMap(n=>{var u;return[c(n),c(((u=q(n))==null?void 0:u.nom)??n)]})),t=Na(Object.values(Ne(e))).sort((n,u)=>u.n-n.n||u.le-n.le).map(n=>n.nom),o=[];for(const n of[...t,...a,...$a()]){const u=c(n);if(!(Ma(n)||!be(n))&&!(!u||i.has(u)||i.has(c(((l=q(n))==null?void 0:l.nom)??n))||o.some(p=>c(p)===u))&&(o.push(n),o.length>=r))break}return o}const lr=[["pain de mie","🍞"],["pain","🥖"],["baguette","🥖"],["brioche","🍞"],["croissant","🥐"],["viennoiserie","🥐"],["wrap","🌯"],["tortilla","🌮"],["lait","🥛"],["oeuf","🥚"],["beurre","🧈"],["fromage","🧀"],["mozzarella","🧀"],["parmesan","🧀"],["emmental","🧀"],["raclette","🧀"],["yaourt","🥄"],["creme","🥛"],["poulet","🍗"],["dinde","🍗"],["viande hachee","🥩"],["steak","🥩"],["boeuf","🥩"],["veau","🥩"],["porc","🥩"],["agneau","🥩"],["jambon","🍖"],["lardon","🥓"],["bacon","🥓"],["saucisse","🌭"],["merguez","🌭"],["saumon","🐟"],["thon","🐟"],["poisson","🐟"],["crevette","🦐"],["moule","🦪"],["huitre","🦪"],["pate","🍝"],["spaghetti","🍝"],["lasagne","🍝"],["riz","🍚"],["farine","🌾"],["semoule","🌾"],["cereale","🥣"],["sucre","🍬"],["sel","🧂"],["poivre","🧂"],["huile","🫒"],["olive","🫒"],["vinaigre","🫙"],["moutarde","🫙"],["mayonnaise","🫙"],["ketchup","🍅"],["sauce tomate","🥫"],["tomate concassee","🥫"],["conserve","🥫"],["haricot","🫘"],["lentille","🫘"],["pois chiche","🫘"],["sauce soja","🍶"],["bouillon","🍲"],["epice","🌶️"],["piment","🌶️"],["herbe","🌿"],["basilic","🌿"],["persil","🌿"],["tomate","🍅"],["carotte","🥕"],["pomme de terre","🥔"],["oignon","🧅"],["ail","🧄"],["echalote","🧅"],["salade","🥬"],["poireau","🥬"],["chou","🥬"],["epinard","🥬"],["concombre","🥒"],["courgette","🥒"],["poivron","🫑"],["aubergine","🍆"],["champignon","🍄"],["brocoli","🥦"],["mai","🌽"],["avocat","🥑"],["potiron","🎃"],["courge","🎃"],["gingembre","🫚"],["citron","🍋"],["pomme","🍎"],["poire","🍐"],["banane","🍌"],["orange","🍊"],["clementine","🍊"],["mandarine","🍊"],["fraise","🍓"],["raisin","🍇"],["cerise","🍒"],["peche","🍑"],["abricot","🍑"],["ananas","🍍"],["mangue","🥭"],["kiwi","🥝"],["melon","🍈"],["pasteque","🍉"],["noix de coco","🥥"],["fruit","🍎"],["legume surgele","🥦"],["legume","🥕"],["cafe","☕"],["the","🍵"],["chocolat","🍫"],["biscuit","🍪"],["cookie","🍪"],["gateau","🍰"],["miel","🍯"],["confiture","🍯"],["pate a tartiner","🍫"],["bonbon","🍬"],["chip","🥔"],["noix","🥜"],["cacahuete","🥜"],["amande","🥜"],["glace","🍨"],["pizza","🍕"],["frite","🍟"],["surgele","🧊"],["eau","💧"],["jus","🧃"],["soda","🥤"],["coca","🥤"],["biere","🍺"],["vin","🍷"],["champagne","🍾"],["sirop","🧃"],["lessive","🧺"],["adoucissant","🧺"],["liquide vaisselle","🧽"],["pastille lave vaisselle","🧽"],["eponge","🧽"],["papier toilette","🧻"],["essuie tout","🧻"],["mouchoir","🧻"],["sac poubelle","🗑️"],["savon","🧼"],["gel douche","🧴"],["shampoing","🧴"],["dentifrice","🪥"],["brosse a dent","🪥"],["coton","☁️"],["couche","👶"],["lingette","🧻"],["petit pot","🍼"],["lait infantile","🍼"],["croquette","🐾"],["patee","🐾"],["litiere","🐈"]].sort((e,s)=>s[0].length-e[0].length),Ua={fromage:["🧀","fromage"],fruit:["🍎",null],legume:["🥕",null],pain:["🥖","baguette"],gateau:["🍰",null],lait:["🥛","lait"],yaourt:["🥄","yaourt"],creme:["🥛","creme"],steak:["🥩","steak"],poulet:["🍗","poulet"],jambon:["🍖","jambon"],poisson:["🐟","poisson"],pates:["🍝","pates"],riz:["🍚","riz"],conserve:["🥫",null],sauce:["🫙",null],epices:["🌶️","epices"],herbe:["🌿","basilic"],apero:["🥨",null],soupe:["🍲",null],biscuits:["🍪","biscuits"],chocolat:["🍫","chocolat"]};function Dr(e){var t;const s=q(e),a=c((s==null?void 0:s.nom)??e),r=c(e),i=(o,l)=>o===l||o.startsWith(l+" ");for(const[o,l]of lr)if(i(a,o)||i(r,o))return l;return(s==null?void 0:s.fam)&&((t=Ua[s.fam])==null?void 0:t[0])||Y(e).emoji}const me=new Map,re=new Map;for(const e of ss.trim().split(`
`)){const[s,a]=e.split(": ");for(const r of a.split(","))me.set(c(r),s);re.set(s,c(a.split(",")[0]))}function qe(e){const s=e.split(" ");for(let a=s.length;a>0;a--){const r=me.get(s.slice(0,a).join(" "));if(r)return r}return null}const Pe=new Map;function cr(e){var n;const s=c(e),a=Pe.get(s);if(a)return a;const r=q(e),i=g.has(s)||me.has(s)?null:w(s),t=!g.has(s)&&!me.has(s)&&k(s),l=(i?qe(za(s)??""):t?null:qe(s))??(r&&(qe(c(r.nom))??(r.fam&&((n=Ua[r.fam])==null?void 0:n[1]))))??F[Y(e).key];return Pe.set(s,l||F.autres),l||F.autres}const Gr=e=>F[e]??F.autres,Ce=new Map;function _r(e){const s=Ce.get(e);if(s)return s;const a=H.filter(p=>p.rayon===e&&be(p.nom)).map(p=>({f:p,icone:cr(p.nom)})),r=new Map;for(const{f:p,icone:m}of a)(!r.has(m)||c(p.nom)===re.get(m))&&r.set(m,p);const i=a.map(({f:p,icone:m})=>({nom:y(p.nom),icone:m,courant:qa.has(p)||r.get(m)===p})),t=(rs[e]??[["","*"]]).map(([p,m])=>({titre:p,icones:m.split(" ")})),o=p=>t.findIndex(m=>m.icones.includes(p)),l=o("*"),u=t.map(({titre:p,icones:m},f)=>{const z=d=>{const h=m.indexOf(d.icone);return h<0?m.length:h};return{titre:p,articles:i.filter(d=>{const h=o(d.icone);return h===f||h<0&&f===l}).sort((d,h)=>z(d)-z(h)||d.icone.localeCompare(h.icone)||+(c(h.nom)===re.get(h.icone))-+(c(d.nom)===re.get(d.icone))||Number(h.courant)-Number(d.courant)||d.nom.length-h.nom.length)}}).filter(p=>p.articles.length);return Ce.set(e,u),u}function Hr(e,s=40){const a=c(e);if(a.length<2)return[];if(b){const t=b;return H.map(o=>({f:o,dit:t.dit(o.nom)})).filter(o=>o.dit).map(({f:o,dit:l})=>({f:o,n:t.pareil(l,e),long:l.length})).filter(o=>o.n>=0).sort((o,l)=>o.n-l.n||o.long-l.long).slice(0,s).map(({f:o})=>({nom:y(o.nom),rayon:Y(o.nom)}))}const r=t=>t===a?0:t.startsWith(a)?1:t.includes(` ${a}`)?2:-1,i=[];for(const[t,o]of g){const l=r(t);l>=0&&i.push({nom:y(o.nom),rang:l*100+(qa.has(o)?0:40)+Math.min(t.length,39)})}if(!g.has(a)&&S.has(a)&&i.push({nom:y(e.trim()),rang:-1}),a.length>2){const t=new Set(S.has(a)?[`${a.split(" ")[0]} ${S.get(a)}`,O(a)]:[]);for(const[o,l]of pe){const n=`${o.split(" ")[0]} ${j.get(o)}`;t.size<9&&o.startsWith(a)&&!t.has(n)&&!t.has(O(o))&&(t.add(n).add(O(o)),i.push({nom:y(l),rang:140+Math.min(o.length,39)}))}}return i.sort((t,o)=>t.rang-o.rang).slice(0,s).map(({nom:t})=>({nom:t,rayon:Y(t)}))}const de=e=>String(e).padStart(2,"0"),we=e=>`${e.getFullYear()}-${de(e.getMonth()+1)}-${de(e.getDate())}`,ur=e=>`${de(e.getHours())}:${de(e.getMinutes())}`;function ie(e,s=""){const a=e.trim().match(/^(\d{4})-?(\d\d)-?(\d\d)(?:T(\d\d):?(\d\d)(?::?\d\d(?:\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?$/i);if(!a)return null;const[,r,i,t,o,l,n]=a,u=`${r}-${i}-${t}`,p=new Date(Number(r),Number(i)-1,Number(t));if(we(p)!==u||Number(o??0)>23||Number(l??0)>59)return null;if(!o)return{jour:u,heure:""};let m=null;return n?m=new Date(`${u}T${o}:${l}:00${/z/i.test(n)?"Z":n.replace(/^(...)(\d\d)$/,"$1:$2")}`):s&&Va(s,p)!==null&&(m=Da(u,`${o}:${l}`,s)),m&&!Number.isNaN(m.getTime())?{jour:we(m),heure:ur(m)}:{jour:u,heure:`${o}:${l}`}}const sa=e=>{const[s,a,r]=e.split("-").map(Number);return we(new Date(s,a-1,r-1))};function Ae(e,s,a,r,i,t=""){const o=e.replace(/\s+/g," ").trim().slice(0,80);if(!o||!s)return null;const l=a&&!a.heure?sa(a.jour):(a==null?void 0:a.jour)??"",n=!!(a!=null&&a.heure)&&!!s.heure&&a.heure<="06:00"&&sa(a.jour)===s.jour;return{genre:"evenement",titre:o,date:s.jour,heure:s.heure,date_fin:l>s.jour&&!n?l:"",heure_fin:s.heure&&(a!=null&&a.heure)&&(n||a.jour===s.jour)?a.heure:"",lieu:r.replace(/\s*\n\s*/g,", ").replace(/\s+/g," ").trim().slice(0,160),note:i.trim().slice(0,400),image:null,lien:t,site:""}}const ra=e=>e.replace(/<br\s*\/?>/gi,`
`).replace(/<[^>]+>/g,"");function Yr(e){var o;const s=(o=e.replace(/\r\n?/g,`
`).replace(/\n[ \t]/g,"").match(/BEGIN:VEVENT\s*\n([\s\S]*?)(?:\n\s*END:VEVENT|$)/i))==null?void 0:o[1];if(!s)return null;const a=l=>{const n=s.match(new RegExp(`^\\s*${l}((?:;[^:;\\n"]*(?:"[^"\\n]*")?)*):(.*)$`,"im"));return n&&{reglages:n[1],valeur:n[2].trim()}},r=l=>{var n;return(((n=a(l))==null?void 0:n.valeur)??"").replace(/\\n/gi,`
`).replace(/\\([,;\\])/g,"$1")},i=l=>{var u;const n=a(l);return n?ie(n.valeur,(u=n.reglages.match(/TZID="?([^";:]+)/i))==null?void 0:u[1]):null},t=r("URL");return Ae(r("SUMMARY"),i("DTSTART"),i("DTEND"),r("LOCATION"),r("DESCRIPTION"),/^https?:\/\//i.test(t)?t:"")}function Jr(e){let s;try{s=new URL(e)}catch{return null}const a=s.searchParams,r=s.hostname.toLowerCase();if(/^(?:calendar|www)\.google\.[a-z.]{2,6}$/.test(r)&&/\/calendar\/|^\/calendar/.test(s.pathname)&&a.get("dates")){const[i,t]=(a.get("dates")??"").split("/"),o=a.get("ctz")??"";return Ae(a.get("text")??"",ie(i,o),t?ie(t,o):null,a.get("location")??"",ra(a.get("details")??""))}if(/^outlook\.(?:live|office|office365)\.com$/.test(r)&&a.get("startdt")){const i=/^true$/i.test(a.get("allday")??""),t=o=>{const l=ie(a.get(o)??"");return l&&i?{...l,heure:""}:l};return Ae(a.get("subject")??"",t("startdt"),a.get("enddt")?t("enddt"):null,a.get("location")??"",ra(a.get("body")??""))}return null}export{Ve as $,fr as A,kr as B,qr as C,dr as D,Hr as E,_r as F,Ar as G,jr as H,yr as I,xr as J,oa as K,zr as L,Ja as M,vr as N,M as O,Vr as P,Ur as Q,se as R,We as S,Nr as T,Or as U,Tr as V,Br as W,J as X,Lr as Y,wr as Z,Ps as _,Pr as a,Je as a0,$ as a1,Le as a2,G as a3,Jr as a4,br as a5,H as a6,Yr as a7,Er as a8,Qa as a9,as as aa,Za as ab,Cr as b,c,Sr as d,ue as e,or as f,Aa as g,Ir as h,Bs as i,Ma as j,q as k,Ms as l,Os as m,cr as n,Dr as o,v as p,Gr as q,Fr as r,Y as s,Ha as t,gr as u,na as v,hr as w,Mr as x,$r as y,Rr as z};
