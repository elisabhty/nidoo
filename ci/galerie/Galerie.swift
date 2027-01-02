import CoreText
import SwiftUI
import WidgetKit

// La galerie des widgets : chaque page montre quelques widgets à leur vraie taille, avec la famille d'exemple.
// Lancée avec « -page 3 », elle affiche la page 3 (voir .github/workflows/ios.yml).

@main
struct GalerieApp: App {
    init() {
        // « -langue en » : les mêmes widgets, en anglais
        if let l = UserDefaults.standard.string(forKey: "langue"), !l.isEmpty { Partage.reglages.set(l, forKey: "langue") } else { Partage.reglages.set("fr", forKey: "langue") }
        Contexte.galerie = true
        Coucou.coudesExemple = NidooCoudes.tous
        // les vraies décos ; chacune a son jour, en janvier 2001 (scripts/decos_json.mjs)
        if let u = Bundle.main.url(forResource: "decos", withExtension: "json"), let json = try? String(contentsOf: u, encoding: .utf8) { Contexte.decos = Decos.lire(json) }
        Memoire.connaitre(["Léa", "Tom", "Noé", "Lou", "Sam", "Elisa", "Jean-Christophe"])
        // les polices des widgets (dans l'appli, c'est l'Info.plist de l'extension qui les déclare)
        for u in Bundle.main.urls(forResourcesWithExtension: "ttf", subdirectory: nil) ?? [] { CTFontManagerRegisterFontsForURL(u as CFURL, .process, nil) }
    }

    var body: some Scene {
        WindowGroup {
            Planche(page: max(1, UserDefaults.standard.integer(forKey: "page")))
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

/// Une activité en direct sur l'écran verrouillé : sa largeur et ses coins.
struct Bandeau: ViewModifier {
    func body(content: Content) -> some View { content.frame(width: 364).clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous)) }
}

struct Planche: View {
    let page: Int

    private var e: Entree { .exemple() }

    /// Les budgets d'exemple, toujours le 27 décembre : « 57 € par jour » ne change pas d'une capture à l'autre.
    private func budget(_ n: Int, vu: String? = nil, _ change: (inout EntreeBudget) -> Void = { _ in }) -> EntreeBudget {
        var x = EntreeBudget.exemple(n, vu: vu, date: Calendar.current.date(from: DateComponents(year: 2026, month: 12, day: 27, hour: 10)) ?? Date())
        change(&x)
        return x
    }

    private func enFrancs(_ e: BudgetEtat) -> BudgetEtat {
        var x = e
        x.devise = "XOF"
        for i in x.budgets.indices {
            x.budgets[i].m = x.budgets[i].m.map { $0 * 650 }
            x.budgets[i].d *= 650
            for k in x.budgets[i].p.indices { x.budgets[i].p[k].t *= 650 }
        }
        return x
    }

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

    private var listeDiscrete: Entree {
        var x = e
        x.discret = true
        x.nuance = .lavande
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
    private func chezMamie(_ e: Entree) -> Entree {
        var x = e
        x.etat?.famille.n = "Chez Mamie"
        return x
    }
    /// StandBy : un petit widget sans son fond, sur du noir (28 déc.)
    private func surNoir<V: View>(@ViewBuilder _ vue: () -> V) -> some View {
        vue().frame(width: 170, height: 170).clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous)).environment(\.surNoir, true)
    }
    /// Un rendez-vous aujourd'hui à 9 h 30, avec un endroit où aller ; vu à telle heure.
    private func jourPasse(_ heure: Int) -> Entree {
        var x = Entree.exemple(Calendar.current.date(bySettingHour: heure, minute: 30, second: 0, of: Date())?.addingTimeInterval(heure == 9 ? -1800 : 0) ?? Date())
        let c = Calendar.current.dateComponents([.year, .month, .day], from: Date()), j = String(format: "%04d-%02d-%02d", c.year ?? 2026, c.month ?? 1, c.day ?? 1)
        x.etat?.dates.insert(Etat.Jour(id: "d0", t: "Pédiatre de Lou", k: "rdv", s: nil, j: j, f: j, h: "09:30", l: "Cabinet", v: nil, ya: true, an: false), at: 0)
        return x
    }
    private var rdvAuj: Entree { jourPasse(9) }
    private var sansGeste: Entree {
        var x = Entree.exemple()
        x.etat?.recues = []
        x.etat?.envoyees = []
        return x
    }
    /// La famille qui fait coucou, à tel battement (27 déc.)
    private func coucou(_ b: Int, _ heure: Int, six: Bool = false) -> Entree {
        var x = six ? sixA(heure) : vers(heure)
        x.coucou = b
        return x
    }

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

    /// Aujourd'hui, même en fin de soirée ; demain est prévu mais ne doit jamais prendre sa place.
    private func repasPetitJour(_ midi: Bool, _ soir: Bool, tard: Bool = false) -> Entree {
        var x = vers(tard ? 23 : 12)
        let cal = Calendar.current
        func cle(_ date: Date) -> String {
            let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
            return f.string(from: date)
        }
        let jour = cle(x.date), demain = cle(cal.date(byAdding: .day, value: 1, to: x.date) ?? x.date)
        var plats = [Etat.Plat(id: "demain", j: demain, r: "soir", t: Langue.tr("Gratin dauphinois"), e: "🍲")]
        if midi { plats.append(Etat.Plat(id: "midi", j: jour, r: "midi", t: Langue.tr("Salade de lentilles"), e: "🥗")) }
        if soir { plats.append(Etat.Plat(id: "soir", j: jour, r: "soir", t: Langue.tr("Poulet à la crème et aux champignons"), e: "🍗")) }
        x.etat?.menus = plats
        return x
    }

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

    // ───────── Les gestes (25 déc.) : le même widget avant et après le toucher, pour les explications animées de l'appli ─────────

