import AppIntents
import ImageIO
import SwiftUI
import UIKit
import WidgetKit

// « Photos et dessins » (Elisa, 25 déc. : « dans le widget photo il y aura les photos, le défi photo, qu'on veut envoyer à nos
// proches ») : une pile de tirages à feuilleter. Les photos que la famille met sur les widgets, celles du défi, celles
// qu'un proche m'envoie ; au bout de la pile, le défi du jour et « Envoyer une photo ». Le dessin est dans VuesPhotos.swift.

/// Le défi photo du jour, sans rien demander au serveur : la même liste, dans le même ordre, que dans l'appli
/// (PHOTO_CHALLENGES, src/lib/data.ts ; un test vérifie qu'elles sont pareilles).
enum Defis {
    static let photos = [
        "Ce que tu vois par ta fenêtre",
        "Ton petit-déjeuner du jour",
        "Tes chaussettes les plus drôles",
        "Ta grimace la plus ridicule",
        "Un objet qui te fait penser à la famille",
        "La tête que tu fais au réveil",
        "Le bazar de ta chambre ou de ton bureau, sans ranger avant",
        "Ce que tu cuisines ce soir",
        "Ton coin préféré de chez toi",
        "Un truc qui t’a fait rire",
        "Ce qu’il y a dans ton frigo en ce moment",
        "La plus belle plante autour de toi",
        "Quelqu’un de la famille en pleine grimace",
        "Un souvenir retrouvé dans un tiroir",
        "Ta place habituelle à table, vue de ta chaise",
        "Le canapé, avec celui qui prend toute la place",
        "Ton goûter du jour, avant de le manger",
        "La porte de ta chambre ou de ton bureau",
        "Un objet que tout le monde cherche toujours à la maison",
        "Tes clés, là où elles sont vraiment",
        "Le dessert que tu rêves de manger ce soir",
        "Une photo floue mais drôle de ta galerie",
        "Ce que tu vois en levant les yeux, là, maintenant",
        "Ton sac ou ton cartable, prêt pour demain",
        "La fenêtre la plus proche de toi, de l’intérieur",
        "Un truc rouge, un truc bleu, dans la même photo",
        "Le coin où tout le monde pose ses affaires en rentrant",
        "Ta main à côté de celle de quelqu’un de la famille",
        "Le ciel par la fenêtre, sans sortir",
        "Quelque chose qui sent bon chez toi",
    ]

    static func duJour(_ d: Date) -> String {
        let ici = d.timeIntervalSince1970 + Double(TimeZone.current.secondsFromGMT(for: d))
        return photos[Int((ici / 86_400).rounded(.down)) % photos.count]
    }
}

/// La pile : ce qui est dessus, ce qui attend dessous.
enum Pile {
    enum Page: Equatable {
        case photo(String), defi, envoyer
        var id: String {
            switch self {
            case .photo(let id): return id
            case .defi: return "defi"
            case .envoyer: return "envoyer"
            }
        }
    }

    /// Les photos à feuilleter (un ancien serveur n'en donne qu'une).
    static func photos(_ etat: Etat) -> [Etat.Photo] { etat.photos ?? [etat.photo].compactMap { $0 } }

    /// Ai-je relevé le défi du jour ? Le serveur le dit ; sinon, une des photos peut être la mienne.
    static func defiFait(_ etat: Etat, _ date: Date) -> Bool {
        if let fait = etat.defi_fait { return fait }
        return photos(etat).contains { $0.de == etat.moi && $0.d == Defis.duJour(date) }
    }

    /// Toutes les cartes : les photos, puis le défi tant qu'il n'est pas relevé. En petit, il laisse ensuite sa place à « Envoyer
    /// une photo » ; en grand, c'est le bas du widget qui envoie, toujours (Elisa, 26 déc. : « pas parler des défis pour la
    /// partie du bas »).
    static func pages(_ etat: Etat, _ date: Date, grand: Bool) -> [Page] {
        photos(etat).map { Page.photo($0.id) } + (!defiFait(etat, date) ? [Page.defi] : grand ? [] : [Page.envoyer])
    }

