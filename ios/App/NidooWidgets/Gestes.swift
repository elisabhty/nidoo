import AppIntents
import SwiftUI
import UIKit
import WidgetKit

// « Câlins et bisous » (Elisa, 25 déc. : « un widget qui retranscrit de la manière la plus mignonne les gestes, câlin etc.,
// pour celui qui reçoit, et la possibilité de le rendre, d'en envoyer ») : ce que le widget montre, et ses boutons. Le
// dessin est dans VuesGestes.swift, les personnages dans src/lib/posesGestes.tsx.

/// Un geste à montrer : reçu d'un proche, ou le mien qui vient de partir.
struct Attention: Identifiable {
    enum Etape { case recu, rendu, parti }

    var id: String
    var k: String
    var de: Etat.Membre
    var a: Etat.Membre
    var mot: String? = nil
    var quand: String = ""
    var etape: Etape = .recu
    /// laquelle de ses scènes (Scenes, GesteDirect.swift)
    var n = 0

    /// Le proche, de l'autre côté du geste (jamais moi).
    var proche: Etat.Membre { etape == .recu ? de : a }
}

/// Les mots et les couleurs de chaque geste (les mêmes dans l'appli : src/components/scenesGestes.tsx).
enum Geste {
    struct Teinte {
        let haut: Color
        let bas: Color
        let encre: Color
        let bouton: Color
        /// ce mot-là, posé sur le fond du widget
        var texte: TexteDuFond { TexteDuFond(clair: encre, noir: bas) }
        var fond: LinearGradient { LinearGradient(colors: [haut, bas], startPoint: .top, endPoint: .bottom) }
    }

    static func teinte(_ k: String) -> Teinte {
        switch k {
        case "bisou": return Teinte(haut: Color(hex: 0xFFEDEA), bas: Color(hex: 0xF9B7BC), encre: Color(hex: 0xB02C48), bouton: Color(hex: 0xC9354F))
        case "coeur": return Teinte(haut: Color(hex: 0xF6F1FF), bas: Color(hex: 0xD2C0FB), encre: Color(hex: 0x5E3FC4), bouton: Color(hex: 0x6D4AD6))
        case "courage": return Teinte(haut: Color(hex: 0xFFF7DF), bas: Color(hex: 0xFFD484), encre: Color(hex: 0x8A4F00), bouton: Color(hex: 0xB75208))
        case "mot": return Teinte(haut: Color(hex: 0xEEF8FF), bas: Color(hex: 0xBDDFF8), encre: Color(hex: 0x1B659C), bouton: Color(hex: 0x2573AE))
        default: return Teinte(haut: Color(hex: 0xFFF0F4), bas: Color(hex: 0xFBC6D7), encre: Color(hex: 0xB4365F), bouton: Color(hex: 0xCB3D70))
        }
    }

    /// « Mamie… te fait un câlin »
    static func fait(_ k: String) -> String {
        switch k {
        case "calin": return "te fait un câlin"
        case "bisou": return "te fait un bisou"
        case "coeur": return "pense à toi"
        case "courage": return "croit en toi"
        default: return "t’a écrit"
        }
    }

    /// Le bouton, et le geste qu'il envoie : un câlin se rend par un câlin, un encouragement par un bisou.
    static func rendre(_ k: String) -> String {
        switch k {
        case "calin": return "Rendre le câlin"
        case "bisou": return "Rendre le bisou"
        case "coeur": return "Moi aussi"
        case "courage": return "Merci, un bisou"
        default: return "Un cœur en retour"
        }
    }

    /// Le même, dans l'île et sur l'écran verrouillé : la place d'un câlin (« Un cœur en ret… »).
    static func rendreCourt(_ k: String) -> String { k == "mot" ? "Un cœur" : rendre(k) }

    static func retour(_ k: String) -> String { k == "courage" ? "bisou" : tous.contains(k) ? k : "coeur" }

    static func parti(_ k: String, rendu: Bool) -> String {
        switch k {
        case "calin": return rendu ? "Câlin rendu" : "Câlin envoyé"
        case "bisou": return rendu ? "Bisou rendu" : "Bisou envoyé"
        case "courage": return "C’est envoyé"
        default: return "Cœur envoyé"
        }
    }

    static func nom(_ k: String) -> String { ["calin": "Câlin", "bisou": "Bisou", "coeur": "Cœur", "courage": "Courage"][k] ?? "Mot" }

    /// « À qui veux-tu faire un câlin ? »
    static func question(_ k: String) -> String {
        switch k {
        case "bisou": return "À qui veux-tu faire un bisou\u{00A0}?"
        case "coeur": return "À qui penses-tu\u{00A0}?"
        case "courage": return "Qui a besoin de courage\u{00A0}?"
        default: return "À qui veux-tu faire un câlin\u{00A0}?"
        }
    }

    /// La même, en court, pour le petit widget.
    static func questionCourte(_ k: String) -> String {
        switch k {
        case "bisou": return "Un bisou à qui\u{00A0}?"
        case "coeur": return "Un cœur à qui\u{00A0}?"
        case "courage": return "Du courage à qui\u{00A0}?"
        default: return "Un câlin à qui\u{00A0}?"
        }
    }

