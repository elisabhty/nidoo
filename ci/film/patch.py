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
        if fonction == "widget_photo_coeur" { try? await Task.sleep(nanoseconds: 700_000_000); if let k = e.photos?.firstIndex(where: { $0.id == corps["p_photo"] as? String }) { e.photos?[k].aime = corps["p_aimer"] as? Bool ?? true } }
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

# ───── Le clignotement (Elisa, 25 déc.) : un seul widget, « Photos et dessins » en grand, avec des images lues dans des fichiers
# comme sur un vrai iPhone ; V : la version à comparer.
V=os.environ.get('VARIANTE','A')
p=S+'/NidooWidgetsBundle.swift'; s=open(p).read()
i=s.index('struct LotNidoo'); j=s.index('struct Tendresse')
s=s[:i]+'struct LotNidoo: WidgetBundle {\n    var body: some Widget { PhotoWidgetFamille() }\n}\n\n'+s[j:]
s=s.replace('.supportedFamilies([.systemSmall, .systemLarge])\n        .contentMarginsDisabled()','.supportedFamilies([.systemLarge])\n        .contentMarginsDisabled()')
open(p,'w').write(s)
p=S+'/Theme.swift'; s=open(p).read()
a='if m.a.hasPrefix("exemple:") { return Image(String(m.a.dropFirst(8))) }'; assert a in s
s=s.replace(a,'if m.a.hasPrefix("exemple:"), let u = UIImage(named: String(m.a.dropFirst(8))), let d = u.pngData(), let v = UIImage(data: d) { return Image(uiImage: v) }'); open(p,'w').write(s)
p=S+'/Photos.swift'; s=open(p).read()
i=s.index('    static func pour(_ etat: Etat?'); j=s.index('    /// Les fichiers qui manquent',i)
s=s[:i]+'''    static func pour(_ etat: Etat?, rang: Int, grand: Bool) async -> [String: UIImage] {
        var images: [String: UIImage] = [:]
        for p in Pile.photos(etat ?? .exemple).prefix(3) {
            if let u = UIImage(named: "photo-" + p.id), let d = u.jpegData(compressionQuality: 0.84) { images[p.id] = reduire(d, 780) }
        }
        return images
    }

'''+s[j:]
open(p,'w').write(s)
# le défi est relevé (on choisit avec qui partager), et la première photo n'a pas encore son cœur
p=S+'/Donnees.swift'; s=open(p).read()
for a,b in (('            defi_fait: false,','            defi_fait: true,'),('l: "Notre fou rire", aime: true)','l: "Notre fou rire", aime: false)')):
    assert s.count(a)==1; s=s.replace(a,b)
open(p,'w').write(s)
