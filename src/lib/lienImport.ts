import { codeDePaiement } from './paiementCode'
// « Depuis un lien » (Elisa, 9 déc.) : on colle une recette, une vidéo TikTok, Instagram ou YouTube, ou une fiche
// produit ; la fonction lire-lien (supabase/functions/lire-lien) rend les ingrédients pour les courses ou le cadeau
// pour la wishlist. Ici : reconnaître un lien dans ce qu'on tape, et ranger les ingrédients comme la liste les aime.
import { additionner, comprendre, corrigerArticle, memeArticle, type Article } from './courses'

export type PourLien = 'courses' | 'wishlist'
/** Un événement lu dans un lien (src/lib/lecture/lien.ts) : ce qui n'est pas écrit reste vide. */
export type EvenementLu = {
  genre: 'sortie' | 'repas' | 'activite' | 'vacances' | 'evenement' | 'rdv' | 'rien'
  /** c'est une facture ou un ticket : rien pour l'agenda (le budget, lui, sait les lire), ou le jour où il faut la payer */
  argent?: 'facture' | 'ticket'
  titre: string
  /** AAAA-MM-JJ */
  date: string
  /** HH:MM */
  heure: string
  date_fin: string
  heure_fin: string
  lieu: string
  note: string
  image: string | null
  lien: string
  site: string
}
/** Ce qui n'est pas un lien, lu dans le téléphone (src/lib/lecture) : une photo, une capture ou un PDF (en base64, sans « data: »),
 *  et/ou un texte (un e-mail de confirmation collé, le contenu d'un QR code). */
export type DocumentALire = { texte?: string; fichier?: { type: string; donnees: string } }
export type LectureLien = {
  pour: PourLien | 'rien'
  titre: string
  site: string
  lien: string
  /** la vignette (une image en data: ou une adresse) */
  image: string | null
  articles: { nom: string; qte: string; brut?: string }[]
  cadeaux: { nom: string; prix: string }[]
  via: 'ia' | 'page'
  /** la vidéo ne donnait que le nom du plat : ce sont ses ingrédients habituels, à vérifier */
  devine?: boolean
  /** Nombre d’étapes réellement lues, hors étape de secours « Suis la vidéo » ; zéro signale une recette à compléter. */
  nbEtapes?: number
  /** ni des ingrédients ni un produit, mais on sait où ça se range : un resto, une sortie, un événement daté, une recette sans liste */
  vers?: VersLien
  /** « plats » : une liste de repas (« idées de recettes pour la semaine »), chacun son nom ; `jour` : 0 pour lundi, si la vidéo le dit */
  plats?: { nom: string; jour?: number; repas?: 'midi' | 'soir'; brut?: string }[]
  /** Diaporama d’idées de repas, mais aucun nom fiable n’a été lu. */
  repasIllisibles?: boolean
  /** écrite dans une autre langue que celle du téléphone ; `titreBrut`, `brut` : ce que l'appli n'a pas su dire, à traduire */
  langue?: string
  titreBrut?: string
}
/** Où un lien partagé peut se ranger, en plus des courses. */
export type VersLien = 'recette' | 'plats' | 'resto' | 'lieu' | 'cadeau' | 'evenement'
/** Pourquoi la lecture n'a rien donné. */
export type SouciLien = 'lien' | 'page' | 'rien' | 'limite' | 'reseau' | 'connexion'

/** Le premier lien dans un texte (« Regarde ça https://vm.tiktok.com/xyz/ »), ou null. */
export function lienDans(texte: string): string | null {
  const m = texte.match(/\bhttps?:\/\/[^\s<>"']+/i) ?? texte.match(/(?:^|\s)((?:www\.[^\s<>"']+|(?:vm\.tiktok\.com|tiktok\.com|youtu\.be|(?:m\.)?youtube\.com|instagram\.com|maps\.app\.goo\.gl|maps\.apple\.com|goo\.gl|pin\.it|pinterest\.com|fb\.watch|bit\.ly|tinyurl\.com)(?=[:/?#\s]|$)[^\s<>"']*))/i)
  let brut = (m?.[1] ?? m?.[0] ?? '').trim().replace(/[.,;!?»]+$/, '')
  // Une parenthèse qui fait partie de l'adresse est conservée ; seule celle du texte autour est retirée.
  while(brut.endsWith(')') && (brut.match(/\)/g)?.length??0)>(brut.match(/\(/g)?.length??0))brut=brut.slice(0,-1).replace(/[.,;!?»]+$/,'')
  if (!brut) return null
  try {
    const u = new URL(/^https?:\/\//i.test(brut) ? brut : `https://${brut}`)
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.') || u.username || u.password || codeDePaiement(u.href)) return null
    return u.href
  } catch {
    return null
  }
}

