"""Une copie des vrais widgets, avec seulement ceux qu'on essaie (les pages de la galerie d'iOS se comptent)."""
import shutil
S = 'ci/essai/src'
shutil.copytree('ios/App/NidooWidgets', S)
p = S + '/NidooWidgetsBundle.swift'; s = open(p).read()
a = s.index('struct LotNidoo: WidgetBundle {'); b = s.index('struct Tendresse: WidgetBundle {')
s = s[:a] + '''struct LotNidoo: WidgetBundle {
    var body: some Widget {
        GestesWidget()
        PhotoWidgetFamille()
        CompagnonWidget()
        DatesWidget()
        RendezVousDirect()
        GesteEnDirect()
    }
}

''' + s[b:]
open(p, 'w').write(s)
