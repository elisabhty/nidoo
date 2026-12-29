import AppIntents
import SwiftUI
import WidgetKit

// Le mois de la maison, sur l'écran d'accueil (Elisa, 27 déc. : « Création de widget pour budget ? Propose 4 », puis « Parfait les 4 »), à
// côté du widget « Budget » (VuesBudget.swift), qui montre tous les budgets et leurs flèches :
//   · « Budget du mois » : en petit, le niveau (ce qu'il reste, et l'eau violette qui baisse jour après jour) ; en moyen, où va l'argent ;
//   · « Mochi et le budget » : comment ça se passe, sans un seul chiffre ;
//   · « Noter une dépense » : scanner un ticket, et ses dépenses habituelles d'un toucher.
// Jamais de rouge ni d'alarme : au-delà du budget, le widget le dit et c'est tout. Pas d'écran verrouillé, exprès ; en veille sur la table
// (StandBy), les montants laissent la place à Mochi. Les montants sont ceux de BudgetRegles.swift, les mêmes que le widget « Budget » et la
// page ; le reste : Partage/MoisDirect.swift.

// ───────── Ce qu'on montre, jour après jour ─────────

struct EntreeMois: EntreeChez {
    var date: Date
    var chez = Chez()
    var etat: BudgetEtat?
    var mois: MoisEtat?
    var note: MoisMemoire.Note?
    var branche = true
    var rebrancher = false

    /// celui qu'on a choisi dans les réglages du widget (rien : la maison)
    var choisi: String?

    /// Le budget de ce widget, vu ce jour-là : le 1er à minuit, il repart tout seul. Celui qu'on a choisi (Elisa, 28 déc. : « pouvoir
    /// choisir le budget, car on peut en avoir plusieurs »), sinon celui de la maison. nil : je ne le vois pas, ou il n'y en a pas.
    var vu: VuBudget? {
        guard let etat else { return nil }
        let l = BudgetRegles.vus(etat, date)
        return l.first { $0.b.id == choisi } ?? l.first { $0.b.id == "maison" }
    }
    var mots: MotsBudget { MotsBudget(devise: etat?.devise ?? "EUR") }

    /// « bien » ou « doucement » ; ce que la base a dit vaut pour le mois où on l'a lu.
    func bien(_ v: VuBudget) -> Bool {
        // (elle ne parle que du mois de la maison)
        guard v.deLaMaison, let m = mois, let mot = m.moment, m.jour.hasPrefix(BudgetRegles.cle(v.jour)) else { return !v.trop && v.part < 0.9 }
        return !v.trop && mot != "doucement"
    }
}

extension VuBudget {
    var deLaMaison: Bool { b.id == "maison" }
}

struct ChoixUnBudget: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Choisir le budget"
    static var description = IntentDescription("Le budget que ce widget montre. Sans choix, celui de la maison.")

    @Parameter(title: "Maison")
    var maison: MaisonChoisie?

    @Parameter(title: "Budget", optionsProvider: MesBudgets())
    var budget: BudgetChoisi?

    /// Les réglages s'ouvrent sur « La maison » : un simple « Budget » n'y disait pas ce que le widget montre.
    struct MesBudgets: DynamicOptionsProvider {
        /// la maison choisie juste au-dessus : ses budgets à elle
        @IntentParameterDependency<ChoixUnBudget>(\.$maison) private var choix

        func results() async throws -> [BudgetChoisi] { await QuelsBudgets.tous(choix?.maison.choisie) }
        func defaultResult() async -> BudgetChoisi? {
            let l = await QuelsBudgets.tous(choix?.maison.choisie)
            return l.first { $0.id == "maison" } ?? l.first
        }
    }
}

