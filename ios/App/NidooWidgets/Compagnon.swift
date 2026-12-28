import AppIntents
import Foundation
import SwiftUI
import UIKit
import WidgetKit

// S'occuper du compagnon depuis l'écran d'accueil (Elisa, 27 déc. : « il peut pas y avoir plusieurs boutons, genre caresser, donner
// à manger, jouer, brosser ? […] Quand on lui donne à manger, il réagit pas ») : les gestes de sa page, et ce qu'il fait juste
// après. Le dessin est dans VuesCompagnon.swift, ses poses viennent de scripts/widgets_compagnon.py.

enum Soins {
    /// Il réagit en six temps, puis reprend sa place.
    static let temps = 0.9
    static let duree = 5.4
    /// Le jouet qu'on a pour de vrai, et son dessin.
    static let jouets = ["balle", "pelote", "souris", "os", "plumeau"]

    /// Où il en est de sa réaction : de 1 à 6 ; au repos, 0.
    static func battement(_ local: Local, _ date: Date) -> Int {
        guard let s = local.soin else { return 0 }
        let depuis = date.timeIntervalSince1970 - (s.debut ?? s.le)
        guard depuis > -2, depuis < duree - 0.05 else { return 0 }
        return max(1, Int((depuis + 0.05) / temps) + 1)
    }

    /// Sa réaction commence quand iOS redessine le widget, pas quand on l'a touché : sur un iPhone lent, on la voit quand même en
    /// entier. Redessiné entre-temps (le serveur a répondu), il la continue. Nil : rien à montrer, ou c'est fini.
    static func enCours(_ local: Local, _ date: Date) -> Local? {
        let maintenant = date.timeIntervalSince1970, r = Partage.reglages
        guard var s = local.soin, maintenant - s.le < 30 else { return nil }
        if r.double(forKey: "soin_montre") != s.le {
            r.set(s.le, forKey: "soin_montre")
            r.set(maintenant, forKey: "soin_debut")
        }
        s.debut = r.double(forKey: "soin_debut")
        var l = local
        l.soin = s
        return battement(l, date) > 0 ? l : nil
    }

    /// Ce qu'il dit : les petits mots de sa page (src/lib/petitsMots.ts), tour à tour. En petit (`max` lettres, dans la langue de
    /// l'appli), seulement ceux qui tiennent en entier.
    static func mot(_ s: Local.Soin, max: Int = 60) -> String {
        let l: [String]
        switch s.g {
        case "repas": l = ["Mmh… quel régal !", "Merci pour ce festin !", "Miam… c’était trop bon !"]
        case "friandise": l = ["Miam, mon goûter préféré !", "Miam, délicieux !", "Oh là là, quel trésor !"]
        case "jeu": l = ["Hihi… encore une manche !", "Attrape-moi si tu peux !", "On a bien joué !", "Youpi !"]
        case "brosse": l = ["Tout doux, tout beau !", "Je suis tout pomponné !"]
        default: l = ["Mmh… ne t’arrête pas !", "Câlin reçu, câlin rendu !", "Encore un câlin !"]
        }
        let courts = l.filter { Langue.tr($0).count <= max }
        guard !courts.isEmpty else { return l.min { Langue.tr($0).count < Langue.tr($1).count } ?? l[0] }
        return courts[Int(s.le) % courts.count]
    }

    /// Son dessin, avec ce qu'il porte dans l'appli (Elisa, 27 déc. : « c'est des vêtements que j'ai achetés dans la boutique »). Une
    /// tenue que ce widget ne connaît pas encore : il ne porte rien.
    static func dessin(_ c: Etat.Compagnon) -> String {
        guard let t = c.tenue, ["habit:noeud", "habit:bandana", "habit:bonnet", "habit:pull"].contains(t) else { return "pet-\(c.e)" }
        return "pet-\(c.e)-\(t.dropFirst(6))"
    }

    /// Sa pose, temps par temps : il mange, il ferme les yeux sous la main, il saute après son jouet.
    static func pose(_ g: String, _ b: Int) -> String {
        guard b > 0 else { return "" }
        let suite: [String]
        switch g {
        case "repas", "friandise": suite = ["-mange", "-content", "-mange", "-content", "-ravi", "-content"]
        case "jeu": suite = ["-joue", "-ravi", "-joue", "-content", "-joue", "-ravi"]
        default: suite = ["-content", "-ravi", "-content", "-ravi", "-content", "-ravi"]
        }
        return suite[min(b, suite.count) - 1]
    }

