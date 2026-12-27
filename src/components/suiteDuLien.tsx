// Un lien collé dans « Ajouter une recette » n'en est pas toujours une (Elisa, 27 déc. : « pourquoi il détecte pas automatiquement, pareil
// un resto ») : un resto, une sortie, un cadeau ou une liste de repas s'ouvre directement dans son propre formulaire, déjà rempli.
import type { VersLien } from '../lib/lienImport'
import { GarderEnvieSheet } from './boiteEnvies'
import { IdeesRepasSheet } from './ideesRepas'

export function SuiteDuLien({ vers, lien, choisi = false, onClose }: { vers: Exclude<VersLien, 'recette'>; lien: string; /** on vient de le choisir soi-même */ choisi?: boolean; onClose: () => void }) {
  if (vers === 'plats') return <IdeesRepasSheet lien={lien} onClose={onClose} />
  return <GarderEnvieSheet lien={lien} genre={vers === 'evenement' ? 'lieu' : vers} genreSur={choisi} onClose={onClose} onGarde={() => { onClose(); window.dispatchEvent(new Event('nidoo-envies')) }} />
}