/// « Budget du mois » et « Mochi et le budget » : le budget choisi en restant appuyé sur le widget, « Modifier le widget ».
struct FournisseurUnBudget: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> EntreeMois { .exemple.enAttente() }

    func snapshot(for c: ChoixUnBudget, in context: Context) async -> EntreeMois {
        if context.isPreview { return .exemple }
        return await Maison.dans(c.maison?.choisie) {
            var e = await Self.lire(c)
            e.chez = .ici()
            return e
        }
    }

    func timeline(for c: ChoixUnBudget, in context: Context) async -> Timeline<EntreeMois> {
        await Maison.dans(c.maison?.choisie) {
            if c.maison?.choisie != nil { Maison.epingler() }
            return chezElle(FournisseurMois.suite(await Self.lire(c)))
        }
    }

    private static func lire(_ c: ChoixUnBudget) async -> EntreeMois {
        var e = await FournisseurMois.lire()
        e.choisi = c.budget?.id
        return e
    }
}

struct FournisseurMois: TimelineProvider {
    func placeholder(in context: Context) -> EntreeMois { .exemple.enAttente() }

    func getSnapshot(in context: Context, completion: @escaping (EntreeMois) -> Void) {
        if context.isPreview { return completion(.exemple) }
        Task { completion(await Self.lire()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<EntreeMois>) -> Void) {
        Task { completion(Self.suite(await Self.lire())) }
    }

    static func lire() async -> EntreeMois {
        guard Partage.branche else { return EntreeMois(date: Date(), branche: false) }
        if let refusee = Partage.reglages.string(forKey: "cle_refusee"), refusee == Partage.cle {
            return EntreeMois(date: Date(), branche: false, rebrancher: true)
        }
        if max(MoisMemoire.age, BudgetMemoire.age) > 15 { await MoisLecture.commune.relire() }
        return EntreeMois(date: Date(), etat: BudgetMemoire.etat, mois: MoisMemoire.etat, note: MoisMemoire.note)
    }

    /// Il change tout seul : à minuit (un jour de moins, ou un mois tout neuf), et quand « Annuler » s'en va.
    static func suite(_ base: EntreeMois) -> Timeline<EntreeMois> {
        let cal = Calendar.current, ici = base.date, minuit = cal.startOfDay(for: ici)
        var instants = (1...6).compactMap { cal.date(byAdding: .day, value: $0, to: minuit)?.addingTimeInterval(1) }
        if let n = base.note, n.visible(ici) { instants.append(n.fin) }
        let entrees = [base] + instants.sorted().map { d in
            var e = base
            e.date = d
            return e
        }
        // (une dépense notée ici : l'appli le dit tout de suite ; par quelqu'un d'autre : on relit dans l'heure)
        return Timeline(entries: entrees, policy: .after(ici.addingTimeInterval(3600)))
    }
}

// ───────── Noter, annuler ─────────

struct NoterDepense: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Noter une dépense"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Où") var ou: String
    /// en centimes
    @Parameter(title: "Montant") var total: Int
    @Parameter(title: "Catégorie") var poste: String
    @Parameter(title: "Place", default: 0) var position: Int

    init() {}
    init(_ h: MoisEtat.Habitude, position: Int) {
        self.position = position
        ou = h.ou
        total = h.t
        poste = h.k
    }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        let h = MoisEtat.Habitude(ou: ou, t: total, k: poste)
        // touché deux fois de suite : une seule dépense
        if let n = MoisMemoire.note, !n.rate, n.h == h, Date().timeIntervalSince1970 - n.at < 5 { return }
        await MoisMemoire.noter(h, position: position)
        redessiner()
    }
}

struct AnnulerDepense: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Annuler cette dépense"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Dépense") var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        await MoisMemoire.annuler(id)
        redessiner()
    }
}

/// Et le widget « Budget », qui compte la même dépense.
private func redessiner() { for k in MoisMemoire.genres + [BudgetMemoire.genre] { WidgetCenter.shared.reloadTimelines(ofKind: k) } }

// ───────── Les couleurs, les images, les mots ─────────

enum Sous {
    static let niveau = LinearGradient(colors: [Color(hex: 0xFDFBFF), Color(hex: 0xF1EAFE)], startPoint: .topLeading, endPoint: .bottomTrailing)
    static let bien = Theme.degrade(0xF2FBF4, 0xCFEBD7)
    static let doucement = Theme.degrade(0xFFF6E4, 0xFBDDB4)
    static let noter = Theme.aurore
    static let blanc = Color.white.opacity(0.76)

