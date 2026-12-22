import AppIntents
import Foundation
import ImageIO
@preconcurrency import MapKit
import UIKit
import WidgetKit

/// Le serveur, vu des widgets : les fonctions de la base, appelées avec la clé widget (jamais avec la session du compte).
enum API {
    enum Erreur: Error {
        case pasBranche
        case reseau
        case serveur(String)
    }

    static func appeler(_ fonction: String, _ corps: [String: Any] = [:]) async throws -> Etat {
        guard Partage.branche, let base = Partage.url, let apikey = Partage.apikey, let cle = Partage.cle,
              let url = URL(string: base + "/rest/v1/rpc/" + fonction)
        else { throw Erreur.pasBranche }
        var requete = URLRequest(url: url, timeoutInterval: 12)
        requete.httpMethod = "POST"
        requete.setValue("application/json", forHTTPHeaderField: "Content-Type")
        // la clé publique du projet, dans l'en-tête « apikey » seulement (ce n'est pas un jeton de session)
        requete.setValue(apikey, forHTTPHeaderField: "apikey")
        var c = corps
        c["p_key"] = cle
        requete.httpBody = try? JSONSerialization.data(withJSONObject: c)
        let data: Data
        let reponse: URLResponse
        do {
            (data, reponse) = try await URLSession.shared.data(for: requete)
        } catch {
            throw Erreur.reseau
        }
        guard let http = reponse as? HTTPURLResponse else { throw Erreur.reseau }
        guard http.statusCode < 300 else {
            let objet = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
            let code = (objet?["message"] as? String) ?? "ERREUR_\(http.statusCode)"
            if code == "CLE_INCONNUE" {
                // la clé n'existe plus (proche retiré de la maison, trop d'appareils) : l'appli en demandera une autre
                Partage.reglages.set(cle, forKey: "cle_refusee")
            }
            throw Erreur.serveur(code)
        }
        do {
            return try JSONDecoder().decode(Etat.self, from: data)
        } catch {
            throw Erreur.serveur("REPONSE_ILLISIBLE")
        }
    }
}

/// Ce qu'un widget dessine à un instant donné.
struct Entree: TimelineEntry {
    var date: Date
    var etat: Etat?
    var local = Local()
    /// le proche choisi dans les réglages du widget
    var proche: String?
    /// taches, courses ou tout
    var liste = "taches"
    /// l'appli a-t-elle donné sa clé ?
    var branche = true
    /// la clé a été refusée (proche retiré de la maison, autre compte) : l'appli doit en redonner une
    var rebrancher = false
    /// la famille d'exemple (galerie des widgets)
    var apercu = false
    /// « Où sont mes proches ? » : la carte, dessinée pour la taille de ce widget
    var carte: CarteRendue?
    /// « Notre photo » : l'image de la photo, réduite pour le widget
    var photo: PhotoRendue?

    /// Dans la galerie des widgets (et tant que rien n'est chargé) : une famille d'exemple.
    static func exemple(_ date: Date = Date()) -> Entree { Entree(date: date, etat: .exemple, apercu: true) }
}

enum Source {
    static func entree() async -> Entree {
        guard Partage.branche else { return Entree(date: Date(), etat: nil, local: Memoire.local, branche: false) }
        // la clé n'est plus bonne : plus d'ancien état ni de boutons qui échouent, on demande d'ouvrir l'appli
        if let refusee = Partage.reglages.string(forKey: "cle_refusee"), refusee == Partage.cle {
            return Entree(date: Date(), etat: nil, local: Memoire.local, branche: false, rebrancher: true)
        }
        return Entree(date: Date(), etat: await etat(), local: Memoire.local)
    }

    static func etat() async -> Etat? {
        // un bouton vient de ramener l'état à jour : inutile de le redemander
        if let frais = Memoire.etat(moinsDe: 20) { return frais }
        return await Demande.commune.etat()
    }

    /// La suite des instants où le widget change tout seul, sans rien redemander au serveur.
    static func chronologie(_ base: Entree) -> Timeline<Entree> {
        let maintenant = base.date
        var instants: [Date] = []
        // la confirmation « envoyé » et le message d'erreur s'effacent
        if let envoi = base.local.envoi { instants.append(Date(timeIntervalSince1970: envoi.le + Local.dureeConfirmation)) }
        if let le = base.local.erreurLe { instants.append(Date(timeIntervalSince1970: le + Local.dureeErreur)) }
        // à minuit, « demain » devient « aujourd'hui »
        if let demain = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: maintenant)) {
            instants.append(demain.addingTimeInterval(2))
        }
        let suite = maintenant.addingTimeInterval(15 * 60)
        var entrees = [base]
        for i in instants.sorted() where i > maintenant {
            var e = base
            e.date = i
            entrees.append(e)
        }
        return Timeline(entries: entrees, policy: .after(suite))
    }
}

