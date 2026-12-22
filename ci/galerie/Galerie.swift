import SwiftUI
import WidgetKit

// La galerie des widgets : chaque page montre quelques widgets à leur vraie taille, avec la famille d'exemple.
// Lancée avec « -page 3 », elle affiche la page 3 (voir .github/workflows/ios.yml).

@main
struct GalerieApp: App {
    init() { Contexte.galerie = true }

    var body: some Scene {
        WindowGroup {
            let page = max(1, UserDefaults.standard.integer(forKey: "page"))
            if page > 100 { PlancheEssai(page: page) } else { Planche(page: page) }
        }
    }
}

/// Un widget à sa taille d'iPhone, avec ses coins ronds.
struct Cadre<Vue: View>: View {
    let f: WidgetFamily
    @ViewBuilder var vue: () -> Vue

    private var taille: CGSize {
        switch f {
        case .systemSmall: return CGSize(width: 170, height: 170)
        case .systemMedium: return CGSize(width: 364, height: 170)
        case .systemLarge: return CGSize(width: 364, height: 382)
        case .accessoryCircular: return CGSize(width: 72, height: 72)
        case .accessoryRectangular: return CGSize(width: 164, height: 72)
        default: return CGSize(width: 260, height: 22)
        }
    }

    var body: some View {
        if f.surEcranVerrouille {
            vue()
                .frame(width: taille.width, height: taille.height)
                .foregroundStyle(.white)
                .tint(.white)
                .clipShape(RoundedRectangle(cornerRadius: f == .accessoryCircular ? 36 : 14, style: .continuous))
        } else {
            vue()
                .frame(width: taille.width, height: taille.height)
                .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
                .shadow(color: .black.opacity(0.18), radius: 12, y: 6)
        }
    }
}

struct Planche: View {
    let page: Int
    /// « Où sont mes proches ? » : les cartes de Plans, faites au lancement (pages 10, 12 et 13)
    @State private var cartes: [String: CarteRendue] = [:]

    private var e: Entree { .exemple() }

    /// 18 tâches à faire (Elisa, 20 déc.)
    private var dixHuit: Entree {
        var x = six
        let noms = ["Sortir les poubelles", "Ranger la chambre", "Appeler le plombier", "Arroser les plantes", "Réserver le train",
                    "Nourrir Cannelle", "Vider le lave-vaisselle", "Plier le linge", "Payer la cantine", "Changer les draps",
                    "Tondre la pelouse", "Rendre les livres", "Laver la voiture", "Faire les vitres", "Trier les jouets",
                    "Racheter des ampoules", "Prendre rendez-vous chez le coiffeur", "Écrire à la maîtresse"]
        let qui = ["papa", "lea", "mamie", "tom", "moi", "noe"]
        x.etat?.liste = noms.enumerated().map { i, t in Etat.Chose(id: "t\(i)", k: "tache", t: t, p: qui[i % qui.count]) }
        return x
    }

    /// Six à la maison, chacun dans un état différent (Elisa, 20 déc. : « s'il y a 6 personnes à des états différents »).
    private var six: Entree { Entree(date: Date(), etat: .six, apercu: true) }
    private func sixA(_ heure: Int) -> Entree {
        Entree(date: Calendar.current.date(bySettingHour: heure, minute: 0, second: 0, of: Date()) ?? Date(), etat: .six, apercu: true)
    }

    /// Juste après un envoi : la confirmation est encore visible.
    private func envoye(a: String, k: String) -> Entree {
        var x = Entree.exemple()
        x.local.envoi = Local.Envoi(a: a, k: k, le: x.date.timeIntervalSince1970 - 1)
        return x
    }

    private var sansTache: Entree {
        var x = Entree.exemple()
        x.liste = "courses"
        return x
    }

    private var erreur: Entree {
        var x = Entree.exemple()
        x.local.erreur = "Pas de réseau"
        x.local.erreurLe = x.date.timeIntervalSince1970 - 1
        return x
    }

    /// À une heure donnée (le décor de la maison suit l'heure)
    private func vers(_ heure: Int) -> Entree {
        Entree.exemple(Calendar.current.date(bySettingHour: heure, minute: 0, second: 0, of: Date()) ?? Date())
    }
    private var soir: Entree { vers(19) }

    /// « Mon humeur » en petit, sur telle page, avec telle humeur choisie (20 déc.).
    private func humeur(page: Int?, _ h: String?) -> Entree {
        var x = Entree.exemple()
        x.local.pageHumeur = page
        if let i = x.etat?.membres.firstIndex(where: { $0.id == "moi" }) { x.etat?.membres[i].h = h }
        return x
    }

    /// Repas de la semaine : rien de prévu.
    private var sansMenus: Entree {
        var x = Entree.exemple()
        x.etat?.menus = []
        return x
    }
    private var nuit: Entree { vers(22) }