    /// La boulangerie a sa baguette, la cantine son assiette ; sinon, l'image de la catégorie.
    static func image(_ h: MoisEtat.Habitude) -> String {
        let n = h.ou.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil)
        if ["boulang", "baguette", "bakery", "panader", "padaria", "panific", "panett", "backer"].contains(where: { n.contains($0) }) { return "courses-baguette" }
        if ["cantine", "canteen", "school lunch", "comedor", "cantina", "almoco na escola", "mensa", "schulessen"].contains(where: { n.contains($0) }) { return "picto-repas" }
        return BudgetRegles.poste(h.k).image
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

struct BudgetMoisWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooBudgetMois", intent: ChoixUnBudget.self, provider: FournisseurUnBudget()) { e in
            Selon(e.chez) { f in VueMois(e: e, f: f) }
        }
        .configurationDisplayName("Budget du mois")
        .description("Ce qu’il reste ce mois-ci, d’un coup d’œil. En moyen, où va l’argent. Seuls ceux qui voient le budget le voient ici.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

struct BudgetMochiWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooBudgetMochi", intent: ChoixUnBudget.self, provider: FournisseurUnBudget()) { e in
            Selon(e.chez) { f in VueBudgetMochi(e: e, f: f) }
        }
        .configurationDisplayName("Mochi et le budget")
        .description("Mochi te dit comment se passe le mois, sans montrer un seul chiffre.")
        .supportedFamilies([.systemSmall])
        .contentMarginsDisabled()
    }
}

struct BudgetNoterWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooBudgetNoter", intent: ChoixMaison.self, provider: ParMaison(FournisseurMois())) { e in
            Selon(e.chez) { f in VueBudgetNoter(e: e, f: f) }
        }
        .configurationDisplayName("Noter une dépense")
        .description("Scanne un ticket, ou note tes dépenses habituelles d’un toucher.")
        .supportedFamilies([.systemMedium])
        .contentMarginsDisabled()
    }
}

/// Le widget d'un bord à l'autre ; `u` : sa taille, 1 sur un grand iPhone, 0,87 sur un petit.
private struct CadreMois<C: View, F: View>: View {
    let f: WidgetFamily
    let lien: String
    let fond: F
    @ViewBuilder let contenu: (CGFloat) -> C

    var body: some View {
        GeometryReader { g in
            contenu(min(1.06, g.size.height / 170)).frame(width: g.size.width, height: g.size.height)
        }
        .fondPlein(f) { fond }
        .ouvre(lien)
    }
}

/// Un budget à part, par son image et son nom : « Vacances ».
private struct NomBudget: View {
    let b: VuBudget
    let taille: CGFloat
    var couleur = Theme.brume
    /// un nom trop long pour une ligne a droit à deux (« Argent de poche de Léa »)
    var lignes = 1

    var body: some View {
        HStack(spacing: taille * 0.32) {
            Art(b.image).frame(width: taille * 1.3, height: taille * 1.3)
            ViewThatFits(in: .horizontal) {
                Text(verbatim: b.nom).font(rond(taille, .semibold)).lineLimit(1).fixedSize()
                Text(verbatim: b.nom).font(rond(taille * (lignes > 1 ? 0.88 : 1), .semibold)).lineLimit(lignes).minimumScaleFactor(0.75)
            }
            .foregroundStyle(couleur)
        }
    }
}

/// Rien à compter : pas encore de budget, un budget que je ne vois pas, ou un mois qui commence.
private struct InviteMois: View {
    let e: EntreeMois
    let f: WidgetFamily
    @Environment(\.showsWidgetContainerBackground) private var fondVisible

