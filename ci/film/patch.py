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
# le compagnon : le serveur répond une seconde et demie après, et on note quand iOS redessine
p=S+'/Compagnon.swift'; s=open(p).read()
for a,b in [('try await API.appeler("widget_agir", ["p_action": "soin", "p_args": ["g": s.soin.g, "j": s.soin.j ?? "", "n": Int64(s.soin.le * 1000)]])','try await Faux.soin(s.soin.g)'),
            ('if Partage.branche, let local','if let local'), ('maintenant), let etat = Memoire.etat() {','maintenant), let etat = Memoire.etat() {\n            NSLog("NIDOOESSAI reaction dessinee, temps %d", Soins.battement(local, maintenant))'),
            ('etat: etat, local: local))\n            // (un','etat: etat, local: local, apercu: true))\n            // (un'),
            ('guard var etat = Memoire.etat(), var c','NSLog("NIDOOESSAI touche %@", g)\n        guard var etat = Optional(Memoire.etat() ?? .exemple), var c'),
            ('            // d\'autres gestes attendent','            NSLog("NIDOOESSAI serveur a repondu")\n            // d\'autres gestes attendent')]:
    assert a in s, a
    s=s.replace(a,b)
s+='''
enum Faux {
    static func soin(_ g: String) async throws -> Etat {
        try? await Task.sleep(nanoseconds: 1_500_000_000)
        return Memoire.etat() ?? .exemple
    }
}
'''
open(p,'w').write(s)
# « Budget » : sept budgets d'exemple ; les flèches marchent comme pour de vrai (elles ne demandent rien au serveur)
p=S+'/VuesBudget.swift'; s=open(p).read()
i=s.index('    private static func lire(_ c: ChoixBudget'); j=s.index('    }\n}\n',i)
s=s[:i]+'''    private static func lire(_ c: ChoixBudget, _ f: WidgetFamily) async -> EntreeBudget {
        let ici = Date()
        return EntreeBudget(date: ici, etat: .exemple(7, ici), choisi: c.budget?.id, vu: BudgetMemoire.vu(f == .systemLarge ? "grand" : "petit"), page: BudgetMemoire.page, sens: BudgetMemoire.sens)
'''+s[j:]
open(p,'w').write(s)
p=S+'/VuesBudget.swift'; s=open(p).read()
a='(e?.budgets ?? [])'; assert a in s
open(p,'w').write(s.replace(a,'(e ?? .exemple(7, Date())).budgets'))
p=S+'/VuesMois.swift'; s=open(p).read()
i=s.index('    static func lire() async -> EntreeMois {'); j=s.index('    /// Il change tout seul',i)
s=s[:i]+"""    static func lire() async -> EntreeMois {
        var e = EntreeMois.exemple(Date())
        e.etat = .exemple(7, Date())
        return e
    }

"""+s[j:]
open(p,'w').write(s)
# les flèches : dix tâches et cinq choix
if any(t in os.environ.get('TESTS','') for t in ('testPages','testSondage')):
    for f in ('Donnees','Actions'):
        p=S+f'/{f}.swift'; s=open(p).read(); assert '?? .exemple' in s; open(p,'w').write(s.replace('?? .exemple','?? .longue'))
    open(S+'/Longue.swift','w').write("""extension Etat {
    static var longue: Etat {
        var e = Etat.exemple
        e.liste = ["Sortir les poubelles", "Ranger la chambre", "Appeler Mamie", "Arroser les plantes", "Réserver le train", "Plier le linge", "Payer la cantine", "Rendre les livres", "Laver la voiture", "Trier les jouets"]
            .enumerated().map { Chose(id: "t\\($0)", k: "tache", t: $1, p: ["papa", "lea", nil, "tom", "moi"][$0 % 5]) }
        e.sondage?.choix = ["La patinoire", "Un gâteau", "Le marché de Noël", "Une balade en forêt", "Cinéma"]
        e.sondage?.voix = [1, 2, 0, 1, 1]
        e.sondage?.moi = nil
        return e
    }
}
""")
# la famille d'exemple sait faire coucou (ses images sont dans ci/galerie), à chaque fois que le widget se redessine
import glob
for d in glob.glob('ci/galerie/Galerie.xcassets/coucou-ex-*.imageset')+glob.glob('ci/galerie/Galerie.xcassets/main-ex-*.imageset'): shutil.copytree(d,S+'/Assets.xcassets/'+os.path.basename(d))
shutil.copy('ci/galerie/Coudes.swift',S+'/Coudes.swift')
p=S+'/Coucou.swift'; s=open(p).read()
for a,b in [('static var coudesExemple: [String: UnitPoint] = [:]','static var coudesExemple: [String: UnitPoint] = NidooCoudes.tous'),('let le = r.double(forKey: "coucou_le")','let le = d.timeIntervalSince1970')]:
    assert a in s; s=s.replace(a,b)
open(p,'w').write(s)

