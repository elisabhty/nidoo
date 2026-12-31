import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { locale } from '../langues/parole'
import { moodOf } from '../lib/data'
import { decalerMois, grilleDuMois, isoJour, moisDe } from '../lib/moisGrille'
import { premierJour, septJours } from '../lib/semainePays'
import { useHome } from '../lib/store'
import type { HumeurPrivee } from '../lib/types'
import { isToday, plusJours, todayKey } from '../lib/util'
import { Smiley } from './Smiley'
import { Btn, confirmer, Sheet } from './ui'

const midi = (j: string) => new Date(j + 'T12:00:00')
const premierDuMois = (j: string, delta = 0) => {
  const { a, m } = decalerMois(moisDe(j), delta)
  return isoJour(a, m, 1)
}

export function MesHumeurs({ jour, retour, onClose, choix }: {
  jour: string; retour: () => void; onClose: () => void
  choix: (h: string | null, changer: (h: string | null) => void, attente: boolean) => ReactNode
}) {
  const { api, state: { me } } = useHome()
  const [date, selection] = useState(jour)
  const [cal, calendrier] = useState<string | null>(null)
  const debut = cal ?? premierDuMois(date)
  const fin = premierDuMois(debut, 1)
  const [lecture, lire] = useState<{ debut: string; lignes: HumeurPrivee[] | null }>()
  const [essai, relire] = useState(0)
  const [edition, modifier] = useState<{ humeur: string | null; note: string } | null>(null)
  const [attente, patienter] = useState(false)
  const [erreur, signaler] = useState(false)
  const doigt = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => {
    let actif = true
    lire(undefined)
    void api.mesHumeurs(me.id, debut, fin).then(
      lignes => actif && lire({ debut, lignes }),
      () => actif && lire({ debut, lignes: null }),
    )
    return () => { actif = false }
  }, [api, me.id, debut, fin, essai])

  const lignes = lecture?.debut === debut ? lecture.lignes : undefined
  const parJour = new Map(lignes?.map(x => [x.jour, x]))
  // L’humeur publique du jour reste la référence, même après un partage depuis une ancienne version.
  if (me.mood && isToday(me.mood_at)) parJour.set(jour, { jour, humeur: me.mood, note: me.mood_note })
  else parJour.delete(jour)
  const entree = parJour.get(date)
  const humeur = moodOf(entree?.humeur ?? null)
  const premier = premierJour()
  const { a, m } = moisDe(debut)
  const grille = grilleDuMois(a, m, premier)
  const format = new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const aller = (j: string) => {
    if (j > jour || attente) return
    calendrier(null)
    selection(j)
    signaler(false)
  }
  const avancer = (n: number) => {
    if (cal) {
      const mois = premierDuMois(cal, n)
      if (mois <= jour) calendrier(mois)
    } else aller(todayKey(plusJours(midi(date), n)))
  }
  const garder = async (supprimer = false) => {
    if (attente || date >= jour || (!supprimer && !edition?.humeur)) return
    if (supprimer && !await confirmer({ title: 'Effacer cette humeur ?', message: format.format(midi(date)), confirm: 'Effacer', destructive: true })) return
    const h = supprimer ? null : edition!.humeur
    const note = supprimer ? null : edition!.note.trim() || null
    patienter(true)
    signaler(false)
    try {
      await api.humeurPassee(me.id, date, h, note)
      const reste = (lignes ?? []).filter(x => x.jour !== date)
      if (h) reste.push({ jour: date, humeur: h, note })
      lire({ debut, lignes: reste })
      modifier(null)
    } catch { signaler(true) } finally { patienter(false) }
  }
  const fleche = 'presse grid size-11 shrink-0 place-items-center rounded-full bg-carte text-teinte-fonce disabled:opacity-30'
  const souci = erreur && <p role="alert" className="mt-3 text-center text-note text-encre">Enregistrement impossible. Réessaie.</p>
  return <Sheet title="Mes humeurs" onClose={onClose} retour={edition ? () => { if (!attente) { modifier(null); signaler(false) } } : retour}>
    {edition ? <>
      <p className="text-center font-bold text-encre">{format.format(midi(date))}</p>
      <p className="mt-1 text-center text-note text-brume">Cette humeur restera privée.</p>
      {choix(edition.humeur, h => modifier({ ...edition, humeur: h }), attente)}
      <input enterKeyHint="done" className="champ mt-4 bg-carte!" maxLength={80} placeholder="Un petit mot" aria-label="Un petit mot" disabled={attente} value={edition.note} onChange={e => modifier({ ...edition, note: e.target.value })}/>
      {souci}
      <Btn className="mt-4" onClick={() => void garder()} disabled={attente || !edition.humeur}>Enregistrer</Btn>
    </> : <div onTouchStart={ev => {
      const t = ev.touches[0]
      doigt.current = ev.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
    }} onTouchEnd={ev => {
      if (!doigt.current) return
      const t = ev.changedTouches[0], dx = t.clientX - doigt.current.x, dy = t.clientY - doigt.current.y
      doigt.current = null
      if (Math.abs(dx) > Math.max(65, Math.abs(dy) * 2)) avancer(dx > 0 ? -1 : 1)
    }}>
      <div className="flex items-center justify-between gap-1">
        <button className={fleche} disabled={attente} onClick={() => avancer(-1)} aria-label={cal ? 'Mois précédent' : 'Jour précédent'}><ChevronLeft size={20}/></button>
        <button className="presse flex min-h-12 flex-col items-center text-note font-bold text-encre" disabled={attente} aria-expanded={!!cal} onClick={() => calendrier(cal ? null : debut)}>
          <span className="flex items-center gap-1 text-teinte-fonce"><CalendarDays size={16}/>{cal ? 'Calendrier' : date === jour ? 'Aujourd’hui' : 'Choisir une date'}</span>
          <span aria-live="polite">{cal ? midi(cal).toLocaleDateString(locale(), { month: 'long', year: 'numeric' }) : format.format(midi(date))}</span>
        </button>
        <button className={fleche} disabled={attente || (cal ? fin > jour : date >= jour)} onClick={() => avancer(1)} aria-label={cal ? 'Mois suivant' : 'Jour suivant'}><ChevronRight size={20}/></button>
      </div>
      {(cal || date !== jour) && <button disabled={attente} className="presse mx-auto block min-h-11 text-note font-bold text-teinte-fonce" onClick={() => aller(jour)}>Revenir à aujourd’hui</button>}
      {lignes === undefined ? <p role="status" className="py-12 text-center text-brume">Chargement…</p> : lignes === null ?
        <Btn className="mt-5" kind="teinte" onClick={() => relire(essai + 1)}>Chargement impossible. Réessayer</Btn> : cal ?
        <div className="mt-2 grid grid-cols-7 rounded-groupe bg-carte p-2 text-center text-note">
          {septJours(premier).map(n => <span className="py-2 text-legende text-brume" key={n}>{new Date(2026, 0, 4+n).toLocaleDateString(locale(), { weekday: 'short' })}</span>)}
          {grille.map((j,i) => {
            if (!j) return i < 7 ? <span key={i}/> : null
            const md = moodOf(parJour.get(j)?.humeur ?? null)
            return <button key={j} className={`presse flex min-h-14 flex-col items-center gap-1 rounded-2xl py-1 text-encre disabled:opacity-30 ${date === j ? 'bg-teinte-doux font-bold ring-1 ring-teinte' : ''}`}
              aria-label={format.format(midi(j)) + (md ? ', ' + md.label : '')} aria-pressed={j === date} onClick={() => aller(j)} disabled={j > jour}>
              {Number(j.slice(-2))}{md && <Smiley mood={md.key} size={22}/>}
            </button>
          })}
        </div> : <>
          <div className="mt-4 flex flex-col items-center rounded-groupe bg-carte px-4 py-6 text-center">
            {humeur ? <>
              <div className="grid size-24 place-items-center rounded-full" style={{ backgroundColor: humeur.color + '20' }}><Smiley mood={humeur.key} size={70}/></div>
              <h3 className="mt-3 text-titre3 font-bold text-encre">{humeur.label}</h3>
              {entree?.note && <p translate="no" className="mt-3 max-w-full wrap-break-word rounded-2xl bg-teinte-doux px-4 py-3 text-corps text-encre">« {entree.note} »</p>}
            </> : <p className="text-sous text-brume">{date === jour ? 'Pas encore d’humeur aujourd’hui' : 'Aucune humeur notée ce jour-là.'}</p>}
          </div>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button disabled={attente} className="presse flex min-h-12 items-center gap-2 rounded-full bg-teinte-doux px-5 text-note font-bold text-teinte-fonce" onClick={() => {
              signaler(false)
              if (date === jour) retour()
              else modifier({ humeur: entree?.humeur ?? null, note: entree?.note ?? '' })
            }}>{humeur ? <Pencil size={16}/> : <Plus size={16}/>}{humeur ? 'Modifier mon humeur' : 'Noter mon humeur'}</button>
            {date !== jour && entree && <button className={fleche} disabled={attente} onClick={() => void garder(true)} aria-label="Effacer l’humeur"><Trash2 size={17}/></button>}
          </div>
          {souci}
        </>}
      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-legende text-brume"><Lock size={13}/>Ton historique est privé.</p>
    </div>}
  </Sheet>
}