    var body: some View {
        let petit = f == .systemSmall, x = mots
        CadreMois(f: f, lien: "budget/\(e.vu?.b.id ?? "maison")", fond: Theme.lavande) { u in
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
        let titre = Sous.mois("Budget de MOIS", e.date)
        if let b = e.vu { return (b.deLaMaison ? titre : b.nom, Langue.tr("Touche pour te fixer un montant")) }
        guard e.etat != nil, let m = e.mois else { return (titre, Langue.tr("Pas de réseau pour l’instant")) }
        return m.ouvert ? (Langue.tr("Ce budget est privé"), Langue.tr("Seuls certains proches le voient")) : (titre, Langue.tr("Touche pour le commencer"))
    }
}

// ───────── Budget du mois ─────────

struct VueMois: View {
    let e: EntreeMois
    let f: WidgetFamily
    @Environment(\.chez) private var chez
    @Environment(\.showsWidgetContainerBackground) private var fondVisible

    var body: some View {
        if !e.branche {
            VueVide(e: Entree(date: e.date, etat: nil, branche: false, rebrancher: e.rebrancher), f: f, titre: "Budget du mois")
        } else if let b = e.vu {
            if f == .systemSmall {
                // en veille sur la table, on voit de loin : Mochi, et aucun montant
                if fondVisible { niveau(b) } else { VueBudgetMochi(e: e, f: f) }
            } else {
                large(b)
            }
        } else {
            InviteMois(e: e, f: f)
        }
    }

    // ── Le niveau ──

