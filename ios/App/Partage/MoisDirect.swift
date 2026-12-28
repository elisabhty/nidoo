import Foundation

// « Budget du mois », « Mochi et le budget », « Noter une dépense » (Elisa, 27 déc. : « Parfait les 4 »). Les montants sont ceux du widget
// « Budget » (BudgetDirect.swift, BudgetRegles.swift) : ici, ce qu'il ne dit pas, et noter une dépense habituelle d'un toucher. Tout
// s'efface quand on quitte la maison, ou qu'on change de compte (Maisons.swift). La base : 20261227233000_widget_habitudes.sql ; le dessin : NidooWidgets/VuesMois.swift.

struct MoisEtat: Codable, Equatable {
    /// Le même endroit, le même montant, déjà noté au moins deux fois.
    struct Habitude: Codable, Hashable { var ou: String; var t: Int; var k: String }

    /// le jour où on l'a lu : « 2026-12-27 »
    var jour: String
    /// la maison a un budget ; si on ne le reçoit pas, c'est qu'on ne le voit pas
    var ouvert: Bool
    /// "bien", "doucement" ou "depasse" ; nil : pas de montant fixé, ou un budget que je ne vois pas
    var moment: String?
    var habitudes: [Habitude]
}

enum MoisMemoire {
    static let genres = ["NidooBudgetMois", "NidooBudgetMochi", "NidooBudgetNoter"]
    private static var d: Tiroir { Partage.reglages }
    private static let cles = ["mois", "mois_le", "mois_note"]

    static func oublier() { for k in cles { d.removeObject(forKey: k) } }

    /// Celle qu'on vient de noter depuis le widget : « Annuler » reste deux minutes. `rate` : elle n'est pas partie, on peut retoucher.
    struct Note: Codable, Equatable {
        static let duree = 120.0, dureeErreur = 8.0
        var id: String
        var h: MoisEtat.Habitude
        var at: Double
        var rate = false
        // Une ancienne note, enregistrée avant ce champ, se décode encore.
        var position: Int? = nil

        var fin: Date { Date(timeIntervalSince1970: at + (rate ? Self.dureeErreur : Self.duree)) }
        func visible(_ ici: Date) -> Bool { ici < fin }
    }

    private static func lire<T: Decodable>(_ k: String) -> T? { d.data(forKey: k).flatMap { try? JSONDecoder().decode(T.self, from: $0) } }

    static var etat: MoisEtat? { lire("mois") }
    static var note: Note? {
        get { lire("mois_note") }
        set {
            if let newValue, let data = try? JSONEncoder().encode(newValue) { d.set(data, forKey: "mois_note") } else { d.removeObject(forKey: "mois_note") }
        }
    }
    /// Il y a combien de secondes on l'a lu.
    static var age: Double { Date().timeIntervalSince1970 - d.double(forKey: "mois_le") }

    fileprivate static func garder(_ data: Data?, _ cle: String?) -> Bool {
        // (une autre maison pendant la question : cette réponse n'est plus pour elle)
        guard let data, let e = try? JSONDecoder().decode(MoisEtat.self, from: data), Partage.cle == cle, let propre = try? JSONEncoder().encode(e) else { return false }
        d.set(propre, forKey: "mois")
        d.set(Date().timeIntervalSince1970, forKey: "mois_le")
        return true
    }

    /// Notée d'un toucher. Rejouée (le réseau a coupé après l'envoi), elle garde son numéro : la base ne la compte qu'une fois.
    static func noter(_ h: MoisEtat.Habitude, position: Int = 0) async {
        let ici = Date().timeIntervalSince1970, avant = note, cle = Partage.cle
        var n = Note(id: UUID().uuidString.lowercased(), h: h, at: ici)
        if let avant, avant.rate, avant.h == h, ici - avant.at < 600 { n.id = avant.id }
        let r = await NuitsServeur.demander("widget_depense", ["p_id": n.id, "p_ou": h.ou, "p_total": h.t, "p_poste": h.k])
        guard Partage.cle == cle, cle != nil else { return }
        n.position = position
        n.at = Date().timeIntervalSince1970
        n.rate = !garder(r.data, cle)
        note = n
        if n.rate {
            // (elle n'est plus dans mes habitudes : on relira la liste)
            if r.refus != nil { d.removeObject(forKey: "mois_le") }
        } else { _ = await BudgetMemoire.actualiser() }
    }

    static func annuler(_ id: String) async {
        let cle = Partage.cle
        let r = await NuitsServeur.demander("widget_depense_retirer", ["p_id": id])
        guard garder(r.data, cle) else { return }
        if note?.id == id { note = nil }
        _ = await BudgetMemoire.actualiser()
    }
}

/// Les trois widgets se redessinent souvent en même temps : une seule question au serveur.
actor MoisLecture {
    static let commune = MoisLecture()
    /// (une par maison)
    private var enCours: [String: Task<Void, Never>] = [:]

    /// Les montants, puis comment va le mois ; sans réseau, ceux d'avant restent affichés.
    func relire() async {
        let maison = Maison.ici
        if let t = enCours[maison] { return await t.value }
        let t = Task {
            let cle = Partage.cle
            async let montants = BudgetMemoire.actualiser()
            async let mois = NuitsServeur.demander("widget_mois")
            _ = await montants
            _ = MoisMemoire.garder(await mois.data, cle)
        }
        enCours[maison] = t
        await t.value
        enCours[maison] = nil
    }
}
