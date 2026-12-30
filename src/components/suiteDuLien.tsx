// Un lien collé dans « Ajouter une recette » n'en est pas toujours une (Elisa, 27 déc. : « pourquoi il détecte pas automatiquement, pareil
// un resto ») : un resto, une sortie, un cadeau ou une liste de repas s'ouvre directement dans son propre formulaire, déjà rempli.
import type { Recette } from '../lib/recettes'
import type { Univers } from '../lib/envies'
import type { VersLien } from '../lib/lienImport'
import { GarderEnvieSheet } from './boiteEnvies'
import { IdeesRepasSheet } from './ideesRepas'

export function SuiteDuLien({ vers, lien, choisi = false, onEnvie, onRepas, onRecette, onClose }: { vers: Exclude<VersLien, 'recette'>; lien: string; /** on vient de le choisir soi-même */ choisi?: boolean; onEnvie?: (u: Univers, occasion?: string, membre?: string) => void; onRepas?: (jour?: string) => void; onRecette?: (r: Recette) => void; onClose: () => void }) {
  if (vers === 'plats') return <IdeesRepasSheet lien={lien} onClose={onClose} onGardee={onRepas} />
  return <GarderEnvieSheet lien={lien} genre={vers === 'evenement' ? 'lieu' : vers} genreSur={choisi} onRepas={onRepas} onRecette={onRecette} onClose={onClose} onGarde={(u, _, occasion, membre) => { if (onEnvie) onEnvie(u, occasion, membre); else { onClose(); window.dispatchEvent(new Event('nidoo-envies')) } }} />
}