    private func niveau(_ b: VuBudget) -> some View {
        let part = b.donne.map { max(0, min(1, Double(b.reste) / Double($0))) } ?? 0
        let plein = part >= 0.2, trop = b.trop, maison = b.deLaMaison
        let titre = b.donne == nil ? "Dépensé" : trop ? "De plus que prévu" : "Il reste"
        // (un budget à part prend la place du titre : son nom, puis « restants · 58 €/semaine », comme dans le widget « Budget »)
        let mot = !maison ? Langue.tr(e.mots.suite(b, .petit)) : b.donne == nil ? Langue.tr("Fixer un budget") : trop ? Langue.tr("Ça repart le 1er") : cadence(b)
        // le haut de l'eau : juste sous le montant quand le mois commence, un fond de verre à la fin
        let y = plein ? 123 - 21 * pow((part - 0.2) / 0.8, 1.2) : 166 - 26 * part / 0.2
        return CadreMois(f: f, lien: "budget/\(b.b.id)", fond: Sous.niveau) { u in
            ZStack(alignment: .topLeading) {
                if b.donne == nil || trop {
                    // rien à remplir : Mochi, calme, tient compagnie au montant
                    Art("humeur-serein").frame(width: 54 * u, height: 54 * u).padding(.trailing, 14 * u).padding(.bottom, 7 * u)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
                } else {
                    VaguesNidoo(y: y, u: u)
                }
                VStack(alignment: .leading, spacing: 1 * u) {
                    HStack(spacing: 5 * u) {
                        if maison {
                            Text(titre).font(rond(14 * u, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.7).layoutPriority(1)
                        } else {
                            NomBudget(b: b, taille: 14 * u, lignes: chez.fiche == nil ? 2 : 1).layoutPriority(1)
                        }
                        Spacer(minLength: 0)
                        // (plusieurs maisons : son nom compte plus que la somme prévue)
                        if chez.fiche != nil { MarqueMaison(.nue, 10.5 * u).padding(.trailing, 3 * u) } else if maison, let limite = b.donne {
                            Text(verbatim: "/ " + e.mots.court(limite)).font(rond(12 * u, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.75)
                        }
                    }
                    Text(verbatim: e.mots.prix(b.montre)).font(rond(43 * u, .heavy)).tracking(-1.5 * u).foregroundStyle(Theme.encre)
                        .lineLimit(1).minimumScaleFactor(0.4).contentTransition(.numericText()).privacySensitive()
                    if !plein {
                        Text(verbatim: mot).font(rond(14 * u, maison && b.donne == nil ? .bold : .semibold)).foregroundStyle(maison && b.donne == nil ? Theme.violetFonce : Theme.brume)
                            .lineLimit(1).minimumScaleFactor(0.6).padding(.top, 2 * u).privacySensitive(!trop && b.donne != nil)
                    }
                }
                .padding(.leading, 17 * u).padding(.trailing, 12 * u).padding(.top, 14 * u)
                if plein {
                    Text(verbatim: mot).font(rond(14 * u)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.6).privacySensitive()
                        .padding(.leading, 17 * u).padding(.trailing, 12 * u).padding(.bottom, 14 * u)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: [chez.fiche?.n, maison ? Langue.tr(titre) : b.nom, e.mots.prix(b.montre), b.donne.map { Langue.tr("Budget") + " " + e.mots.prix($0) }, mot].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ". ")))
        .privacySensitive()
    }

    /// « 280 € par semaine » ; le dernier jour, il n'y a plus rien à partager.
    private func cadence(_ b: VuBudget) -> String {
        let j = Sous.jours(e.date)
        if let r = b.allure {
            let p = e.mots.prix(r.c)
            return Langue.tr(r.semaine ? "\(p) par semaine" : "\(p) par jour")
        }
        return Langue.tr(j <= 1 ? "Dernier jour du mois" : "Encore \(j) jours")
    }

    // ── Où va l'argent ──

    private func large(_ b: VuBudget) -> some View {
        let trop = b.trop, j = Sous.jours(e.date), maison = b.deLaMaison
        let montant = e.mots.prix(b.montre)
        // (« 1 € reste », « 0 € restent »)
        let un = b.montre < 200 && b.montre >= 50
        let suite = !maison ? Langue.tr(e.mots.suite(b, .court)) : trop ? Langue.tr("de plus que prévu") : Sous.mois(b.donne == nil ? (un ? "dépensé en MOIS" : "dépensés en MOIS") : un ? "reste en MOIS" : "restent en MOIS", e.date)
        let l = Array(b.parts.filter { $0.t > 0 }.prefix(4))
        return CadreMois(f: f, lien: "budget/\(b.b.id)", fond: Theme.aurore) { u in
            VStack(spacing: 0) {
                HStack(alignment: .firstTextBaseline, spacing: 7 * u) {
                    MarqueMaison(.dessin, 14.5 * u).alignmentGuide(.firstTextBaseline) { $0[.bottom] - 1 * u }
                    // (un très gros montant : tout se resserre un peu, rien ne finit par « … »)
                    ViewThatFits(in: .horizontal) {
                        ForEach([1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.5], id: \.self) { (k: CGFloat) in dit(montant, suite, k * u) }
                    }
                    .layoutPriority(1)
                    Spacer(minLength: 4 * u)
                    Group {
                        if maison {
                            Text(j == 1 ? "1 jour" : "\(j) jours").font(rond(12.5 * u)).foregroundStyle(Theme.encre).lineLimit(1).fixedSize()
                        } else {
                            NomBudget(b: b, taille: 12.5 * u, couleur: Theme.encre)
                        }
                    }
                        .padding(.horizontal, 10 * u).padding(.vertical, 4 * u).socle(RoundedRectangle(cornerRadius: 12 * u, style: .continuous), Sous.blanc)
                        .alignmentGuide(.firstTextBaseline) { $0[.firstTextBaseline] + 3 * u }
                }
                .frame(height: 31 * u)
                if b.donne != nil {
                    Jauge(part: b.part, couleur: Color(hex: 0x9B7FEA), haut: 9 * u).padding(.top, 5 * u)
                }
                Spacer(minLength: 0)
                if l.isEmpty {
                    HStack(spacing: 10 * u) {
                        Art("humeur-serein").frame(width: 42 * u, height: 42 * u)
                        Text(verbatim: b.b.mois ? Sous.mois("Rien de noté en MOIS", e.date) : Langue.tr("Rien de noté pour l’instant")).font(rond(14 * u, .semibold)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
                    }
                    .frame(maxWidth: .infinity).frame(height: 84 * u)
                    .socle(RoundedRectangle(cornerRadius: 17 * u, style: .continuous), Sous.blanc)
                    .padding(.horizontal, -4 * u)
                } else {
                    HStack(spacing: 7 * u) {
                        ForEach(l, id: \.k) { p in tuile(p, u) }
                    }
                    .padding(.horizontal, -4 * u)
                }
            }
            .padding(.horizontal, 17 * u).padding(.top, 13 * u).padding(.bottom, 13 * u)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: ((chez.fiche.map { [$0.n] } ?? []) + (maison ? [] : [b.nom]) + ["\(montant) \(suite)"] + l.map { "\(Langue.tr(BudgetRegles.poste($0.k).nom)) \(e.mots.prix($0.t))" }).joined(separator: ". ")))
    }

    private func dit(_ montant: String, _ suite: String, _ u: CGFloat) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 7 * u) {
            Text(verbatim: montant).font(rond(27 * u, .heavy)).tracking(-0.9 * u).foregroundStyle(Theme.encre).contentTransition(.numericText()).privacySensitive()
            Text(verbatim: suite).font(rond(14 * min(1.06, max(u, 0.8)), .semibold)).foregroundStyle(Theme.brume)
        }
        .lineLimit(1).fixedSize()
    }

