// « Ses deux maisons » sur l'écran d'accueil (Elisa, 25 déc.) : le widget lit le planning lui-même, avec la clé de ce téléphone
// (ios/App/Partage/DeuxDirect.swift), et sait calculer les jours suivants tout seul. La page lui dit seulement que quelque
// chose a changé : un relais, une réponse, une demande de l'autre parent. Une coque d'avant ne le sait pas : rien.
import { pont, pontSait } from './pont'

export function direDeux() {
  if (pont && pontSait('deux')) void pont.deux().catch(() => undefined)
}
