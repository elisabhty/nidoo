import AppIntents
import SwiftUI
import WidgetKit

// « Budget » (Elisa, 27 déc. : « les widgets les plus lisibles… optimisation des espaces, plusieurs budgets, avec des flèches s'il y en a
// beaucoup »). Un grand nombre qui se lit avec le mot dessous (« 288 € restants »), et une barre. En petit : un budget à la fois, et deux
// flèches. En moyen : un seul avec ses catégories, puis deux, trois ou quatre côte à côte ; au-delà, quatre par page. En grand : celui
// qu'on regarde, les autres dessous (les toucher les fait monter), et de quoi noter une dépense.
// Comme sur la page : ni rouge, ni alerte quand on dépasse. Ce qui est « moi uniquement » n'arrive jamais jusqu'ici.
// Les règles : Partage/BudgetRegles.swift ; ce qu'on garde : Partage/BudgetDirect.swift.

typealias VuBudget = BudgetRegles.Vu

// ───────── Quel budget, dans les réglages du widget ─────────

struct BudgetChoisi: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Budget"
    static var defaultQuery = QuelsBudgets()

    let id: String
    let nom: String
    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(nom)") }
}

struct QuelsBudgets: EntityQuery {
    /// la maison choisie juste au-dessus : ses budgets à elle
    @IntentParameterDependency<ChoixBudget>(\.$maison) private var choix

    static func tous(_ maison: String?) async -> [BudgetChoisi] {
        await Maison.dans(maison) {
            var e = BudgetMemoire.etat
            if e == nil { e = await BudgetMemoire.actualiser() }
            return (e?.budgets ?? []).map { BudgetChoisi(id: $0.id, nom: $0.n ?? Langue.tr("La maison")) }
        }
    }

    func entities(for identifiers: [String]) async throws -> [BudgetChoisi] {
        var trouves = await Self.tous(choix?.maison.choisie).filter { identifiers.contains($0.id) }
        // (iOS ne dit pas toujours laquelle est choisie : on cherche dans les autres)
        for m in Maison.toutes where trouves.count < identifiers.count {
            trouves += await Self.tous(m.id).filter { b in identifiers.contains(b.id) && !trouves.contains { $0.id == b.id } }
        }
        // Garder le choix même sans réseau, ou si le budget a disparu : un autre ne prend pas sa place. Le nom reste privé.
        return identifiers.map { id in trouves.first { $0.id == id } ?? BudgetChoisi(id: id, nom: Langue.tr("Budget")) }
    }

    func suggestedEntities() async throws -> [BudgetChoisi] { await Self.tous(choix?.maison.choisie) }
}

struct ChoixBudget: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Choisir le budget"
    static var description = IntentDescription("Le budget que ce widget montre. Sans choix, tous.")

    @Parameter(title: "Maison")
    var maison: MaisonChoisie?

    @Parameter(title: "Budget")
    var budget: BudgetChoisi?

    @Parameter(title: "Mode discret", default: false)
    var discret: Bool
}

// ───────── Les flèches ─────────

/// Le budget d'avant, ou d'après (en moyen : les quatre d'avant, ou d'après). Sans réseau, tout de suite.
struct TournerBudget: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Voir un autre budget"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Budget") var id: String
    @Parameter(title: "Place") var place: String
    @Parameter(title: "Sens") var sens: Int

    init() {}
    init(id: String, place: String, sens: Int) {
        self.id = id
        self.place = place
        self.sens = sens
    }

    func perform() async throws -> some IntentResult {
        await agir { faire() }
        return .result()
    }

    private func faire() {
        if place == "moyen" { BudgetMemoire.tourner(page: Int(id) ?? 0, sens: sens) } else { BudgetMemoire.montrer(id, place, sens: sens) }
        WidgetCenter.shared.reloadTimelines(ofKind: BudgetMemoire.genre)
    }
}

// ───────── Ce qu'on montre, jour après jour ─────────

struct EntreeBudget: EntreeChez {
    var date: Date
    var chez = Chez()
    var etat: BudgetEtat?
    var branche = true
    var rebrancher = false
    /// celui qu'on a choisi dans les réglages du widget (rien : tous)
    var choisi: String?
    var discret = false
    /// celui qu'on regarde, et la page du moyen
    var vu: String?
    var page = 0
    var sens = 1
}

struct FournisseurBudget: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> EntreeBudget { .exemple().enAttente() }

    func snapshot(for configuration: ChoixBudget, in context: Context) async -> EntreeBudget {
        if context.isPreview { return .exemple() }
        return await Maison.dans(configuration.maison?.choisie) {
            var e = await Self.lire(configuration, context.family)
            e.chez = .ici()
            return e
        }
    }

    func timeline(for configuration: ChoixBudget, in context: Context) async -> Timeline<EntreeBudget> {
        await Maison.dans(configuration.maison?.choisie) {
            if configuration.maison?.choisie != nil { Maison.epingler() }
            return chezElle(await suite(configuration, context))
        }
    }

    private func suite(_ configuration: ChoixBudget, _ context: Context) async -> Timeline<EntreeBudget> {
        let base = await Self.lire(configuration, context.family)
        // chaque nuit, « par jour » change ; le 1er du mois, tout repart, même sans réseau
        var entrees = [base]
        let matin = Calendar.current.startOfDay(for: base.date)
        for k in 1...6 {
            guard base.etat != nil, let jour = Calendar.current.date(byAdding: .day, value: k, to: matin) else { continue }
            var e = base
            e.date = jour.addingTimeInterval(1)
            entrees.append(e)
        }
        // (une dépense notée d'ici : l'appli le dit tout de suite ; celle d'un proche, on la relit toutes les heures)
        return Timeline(entries: entrees, policy: .after(base.date.addingTimeInterval(3600)))
    }

    private static func lire(_ c: ChoixBudget, _ f: WidgetFamily) async -> EntreeBudget {
        guard Partage.branche else { return EntreeBudget(date: Date(), branche: false) }
        if let refusee = Partage.reglages.string(forKey: "cle_refusee"), refusee == Partage.cle {
            return EntreeBudget(date: Date(), branche: false, rebrancher: true)
        }
        let memoire = BudgetMemoire.etat
        let etat = memoire != nil && (BudgetMemoire.touche || BudgetMemoire.age < 15) ? memoire : await BudgetMemoire.actualiser()
        return EntreeBudget(date: Date(), etat: etat, choisi: c.budget?.id, discret: c.discret, vu: BudgetMemoire.vu(f == .systemLarge ? "grand" : "petit"), page: BudgetMemoire.page, sens: BudgetMemoire.sens)
    }
}

