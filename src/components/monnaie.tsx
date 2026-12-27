// La monnaie de la maison (Elisa, 27 déc. : « la monnaie en fonction du pays détecté ») : trouvée toute seule, elle se change ici, par un
// responsable, pour tout le monde. Rien ne se convertit : 84 € deviennent 84 £, et la fenêtre le dit.
import { Check, Coins } from 'lucide-react'
import { useMemo, useState } from 'react'
import { devise, DEVISES, deviseDuTelephone, nomDevise, signe } from '../lib/devise'
import { select, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import { Row, Sheet } from './ui'

const net = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function MonnaieSheet({ onClose }: { onClose: () => void }) {
  const { state, api, run } = useHome()
  const [q, setQ] = useState(''), ici = devise(), cherche = net(q.trim())
  // la sienne et celle de son pays d'abord, puis les plus courantes, puis par ordre alphabétique
  const toutes = useMemo(() => {
    const pays = deviseDuTelephone(state.me.telephone), courantes = ['EUR', 'GBP', 'USD', 'CHF'], rang = (d: string) => (d === ici ? 0 : d === pays ? 1 : courantes.includes(d) ? 2 + courantes.indexOf(d) : 9)
    return Object.keys(DEVISES).map((d) => ({ d, nom: nomDevise(d) })).sort((a, b) => rang(a.d) - rang(b.d) || a.nom.localeCompare(b.nom))
  }, [ici, state.me.telephone])
  const l = toutes.filter(({ d, nom }) => net(nom).includes(cherche) || net(`${d} ${signe(d)}`).includes(cherche))
  const choisir = (d: string) => {
    select()
    onClose()
    if (d !== ici) void run(() => api.reglerDevise(state.family.id, d), 'C’est changé pour toute la maison', (s) => ({ ...s, family: { ...s.family, devise: d } }))
  }
  return (
    <Sheet title="La monnaie de la maison" onClose={onClose} tall>
      <p className="-mt-1 mb-3 px-1 text-sous text-brume">Les montants déjà notés ne sont pas convertis.</p>
      <input className="champ mb-3 w-full" placeholder="Chercher une monnaie" aria-label="Chercher une monnaie" enterKeyHint="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="groupe bg-fond" role="radiogroup" aria-label="La monnaie de la maison">
        {l.map(({ d, nom }, i) => (
          <button key={d} type="button" role="radio" aria-checked={d === ici} onClick={() => choisir(d)} className={`presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3.5 text-left ${i < l.length - 1 ? 'border-b border-trait' : ''}`}>
            <span aria-hidden="true" translate="no" className="w-[52px] shrink-0 whitespace-nowrap font-rond text-corps font-bold text-teinte">{signe(d)}</span>
            <span translate="no" className="min-w-0 flex-1 text-corps font-semibold">{nom}</span>
            {d === ici && <Check size={19} strokeWidth={3} className="text-teinte" aria-hidden="true" />}
          </button>
        ))}
      </div>
      {!l.length && <p className="py-6 text-center text-sous text-brume">Cette monnaie n’est pas dans la liste.</p>}
    </Sheet>
  )
}

/** « Euro », « Franc CFA » dans les réglages ; « livre égyptienne » n'y tenait pas : son signe. */
export const MaMonnaie = () => { const n = nomDevise(devise()).replace(/\s*\(.*$/, ''); return <span translate="no">{n.length < 14 ? n : signe()}</span> }

/** Sous le budget du mois, tant que rien n'est noté : la monnaie trouvée, et de quoi la changer. */
export function LigneMonnaie({ dejaNote }: { dejaNote: boolean }) {
  const { state } = useHome()
  const [ouvre, setOuvre] = useState(false)
  if (dejaNote || state.me.role !== 'responsable') return null
  return (
    <>
      <div className="groupe mb-4 bg-fond"><Row icon={<Coins size={17} strokeWidth={2.4} />} tint="#C98A1B" label="Monnaie" value={<MaMonnaie />} onClick={() => (tap(), setOuvre(true))} last /></div>
      {ouvre && <MonnaieSheet onClose={() => setOuvre(false)} />}
    </>
  )
}
