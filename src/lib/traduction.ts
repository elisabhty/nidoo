// La traduction d'Apple, dans l'iPhone (iOS 18, ios/App/App/NidooTraduction.swift) : pour ce que l'appli ne sait pas dire elle-même, les
// étapes d'une recette étrangère, un nom de plat (Elisa, 27 déc. : « corrige »). Rien n'est envoyé. Ailleurs, ou sur une appli d'avant,
// le texte reste dans ses mots.
import { useCallback, useEffect, useRef, useState } from 'react'
import { langue } from '../langues/parole'
import type { LectureLien } from './lienImport'
import { pont, pontSait } from './pont'
import type { RecetteEcrite } from './types'

/** « propose » : la personne a refusé le téléchargement des langues une fois ; on ne le redemande plus tout seul. */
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

const REFUS = (de: string) => `nidoo.traduction.non.${de}.${langue()}`
const refusee = (de: string) => { try { return !!localStorage.getItem(REFUS(de)) } catch { return false } }
const noterRefus = (de: string, oui: boolean) => { try { if (oui) localStorage.setItem(REFUS(de), '1'); else localStorage.removeItem(REFUS(de)) } catch { /* on redemandera */ } }

// ───── Tout seul, avant même d'afficher (Elisa, 27 déc. : « ça va être automatique en fait ») ─────
/** Une recette lue dans une autre langue arrive déjà traduite, si l'iPhone a les deux langues ; sinon elle s'affiche, et useTraduction prend la
 *  suite (la première fois, Apple télécharge la langue). */
export async function recetteTraduite(r: RecetteEcrite, sauf: string): Promise<RecetteEcrite> {
  if (!r.langue) return r
  const etapes = r.etapesBrutes ? r.etapes.flatMap((texte, k) => (texte === sauf ? [] : [{ k, texte }])) : [], ing = r.ingredients.flatMap((i, k) => (i.brut ? [{ k, texte: i.brut }] : []))
  const l: ATraduire[] = [...(r.nomBrut ? [{ texte: r.nomBrut, quoi: 'nom' as const }] : []), ...ing.map(({ texte }) => ({ texte, quoi: 'nom' as const })), ...etapes.map(({ texte }) => ({ texte, quoi: 'etape' as const }))]
  if (!l.length || (await possible(r.langue)) !== 'prete') return r
  const dits = await traduire(l, r.langue, 12000)
  if (!dits) return r
  const d = [...dits], nom = r.nomBrut ? d.shift()! : r.nom
  const nI = new Map(ing.map(({ k }) => [k, d.shift()!])), nE = new Map(etapes.map(({ k }) => [k, d.shift()!]))
  return { ...r, nom: nom.slice(0, 60), ingredients: r.ingredients.map(({ brut: _, ...i }, k) => ({ ...i, nom: (nI.get(k) ?? i.nom).slice(0, 60) })), etapes: r.etapes.map((x, k) => (nE.get(k) ?? x).slice(0, 400)), langue: undefined, nomBrut: undefined, etapesBrutes: undefined }
}
/** Pareil pour ce qu'on montre d'un lien : les ingrédients à acheter, une liste de repas, leur titre. */
export async function lectureTraduite(l: LectureLien): Promise<LectureLien> {
  if (!l.langue) return l
  const textes = [...new Set([l.titreBrut, ...l.articles.map((a) => a.brut), ...(l.plats ?? []).map((p) => p.brut)].filter((x): x is string => !!x))]
  if (!textes.length || (await possible(l.langue)) !== 'prete') return l
  const dits = await traduire(textes.map((texte) => ({ texte, quoi: 'nom' })), l.langue, 12000)
  if (!dits) return l
  const d = new Map(textes.map((t, k) => [t, dits[k]])), dire = <T extends { nom: string; brut?: string }>({ brut, ...x }: T) => ({ ...x, nom: (brut && d.get(brut)) || x.nom })
  return { ...l, titre: (l.titreBrut && d.get(l.titreBrut)) || l.titre, articles: l.articles.map(dire), ...(l.plats ? { plats: l.plats.map(dire) } : {}), langue: undefined, titreBrut: undefined }
}

/** Ce qui reste à traduire une fois affiché : l'iPhone n'a pas encore la langue. Il la demande tout seul, une seule fois ; après un refus,
 *  un bouton. `cle` : une par lecture. */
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
    noterRefus(d, !dits)
    setEtat(dits ? 'fait' : 'rate')
  }, [])
  useEffect(() => {
    let la2 = true
    setEtat('rien')
    if (de && l.length) void possible(de).then((p) => { if (la2 && p !== 'non') { if (p === 'a-telecharger' && refusee(de)) setEtat('propose'); else void partir(p === 'prete' ? 20000 : 180000) } })
    return () => { la2 = false }
  }, [cle]) // eslint-disable-line react-hooks/exhaustive-deps
  // (le téléchargement des langues peut prendre un moment : on lui laisse trois minutes)
  return { etat, lancer: () => void partir(180000) }
}
