import { Capacitor } from '@capacitor/core'
import { choisir } from '../components/ui'
import type { Route } from './allerEvenement'
import { APPLIS, ouvrirOuTelecharger, type Vers } from './applisCartes'
import type { LienNote } from './liensNotes'

// Aller à un lieu : avec Plans, Google Maps, Citymapper ou Waze (Elisa, 21 novembre).
// Dans l'appli iPhone, une appli qui n'est pas installée ouvre sa page de l'App Store (applisCartes.ts) ; ailleurs, le site.

const PREFEREE = 'nidoo.plans'

/** Propose les applis de cartes (la dernière choisie en premier) et ouvre le lieu dans celle qu'on touche.
 *  `vers` : le point exact, pour une de nos adresses. `fiche` : le lien Google Maps ou Plans gardé avec l'événement. */
export async function ouvrirLieu(lieu: string, vers?: Vers, fiche?: LienNote) {
  let pref = ''
  try {
    pref = localStorage.getItem(PREFEREE) ?? ''
  } catch {
    /* rien */
  }
  const ordre = [...APPLIS].sort((a, b) => Number(b.cle === pref) - Number(a.cle === pref))
  const i = await choisir({ title: 'Y aller avec…', message: lieu, actions: [...ordre.map((a) => ({ label: a.label })), ...(fiche ? [{ label: `Voir la fiche ${fiche.nom}` }] : [])] })
  if (i < 0) return
  if (fiche && i === ordre.length) return ouvrirAdresse(fiche.url)
  const app = ordre[i]
  if (app.native && Capacitor.isNativePlatform()) {
    // pas installée : on ne la met pas en tête la prochaine fois
    if (!(await ouvrirOuTelecharger(app.native.url(lieu, vers), app.native.store))) return
  } else ouvrirAdresse(app.url(lieu, vers))
  try {
    localStorage.setItem(PREFEREE, app.cle)
  } catch {
    /* rien */
  }
}

/** Dans l'appli iPhone, une adresse d'ailleurs s'ouvre dans l'appli concernée (ou Safari).
 *  `sansToucher` : demandé par un widget, sans toucher dans la page ; l'iPhone bloque alors une nouvelle fenêtre, mais
 *  laisse sortir la page elle-même vers une adresse d'ailleurs (la coque l'ouvre dans l'appli concernée, Nidoo reste
 *  où il est). */
export function ouvrirAdresse(url: string, sansToucher = false) {
  if (sansToucher && Capacitor.isNativePlatform()) {
    location.href = url
    return
  }
  const w = window.open(url, '_blank')
  if (!w && !Capacitor.isNativePlatform()) location.href = url
}

/** Y aller : on choisit son appli de cartes, ou le lien gardé s'ouvre tout de suite. */
export function suivreRoute(r: Route, sansToucher = false) {
  if ('lien' in r) ouvrirAdresse(r.lien.url, sansToucher)
  else void ouvrirLieu(r.lieu, r.vers, r.fiche)
}