/// Plusieurs widgets se redessinent souvent en même temps : une seule question au serveur pour tous.
actor Demande {
    static let commune = Demande()
    private var enCours: Task<Etat?, Never>?

    func etat() async -> Etat? {
        if let enCours { return await enCours.value }
        let tache = Task<Etat?, Never> {
            if let e = try? await API.appeler("widget_etat") {
                Memoire.garder(e)
                return e
            }
            return Memoire.etat()
        }
        enCours = tache
        let e = await tache.value
        enCours = nil
        return e
    }
}

/// Les widgets sans réglage.
struct Fournisseur: TimelineProvider {
    func placeholder(in context: Context) -> Entree { .exemple() }

    func getSnapshot(in context: Context, completion: @escaping (Entree) -> Void) {
        if context.isPreview {
            completion(.exemple())
            return
        }
        Task { completion(await Source.entree()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entree>) -> Void) {
        Task { completion(Source.chronologie(await Source.entree())) }
    }
}

/// « Où sont mes proches ? » : l'état de la maison, puis la carte à la taille du widget.
struct FournisseurOu: TimelineProvider {
    func placeholder(in context: Context) -> Entree { .exemple() }

    func getSnapshot(in context: Context, completion: @escaping (Entree) -> Void) {
        Task {
            var e: Entree
            if context.isPreview {
                e = .exemple()
            } else {
                e = await Source.entree()
            }
            e.carte = await CarteProches.pour(e.etat, f: context.family, widget: context.displaySize, date: e.date)
            completion(e)
        }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entree>) -> Void) {
        Task {
            var e = await Source.entree()
            e.carte = await CarteProches.pour(e.etat, f: context.family, widget: context.displaySize, date: e.date)
            completion(Source.chronologie(e))
        }
    }
}

/// La carte d'un widget « Où sont mes proches ? » : un ou plusieurs instantanés de Plans, et l'endroit où tombe chacun
/// dessus (les têtes se dessinent par-dessus, voir CarteTetes).
/// (Elisa, 20 déc. : « comment faire quand il y aura une personne à Bordeaux, une à Paris ») Une seule ville : une carte.
/// De 2 à 4 villes : un collage, un morceau par ville, la mienne d'abord. 5 villes ou plus : la mienne, et « +N ailleurs ».
struct CarteRendue: @unchecked Sendable {
    struct Morceau: @unchecked Sendable {
        var image: UIImage
        /// où tombe chacun sur ce morceau, en points (l'origine en haut à gauche du morceau)
        var points: [String: CGPoint]
        /// sa place dans la carte
        var cadre: CGRect
        /// combien de mètres fait un point (le halo d'une position approximative)
        var metresParPoint: Double
        /// la taille des têtes sur ce morceau
        var tete: CGFloat
        /// la ville (le nom qui revient le plus dans ses positions) et, sauf pour la mienne, sa distance à la mienne
        var ville: String?
        var km: Int?
    }
    var morceaux: [Morceau]
    var taille: CGSize
    /// 5 villes ou plus : ceux qui ne sont pas sur la carte, et dans combien de villes
    var ailleurs: [String] = []
    var villesAilleurs = 0
    var collage: Bool { morceaux.count > 1 }
}

enum CarteProches {
    /// La place de la carte dans le widget : tout le petit, la gauche du moyen, le haut du grand.
    static func taille(_ f: WidgetFamily, widget: CGSize) -> CGSize {
        switch f {
        case .systemSmall: return widget
        case .systemMedium: return CGSize(width: (widget.width * 0.46).rounded(), height: widget.height)
        default: return CGSize(width: widget.width, height: (widget.height * 0.46).rounded())
        }
    }

    typealias Marges = (haut: Double, bas: Double, cote: Double)

    /// De la place autour des points : au-dessus pour les têtes (accrochées par leur pointe) ; dessous, le logo de Plans
    /// (en bas à gauche, il doit rester visible) et l'étiquette du petit ; et sur les côtés.
    static func marges(_ f: WidgetFamily) -> Marges {
        f == .systemSmall ? (50, 40, 26) : (50, 30, 26)
    }

