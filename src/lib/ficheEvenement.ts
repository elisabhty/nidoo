import { etatDirect } from './direct'
import type { EnvieLieu } from './envies'
import { sonderLienTaches } from './lienTaches'
import { piecesParEvenement } from './piecesAgenda'
import type { Backend } from './types'
import { sonderLiens } from './useLiensEvenements'

// Ce que la fiche d'un événement lit à part (la sortie de la wishlist, les wishlists reliées, ses pièces jointes, ses
// préparatifs, l'écran verrouillé). Lu un peu après l'ouverture de l'appli et gardé : la fiche s'ouvre à sa vraie taille,
// avec toutes ses lignes, au lieu de grandir d'un coup pendant qu'elle monte (Elisa, 25 déc. : « quand on regarde un
// événement il saute au début »).

// ───── les restos et les sorties de la wishlist ─────
const lieuxLus = new Map<string, EnvieLieu[]>()
/** Ce qu'on a déjà lu pour la maison (null : pas encore). */
export const enviesLieuxConnus = (fid: string) => lieuxLus.get(fid) ?? null
export const garderEnviesLieux = (fid: string, l: EnvieLieu[]) => void lieuxLus.set(fid, l)
// demandée par plusieurs au même moment (Restos, Sorties, une fiche), la liste n'est lue qu'une fois
let lecture: { fid: string; t: number; p: Promise<EnvieLieu[]> } | null = null
export function lireEnviesLieux(api: Backend, fid: string): Promise<EnvieLieu[]> {
  const t = performance.now()
  if (lecture?.fid === fid && t - lecture.t < 60) return lecture.p
  const p = api.enviesLieux(fid).then((l) => { lieuxLus.set(fid, l); return l })
  lecture = { fid, t, p }
  return p
}

// ───── combien de pièces jointes a chaque événement ─────
export type Pieces = { moi: string; pieces: ReturnType<typeof piecesParEvenement> }
let pieces: Pieces | null = null
export const piecesConnues = () => pieces
export async function lirePieces(api: Backend, fid: string, moi: string): Promise<Pieces | null> {
  const lignes = await api.billetsDeLaMaison(fid).catch(() => null)
  return lignes ? (pieces = { moi, pieces: piecesParEvenement(lignes) }) : null
}

/** Tout ce que la fiche lit à part, d'avance. Rien ne s'affiche si ça échoue : la fiche le relira. */
export function prechargerFiche(api: Backend, fid: string, moi: string) {
  if (!lieuxLus.has(fid)) void lireEnviesLieux(api, fid).catch(() => undefined)
  if (pieces?.moi !== moi) void lirePieces(api, fid, moi)
  void sonderLiens(api, fid)
  void sonderLienTaches(api)
  void etatDirect()
}
