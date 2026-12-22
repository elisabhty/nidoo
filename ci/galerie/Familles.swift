import SwiftUI
import WidgetKit

// Les 20 familles d'essai (22 déc.) : tous les widgets de chacune, à la taille de son iPhone, avec ses vrais personnages.
// 100+n : maison, humeur, dates, compagnon ; 200+n : Ma famille, À faire ; 300+n : repas, sondage, photo, urgences ;
// 400+n : la carte ; 500+n : l'écran verrouillé.

struct FamilleEssai: Codable {
    var n: Int
    var titre: String
    var heure: Int
    var urgence: String?
    var grand: Bool
    /// petit, moyen (largeur), grand (hauteur), rond, rectangle (largeur)
    var s: Double, m: Double, l: Double, c: Double, r: Double
    var etat: Etat

    static let toutes: [FamilleEssai] = {
        guard let u = Bundle.main.url(forResource: "familles", withExtension: "json"), let d = try? Data(contentsOf: u) else { return [] }
        do { return try JSONDecoder().decode([FamilleEssai].self, from: d) } catch { print("familles.json : \(error)"); return [] }
    }()
}

struct PlancheEssai: View {
    let page: Int
    @State private var cartes: [String: CarteRendue] = [:]

    private var x: FamilleEssai? { FamilleEssai.toutes.first { $0.n == page % 100 } }

    private func entree(_ x: FamilleEssai) -> Entree {
        Entree(date: Calendar.current.date(bySettingHour: x.heure, minute: 5, second: 0, of: Date()) ?? Date(), etat: x.etat, apercu: true)
    }
    private func taille(_ x: FamilleEssai, _ f: WidgetFamily) -> CGSize {
        switch f {
        case .systemSmall: return CGSize(width: x.s, height: x.s)
        case .systemMedium: return CGSize(width: x.m, height: x.s)
        case .systemLarge: return CGSize(width: x.m, height: x.l)
        case .accessoryCircular: return CGSize(width: x.c, height: x.c)
        case .accessoryRectangular: return CGSize(width: x.r, height: x.c)
        default: return CGSize(width: x.r * 1.45, height: 24)
        }
    }
    private func cadre<V: View>(_ x: FamilleEssai, _ f: WidgetFamily, @ViewBuilder _ vue: () -> V) -> some View {
        let t = taille(x, f)
        return vue()
            .frame(width: t.width, height: t.height)
            .foregroundStyle(f.surEcranVerrouille ? AnyShapeStyle(.white) : AnyShapeStyle(.primary))
            .tint(f.surEcranVerrouille ? .white : nil)
            .clipShape(RoundedRectangle(cornerRadius: f.surEcranVerrouille ? (f == .accessoryCircular ? t.height / 2 : 14) : 24, style: .continuous))
    }

    var body: some View {
        ZStack {
            if page >= 500 {
                LinearGradient(colors: [Color(hex: 0x2B2350), Color(hex: 0x6B4A8E), Color(hex: 0xD98CA6)], startPoint: .top, endPoint: .bottom).ignoresSafeArea()
            } else {
                LinearGradient(colors: [Color(hex: 0xC9B8F5), Color(hex: 0xF6C9D8), Color(hex: 0xFCE3C4)], startPoint: .topLeading, endPoint: .bottomTrailing).ignoresSafeArea()
            }
            if let x {
                VStack(spacing: 12) {
                    Text("\(x.n). \(x.titre)").font(.system(size: 13, weight: .semibold)).foregroundStyle(page >= 500 ? .white : .black)
                    contenu(x).dynamicTypeSize(x.grand ? .accessibility3 : .large)
                }
            } else {
                Text("Famille introuvable (\(FamilleEssai.toutes.count))")
            }
        }
        .task {
            guard page / 100 == 4, let x else { return }
            var c: [String: CarteRendue] = [:]
            for (cle, f) in [("s", WidgetFamily.systemSmall), ("m", .systemMedium), ("l", .systemLarge)] {
                c[cle] = await CarteProches.pour(x.etat, f: f, widget: taille(x, f))
            }
            cartes = c
        }
    }

    private func avecCarte(_ e: Entree, _ cle: String) -> Entree {
        var y = e
        y.carte = cartes[cle]
        return y
    }

    @ViewBuilder
    private func contenu(_ x: FamilleEssai) -> some View {
        let e = entree(x)
        let u = EntreeUrgences(date: e.date, principal: x.urgence)
        switch page / 100 {
        case 1:
            HStack(spacing: 16) {
                cadre(x, .systemSmall) { VueMaison(e: e, f: .systemSmall) }
                cadre(x, .systemSmall) { VueHumeur(e: e, f: .systemSmall) }
            }
            cadre(x, .systemMedium) { VueMaison(e: e, f: .systemMedium) }
            cadre(x, .systemMedium) { VueHumeur(e: e, f: .systemMedium) }
            cadre(x, .systemMedium) { VueDates(e: e, f: .systemMedium) }
        case 2:
            cadre(x, .systemLarge) { VueFamille(e: e, f: .systemLarge) }
            cadre(x, .systemMedium) { VueFamille(e: e, f: .systemMedium) }
            cadre(x, .systemMedium) { VueAFaire(e: e, f: .systemMedium) }
        case 3:
            cadre(x, .systemLarge) { VueRepas(e: e, f: .systemLarge) }
            cadre(x, .systemMedium) { VueSondage(e: e, f: .systemMedium) }
            HStack(spacing: 16) {
                cadre(x, .systemSmall) { VueDates(e: e, f: .systemSmall) }
                cadre(x, .systemSmall) { VueCompagnon(e: e, f: .systemSmall) }
            }
        case 4:
            HStack(spacing: 16) {
                cadre(x, .systemSmall) { VueOu(e: avecCarte(e, "s"), f: .systemSmall) }
                cadre(x, .systemSmall) { VueUrgences(e: u, f: .systemSmall) }
            }
            cadre(x, .systemMedium) { VueOu(e: avecCarte(e, "m"), f: .systemMedium) }
            cadre(x, .systemLarge) { VueOu(e: avecCarte(e, "l"), f: .systemLarge) }
        default:
            Text("9:41").font(.system(size: 76, weight: .semibold, design: .rounded)).foregroundStyle(.white)
            cadre(x, .accessoryInline) { VueSerie(e: e, f: .accessoryInline) }
            cadre(x, .accessoryInline) { VueFamille(e: e, f: .accessoryInline) }
            cadre(x, .accessoryInline) { VueDates(e: e, f: .accessoryInline) }
            HStack(spacing: 10) {
                cadre(x, .accessoryCircular) { VueSerie(e: e, f: .accessoryCircular) }
                cadre(x, .accessoryCircular) { VueHumeur(e: e, f: .accessoryCircular) }
                cadre(x, .accessoryCircular) { VueDates(e: e, f: .accessoryCircular) }
                cadre(x, .accessoryCircular) { VueUrgences(e: u, f: .accessoryCircular) }
            }
            HStack(spacing: 10) {
                cadre(x, .accessoryRectangular) { VueSerie(e: e, f: .accessoryRectangular) }
                cadre(x, .accessoryRectangular) { VueFamille(e: e, f: .accessoryRectangular) }
            }
            cadre(x, .accessoryRectangular) { VueDates(e: e, f: .accessoryRectangular) }
            Spacer().frame(height: 14)
            cadre(x, .systemMedium) { VueCompagnon(e: e, f: .systemMedium) }
            cadre(x, .systemMedium) { VueUrgences(e: u, f: .systemMedium) }
        }
    }
}
