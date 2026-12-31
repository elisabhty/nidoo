import ActivityKit
import AppIntents
import Foundation
import WidgetKit

// Noter un réveil d'un toucher, à 3 h du matin, sans ouvrir l'appli (Elisa, 25 déc.) : depuis le widget « Les nuits »,
// l'île dynamique ou l'écran verrouillé. Le toucher compte tout de suite, sur ce téléphone ; il part au serveur dès qu'il y a
// du réseau, et rejoué, il n'y est écrit qu'une fois (chaque réveil porte son identifiant). Les règles sont dans
// NuitsRegles.swift, les dessins dans NidooWidgets/VuesNuits.swift.

// ───────── Ce que ce téléphone garde ─────────

enum NuitsMemoire {
    /// Un toucher qui n'est pas encore arrivé au serveur : un réveil, ou son annulation.
    struct Geste: Codable, Equatable {
        var id: String
        var bebe: String
        var k: String
        var c: String?
        var at: Double
        var retirer: Bool
    }

    /// Le dernier réveil noté d'ici : on le confirme un moment, avec « Annuler ».
    struct Note: Codable, Hashable {
        var id: String
        var bebe: String
        var k: String
        var c: String?
        var at: Double
        /// le serveur n'en a pas voulu (les nuits ont changé) : on le dit
        var refus: Bool? = nil

        /// Le temps de voir ce qu'on a noté, et de l'annuler.
        static let duree: Double = 40
        func visible(_ maintenant: Date) -> Bool {
            let depuis = maintenant.timeIntervalSince1970 - at
            return depuis > -5 && depuis < Note.duree
        }
    }

    static let genre = "NidooNuits"
    private static let cles = ["nuits", "nuits_le", "nuits_attente", "nuits_note", "nuits_garde", "nuits_touchers", "nuits_fleche_le"]
    private static var d: Tiroir { Partage.reglages }

    static func oublier() { for k in cles { d.removeObject(forKey: k) } }

    private static func lire<T: Decodable>(_ k: String) -> T? { d.data(forKey: k).flatMap { try? JSONDecoder().decode(T.self, from: $0) } }
    private static func ecrire<T: Encodable>(_ k: String, _ v: T?) {
        if let v, let data = try? JSONEncoder().encode(v) { d.set(data, forKey: k) } else { d.removeObject(forKey: k) }
    }

    static func garder(_ e: NuitsEtat) {
        ecrire("nuits", e)
        d.set(Date().timeIntervalSince1970, forKey: "nuits_le")
    }

    static var age: Double { Date().timeIntervalSince1970 - d.double(forKey: "nuits_le") }

    static var attente: [Geste] {
        get { lire("nuits_attente") ?? [] }
        set { ecrire("nuits_attente", newValue.isEmpty ? nil : newValue) }
    }

    /// Un toucher de plus : il se voit tout de suite, il partira dans son ordre.
    static func ajouter(_ g: Geste) {
        attente.append(g)
        d.set(touchers + 1, forKey: "nuits_touchers")
    }

    static var touchers: Int { d.integer(forKey: "nuits_touchers") }

    /// La flèche à la main : jusqu'au premier appui, trois jours au plus (comme sur les photos : PhotosVues.fleche).
    static func premiere(_ date: Date) -> Bool {
        guard touchers == 0 else { return false }
        let le = d.double(forKey: "nuits_fleche_le")
        if le == 0 { d.set(date.timeIntervalSince1970, forKey: "nuits_fleche_le") }
        return le == 0 || date.timeIntervalSince1970 - le < 3 * 24 * 3600
    }

    static var note: Note? {
        get { lire("nuits_note") }
        set { ecrire("nuits_note", newValue) }
    }

    /// La garde dont l'activité a déjà été lancée : balayée, elle ne revient pas.
    static var lancee: String? {
        get { d.string(forKey: "nuits_garde") }
        set { d.set(newValue, forKey: "nuits_garde") }
    }

    /// Les nuits telles qu'on les montre : ce que dit le serveur, et ce qu'on vient de toucher ici.
    static var etat: NuitsEtat? {
        guard var e: NuitsEtat = lire("nuits") else { return nil }
        for g in attente {
            guard let i = e.bebes.firstIndex(where: { $0.id == g.bebe }) else { continue }
            if g.retirer {
                e.bebes[i].reveils.removeAll { $0.id == g.id }
            } else if !e.bebes[i].reveils.contains(where: { $0.id == g.id }) {
                e.bebes[i].reveils.insert(.init(id: g.id, k: g.k, c: g.c, at: Nuits.iso(Date(timeIntervalSince1970: g.at)), de: e.moi), at: 0)
            }
        }
        return e
    }
}

