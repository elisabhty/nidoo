// Les questions sur soi, au début du parcours : comment on t'appelle, qui tu es, quand on te fête. Une question par
// page, Mochi au milieu qui répond à ce qu'on lui dit, la réponse à portée du pouce, juste au-dessus du bouton.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Check } from 'lucide-react'
import { Mochi, Titre } from '../components/parcours'
import { select as cran } from '../lib/haptic'

export function Prenom({ nom, nommer, continuer, invitation }: { nom: string; nommer: (s: string) => void; continuer: () => void; /** la maison qui nous attend */ invitation?: string }) {
  const champ = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // le clavier s'ouvre tout seul sur ordinateur ; sur téléphone on laisse voir l'écran d'abord
    if (matchMedia('(hover: hover)').matches) champ.current?.focus({ preventScroll: true })
  }, [])
  const net = nom.trim()
  return (
    <>
      <Titre sous={invitation ?? 'Tes proches verront ce nom sur tes messages, tes photos et tes humeurs.'}>Comment ta famille t’appelle ?</Titre>
      <div className="pc-scene"><Mochi dit={net ? `Enchanté, ${net} !` : 'Coucou, moi c’est Mochi ! Et toi ?'} /></div>
      <form noValidate onSubmit={(e) => { e.preventDefault(); if (net) { champ.current?.blur(); continuer() } }}>
        <input ref={champ} id="ob-prenom" className="pc-champ" aria-label="Ton prénom ou ton surnom" autoComplete="nickname" autoCorrect="off" autoCapitalize="words" spellCheck={false}
          maxLength={32} placeholder="Lili, Tonton Jo…" required value={nom} enterKeyHint="next" onChange={(e) => nommer(e.target.value)} />
        <button hidden type="submit">Continuer</button>
      </form>
    </>
  )
}

const GENRES = [['femme', 'Une femme'], ['homme', 'Un homme'], ['neutre', 'Je préfère ne pas le dire']] as const

/** Femme, homme, ou rien du tout (Elisa, 12 et 14 déc.). Celui ou celle qu'on choisit s'avance. */
export function Genre({ prenom, genre, choisir }: { prenom: string; genre?: string; choisir: (g: 'femme' | 'homme' | 'neutre') => void }) {
  const etat = (g: 'femme' | 'homme') => (!genre || genre === 'neutre' ? undefined : genre === g ? 'choisi' : 'autre')
  return (
    <>
      <Titre sous="Pour te proposer un personnage qui te ressemble.">{prenom ? `${prenom}, tu es…` : 'Tu es…'}</Titre>
      <div className="pc-scene">
        <div className="pc-duo" aria-hidden="true">
          <i className="pc-halo" />
          <span data-etat={etat('femme')}><img src="./art/persos/f03.webp" alt="" draggable={false} /></span>
          <span data-etat={etat('homme')}><img src="./art/persos/h02.webp" alt="" draggable={false} /></span>
        </div>
      </div>
      <div className="pc-choix" role="radiogroup" aria-label="Tu es">
        {GENRES.map(([cle, texte]) => (
          <button key={cle} type="button" role="radio" aria-checked={genre === cle} onClick={() => choisir(cle)}>
            {texte}
            <span className="pc-coche" aria-hidden="true">{genre === cle && <Check />}</span>
          </button>
        ))}
      </div>
    </>
  )
}

const HAUTEUR = 44

/** Une roue façon iPhone : on fait défiler, la ligne du milieu est la valeur. 0 = rien de choisi. */
function Roue({ nom, valeurs, valeur, changer, vide }: {
  nom: string; valeurs: { v: number; texte: string }[]; valeur: number; changer: (v: number) => void; vide: string
}) {
  const liste = useMemo(() => [{ v: 0, texte: vide }, ...valeurs], [valeurs, vide])
  const zone = useRef<HTMLDivElement>(null)
  const fin = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(fin.current), [])
  const index = Math.max(0, liste.findIndex((x) => x.v === valeur))
  const [vu, voir] = useState(index)
  // se placer sur la valeur, au départ et quand elle change d'ailleurs (jour 31 en février…)
  useEffect(() => {
    const z = zone.current
    if (z && Math.round(z.scrollTop / HAUTEUR) !== index) z.scrollTo({ top: index * HAUTEUR })
    voir(index)
  }, [index])
  const ici = () => Math.min(liste.length - 1, Math.max(0, Math.round((zone.current?.scrollTop ?? 0) / HAUTEUR)))
  const poser = () => {
    const i = ici()
    if (liste[i].v !== valeur) changer(liste[i].v)
  }
  const defile = () => {
    const i = ici()
    if (i !== vu) { voir(i); cran() }
    window.clearTimeout(fin.current)
    fin.current = window.setTimeout(poser, 120)
  }
  const aller = (i: number) => zone.current?.scrollTo({ top: i * HAUTEUR, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  const clavier = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      aller(Math.min(liste.length - 1, Math.max(0, vu + (e.key === 'ArrowDown' ? 1 : -1))))
    }
  }
  return (
    <div className="pc-roue" role="listbox" aria-label={nom} tabIndex={0} onKeyDown={clavier} aria-activedescendant={`pc-${nom}-${liste[vu]?.v}`}>
      <div ref={zone} className="pc-roue-zone" onScroll={defile}>
        {liste.map((x, i) => (
          <div key={x.v} id={`pc-${nom}-${x.v}`} role="option" aria-selected={i === vu} className={`pc-roue-item ${i === vu ? 'actif' : ''} ${x.v === 0 ? 'vide' : ''}`} onClick={() => aller(i)}>{x.texte}</div>
        ))}
      </div>
    </div>
  )
}

