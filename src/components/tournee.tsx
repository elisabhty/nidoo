import { useState } from 'react'
import { ChevronLeft, ChevronRight, MessageCircle, Plus, X } from 'lucide-react'
import { useLangue } from '../langues'
import { useHome } from '../lib/store'
import { lireTournee, pageTournee, tournee } from '../lib/tournee'
import { Sondage } from '../screens/Moments'
import { Avatar, Btn, Sheet, clavierRange } from './ui'
import { allerALaPublication } from '../lib/demandes'
import { tap } from '../lib/haptic'
import { surEcran } from './surEcran'
import './tournee.css'

const textes = [
  ['Propose quelques options. Chacun choisit dans le fil et tu vois les quantités à préparer.', 'Ajouter un choix', 'Partager dans le fil familial', 'Proposition', 'Retirer', 'Propose des choix différents.', 'Publié dans le fil familial', 'Nouvelle demande', 'Petit-déj, repas, goûter ou boissons'],
  ['Offer a few options. Everyone picks one in the feed and you see how many to prepare.', 'Add an option', 'Share in the family feed', 'Option', 'Remove', 'Use different options.', 'Shared in the family feed', 'New request', 'Breakfast, meals, snacks or drinks'],
  ['Propón varias opciones. Cada persona elige una en el muro y verás cuánto preparar.', 'Añadir opción', 'Compartir en el muro familiar', 'Opción', 'Quitar', 'Usa opciones diferentes.', 'Publicado en el muro familiar', 'Nueva pregunta', 'Desayuno, comida, merienda o bebidas'],
  ['Sugere algumas opções. Cada pessoa escolhe uma no mural e vês quanto preparar.', 'Adicionar opção', 'Partilhar no mural da família', 'Opção', 'Retirar', 'Usa opções diferentes.', 'Publicado no mural da família', 'Novo pedido', 'Pequeno-almoço, refeição, lanche ou bebidas'],
  ['Proponi alcune opzioni. Ognuno ne sceglie una in bacheca e tu vedi quanto preparare.', 'Aggiungi opzione', 'Condividi nella bacheca di famiglia', 'Opzione', 'Rimuovi', 'Usa opzioni diverse.', 'Pubblicato in bacheca', 'Nuova richiesta', 'Colazione, pasti, merenda o bevande'],
  ['Schlag etwas vor. Alle wählen im Familienfeed jeweils eine Option aus und du siehst die Mengen.', 'Option hinzufügen', 'Im Familienfeed teilen', 'Option', 'Entfernen', 'Wähle unterschiedliche Optionen.', 'Im Familienfeed geteilt', 'Neue Anfrage', 'Frühstück, Essen, Snacks oder Getränke'],
]