// ───────── Le serveur ─────────

enum NuitsServeur {
    enum Reponse {
        case recu(NuitsEtat)
        /// il a dit non : inutile de réessayer
        case refus
        /// pas de réseau, ou pas maintenant : on réessaiera
        case plusTard
    }

    static func appeler(_ fonction: String, _ arguments: [String: Any] = [:]) async -> Reponse {
        let r = await demander(fonction, arguments)
        if let data = r.data {
            guard let e = try? JSONDecoder().decode(NuitsEtat.self, from: data) else { return .plusTard }
            return .recu(e)
        }
        return ["NUIT_REFUSEE", "REVEIL_INVALIDE", "HEURE_REFUSEE"].contains(r.refus) ? .refus : .plusTard
    }

    /// Une question au serveur, avec la clé de ce téléphone : sa réponse, ou le mot de son refus (rien des deux : pas de réseau).
    static func demander(_ fonction: String, _ arguments: [String: Any] = [:]) async -> (data: Data?, refus: String?) {
        guard Partage.branche, let base = Partage.url, let apikey = Partage.apikey, let cle = Partage.cle,
              let url = URL(string: base + "/rest/v1/rpc/" + fonction)
        else { return (nil, nil) }
        var requete = URLRequest(url: url, timeoutInterval: 10)
        requete.httpMethod = "POST"
        requete.setValue("application/json", forHTTPHeaderField: "Content-Type")
        requete.setValue(apikey, forHTTPHeaderField: "apikey")
        var corps = arguments
        corps["p_key"] = cle
        requete.httpBody = try? JSONSerialization.data(withJSONObject: corps)
        guard let r = try? await URLSession.shared.data(for: requete), let http = r.1 as? HTTPURLResponse else { return (nil, nil) }
        if http.statusCode < 300 { return (r.0, nil) }
        let objet = try? JSONSerialization.jsonObject(with: r.0) as? [String: Any]
        let mot = objet?["message"] as? String ?? ""
        // la clé n'est plus bonne : l'appli en demandera une autre, ce qui attend partira avec elle
        if mot == "CLE_INCONNUE" { Partage.reglages.set(cle, forKey: "cle_refusee") }
        return (nil, mot)
    }
}

/// Un seul envoi à la fois, dans l'ordre des touchers.
actor NuitsEnvoi {
    static let commun = NuitsEnvoi()
    private var enCours: Task<Void, Never>?

    /// Envoie ce qui attend ; s'arrête au premier qui ne passe pas (on réessaiera).
    func envoyer() async {
        while let t = enCours { await t.value }
        guard !NuitsMemoire.attente.isEmpty else { return }
        let t = Task { await vider() }
        enCours = t
        await t.value
    }

    /// Ce qui attend, puis les nuits telles que l'autre parent les a peut-être complétées. (Un toucher pendant la question :
    /// la réponse ne le connaît pas, on ne la garde pas.)
    func actualiser() async {
        await envoyer()
        guard NuitsMemoire.attente.isEmpty else { return }
        let avant = NuitsMemoire.touchers
        if case .recu(let e) = await NuitsServeur.appeler("widget_nuits"), NuitsMemoire.touchers == avant { NuitsMemoire.garder(e) }
    }

    private func vider() async {
        defer { enCours = nil }
        while let g = NuitsMemoire.attente.first {
            var arguments: [String: Any] = ["p_id": g.id]
            if !g.retirer {
                arguments["p_bebe"] = g.bebe
                arguments["p_kind"] = g.k
                if let c = g.c { arguments["p_cote"] = c } else { arguments["p_cote"] = NSNull() }
                arguments["p_at"] = Nuits.iso(Date(timeIntervalSince1970: g.at))
            }
            switch await NuitsServeur.appeler(g.retirer ? "widget_nuit_retirer" : "widget_nuit_noter", arguments) {
            case .plusTard: return
            case .recu(let e): NuitsMemoire.garder(e)
            case .refus:
                if !g.retirer, var n = NuitsMemoire.note, n.id == g.id {
                    n.refus = true
                    NuitsMemoire.note = n
                }
            }
            NuitsMemoire.attente.removeAll { $0.id == g.id && $0.retirer == g.retirer }
        }
    }
}