    /// La main qui le caresse : celle de mon personnage, dessinée par l'appli (src/lib/mainCaresse.ts). Pas encore là : nil.
    static func main(_ e: Entree) -> Image? {
        if e.apercu { return Image("main-exemple") }
        return UIImage(contentsOfFile: Partage.fichierPerso("ma-main").path).map { Image(uiImage: $0) }
    }

    /// Les instants où il change de pose, puis se repose.
    static func chronologie(_ base: Entree) -> Timeline<Entree> {
        let t = Source.chronologie(base, ciel: true)
        guard let s = base.local.soin, battement(base.local, base.date) > 0 else { return t }
        let maintenant = base.date
        let instants = (1...6).map { Date(timeIntervalSince1970: (s.debut ?? s.le) + Double($0) * temps) } + t.entries.dropFirst().map(\.date)
        let entrees = instants.filter { $0 > maintenant }.sorted().map { d -> Entree in
            var e = base
            e.date = d
            e.battement = battement(base.local, d)
            return e
        }
        var debut = base
        debut.battement = battement(base.local, maintenant)
        return Timeline(entries: [debut] + entrees, policy: t.policy)
    }
}

struct FournisseurCompagnon: TimelineProvider {
    func placeholder(in context: Context) -> Entree { .exemple() }

    func getSnapshot(in context: Context, completion: @escaping (Entree) -> Void) {
        if context.isPreview {
            completion(.exemple())
            return
        }
        Task { completion(await Source.entree()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entree>) -> Void) {
        let maintenant = Date()
        // on vient de le toucher : il réagit tout de suite, avec ce qu'on sait déjà
        if Partage.branche, let local = Soins.enCours(Memoire.local, maintenant), let etat = Memoire.etat() {
            let t = Soins.chronologie(Entree(date: maintenant, etat: etat, local: local))
            // (un geste attend encore sa réponse : on repasse juste après, au cas où iOS aurait arrêté l'envoi en route)
            completion(Soins.attente.isEmpty ? t : Timeline(entries: t.entries, policy: .after(maintenant.addingTimeInterval(Soins.duree + 4))))
            return
        }
        Task {
            await EnvoiSoins.commun.rattraper()
            completion(Soins.chronologie(await Source.entree()))
        }
    }
}

// ───────── Toucher d'abord, compter ensuite ─────────

/// Un geste qui attend la réponse du serveur, et lui juste avant (si le serveur refuse, il redevient comme avant).
struct SoinEnvoye: Codable {
    var soin: Local.Soin
    var avant: Etat.Compagnon
}

extension Soins {
    static var attente: [SoinEnvoye] {
        get { Partage.reglages.data(forKey: "soins_attente").flatMap { try? JSONDecoder().decode([SoinEnvoye].self, from: $0) } ?? [] }
        set { if let d = try? JSONEncoder().encode(newValue) { Partage.reglages.set(d, forKey: "soins_attente") } }
    }

    /// Ce que le geste change, compté comme le serveur (give_treat, care_item, pet_animal, play_pet, brush_pet) : l'amour gagné.
    /// Nil : on ne peut pas (plus de friandises, déjà nourri).
    static func compter(_ g: String, _ c: inout Etat.Compagnon) -> Int? {
        var gain = 0
        switch g {
        case "friandise":
            guard c.friandises > 0 else { return nil }
            c.friandises -= 1
            gain = 3
        case "repas":
            guard c.repas == false, let n = c.croquettes, n > 0 else { return nil }
            c.repas = true
            c.croquettes = n - 1
            gain = 2
        default:
            // la première fois de la journée, pour chacun ; après, c'est pour le plaisir
            if let faits = c.faits, !faits.contains(g) {
                c.faits = faits + [g]
                gain = g == "jeu" ? 2 : 1
            }
        }
        c.a += gain
        return gain
    }

