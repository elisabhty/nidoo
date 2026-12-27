// La monnaie de la maison (Elisa, 27 déc. : « la monnaie en fonction du pays détecté ») : trouvée toute seule, elle se change ici, par un
// responsable, pour tout le monde. S'il y a déjà des montants, on choisit : les convertir au taux du jour (on a déménagé), ou garder leurs
// chiffres (la monnaie trouvée était la mauvaise). La même liste sert à dire dans quelle monnaie est un ticket de vacances.
import { ArrowRight, Check, Coins, RefreshCw } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { direBudget } from '../lib/budgetDirect'
import { convertir, jourDuTaux, sansCentimes, taux } from '../lib/change'
import { decimales, devise, DEVISES, deviseDuTelephone, nomDevise, prix, signe } from '../lib/devise'
import { select, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import { useBudget } from '../lib/useBudget'
import { Row, Sheet } from './ui'

const net = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const COURANTES = ['EUR', 'GBP', 'USD', 'CHF']

/** Toutes les monnaies : `d'abord` les siennes, puis les plus courantes, puis par ordre alphabétique. */
function Liste({ ici, dabord, nom: titre, onChoisir }: { ici: string; dabord: string[]; nom: string; onChoisir: (d: string) => void }) {
  const [q, setQ] = useState(''), cherche = net(q.trim())
  const toutes = useMemo(() => {
    const premieres = [ici, ...dabord, ...COURANTES], rang = (d: string) => (premieres.includes(d) ? premieres.indexOf(d) : 99)
    return Object.keys(DEVISES).map((d) => ({ d, nom: nomDevise(d) })).sort((a, b) => rang(a.d) - rang(b.d) || a.nom.localeCompare(b.nom))
  }, [ici, dabord.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const l = toutes.filter(({ d, nom }) => net(nom).includes(cherche) || net(`${d} ${signe(d)}`).includes(cherche))
  return (
    <>
      <input className="champ mb-3 w-full" placeholder="Chercher une monnaie" aria-label="Chercher une monnaie" enterKeyHint="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="groupe bg-fond" role="radiogroup" aria-label={titre}>
        {l.map(({ d, nom }, i) => (
          <button key={d} type="button" role="radio" aria-checked={d === ici} onClick={() => (select(), onChoisir(d))} className={`presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3.5 text-left ${i < l.length - 1 ? 'border-b border-trait' : ''}`}>
            <span aria-hidden="true" translate="no" className="w-[52px] shrink-0 whitespace-nowrap font-rond text-corps font-bold text-teinte">{signe(d)}</span>
            <span translate="no" className="min-w-0 flex-1 text-corps font-semibold">{nom}</span>
            {d === ici && <Check size={19} strokeWidth={3} className="text-teinte" aria-hidden="true" />}
          </button>
        ))}
      </div>
      {!l.length && <p className="py-6 text-center text-sous text-brume">Cette monnaie n’est pas dans la liste.</p>}
    </>
  )
}

/** « 1 £ = 1,19 € », dans le sens où ça se lit : jamais « 1 F CFA = 0,00 € ». */
export const tauxDit = (a: string, b: string) => {
  const t = taux(a, b) ?? 1, [x, y] = t >= 1 ? [a, b] : [b, a], v = taux(x, y) ?? 1
  return `${prix(100, true, x)} = ${prix(Math.round(v * 100), v >= 100 || !decimales(y), y)}`
}

const Choix = ({ icone, titre, aide, onClick }: { icone: ReactNode; titre: string; aide: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="presse budget-carte flex w-full items-center gap-3.5 px-4 py-4 text-left">
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true">{icone}</span>
    <span className="min-w-0 flex-1"><span className="block text-corps font-bold">{titre}</span><span className="block text-sous text-brume">{aide}</span></span>
  </button>
)

export function MonnaieSheet({ onClose }: { onClose: () => void }) {
  const { state, api, run } = useHome(), b = useBudget(api, state.family.id, state.me.id)
  const ici = devise(), [vers, setVers] = useState<string | null>(null)
  // (un budget que quelqu'un d'autre garde pour lui compte aussi : on sait qu'il existe, sans voir ses montants)
  const montants = b.etat?.depenses ?? [], notes = !b.etat || b.etat.ouvert || montants.length > 0
  const changer = (d: string, avec: boolean) => {
    onClose()
    void run(() => api.reglerDevise(state.family.id, d, avec ? { de: ici, taux: taux(ici, d) ?? undefined, rond: sansCentimes(d) } : {}), 'C’est changé pour toute la maison', (s) => ({ ...s, family: { ...s.family, devise: d } })).then(() => { direBudget(); return b.relire() })
  }
  // l'exemple : sa dernière dépense, sinon 12 €
  const exemple = Math.abs([...montants].sort((x, y) => y.jour.localeCompare(x.jour))[0]?.total ?? (DEVISES[ici]?.pas ?? 50) * 24)
  if (vers) return (
    <Sheet title="Les montants déjà notés" onClose={onClose} retour={() => setVers(null)}>
      <div className="grid gap-2.5 pb-1 pt-1">
        <Choix icone={<RefreshCw size={20} strokeWidth={2.4} />} titre="Les convertir" aide={`${prix(exemple, false, ici)} deviennent ${prix(convertir(exemple, ici, vers), false, vers)}`} onClick={() => (select(), changer(vers, true))} />
        <Choix icone={<ArrowRight size={20} strokeWidth={2.4} />} titre="Garder les mêmes chiffres" aide={`${prix(exemple, false, ici)} deviennent ${prix(exemple, false, vers)}`} onClick={() => (select(), changer(vers, false))} />
      </div>
      <p className="budget-dit px-1 pt-3 text-center">{tauxDit(ici, vers)}, au taux du {jourDuTaux()}</p>
    </Sheet>
  )
  return (
    <Sheet title="La monnaie de la maison" onClose={onClose} tall>
      <Liste ici={ici} dabord={[deviseDuTelephone(state.me.telephone)]} nom="La monnaie de la maison" onChoisir={(d) => (d === ici ? onClose() : notes && taux(ici, d) ? setVers(d) : changer(d, false))} />
    </Sheet>
  )
}

/** La monnaie d'un ticket : celle d'où l'on est en ce moment d'abord. */
export function MonnaieTicketSheet({ ici, onChoisir, onClose }: { ici: string; onChoisir: (d: string) => void; onClose: () => void }) {
  return (
    <Sheet title="Tu as payé en" onClose={onClose} tall>
      <Liste ici={ici} dabord={[devise(), deviseDuTelephone(null)]} nom="Tu as payé en" onChoisir={(d) => (onChoisir(d), onClose())} />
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