// ───────── Les couleurs et les mots ─────────

enum CouleurBudget {
    static let brume = Color(hex: 0x5F5A74)
    static let piste = Color(hex: 0xE2D7F7)
    static let plein = Color(hex: 0x8E6FF0)
    static let trait = Color(hex: 0xD9CBF8)
    static let bouton = Color(hex: 0x6840CC)
}

extension VuBudget {
    /// Un nom écrit par la famille reste dans ses mots ; « La maison » se traduit.
    var nom: String { b.n ?? Langue.tr("La maison") }
    var image: String {
        if let i = b.i, i.hasPrefix("toit:") { return String(i.dropFirst(5)) }
        let n = BudgetRegles.image(b.i)
        return UIImage(named: n) == nil ? "budget-tirelire" : n
    }
}

/// Les montants, dans la monnaie de la maison, et le mot qui les suit : « 288 € » « restants, soit 58 € par jour ».
struct MotsBudget {
    let devise: String

    func prix(_ c: Int, rond: Bool = true) -> String { BudgetRegles.prix(c, rond: rond, devise: devise, langue: Langue.code) }

    /// À côté d'une image : « 116 350 F » (« F CFA » n'y tient pas), comme sur la page.
    func court(_ c: Int, rond: Bool = true) -> String { prix(c, rond: rond).replacingOccurrences(of: "F\u{00A0}CFA", with: "F").replacingOccurrences(of: "F CFA", with: "F") }

    enum Place { case court, petit, long }

    /// (les accords : « 1 € restant », « 2 € restants »)
    func suite(_ v: VuBudget, _ p: Place) -> String {
        let un = v.montre < 200
        guard let donne = v.donne else {
            if p != .court, v.b.mois { return un ? "dépensé ce mois-ci" : "dépensés ce mois-ci" }
            return un ? "dépensé" : "dépensés"
        }
        if v.trop { return p == .court ? "de plus" : "de plus que prévu" }
        if p == .court { return un ? "restant" : "restants" }
        guard let a = v.allure else { return un ? "restant sur \(prix(donne))" : "restants sur \(prix(donne))" }
        let c = prix(a.c)
        // (il en reste alors toujours plus de deux : le pluriel suffit)
        if p == .petit { return a.semaine ? "restants · \(c)/semaine" : "restants · \(c)/jour" }
        return a.semaine ? "restants, soit \(c) par semaine" : "restants, soit \(c) par jour"
    }

    func lu(_ v: VuBudget) -> String { "\(v.nom), \(prix(v.montre)) \(Langue.tr(suite(v, .long)))" }
}

// ───────── Les pièces ─────────

private struct Barre: View {
    @Environment(\.widgetRenderingMode) private var rendu
    let v: VuBudget
    let haut: CGFloat

    var body: some View {
        let teinte = rendu == .accented
        if v.donne != nil {
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    Capsule().fill(teinte ? Color.white.opacity(0.25) : CouleurBudget.piste)
                    if v.part > 0 { Capsule().fill(teinte ? .white : CouleurBudget.plein).frame(width: max(haut, g.size.width * v.part)) }
                }
            }
            .frame(height: haut)
            .accessibilityHidden(true)
        }
    }
}

/// L'image au milieu de ce qui est dépensé : la même barre, en rond, là où la hauteur manque.
private struct Anneau: View {
    @Environment(\.widgetRenderingMode) private var rendu
    let v: VuBudget
    let taille: CGFloat

    var body: some View {
        let teinte = rendu == .accented, gros = taille * 0.105
        ZStack {
            if v.donne != nil {
                Circle().inset(by: gros / 2).stroke(teinte ? Color.white.opacity(0.25) : CouleurBudget.piste, lineWidth: gros)
                Circle().inset(by: gros / 2).trim(from: 0, to: v.part)
                    .stroke(teinte ? .white : CouleurBudget.plein, style: StrokeStyle(lineWidth: gros, lineCap: .round))
                    .rotationEffect(.degrees(-90))
            }
            Art(v.image).frame(width: taille * (v.donne == nil ? 0.86 : 0.6), height: taille * (v.donne == nil ? 0.86 : 0.6))
        }
        .frame(width: taille, height: taille)
    }
}

/// Une carte blanche, comme sur la page.
private struct Carte: ViewModifier {
    let rayon: CGFloat
    func body(content: Content) -> some View {
        let forme = RoundedRectangle(cornerRadius: rayon, style: .continuous)
        content
            .socle(forme, .white.opacity(0.94), ombre: Color(hex: 0x46247F, opacite: 0.08), flou: 3, y: 2)
            .overlay(forme.strokeBorder(CouleurBudget.trait, lineWidth: 1.2))
            .contentShape(forme)
    }
}

private struct Fleche: View {
    @Environment(\.widgetRenderingMode) private var rendu
    let symbole: String
    let large: CGFloat
    let haut: CGFloat
    let dit: String
    let geste: TournerBudget

