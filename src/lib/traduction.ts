// La traduction d'Apple, dans l'iPhone (iOS 18, ios/App/App/NidooTraduction.swift) : pour ce que l'appli ne sait pas dire elle-même, les
// étapes d'une recette étrangère, un nom de plat (Elisa, 27 déc. : « corrige »). Rien n'est envoyé. Ailleurs, ou sur une appli d'avant,
// le texte reste dans ses mots.
import { useCallback, useEffect, useRef, useState } from 'react'
import { langue } from '../langues/parole'
import { pont, pontSait } from './pont'

/** « propose » : les langues ne sont pas encore dans l'iPhone, on demande avant (Apple ouvre son téléchargement). */
export type EtatTraduction = 'rien' | 'propose' | 'cours' | 'fait' | 'rate'
const CODE: Record<string, string> = { fr: 'fr', en: 'en', es: 'es', pt: 'pt-BR', it: 'it', de: 'de' }
export type ATraduire = { texte: string; quoi: 'etape' | 'nom' }

const auPlus = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, non) => window.setTimeout(() => non(new Error('long')), ms))])
async function possible(de: string): Promise<'prete' | 'a-telecharger' | 'non'> {
  if (!pont || !pontSait('traduire')) return 'non'
  return auPlus(pont.traductionEtat({ de: CODE[de] ?? de, vers: CODE[langue()] }), 4000).then((x) => x.etat, () => 'non' as const)
}
/** Les textes, dans la langue de l'appli ; null : ça n'a pas marché (hors ligne et langue absente, refus, trop long). */
export async function traduire(l: ATraduire[], de: string, ms = 20000): Promise<string[] | null> {
  if (!pont) return null
  try {
    const { avantTraduction, apresTraduction } = await import('./lecture/traduits')
    const { textes } = await auPlus(pont.traduire({ textes: l.map((x) => avantTraduction(x.texte, de as 'en')), de: CODE[de] ?? de, vers: CODE[langue()] }), ms)
    return textes.length === l.length ? textes.map((t, i) => apresTraduction(t, l[i].quoi) || l[i].texte) : null
  } catch {
    return null
  }
}

/** Traduit ce qui vient d'être lu : tout seul si l'iPhone a déjà les langues, d'un toucher sinon. `cle` : une par lecture. */
export function useTraduction(cle: number | string, de: string | undefined, l: ATraduire[], rendre: (dits: string[]) => void): { etat: EtatTraduction; lancer: () => void } {
  const [etat, setEtat] = useState<EtatTraduction>('rien')
  const la = useRef({ de, l, rendre, cle })
  la.current = { de, l, rendre, cle }
  const partir = useCallback(async (ms: number) => {
    const { de: d, l: textes, cle: k } = la.current
    if (!d || !textes.length) return
    setEtat('cours')
    const dits = await traduire(textes, d, ms)
    if (la.current.cle !== k) return
    if (dits) la.current.rendre(dits)
    setEtat(dits ? 'fait' : 'rate')
  }, [])
  useEffect(() => {
    let la2 = true
    setEtat('rien')
    if (de && l.length) void possible(de).then((p) => { if (la2 && p !== 'non') { if (p === 'prete') void partir(20000); else setEtat('propose') } })
    return () => { la2 = false }
  }, [cle]) // eslint-disable-line react-hooks/exhaustive-deps
  // (le téléchargement des langues peut prendre un moment : on lui laisse trois minutes)
  return { etat, lancer: () => void partir(180000) }
}