    private func tuile(_ p: BudgetEtat.Part, _ u: CGFloat) -> some View {
        let x = BudgetRegles.poste(p.k)
        return VStack(spacing: 0) {
            Art(x.image).frame(width: 36 * u, height: 36 * u)
            Text(x.nom).font(rond(12 * u, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.7).padding(.top, 2 * u)
            Text(verbatim: e.mots.court(p.t)).font(rond(15.5 * u, .heavy)).tracking(-0.4 * u).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.6).contentTransition(.numericText()).privacySensitive()
        }
        .padding(.horizontal, 3 * u).padding(.top, 7 * u).padding(.bottom, 8 * u)
        .frame(maxWidth: .infinity)
        .socle(RoundedRectangle(cornerRadius: 17 * u, style: .continuous), Sous.blanc)
    }
}

/// Le même motif pour le budget et la prochaine date.
struct VaguesNidoo: View {
    let y: Double
    let u: CGFloat
    @Environment(\.widgetRenderingMode) private var rendu

    var body: some View {
        ZStack {
            vague(y - 15, 4, Color(hex: 0xC9B4F5, opacite: 0.55), 0.10, u)
            vague(y - 8, -3, Color(hex: 0xA688EE, opacite: 0.62), 0.14, u)
            Vague(y: y, d: 2, u: u).fill(rendu == .accented ? AnyShapeStyle(Color.white.opacity(0.24)) : AnyShapeStyle(LinearGradient(colors: [Color(hex: 0x8E6FF0), Color(hex: 0x7A58E2)], startPoint: UnitPoint(x: 0.5, y: 0.5), endPoint: .bottom)))
        }
    }

