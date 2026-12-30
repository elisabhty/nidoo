// NIDOO — « lire-lien » (Elisa, 9 déc.) : on colle un lien (une vidéo TikTok, Instagram ou YouTube, un site, un lieu de Google Maps) et
// l'appli propose ce qu'on peut en faire. Sans aucune IA depuis le 27 déc. (Elisa : « on enlève Gemini de l'appli complète ») : le
// serveur ouvre la page et rapporte ce qu'elle dit, le téléphone en fait une recette, une envie ou un événement (src/lib/lecture/lien.ts).
//
// Le mode « texte » : la légende, ce qui est dit dans la vidéo (les sous-titres que TikTok a déjà écrits), ce que le site range
// (texteLien.ts).
//
// Le mode « apercu » (le Fil, 9 déc.) : le titre, l'auteur et la vignette d'un lien partagé (une vidéo TikTok, un
// lien court vm.tiktok.com, YouTube, Instagram, un site). C'est le serveur qui va les chercher : le téléphone
// ne contacte jamais TikTok ou le site avant qu'on touche la carte.
//
// Un lien Google Maps ou Plans (Elisa, 16 déc.) : le nom et le point sont dans l'adresse où il mène (lieuCarte.ts) ; la rue
// et le genre (où manger, à faire) viennent d'OpenStreetMap, avec Photon, comme les lieux de l'agenda.
//
// Les anciens modes (« recette », « envie », les courses et la wishlist) demandaient à Gemini : ils répondent « indisponible » aux
// applis pas encore à jour.
//
// Garde-fous : il faut être connecté (comme dans l'appli) ; 30 liens lus par heure et par personne, 1500 par jour en tout
// (120 et 6000 pour les aperçus) ; seulement http(s) vers des adresses publiques, 5 redirections, 8 s et 1,5 Mo par page ;
// une lecture gardée 7 jours, un aperçu 30 jours.
import { admin, CORS, lienSur, quiAppelle } from './acces.ts'
import { adresseDuPoint, carteIntegree, estCarte, genreDuLieu, lieuDansLaPage, lieuDeLaCarte, lieuDuRepere, memeLieu, pointDuRepere, repereGoogle, villeDuPoint, type LieuCarte } from './lieuCarte.ts'
import { parolesDe, texteDeLaPage, type TexteLien } from './texteLien.ts'
import { imagesDeLaPage, logosDuSite, siteInconnu } from './imagesPage.ts'
import { indicesVariante } from './imagesProduit.ts'
import { donnees } from './pageRecette.ts'
import { NAVIGATEUR, APERCU, BUREAU, chercher, enTexte, propre, metas, imageDe, videoTiktok, oembed, imageEnDonnees } from './reseau.ts'

const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })

type Endroit = { genre: 'resto' | 'lieu'; titre: string; adresse: string }
type EnvieLue = { genre: 'resto' | 'lieu' | 'cadeau' | 'rien'; titre: string; adresse: string; prix: string; image: string | null; lien: string; site: string; lat: number | null; lon: number | null; liste: Endroit[]; recette?: boolean }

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
async function envieDeLaCarte(lien: URL): Promise<EnvieLue | { erreur: string }> {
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
  // ni la carte ni le nom ne le disent : « rien », l'appli demande
  const genre: EnvieLue['genre'] = genreDuLieu([l.categorie, l.titre], trouve?.cle, trouve?.valeur) ?? 'rien'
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

// ───── Ce qu'un lien dit de lui-même (le mode « texte ») ─────
async function lireTexte(lien: URL): Promise<TexteLien | { carte: EnvieLue } | { erreur: string }> {
  if (estCarte(lien)) {
    const c = await envieDeLaCarte(lien)
    return 'erreur' in c ? c : { carte: c }
  }
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote), instagram = /(^|\.)instagram\.com$/.test(hote)
  // YouTube montre la description d'un « short » aux aperçus de liens ; pour une vidéo ordinaire, il ferme sa page au serveur (vu le
  // 27 déc.) : on n'insiste pas, il reste le titre
  const court = youtube && lien.pathname.startsWith('/shorts/')
  const [page, titres] = await Promise.all([chercher(lien, { ua: instagram || court ? APERCU : youtube ? BUREAU : NAVIGATEUR, max: court ? 2_500_000 : undefined }), youtube ? oembed('https://www.youtube.com/oembed', lien) : null])
  const ici = page?.url ?? lien, html = page && /html|xml|text\/plain/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
  const hoteFinal=ici.hostname.replace(/^www\./,'').toLowerCase()
  // Un lien de partage raccourci peut aboutir à YouTube : le titre oEmbed public correspond à la destination.
  let vid = titres ?? (!youtube && /(^|\.)(youtube\.com|youtu\.be)$/.test(hoteFinal) ? await oembed('https://www.youtube.com/oembed',ici) : null), t = texteDeLaPage(html, lien, ici, vid, prixLisible)
  // TikTok rend parfois une page vide, une fois sur cinquante : on redemande (10204 : la vidéo est retirée ou privée)
  if (/(^|\.)tiktok\.com$/.test(hoteFinal) && !t.legende && !t.srcParoles && !t.auteur && !html.includes('"statusCode":10204')) {
    const encore = await chercher(ici, { ua: NAVIGATEUR })
    if (encore) t = texteDeLaPage(enTexte(encore.corps, encore.type), lien, encore.url, null, prixLisible)
  }
  if (!t.titre && !t.legende) {
    vid = await oembed('https://noembed.com/embed', lien)
    if (vid) t = texteDeLaPage(html, lien, ici, vid, prixLisible)
  }
  const { srcImage, srcProduit, srcParoles, ...reste } = t
  // une vidéo sans légende ni sous-titres existe quand même : son auteur et sa couverture (enquête du 27 déc.)
  if (!reste.titre && !reste.legende && !reste.page && !reste.recette && !srcParoles && !reste.auteur) return { erreur: 'page' }
  const sousTitres = srcParoles ? lienSur(srcParoles) : null
  const [image, photos, vtt] = await Promise.all([srcImage ? imageEnDonnees(srcImage, ici) : null, Promise.all(srcProduit.map((u) => imageEnDonnees(u, ici, 1_200_000, true))), sousTitres ? chercher(sousTitres, { accept: '*/*', max: 200_000 }) : null])
  // une redirection marchande peut retirer le paramètre de coloris : on garde le lien partagé, qui le contient
  return { ...reste, lien: indicesVariante(lien).length ? lien.href : reste.lien, image: photos.find((x) => !!x) ?? image, paroles: vtt ? parolesDe(new TextDecoder().decode(vtt.corps)) : '' }
}

// ───── Un aperçu pour le Fil : titre, auteur, vignette ─────
type Apercu = { titre: string; auteur: string; image: string | null; lien: string }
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
      titre = sansEmojisAuBord(sansHashtags(propre(v.titre || v.desc, 400))) || (auteur && v.image ? `${v.photos || /\/photo\//.test(ici.pathname) ? 'Photos' : 'Vidéo'} de ${auteur}` : '')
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

  let corps: { url?: string; mode?: string }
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

  const lien = lienSur(String(corps.url ?? '').slice(0, 2000))
  if (!lien) return rendre({ erreur: 'lien' }, 400)
  lien.hash = ''

  if (corps.mode === 'texte') {
    // le même texte sert à tout (une recette, une envie, un événement) : lu une fois, gardé 7 jours
    // Nouveau format : menus et carrousels Instagram ; les anciens caches ne contiennent pas ces données.
    const cleT = `texte5|${lien.href}`
    const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleT).maybeSingle()
    if (vu && Date.now() - Date.parse(vu.at) < 7 * 86400000) return rendre(vu.resultat)
    const [moi, tous] = await compter('lire')
    if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
    await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })
    const r = await lireTexte(lien)
    if ('erreur' in r) return rendre(r, 422)
    // une page passée à vide (Google muet, TikTok qui ne rend rien) n'est pas gardée 7 jours ; un diaporama non plus : les adresses
    // de ses photos ne durent pas
    if ('photos' in r) return rendre(r)
    if ('carte' in r ? r.carte.titre : r.legende || r.paroles || r.page || r.recette || r.produit || r.endroit || r.evenement) await admin.from('liens_cache').upsert({ cle: cleT, resultat: r, at: new Date().toISOString() })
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

  // une appli pas encore à jour : ses lectures passaient par Gemini
  return rendre({ erreur: 'indisponible' }, 410)
})
