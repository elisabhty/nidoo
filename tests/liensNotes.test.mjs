import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { lireNotes, lienDuLieu, ficheDe } = await loadTs('src/lib/liensNotes.ts')
const { routeEvenement } = await loadTs('src/lib/allerEvenement.ts')
const { lieuSousTitre, lieuDansListe, villeDe } = await loadTs('src/lib/lieuEvenement.ts')

const MAPS = 'https://maps.app.goo.gl/s8ZZuoNsVtP6Ktbm9?g_st=ic'
const ecole = { id: 'e1', family_id: 'f', nom: 'École', adresse: '3 rue des Écoles, Annecy', lat: 45.9, lon: 6.1, rayon_m: 150, created_at: '' }

test('un lien seul sur sa ligne quitte le texte et devient un bouton', () => {
  const n = lireNotes(MAPS)
  assert.deepEqual(n.morceaux, [])
  assert.equal(n.texte, '')
  assert.deepEqual(n.seuls, [{ genre: 'carte', url: MAPS, nom: 'Google Maps' }])
  assert.equal(n.carte, n.seuls[0])
  const deux = lireNotes(`Orchestre, rang F\n\n${MAPS}\n\nhttps://www.fnacspectacles.com/place/12?x=1\nN’oublie pas les gants`)
  assert.equal(deux.texte, 'Orchestre, rang F\n\nN’oublie pas les gants')
  assert.deepEqual(deux.seuls.map((l) => l.nom), ['Google Maps', 'fnacspectacles.com'])
  assert.equal(deux.seuls[1].url, 'https://www.fnacspectacles.com/place/12?x=1')
})

test('au milieu d’une phrase, il y reste sous un nom court', () => {
  const n = lireNotes('Billets sur https://www.gulli-parc.com/reserver/123, à imprimer.')
  assert.equal(n.texte, 'Billets sur gulli-parc.com, à imprimer.')
  assert.deepEqual(n.seuls, [])
  assert.deepEqual(n.morceaux[1], { genre: 'site', url: 'https://www.gulli-parc.com/reserver/123', nom: 'gulli-parc.com' })
  assert.equal(lireNotes(`C’est là : ${MAPS}`).carte.url, MAPS)
  assert.equal(lireNotes('https://maps.apple.com/?q=Annecy').carte.nom, 'Plans')
})

test('les numéros et les e-mails aussi, pas les numéros de billet', () => {
  const n = lireNotes('Appeler au 01 60 89 12 34 ou +33 6 12 34 56 78, ou lea.martin@exemple.fr')
  assert.deepEqual(n.morceaux.filter((m) => typeof m !== 'string').map((m) => m.url), ['tel:0160891234', 'tel:+33612345678', 'mailto:lea.martin@exemple.fr'])
  assert.deepEqual(lireNotes('06 12 34 56 78').seuls, [{ genre: 'tel', url: 'tel:0612345678', nom: '06 12 34 56 78' }])
  for (const t of ['Billet 012345678901234', 'Dossier 1 06 12 34 56 78 90', 'À partir de 19h30. Chacun apporte un plat.', 'Du 18/12/2026 au 19/12/2026', '']) {
    const x = lireNotes(t)
    assert.equal(x.texte, t)
    assert.equal(x.morceaux.some((m) => typeof m !== 'string'), false, t)
  }
  assert.deepEqual(lireNotes(null), { morceaux: [], seuls: [], carte: null, texte: '' })
})

