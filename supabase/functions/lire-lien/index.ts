// NIDOO — « lire-lien » (Elisa, 9 déc.) : on colle un lien (une recette, une vidéo TikTok, Instagram ou YouTube, une
// fiche produit) et l'appli propose ce qu'on peut en faire : les ingrédients pour la liste de courses, ou le cadeau
// pour la wishlist. La fonction lit la page (et l'oEmbed des vidéos), garde ce qu'elle dit d'elle-même (les données
// « Recipe » ou « Product » des sites), puis demande à Gemini une liste propre, comme on l'écrirait à la main.
//
// La clé Gemini n'est jamais dans le code (acces.ts : le secret d'Edge Function, sinon le coffre de Supabase). Sans clé,
// la fonction rend quand même ce que la page dit d'elle-même.
//
// Le mode « apercu » (le Fil, 9 déc.) : le titre, l'auteur et la vignette d'un lien partagé (une vidéo TikTok, un
// lien court vm.tiktok.com, YouTube, Instagram, un site), sans IA. C'est le serveur qui va les chercher : le téléphone
// ne contacte jamais TikTok ou le site avant qu'on touche la carte.
//
// Le mode « recette » (Elisa, 9 déc. : « les recettes qu'on ajoutera seront dans un filtre à part ») : une recette
// TikTok, Instagram, YouTube ou d'un site devient une vraie recette de l'appli — ses ingrédients (par personne ou pour
// un plat entier), ses étapes au tutoiement avec leurs durées (les minuteurs du mode cuisine les lisent), son temps.
// Une vidéo sans recette écrite : on peut coller le texte à la main (« texte »), lu de la même façon.
//
// Le mode « envie » (Elisa, 9 déc. : « la wishlist devient votre boîte à envies, avec les cadeaux, les restaurants et
// les lieux à faire ») : un lien du Fil, une vidéo TikTok ou Instagram, devient un resto à tester, un lieu à visiter ou
// un cadeau, avec son nom et son adresse quand la vidéo les dit (dans sa légende, ou le lieu tagué sur TikTok).
//
// Un lien Google Maps ou Plans (Elisa, 16 déc.) : le nom et le point sont dans l'adresse où il mène (lieuCarte.ts) ; la rue
// et le genre (où manger, à faire) viennent d'OpenStreetMap, avec Photon, comme les lieux de l'agenda.
//
// Le mode « texte » (Elisa, 26 déc. : « on peut aussi éviter Gemini pour les TikTok, Insta, YouTube ») : sans aucune IA. La page, et
// c'est tout : sa légende, ce qui est dit dans la vidéo (les sous-titres de TikTok), ce que le site range. Le téléphone en fait une
// recette, une envie ou un événement (src/lib/lecture/lien.ts). Les autres modes ne servent plus qu'aux applis pas encore à jour.
//
// Garde-fous : il faut être connecté (comme dans l'appli) ; 30 liens lus par heure et par personne, 1500 par jour en tout
// (120 et 6000 pour les aperçus) ; seulement http(s) vers des adresses publiques, 5 redirections, 8 s et 1,5 Mo par page ;
// une lecture gardée 7 jours, un aperçu 30 jours.
import { admin, CORS, lienSur, quiAppelle } from './acces.ts'
import { adresseDuPoint, carteIntegree, estCarte, genreDuLieu, lieuDansLaPage, lieuDeLaCarte, lieuDuRepere, memeLieu, pointDuRepere, repereGoogle, villeDuPoint, type LieuCarte } from './lieuCarte.ts'
import { donnees, estDeType, ingredientSimple, recetteDeLaPage, texteUtile } from './pageRecette.ts'
import { imagesDeLaPage, logosDuSite, siteInconnu } from './imagesPage.ts'
import { choisirProduit, imagesProduit, indicesVariante, preuveProduit, titreProduit } from './imagesProduit.ts'
import { parolesDe, texteDeLaPage, type TexteLien } from './texteLien.ts'
import { type Pour, type Resultat, FRANCAIS_PROPRE, demanderGemini, UNITES, CONSIGNE_RECETTE, SCHEMA_RECETTE, type IngredientLu, type RecetteLue, geminiJson } from './gemini.ts'
import { NAVIGATEUR, APERCU, BUREAU, chercher, enTexte, propre, metas, type Objet, imageDe, texteVisible, descriptionYoutube, videoTiktok, oembed, imageEnDonnees } from './reseau.ts'

const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })

async function lireRecette(lien: URL | null, colle: string): Promise<RecetteLue | { erreur: string }> {
  let contexte = ''
  let imageSrc = ''
  let ici = lien
  let duSite: (ReturnType<typeof recetteDeLaPage> & { titre: string }) | null = null
  const hote = lien ? lien.hostname.replace(/^www\./, '').toLowerCase() : ''
  if (lien) {
    const tiktok = /(^|\.)tiktok\.com$/.test(hote)
    const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote)
    const instagram = /(^|\.)instagram\.com$/.test(hote)
    const page = await chercher(lien, { ua: instagram ? APERCU : youtube ? BUREAU : NAVIGATEUR })
    ici = page?.url ?? lien
    const html = page && /html|xml|text\/plain/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
    const m = metas(html)
    const site = recetteDeLaPage(html)
    const recette = site.objet
    const tt = tiktok ? videoTiktok(html, idTiktok(ici)) : null
    let vid = youtube ? await oembed('https://www.youtube.com/oembed', lien) : null
    if (!vid && ((tiktok && !tt?.desc) || youtube || instagram || !html)) vid = await oembed('https://noembed.com/embed', lien)
    const titre = propre(recette?.name, 120) || m.get('og:title') || propre(vid?.title, 120) || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 120)
    const description = m.get('og:description') || m.get('description') || ''
    const legende = tiktok ? propre(tt?.desc, 4000) || propre(vid?.title, 4000) : youtube ? descriptionYoutube(html) : ''
    const { ingredients, etapes: pas } = site
    duSite = { ...site, titre }
    imageSrc = imageDe(recette?.image) || tt?.image || m.get('og:image') || m.get('og:image:url') || m.get('twitter:image') || propre(vid?.thumbnail_url, 2000)
    contexte = [
      `Site : ${hote}`,
      titre && `Titre : ${titre}`,
      description && `Description : ${propre(description, 1500)}`,
      legende && `Légende de la vidéo :\n${legende}`,
      ingredients.length && `Ingrédients (donnés par le site) :\n${ingredients.map((i) => `- ${i}`).join('\n')}`,
      site.parts && `Portions : ${site.parts}`,
      pas.length && `Étapes (données par le site) :\n${pas.filter(Boolean).slice(0, 30).map((e, i) => `${i + 1}. ${e}`).join('\n')}`,
      // ce que le site n'a pas rangé (les étapes, parfois) se lit dans la page
      (!ingredients.length || !pas.length) && !legende && html && `Texte de la page (extrait) :\n${texteUtile(html)}`,
    ].filter(Boolean).join('\n\n')
    if (!titre && !description && !legende && !ingredients.length && !html && !colle) return { erreur: 'page' }
  }
  if (colle) contexte = `${contexte}\n\nTexte de la recette, collé par la famille :\n${colle}`.trim()
  const [v, image] = await Promise.all([
    geminiJson(`${CONSIGNE_RECETTE}\n\n--- LA RECETTE ---\n${contexte.slice(0, 16000)}`, SCHEMA_RECETTE, 6000),
    imageSrc && ici ? imageEnDonnees(imageSrc, ici) : Promise.resolve(null),
  ])
  if (!v) {
    // l'IA ne répond pas : la recette telle que le site la donne, si elle est complète
    if (!duSite?.ingredients.length || !duSite.etapes.length) return { erreur: 'indisponible' }
    const minutes = String(duSite.objet?.totalTime ?? duSite.objet?.cookTime ?? '').match(/^P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?/)
    return {
      titre: propre(duSite.nom || duSite.titre, 60) || 'Ma recette', emoji: '🍽️', cat: 'quotidien', plat: false,
      parts: Math.max(1, Math.min(24, Number(duSite.parts.match(/\d+/)?.[0]) || 4)),
      minutes: Math.max(5, Math.min(24 * 60, (Number(minutes?.[1]) || 0) * 60 + (Number(minutes?.[2]) || 0) || 30)),
      difficulte: 'facile', ingredients: duSite.ingredients.map(ingredientSimple).filter((i) => i.nom).slice(0, 40), etapes: duSite.etapes.map((e) => e.slice(0, 400)).slice(0, 14),
      image, lien: ici?.href ?? '', site: hote,
    }
  }
  if (v.assez !== true) return { erreur: 'pas-assez', image: image ?? null, titre: propre(v.titre, 60) } as { erreur: string }
  const ingredients = (Array.isArray(v.ingredients) ? v.ingredients : [])
    .map((x) => x as Partial<IngredientLu>)
    .map((i) => ({ nom: propre(i.nom, 60), qty: Math.max(0, Math.min(100000, Number(i.qty) || 0)), unit: UNITES.includes(String(i.unit)) && i.unit !== 'aucune' ? String(i.unit) : '', placard: i.placard === true }))
    .filter((i) => i.nom)
    .slice(0, 40)
  const etapes = (Array.isArray(v.etapes) ? v.etapes : []).map((e) => propre(e, 400)).filter(Boolean).slice(0, 14)
  if (!ingredients.length || !etapes.length) return { erreur: 'pas-assez' }
  return {
    titre: propre(v.titre, 60) || 'Ma recette',
    emoji: propre(v.emoji, 8) || '🍽️',
    cat: ['quotidien', 'weekend', 'entree', 'dessert', 'fete'].includes(String(v.cat)) ? String(v.cat) : 'quotidien',
    plat: v.plat === true,
    parts: Math.max(1, Math.min(24, Math.round(Number(v.parts) || 4))),
    minutes: Math.max(5, Math.min(24 * 60, Math.round(Number(v.minutes) || 30))),
    difficulte: v.difficulte === 'moyen' ? 'moyen' : 'facile',
    ingredients,
    etapes,
    image,
    lien: ici?.href ?? '',
    site: hote,
  }
}

// ───── Une envie : un resto, un lieu à faire, ou un cadeau (le mode « envie ») ─────
const CONSIGNE_ENVIE = `Une famille française garde dans son application ses envies communes : des restaurants à tester, des lieux à
faire (sorties, visites, balades, activités, hôtels, voyages) et des cadeaux. On te donne ce qu'on sait d'un lien qu'un
proche a partagé (souvent une vidéo TikTok ou Instagram, parfois un site). Dis de quoi il s'agit.

"genre" : "resto" pour un endroit où manger ou boire (restaurant, café, brunch, boulangerie, pâtisserie, bar, glacier,
food truck) ; "lieu" pour un endroit à visiter ou une activité (musée, expo, parc, plage, hôtel, spa, balade, ville,
spectacle, atelier) ; "cadeau" pour un objet à acheter ou à offrir ; "recette" pour une recette de cuisine à refaire chez
soi ; "rien" si on ne sait pas (une vidéo drôle, rien de précis).
"titre" : pour un resto ou un lieu, son nom propre, avec ses accents (« Le Petit Cambodge », « Musée d'Orsay ») ; s'il n'est pas
nommé, une description courte (« Rooftop avec vue sur la tour Eiffel »). Pour un cadeau, l'objet (marque et modèle si on
les connaît). 60 caractères au plus, sans hashtag ni émoji.
"adresse" : l'adresse, la rue ou le quartier écrits (« 20 rue Alibert », « Le Marais »), sinon "".
"ville" : la ville ou la région (« Paris 10e », « Lyon », « Bretagne »), sinon "". N'invente jamais une adresse ni une
ville qui ne sont pas écrites ou taguées.
"prix" : pour un cadeau, son prix en euros s'il est écrit (« 29,99 € »), sinon "".
"autres" : si la vidéo présente plusieurs restos ou lieux (un top, une sélection : « mes 3 brunchs préférés »), le
premier va dans les champs ci-dessus et les suivants ici, dans l'ordre, chacun avec son "genre" ("resto" ou "lieu"), son
"titre", son "adresse" et sa "ville" (mêmes règles) ; 7 au plus. Sinon []. Une page qui parle surtout d'un seul
endroit n'a pas d'"autres" : les adresses citées en passant, ou dans des liens vers d'autres articles, ne comptent pas.
${FRANCAIS_PROPRE}`
const SCHEMA_ENVIE = {
  type: 'OBJECT',
  properties: {
    genre: { type: 'STRING', enum: ['resto', 'lieu', 'cadeau', 'recette', 'rien'] },
    titre: { type: 'STRING' },
    adresse: { type: 'STRING' },
    ville: { type: 'STRING' },
    prix: { type: 'STRING' },
    autres: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { genre: { type: 'STRING', enum: ['resto', 'lieu'] }, titre: { type: 'STRING' }, adresse: { type: 'STRING' }, ville: { type: 'STRING' } }, required: ['genre', 'titre', 'adresse', 'ville'] },
    },
  },
  required: ['genre', 'titre', 'adresse', 'ville', 'prix', 'autres'],
}
type Endroit = { genre: 'resto' | 'lieu'; titre: string; adresse: string; lat: number | null; lon: number | null }
type EnvieLue = { genre: 'resto' | 'lieu' | 'cadeau' | 'rien'; titre: string; adresse: string; prix: string; image: string | null; lien: string; site: string; lat: number | null; lon: number | null; liste: Endroit[]; recette?: boolean }

