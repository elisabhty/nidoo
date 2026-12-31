import type { Nuits } from './nuits'

type Operation = { local: (n: Nuits) => Nuits; distant: () => Promise<void>; fini: (ok: boolean) => void }

/** Un soin noté après un autre ne doit jamais disparaître si le premier échoue.
 * Les écritures partent dans l'ordre, mais sont visibles immédiatement. Un échec
 * enlève uniquement l'opération ratée et rejoue les suivantes sur l'état confirmé. */
export function fileEcrituresNuits(lire: () => Nuits, publier: (n: Nuits) => void, relire: () => void) {
  let confirme: Nuits
  let enCours = false
  const attente: Operation[] = []
  const montrer = () => publier(attente.reduce((n, o) => o.local(n), confirme))
  const avancer = async () => {
    if (enCours) return
    enCours = true
    while (attente.length) {
      const o = attente[0]
      let ok = false
      try {
        await o.distant()
        confirme = o.local(confirme)
        ok = true
      } catch { /* les opérations suivantes restent visibles */ }
      attente.shift()
      montrer()
      o.fini(ok)
    }
    enCours = false
    relire()
  }
  return {
    active: () => enCours || attente.length > 0,
    ajouter: (local: Operation['local'], distant: Operation['distant']): Promise<boolean> => {
      if (!attente.length && !enCours) confirme = lire()
      return new Promise(resolve => {
        attente.push({ local, distant, fini: resolve })
        montrer()
        void avancer()
      })
    },
  }
}