export function Tournee() {
  const { state, run } = useHome()
  const lang = useLangue()
  const { titre, types, i } = tournee(lang)
  const [explication, ajouter, publier, option, retirer, doublon, fait, nouveau, detail] = textes[i]
  const [vue, ouvrir] = useState<'liste'|'creer'|null>(null)
  const [k, categorie] = useState(0)
  const [demandeId, choisirDemande] = useState<string | null>(null)
  const [brouillons, garder] = useState<Record<number,string[]>>({})
  const champs = brouillons[k] ?? types[k].choix
  const modifier = (valeurs: string[]) => garder(b => ({ ...b, [k]: valeurs }))
  const [envoi, attendre] = useState(false)
  const recents = state.moments.filter(m => m.poll_options?.length && !m.deleted_at && !m.reply_to && !m.hors_fil && lireTournee(m.body,lang))
    .sort((a,b) => Date.parse(b.created_at)-Date.parse(a.created_at))
  const { index, actuelle, recente, ancienne } = pageTournee(recents, demandeId)
  const typeActuel = actuelle ? lireTournee(actuelle.body, lang) : null
  const auteur = actuelle && state.members.find(m => m.id === actuelle.member_id)
  const choix = champs.map(c => c.trim()).filter(Boolean)
  const uniques = new Set(choix.map(c => c.normalize().toLocaleLowerCase(lang))).size === choix.length
  const demo = types[k].choix.map(c => c.split(' ')[0])
  function changer(n: number) {
    categorie(n)
  }
  async function partager() {
    if (envoi || choix.length < 2 || !uniques) return
    attendre(true)
    await clavierRange()
    const ok = await run(api => api.postMoment(state.family.id, state.me.id, { body: types[k].question, pollOptions: choix }), fait)
    attendre(false)
    if (ok) { garder({}); changer(0); ouvrir(null) }
  }
  return <>
    <button className="presse mt-3 flex w-full items-center gap-3 rounded-[20px] bg-teinte-doux px-4 py-3 text-left text-teinte-fonce" onClick={() => { choisirDemande(null); ouvrir(recents.length ? 'liste':'creer') }}>
      <span aria-hidden="true" className="text-[26px]">🍽️</span>
      <span className="min-w-0 flex-1"><strong className="block text-corps">{titre}</strong><span className="block text-note">{detail}</span></span>
      <ChevronRight size={18} aria-hidden />
    </button>
    {vue && surEcran(<Sheet title={titre} onClose={() => { if (!envoi) ouvrir(null) }}
      retour={vue === 'creer' && recents.length ? () => { if (!envoi) ouvrir('liste') } : undefined}
      footer={vue === 'liste' ? <Btn onClick={() => ouvrir('creer')}><Plus size={18}/>{nouveau}</Btn> :
        <Btn disabled={envoi || !uniques || choix.length < 2} onClick={() => void partager()}>{envoi ? '…' : publier}</Btn>}>
      {vue === 'liste' ? actuelle && typeActuel ? <section className="rounded-[22px] bg-carte p-3.5">
        <div className="mb-3 grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-1">
          <button type="button" aria-label="Demande plus récente" disabled={!recente} onClick={() => { if (recente) { tap(); choisirDemande(recente.id) } }} className="presse grid size-11 place-items-center rounded-full bg-teinte-doux text-teinte-fonce disabled:opacity-30"><ChevronLeft size={22} strokeWidth={2.5} aria-hidden /></button>
          <div className="min-w-0 text-center" aria-live="polite">
            <h3 className="flex items-center justify-center gap-1.5 font-rond text-titre3 text-encre"><span aria-hidden="true">{typeActuel.icone}</span><span className="min-w-0 wrap-break-word">{typeActuel.nom}</span></h3>
            {recents.length > 1 && <span className="text-mini tabular-nums text-brume">{index + 1} / {recents.length}</span>}
          </div>
          <button type="button" aria-label="Demande plus ancienne" disabled={!ancienne} onClick={() => { if (ancienne) { tap(); choisirDemande(ancienne.id) } }} className="presse grid size-11 place-items-center rounded-full bg-teinte-doux text-teinte-fonce disabled:opacity-30"><ChevronRight size={22} strokeWidth={2.5} aria-hidden /></button>
        </div>
        <div className="mb-3 flex items-center gap-2 rounded-[14px] bg-remplissage px-2.5 py-2">
          {auteur && <Avatar m={auteur} size={29} />}
          <div className="min-w-0 flex-1">
            {auteur && <p className="truncate text-sous font-semibold text-encre">{auteur.display_name}</p>}
            <time className="block text-mini text-brume" dateTime={actuelle.created_at}>{new Date(actuelle.created_at).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short'})}</time>
          </div>
        </div>
        <Sondage key={actuelle.id} mo={actuelle} mine={false} pleine sansQuestion />
        <button type="button" onClick={() => { tap(); ouvrir(null); allerALaPublication(actuelle.id) }} className="presse mt-3 flex min-h-11 w-full items-center gap-2 border-t border-teinte/12 pt-2 text-left text-note font-bold text-teinte-fonce"><MessageCircle size={17} strokeWidth={2.3} aria-hidden /><span className="flex-1">Voir dans le fil</span><ChevronRight size={17} strokeWidth={2.5} aria-hidden /></button>
      </section> : <p className="rounded-[20px] bg-carte p-4 text-center text-sous text-brume">Aucune demande pour le moment.</p> : <fieldset disabled={envoi} className="min-w-0 space-y-3">
        <div className="tournee-demo" key={k} aria-hidden="true">
          <div className="space-y-1">{['Mia','Sam','Noa'].map((nom,j) => <span key={nom}><b>{demo[j%2]}</b>{nom}</span>)}</div>
          <strong className="text-2xl">→</strong>
          <aside className="space-y-1"><span>2 × <b>{demo[0]}</b></span><span>1 × <b>{demo[1]}</b></span></aside>
        </div>
        <p className="text-center text-sous text-encre">{explication}</p>
        <div className="grid grid-cols-2 gap-2">{types.map((t,n) => <button type="button" key={n} aria-pressed={k===n} onClick={() => { if(k!==n) changer(n) }}
          className={'min-h-12 rounded-[16px] px-1 text-sous font-bold '+(k===n?'bg-teinte text-white':'bg-remplissage text-encre')}>{t.icone} {t.nom}</button>)}</div>
        <div className="space-y-2">{champs.map((c,j) => <div key={j} className="flex items-center rounded-[16px] bg-carte px-3">
          <input enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur() }} className="min-h-12 min-w-0 flex-1 bg-transparent text-[16px] text-encre" value={c} placeholder={option+' '+(j+1)} aria-label={option+' '+(j+1)} maxLength={80}
            onChange={e => modifier(champs.map((v,n) => j===n ? e.target.value : v))}/>
          {champs.length>2 && <button className="grid size-11 place-items-center text-brume" aria-label={retirer+' '+(c || j+1)} onClick={() => modifier(champs.filter((_,n) => n!==j))}><X size={17}/></button>}
        </div>)}</div>
        {!uniques && <p role="alert" className="text-sous text-encre">{doublon}</p>}
        {champs.length<6 && <button className="flex min-h-11 items-center gap-1 text-sous font-bold text-teinte-fonce" onClick={() => modifier([...champs,''])}><Plus size={17}/>{ajouter}</button>}
      </fieldset>}
    </Sheet>)}
  </>
}
