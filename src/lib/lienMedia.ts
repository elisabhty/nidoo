// Détection locale, sans requête réseau ni résolution des liens courts.
export type PlateformeMedia = 'tiktok' | 'facebook' | 'youtube' | 'instagram' | 'x' | 'spotify' | 'web'
export type InfoLienMedia = {
  url: string; brut: string; debut: number; fin: number; plateforme: PlateformeMedia
  titrePlateforme: string; sousTitre: string; auteur?: string; typeContenu?: string; youtubeId?: string; tiktokVideoId?: string
}

const domaine = (host: string, nom: string) => host === nom || host.endsWith('.' + nom)
const identifiantYoutube = /^[a-zA-Z0-9_-]{11}$/

export function liensMedia(texte: string): InfoLienMedia[] {
  // Les domaines nus usuels sont aussi reconnus ; une adresse e-mail n'est pas un lien web.
  const pattern = /https?:\/\/[^\s<>"«»]+|(?:www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+|(?:[a-z0-9-]+\.)+(?:com|fr|net|org|be|ch|ca|eu|io|co|uk|me|tv|watch|ly|am|app|dev|info|edu|gov|de|es|it|ai|fi|link))(?:[/?#][^\s<>"«»]*)?/gi
  const resultat: InfoLienMedia[] = []
  for (const m of texte.matchAll(pattern)) {
    const debut = m.index!
    if (debut && /[\w@./:+-]/.test(texte[debut - 1])) continue
    let brut = m[0].replace(/[.,;:!?\]}'’]+$/, '')
    while (brut.endsWith(')') && (brut.match(/\)/g)?.length ?? 0) > (brut.match(/\(/g)?.length ?? 0)) brut = brut.slice(0, -1)
    // Ne pas reconnaître le début d'un domaine plus long ou d'un courriel.
    if (!/^https?:\/\//i.test(brut) && (/^[\w@-]/.test(texte.slice(debut + brut.length)) || /^\.[\w-]/.test(texte.slice(debut + brut.length)))) continue
    let u: URL
    try { u = new URL(/^https?:\/\//i.test(brut) ? brut : 'https://' + brut) } catch { continue }
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || !u.hostname.includes('.')) continue
    const host = u.hostname.toLowerCase().replace(/^www\./, '')
    const path = u.pathname
    const base = { url: u.href, brut, debut, fin: debut + brut.length }
    if (domaine(host, 'youtube.com') || host === 'youtu.be') {
      const id = host === 'youtu.be' ? path.split('/')[1] : u.searchParams.get('v') || path.match(/^\/(?:shorts|embed|v|live)\/([^/]+)/)?.[1]
      resultat.push({ ...base, plateforme: 'youtube', titrePlateforme: 'YouTube', sousTitre: path.startsWith('/shorts/') ? 'YouTube Shorts' : id ? 'Vidéo YouTube' : 'Lien YouTube', youtubeId: id && identifiantYoutube.test(id) ? id : undefined })
    } else if (domaine(host, 'tiktok.com')) {
      const videoId = path.match(/\/video\/(\d{1,30})(?:\/|$)/)?.[1]
      const handle = path.match(/\/(@[a-z0-9._-]+)/i)?.[1]
      const typeContenu = videoId ? 'Vidéo' : /\/photo\//.test(path) ? 'Photo' : handle && path.replace(/\/$/,'') === '/'+handle ? 'Profil' : 'Publication'
      resultat.push({ ...base, plateforme: 'tiktok', titrePlateforme: 'TikTok', sousTitre: videoId ? `Vidéo TikTok${handle ? ' · ' + handle : ''}` : /^(vm|vt)\.tiktok\.com$/.test(host) ? 'Vidéo ou lien TikTok' : 'Lien TikTok', tiktokVideoId: videoId, auteur: handle, typeContenu })
    } else if (domaine(host, 'facebook.com') || host === 'fb.watch') {
      resultat.push({ ...base, plateforme: 'facebook', titrePlateforme: 'Facebook', sousTitre: host === 'fb.watch' || /\/(?:reels?|watch|share\/[rv])(?:\/|$)/i.test(path) ? 'Vidéo ou Reel Facebook' : 'Publication Facebook' })
    } else if (domaine(host, 'instagram.com') || host === 'instagr.am') {
      const segments = path.split('/').filter(Boolean)
      const premier = segments[0]?.toLowerCase()
      const typeContenu = premier === 'reel' || premier === 'reels' ? 'Reel' : premier === 'tv' ? 'Vidéo' : premier === 'stories' ? 'Story' : premier && !['p','explore','accounts','direct','share','about'].includes(premier) ? 'Profil' : 'Publication'
      const handle = typeContenu === 'Story' ? segments[1] : typeContenu === 'Profil' ? segments[0] : undefined
      const auteur = handle && handle !== 'highlights' && /^[a-z0-9._]+$/i.test(handle) ? '@'+handle : undefined
      resultat.push({ ...base, plateforme: 'instagram', titrePlateforme: 'Instagram', sousTitre: typeContenu === 'Reel' || typeContenu === 'Vidéo' ? 'Reel ou vidéo Instagram' : typeContenu + ' Instagram', auteur, typeContenu })
    } else if (domaine(host, 'x.com') || domaine(host, 'twitter.com') || host === 't.co') {
      resultat.push({ ...base, plateforme: 'x', titrePlateforme: 'X', sousTitre: /\/status\/\d+(?:\/|$)/i.test(path) ? 'Publication sur X' : 'Lien X / Twitter' })
    } else if (domaine(host, 'spotify.com') || host === 'spotify.link' || host === 'spoti.fi') {
      const type = path.match(/\/(track|album|playlist|episode|show|artist)(?:\/|$)/i)?.[1]?.toLowerCase()
      const titres: Record<string, string> = { track: 'Titre à écouter', album: 'Album à écouter', playlist: 'Playlist à écouter', episode: 'Épisode à écouter', show: 'Podcast à écouter', artist: 'Artiste sur Spotify' }
      resultat.push({ ...base, plateforme: 'spotify', titrePlateforme: 'Spotify', sousTitre: (type && titres[type]) || 'Écouter sur Spotify' })
    } else resultat.push({ ...base, plateforme: 'web', titrePlateforme: host, sousTitre: 'Lien partagé' })
  }
  return resultat
}
/** Ce qu'une adresse dit d'elle-même, quand la page ne se laisse pas lire : les mots de son dernier morceau
 *  (« /recettes/pate-a-crepes_12372.aspx » : « Pate a crepes »), sinon le nom du site. */
export function titreAdresse(url: string): string {
  try {
    const u = new URL(url)
    const bout = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '')
    const mots = bout.replace(/\.[a-z]{2,5}$/i, '').split(/[-_+\s]+/).filter((m) => m && !/^\d+$/.test(m) && !/^(?=.*\d)[a-z0-9]{6,}$/i.test(m))
    const t = mots.join(' ')
    if (mots.length >= 2 && t.length >= 8 && t.length <= 90) return t[0].toUpperCase() + t.slice(1)
    return u.hostname.replace(/^www\./, '')
  } catch {
    return 'Lien partagé'
  }
}