export type Naissance = { jour: number; mois: number; annee: number }

const CHAMPS = [
  { cle: 'jour', nom: 'Jour', exemple: 'JJ', auto: 'bday-day' },
  { cle: 'mois', nom: 'Mois', exemple: 'MM', auto: 'bday-month' },
  { cle: 'annee', nom: 'Année', exemple: 'AAAA', auto: 'bday-year' },
] as const

/** L'anniversaire. Dans l'appli de l'iPhone, le jour et le mois suffisent (on ne demande pas l'année) ; sur le site,
 *  l'année aide à proposer un personnage de son âge, et n'en sort pas. `clavier` : écrire la date plutôt que la faire
 *  défiler. */
export function Anniversaire({ date, changer, avecAnnee, clavier, mots, sous, alerte }: {
  date: Naissance; changer: (d: Naissance) => void; avecAnnee: boolean; clavier: boolean
  /** ce que Mochi en dit */ mots: string; sous?: string
  alerte?: string
}) {
  const an = new Date().getFullYear()
  // les fins de défilement peuvent arriver dans le même rendu : chacune ne change que sa part de la date
  const ici = useRef(date)
  const modifier = (champ: keyof Naissance, v: number) => {
    const d = { ...ici.current, [champ]: v }
    // le 31 février n'existe pas : on garde le dernier jour du mois
    const max = d.mois ? new Date(2024, d.mois, 0).getDate() : 31
    if (!clavier && d.jour > max) d.jour = max
    ici.current = d
    changer(d)
  }
  useEffect(() => { ici.current = date }, [date])
  const jours = useMemo(() => Array.from({ length: 31 }, (_, i) => ({ v: i + 1, texte: String(i + 1) })), [])
  const lesMois = useMemo(() => MOIS.map((m, i) => ({ v: i + 1, texte: m })), [])
  const annees = useMemo(() => Array.from({ length: 121 }, (_, i) => ({ v: an - i, texte: String(an - i) })), [an])
  return (
    <>
      <Titre sous={avecAnnee ? 'Seuls le jour et le mois apparaîtront dans l’agenda de la maison.' : 'Le jour et le mois suffisent pour ajouter ton anniversaire à l’agenda.'}>C’est quand, ton anniversaire ?</Titre>
      <div className="pc-scene"><Mochi image="mochi-gateau" dit={mots} sous={sous} taille={250} bougeAvec={sous} /></div>
      {alerte && <p role="alert" className="pc-alerte">{alerte}</p>}
      {clavier ? (
        <div className="pc-date" role="group" aria-label="Date de naissance" data-annee={avecAnnee || undefined}>
          {CHAMPS.filter((c) => avecAnnee || c.cle !== 'annee').map(({ cle, nom, exemple, auto }) => (
            <label key={cle}>
              {nom}
              <input className="pc-champ" inputMode="numeric" autoComplete={auto} placeholder={exemple} maxLength={exemple.length} defaultValue={date[cle] || ''} onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => {
                  const champ = e.currentTarget
                  champ.value = champ.value.replace(/[^0-9]/g, '')
                  modifier(cle, Number(champ.value))
                  if (champ.value.length === exemple.length) champ.parentElement?.nextElementSibling?.querySelector('input')?.focus()
                }} />
            </label>
          ))}
        </div>
      ) : (
        <div className="pc-roues" data-annee={avecAnnee || undefined}>
          <Roue nom="Jour" vide="Jour" valeurs={jours} valeur={date.jour} changer={(v) => modifier('jour', v)} />
          <Roue nom="Mois" vide="Mois" valeurs={lesMois} valeur={date.mois} changer={(v) => modifier('mois', v)} />
          {avecAnnee && <Roue nom="Année" vide="Année" valeurs={annees} valeur={date.annee} changer={(v) => modifier('annee', v)} />}
        </div>
      )}
    </>
  )
}

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
