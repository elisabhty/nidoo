// Un lien partagé vers Nidoo, ou collé (Elisa, 27 déc. : « le partage TikTok, Insta, on est ok ? ») : la feuille « Depuis
// un lien » le lit ; si c'est un resto, une sortie, un concert ou une recette à garder, la suite se passe dans leur propre
// formulaire, déjà rempli. Ici : ce passage de l'un à l'autre, rien de plus.
import { useState } from 'react'
import type { Article } from '../lib/courses'
import type { Univers } from '../lib/envies'
import type { AVerifier } from '../lib/evenementLu'
import type { VersLien } from '../lib/lienImport'
import type { Recette } from '../lib/recettes'
import type { BilletALier, FamEvent } from '../lib/types'
import { ImporterEvenementSheet } from './importerEvenement'
import { ImporterLienSheet } from './importerLien'
import { ImporterRecetteSheet } from './importerRecette'
import { SuiteDuLien } from './suiteDuLien'

export function RangerLien({ lien, partage, dejaDansLaListe, onCourses, onRecette, onEvenement, onWishlist, onEnvie, onRepas, onClose }: {
  lien?: string
  partage?: boolean
  dejaDansLaListe: (nom: string) => boolean
  onCourses: (articles: Article[]) => void
  onWishlist: (occasion: string) => void
  onEnvie: (u: Univers, occasion?: string, membre?: string) => void
  onRepas: (jour?: string) => void
  /** la recette est gardée : on l'ouvre */
  onRecette: (r: Recette) => void
  /** l'événement est lu : sa fiche s'ouvre, déjà remplie */
  onEvenement: (modele: FamEvent, billet: BilletALier | null, aVerifier: AVerifier) => void
  onClose: () => void
}) {
  const [va, setVa] = useState<{ vers: VersLien; lien: string; choisi: boolean } | null>(null)
  if (!va) return <ImporterLienSheet lienDeDepart={lien} partage={partage} pour="courses" dejaDansLaListe={dejaDansLaListe} onCourses={onCourses} onWishlist={onWishlist} onVers={(vers, l, choisi = false) => setVa({ vers, lien: l, choisi })} onClose={onClose} />
  if (va.vers === 'recette') return <ImporterRecetteSheet lien={va.lien} onAilleurs={va.choisi ? undefined : (vers, l) => setVa({ vers, lien: l, choisi: false })} onClose={onClose} onGardee={onRecette} />
  if (va.vers === 'evenement') return <ImporterEvenementSheet lien={va.lien} onClose={onClose} onLu={onEvenement} />
  return <SuiteDuLien vers={va.vers} lien={va.lien} choisi={va.choisi} onEnvie={onEnvie} onRepas={onRepas} onRecette={onRecette} onClose={onClose} />
}
