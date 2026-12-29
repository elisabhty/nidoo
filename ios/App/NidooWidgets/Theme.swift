import SwiftUI
import UIKit
import WidgetKit

extension Color {
    init(hex: UInt32, opacite: Double = 1) {
        self.init(.sRGB, red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255, opacity: opacite)
    }
}

/// Les couleurs et les formes de NIDOO, les mêmes que dans l'appli.
enum Theme {
    static let encre = Color(hex: 0x1D1A2B)
    static let brume = Color(hex: 0x6F6A85)
    static let violet = Color(hex: 0x8E6FF0)
    static let violetFonce = Color(hex: 0x6646CC)
    static let rose = Color(hex: 0xE77BA0)
    static let peche = Color(hex: 0xF58B5C)
    static let vert = Color(hex: 0x3FAE6A)
    static let or = Color(hex: 0xF5B700)
    static let rouge = Color(hex: 0xE5484D)

    /// La couleur d'un proche : (clair, soutenu, vif).
    static func teinte(_ cle: String?) -> (clair: Color, soutenu: Color, vif: Color) {
        switch cle {
        case "peche": return (Color(hex: 0xFFEEE2), Color(hex: 0xFFD0B3), Color(hex: 0xF58B5C))
        case "mousse": return (Color(hex: 0xE6F5E9), Color(hex: 0xC3E6CB), Color(hex: 0x62B67A))
        case "ciel": return (Color(hex: 0xE3F1FC), Color(hex: 0xBDDDF7), Color(hex: 0x5AA3E0))
        case "rose": return (Color(hex: 0xFDE6EE), Color(hex: 0xF9C4D5), Color(hex: 0xE77BA0))
        case "soleil": return (Color(hex: 0xFDF3D2), Color(hex: 0xF9E19B), Color(hex: 0xE0B02F))
        default: return (Color(hex: 0xEFE8FD), Color(hex: 0xD5C6F7), Color(hex: 0x9B7FEA))
        }
    }

    // Les mêmes, pour un texte posé directement sur le fond du widget : clairs quand l'iPhone a retiré ce fond (TexteDuFond).
    static let texte = TexteDuFond(clair: encre, noir: .white)
    static let texteDoux = TexteDuFond(clair: brume, noir: Color(hex: 0xD9D2EC))
    static let texteViolet = TexteDuFond(clair: violetFonce, noir: Color(hex: 0xCDBDFF))

    static func degrade(_ haut: UInt32, _ bas: UInt32) -> LinearGradient {
        LinearGradient(colors: [Color(hex: haut), Color(hex: bas)], startPoint: .topLeading, endPoint: .bottomTrailing)
    }

    static func degrade(proche m: Etat.Membre?) -> LinearGradient {
        let t = teinte(m?.c)
        return LinearGradient(colors: [t.clair, t.soutenu], startPoint: .top, endPoint: .bottom)
    }

    static let lavande = degrade(0xFFFAFF, 0xE6DCFB)
    static let aurore = degrade(0xFFF1DE, 0xFFD4E5)
    static let menthe = degrade(0xF5FFF9, 0xCFEFE4)
    static let miel = degrade(0xFFFAEE, 0xFFE5AD)
}

/// La police des textes de l'appli, Plus Jakarta Sans (Elisa, 25 déc. : « j'aime pas du tout la police »). Les fichiers :
/// Polices/, faits par scripts/widgets_polices.py ; ils ont la hauteur de ligne de celle d'Apple.
func rond(_ taille: CGFloat, _ poids: Font.Weight = .bold) -> Font {
    let style = poids == .heavy || poids == .black ? "ExtraBold" : poids == .bold ? "Bold" : poids == .semibold ? "SemiBold" : "Medium"
    return .custom("NidooTexte-\(style)", fixedSize: taille)
}

/// L'écriture à la main des légendes, sous les photos (Elisa, 25 déc. : « une petite légende manuscrite sous la photo »).
/// Plus fine que `rond` : il lui faut une taille un tiers plus grande.
func manuscrit(_ taille: CGFloat) -> Font { .custom("NidooMain-Bold", fixedSize: taille) }

