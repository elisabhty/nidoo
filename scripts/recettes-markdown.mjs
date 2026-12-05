// Toutes les recettes de NIDOO dans un seul fichier Markdown (Elisa, 5 déc. : « extraire les recettes dans un markdown
// avec les astuces et tout ») : la fiche, les ingrédients pour 4 (ou pour un plat), les étapes avec leur feu, leurs
// minuteurs et « Le petit + Nidoo », et en tête les astuces de tous les jours et les bons réflexes pour bébé.
// Lancer depuis la racine du dépôt :  node scripts/recettes-markdown.mjs [fichier.md]
import { writeFileSync } from 'node:fs'
import { loadTs } from '../tests/loadTs.mjs'

const sortie = process.argv[2] ?? 'recettes-nidoo.md'
const { LES_RECETTES, CATEGORIES, OCCASIONS, PAYS, lignesDe } = await loadTs('src/lib/recettes.ts')
const { preparationDe, tempsDe, attentionDe, duree } = await loadTs('src/lib/etapes/index.ts')
const { astucesPour, astucesBrutes, BONS_REFLEXES_BEBE, LIBELLE_ASTUCE } = await loadTs('src/lib/etapes/astuces.ts')
const { REGIMES, OBJECTIFS } = await loadTs('src/lib/regimes.ts')

const propre = (t) => String(t).replace(/[  ]/g, ' ')
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const FEU = { 'tres-doux': 'feu très doux', doux: 'feu doux', moyen: 'feu moyen', vif: 'feu vif' }
const PENDANT = { cuit: 'Pendant la cuisson', mijote: 'Pendant que ça mijote', four: 'Pendant que c’est au four', frais: 'Pendant que c’est au frais', leve: 'Pendant que la pâte lève', repos: 'Pendant le repos' }
const GENRE = { mijote: 'ça mijote', four: 'au four', cuit: 'ça cuit', frais: 'au frais', leve: 'la pâte lève', repos: 'ça repose' }
const label = (liste, k) => liste.find((x) => x.key === k)?.label ?? k

const md = []
const avecPrep = LES_RECETTES.filter((r) => preparationDe(r.id))
const nbAstuces = avecPrep.reduce((n, r) => n + astucesPour(r.id, preparationDe(r.id).etapes).length, 0)
md.push('# NIDOO — Les recettes', '')
md.push(`${LES_RECETTES.length} recettes, dont ${avecPrep.length} avec leurs étapes, et ${nbAstuces} astuces « Le petit + Nidoo ». Exporté le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.`, '')
md.push('Les quantités sont données pour 4 personnes (pour un plat entier quand la recette se compte en parts : gâteau, quiche…). « (placard) » : sûrement déjà à la maison, pas coché d’office dans les courses.', '')

md.push('## Sommaire', '')
for (const c of [...CATEGORIES, { key: 'bebe', label: 'Pour bébé' }, { key: 'liste', label: 'Autres' }]) {
  const rs = LES_RECETTES.filter((r) => r.cat === c.key)
  if (rs.length) md.push(`- **${c.label}** (${rs.length}) : ${rs.map((r) => `${r.nom} (${r.id})`).join(' · ')}`)
}
md.push('')

md.push('## Les familles d’astuces', '')
for (const [k, v] of Object.entries(LIBELLE_ASTUCE)) md.push(`- ${v.emoji} ${v.label} (\`${k}\`)`)
md.push('', 'Dans l’appli, la famille ne s’affiche pas : chaque astuce s’appelle « Le petit + Nidoo » (ou « Sécurité » pour la prudence).', '')

md.push('## Les bons réflexes pour bébé (en tête de chaque recette bébé)', '', propre(BONS_REFLEXES_BEBE), '')

