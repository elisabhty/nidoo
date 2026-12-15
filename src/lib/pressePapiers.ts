/** Ce qu'il y a dans le presse-papiers (un lien TikTok, Insta, Maps…), pour remplir la feuille d'ajout ; rien si l'appareil
 *  ne le donne pas : la feuille s'ouvre vide. */
export async function lirePressePapiers(): Promise<string> {
  try {
    return ((await navigator.clipboard?.readText()) ?? '').trim().slice(0, 2000)
  } catch {
    return ''
  }
}

