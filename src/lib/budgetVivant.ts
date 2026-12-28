// Le budget, vivant : une seule lecture pour tous les écrans qui s'en servent (la page, les Courses, la fin du mode courses).
// Ce qu'on change s'affiche tout de suite, et revient comme avant si le serveur refuse. Rien n'est gardé sur le téléphone :
// la mémoire de l'appli seulement, à part pour chaque membre de chaque maison.
import type { Acces } from './accesTaches'
import type { Depense, EtatBudget, SaisieDepense } from './budget'
import type { SaisieEnveloppe } from './enveloppes'
import type { Backend } from './types'
import { todayKey } from './util'

/** Le mois d'avant ou d'après (« 2026-12 »). */
export const moisPlus = (mois: string, n: number) => {
  const [a, m] = mois.split('-').map(Number), t = a * 12 + m - 1 + n
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}
/** Tous les mois de l'un à l'autre, même ceux où rien n'a été noté : dans un graphique, le temps garde sa place. */
export function moisSuivis(de: string, a: string): string[] {
  const l: string[] = []
  for (let m = de; m <= a && l.length < 60; m = moisPlus(m, 1)) l.push(m)
  return l
}
/** On ne remonte pas plus loin : la base n'accepte pas de dépense plus ancienne. */
export const MOIS_MAX = 24

type Vue = { etat: EtatBudget | null; erreur: boolean; /** le premier mois lu */ depuis: string }
export function creerBudget(api: Pick<Backend, 'budget' | 'noterDepense' | 'retirerDepense' | 'reglerRepere' | 'reglerAccesBudget' | 'garderEnveloppe' | 'rangerEnveloppe' | 'supprimerEnveloppe' | 'ecouterBudget'>, fid: string, moi: string) {
  let vue: Vue = { etat: null, erreur: false, depuis: moisPlus(todayKey().slice(0, 7), -2) }
  let enVol = 0, ecrits = 0, aRelire = false, arreter: (() => void) | null = null
  const ecoutes = new Set<() => void>()
  const mettre = (v: Partial<Vue>) => {
    vue = { ...vue, ...v }
    ecoutes.forEach((f) => f())
  }
  const relire = async (): Promise<void> => {
    if (enVol) return void (aRelire = true)
    const n = ecrits, depuis = vue.depuis
    try {
      const etat = await api.budget(fid, `${depuis}-01`)
      if (n !== ecrits || depuis !== vue.depuis) return relire()
      mettre({ etat, erreur: false })
    } catch {
      mettre({ erreur: true })
    }
  }
  /** À l'écran d'abord ; refusé, ça revient comme avant, et on relit. */
  const essayer = async (apres: ((e: EtatBudget) => EtatBudget) | null, faire: () => Promise<void>, relireApres = false): Promise<boolean> => {
    const avant = vue.etat
    enVol++
    ecrits++
    if (apres && avant) mettre({ etat: apres(avant) })
    let ok = true
    try {
      await faire()
    } catch {
      ok = false
      if (enVol === 1) mettre({ etat: avant })
    }
    enVol--
    ecrits++
    // (les personnes ont changé, une série s'arrête : d'autres dépenses en dépendent)
    if (!enVol && (aRelire || !ok || !apres || relireApres)) {
      aRelire = false
      const lu = relire()
      if (!apres) await lu
    }
    return ok
  }
  const visible = () => document.visibilityState === 'visible' && void relire()
  return {
    lire: () => vue,
    ecouter(f: () => void) {
      ecoutes.add(f)
      if (!arreter) {
        void relire()
        const stop = api.ecouterBudget(fid, () => void relire())
        document.addEventListener('visibilitychange', visible)
        arreter = () => {
          stop()
          document.removeEventListener('visibilitychange', visible)
        }
      }
      return () => {
        ecoutes.delete(f)
        // (passer d'un onglet à l'autre ne coupe pas l'écoute pour la rouvrir aussitôt)
        window.setTimeout(() => {
          if (ecoutes.size) return
          arreter?.()
          arreter = null
        }, 1500)
      }
    },
    relire,
    /** Tout, depuis ce mois-là (chercher, exporter une année) : attend que ce soit lu. Faux si le réseau manque. */
    async jusqua(mois: string): Promise<EtatBudget | null> {
      if (mois < vue.depuis) mettre({ depuis: mois })
      else if (vue.etat && !vue.erreur) return vue.etat
      await relire()
      return vue.erreur ? null : vue.etat
    },
    /** Regarder ce mois-là : on lit plus loin si besoin. */
    voirMois(mois: string) {
      if (mois >= vue.depuis) return
      vue = { ...vue, depuis: moisPlus(mois, -2) }
      void relire()
    },
    /** La première dépense commune ouvre le budget : on relit avant de répondre, la page a alors tout. */
    noter: (d: SaisieDepense) => essayer(vue.etat?.budget || d.prive || d.enveloppe || vue.etat?.ouvert
      ? (e) => {
          const deja = e.depenses.find((x) => x.id === d.id), neuve: Depense = { ...d, par: deja ? deja.par : moi, modif: deja && deja.par !== moi ? moi : null, le: deja?.le ?? new Date().toISOString() }
          return { ...e, depenses: [neuve, ...e.depenses.filter((x) => x.id !== d.id)].sort((a, b) => b.jour.localeCompare(a.jour) || b.le.localeCompare(a.le)) }
        }
      : null, () => api.noterDepense(fid, d), d.mensuel || !!vue.etat?.depenses.find((x) => x.id === d.id)?.mensuel),
    retirer: (id: string, suite = false) => essayer((e) => ({ ...e, depenses: e.depenses.filter((x) => x.id !== id) }), () => api.retirerDepense(fid, id, suite), suite),
    reglerRepere: (repere: number | null) => essayer((e) => ({ ...e, budget: e.budget && { ...e.budget, repere } }), () => api.reglerRepere(fid, repere)),
    reglerAcces: (acces: Acces) => essayer((e) => ({ ...e, budget: e.budget && { ...e.budget, acces }, voient: [...new Set([...(e.budget?.par ? [e.budget.par] : [moi]), ...acces.visible_par])] }), () => api.reglerAccesBudget(fid, acces), true),
    /** Un budget à part : il est là tout de suite, avec ceux qui le voient. */
    garderEnveloppe: (x: SaisieEnveloppe) => essayer((e) => {
      const deja = e.autres?.find((y) => y.id === x.id), acces = x.acces ?? deja?.acces ?? { visibilite: 'prive' as const, visible_par: [] }, par = deja ? deja.par : moi
      const neuf = { ...x, acces, par, regle: deja?.regle ?? true, range: deja?.range ?? null, total: deja?.total ?? 0, voient: x.acces || !deja ? [...new Set([...(par ? [par] : []), ...acces.visible_par])] : deja.voient }
      return { ...e, autres: deja ? e.autres!.map((y) => (y.id === x.id ? neuf : y)) : [...(e.autres ?? []), neuf] }
    }, () => api.garderEnveloppe(fid, x), true),
    rangerEnveloppe: (id: string, ranger: boolean) => essayer((e) => ({ ...e, autres: e.autres?.map((y) => (y.id === id ? { ...y, range: ranger ? new Date().toISOString() : null } : y)) }), () => api.rangerEnveloppe(fid, id, ranger), true),
    supprimerEnveloppe: (id: string) => essayer((e) => ({ ...e, autres: e.autres?.filter((y) => y.id !== id), depenses: e.depenses.filter((d) => d.enveloppe !== id) }), () => api.supprimerEnveloppe(fid, id), true),
  }
}
