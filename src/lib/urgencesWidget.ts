// Le widget « Urgences » (ios/App/NidooWidgets/VuesUrgences.swift) ne lit rien sur le serveur : l'appli lui donne le
// prénom de mon contact principal (« Prévenir Maman »), et rien d'autre. Ses numéros restent dans l'appli, qui ouvre
// Messages elle-même. Sur le web et en démo : rien (pas de widget).
import { lireContacts, type ContactUrgence } from './contactsUrgence'
import { pont } from './pont'

export function partagerAuWidgetUrgences(liste: readonly ContactUrgence[] = lireContacts()) {
  void pont?.urgences({ principal: liste[0]?.nom ?? null }).catch(() => undefined)
}