/// Un texte écrit à la main, coupé en lignes ici même : ses lettres penchent et dépassent de leur boîte, et iOS rognait la
/// dernière de chaque ligne (« Notre fou rir »). Chaque ligne a donc une espace de chaque côté, qu'on ne voit pas.
struct ALaMain: View {
    let lignes: [String]
    let taille: CGFloat

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(lignes.enumerated()), id: \.offset) { _, l in
                Text(verbatim: "\u{00A0}\(l)\u{00A0}").font(manuscrit(taille)).lineLimit(1).fixedSize()
                    .padding(.horizontal, -Self.largeur("\u{00A0}", taille))
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(lignes.joined(separator: " "))
    }

    /// La plus grande des tailles où tout tient ; aucune : la dernière, sur autant de lignes que possible, et « … ».
    init(_ t: String, largeur: CGFloat, hauteur: CGFloat, tailles: [CGFloat]) {
        let toutes = tailles.map { ($0, Self.couper(t, $0, largeur)) }
        if let (n, l) = toutes.first(where: { Self.tient($0.1, $0.0, largeur, hauteur) }) {
            taille = n
            lignes = l
        } else {
            let n = tailles.last ?? 14
            let l = Self.couper(t, n, largeur)
            let place = max(1, Int(hauteur / (n * Self.ligne) + 0.02))
            taille = n
            lignes = l.count <= place && l.count > 1 ? l : Array(l.prefix(place - 1)) + [Self.abreger(l.dropFirst(place - 1).joined(separator: " "), n, largeur)]
        }
    }

    /// La hauteur d'une ligne, pour une taille de 1 (scripts/widgets_polices.py).
    static let ligne: CGFloat = 0.98

    static func tient(_ t: String, largeur: CGFloat, hauteur: CGFloat, taille: CGFloat) -> Bool { tient(couper(t, taille, largeur), taille, largeur, hauteur) }

    private static func tient(_ l: [String], _ taille: CGFloat, _ largeur: CGFloat, _ hauteur: CGFloat) -> Bool {
        CGFloat(l.count) * taille * ligne <= hauteur + 0.5 && !l.contains { Self.largeur($0, taille) + taille * 0.2 > largeur }
    }

    static func largeur(_ t: String, _ taille: CGFloat) -> CGFloat {
        let police = UIFont(name: "NidooMain-Bold", size: taille) ?? .systemFont(ofSize: taille)
        return (t as NSString).size(withAttributes: [.font: police]).width
    }

    private static func couper(_ t: String, _ taille: CGFloat, _ largeur: CGFloat) -> [String] {
        var lignes: [String] = []
        for mot in t.split(whereSeparator: { $0 == " " || $0.isNewline }).map(String.init) {
            if let derniere = lignes.last, Self.largeur("\(derniere) \(mot)", taille) + taille * 0.2 <= largeur { lignes[lignes.count - 1] = "\(derniere) \(mot)" } else { lignes.append(mot) }
        }
        return lignes
    }

    private static func abreger(_ t: String, _ taille: CGFloat, _ largeur: CGFloat) -> String {
        guard Self.largeur(t, taille) + taille * 0.2 > largeur else { return t }
        var court = t
        while !court.isEmpty, Self.largeur(court + "…", taille) + taille * 0.2 > largeur { court.removeLast() }
        return court.trimmingCharacters(in: .whitespaces) + "…"
    }
}

/// Les espaces, les mêmes dans tous les widgets (Elisa, 20 déc. : « fais attention aux espaces, que ce soit joli ») :
/// la marge du widget est celle d'iOS (16) ; dedans, les écarts reviennent toujours aux mêmes valeurs (4, 8, 12).
enum Esp {
    /// entre une icône et son texte, entre un titre et son sous-titre
    static let xs: CGFloat = 4
    /// entre l'en-tête et le contenu, entre deux lignes d'une liste
    static let s: CGFloat = 8
    /// entre deux blocs
    static let m: CGFloat = 12
    /// la marge du widget
    static let l: CGFloat = 16
}

/// Les tailles de texte, les mêmes partout : une liste garde une seule taille (un nom trop long finit par « … »,
/// il ne rapetisse pas tout seul au milieu des autres).
enum Txt {
    /// le titre d'un widget (« À faire », « Repas de la semaine », « Où sont mes proches ? »)
    static func titre(_ f: WidgetFamily) -> Font { rond(f == .systemSmall ? 14 : 15, .heavy) }
    /// une ligne de liste (une tâche, une course, un plat)
    static let ligne = rond(13, .semibold)
    /// ce qui précise une ligne (« il y a 4 min », « Dans 5 jours »)
    static let detail = rond(11.5, .medium)
    /// « Voir les 7 autres dans NIDOO »
    static let lien = rond(12, .semibold)
}

