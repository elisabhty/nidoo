// Toutes les dépenses (Elisa, 26 déc. : « chercher une dépense », puis « un filtre date pour la recherche ») : la feuille s'ouvre
// déjà remplie ; on écrit un mot, on choisit des dates, on touche une catégorie, et on emporte exactement ça avec « Exporter ».
import { CalendarDays, ChevronDown, FileDown, Lock } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { chercher, enDepenses, euro, euroSigne, partDe, parts, posteDe, POSTES, vautIci, type ArticleTicket, type Depense, type Poste, type Trouvee } from '../lib/budget'
import { moisPlus, MOIS_MAX } from '../lib/budgetVivant'
import { nomDuMois } from '../lib/budgetExport'
import { select, tap } from '../lib/haptic'
import { dansLaPeriode, enPeriode, memePeriode, nomDePeriode, raccourcis, unSeulMois, type Bornes } from '../lib/periode'
import type { Member } from '../lib/types'
import { dansBudget, type BudgetVivant } from '../lib/useBudget'
import { todayKey } from '../lib/util'
import { ImagePoste, Montant } from './budgetPieces'
import { ExporterBudget } from './exporterBudget'
import { ChoixPeriode } from './periodeBudget'
import { Btn, clavierRange, Etage, SearchField, Sheet } from './ui'