    private func vague(_ y: Double, _ d: Double, _ c: Color, _ teinte: Double, _ u: CGFloat) -> some View {
        Vague(y: y, d: d, u: u).fill(rendu == .accented ? Color.white.opacity(teinte) : c)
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
    let e: EntreeMois
    let f: WidgetFamily
    @Environment(\.chez) private var chez
    @Environment(\.showsWidgetContainerBackground) private var fondVisible

    var body: some View {
        if !e.branche {
            VueVide(e: Entree(date: e.date, etat: nil, branche: false, rebrancher: e.rebrancher), f: f, titre: "Mochi et le budget")
        } else if let b = e.vu, b.donne != nil {
            let bien = e.bien(b)
            // (un budget « en tout », des vacances par exemple, ne repart pas le 1er)
            let titre = bien ? "Tout va bien" : !b.trop ? "On y va doucement" : b.b.mois ? "Ça repart le 1er" : "Un peu plus que prévu"
            let nom = b.deLaMaison ? Sous.mois("Budget de MOIS", e.date) : b.nom
            CadreMois(f: f, lien: "budget/\(b.b.id)", fond: bien ? Sous.bien : Sous.doucement) { u in
                VStack(spacing: 0) {
                    Art(bien ? "humeur-heureux" : "humeur-serein").frame(width: 80 * u, height: 80 * u)
                        .background(Circle().fill(.white.opacity(0.45)).padding(4 * u))
                        .overlay(alignment: .topTrailing) {
                            Image(systemName: bien ? "sparkles" : "leaf.fill")
                                .font(.system(size: 17 * u, weight: .semibold))
                                .foregroundStyle(bien ? Theme.or : Theme.vert)
                                .offset(x: 8 * u, y: 5 * u)
                                .accessibilityHidden(true)
                        }
                    Text(titre).font(rond(16 * u, .heavy)).tracking(-0.35 * u).foregroundStyle(fondVisible ? Theme.encre : .white).lineLimit(1).minimumScaleFactor(0.75).padding(.top, 2 * u)
                    Group {
                        if chez.fiche != nil, b.deLaMaison {
                            MarqueMaison(.nue, 12 * u, fondVisible ? Theme.brume : CouleurNuit.doux).padding(.top, 1 * u)
                        } else if b.deLaMaison {
                            Text(verbatim: nom).font(rond(12.5 * u, .semibold)).foregroundStyle(fondVisible ? Theme.brume : CouleurNuit.doux).lineLimit(1).minimumScaleFactor(0.75)
                        } else {
                            HStack(spacing: 3 * u) {
                                MarqueMaison(.dessin, 12 * u)
                                NomBudget(b: b, taille: 12.5 * u, couleur: fondVisible ? Theme.brume : CouleurNuit.doux)
                            }
                        }
                    }
                    .padding(.top, 1 * u)
                    Spacer(minLength: 0)
                    Jauge(part: b.part, couleur: Color(hex: bien ? 0x4FAE74 : 0xF0A04B), haut: 8 * u).padding(.horizontal, 10 * u)
                }
                .padding(.horizontal, 12 * u).padding(.top, 11 * u).padding(.bottom, 14 * u)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: "\(chez.fiche.map { $0.n + ". " } ?? "")\(nom). \(Langue.tr(titre))"))
        } else {
            InviteMois(e: e, f: f)
        }
    }
}

// ───────── Noter une dépense ─────────

struct VueBudgetNoter: View {
    let e: EntreeMois
    let f: WidgetFamily
    @Environment(\.widgetRenderingMode) private var rendu

    /// Celle qu'on vient de noter, tant qu'on peut l'annuler.
    private var note: MoisMemoire.Note? { e.note.flatMap { $0.visible(e.date) ? $0 : nil } }

    private var habitudes: [MoisEtat.Habitude] {
        var l = Array((e.mois?.habitudes ?? []).prefix(3))
        // (elle vient de changer de place dans mes habitudes : « Annuler » reste sous le doigt)
        if let n = note {
            l.removeAll { $0 == n.h }
            l.insert(n.h, at: min(max(0, n.position ?? 0), l.count))
            l = Array(l.prefix(3))
        }
        return l
    }

