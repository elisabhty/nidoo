import AppIntents
import SwiftUI
import WidgetKit

// Les widgets du budget (Elisa, 27 déc. : « Création de widget pour budget ? Propose 4 », puis « Parfait les 4 »).
//   · « Budget du mois » : en petit, le niveau (ce qu'il reste, et l'eau violette qui baisse jour après jour) ; en moyen, où va l'argent ;
//   · « Mochi et le budget » : comment ça se passe, sans un seul chiffre ;
//   · « Noter une dépense » : scanner un ticket, et ses dépenses habituelles d'un toucher.
// Jamais de rouge ni d'alarme : au-delà du budget, le widget le dit et c'est tout. Pas d'écran verrouillé, exprès ; en veille sur la table
// (StandBy), les montants laissent la place à Mochi. Ce qu'on garde : Partage/BudgetDirect.swift ; les montants : Partage/Monnaie.swift.

// ───────── Ce qu'on montre, jour après jour ─────────

struct EntreeBudget: TimelineEntry {
    var date: Date
    var etat: BudgetEtat?
    var note: BudgetMemoire.Note?
    var branche = true
    var rebrancher = false
}

struct FournisseurBudget: TimelineProvider {
    func placeholder(in context: Context) -> EntreeBudget { .exemple }

    func getSnapshot(in context: Context, completion: @escaping (EntreeBudget) -> Void) {
        if context.isPreview { return completion(.exemple) }
        Task { completion(await Self.lire()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<EntreeBudget>) -> Void) {
        Task { completion(Self.suite(await Self.lire())) }
    }

    private static func lire() async -> EntreeBudget {
        guard Partage.branche else { return EntreeBudget(date: Date(), branche: false) }
        if let refusee = Partage.reglages.string(forKey: "cle_refusee"), refusee == Partage.cle {
            return EntreeBudget(date: Date(), branche: false, rebrancher: true)
        }
        let etat = BudgetMemoire.age > 15 ? await BudgetMemoire.actualiser() : BudgetMemoire.etat
        return EntreeBudget(date: Date(), etat: etat, note: BudgetMemoire.note)
    }

    /// Il change tout seul : à minuit (un jour de moins, ou un mois tout neuf), et quand « Annuler » s'en va.
    static func suite(_ base: EntreeBudget) -> Timeline<EntreeBudget> {
        let cal = Calendar.current, ici = base.date, minuit = cal.startOfDay(for: ici)
        var instants = (1...3).compactMap { cal.date(byAdding: .day, value: $0, to: minuit)?.addingTimeInterval(1) }
        if let n = base.note, n.visible(ici) { instants.append(Date(timeIntervalSince1970: n.at + (n.rate ? BudgetMemoire.Note.dureeErreur : BudgetMemoire.Note.duree))) }
        let entrees = [base] + instants.filter { $0 > ici }.sorted().map { d in
            var e = base
            e.date = d
            return e
        }
        // (une dépense notée ici : l'appli le dit tout de suite ; par quelqu'un d'autre : on relit dans l'heure)
        return Timeline(entries: entrees, policy: .after(min(ici.addingTimeInterval(3600), instants.first ?? ici.addingTimeInterval(3600))))
    }
}

// ───────── Noter, annuler ─────────

struct NoterDepense: AppIntent {
    static var title: LocalizedStringResource = "Noter une dépense"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Où") var ou: String
    /// en centimes
    @Parameter(title: "Montant") var total: Int
    @Parameter(title: "Catégorie") var poste: String

    init() {}
    init(_ h: BudgetEtat.Habitude) {
        ou = h.ou
        total = h.t
        poste = h.k
    }