    /// Sur l'écran verrouillé, iOS dessine en blanc : un symbole.
    static func symbole(_ k: String) -> String {
        switch k {
        case "calin": return "figure.2.arms.open"
        case "bisou": return "mouth.fill"
        case "courage": return "hands.clap.fill"
        case "mot": return "envelope.fill"
        default: return "heart.fill"
        }
    }

    static let tous = ["calin", "bisou", "coeur", "courage"]
    /// Les trois autres, à côté du bouton principal.
    static func autres(_ k: String) -> [String] { Array(tous.filter { $0 != k }.prefix(3)) }
}

extension Persos {
    /// Une pose d'un proche, dessinée par l'appli : « calin » (lui et moi), « bisou » (il m'embrasse), « bisoua » (je
    /// l'embrasse), « pense », « joie » et « tient » (lui seul, une pancarte devant lui). Pas encore dessinée : nil, le widget montre les pastilles.
    static func pose(_ nom: String, _ m: Etat.Membre) -> Image? {
        if m.a.hasPrefix("exemple:") {
            let cle = "\(nom)-\(m.a.dropFirst(8))"
            return UIImage(named: cle) == nil ? nil : Image(cle)
        }
        guard let ui = UIImage(contentsOfFile: Partage.fichierPerso("\(nom)-\(m.id)").path) else { return nil }
        return Image(uiImage: ui)
    }
}

extension Attention {
    /// Une scène avec un seul personnage : la même image sert avec tout le monde.
    private func seul(_ n: Int) -> Bool { k == "coeur" ? n == 1 : k == "courage" ? n == 2 : k == "mot" }

    /// Son image, dessinée par l'appli (src/lib/scenesVivantes.ts) : « bisou1 » (il m'embrasse), « bisou1a » (c'est moi) ; un
    /// câlin est le même dans les deux sens (nomDeScene, src/lib/posesVoulues.ts).
    private func image(_ n: Int) -> Image? {
        if seul(n) { return Persos.pose("\(k)\(n)", de) }
        return Persos.pose("\(k)\(n)" + (etape == .recu || k == "calin" ? "" : "a"), proche)
    }

    /// La pancarte et la lettre se dessinent ici, autour de celui qui les tient : ce qui y est écrit reste net.
    var tenue: Bool { (k == "courage" || k == "mot") && scene == 0 }
    var scene: Int { max(0, n) % Scenes.nombre(k, mot) }

    /// La scène à montrer, et son image ; pas encore dessinée : une autre du même geste, plutôt que personne.
    var vue: (n: Int, image: Image)? {
        let toutes = Scenes.nombre(k, mot), debut = (k == "courage" || k == "mot") ? 1 : 0
        guard !tenue else { return nil }
        for i in 0..<toutes {
            let n = (scene + i) % toutes
            if n >= debut, let image = image(n) { return (n, image) }
        }
        return nil
    }
}

/// Ce que le widget montre, instant par instant.
enum Gestes {
    /// Un geste reçu reste là deux jours, tant qu'on ne l'a pas rendu ; le mien, une fois parti, deux minutes.
    static let garde: Double = 48 * 3600
    static let montre: Double = 120
    /// D'autres gestes attendent : on voit le câlin rendu un moment, puis on passe au suivant.
    static let avantSuivant: Double = 9

    struct Scene {
        var montre: Attention?
        /// combien d'autres attendent, et le prochain à regarder
        var attendent = 0
        var suivant: String?
    }

    /// Les gestes reçus qui n'ont pas eu leur réponse, le plus récent d'abord.
    static func attentes(_ etat: Etat, _ local: Local, _ date: Date) -> [Attention] {
        guard let moi = etat.moiMeme else { return [] }
        return etat.recues.compactMap { r in
            guard r.de != etat.moi, let de = etat.membre(r.de), let q = Temps.date(r.q),
                  date.timeIntervalSince(q) < garde, !repondu(r, q, etat, local)
            else { return nil }
            return Attention(id: r.id, k: r.k, de: de, a: moi, mot: r.m, quand: r.q, n: etat.scenes?[r.id] ?? 0)
        }
    }

    /// Répondu : depuis ce widget, ou depuis l'appli (je lui ai envoyé quelque chose après lui).
    static func repondu(_ r: Etat.Recue, _ q: Date, _ etat: Etat, _ local: Local) -> Bool {
        if local.rendus?[r.id] != nil { return true }
        return etat.envoyees.contains { $0.a == r.de && (Temps.date($0.q) ?? .distantPast) > q }
    }

    /// Celui que je viens d'envoyer (d'ici, de « Ma famille » ou de l'île dynamique) : on nous voit tous les deux.
    static func parti(_ etat: Etat, _ local: Local, _ date: Date) -> Attention? {
        guard let envoi = local.envoi, let moi = etat.moiMeme, let a = etat.membre(envoi.a), a.id != moi.id else { return nil }
        let depuis = date.timeIntervalSince1970 - envoi.le
        guard depuis >= -2, depuis < montre else { return nil }
        let rendu = local.rendus?.values.contains { abs($0 - envoi.le) < 2 } ?? false
        return Attention(id: "parti-\(Int(envoi.le))", k: envoi.k, de: moi, a: a, etape: rendu ? .rendu : .parti, n: envoi.s ?? 0)
    }

