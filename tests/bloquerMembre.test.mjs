import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
const lire = (p) => readFileSync(p, 'utf8')
const SQL = lire('supabase/migrations/20261227231500_retirer_et_bloquer.sql')
const PAGE = lire('src/screens/Family.tsx')

// (Elisa, 27 déc. : « pouvoir retirer et bloquer aussi ! ») ; la base elle-même : supabase/tests/retirer_et_bloquer_smoke.sql
test('retirer et bloquer : seulement ceux qui répondent aux demandes, jamais la personne qui a créé la maison', () => {
  // la base refuse avant de toucher à quoi que ce soit
  const refus = ['MEMBRE_INCONNU', 'PAS_RESPONSABLE', 'BLOCAGE_SANS_COMPTE', 'UTILISE_QUITTER', 'BLOCAGE_CREATEUR'].map((k) => SQL.indexOf(`'${k}'`))
  assert.ok(refus.every((i) => i > 0 && i < SQL.indexOf('insert into public.personnes_bloquees')))
  assert.ok(SQL.indexOf('insert into public.personnes_bloquees') < SQL.indexOf('delete from public.members'), 'bloquée avant d’être retirée')
  assert.match(SQL, /private\.empreintes\(m\.user_id\)/, 'un nouveau compte ne suffit pas')
  assert.match(SQL, /revoke execute on function public\.retirer_et_bloquer\(uuid, boolean\) from public, anon/)
  // l'écran ne le propose que là où la base l'accepte
  assert.match(PAGE, /reponds && m\.user_id !== family\.created_by \? \[\{ label: 'Retirer et bloquer', destructive: true \}\]/)
  // et chaque refus se dit en français
  for (const k of ['BLOCAGE_SANS_COMPTE', 'BLOCAGE_CREATEUR']) assert.match(lire('src/lib/util.ts'), new RegExp(`${k}: '`))
})

test('ses habitudes gardées pour elle : la même phrase que s’il n’y en a pas', () => {
  const s = lire('src/components/habitudes.tsx')
  // on ne dit à personne qu'il y en a ; la base, elle, n'en dit rien non plus à qui ne gère pas ce profil
  assert.match(s, /if \(!l\.length && !gere\) return \([\s\S]{0,700}n’a rien partagé pour l’instant/)
  assert.ok(s.indexOf('if (!l.length && !gere) return') < s.indexOf('if (cachees) return'))
})