    func perform() async throws -> some IntentResult {
        let h = BudgetEtat.Habitude(ou: ou, t: total, k: poste)
        // touché deux fois de suite : une seule dépense
        if let n = BudgetMemoire.note, !n.rate, n.h == h, Date().timeIntervalSince1970 - n.at < 5 { return .result() }
        await BudgetMemoire.noter(h)
        redessiner()
        return .result()
    }
}

struct AnnulerDepense: AppIntent {
    static var title: LocalizedStringResource = "Annuler cette dépense"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Dépense") var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        await BudgetMemoire.annuler(id)
        redessiner()
        return .result()
    }
}

private func redessiner() { for k in BudgetMemoire.genres { WidgetCenter.shared.reloadTimelines(ofKind: k) } }

// ───────── Les couleurs, les images, les mots ─────────

enum Sous {
    static let niveau = LinearGradient(colors: [Color(hex: 0xFDFBFF), Color(hex: 0xF1EAFE)], startPoint: .topLeading, endPoint: .bottomTrailing)
    static let bien = Theme.degrade(0xF2FBF4, 0xCFEBD7)
    static let doucement = Theme.degrade(0xFFF6E4, 0xFBDDB4)
    static let noter = Theme.degrade(0xFBF8FF, 0xE4D8FB)
    static let blanc = Color.white.opacity(0.86)

    /// Les catégories de src/lib/budget.ts (POSTES) : leur nom et leur image.
    static let postes: [String: (nom: String, art: String)] = [
        "courses": ("Courses", "picto-courses"), "logement": ("Logement", "maison-maison"), "enfants": ("Enfants", "picto-activite"),
        "sorties": ("Sorties", "picto-sortie"), "transports": ("Transports", "picto-lieu"), "sante": ("Santé", "courses-pansements"),
        "cadeaux": ("Cadeaux", "picto-cadeau"), "autres": ("Autres", "picto-autre"),
    ]
    static func poste(_ k: String) -> (nom: String, art: String) { postes[k] ?? ("Autres", "picto-autre") }

    /// La boulangerie a sa baguette, la cantine son assiette ; sinon, l'image de la catégorie.
    static func image(_ h: BudgetEtat.Habitude) -> String {
        let n = h.ou.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil)
        if ["boulang", "baguette", "bakery", "panader", "padaria", "panific", "panett", "backer"].contains(where: { n.contains($0) }) { return "courses-baguette" }
        if ["cantine", "canteen", "school lunch", "comedor", "cantina", "almoco na escola", "mensa", "schulessen"].contains(where: { n.contains($0) }) { return "picto-repas" }
        return poste(h.k).art
    }

    /// « Budget de MOIS » : « Budget de décembre », « Budget d'août » ; dans une autre langue, « MOIS budget » : « December budget ».
    static func mois(_ phrase: String, _ d: Date) -> String {
        let m = Langue.date(d, "LLLL")
        let dit = Langue.francais && ["a", "o"].contains(m.prefix(1)) ? phrase.replacingOccurrences(of: "de MOIS", with: "d’MOIS") : Langue.tr(phrase)
        return dit.replacingOccurrences(of: "MOIS", with: m)
    }

    /// D'aujourd'hui à la fin du mois, aujourd'hui compris.
    static func jours(_ d: Date) -> Int {
        let c = Calendar.current
        return (c.range(of: .day, in: .month, for: d)?.count ?? 30) - c.component(.day, from: d) + 1
    }
}

// ───────── Les widgets ─────────

struct BudgetWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooBudget", provider: FournisseurBudget()) { e in
            Selon { f in VueBudget(e: e, f: f) }
        }
        .configurationDisplayName("Budget du mois")
        .description("Ce qu’il reste ce mois-ci, d’un coup d’œil. En moyen, où va l’argent. Seuls ceux qui voient le budget le voient ici.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

struct BudgetMochiWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooBudgetMochi", provider: FournisseurBudget()) { e in
            Selon { f in VueBudgetMochi(e: e, f: f) }
        }
        .configurationDisplayName("Mochi et le budget")
        .description("Mochi te dit comment se passe le mois, sans montrer un seul chiffre.")
        .supportedFamilies([.systemSmall])
        .contentMarginsDisabled()
    }
}