// (l'adresse exacte et le point sur la carte : retrouvés par l'appli, avec Photon, comme les lieux de l'agenda)
const unique = (ou: string[]) => ou.filter((x, i) => ou.findIndex((y) => y.toLowerCase().includes(x.toLowerCase())) === i).join(', ')

// ───── Un lieu de Google Maps ou de Plans ─────
async function photon(chemin: string): Promise<Parameters<typeof memeLieu>[0]> {
  const ctrl = new AbortController()
  const minuterie = setTimeout(() => ctrl.abort(), 5000)
  try {
    const r = await fetch(`https://photon.komoot.io/${chemin}`, { signal: ctrl.signal, headers: { accept: 'application/json' } })
    if (!r.ok) {
      await r.body?.cancel().catch(() => undefined)
      return []
    }
    const d = (await r.json()) as { features?: Parameters<typeof memeLieu>[0] }
    return Array.isArray(d.features) ? d.features : []
  } catch {
    return []
  } finally {
    clearTimeout(minuterie)
  }
}

type LieuLu = LieuCarte & { image: string | null; categorie: string; lien: string; repere: string | null }
/** Ce que dit un lien de carte. Google ne répond pas pareil à tout le monde, et un lien ne dit pas toujours tout : à un
 *  iPhone, le lien court donne la vraie adresse (à un ordinateur, une page vide : c'était la panne du 17 déc.) ; aux aperçus
 *  de liens, la page se présente. Si le nom manque encore, il est sur la carte à intégrer. Une lecture qui ne donne rien ne
 *  gêne pas les autres. */
async function lireCarte(lien: URL): Promise<LieuLu | null> {
  const lus: Record<'adresse' | 'carte' | 'titre' | 'page', LieuCarte | null> = { adresse: null, carte: null, titre: null, page: null }
  let repere = repereGoogle(lien)
  let fin = lien
  let photo: { src: string; de: URL } | null = null
  let categorie = ''
  const vues: string[] = []
  const voir = (u: URL) => {
    const l = lieuDeLaCarte(u)
    const a = lus.adresse
    if (l) lus.adresse = { titre: a?.titre || l.titre, adresse: a?.adresse || l.adresse, lat: a?.lat ?? l.lat, lon: a?.lon ?? l.lon }
    repere ??= repereGoogle(u)
    if (estCarte(u) && (l || repereGoogle(u))) fin = u
  }
  const ouvrir = async (u: URL, ua: string) => {
    const page = await chercher(u, { ua, max: 900_000, passe: voir })
    if (!page) return
    const html = enTexte(page.corps, page.type)
    vues.push(`${page.url.hostname}${page.url.pathname.slice(0, 14)} ${html.length}`)
    const m = metas(html)
    // « Ten Belles · 10 Rue de la Grange aux Belles, 75010 Paris »
    const [nom, ...rue] = (m.get('og:title') ?? propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 200)).replace(/\s+[-–·]\s+(?:Google Maps|Plans|Apple Maps)$/i, '').split(' · ').map((x) => propre(x, 160))
    if (nom && !/google|^(?:plans|apple maps|maps|avant d|before you|sign in|connexion|erreur|error)/i.test(nom)) {
      lus.titre ??= { titre: nom.slice(0, 80), adresse: nomEtRue(rue), lat: null, lon: null }
      categorie ||= propre(m.get('og:description'), 120)
      const src = m.get('og:image') ?? ''
      // le logo de Google Maps, ou un bout de carte, n'est pas la photo du lieu
      if (src && !/staticmap|gstatic|\/maps\/vt/.test(src)) photo ??= { src, de: page.url }
    }
    if (repere) lus.carte ??= lieuDuRepere(html, repere)
    lus.page ??= lieuDansLaPage(html)
  }
  voir(lien)
  await Promise.all([ouvrir(lien, NAVIGATEUR), ouvrir(lien, APERCU)])
  const nomme = () => lus.adresse?.titre || lus.carte?.titre || lus.titre?.titre || lus.page?.titre || ''
  if (!nomme()) await Promise.all([repere ? ouvrir(carteIntegree(repere), NAVIGATEUR) : null, ouvrir(fin, BUREAU)])
  const tous = [lus.adresse, lus.carte, lus.titre, lus.page]
  const ou = tous.find((l) => l && l.lat !== null && l.lon !== null)
  const titre = nomme()
  const adresse = tous.map((l) => l?.adresse).find(Boolean) ?? ''
  console.log(titre ? 'carte lue' : 'carte muette', Object.entries(lus).filter(([, l]) => l?.titre).map(([k]) => k).join('+') || '-', repere ? 'repere' : 'sans repere', vues.join(' | '))
  if (!titre && !adresse && !ou && !repere) return null
  const vue = photo as { src: string; de: URL } | null
  return { titre, adresse, lat: ou?.lat ?? null, lon: ou?.lon ?? null, image: vue ? await imageEnDonnees(vue.src, vue.de) : null, categorie, lien: fin.href, repere }
}
const nomEtRue = (rue: string[]) => rue.join(', ').replace(/,\s*France$/i, '').slice(0, 160)