# deux maisons sur ce téléphone (28 déc.) : « Modifier le widget » propose de choisir
p=S+'/Donnees.swift'; s=open(p).read()
a='        Entree(date: Date(), etat: Memoire.etat() ?? .exemple, local: Memoire.local, apercu: true)'
assert a in s
s=s.replace(a,'        _ = Semis.fait\n        return Entree(date: Date(), etat: Memoire.etat() ?? .exemple, local: Memoire.local, apercu: true)')
s+='''
enum Semis {
    static let fait: Void = {
        guard ProcessInfo.processInfo.environment["NIDOO_UNE"] == nil else { return }
        let l = [Maison.Fiche(id: "a", n: "Les Martin", m: "maison", t: 0), Maison.Fiche(id: "b", n: "Chez Mamie", m: "maison", t: 1)]
        Partage.commun.set("a", forKey: "famille")
        Partage.commun.set(try? JSONEncoder().encode(l), forKey: "maisons")
    }()
}
'''
open(p,'w').write(s)
p=S+'/Actions.swift'; s=open(p).read()
a='        [.laDerniere] + (Maison.toutes.count > 1'
assert a in s
s=s.replace(a,'        _ = Semis.fait\n        return [.laDerniere] + (Maison.toutes.count > 1')
open(p,'w').write(s)
# ce que le widget « À faire » reçoit de ses réglages
p=S+'/Donnees.swift'; s=open(p).read()
a='            if configuration.maison?.choisie != nil { Maison.epingler() }'
assert a in s
s=s.replace(a,'            NSLog("NIDOOESSAI a faire : reglage %@, maison %@, connues %d", configuration.maison?.id ?? "rien", Maison.ici, Maison.toutes.count)\n'+a)
open(p,'w').write(s)
p=S+'/Actions.swift'; s=open(p).read()
a='{ toutes.filter { identifiers.contains($0.id) } }'
assert a in s
s=s.replace(a,'{ NSLog("NIDOOESSAI on demande %@, trouvees %d", identifiers.joined(separator: ","), toutes.filter { identifiers.contains($0.id) }.count); return toutes.filter { identifiers.contains($0.id) } }')
open(p,'w').write(s)

# ce que pèse l'extension (29 déc.) : iOS l'arrête à 30 Mo sur un vrai iPhone, jamais sur un iPhone simulé
p=S+'/NidooWidgetsBundle.swift'; s=open(p).read()
a='struct LotNidoo: WidgetBundle {\n'; assert a in s
s=s.replace(a,a+'    init() { Balance.poser() }\n')
s+='''
import Darwin
enum Balance {
    static func mesure() -> (Double, Double) {
        var i = task_vm_info_data_t(), n = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<natural_t>.size)
        _ = withUnsafeMutablePointer(to: &i) { $0.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &n) } }
        return (Double(i.phys_footprint) / 1048576, Double(i.ledger_phys_footprint_peak) / 1048576)
    }
    static func poser() {
        Thread.detachNewThread {
            var haut = 0.0
            NSLog("NIDOOESSAI poids depart %.1f", mesure().0)
            while true {
                let (m, p) = mesure()
                if p > haut + 0.7 { haut = p; NSLog("NIDOOESSAI poids %.1f sommet %.1f pid %d", m, p, getpid()) }
                usleep(60_000)
            }
        }
    }
}
'''
open(p,'w').write(s)
p=S+'/Theme.swift'; s=open(p).read()
a='        contenu(famille)\n'; assert s.count(a)==1
s=s.replace(a,'        let _ = NSLog("NIDOOESSAI dessine %@ %d, %.1f Mo", String(describing: Contenu.self).prefix(60).description, famille.rawValue, Balance.mesure().0)\n'+a)
open(p,'w').write(s)

# comme sur un vrai téléphone : les personnages sont des fichiers dessinés par l'appli, pas des images du catalogue
import glob as g2
p=S+'/Donnees.swift'; s=open(p).read()
assert 'a: "exemple:ex-' in s
s=s.replace('a: "exemple:ex-','a: "vrai:ex-')
a='    static let fait: Void = {\n'; assert a in s
s=s.replace(a,a+'''        for (id, n) in [("moi", 1), ("mamie", 2), ("papa", 3), ("lea", 4), ("tom", 5)] {
            for (nom, image) in [("", "ex-\\(n)"), ("pied-", "pied-ex-\\(n)"), ("calin-", "calin0-ex-2"), ("calin0-", "calin0-ex-2"), ("calin1-", "calin0-ex-2"), ("bisou-", "calin0-ex-2"), ("tient-", "ex-\\(n)"), ("coucou-", "coucou-ex-\\(n)"), ("main-", "main-ex-\\(n)")] {
                if let d = UIImage(named: image)?.pngData() { try? d.write(to: Partage.fichierPerso(nom + id)) }
            }
        }
''')
open(p,'w').write(s)
p=S+'/Modeles.swift'; s=open(p).read()
s=s.replace('if e.membres.first?.a.hasPrefix("exemple:") == true { return }; ','if e.membres.first?.a.hasPrefix("vrai:") == true { return }; '); open(p,'w').write(s)