    /// Les positions à mettre sur la carte : celles qui sont partagées en ce moment, la mienne comprise.
    static func aMontrer(_ etat: Etat, date: Date) -> [Etat.Position] {
        (etat.positions ?? []).filter { !$0.finie(date) && etat.membre($0.id) != nil }
    }

    // ───────── Les villes ─────────

    struct Zone {
        var positions: [Etat.Position]
        var ville: String?
        var centre: CLLocationCoordinate2D
    }

    /// La distance entre deux points, en km.
    static func km(_ a: CLLocationCoordinate2D, _ b: CLLocationCoordinate2D) -> Double {
        let r = Double.pi / 180
        let h = pow(sin((b.latitude - a.latitude) * r / 2), 2)
            + cos(a.latitude * r) * cos(b.latitude * r) * pow(sin((b.longitude - a.longitude) * r / 2), 2)
        return 2 * 6371 * asin(min(1, sqrt(h)))
    }

    /// « 500 km », « 12 km »
    static func texteKm(_ d: Int) -> String {
        let n = d >= 100 ? Int((Double(d) / 10).rounded()) * 10 : d
        let f = NumberFormatter()
        f.locale = Locale(identifier: "fr_FR")
        f.numberStyle = .decimal
        return (f.string(from: NSNumber(value: n)) ?? "\(n)") + "\u{00A0}km"
    }

    /// Les villes : à plus de 30 km du premier d'un groupe, on est dans une autre. La mienne d'abord, puis les plus
    /// peuplées ; chacune prend le nom qui revient le plus dans ses positions.
    static func zones(_ ps: [Etat.Position], moi: String) -> [Zone] {
        var zs: [Zone] = []
        for p in ps.sorted(by: { ($0.id == moi ? 0 : 1, $0.id) < ($1.id == moi ? 0 : 1, $1.id) }) {
            let c = CLLocationCoordinate2D(latitude: p.la, longitude: p.lo)
            if let i = zs.firstIndex(where: { km($0.centre, c) < 30 }) {
                zs[i].positions.append(p)
            } else {
                zs.append(Zone(positions: [p], ville: nil, centre: c))
            }
        }
        for i in zs.indices {
            let noms = Dictionary(grouping: zs[i].positions.compactMap(\.v), by: { $0 })
            zs[i].ville = noms.max { ($0.value.count, $1.key) < ($1.value.count, $0.key) }?.key
        }
        guard let premiere = zs.first else { return [] }
        let mienne = premiere.positions.contains { $0.id == moi }
        let reste = (mienne ? Array(zs.dropFirst()) : zs).sorted { ($0.positions.count, $1.ville ?? "") > ($1.positions.count, $0.ville ?? "") }
        return mienne ? [premiere] + reste : reste
    }

    /// Les morceaux du collage dans la carte : deux l'un sur l'autre (en colonnes sur le grand, plus large que haut),
    /// trois (une en haut, deux en bas ; en colonnes sur le grand), quatre en carré.
    static func cadres(_ n: Int, f: WidgetFamily, taille t: CGSize) -> [CGRect] {
        let w = t.width, h = t.height
        let dw = (w / 2).rounded(), dh = (h / 2).rounded()
        switch n {
        case ...1:
            return [CGRect(origin: .zero, size: t)]
        case 2:
            return f == .systemLarge
                ? [CGRect(x: 0, y: 0, width: dw, height: h), CGRect(x: dw, y: 0, width: w - dw, height: h)]
                : [CGRect(x: 0, y: 0, width: w, height: dh), CGRect(x: 0, y: dh, width: w, height: h - dh)]
        case 3:
            if f == .systemLarge {
                let c = (w / 3).rounded()
                return [CGRect(x: 0, y: 0, width: c, height: h), CGRect(x: c, y: 0, width: c, height: h), CGRect(x: 2 * c, y: 0, width: w - 2 * c, height: h)]
            }
            return [CGRect(x: 0, y: 0, width: w, height: dh), CGRect(x: 0, y: dh, width: dw, height: h - dh), CGRect(x: dw, y: dh, width: w - dw, height: h - dh)]
        default:
            return [CGRect(x: 0, y: 0, width: dw, height: dh), CGRect(x: dw, y: 0, width: w - dw, height: dh),
                    CGRect(x: 0, y: dh, width: dw, height: h - dh), CGRect(x: dw, y: dh, width: w - dw, height: h - dh)]
        }
    }