// ───────── Les boutons ─────────

/// « Gauche », « Droite », « Biberon », « Couche », « Câlin ». Un bouton d'activité en direct tourne dans l'appli, qu'iOS
/// réveille sans l'ouvrir ; celui du widget aussi, exprès : le premier réveil noté allume l'île dynamique.
@available(iOS 17.0, *)
struct NoterNuit: LiveActivityIntent, IntentChez {
    static var title: LocalizedStringResource = "Noter un réveil"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Bébé") var bebe: String
    @Parameter(title: "Genre") var k: String
    /// « g », « d », ou rien
    @Parameter(title: "Côté") var cote: String

    init() {}
    init(bebe: String, k: String, cote: String? = nil) {
        self.bebe = bebe
        self.k = k
        self.cote = cote ?? ""
    }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        let maintenant = Date()
        let c = cote.isEmpty ? nil : cote
        // touché deux fois de suite, à moitié endormi : un seul réveil
        if let n = NuitsMemoire.note, n.bebe == bebe, n.k == k, n.c == c, maintenant.timeIntervalSince1970 - n.at < 5 { return }
        let id = UUID().uuidString.lowercased()
        let at = maintenant.timeIntervalSince1970.rounded(.down)
        NuitsMemoire.ajouter(.init(id: id, bebe: bebe, k: k, c: c, at: at, retirer: false))
        NuitsMemoire.note = .init(id: id, bebe: bebe, k: k, c: c, at: at)
        await GardeEnCours.apresUnToucher()
    }
}

/// « Annuler », juste après.
@available(iOS 17.0, *)
struct AnnulerNuit: LiveActivityIntent, IntentChez {
    static var title: LocalizedStringResource = "Annuler ce réveil"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Réveil") var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        guard let n = NuitsMemoire.note, n.id == id else { return }
        NuitsMemoire.note = nil
        NuitsMemoire.ajouter(.init(id: id, bebe: n.bebe, k: n.k, c: n.c, at: n.at, retirer: true))
        await GardeEnCours.apresUnToucher()
    }
}

// ───────── L'activité en direct ─────────

/// « Tu veilles sur Lou » dans l'île dynamique et sur l'écran verrouillé, chez celui qui veille seulement : rien ne s'allume chez
/// celui qui dort. Elle compte toute seule depuis la dernière tétée.
@available(iOS 16.2, *)
struct GardeNuit: ActivityAttributes {
    struct Bebe: Codable, Hashable {
        var id: String
        /// « Lou »
        var n: String
        /// sein, biberon, mixte
        var repas: String
        /// la dernière tétée ou le dernier biberon : quand, lequel ; et le côté de la prochaine tétée
        var dernier: Date? = nil
        var genre: String? = nil
        var suivant: String? = nil
    }

    struct ContentState: Codable, Hashable {
        var bebes: [Bebe]
        var depuis: Date
        var jusqua: Date
        /// « 7 h », à l'heure de là où dort le bébé
        var fin: String
        /// celui qui prend le relais (nil : c'est le matin)
        var releve: String? = nil
        /// ce qu'on vient de noter, un instant
        var note: NuitsMemoire.Note? = nil
    }

    /// la nuit, et laquelle des deux gardes
    var cle: String
    /// la maison où dort ce bébé, quand on en a plusieurs
    var maison: String? = nil
}

