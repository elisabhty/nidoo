// L'iPhone suit la langue de l'appli : ses widgets, ses activités en direct, l'île dynamique, Siri et les rappels (Elisa, 27 déc.).
// Au premier lancement, c'est lui qui dit la sienne : la page web ne la connaît pas toujours.
import { langue, langueChoisie, lesNoms, surLangue, surNoms } from '../langues/parole'
import { pont, pontSait } from './pont'

export const suivreLaLangue = () => {
  const dire = () => {
    if (!pontSait('langue')) return
    void pont!.langue({ code: langue(), noms: langue() === 'fr' ? undefined : lesNoms().slice(0, 200) }).catch(() => { /* il gardera la sienne */ })
  }
  // les prénoms arrivent avec la maison, et plusieurs à la fois
  let bientot = 0
  surNoms(() => { if (langue() !== 'fr') { window.clearTimeout(bientot); bientot = window.setTimeout(dire, 800) } })
  return surLangue(dire)
}

/** Les langues de l'iPhone, tant que personne n'a choisi dans l'appli ; vide : la page se débrouille. */
export async function languesDuTelephone(): Promise<string[]> {
  if (langueChoisie() || !pontSait('langue')) return []
  try {
    return (await Promise.race([pont!.langue({}), new Promise<{ telephone: string[] }>((r) => window.setTimeout(() => r({ telephone: [] }), 600))])).telephone
  } catch {
    return []
  }
}