    var body: some View {
        BoutonChez(intent: geste) {
            Image(systemName: symbole)
                .font(.system(size: min(large, haut) * 0.44, weight: .heavy))
                .foregroundStyle(CouleurBudget.bouton)
                .frame(width: large, height: haut)
                .socle(Capsule(), .white, ombre: Color(hex: 0x6042B4, opacite: 0.3), flou: 3, y: 2)
                .overlay(Capsule().strokeBorder(CouleurBudget.trait.opacity(rendu == .accented ? 0 : 0.9), lineWidth: 1))
                // (le doigt est plus large que le rond)
                .padding(4).contentShape(Rectangle()).padding(-4)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(dit)
    }
}

// ───────── Le widget ─────────

struct BudgetWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooBudget", intent: ChoixBudget.self, provider: FournisseurBudget()) { e in
            Selon(e.chez) { f in VueBudget(e: e, f: f) }
        }
        .configurationDisplayName("Budget")
        .description("Ce qu’il reste dans chaque budget. En grand, où part l’argent, et de quoi noter une dépense.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryCircular, .accessoryRectangular])
        .contentMarginsDisabled()
    }
}

struct VueBudget: View {
    let e: EntreeBudget
    let f: WidgetFamily
    @Environment(\.chez) private var chez
    /// En veille sur la table de nuit (StandBy), iOS enlève le fond : les textes sombres y seraient noirs sur noir.
    @Environment(\.showsWidgetContainerBackground) private var fondVisible

    private var encre: Color { fondVisible ? Theme.encre : .white }
    private var brume: Color { fondVisible ? CouleurBudget.brume : Color(hex: 0xD9D2EC) }
    private var mots: MotsBudget { MotsBudget(devise: e.etat?.devise ?? "EUR") }

    var body: some View {
        if let etat = e.etat, e.branche {
            let tous = BudgetRegles.vus(etat, e.date).map(chezElle)
            // Un budget retiré ne doit pas dévoiler un autre budget à sa place.
            let l = tous.filter { e.choisi == nil || $0.b.id == e.choisi }
            if e.discret || (e.choisi != nil && l.isEmpty) {
                discret(l.first)
            } else if let premier = l.first {
                let i = l.firstIndex { $0.b.id == e.vu } ?? 0
                Group {
                    switch f {
                    case .accessoryCircular: cercle(premier)
                    case .accessoryRectangular: ligne(premier)
                    case .systemSmall: cadre(CGSize(width: 170, height: 170), "budget/\(l[i].b.id)") { u, _ in petit(l, i, u) }
                    case .systemMedium: cadre(CGSize(width: 364, height: 170), l.count == 1 ? "budget/\(premier.b.id)" : "budget") { u, t in moyen(l, u, t) }
                    default: cadre(CGSize(width: 364, height: 382), "budget/\(l[i].b.id)") { u, t in grand(l, i, u, t) }
                    }
                }
                // (l'iPhone réglé pour cacher ses widgets une fois verrouillé : aucun montant ne s'y lit)
                .privacySensitive()
            } else {
                rien
            }
        } else {
            VueVide(e: Entree(date: e.date, etat: nil, branche: e.branche, rebrancher: e.rebrancher), f: f, titre: "Budget", destination: "budget")
        }
    }

    /// Plusieurs maisons : « La maison » dit laquelle, avec son nom et son toit.
    private func chezElle(_ v: VuBudget) -> VuBudget {
        guard let f = chez.fiche, v.b.id == "maison", v.b.n == nil else { return v }
        var x = v
        x.b.n = f.n
        x.b.i = "toit:" + f.image
        return x
    }