struct BudgetNoterWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooBudgetNoter", provider: FournisseurBudget()) { e in
            Selon { f in VueBudgetNoter(e: e, f: f) }
        }
        .configurationDisplayName("Noter une dépense")
        .description("Scanne un ticket, ou note tes dépenses habituelles d’un toucher.")
        .supportedFamilies([.systemMedium])
        .contentMarginsDisabled()
    }
}

/// Le widget d'un bord à l'autre ; `u` : sa taille, 1 sur un grand iPhone, 0,87 sur un petit.
private struct CadreBudget<C: View, F: View>: View {
    let f: WidgetFamily
    let lien: String
    let fond: F
    @ViewBuilder let contenu: (CGFloat) -> C

    var body: some View {
        GeometryReader { g in
            contenu(min(1.06, g.size.height / 170)).frame(width: g.size.width, height: g.size.height)
        }
        .fondPlein(f) { fond }
        .widgetURL(Partage.lien(lien))
    }
}

/// Rien à compter : pas encore de budget, un budget que je ne vois pas, ou un mois qui commence.
private struct InviteBudget: View {
    let e: EntreeBudget
    let f: WidgetFamily
    @Environment(\.showsWidgetContainerBackground) private var fondVisible

    var body: some View {
        let petit = f == .systemSmall, x = mots
        CadreBudget(f: f, lien: "budget", fond: Theme.lavande) { u in
            let mise = petit ? AnyLayout(VStackLayout(spacing: 7 * u)) : AnyLayout(HStackLayout(spacing: 16 * u))
            mise {
                Art("humeur-serein").frame(width: 78 * u, height: 78 * u)
                VStack(alignment: petit ? .center : .leading, spacing: 2 * u) {
                    Text(verbatim: x.0).font(rond((petit ? 15 : 18) * u)).foregroundStyle(fondVisible ? Theme.encre : .white).lineLimit(1)
                    Text(verbatim: x.1).font(rond((petit ? 12 : 13.5) * u, .semibold)).foregroundStyle(fondVisible ? Theme.brume : CouleurNuit.doux).lineLimit(2)
                }
                .minimumScaleFactor(0.75).multilineTextAlignment(petit ? .center : .leading)
            }
            .padding(.horizontal, (petit ? 12 : 20) * u)
        }
    }

    private var mots: (String, String) {
        guard let etat = e.etat else { return (Sous.mois("Budget de MOIS", e.date), Langue.tr("Pas de réseau pour l’instant")) }
        if !etat.ouvert { return (Sous.mois("Budget de MOIS", e.date), Langue.tr("Touche pour le commencer")) }
        if etat.budget == nil { return (Langue.tr("Ce budget est privé"), Langue.tr("Seuls certains proches le voient")) }
        if etat.nouveauMois(e.date) { return (Sous.mois("Budget de MOIS", e.date), Langue.tr("Un nouveau mois commence")) }
        return (Sous.mois("Budget de MOIS", e.date), Langue.tr("Touche pour te fixer un montant"))
    }
}

extension BudgetEtat {
    /// Ce qu'on a lu était du mois d'avant : ses montants ne valent plus rien.
    func nouveauMois(_ d: Date) -> Bool { jour.prefix(7) != BudgetMemoire.jour(d).prefix(7) }
}

// ───────── Budget du mois ─────────

struct VueBudget: View {
    let e: EntreeBudget
    let f: WidgetFamily
    @Environment(\.showsWidgetContainerBackground) private var fondVisible
    @Environment(\.widgetRenderingMode) private var rendu

    var body: some View {
        if !e.branche {
            VueVide(e: Entree(date: e.date, etat: nil, branche: false, rebrancher: e.rebrancher), f: f, titre: "Budget du mois")
        } else if let etat = e.etat, let b = etat.budget, !etat.nouveauMois(e.date) {
            if f == .systemSmall {
                // en veille sur la table, on voit de loin : Mochi, et aucun montant
                if fondVisible { niveau(b, etat.devise) } else { VueBudgetMochi(e: e, f: f) }
            } else {
                large(b, etat.devise)
            }
        } else {
            InviteBudget(e: e, f: f)
        }
    }

