import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Check, Keyboard, LockKeyhole, Plus, Rows3 } from 'lucide-react'
import pays from '../lib/paysOnboarding.json'
import { select as cran } from '../lib/haptic'

export function profilInitial() {
  let code = ''
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const region = new Intl.Locale(navigator.language).region ?? ''
    code = (pays.zones as Record<string, string>)[zone] ?? (pays.codes.includes(region) ? region : '')
  } catch { /* sélection manuelle */ }
  return { prenom:'', nom:'', pays:code, annee:0 }
}

type Profil = ReturnType<typeof profilInitial>

/** Mochi qui parle : sa tête et une bulle qui s'écrit. Une seule voix pour tout le parcours.
 *  `grand` : Mochi en entier au milieu de l'écran, son appareil photo à la main, la bulle au-dessus. */
export function MochiDit({ texte, compact = false, grand = false }: { texte: string; compact?: boolean; grand?: boolean }) {
  const [n, setN] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? texte.length : 0)
  useEffect(() => {
    if (n >= texte.length) return
    const t = window.setTimeout(() => setN(v => Math.min(texte.length, v + 2)), 22)
    return () => window.clearTimeout(t)
  }, [n, texte])
  return <div className={grand ? 'pm-mochi pm-mochi-grand' : compact ? 'pm-mochi pm-compact' : 'pm-mochi'}>
    <img src={grand ? './art/mochi-photo.webp' : './art/mochi-tete.webp'} alt="" draggable={false}/>
    <p className="pm-bulle" aria-label={texte}>
      <span aria-hidden="true">{texte.slice(0, n)}</span>
      <span aria-hidden="true" className="pm-bulle-reste">{texte.slice(n)}</span>
    </p>
  </div>
}

export function ProfilJardin({profil, modifier, pseudo, nommer, continuer, invitation}: {
  profil:Profil; modifier:(p:Profil)=>void; pseudo:string; nommer:(s:string)=>void; continuer:()=>void; invitation?:string
}) {
  const options = useMemo(() => {
    const noms = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames('fr', {type:'region'}) : null
    return pays.codes.map(code=>({code, nom:noms?.of(code) ?? code})).sort((a,b)=>a.nom.localeCompare(b.nom,'fr'))
  },[])
  // prénom, nom et pays sont facultatifs : cachés derrière un lien discret, l'écran n'a qu'une question
  const [plus, deplier] = useState(() => !!(profil.prenom || profil.nom))
  const champ = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // le clavier s'ouvre tout seul sur ordinateur ; sur téléphone on laisse voir l'écran d'abord
    if (matchMedia('(hover: hover)').matches) champ.current?.focus({ preventScroll: true })
  }, [])
  return <form className="pm-ecran" onSubmit={e=>{ e.preventDefault(); if (pseudo.trim()) continuer() }}>
    <MochiDit texte={invitation || 'Coucou, moi c’est Mochi ! Je m’occupe de ta maison.'}/>
    <h1 className="pm-titre">{invitation ? 'Ton pseudo dans la maison ?' : 'Comment ta famille t’appelle ?'}</h1>
    <input ref={champ} className="pm-grand" id="ob-prenom" aria-label="Ton pseudo" autoComplete="nickname" autoCorrect="off" autoCapitalize="words"
      maxLength={32} placeholder="Lili, Tonton Jo…" required value={pseudo} enterKeyHint={plus ? 'next' : 'done'}
      onChange={e=>nommer(e.target.value)}
      onKeyDown={e=>{const n=document.getElementById('nj-prenom'); if(n && e.key==='Enter' && !e.nativeEvent.isComposing){e.preventDefault();n.focus()}}}/>
    {/* le pseudo expliqué par l'exemple : un message du fil, signé de ce qu'on tape */}
    <div className="pm-fil" aria-hidden="true">
      <span className="pm-fil-av">{(pseudo.trim()[0] ?? '?').toUpperCase()}</span>
      <div className="pm-fil-bulle"><b>{pseudo.trim() || 'Ton pseudo'}</b><small>à l’instant</small><p>Coucou la famille !</p></div>
    </div>
    <p className="pm-aide">Ton pseudo, c’est ton nom dans le fil : il signe tes messages, tes photos et tes humeurs.</p>
    {!plus ? <button type="button" className="pm-lien" onClick={()=>{deplier(true); window.setTimeout(()=>document.getElementById('nj-prenom')?.focus(),60)}}>
      <Plus size={17} strokeWidth={2.6} aria-hidden="true"/>Ajouter mon prénom et mon nom
    </button> : <div className="pm-carte">
      <div className="pm-duo">
        <label>Prénom<input className="pm-champ" id="nj-prenom" autoComplete="given-name" maxLength={50} placeholder="Facultatif" value={profil.prenom} enterKeyHint="next"
          onChange={e=>modifier({...profil,prenom:e.target.value})} onKeyDown={e=>{if(e.key==='Enter' && !e.nativeEvent.isComposing){e.preventDefault();document.getElementById('nj-nom')?.focus()}}}/></label>
        <label>Nom<input className="pm-champ" id="nj-nom" autoComplete="family-name" maxLength={60} placeholder="Facultatif" value={profil.nom} enterKeyHint="done" onChange={e=>modifier({...profil,nom:e.target.value})}/></label>
      </div>
      <label>Pays
        <select className="pm-champ" autoComplete="country" value={profil.pays} onChange={e=>modifier({...profil,pays:e.target.value})}>
          <option value="">Ne pas renseigner</option>
          {options.map(o=><option key={o.code} value={o.code}>{o.nom}</option>)}
        </select>
      </label>
      <p className="pm-prive"><LockKeyhole size={14} aria-hidden="true"/>Restent sur cet appareil.</p>
    </div>}
    <button hidden type="submit">Continuer</button>
  </form>
}