for (const c of [...CATEGORIES, { key: 'bebe', label: 'Pour bébé' }, { key: 'liste', label: 'Autres' }]) {
  const rs = LES_RECETTES.filter((r) => r.cat === c.key)
  if (!rs.length) continue
  md.push(`# ${c.label}`, '')
  for (const r of rs) {
    md.push(`## ${r.emoji} ${r.nom} — ${r.id}`, '')
    const p = preparationDe(r.id)
    const fiche = []
    if (r.pays.length) fiche.push(r.pays.map((k) => `${PAYS[k]?.drapeau ?? ''} ${PAYS[k]?.label ?? k}`.trim()).join(', '))
    fiche.push(r.mois.length === 12 ? 'toute l’année' : `de saison : ${r.mois.map((m) => MOIS[m - 1]).join(', ')}`)
    if (p) {
      const t = tempsDe(p)
      fiche.push(`${duree(p.minutes)} en tout (aux fourneaux ${duree(t.actif)}${t.genre ? `, ${GENRE[t.genre]} ${duree(t.passif)}` : ''})`, p.difficulte)
      if (p.repos) fiche.push(`repos${p.reposFacultatif ? ' (conseillé)' : ''} : ${p.repos}`)
    }
    if (r.parts) fiche.push(`${r.parts} parts`)
    if (r.age) fiche.push(`dès ${r.age} mois`)
    md.push(propre(fiche.join(' · ')), '')
    const etiquettes = [...r.regimes.map((k) => label(REGIMES, k)), ...r.objectifs.map((k) => label(OBJECTIFS, k)), ...r.occasions.map((k) => label(OCCASIONS, k))]
    if (etiquettes.length) md.push(`Étiquettes : ${etiquettes.join(', ')}`, '')
    if (r.mots?.length) md.push(`Se trouve aussi en cherchant : ${r.mots.join(', ')}`, '')
    const attention = attentionDe(r)
    if (attention) md.push(`> ⚠️ ${propre(attention)}`, '')

    const { lignes, plats } = lignesDe(r, r.parts ? 1 : 4)
    md.push(`### Ingrédients (${r.parts ? `pour ${plats > 1 ? `${plats} plats` : 'un plat'}` : 'pour 4'})`, '')
    for (const l of lignes) md.push(`- ${l.nom}${l.besoin ? ` — ${propre(l.besoin)}` : ''}${l.placard ? ' (placard)' : ''}`)
    md.push('')

    if (!p) {
      md.push('_Pas encore d’étapes._', '')
      continue
    }
    md.push('### Préparation', '')
    const astuces = astucesPour(r.id, p.etapes)
    let numero = 0
    p.etapes.forEach((e, i) => {
      numero++
      // la deuxième d'un groupe : elle (et les suivantes) se fait en même temps que la première, ou pendant qu'elle cuit
      if (p.ensemble[i] && !p.ensemble[i - 1]) {
        const a = p.attentes[i - 1]
        md.push(`   _${a ? PENDANT[a.genre] : 'En même temps'} :_`)
      }
      md.push(`${numero}. ${propre(e)}`)
      const details = []
      if (p.feux[i].length) details.push(`🔥 ${p.feux[i].map((f) => FEU[f]).join(', puis ')}`)
      if (p.attentes[i]) details.push(`⏱️ minuteur ${propre(p.attentes[i].libelle)} (${GENRE[p.attentes[i].genre]})`)
      if (details.length) md.push(`   - ${details.join(' · ')}`)
      for (const a of astuces.filter((x) => x.etape === i)) {
        const nom = a.cat === 'securite' ? '⚠️ Sécurité' : '➕ Le petit + Nidoo'
        md.push(`   - **${nom}** (${LIBELLE_ASTUCE[a.cat].label}) : ${propre(a.texte)}${a.ajouts.length ? ` — à ajouter aux courses : ${a.ajouts.join(', ')}` : ''}`)
      }
    })
    md.push('')
    // une astuce dont l'étape a disparu (ancre introuvable) : on la montre quand même, pour la relire
    const perdues = (astucesBrutes().get(r.id) ?? []).filter((b) => !astuces.some((a) => a.texte === b.texte))
    for (const b of perdues) md.push(`> Astuce sans étape (ancre « ${b.ancre} ») : ${propre(b.texte)}`, '')
  }
}

writeFileSync(sortie, md.join('\n') + '\n')
console.log(`${sortie} : ${LES_RECETTES.length} recettes, ${nbAstuces} astuces, ${md.length} lignes`)
