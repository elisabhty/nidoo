// Dans tous les champs, on doit pouvoir dire « j'ai fini » (Elisa, 16 déc.) : la touche du bas du clavier le dit, ou un
// « OK » juste au-dessus. Un champ sans l'un ni l'autre ferait rater ce test.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { loadTs } from './loadTs.mjs'

const { veutOk, gesteEntree } = await loadTs('src/lib/validerChamp.ts')
const champ = (o = {}) => ({ tagName: 'INPUT', type: 'text', inputMode: '', enterKeyHint: '', readOnly: false, dataset: {}, form: null, ...o })

test('un « OK » au-dessus du clavier, seulement quand le clavier n’a pas de touche pour finir', () => {
  assert.equal(veutOk(champ({ tagName: 'TEXTAREA' })), true)
  assert.equal(veutOk(champ({ tagName: 'TEXTAREA', enterKeyHint: 'done' })), false)
  assert.equal(veutOk(champ({ tagName: 'TEXTAREA', readOnly: true })), false)
  assert.equal(veutOk(champ({ tagName: 'TEXTAREA', dataset: { sansOk: '' } })), false)
  assert.equal(veutOk(champ({ inputMode: 'decimal' })), true)
  assert.equal(veutOk(champ({ inputMode: 'numeric' })), true)
  assert.equal(veutOk(champ({ type: 'tel', enterKeyHint: 'done' })), true)
  assert.equal(veutOk(champ({ enterKeyHint: 'done' })), false)
  assert.equal(veutOk(champ({ type: 'email', inputMode: 'email', enterKeyHint: 'done' })), false)
})

test('la touche du clavier fait ce qu’elle dit, sans envoyer une fiche à moitié remplie', () => {
  assert.equal(gesteEntree(champ({ enterKeyHint: 'done' })), 'ranger')
  assert.equal(gesteEntree(champ({ enterKeyHint: 'next' })), 'suite')
  for (const h of ['go', 'send', 'search', '']) assert.equal(gesteEntree(champ({ enterKeyHint: h })), null)
  // un formulaire à une seule case : elle l'envoie, comme avant ; à plusieurs (data-ok) : elle finit le champ
  assert.equal(gesteEntree(champ({ enterKeyHint: 'done', form: { dataset: {} } })), null)
  assert.equal(gesteEntree(champ({ enterKeyHint: 'done', form: { dataset: { ok: 'true' } } })), 'ranger')
  // un texte sur plusieurs lignes n'envoie jamais rien : la touche finit, ou va à la ligne
  assert.equal(gesteEntree(champ({ tagName: 'TEXTAREA', enterKeyHint: 'done', form: { dataset: {} } })), 'ranger')
  assert.equal(gesteEntree(champ({ tagName: 'TEXTAREA' })), null)
})

const fichiers = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? fichiers(p) : /\.tsx$/.test(n) ? [p] : [] })
/** La balise ouvrante entière, accolades JSX comprises. */
function balise(s, debut) {
  let prof = 0
  for (let i = debut; i < s.length; i++) {
    if (s[i] === '{') prof++
    else if (s[i] === '}') prof--
    else if (s[i] === '>' && prof === 0) return s.slice(debut, i + 1)
  }
  return s.slice(debut)
}