    // ── Le niveau ──

    private func niveau(_ b: BudgetEtat.Budget, _ devise: String?) -> some View {
        let part = b.repere.map { $0 > 0 ? max(0, min(1, Double(b.reste) / Double($0))) : 0 } ?? 0
        let plein = part >= 0.2, trop = b.repere != nil && b.reste < 0
        let titre = b.repere == nil ? "Dépensé" : trop ? "De plus que prévu" : "Il reste"
        let mot = b.repere == nil ? Langue.tr("Fixer un budget") : trop ? Langue.tr("Ça repart le 1er") : cadence(b, devise)
        // le haut de l'eau : juste sous le montant quand le mois commence, un fond de verre à la fin
        let y = plein ? 123 - 21 * pow((part - 0.2) / 0.8, 1.2) : 166 - 26 * part / 0.2
        return CadreBudget(f: f, lien: "budget", fond: Sous.niveau) { u in
            ZStack(alignment: .topLeading) {
                if b.repere == nil || trop {
                    // rien à remplir : Mochi, calme, tient compagnie au montant
                    Art("humeur-serein").frame(width: 54 * u, height: 54 * u).padding(.trailing, 14 * u).padding(.bottom, 7 * u)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
                } else {
                    vague(y - 15, 4, Color(hex: 0xC9B4F5, opacite: 0.55), 0.10, u)
                    vague(y - 8, -3, Color(hex: 0xA688EE, opacite: 0.62), 0.14, u)
                    Vague(y: y, d: 2, u: u).fill(rendu == .accented ? AnyShapeStyle(Color.white.opacity(0.24)) : AnyShapeStyle(LinearGradient(colors: [Color(hex: 0x8E6FF0), Color(hex: 0x7A58E2)], startPoint: UnitPoint(x: 0.5, y: 0.5), endPoint: .bottom)))
                }
                VStack(alignment: .leading, spacing: 1 * u) {
                    Text(titre).font(rond(14 * u, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.7)
                    Text(verbatim: Monnaie.prix(b.repere == nil ? b.total : abs(b.reste), devise)).font(rond(43 * u, .heavy)).tracking(-1.5 * u).foregroundStyle(Theme.encre)
                        .lineLimit(1).minimumScaleFactor(0.4).contentTransition(.numericText()).privacySensitive()
                    if !plein {
                        Text(verbatim: mot).font(rond(14 * u, b.repere == nil ? .bold : .semibold)).foregroundStyle(b.repere == nil ? Theme.violetFonce : Theme.brume)
                            .lineLimit(1).minimumScaleFactor(0.7).padding(.top, 2 * u).privacySensitive(!trop && b.repere != nil)
                    }
                }
                .padding(.leading, 17 * u).padding(.trailing, 12 * u).padding(.top, 14 * u)
                if plein {
                    Text(verbatim: mot).font(rond(14 * u)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.7).privacySensitive()
                        .padding(.leading, 17 * u).padding(.trailing, 12 * u).padding(.bottom, 14 * u)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: [Langue.tr(titre), Monnaie.prix(b.repere == nil ? b.total : abs(b.reste), devise) + ".", mot].joined(separator: " ")))
    }

    private func vague(_ y: Double, _ d: Double, _ c: Color, _ teinte: Double, _ u: CGFloat) -> some View {
        Vague(y: y, d: d, u: u).fill(rendu == .accented ? Color.white.opacity(teinte) : c)
    }

    /// « 280 € par semaine » ; le dernier jour, il n'y a plus rien à partager.
    private func cadence(_ b: BudgetEtat.Budget, _ devise: String?) -> String {
        let j = Sous.jours(e.date)
        if let r = b.rythme(j) {
            let p = Monnaie.prix(r.c, devise)
            return Langue.tr(r.semaine ? "\(p) par semaine" : "\(p) par jour")
        }
        return Langue.tr(j <= 1 ? "Dernier jour du mois" : "Encore \(j) jours")
    }

    // ── Où va l'argent ──

    private func large(_ b: BudgetEtat.Budget, _ devise: String?) -> some View {
        let trop = b.repere != nil && b.reste < 0, j = Sous.jours(e.date)
        let montant = Monnaie.prix(b.repere == nil ? b.total : abs(b.reste), devise)
        // (« 1 € reste », « 0 € restent »)
        let un = abs(b.repere == nil ? b.total : b.reste) < 150 && abs(b.repere == nil ? b.total : b.reste) >= 50
        let suite = trop ? Langue.tr("de plus que prévu") : Sous.mois(b.repere == nil ? (un ? "dépensé en MOIS" : "dépensés en MOIS") : un ? "reste en MOIS" : "restent en MOIS", e.date)
        let l = Array(b.postes.filter { $0.t > 0 }.prefix(4))
        return CadreBudget(f: f, lien: "budget", fond: Theme.aurore) { u in
            VStack(spacing: 0) {
                HStack(alignment: .firstTextBaseline, spacing: 7 * u) {
                    // (un très gros montant : tout se resserre un peu, rien ne finit par « … »)
                    ViewThatFits(in: .horizontal) {
                        ForEach([1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.5], id: \.self) { (k: CGFloat) in dit(montant, suite, k * u) }
                    }
                    .layoutPriority(1)
                    Spacer(minLength: 4 * u)
                    Text(j == 1 ? "1 jour" : "\(j) jours").font(rond(12.5 * u)).foregroundStyle(Theme.encre).lineLimit(1).fixedSize()
                        .padding(.horizontal, 10 * u).padding(.vertical, 4 * u).socle(RoundedRectangle(cornerRadius: 12 * u, style: .continuous), Sous.blanc)
                        .alignmentGuide(.firstTextBaseline) { $0[.firstTextBaseline] + 3 * u }
                }
                .frame(height: 31 * u)
                if b.repere != nil {
                    Jauge(part: b.part, couleur: Color(hex: 0x9B7FEA), haut: 9 * u).padding(.top, 5 * u)
                }
                Spacer(minLength: 0)
                if l.isEmpty {
                    HStack(spacing: 10 * u) {
                        Art("humeur-serein").frame(width: 42 * u, height: 42 * u)
                        Text(verbatim: Sous.mois("Rien de noté en MOIS", e.date)).font(rond(14 * u, .semibold)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
                    }
                    .frame(maxWidth: .infinity).frame(height: 84 * u)
                    .socle(RoundedRectangle(cornerRadius: 17 * u, style: .continuous), Sous.blanc)
                    .padding(.horizontal, -4 * u)
                } else {
                    HStack(spacing: 7 * u) {
                        ForEach(l, id: \.k) { p in tuile(p, devise, u) }
                    }
                    .padding(.horizontal, -4 * u)
                }
            }
            .padding(.horizontal, 17 * u).padding(.top, 13 * u).padding(.bottom, 13 * u)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: (["\(montant) \(suite)"] + l.map { "\(Langue.tr(Sous.poste($0.k).nom)) \(Monnaie.prix($0.t, devise))" }).joined(separator: ". ")))
    }

    private func dit(_ montant: String, _ suite: String, _ u: CGFloat) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 7 * u) {
            Text(verbatim: montant).font(rond(27 * u, .heavy)).tracking(-0.9 * u).foregroundStyle(Theme.encre).contentTransition(.numericText()).privacySensitive()
            Text(verbatim: suite).font(rond(14 * min(1.06, max(u, 0.8)), .semibold)).foregroundStyle(Theme.brume)
        }
        .lineLimit(1).fixedSize()
    }