    /// La taille des têtes sur un morceau.
    static func tete(_ f: WidgetFamily, _ cadre: CGSize, collage: Bool) -> CGFloat {
        guard collage else { return f == .systemLarge ? 36 : 30 }
        if cadre.width >= 150 && cadre.height >= 150 { return 30 }
        return cadre.width >= 150 || cadre.height >= 150 ? 26 : 22
    }

    // ───────── Les instantanés ─────────

    /// L'instantané de Plans qui montre ces positions (au plus près : une rue, pas une maison).
    static func instantane(_ positions: [Etat.Position], taille: CGSize, marges m: Marges) async -> (UIImage, [String: CGPoint], Double)? {
        guard !positions.isEmpty, taille.width > 40, taille.height > 40 else { return nil }
        let latMoyenne = positions.map(\.la).reduce(0, +) / Double(positions.count)
        let ky = 111_195.0
        let kx = ky * max(cos(latMoyenne * .pi / 180), 0.05)
        let xs = positions.map { $0.lo * kx }
        let ys = positions.map { $0.la * ky }
        let x0 = xs.min() ?? 0, x1 = xs.max() ?? 0, y0 = ys.min() ?? 0, y1 = ys.max() ?? 0
        let utileL = max(Double(taille.width) - 2 * m.cote, 20)
        let utileH = max(Double(taille.height) - m.haut - m.bas, 12)
        let parPoint = max((x1 - x0) / utileL, (y1 - y0) / utileH, 3)
        // plus de place en haut (les têtes) qu'en bas : le groupe descend un peu sous le milieu de la carte
        let decale = (m.haut - m.bas) / 2 * parPoint
        let centre = CLLocationCoordinate2D(latitude: ((y0 + y1) / 2 + decale) / ky, longitude: (x0 + x1) / 2 / kx)
        let o = MKMapSnapshotter.Options()
        o.region = MKCoordinateRegion(
            center: centre,
            span: MKCoordinateSpan(latitudeDelta: Double(taille.height) * parPoint / ky, longitudeDelta: Double(taille.width) * parPoint / kx)
        )
        o.size = taille
        o.scale = 3
        o.mapType = .mutedStandard
        o.pointOfInterestFilter = .excludingAll
        o.showsBuildings = false
        o.traitCollection = UITraitCollection(userInterfaceStyle: .light)
        let outil = MKMapSnapshotter(options: o)
        let pris: MKMapSnapshotter.Snapshot? = await withCheckedContinuation { suite in
            outil.start(with: .global(qos: .userInitiated)) { s, _ in
                _ = outil
                suite.resume(returning: s)
            }
        }
        guard let s = pris else { return nil }
        var points: [String: CGPoint] = [:]
        for p in positions { points[p.id] = s.point(for: CLLocationCoordinate2D(latitude: p.la, longitude: p.lo)) }
        // l'échelle vraie, mesurée sur l'image (Plans ajuste la région à sa façon)
        let a = s.point(for: centre)
        let b = s.point(for: CLLocationCoordinate2D(latitude: centre.latitude + 0.01, longitude: centre.longitude))
        let ecart = Double(abs(a.y - b.y))
        return (s.image, points, ecart > 0.1 ? 0.01 * ky / ecart : parPoint)
    }