test('où mène un événement', () => {
  // l'adresse, avec la fiche Google Maps gardée dans les notes
  assert.deepEqual(routeEvenement({ lieu: 'Gulli Parc Carré Sénart', description: MAPS }, []), { lieu: 'Gulli Parc Carré Sénart', fiche: { genre: 'carte', url: MAPS, nom: 'Google Maps' } })
  assert.deepEqual(routeEvenement({ lieu: 'Chez Mamie\n3 rue des Lilas\nBât. B', description: null }, []), { lieu: '3 rue des Lilas' })
  // une de nos adresses : son point exact
  assert.deepEqual(routeEvenement({ lieu: 'École', description: null }, [ecole]), { lieu: 'École, 3 rue des Écoles, Annecy', vers: { lat: 45.9, lon: 6.1 } })
  assert.deepEqual(routeEvenement({ lieu: 'École\n12 rue Pasteur', description: null }, [ecole]), { lieu: '12 rue Pasteur' })
  // pas d'adresse : le lien s'il y en a un, sinon rien
  assert.equal(routeEvenement({ lieu: 'Chez Mamie\n\nBât. B', description: null }, []), null)
  assert.equal(routeEvenement({ lieu: 'Chez Mamie\n\nBât. B', description: MAPS }, []).lien.url, MAPS)
  assert.equal(routeEvenement({ lieu: null, description: 'Rien de spécial' }, []), null)
  // un lien collé dans le champ du lieu (une visio)
  assert.equal(routeEvenement({ lieu: 'Visio https://zoom.us/j/123', description: null }, []).lien.url, 'https://zoom.us/j/123')
  assert.deepEqual(lienDuLieu('Visio : https://zoom.us/j/123'), { lien: { genre: 'site', url: 'https://zoom.us/j/123', nom: 'zoom.us' }, reste: 'Visio' })
  assert.equal(lienDuLieu('3 rue des Lilas, Annecy'), null)
})

test('le lieu ne répète pas le titre', () => {
  assert.equal(lieuSousTitre("Gulli Parc Carré Sénart, Allée de l'avant scène, 77127 Lieusaint", 'Gulli Parc Carré Sénart'), "Allée de l'avant scène, 77127 Lieusaint")
  assert.equal(lieuSousTitre("Gulli Parc\nAllée de l'avant scène, Lieusaint", 'gulli parc'), "Allée de l'avant scène, Lieusaint")
  assert.equal(lieuSousTitre('Gulli Parc Carré Sénart', 'Gulli Parc Carré Sénart'), '')
  assert.equal(lieuSousTitre('Cabinet du Dr Martin, Annecy', 'Dentiste de Léa'), 'Cabinet du Dr Martin')
})

test('dans une liste, une adresse trop longue se dit par sa ville', () => {
  assert.equal(villeDe("Shopping Parc de Carré Sénart Allée de l'avant scène, 77127 Lieusaint"), 'Lieusaint')
  assert.equal(villeDe('3 rue des Lilas, 74000 Annecy, France'), 'Annecy')
  assert.equal(villeDe('Chez Mamie'), '')
  assert.equal(lieuDansListe("Shopping Parc de Carré Sénart Allée de l'avant scène, 77127 Lieusaint"), 'Lieusaint')
  assert.equal(lieuDansListe('3 rue des Lilas, Annecy'), '3 rue des Lilas, Annecy')
  assert.equal(lieuDansListe('Une très longue adresse sans aucune virgule dedans du tout'), 'Une très longue adresse sans aucune virgule dedans du tout')
})

test('la fiche d’une envie : seulement un lien Google Maps ou Plans', () => {
  assert.deepEqual(ficheDe(MAPS), { genre: 'carte', url: MAPS, nom: 'Google Maps' })
  for (const l of ['https://www.tiktok.com/@a/video/1', '', null, undefined]) assert.equal(ficheDe(l), undefined)
})

test('une vidéo seule (même précédée de « La vidéo : ») devient « Voir la vidéo sur TikTok »', () => {
  const url = 'https://www.tiktok.com/@paris/video/123'
  for (const t of [url, `La vidéo : ${url}`, `vidéo: ${url}`]) {
    const n = lireNotes(t)
    assert.deepEqual(n.morceaux, [], t)
    assert.deepEqual(n.seuls, [{ genre: 'site', url, nom: 'TikTok', video: true }], t)
  }
  // une phrase autour : le lien reste dans le texte
  assert.equal(lireNotes(`Regarde la vidéo : ${url} avant`).seuls.length, 0)
  // un site qui n'est pas une vidéo garde son libellé de texte
  assert.equal(lireNotes('La vidéo : https://www.fnac.com/x').seuls.length, 0)
})
