import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { avecCodePostal, codePostal, ressembleAdresse, verifierAdresse, chercherAdresses, trouverPoint, pointDe } = await loadTs('src/lib/adresses.ts')

const ban = (features) => ({ ok: true, json: async () => ({ features: features.map((properties) => ({ properties })) }) })
const rue = (name, postcode, city, score, context = '') => ({ label: `${name} ${postcode} ${city}`, name, postcode, city, score, context, type: 'housenumber' })

test('le code postal tapé, ce qui ressemble à une adresse', () => {
  assert.equal(codePostal('15 rue André Lalande 91000 Evry'), '91000')
  assert.equal(codePostal('Appt 202'), null)
  assert.ok(ressembleAdresse('12 rue des Lilas') && ressembleAdresse('allée des roses'))
  assert.ok(!ressembleAdresse('chez Mamie'))
})

test('le code postal ajouté sans rien perdre de ce qu’on a écrit', () => {
  assert.equal(avecCodePostal('15 Rue André Lalande, Res Marguerite Yourcenar, Appt 202, Evry', '91000', 'Évry-Courcouronnes'), '15 Rue André Lalande, Res Marguerite Yourcenar, Appt 202, 91000 Evry')
  assert.equal(avecCodePostal('15 rue André Lalande', '91000', 'Évry-Courcouronnes'), '15 rue André Lalande, 91000 Évry-Courcouronnes')
})

test('une seule ville : sûre ; la même rue dans deux villes : laquelle ?', async () => {
  const avant = globalThis.fetch
  try {
    globalThis.fetch = async () => ban([rue('15 Rue André Lalande', '91000', 'Évry-Courcouronnes', 0.82, '91, Essonne, Île-de-France')])
    const a = await verifierAdresse('15 rue andré lalande')
    assert.equal(a.sure.cp, '91000')
    assert.equal(a.sure.detail, 'Évry-Courcouronnes · Essonne')
    globalThis.fetch = async () => ban([rue('3 Rue de la Paix', '75002', 'Paris', 0.71, '75, Paris'), rue('3 Rue de la Paix', '44000', 'Nantes', 0.69, '44, Loire-Atlantique'), rue('3 Rue de la Paix', '13001', 'Marseille', 0.4)])
    const b = await verifierAdresse('3 rue de la paix')
    assert.equal(b.sure, null)
    assert.deepEqual(b.choix.map((x) => x.cp), ['75002', '44000'])
    assert.equal(await verifierAdresse('chez Mamie'), null)
    assert.equal(await verifierAdresse('3 rue de la paix 75002 Paris'), null)
    // un code postal tapé : la recherche s'y limite, et le code postal reste dans l'adresse choisie
    let url = ''
    globalThis.fetch = async (u) => { url = String(u); return ban([rue('3 Rue de la Paix', '75002', 'Paris', 0.9)]) }
    const c = await chercherAdresses('3 rue de la paix 75002', new AbortController().signal)
    assert.ok(url.includes('postcode=75002') || c.length)
    assert.ok(c.some((x) => x.texte === '3 Rue de la Paix, 75002 Paris'))
  } finally {
    globalThis.fetch = avant
  }
})

// « Nos adresses » : il faut le point de l'adresse, pas seulement son texte
const geo = (properties, lon, lat) => ({ properties, geometry: { type: 'Point', coordinates: [lon, lat] } })
const reponse = (features) => ({ ok: true, json: async () => ({ features }) })

test('le point d’un résultat : longitude d’abord, et rien si ce n’est pas un point plausible', () => {
  assert.deepEqual(pointDe(geo({}, 6.1453, 45.9061)), { lat: 45.9061, lon: 6.1453 })
  assert.equal(pointDe({ properties: {} }), null)
  assert.equal(pointDe({ geometry: null }), null)
  assert.equal(pointDe({ geometry: { coordinates: ['6.1', '45.9'] } }), null)
  assert.equal(pointDe({ geometry: { coordinates: [6.1, 145.9] } }), null)
  assert.equal(pointDe({ geometry: { coordinates: [6.1] } }), null)
})