    /// La carte d'un widget : une ville, le collage de 2 à 4 villes, ou ma ville et « +N ailleurs ».
    static func fabriquer(_ positions: [Etat.Position], moi: String, taille: CGSize, f: WidgetFamily) async -> CarteRendue? {
        let zs = zones(positions, moi: moi)
        guard let premiere = zs.first else { return nil }
        if zs.count == 1 || zs.count >= 5 {
            let resume = zs.count >= 5
            var m = marges(f)
            // la carte du résumé garde de la place en bas pour « +N ailleurs »
            if resume { m.bas += f == .systemSmall ? 14 : 30 }
            guard let pris = await instantane(premiere.positions, taille: taille, marges: m) else { return nil }
            let morceau = CarteRendue.Morceau(image: pris.0, points: pris.1, cadre: CGRect(origin: .zero, size: taille), metresParPoint: pris.2,
                                              tete: tete(f, taille, collage: false), ville: premiere.ville, km: nil)
            let ailleurs = resume ? zs.dropFirst().flatMap { $0.positions.map(\.id) } : []
            return CarteRendue(morceaux: [morceau], taille: taille, ailleurs: ailleurs, villesAilleurs: resume ? zs.count - 1 : 0)
        }
        let rects = cadres(zs.count, f: f, taille: taille)
        let morceaux: [CarteRendue.Morceau?] = await withTaskGroup(of: (Int, CarteRendue.Morceau?).self) { groupe in
            for (i, z) in zs.enumerated() {
                let r = rects[i]
                let t = tete(f, r.size, collage: true)
                // sur un morceau : en haut l'étiquette de la ville, puis la place des têtes ; en bas, le logo de Plans
                let m: Marges = (Double(t) + 30, 16, Double(t) * 0.7 + 4)
                groupe.addTask {
                    guard let pris = await instantane(z.positions, taille: r.size, marges: m) else { return (i, nil) }
                    let d = i == 0 ? nil : Int(km(premiere.centre, z.centre).rounded())
                    return (i, CarteRendue.Morceau(image: pris.0, points: pris.1, cadre: r, metresParPoint: pris.2, tete: t, ville: z.ville, km: d))
                }
            }
            var faits = [CarteRendue.Morceau?](repeating: nil, count: zs.count)
            for await (i, m) in groupe { faits[i] = m }
            return faits
        }
        // un morceau qui manque (pas de réseau pour lui) : pas de carte du tout, la liste suffit
        guard morceaux.allSatisfy({ $0 != nil }) else { return nil }
        return CarteRendue(morceaux: morceaux.compactMap { $0 }, taille: taille)
    }

    /// La carte du widget, dès qu'une position est partagée (la mienne comprise) ; sans réseau, on n'attend pas plus
    /// de 8 s (le widget montre alors la liste seule ; un collage demande jusqu'à quatre instantanés).
    static func pour(_ etat: Etat?, f: WidgetFamily, widget: CGSize, date: Date = Date()) async -> CarteRendue? {
        guard let etat, !f.surEcranVerrouille else { return nil }
        let ps = aMontrer(etat, date: date)
        // la mienne seule suffit (Elisa, 20 déc. : « pas de position dans le widget » quand personne d'autre ne partage)
        guard !ps.isEmpty else { return nil }
        let t = taille(f, widget: widget)
        return await withTaskGroup(of: CarteRendue?.self) { groupe in
            groupe.addTask { await fabriquer(ps, moi: etat.moi, taille: t, f: f) }
            groupe.addTask {
                try? await Task.sleep(nanoseconds: 8_000_000_000)
                return nil
            }
            let premiere = await groupe.next() ?? nil
            groupe.cancelAll()
            return premiere
        }
    }
}

/// Le widget où l'on choisit sa liste.
struct FournisseurListe: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entree { .exemple() }

    func snapshot(for configuration: ChoixListe, in context: Context) async -> Entree {
        if context.isPreview { return .exemple() }
        var e = await Source.entree()
        e.liste = configuration.liste.rawValue
        return e
    }

    func timeline(for configuration: ChoixListe, in context: Context) async -> Timeline<Entree> {
        var e = await Source.entree()
        e.liste = configuration.liste.rawValue
        return Source.chronologie(e)
    }
}