    private func tuile(_ p: BudgetEtat.Poste, _ devise: String?, _ u: CGFloat) -> some View {
        let x = Sous.poste(p.k)
        return VStack(spacing: 0) {
            Art(x.art).frame(width: 36 * u, height: 36 * u)
            Text(x.nom).font(rond(12 * u, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.7).padding(.top, 2 * u)
            Text(verbatim: Monnaie.court(p.t, devise)).font(rond(15.5 * u, .heavy)).tracking(-0.4 * u).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.6).contentTransition(.numericText()).privacySensitive()
        }
        .padding(.horizontal, 3 * u).padding(.top, 7 * u).padding(.bottom, 8 * u)
        .frame(maxWidth: .infinity)
        .socle(RoundedRectangle(cornerRadius: 17 * u, style: .continuous), Sous.blanc)
    }
}

/// Une vague, dessinée pour un widget de 170 ; elle glisse d'un niveau à l'autre quand on note une dépense.
private struct Vague: Shape {
    var y: Double
    let d: Double
    let u: CGFloat
    var animatableData: Double {
        get { y }
        set { y = newValue }
    }

    func path(in r: CGRect) -> Path {
        let k = r.width / 170
        func p(_ x: Double, _ h: Double) -> CGPoint { CGPoint(x: x * k, y: h * u) }
        var c = Path()
        c.move(to: p(-10, y))
        c.addCurve(to: p(85, y), control1: p(25, y - 9 - d), control2: p(50, y + 9))
        c.addCurve(to: p(182, y + d), control1: p(120, y - 9), control2: p(145, y - 9))
        c.addLine(to: CGPoint(x: r.maxX + 12, y: r.maxY + 10))
        c.addLine(to: CGPoint(x: -10, y: r.maxY + 10))
        c.closeSubpath()
        return c
    }
}