    /// Le pire des cas (20 déc.) : midi et soir les sept jours, aux noms longs, et huit courses.
    private var semainePleine: Entree {
        var x = Entree.exemple()
        let cal = Calendar.current
        func jour(_ n: Int) -> String {
            let c = cal.dateComponents([.year, .month, .day], from: cal.date(byAdding: .day, value: n, to: Date()) ?? Date())
            return String(format: "%04d-%02d-%02d", c.year ?? 2026, c.month ?? 1, c.day ?? 1)
        }
        let noms = ["Poulet à la crème et aux champignons", "Escalope panée façon schnitzel", "Rôti de bœuf et pommes grenaille",
                    "Pâtes bolognaise", "Gratin dauphinois", "Couscous poulet-merguez", "Bœuf bourguignon"]
        x.etat?.menus = (0..<7).flatMap { n in
            ["midi", "soir"].enumerated().map { i, r in
                Etat.Plat(id: "p\(n)\(r)", j: jour(n), r: r, t: noms[(n + i * 3) % noms.count], e: "🍲")
            }
        }
        let achats = ["Lait demi-écrémé", "Pain de mie complet", "Œufs plein air", "Beurre doux", "Tomates cerises",
                      "Lessive", "Papier toilette", "Croquettes pour Cannelle"]
        let gardees = (x.etat?.liste ?? []).filter { $0.k != "course" }
        x.etat?.liste = gardees + achats.enumerated().map { i, t in Etat.Chose(id: "a\(i)", k: "course", t: t, p: nil) }
        return x
    }

    /// Huit à la maison et dix-huit tâches : Ma famille en grand ne doit rien laisser dépasser.
    private var huitEtDixHuit: Entree {
        var x = dixHuit
        if var m = x.etat?.membres, m.count < 8, let modele = m.last {
            for i in m.count..<8 {
                var autre = modele
                autre.id = "en\(i)"
                autre.n = ["Camille", "Jules", "Marie-Christine"][i % 3]
                m.append(autre)
            }
            x.etat?.membres = m
        }
        return x
    }

    private var pasBranche: Entree { Entree(date: Date(), etat: nil, branche: false) }

    // ───────── Les cas limites (22 déc. : « prévoir tous les cas ») ─────────

    /// La clé du widget a été refusée (proche retiré, autre compte) : il faut rouvrir NIDOO.
    private var aRebrancher: Entree { Entree(date: Date(), etat: nil, branche: false, rebrancher: true) }