    /// Le geste part. On attend la réponse un tiers de seconde, pas plus : Mochi n'attend jamais le réseau. Après, l'envoi continue
    /// tout seul (iOS laisse un peu de temps à l'extension) ; s'il l'endort quand même, le geste repart au prochain dessin, et le
    /// serveur, qui connaît son numéro, ne le compte qu'une fois.
    static func partir(_ s: SoinEnvoye) async {
        attente += [s]
        let envoi = Task { await EnvoiSoins.commun.envoyer(s) }
        ProcessInfo.processInfo.performExpiringActivity(withReason: "soin du compagnon") { fin in
            guard !fin else { return }
            let fini = DispatchSemaphore(value: 0)
            Task {
                await envoi.value
                fini.signal()
            }
            _ = fini.wait(timeout: .now() + 15)
        }
        await withCheckedContinuation { suite in
            let porte = UneFois(suite)
            Task {
                await envoi.value
                porte.passer()
            }
            Task {
                try? await Task.sleep(nanoseconds: 350_000_000)
                porte.passer()
            }
        }
    }
}

/// Le premier arrivé ouvre, l'autre ne fait rien.
private final class UneFois: @unchecked Sendable {
    private let verrou = NSLock()
    private var suite: CheckedContinuation<Void, Never>?
    init(_ suite: CheckedContinuation<Void, Never>) { self.suite = suite }
    func passer() {
        verrou.lock()
        let s = suite
        suite = nil
        verrou.unlock()
        s?.resume()
    }
}

/// Les gestes partent l'un après l'autre, dans l'ordre où on les a faits.
actor EnvoiSoins {
    static let commun = EnvoiSoins()
    private var tour: Task<Void, Never>?

    func envoyer(_ s: SoinEnvoye) async {
        let avant = tour
        let t = Task {
            await avant?.value
            await demander(s)
        }
        tour = t
        await t.value
    }

    /// Ceux qu'iOS a arrêtés en route ; d'hier, on les oublie.
    func rattraper() async {
        let maintenant = Date().timeIntervalSince1970
        Soins.attente.removeAll { maintenant - $0.soin.le > 12 * 3600 }
        for s in Soins.attente { await envoyer(s) }
    }

    private func demander(_ s: SoinEnvoye) async {
        // (déjà parti : on ne le compte pas deux fois)
        guard Soins.attente.contains(where: { $0.soin.le == s.soin.le }) else { return }
        do {
            let etat = try await API.appeler("widget_agir", ["p_action": "soin", "p_args": ["g": s.soin.g, "j": s.soin.j ?? "", "n": Int64(s.soin.le * 1000)]])
            Soins.attente.removeAll { $0.soin.le == s.soin.le }
            // d'autres gestes attendent : la réponse du dernier les comptera tous
            if Soins.attente.isEmpty { Memoire.garder(etat) }
        } catch {
            Soins.attente.removeAll { $0.soin.le == s.soin.le }
            if Soins.attente.isEmpty, var etat = Memoire.etat() {
                etat.compagnon = s.avant
                Memoire.garder(etat)
            }
            var l = Memoire.local
            if l.soin?.le == s.soin.le { l.soin = nil }
            l.erreur = Mots.erreur(error)
            l.erreurLe = Date().timeIntervalSince1970
            Memoire.local = l
            // le serveur a dit non (un proche vient de le nourrir, plus de friandises) : on relit la maison
            if let refus = error as? API.Erreur, case .serveur = refus { Partage.reglages.removeObject(forKey: "etat_le") }
        }
        Fraicheur.redessiner()
    }
}

/// Un geste pour lui. iOS ne redessine le widget qu'une fois le bouton fini : il n'attend donc pas longtemps le serveur, sinon
/// Mochi ne bougerait qu'après (vu sur l'iPhone simulé, le 27 déc.).
struct SoignerCompagnon: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "S’occuper du compagnon"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Geste") var g: String
    @Parameter(title: "Jouet") var j: String

    init() {}
    init(_ g: String, jouet: String = "") {
        self.g = g
        self.j = jouet
    }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        let le = Date().timeIntervalSince1970
        var local = Memoire.local
        // (un double toucher n'en compte qu'un)
        if let s = local.soin, s.g == g, le - s.le < 1 { return }
        guard var etat = Memoire.etat(), var c = etat.compagnon else { return }
        let avant = c
        guard let gain = Soins.compter(g, &c) else { return }
        etat.compagnon = c
        Memoire.garder(etat)
        let soin = Local.Soin(g: g, j: j.isEmpty ? nil : j, le: le, gain: gain)
        local.soin = soin
        local.erreur = nil
        local.erreurLe = nil
        Memoire.local = local
        await Soins.partir(SoinEnvoye(soin: soin, avant: avant))
    }
}