/// La barre du mois : ce qui est déjà dépensé.
private struct Jauge: View {
    let part: Double
    let couleur: Color
    let haut: CGFloat

    var body: some View {
        GeometryReader { g in
            Color.clear.frame(width: g.size.width, height: haut).socle(Capsule(), Sous.blanc)
                .overlay(alignment: .leading) {
                    // (un début de barre dès la première dépense)
                    if part > 0 { Capsule().fill(couleur).frame(width: max(haut, g.size.width * part), height: haut) }
                }
        }
        .frame(height: haut)
        .accessibilityHidden(true)
    }
}

// ───────── Mochi et le budget ─────────

struct VueBudgetMochi: View {
    let e: EntreeBudget
    let f: WidgetFamily
    @Environment(\.showsWidgetContainerBackground) private var fondVisible

    var body: some View {
        if !e.branche {
            VueVide(e: Entree(date: e.date, etat: nil, branche: false, rebrancher: e.rebrancher), f: f, titre: "Mochi et le budget")
        } else if let etat = e.etat, let b = etat.budget, b.repere != nil, !etat.nouveauMois(e.date) {
            let bien = b.moment == "bien"
            let titre = bien ? "Tout va bien" : b.moment == "depasse" ? "Ça repart le 1er" : "On y va doucement"
            CadreBudget(f: f, lien: "budget", fond: bien ? Sous.bien : Sous.doucement) { u in
                VStack(spacing: 0) {
                    Art(bien ? "humeur-heureux" : "humeur-serein").frame(width: 86 * u, height: 86 * u)
                    Text(titre).font(rond(15.5 * u)).tracking(-0.35 * u).foregroundStyle(fondVisible ? Theme.encre : .white).lineLimit(1).minimumScaleFactor(0.75).padding(.top, 2 * u)
                    Text(verbatim: Sous.mois("Budget de MOIS", e.date)).font(rond(12.5 * u, .semibold)).foregroundStyle(fondVisible ? Theme.brume : CouleurNuit.doux).lineLimit(1).minimumScaleFactor(0.75).padding(.top, 1 * u)
                    Spacer(minLength: 0)
                    Jauge(part: b.part, couleur: Color(hex: bien ? 0x4FAE74 : 0xF0A04B), haut: 8 * u).padding(.horizontal, 10 * u)
                }
                .padding(.horizontal, 12 * u).padding(.top, 11 * u).padding(.bottom, 14 * u)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: "\(Sous.mois("Budget de MOIS", e.date)). \(Langue.tr(titre))"))
        } else {
            InviteBudget(e: e, f: f)
        }
    }
}