    var body: some View {
        if !e.branche {
            VueVide(e: Entree(date: e.date, etat: nil, branche: false, rebrancher: e.rebrancher), f: f, titre: "Noter une dépense")
        } else {
            let l = habitudes
            CadreMois(f: f, lien: "budget/maison", fond: Sous.noter) { u in
                HStack(spacing: 9 * u) {
                    Vers("budget/maison/photo") {
                        VStack(spacing: 9 * u) {
                            Image(systemName: "camera.fill").font(.system(size: 23 * u, weight: .medium))
                                .frame(width: 41 * u, height: 41 * u).background(Circle().fill(.white.opacity(0.19)))
                            Text("Scanner un\u{00A0}ticket").font(rond(14.5 * u)).multilineTextAlignment(.center).lineLimit(3).minimumScaleFactor(0.75)
                            // (on sait où part la dépense, avant de la noter)
                            MarqueMaison(.nue, 11 * u, .white)
                        }
                        .foregroundStyle(.white)
                        .padding(.horizontal, 6 * u)
                        .frame(width: 97 * u).frame(maxHeight: .infinity)
                        .socle(RoundedRectangle(cornerRadius: 19 * u, style: .continuous), Color(hex: 0x6B45CF), ombre: Color(hex: 0x6441C8, opacite: 0.14), flou: 3, y: 1)
                    }
                    VStack(spacing: 6 * u) {
                        ForEach(Array(l.enumerated()), id: \.element) { index, h in habitude(h, u, index) }
                        if l.count < 3 { raccourci("À la main", "budget/maison/saisir", "square.and.pencil", u) }
                        if l.count < 2 { raccourci("Voir le budget", "budget/maison", "chart.pie", u) }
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

    @ViewBuilder private func habitude(_ h: MoisEtat.Habitude, _ u: CGFloat, _ index: Int) -> some View {
        let prix = e.mots.court(h.t, rond: h.t % 100 == 0), nom = Text(verbatim: h.ou)
        if let n = note, n.h == h, !n.rate {
            BoutonChez(intent: AnnulerDepense(id: n.id)) {
                ligne(u, Art(Sous.image(h)), nom) {
                    Text(verbatim: Langue.francais ? "Annuler" : Langue.tr("Défaire")).font(rond(13 * u)).foregroundStyle(Theme.violetFonce).lineLimit(1).fixedSize()
                    pastille("checkmark", .white, Theme.vert, u)
                }
            }
            .buttonStyle(.plain)
            .privacySensitive()
            .accessibilityLabel(Text(verbatim: "\(h.ou) \(prix). \(Langue.tr("Noté. Annuler"))"))
        } else {
            let rate = note?.h == h
            BoutonChez(intent: NoterDepense(h, position: index)) {
                ligne(u, Art(Sous.image(h)), rate ? Text("Pas noté, réessaie") : nom) {
                    if !rate {
                        Text(verbatim: prix).font(rond(14 * u)).foregroundStyle(Theme.encre).lineLimit(1).fixedSize().privacySensitive()
                    }
                    pastille("plus", Theme.violetFonce, Color(hex: 0xEDE5FD), u)
                }
            }
            .buttonStyle(.plain)
            .privacySensitive()
            .accessibilityLabel(Text(verbatim: "\(Langue.tr("Noter une dépense")), \(h.ou), \(prix)"))
        }
    }

    private func raccourci(_ nom: String, _ chemin: String, _ symbole: String, _ u: CGFloat) -> some View {
        Vers(chemin) {
            ligne(u, Image(systemName: symbole).font(.system(size: 18 * u, weight: .semibold)).foregroundStyle(Theme.violet), Text(nom)) {
                Image(systemName: "chevron.right").font(.system(size: 12 * u, weight: .bold)).foregroundStyle(Theme.brume.opacity(0.7)).frame(width: 28 * u, height: 28 * u)
            }
        }
    }
}

// ───────── La famille d'exemple ─────────

extension MoisEtat {
    static func exemple(_ jour: String, moment: String? = "bien") -> MoisEtat {
        MoisEtat(jour: jour, ouvert: true, moment: moment, habitudes: [Habitude(ou: Langue.tr("Boulangerie"), t: 340, k: "courses"), Habitude(ou: Langue.tr("Cantine"), t: 1800, k: "enfants"), Habitude(ou: Langue.tr("Essence"), t: 4500, k: "transports")])
    }
}

extension EntreeMois {
    /// Une maison qui s'est donné 1 800 €, un jour donné.
    static func exemple(_ d: Date, reste: Int = 64000, donne: Int? = 180000, moment: String? = "bien", devise: String = "EUR", parts: [(String, Int)] = [("logement", 78000), ("courses", 21400), ("enfants", 9600), ("sorties", 7000)]) -> EntreeMois {
        let j = BudgetRegles.jour(d), jour = "\(BudgetRegles.cle(j))-\(j.j < 10 ? "0" : "")\(j.j)"
        let b = BudgetEtat.Budget(id: "maison", m: donne, mois: true, d: donne.map { $0 - reste } ?? 116000, s: 0, p: parts.map { BudgetEtat.Part(k: $0.0, t: $0.1) })
        return EntreeMois(date: d, etat: BudgetEtat(v: 1, jour: jour, devise: devise, budgets: [b]), mois: .exemple(jour, moment: donne == nil ? nil : moment))
    }

    /// Dans la galerie des widgets : le milieu du mois.
    static var exemple: EntreeMois {
        let c = Calendar.current
        return exemple(c.date(bySetting: .day, value: 16, of: c.dateInterval(of: .month, for: Date())?.start ?? Date()) ?? Date())
    }
}