/** Le lieu partagé devient un resto ou une sortie : sa rue et son genre, retrouvés sur la carte. */
async function envieDeLaCarte(lien: URL, ia = true): Promise<EnvieLue | { erreur: string }> {
  const l = await lireCarte(lien)
  if (!l) return { erreur: 'carte' }
  const ou = l.lat !== null && l.lon !== null ? { lat: l.lat, lon: l.lon } : null
  // sans point écrit quelque part : celui de son identifiant, bon pour la ville
  const vers = ou ?? (l.repere ? pointDuRepere(l.repere) : null)
  const pres = vers ? `&lat=${vers.lat}&lon=${vers.lon}` : ''
  const [memes, autour] = await Promise.all([
    l.titre ? photon(`api/?q=${encodeURIComponent([l.titre, ou ? '' : l.adresse].filter(Boolean).join(', '))}&lang=fr&limit=8${pres}`) : Promise.resolve([]),
    vers && !l.adresse ? photon(`reverse?lang=fr&limit=3${pres}`) : Promise.resolve([]),
  ])
  const trouve = memeLieu(memes, l.titre, vers, ou || !l.adresse ? 300 : 5000, l.adresse)
  const autourDuPoint = ou ? adresseDuPoint(autour) : villeDuPoint(autour)
  if (!l.titre && !l.adresse && !autourDuPoint) return { erreur: 'carte' }
  let genre: EnvieLue['genre'] = genreDuLieu([l.categorie, l.titre], trouve?.cle, trouve?.valeur) ?? 'rien'
  if (ia && genre === 'rien' && l.titre) {
    // ni la carte ni le nom ne le disent : Gemini connaît peut-être l'endroit (il ne choisit que le genre, rien d'autre)
    const v = await geminiJson(`${CONSIGNE_ENVIE}\n\n--- LE LIEN ---\nUn lieu partagé depuis Google Maps : ${l.titre}${l.adresse ? `, ${l.adresse}` : ''}`, SCHEMA_ENVIE, 400)
    if (v?.genre === 'resto' || v?.genre === 'lieu') genre = v.genre
  }
  return {
    genre,
    titre: l.titre.slice(0, 60),
    adresse: l.adresse || (trouve && /\d/.test(trouve.adresse) ? trouve.adresse : '') || autourDuPoint || trouve?.adresse || '',
    prix: '',
    image: l.image,
    lien: l.lien,
    site: lien.hostname.replace(/^www\./, '').toLowerCase(),
    lat: ou?.lat ?? trouve?.lat ?? null,
    lon: ou?.lon ?? trouve?.lon ?? null,
    liste: [],
  }
}

async function lireEnvie(lien: URL): Promise<EnvieLue | { erreur: string }> {
  if (estCarte(lien)) return envieDeLaCarte(lien)
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const tiktok = /(^|\.)tiktok\.com$/.test(hote)
  const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote)
  const instagram = /(^|\.)instagram\.com$/.test(hote)
  const page = await chercher(lien, { ua: instagram ? APERCU : youtube ? BUREAU : NAVIGATEUR })
  const ici = page?.url ?? lien
  const html = page && /html|xml|text\/plain/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
  const m = metas(html)
  const ld = donnees(html)
  const produit = ld.find((o) => estDeType(o, 'Product'))
  const etablissement = ld.find((o) => ['Restaurant', 'FoodEstablishment', 'CafeOrCoffeeShop', 'LocalBusiness', 'TouristAttraction', 'Museum', 'Hotel', 'Place'].some((t) => estDeType(o, t)))
  const tt = tiktok ? videoTiktok(html, idTiktok(ici)) : null
  let vid = youtube ? await oembed('https://www.youtube.com/oembed', lien) : null
  if (!vid && ((tiktok && !tt?.desc) || youtube || instagram || !html)) vid = await oembed('https://noembed.com/embed', lien)
  const titre = propre(etablissement?.name, 120) || propre(produit?.name, 120) || m.get('og:title') || propre(vid?.title, 120) || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 120)
  const description = m.get('og:description') || m.get('description') || ''
  const legende = tiktok ? propre(tt?.desc, 3000) || propre(vid?.title, 3000) : youtube ? descriptionYoutube(html) : ''
  const adresseSite = (() => {
    const a = etablissement?.address as Objet | string | undefined
    if (!a) return ''
    if (typeof a === 'string') return propre(a, 160)
    return [a.streetAddress, a.postalCode, a.addressLocality].map((x) => propre(x, 80)).filter(Boolean).join(' ')
  })()
  const offre = produit ? ([produit.offers].flat()[0] as Objet | undefined) : undefined
  const prixSite = prixLisible(offre?.price ?? offre?.lowPrice ?? m.get('product:price:amount'), offre?.priceCurrency ?? m.get('product:price:currency'))
  if (!titre && !description && !legende && !html) return { erreur: 'page' }
  const contexte = [
    `Site : ${hote}`,
    titre && `Titre : ${titre}`,
    (tt?.nom || vid?.author_name) && `Compte : ${propre(tt?.nom || vid?.author_name, 80)}${tt?.pseudo ? ` (@${tt.pseudo})` : ''}`,
    tt?.lieu && `Lieu tagué sur la vidéo : ${tt.lieu}`,
    adresseSite && `Adresse donnée par le site : ${adresseSite}`,
    description && `Description : ${propre(description, 1500)}`,
    legende && `Légende de la vidéo :\n${legende}`,
    prixSite && `Prix donné par le site : ${prixSite}`,
    !legende && html && `Texte de la page (extrait) :\n${texteVisible(html, 4000)}`,
  ].filter(Boolean).join('\n\n')
  const imageSrc = imageDe(etablissement?.image) || imageDe(produit?.image) || tt?.image || m.get('og:image') || m.get('og:image:url') || m.get('twitter:image') || propre(vid?.thumbnail_url, 2000)
  const [v, image] = await Promise.all([
    geminiJson(`${CONSIGNE_ENVIE}\n\n--- LE LIEN ---\n${contexte.slice(0, 9000)}`, SCHEMA_ENVIE, 1600),
    imageSrc ? imageEnDonnees(imageSrc, ici) : Promise.resolve(null),
  ])
  const genre = v && ['resto', 'lieu', 'cadeau'].includes(String(v.genre)) ? (v.genre as EnvieLue['genre']) : 'rien'
  const premierTitre = (v && propre(v.titre, 60)) || titreProduit(propre(titre, 60)) || ''
  const lieu = genre === 'resto' || genre === 'lieu'
  const brut: { genre: 'resto' | 'lieu'; titre: string; adresse: string }[] = []
  if (lieu && v) {
    brut.push({ genre, titre: premierTitre, adresse: (unique([propre(v.adresse, 100), propre(v.ville, 60)].filter(Boolean)) || adresseSite).slice(0, 160) })
    for (const a of (Array.isArray(v.autres) ? v.autres : []).slice(0, 7) as Objet[]) {
      const t = propre(a.titre, 60)
      if (t && !brut.some((b) => simple(b.titre) === simple(t))) brut.push({ genre: a.genre === 'lieu' ? 'lieu' : 'resto', titre: t, adresse: unique([propre(a.adresse, 100), propre(a.ville, 60)].filter(Boolean)).slice(0, 160) })
    }
  }
  const liste: Endroit[] = brut.map((b) => ({ ...b, lat: null, lon: null }))
  return {
    genre,
    titre: premierTitre,
    adresse: liste[0]?.adresse ?? '',
    prix: genre === 'cadeau' ? prixSite || (v ? propre(v.prix, 30) : '') : '',
    image,
    lien: ici.href,
    site: hote,
    lat: liste[0]?.lat ?? null,
    lon: liste[0]?.lon ?? null,
    liste: liste.length > 1 ? liste : [],
    // une recette n'est pas une envie : l'appli propose de l'ajouter aux recettes
    ...(genre === 'rien' && (v?.genre === 'recette' || ld.some((o) => estDeType(o, 'Recipe'))) ? { recette: true } : {}),
  }
}