/// Un écart qui grandit avec la place libre, de `min` à `max` : les lignes se répartissent dans le widget au lieu de
/// rester collées en haut avec un vide en bas ; au-delà du plafond, le reste de la place va sous le contenu.
struct Ecart: View {
    var min: CGFloat = Esp.xs
    var max: CGFloat = Esp.m
    var body: some View { Spacer(minLength: min).frame(maxHeight: max) }
}

/// « Voir les 7 autres dans NIDOO › », en violet (on touche), le même partout.
struct VoirPlus: View {
    let texte: String
    let chemin: String
    var body: some View {
        Vers(chemin) {
            HStack(spacing: 3) {
                Text(texte).font(Txt.lien).lineLimit(1)
                Image(systemName: "chevron.right").font(.system(size: 10, weight: .bold))
            }
            .foregroundStyle(Theme.violet)
        }
    }
}

extension View {
    /// Des vues séparées par des écarts souples : utile pour `ForEach` (l'écart ne vient qu'entre deux lignes).
    func ecartDessous(_ dernier: Bool, min: CGFloat = Esp.xs, max: CGFloat = Esp.m) -> some View {
        VStack(spacing: 0) {
            self
            if !dernier { Ecart(min: min, max: max) }
        }
    }
}

/// Où l'on dessine : dans un vrai widget, ou dans la galerie d'aperçus (qui n'a ni marges ni fond de widget).
enum Contexte {
    static var galerie = false
    /// la déco qu'on y essaie (Decos.swift)
    static var decos: [Deco] = []
}

extension WidgetFamily {
    var surEcranVerrouille: Bool {
        switch self {
        case .accessoryCircular, .accessoryRectangular, .accessoryInline: return true
        default: return false
        }
    }
}

// ───────── Sans son fond ─────────
// L'iPhone posé en charge (StandBy) et la voiture (CarPlay) montrent le petit widget sur du noir, sans son fond : « Prochaines
// dates », « Câlins et bisous », « Mon humeur » et « Urgences » y écrivaient en foncé, illisibles (28 déc.).

private struct CleSurNoir: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    /// Le fond est parti, on écrit sur du noir (faux dans une carte claire : Socle).
    var surNoir: Bool { get { self[CleSurNoir.self] } set { self[CleSurNoir.self] = newValue } }
}

/// Une couleur de texte qui s'éclaircit d'elle-même sur du noir.
struct TexteDuFond: ShapeStyle {
    let clair: Color
    let noir: Color
    func resolve(in e: EnvironmentValues) -> Color { e.surNoir ? noir : clair }
}

/// Le fond, dans la galerie d'aperçus : rien quand on y imite StandBy.
private struct FondGalerie<F: View>: ViewModifier {
    @Environment(\.surNoir) private var surNoir
    let dessin: F
    func body(content: Content) -> some View { content.background { if !surNoir { dessin } } }
}

extension View {
    /// Le fond du widget (rien sur l'écran verrouillé, où iOS dessine le sien).
    @ViewBuilder
    func fond<F: View>(_ famille: WidgetFamily, @ViewBuilder _ dessin: () -> F) -> some View {
        if Contexte.galerie {
            if famille.surEcranVerrouille {
                self
            } else {
                self.padding(16).frame(maxWidth: .infinity, maxHeight: .infinity).modifier(FondGalerie(dessin: dessin()))
            }
        } else if famille.surEcranVerrouille {
            self.containerBackground(for: .widget) { Color.clear }
        } else {
            self.containerBackground(for: .widget) { dessin() }
        }
    }

    /// Une scène qui va d'un bord à l'autre du widget (sans les marges d'iOS : contentMarginsDisabled), et son fond.
    @ViewBuilder
    func fondPlein<F: View>(_ famille: WidgetFamily, @ViewBuilder _ dessin: () -> F) -> some View {
        if Contexte.galerie {
            if famille.surEcranVerrouille { self } else { self.frame(maxWidth: .infinity, maxHeight: .infinity).modifier(FondGalerie(dessin: dessin())) }
        } else if famille.surEcranVerrouille {
            self.containerBackground(for: .widget) { Color.clear }
        } else {
            self.containerBackground(for: .widget) { dessin() }
        }
    }