    /// Celle du dessus : celle qu'on a choisie tout à l'heure ; sinon la dernière arrivée, puis une autre toutes les trois
    /// heures, pour revoir les précédentes (en grand, le défi du jour passe à son tour).
    static func rang(_ etat: Etat, _ local: Local, _ date: Date, grand: Bool) -> Int {
        let toutes = pages(etat, date, grand: grand)
        if let choix = local.photo, choix.valable(date), let i = toutes.firstIndex(where: { $0.id == choix.id }) { return i }
        let ps = photos(etat)
        let n = grand ? toutes.count : ps.count
        guard !ps.isEmpty, n > 1 else { return 0 }
        if let q = Temps.date(ps[0].q), date.timeIntervalSince(q) < 6 * 3600 { return 0 }
        return Int(date.timeIntervalSince1970 / (3 * 3600)) % n
    }

    /// L'instant où la pile tournera toute seule, s'il est proche (au-delà, le widget aura redemandé l'état d'ici là).
    static func prochain(_ etat: Etat, _ local: Local, _ date: Date, grand: Bool) -> Date? {
        guard (grand ? pages(etat, date, grand: true) : photos(etat).map { Page.photo($0.id) }).count > 1 else { return nil }
        let pas: Double = 3 * 3600
        var l = [Date(timeIntervalSince1970: (date.timeIntervalSince1970 / pas).rounded(.up) * pas + 1)]
        if let choix = local.photo, choix.valable(date) { l.append(Date(timeIntervalSince1970: choix.le + 1801)) }
        return l.filter { $0 > date && $0.timeIntervalSince(date) < 3600 }.min()
    }
}

/// Les images de la pile : demandées à la fonction « widget-photo » avec la clé widget (les fichiers restent privés),
/// réduites, et gardées dans le groupe d'apps tant qu'elles sont dans la pile.
enum PhotoWidget {
    /// le plus grand côté gardé, en pixels : de quoi remplir un grand widget
    static let cote: CGFloat = 1000

    static func fichier(_ id: String) -> URL {
        let propre = id.replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "..", with: "_")
        return Partage.dossier.appendingPathComponent("photo-" + propre + ".jpg")
    }

    /// Celle du dessus en grand, les deux suivantes en petit : un widget n'a que 30 Mo de mémoire.
    static func pour(_ etat: Etat?, _ local: Local, _ date: Date, grand: Bool) async -> [String: UIImage] {
        guard let etat, !Pile.photos(etat).isEmpty else { return [:] }
        await charger(Pile.photos(etat))
        let pages = Pile.pages(etat, date, grand: grand)
        let rang = Pile.rang(etat, local, date, grand: grand)
        var images: [String: UIImage] = [:]
        for j in 0..<min(3, pages.count) {
            guard case .photo(let id) = pages[(rang + j) % pages.count], images[id] == nil, let data = try? Data(contentsOf: fichier(id)) else { continue }
            images[id] = reduire(data, j == 0 ? (grand ? 780 : 680) : grand ? 400 : 150)
        }
        return images
    }

    /// Les fichiers qui manquent, tous en même temps ; ceux qui ne sont plus dans la pile s'en vont.
    private static func charger(_ ps: [Etat.Photo]) async {
        let dossier = Partage.dossier
        let voulus = Set(ps.map { fichier($0.id).lastPathComponent })
        for u in (try? FileManager.default.contentsOfDirectory(at: dossier, includingPropertiesForKeys: nil)) ?? []
        where u.lastPathComponent.hasPrefix("photo-") && !voulus.contains(u.lastPathComponent) {
            try? FileManager.default.removeItem(at: u)
        }
        await withTaskGroup(of: Void.self) { groupe in
            for p in ps.prefix(8) where !FileManager.default.fileExists(atPath: fichier(p.id).path) {
                groupe.addTask {
                    guard let data = await telecharger(id: p.id), let petite = reduire(data, cote) else { return }
                    try? petite.jpegData(compressionQuality: 0.84)?.write(to: fichier(p.id), options: .atomic)
                }
            }
        }
    }

    private static func telecharger(id: String) async -> Data? {
        guard Partage.branche, let base = Partage.url, let apikey = Partage.apikey, let cle = Partage.cle,
              let url = URL(string: base + "/functions/v1/widget-photo")
        else { return nil }
        var requete = URLRequest(url: url, timeoutInterval: 15)
        requete.httpMethod = "POST"
        requete.cachePolicy = .reloadIgnoringLocalCacheData
        requete.setValue("application/json", forHTTPHeaderField: "Content-Type")
        requete.setValue(apikey, forHTTPHeaderField: "apikey")
        requete.httpBody = try? JSONSerialization.data(withJSONObject: ["p_key": cle, "p_photo": id])
        guard let r = try? await URLSession.shared.data(for: requete),
              let http = r.1 as? HTTPURLResponse, http.statusCode == 200,
              // un partage, ou minuit, peut séparer la lecture de l'état et celle de l'image
              http.value(forHTTPHeaderField: "x-photo") == id, !r.0.isEmpty
        else { return nil }
        return r.0
    }

    /// Réduite sans jamais décoder l'image entière (ImageIO), dans le bon sens.
    static func reduire(_ data: Data, _ cote: CGFloat) -> UIImage? {
        guard let source = CGImageSourceCreateWithData(data as CFData, [kCGImageSourceShouldCache: false] as CFDictionary) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceThumbnailMaxPixelSize: cote,
        ]
        guard let cg = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
        return UIImage(cgImage: cg)
    }
}

