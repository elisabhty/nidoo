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
if V in 'BC':
    p=S+'/Theme.swift'; s=open(p).read()
    s+='''
/// Une image déjà là ne se refait pas en fondu quand le widget se redessine.
extension View { func calme() -> some View { transaction { $0.animation = nil } } }
'''
    open(p,'w').write(s)
if V=='B':
    p=S+'/VuesPhotos.swift'; s=open(p).read()
    a='            .bandeau(e)\n            .fondPlein(f) { fond(etat) }'; assert a in s
    s=s.replace(a,'            .calme()\n            .bandeau(e)\n            .fondPlein(f) { fond(etat).calme() }'); open(p,'w').write(s)
if V=='C':
    p=S+'/VuesPhotos.swift'; s=open(p).read()
    a='''                .frame(width: l, height: h)
                .clipped()'''; assert a in s
    s=s.replace(a,a+'\n                .contentTransition(.identity).calme()')
    open(p,'w').write(s)
    p=S+'/Theme.swift'; s=open(p).read()
    a='image.resizable().couleurs().scaledToFill()'; assert a in s
    s=s.replace(a,a+'.contentTransition(.identity).calme()')
    a='Image(nom).resizable().couleurs().scaledToFit()'; assert a in s
    s=s.replace(a,a+'.contentTransition(.identity).calme()')
    open(p,'w').write(s)
