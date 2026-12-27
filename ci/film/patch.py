# Une copie des widgets où tout se passe sur le téléphone, avec la famille d'exemple : pour filmer les vrais gestes.
import re,shutil,os
S='ci/film/src'; shutil.copytree('ios/App/NidooWidgets',S)
p=S+'/Donnees.swift'; s=open(p).read()
i=s.index('    static func entree() async -> Entree {'); j=s.index('    /// La suite des instants',i)
s=s[:i]+'''    static func entree() async -> Entree {
        Entree(date: Date(), etat: Memoire.etat() ?? .exemple, local: Memoire.local, apercu: true)
    }
    static func etat() async -> Etat? { Memoire.etat() ?? .exemple }

'''+s[j:]
open(p,'w').write(s)
p=S+'/Actions.swift'; s=open(p).read()
i=s.index('    static func envoyer('); j=s.index('// ───────── Choisir, dans les réglages',i)
s=s[:i]+'''    static func envoyer(_ fonction: String, _ corps: [String: Any], reussi: ((inout Local) -> Void)? = nil) async {
        var local = Memoire.local
        var e = Memoire.etat() ?? .exemple
        let a = corps["p_args"] as? [String: Any] ?? [:]
        if fonction == "widget_photo_coeur" { e.photo?.aime = corps["p_aimer"] as? Bool ?? true }
        switch corps["p_action"] as? String ?? "" {
        case "tache": let id = a["id"] as? String; e.liste.removeAll { $0.id == id }
        case "humeur": if let k = e.membres.firstIndex(where: { $0.id == "moi" }) { e.membres[k].h = a["h"] as? String }
        case "vote": if let c = a["c"] as? Int, var s = e.sondage { if let m = s.moi { s.voix[m] -= 1 }; s.voix[c] += 1; s.moi = c; e.sondage = s }
        case "friandise": if var c = e.compagnon { c.a = min(100, c.a + 4); c.friandises = max(0, c.friandises - 1); e.compagnon = c }
        default: break
        }
        reussi?(&local)
        Memoire.garder(e)
        Memoire.local = local
        WidgetCenter.shared.reloadAllTimelines()
    }
}

'''+s[j:]
open(p,'w').write(s)
# la famille d'exemple n'est celle de personne : « Moi » et « Papa » s'y disent dans la langue du téléphone
p=S+'/Modeles.swift'; s=open(p).read()
a='    private static func noms(_ e: Etat) { '
assert a in s
open(p,'w').write(s.replace(a,a+'if e.membres.first?.a.hasPrefix("exemple:") == true { return }; '))
# la famille d'exemple sait faire coucou (ses images sont dans ci/galerie), à chaque fois que le widget se redessine
import glob
for d in glob.glob('ci/galerie/Galerie.xcassets/coucou-ex-*.imageset')+glob.glob('ci/galerie/Galerie.xcassets/main-ex-*.imageset'): shutil.copytree(d,S+'/Assets.xcassets/'+os.path.basename(d))
shutil.copy('ci/galerie/Coudes.swift',S+'/Coudes.swift')
p=S+'/Coucou.swift'; s=open(p).read()
for a,b in [('static var coudesExemple: [String: UnitPoint] = [:]','static var coudesExemple: [String: UnitPoint] = NidooCoudes.tous'),('let le = r.double(forKey: "coucou_le")','let le = d.timeIntervalSince1970')]:
    assert a in s; s=s.replace(a,b)
open(p,'w').write(s)