/** Avant l'anniversaire et la photo (Elisa, 12 déc.) : femme, homme, ou rien du tout. */
export function GenreJardin({ genre, choisir }: { genre?: string; choisir: (g: 'femme' | 'homme' | 'neutre') => void }) {
  const choix = [['femme', 'Une femme'], ['homme', 'Un homme'], ['neutre', 'Je préfère ne pas le dire']] as const
  return <div className="pm-ecran">
    <MochiDit texte="Pour ton personnage, dis-m’en un peu plus sur toi."/>
    <h1 className="pm-titre">Tu es…</h1>
    <div className="pm-genres" role="radiogroup" aria-label="Tu es">
      {choix.map(([cle, texte]) => <button key={cle} type="button" role="radio" aria-checked={genre === cle} onClick={() => choisir(cle)}>
        {texte}
        <span aria-hidden="true">{genre === cle && <Check size={15} strokeWidth={3}/>}</span>
      </button>)}
    </div>
    <p className="pm-aide">Ça m’aide à créer un personnage qui te ressemble.</p>
  </div>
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
  const index = Math.max(0, liste.findIndex(x => x.v === valeur))
  const [vu, voir] = useState(index)
  // se placer sur la valeur, au départ et quand elle change d'ailleurs (jour 31 en février…)
  useEffect(() => {
    const z = zone.current
    if (z && Math.round(z.scrollTop / HAUTEUR) !== index) z.scrollTo({ top: index * HAUTEUR })
    voir(index)
  }, [index])
  const poser = () => {
    const z = zone.current
    if (!z) return
    const i = Math.min(liste.length - 1, Math.max(0, Math.round(z.scrollTop / HAUTEUR)))
    if (liste[i].v !== valeur) changer(liste[i].v)
  }
  const defile = () => {
    const z = zone.current
    if (!z) return
    const i = Math.min(liste.length - 1, Math.max(0, Math.round(z.scrollTop / HAUTEUR)))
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
  return <div className="pm-roue" role="listbox" aria-label={nom} tabIndex={0} onKeyDown={clavier}
    aria-activedescendant={`pm-${nom}-${liste[vu]?.v}`}>
    <div ref={zone} className="pm-roue-zone no-bar" onScroll={defile}>
      {liste.map((x, i) => <div key={x.v} id={`pm-${nom}-${x.v}`} role="option" aria-selected={i === vu}
        className={`pm-roue-item ${i === vu ? 'actif' : ''} ${x.v === 0 ? 'vide' : ''}`} onClick={() => aller(i)}>{x.texte}</div>)}
    </div>
  </div>
}

type Naissance = { jour: number; mois: number; annee: number }

// Une alternative aux trois roues, notamment pour accéder directement à une année éloignée.
function DateAuClavier({ date, modifier }: { date: Naissance; modifier: (champ: keyof Naissance, v: number) => void }) {
  const champs = [
    { cle: 'jour', nom: 'Jour', exemple: 'JJ', auto: 'bday-day' },
    { cle: 'mois', nom: 'Mois', exemple: 'MM', auto: 'bday-month' },
    { cle: 'annee', nom: 'Année', exemple: 'AAAA', auto: 'bday-year' },
  ] as const
  return <div className="pm-date-clavier" role="group" aria-label="Date de naissance">
    {champs.map(({ cle, nom, exemple, auto }, i) => <label key={cle}>
      {nom}
      <input inputMode="numeric" autoComplete={auto} placeholder={exemple} maxLength={exemple.length}
        defaultValue={date[cle] || ''} onFocus={e => e.currentTarget.select()}
        onChange={e => {
          const champ = e.currentTarget
          champ.value = champ.value.replace(/[^0-9]/g, '')
          modifier(cle, Number(champ.value))
          if (champ.value.length === exemple.length && i < 2) {
            champ.parentElement?.nextElementSibling?.querySelector('input')?.focus()
          }
        }}/>
    </label>)}
  </div>
}

export function AnniversaireJardin({jour,mois,annee,changer,age,signe,moisLongs}: {
  jour:number; mois:number; annee:number; changer:(j:number,m:number,a:number)=>void; age:number|null; signe:string; moisLongs:string[]
}) {
  const an = new Date().getFullYear()
  const [clavier, saisir] = useState(false)
  const complet = !!(jour && mois && annee >= 1000)
  // Les trois fins de défilement peuvent arriver dans le même rendu. Chacune ne change qu'une composante.
  const date = useRef({ jour, mois, annee })
  const modifier = (champ: keyof Naissance, v: number) => {
    date.current[champ] = v
    const d = date.current
    changer(d.jour, d.mois, d.annee)
  }
  const basculer = () => {
    if (clavier) {
      if (jour > 31) modifier('jour', 0)
      if (mois > 12) modifier('mois', 0)
      if (annee > an || annee < an - 120) modifier('annee', 0)
    }
    saisir(!clavier)
  }
  const jours = useMemo(() => Array.from({length:31},(_,i)=>({v:i+1, texte:String(i+1)})), [])
  const lesMois = useMemo(() => moisLongs.map((m,i)=>({v:i+1, texte:m})), [moisLongs])
  const annees = useMemo(() => Array.from({length:121},(_,i)=>({v:an-i, texte:String(an-i)})), [an])
  return <div className="pm-ecran">
    <MochiDit texte="Je n’oublie jamais un anniversaire. Promis !"/>
    <h1 className="pm-titre">Et ton anniversaire, c’est quand ?</h1>
    {clavier ? <DateAuClavier date={{ jour, mois, annee }} modifier={modifier}/> : <div className="pm-roues">
      <Roue nom="Jour" vide="Jour" valeurs={jours} valeur={jour} changer={v=>modifier('jour', v)}/>
      <Roue nom="Mois" vide="Mois" valeurs={lesMois} valeur={mois} changer={v=>modifier('mois', v)}/>
      <Roue nom="Année" vide="Année" valeurs={annees} valeur={annee} changer={v=>modifier('annee', v)}/>
    </div>}
    <div aria-live="polite" className="pm-resultat">
      {age!==null ? <b key={signe+age}>{age} {age>1?'ans':'an'} · {signe}</b>
        : complet ? <span role="alert">Vérifie ta date de naissance.</span>
        : <span>Seuls le jour et le mois apparaissent dans l’agenda.</span>}
    </div>
    <button className="pm-lien" type="button" onClick={basculer}>
      {clavier ? <><Rows3 size={17} aria-hidden="true"/>Faire défiler les dates</> : <><Keyboard size={18} aria-hidden="true"/>Saisir au clavier</>}
    </button>
  </div>
}