// ───────── Noter une dépense ─────────

struct VueBudgetNoter: View {
    let e: EntreeBudget
    let f: WidgetFamily
    @Environment(\.widgetRenderingMode) private var rendu

    /// Celle qu'on vient de noter, tant qu'on peut l'annuler.
    private var note: BudgetMemoire.Note? { e.note.flatMap { $0.visible(e.date) ? $0 : nil } }

    private var habitudes: [BudgetEtat.Habitude] {
        var l = Array((e.etat?.habitudes ?? []).prefix(3))
        // (elle vient de changer de place dans mes habitudes : « Annuler » reste sous le doigt)
        if let n = note, !l.contains(n.h) { l = [n.h] + l.prefix(2) }
        return l
    }

    var body: some View {
        if !e.branche {
            VueVide(e: Entree(date: e.date, etat: nil, branche: false, rebrancher: e.rebrancher), f: f, titre: "Noter une dépense")
        } else {
            let l = habitudes
            CadreBudget(f: f, lien: "budget", fond: Sous.noter) { u in
                HStack(spacing: 9 * u) {
                    Link(destination: Partage.lien("budget/ticket")) {
                        VStack(spacing: 9 * u) {
                            Image(systemName: "camera").font(.system(size: 31 * u, weight: .medium))
                            Text("Scanner un\u{00A0}ticket").font(rond(14.5 * u)).multilineTextAlignment(.center).lineLimit(3).minimumScaleFactor(0.75)
                        }
                        .foregroundStyle(.white)
                        .padding(.horizontal, 6 * u)
                        .frame(width: 97 * u).frame(maxHeight: .infinity)
                        .socle(RoundedRectangle(cornerRadius: 19 * u, style: .continuous), Color(hex: 0x6B45CF), ombre: Color(hex: 0x6441C8, opacite: 0.28), flou: 6, y: 4)
                    }
                    VStack(spacing: 6 * u) {
                        ForEach(l, id: \.self) { h in habitude(h, u) }
                        if l.count < 3 { raccourci("À la main", "budget/main", "square.and.pencil", u) }
                        if l.count < 2 { raccourci("Voir le budget", "budget", "chart.pie", u) }
                        if l.isEmpty {
                            Text("Tes habitudes viendront ici").font(rond(12.5 * u, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.75).frame(maxWidth: .infinity, maxHeight: .infinity)
                        }
                    }
                }
                .padding(13 * u)
            }
        }
    }

    private func ligne<D: View>(_ u: CGFloat, _ image: some View, _ nom: Text, @ViewBuilder _ droite: () -> D) -> some View {
        HStack(spacing: 8 * u) {
            image.frame(width: 30 * u, height: 30 * u)
            // (« Pharmacie du Marché » : sur deux lignes, plutôt que « Pharmacie… »)
            ViewThatFits(in: .horizontal) {
                nom.font(rond(14 * u, .semibold)).lineLimit(1).fixedSize()
                nom.font(rond(12.5 * u, .semibold)).lineLimit(2).minimumScaleFactor(0.85)
            }
            .foregroundStyle(Theme.encre).frame(maxWidth: .infinity, alignment: .leading)
            droite()
        }
        .padding(.leading, 7 * u).padding(.trailing, 8 * u)
        .frame(maxHeight: .infinity)
        .socle(RoundedRectangle(cornerRadius: 15 * u, style: .continuous), Color.white.opacity(0.88))
        .contentShape(Rectangle())
    }

    private func pastille(_ symbole: String, _ encre: Color, _ fond: Color, _ u: CGFloat) -> some View {
        Image(systemName: symbole).font(.system(size: 13 * u, weight: .heavy)).foregroundStyle(rendu == .accented ? .white : encre)
            .frame(width: 28 * u, height: 28 * u).socle(Circle(), fond)
    }

    @ViewBuilder private func habitude(_ h: BudgetEtat.Habitude, _ u: CGFloat) -> some View {
        let prix = Monnaie.court(h.t, e.etat?.devise, exact: true), nom = Text(verbatim: h.ou)
        if let n = note, n.h == h, !n.rate {
            Button(intent: AnnulerDepense(id: n.id)) {
                ligne(u, Art(Sous.image(h)), nom) {
                    Text(verbatim: Langue.francais ? "Annuler" : Langue.tr("Défaire")).font(rond(13 * u)).foregroundStyle(Theme.violetFonce).lineLimit(1).fixedSize()
                    pastille("checkmark", .white, Theme.vert, u)
                }
            }
            .buttonStyle(.plain)
            .accessibilityLabel(Text(verbatim: "\(h.ou) \(prix). \(Langue.tr("Noté. Annuler"))"))
        } else {
            let rate = note?.h == h
            Button(intent: NoterDepense(h)) {
                ligne(u, Art(Sous.image(h)), rate ? Text("Pas noté, réessaie") : nom) {
                    if !rate {
                        Text(verbatim: prix).font(rond(14 * u)).foregroundStyle(Theme.encre).lineLimit(1).fixedSize().privacySensitive()
                    }
                    pastille("plus", Theme.violetFonce, Color(hex: 0xEDE5FD), u)
                }
            }
            .buttonStyle(.plain)
            .accessibilityLabel(Text(verbatim: "\(Langue.tr("Noter une dépense")), \(h.ou), \(prix)"))
        }
    }

    private func raccourci(_ nom: String, _ chemin: String, _ symbole: String, _ u: CGFloat) -> some View {
        Link(destination: Partage.lien(chemin)) {
            ligne(u, Image(systemName: symbole).font(.system(size: 18 * u, weight: .semibold)).foregroundStyle(Theme.violet), Text(nom)) {
                Image(systemName: "chevron.right").font(.system(size: 12 * u, weight: .bold)).foregroundStyle(Theme.brume.opacity(0.7)).frame(width: 28 * u, height: 28 * u)
            }
        }
    }
}

// ───────── La famille d'exemple ─────────

extension BudgetEtat {
    static func exemple(_ d: Date, reste: Int = 64000, repere: Int? = 180000, moment: String? = nil, devise: String? = "EUR",
                        postes: [(String, Int)] = [("logement", 78000), ("courses", 21400), ("enfants", 9600), ("sorties", 7000)],
                        habitudes: [Habitude] = [Habitude(ou: Langue.tr("Boulangerie"), t: 340, k: "courses"), Habitude(ou: Langue.tr("Cantine"), t: 1800, k: "enfants"), Habitude(ou: Langue.tr("Essence"), t: 4500, k: "transports")]) -> BudgetEtat {
        BudgetEtat(jour: BudgetMemoire.jour(d), devise: devise, ouvert: true,
                   budget: Budget(repere: repere, total: (repere ?? 0) - (repere == nil ? -116000 : reste), moment: repere == nil ? nil : moment ?? (reste < 0 ? "depasse" : "bien"), postes: postes.map { Poste(k: $0.0, t: $0.1) }),
                   habitudes: habitudes)
    }
}

extension EntreeBudget {
    /// Dans la galerie des widgets : le milieu du mois.
    static var exemple: EntreeBudget {
        let c = Calendar.current, d = c.date(bySetting: .day, value: 16, of: c.dateInterval(of: .month, for: Date())?.start ?? Date()) ?? Date()
        return EntreeBudget(date: d, etat: .exemple(d))
    }
}