test('aucun champ d’une ligne sans sa touche pour finir', () => {
  const fautes = []
  let vus = 0
  for (const f of fichiers('src')) {
    const s = readFileSync(f, 'utf8')
    for (const m of s.matchAll(/^(?!\s*(?:\/\/|\*|\/\*)).*?<input\b/gm)) {
      const b = balise(s, m.index + m[0].length - 6)
      if (/type=["'](?:checkbox|radio|range|file|hidden|color|date|time)["']/.test(b)) continue
      vus++
      // (un clavier de chiffres n'a pas cette touche : il a l'« OK »)
      if (!/enterKeyHint=/.test(b) && !/inputMode="(?:numeric|decimal|tel)"/.test(b)) fautes.push(`${f}:${s.slice(0, m.index).split('\n').length}`)
    }
  }
  assert.deepEqual(fautes, [])
  assert.ok(vus > 60, `${vus} champs vus`)
})

// Les appels du pont iPhone sont simulés : on vérifie l'ordre réel des opérations et les courses de focus,
// sans prétendre mesurer la durée de l'animation système sur un téléphone physique.
const { rangerChamp, installerFermetureClavierNatif, validerChamp } = await loadTs('src/lib/validerChamp.ts')
function clavierFictif() {
  const traces = []
  const ecoutes = new Map(), rappels = new Map()
  let id = 0, ouvert = true
  const body = { matches: () => false }
  const doc = {
    activeElement: body,
    addEventListener: (nom, fn) => ecoutes.set(nom, fn),
    removeEventListener: (nom, fn) => { if (ecoutes.get(nom) === fn) ecoutes.delete(nom) },
  }
  class Texte {
    constructor(nom) { this.nom = nom; this.form = null }
    matches() { return true }
    blur() {
      traces.push('blur ' + this.nom)
      doc.activeElement = body
      ecoutes.get('focusout')?.({ target: this })
      this.apresBlur?.()
    }
    focus() { doc.activeElement = this; ecoutes.get('focusin')?.({ target: this }) }
  }
  class Bouton { type = 'submit'; disabled = false; isConnected = true }
  Object.assign(globalThis, { document: doc, HTMLElement: Texte, HTMLButtonElement: Bouton, window: {
    setTimeout(fn, ms) { rappels.set(++id, { fn, ms }); return id },
    clearTimeout(n) { rappels.delete(n) },
  } })
  const fermeture = installerFermetureClavierNatif(() => ouvert, async () => { traces.push('native hide') })
  return {
    traces, Texte, Bouton, fermeture,
    fermer: () => { ouvert = false; fermeture.nouveauCycle() },
    ouvrir: () => { ouvert = true; fermeture.nouveauCycle() },
    jouer: (ms) => { for (const [n, r] of [...rappels]) if (r.ms === ms) { rappels.delete(n); r.fn() } },
    nettoyer: () => { fermeture.retirer(); for (const k of ['document', 'HTMLElement', 'HTMLButtonElement', 'window']) delete globalThis[k] },
  }
}

test('OK ferme immédiatement le clavier du commentaire, sans attendre la sauvegarde ni un timer', () => {
  const f = clavierFictif()
  try {
    const commentaire = new f.Texte('commentaire')
    commentaire.focus()
    validerChamp(commentaire, () => f.traces.push('montrer'))
    assert.deepEqual(f.traces, ['blur commentaire', 'native hide'])
    f.jouer(0)
    assert.deepEqual(f.traces, ['blur commentaire', 'native hide'], 'pas de deuxième fermeture')
    f.fermer()
    f.ouvrir()
    commentaire.focus()
    assert.equal(rangerChamp(commentaire), true)
    assert.deepEqual(f.traces, ['blur commentaire', 'native hide', 'blur commentaire', 'native hide'])
  } finally { f.nettoyer() }
})

test('les champs qui ont leur propre Entrée bénéficient du même relais, mais Suivant garde le clavier ouvert', () => {
  const f = clavierFictif()
  try {
    const a = new f.Texte('a'), b = new f.Texte('b')
    a.focus()
    a.blur()
    b.focus()
    f.jouer(0)
    assert.deepEqual(f.traces, ['blur a'])
    assert.equal(rangerChamp(a), false, 'un ancien OK ne doit pas fermer le champ suivant')
    b.blur()
    f.jouer(0)
    assert.deepEqual(f.traces, ['blur a', 'blur b', 'native hide'])
  } finally { f.nettoyer() }
})

test('un onBlur qui ouvre immédiatement un autre champ ne déclenche pas la fermeture native', () => {
  const f = clavierFictif()
  try {
    const a = new f.Texte('a'), b = new f.Texte('b')
    a.apresBlur = () => b.focus()
    a.focus()
    rangerChamp(a)
    f.jouer(0)
    assert.deepEqual(f.traces, ['blur a'])
  } finally { f.nettoyer() }
})

test('le montant du budget se valide une fois, après la fermeture demandée et sans attente', () => {
  const f = clavierFictif()
  try {
    const c = new f.Texte('montant')
    c.form = { dataset: { okEnvoie: '' }, elements: [new f.Bouton()], requestSubmit: () => f.traces.push('submit') }
    c.focus()
    validerChamp(c, () => {})
    assert.deepEqual(f.traces, ['blur montant', 'native hide', 'submit'])
    f.jouer(0)
    assert.equal(f.traces.filter(x => x === 'native hide').length, 1)
  } finally { f.nettoyer() }
})

test('une fermeture normale annoncée par iOS annule le filet de sécurité', () => {
  const f = clavierFictif()
  try {
    const c = new f.Texte('recherche')
    c.focus()
    c.blur()
    f.fermer()
    f.jouer(0)
    assert.deepEqual(f.traces, ['blur recherche'])
  } finally { f.nettoyer() }
})
