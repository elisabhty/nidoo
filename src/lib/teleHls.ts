// Le diaporama pour la télé, en flux HLS (une liste de lecture et des morceaux de vidéo).
//
// Elisa, 19 déc. : la vidéo MP4 envoyée par AirPlay à sa télé Samsung restait à 0:00 (« la vidéo ne se lance pas du
// tout »). Les télés compatibles AirPlay lisent ce que lisent Netflix ou YouTube : un flux HLS, en ligne, que la télé va
// chercher elle-même. La vidéo est seulement redécoupée, sans être recompressée (quelques instants, dans le téléphone).
// Chaque fichier est ensuite mis en ligne avec une adresse signée : les listes de lecture sont réécrites pour pointer sur
// ces adresses (un chemin relatif n'emporterait pas la signature).

export type FichierHls = { chemin: string; type: string; donnees: Uint8Array }

/** La vidéo redécoupée en HLS (morceaux MPEG-TS de 6 s environ). Le premier fichier rendu est la liste principale. */
export async function enHls(video: Blob): Promise<FichierHls[]> {
  const mb = await import('mediabunny')
  type Tampon = InstanceType<typeof mb.BufferTarget>
  const fichiers = new Map<string, { cible: Tampon; type: string }>()
  const racine = 'principal.m3u8'
  const cible = new mb.PathedTarget(racine, (demande) => {
    const t = new mb.BufferTarget()
    fichiers.set(demande.path, { cible: t, type: demande.mimeType })
    return t
  })
  const entree = new mb.Input({ source: new mb.BlobSource(video), formats: mb.ALL_FORMATS })
  try {
    const sortie = new mb.Output({ format: new mb.HlsOutputFormat({ segmentFormat: new mb.MpegTsOutputFormat(), targetDuration: 6 }), target: cible })
    // tout est recopié tel quel, rien n'est recompressé : le son AAC commence un peu avant zéro (son amorce), et sans
    // « forced » il aurait fallu le réencoder (ou le perdre, faute d'encodeur)
    const conversion = await mb.Conversion.init({ input: entree, output: sortie, copy: { mode: 'forced' }, showWarnings: false })
    // une piste qui ne passerait pas (un son en Opus, une vidéo en VP9) : la vidéo MP4 fera l'affaire
    if (!conversion.isValid || conversion.discardedTracks.length) throw new Error('HLS_IMPOSSIBLE')
    await conversion.execute()
  } finally {
    entree.dispose?.()
  }
  const liste = [...fichiers].map(([chemin, f]) => {
    if (!f.cible.buffer) throw new Error('HLS_VIDE')
    return { chemin, type: typeHls(chemin, f.type), donnees: new Uint8Array(f.cible.buffer) }
  })
  if (!liste.some((f) => f.chemin === racine)) throw new Error('HLS_VIDE')
  return [...liste.filter((f) => f.chemin === racine), ...liste.filter((f) => f.chemin !== racine)]
}

/** Le type annoncé pour chaque fichier (celui que la télé attend). */
function typeHls(chemin: string, type: string) {
  if (chemin.endsWith('.m3u8')) return 'application/vnd.apple.mpegurl'
  if (chemin.endsWith('.ts')) return 'video/mp2t'
  return type
}

/** Une liste de lecture dont chaque fichier nommé reçoit son adresse (les lignes de fichier et les URI="…"). */
export function relier(liste: string, adresses: Map<string, string>): string {
  const adresse = (chemin: string) => adresses.get(chemin) ?? adresses.get(chemin.replace(/^\.\//, ''))
  return liste
    .split('\n')
    .map((ligne) => {
      const t = ligne.trim()
      if (!t) return ligne
      if (t.startsWith('#')) return ligne.replace(/URI="([^"]+)"/g, (tout, u: string) => (adresse(u) ? `URI="${adresse(u)}"` : tout))
      return adresse(t) ?? ligne
    })
    .join('\n')
}

/** Où poser les fichiers et comment obtenir leurs adresses (le stockage du serveur ; un faux dans les essais). */
export type StockageHls = {
  poser(chemin: string, contenu: Blob, type: string): Promise<void>
  signer(chemins: string[]): Promise<Map<string, string>>
}

/** Met le flux en ligne : les morceaux d'abord, puis les listes de lecture réécrites avec les adresses de ce qu'elles
 *  nomment, la principale en dernier. Rend l'adresse de la liste principale. */
export async function publierHls(fichiers: FichierHls[], stockage: StockageHls): Promise<string> {
  const [principale, ...autres] = fichiers
  const listes = autres.filter((f) => f.chemin.endsWith('.m3u8'))
  const morceaux = autres.filter((f) => !f.chemin.endsWith('.m3u8'))
  const texte = (f: FichierHls) => new TextDecoder().decode(f.donnees)
  // Si une requête échoue, attendre les autres avant de supprimer les fichiers déjà arrivés.
  const poser = async (groupe: FichierHls[], contenu: (f: FichierHls) => BlobPart) => {
    const resultats = await Promise.allSettled(groupe.map(async (f) =>
      stockage.poser(f.chemin, new Blob([contenu(f)], { type: f.type }), f.type)))
    for (const r of resultats) if (r.status === 'rejected') throw r.reason
  }
  await poser(morceaux, (f) => f.donnees as Uint8Array<ArrayBuffer>)
  const adresses = await stockage.signer(morceaux.map((f) => f.chemin))
  await poser(listes, (f) => relier(texte(f), adresses))
  for (const [c, u] of await stockage.signer(listes.map((f) => f.chemin))) adresses.set(c, u)
  await stockage.poser(principale.chemin, new Blob([relier(texte(principale), adresses)], { type: principale.type }), principale.type)
  const url = (await stockage.signer([principale.chemin])).get(principale.chemin)
  if (!url) throw new Error('LIEN_TELE')
  return url
}