    /// Le fond d'un bouton ou d'une carte. Sur un écran d'accueil teinté (iOS 18), iOS ne garde des couleurs que leur
    /// transparence : un fond plein avalerait le texte posé dessus, il devient un voile.
    func socle<S: Shape>(_ forme: S, _ couleur: Color, ombre: Color = .clear, flou: CGFloat = 0, y: CGFloat = 0) -> some View {
        modifier(Socle(forme: forme, couleur: couleur, ombre: ombre, flou: flou, y: y))
    }

    /// Le message d'erreur d'un bouton, quelques secondes, en bas du widget.
    func bandeau(_ e: Entree) -> some View {
        overlay(alignment: .bottom) {
            if let texte = e.local.erreurVisible(e.date) {
                Text(texte)
                    .font(rond(10.5, .semibold))
                    .foregroundStyle(.white)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                    .padding(.horizontal, 9)
                    .padding(.vertical, 4)
                    .background(Capsule().fill(Theme.rouge))
                    .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
    }
}

struct Socle<S: Shape>: ViewModifier {
    @Environment(\.widgetRenderingMode) private var rendu
    let forme: S
    let couleur: Color
    let ombre: Color
    let flou: CGFloat
    let y: CGFloat

    func body(content: Content) -> some View {
        // (sur une carte claire, on écrit en foncé comme d'habitude)
        content.environment(\.surNoir, false)
            .background(forme.fill(rendu == .accented ? couleur.opacity(0.2) : couleur)
                .shadow(color: rendu == .accented ? .clear : ombre.opacity(0.6), radius: flou, y: min(1.5, y)))
            .overlay {
                if rendu == .fullColor && couleur != .clear {
                    forme.stroke(LinearGradient(colors: [.white.opacity(0.72), .white.opacity(0.12)], startPoint: .top, endPoint: .bottom), lineWidth: 0.8)
                        .allowsHitTesting(false).accessibilityHidden(true)
                }
            }
    }
}

/// Le verre laiteux de l'accueil (« opaline », Elisa, 25 déc. : un violet clair, « limite blanc ») : presque blanc, avec un halo
/// lilas qu'on devine dans deux coins (les mêmes que src/index.css, .pile-du-moment).
struct Opaline: View {
    var body: some View {
        GeometryReader { g in
            let r = max(g.size.width, g.size.height)
            ZStack {
                LinearGradient(colors: [Color(hex: 0xFDFCFF), Color(hex: 0xF3EDFF)], startPoint: .topLeading, endPoint: .bottomTrailing)
                RadialGradient(colors: [Color(hex: 0xD6C6FF, opacite: 0.62), Color(hex: 0xD6C6FF, opacite: 0)], center: UnitPoint(x: 0.96, y: 0.08), startRadius: 0, endRadius: r * 0.62)
                RadialGradient(colors: [Color(hex: 0xDCCEFF, opacite: 0.58), Color(hex: 0xDCCEFF, opacite: 0)], center: UnitPoint(x: 0.02, y: 1), startRadius: 0, endRadius: r * 0.6)
            }
        }
    }
}

/// Un rond de verre : clair et un peu transparent, un reflet en haut, un bord qui prend la lumière, une ombre légère. (Un
/// widget ne peut pas flouter ce qu'il y a derrière lui : le verre est dessiné.)
struct RondDeVerre: ViewModifier {
    @Environment(\.widgetRenderingMode) private var rendu
    @Environment(\.surNoir) private var surNoir

    func body(content: Content) -> some View {
        content.background {
            if rendu == .accented || surNoir {
                Circle().fill(Color.white.opacity(0.16)).overlay(Circle().strokeBorder(Color.white.opacity(0.4), lineWidth: 1))
            } else {
                let ombre = Color(hex: 0x4A3A78, opacite: 1)
                ZStack {
                    // l'ombre, autour seulement : sous un verre transparent, elle le ternirait
                    Circle().fill(.black).shadow(color: ombre.opacity(0.3), radius: 5, y: 3)
                        .overlay(Circle().fill(.black).blendMode(.destinationOut))
                        .compositingGroup()
                    // le verre : la couleur du widget passe au travers ; la lumière entre par le haut, s'assombrit à peine en bas
                    Circle().fill(
                        LinearGradient(colors: [.white.opacity(0.66), .white.opacity(0.24)], startPoint: .topLeading, endPoint: .bottomTrailing)
                            .shadow(.inner(color: .white.opacity(0.9), radius: 4, y: 3))
                            .shadow(.inner(color: ombre.opacity(0.2), radius: 5, y: -3))
                    )
                    // le reflet
                    GeometryReader { g in
                        Ellipse().fill(LinearGradient(colors: [.white.opacity(0.85), .white.opacity(0)], startPoint: .top, endPoint: .bottom))
                            .frame(width: g.size.width * 0.66, height: g.size.height * 0.34)
                            .position(x: g.size.width / 2, y: g.size.height * 0.22)
                    }
                    Circle().strokeBorder(LinearGradient(colors: [.white, Color(hex: 0xA892E0, opacite: 0.4), .white], startPoint: .topLeading, endPoint: .bottomTrailing), lineWidth: 1.5)
                }
            }
        }
    }
}

extension View {
    func verre() -> some View { modifier(RondDeVerre()) }
}

extension Image {
    /// Sur un écran d'accueil teinté (iOS 18), l'illustration garde ses couleurs. Et quand le widget se redessine, elle est
    /// remplacée d'un coup : l'image est relue à chaque fois, et son fondu avec elle-même la faisait clignoter (25 déc.).
    @ViewBuilder
    func couleurs() -> some View {
        if #available(iOS 18.0, *) {
            self.widgetAccentedRenderingMode(.fullColor).contentTransition(.identity)
        } else {
            self.contentTransition(.identity)
        }
    }

    /// La même, pour une image que le widget fait bouger. `couleurs()` remplace l'image d'un coup, et ses tours et ses
    /// déplacements avec : elle saute d'une place à l'autre, sans mouvement (filmé sur un iPhone simulé, 27 déc.).
    @ViewBuilder
    func couleursEnMouvement() -> some View {
        if #available(iOS 18.0, *) { self.widgetAccentedRenderingMode(.fullColor) } else { self }
    }
}

/// Une illustration de l'appli.
struct Art: View {
    let nom: String
    init(_ nom: String) { self.nom = nom }
    var body: some View {
        Image(nom).resizable().couleurs().scaledToFit()
    }
}

/// Les images dessinées par l'appli, lues une seule fois. iOS arrête l'extension des widgets quand elle prend trop de mémoire, et tous
/// les widgets deviennent blancs (Elisa, 29 déc.) : chaque dessin relisait le fichier de chaque proche et en gardait une copie.
enum ImageFichier {
    private final class Lue { let ui: UIImage, le: Date?; init(_ ui: UIImage, _ le: Date?) { self.ui = ui; self.le = le } }
    private static let lues: NSCache<NSString, Lue> = {
        let c = NSCache<NSString, Lue>()
        c.totalCostLimit = 5 << 20
        return c
    }()