    /// Ni nom, ni montant dans le rendu ou la description VoiceOver.
    private func discret(_ v: VuBudget?) -> some View {
        let lien = v.map { "budget/\($0.b.id)" } ?? "budget"
        let part: Double? = v.flatMap { $0.donne == nil ? nil : $0.part }
        return Group {
            if f == .accessoryCircular {
                ZStack { DisqueVerrou(); Image(systemName: "lock.fill") }
            } else {
                VStack(spacing: f.surEcranVerrouille ? 3 : 9) {
                    if !f.surEcranVerrouille {
                        Art("budget-tirelire").frame(height: f == .systemLarge ? 98 : 46)
                    }
                    Label { Text("Budget") } icon: { Image(systemName: "lock.fill") }
                        .font(.headline)
                    if let part {
                        ProgressView(value: part).progressViewStyle(.linear)
                            .tint(f.surEcranVerrouille ? Color.primary : Theme.violetFonce)
                            .frame(maxWidth: 180).accessibilityHidden(true)
                    }
                }
                .padding(.horizontal, f.surEcranVerrouille ? 0 : 16)
                .foregroundStyle(f.surEcranVerrouille ? Color.primary : encre)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Budget")
        .fondPlein(f) { Opaline() }
        .ouvre(lien)
    }

    /// Le widget d'un bord à l'autre ; `u` : sa taille, 1 sur un grand iPhone, 0,87 sur un petit.
    private func cadre<C: View>(_ modele: CGSize, _ lien: String, @ViewBuilder _ contenu: @escaping (CGFloat, CGSize) -> C) -> some View {
        GeometryReader { g in
            contenu(min(1.06, min(g.size.width / modele.width, g.size.height / modele.height)), g.size).frame(width: g.size.width, height: g.size.height)
        }
        .fondPlein(f) { Opaline() }
        .ouvre(lien)
    }

    // ── Les morceaux ──

    private func nombre(_ v: VuBudget, _ taille: CGFloat) -> some View {
        Text(verbatim: mots.prix(v.montre)).font(rond(taille, .heavy)).tracking(-taille * 0.03).foregroundStyle(encre)
            .lineLimit(1).minimumScaleFactor(0.45)
            .contentTransition(.numericText())
            // (des chiffres n'ont ni accent ni jambage : la ligne rend la place qu'ils ne prennent pas)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.vertical, -taille * 0.09)
    }

    private func suite(_ v: VuBudget, _ p: MotsBudget.Place, _ taille: CGFloat) -> some View {
        Text(mots.suite(v, p)).font(rond(taille, .semibold)).foregroundStyle(brume).lineLimit(1).minimumScaleFactor(0.7)
            .fixedSize(horizontal: false, vertical: true)
    }

    /// Le nom sur une ligne, ou deux : jamais coupé.
    private func nom(_ v: VuBudget, _ taille: CGFloat, lignes: Int = 2, _ poids: Font.Weight = .bold) -> some View {
        Text(verbatim: v.nom).font(rond(taille, poids)).foregroundStyle(encre).lineLimit(lignes).minimumScaleFactor(0.72).multilineTextAlignment(.leading)
            .fixedSize(horizontal: false, vertical: true)
    }

    private static func largeur(_ t: String, _ taille: CGFloat) -> CGFloat {
        (t as NSString).size(withAttributes: [.font: UIFont(name: "NidooTexte-Bold", size: taille) ?? .systemFont(ofSize: taille, weight: .bold)]).width
    }

    /// Le suivant arrive d'un côté pendant que l'autre s'en va : on voit dans quel sens on tourne.
    private func glisse<V: View>(_ vue: V, _ id: String, vertical: Bool = false) -> some View {
        let apres: Edge = vertical ? (e.sens > 0 ? .bottom : .top) : (e.sens > 0 ? .trailing : .leading)
        let avant: Edge = vertical ? (e.sens > 0 ? .top : .bottom) : (e.sens > 0 ? .leading : .trailing)
        return vue.id(id).transition(.asymmetric(insertion: .move(edge: apres), removal: .move(edge: avant)))
    }

    private func fleche(_ l: [VuBudget], _ i: Int, _ sens: Int, _ place: String, _ taille: CGFloat) -> some View {
        let autre = l[(i + sens + l.count) % l.count]
        return Fleche(symbole: sens > 0 ? "chevron.right" : "chevron.left", large: taille, haut: taille, dit: "Voir le budget \(autre.nom)", geste: TournerBudget(id: autre.b.id, place: place, sens: sens))
    }

    // ── Petit ──

    private func petit(_ l: [VuBudget], _ i: Int, _ u: CGFloat) -> some View {
        let v = l[i]
        let long = Self.largeur(v.nom, 14 * u) > 146 * u
        let art = (long ? 36 : 42) * u
        return ZStack(alignment: .topTrailing) {
            glisse(
                VStack(alignment: .leading, spacing: 0) {
                    Art(v.image).frame(width: art, height: art)
                    Spacer(minLength: 0)
                    nom(v, 14 * u)
                    nombre(v, (long ? 31 : 36) * u)
                    suite(v, .petit, 12.5 * u)
                    if v.donne != nil { Barre(v: v, haut: 8 * u).padding(.top, 9 * u) }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                .padding(15 * u)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(mots.lu(v)),
                v.b.id
            )
            if l.count > 1 {
                HStack(spacing: 6 * u) {
                    fleche(l, i, -1, "petit", 31 * u)
                    fleche(l, i, 1, "petit", 31 * u)
                }
                .padding(14 * u)
            }
        }
    }

    // ── Moyen ──

    @ViewBuilder private func moyen(_ l: [VuBudget], _ u: CGFloat, _ t: CGSize) -> some View {
        let bord = 8 * u, ecart = 8 * u
        switch l.count {
        case 1:
            seul(l[0], u, t)
        case 2, 3:
            HStack(spacing: ecart * (l.count == 2 ? 1 : 0.8)) {
                ForEach(l, id: \.b.id) { v in lienVers(v) { debout(v, serre: l.count == 3, u) } }
            }
            .padding(bord)
        default:
            // quatre d'un coup d'œil ; au-delà, les flèches montrent les quatre suivants (la dernière page reste pleine)
            let pages = (l.count + 3) / 4, page = min(max(0, e.page), pages - 1), debut = min(page * 4, l.count - 4)
            let vus = Array(l[debut..<(debut + 4)])
            HStack(spacing: 6 * u) {
                ZStack {
                    glisse(
                        VStack(spacing: ecart) {
                            ForEach([0, 2], id: \.self) { k in
                                HStack(spacing: ecart * 0.8) {
                                    lienVers(vus[k]) { couche(vus[k], u) }
                                    lienVers(vus[k + 1]) { couche(vus[k + 1], u) }
                                }
                            }
                        },
                        "page \(debut)", vertical: true
                    )
                }
                if pages > 1 {
                    VStack(spacing: 0) {
                        Fleche(symbole: "chevron.up", large: 31 * u, haut: 60 * u, dit: "Voir les budgets d’avant", geste: TournerBudget(id: "\((page + pages - 1) % pages)", place: "moyen", sens: -1))
                        Text(verbatim: "\(page + 1)/\(pages)").font(rond(11 * u, .heavy)).monospacedDigit().foregroundStyle(encre).frame(maxHeight: .infinity)
                        Fleche(symbole: "chevron.down", large: 31 * u, haut: 60 * u, dit: "Voir les budgets d’après", geste: TournerBudget(id: "\((page + 1) % pages)", place: "moyen", sens: 1))
                    }
                    .frame(width: 31 * u)
                    .background(Capsule().fill(.white.opacity(fondVisible ? 0.55 : 0.1)))
                }
            }
            .padding(bord)
        }
    }

    private func lienVers<V: View>(_ v: VuBudget, @ViewBuilder _ vue: () -> V) -> some View {
        Vers("budget/\(v.b.id)") { vue() }
            .accessibilityLabel(mots.lu(v))
    }

    /// Une carte haute : l'image, le nom, le nombre, la barre.
    private func debout(_ v: VuBudget, serre: Bool, _ u: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Art(v.image).frame(width: (serre ? 36 : 42) * u, height: (serre ? 36 : 42) * u)
            nom(v, (serre ? 12.5 : 14) * u).padding(.top, 5 * u)
            Spacer(minLength: 0)
            nombre(v, (serre ? 24 : 33) * u)
            suite(v, serre ? .court : .petit, (serre ? 11.5 : 12.5) * u)
            if v.donne != nil { Barre(v: v, haut: (serre ? 6.5 : 8) * u).padding(.top, 7 * u) }
        }
        .padding(.horizontal, (serre ? 11 : 14) * u).padding(.top, (serre ? 9 : 10) * u).padding(.bottom, (serre ? 11 : 13) * u)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .modifier(Carte(rayon: 19 * u))
    }

    /// Une carte couchée : l'image dans son anneau, et le nombre à côté.
    private func couche(_ v: VuBudget, _ u: CGFloat) -> some View {
        let long = Self.largeur(v.nom, 12 * u) > (e.etat.map { $0.budgets.count > 4 } == true ? 82 : 98) * u
        return HStack(spacing: 8 * u) {
            Anneau(v: v, taille: 45 * u)
            VStack(alignment: .leading, spacing: 0) {
                nom(v, (long ? 11 : 12) * u)
                nombre(v, (long ? 18 : 20) * u)
                suite(v, .court, 11 * u)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.leading, 9 * u).padding(.trailing, 7 * u)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .modifier(Carte(rayon: 19 * u))
    }

    /// Un seul budget : le nombre à gauche, où l'argent est parti à droite.
    private func seul(_ v: VuBudget, _ u: CGFloat, _ t: CGSize) -> some View {
        HStack(spacing: 12 * u) {
            VStack(alignment: .leading, spacing: 0) {
                tete(v, 40 * u, 14.5 * u)
                Spacer(minLength: 0)
                nombre(v, 41 * u)
                suite(v, .petit, 12.5 * u)
                if v.donne != nil { Barre(v: v, haut: 9 * u).padding(.top, 9 * u) }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .padding(.leading, 16 * u).padding(.top, 14 * u).padding(.bottom, 16 * u)
            VStack(spacing: 0) {
                if v.parts.isEmpty {
                    riendenote(12.5 * u)
                } else {
                    ForEach(v.parts, id: \.k) { p in
                        let x = BudgetRegles.poste(p.k)
                        HStack(spacing: 8 * u) {
                            Art(x.image).frame(width: 27 * u, height: 27 * u)
                            Text(x.nom).font(rond(12.5 * u, .semibold)).foregroundStyle(Theme.encre).frame(maxWidth: .infinity, alignment: .leading)
                            Text(verbatim: mots.court(p.t)).font(rond(13.5 * u, .heavy)).foregroundStyle(Theme.encre).layoutPriority(1)
                        }
                        .lineLimit(1).minimumScaleFactor(0.7)
                        .frame(maxHeight: 38 * u)
                    }
                }
            }
            .padding(.horizontal, 12 * u).padding(.vertical, 5 * u)
            .frame(width: 168 * u).frame(maxHeight: .infinity)
            .modifier(Carte(rayon: 19 * u))
            .padding(.vertical, 8 * u).padding(.trailing, 8 * u)
        }
        .accessibilityElement(children: .combine)
    }

    private func riendenote(_ taille: CGFloat) -> some View {
        Text("Rien de noté pour l’instant").font(rond(taille, .semibold)).foregroundStyle(CouleurBudget.brume).multilineTextAlignment(.center)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    /// Son image, son nom, et « Décembre » ou « En tout ».
    private func tete(_ v: VuBudget, _ art: CGFloat, _ grande: CGFloat, place: CGFloat = .infinity) -> some View {
        // (un nom un peu long, à côté des flèches : un rien plus petit plutôt que sur deux lignes)
        let taille = grande * min(1, max(0.8, place / Self.largeur(v.nom, grande * 1.03)))
        return HStack(spacing: art * 0.21) {
            Art(v.image).frame(width: art, height: art)
            VStack(alignment: .leading, spacing: 0) {
                nom(v, taille, .heavy)
                Text(verbatim: v.b.mois ? Self.mois(e.date) : Langue.tr("En tout")).font(rond(grande * 0.78, .semibold)).foregroundStyle(brume).lineLimit(1)
            }
        }
    }

    private static func mois(_ d: Date) -> String {
        let m = Langue.date(d, "LLLL")
        return m.prefix(1).uppercased() + m.dropFirst()
    }

    // ── Grand ──

    private func grand(_ l: [VuBudget], _ i: Int, _ u: CGFloat, _ t: CGSize) -> some View {
        let v = l[i], n = l.count, bord = 10 * u, bouton = 42 * u, ecart = 8 * u
        // les autres, dans l'ordre à partir de celui-ci : trois au plus, les flèches amènent la suite
        let autres = (1..<max(1, min(4, n))).map { l[(i + $0) % n] }
        let bande: CGFloat = autres.isEmpty ? 0 : (autres.count == 1 ? 66 : 99) * u
        return VStack(spacing: ecart) {
            if autres.isEmpty {
                pleine(v, u).padding(.horizontal, 6 * u).padding(.top, 6 * u)
            } else {
                panneau(l, i, u, serre: autres.count > 1)
                HStack(spacing: 7 * u) {
                    ForEach(autres, id: \.b.id) { x in
                        BoutonChez(intent: TournerBudget(id: x.b.id, place: "grand", sens: 1)) {
                            if autres.count == 1 { longue(x, u) } else { basse(x, trois: autres.count == 3, u) }
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(mots.lu(x))
                    }
                }
                .frame(height: bande)
            }
            HStack(spacing: ecart) {
                noter("Prendre une photo", "camera.fill", "budget/\(v.b.id)/photo", plein: true, u).frame(maxWidth: .infinity)
                noter("Saisir", "pencil", "budget/\(v.b.id)/saisir", plein: false, u).frame(width: 128 * u)
            }
            .frame(height: bouton)
        }
        .padding(bord)
    }

    private func noter(_ texte: String, _ symbole: String, _ chemin: String, plein: Bool, _ u: CGFloat) -> some View {
        Vers(chemin) {
            HStack(spacing: 7 * u) {
                Image(systemName: symbole).font(.system(size: 14.5 * u, weight: .bold))
                Text(texte).font(rond(14.5 * u, .bold)).lineLimit(1).minimumScaleFactor(0.7)
            }
            .foregroundStyle(plein ? .white : CouleurBudget.bouton)
            .padding(.horizontal, 12 * u)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .socle(Capsule(), plein ? CouleurBudget.bouton : .white)
            .overlay(Capsule().strokeBorder(plein ? .clear : Color(hex: 0xB7A0EE), lineWidth: 1.4))
        }
    }

    /// « 288 € restants, soit 58 € par jour » : sur une ligne si tout tient, sinon le mot passe dessous.
    private func phrase(_ v: VuBudget, _ taille: CGFloat, _ u: CGFloat) -> some View {
        let p: MotsBudget.Place = v.donne != nil && v.allure == nil && !v.trop ? .court : .long
        func n(_ k: CGFloat) -> some View { nombre(v, taille * k).fixedSize() }
        return ViewThatFits(in: .horizontal) {
            HStack(alignment: .firstTextBaseline, spacing: 9 * u) { n(1); suite(v, p, 13.5 * u).fixedSize() }
            HStack(alignment: .firstTextBaseline, spacing: 8 * u) { n(0.84); suite(v, p, 12.5 * u).fixedSize() }
            HStack(alignment: .firstTextBaseline, spacing: 8 * u) { nombre(v, taille * 0.84); suite(v, .court, 13 * u).fixedSize() }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder private func depense(_ v: VuBudget, _ u: CGFloat) -> some View {
        if let donne = v.donne {
            let somme = mots.prix(v.depense), sur = mots.prix(donne)
            let dit = Langue.tr(v.depense < 200 ? "\(somme) dépensé sur \(sur)" : "\(somme) dépensés sur \(sur)")
            Text(Self.gras(dit, somme, 13 * u)).font(rond(13 * u, .semibold)).foregroundStyle(CouleurBudget.brume).lineLimit(1).minimumScaleFactor(0.7).fixedSize(horizontal: false, vertical: true)
        }
    }

    /// La somme en gras, dans la phrase, quelle que soit la langue.
    private static func gras(_ t: String, _ mot: String, _ taille: CGFloat) -> AttributedString {
        var a = AttributedString(t)
        for m in [mot, Langue.normal(mot)] {
            if let r = a.range(of: m) {
                a[r].font = rond(taille, .heavy)
                a[r].foregroundColor = Theme.encre
                break
            }
        }
        return a
    }

    /// Celui qu'on regarde, au-dessus des autres.
    private func panneau(_ l: [VuBudget], _ i: Int, _ u: CGFloat, serre: Bool) -> some View {
        let v = l[i]
        return ZStack(alignment: .topTrailing) {
            glisse(
                VStack(alignment: .leading, spacing: 0) {
                    tete(v, 46 * u, 17 * u, place: (l.count > 4 ? 158 : 258) * u).padding(.trailing, l.count > 4 ? 100 * u : 0)
                    Spacer(minLength: 0).frame(maxHeight: 8 * u)
                    phrase(v, (serre ? 46 : 50) * u, u)
                    if v.donne != nil {
                        Barre(v: v, haut: 10 * u).padding(.top, 5 * u)
                        depense(v, u).padding(.top, 6 * u)
                    }
                    Spacer(minLength: 0)
                    if v.parts.isEmpty {
                        Text("Rien de noté pour l’instant").font(rond(13 * u, .semibold)).foregroundStyle(CouleurBudget.brume)
                    } else if serre && v.donne != nil {
                        file(v, u)
                    } else {
                        colonnes(v, u)
                    }
                }
                .padding(.horizontal, 14 * u).padding(.vertical, 11 * u)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                .modifier(Carte(rayon: 19 * u))
                .accessibilityElement(children: .combine),
                v.b.id
            )
            if l.count > 4 {
                HStack(spacing: 5 * u) {
                    fleche(l, i, -1, "grand", 33 * u)
                    Text(verbatim: "\(i + 1)/\(l.count)").font(rond(11.5 * u, .bold)).foregroundStyle(CouleurBudget.brume).fixedSize()
                    fleche(l, i, 1, "grand", 33 * u)
                }
                .padding(.top, 17 * u).padding(.trailing, 12 * u)
            }
        }
    }

    /// Où l'argent est parti, sur une ligne : l'image et le montant.
    private func file(_ v: VuBudget, _ u: CGFloat) -> some View {
        // (de gros montants, en francs CFA : les trois premières plutôt que quatre à moitié lisibles)
        var place: CGFloat = 330 * u, parts: [BudgetEtat.Part] = []
        for p in v.parts {
            place -= (42 * u + Self.largeur(mots.court(p.t), 13.5 * u))
            if place >= 0 || parts.isEmpty { parts.append(p) } else { break }
        }
        return VStack(spacing: 8 * u) {
            Rectangle().fill(CouleurBudget.trait.opacity(0.6)).frame(height: 1)
            HStack(spacing: 0) {
                ForEach(Array(parts.enumerated()), id: \.element.k) { k, p in
                    if k > 0 { Spacer(minLength: 4) }
                    HStack(spacing: 5 * u) {
                        Art(BudgetRegles.poste(p.k).image).frame(width: 24 * u, height: 24 * u)
                        Text(verbatim: mots.court(p.t)).font(rond(13.5 * u, .heavy)).foregroundStyle(Theme.encre)
                        // (une ou deux : il y a la place de dire laquelle)
                        if v.parts.count < 3 { Text(BudgetRegles.poste(p.k).nom).font(rond(12.5 * u, .semibold)).foregroundStyle(CouleurBudget.brume) }
                    }
                    .lineLimit(1).minimumScaleFactor(0.6).fixedSize(horizontal: false, vertical: true)
                }
                if parts.count < 4 { Spacer(minLength: 0) }
            }
        }
    }

    private func colonnes(_ v: VuBudget, _ u: CGFloat) -> some View {
        HStack(alignment: .top, spacing: 6 * u) {
            ForEach(v.parts, id: \.k) { p in
                let x = BudgetRegles.poste(p.k)
                VStack(spacing: 1 * u) {
                    Art(x.image).frame(width: 27 * u, height: 27 * u)
                    Text(x.nom).font(rond(11.5 * u, .semibold)).foregroundStyle(CouleurBudget.brume)
                    Text(verbatim: mots.court(p.t)).font(rond(14 * u, .heavy)).foregroundStyle(Theme.encre)
                }
                .lineLimit(1).minimumScaleFactor(0.6).fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity)
            }
        }
    }

    /// Un autre budget, en petite carte : le toucher le fait monter.
    private func basse(_ v: VuBudget, trois: Bool, _ u: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: (trois ? 4 : 8) * u) {
                Art(v.image).frame(width: (trois ? 25 : 32) * u, height: (trois ? 25 : 32) * u)
                nom(v, (trois ? 11 : 13) * u).multilineTextAlignment(.leading)
            }
            .frame(height: 32 * u)
            Spacer(minLength: 0)
            nombre(v, 21 * u)
            suite(v, .court, 11 * u)
            if v.donne != nil { Barre(v: v, haut: 5.5 * u).padding(.top, 5 * u).padding(.trailing, (trois ? 3 : 0) * u) }
        }
        .padding(.leading, (trois ? 9 : 12) * u).padding(.trailing, (trois ? 6 : 12) * u).padding(.top, 8 * u).padding(.bottom, 10 * u)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .modifier(Carte(rayon: 18 * u))
    }

    /// Le seul autre : toute la largeur.
    private func longue(_ v: VuBudget, _ u: CGFloat) -> some View {
        HStack(spacing: 11 * u) {
            Art(v.image).frame(width: 40 * u, height: 40 * u)
            VStack(alignment: .leading, spacing: 6 * u) {
                HStack(alignment: .firstTextBaseline, spacing: 5 * u) {
                    nom(v, 14 * u, lignes: 1).frame(maxWidth: .infinity, alignment: .leading)
                    nombre(v, 21 * u).layoutPriority(1)
                    suite(v, .court, 12 * u).layoutPriority(1)
                }
                Barre(v: v, haut: 7 * u)
            }
        }
        .padding(.horizontal, 13 * u)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .modifier(Carte(rayon: 18 * u))
    }

    /// Un seul budget, tout le widget : ses catégories, et la dernière dépense.
    private func pleine(_ v: VuBudget, _ u: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            tete(v, 46 * u, 17 * u)
            Spacer(minLength: 0).frame(maxHeight: 14 * u)
            phrase(v, 52 * u, u)
            if v.donne != nil {
                Barre(v: v, haut: 11 * u).padding(.top, 7 * u)
                depense(v, u).padding(.top, 7 * u)
            }
            Spacer(minLength: 6 * u)
            if v.parts.isEmpty {
                riendenote(14 * u)
            } else {
                HStack(spacing: 8 * u) {
                    ForEach(v.parts, id: \.k) { p in
                        let x = BudgetRegles.poste(p.k)
                        VStack(spacing: 1 * u) {
                            Art(x.image).frame(width: 37 * u, height: 37 * u)
                            Text(x.nom).font(rond(11.5 * u, .semibold)).foregroundStyle(CouleurBudget.brume)
                            Text(verbatim: mots.court(p.t)).font(rond(14.5 * u, .heavy)).foregroundStyle(Theme.encre)
                        }
                        .lineLimit(1).minimumScaleFactor(0.6).fixedSize(horizontal: false, vertical: true)
                        .padding(.horizontal, 4 * u).padding(.vertical, 7 * u)
                        .frame(maxWidth: .infinity)
                        .modifier(Carte(rayon: 17 * u))
                    }
                }
                if let d = v.derniere {
                    Spacer(minLength: 6 * u)
                    HStack(spacing: 10 * u) {
                        Art(BudgetRegles.poste(d.k).image).frame(width: 30 * u, height: 30 * u)
                        VStack(alignment: .leading, spacing: 0) {
                            Text(verbatim: d.ou.isEmpty ? Langue.tr(BudgetRegles.poste(d.k).nom) : d.ou).font(rond(13.5 * u, .semibold)).foregroundStyle(encre)
                            Text(verbatim: Self.quand(d.j, e.date)).font(rond(11.5 * u, .semibold)).foregroundStyle(brume)
                        }
                        .lineLimit(1).minimumScaleFactor(0.8)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        Text(verbatim: (d.t < 0 ? "+" : "") + mots.prix(abs(d.t), rond: false)).font(rond(14.5 * u, .heavy)).foregroundStyle(encre).lineLimit(1).minimumScaleFactor(0.7)
                    }
                    .accessibilityElement(children: .combine)
                }
            }
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    /// « Aujourd'hui », « Hier », « Jeu. 24 déc. »
    private static func quand(_ j: String, _ ici: Date) -> String {
        let n = Temps.dans(j, depuis: ici)
        if n == 0 { return Langue.tr("Aujourd’hui") }
        if n == -1 { return Langue.tr("Hier") }
        let p = j.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3, let d = Calendar(identifier: .gregorian).date(from: DateComponents(year: p[0], month: p[1], day: p[2], hour: 12)) else { return "" }
        let t = Langue.date(d, "EEE d MMM")
        return t.prefix(1).uppercased() + t.dropFirst()
    }

    // ── Aucun budget ──

    private var rien: some View {
        Group {
            switch f {
            case .accessoryCircular:
                ZStack { DisqueVerrou(); Image(systemName: "wallet.pass.fill").font(.system(size: 22, weight: .bold)) }
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 1) { Text("Budget").font(.headline); Text("Touche pour en créer un").font(.caption) }.frame(maxWidth: .infinity, alignment: .leading)
            default:
                VStack(spacing: 4) {
                    Art("budget-tirelire").frame(width: f == .systemSmall ? 66 : f == .systemMedium ? 70 : 120, height: f == .systemSmall ? 66 : f == .systemMedium ? 70 : 120)
                    Text("Ton premier budget").font(rond(f == .systemLarge ? 19 : 15, .heavy)).foregroundStyle(encre)
                    Text("Touche pour le créer").font(rond(f == .systemLarge ? 14 : 12, .semibold)).foregroundStyle(brume)
                }
                .multilineTextAlignment(.center).padding(12)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .fondPlein(f) { Opaline() }
        .ouvre("budget")
    }

    // ── L'écran verrouillé ──

    private func cercle(_ v: VuBudget) -> some View {
        ZStack {
            if v.donne != nil {
                Circle().inset(by: 3).stroke(.primary.opacity(0.25), lineWidth: 6)
                Circle().inset(by: 3).trim(from: 0, to: v.part).stroke(.primary, style: StrokeStyle(lineWidth: 6, lineCap: .round)).rotationEffect(.degrees(-90))
            } else {
                DisqueVerrou()
            }
            VStack(spacing: -1) {
                Text(verbatim: mots.prix(v.montre)).font(rond(16, .heavy)).monospacedDigit().minimumScaleFactor(0.5)
                Text(v.donne == nil ? "dépensé" : v.trop ? "de plus" : "reste").font(rond(9.5, .semibold)).minimumScaleFactor(0.7).opacity(0.85)
            }
            .lineLimit(1).padding(.horizontal, 11)
        }
        .fondPlein(f) { Color.clear }
        .ouvre("budget/\(v.b.id)")
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(mots.lu(v))
    }

    private func ligne(_ v: VuBudget) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(verbatim: v.nom).font(rond(13, .semibold)).opacity(0.88).minimumScaleFactor(0.8)
            HStack(alignment: .firstTextBaseline, spacing: 5) {
                Text(verbatim: mots.prix(v.montre)).font(rond(22, .heavy)).monospacedDigit()
                Text(mots.suite(v, .court)).font(rond(12, .semibold)).opacity(0.85)
            }
            .minimumScaleFactor(0.6)
            if v.donne != nil {
                GeometryReader { g in
                    ZStack(alignment: .leading) {
                        Capsule().fill(.primary.opacity(0.25))
                        if v.part > 0 { Capsule().fill(.primary).frame(width: max(6, g.size.width * v.part)) }
                    }
                }
                .frame(height: 6).padding(.top, 3)
            }
        }
        .lineLimit(1)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .fondPlein(f) { Color.clear }
        .ouvre("budget/\(v.b.id)")
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(mots.lu(v))
    }
}

// ───────── La famille d'exemple ─────────

extension EntreeBudget {
    /// La galerie des widgets d'iOS : trois budgets.
    static func exemple(_ n: Int = 3, vu: String? = nil, date: Date = Date()) -> EntreeBudget {
        EntreeBudget(date: date, etat: .exemple(n, date), vu: vu)
    }
}

extension BudgetEtat {
    static func exemple(_ n: Int, _ date: Date) -> BudgetEtat {
        let j = BudgetRegles.jour(date), jour = "\(BudgetRegles.cle(j))-\(j.j < 10 ? "0" : "")\(j.j)"
        func b(_ id: String, _ n: String?, _ i: String?, _ m: Int?, _ mois: Bool, _ d: Int, _ p: [(String, Int)]) -> Budget {
            Budget(id: id, n: n.map { Langue.tr($0) }, i: i, m: m.map { $0 * 100 }, mois: mois, d: d * 100, s: 0, p: p.map { Part(k: $0.0, t: $0.1 * 100) }, l: Derniere(ou: Langue.tr("Boulangerie des Lilas"), k: "courses", t: 1240, j: jour))
        }
        let l = [
            b("maison", nil, nil, 600, true, 312, [("courses", 179), ("logement", 62), ("enfants", 39), ("sorties", 32)]),
            b("ski", "Vacances au ski", "montagne", 1200, false, 622, [("logement", 410), ("sorties", 128), ("transports", 84)]),
            b("noel", "Noël", "sapin", 300, false, 340, [("cadeaux", 262), ("courses", 78)]),
            b("travaux", "Travaux de la cuisine", "travaux", 6500, false, 1840, [("logement", 1840)]),
            b("poche", "Argent de poche de Léa", "tirelire", 40, true, 20, [("enfants", 20)]),
            b("tom", "Anniversaire de Tom", "gateau", nil, false, 64, [("cadeaux", 45), ("courses", 19)]),
            b("rentree", "Rentrée", "cartable", 250, false, 0, []),
        ]
        return BudgetEtat(v: 1, jour: jour, devise: "EUR", budgets: Array(l.prefix(n)))
    }
}