test('les suggestions gardent leur point ; une adresse écrite à la main le retrouve, sauf si c’est une ville entière', async () => {
  const avant = globalThis.fetch
  try {
    globalThis.fetch = async (u) =>
      String(u).includes('photon')
        ? reponse([geo({ name: 'École Vaugelas', street: 'Rue Vaugelas', postcode: '74000', city: 'Annecy', osm_key: 'amenity' }, 6.1242, 45.9012)])
        : reponse([geo(rue('3 Rue des Écoles', '74000', 'Annecy', 0.9, '74, Haute-Savoie'), 6.1453, 45.9061)])
    const s = await chercherAdresses('3 rue des ecoles annecy', new AbortController().signal)
    // une rue tapée : les adresses d'abord (avant le 17 déc., l'école passait devant)
    assert.deepEqual([s[0].texte, s[0].lat, s[0].lon], ['3 Rue des Écoles, 74000 Annecy', 45.9061, 6.1453])
    assert.deepEqual([s[1].titre, s[1].lat, s[1].lon], ['École Vaugelas', 45.9012, 6.1242])
    assert.deepEqual(await trouverPoint('3 rue des ecoles annecy'), { lat: 45.9061, lon: 6.1453, texte: '3 Rue des Écoles, 74000 Annecy' })
    // une ville seule, un résultat douteux, un service qui ne répond pas : pas de point (on demande de choisir dans la liste)
    globalThis.fetch = async () => reponse([geo({ label: 'Annecy', city: 'Annecy', postcode: '74000', type: 'municipality', score: 0.95 }, 6.12, 45.9)])
    assert.equal(await trouverPoint('Annecy centre'), null)
    globalThis.fetch = async () => reponse([geo(rue('3 Rue des Écoles', '74000', 'Annecy', 0.41), 6.1453, 45.9061)])
    assert.equal(await trouverPoint('3 rue des ecolles'), null)
    globalThis.fetch = async () => ({ ok: false, json: async () => ({}) })
    assert.equal(await trouverPoint('3 rue des ecoles annecy'), null)
    assert.equal(await trouverPoint('rue'), null)
    // sans point dans la réponse : la suggestion reste, sans lat ni lon
    globalThis.fetch = async () => ban([rue('3 Rue des Écoles', '74000', 'Annecy', 0.9)])
    const sans = await chercherAdresses('3 rue des ecoles', new AbortController().signal)
    assert.ok(sans.length && !('lat' in sans[0]))
  } finally {
    globalThis.fetch = avant
  }
})

const { adresseEnvie } = await loadTs('src/lib/situerEnvie.ts')

test('wishlist : une adresse conserve son point et une ville seule ne place pas le resto en centre-ville', () => {
  const point = { lat: 50.63, lon: 3.06 }
  const ville = adresseEnvie({ genre: 'ville', texte: 'Lille', titre: 'Lille', detail: '59, Nord', ...point })
  assert.deepEqual(ville, { nom: '', adresse: 'Lille', point: null })
  const rue = adresseEnvie({ genre: 'adresse', texte: '12 Rue de la Paix, 59000 Lille', titre: '12 Rue de la Paix', detail: 'Lille', ...point })
  assert.equal(rue.nom, '')
  assert.deepEqual(rue.point, { ...point, adresse: '12 Rue de la Paix, 59000 Lille' })
})

test('wishlist : le nom d’une enseigne est séparé de son adresse, sans perdre les coordonnées', () => {
  const lieu = { genre: 'lieu', titre: 'Chez Lulu', detail: '1 Rue des Fleurs, 75001 Paris', texte: 'Chez Lulu, 1 Rue des Fleurs, 75001 Paris' }
  assert.deepEqual(adresseEnvie({ ...lieu, lat: 48.8, lon: 2.3 }), {
    nom: 'Chez Lulu', adresse: lieu.detail, point: { adresse: lieu.detail, lat: 48.8, lon: 2.3 },
  })
  assert.equal(adresseEnvie(lieu).point, null)
})

test('recherche : trois caractères suffisent, une source peut répondre seule, une panne se distingue d’une liste vide', async (t) => {
  const ctrl = new AbortController()
  const requetes = t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.includes('photon')) throw new Error('hors ligne')
    return reponse([geo({ label: 'Lille', city: 'Lille', type: 'municipality' }, 3.06, 50.63)])
  })
  assert.deepEqual(await chercherAdresses('Li', ctrl.signal), [])
  assert.equal(requetes.mock.callCount(), 0)
  assert.equal((await chercherAdresses('Lil', ctrl.signal))[0].texte, 'Lille')
  requetes.mock.mockImplementation(async () => reponse([]))
  assert.deepEqual(await chercherAdresses('liiii', ctrl.signal), [])
  requetes.mock.mockImplementation(async () => ({ ok: false }))
  await assert.rejects(chercherAdresses('Lille', ctrl.signal), /indisponible/)
})