    static func lire(_ chemin: String) -> UIImage? {
        let le = (try? FileManager.default.attributesOfItem(atPath: chemin))?[.modificationDate] as? Date
        if let l = lues.object(forKey: chemin as NSString), l.le == le { return l.ui }
        guard let ui = UIImage(contentsOfFile: chemin) else { return nil }
        lues.setObject(Lue(ui, le), forKey: chemin as NSString, cost: Int(ui.size.width * ui.scale * ui.size.height * ui.scale) * 4)
        return ui
    }
    static func perso(_ id: String) -> UIImage? { lire(Partage.fichierPerso(id).path) }
}

enum Persos {
    /// Le buste d'un proche : dessiné par l'appli (groupe d'apps), ou d'exemple (catalogue d'images).
    static func image(_ m: Etat.Membre) -> Image? {
        if m.a.hasPrefix("exemple:") { return Image(String(m.a.dropFirst(8))) }
        if let ui = ImageFichier.perso(m.id) { return Image(uiImage: ui) }
        return nil
    }
}

/// La pastille ronde d'un proche, avec son humeur du jour.
struct Pastille: View {
    let m: Etat.Membre?
    var taille: CGFloat = 44
    var humeur = true

    var body: some View {
        let t = Theme.teinte(m?.c)
        ZStack(alignment: .bottomTrailing) {
            ZStack {
                Circle().fill(LinearGradient(colors: [t.clair, t.soutenu], startPoint: .topLeading, endPoint: .bottomTrailing))
                if let m, let image = Persos.image(m) {
                    image.resizable().couleurs().scaledToFill()
                } else {
                    Text(String((m?.n ?? "?").prefix(1)).uppercased())
                        .font(rond(taille * 0.44))
                        .foregroundStyle(t.vif)
                }
            }
            .frame(width: taille, height: taille)
            .clipShape(Circle())
            .overlay(Circle().strokeBorder(Color.white.opacity(0.95), lineWidth: taille >= 40 ? 2 : 1.2))
            if humeur, taille >= 28, let h = m?.h {
                Art("humeur-\(h)")
                    .frame(width: taille * 0.47, height: taille * 0.47)
                    .background(Circle().fill(Color.white).padding(-1.5))
                    .offset(x: taille * 0.06, y: taille * 0.06)
            }
        }
        .frame(width: taille, height: taille)
    }
}

/// Qui s'occupe d'une tâche, comme dans l'appli (Elisa, 20 déc. : « une maison quand c'est toute la maison, toujours le
/// cadenas quand il n'y a que moi qui peux voir, sinon rien ») : les têtes de ceux à qui elle est confiée (deux, puis
/// « +N »), le cadenas devant si elle est privée ; confiée à personne : la maison (toute la maison) ou le cadenas.
/// Une course : rien (ce n'est l'affaire de personne en particulier).
struct SigneChose: View {
    let etat: Etat
    let c: Etat.Chose
    var taille: CGFloat = 20

