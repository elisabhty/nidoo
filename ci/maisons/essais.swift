import Foundation

// Deux maisons sur le même téléphone (28 déc.) : rien de l'une ne passe jamais chez l'autre. Lancé sur un Mac par ios.yml, avec le vrai
// Maisons.swift ; ce qui est autour (le groupe d'apps) est remplacé ici.

enum Partage {
    static let nom = "essai-maisons-\(ProcessInfo.processInfo.processIdentifier)"
    static let commun = UserDefaults(suiteName: nom)!
    static var reglages: Tiroir { _ = Tiroir.pret; return Tiroir(maison: Maison.ici) }
}

@main struct Essais {
    static var rates = 0
    static func verifie(_ ok: Bool, _ quoi: String) { print(ok ? "ok" : "RATÉ", quoi); if !ok { rates += 1 } }
    static func fiches(_ l: [Maison.Fiche]) { Partage.commun.set(try! JSONEncoder().encode(l), forKey: "maisons") }

    static func main() async {
        let d = Partage.commun
        let a = Maison.Fiche(id: "aaa", n: "Les Martin", m: "maison", t: 0), b = Maison.Fiche(id: "bbb", n: "Chez Mamie", m: "chalet", t: 1)

        // un téléphone d'avant : une seule maison, sans tiroir
        d.set("aaa", forKey: "famille"); d.set("cle-a", forKey: "cle"); d.set("moi-a", forKey: "moi")
        d.set(Data("etat-a".utf8), forKey: "etat"); d.set(Data("att".utf8), forKey: "nuits_attente"); d.set("fr", forKey: "langue"); d.set("Maman", forKey: "urgence_principal")
        verifie(Partage.reglages.string(forKey: "cle") == "cle-a" && Partage.reglages.data(forKey: "etat") == Data("etat-a".utf8), "la mise à jour ne perd rien")
        verifie(Partage.reglages.data(forKey: "nuits_attente") != nil, "un réveil noté sans réseau attend toujours de partir")
        verifie(d.object(forKey: "cle") == nil && d.object(forKey: "etat") == nil, "l'ancienne place est vide")
        verifie(Partage.reglages.string(forKey: "langue") == "fr" && d.string(forKey: "langue") == "fr", "la langue reste à tout le téléphone")
        verifie(Maison.pourActivite == nil, "une seule maison : aucun lien ne parle de maison")

        // une deuxième
        fiches([a, b])
        Tiroir(maison: "bbb").set("cle-b", forKey: "cle")
        let vueB = await Maison.dans("bbb") { (Partage.reglages.string(forKey: "cle"), Partage.reglages.data(forKey: "etat")) }
        verifie(vueB.0 == "cle-b" && vueB.1 == nil, "chez Mamie : sa clé, et rien de chez nous")
        verifie(Partage.reglages.string(forKey: "cle") == "cle-a", "chez nous n'a pas bougé")
        await Maison.dans("bbb") { Partage.reglages.set(420, forKey: "mois_le"); Partage.reglages.set("vu", forKey: "budgets_vus") }
        verifie(Partage.reglages.double(forKey: "mois_le") == 0 && Partage.reglages.string(forKey: "budgets_vus") == nil, "le budget de l'une ne se lit pas dans l'autre")

        // on ouvre l'autre pendant que le serveur répond : la réponse va chez celle qui l'a demandée
        await Maison.dans(nil) {
            d.set("bbb", forKey: "famille")
            await Task.yield()
            await Task { Partage.reglages.set("reponse", forKey: "local") }.value
        }
        verifie(Tiroir(maison: "aaa").string(forKey: "local") == "reponse" && Tiroir(maison: "bbb").string(forKey: "local") == nil, "une réponse en route reste dans sa maison")
        verifie(Maison.ici == "bbb", "ensuite, la dernière ouverte est l'autre")
        let deux = await withTaskGroup(of: String?.self) { g -> Set<String?> in
            for id in ["aaa", "bbb", "aaa", "bbb"] { g.addTask { await Maison.dans(id) { await Task.yield(); return Partage.reglages.string(forKey: "cle") } } }
            return await g.reduce(into: []) { $0.insert($1) }
        }
        verifie(deux == ["cle-a", "cle-b"], "deux widgets en même temps, chacun sa maison")

        // une activité lancée à distance se reconnaît à celui qui l'envoie
        Tiroir(maison: "aaa").set(try! JSONSerialization.data(withJSONObject: ["membres": [["id": "papa"]]]), forKey: "etat")
        verifie(Maison.de(membre: "papa") == "aaa" && Maison.de(membre: "inconnu") == nil, "le geste de Papa vient de chez nous")

        // les widgets qui montrent une maison précise
        await Maison.dans("aaa") { Maison.epingler() }
        verifie(Maison.epinglees == ["aaa"], "on relit aussi celle qu'un widget montre")

        // on quitte chez nous
        fiches([b]); Tiroir.vider(sauf: ["bbb"])
        verifie(!d.dictionaryRepresentation().keys.contains { $0.hasPrefix("m.aaa.") }, "une maison quittée ne laisse rien")
        verifie(!Maison.connue("aaa") && Maison.connue("bbb") && Maison.connue(""), "ses boutons ne font plus rien")
        verifie(Tiroir(maison: "bbb").string(forKey: "cle") == "cle-b", "l'autre garde tout")
        let ailleurs = await Maison.dans("aaa") { Maison.ici }
        verifie(ailleurs == "bbb", "un widget posé sur elle repasse à la dernière ouverte")
        verifie(a.image == "maison-maison" && b.image == "autre-chalet", "le toit violet, le toit vert")

        // on se déconnecte
        Tiroir.vider(); d.removeObject(forKey: "famille"); d.removeObject(forKey: "maisons")
        verifie(!d.dictionaryRepresentation().keys.contains { $0.hasPrefix("m.") } && Partage.reglages.string(forKey: "cle") == nil, "déconnecté : plus rien")
        verifie(d.string(forKey: "urgence_principal") == "Maman", "le contact d'urgence, lui, est à ce téléphone")

        d.removePersistentDomain(forName: Partage.nom)
        print(rates == 0 ? "Les maisons ne se mélangent pas." : "\(rates) ratés"); exit(rates == 0 ? 0 : 1)
    }
}