test('recherche : interrompre une saisie annule les deux requêtes et ignore leurs réponses', async (t) => {
  const ctrl = new AbortController()
  const signaux = []
  t.mock.method(globalThis, 'fetch', async (_, { signal }) => {
    signaux.push(signal)
    return ban([rue('12 Rue de la Paix', '75002', 'Paris', 0.9)])
  })
  const resultat = chercherAdresses('12 rue de la paix', ctrl.signal)
  ctrl.abort()
  assert.equal(signaux.length, 2)
  assert.ok(signaux.every((s) => s.aborted))
  assert.deepEqual(await resultat, [])
})

test('wishlist : la ville s’affiche avant la fin de la recherche et ne change pas de place', async (t) => {
  const reponseLente = Promise.withResolvers()
  const rapide = Promise.withResolvers()
  t.mock.method(globalThis, 'fetch', async (url) => url.includes('photon') ? reponseLente.promise
    : reponse([geo({ label: 'Lille', city: 'Lille', type: 'municipality' }, 3.06, 50.63)]))
  const tout = chercherAdresses('Lil', new AbortController().signal, rapide.resolve)
  assert.equal((await rapide.promise)[0].texte, 'Lille')
  reponseLente.resolve(reponse([geo({ name: 'Lille Café', city: 'Lille', osm_key: 'amenity' }, 3.1, 50.6)]))
  assert.deepEqual((await tout).map((s) => s.titre), ['Lille', 'Lille Café'])
})

// ───────── « Il retrouve pas les adresses » (Elisa, 17 déc.) ─────────
const { chercherAutour, repereDe, colle, laSeule } = await loadTs('src/lib/adresses.ts')
const voie = (name, postcode, city, score) => ({ label: `${name} ${postcode} ${city}`, name, postcode, city, score, context: '34, Hérault, Occitanie', type: 'street', _type: 'address' })
const poi = (toponym, city, category, postcode = ['91100']) => ({ _type: 'poi', toponym, city: [city], postcode, category, score: 0.5 })
const signal = () => new AbortController().signal

test('près de chez nous : le coin où l’on est part avec la recherche, arrondi à une dizaine de kilomètres', async (t) => {
  // (le même module que « chercherAdresses » ci-dessus, chargé une seconde fois : on prend ici sa recherche à lui)
  const A = await loadTs('src/lib/adresses.ts')
  const urls = []
  t.mock.method(globalThis, 'fetch', async (u) => (urls.push(String(u)), reponse([])))
  await A.chercherAdresses('15 rue victor hugo', signal())
  assert.ok(!urls.find((u) => u.includes('geopf')).includes('lat='), 'sans repère : toute la France')
  urls.length = 0
  A.chercherAutour({ lat: 48.61347, lon: 2.48211 })
  await A.chercherAdresses('15 rue victor hugo', signal())
  assert.equal(urls.length, 2)
  assert.ok(urls.every((u) => u.includes('lat=48.6&lon=2.5')), urls.join('\n'))
  assert.ok(urls.every((u) => !u.includes('48.61') && !u.includes('2.48')), 'jamais la maison')
})

test('d’où chercher : là où je suis, sinon la maison, sinon un lieu, sinon un proche', () => {
  const moi = { id: 'm1' }
  const p = (member_id, lat) => ({ member_id, lat, lon: 1 })
  const e = (nom, lat) => ({ nom, lat, lon: 2 })
  assert.equal(repereDe(null), null)
  assert.equal(repereDe({ me: moi, positions: [], endroits: [] }), null)
  assert.equal(repereDe({ me: moi, positions: [p('m2', 40), p('m1', 41)], endroits: [e('Maison', 42)] }).lat, 41)
  assert.equal(repereDe({ me: moi, positions: [p('m2', 40)], endroits: [e('École', 43), e('Maison', 42)] }).lat, 42)
  assert.equal(repereDe({ me: moi, positions: [p('m2', 40)], endroits: [e('École', 43)] }).lat, 43)
  assert.equal(repereDe({ me: moi, positions: [p('m2', 40)], endroits: [] }).lat, 40)
})