    static func scene(_ etat: Etat, _ local: Local, _ date: Date) -> Scene {
        let a = attentes(etat, local, date)
        if let p = parti(etat, local, date), a.isEmpty || date.timeIntervalSince1970 - (local.envoi?.le ?? 0) < avantSuivant {
            return Scene(montre: p, attendent: a.count, suivant: nil)
        }
        guard !a.isEmpty else { return Scene() }
        var i = 0
        if let choix = local.geste, choix.valable(date), let j = a.firstIndex(where: { $0.id == choix.id }) { i = j }
        return Scene(montre: a[i], attendent: a.count - 1, suivant: a.count > 1 ? a[(i + 1) % a.count].id : nil)
    }

    /// Les instants où le widget change tout seul : le câlin qui se serre, le geste suivant, « il y a 5 min »…
    static func chronologie(_ base: Entree) -> Timeline<Entree> {
        let t = Source.chronologie(base)
        guard let etat = base.etat else { return t }
        let maintenant = base.date
        var instants = t.entries.map(\.date)
        var vient = false
        if let le = base.local.envoi?.le {
            // le geste vient de partir : cinq battements, une seconde chacun
            vient = maintenant.timeIntervalSince1970 - le < 6
            if vient { instants += (1...5).map { maintenant.addingTimeInterval(Double($0)) } }
            instants += [avantSuivant, montre].map { Date(timeIntervalSince1970: le + $0 + 0.1) }
        }
        if !etat.recues.isEmpty { instants += [5, 10].map { maintenant.addingTimeInterval($0 * 60) } }
        instants += etat.recues.compactMap { r in Temps.date(r.q)?.addingTimeInterval(garde + 1) }
        let fin = maintenant.addingTimeInterval(24 * 3600)
        let quand = Array(Set(instants.filter { $0 >= maintenant && $0 <= fin })).sorted()
        let entrees = quand.map { d -> Entree in
            var e = base
            e.date = d
            e.battement = vient ? min(5, Int(d.timeIntervalSince(maintenant).rounded())) : 0
            return e
        }
        return Timeline(entries: entrees.isEmpty ? [base] : entrees, policy: t.policy)
    }
}

struct FournisseurGestes: TimelineProvider {
    func placeholder(in context: Context) -> Entree { .exemple() }

    func getSnapshot(in context: Context, completion: @escaping (Entree) -> Void) {
        if context.isPreview {
            completion(.exemple())
            return
        }
        Task { completion(await Source.entree()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entree>) -> Void) {
        Task { completion(Gestes.chronologie(await Source.entree())) }
    }
}

// ───────── Les boutons ─────────

/// Rendre un geste reçu : le même (ou un autre, au choix) repart à celui qui l'a envoyé.
struct RendreGeste: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Rendre un geste"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Attention") var id: String
    @Parameter(title: "À") var a: String
    @Parameter(title: "Geste") var k: String

    init() {}
    init(id: String, a: String, k: String) {
        self.id = id
        self.a = a
        self.k = k
    }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        let id = self.id, a = self.a, k = self.k
        // (un double toucher n'en envoie qu'un)
        guard Memoire.local.rendus?[id] == nil, EnRoute.commencer(id) else { return }
        defer { EnRoute.finir(id) }
        await Action.faire("attention", ["a": a, "k": k]) { local in
            let le = Date().timeIntervalSince1970
            local.envoi = Local.Envoi(a: a, k: k, le: le, s: Scenes.derniere(a: a, k: k))
            // on oublie ceux d'avant-hier : ils ne sont plus sur le widget
            var rendus = (local.rendus ?? [:]).filter { le - $0.value < 3 * Gestes.garde }
            rendus[id] = le
            local.rendus = rendus
        }
    }
}

/// « +2 » : le geste suivant, sans réseau.
struct GesteSuivant: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Voir le geste suivant"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Attention") var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        await agir { faire() }
        return .result()
    }

    private func faire() {
        var local = Memoire.local
        local.geste = Local.Choix(id: id, le: Date().timeIntervalSince1970)
        Memoire.local = local
        WidgetCenter.shared.reloadTimelines(ofKind: "NidooGestes")
    }
}

/// Câlin, bisou, cœur ou courage : celui qu'on enverra en touchant une tête.
struct ChoisirGeste: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Choisir le geste"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Geste") var k: String

    init() {}
    init(k: String) { self.k = k }

    func perform() async throws -> some IntentResult {
        await agir { faire() }
        return .result()
    }

    private func faire() {
        var local = Memoire.local
        local.aEnvoyer = k
        Memoire.local = local
        WidgetCenter.shared.reloadTimelines(ofKind: "NidooGestes")
    }
}
