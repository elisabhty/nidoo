"""Sur Vite local en mode démo : python3 scripts/test-parcours.py (PORT, CHROME facultatifs)."""
import os
import re
from playwright.sync_api import expect, sync_playwright

url = 'http://127.0.0.1:' + str(int(os.getenv('PORT', '5173'))) + '/'
famille = "Object.values(JSON.parse(localStorage['nidoo.demo.v2']).families)[0]"

with sync_playwright() as pw:
    navigateur = pw.chromium.launch(executable_path=os.getenv('CHROME'),
        args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    page = navigateur.new_page(viewport={'width': 390, 'height': 844}, has_touch=True,
                              is_mobile=True, locale='fr-FR', timezone_id='Europe/Paris')
    erreurs = []
    page.on('pageerror', lambda e: erreurs.append(str(e)))
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.goto(url, wait_until='domcontentloaded', timeout=120000)
    page.wait_for_function('document.body.innerText.includes("Commencer")', timeout=120000)
    moi, mamie, papa = page.evaluate("""async () => {
      const {createLocalBackend} = await import('/src/lib/localBackend.ts')
      const b = createLocalBackend()
      await b.start()
      await b.createFamily({name:'Test', houseType:'maison', displayName:'Julie', avatar:'panda', color:'lavande'})
      const s = JSON.parse(localStorage['nidoo.demo.v2'])
      const f = Object.values(s.families)[0]
      f.thoughts = []
      f.drawings = []
      localStorage['nidoo.demo.v2'] = JSON.stringify(s)
      for (const k of ['nid-vu','guide.vu','bandeau.ferme']) localStorage['nidoo.'+k]='1'
      return f.members.slice(0,3).map(m => m.id)
    }""")
    expect.set_options(timeout=12000)
    dialogue = page.locator('[role=dialog]:visible')

    def recharger():
        page.reload(wait_until='domcontentloaded', timeout=90000)
        page.wait_for_selector('nav button', timeout=60000)

    def ouvrir(chemin):
        page.evaluate('c => window.__ouvrirWidget(c)', chemin)

    def verifier_envoi(dest, genre):
        page.wait_for_function(f"""([a,b,k]) => {famille}.thoughts.some(t =>
          t.from_member===a && t.to_member===b && t.kind===k)""", arg=[moi, dest, genre], timeout=10000)

    recharger()
    ouvrir('agenda')
    page.get_by_role('button', name='Nouvel événement', exact=True).first.click()
    titre = page.get_by_placeholder('Dentiste mardi 14h30')
    titre.fill('Voyage test')
    ouvrir('courses')
    expect(page.get_by_placeholder('Ajouter un article')).to_be_visible()
    expect(dialogue).to_have_count(0)
    ouvrir('agenda')
    expect(titre).to_be_visible()
    expect(titre).to_have_value('Voyage test')
    ouvrir('urgences')
    expect(dialogue).to_contain_text('Qui appeler')
    expect(titre).to_be_hidden()
    ouvrir('afaire')
    expect(page.get_by_placeholder('Appeler Mamie lundi')).to_be_visible()
    expect(dialogue).to_have_count(0)
    print('OK agenda, brouillon, courses, urgences et tâches')

    ouvrir('humeur')
    dialogue.get_by_role('button', name='Zen', exact=True).click()
    note = dialogue.get_by_placeholder(re.compile('Envie d.en dire'))
    note.fill('Repos')
    dialogue.get_by_role('button', name='Partager mon humeur').click()
    expect(dialogue).to_have_count(0)
    recharger()
    ouvrir('humeur')
    expect(note).to_have_value('Repos')
    print('OK humeur après rechargement')

    # Le widget famille doit transmettre le profil même sans compte associé.
    maison = page.evaluate(f"{famille}.family.id")
    sans_compte = page.evaluate(f"{famille}.members.find(m => !m.user_id)")
    prefixe = f'chez/{maison}/attention/'
    ouvrir(prefixe + sans_compte['id'])
    expect(dialogue).to_contain_text(sans_compte['display_name'])
    expect(dialogue.get_by_role('button', name='Inviter un proche')).to_be_visible()
    dialogue.get_by_text('Choisir un autre proche').click()
    expect(dialogue).to_contain_text('À qui penses-tu')
    ouvrir(prefixe + papa)
    expect(dialogue).to_contain_text('Pour Papa')
    ouvrir(prefixe + mamie)
    expect(dialogue).to_contain_text('Pour Mamie Jo')
    print('OK widget famille, profil sans compte et changement de destinataire')

    ouvrir('mot/' + mamie)
    dialogue.get_by_placeholder('Écris ton petit mot').fill('Coucou')
    dialogue.get_by_role('button', name='Envoyer à Mamie Jo').click()
    verifier_envoi(mamie, 'mot')
    for texte, genre in [('Gros câlin', 'calin'), ('Plein de bisous', 'bisou')]:
        ouvrir('attention/' + papa)
        expect(dialogue).to_contain_text('Pour Papa')
        expect(dialogue.get_by_text(texte, exact=True)).to_have_count(1)
        dialogue.get_by_text(texte, exact=True).click()
        verifier_envoi(papa, genre)
        expect(dialogue).to_have_count(0)
    print('OK destinataires du mot, du câlin et des bisous')

    for chemin, nature in [('attentions', 'attention'), ('agenda', 'événement'), ('recus', 'attention')]:
        recharger()
        ouvrir(chemin + '/inconnu')
        expect(page.get_by_text(re.compile(nature + ' n.est plus disponible'))).to_be_visible()
        expect(dialogue).to_have_count(0)
    print('OK liens expirés')
    ouvrir('courses')
    page.get_by_placeholder('Ajouter un article').click()
    page.get_by_text('Nos recettes', exact=True).last.click()
    page.locator('[aria-label^="Importer une recette"]:visible').first.click()
    page.get_by_text('Coller le texte de la recette', exact=True).click()
    page.locator('#recette-texte').fill("Crêpes maison\nIngrédients :\n- 250 g de farine\n- 2 œufs\n"
                                       "Préparation :\n1. Mélanger la farine et les œufs.\n2. Verser le lait.")
    page.get_by_text('Lire la recette', exact=True).click()
    # La démo fournit sa propre recette. Contrôler l'ordre indépendamment des ingrédients.
    monter = page.get_by_role('button', name='Monter l’étape 2', exact=True)
    expect(monter).to_be_enabled()
    champs = page.locator('li textarea:visible')
    premiere = champs.first.input_value()
    champs.nth(1).focus()
    champs.nth(1).press('ControlOrMeta+End')
    champs.nth(1).press_sequentially(' Test')
    deuxieme = champs.nth(1).input_value()
    assert deuxieme.endswith(' Test')
    page.set_viewport_size({'width': 390, 'height': 505})
    monter.tap()
    expect(champs.first).to_have_value(deuxieme)
    expect(champs.nth(1)).to_have_value(premiere)
    page.get_by_role('button', name='Descendre l’étape 1', exact=True).tap()
    expect(champs.first).to_have_value(premiere)
    expect(champs.nth(1)).to_have_value(deuxieme)
    page.set_viewport_size({'width': 390, 'height': 844})
    print('OK flèches des recettes sur écran réduit')
    recharger()

    appareil = page.locator('.appareil')
    for chemin in ['defi', 'photo/' + mamie]:
        ouvrir(chemin)
        declencheur = appareil.get_by_role('button', name='Prendre la photo')
        expect(declencheur).to_be_enabled()
        declencheur.click()
        expect(appareil.get_by_text('Utiliser la photo')).to_be_visible()
        appareil.get_by_text('Reprendre', exact=True).click()
        expect(declencheur).to_be_enabled()
        piste = appareil.locator('video').evaluate_handle('v => v.srcObject.getVideoTracks()[0]')
        ouvrir('urgences')
        expect(appareil).to_have_count(0)
        expect(dialogue).to_contain_text('Qui appeler')
        page.wait_for_function("t => t.readyState === 'ended'", arg=piste)
        piste.dispose()
    print('OK défi et photo privée, reprise et arrêt caméra depuis Urgences')

    # Deux expéditeurs, dont la dernière attention est ouverte en premier.
    page.evaluate("""([moi, mamie, papa]) => {
      const s = JSON.parse(localStorage['nidoo.demo.v2'])
      const f = Object.values(s.families)[0]
      f.thoughts = ['calin','bisou'].map((kind,i) => ({
          id:kind, kind, from_member:i ? mamie : papa, to_member:moi, family_id:f.family.id,
          scene:0, seen_at:null, message:null, created_at:new Date(Date.now()-2000+i*1000).toISOString()
      }))
      localStorage['nidoo.demo.v2'] = JSON.stringify(s)
    }""", [moi, mamie, papa])
    recharger()
    ouvrir('recus/bisou')
    expect(page.get_by_text('Mamie Jo te fait un bisou', exact=True)).to_be_visible()
    page.get_by_text('Rendre le bisou', exact=True).click()
    verifier_envoi(mamie, 'bisou')
    expect(page.get_by_text('Papa te fait un câlin', exact=True)).to_be_visible()
    page.get_by_text('Merci, Papa', exact=True).click()
    page.wait_for_function(f"""{famille}.thoughts.filter(t=>['calin','bisou'].includes(t.id)).every(t=>t.seen_at)""")
    print('OK réception ciblée, réponse et lecture des deux gestes')
    assert not erreurs, erreurs
    navigateur.close()