    var body: some View {
        let gens = c.pour.compactMap { etat.membre($0) }
        HStack(spacing: 3) {
            if !gens.isEmpty {
                if c.acces == "prive" {
                    Image(systemName: "lock.fill").font(.system(size: taille * 0.45, weight: .bold)).foregroundStyle(Theme.brume)
                }
                let vus = Array(gens.prefix(2))
                ZStack(alignment: .leading) {
                    ForEach(Array(vus.enumerated().reversed()), id: \.offset) { i, m in
                        Pastille(m: m, taille: taille, humeur: false).offset(x: CGFloat(i) * taille * 0.55)
                    }
                }
                .frame(width: taille + CGFloat(vus.count - 1) * taille * 0.55, height: taille, alignment: .leading)
                if gens.count > 2 {
                    Text("+\(gens.count - 2)").font(rond(10.5)).foregroundStyle(Theme.brume)
                }
            } else if c.k == "tache" {
                signe(c.acces == "prive" ? "lock.fill" : c.acces == "famille" ? "house.fill" : "person.2.fill")
                    .accessibilityLabel(c.acces == "prive" ? "Toi seul la vois" : c.acces == "famille" ? "Pour toute la maison" : "Pour quelques proches")
            }
        }
    }

    private func signe(_ symbole: String) -> some View {
        Image(systemName: symbole)
            .font(.system(size: taille * 0.48, weight: .bold))
            .foregroundStyle(Theme.brume)
            .frame(width: taille, height: taille)
            .background(Circle().fill(Color(hex: 0xEDEAF5)))
    }
}

/// Un bouton blanc arrondi, comme dans l'appli.
struct Pilule<Contenu: View>: View {
    var teinte: Color = .white
    @ViewBuilder var contenu: () -> Contenu
    var body: some View {
        contenu()
            .frame(maxWidth: .infinity)
            .padding(.vertical, 7)
            .socle(Capsule(), teinte, ombre: Theme.violetFonce.opacity(0.12), flou: 3, y: 1.5)
    }
}

/// Le widget quand il n'a rien à montrer : l'appli n'a pas encore donné sa clé, ou pas de réseau au premier affichage.
struct DisqueVerrou: View {
    var body: some View {
        AccessoryWidgetBackground()
            .overlay {
                Circle().inset(by: 1.5).stroke(.primary.opacity(0.26), lineWidth: 1)
                    .allowsHitTesting(false)
            }
            .accessibilityHidden(true)
    }
}

/// Le temps que le widget se charge. Après une mise à jour, iOS le demande d'un coup pour tous nos widgets, dans toutes leurs tailles :
/// dessiner la famille d'exemple dans chacun prenait trop de mémoire, et ils restaient blancs (Elisa, 29 déc.). Juste Mochi.
struct EnAttente: View {
    let f: WidgetFamily