/// « Photos et dessins » : l'état de la maison, puis les images de la pile.
struct FournisseurPhoto: TimelineProvider {
    func placeholder(in context: Context) -> Entree { .exemple() }

    private func entree(_ f: WidgetFamily) async -> Entree {
        var e = await Source.entree()
        guard let etat = e.etat else { return e }
        e.images = await PhotoWidget.pour(etat, e.local, e.date, grand: f != .systemSmall)
        return e
    }

    func getSnapshot(in context: Context, completion: @escaping (Entree) -> Void) {
        if context.isPreview {
            completion(.exemple())
            return
        }
        Task { completion(await entree(context.family)) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entree>) -> Void) {
        Task {
            let base = await entree(context.family)
            let t = Source.chronologie(base)
            guard let etat = base.etat else { return completion(t) }
            var entrees = t.entries
            // la pile tourne d'elle-même : la suivante, avec ses images (elles sont déjà dans le téléphone)
            if let d = Pile.prochain(etat, base.local, base.date, grand: context.family != .systemSmall) {
                var e = base
                e.date = d
                e.images = await PhotoWidget.pour(etat, base.local, d, grand: context.family != .systemSmall)
                entrees = entrees.filter { $0.date <= d } + [e] + entrees.filter { $0.date > d }.map { apres -> Entree in
                    var x = e
                    x.date = apres.date
                    return x
                }
            }
            // on vient de choisir un proche : Mochi fait un clin d'œil, puis rouvre l'œil ; deux minutes après, la question revient
            if let choix = base.local.avecQui, base.local.partageAvec(base.date) != nil {
                let fin = Date(timeIntervalSince1970: choix.le + Local.dureeAvecQui + 0.5)
                var suite = [base]
                if base.date.timeIntervalSince1970 - choix.le < 4 {
                    suite[0].battement = 1
                    var apres = base
                    apres.date = base.date.addingTimeInterval(2.4)
                    suite.append(apres)
                }
                var plus = base
                plus.date = fin
                suite.append(plus)
                return completion(Timeline(entries: suite, policy: .after(fin.addingTimeInterval(1))))
            }
            completion(Timeline(entries: entrees, policy: t.policy))
        }
    }
}

// ───────── Les boutons ─────────

/// Avec qui partager son instant (« tous » : toute la maison) : le toucher le choisit (le retoucher l'enlève), sans réseau. L'appli s'ouvre ensuite avec
/// « Capturer ».
struct ChoisirAvecQui: AppIntent {
    static var title: LocalizedStringResource = "Choisir avec qui partager une photo"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Proche") var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        var local = Memoire.local
        local.avecQui = local.partageAvec(Date()) == id ? nil : Local.Choix(id: id, le: Date().timeIntervalSince1970)
        Memoire.local = local
        WidgetCenter.shared.reloadTimelines(ofKind: "NidooPhoto")
        return .result()
    }
}

/// Feuilleter la pile, sans réseau.
struct FeuilleterPhotos: AppIntent {
    static var title: LocalizedStringResource = "Voir la photo suivante"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Photo") var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        var local = Memoire.local
        local.photo = Local.Choix(id: id, le: Date().timeIntervalSince1970)
        Memoire.local = local
        WidgetCenter.shared.reloadTimelines(ofKind: "NidooPhoto")
        return .result()
    }
}
