import { useMemo, useState } from 'react'
import { ChevronDown, LockKeyhole } from 'lucide-react'
import pays from '../lib/paysOnboarding.json'
import { PandaJardin } from './IntroFamille'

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

export function ProfilJardin({profil, modifier, pseudo, nommer, continuer, invitation}: {
  profil:Profil; modifier:(p:Profil)=>void; pseudo:string; nommer:(s:string)=>void; continuer:()=>void; invitation?:string
}) {
  const options = useMemo(() => {
    const noms = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames('fr', {type:'region'}) : null
    return pays.codes.map(code=>({code, nom:noms?.of(code) ?? code})).sort((a,b)=>a.nom.localeCompare(b.nom,'fr'))
  },[])
  // prénom, nom et pays sont facultatifs : repliés, pour que l'étape n'ait qu'un champ à remplir
  const [plus, deplier] = useState(() => !!(profil.prenom || profil.nom))
  const nomPays = options.find(o=>o.code===profil.pays)?.nom
  return <form className="nj-profil" onSubmit={e=>{ e.preventDefault(); if (pseudo.trim()) continuer() }}>
    <div className="nj-famille" aria-hidden="true">
      {['gf1','gi1','f03'].map(id=><img key={id} src={`./art/persos/${id}.webp`} alt=""/>)}
      <img src="./art/stickers/coeurs.webp" alt=""/>
    </div>
    <h1 className="ob-titre">{invitation ? 'Bienvenue !' : 'On fait connaissance ?'}</h1>
    <p className="ob-sous mt-2 text-center">{invitation || 'Tes proches verront ton pseudo dans la maison.'}</p>
    <label htmlFor="ob-prenom">Ton pseudo</label>
    <input className="ob-champ" id="ob-prenom" autoComplete="nickname" autoCorrect="off" maxLength={32} placeholder="Ex. Lili, Tonton Jo…" required value={pseudo} enterKeyHint="next"
      onChange={e=>nommer(e.target.value)} onKeyDown={e=>{const n=document.getElementById('nj-prenom'); if(n && e.key==='Enter' && !e.nativeEvent.isComposing){e.preventDefault();n.focus()}}}/>
    {!plus ? <button type="button" className="nj-plus" aria-expanded={false} onClick={()=>{deplier(true); window.setTimeout(()=>document.getElementById('nj-prenom')?.focus(),60)}}>
      <span>Prénom, nom{nomPays ? ` · ${nomPays}` : ', pays'}<small>Facultatif · reste sur cet appareil</small></span>
      <ChevronDown size={20} strokeWidth={2.4} aria-hidden="true"/>
    </button> : <>
      <div className="nj-duo">
        <label>Prénom<input className="ob-champ" id="nj-prenom" autoComplete="given-name" maxLength={50} placeholder="Facultatif" value={profil.prenom} enterKeyHint="next"
          onChange={e=>modifier({...profil,prenom:e.target.value})} onKeyDown={e=>{if(e.key==='Enter' && !e.nativeEvent.isComposing){e.preventDefault();document.getElementById('nj-nom')?.focus()}}}/></label>
        <label>Nom<input className="ob-champ" id="nj-nom" autoComplete="family-name" maxLength={60} placeholder="Facultatif" value={profil.nom} enterKeyHint="done" onChange={e=>modifier({...profil,nom:e.target.value})}/></label>
      </div>
      <label>Pays
        <select className="ob-champ" autoComplete="country" value={profil.pays} onChange={e=>modifier({...profil,pays:e.target.value})}>
          <option value="">Ne pas renseigner</option>
          {options.map(o=><option key={o.code} value={o.code}>{o.nom}</option>)}
        </select>
      </label>
      <p className="nj-prive"><LockKeyhole size={16}/>Ton prénom, ton nom et ton pays restent sur cet appareil.</p>
    </>}
    <button hidden type="submit">Continuer</button>
  </form>
}

export function AnniversaireJardin({jour,mois,annee,changer,age,signe,moisLongs}: {
  jour:number; mois:number; annee:number; changer:(j:number,m:number,a:number)=>void; age:number|null; signe:string; moisLongs:string[]
}) {
  const an = new Date().getFullYear()
  const complet = !!(jour && mois && annee)
  return <div className="nj-anniv">
    <PandaJardin anniversaire/>
    <h1 className="ob-titre">Ta date de naissance ?</h1>
    <p className="ob-sous mt-2">Ton anniversaire rejoindra l’agenda familial, sans ton année de naissance.</p>
    <div className="nj-date">
      <label>Jour<select className="ob-champ" autoComplete="bday-day" value={jour} onChange={e=>changer(+e.target.value,mois,annee)}>
        <option value={0}>JJ</option>{Array.from({length:31},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}
      </select></label>
      <label>Mois<select className="ob-champ" autoComplete="bday-month" value={mois} onChange={e=>changer(jour,+e.target.value,annee)}>
        <option value={0}>Mois</option>{moisLongs.map((m,i)=><option key={m} value={i+1}>{m}</option>)}
      </select></label>
      <label>Année<select className="ob-champ" autoComplete="bday-year" value={annee} onChange={e=>changer(jour,mois,+e.target.value)}>
        <option value={0}>AAAA</option>{Array.from({length:121},(_,i)=><option key={i} value={an-i}>{an-i}</option>)}
      </select></label>
    </div>
    <div aria-live="polite" className="nj-result">
      {age!==null ? <b key={signe+age}>{age} {age>1?'ans':'an'} · {signe}</b> : complet ? <span role="alert">Vérifie la date. Elle doit exister et ne pas être dans le futur.</span> : 'Ton âge et ton signe apparaîtront ici.'}
    </div>
  </div>
}
