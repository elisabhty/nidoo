import AppIntents
import SwiftUI
import WidgetKit
#if NOUVEAU
let v = "NEUF"
#else
let v = "ANCIEN"
#endif
struct E: TimelineEntry { var date = Date(); var t: String }
struct P: TimelineProvider {
    let n: String
    func placeholder(in c: Context) -> E { E(t: "place") }
    func getSnapshot(in c: Context, completion: @escaping (E) -> Void) { completion(E(t: "\(v) \(n) fixe")) }
    func getTimeline(in c: Context, completion: @escaping (Timeline<E>) -> Void) { completion(Timeline(entries: [E(t: "\(v) \(n) fixe")], policy: .after(Date().addingTimeInterval(900)))) }
}
struct M: AppEntity {
    var id: String
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Maison"
    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(id)") }
    static var defaultQuery = Q()
}
struct Q: EntityQuery {
    func entities(for ids: [String]) async throws -> [M] { ids.map { M(id: $0) } }
    func suggestedEntities() async throws -> [M] { ["La dernière ouverte", "Les Martin", "Chez Mamie"].map { M(id: $0) } }
    func defaultResult() async -> M? { M(id: "La dernière ouverte") }
}
struct C: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Choisir la maison"
    @Parameter(title: "Maison") var maison: M?
}
struct PI: AppIntentTimelineProvider {
    let n: String
    func placeholder(in c: Context) -> E { E(t: "place") }
    func snapshot(for x: C, in c: Context) async -> E { E(t: "\(v) \(n) \(x.maison?.id ?? "rien")") }
    func timeline(for x: C, in c: Context) async -> Timeline<E> { Timeline(entries: [E(t: "\(v) \(n) \(x.maison?.id ?? "rien")")], policy: .after(Date().addingTimeInterval(900))) }
}
struct V: View { let e: E; var body: some View { Text(e.t).font(.headline).containerBackground(.mint, for: .widget) } }
struct Alpha: Widget {
    var body: some WidgetConfiguration {
        #if NOUVEAU
        AppIntentConfiguration(kind: "alpha", intent: C.self, provider: PI(n: "alpha")) { V(e: $0) }.configurationDisplayName("Alpha").description("a").supportedFamilies([.systemSmall])
        #else
        StaticConfiguration(kind: "alpha", provider: P(n: "alpha")) { V(e: $0) }.configurationDisplayName("Alpha").description("a").supportedFamilies([.systemSmall])
        #endif
    }
}
enum QL: String, AppEnum {
    case taches, courses
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Liste"
    static var caseDisplayRepresentations: [QL: DisplayRepresentation] = [.taches: "Les taches", .courses: "Les courses"]
}
struct M2: AppEntity {
    var id: String
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Maison"
    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(id)") }
    static var defaultQuery = Q2()
}
struct Q2: EntityQuery {
    func entities(for ids: [String]) async throws -> [M2] { ids.map { M2(id: $0) } }
    func suggestedEntities() async throws -> [M2] { ["La dernière ouverte", "Les Martin", "Chez Mamie"].map { M2(id: $0) } }
}
struct LBeta: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Choisir la liste"
    @Parameter(title: "Liste", default: .taches) var liste: QL
    #if NOUVEAU
    @Parameter(title: "Maison") var maison: M?
    #endif
}
struct PBeta: AppIntentTimelineProvider {
    func dit(_ x: LBeta) -> String { "\(v) beta \(x.liste.rawValue)" }
    func placeholder(in c: Context) -> E { E(t: "place") }
    func snapshot(for x: LBeta, in c: Context) async -> E { E(t: dit(x)) }
    func timeline(for x: LBeta, in c: Context) async -> Timeline<E> { NSLog("ESSAIZ %@", dit(x)); return Timeline(entries: [E(t: dit(x))], policy: .after(Date().addingTimeInterval(900))) }
}
struct WBeta: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "beta", intent: LBeta.self, provider: PBeta()) { V(e: $0) }.configurationDisplayName("Beta").description("x").supportedFamilies([.systemSmall])
    }
}
struct LGamma: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Choisir la liste"
    @Parameter(title: "Liste", default: .taches) var liste: QL
}
struct PGamma: AppIntentTimelineProvider {
    func dit(_ x: LGamma) -> String { "\(v) gamma \(x.liste.rawValue)" }
    func placeholder(in c: Context) -> E { E(t: "place") }
    func snapshot(for x: LGamma, in c: Context) async -> E { E(t: dit(x)) }
    func timeline(for x: LGamma, in c: Context) async -> Timeline<E> { NSLog("ESSAIZ %@", dit(x)); return Timeline(entries: [E(t: dit(x))], policy: .after(Date().addingTimeInterval(900))) }
}
struct WGamma: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "gamma", intent: LGamma.self, provider: PGamma()) { V(e: $0) }.configurationDisplayName("Gamma").description("x").supportedFamilies([.systemSmall])
    }
}
struct LDelta: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Choisir la liste"
    @Parameter(title: "Liste", default: .taches) var liste: QL
    #if NOUVEAU
    @Parameter(title: "Maison") var maison: M2?
    #endif
}
struct PDelta: AppIntentTimelineProvider {
    func dit(_ x: LDelta) -> String { "\(v) delta \(x.liste.rawValue)" }
    func placeholder(in c: Context) -> E { E(t: "place") }
    func snapshot(for x: LDelta, in c: Context) async -> E { E(t: dit(x)) }
    func timeline(for x: LDelta, in c: Context) async -> Timeline<E> { NSLog("ESSAIZ %@", dit(x)); return Timeline(entries: [E(t: dit(x))], policy: .after(Date().addingTimeInterval(900))) }
}
struct WDelta: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "delta", intent: LDelta.self, provider: PDelta()) { V(e: $0) }.configurationDisplayName("Delta").description("x").supportedFamilies([.systemSmall])
    }
}
@main struct B: WidgetBundle { var body: some Widget { Alpha(); WBeta(); WGamma(); WDelta() } }