export const extraireLienMedia = (texte: string) => liensMedia(texte)[0] ?? null

// Seul le lien représenté par la carte disparaît visuellement ; le texte original reste intact en base.
export function texteSansLien(texte: string, lien: InfoLienMedia | null): string {
  if (!lien) return texte
  const avant = texte.slice(0, lien.debut)
  const apres = texte.slice(lien.fin)
  const reste = (avant + apres).replace(/[ \t]{2,}/g, ' ').replace(/ +([,.;])/g, '$1').replace(/\n[ \t]*\n[ \t]*\n/g, '\n\n').trim()
  return /^[.,;:!?()\[\]«»\s]*$/.test(reste) ? '' : reste
}

export function apercuMedia(texte: string, masque?: string | null) {
  const lien = extraireLienMedia(texte)
  return lien && lien.url !== masque ? lien : null
}

/** Masquer un aperçu concerne seulement la première URL de la saisie actuelle. */
export function masqueLienActuel(lien: InfoLienMedia | null, masque: string | null): string | null {
  return lien?.url === masque ? masque : null
}

export type ApercuLienPersonnalise = { url: string; titre?: string; vignette?: boolean }
export const NOTES_LIEN = ['À tester', 'Coup de cœur', 'Idée', 'À faire', 'Inspiration'] as const
export function amorceLien(texte: string, lien: InfoLienMedia, tag: string): string {
  const actuel = liensMedia(texte).find(l => l.url === lien.url)
  if (!actuel) return texte
  const note = texteSansLien(texte, actuel)
  const ancien = NOTES_LIEN.find(t => note === t || note.startsWith(t + ' :'))
  const reste = ancien ? note.slice(ancien.length).replace(/^\s*:\s*/, '') : note
  const nouveau = (ancien === tag ? reste : tag + ' : ' + reste) + '\n' + actuel.brut
  return nouveau.length <= 1000 ? nouveau : texte
}
export function apercuPersonnalise(lien: InfoLienMedia | null, meta?: ApercuLienPersonnalise | null) {
  return lien && meta?.url === lien.url ? meta : null
}
