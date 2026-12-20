import AppIntents
import SwiftUI
import WidgetKit

/// Le compagnon de la famille : une friandise depuis l'écran d'accueil.
struct VueCompagnon: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            Group {
                if let c = etat.compagnon { if f == .systemMedium { moyen(c, etat: etat) } else { compagnon(c) } } else { aucun }
            }
            .bandeau(e)
            .fond(f) { Theme.aurore }
            // le toucher ouvre sa page (Elisa, 15 déc.) : le nourrir, le caresser, racheter des friandises, ou en adopter un
            .widgetURL(Partage.lien("compagnon"))
        } else {
            VueVide(e: e, f: f, titre: "Notre compagnon")
        }
    }

    private var aucun: some View {
        VStack(spacing: 4) {
            Art("pet-panda").frame(height: 56).opacity(0.5)
            Text("Pas encore de compagnon").font(rond(13)).foregroundStyle(Theme.encre).multilineTextAlignment(.center)
            Text("Adoptez-en un dans NIDOO").font(rond(10.5, .medium)).foregroundStyle(Theme.brume).multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    /// Le moyen (20 déc.) : le compagnon en grand, son amour, et la friandise d'un toucher.
    private func moyen(_ c: Etat.Compagnon, etat: Etat) -> some View {
        HStack(spacing: 14) {
            Art("pet-\(c.e)").frame(width: 112, height: 112)
            VStack(alignment: .leading, spacing: 4) {
                Text("Notre compagnon").font(rond(11, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.7)
                Text(c.n).font(rond(20)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
                HStack(spacing: 4) {
                    Image(systemName: "heart.fill").font(.system(size: 12)).foregroundStyle(Theme.rose)
                    Text("\(c.a) d’amour").font(rond(13)).foregroundStyle(Theme.rose).contentTransition(.numericText()).invalidatableContent()
                }
                Spacer(minLength: 0)
                if c.friandises > 0 {
                    Button(intent: DonnerFriandise()) {
                        Pilule {
                            HStack(spacing: 5) {
                                Art("friandises").frame(width: 18, height: 20)
                                Text("Une friandise").font(rond(13)).foregroundStyle(Theme.encre)
                                Text("×\(c.friandises)").font(rond(11.5, .semibold)).foregroundStyle(Theme.brume).contentTransition(.numericText()).invalidatableContent()
                            }
                        }
                    }
                    .buttonStyle(.plain)
                } else {
                    Text("Plus de friandises : passe à la boutique").font(rond(11, .medium)).foregroundStyle(Theme.brume).lineLimit(2)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        }
    }

    private func compagnon(_ c: Etat.Compagnon) -> some View {
        VStack(spacing: 3) {
            Art("pet-\(c.e)").frame(height: 60)
            HStack(spacing: 5) {
                Text(c.n).font(rond(14.5)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
                HStack(spacing: 2) {
                    Image(systemName: "heart.fill").font(.system(size: 10)).foregroundStyle(Theme.rose)
                    Text("\(c.a)").font(rond(12)).foregroundStyle(Theme.rose).contentTransition(.numericText())
                }
            }
            if c.friandises > 0 {
                Button(intent: DonnerFriandise()) {
                    Pilule {
                        HStack(spacing: 4) {
                            Art("friandises").frame(width: 17, height: 19)
                            Text("Friandise").font(rond(12.5)).foregroundStyle(Theme.encre)
                            Text("×\(c.friandises)").font(rond(11, .semibold)).foregroundStyle(Theme.brume)
                        }
                    }
                }
                .buttonStyle(.plain)
            } else {
                Text("Plus de friandises : passe à la boutique").font(rond(10.5, .medium)).foregroundStyle(Theme.brume).multilineTextAlignment(.center).lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

// ───────── Le potager ─────────

/// « Notre potager » (Elisa, 18 déc. : « faire un widget plante pour cet écran, comme celui du chien ») : les trois
/// carrés de la famille, et le geste du jour d'un toucher : arroser, ou récolter ce qui est mûr. Toucher ailleurs : la
/// page du potager (pour semer, ou l'ouvrir).
struct VuePotager: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            Group {
                if let p = etat.potager {
                    if f.surEcranVerrouille { verrouille(p, etoiles: etat.famille.e) }
                    else if f == .systemMedium { moyen(p, etoiles: etat.famille.e) } else { petit(p, etoiles: etat.famille.e) }
                } else if f.surEcranVerrouille {
                    Label("Notre potager", systemImage: "leaf.fill")
                } else {
                    // un état gardé d'avant ce widget : l'appli le renverra en s'ouvrant
                    VStack(spacing: 6) {
                        Art("plant-pousse").frame(height: 46)
                        Text("Notre potager").font(rond(14)).foregroundStyle(Theme.encre)
                        Text("Ouvre NIDOO pour le voir ici").font(rond(10.5, .medium)).foregroundStyle(Theme.brume).multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
            .bandeau(e)
            .fond(f) { Theme.prairie }
            .widgetURL(Partage.lien("potager"))
        } else {
            VueVide(e: e, f: f, titre: "Notre potager")
        }
    }

    // ── ce qu'il y a à faire aujourd'hui ──

    private enum Geste {
        case ferme, semer, arroser, arrose
        case recolter(Etat.Potager.Carre)
    }

    private func geste(_ p: Etat.Potager) -> Geste {
        if !p.ouvert { return .ferme }
        if let mur = p.carres.first(where: { $0.mur }) { return .recolter(mur) }
        if p.carres.isEmpty { return .semer }
        return p.arrose ? .arrose : .arroser
    }

    private func titre(_ p: Etat.Potager, etoiles: Int) -> String {
        switch geste(p) {
        case .ferme: return etoiles >= p.palier ? "Prêt à ouvrir\u{00A0}!" : "Notre potager"
        case .semer: return "Rien de planté"
        case .arroser: return "Elles ont soif\u{00A0}!"
        case .arrose: return p.tousOntArrose ? "Pousse ×2\u{00A0}!" : "C’est arrosé\u{00A0}!"
        case .recolter(let c): return Plantes.pret(c.p)
        }
    }

    private func detail(_ p: Etat.Potager, etoiles: Int) -> String {
        switch geste(p) {
        case .ferme: return etoiles >= p.palier ? "Ouvrez-le dans NIDOO." : "Il s’ouvre à \(p.palier) étoiles."
        case .semer: return "Touche pour choisir tes graines."
        case .arroser: return p.famille >= 2 ? "Tous ensemble\u{00A0}: ça pousse ×2." : "Un arrosage, et tout pousse."
        case .arrose:
            if p.famille < 2 { return "Ça a poussé. À demain\u{00A0}!" }
            if p.tousOntArrose { return "Toute la famille a arrosé." }
            return "Encore \(p.famille - p.arroseurs) pour la pousse ×2."
        case .recolter(let c): return "+\(c.r) étoiles pour la maison."
        }
    }

    // ── le bouton (ou ce qui en tient lieu) ──

    @ViewBuilder
    private func bouton(_ p: Etat.Potager, etoiles: Int) -> some View {
        switch geste(p) {
        case .ferme:
            Jauge(valeur: min(etoiles, p.palier), sur: p.palier)
        case .semer:
            Pilule {
                HStack(spacing: 4) {
                    Image(systemName: "plus.circle.fill").font(.system(size: 13, weight: .bold)).foregroundStyle(Theme.vertFonce)
                    Text("Semer").font(rond(12.5)).foregroundStyle(Theme.encre)
                }
            }
        case .arroser:
            Button(intent: ArroserPotager()) {
                Pilule(teinte: Color(hex: 0xE4F3FF)) {
                    HStack(spacing: 4) {
                        Image(systemName: "drop.fill").font(.system(size: 12, weight: .bold)).foregroundStyle(Color(hex: 0x3B8FD9))
                        Text("Arroser").font(rond(12.5)).foregroundStyle(Color(hex: 0x17629C))
                        Text("+1").font(rond(11, .semibold)).foregroundStyle(Color(hex: 0x17629C).opacity(0.7))
                        Art("picto-etoile").frame(width: 13, height: 13)
                    }
                }
            }
            .buttonStyle(.plain)
        case .arrose:
            Pilule(teinte: .white.opacity(0.7)) {
                HStack(spacing: 4) {
                    Image(systemName: "checkmark.circle.fill").font(.system(size: 13, weight: .bold)).foregroundStyle(Theme.vert)
                    Text(p.famille >= 2 && !p.tousOntArrose ? "\(p.arroseurs)/\(p.famille) ont arrosé" : "À demain").font(rond(12)).foregroundStyle(Theme.vertFonce)
                        .lineLimit(1).minimumScaleFactor(0.8)
                }
            }
        case .recolter(let c):
            Button(intent: RecolterPotager(c: c.c)) {
                Pilule(teinte: Color(hex: 0xF8C64A)) {
                    HStack(spacing: 4) {
                        Text("Récolter").font(rond(12.5)).foregroundStyle(Color(hex: 0x3B2A06))
                        Text("+\(c.r)").font(rond(11, .semibold)).foregroundStyle(Color(hex: 0x3B2A06).opacity(0.7))
                        Art("picto-etoile").frame(width: 13, height: 13)
                    }
                }
            }
            .buttonStyle(.plain)
        }
    }

    // ── sur l'écran verrouillé (Elisa, 20 déc.) : le geste du jour d'un toucher, comme sur l'écran d'accueil ──

    /// Ce que montre l'anneau : la pousse moyenne des carrés, ou les étoiles avant l'ouverture.
    private func avancee(_ p: Etat.Potager, etoiles: Int) -> Double {
        if !p.ouvert { return min(1, Double(etoiles) / Double(max(1, p.palier))) }
        guard !p.carres.isEmpty else { return 0 }
        return p.carres.map { min(1, Double($0.g) / Double(max(1, $0.m))) }.reduce(0, +) / Double(p.carres.count)
    }

    private func symbole(_ p: Etat.Potager) -> String {
        switch geste(p) {
        case .ferme: return "lock.fill"
        case .semer: return "plus"
        case .arroser: return "drop.fill"
        case .arrose: return "checkmark"
        case .recolter: return "star.fill"
        }
    }

    /// Arroser ou récolter se fait d'un toucher, sans déverrouiller ; sinon, le toucher ouvre la page du potager.
    @ViewBuilder
    private func avecGeste<V: View>(_ p: Etat.Potager, @ViewBuilder _ contenu: () -> V) -> some View {
        switch geste(p) {
        case .arroser: Button(intent: ArroserPotager()) { contenu() }.buttonStyle(.plain)
        case .recolter(let c): Button(intent: RecolterPotager(c: c.c)) { contenu() }.buttonStyle(.plain)
        default: contenu()
        }
    }

    @ViewBuilder
    private func verrouille(_ p: Etat.Potager, etoiles: Int) -> some View {
        switch f {
        case .accessoryInline:
            Label(titre(p, etoiles: etoiles), systemImage: symbole(p))
        case .accessoryCircular:
            avecGeste(p) {
                Gauge(value: avancee(p, etoiles: etoiles)) {
                    Image(systemName: symbole(p)).font(.system(size: 16, weight: .bold))
                }
                .gaugeStyle(.accessoryCircularCapacity)
                .accessibilityLabel(titre(p, etoiles: etoiles))
            }
        default:
            avecGeste(p) {
                VStack(alignment: .leading, spacing: 2) {
                    Label(titre(p, etoiles: etoiles), systemImage: symbole(p))
                        .font(.headline)
                        .lineLimit(1)
                        .minimumScaleFactor(0.75)
                    if p.ouvert && !p.carres.isEmpty {
                        // une jauge par carré, de la graine à la récolte
                        HStack(spacing: 5) {
                            ForEach(p.carres) { c in
                                Gauge(value: min(1, Double(c.g) / Double(max(1, c.m)))) { EmptyView() }
                                    .gaugeStyle(.accessoryLinearCapacity)
                            }
                        }
                        Text(detail(p, etoiles: etoiles)).font(.caption).lineLimit(1).minimumScaleFactor(0.75)
                    } else {
                        Text(detail(p, etoiles: etoiles)).font(.caption).lineLimit(2).minimumScaleFactor(0.75)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
    }

    // ── les deux tailles ──

    private func petit(_ p: Etat.Potager, etoiles: Int) -> some View {
        VStack(spacing: 6) {
            BacPotager(carres: p.carres, ouvert: p.ouvert, plante: 50)
            Text(titre(p, etoiles: etoiles))
                .font(rond(14)).foregroundStyle(Theme.encre)
                .lineLimit(1).minimumScaleFactor(0.7)
            bouton(p, etoiles: etoiles)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private func moyen(_ p: Etat.Potager, etoiles: Int) -> some View {
        HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 4) {
                    Art("plant-pousse").frame(width: 17, height: 17)
                    Text("Notre potager").font(rond(12)).foregroundStyle(Theme.vertFonce)
                }
                Text(titre(p, etoiles: etoiles))
                    .font(rond(17)).foregroundStyle(Theme.encre)
                    .lineLimit(1).minimumScaleFactor(0.75)
                Text(detail(p, etoiles: etoiles))
                    .font(rond(11.5, .medium)).foregroundStyle(Theme.brume)
                    .lineLimit(2).fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 4)
                bouton(p, etoiles: etoiles)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            BacPotager(carres: p.carres, ouvert: p.ouvert, plante: 54, etiquettes: true)
                .frame(width: 172)
        }
    }
}

/// Les trois carrés, dans leur bac en bois : ce qui pousse dans chacun (fermé : ce qu'on y plantera, en pâle).
struct BacPotager: View {
    let carres: [Etat.Potager.Carre]
    let ouvert: Bool
    var plante: CGFloat = 44
    /// sous chaque carré : où il en est (2/4, Prêt)
    var etiquettes = false

    var body: some View {
        VStack(spacing: 5) {
            ZStack(alignment: .bottom) {
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .fill(Theme.bois)
                    .overlay(
                        RoundedRectangle(cornerRadius: 8, style: .continuous)
                            .fill(Color(hex: ouvert ? 0x6E4A2E : 0x5A3B22))
                            .padding(4.5)
                    )
                    .frame(height: plante * 0.6)
                HStack(alignment: .bottom, spacing: 0) {
                    ForEach(0..<3, id: \.self) { n in
                        place(n).frame(maxWidth: .infinity)
                    }
                }
                .padding(.horizontal, 3)
                .padding(.bottom, plante * 0.1)
            }
            // la même hauteur, planté ou pas : le widget ne saute pas d'un jour à l'autre
            .frame(height: plante * 1.1, alignment: .bottom)
            .overlay(alignment: .topTrailing) {
                if !ouvert {
                    Image(systemName: "lock.fill")
                        .font(.system(size: plante * 0.24, weight: .bold))
                        .foregroundStyle(Color(hex: 0x8F5F06))
                        .frame(width: plante * 0.5, height: plante * 0.5)
                        .background(Circle().fill(Color(hex: 0xFFF3D0)).overlay(Circle().strokeBorder(Color(hex: 0xF5B82E), lineWidth: 1.5)))
                        .offset(x: 4, y: -2)
                }
            }
            if etiquettes && ouvert {
                HStack(spacing: 0) {
                    ForEach(0..<3, id: \.self) { n in
                        etiquette(n).frame(maxWidth: .infinity)
                    }
                }
            }
        }
    }

    @ViewBuilder
    private func place(_ n: Int) -> some View {
        if !ouvert {
            Art("bac-\(Plantes.dansLeCarre[n])")
                .frame(width: plante, height: plante, alignment: .bottom)
                .saturation(0.3)
                .opacity(0.7)
        } else if let c = carres.first(where: { $0.c == n }) {
            Art(c.image).frame(width: plante, height: plante, alignment: .bottom)
        } else {
            // un carré vide : un « + » posé sur la terre
            Image(systemName: "plus")
                .font(.system(size: plante * 0.2, weight: .heavy))
                .foregroundStyle(.white.opacity(0.9))
                .frame(width: plante * 0.4, height: plante * 0.4)
                .background(Circle().fill(.white.opacity(0.2)))
                .padding(.bottom, plante * 0.02)
        }
    }

    @ViewBuilder
    private func etiquette(_ n: Int) -> some View {
        let c = carres.first(where: { $0.c == n })
        let texte = c.map { $0.mur ? "Prêt\u{00A0}!" : "\(min($0.g, $0.m))/\($0.m)" } ?? "À semer"
        Text(texte)
            .font(rond(10.5, .bold))
            .foregroundStyle(c?.mur == true ? Color(hex: 0x3B2A06) : Theme.vertFonce)
            .lineLimit(1).minimumScaleFactor(0.8)
            .padding(.horizontal, 7)
            .padding(.vertical, 2.5)
            .background(Capsule().fill(c?.mur == true ? Color(hex: 0xF8C64A) : .white.opacity(0.75)))
    }
}

/// La barre des étoiles, tant que le potager est fermé : « 9 / 50 ★ ».
struct Jauge: View {
    let valeur: Int
    let sur: Int

    var body: some View {
        ZStack {
            Capsule().fill(.white)
            GeometryReader { g in
                Capsule()
                    .fill(LinearGradient(colors: [Color(hex: 0xD8F0DC), Color(hex: 0xBFE5C6)], startPoint: .leading, endPoint: .trailing))
                    .frame(width: max(g.size.height, g.size.width * CGFloat(valeur) / CGFloat(max(1, sur))))
            }
            HStack(spacing: 3) {
                Text("\(valeur) / \(sur)").font(rond(12.5)).foregroundStyle(Theme.vertFonce).monospacedDigit()
                Art("picto-etoile").frame(width: 13, height: 13)
            }
        }
        .frame(height: 31)
        .clipShape(Capsule())
        .shadow(color: Theme.violetFonce.opacity(0.12), radius: 3, y: 1.5)
    }
}

/// Les plantes du potager, dites comme dans l'appli (lib/data.ts).
enum Plantes {
    /// ce qu'on plantera dans chaque carré, tant qu'il est fermé (lib/potager.ts, CARRES)
    static let dansLeCarre = ["carotte", "salade", "tournesol"]

    static func nom(_ p: String) -> String {
        switch p {
        case "carotte": return "Carottes"
        case "salade": return "Salade"
        case "tournesol": return "Tournesol"
        case "tomate": return "Tomates"
        case "fraise": return "Fraises"
        case "citrouille": return "Citrouille"
        default: return p.capitalized
        }
    }

    /// « Fraises prêtes ! »
    static func pret(_ p: String) -> String {
        switch p {
        case "salade", "citrouille": return "\(nom(p)) prête\u{00A0}!"
        case "tournesol": return "Tournesol prêt\u{00A0}!"
        default: return "\(nom(p)) prêtes\u{00A0}!"
        }
    }
}

extension Theme {
    static let prairie = degrade(0xF5FBEF, 0xD3EBC5)
    static let vertFonce = Color(hex: 0x236345)
    static let bois = LinearGradient(colors: [Color(hex: 0xB98256), Color(hex: 0x8A5A35)], startPoint: .top, endPoint: .bottom)
}