    /// « AAAA-MM-JJ », n jours après cette date.
    private func jourDe(_ d: Date, _ n: Int) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Calendar.current.date(byAdding: .day, value: n, to: d) ?? d)
    }

    /// Seul dans la maison : personne d'autre, personne ne partage sa position, aucune attention.
    private var toutSeul: Entree {
        var x = Entree.exemple()
        let moiSeul = x.etat?.membres.filter { $0.id == "moi" } ?? []
        x.etat?.membres = moiSeul
        x.etat?.positions = []
        x.etat?.recues = []
        x.etat?.serie = Etat.Serie(n: 0, ajd: false)
        return x
    }

    /// Dix à la maison, moi en dernier (je dois rester dessiné), des humeurs que le widget ne propose pas (bof, malade…).
    private var dix: Entree {
        var x = six
        var m = x.etat?.membres ?? []
        for (i, n) in ["Papi", "Tonton", "Tata", "Lou"].enumerated() {
            m.append(Etat.Membre(id: "y\(i)", n: n, a: "exemple:ex-\(i % 5 + 1)", c: ["ciel", "rose", "peche", "mousse"][i],
                                 h: ["serein", "bof", "malade", "agace"][i], tel: true))
        }
        if let i = m.firstIndex(where: { $0.id == "moi" }) {
            let moi = m.remove(at: i)
            m.append(moi)
        }
        x.etat?.membres = m
        return x
    }

    /// Des tâches de toutes sortes : pour toute la maison, privée, pour quelques-uns, confiée à quatre, à moi en privé.
    private var tachesMelangees: Entree {
        var x = six
        x.etat?.liste = [
            Etat.Chose(id: "a1", k: "tache", t: "Sortir les poubelles", p: nil, v: "famille"),
            Etat.Chose(id: "a2", k: "tache", t: "Acheter le cadeau de Papa", p: nil, v: "prive"),
            Etat.Chose(id: "a3", k: "tache", t: "Préparer la surprise de Mamie", p: nil, v: "selection"),
            Etat.Chose(id: "a4", k: "tache", t: "Ranger le garage", p: "papa", v: "famille", a: ["lea", "tom", "noe"]),
            Etat.Chose(id: "a5", k: "tache", t: "Payer la cantine", p: "moi", v: "prive"),
        ]
        return x
    }

    /// Une liste vide, de tâches, de courses ou des deux.
    private func listeVide(_ quoi: String) -> Entree {
        var x = Entree.exemple()
        x.etat?.liste = []
        x.liste = quoi
        return x
    }

    /// À 9 h : un rendez-vous d'hier encore dans l'état gardé (il ne doit plus compter), la piscine aujourd'hui.
    private var datesPassees: Entree {
        var x = vers(9)
        let hier = jourDe(x.date, -1), auj = jourDe(x.date, 0)
        let avant = x.etat?.dates ?? []
        x.etat?.dates = [
            Etat.Jour(id: "h", t: "Réunion d’hier soir", k: "rdv", s: nil, j: hier, f: hier, h: "18:00", l: nil, an: false),
            Etat.Jour(id: "p", t: "Piscine de Léa", k: "evenement", s: nil, j: auj, f: auj, h: "17:00", l: nil, an: false),
        ] + avant
        x.etat?.serie = Etat.Serie(n: 0, ajd: false)
        if let i = x.etat?.membres.firstIndex(where: { $0.id == "moi" }) { x.etat?.membres[i].h = "bof" }
        return x
    }

    /// À 15 h, seul ce midi était prévu : il est passé.
    private var midiPasse: Entree {
        var x = vers(15)
        x.etat?.menus = [Etat.Plat(id: "m", j: jourDe(x.date, 0), r: "midi", t: "Salade de lentilles", e: "🥗")]
        return x
    }

    /// Plusieurs villes (20 déc. : « une personne à Bordeaux, une à Paris ») : (qui, lat, lon, lieu, ville, précision, minutes)
    private func dans(_ places: [(String, Double, Double, String?, String, Int, Double)], membres extra: Int = 0) -> Entree {
        var x = six
        func ilYA(_ minutes: Double) -> String { ISO8601DateFormatter().string(from: Date().addingTimeInterval(-minutes * 60)) }
        if extra > 0, var m = x.etat?.membres {
            let noms = ["Papi", "Tonton", "Tata", "Lou", "Jade", "Hugo", "Marie-Christine", "Ibrahim"]
            let images = ["ex-2", "ex-3", "ex-4", "ex-5", "ex-6", "ex-1", "ex-2", "ex-3"]
            let teintes = ["ciel", "rose", "peche", "mousse", "soleil", "lavande", "rose", "ciel"]
            for i in 0..<extra {
                m.append(Etat.Membre(id: "x\(i)", n: noms[i % noms.count], a: "exemple:\(images[i % images.count])", c: teintes[i % teintes.count], h: nil, tel: true))
            }
            x.etat?.membres = m
        }
        x.etat?.positions = places.map { q in
            Etat.Position(id: q.0, la: q.1, lo: q.2, p: q.5, l: q.3, v: q.4, b: 60, q: ilYA(q.6))
        }
        return x
    }

    /// Paris et Bordeaux ; ma position est celle des antennes (à 900 m près) : « ≈ Paris » et un halo.
    private var deuxVilles: Entree {
        dans([("moi", 48.8566, 2.3522, "Rue des Martyrs", "Paris", 900, 2), ("papa", 48.8606, 2.3376, "Rue de Rivoli", "Paris", 15, 8),
              ("lea", 44.8378, -0.5792, "École", "Bordeaux", 20, 4), ("mamie", 44.8412, -0.5700, "Rue Sainte-Catherine", "Bordeaux", 20, 50)])
    }

    /// Quatre villes : Paris, Lyon, Bordeaux, Marseille.
    private var quatreVilles: Entree {
        dans([("moi", 48.8566, 2.3522, "Rue des Martyrs", "Paris", 15, 2), ("papa", 48.8606, 2.3376, "Rue de Rivoli", "Paris", 15, 8),
              ("lea", 44.8378, -0.5792, "École", "Bordeaux", 20, 4), ("mamie", 45.7640, 4.8357, "Place Bellecour", "Lyon", 20, 30),
              ("tom", 43.2965, 5.3698, "Vieux-Port", "Marseille", 20, 60), ("noe", 45.7600, 4.8500, "Rue de la République", "Lyon", 20, 15)])
    }

    /// Douze personnes dans sept villes : ma ville, et « +N ailleurs ».
    private var douze: Entree {
        dans([("moi", 48.8566, 2.3522, "Rue des Martyrs", "Paris", 15, 2), ("papa", 48.8606, 2.3376, "Rue de Rivoli", "Paris", 15, 8),
              ("x0", 48.8530, 2.3499, "Île de la Cité", "Paris", 15, 20), ("x1", 48.8584, 2.2945, "Tour Eiffel", "Paris", 15, 25),
              ("lea", 44.8378, -0.5792, "École", "Bordeaux", 20, 4), ("mamie", 44.8412, -0.5700, "Rue Sainte-Catherine", "Bordeaux", 20, 50),
              ("tom", 45.7640, 4.8357, "Place Bellecour", "Lyon", 20, 30), ("noe", 45.7600, 4.8500, "Rue de la République", "Lyon", 20, 15),
              ("x2", 43.2965, 5.3698, "Vieux-Port", "Marseille", 20, 60), ("x3", 50.6292, 3.0573, "Grand-Place", "Lille", 20, 90),
              ("x4", 43.6047, 1.4442, "Capitole", "Toulouse", 20, 120), ("x5", 47.2184, -1.5536, "Île de Nantes", "Nantes", 20, 200)],
             membres: 6)
    }

    /// Tout le monde au même endroit (six à la maison) : un seul repère, trois têtes et « 6 ».
    private var memeEndroit: Entree {
        dans(["moi", "papa", "mamie", "lea", "tom", "noe"].enumerated().map { i, q -> (String, Double, Double, String?, String, Int, Double) in
            (q, 45.9029 + Double(i) * 0.00002, 6.1269, "Maison", "Annecy", 15, Double(i * 5 + 1))
        })
    }

    /// La carte de cette taille posée sur l'état (« petit », « moyen », « grand », « grand-discret »).
    private func avecCarte(_ x: Entree, _ cle: String) -> Entree {
        var y = x
        y.carte = cartes[cle]
        return y
    }

    /// Léa partage une position approximative, Papa pour une heure.
    private var discret: Entree {
        var x = Entree.exemple()
        if var ps = x.etat?.positions {
            ps[0].a = true
            ps[0].l = nil
            ps[0].v = "Annecy"
            ps[0].la = 45.91
            ps[0].lo = 6.15
            ps[0].p = 1000
            ps[1].j = ISO8601DateFormatter().string(from: Date().addingTimeInterval(3600))
            x.etat?.positions = ps
        }
        return x
    }

    /// Personne d'autre ne partage sa position.
    private var seul: Entree {
        var x = Entree.exemple()
        let restent = x.etat?.positions?.filter { $0.id == "moi" }
        x.etat?.positions = restent
        return x
    }

    private func chargerCartes() async {
        guard [10, 12, 13, 23, 35, 36, 37].contains(page) else { return }
        var c: [String: CarteRendue] = [:]
        let petit = CGSize(width: 170, height: 170), moyen = CGSize(width: 364, height: 170), grand = CGSize(width: 364, height: 382)
        let villes: [Int: Entree] = [35: deuxVilles, 36: quatreVilles, 37: douze]
        let tailles: [(String, WidgetFamily, CGSize, Entree)] = page >= 35 ? [
            ("petit", .systemSmall, petit, villes[page] ?? six),
            ("moyen", .systemMedium, moyen, villes[page] ?? six),
            ("grand", .systemLarge, grand, villes[page] ?? six),
            ("meme", .systemMedium, moyen, memeEndroit),
        ] : page == 23 ? [
            ("petit", .systemSmall, CGSize(width: 170, height: 170), six),
            ("moyen", .systemMedium, CGSize(width: 364, height: 170), six),
            ("grand", .systemLarge, CGSize(width: 364, height: 382), six),
        ] : [
            ("petit", .systemSmall, CGSize(width: 170, height: 170), Entree.exemple()),
            ("moyen", .systemMedium, CGSize(width: 364, height: 170), Entree.exemple()),
            ("grand", .systemLarge, CGSize(width: 364, height: 382), Entree.exemple()),
            ("grand-discret", .systemLarge, CGSize(width: 364, height: 382), discret),
            ("seul-petit", .systemSmall, CGSize(width: 170, height: 170), seul),
            ("seul-moyen", .systemMedium, CGSize(width: 364, height: 170), seul),
        ]
        // l'une après l'autre (le simulateur est lent : en même temps, les instantanés dépassent le délai)
        for (cle, f, taille, x) in tailles {
            c[cle] = await CarteProches.pour(x.etat, f: f, widget: taille)
        }
        cartes = c
    }

    /// Le rendez-vous d'exemple de l'activité en direct : dans 42 minutes.
    private var rdv: RendezVous.ContentState {
        RendezVous.ContentState(titre: "Dentiste de Léa", debut: Date().addingTimeInterval(42 * 60 + 10), lieu: "Cabinet du Dr Martin", avec: "Avec Léa")
    }
    private var diner: RendezVous.ContentState {
        RendezVous.ContentState(titre: "Dîner tous ensemble chez Papa", debut: Date().addingTimeInterval(3 * 3600 + 12 * 60), lieu: "3 rue des Lilas", avec: "Toute la famille")
    }
    private var anniv: RendezVous.ContentState {
        RendezVous.ContentState(titre: "Anniversaire de Mamie Jo", debut: Date().addingTimeInterval(-60), lieu: "Chez Mamie", avec: "Toute la famille")
    }

    private var sixChoix: Entree {
        var x = Entree.exemple()
        x.etat?.sondage = Etat.Sondage(id: "s2", q: "On part où cet été ?", de: "lea", choix: ["La mer", "La montagne", "Chez Mamie", "L’Italie", "On reste là"], voix: [2, 1, 0, 1, 0], moi: nil)
        return x
    }

    /// Deux dans la maison, trois cartes (le widget d'Elisa, 21 novembre : un grand vide au milieu).
    private var aDeux: Entree {
        var x = Entree.exemple()
        if let m = x.etat?.membres { x.etat?.membres = Array(m.prefix(2)) }
        x.etat?.recues = []
        x.etat?.parties = []
        x.etat?.sondage = nil
        return x
    }

    /// Prochaines dates, le jour même (Elisa, 18 déc.) : une réunion en visio dans une heure, puis un rendez-vous chez
    /// le dentiste cet après-midi ; ou l'inverse.
    private func aujourdhui(visioDabord: Bool) -> Entree {
        // à 9 h, quelle que soit l'heure de la galerie
        var x = vers(9)
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        let j = f.string(from: x.date)
        let dans1h = "10:00"
        let dans3h = "14:30"
        let reunion = Etat.Jour(id: "r1", t: "Réunion parents-profs", k: "ecole", s: nil, j: j, f: j, h: visioDabord ? dans1h : dans3h, l: nil, v: "https://meet.google.com/nid-dooa-gen", ya: false, an: false)
        let dentiste = Etat.Jour(id: "r2", t: "Dentiste de Tom", k: "rdv", s: nil, j: j, f: j, h: visioDabord ? dans3h : dans1h, l: "Cabinet du Dr Martin, Annecy", v: nil, ya: true, an: false)
        let avant = x.etat?.dates ?? []
        x.etat?.dates = (visioDabord ? [reunion, dentiste] : [dentiste, reunion]) + avant
        return x
    }

    /// Une maison toute neuve : pas d'attention, pas de date, rien à faire.
    private var toutCalme: Entree {
        var x = Entree.exemple()
        x.etat?.recues = []
        x.etat?.dates = []
        x.etat?.liste = []
        x.etat?.parties = []
        x.etat?.sondage = nil
        return x
    }

    var body: some View {
        ZStack {
            if page == 7 || page == 28 || page == 44 {
                LinearGradient(colors: [Color(hex: 0x2B2350), Color(hex: 0x6B4A8E), Color(hex: 0xD98CA6)], startPoint: .top, endPoint: .bottom).ignoresSafeArea()
            } else {
                LinearGradient(colors: [Color(hex: 0xC9B8F5), Color(hex: 0xF6C9D8), Color(hex: 0xFCE3C4)], startPoint: .topLeading, endPoint: .bottomTrailing).ignoresSafeArea()
            }
            VStack(spacing: 16) {
                contenu
            }
        }
        .task { await chargerCartes() }
    }

    @ViewBuilder
    private var contenu: some View {
        switch page {
        case 1:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueHumeur(e: e, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: e, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueFamille(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueHumeur(e: e, f: .systemMedium) }
        case 2:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDates(e: e, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: e, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueDates(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueSondage(e: e, f: .systemMedium) }
        case 3:
            // Ma famille en grand, à cinq et à deux (le mur de la famille est parti le 20 déc.)
            Cadre(f: .systemLarge) { VueFamille(e: e, f: .systemLarge) }
            Cadre(f: .systemLarge) { VueFamille(e: aDeux, f: .systemLarge) }
        case 4:
            // (les trois jeux sont partis le 17 déc.) la liste des tâches, en grand
            Cadre(f: .systemMedium) { VueAFaire(e: e, f: .systemMedium) }
        case 5:
            Cadre(f: .systemMedium) { VueFamille(e: envoye(a: "mamie", k: "coeur"), f: .systemMedium) }
        case 6:
            Cadre(f: .systemMedium) { VueAFaire(e: sansTache, f: .systemMedium) }
        case 9:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: e, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: soir, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueMaison(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: nuit, f: .systemMedium) }
        case 7:
            Text("9:41").font(.system(size: 86, weight: .semibold, design: .rounded)).foregroundStyle(.white)
            Cadre(f: .accessoryInline) { VueDates(e: e, f: .accessoryInline) }
            HStack(spacing: 14) {
                Cadre(f: .accessoryRectangular) { VueDates(e: e, f: .accessoryRectangular) }
                Cadre(f: .accessoryCircular) { VueDates(e: e, f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueHumeur(e: e, f: .accessoryCircular) }
            }
            Spacer().frame(height: 30)
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueHumeur(e: pasBranche, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: erreur, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueSondage(e: pasBranche, f: .systemMedium) }
        case 10:
            // Où sont mes proches ? : la carte, en petit, en moyen et en grand
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueOu(e: avecCarte(e, "petit"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueOu(e: pasBranche, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueOu(e: avecCarte(e, "moyen"), f: .systemMedium) }
            Cadre(f: .systemLarge) { VueOu(e: avecCarte(e, "grand"), f: .systemLarge) }
        case 12:
            // Où sont mes proches ? : « Je suis en route » envoyé ; sans carte (pas de réseau) ; personne d'autre (ma position,
            // sur la carte : Elisa, 20 déc.)
            Cadre(f: .systemMedium) { VueOu(e: avecCarte(envoye(a: "tous", k: "en_route"), "moyen"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueOu(e: avecCarte(seul, "seul-moyen"), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueOu(e: seul, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueOu(e: avecCarte(seul, "seul-petit"), f: .systemSmall) }
            }
        case 13:
            // Où sont mes proches ? : une position approximative (le halo), un partage pour une heure ; sans carte
            Cadre(f: .systemLarge) { VueOu(e: avecCarte(discret, "grand-discret"), f: .systemLarge) }
            Cadre(f: .systemLarge) { VueOu(e: discret, f: .systemLarge) }
        case 14:
            // Urgences : en petit, en moyen (avec un contact principal, et sans), sur l'écran verrouillé
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Maman"), f: .systemSmall) }
                Cadre(f: .accessoryCircular) { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Maman"), f: .accessoryCircular) }
            }
            Cadre(f: .systemMedium) { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Maman"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Marie-Christine"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueUrgences(e: EntreeUrgences(date: Date(), principal: nil), f: .systemMedium) }
        case 15:
            // (le potager est parti le 20 déc.) le compagnon en petit et en moyen
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: e, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: six, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueCompagnon(e: e, f: .systemMedium) }
        case 16:
            // (le potager est parti le 20 déc.) Mon humeur, À faire en moyen
            Cadre(f: .systemMedium) { VueHumeur(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: e, f: .systemMedium) }
        case 17:
            // Prochaines dates, le jour même : « Rejoindre » (une visio), « Y aller » (une adresse)
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDates(e: aujourdhui(visioDabord: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDates(e: aujourdhui(visioDabord: false), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueDates(e: aujourdhui(visioDabord: true), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDates(e: aujourdhui(visioDabord: false), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDates(e: e, f: .systemMedium) }
        case 20:
            // Six à la maison : la maison le jour et le soir, en moyen, en grand
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: sixA(11), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: sixA(19), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueMaison(e: sixA(11), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: sixA(19), f: .systemMedium) }
        case 21:
            // Six : Ma famille (moyen, grand), Mon humeur et Attentions en petit
            Cadre(f: .systemMedium) { VueFamille(e: six, f: .systemMedium) }
            Cadre(f: .systemLarge) { VueFamille(e: six, f: .systemLarge) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueHumeur(e: six, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDates(e: six, f: .systemSmall) }
            }
        case 22:
            // Six : Mon humeur en moyen, Compagnon et Prochaines dates
            Cadre(f: .systemMedium) { VueHumeur(e: six, f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDates(e: six, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: six, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueCompagnon(e: six, f: .systemMedium) }
        case 23:
            // Six : Où sont mes proches ? (Noé ne partage pas, Tom à peu près, Papa pour une heure)
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueOu(e: avecCarte(six, "petit"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueOu(e: six, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueOu(e: avecCarte(six, "moyen"), f: .systemMedium) }
            Cadre(f: .systemLarge) { VueOu(e: avecCarte(six, "grand"), f: .systemLarge) }
        case 24:
            // Six : À faire (petit, moyen, grand), Prochaines dates en petit
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueHumeur(e: six, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDates(e: six, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueAFaire(e: six, f: .systemMedium) }
        case 25:
            // Six : le sondage à six choix (moyen, grand), Prochaines dates en moyen
            Cadre(f: .systemMedium) { VueSondage(e: six, f: .systemMedium) }
            Cadre(f: .systemLarge) { VueSondage(e: six, f: .systemLarge) }
            Cadre(f: .systemMedium) { VueDates(e: six, f: .systemMedium) }
        case 26:
            // À faire en grand avec 18 tâches (le mur de la famille est parti le 20 déc.), la photo, le compagnon en petit
            Cadre(f: .systemLarge) { VueAFaire(e: dixHuit, f: .systemLarge) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: six, f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: six, f: .systemSmall) }
            }
        case 27:
            // Six : le compagnon en moyen, la photo en grand, Urgences
            Cadre(f: .systemMedium) { VueCompagnon(e: six, f: .systemMedium) }
            Cadre(f: .systemLarge) { VuePhoto(e: six, f: .systemLarge) }
            Cadre(f: .systemMedium) { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Mamie Jo"), f: .systemMedium) }
        case 28:
            // Six : tout l'écran verrouillé
            Text("9:41").font(.system(size: 76, weight: .semibold, design: .rounded)).foregroundStyle(.white)
            Cadre(f: .accessoryInline) { VueSerie(e: six, f: .accessoryInline) }
            Cadre(f: .accessoryInline) { VueFamille(e: six, f: .accessoryInline) }
            HStack(spacing: 14) {
                Cadre(f: .accessoryCircular) { VueSerie(e: six, f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueHumeur(e: six, f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueDates(e: six, f: .accessoryCircular) }
            }
            HStack(spacing: 14) {
                Cadre(f: .accessoryRectangular) { VueSerie(e: six, f: .accessoryRectangular) }
                Cadre(f: .accessoryRectangular) { VueFamille(e: six, f: .accessoryRectangular) }
            }
            Cadre(f: .accessoryRectangular) { VueDates(e: six, f: .accessoryRectangular) }
        case 29:
            // 18 choses à faire : « Voir les 15 autres dans NIDOO » en moyen, « Voir les 9 autres » en grand
            Cadre(f: .systemMedium) { VueAFaire(e: dixHuit, f: .systemMedium) }
        case 30:
            // Mon humeur en petit (20 déc.) : la page de la mienne, l'autre page, « Coup de mou » choisi ; en moyen
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueHumeur(e: humeur(page: nil, "heureux"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueHumeur(e: humeur(page: 1, "heureux"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueHumeur(e: humeur(page: nil, "triste"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueHumeur(e: humeur(page: nil, nil), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueHumeur(e: humeur(page: nil, "nostalgique"), f: .systemMedium) }
        case 31:
            // Repas de la semaine (20 déc.) : en moyen, en moyen sans rien de prévu, en grand
            Cadre(f: .systemMedium) { VueRepas(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueRepas(e: sansMenus, f: .systemMedium) }
            Cadre(f: .systemLarge) { VueRepas(e: e, f: .systemLarge) }
        case 35, 36, 37:
            // Plusieurs villes (20 déc.) : 35 Paris et Bordeaux (ma position à 900 m près), 36 quatre villes, 37 douze
            // personnes dans sept villes ; dessous (37), six au même endroit
            let x = page == 35 ? deuxVilles : page == 36 ? quatreVilles : douze
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueOu(e: avecCarte(x, "petit"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueOu(e: x, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueOu(e: avecCarte(x, "moyen"), f: .systemMedium) }
            if page == 37 {
                Cadre(f: .systemMedium) { VueOu(e: avecCarte(memeEndroit, "meme"), f: .systemMedium) }
            } else {
                Cadre(f: .systemLarge) { VueOu(e: avecCarte(x, "grand"), f: .systemLarge) }
            }
        case 33:
            // Les pires cas (20 déc.) : semaine pleine et huit courses, en grand et sur le plus petit iPhone (329 × 345)
            Cadre(f: .systemLarge) { VueRepas(e: semainePleine, f: .systemLarge) }
            VueRepas(e: semainePleine, f: .systemLarge)
                .frame(width: 329, height: 345)
                .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
        case 34:
            // Ma famille en grand avec huit personnes et dix-huit tâches, en grand et sur le plus petit iPhone
            Cadre(f: .systemLarge) { VueFamille(e: huitEtDixHuit, f: .systemLarge) }
            VueFamille(e: huitEtDixHuit, f: .systemLarge)
                .frame(width: 329, height: 345)
                .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
        case 40:
            // Seul dans la maison (22 déc.) : la maison, personne sur la carte, Ma famille
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: toutSeul, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueOu(e: toutSeul, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueMaison(e: toutSeul, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueFamille(e: toutSeul, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueOu(e: toutSeul, f: .systemMedium) }
        case 41:
            // Dix à la maison, moi en dernier : « +N », et je reste dessiné
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: dix, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueHumeur(e: datesPassees, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueMaison(e: dix, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueFamille(e: dix, f: .systemMedium) }
        case 42:
            // Dix à la maison en grand ; les tâches : maison, cadenas, quelques-uns, à plusieurs
            Cadre(f: .systemLarge) { VueFamille(e: dix, f: .systemLarge) }
            Cadre(f: .systemMedium) { VueAFaire(e: tachesMelangees, f: .systemMedium) }
        case 43:
            // Listes vides (tâches, courses, tout), Ma famille en grand avec les tâches mélangées
            Cadre(f: .systemMedium) { VueAFaire(e: listeVide("courses"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: listeVide("tout"), f: .systemMedium) }
            Cadre(f: .systemLarge) { VueFamille(e: tachesMelangees, f: .systemLarge) }
        case 44:
            // L'écran verrouillé dans les cas limites : seul, série à zéro, humeur « Bof », rendez-vous d'hier, à rebrancher
            Text("9:41").font(.system(size: 76, weight: .semibold, design: .rounded)).foregroundStyle(.white)
            Cadre(f: .accessoryInline) { VueSerie(e: toutSeul, f: .accessoryInline) }
            Cadre(f: .accessoryInline) { VueFamille(e: six, f: .accessoryInline) }
            Cadre(f: .accessoryInline) { VueFamille(e: toutSeul, f: .accessoryInline) }
            HStack(spacing: 14) {
                Cadre(f: .accessoryCircular) { VueHumeur(e: datesPassees, f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueDates(e: datesPassees, f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueSerie(e: toutSeul, f: .accessoryCircular) }
            }
            HStack(spacing: 14) {
                Cadre(f: .accessoryRectangular) { VueFamille(e: toutSeul, f: .accessoryRectangular) }
                Cadre(f: .accessoryRectangular) { VueSerie(e: aRebrancher, f: .accessoryRectangular) }
            }
            HStack(spacing: 14) {
                Cadre(f: .accessoryRectangular) { VueDates(e: datesPassees, f: .accessoryRectangular) }
                Cadre(f: .accessoryRectangular) { VueFamille(e: dix, f: .accessoryRectangular) }
            }
        case 45:
            // Prochaines dates sans le rendez-vous d'hier, le repas de midi passé, un widget à rebrancher
            Cadre(f: .systemMedium) { VueDates(e: datesPassees, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueRepas(e: midiPasse, f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDates(e: datesPassees, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: aRebrancher, f: .systemSmall) }
            }
        case 32:
            // Ma famille en grand : les tâches et les courses à la place des attentions (20 déc.), à cinq et à six
            Cadre(f: .systemLarge) { VueFamille(e: e, f: .systemLarge) }
            Cadre(f: .systemLarge) { VueFamille(e: six, f: .systemLarge) }
        case 11:
            // L'activité en direct du prochain rendez-vous : écran verrouillé, île dynamique réduite puis ouverte
            VueRdvVerrou(genre: "rdv", s: rdv)
                .frame(width: 364)
                .background(RoundedRectangle(cornerRadius: 26, style: .continuous).fill(Rdv.nuit))
            VueRdvVerrou(genre: "evenement", s: diner)
                .frame(width: 364)
                .background(RoundedRectangle(cornerRadius: 26, style: .continuous).fill(Rdv.nuit))
            VueRdvVerrou(genre: "anniversaire", s: anniv, passe: true)
                .frame(width: 364)
                .background(RoundedRectangle(cornerRadius: 26, style: .continuous).fill(Rdv.nuit))
            HStack(spacing: 0) {
                IleRdvIllustration(genre: "rdv", taille: 22)
                Spacer().frame(width: 132)
                RdvCompte(debut: rdv.debut, taille: 14).foregroundStyle(Rdv.lilas)
            }
            .padding(.horizontal, 12)
            .frame(height: 37)
            .background(Capsule().fill(Color.black))
            VStack(spacing: 8) {
                HStack {
                    IleRdvIllustration(genre: "rdv")
                    Spacer()
                    Text(rdv.titre).font(rond(16)).foregroundStyle(.white).lineLimit(1)
                    Spacer()
                    RdvCompte(debut: rdv.debut, taille: 22).foregroundStyle(Rdv.lilas)
                }
                IleRdvBas(s: rdv)
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 16)
            .frame(width: 370)
            .background(RoundedRectangle(cornerRadius: 42, style: .continuous).fill(Color.black))
        default:
            Cadre(f: .systemMedium) { VueSondage(e: sixChoix, f: .systemMedium) }
            Cadre(f: .systemLarge) { VueFamille(e: toutCalme, f: .systemLarge) }
            Cadre(f: .systemMedium) { VueFamille(e: pasBranche, f: .systemMedium) }
        }
    }
}

extension Etat {
    /// Six à la maison, chacun dans un état différent : six humeurs (dont une pas encore donnée), des attentions de
    /// plusieurs, une tâche chacun, un sondage à six choix et six votes, des positions de toutes sortes (Noé ne partage
    /// pas, Tom à peu près, Papa pour une heure, Mamie Jo il y a deux heures avec peu de batterie).
    static var six: Etat {
        func ilYA(_ minutes: Double) -> String {
            ISO8601DateFormatter().string(from: Date().addingTimeInterval(-minutes * 60))
        }
        var x = Etat.exemple
        x.membres = [
            Membre(id: "moi", n: "Moi", a: "exemple:ex-1", c: "lavande", h: "heureux", tel: true),
            Membre(id: "mamie", n: "Mamie Jo", a: "exemple:ex-2", c: "rose", h: "nostalgique", tel: true),
            Membre(id: "papa", n: "Papa", a: "exemple:ex-3", c: "ciel", h: "stresse", tel: true),
            Membre(id: "lea", n: "Léa", a: "exemple:ex-4", c: "peche", h: "fete", tel: true),
            Membre(id: "tom", n: "Tom", a: "exemple:ex-5", c: "mousse", h: "fatigue", tel: false),
            Membre(id: "noe", n: "Noé", a: "exemple:ex-6", c: "soleil", h: nil, tel: true),
        ]
        x.recues = [
            Recue(id: "r1", de: "noe", k: "coeur", m: nil, q: ilYA(3), vu: false),
            Recue(id: "r2", de: "mamie", k: "bisou", m: nil, q: ilYA(18), vu: false),
            Recue(id: "r3", de: "lea", k: "calin", m: nil, q: ilYA(95), vu: true),
            Recue(id: "r4", de: "papa", k: "courage", m: nil, q: ilYA(60 * 5), vu: true),
        ]
        x.recues_jour = 4
        x.liste = [
            Chose(id: "t1", k: "tache", t: "Sortir les poubelles", p: "papa"),
            Chose(id: "t2", k: "tache", t: "Ranger la chambre", p: "lea"),
            Chose(id: "t3", k: "tache", t: "Appeler le plombier", p: "mamie"),
            Chose(id: "t4", k: "tache", t: "Arroser les plantes", p: "tom"),
            Chose(id: "t5", k: "tache", t: "Réserver le train", p: "moi"),
            Chose(id: "t6", k: "tache", t: "Nourrir Cannelle", p: "noe"),
            Chose(id: "t7", k: "tache", t: "Préparer le pique-nique de dimanche", p: nil),
            Chose(id: "c1", k: "course", t: "Lait", p: nil),
            Chose(id: "c2", k: "course", t: "Pain", p: nil),
        ]
        x.sondage = Sondage(id: "s6", q: "Ce soir, on mange quoi ?", de: "noe",
                            choix: ["Pizza", "Raclette", "Crêpes", "Sushis", "Tacos", "Soupe"], voix: [1, 2, 1, 0, 1, 1], moi: 1)
        x.positions = [
            Position(id: "moi", la: 45.9029, lo: 6.1269, p: 12, l: "Place de l’Hôtel de Ville", v: "Annecy", b: 71, q: ilYA(1)),
            Position(id: "lea", la: 45.9061, lo: 6.1453, p: 20, l: "École", v: nil, b: 18, q: ilYA(4)),
            Position(id: "papa", la: 45.9135, lo: 6.13, p: 20, l: "Avenue de Brogny", v: "Annecy", b: 64, q: ilYA(12),
                     j: ISO8601DateFormatter().string(from: Date().addingTimeInterval(3600))),
            Position(id: "mamie", la: 45.8993, lo: 6.1244, p: 20, l: "Rue Sainte-Claire", v: "Annecy", b: 9, q: ilYA(130)),
            Position(id: "tom", la: 45.91, lo: 6.15, p: 1000, l: nil, v: "Annecy", b: 52, q: ilYA(25), a: true),
        ]
        x.photo = Photo(id: "exemple", de: "noe", q: ilYA(40), d: "Un truc qui t’a fait rire", l: "Notre fou rire", aime: true)
        x.compagnon = Compagnon(e: "renard", n: "Cannelle", a: 58, tenue: nil, friandises: 2)
        return x
    }
}