const prixLisible = (p: unknown, devise: unknown): string => {
  const n = Number(String(p ?? '').replace(',', '.'))
  if (!Number.isFinite(n) || n <= 0) return ''
  const d = typeof devise === 'string' && /^[A-Z]{3}$/.test(devise) ? devise : 'EUR'
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: d }).format(n)
  } catch {
    return `${n} €`
  }
}

// ───── Ce qu'un lien dit de lui-même, sans IA (le mode « texte ») ─────
async function lireTexte(lien: URL): Promise<TexteLien | { carte: EnvieLue } | { erreur: string }> {
  if (estCarte(lien)) {
    const c = await envieDeLaCarte(lien, false)
    return 'erreur' in c ? c : { carte: c }
  }
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote), instagram = /(^|\.)instagram\.com$/.test(hote)
  const [page, titres] = await Promise.all([chercher(lien, { ua: instagram ? APERCU : youtube ? BUREAU : NAVIGATEUR }), youtube ? oembed('https://www.youtube.com/oembed', lien) : null])
  const ici = page?.url ?? lien, html = page && /html|xml|text\/plain/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
  let vid = titres, t = texteDeLaPage(html, lien, ici, vid, prixLisible)
  // TikTok rend parfois une page vide, une fois sur cinquante : on redemande (10204 : la vidéo est retirée ou privée)
  if (/(^|\.)tiktok\.com$/.test(hote) && !t.legende && !t.srcParoles && !html.includes('"statusCode":10204')) {
    const encore = await chercher(ici, { ua: NAVIGATEUR })
    if (encore) t = texteDeLaPage(enTexte(encore.corps, encore.type), lien, encore.url, null, prixLisible)
  }
  if (!t.titre && !t.legende) {
    vid = await oembed('https://noembed.com/embed', lien)
    if (vid) t = texteDeLaPage(html, lien, ici, vid, prixLisible)
  }
  const { srcImage, srcProduit, srcParoles, ...reste } = t
  if (!reste.titre && !reste.legende && !reste.page && !reste.recette && !srcParoles) return { erreur: 'page' }
  const sousTitres = srcParoles ? lienSur(srcParoles) : null
  const [image, photos, vtt] = await Promise.all([srcImage ? imageEnDonnees(srcImage, ici) : null, Promise.all(srcProduit.map((u) => imageEnDonnees(u, ici, 1_200_000, true))), sousTitres ? chercher(sousTitres, { accept: '*/*', max: 200_000 }) : null])
  // une redirection marchande peut retirer le paramètre de coloris : on garde le lien partagé, qui le contient
  return { ...reste, lien: indicesVariante(lien).length ? lien.href : reste.lien, image: photos.find((x) => !!x) ?? image, paroles: vtt ? parolesDe(new TextDecoder().decode(vtt.corps)) : '' }
}

