// Tout ce que tests/recettesEtrangeres.test.mjs essaie, dans un seul module : les réglages de la langue y sont partagés.
export * from '../src/lib/lecture/lien'
export { reglerLecture, langueLue, platPour } from '../src/lib/lecture/etranger'
export { platAnglais } from '../src/lib/lecture/anglais'
export { barres } from '../src/lib/lecture/legende'
export { lexiqueDe } from '../src/langues/lexique'
export { avantTraduction, apresTraduction } from '../src/lib/lecture/traduits'
export { langueEtrangere } from '../src/lib/lecture/etranger'
export { tutoyer } from '../src/lib/lecture/recette'
