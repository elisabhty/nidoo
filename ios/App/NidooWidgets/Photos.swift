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

    /// Une photo du fil déjà accessible au foyer, prise à la même date l’année précédente.
    static func souvenir(_ p: Etat.Photo, _ date: Date) -> Bool {
        guard !p.recue, let prise = Temps.date(p.q) else { return false }
        let calendrier = Calendar(identifier: .gregorian)
        let a = calendrier.dateComponents([.year, .month, .day], from: prise)
        let b = calendrier.dateComponents([.year, .month, .day], from: date)
        return a.month == b.month && a.day == b.day && (a.year ?? 0) + 1 == b.year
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
        if (9..<12).contains(Calendar.current.component(.hour, from: date)),
           let i = ps.firstIndex(where: { souvenir($0, date) }) { return i }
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

extension Pile {
    /// Ce qu'on montre : celle du dessus, et les deux qui attendent. Une nouvelle photo pas encore regardée passe la première : la
    /// toucher y mène tout droit.
    static func tete(_ etat: Etat, _ local: Local, _ date: Date, grand: Bool, nouvelles: [String] = []) -> (page: Page, suivante: Page?, apres: Page?, neuve: Bool)? {
        let toutes = pages(etat, date, grand: grand)
        guard !toutes.isEmpty else { return nil }
        let i = min(rang(etat, local, date, grand: grand), toutes.count - 1)
        var file = (1..<max(1, toutes.count)).map { toutes[(i + $0) % toutes.count] }
        var neuve = false
        if let n = nouvelles.first(where: { x in file.contains { $0.id == x } }), let k = file.firstIndex(where: { $0.id == n }) {
            file.insert(file.remove(at: k), at: 0)
            neuve = true
        }
        return (toutes[i], file.first, file.dropFirst().first, neuve)
    }

    /// Arrivées depuis moins d'un jour, d'un proche, et jamais passées devant.
    static func nouvelles(_ etat: Etat, vues: [String], _ date: Date, sauf: String?) -> [String] {
        photos(etat).filter { p in
            p.de != etat.moi && p.id != sauf && !vues.contains(p.id) && (Temps.date(p.q).map { date.timeIntervalSince($0) < 24 * 3600 } ?? false)
        }.map(\.id)
    }
}

/// Ce que ce téléphone a déjà regardé, et s'il sait qu'on peut feuilleter (Elisa, 26 déc. : « donner envie de la toucher »).
enum PhotosVues {
    private static var d: Tiroir { Partage.reglages }
    static var toutes: [String] { d.stringArray(forKey: "photos_vues") ?? [] }

    static func marquer(_ id: String) {
        guard !toutes.contains(id) else { return }
        d.set(Array((toutes + [id]).suffix(40)), forKey: "photos_vues")
    }

    static func sait() { d.set(true, forKey: "photos_feuillete") }

    /// La flèche à la main : jusqu'au premier toucher, trois jours au plus (elle ne reste pas sur les photos de qui l'ignore).
    static func fleche(_ date: Date) -> Bool {
        guard !d.bool(forKey: "photos_feuillete") else { return false }
        let le = d.double(forKey: "photos_fleche_le")
        if le == 0 { d.set(date.timeIntervalSince1970, forKey: "photos_fleche_le") }
        return le == 0 || date.timeIntervalSince1970 - le < 3 * 24 * 3600
    }
}

/// Les images de la pile : demandées à la fonction « widget-photo » avec la clé widget (les fichiers restent privés),
/// réduites, et gardées dans le groupe d'apps tant qu'elles sont dans la pile.
enum PhotoWidget {
    /// le plus grand côté gardé, en pixels : de quoi remplir un grand widget
    static let cote: CGFloat = 1000

    /// (chaque maison a les siennes : la pile de l'une n'efface pas celle de l'autre)
    private static var debut: String { "photo-\(Maison.ici)~" }

    static func fichier(_ id: String) -> URL {
        let propre = id.replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "..", with: "_")
        return Partage.dossier.appendingPathComponent(debut + propre + ".jpg")
    }

    /// Celle du dessus en grand, les deux suivantes en petit : un widget n'a que 30 Mo de mémoire.
    static func pour(_ etat: Etat?, _ local: Local, _ date: Date, grand: Bool, nouvelles: [String] = [], preparer: Bool = true) async -> [String: UIImage] {
        guard let etat else { return [:] }
        if preparer { await charger(Pile.photos(etat).filter { !$0.billet }) }
        guard let tete = Pile.tete(etat, local, date, grand: grand, nouvelles: nouvelles) else { return [:] }
        let tirages = Set(Pile.photos(etat).filter(\.tirage).map(\.id))
        var images: [String: UIImage] = [:]
        for (j, page) in [tete.page, tete.suivante, tete.apres].enumerated() {
            guard case .photo(let id)? = page, images[id] == nil, let data = try? Data(contentsOf: fichier(id)) else { continue }
            let petite = reduire(data, j == 0 ? (grand ? 780 : 680) : grand ? 400 : 150)
            // (ce qu'on m'envoie est un tirage, montré en entier : rien n'y est coupé)
            images[id] = tirages.contains(id) ? petite : petite.map { sansCadreCoupe($0, forme: grand ? 234.0 / 184 : 1) }
        }
        return images
    }

    /// Les fichiers qui manquent, tous en même temps ; ceux qui ne sont plus dans la pile s'en vont.
    private static func charger(_ ps: [Etat.Photo]) async {
        let dossier = Partage.dossier
        let voulus = Set(ps.map { fichier($0.id).lastPathComponent })
        for u in (try? FileManager.default.contentsOfDirectory(at: dossier, includingPropertiesForKeys: nil)) ?? []
        where u.lastPathComponent.hasPrefix("photo-") && !voulus.contains(u.lastPathComponent) {
            let nom = u.lastPathComponent, maison = nom.dropFirst(6).prefix { $0 != "~" }
            // (d'avant le 28 déc., sans maison ; ou d'une maison quittée)
            if nom.hasPrefix(debut) || !nom.contains("~") || !Maison.connue(String(maison)) { try? FileManager.default.removeItem(at: u) }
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

    /// Sans les restes d'un cadre que le widget coupe (CadrePhoto.swift).
    static func sansCadreCoupe(_ image: UIImage, forme: CGFloat) -> UIImage {
        guard let cg = image.cgImage, let r = CadrePhoto.dedans(cg, forme: forme), let coupee = cg.cropping(to: r) else { return image }
        return UIImage(cgImage: coupee)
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
    func placeholder(in context: Context) -> Entree { .exemple().enAttente() }

    private func entree(_ f: WidgetFamily) async -> Entree {
        var e = await Source.entree()
        guard let etat = e.etat else { return e }
        var contenu = etat
        var cartes = Pile.photos(etat)
        if f == .systemLarge { cartes += etat.courrier ?? [] }
        contenu.courrier = nil
        contenu.photos = cartes.filter { ($0.fin ?? .distantFuture) > e.date }
            .sorted { (Temps.date($0.q) ?? .distantPast) > (Temps.date($1.q) ?? .distantPast) }
        contenu.photo = nil
        e.etat = contenu
        await remplir(&e, contenu, f)
        return e
    }

    /// Les images de cette heure-là, et (en petit) ce qui est nouveau.
    private func remplir(_ e: inout Entree, _ etat: Etat, _ f: WidgetFamily) async {
        let grand = f != .systemSmall
        if !grand {
            e.nouvelles = Pile.nouvelles(etat, vues: PhotosVues.toutes, e.date, sauf: Pile.tete(etat, e.local, e.date, grand: false)?.page.id)
            e.fleche = PhotosVues.fleche(e.date)
        }
        e.images = await PhotoWidget.pour(etat, e.local, e.date, grand: grand, nouvelles: e.nouvelles)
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
            // celle qui passe devant n'est plus une nouveauté
            defer { if case .photo(let id)? = Pile.tete(etat, base.local, base.date, grand: context.family != .systemSmall)?.page { PhotosVues.marquer(id) } }
            let grand = context.family != .systemSmall
            var dates = Set(t.entries.map(\.date))
            if let d = Pile.prochain(etat, base.local, base.date, grand: grand) { dates.insert(d) }
            // Même hors ligne, chaque échéance retire la carte et son avatar.
            let cartes = Pile.photos(etat)
            dates.formUnion(cartes.compactMap(\.fin))
            var politique = t.policy
            var clin: Date?
            if let choix = base.local.avecQui, base.local.partageAvec(base.date) != nil {
                let fin = Date(timeIntervalSince1970: choix.le + Local.dureeAvecQui + 0.5)
                dates.insert(fin)
                politique = .after(fin.addingTimeInterval(1))
                if base.date.timeIntervalSince1970 - choix.le < 4 {
                    clin = base.date.addingTimeInterval(2.4)
                    if let clin { dates.insert(clin) }
                }
            }
            var entrees: [Entree] = []
            // Réutiliser les mêmes images tant que les trois tirages visibles ne changent pas.
            func ids(_ e: Entree) -> [String] {
                guard let etat = e.etat, let tete = Pile.tete(etat, e.local, e.date, grand: grand, nouvelles: e.nouvelles) else { return [] }
                return [tete.page.id, tete.suivante?.id, tete.apres?.id].compactMap { $0 }
            }
            var cache = [ids(base): base.images]
            for date in dates.sorted() where date >= base.date {
                var e = base
                e.date = date
                if let clin, date < clin { e.battement = 1 }
                var visible = etat
                visible.photos = cartes.filter { ($0.fin ?? .distantFuture) > date }
                e.etat = visible
                if date != base.date {
                    e.nouvelles = e.nouvelles.filter { id in visible.photos?.contains { $0.id == id } == true }
                    let cle = ids(e)
                    if let images = cache[cle] { e.images = images }
                    else {
                        e.images = await PhotoWidget.pour(visible, e.local, date, grand: grand, nouvelles: e.nouvelles, preparer: false)
                        cache[cle] = e.images
                    }
                }
                entrees.append(e)
            }
            completion(Timeline(entries: entrees, policy: politique))
        }
    }
}

// ───────── Les boutons ─────────

/// Avec qui partager son instant (« tous » : toute la maison) : le toucher le choisit (le retoucher l'enlève), sans réseau. L'appli s'ouvre ensuite avec
/// « Capturer ».
struct ChoisirAvecQui: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Choisir avec qui partager une photo"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Proche") var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        await agir { faire() }
        return .result()
    }

    private func faire() {
        var local = Memoire.local
        local.avecQui = local.partageAvec(Date()) == id ? nil : Local.Choix(id: id, le: Date().timeIntervalSince1970)
        Memoire.local = local
        WidgetCenter.shared.reloadTimelines(ofKind: "NidooPhoto")
    }
}

/// Feuilleter la pile, sans réseau.
struct FeuilleterPhotos: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Voir la photo suivante"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Photo") var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        await agir { faire() }
        return .result()
    }

    private func faire() {
        var local = Memoire.local
        local.photo = Local.Choix(id: id, le: Date().timeIntervalSince1970)
        Memoire.local = local
        PhotosVues.sait()
        WidgetCenter.shared.reloadTimelines(ofKind: "NidooPhoto")
    }
}