// ───── Lire un lien ─────
async function lire(lien: URL, prefere: Pour): Promise<Resultat | { erreur: string }> {
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const tiktok = /(^|\.)tiktok\.com$/.test(hote)
  const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote)
  const instagram = /(^|\.)instagram\.com$/.test(hote)

  // un resto ou un spa dans une liste de cadeaux : le nom du lieu
  if (estCarte(lien)) {
    const l = await lireCarte(lien)
    if (!l?.titre) return { erreur: 'page' }
    const nom = l.titre.slice(0, 80)
    return { site: hote, lien: l.lien, image: l.image, pour: prefere === 'wishlist' ? 'wishlist' : 'rien', titre: nom, articles: [], cadeaux: prefere === 'wishlist' ? [{ nom, prix: '' }] : [], via: 'page' }
  }

  // Instagram ne montre sa légende qu'aux aperçus de liens ; YouTube en dit plus à un ordinateur
  const page = await chercher(lien, { ua: instagram ? APERCU : youtube ? BUREAU : NAVIGATEUR })
  const ici = page?.url ?? lien
  const html = page && /html|xml|text\/plain/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
  const m = metas(html)
  const ld = donnees(html)
  const { objet: recette, ingredients, parts } = recetteDeLaPage(html, ld)
  const variantes = indicesVariante(lien, ici)
  const produits = ld.filter((o) => estDeType(o, 'Product'))
  const produit = choisirProduit(produits, variantes)
  const produitConfirme = !!produit && (!variantes.length || preuveProduit(produit, variantes) > 0)
  // TikTok : ses données dans la page ; YouTube : son oEmbed ; sinon celui de noembed.com, qui les relaie
  const tt = tiktok ? videoTiktok(html, idTiktok(ici)) : null
  let vid = youtube ? await oembed('https://www.youtube.com/oembed', lien) : null
  if (!vid && ((tiktok && !tt?.desc) || youtube || instagram || !html)) vid = await oembed('https://noembed.com/embed', lien)

  const titrePage = propre(recette?.name, 120) || propre(produitConfirme ? produit?.name : undefined, 120) || m.get('og:title') || m.get('twitter:title') || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 120) || propre(vid?.title, 120)
  const description = m.get('og:description') || m.get('description') || m.get('twitter:description') || ''
  const legende = tiktok ? propre(tt?.desc, 3000) || propre(vid?.title, 3000) : youtube ? descriptionYoutube(html) : ''
  const offre = produit ? [produit.offers].flat()[0] as Objet | undefined : undefined
  const prixProduit = variantes.length && !produitConfirme ? '' : prixLisible(offre?.price ?? offre?.lowPrice ?? m.get('product:price:amount') ?? m.get('og:price:amount'), offre?.priceCurrency ?? m.get('product:price:currency') ?? m.get('og:price:currency'))
  const imageSrc = imageDe(recette?.image) || imageDe(produit?.image) || tt?.image || m.get('og:image') || m.get('og:image:url') || m.get('twitter:image') || propre(vid?.thumbnail_url, 2000)
  // Les vidéos et les recettes conservent leurs vignettes ; pour les produits, une variante non confirmée
  // reste sans photo plutôt que d'afficher le logo ou le mauvais coloris.
  const ficheProduit = !recette && !ingredients.length && !tiktok && !youtube && !instagram
  const candidates = ficheProduit ? imagesProduit(html, ici, produits, [m.get('og:image'), m.get('og:image:url'), m.get('twitter:image')].filter((x): x is string => !!x), variantes) : []
  const imageProduit = async () => {
    // Les trois meilleures photos, en parallèle : vitesse bornée, priorité conservée, aucun choix inventé par l'IA.
    const photos = await Promise.all(candidates.slice(0, 3).map(c => imageEnDonnees(c.url, ici, 1_200_000, true)))
    return photos.find(p => !!p) ?? null
  }
  const contexteVariante = variantes.map(v => {
    const pos = html.toLowerCase().indexOf(v.valeur.toLowerCase())
    return pos < 0 ? '' : texteVisible(html.slice(Math.max(0, pos - 400), pos + 700), 700)
  }).filter(Boolean).join('\n').slice(0, 1500)

  if (!titrePage && !description && !legende && !ingredients.length && !html) return { erreur: 'page' }

  const contexte = [
    `Site : ${hote}`,
    titrePage && `Titre : ${titrePage}`,
    variantes.length && `Variante demandée : ${variantes.map(v => v.valeur).join(', ')}. Ne pas inventer le coloris ni le prix ; privilégie les données du style demandé.`,
    contexteVariante && `Contexte de la variante : ${contexteVariante}`,
    (tt?.nom || vid?.author_name) && `Auteur : ${propre(tt?.nom || vid?.author_name, 80)}`,
    description && `Description : ${propre(description, 1500)}`,
    legende && `Légende de la vidéo :\n${legende}`,
    ingredients.length && `Ingrédients (donnés par le site) :\n${ingredients.map((i) => `- ${i}`).join('\n')}`,
    parts && `Portions : ${parts}`,
    produitConfirme && produit && `Produit (donné par le site) : ${propre(produit.name, 160)}${prixProduit ? ` — ${prixProduit}` : ''}`,
    !ingredients.length && html && `Texte de la page (extrait) :\n${texteUtile(html)}`,
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 14000)

  const [ia, image] = await Promise.all([demanderGemini(contexte, prefere), ficheProduit ? imageProduit() : imageSrc ? imageEnDonnees(imageSrc, ici) : Promise.resolve(null)])
  // Une redirection marchande peut retirer le paramètre de coloris : conserver le lien partagé qui le contient.
  const base = { site: hote, lien: indicesVariante(lien).length ? lien.href : ici.href, image }
  if (ia && (ia.pour !== 'rien' || (!ingredients.length && !produit))) {
    // le prix donné par le site passe avant celui que l'IA a lu dans le texte
    const cadeaux = ia.cadeaux.map((c, i) => ({ ...c, nom: titreProduit(c.nom) || c.nom, prix: i === 0 && prixProduit ? prixProduit : c.prix }))
    return { ...base, pour: ia.pour, titre: ia.pour === 'wishlist' ? titreProduit(ia.titre || titrePage) || titrePage : ia.titre || titrePage, articles: ia.articles, cadeaux, via: 'ia', devine: ia.pour === 'courses' && ia.devine }
  }
  // sans IA : ce que la page dit d'elle-même (l'appli comprend « 200 g de farine » toute seule)
  if (ingredients.length) return { ...base, pour: 'courses', titre: propre(titrePage, 80), articles: ingredients.map((i) => ({ nom: i, qte: '' })), cadeaux: [], via: 'page' }
  if (produit || prefere === 'wishlist') {
    const nom = titreProduit(propre(produitConfirme ? produit?.name : undefined, 100) || propre(titrePage, 100))
    if (nom) return { ...base, pour: 'wishlist', titre: propre(nom, 80), articles: [], cadeaux: [{ nom, prix: prixProduit }], via: 'page' }
  }
  return { ...base, pour: 'rien', titre: propre(titrePage, 80), articles: [], cadeaux: [], via: 'page' }
}