const PAGE = 60
export function ToutesDepenses({ b: tous, dans, depart, depenses, partie, membres, ligne, onClose }: {
  b: BudgetVivant; /** le budget où l'on cherche (null : la maison) */ dans: string | null; depart: { p: Bornes | null; poste?: Poste | null; mois?: string; ecrire?: boolean }; depenses: readonly Depense[]; /** on vient de la retirer : elle se replie dans la liste, et ne compte déjà plus */ partie: (d: Depense) => boolean; membres: readonly Member[]
  ligne: (d: Depense, vue: { article?: ArticleTicket; poste?: Poste | null }) => ReactNode; onClose: () => void
}) {
  const [q, setQ] = useState(''), [p, setP] = useState<Bornes | null>(depart.p), [poste, setPoste] = useState<Poste | null>(depart.poste ?? null)
  const [dates, setDates] = useState(false), [exporte, setExporte] = useState(false), [montre, setMontre] = useState(PAGE), [lu, setLu] = useState<boolean | null>(null)
  const b = dansBudget(tous, dans), env = tous.etat?.autres?.find((x) => x.id === dans)
  const lire = () => { setLu(null); void b.jusqua(moisPlus(todayKey().slice(0, 7), -MOIS_MAX)).then((e) => setLu(!!e)) }
  useEffect(lire, []) // eslint-disable-line react-hooks/exhaustive-deps
  const trouver = (tout: readonly Depense[]): Trouvee[] => q.trim() ? chercher(q, tout, (id) => membres.find((m) => m.id === id)?.display_name) : [...tout].sort((x, y) => y.jour.localeCompare(x.jour) || y.le.localeCompare(x.le)).map((d) => ({ d }))
  const partout = useMemo(() => trouver(depenses), [q, depenses, membres]) // eslint-disable-line react-hooks/exhaustive-deps
  const ici = useMemo(() => partout.filter((x) => dansLaPeriode(x.d.jour, p)), [partout, p])
  const duPoste = (x: Trouvee, k: Poste) => (x.article ? (x.article.k ?? x.d.poste) === k : partDe(x.d, k) !== 0 || parts(x.d).some((y) => y.k === k))
  const l = poste ? ici.filter((x) => duPoste(x, poste)) : ici
  // le même total que sur la page : ce qui est « moi uniquement » est à part (sauf s'il n'y a que ça)
  const somme = (t: readonly Trouvee[], k: Poste | null) => { const la = t.filter((x) => !partie(x.d)), c = la.filter((x) => !x.d.prive); return (c.length ? c : la).reduce((s, x) => s + vautIci(x, k), 0) }
  const restent = l.filter((x) => !partie(x.d)), communes = restent.filter((x) => !x.d.prive), aMoi = restent.filter((x) => x.d.prive), total = somme(l, poste), comptees = communes.length || aMoi.length
  const postes = POSTES.map((x) => ({ ...x, ici: ici.filter((y) => duPoste(y, x.k)) })).filter((x) => x.ici.length || x.k === poste).map((x) => ({ ...x, total: somme(x.ici, x.k) })).sort((x, y) => y.total - x.total)
  const vus = l.slice(0, montre), mois = [...new Set(vus.map((x) => x.d.jour.slice(0, 7)))]
  const change = (f: () => void) => { setMontre(PAGE); f() }
  const court = p ? raccourcis(todayKey(), depart.mois).find((c) => memePeriode(c.p, p))?.nom ?? nomDePeriode(p, true) : 'Tout'
  const nom = [q.trim() && `« ${q.trim()} »`, poste && posteDe(poste).nom].filter(Boolean).join(', ')
  return (
    <Sheet title={env ? env.nom : 'Toutes les dépenses'} tall onClose={onClose}>
      <div className="-mx-4 -mb-2 pt-0.5"><SearchField sansAnnuler autoFocus={depart.ecrire} value={q} onChange={(x) => change(() => setQ(x))} placeholder="Magasin, article, montant…" label="Chercher une dépense" /></div>
      <button type="button" aria-expanded={dates} aria-label={`Dates : ${p ? nomDePeriode(p) : 'tout'}`} onClick={async () => { select(); await clavierRange(); setDates(!dates) }} className={`presse flex min-h-11 max-w-full items-center gap-2 rounded-full pl-3.5 pr-3 text-sous font-semibold ${p ? 'budget-choix-on text-teinte-fonce' : 'budget-choix'}`}>
        <CalendarDays size={17} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" /><span className="min-w-0 truncate">{court}</span><ChevronDown size={16} strokeWidth={2.4} className={`shrink-0 text-brume transition-transform duration-300 ${dates ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <Etage ouvert={dates} deborde={3}><div className="pt-2.5"><ChoixPeriode value={p} mois={depart.mois} onChange={(x) => change(() => setP(x))} onFini={() => window.setTimeout(() => setDates(false), 260)} /></div></Etage>

      {lu === null && !l.length ? <div className="grid place-items-center py-12"><span className="budget-attente" role="status" aria-label="Les dépenses arrivent" /></div> : !l.length ? (
        <div className="px-3 py-9 text-center" role="status">
          <p className="text-balance text-corps font-semibold">Rien{poste ? ` en « ${posteDe(poste).nom} »` : ''}{q.trim() ? ` pour « ${q.trim()} »` : ''}{p ? ` ${enPeriode(p)}` : ''}.</p>
          {!!partout.length && (p || poste) && <div className="mx-auto mt-4 max-w-[230px]"><Btn kind="teinte" onClick={() => change(() => (select(), setP(null), setPoste(null)))}>Chercher partout</Btn></div>}
          {!partout.length && !!q.trim() && <p className="budget-dit mt-1.5">Essaie un autre mot, ou un montant.</p>}
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="min-w-0" role="status">
              <Montant signe c={total} exact={Math.abs(total) < 10000} className="block font-rond text-titre1 font-extrabold leading-tight tabular-nums" />
              <p className="budget-dit flex flex-wrap items-center gap-x-2">{comptees} dépense{comptees > 1 ? 's' : ''}{communes.length > 0 && aMoi.length > 0 && <span className="inline-flex items-center gap-1 whitespace-nowrap" aria-label={`Plus ${euroSigne(somme(aMoi, poste))} pour toi uniquement, à part`}><Lock size={13} strokeWidth={2.6} aria-hidden="true" /> + {euro(somme(aMoi, poste))}</span>}</p>
            </div>
            {communes.length > 0 && <button type="button" onClick={async () => { tap(); await clavierRange(); setExporte(true) }} className="presse flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce"><FileDown size={17} strokeWidth={2.4} aria-hidden="true" /> Exporter</button>}
          </div>
          {(postes.length > 1 || poste) && (
            <div className="no-bar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 py-0.5" role="group" aria-label="Une catégorie">
              {postes.map((x) => <button key={x.k} type="button" aria-pressed={poste === x.k} aria-label={`${x.nom}, ${euroSigne(x.total)}`} onClick={() => change(() => (select(), setPoste(poste === x.k ? null : x.k)))} className={`presse flex min-h-11 shrink-0 items-center gap-1.5 rounded-full pl-2 pr-3.5 text-sous font-bold tabular-nums ${poste === x.k ? 'budget-choix-on text-teinte-fonce' : 'budget-choix'}`}><ImagePoste poste={x.k} taille={34} />{euro(x.total, true)}</button>)}
            </div>
          )}
          {mois.map((m) => {
            const du = l.filter((x) => x.d.jour.startsWith(m))
            return (
              <section key={m} className={p && unSeulMois(p) ? 'mt-4' : 'mt-5'}>
                {/* (« Novembre » choisi : inutile de le redire) */}
                {!(p && unSeulMois(p)) && <div className="mb-2 flex items-baseline justify-between gap-3 px-1"><h3 className="font-rond text-corps font-bold">{nomDuMois(m, m.slice(0, 4) !== todayKey().slice(0, 4))}</h3>{mois.length > 1 && <span className="budget-dit tabular-nums">{euro(somme(du, poste), true)}</span>}</div>}
                <div className="budget-carte overflow-hidden">{vus.filter((x) => x.d.jour.startsWith(m)).map(({ d, article }) => ligne(d, { article, poste }))}</div>
              </section>
            )
          })}
          {l.length > vus.length && <button type="button" onClick={() => (tap(), setMontre(montre + PAGE * 2))} className="presse mt-2 min-h-12 w-full text-sous font-bold text-teinte-fonce">Voir la suite</button>}
        </>
      )}
      {lu === false && <p className="mt-4 text-center text-note text-brume">Les mois plus anciens ne sont pas arrivés. <button type="button" onClick={() => (tap(), lire())} className="presse min-h-11 px-1 font-bold text-teinte-fonce">Réessayer</button></p>}
      {exporte && <ExporterBudget b={tous} dans={dans} mois={depart.mois} p={p} filtre={nom ? { nom, garder: (tout) => enDepenses(trouver(tout).filter((x) => !poste || duPoste(x, poste)), poste) } : undefined} onClose={() => setExporte(false)} />}
    </Sheet>
  )
}