@available(iOS 16.2, *)
enum GardeEnCours {
    /// Ma garde en ce moment, s'il y en a une : la nuit et la moitié, et ce que l'activité montre.
    static func maintenant(_ e: NuitsEtat, _ date: Date = Date()) -> (cle: String, etat: GardeNuit.ContentState)? {
        // un parent seul veille toute la nuit (Elisa, 26 déc.)
        let miens = e.bebes.filter { let g = Nuits.garde($0, date); return Nuits.seul($0, date) ? g.enCours : g.qui == e.moi }
        guard let b = miens.first else { return nil }
        let g = Nuits.garde(b, date), seul = Nuits.seul(b, date)
        let depuis = seul ? g.debut : g.depuis, jusqua = seul ? g.fin : g.jusqua
        var relais: String?
        if !seul, g.avantReleve, let p = (b.parents + (b.autres ?? [])).first(where: { $0.id == g.second }) { relais = Nuits.prenom(p.n) }
        var bebes: [GardeNuit.Bebe] = []
        for x in miens.prefix(2) {
            let r = Nuits.derniers(x, date)
            var le: Date?
            if let repas = r.repas { le = Nuits.date(repas.at) }
            bebes.append(GardeNuit.Bebe(id: x.id, n: Nuits.prenomBebe(x.n), repas: x.repas, dernier: le, genre: r.repas?.k, suivant: r.coteSuivant))
        }
        var note = NuitsMemoire.note
        if let n = note, !n.visible(date) || n.refus == true { note = nil }
        let etat = GardeNuit.ContentState(bebes: bebes, depuis: depuis, jusqua: jusqua, fin: Nuits.heure(jusqua, Nuits.calendrier(b)), releve: relais, note: note)
        return (cle: "\(g.cle)-\(seul || g.entiere ? 0 : g.avantReleve ? 1 : 2)", etat: etat)
    }

    /// Met l'activité à jour. `lancer` : elle peut s'allumer (une fois par garde ; balayée, elle ne revient pas).
    static func suivre(lancer: Bool) async {
        await Maison.dans(nil) { await suivreIci(lancer: lancer) }
    }

    /// Toutes celles qui sont à l'écran, chacune dans sa maison (on revient dans l'appli, ou on s'est déconnecté).
    static func revoir() async {
        for id in Set(Activity<GardeNuit>.activities.map { $0.attributes.maison ?? Maison.ouverte ?? "" }) {
            // (une maison quittée : sa garde s'en va)
            if Maison.ouverte != nil, Maison.connue(id) {
                await Maison.dans(id) { await suivreIci(lancer: false) }
            } else {
                for a in Activity<GardeNuit>.activities where (a.attributes.maison ?? "") == id { await a.end(nil, dismissalPolicy: .immediate) }
            }
        }
    }

    /// Celles de la maison où l'on est.
    private static var ici: [Activity<GardeNuit>] {
        Activity<GardeNuit>.activities.filter { ($0.attributes.maison ?? Maison.ouverte ?? "") == Maison.ici }
    }

    private static func suivreIci(lancer: Bool) async {
        guard let e = NuitsMemoire.etat, let m = maintenant(e) else {
            for a in ici { await a.end(nil, dismissalPolicy: .immediate) }
            return
        }
        let contenu = ActivityContent(state: m.etat, staleDate: m.etat.jusqua, relevanceScore: 60)
        var dejaLa = false
        for a in ici {
            if !dejaLa, a.attributes.cle == m.cle, a.activityState == .active || a.activityState == .stale {
                dejaLa = true
                if a.content.state != m.etat { await a.update(contenu) }
            } else {
                await a.end(nil, dismissalPolicy: .immediate)
            }
        }
        guard lancer, !dejaLa, NuitsMemoire.lancee != m.cle, ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        if (try? Activity.request(attributes: GardeNuit(cle: m.cle, maison: Maison.pourActivite), content: contenu, pushType: nil)) != nil { NuitsMemoire.lancee = m.cle }
    }

    /// Un réveil noté ou annulé : on le voit tout de suite, puis il part au serveur.
    static func apresUnToucher() async {
        let debut = Date()
        await suivre(lancer: true)
        WidgetCenter.shared.reloadTimelines(ofKind: NuitsMemoire.genre)
        await NuitsEnvoi.commun.envoyer()
        await suivre(lancer: false)
        WidgetCenter.shared.reloadTimelines(ofKind: NuitsMemoire.genre)
        // l'île garde « Noté · Annuler » le temps de le lire, puis reprend ses boutons
        guard let n = NuitsMemoire.note, !ici.isEmpty else { return }
        let reste = 8 - Date().timeIntervalSince(debut)
        if reste > 0 { try? await Task.sleep(nanoseconds: UInt64(reste * 1_000_000_000)) }
        guard NuitsMemoire.note?.id == n.id else { return }
        for a in ici where a.content.state.note != nil {
            var etat = a.content.state
            etat.note = nil
            await a.update(ActivityContent(state: etat, staleDate: etat.jusqua, relevanceScore: 60))
        }
    }
}
