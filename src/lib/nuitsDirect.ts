// Les nuits du bébé sur l'iPhone, hors de l'appli (Elisa, 25 déc. : « un ou deux widgets, et une Dynamic Island ») : le widget
// « Les nuits », l'île dynamique et l'écran verrouillé. L'iPhone lit les nuits lui-même, avec la clé widget
// (ios/App/Partage/NuitsDirect.swift) ; la page lui dit seulement quand regarder. Une coque d'avant ne le sait pas : rien.
import type { Nuits } from './nuits'
import { pont, pontSait } from './pont'

let vues = ''
let dit = 0

/** Après chaque lecture des nuits : tout de suite si quelque chose a changé, sinon une fois par minute au plus (l'heure de ma
 *  garde est peut-être venue). Une maison sans nuits partagées ne dérange pas l'iPhone. */
export function direNuits(n: Nuits | null, maintenant = Date.now()) {
  if (!pont || !pontSait('nuits')) return
  const signature = n?.reglages.length ? JSON.stringify([n.reglages, n.changements, n.reveils]) : ''
  if (signature === vues && (!signature || maintenant - dit < 60000)) return
  vues = signature
  dit = maintenant
  void pont.nuits().catch(() => undefined)
}
