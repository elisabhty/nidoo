import SwiftUI
import WidgetKit

// « Urgences » (Elisa, 3 déc., d'après son dessin) : deux boutons, selon ce qu'il faut.
// « Appeler » : NIDOO s'ouvre sur « Qui appeler ? » (mes contacts d'urgence, puis le 112, le 15, le 17, le 18) ;
// l'iPhone demande toujours de confirmer avant d'appeler. « Prévenir » : Messages s'ouvre, mon contact principal et
// le message avec ma position déjà écrits ; rien ne part tant que je n'ai pas touché Envoyer.
// Le widget ne lit rien sur le serveur : il marche sans réseau, et même sans maison. Le prénom du contact principal
// vient de l'appli (NidooPlugin.urgences), qui seule garde mes contacts d'urgence, sur ce téléphone.

enum Urgence {
    static let rouge = Color(hex: 0xC9252C)
    static let rougeFonce = Color(hex: 0xA3161F)
    static let rose = Color(hex: 0xFDE8E8)
    static let roseClair = Color(hex: 0xFFE5E6)
    static let gyrophare = "light.beacon.max.fill"

    /// Le prénom de mon contact principal (nil : pas encore de contact d'urgence).
    static var principal: String? {
        let n = Partage.reglages.string(forKey: "urgence_principal")?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        return n.isEmpty ? nil : n
    }
}

struct EntreeUrgences: TimelineEntry {
    let date: Date
    let principal: String?
}

struct FournisseurUrgences: TimelineProvider {
    func placeholder(in context: Context) -> EntreeUrgences { EntreeUrgences(date: Date(), principal: "Maman") }

    func getSnapshot(in context: Context, completion: @escaping (EntreeUrgences) -> Void) {
        completion(EntreeUrgences(date: Date(), principal: Urgence.principal ?? (context.isPreview ? "Maman" : nil)))
    }

    /// Rien ne change tout seul : l'appli redessine le widget quand mes contacts d'urgence changent.
    func getTimeline(in context: Context, completion: @escaping (Timeline<EntreeUrgences>) -> Void) {
        completion(Timeline(entries: [EntreeUrgences(date: Date(), principal: Urgence.principal)], policy: .never))
    }
}

struct UrgencesWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooUrgences", provider: FournisseurUrgences()) { e in
            Selon { f in VueUrgences(e: e, f: f) }
        }
        .configurationDisplayName("Urgences")
        .description("Appeler : choisis qui appeler, tes proches ou les secours. Prévenir : un message à ton contact principal, avec ta position.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}

struct VueUrgences: View {
    let e: EntreeUrgences
    let f: WidgetFamily

    var body: some View {
        switch f {
        case .accessoryCircular: verrouille
        case .systemSmall: petit
        default: moyen
        }
    }

    /// Sur l'écran verrouillé : le gyrophare, qui ouvre « Qui appeler ? ».
    private var verrouille: some View {
        ZStack {
            DisqueVerrou()
            Image(systemName: "phone.fill").font(.system(size: 23, weight: .bold))
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Urgences : qui appeler ?")
        .fond(f) { Color.clear }
        .widgetURL(Partage.lien("urgences/appeler"))
    }

    /// Le petit : un seul bouton, « Qui appeler ? ».
    private var petit: some View {
        // tout au milieu, un gyrophare plus grand (en haut et en bas, il laissait un trou ; Elisa, 25 déc.)
        VStack(spacing: 0) {
            ZStack {
                Circle().fill(Urgence.rouge)
                Image(systemName: "phone.fill").font(.system(size: 28, weight: .bold)).foregroundStyle(.white)
            }
            .frame(width: 61, height: 61).padding(4).overlay(Circle().strokeBorder(Urgence.rouge.opacity(0.2), lineWidth: 2))
            .padding(.bottom, 8)
            Text("Urgences").font(rond(20, .heavy)).foregroundStyle(Urgence.rouge).lineLimit(1).minimumScaleFactor(0.8)
            Text("Qui appeler ?").font(rond(13, .semibold)).foregroundStyle(Theme.texteDoux).lineLimit(1)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityElement(children: .combine)
        .fond(f) { Theme.degrade(0xFFFFFF, 0xFFF2F2) }
        .widgetURL(Partage.lien("urgences/appeler"))
    }

    /// Le moyen : « Appeler » (qui appeler ?) et « Prévenir » (mon contact principal, avec ma position).
    private var moyen: some View {
        let nom = e.principal
        return VStack(alignment: .leading, spacing: 9) {
            HStack(spacing: 5) {
                Image(systemName: Urgence.gyrophare).font(.system(size: 13, weight: .bold))
                Text("Urgences").font(rond(15, .heavy))
                Spacer(minLength: 6)
                Text(nom.map { "\($0) · contact principal" } ?? "Pas encore de contact d’urgence")
                    .font(rond(12, .semibold))
                    .privacySensitive()
                    .foregroundStyle(Theme.brume)
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
            }
            .foregroundStyle(Urgence.rouge)
            HStack(spacing: 8) {
                Link(destination: Partage.lien("urgences/appeler")) {
                    bouton(icone: "phone.fill", titre: "Appeler", sous: "Qui appeler ?", fond: Urgence.rouge, texte: .white, detail: Urgence.roseClair)
                }
                if let nom {
                    Link(destination: Partage.lien("urgences/prevenir")) {
                        bouton(icone: "message.fill", titre: "Prévenir", sous: "\(nom) + ma position", sinon: "Avec ma position", fond: Urgence.rose, texte: Urgence.rougeFonce, detail: Urgence.rougeFonce)
                            .privacySensitive()
                    }
                } else {
                    Link(destination: Partage.lien("urgences/contact")) {
                        bouton(icone: "person.crop.circle.badge.plus", titre: "Ajouter", sous: "Ton contact d’urgence", fond: Urgence.rose, texte: Urgence.rougeFonce, detail: Urgence.rougeFonce)
                    }
                }
            }
        }
        .fond(f) { Theme.degrade(0xFFFFFF, 0xFFF2F2) }
        .widgetURL(Partage.lien("urgences/appeler"))
    }

    private func bouton(icone: String, titre: String, sous: String, sinon: String? = nil, fond: Color, texte: Color, detail: Color) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Image(systemName: icone).font(.system(size: 23, weight: .semibold))
                Spacer(minLength: 2)
                Image(systemName: "chevron.right").font(.system(size: 11, weight: .bold))
                    .frame(width: 21, height: 21).background(Circle().fill(texte.opacity(0.13)))
                    .accessibilityHidden(true)
            }
            Spacer(minLength: 4)
            Text(titre).font(rond(18, .heavy)).lineLimit(1).minimumScaleFactor(0.8)
            // « Tonton Jean-Philippe + ma p… » : un nom trop long laisse la place à « Avec ma position » (son nom est écrit
            // juste au-dessus)
            ViewThatFits(in: .horizontal) {
                Text(sous).font(rond(11.5, .semibold)).foregroundStyle(detail).lineLimit(1)
                Text(sinon ?? sous).font(rond(11.5, .semibold)).foregroundStyle(detail).lineLimit(1).minimumScaleFactor(0.7)
            }
        }
        .foregroundStyle(texte)
        .padding(11)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .socle(RoundedRectangle(cornerRadius: 17, style: .continuous), fond).contentShape(Rectangle())
        .accessibilityElement(children: .combine)
    }
}