// ───── Un aperçu pour le Fil : titre, auteur, vignette — sans IA ─────
type Apercu = { titre: string; auteur: string; image: string | null; lien: string }
const sansRequete = (u: URL) => {
  const v = new URL(u.href)
  v.search = ''
  v.hash = ''
  return v
}
const sansHashtags = (s: string) => s.replace(/(^|\s)#[\p{L}\p{N}_.]+/gu, ' ').replace(/\s+/g, ' ').trim()
const SOCIAUX = /(^|\.)(instagram\.com|instagr\.am|facebook\.com|fb\.watch|x\.com|twitter\.com|threads\.net)$/
// le titre d'une page d'accueil (« TikTok - Make Your Day ») ne dit rien du lien
const GENERIQUE = /^(tiktok|instagram|youtube|facebook|x|twitter|threads|spotify)(\s*[-–|:].*)?$/i
const idTiktok = (u: URL) => u.pathname.match(/\/(?:video|photo)\/(\d+)/)?.[1] ?? ''
const sansEmojisAuBord = (s: string) => s.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+|[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/gu, '')
const simple = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

function idYoutube(u: URL): string | null {
  const h = u.hostname.replace(/^(www|m)\./, '').toLowerCase()
  const id = h === 'youtu.be' ? u.pathname.split('/')[1] : u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?#]+)/)?.[1]
  return id && /^[\w-]{11}$/.test(id) ? id : null
}

const PLAN_DE = (u: URL) => (/apple/.test(u.hostname) ? 'Plans' : 'Google Maps')

async function apercu(lien: URL): Promise<Apercu | { erreur: string }> {
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const tiktok = /(^|\.)tiktok\.com$/.test(hote)
  const yt = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote) ? idYoutube(lien) : null
  let titre = ''
  let auteur = ''
  let imageSrc = ''
  // les autres images à essayer si la première manque ou ne se charge pas, puis le logo du site
  let secours: string[] = []
  let ici = lien

  if (estCarte(lien)) {
    const l = await lireCarte(lien)
    if (!l?.titre && !l?.adresse) return { erreur: 'page' }
    return { titre: l.titre || l.adresse, auteur: PLAN_DE(lien), image: l.image, lien: l.lien }
  }
  if (tiktok) {
    // la page d'un téléphone (un lien court vm.tiktok.com y mène tout seul) : la légende, l'auteur, la couverture
    const page = await chercher(lien, { ua: NAVIGATEUR })
    if (page) {
      ici = page.url
      const v = videoTiktok(enTexte(page.corps, page.type), idTiktok(ici))
      // le pseudo de l'adresse d'abord : la page en cite d'autres (suggestions, commentaires)
      const pseudo = propre(ici.pathname.match(/^\/@([^/]+)/)?.[1], 60) || propre(v.pseudo, 60)
      auteur = pseudo ? `@${pseudo}` : propre(v.nom, 60)
      titre = sansEmojisAuBord(sansHashtags(propre(v.desc, 400))) || (auteur && v.image ? `${v.photos || /\/photo\//.test(ici.pathname) ? 'Photos' : 'Vidéo'} de ${auteur}` : '')
      imageSrc = propre(v.image, 3000)
    }
  } else if (yt) {
    const o = (await oembed('https://www.youtube.com/oembed', lien)) ?? (await oembed('https://noembed.com/embed', lien))
    titre = propre(o?.title, 300)
    auteur = propre(o?.author_name, 60)
    imageSrc = `https://i.ytimg.com/vi/${yt}/mqdefault.jpg`
  }

  if (!titre && !imageSrc) {
    // les réseaux ne montrent leurs balises qu'aux aperçus de liens ; un site, à un téléphone
    let inconnu = false
    const page = await chercher(lien, { ua: SOCIAUX.test(hote) || tiktok ? APERCU : NAVIGATEUR, max: 500_000, rate: (e) => (inconnu = siteInconnu(e)) })
    // aucun site à cette adresse (une faute de frappe) : l'appli le dit
    if (inconnu) return { erreur: 'introuvable' }
    if (page) {
      ici = page.url
      const html = /html|xml/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
      const m = metas(html)
      titre = m.get('og:title') || m.get('twitter:title') || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 300)
      const reseauSocial = SOCIAUX.test(hote) || tiktok
      const candidates = imagesDeLaPage(html, m, reseauSocial ? [] : donnees(html).map((o) => imageDe(o.image)))
      imageSrc = candidates[0] ?? ''
      if (!reseauSocial) secours = [...candidates.slice(1, 3), ...logosDuSite(html).slice(0, 2)]
      const tiktokNom = titre.match(/TikTok\s*·\s*(.+)$/)
      if (tiktok && tiktokNom) {
        auteur = auteur || propre(tiktokNom[1], 60)
        titre = ''
      }
      // « Prénom on Instagram: "la légende" », « Prénom sur X : « … » »
      const reseau = titre.match(/^(.+?) (?:on|sur) (?:Instagram|X|Twitter|Threads|Facebook)\s*:\s*["“«]?\s*([\s\S]*?)\s*["”»]?\s*$/i)
      if (reseau) {
        auteur = propre(reseau[1], 60)
        titre = reseau[2] || `Publication de ${auteur}`
      } else {
        const site = propre(m.get('og:site_name'), 60)
        if (site && !simple(hote).includes(simple(site)) && !simple(site).includes(simple(hote.split('.')[0]))) auteur = site
      }
      titre = sansHashtags(propre(titre, 400))
    }
    if (!titre && !imageSrc) {
      const o = await oembed('https://noembed.com/embed', lien)
      titre = sansHashtags(propre(o?.title, 300))
      auteur = auteur || propre(o?.author_name, 60)
      imageSrc = propre(o?.thumbnail_url, 3000)
    }
  }
  if (GENERIQUE.test(titre)) titre = ''
  let image = imageSrc ? await imageEnDonnees(imageSrc, ici, 1_800_000) : null
  // le site refuse sa page, ou n'a pas d'image à montrer : une autre, sinon son logo (dix secondes en tout, pas plus)
  const limite = Date.now() + 10_000
  if (!secours.length && !yt && !tiktok && !SOCIAUX.test(hote)) secours = ['/apple-touch-icon.png']
  for (const src of secours) {
    if (image || Date.now() > limite) break
    image = await imageEnDonnees(src, ici, 1_800_000)
  }
  if (!titre && !image) return { erreur: 'page' }
  return { titre: propre(titre, 200), auteur, image, lien: ici.href }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const qui = await quiAppelle(req)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)

  let corps: { url?: string; pour?: string; mode?: string; texte?: string }
  try {
    corps = await req.json()
  } catch {
    return rendre({ erreur: 'lien' }, 400)
  }
  const heure = new Date(Date.now() - 3600000).toISOString()
  const jour = new Date(Date.now() - 86400000).toISOString()
  const compter = (genre: string) =>
    Promise.all([
      admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('user_id', qui.user!.id).eq('genre', genre).gte('at', heure),
      admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('genre', genre).gte('at', jour),
    ]).then(([moi, tous]) => [moi.count ?? 0, tous.count ?? 0])

  if (corps.mode === 'recette') {
    // un lien, un texte collé, ou les deux (le texte complète une vidéo qui n'en dit pas assez)
    const colle = String(corps.texte ?? '').replace(/\s+\n/g, '\n').trim().slice(0, 8000)
    const brut = String(corps.url ?? '').trim()
    const lienR = brut ? lienSur(brut.slice(0, 2000)) : null
    if (brut && !lienR) return rendre({ erreur: 'lien' }, 400)
    if (!lienR && colle.length < 20) return rendre({ erreur: 'lien' }, 400)
    if (lienR) lienR.hash = ''
    const cleR = lienR && !colle ? `recette2|${lienR.href}` : null
    if (cleR) {
      const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleR).maybeSingle()
      if (vu && Date.now() - Date.parse(vu.at) < 7 * 86400000) return rendre(vu.resultat)
    }
    const [moi, tous] = await compter('lire')
    if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
    await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })
    const r = await lireRecette(lienR, colle)
    if ('erreur' in r) return rendre(r, 422)
    if (cleR) await admin.from('liens_cache').upsert({ cle: cleR, resultat: r, at: new Date().toISOString() })
    return rendre(r)
  }

  const lien = lienSur(String(corps.url ?? '').slice(0, 2000))
  if (!lien) return rendre({ erreur: 'lien' }, 400)
  lien.hash = ''

  if (corps.mode === 'texte') {
    // le même texte sert à tout (une recette, une envie, un événement) : lu une fois, gardé 7 jours
    const cleT = `texte1|${lien.href}`
    const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleT).maybeSingle()
    if (vu && Date.now() - Date.parse(vu.at) < 7 * 86400000) return rendre(vu.resultat)
    const [moi, tous] = await compter('lire')
    if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
    await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })
    const r = await lireTexte(lien)
    if ('erreur' in r) return rendre(r, 422)
    await admin.from('liens_cache').upsert({ cle: cleT, resultat: r, at: new Date().toISOString() })
    return rendre(r)
  }

  if (corps.mode === 'envie') {
    // envie4 : les accents rétablis (21 déc.) ; les lectures d'avant ne servent plus
    const cleE = `envie4|${lien.href}`
    const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleE).maybeSingle()
    if (vu && Date.now() - Date.parse(vu.at) < 7 * 86400000) return rendre(vu.resultat)
    const [moi, tous] = await compter('lire')
    if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
    await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })
    const r = await lireEnvie(lien)
    if ('erreur' in r) return rendre(r, 422)
    if (r.genre !== 'rien' || (estCarte(lien) && r.titre)) await admin.from('liens_cache').upsert({ cle: cleE, resultat: r, at: new Date().toISOString() })
    return rendre(r)
  }

  if (corps.mode === 'apercu') {
    // déjà vu (par un proche, ou tout à l'heure) : tout de suite, sans compter
    // (les lieux de Google Maps, lus autrement depuis le 16 déc. : les anciens « Google Maps » gardés ne servent plus)
    const cle = `${estCarte(lien) ? 'apercu2' : 'apercu'}|${lien.href}`
    const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cle).maybeSingle()
    if (vu && Date.now() - Date.parse(vu.at) < 30 * 86400000) return rendre(vu.resultat)
    const [moi, tous] = await compter('apercu')
    if (moi >= 120 || tous >= 6000) return rendre({ erreur: 'limite' }, 429)
    await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'apercu' })
    const a = await apercu(lien)
    if ('erreur' in a) return rendre(a, 422)
    await admin.from('liens_cache').upsert({ cle, resultat: a, at: new Date().toISOString() })
    return rendre(a)
  }

  const prefere: Pour = corps.pour === 'wishlist' ? 'wishlist' : 'courses'
  // déjà lu (par un proche, ou tout à l'heure) : tout de suite, sans compter
  const cleCache = `v3|${prefere}|${lien.href}`
  const { data: garde } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleCache).maybeSingle()
  if (garde && Date.now() - Date.parse(garde.at) < 7 * 86400000 && (garde.resultat as Resultat).via === 'ia') return rendre(garde.resultat)

  const [moi, tous] = await compter('lire')
  if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
  await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })

  const r = await lire(lien, prefere)
  if ('erreur' in r) return rendre(r, 422)
  // gardée seulement si Gemini a répondu (une panne passagère ne reste pas 7 jours)
  if (r.pour !== 'rien' && r.via === 'ia') await admin.from('liens_cache').upsert({ cle: cleCache, resultat: r, at: new Date().toISOString() })
  return rendre(r)
})