    private func apres(_ change: (inout Etat, inout Local) -> Void) -> Entree {
        var x = Entree.exemple()
        if var e = x.etat { change(&e, &x.local); x.etat = e }
        return x
    }
    private func coeurA(_ a: String) -> Entree { apres { _, l in l.envoi = Local.Envoi(a: a, k: "coeur", le: Date().timeIntervalSince1970) } }
    private var coeurDuMatin: Entree {
        var x = vers(11)
        x.local.envoi = Local.Envoi(a: "mamie", k: "coeur", le: x.date.timeIntervalSince1970 - 1)
        return x
    }
    /// La pile de « Photos et dessins », une page dessus, son cœur plein ou vide (celui d'une photo reçue part à celui qui l'a envoyée).
    private func photo(_ page: String, aimee: Bool) -> Entree {
        var x = photo(page)
        guard let i = x.etat?.photos?.firstIndex(where: { $0.id == page }), let p = x.etat?.photos?[i] else { return x }
        if !p.recue { x.etat?.photos?[i].aime = aimee } else if aimee { x.local.envoi = Local.Envoi(a: p.de, k: "coeur", le: x.date.timeIntervalSince1970) }
        return x
    }
    private var sansVote: Entree { apres { e, _ in if var s = e.sondage { if let m = s.moi { s.voix[m] -= 1 }; s.moi = nil; e.sondage = s } } }
    private var sansLaPremiere: Entree { apres { e, _ in if let i = e.liste.firstIndex(where: { $0.k == "tache" }) { e.liste.remove(at: i) } } }
    private var sansLaCourse: Entree { apres { e, _ in if let i = e.liste.firstIndex(where: { $0.k == "course" }) { e.liste.remove(at: i) } } }
    /// Son repas vient d'être servi : il se régale.
    private var nourri: Entree { soigne("repas", 1, gain: 2) { $0.repas = true; $0.croquettes = 3; $0.a += 2 } }
    /// Le compagnon juste après un geste : à quel temps de sa réaction (1 à 6), et l'amour gagné.
    private func soigne(_ g: String, _ b: Int, gain: Int? = nil, jouet: String? = nil, _ change: (inout Etat.Compagnon) -> Void = { _ in }) -> Entree {
        var x = Entree.exemple()
        if var c = x.etat?.compagnon { change(&c); x.etat?.compagnon = c }
        x.local.soin = Local.Soin(g: g, j: jouet, le: (x.date.timeIntervalSince1970 / 6).rounded(.down) * 6, gain: gain)
        x.battement = b
        return x
    }
    /// Mochi, comme chez Elisa : un panda adulte, déjà nourri, trois friandises, une balle.
    private func mochi(_ x: Entree, _ change: (inout Etat.Compagnon) -> Void = { _ in }) -> Entree {
        var x = x
        var c = Etat.Compagnon(e: "panda", n: "Mochi", a: 86, tenue: nil, friandises: 3, repas: true, croquettes: 4, jouets: ["jeu:balle"])
        change(&c)
        x.etat?.compagnon = c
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

    /// Seul dans la maison : personne d'autre, aucune attention.
    private var toutSeul: Entree {
        var x = Entree.exemple()
        let moiSeul = x.etat?.membres.filter { $0.id == "moi" } ?? []
        x.etat?.membres = moiSeul
        x.etat?.recues = []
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
    /// Une seule grande date, dans `n` jours (puis celles de l'exemple).
    private func dans(_ n: Int, _ titre: String, _ genre: String) -> Entree {
        var x = Entree.exemple()
        let j = jourDe(x.date, n)
        let suite = (x.etat?.dates ?? []).filter { $0.j > j }
        x.etat?.dates = [Etat.Jour(id: "seule", t: titre, k: genre, s: nil, j: j, f: j, h: nil, l: nil, an: genre == "anniversaire")] + suite
        return x
    }

    private var datesPassees: Entree {
        var x = vers(9)
        let hier = jourDe(x.date, -1), auj = jourDe(x.date, 0)
        let avant = x.etat?.dates ?? []
        x.etat?.dates = [
            Etat.Jour(id: "h", t: "Réunion d’hier soir", k: "rdv", s: nil, j: hier, f: hier, h: "18:00", l: nil, an: false),
            Etat.Jour(id: "p", t: "Piscine de Léa", k: "evenement", s: nil, j: auj, f: auj, h: "17:00", l: nil, an: false),
        ] + avant
        if let i = x.etat?.membres.firstIndex(where: { $0.id == "moi" }) { x.etat?.membres[i].h = "bof" }
        return x
    }

    /// À 15 h, seul ce midi était prévu : il est passé.
    private var midiPasse: Entree {
        var x = vers(15)
        x.etat?.menus = [Etat.Plat(id: "m", j: jourDe(x.date, 0), r: "midi", t: "Salade de lentilles", e: "🥗")]
        return x
    }

    /// Le rendez-vous d'exemple de l'activité en direct : dans 42 minutes.
    private var rdv: RendezVous.ContentState {
        RendezVous.ContentState(titre: "Dentiste de Léa", debut: Date().addingTimeInterval(42 * 60 + 10), lieu: "Cabinet du Dr Martin", avec: "Avec Léa",
                                apres: "route", gens: ["exemple:ex-4", "exemple:ex-3"], depuis: Date().addingTimeInterval(-50 * 60))
    }
    private var diner: RendezVous.ContentState {
        RendezVous.ContentState(titre: "Dîner tous ensemble chez Papa", debut: Date().addingTimeInterval(3 * 3600 + 12 * 60), lieu: "3 rue des Lilas", avec: "Toute la famille",
                                gens: ["exemple:ex-2", "exemple:ex-3", "exemple:ex-4"], depuis: Date().addingTimeInterval(-20 * 60))
    }
    private var anniv: RendezVous.ContentState {
        RendezVous.ContentState(titre: "Anniversaire de Mamie Jo", debut: Date().addingTimeInterval(-60), lieu: "Chez Mamie", avec: "Toute la famille", apres: "route", gens: ["exemple:ex-2"])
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

    /// Un rendez-vous au nom choisi, dans `min` minutes (jusqu'à 80 lettres, comme dans l'appli).
    private func rdvLong(_ t: String, _ lieu: String?, min: Double = 107, apres: String? = "route", piece: String? = nil, gens: [String]? = nil) -> RendezVous.ContentState {
        RendezVous.ContentState(titre: t, debut: Date().addingTimeInterval(min * 60 + 12), lieu: lieu, avec: nil, apres: apres, piece: piece, gens: gens, depuis: Date().addingTimeInterval(-500))
    }

    private func ileRdv(_ genre: String, _ r: RendezVous.ContentState) -> some View {
        VStack(spacing: 16) {
            HStack {
                RdvTuile(genre: genre, taille: 44)
                Spacer()
                RdvCompte(debut: r.debut, taille: 24).foregroundStyle(Rdv.lilas)
            }
            // (la vraie île rogne ce qui dépasse 73 points)
            IleRdvBas(id: "e1", s: r).frame(height: 73, alignment: .top).clipped()
        }
        .padding(.horizontal, 21).padding(.top, 14).padding(.bottom, 13)
        .frame(width: 374)
        .background(RoundedRectangle(cornerRadius: 42, style: .continuous).fill(Color.black))
    }

    /// Des titres longs dans les prochaines dates ; `jour` : la première est aujourd'hui, avec son bouton.
    private func datesLongues(jour: Bool, _ combien: Int = 4) -> Entree {
        var x = vers(9)
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        func j(_ n: Int) -> String { f.string(from: x.date.addingTimeInterval(Double(n) * 86400)) }
        let l: [Etat.Jour] = [
            .init(id: "l1", t: "Marché de Noël de la Villette", k: "sortie", s: nil, j: j(jour ? 0 : 1), f: j(jour ? 0 : 1), h: "14:30", l: "La Villette", v: nil, ya: true, an: false),
            .init(id: "l2", t: "Réunion parents-professeurs de Tom", k: "ecole", s: nil, j: j(3), f: j(3), h: "18:30", l: nil, v: nil, ya: false, an: false),
            .init(id: "l3", t: "Anniversaire de Mamie Joséphine", k: "anniversaire", s: nil, j: j(5), f: j(5), h: nil, l: nil, v: nil, ya: false, an: true),
            .init(id: "l4", t: "Dentiste de Léa", k: "rdv", s: nil, j: j(9), f: j(9), h: "17:15", l: nil, v: nil, ya: false, an: false),
        ]
        x.etat?.dates = Array(l.prefix(combien))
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

    // ───────── Câlins et bisous, Photos et dessins, l'île (25 déc.) ─────────

    private func ilYA(_ min: Double) -> String { ISO8601DateFormatter().string(from: Date().addingTimeInterval(-min * 60)) }

    /// Un geste reçu (et d'autres qui attendent).
    private func geste(_ k: String, de: String, autres: Int = 0, mot: String? = nil, nom: String? = nil, a: String = "Elisa", n: Int = 0) -> Entree {
        var x = Entree.exemple()
        x.etat?.scenes = ["g0": n]
        x.etat?.recues = [Etat.Recue(id: "g0", de: de, k: k, m: mot, q: ilYA(4), vu: false)]
            + (0..<autres).map { Etat.Recue(id: "g\($0 + 1)", de: ["papa", "lea"][$0 % 2], k: "coeur", m: nil, q: ilYA(30), vu: false) }
        x.etat?.envoyees = []
        if let nom, let i = x.etat?.membres.firstIndex(where: { $0.id == de }) { x.etat?.membres[i].n = nom }
        if let i = x.etat?.membres.firstIndex(where: { $0.id == "moi" }) { x.etat?.membres[i].n = a }
        return x
    }

    /// Il vient d'être rendu.
    private func rendu(_ k: String, a: String, battement: Int, n: Int = 0) -> Entree {
        var x = geste("mot", de: a)
        x.etat?.recues = []
        x.local.envoi = Local.Envoi(a: a, k: k, le: x.date.timeIntervalSince1970 - Double(battement), s: n)
        x.local.rendus = ["g0": x.date.timeIntervalSince1970 - Double(battement)]
        x.battement = battement
        return x
    }

    private func aucunGeste(_ k: String) -> Entree {
        var x = geste("mot", de: "papa")
        x.etat?.recues = []
        x.local.aEnvoyer = k
        return x
    }

    private var seulChezSoi: Entree {
        var x = aucunGeste("calin")
        x.etat?.membres.removeAll { $0.id != "moi" }
        return x
    }

    /// Des proches existent dans la maison, mais n'ont pas tous un téléphone.
    private func invitationGestes(mixte: Bool) -> Entree {
        var x = aucunGeste("calin")
        if let membres = x.etat?.membres {
            x.etat?.membres = membres.map { membre in
                var m = membre
                m.tel = m.id == "moi" || (mixte && m.id == "papa")
                return m
            }
        }
        return x
    }

    private var aDeuxGestes: Entree {
        var x = aucunGeste("bisou")
        x.etat?.membres.removeAll { $0.id != "moi" && $0.id != "mamie" && $0.id != "papa" }
        return x
    }

    /// La pile, sur telle page.
    private func photo(_ page: String, fait: Bool = false) -> Entree {
        var x = Entree.exemple()
        x.etat?.defi_fait = fait
        x.local.photo = Local.Choix(id: page, le: x.date.timeIntervalSince1970)
        return x
    }

    /// Une photo du défi, avec le cadre « Pellicule » (Elisa, 27 déc.) ; `brute` : comme avant, ses deux fins côtés restaient.
    private func pellicule(brute: Bool, _ forme: CGFloat, cadre: String = "pellicule") -> Entree {
        var x = photo("exemple-1", aimee: true)
        x.etat?.photos?[0].l = nil
        if let ui = UIImage(named: "photo-\(cadre)") { x.images["exemple-1"] = brute ? ui : PhotoWidget.sansCadreCoupe(ui, forme: forme) }
        return x
    }

    /// Au milieu du glissé, sans le fond que l'iPhone pose derrière le widget : la page qui s'en va doit être pleine à elle seule.
    private func glissee(_ page: String, sur: String) -> some View {
        Contexte.galerie = false
        return ZStack {
            VuePhoto(e: photo(sur, aimee: true), f: .systemSmall)
            VuePhoto(e: photo(page), f: .systemSmall).offset(x: 62)
        }
    }

    /// Une photo envoyée par un proche : sans un mot, à moi ou à toute la maison.
    private func recue(_ mot: String?, aTous: Bool = false, nom: String? = nil) -> Entree {
        var x = photo("exemple-2")
        if let i = x.etat?.photos?.firstIndex(where: { $0.id == "exemple-2" }) {
            x.etat?.photos?[i].l = mot
            if aTous { x.etat?.photos?[i].pour = "tous" }
        }
        if let nom, let j = x.etat?.membres.firstIndex(where: { $0.id == "papa" }) { x.etat?.membres[j].n = nom }
        return x
    }

    /// Mon défi photo du jour, relevé (Elisa, 25 déc. : « on voit pas tout le texte ») ; `gens` : combien de proches.
    private func releve(_ defi: String, gens: Int = 4) -> Entree {
        var x = photo("exemple-4", fait: true)
        guard var e = x.etat, let i = e.photos?.firstIndex(where: { $0.id == "exemple-4" }) else { return x }
        e.photos?[i].d = defi
        e.photos?[i].l = nil
        e.photos?[i].pour = nil
        e.photos?[i].de = e.moi
        e.photos?[i].aime = true
        e.membres = e.membres.filter { $0.id == e.moi } + e.membres.filter { $0.id != e.moi }.prefix(gens)
        x.etat = e
        return x
    }

    /// Quelqu'un est choisi pour partager un instant ; `clin` : à la seconde où on le touche.
    private func avec(_ qui: String, clin: Bool = false, _ e: Entree) -> Entree {
        var x = e
        x.local.avecQui = Local.Choix(id: qui, le: x.date.timeIntervalSince1970)
        x.battement = clin ? 1 : 0
        return x
    }

    /// La miniature du petit : `neuve`, une photo pas encore regardée ; `fleche`, les premières fois.
    private func coin(_ e: Entree, neuve: String? = nil, fleche: Bool = false) -> Entree {
        var x = e
        x.nouvelles = neuve.map { [$0] } ?? []
        x.fleche = fleche
        return x
    }

    /// Une seule photo, et le défi derrière.
    private var uneSeule: Entree {
        var x = photo("exemple-3")
        let ps = (x.etat?.photos ?? []).filter { $0.id == "exemple-3" }
        x.etat?.photos = ps
        return x
    }

    /// Cinq proches.
    private var aCinq: Entree {
        var x = releve("Ta grimace la plus ridicule", gens: 4)
        if var m = x.etat?.membres.first(where: { $0.id == "papa" }) { m.id = "tonton"; m.n = "Tonton Karim"; x.etat?.membres.append(m) }
        return x
    }

    /// Seul dans la maison ; `fait` : son défi du jour est relevé.
    private func toutSeul(_ fait: Bool) -> Entree {
        var x = fait ? releve("Ton petit-déjeuner du jour") : photo("exemple-4")
        if var e = x.etat {
            e.membres = e.membres.filter { $0.id == e.moi }
            e.photos = (e.photos ?? []).filter { $0.id == "exemple-4" }.map { var p = $0; p.de = e.moi; p.pour = nil; p.aime = false; p.s = nil; if p.d == nil { p.l = "Mon premier dessin" }; return p }
            x.etat = e
        }
        return x
    }

    /// Le cœur n'est pas parti : pas de réseau.
    private var coeurRate: Entree {
        var x = photo("exemple-1", aimee: false)
        x.local.erreur = Mots.erreur(API.Erreur.reseau)
        x.local.erreurLe = x.date.timeIntervalSince1970
        return x
    }

    /// Au bout de la pile, le défi relevé.
    private var auBout: Entree {
        var x = releve("Ton petit-déjeuner du jour")
        x.local.photo = Local.Choix(id: "envoyer", le: x.date.timeIntervalSince1970)
        return x
    }

    /// Envoyé à toute la famille : il vient du fil des photos du jour, son mot est à la place du défi.
    private func pourTous(_ quoi: String) -> Entree {
        var x = photo("exemple-4")
        if let i = x.etat?.photos?.firstIndex(where: { $0.id == "exemple-4" }) {
            x.etat?.photos?[i].d = "\(quoi) pour toute la famille"
            x.etat?.photos?[i].pour = nil
            x.etat?.photos?[i].s = nil
            x.etat?.photos?[i].aime = true
        }
        return x
    }

    private var sansPhoto: Entree {
        var x = Entree.exemple()
        x.etat?.photos = []
        return x
    }

    private func enDirect(_ ex: String, _ nom: String) -> GesteDirect {
        GesteDirect(id: "g0", de: "exemple:\(ex)", nom: nom, moi: "exemple:ex-1", monNom: "Elisa")
    }

    /// La même maison, avec seulement n choses à faire.
    private func peu(_ n: Int, _ base: Entree) -> Entree {
        var x = base
        let choses = base.etat?.liste ?? []
        x.etat?.liste = Array(choses.prefix(n))
        return x
    }

    /// Le widget mixte quand une liste est beaucoup plus longue que l'autre (Elisa, 29 déc.).
    private func mixteSepare(_ taches: Int, _ courses: Int, page: Int = 0) -> Entree {
        var x = Entree.exemple()
        x.liste = "tout"
        x.nuance = .aurore
        let t = ["Appeler Mamie", "Préparer le pique-nique de dimanche", "Ranger la chambre"]
        let c = ["Pain", "Beurre", "Lait", "Pommes de terre"]
        x.etat?.liste = (0..<taches).map { Etat.Chose(id: "t\($0)", k: "tache", t: t[$0 % t.count], p: nil, v: "famille") }
            + (0..<courses).map { Etat.Chose(id: "c\($0)", k: "course", t: c[$0 % c.count], p: nil) }
        return tourne(x, "liste-tout", page)
    }

    /// « À faire » et « Sondage », sur telle page (28 déc.)
    private func tourne(_ base: Entree, _ cle: String, _ page: Int) -> Entree {
        var x = base
        x.local.tourner(cle, vers: page, x.date)
        return x
    }
    private func sondageA(_ n: Int, _ page: Int = 0, moi: Int? = 1) -> Entree {
        var x = Entree.exemple()
        x.etat?.sondage?.id = "s"
        x.etat?.sondage?.q = "On fait quoi dimanche, tous ensemble ?"
        x.etat?.sondage?.choix = Array(["La patinoire", "Un gâteau", "Le marché de Noël", "Une balade en forêt", "Cinéma", "Rester au chaud"].prefix(n))
        x.etat?.sondage?.voix = Array([1, 3, 0, 2, 1, 0].prefix(n))
        x.etat?.sondage?.moi = moi
        return tourne(x, "sondage-moyen-s", page)
    }
    /// Sondage nominatif et grand nombre de votes, comme dans le fil (29 déc.).
    private func sondageVotants(_ overflow: Bool = false) -> Entree {
        var x = overflow ? dix : six
        let membres = x.etat?.membres.map(\.id) ?? []
        let ids = overflow ? [Array(membres.prefix(5)), [], Array(membres.dropFirst(5).prefix(2)), []]
            : [Array(membres.prefix(1)), [], Array(membres.dropFirst(1).prefix(3)), Array(membres.dropFirst(4).prefix(1))]
        let moi = x.etat?.moi ?? "moi"
        x.etat?.sondage = Etat.Sondage(id: "s-votants", q: "On mange quoi ce soir ?", de: membres.first ?? "moi",
            choix: ["Pizza", "Raclette", "Crêpes", "Tacos"], voix: ids.map(\.count),
            moi: ids.firstIndex(where: { $0.contains(moi) }), votants: ids)
        return x
    }

    /// « Qui veut quoi ? » : plusieurs réponses par personne (2 janv.).
    private func quiVeutQuoi(_ grand: Bool = false) -> Entree {
        var x = grand ? dix : six
        let m = x.etat?.membres.map(\.id) ?? [], moi = x.etat?.moi ?? "moi", autres = m.filter { $0 != moi }
        let ids = [[moi] + autres.prefix(1), autres.dropFirst(1).prefix(1) + [], [moi] + autres.prefix(grand ? 9 : 4), autres.prefix(1) + [], [], []].prefix(grand ? 6 : 4).map { Array($0) }
        x.etat?.sondage = Etat.Sondage(id: "s-quoi", q: "🌅 Petit-déjeuner · Qui veut quoi ?", de: moi,
            choix: Array(["☕ Cappuccino", "☕ Expresso", "🥐 Croissant", "🍞 Tartine de Mamie", "🍵 Thé", "🥞 Crêpes"].prefix(grand ? 6 : 4)), voix: ids.map(\.count),
            moi: 0, votants: ids, plusieurs: true, mes: [0, 2], gens: Set(ids.flatMap { $0 }).count)
        return x
    }

    /// Le budget choisi dans « Modifier le widget » (28 déc.)
    private func unBudget(_ id: String?, _ change: (inout EntreeMois) -> Void = { _ in }) -> EntreeMois {
        let b = budget(7)
        var x = EntreeMois.exemple(b.date)
        x.etat = b.etat
        x.choisi = id
        change(&x)
        return x
    }
    /// Tant de personnes, devant telle maison, à telle heure (28 déc. : « agrandir les personnages »)
    private func maisonA(_ n: Int, _ m: String = "maison", _ heure: Int = 11) -> Entree {
        var x = sixA(heure)
        let tous = x.etat?.membres ?? []
        x.etat?.membres = Array(tous.prefix(n))
        x.etat?.famille.m = m
        return x
    }

    /// La même, avec telle déco
    private func saison(_ id: String, _ n: Int = 4, _ m: String = "maison", _ heure: Int = 11) -> Entree {
        var x = maisonA(n, m, heure)
        let k = Contexte.decos.firstIndex { $0.id == id } ?? 20
        x.date = Calendar.current.date(from: DateComponents(year: 2001, month: 1, day: k + 1, hour: heure)) ?? x.date
        return x
    }
    @ViewBuilder private func quatre(_ l: [(String, Int, String, Int)]) -> some View {
        ForEach(l.indices, id: \.self) { i in Cadre(f: .systemMedium) { VueMaison(e: saison(l[i].0, l[i].1, l[i].2, l[i].3), f: .systemMedium) } }
    }

    /// « Nos nuits » : à telle heure, avec ce qu'on vient de noter.
    private func nuits(_ h: Int, _ m: Int = 10, repas: String = "sein", jumeaux: Bool = false, moiDabord: Bool = false, note: (k: String, c: String?)? = nil, notes: [(min: Double, k: String, c: String?)] = [(170, "tetee", "g"), (165, "couche", nil)], seul: Bool = false, premiere: Bool = false) -> EntreeNuits {
        let d = EntreeNuits.a(h, m)
        var x = EntreeNuits(date: d, etat: .exemple(d, repas: repas, jumeaux: jumeaux, moiDabord: moiDabord, notes: notes))
        if let note {
            let at = d.timeIntervalSince1970 - 5
            x.note = .init(id: "n", bebe: "exemple:ex-lou", k: note.k, c: note.c, at: at)
            x.etat?.bebes[0].reveils.insert(.init(id: "n", k: note.k, c: note.c, at: Nuits.iso(Date(timeIntervalSince1970: at)), de: "exemple:ex-1"), at: 0)
        }
        if seul { x.etat?.bebes[0].parents[1].la = false }
        x.premiere = premiere
        return x
    }

    /// Une nuit arrangée à part : ce soir, et elle seule.
    private func aPart(_ h: Int, _ qui: [String]) -> EntreeNuits {
        var x = nuits(h, repas: "biberon", notes: [(95, "biberon", nil)])
        let c = Calendar.current.dateComponents([.year, .month, .day], from: x.date)
        x.etat?.bebes[0].apart = [String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0): qui]
        x.etat?.bebes[0].autres = qui.filter { $0.hasPrefix("nom:") }.map { .init(id: $0, n: $0.dropFirst(4).replacingOccurrences(of: " ", with: "\u{00A0}"), c: "peche", la: true) }
        return x
    }

    /// Des jumeaux, chez un parent seul, en journée.
    private var jumeauxSeul: EntreeNuits {
        var x = nuits(14, repas: "biberon", jumeaux: true, notes: [(130, "biberon", nil)], seul: true)
        if (x.etat?.bebes.count ?? 0) > 1 { x.etat?.bebes[1].parents[1].la = false }
        return x
    }

    /// « Ses deux maisons » : un mardi soir, sauf si on dit un autre moment ; il change de maison dans `dans` jours.
    private func deux(_ dans: Int = 3, chezMoi: Bool = true, h: Int = 18, fratrie: Bool = false, cycle: String? = nil, demandes: [DeuxEtat.Demande] = [], maison: String = "maison", sans: Bool = false, _ autrement: (inout DeuxEtat) -> Void = { _ in }) -> EntreeDeux {
        let d = Calendar.current.date(from: DateComponents(year: 2027, month: 1, day: 12, hour: h)) ?? Date()
        var x = DeuxEtat.exemple(d, dans: dans, chezMoi: chezMoi, fratrie: fratrie, cycle: cycle, demandes: demandes, maison: maison, sans: sans)
        autrement(&x)
        return EntreeDeux(date: d, etat: x)
    }

    /// Les widgets du mois de la maison : le 16 décembre, sauf si on dit un autre jour.
    // ───── Deux maisons (28 déc.) : la petite maison et son nom, sur chaque widget ─────
    private static let martin = Chez(id: "a", fiche: .init(id: "a", n: "Les Martin", m: "maison", t: 0))
    private static let mamie = Chez(id: "b", fiche: .init(id: "b", n: "Chez Mamie", m: "maison", t: 1))
    private static let longue = Chez(id: "c", fiche: .init(id: "c", n: "Famille Blanchart-Rousseau", m: "chalet", t: 1))
    private func chez<V: View>(_ c: Chez, _ f: WidgetFamily, @ViewBuilder _ vue: @escaping () -> V) -> some View { Cadre(f: f) { vue().environment(\.chez, c) } }
    private func trois(_ t: [(String, String?)]) -> Entree {
        var x = Entree.exemple()
        x.etat?.liste = t.enumerated().map { Etat.Chose(id: "t\($0.offset)", k: "tache", t: Langue.tr($0.element.0), p: $0.element.1) }
        return x
    }

    private func duMois(_ jour: Int = 16, reste: Int = 64000, donne: Int? = 180000, moment: String? = "bien", devise: String = "EUR", mois: Int = 12, parts: [(String, Int)]? = nil, note: Bool = false, rate: Bool = false, _ autrement: (inout EntreeMois) -> Void = { _ in }) -> EntreeMois {
        let d = Calendar.current.date(from: DateComponents(year: 2026, month: mois, day: jour, hour: 18)) ?? Date()
        var e = parts.map { EntreeMois.exemple(d, reste: reste, donne: donne, moment: moment, devise: devise, parts: $0) } ?? EntreeMois.exemple(d, reste: reste, donne: donne, moment: moment, devise: devise)
        autrement(&e)
        if note || rate, let h = e.mois?.habitudes.first { e.note = MoisMemoire.Note(id: "n", h: h, at: d.timeIntervalSince1970 - 2, rate: rate) }
        return e
    }

    /// Ma garde en direct : il y a tant de minutes, vraiment (l'île compte toute seule).
    private func garde(_ repas: String = "sein", jumeaux: Bool = false, note: Bool = false, releve: String? = nil) -> GardeNuit.ContentState {
        let d = Date()
        var l = [GardeNuit.Bebe(id: "exemple:ex-lou", n: "Lou", repas: repas, dernier: d.addingTimeInterval(note ? -20 : -170 * 60), genre: repas == "biberon" ? "biberon" : "tetee", suivant: repas == "biberon" ? nil : "d")]
        if jumeaux { l.append(GardeNuit.Bebe(id: "exemple:ex-sam", n: "Sam", repas: repas, dernier: d.addingTimeInterval(-25 * 60), genre: "biberon")) }
        return .init(bebes: l, depuis: d.addingTimeInterval(-70 * 60), jusqua: d.addingTimeInterval(230 * 60), fin: releve == nil ? "7\u{00A0}h" : "2\u{00A0}h", releve: releve, note: note ? .init(id: "n", bebe: "exemple:ex-lou", k: "tetee", c: "d", at: d.timeIntervalSince1970) : nil)
    }

    private func ileGarde(_ s: GardeNuit.ContentState, fini: Bool = false) -> some View {
        VStack(spacing: 6) {
            if s.bebes.count == 1, !fini {
                HStack {
                    TeteGarde(b: s.bebes[0], taille: 42)
                    Spacer()
                    DepuisNuit(b: s.bebes[0], taille: 21)
                }
            }
            IleGarde(s: s, fini: fini)
        }
        .padding(.horizontal, 20).padding(.vertical, 14)
        .frame(width: 370)
        .background(RoundedRectangle(cornerRadius: 42, style: .continuous).fill(Color.black))
    }

    /// Le même widget sur un petit iPhone (SE, mini).
    private func reduit<V: View>(_ large: CGFloat, _ haut: CGFloat, @ViewBuilder _ vue: () -> V) -> some View {
        vue().frame(width: large, height: haut).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
    }

    private func ilot<G: View, D: View>(@ViewBuilder gauche: () -> G, @ViewBuilder droite: () -> D) -> some View {
        HStack(spacing: 0) {
            gauche()
            Spacer().frame(width: 134)
            droite()
        }
        .padding(.horizontal, 7)
        .frame(height: 37)
        .background(Capsule().fill(Color.black))
    }

    private func ileOuverte<C: View>(@ViewBuilder _ contenu: () -> C) -> some View {
        contenu()
            .padding(.horizontal, 14)
            .padding(.bottom, 13)
            .frame(width: 372, height: 152, alignment: .bottom)
            .background(Color.black)
            .clipShape(RoundedRectangle(cornerRadius: 42, style: .continuous))
    }

    var body: some View {
        ZStack {
            if page == 7 || page == 28 || page == 44 || page == 58 {
                LinearGradient(colors: [Color(hex: 0x2B2350), Color(hex: 0x6B4A8E), Color(hex: 0xD98CA6)], startPoint: .top, endPoint: .bottom).ignoresSafeArea()
            } else {
                LinearGradient(colors: [Color(hex: 0xC9B8F5), Color(hex: 0xF6C9D8), Color(hex: 0xFCE3C4)], startPoint: .topLeading, endPoint: .bottomTrailing).ignoresSafeArea()
            }
            VStack(spacing: 16) {
                contenu
            }
        }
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
            Cadre(f: .systemMedium) { VueAFaire(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: listeDiscrete, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudget(e: budget(3) { $0.discret = true }, f: .systemMedium) }
            HStack(spacing: 16) {
                Cadre(f: .accessoryRectangular) { VueAFaire(e: e, f: .accessoryRectangular) }
                Cadre(f: .accessoryRectangular) { VueRepas(e: e, f: .accessoryRectangular) }
            }
            HStack(spacing: 16) {
                Cadre(f: .accessoryCircular) { VueNuits(e: nuits(3), f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueCompagnon(e: e, f: .accessoryCircular) }
            }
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
            Cadre(f: .accessoryInline) { VueFamille(e: six, f: .accessoryInline) }
            HStack(spacing: 14) {
                Cadre(f: .accessoryCircular) { VueHumeur(e: six, f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueDates(e: six, f: .accessoryCircular) }
            }
            HStack(spacing: 14) {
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
        case 60:
            Cadre(f: .systemMedium) { VueMaison(e: vers(11), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: coeurDuMatin, f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: vers(11), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: coeurDuMatin, f: .systemSmall) }
            }
        case 127:
            // Mochi (Elisa, 27 déc.) : au repos, puis ce qu'il fait à chaque geste
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(.exemple()), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(soigne("friandise", 1, gain: 3)), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(soigne("caresse", 2, gain: 1)), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(soigne("jeu", 3, gain: 2, jouet: "jeu:balle")), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(soigne("brosse", 1, gain: 1)), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(soigne("repas", 5, gain: 2)), f: .systemSmall) }
            }
        case 128:
            Cadre(f: .systemMedium) { VueCompagnon(e: mochi(.exemple()), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueCompagnon(e: mochi(soigne("friandise", 1, gain: 3)), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueCompagnon(e: mochi(soigne("caresse", 2)), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueCompagnon(e: mochi(soigne("jeu", 3, gain: 2, jouet: "jeu:pelote")), f: .systemMedium) }
        case 129:
            // les cas limites : ni friandises ni jouet, pas encore nourri, un long nom, la nuit
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(.exemple()) { $0.friandises = 0; $0.jouets = [] }, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(sixA(22)) { $0.n = "Princesse Cannelle"; $0.a = 1204; $0.repas = false; $0.friandises = 48 }, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueCompagnon(e: mochi(.exemple()) { $0.friandises = 0; $0.jouets = []; $0.repas = false; $0.croquettes = 0; $0.a = 12 }, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueCompagnon(e: mochi(sixA(22)) { $0.n = "Princesse Cannelle"; $0.a = 1204; $0.repas = false; $0.e = "hibou" }, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueCompagnon(e: mochi(sixA(19)) { $0.repas = nil; $0.jouets = nil; $0.croquettes = nil; $0.e = "lapin" }, f: .systemMedium) }
        case 142:
            // ce qu'il porte dans l'appli (Elisa, 27 déc.)
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(.exemple()) { $0.tenue = "habit:bandana"; $0.e = "panda" }, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(soigne("caresse", 2, gain: 1)) { $0.tenue = "habit:bandana"; $0.e = "panda" }, f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(.exemple()) { $0.tenue = "habit:bonnet"; $0.e = "panda" }, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: mochi(soigne("jeu", 3, gain: 2, jouet: "jeu:balle")) { $0.tenue = "habit:noeud"; $0.e = "panda" }, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueCompagnon(e: mochi(soigne("friandise", 1, gain: 3)) { $0.tenue = "habit:pull"; $0.e = "panda" }, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueCompagnon(e: mochi(.exemple()) { $0.tenue = "habit:bonnet"; $0.e = "renard" }, f: .systemMedium) }
        case 61:
            Cadre(f: .systemMedium) { VueFamille(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueFamille(e: coeurA("mamie"), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: e, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: nourri, f: .systemSmall) }
            }
        case 62:
            Cadre(f: .systemLarge) { VueFamille(e: e, f: .systemLarge) }
            Cadre(f: .systemLarge) { VueFamille(e: sansLaPremiere, f: .systemLarge) }
        case 63:
            Cadre(f: .systemLarge) { VuePhoto(e: photo("exemple-1", aimee: false), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: photo("exemple-4", aimee: false), f: .systemLarge) }
        case 64:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-1", aimee: false), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-4", aimee: false), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueHumeur(e: humeur(page: 0, nil), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueHumeur(e: humeur(page: 0, "heureux"), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueHumeur(e: humeur(page: nil, nil), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueHumeur(e: humeur(page: nil, "heureux"), f: .systemMedium) }
        case 65:
            Cadre(f: .systemMedium) { VueAFaire(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: sansLaPremiere, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueCompagnon(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueCompagnon(e: nourri, f: .systemMedium) }
        case 66:
            Cadre(f: .systemLarge) { VueRepas(e: e, f: .systemLarge) }
            Cadre(f: .systemLarge) { VueRepas(e: sansLaCourse, f: .systemLarge) }
        case 67:
            Cadre(f: .systemMedium) { VueSondage(e: sansVote, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueSondage(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDates(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDates(e: aujourdhui(visioDabord: true), f: .systemMedium) }
        case 68:
            Cadre(f: .systemLarge) { VueSondage(e: sansVote, f: .systemLarge) }
            Cadre(f: .systemLarge) { VueSondage(e: e, f: .systemLarge) }
        case 73:
            // Prochaines dates : le compte dans son rond de verre (demain, deux et trois chiffres, le jour même, sur ses fonds)
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDates(e: dans(1, "Dentiste de Tom", "rdv"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDates(e: dans(28, "Vacances à la mer", "vacances"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDates(e: dans(142, "Anniversaire de Mamie Joséphine", "anniversaire"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDates(e: dans(0, "Repas chez Mamie", "repas"), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueDates(e: dans(142, "Mariage de Léa et Tom", "evenement"), f: .systemMedium) }
            VueDates(e: dans(5, "Anniversaire de Léa", "anniversaire"), f: .systemMedium).frame(width: 292, height: 141).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        case 74:
            // Photos et dessins : le défi, une photo du fil, un dessin, une photo pour moi ; en grand, sur le dessin
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-1"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-3"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-4"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: pourTous("Dessin"), f: .systemSmall) }
            }
            Cadre(f: .systemLarge) { VuePhoto(e: pourTous("Dessin"), f: .systemLarge) }
        case 140:
            // Photos et dessins (27 déc.) : le cadre coupé, avant et après ; le glissé, à mi-chemin
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: pellicule(brute: true, 1), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: pellicule(brute: false, 1), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { glissee("defi", sur: "exemple-1") }
                Cadre(f: .systemSmall) { VuePhoto(e: pellicule(brute: false, 1, cadre: "polaroid"), f: .systemSmall) }
            }
            Cadre(f: .systemLarge) { VuePhoto(e: pellicule(brute: false, 234.0 / 184), f: .systemLarge) }
        case 141:
            // En grand : la flèche sur le bord, la photo et le défi d'un seul tenant
            Cadre(f: .systemLarge) { VuePhoto(e: photo("exemple-1", aimee: false), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: photo("defi"), f: .systemLarge) }
        case 69:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDates(e: e, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDates(e: aujourdhui(visioDabord: true), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueRepas(e: e, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Maman"), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Maman"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueHumeur(e: humeur(page: 1, nil), f: .systemSmall) }
            }
        case 70:
            Cadre(f: .systemMedium) { VueGestes(e: geste("calin", de: "mamie", autres: 1), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: rendu("calin", a: "mamie", battement: 1), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("calin", de: "mamie"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: rendu("calin", a: "mamie", battement: 1), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-4", aimee: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: photo("defi"), f: .systemSmall) }
            }
        case 71:
            Cadre(f: .systemLarge) { VuePhoto(e: photo("exemple-4", aimee: true), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: photo("exemple-2", fait: true), f: .systemLarge) }
        case 40:
            // Seul dans la maison (22 déc.) : la maison, Ma famille
            Cadre(f: .systemSmall) { VueMaison(e: toutSeul, f: .systemSmall) }
            Cadre(f: .systemMedium) { VueMaison(e: toutSeul, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueFamille(e: toutSeul, f: .systemMedium) }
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
            // L'écran verrouillé dans les cas limites : seul, humeur « Bof », rendez-vous d'hier, à rebrancher
            Text("9:41").font(.system(size: 76, weight: .semibold, design: .rounded)).foregroundStyle(.white)
            Cadre(f: .accessoryInline) { VueFamille(e: six, f: .accessoryInline) }
            Cadre(f: .accessoryInline) { VueFamille(e: toutSeul, f: .accessoryInline) }
            HStack(spacing: 14) {
                Cadre(f: .accessoryCircular) { VueHumeur(e: datesPassees, f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueDates(e: datesPassees, f: .accessoryCircular) }
            }
            HStack(spacing: 14) {
                Cadre(f: .accessoryRectangular) { VueFamille(e: toutSeul, f: .accessoryRectangular) }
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
        case 75:
            // Les nuits (25 déc.) : ma garde, noté, l'autre veille, le jour ; en petit puis en moyen
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, note: ("tetee", "d")), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, moiDabord: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: nuits(15), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3, note: ("tetee", "d")), f: .systemMedium) }
        case 76:
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3, moiDabord: true), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(1, 45), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(8, notes: [(90, "tetee", "g"), (200, "couche", nil), (400, "tetee", "d")]), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3, repas: "biberon", jumeaux: true, notes: [(130, "biberon", nil)]), f: .systemMedium) }
        case 77:
            // au biberon, sein et biberon, rien de noté, des jumeaux, l'autre parent parti
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, repas: "biberon", notes: [(65, "biberon", nil)]), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, repas: "mixte"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, notes: []), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, repas: "biberon", jumeaux: true, notes: [(130, "biberon", nil)]), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3, repas: "mixte"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3, repas: "biberon", notes: [(65, "biberon", nil)], seul: true), f: .systemMedium) }
        case 104:
            // un parent seul (26 déc. : « comment peut-on faire ») : la nuit, noté, le jour ; en petit puis en moyen
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, seul: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, note: ("tetee", "d"), seul: true), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(14, notes: [(95, "tetee", "g")], seul: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: nuits(14, repas: "biberon", notes: [(95, "biberon", nil)], seul: true), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3, seul: true), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(14, notes: [(95, "tetee", "g")], seul: true), f: .systemMedium) }
        case 105:
            Cadre(f: .systemMedium) { VueNuits(e: nuits(14, note: ("tetee", "d"), seul: true), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(9, notes: [(90, "tetee", "g"), (300, "tetee", "d"), (420, "couche", nil)], seul: true), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, jumeaux: true), f: .systemSmall) }
                reduit(141, 141) { VueNuits(e: nuits(14, notes: [(95, "tetee", "g")], seul: true), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(9, notes: [(90, "tetee", "g"), (300, "tetee", "d")], seul: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: nuits(14, note: ("biberon", nil), seul: true), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueNuits(e: jumeauxSeul, f: .systemMedium) }
        case 106:
            // la première fois : la flèche à la main, jusqu'au premier appui
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, seul: true, premiere: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: nuits(3, notes: [], seul: true, premiere: true), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: nuits(14, repas: "biberon", notes: [], seul: true, premiere: true), f: .systemSmall) }
                reduit(141, 141) { VueNuits(e: nuits(14, notes: [(95, "tetee", "g")], seul: true, premiere: true), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3, seul: true, premiere: true), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(14, notes: [], seul: true, premiere: true), f: .systemMedium) }
        case 107:
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3, premiere: true), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: nuits(3, repas: "mixte", premiere: true), f: .systemMedium) }
            reduit(296, 141) { VueNuits(e: nuits(3, seul: true, premiere: true), f: .systemMedium) }
            reduit(296, 141) { VueNuits(e: nuits(3), f: .systemMedium) }
            HStack(spacing: 24) {
                reduit(141, 141) { VueNuits(e: nuits(3, note: ("tetee", "d")), f: .systemSmall) }
                reduit(141, 141) { VueNuits(e: nuits(3, notes: [], seul: true, premiere: true), f: .systemSmall) }
            }
        case 78:
            // l'écran verrouillé : ma garde, noté, des jumeaux, la garde finie
            VueGardeVerrou(s: garde()).modifier(Bandeau())
            VueGardeVerrou(s: garde(note: true)).modifier(Bandeau())
            VueGardeVerrou(s: garde("biberon", jumeaux: true)).modifier(Bandeau())
            VueGardeVerrou(s: garde(releve: "Papa"), fini: true).modifier(Bandeau())
        case 79:
            // l'île dynamique : fermée, puis ouverte
            ilot { TeteGarde(b: garde().bebes[0], taille: 23).frame(width: 25, height: 25) } droite: { DepuisNuit(b: garde().bebes[0], taille: 13.5, serre: true) }
            ileGarde(garde())
            ileGarde(garde(note: true))
            ileGarde(garde("biberon", jumeaux: true))
            ileGarde(garde(), fini: true)
        case 81:
            // peu de choses à montrer (Elisa, 25 déc. : « pas faire un gros espace ») : une ou deux tâches, une seule date
            Cadre(f: .systemMedium) { VueAFaire(e: peu(1, e), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: peu(2, e), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDates(e: dans(0, "Repas chez Mamie", "repas"), f: .systemMedium) }
            HStack(spacing: 24) {
                reduit(148, 148) { VueDates(e: dans(28, "Vacances à la mer", "vacances"), f: .systemSmall) }
                reduit(148, 148) { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Maman"), f: .systemSmall) }
            }
        case 82:
            Cadre(f: .systemLarge) { VueFamille(e: peu(0, aDeux), f: .systemLarge) }
            Cadre(f: .systemLarge) { VueFamille(e: peu(1, six), f: .systemLarge) }
        case 83:
            // Ses deux maisons (25 déc.) : chez moi, chez Papa, le jour du relais, une demande ; en petit puis en moyen
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDeux(e: deux(), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDeux(e: deux(5, chezMoi: false), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDeux(e: deux(0, h: 8), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDeux(e: deux(demandes: [.init(genre: "echange", mien: false, prend: "2027-01-14")]), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueDeux(e: deux(), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDeux(e: deux(5, chezMoi: false), f: .systemMedium) }
        case 84:
            Cadre(f: .systemMedium) { VueDeux(e: deux(0, h: 8), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDeux(e: deux(5, chezMoi: false, demandes: [.init(genre: "echange", mien: false, prend: "2027-01-14", rend: "2027-01-18")], maison: "chalet"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDeux(e: deux(1, chezMoi: false, fratrie: true), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDeux(e: deux(fratrie: true, cycle: "bbaabbbaabbaaa"), f: .systemMedium) }
        case 85:
            // la veille, des frères et sœurs, chacun son planning, le jour où il arrive, pas encore de planning, rien
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDeux(e: deux(1, maison: "chalet"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDeux(e: deux(5, chezMoi: false, fratrie: true), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDeux(e: deux(fratrie: true, cycle: "bbaabbbaabbaaa"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDeux(e: deux(0, chezMoi: false, h: 8, fratrie: true, maison: "appartement"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDeux(e: deux(sans: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDeux(e: deux { $0.enfants = [] }, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueDeux(e: deux(sans: true), f: .systemMedium) }
        case 87:
            // le défi en entier : celui d'Elisa, le plus long, un court ; quatre proches, deux, un seul
            Cadre(f: .systemLarge) { VuePhoto(e: releve("Ce que tu vois en levant les yeux, là, maintenant"), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: releve("Le bazar de ta chambre ou de ton bureau, sans ranger avant", gens: 2), f: .systemLarge) }
        // ───── « Budget » (27 déc.) : un seul budget, puis deux, trois, quatre, et beaucoup ─────
        case 130:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudget(e: budget(1), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudget(e: budget(7, vu: "ski"), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueBudget(e: budget(1), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudget(e: budget(3), f: .systemMedium) }
        case 131:
            Cadre(f: .systemMedium) { VueBudget(e: budget(2), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudget(e: budget(4), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudget(e: budget(7), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudget(e: budget(7) { $0.page = 1 }, f: .systemMedium) }
        case 132:
            Cadre(f: .systemLarge) { VueBudget(e: budget(1), f: .systemLarge) }
            Cadre(f: .systemLarge) { VueBudget(e: budget(2), f: .systemLarge) }
        case 133:
            Cadre(f: .systemLarge) { VueBudget(e: budget(4), f: .systemLarge) }
            Cadre(f: .systemLarge) { VueBudget(e: budget(7, vu: "ski"), f: .systemLarge) }
        case 134:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudget(e: budget(7, vu: "noel"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudget(e: budget(7, vu: "travaux"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudget(e: budget(7, vu: "poche"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudget(e: budget(7, vu: "tom"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudget(e: budget(7, vu: "rentree"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudget(e: budget(0), f: .systemSmall) }
            }
        case 135:
            Cadre(f: .systemLarge) { VueBudget(e: budget(3, vu: "noel"), f: .systemLarge) }
            Cadre(f: .systemLarge) { VueBudget(e: budget(7, vu: "tom"), f: .systemLarge) }
        case 136:
            // des francs CFA, le 1er du mois, un petit iPhone, et l'écran verrouillé
            Cadre(f: .systemMedium) { VueBudget(e: budget(4) { $0.etat = enFrancs($0.etat!) }, f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudget(e: budget(4) { $0.etat = enFrancs($0.etat!) }, f: .systemSmall) }
                VueBudget(e: budget(7, vu: "poche"), f: .systemSmall).frame(width: 148, height: 148).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            }
            VueBudget(e: budget(7), f: .systemMedium).frame(width: 321, height: 148).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            HStack(spacing: 24) {
                Cadre(f: .accessoryCircular) { VueBudget(e: budget(1), f: .accessoryCircular) }
                Cadre(f: .accessoryRectangular) { VueBudget(e: budget(1), f: .accessoryRectangular) }
            }
            .padding(16).background(RoundedRectangle(cornerRadius: 26, style: .continuous).fill(Color(hex: 0x3B2C6E)))
        case 137:
            VueBudget(e: budget(7, vu: "travaux"), f: .systemLarge).frame(width: 321, height: 324).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            Cadre(f: .systemLarge) { VueBudget(e: budget(4) { $0.etat = enFrancs($0.etat!) }, f: .systemLarge) }
        case 138:
            // un clic plus loin : les démonstrations de l'appli
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudget(e: budget(4, vu: "maison"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudget(e: budget(4, vu: "ski"), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueBudget(e: budget(5), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudget(e: budget(5) { $0.page = 1 }, f: .systemMedium) }
        case 139:
            Cadre(f: .systemLarge) { VueBudget(e: budget(4), f: .systemLarge) }
            Cadre(f: .systemLarge) { VueBudget(e: budget(4, vu: "ski"), f: .systemLarge) }
        case 88:
            Cadre(f: .systemLarge) { VuePhoto(e: releve("Ton petit-déjeuner du jour", gens: 1), f: .systemLarge) }
            reduit(329, 345) { VuePhoto(e: releve("Un objet que tout le monde cherche toujours à la maison", gens: 3), f: .systemLarge) }
        // ───── Tous les états de « Photos et dessins » (Elisa, 26 déc. : « me montrer tous les états du widget ») ─────
        case 92:
            Cadre(f: .systemLarge) { VuePhoto(e: photo("exemple-1", aimee: false), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: photo("defi"), f: .systemLarge) }
        case 93:
            Cadre(f: .systemLarge) { VuePhoto(e: avec("papa", clin: true, photo("exemple-1", aimee: true)), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: avec("tous", photo("exemple-1", aimee: true)), f: .systemLarge) }
        case 94:
            Cadre(f: .systemLarge) { VuePhoto(e: releve("Ton petit-déjeuner du jour", gens: 1), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: avec("tous", releve("Ce que tu vois en levant les yeux, là, maintenant", gens: 2)), f: .systemLarge) }
        case 95:
            Cadre(f: .systemLarge) { VuePhoto(e: avec("tonton", aCinq), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: toutSeul(true), f: .systemLarge) }
        case 96:
            Cadre(f: .systemLarge) { VuePhoto(e: recue("On arrive dans dix minutes, mets la table !"), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: photo("exemple-4", aimee: true), f: .systemLarge) }
        case 97:
            Cadre(f: .systemLarge) { VuePhoto(e: sansPhoto, f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: { var x = sansPhoto; x.etat?.defi_fait = true; return x }(), f: .systemLarge) }
        case 98:
            Cadre(f: .systemLarge) { VuePhoto(e: coeurRate, f: .systemLarge) }
            reduit(329, 345) { VuePhoto(e: avec("lea", { var x = aCinq; x.etat?.defi_fait = false; x.local.photo = Local.Choix(id: "defi", le: x.date.timeIntervalSince1970); return x }()), f: .systemLarge) }
        case 99:
            Cadre(f: .systemLarge) { VuePhoto(e: pasBranche, f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: Entree(date: Date(), etat: nil), f: .systemLarge) }
        case 100:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("defi"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: auBout, f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-1", aimee: false), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-1", aimee: true), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-3", aimee: false), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: recue("On arrive dans dix minutes, mets la table !"), f: .systemSmall) }
            }
        case 101:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: recue(nil), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-4", aimee: true), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: { var x = toutSeul(true); x.local.photo = Local.Choix(id: "envoyer", le: x.date.timeIntervalSince1970); return x }(), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: coeurRate, f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: pasBranche, f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: Entree(date: Date(), etat: nil), f: .systemSmall) }
            }
        case 102:
            // la miniature du petit (Elisa, 26 déc. : « donner envie de la toucher »)
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-1", aimee: false), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: coin(photo("exemple-3", aimee: false), neuve: "exemple-2"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: coin(photo("exemple-3", aimee: false), fleche: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: coin(recue("On arrive !"), neuve: "exemple-1", fleche: true), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: uneSeule, f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: coin(photo("defi"), neuve: "exemple-4"), f: .systemSmall) }
            }
        case 103:
            HStack(spacing: 24) {
                VuePhoto(e: coin(photo("exemple-1"), fleche: true), f: .systemSmall).frame(width: 141, height: 141).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                VuePhoto(e: coin(photo("defi"), neuve: "exemple-4"), f: .systemSmall).frame(width: 141, height: 141).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: auBout, f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: coin(photo("exemple-1", aimee: true), fleche: true), f: .systemSmall) }
            }
        case 90:
            // choisir avec qui partager : le clin d'œil, puis Mochi rouvre l'œil
            Cadre(f: .systemLarge) { VuePhoto(e: avec("tous", clin: true, releve("Ce que tu vois en levant les yeux, là, maintenant")), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: avec("mamie", releve("Ton goûter du jour, avant de le manger", gens: 2)), f: .systemLarge) }
        case 150:
            // Le ciel suit le soleil (27 déc.) : matin, jour, crépuscule, nuit
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: vers(8), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: vers(12), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: vers(19), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: vers(22), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueMaison(e: vers(19), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: vers(22), f: .systemMedium) }
        case 151:
            // Le coucou : deux battements, de jour et de nuit, à cinq et à six
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: coucou(1, 12), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: coucou(2, 22, six: true), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueMaison(e: vers(12), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: coucou(1, 12), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: coucou(2, 22, six: true), f: .systemMedium) }
        case 152:
            // Le compagnon, au crépuscule et la nuit
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueCompagnon(e: vers(19), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueCompagnon(e: vers(22), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueCompagnon(e: vers(8), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueCompagnon(e: vers(22), f: .systemMedium) }
        case 91:
            reduit(329, 345) { VuePhoto(e: aCinq, f: .systemLarge) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: auBout, f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: photo("defi"), f: .systemSmall) }
            }
        case 89:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: releve("Ce que tu vois en levant les yeux, là, maintenant"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: recue("On arrive dans dix minutes, mets la table !"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: recue(nil), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-4", aimee: true), f: .systemSmall) }
            }
            Cadre(f: .systemLarge) { VuePhoto(e: recue("On arrive dans dix minutes, mets la table !"), f: .systemLarge) }
        case 86:
            // trois plannings, une longue phrase, et sur un iPhone SE
            Cadre(f: .systemMedium) {
                VueDeux(e: deux(fratrie: true, cycle: "bbaabbbaabbaaa") { x in
                    var lou = x.enfants[1]
                    lou.id = "exemple:ex-lou"
                    lou.a = "exemple:ex-lou"
                    lou.n = "Bébé Lou"
                    lou.rythme?.cycle = "aaaabbaaaaaaaa"
                    lou.demandes = [.init(genre: "echange", mien: false, prend: "2027-01-14")]
                    x.enfants.append(lou)
                }, f: .systemMedium)
            }
            Cadre(f: .systemMedium) {
                VueDeux(e: deux(5, chezMoi: false, fratrie: true) { x in
                    for i in x.enfants.indices {
                        x.enfants[i].autre = "Jean-Christophe"
                        x.enfants[i].rythme?.lieu = "maison"
                        x.enfants[i].rythme?.ou = "autre"
                        x.enfants[i].rythme?.adresse = "devant la gare de Corbeil"
                    }
                }, f: .systemMedium)
            }
            HStack(spacing: 24) {
                reduit(148, 148) { VueDeux(e: deux(1), f: .systemSmall) }
                reduit(148, 148) { VueDeux(e: deux(0, h: 8, fratrie: true), f: .systemSmall) }
            }
            reduit(322, 148) { VueDeux(e: deux(1), f: .systemMedium) }
        case 80:
            // sur un iPhone SE, et le widget pas encore réglé
            HStack(spacing: 24) {
                reduit(148, 148) { VueNuits(e: nuits(3), f: .systemSmall) }
                reduit(148, 148) { VueNuits(e: nuits(3, moiDabord: true), f: .systemSmall) }
            }
            reduit(322, 148) { VueNuits(e: nuits(3), f: .systemMedium) }
            reduit(322, 148) { VueNuits(e: nuits(3, repas: "biberon", jumeaux: true, notes: [(130, "biberon", nil)]), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: EntreeNuits(date: Date(), etat: NuitsEtat(moi: "m", bebes: [])), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: EntreeNuits(date: Date(), branche: false), f: .systemSmall) }
            }
        case 108:
            // Un titre long se lit en entier (26 déc.) : l'écran verrouillé, 28, 45 puis 80 lettres
            VueRdvVerrou(id: "e1", genre: "sortie", s: rdvLong("Marché de Noël de la Villette", "Marché de Noël de la Villette")).modifier(Bandeau())
            VueRdvVerrou(id: "e2", genre: "ecole", s: rdvLong("Réunion parents-professeurs de Tom au collège", "12 avenue du Général de Gaulle, 91100 Corbeil-Essonnes", min: 41, gens: ["exemple:ex-4", "exemple:ex-3"])).modifier(Bandeau())
            VueRdvVerrou(id: "e3", genre: "fete", s: rdvLong("Spectacle de fin d’année de la chorale et de l’orchestre du conservatoire de Paris", "Salle des fêtes", min: 200, apres: "billet", gens: ["exemple:ex-2", "exemple:ex-3", "exemple:ex-4"])).modifier(Bandeau())
            VueRdvVerrou(id: "e4", genre: "rdv", s: rdvLong("Kinésithérapeute de Mamie", "Cabinet du Dr Martin", min: -1)).modifier(Bandeau())
            VueRdvVerrou(id: "e5", genre: "rdv", s: rdv).modifier(Bandeau())
        case 109:
            // … dans l'île ouverte
            ileRdv("sortie", rdvLong("Marché de Noël de la Villette", "Marché de Noël de la Villette"))
            ileRdv("ecole", rdvLong("Réunion parents-professeurs de Tom au collège", "12 avenue du Général de Gaulle, 91100 Corbeil-Essonnes", min: 41, gens: ["exemple:ex-4", "exemple:ex-3"]))
            ileRdv("fete", rdvLong("Spectacle de fin d’année de la chorale et de l’orchestre du conservatoire de Paris", "Salle des fêtes", min: 200, apres: "billet", gens: ["exemple:ex-2", "exemple:ex-3", "exemple:ex-4"]))
            ileRdv("rdv", rdv)
        case 110:
            // … et dans les prochaines dates
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueDates(e: datesLongues(jour: true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueDates(e: datesLongues(jour: false), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueDates(e: datesLongues(jour: true), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDates(e: datesLongues(jour: false, 3), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueDates(e: datesLongues(jour: false, 2), f: .systemMedium) }
        case 111:
            // La pièce jointe par son vrai nom (Elisa, 26 déc. : « quand c'est pas un billet, c'est un fichier ou un truc comme ça »)
            VueRdvVerrou(id: "e1", genre: "sortie", s: rdvLong("Concert de Noël", "Salle Pleyel", apres: "billet", piece: "billet", gens: ["exemple:ex-3"])).modifier(Bandeau())
            VueRdvVerrou(id: "e2", genre: "ecole", s: rdvLong("Sortie au musée", nil, min: 38, apres: "billet", piece: "pdf", gens: ["exemple:ex-4"])).modifier(Bandeau())
            VueRdvVerrou(id: "e3", genre: "fete", s: rdvLong("Fête de l’école", nil, min: 74, apres: "billet", piece: "image")).modifier(Bandeau())
            VueRdvVerrou(id: "e4", genre: "vacances", s: rdvLong("Départ en vacances", nil, min: 95, apres: "billet", piece: "fichiers", gens: ["exemple:ex-2", "exemple:ex-3", "exemple:ex-4"])).modifier(Bandeau())
            VueRdvVerrou(id: "e5", genre: "rdv", s: rdvLong("Dentiste de Léa", "Cabinet du Dr Martin", min: 42, apres: "route", piece: "pdf", gens: ["exemple:ex-4"])).modifier(Bandeau())
            VueRdvVerrou(id: "e6", genre: "rdv", s: rdvLong("Dentiste de Léa", "Cabinet du Dr Martin", min: -1, apres: "route", piece: "pdf", gens: ["exemple:ex-4"]), passe: true).modifier(Bandeau())
        case 112:
            // … et dans l'île ouverte
            ileRdv("ecole", rdvLong("Sortie au musée", nil, min: 38, apres: "billet", piece: "pdf", gens: ["exemple:ex-4"]))
            ileRdv("vacances", rdvLong("Départ en vacances", nil, min: 95, apres: "billet", piece: "fichiers", gens: ["exemple:ex-2", "exemple:ex-3", "exemple:ex-4"]))
            ileRdv("ecole", rdvLong("Réunion parents-professeurs de Tom au collège", nil, min: 41, apres: "billet", piece: "image", gens: ["exemple:ex-4", "exemple:ex-3"]))
        case 170:
            Cadre(f: .systemMedium) { VueAFaire(e: dixHuit, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: tourne(dixHuit, "liste-taches", 1), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: tourne(dixHuit, "liste-taches", 4), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: e, f: .systemMedium) }
        case 171:
            Cadre(f: .systemMedium) { VueSondage(e: sondageA(5), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueSondage(e: sondageA(5, 1), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueSondage(e: sondageA(6, 1, moi: 4), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueSondage(e: sondageA(4), f: .systemMedium) }
        case 172:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudgetMochi(e: unBudget(nil), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudgetMochi(e: unBudget("ski"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudgetMochi(e: unBudget("noel"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudgetMochi(e: unBudget("poche"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudgetMochi(e: unBudget("tom"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMois(e: unBudget("ski"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMois(e: unBudget("noel"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMois(e: unBudget("poche"), f: .systemSmall) }
            }
        case 173:
            Cadre(f: .systemMedium) { VueMois(e: unBudget(nil), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMois(e: unBudget("ski"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMois(e: unBudget("poche"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMois(e: unBudget("rentree"), f: .systemMedium) }
        case 174:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: maisonA(1), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: maisonA(3), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: maisonA(4), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: maisonA(5), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: maisonA(6, "chalet"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: dix, f: .systemSmall) }
            }
        case 200:
            // le temps que nos widgets se chargent, juste après une mise à jour (29 déc.)
            Cadre(f: .systemMedium) { EnAttente(f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { EnAttente(f: .systemSmall) }
                Cadre(f: .accessoryCircular) { EnAttente(f: .accessoryCircular) }
            }
        case 201:
            // un anniversaire dans la maison (30 déc.)
            Cadre(f: .systemMedium) { VueMaison(e: saison("anniversaire-noel", 4), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: saison("anniversaire-noel", 6, "maison", 23), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: saison("anniversaire-noel", 3), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: saison("anniversaire-noel", 4), f: .systemSmall) }
            }
        case 202:
            // un anniversaire dans la maison (30 déc.)
            Cadre(f: .systemMedium) { VueMaison(e: saison("anniversaire-jardin", 4), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: saison("anniversaire-jardin", 6, "maison", 15), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMaison(e: saison("anniversaire-jardin", 3), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMaison(e: saison("anniversaire-jardin", 4), f: .systemSmall) }
            }
        case 203:
            // « Qui veille cette nuit ? » (31 déc.) : mamie toute la nuit, le soir puis la nuit ; mamie puis moi
            Cadre(f: .systemMedium) { VueNuits(e: aPart(17, ["nom:Mamie", "nom:Mamie"]), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueNuits(e: aPart(23, ["nom:Mamie", "exemple:ex-1"]), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: aPart(17, ["nom:Mamie", "nom:Mamie"]), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: aPart(23, ["nom:Mamie", "nom:Mamie"]), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueNuits(e: aPart(17, ["nom:Tata Lili", "exemple:ex-1"]), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueNuits(e: aPart(23, ["exemple:ex-1", "nom:Mamie"]), f: .systemSmall) }
            }
        case 179:
            Cadre(f: .systemMedium) { VueMaison(e: maisonA(2), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: maisonA(4, "appartement"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: maisonA(5), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMaison(e: dix, f: .systemMedium) }
        case 176: quatre([("noel", 4, "maison", 11), ("nouvel-an", 4, "maison", 22), ("hiver", 6, "chalet", 8), ("amour", 3, "appartement", 11)])
        case 177: quatre([("paques", 4, "maison", 11), ("cerisiers", 5, "maison", 19), ("jardin", 2, "chalet", 11), ("ete", 4, "maison", 11)])
        case 180: quatre([("bal", 4, "maison", 22), ("plage", 4, "maison", 11), ("rentree", 3, "maison", 8), ("automne", 4, "maison", 11)])
        case 181: quatre([("halloween", 4, "maison", 22), ("foret", 4, "appartement", 11), ("noel", 6, "maison", 22), ("cerisiers", 1, "maison", 11)])
        case 182:
            ForEach([["noel", "amour"], ["cerisiers", "plage"], ["halloween", "automne"]], id: \.self) { l in
                HStack(spacing: 24) { ForEach(l, id: \.self) { d in Cadre(f: .systemSmall) { VueMaison(e: saison(d, d == "amour" ? 2 : d == "plage" ? 1 : d == "automne" ? 5 : 3), f: .systemSmall) } } }
            }
        case 178:
            // les plus petits iPhone : tout tient aussi
            HStack(spacing: 24) {
                reduit(148, 148) { VueMaison(e: saison("noel", 6), f: .systemSmall) }
                reduit(148, 148) { VueBudgetMochi(e: unBudget("poche"), f: .systemSmall) }
            }
            reduit(321, 148) { VueMaison(e: saison("noel", 6), f: .systemMedium) }
            reduit(321, 148) { VueAFaire(e: dixHuit, f: .systemMedium) }
            reduit(321, 148) { VueSondage(e: sondageA(5), f: .systemMedium) }
            reduit(321, 148) { VueSondage(e: sondageA(4), f: .systemMedium) }
        case 160:
            // Le mois de la maison (Elisa, 27 déc. : « Parfait les 4 »)
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMois(e: duMois(), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudgetMochi(e: duMois(), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueMois(e: duMois(), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudgetNoter(e: duMois(note: true), f: .systemMedium) }
        case 161:
            // … le niveau : le 1er, le 10, presque rien, au-delà, le dernier jour, sans budget fixé, d'autres monnaies
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMois(e: duMois(1, reste: 180000), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMois(e: duMois(10, reste: 124500), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMois(e: duMois(27, reste: 21000), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMois(e: duMois(24, reste: -4200), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMois(e: duMois(31, reste: 4300), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMois(e: duMois(donne: nil), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMois(e: duMois(9, reste: 31250000, donne: 60000000, devise: "XOF"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMois(e: duMois(20, reste: 38000, devise: "GBP"), f: .systemSmall) }
            }
        case 162:
            // … Mochi, et quand il n'y a rien à compter ; le mois d'après, il repart tout seul
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudgetMochi(e: duMois(27, reste: 16200, moment: "doucement"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudgetMochi(e: duMois(24, reste: -4200, moment: "depasse", mois: 8), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudgetMochi(e: duMois(donne: nil), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMois(e: duMois { $0.etat?.budgets = [] }, f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMois(e: duMois { $0.etat?.budgets = []; $0.mois?.ouvert = false }, f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMois(e: duMois(31, reste: -4200) { $0.date = $0.date.addingTimeInterval(86400) }, f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueMois(e: duMois { $0.etat?.budgets = [] }, f: .systemMedium) }
        case 163:
            // … où va l'argent : au-delà, rien de noté, sans budget fixé, en francs CFA
            Cadre(f: .systemMedium) { VueMois(e: duMois(24, reste: -4200, parts: [("logement", 78000), ("courses", 61240), ("transports", 23800), ("sante", 12100)]), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMois(e: duMois(1, reste: 180000, parts: []), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMois(e: duMois(31, donne: nil, parts: [("courses", 21400), ("cadeaux", 9600)]), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMois(e: duMois(9, reste: 31250000, donne: 60000000, devise: "XOF", parts: [("logement", 15000000), ("courses", 9250000), ("transports", 3000000), ("autres", 1500000)]), f: .systemMedium) }
        case 164:
            // … noter : aucune habitude, une, un raté, des noms longs
            Cadre(f: .systemMedium) { VueBudgetNoter(e: duMois { $0.mois?.habitudes = [] }, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudgetNoter(e: duMois { $0.mois?.habitudes = [.init(ou: "Pharmacie du Marché", t: 1249, k: "sante")] }, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudgetNoter(e: duMois(rate: true), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudgetNoter(e: duMois(devise: "XOF", note: true) { $0.mois?.habitudes = [.init(ou: "Boulangerie Patisserie du Vieux Moulin", t: 125000, k: "courses"), .init(ou: "Station du rond-point", t: 1500000, k: "transports"), .init(ou: "Cantine de Tom et Léa", t: 2500000, k: "enfants")] }, f: .systemMedium) }
        case 190:
            chez(Self.martin, .systemMedium) { VueAFaire(e: trois([("Sortir les poubelles", "papa"), ("Ranger la chambre", "tom"), ("Acheter du pain", nil)]), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueAFaire(e: trois([("Descendre les cartons", "moi"), ("Arroser les plantes", "mamie"), ("Changer l’ampoule", nil)]), f: .systemMedium) }
            HStack(spacing: 24) {
                chez(Self.martin, .systemSmall) { VueDates(e: dans(2, "Anniversaire de Léa", "anniversaire"), f: .systemSmall) }
                chez(Self.mamie, .systemSmall) { VueDates(e: dans(4, "Déjeuner en famille", "repas"), f: .systemSmall) }
            }
        case 191:
            chez(Self.mamie, .systemMedium) { VueDates(e: .exemple(), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueSondage(e: .exemple(), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueRepas(e: .exemple(), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueHumeur(e: .exemple(), f: .systemMedium) }
        case 192:
            HStack(spacing: 24) {
                chez(Self.mamie, .systemSmall) { VueHumeur(e: .exemple(), f: .systemSmall) }
                chez(Self.mamie, .systemSmall) { VueCompagnon(e: .exemple(), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                chez(Self.mamie, .systemSmall) { VueGestes(e: geste("calin", de: "mamie"), f: .systemSmall) }
                chez(Self.mamie, .systemSmall) { VueGestes(e: aucunGeste("calin"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                chez(Self.mamie, .systemSmall) { VuePhoto(e: photo("exemple-1", aimee: false), f: .systemSmall) }
                chez(Self.mamie, .systemSmall) { VuePhoto(e: photo("defi", aimee: false), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                chez(Self.mamie, .systemSmall) { VueMaison(e: chezMamie(vers(11)), f: .systemSmall) }
                chez(Self.mamie, .systemSmall) { VuePhoto(e: photo("exemple-4", aimee: false), f: .systemSmall) }
            }
        case 193:
            chez(Self.mamie, .systemMedium) { VueFamille(e: chezMamie(.exemple()), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueMaison(e: chezMamie(vers(11)), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueCompagnon(e: .exemple(), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueGestes(e: geste("calin", de: "mamie", autres: 1), f: .systemMedium) }
        case 194:
            HStack(spacing: 24) {
                chez(Self.mamie, .systemSmall) { VueMois(e: duMois(4, reste: 162000), f: .systemSmall) }
                chez(Self.mamie, .systemSmall) { VueBudgetMochi(e: duMois(), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                chez(Self.mamie, .systemSmall) { VueBudget(e: .exemple(), f: .systemSmall) }
                chez(Self.martin, .systemSmall) { VueBudget(e: .exemple(), f: .systemSmall) }
            }
            chez(Self.mamie, .systemMedium) { VueMois(e: duMois(9, reste: 82400), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueBudgetNoter(e: duMois(), f: .systemMedium) }
        case 195:
            chez(Self.mamie, .systemLarge) { VuePhoto(e: photo("exemple-1", aimee: false), f: .systemLarge) }
            chez(Self.mamie, .systemLarge) { VueRepas(e: semainePleine, f: .systemLarge) }
        case 196:
            // un nom très long : jamais coupé, la petite maison reste
            chez(Self.longue, .systemMedium) { VueAFaire(e: .exemple(), f: .systemMedium) }
            chez(Self.longue, .systemMedium) { VueRepas(e: .exemple(), f: .systemMedium) }
            HStack(spacing: 24) {
                chez(Self.longue, .systemSmall) { VueDates(e: dans(12, "Visite de l’appartement de Tonton Karim", "rdv"), f: .systemSmall) }
                chez(Self.longue, .systemSmall) { VueHumeur(e: .exemple(), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                chez(Self.longue, .systemSmall) { VueMois(e: duMois(4, reste: 162000), f: .systemSmall) }
                chez(Self.longue, .systemSmall) { VueBudgetMochi(e: duMois(), f: .systemSmall) }
            }
        case 197:
            HStack(spacing: 24) {
                chez(Self.mamie, .systemSmall) { VueDates(e: dans(0, "Repas chez Mamie", "repas"), f: .systemSmall) }
                chez(Self.mamie, .systemSmall) { VueDates(e: aujourdhui(visioDabord: true), f: .systemSmall) }
            }
            chez(Self.mamie, .systemMedium) { VueDates(e: dans(5, "Anniversaire de Léa", "anniversaire"), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueBudget(e: .exemple(), f: .systemMedium) }
            chez(Self.mamie, .systemMedium) { VueGestes(e: aucunGeste("calin"), f: .systemMedium) }
        case 198:
            chez(Self.mamie, .systemLarge) { VueBudget(e: .exemple(), f: .systemLarge) }
            chez(Self.mamie, .systemLarge) { VueSondage(e: .exemple(), f: .systemLarge) }
        case 199:
            // L'iPhone posé en charge, avec deux maisons
            VStack(spacing: 18) {
                HStack(spacing: 18) { surNoir { VueDates(e: e, f: .systemSmall) }; surNoir { VueDates(e: aujourdhui(visioDabord: true), f: .systemSmall) } }
                HStack(spacing: 18) { surNoir { VueHumeur(e: e, f: .systemSmall) }; surNoir { VueGestes(e: aucunGeste("calin"), f: .systemSmall) } }
                HStack(spacing: 18) { surNoir { VueGestes(e: geste("calin", de: "mamie"), f: .systemSmall) }; surNoir { VueMois(e: duMois(4, reste: 162000), f: .systemSmall) } }
            }
            .padding(18).background(Color.black).environment(\.chez, Self.mamie)
        case 165:
            // Les démonstrations de « Mes widgets » (scripts/demo_widgets.py) : le niveau qui baisse, Mochi, et une dépense notée
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMois(e: duMois(4, reste: 162000), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueMois(e: duMois(), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueMois(e: duMois(27, reste: 16500), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudgetMochi(e: duMois(), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueBudgetNoter(e: duMois(), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueBudgetNoter(e: duMois(note: true), f: .systemMedium) }
        case 166:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueBudgetMochi(e: duMois(27, reste: 16200, moment: "doucement"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueBudgetMochi(e: duMois(), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueMois(e: duMois(9, reste: 82400, parts: [("logement", 78000), ("courses", 11200), ("enfants", 5400), ("sorties", 3000)]), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueMois(e: duMois(), f: .systemMedium) }
        case 170, 171:
            // L'iPhone posé en charge (StandBy, 28 déc.) : le petit widget sur du noir, sans son fond
            VStack(spacing: 18) {
                if page == 170 {
                    HStack(spacing: 18) { surNoir { VueDates(e: e, f: .systemSmall) }; surNoir { VueDates(e: rdvAuj, f: .systemSmall) } }
                    HStack(spacing: 18) { surNoir { VueGestes(e: geste("calin", de: "mamie"), f: .systemSmall) }; surNoir { VueGestes(e: sansGeste, f: .systemSmall) } }
                    HStack(spacing: 18) { surNoir { VueHumeur(e: e, f: .systemSmall) }; surNoir { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Maman"), f: .systemSmall) } }
                } else {
                    HStack(spacing: 18) { surNoir { VueMaison(e: vers(21), f: .systemSmall) }; surNoir { VueCompagnon(e: vers(21), f: .systemSmall) } }
                    HStack(spacing: 18) { surNoir { VuePhoto(e: e, f: .systemSmall) }; surNoir { VueVide(e: Entree(date: Date(), etat: nil), f: .systemSmall, titre: "Mon humeur") } }
                    HStack(spacing: 18) { surNoir { VueGestes(e: geste("courage", de: "papa", autres: 2, n: 2), f: .systemSmall) }; surNoir { VueGestes(e: geste("mot", de: "tom", mot: "Je t’aime fort", n: 1), f: .systemSmall) } }
                }
            }
            .padding(18).background(Color.black)
        case 175:
            // Un rendez-vous et un repas passés (28 déc.) : à 9 h, puis le soir à 22 h 30, avec les mêmes données
            HStack(spacing: 24) { Cadre(f: .systemSmall) { VueDates(e: jourPasse(9), f: .systemSmall) }; Cadre(f: .systemSmall) { VueDates(e: jourPasse(22), f: .systemSmall) } }
            Cadre(f: .systemMedium) { VueRepas(e: jourPasse(9), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueRepas(e: jourPasse(22), f: .systemMedium) }
        case 11, 55:
            // L'île dynamique et l'écran verrouillé (25 déc.) : le rendez-vous et ses heures, à plat (la vraie île : ci/galerie/Ile)
            VueRdvVerrou(id: "e1", genre: "rdv", s: rdv).modifier(Bandeau())
            VueRdvVerrou(id: "e2", genre: "repas", s: diner).modifier(Bandeau())
            VueRdvVerrou(id: "e3", genre: "anniversaire", s: anniv, passe: true).modifier(Bandeau())
            // le cercle : deux heures, une heure vingt, une demi-heure (toujours sur deux heures, quel que soit le moment où il est apparu)
            ForEach([118.0, 80, 30], id: \.self) { min in
                let s = RendezVous.ContentState(titre: "Fête foraine", debut: Date().addingTimeInterval(min * 60 + 30), depuis: Date())
                ilot { RdvAnneau(genre: "sortie", s: s) } droite: { RdvCompte(debut: s.debut, taille: 14).foregroundStyle(Rdv.lilas) }
            }
            VStack(spacing: 4) {
                HStack {
                    RdvTuile(genre: "rdv", taille: 44)
                    Spacer()
                    RdvCompte(debut: rdv.debut, taille: 24).foregroundStyle(Rdv.lilas)
                }
                IleRdvBas(id: "e1", s: rdv)
            }
            .padding(.horizontal, 20).padding(.vertical, 14)
            .frame(width: 370)
            .background(RoundedRectangle(cornerRadius: 42, style: .continuous).fill(Color.black))
        case 56:
            // Un geste reçu : l'écran verrouillé, l'île réduite puis ouverte, et rendu
            VueGesteVerrou(g: enDirect("ex-2", "Mamie"), s: .init(k: "calin")).modifier(Bandeau())
            VueGesteVerrou(g: enDirect("ex-3", "Papa"), s: .init(k: "coeur")).modifier(Bandeau())
            ilot { TeteDirect(m: EnDirect.membre("exemple:ex-2", "Mamie"), taille: 23, bord: Geste.teinte("calin").bas, epais: 1.8).frame(width: 25, height: 25) } droite: { Art("geste-calin").frame(width: 25, height: 25) }
            ileOuverte { IleGeste(g: enDirect("ex-2", "Mamie"), s: .init(k: "calin")) }
            ileOuverte { IleGeste(g: enDirect("ex-4", "Léa"), s: .init(k: "bisou", rendu: "bisou")) }
        case 120:
            // Chaque geste a plusieurs scènes, qui passent chacune à leur tour (26 déc.) : les câlins, les bisous
            Cadre(f: .systemMedium) { VueGestes(e: geste("calin", de: "mamie"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("calin", de: "papa", n: 1), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("calin", de: "lea", n: 2), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("bisou", de: "papa"), f: .systemMedium) }
        case 121:
            Cadre(f: .systemMedium) { VueGestes(e: geste("bisou", de: "mamie", n: 1), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("coeur", de: "tom"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("coeur", de: "lea", n: 1), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("coeur", de: "mamie", n: 2), f: .systemMedium) }
        case 122:
            Cadre(f: .systemMedium) { VueGestes(e: geste("courage", de: "tom"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("courage", de: "lea", n: 1), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("courage", de: "papa", n: 2), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("mot", de: "tom", mot: "Tu rentres à quelle heure ?", n: 1), f: .systemMedium) }
        case 123:
            // … et en petit
            Cadre(f: .systemMedium) { VueGestes(e: geste("mot", de: "lea", mot: "Bonne journée, à ce soir !", n: 2), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("calin", de: "papa", n: 1), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: geste("bisou", de: "papa"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("coeur", de: "lea", n: 1), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: geste("courage", de: "papa", autres: 2, n: 2), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("mot", de: "tom", mot: "Je t’aime fort", n: 1), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: geste("mot", de: "lea", mot: "Bonne journée, à ce soir !", n: 2), f: .systemSmall) }
            }
        case 124:
            // Les mêmes, dans l'île ouverte
            ileOuverte { IleGeste(g: enDirect("ex-3", "Papa"), s: .init(k: "calin", s: 1)) }
            ileOuverte { IleGeste(g: enDirect("ex-4", "Léa"), s: .init(k: "calin", s: 2)) }
            ileOuverte { IleGeste(g: enDirect("ex-3", "Papa"), s: .init(k: "bisou", s: 0)) }
            ileOuverte { IleGeste(g: enDirect("ex-2", "Mamie"), s: .init(k: "bisou", s: 1)) }
            ileOuverte { IleGeste(g: enDirect("ex-4", "Léa"), s: .init(k: "coeur", s: 1)) }
        case 125:
            ileOuverte { IleGeste(g: enDirect("ex-4", "Léa"), s: .init(k: "courage", s: 1)) }
            ileOuverte { IleGeste(g: enDirect("ex-3", "Papa"), s: .init(k: "courage", s: 2)) }
            ileOuverte { IleGeste(g: enDirect("ex-5", "Tom"), s: .init(k: "mot", mot: "Tu rentres à quelle heure ?", s: 1)) }
            ileOuverte { IleGeste(g: enDirect("ex-4", "Léa"), s: .init(k: "mot", mot: "Bonne journée, à ce soir !", s: 2)) }
            ileOuverte { IleGeste(g: enDirect("ex-3", "Papa"), s: .init(k: "calin", rendu: "calin", rs: 1)) }
        case 126:
            // … et sur l'écran verrouillé
            VueGesteVerrou(g: enDirect("ex-3", "Papa"), s: .init(k: "calin", s: 1)).modifier(Bandeau())
            VueGesteVerrou(g: enDirect("ex-3", "Papa"), s: .init(k: "bisou", s: 0)).modifier(Bandeau())
            VueGesteVerrou(g: enDirect("ex-3", "Papa"), s: .init(k: "courage", s: 2)).modifier(Bandeau())
            VueGesteVerrou(g: enDirect("ex-4", "Léa"), s: .init(k: "mot", mot: "Bonne journée, à ce soir !", s: 2)).modifier(Bandeau())
            HStack(spacing: 14) {
                Cadre(f: .accessoryRectangular) { VueGestes(e: geste("calin", de: "papa", n: 1), f: .accessoryRectangular) }
                Cadre(f: .accessoryRectangular) { VueGestes(e: geste("coeur", de: "lea", n: 1), f: .accessoryRectangular) }
            }
        case 72:
            // les autres gestes, dans l'île ouverte
            ileOuverte { IleGeste(g: enDirect("ex-3", "Papa"), s: .init(k: "coeur")) }
            ileOuverte { IleGeste(g: enDirect("ex-5", "Tom"), s: .init(k: "courage")) }
            ileOuverte { IleGeste(g: enDirect("ex-2", "Mamie"), s: .init(k: "mot", mot: "Tu as oublié ton écharpe ici, je te la garde bien au chaud !")) }
            ileOuverte { IleGeste(g: enDirect("ex-2", "Mamie"), s: .init(k: "mot", mot: "On mange à 19 h 30 : MAMAN a fait un GRAND gâteau MAGNIFIQUE")) }
            ileOuverte { IleGeste(g: enDirect("ex-4", "Léa"), s: .init(k: "bisou", rate: true)) }
        case 49:
            // Le petit mot, jusqu'aux 60 caractères que l'appli laisse écrire (src/lib/petitMot.ts) : jamais coupé
            Cadre(f: .systemMedium) { VueGestes(e: geste("mot", de: "papa", mot: "Je pense à toi pour ton examen, ça va aller !"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("mot", de: "mamie", mot: "On mange à 19 h 30 : MAMAN a fait un GRAND gâteau MAGNIFIQUE"), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("mot", de: "tom", mot: "Je t’aime fort mon cœur"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: geste("mot", de: "papa", autres: 2, mot: "Je pense à toi pour ton examen, ça va aller !"), f: .systemSmall) }
            }
            HStack(spacing: 20) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("mot", de: "mamie", mot: "On mange à 19 h 30 : MAMAN a fait un GRAND gâteau MAGNIFIQUE"), f: .systemSmall) }
                VueGestes(e: geste("mot", de: "mamie", mot: "Tu as oublié ton écharpe ici, je te la garde bien au chaud !", nom: "Marie-Christine"), f: .systemSmall).frame(width: 141, height: 141).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            }
        case 50:
            // Câlins et bisous, en petit et en moyen (25 déc.)
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("calin", de: "mamie", autres: 2), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: geste("bisou", de: "lea"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("coeur", de: "papa"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: geste("courage", de: "tom"), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueGestes(e: geste("calin", de: "mamie", autres: 2), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("bisou", de: "lea"), f: .systemMedium) }
        case 51:
            Cadre(f: .systemMedium) { VueGestes(e: geste("coeur", de: "papa"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("courage", de: "tom"), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: geste("mot", de: "mamie", mot: "Tu as oublié ton écharpe ici, je te la garde bien au chaud !"), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("mot", de: "mamie", mot: "Tu as oublié ton écharpe ici, je te la garde bien au chaud !"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: rendu("calin", a: "papa", battement: 1), f: .systemSmall) }
            }
        case 52:
            // Rendu, puis « à qui fais-tu un câlin ? »
            Cadre(f: .systemMedium) { VueGestes(e: rendu("calin", a: "mamie", battement: 1), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: rendu("coeur", a: "lea", battement: 2), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: aucunGeste("calin"), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: rendu("bisou", a: "lea", battement: 3), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: aucunGeste("calin"), f: .systemSmall) }
            }
        case 53:
            // Photos et dessins : le défi, une photo pour moi, le bout de la pile ; en grand
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-1"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: photo("exemple-2"), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: photo("defi"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: photo("envoyer", fait: true), f: .systemSmall) }
            }
            Cadre(f: .systemLarge) { VuePhoto(e: photo("exemple-1"), f: .systemLarge) }
        case 54:
            // Le défi relevé ; pas encore de photo
            Cadre(f: .systemLarge) { VuePhoto(e: photo("exemple-2", fait: true), f: .systemLarge) }
            Cadre(f: .systemLarge) { VuePhoto(e: sansPhoto, f: .systemLarge) }
        case 59:
            // Une photo envoyée par un proche, sans un mot ; à toute la maison ; un prénom long
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VuePhoto(e: recue(nil), f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: recue("On arrive dans dix minutes, mets la table !", nom: "Tonton Jean-Baptiste"), f: .systemSmall) }
            }
            Cadre(f: .systemLarge) { VuePhoto(e: recue(nil, aTous: true), f: .systemLarge) }
            HStack(spacing: 20) {
                VuePhoto(e: recue("On arrive !"), f: .systemSmall).frame(width: 141, height: 141).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                Cadre(f: .systemSmall) { VuePhoto(e: recue("Coucou", aTous: true, nom: "Tonton Jean-Baptiste"), f: .systemSmall) }
            }
        case 57:
            // Les cas difficiles : un prénom long, une pose pas encore dessinée, seul, à deux ; le plus petit iPhone
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: geste("calin", de: "mamie", nom: "Marie-Christine"), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: geste("bisou", de: "tom"), f: .systemSmall) }
            }
            Cadre(f: .systemMedium) { VueGestes(e: geste("calin", de: "mamie", autres: 1, nom: "Marie-Christine"), f: .systemMedium) }
            HStack(spacing: 20) {
                VueGestes(e: geste("courage", de: "tom", nom: "Tata Bénédicte"), f: .systemSmall).frame(width: 141, height: 141).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                Cadre(f: .systemSmall) { VueGestes(e: seulChezSoi, f: .systemSmall) }
            }
            VueGestes(e: geste("mot", de: "mamie", mot: "Bisous !"), f: .systemMedium).frame(width: 292, height: 141).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: aDeuxGestes, f: .systemSmall) }
                Cadre(f: .systemSmall) { VuePhoto(e: sansPhoto, f: .systemSmall) }
            }
        case 155:
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueRepas(e: repasPetitJour(true, true), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueRepas(e: repasPetitJour(false, true), f: .systemSmall) }
            }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueRepas(e: repasPetitJour(false, false), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueRepas(e: repasPetitJour(true, true, tard: true), f: .systemSmall) }
            }
        case 154:
            // Un cas déséquilibré, dernière page, liste vide d'un côté et titres longs.
            Cadre(f: .systemMedium) { VueAFaire(e: mixteSepare(1, 23), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: mixteSepare(1, 23, page: 11), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueAFaire(e: mixteSepare(0, 3), f: .systemMedium) }
            reduit(321, 148) { VueAFaire(e: mixteSepare(4, 4), f: .systemMedium) }
        case 153:
            // Les invitations à la place des proches injoignables (Elisa, 29 déc.).
            Cadre(f: .systemMedium) { VueGestes(e: seulChezSoi, f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: invitationGestes(mixte: false), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueGestes(e: invitationGestes(mixte: true), f: .systemMedium) }
            HStack(spacing: 24) {
                Cadre(f: .systemSmall) { VueGestes(e: invitationGestes(mixte: false), f: .systemSmall) }
                Cadre(f: .systemSmall) { VueGestes(e: invitationGestes(mixte: true), f: .systemSmall) }
            }
            HStack(spacing: 14) {
                Cadre(f: .accessoryCircular) { VueGestes(e: seulChezSoi, f: .accessoryCircular) }
                Cadre(f: .accessoryRectangular) { VueGestes(e: invitationGestes(mixte: false), f: .accessoryRectangular) }
            }
        case 157:
            // « Qui veut quoi ? », plusieurs réponses par personne (Elisa, 2 janv.).
            Cadre(f: .systemMedium) { VueSondage(e: quiVeutQuoi(), f: .systemMedium) }
            Cadre(f: .systemLarge) { VueSondage(e: quiVeutQuoi(true), f: .systemLarge) }
        case 156:
            Cadre(f: .systemMedium) { VueSondage(e: sondageVotants(), f: .systemMedium) }
            Cadre(f: .systemMedium) { VueSondage(e: sondageVotants(true), f: .systemMedium) }
            HStack(spacing: 14) {
                Cadre(f: .accessoryCircular) { VueUrgences(e: EntreeUrgences(date: Date(), principal: "Maman"), f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueUrgences(e: EntreeUrgences(date: Date(), principal: nil), f: .accessoryCircular) }
            }
        case 58:
            // L'écran verrouillé
            Text("9:41").font(.system(size: 76, weight: .semibold, design: .rounded)).foregroundStyle(.white)
            HStack(spacing: 14) {
                Cadre(f: .accessoryRectangular) { VueGestes(e: geste("calin", de: "mamie"), f: .accessoryRectangular) }
                Cadre(f: .accessoryCircular) { VueGestes(e: geste("bisou", de: "lea"), f: .accessoryCircular) }
                Cadre(f: .accessoryCircular) { VueGestes(e: aucunGeste("calin"), f: .accessoryCircular) }
            }
            HStack(spacing: 14) {
                Cadre(f: .accessoryRectangular) { VueGestes(e: geste("mot", de: "mamie", mot: "Tu as oublié ton écharpe ici, je te la garde bien au chaud !"), f: .accessoryRectangular) }
                Cadre(f: .accessoryRectangular) { VueGestes(e: aucunGeste("calin"), f: .accessoryRectangular) }
            }
        default:
            Cadre(f: .systemMedium) { VueSondage(e: sixChoix, f: .systemMedium) }
            Cadre(f: .systemLarge) { VueFamille(e: toutCalme, f: .systemLarge) }
            Cadre(f: .systemMedium) { VueFamille(e: pasBranche, f: .systemMedium) }
        }
    }
}

extension Etat {
    /// Six à la maison, chacun dans un état différent : six humeurs (dont une pas encore donnée), des attentions de
    /// plusieurs, une tâche chacun, un sondage à six choix et six votes.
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
        x.compagnon = Compagnon(e: "renard", n: "Cannelle", a: 58, tenue: nil, friandises: 2)
        return x
    }
}
