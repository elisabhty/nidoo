import SwiftUI
import UIKit
import WidgetKit

// La famille fait coucou devant la maison, quelques secondes, puis ne bouge plus (Elisa, 27 déc. : « elle peut juste faire coucou
// au début, et après c'est bon »). iOS ne dit pas à un widget qu'on le regarde : le coucou part quand on quitte Nidoo, donc quand
// on arrive sur l'écran d'accueil, et quand on vient de poser le widget. Chacun a deux images, faites par l'appli
// (src/lib/scenesVivantes.ts) : lui le bras levé, et son avant-bras, que le widget balance autour du coude.

enum Coucou {
    /// Six battements, un par seconde.
    static let duree = 6

    /// Quand il a commencé ; nil : pas de coucou. (`famille` : le petit et le moyen ont chacun le leur.) Le widget redessiné en
    /// plein coucou, parce que la maison a du nouveau, le reprend là où il en était.
    static func depart(_ d: Date, _ famille: WidgetFamily) -> Date? {
        guard !UIAccessibility.isReduceMotionEnabled else { return nil }
        let r = Partage.reglages, cle = "coucou_depart_\(famille.rawValue)"
        let le = r.double(forKey: "coucou_le"), fait = r.double(forKey: cle), ici = d.timeIntervalSince1970
        // (jamais fait : on vient de poser le widget)
        guard fait == 0 || fait < le else { return ici - fait < Double(duree) ? Date(timeIntervalSince1970: fait) : nil }
        guard fait == 0 || ici - le < 9 else { return nil }
        r.set(ici, forKey: cle)
        return d
    }

    static func chronologie(_ base: Entree, _ depart: Date?) -> Timeline<Entree> {
        let t = Source.chronologie(base, ciel: true)
        guard base.etat != nil, let depart else { return t }
        let passes = max(0, Int(base.date.timeIntervalSince(depart)))
        let debut = (passes..<max(passes, duree)).map { i -> Entree in
            var e = base
            e.date = i == passes ? base.date : depart.addingTimeInterval(Double(i))
            e.coucou = i + 1
            return e
        }
        var repos = base
        repos.date = max(base.date, depart.addingTimeInterval(Double(duree)))
        return Timeline(entries: debut + [repos] + t.entries.filter { $0.date > repos.date }, policy: t.policy)
    }

    /// Lui, le bras levé ; son avant-bras ; où est son coude. nil : l'appli ne les a pas encore dessinés (il reste debout).
    static func images(_ m: Etat.Membre) -> (corps: Image, main: Image, coude: UnitPoint)? {
        if m.a.hasPrefix("exemple:") {
            let n = String(m.a.dropFirst(8))
            guard let c = coudesExemple[n] else { return nil }
            return (Image("coucou-" + n), Image("main-" + n), c)
        }
        guard let p = (Partage.reglages.dictionary(forKey: "coudes") as? [String: [Double]])?[m.id], p.count == 2,
              let corps = UIImage(contentsOfFile: Partage.fichierPerso("coucou-" + m.id).path),
              let main = UIImage(contentsOfFile: Partage.fichierPerso("main-" + m.id).path) else { return nil }
        return (Image(uiImage: corps), Image(uiImage: main), UnitPoint(x: p[0], y: p[1]))
    }
    /// (la famille d'exemple, pour les essais : ci/galerie et ci/film)
    static var coudesExemple: [String: UnitPoint] = [:]
}

/// Un proche qui fait coucou, à la place exacte de sa silhouette : son avant-bras va et vient, et il sautille un peu.
struct Salut: View {
    let vues: (corps: Image, main: Image, coude: UnitPoint)
    let battement: Int
    /// son rang dans la rangée : ils ne saluent pas tous du même côté en même temps
    let rang: Int

    private var place: Int { battement % 3 }
    private var angle: Double { [30.0, -30, 0][place] }
    var body: some View {
        let main = vues.main.resizable()
        switch rang {
        case 1:
            geo(main.clair().rotationEffect(.degrees(angle), anchor: vues.coude).contentTransition(.interpolate)
                .animation(.spring(duration: 0.9, bounce: 0.6), value: place))
        case 2:
            GeometryReader { g in
                let h = g.size.height, l = h * 300 / 264
                ZStack { vues.corps.resizable().clair(); main.clair().rotationEffect(.degrees(angle), anchor: vues.coude) }
                    .frame(width: l, height: h)
                    .position(x: g.size.width / 2, y: h / 2)
            }
            .animation(.spring(duration: 0.9, bounce: 0.6), value: battement)
        case 3:
            geo(main.couleurs().compositingGroup().rotationEffect(.degrees(angle), anchor: vues.coude)
                .animation(.spring(duration: 0.9, bounce: 0.6), value: place))
        case 4:
            geo(ZStack {
                main.couleurs().rotationEffect(.degrees(angle), anchor: vues.coude).id(battement)
                    .transition(.asymmetric(insertion: .modifier(active: Tourne(a: 40, o: vues.coude), identity: Tourne(a: 0, o: vues.coude)), removal: .identity))
            }.animation(.spring(duration: 0.9, bounce: 0.6), value: battement))
        default:
            geo(main.clair().rotationEffect(.degrees(angle), anchor: vues.coude)
                .animation(.spring(duration: 0.9, bounce: 0.6), value: place))
        }
    }
    private func geo<V: View>(_ main: V) -> some View {
        GeometryReader { g in
            let h = g.size.height, l = h * 300 / 264
            ZStack { vues.corps.resizable().couleurs(); main }
                .frame(width: l, height: h)
                .position(x: g.size.width / 2, y: h / 2)
        }
    }
}

struct Tourne: ViewModifier {
    let a: Double, o: UnitPoint
    func body(content: Content) -> some View { content.rotationEffect(.degrees(a), anchor: o) }
}
extension Image {
    @ViewBuilder func clair() -> some View { if #available(iOS 18.0, *) { self.widgetAccentedRenderingMode(.fullColor) } else { self } }
}
struct EssaiNil: ViewModifier {
    let actif: Bool, v: Bool
    func body(content: Content) -> some View { content }
}

struct FournisseurMaison: TimelineProvider {
    func placeholder(in context: Context) -> Entree { .exemple() }

    func getSnapshot(in context: Context, completion: @escaping (Entree) -> Void) {
        if context.isPreview {
            completion(.exemple())
            return
        }
        Task { completion(await Source.entree()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entree>) -> Void) {
        let f = context.family
        Task {
            let depart = Coucou.depart(Date(), f)
            // (le coucou n'attend pas le réseau : avec ce qu'on sait déjà ; s'il y a du nouveau, l'appli le redemande juste après)
            let refusee = Partage.reglages.string(forKey: "cle_refusee") == Partage.cle
            if depart != nil, Partage.branche, !refusee, let etat = Memoire.etat() {
                completion(Coucou.chronologie(Entree(date: Date(), etat: etat, local: Memoire.local), depart))
            } else {
                completion(Coucou.chronologie(await Source.entree(), depart))
            }
        }
    }
}