extension Etat {
    /// La famille d'exemple (galerie des widgets, aperçus) : les personnages sont dans le catalogue d'images.
    static var exemple: Etat {
        let cal = Calendar.current
        let auj = cal.startOfDay(for: Date())
        func jour(_ n: Int) -> String {
            let d = cal.date(byAdding: .day, value: n, to: auj) ?? auj
            let c = cal.dateComponents([.year, .month, .day], from: d)
            return String(format: "%04d-%02d-%02d", c.year ?? 2026, c.month ?? 1, c.day ?? 1)
        }
        func ilYA(_ minutes: Double) -> String {
            ISO8601DateFormatter().string(from: Date().addingTimeInterval(-minutes * 60))
        }
        return Etat(
            v: 1,
            maintenant: ilYA(0),
            jour: jour(0),
            moi: "moi",
            famille: Famille(id: "f", n: "Les Martin", m: "maison", e: 128),
            membres: [
                Membre(id: "moi", n: "Moi", a: "exemple:ex-1", c: "lavande", h: "heureux", tel: true),
                Membre(id: "mamie", n: "Mamie", a: "exemple:ex-2", c: "rose", h: "serein", tel: true),
                Membre(id: "papa", n: "Papa", a: "exemple:ex-3", c: "ciel", h: "motive", tel: true),
                Membre(id: "lea", n: "Léa", a: "exemple:ex-4", c: "peche", h: "fete", tel: true),
                Membre(id: "tom", n: "Tom", a: "exemple:ex-5", c: "mousse", h: nil, tel: false),
            ],
            recues: [
                Recue(id: "r1", de: "mamie", k: "bisou", m: nil, q: ilYA(4), vu: false),
                Recue(id: "r2", de: "lea", k: "calin", m: nil, q: ilYA(95), vu: true),
                Recue(id: "r3", de: "papa", k: "courage", m: nil, q: ilYA(60 * 26), vu: true),
            ],
            envoyees: [Envoyee(a: "mamie", k: "coeur", q: ilYA(200))],
            recues_jour: 2,
            dates: [
                Jour(id: "d1", t: "Anniversaire de Léa", k: "anniversaire", s: nil, j: jour(5), f: jour(5), h: nil, l: nil, an: true),
                Jour(id: "d2", t: "Repas chez Mamie", k: "evenement", s: nil, j: jour(8), f: jour(8), h: "12:30", l: "Chez Mamie", an: false),
                Jour(id: "d3", t: "Dentiste de Tom", k: "rdv", s: nil, j: jour(12), f: jour(12), h: "17:15", l: nil, an: false),
                Jour(id: "d4", t: "Vacances à la mer", k: "evenement", s: nil, j: jour(30), f: jour(37), h: nil, l: nil, an: false),
            ],
            liste: [
                Chose(id: "t1", k: "tache", t: "Sortir les poubelles", p: "papa"),
                Chose(id: "t2", k: "tache", t: "Ranger la chambre", p: "lea"),
                Chose(id: "t3", k: "tache", t: "Appeler Mamie", p: nil),
                Chose(id: "t4", k: "tache", t: "Arroser les plantes", p: "tom"),
                Chose(id: "t5", k: "tache", t: "Réserver le train", p: "moi"),
                Chose(id: "c1", k: "course", t: "Lait", p: nil),
                Chose(id: "c2", k: "course", t: "Pain", p: nil),
                Chose(id: "c3", k: "course", t: "Bougies d’anniversaire", p: nil),
                Chose(id: "c4", k: "course", t: "Farine", p: nil),
            ],
            parties: [
                Partie(id: "p1", k: "morpion", p1: "moi", p2: "mamie", tour: "moi", fini: false, gagne: nil,
                       g: [1, 0, 2, 0, 1, 0, 0, 0, 2], der: 8, ligne: nil, q: ilYA(3)),
                Partie(id: "p2", k: "puissance4", p1: "lea", p2: "moi", tour: "moi", fini: false, gagne: nil,
                       g: [0, 0, 0, 0, 0, 0, 0,
                           0, 0, 0, 0, 0, 0, 0,
                           0, 0, 0, 1, 0, 0, 0,
                           0, 0, 2, 2, 0, 0, 0,
                           0, 1, 1, 2, 1, 0, 0,
                           2, 1, 2, 1, 1, 2, 0], der: 17, ligne: nil, q: ilYA(12)),
            ],
            compagnon: Compagnon(e: "renard", n: "Cannelle", a: 34, tenue: nil, friandises: 3),
            sondage: Sondage(id: "s1", q: "Ce soir, on mange quoi ?", de: "papa", choix: ["Pizza", "Raclette", "Crêpes"], voix: [1, 3, 1], moi: 1),
            positions: [
                Position(id: "lea", la: 45.9061, lo: 6.1453, p: 20, l: "École", v: nil, b: 18, q: ilYA(4)),
                Position(id: "papa", la: 45.9135, lo: 6.13, p: 20, l: "Avenue de Brogny", v: "Annecy", b: 64, q: ilYA(12)),
                Position(id: "mamie", la: 45.8993, lo: 6.1244, p: 20, l: "Rue Sainte-Claire", v: "Annecy", b: 88, q: ilYA(130)),
                Position(id: "moi", la: 45.9029, lo: 6.1269, p: 12, l: "Place de l’Hôtel de Ville", v: "Annecy", b: 71, q: ilYA(1)),
            ],
            en_route: true,
            photo: Photo(id: "exemple", de: "lea", q: ilYA(40), d: "Un truc qui t’a fait rire", l: "Notre fou rire", aime: true),
            serie: Serie(n: 12, ajd: true),
            menus: [
                Plat(id: "r1", j: jour(0), r: "midi", t: "Salade de lentilles", e: "🥗"),
                Plat(id: "r2", j: jour(0), r: "soir", t: "Pâtes bolognaise", e: "🍝"),
                Plat(id: "r3", j: jour(1), r: "soir", t: "Gratin de courgettes", e: "🧀"),
                Plat(id: "r4", j: jour(2), r: "midi", t: "Restes", e: nil),
                Plat(id: "r5", j: jour(2), r: "soir", t: "Poulet curry", e: "🍛"),
                Plat(id: "r6", j: jour(4), r: "soir", t: "Raclette", e: "🧀"),
                Plat(id: "r7", j: jour(5), r: "midi", t: "Chez Mamie", e: nil),
            ]
        )
    }
}