/** Ce que dit un QR code : un lien, même écrit sans « https:// » (« www.750g.com/quiche ») ; '' pour tout le reste (le
 *  numéro d'un billet, un Wi-Fi, une carte de visite). */
export function lienDuCode(texte: string): string {
  const t = texte.trim()
  if (codeDePaiement(t)) return ''
  const l = lienDans(t)
  if (l && (/^https?:\/\//i.test(t) || /^www\./i.test(t))) return l
  if (!/^(?:[a-z\d-]+\.)+[a-z]{2,24}(?:\/\S*)?$/i.test(t)) return ''
  // « ab12.cd » peut être un numéro : il faut un chemin, ou une terminaison de site courante
  return /\//.test(t) || /\.(?:fr|com|net|org|eu|be|ch|ca|io|app|shop|paris|bzh|re)$/i.test(t) ? lienDans('https://' + t) ?? '' : ''
}
/** Un lieu partagé depuis Google Maps ou Plans (la même règle que lieuCarte.ts, côté serveur). */
export function estLienCarte(lien: string): boolean {
  try {
    const u = new URL(lien)
    const h = u.hostname.toLowerCase()
    return h === 'maps.app.goo.gl' || h === 'maps.apple.com' || h === 'maps.apple' || (h === 'goo.gl' && u.pathname.startsWith('/maps'))
      || (/^(?:www\.|maps\.)?google\.(?:com|[a-z]{2}|com?\.[a-z]{2})$/.test(h) && (h.startsWith('maps.') || /^\/maps(?:\/|$)/.test(u.pathname)))
  } catch {
    return false
  }
}

/** Les liens du menu Partager (Android), ou d'un raccourci iOS. Priorité à l'URL explicite. */
export const PARAMS_PARTAGE = ['shared_url', 'shared_text', 'shared_title'] as const
export function lienPartage(params: URLSearchParams): string | null {
  for (const cle of PARAMS_PARTAGE) {
    for (const texte of params.getAll(cle)) {
      if (texte.length > 20000) continue
      const u = lienDans(texte)
      if (!u || u.length > 2000) continue
      const adresse = new URL(u)
      if (adresse.username || adresse.password) continue
      return u
    }
  }
  return null
}

/** « partage/aHR0cHM6Ly9… » : un lien partagé vers NIDOO depuis une autre appli de l'iPhone (l'extension NidooPartager,
 *  ios/App/NidooPartager/LienPartage.swift) ; '' s'il n'est pas lisible, null si ce chemin n'est pas un partage. */
export function partageDuChemin(chemin: string): string | null {
  const [quoi, code] = chemin.split('/')
  if (quoi !== 'partage') return null
  try {
    const octets = Uint8Array.from(atob((code ?? '').replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    return lienPartage(new URLSearchParams({ shared_url: new TextDecoder('utf-8', { fatal: true }).decode(octets) })) ?? ''
  } catch {
    return ''
  }
}

/** Ne retire que les paramètres du partage, pas ceux de connexion ou d'invitation. */
export function extrairePartage(adresse: URL): { url: string | null; chemin: string } | null {
  const params = adresse.searchParams
  if (!PARAMS_PARTAGE.some((cle) => params.has(cle))) return null
  const url = lienPartage(params)
  PARAMS_PARTAGE.forEach((cle) => params.delete(cle))
  return { url, chemin: adresse.pathname + adresse.search + adresse.hash }
}

/** Le lien à garder. TikTok partage des liens courts (vm.tiktok.com, tiktok.com/t/…) qui cessent de marcher au bout d'un an ou
 *  deux (essayé le 27 déc. 2026 : ceux d'avant 2025 mènent tous à l'accueil) ; l'adresse de la vidéo, elle, reste. Et sans ce que
 *  TikTok et Instagram ajoutent derrière sur la personne qui partage. `lu` : l'adresse où le lien a mené. */
export function lienDurable(brut: string, lu = ''): string {
  for (const l of [lu, brut]) {
    try {
      const u = new URL(l), h = u.hostname.toLowerCase()
      if (/(^|\.)tiktok\.com$/.test(h)) {
        const v = u.pathname.match(/^\/(@[\w.-]*)\/(video|photo)\/(\d{15,})/), ancien = u.pathname.match(/^\/v\/(\d{15,})/)
        if (v) return `https://www.tiktok.com/${v[1]}/${v[2]}/${v[3]}`
        if (ancien) return `https://www.tiktok.com/@/video/${ancien[1]}`
      }
      const i = /(^|\.)instagram\.com$/.test(h) && u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]{6,})/)
      if (i) return `https://www.instagram.com/${i[1]}/${i[2]}/`
    } catch { /* pas une adresse : on garde ce qu'on a */ }
  }
  return brut
}

/** « TikTok », « Instagram », « YouTube », sinon le site (« marmiton.org »). */
export function nomDuSite(site: string): string {
  const s = site.replace(/^(www|m|vm|fr)\./, '').toLowerCase()
  if (/(^|\.)tiktok\.com$/.test(s)) return 'TikTok'
  if (/(^|\.)instagram\.com$/.test(s)) return 'Instagram'
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(s)) return 'YouTube'
  if (/(^|\.)pinterest\./.test(s)) return 'Pinterest'
  return s
}