test('une rue neuve, sans ses numéros : celui qu’on a tapé reste, et le point est dit approché', async (t) => {
  t.mock.method(globalThis, 'fetch', async (u) => String(u).includes('photon') ? reponse([]) : reponse([geo(voie('Rue Luis Barragan', '34000', 'Montpellier', 0.65), 3.898394, 43.61747)]))
  const [s] = await chercherAdresses('12 bis rue luis barra', signal())
  assert.equal(s.texte, '12 bis Rue Luis Barragan, 34000 Montpellier')
  assert.equal(s.approche, true)
  const pt = await trouverPoint('12 Rue Luis Barragan, 34000 Montpellier')
  assert.deepEqual(pt, { lat: 43.61747, lon: 3.898394, texte: '12 Rue Luis Barragan, 34000 Montpellier', approche: true })
  // l'autre service connaît la maison : son vrai point, à la même place, et plus rien d'approché
  t.mock.method(globalThis, 'fetch', async (u) => String(u).includes('photon')
    ? reponse([geo({ housenumber: '12', street: 'Rue Luis Barragan', postcode: '34000', city: 'Montpellier', countrycode: 'FR', osm_key: 'building' }, 3.8991, 43.6179)])
    : reponse([geo(voie('Rue Luis Barragan', '34000', 'Montpellier', 0.65), 3.898394, 43.61747)]))
  const l = await chercherAdresses('12 rue luis barragan', signal())
  assert.equal(l.length, 1)
  assert.deepEqual([l[0].lat, l[0].lon, !!l[0].approche], [43.6179, 3.8991, false])
})

test('une école par son nom : les lieux de l’IGN, pas les ponts ni la rue du même nom en premier', async (t) => {
  t.mock.method(globalThis, 'fetch', async (u) => {
    if (String(u).includes('photon')) return reponse([])
    if (String(u).includes('index=poi')) return reponse([geo(poi('École Élémentaire Jules Ferry', 'Corbeil-Essonnes', ['enseignement primaire', 'zone d’activité ou d’intérêt']), 2.47, 48.61), geo(poi('Pont', 'Corbeil-Essonnes', ['pont', 'construction']), 2.48, 48.61), geo(poi('Snecma', 'Corbeil-Essonnes', ['usine']), 2.48, 48.6)])
    return reponse([geo(voie('Rue Jules Ferry', '91390', 'Morsang-sur-Orge', 0.63), 2.35, 48.66)])
  })
  const l = await chercherAdresses('ecole jules ferry corbeil', signal())
  assert.equal(l[0].texte, 'École Élémentaire Jules Ferry, 91100 Corbeil-Essonnes')
  assert.equal(l[0].detail, 'Enseignement primaire · Corbeil-Essonnes')
  assert.ok(!l.some((s) => /Pont|Snecma/.test(s.titre)))
})

test('ce qui colle : une faute de frappe, un mot abrégé ou pas fini comptent ; un autre numéro, non', () => {
  const s = { titre: '12 Avenue du Général Leclerc', texte: '12 Avenue du Général Leclerc, 91100 Corbeil-Essonnes', detail: 'Corbeil-Essonnes · Essonne' }
  assert.equal(colle('12 av gal leclerc corbeil', s), 1)
  assert.equal(colle('12 avenue general leclerk', s), 1)
  assert.ok(colle('14 avenue general leclerc', s) < 1)
})

test('« valider » : la seule adresse possible est prise ; plusieurs, on choisit', () => {
  const a = { titre: '12 Rue Luis Barragan', texte: '12 Rue Luis Barragan, 34000 Montpellier', detail: 'Montpellier · Hérault', genre: 'adresse' }
  const b = { titre: '12 Impasse Luis Barragan', texte: '12 Impasse Luis Barragan, 85500 Les Herbiers', detail: 'Les Herbiers · Vendée', genre: 'adresse' }
  assert.equal(laSeule('12 rue luis barra', [a, b]), a)
  assert.equal(laSeule('12 luis barragan', [a, b]), null)
  assert.equal(laSeule('montpellier', [{ ...a, genre: 'ville' }]), null)
})
