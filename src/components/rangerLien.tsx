// Un lien partagé vers Nidoo, ou collé (Elisa, 27 déc. : « le partage TikTok, Insta, on est ok ? ») : la feuille « Depuis
// un lien » le lit ; si c'est un resto, une sortie, un concert ou une recette à garder, la suite se passe dans leur propre
// formulaire, déjà rempli. Ici : ce passage de l'un à l'autre, rien de plus.
import { useState } from 'react'
import type { Article } from '../lib/courses'
import type { AVerifier } from '../lib/evenementLu'
import type { VersLien } from '../lib/lienImport'
import type { Recette } from '../lib/recettes'
import type { BilletALier, FamEvent } from '../lib/types'
import { GarderEnvieSheet } from './boiteEnvies'
import { ImporterEvenementSheet } from './importerEvenement'
import { ImporterLienSheet } from './importerLien'
import { ImporterRecetteSheet } from './importerRecette'

export function RangerLien({ lien, dejaDansLaListe, onCourses, onRecette, onEvenement, onClose }: {
  lien?: string
  dejaDansLaListe: (nom: string) => boolean
  onCourses: (articles: Article[]) => void
  /** la recette est gardée : on l'ouvre */
  onRecette: (r: Recette) => void
  /** l'événement est lu : sa fiche s'ouvre, déjà remplie */
  onEvenement: (modele: FamEvent, billet: BilletALier | null, aVerifier: AVerifier) => void
  onClose: () => void
}) {
  const [va, setVa] = useState<{ vers: VersLien; lien: string; choisi: boolean } | null>(null)
  if (!va) return <ImporterLienSheet lienDeDepart={lien} pour="courses" dejaDansLaListe={dejaDansLaListe} onCourses={onCourses} onVers={(vers, l, choisi = false) => setVa({ vers, lien: l, choisi })} onClose={onClose} />
  if (va.vers === 'recette') return <ImporterRecetteSheet lien={va.lien} onClose={onClose} onGardee={onRecette} />
  if (va.vers === 'evenement') return <ImporterEvenementSheet lien={va.lien} onClose={onClose} onLu={onEvenement} />
  return <GarderEnvieSheet lien={va.lien} genre={va.vers} genreSur={va.choisi} onClose={onClose} onGarde={() => { onClose(); window.dispatchEvent(new Event('nidoo-envies')) }} />
}