const majuscule = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)
// ce qui ne s'achète pas à la cuillère : « 2 c. à soupe d'huile » → de l'huile, sans quantité
const PAS_UNE_COURSE = /c\.?\s?à|cuill|pinc|filet|trait|noisette|pointe|zeste|poign|soupçon|\bqs\b|au goût|selon|\b(?:tbsp|tsp|cups?|oz)\b/i
const MESURE_CUISINE = /^\s*(?:[\d½¼¾/.,]+\s*|une?\s+)?(?:c\.?\s?à\s?(?:s|c|soupe|café)\.?|cuill[eè]res?(?:\s+à\s+(?:soupe|café))?|pinc[ée]es?|filets?|traits?|noisettes?|pointes?|zestes?|poign[ée]es?|soupçons?)\s*(?:de\s+|d['’]\s*)?/i

/** Les ingrédients lus, comme on les écrirait dans la liste : « Farine · 300 g », sans doublon, sans « 2 c. à soupe ». */
export function articlesPourCourses(l: Pick<LectureLien, 'articles'>): Article[] {
  const out: Article[] = []
  for (const a of l.articles) {
    let nomBrut = a.nom.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
    let qte = a.qte.trim()
    if (MESURE_CUISINE.test(nomBrut)) {
      nomBrut = nomBrut.replace(MESURE_CUISINE, '').trim()
      qte = ''
    }
    if (PAS_UNE_COURSE.test(qte)) qte = ''
    if (!nomBrut) continue
    // une ligne entière (« 300 g de farine »), sans quantité à part : l'appli la comprend elle-même
    const x: Article = !qte && /^\s*(\d|un\b|une\b|deux\b|trois\b|quatre\b|cinq\b|six\b|½|¼)/i.test(nomBrut) ? comprendre(nomBrut) : { nom: nomBrut, qte }
    const nom = corrigerArticle(majuscule(x.nom.replace(/^(?:de |d['’]|du |des )/i, '').trim())).slice(0, 60)
    if (!nom) continue
    const deja = out.find((o) => memeArticle(o.nom, nom))
    if (deja) {
      deja.qte = deja.qte && x.qte ? (additionner(deja.qte, x.qte) ?? deja.qte) : deja.qte || x.qte
      continue
    }
    out.push({ nom, qte: x.qte.slice(0, 20) })
  }
  return out.slice(0, 30)
}

/** Ce qu'on dit quand ça n'a pas marché. */
export const MOTS_SOUCI: Record<SouciLien, string> = {
  lien: 'Ce lien ne semble pas valide.',
  page: 'Cette page ne se laisse pas lire, mais Nidoo garde le lien.',
  rien: 'Nidoo garde le lien.',
  limite: 'Limite d’import atteinte. Réessaie plus tard.',
  reseau: 'Vérifie ta connexion et réessaie.',
  connexion: 'Vérifie ta connexion et réessaie.',
}
/** Une vidéo TikTok qui ne se lit pas (enquête du 27 déc. : toutes celles que TikTok montre se lisent). */
export const MOT_TIKTOK_REFUSE = 'Cette vidéo est privée, supprimée ou bloquée par TikTok. Nidoo garde le lien.'
export const souciDe = (e: unknown): SouciLien => {
  const m = e instanceof Error ? e.message : String(e)
  return (['lien', 'page', 'rien', 'limite', 'connexion'] as const).find((k) => k === m) ?? 'reseau'
}