/// « Notre photo » : l'image, prête à dessiner.
struct PhotoRendue: @unchecked Sendable {
    var id: String
    var image: UIImage
}

/// L'image de « Notre photo » : demandée à la fonction « widget-photo » avec la clé widget (le fichier reste privé),
/// réduite pour le widget, et gardée dans le groupe d'apps tant que c'est la même photo.
enum PhotoWidget {
    /// le plus grand côté, en pixels : de quoi remplir un grand widget sans dépasser la mémoire d'un widget
    static let cote: CGFloat = 1000

    static func fichier(_ id: String) -> URL {
        let propre = id.replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "..", with: "_")
        return Partage.dossier.appendingPathComponent("photo-" + propre + ".jpg")
    }

    static func pour(_ etat: Etat?) async -> PhotoRendue? {
        guard let p = etat?.photo else { return nil }
        let f = fichier(p.id)
        if let ui = UIImage(contentsOfFile: f.path) { return PhotoRendue(id: p.id, image: ui) }
        guard let data = await telecharger(id: p.id), let reduite = reduire(data) else { return nil }
        // une seule photo gardée : l'ancienne s'en va
        if let dedans = try? FileManager.default.contentsOfDirectory(at: Partage.dossier, includingPropertiesForKeys: nil) {
            for u in dedans where u.lastPathComponent.hasPrefix("photo-") { try? FileManager.default.removeItem(at: u) }
        }
        try? reduite.jpegData(compressionQuality: 0.86)?.write(to: f, options: .atomic)
        return PhotoRendue(id: p.id, image: reduite)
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
        requete.httpBody = try? JSONSerialization.data(withJSONObject: ["p_key": cle])
        guard let r = try? await URLSession.shared.data(for: requete),
              let http = r.1 as? HTTPURLResponse, http.statusCode == 200,
              // Un partage ou minuit peut séparer la lecture de l’état et celle de l’image.
              http.value(forHTTPHeaderField: "x-photo") == id, !r.0.isEmpty
        else { return nil }
        return r.0
    }

    /// Réduite sans jamais décoder l'image entière (ImageIO), dans le bon sens.
    private static func reduire(_ data: Data) -> UIImage? {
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

/// « Notre photo » : l'état de la maison, puis l'image de la photo.
struct FournisseurPhoto: TimelineProvider {
    func placeholder(in context: Context) -> Entree { .exemple() }

    func getSnapshot(in context: Context, completion: @escaping (Entree) -> Void) {
        if context.isPreview {
            completion(.exemple())
            return
        }
        Task {
            var e = await Source.entree()
            e.photo = await PhotoWidget.pour(e.etat)
            completion(e)
        }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entree>) -> Void) {
        Task {
            var e = await Source.entree()
            e.photo = await PhotoWidget.pour(e.etat)
            // Le serveur choisit une nouvelle photo au changement de jour à Paris.
            // Demander une actualisation à ce moment au lieu de redater l'ancienne photo.
            var paris = Calendar(identifier: .gregorian)
            paris.timeZone = TimeZone(identifier: "Europe/Paris") ?? .current
            let suite = e.date.addingTimeInterval(15 * 60)
            let minuit = paris.date(byAdding: .day, value: 1, to: paris.startOfDay(for: e.date)) ?? suite
            let prochaine = min(suite, minuit.addingTimeInterval(2))
            let entrees = Source.chronologie(e).entries.filter { $0.date < prochaine }
            completion(Timeline(entries: entrees, policy: .after(prochaine)))
        }
    }
}