    var body: some View {
        Group {
            switch f {
            case .accessoryInline: Text(verbatim: "NIDOO")
            case .accessoryCircular, .accessoryRectangular: Image(systemName: "house.fill").font(.system(size: 22, weight: .semibold))
            default:
                Image("panda").resizable().couleurs().scaledToFit().frame(width: 58, height: 58)
                    .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
            }
        }
        .unredacted()
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: "NIDOO"))
        .fond(f) { Theme.lavande }
    }
}

extension EntreeChez {
    func enAttente() -> Self {
        var e = self
        e.chez.attente = true
        return e
    }
}

struct VueVide: View {
    let e: Entree
    let f: WidgetFamily
    var titre = "NIDOO"
    var destination = "maison"

    var body: some View {
        Group {
            switch f {
            case .accessoryInline:
                Text("Ouvre NIDOO")
            case .accessoryCircular:
                ZStack {
                    DisqueVerrou()
                    Image(systemName: "house.fill").font(.system(size: 22, weight: .semibold))
                }
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 1) {
                    Text(titre).font(.system(size: 14, weight: .bold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.8)
                    Text(e.rebrancher ? "Ouvre NIDOO pour rebrancher" : e.branche ? "Pas de réseau" : "Ouvre NIDOO pour commencer")
                        .font(.caption).lineLimit(2)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            default:
                VStack(spacing: 6) {
                    Image("panda").resizable().couleurs().scaledToFit()
                        .frame(width: f == .systemSmall ? 54 : 64, height: f == .systemSmall ? 54 : 64)
                        .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
                    Text(titre).font(rond(15)).foregroundStyle(Theme.texte)
                    Text(e.rebrancher ? "Ouvre NIDOO pour rebrancher ce widget" : e.branche ? "Pas de réseau pour l’instant" : "Ouvre NIDOO pour brancher ce widget")
                        .font(rond(11.5, .medium))
                        .foregroundStyle(Theme.texteDoux)
                        .multilineTextAlignment(.center)
                        .lineLimit(3)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .fond(f) { Theme.lavande }
        .ouvre(e.branche && !e.rebrancher ? destination : "maison")
    }
}

/// Lit la taille du widget et la donne à la vue (les vues la reçoivent en clair : la galerie d'aperçus peut ainsi les dessiner).
struct Selon<Contenu: View>: View {
    @Environment(\.widgetFamily) private var famille
    @Environment(\.widgetRenderingMode) private var rendu
    @Environment(\.showsWidgetContainerBackground) private var fondVisible
    private let chez: Chez
    private let contenu: (WidgetFamily) -> Contenu

    init(_ chez: Chez = Chez(), @ViewBuilder _ contenu: @escaping (WidgetFamily) -> Contenu) {
        self.chez = chez
        self.contenu = contenu
    }

    // (les durées et les minuteurs qu'iOS écrit lui-même suivent la même langue)
    var body: some View {
        if chez.attente {
            EnAttente(f: famille)
        } else {
            contenu(famille)
                .environment(\.locale, Langue.locale)
                .environment(\.chez, chez)
                // (teinté, iOS retire aussi le fond, mais il choisit lui-même la couleur des textes)
                .environment(\.surNoir, !fondVisible && rendu == .fullColor && !famille.surEcranVerrouille)
        }
    }
}

// ───────── La maison de ce widget (Elisa, 28 déc.) ─────────

/// Avec plusieurs maisons, un widget dit laquelle il montre, et tout ce qu'on y touche se passe chez elle. Avec une seule : rien de
/// tout ça, ni petit nom ni maison dans les liens.
struct Chez: Equatable {
    var id: String?
    var fiche: Maison.Fiche?
    /// rien n'est encore chargé (juste après une mise à jour, ou un widget qu'on vient de poser)
    var attente = false

    static func ici() -> Chez {
        let toutes = Maison.toutes
        guard toutes.count > 1, let f = toutes.first(where: { $0.id == Maison.ici }) else { return Chez() }
        return Chez(id: f.id, fiche: f)
    }
}

private struct CleChez: EnvironmentKey { static let defaultValue = Chez() }
extension EnvironmentValues {
    var chez: Chez {
        get { self[CleChez.self] }
        set { self[CleChez.self] = newValue }
    }
}

/// Un endroit de l'appli, dans la maison de ce widget.
struct Vers<Contenu: View>: View {
    @Environment(\.chez) private var chez
    let chemin: String
    let contenu: Contenu

    init(_ chemin: String, @ViewBuilder _ contenu: () -> Contenu) {
        self.chemin = chemin
        self.contenu = contenu()
    }

    var body: some View { Link(destination: Partage.lien(chemin, chez: chez.id)) { contenu } }
}

private struct Ouvre: ViewModifier {
    @Environment(\.chez) private var chez
    let chemin: String
    func body(content: Content) -> some View { content.widgetURL(Partage.lien(chemin, chez: chez.id)) }
}

extension View {
    /// Tout le widget ouvre cet endroit de l'appli, dans sa maison.
    func ouvre(_ chemin: String) -> some View { modifier(Ouvre(chemin: chemin)) }
}

/// Un bouton, qui agit dans la maison de ce widget.
struct BoutonChez<I: IntentChez, Contenu: View>: View {
    @Environment(\.chez) private var chez
    let intent: I
    let contenu: Contenu

    init(intent: I, @ViewBuilder _ contenu: () -> Contenu) {
        self.intent = intent
        self.contenu = contenu()
    }

    var body: some View { Button(intent: intent.chez(chez.id)) { contenu } }
}

/// La même chose, pour ce qui se coche.
struct BasculeChez<I: IntentChez, Contenu: View>: View {
    @Environment(\.chez) private var chez
    let isOn: Bool
    let intent: I
    let contenu: Contenu

    init(isOn: Bool, intent: I, @ViewBuilder _ contenu: () -> Contenu) {
        self.isOn = isOn
        self.intent = intent
        self.contenu = contenu()
    }

    var body: some View { Toggle(isOn: isOn, intent: intent.chez(chez.id)) { contenu } }
}

/// La petite maison et son nom (Elisa, 28 déc.) : on reconnaît la bonne d'un coup d'œil, au toit violet ou vert. Avec une seule
/// maison : rien du tout. Si le nom ne tient pas, la petite maison reste seule, jamais un nom coupé.
struct MarqueMaison: View {
    enum Forme {
        /// dans sa pastille blanche, à côté d'un titre
        case pastille
        /// sans pastille, au fil d'une ligne
        case nue
        /// la petite maison seule
        case dessin
        /// seule, dans un rond blanc, posée sur une photo ou une tête
        case ronde
    }

    @Environment(\.chez) private var chez
    let forme: Forme
    /// la taille du nom
    let taille: CGFloat
    let encre: Color

    init(_ forme: Forme = .pastille, _ taille: CGFloat = 12, _ encre: Color = Theme.encre) {
        self.forme = forme
        self.taille = taille
        self.encre = encre
    }

    var body: some View {
        if let f = chez.fiche {
            Group {
                switch forme {
                case .pastille:
                    ViewThatFits(in: .horizontal) {
                        pastille(f, taille)
                        pastille(f, taille * 0.88)
                        maison(f)
                    }
                case .nue:
                    ViewThatFits(in: .horizontal) {
                        nue(f, taille)
                        nue(f, taille * 0.88)
                        maison(f)
                    }
                case .dessin: maison(f)
                case .ronde: maison(f).padding(taille * 0.16).background(Circle().fill(.white)).shadow(color: .black.opacity(0.18), radius: 1.5, y: 1)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: f.n))
        }
    }

    private func maison(_ f: Maison.Fiche) -> some View {
        Image(f.image).resizable().couleurs().scaledToFit().frame(width: taille * 1.45, height: taille * 1.45)
    }

    private func nue(_ f: Maison.Fiche, _ t: CGFloat) -> some View {
        HStack(spacing: t * 0.36) {
            maison(f)
            Text(verbatim: f.n).font(rond(t)).foregroundStyle(encre).lineLimit(1).fixedSize()
        }
    }

    private func pastille(_ f: Maison.Fiche, _ t: CGFloat) -> some View {
        nue(f, t).padding(.leading, t * 0.42).padding(.trailing, t * 0.72).frame(height: taille * 1.95)
            .socle(Capsule(), .white.opacity(0.85))
    }
}
