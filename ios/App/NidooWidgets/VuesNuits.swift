import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

// « Nos nuits » (Elisa, 25 déc. : « c'est pas une garde, c'est des parents qui échangent les nuits » : à l'écran, on veille sur
// Lou, et l'autre prend le relais ; « faire en fonction des widgets. Un ou deux widgets, en petit, en moyen. Et une Dynamic
// Island »). Ce que des familles d'essai cherchaient à 3 h du matin : depuis combien de temps la dernière tétée, et la noter
// d'un toucher, sans rien de blanc. Celui qui dort ne voit aucun bouton. Le jour : qui commence ce soir.
// Les règles : Partage/NuitsRegles.swift ; les touchers : Partage/NuitsDirect.swift.

// ───────── Ce qu'on montre, instant par instant ─────────

struct EntreeNuits: EntreeChez {
    var date: Date
    var chez = Chez()
    var etat: NuitsEtat?
    var note: NuitsMemoire.Note? = nil
    /// un toucher attend le réseau depuis un moment
    var attente = false
    /// personne n'a encore rien noté d'ici : une flèche à la main montre où appuyer
    var premiere = false
    var branche = true
    var rebrancher = false
}

struct FournisseurNuits: TimelineProvider {
    func placeholder(in context: Context) -> EntreeNuits { .exemple.enAttente() }

    func getSnapshot(in context: Context, completion: @escaping (EntreeNuits) -> Void) {
        if context.isPreview { return completion(.exemple) }
        Task { completion(await Self.lire()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<EntreeNuits>) -> Void) {
        Task { completion(Self.suite(await Self.lire())) }
    }

    private static func lire() async -> EntreeNuits {
        guard Partage.branche else { return EntreeNuits(date: Date(), branche: false) }
        if let refusee = Partage.reglages.string(forKey: "cle_refusee"), refusee == Partage.cle {
            return EntreeNuits(date: Date(), branche: false, rebrancher: true)
        }
        // un toucher vient de partir : l'appli s'en occupe, on montre ce qu'on sait déjà
        let plusVieux = NuitsMemoire.attente.map(\.at).min() ?? .infinity
        let enRoute = Date().timeIntervalSince1970 - plusVieux < 20 && plusVieux < .infinity
        if !enRoute, NuitsMemoire.age > 15 { await NuitsEnvoi.commun.actualiser() }
        let reste = NuitsMemoire.attente.map(\.at).min() ?? .infinity
        let etat = NuitsMemoire.etat, ici = Date()
        Memoire.connaitre((etat?.bebes ?? []).flatMap { [$0.n] + $0.parents.map(\.n) })
        var entree = EntreeNuits(date: ici, etat: etat, note: NuitsMemoire.note, attente: ici.timeIntervalSince1970 - reste > 15)
        if let etat, MomentNuit.de(etat, ici).seNote { entree.premiere = NuitsMemoire.premiere(ici) }
        return entree
    }

    /// Le widget change tout seul : à chaque relève, et toutes les 5 minutes pendant que je veille (« 2 h 50 ») ; chez un parent seul, le jour aussi.
    static func suite(_ base: EntreeNuits) -> Timeline<EntreeNuits> {
        let ici = base.date
        guard let etat = base.etat, !etat.bebes.isEmpty else {
            return Timeline(entries: [base], policy: .after(ici.addingTimeInterval(base.branche ? 3 * 3600 : 6 * 3600)))
        }
        var instants: Set<Date> = []
        if let n = base.note, n.visible(ici) { instants.insert(Date(timeIntervalSince1970: n.at + NuitsMemoire.Note.duree + 1)) }
        var bornes: [Date] = []
        for b in etat.bebes {
            let g = Nuits.garde(b, ici)
            bornes += [g.debut, g.releve, g.fin].filter { $0 > ici }
        }
        let borne = bornes.min() ?? ici.addingTimeInterval(6 * 3600)
        for b in bornes where b < ici.addingTimeInterval(14 * 3600) { instants.insert(b.addingTimeInterval(1)) }
        var veille = false, jourSeul = false
        switch MomentNuit.de(etat, ici) {
        case .jeVeille: veille = true
        case .journee(let b, _) where Nuits.seul(b): jourSeul = true
        case .ilVeille(_, let g) where g.avantReleve:
            // « Tu prends le relais dans 15 min », puis 10, puis 5
            for m in [15.0, 10, 5] { instants.insert(g.releve.addingTimeInterval(-m * 60)) }
        default: break
        }
        if veille || jourSeul {
            var d = ici.addingTimeInterval(300)
            while d < min(borne, ici.addingTimeInterval(3 * 3600)) {
                instants.insert(d)
                d.addTimeInterval(300)
            }
        }
        var entrees = [base]
        for d in instants.sorted() where d > ici {
            var e = base
            e.date = d
            entrees.append(e)
        }
        // deux minutes avant la relève, on relit : celui qui se lève voit ce que l'autre a noté
        let relire = borne.addingTimeInterval(-120)
        let suite = relire > ici.addingTimeInterval(60) ? relire : borne.addingTimeInterval(5)
        return Timeline(entries: entrees, policy: .after(min(suite, ici.addingTimeInterval(veille ? 40 * 60 : jourSeul ? 3 * 3600 : 4 * 3600))))
    }
}

/// À qui c'est le tour, vu de moi.
enum MomentNuit {
    /// c'est ma garde : les bébés que je peux noter (`seul` : pas d'autre parent, on note sans parler de relais)
    case jeVeille([NuitsEtat.Bebe], seul: Bool)
    /// l'autre veille : je dors
    case ilVeille([NuitsEtat.Bebe], Nuits.Garde)
    /// le jour : ce soir
    case journee(NuitsEtat.Bebe, Nuits.Garde)
    case rien

    /// Des boutons s'affichent : je veille, ou je suis seul avec lui, en journée aussi.
    var seNote: Bool {
        switch self {
        case .jeVeille: return true
        case .journee(let b, _): return Nuits.seul(b)
        default: return false
        }
    }

    static func de(_ e: NuitsEtat, _ date: Date) -> MomentNuit {
        let nuit = e.bebes.filter { Nuits.garde($0, date).enCours }
        let miens = nuit.filter { Nuits.seul($0, date) || Nuits.garde($0, date).qui == e.moi }
        if !miens.isEmpty { return .jeVeille(miens, seul: miens.allSatisfy { Nuits.seul($0, date) }) }
        if let b = nuit.first { return .ilVeille(nuit, Nuits.garde(b, date)) }
        if let b = e.bebes.first { return .journee(b, Nuits.garde(b, date)) }
        return .rien
    }
}

// ───────── Les couleurs et les pièces ─────────

enum CouleurNuit {
    static let doux = Color(hex: 0xCFC8EE)
    static let ambre = Color(hex: 0xF7C978)
    static let bouton = Color(hex: 0xF2BE63)
    static let encre = Color(hex: 0x2A2140)
    /// ma garde, et celle de l'autre, sur la frise (comme dans l'appli)
    static let mien = Color(hex: 0xF1C36E)
    static let mienEncre = Color(hex: 0x33240C)
    static let sien = Color(hex: 0xB6ACF2)
    static let sienEncre = Color(hex: 0x221A4C)
    static let anneau = Color(hex: 0x40337A)
}

/// Les couleurs de ce qui se touche et se lit : l'ambre la nuit ; en journée, chez un parent seul, le violet de Nidoo sur fond clair.
struct TeintesNuit {
    var encre: Color, brume: Color, bouton: Color, appui: Color, appuiEncre: Color, coche: Color, note: Color

    static let nuit = TeintesNuit(encre: .white, brume: CouleurNuit.doux, bouton: Color.white.opacity(0.13), appui: CouleurNuit.bouton, appuiEncre: CouleurNuit.encre, coche: CouleurNuit.ambre, note: CouleurNuit.bouton.opacity(0.16))
    static let jour = TeintesNuit(encre: Theme.encre, brume: Theme.brume, bouton: Color.white.opacity(0.85), appui: Color(hex: 0x6D4AD6), appuiEncre: .white, coche: Color(hex: 0x6D4AD6), note: Color(hex: 0x8E6FF0, opacite: 0.16))
}

private struct CleTeintes: EnvironmentKey { static let defaultValue = TeintesNuit.nuit }
extension EnvironmentValues {
    var teintesNuit: TeintesNuit {
        get { self[CleTeintes.self] }
        set { self[CleTeintes.self] = newValue }
    }
}

/// Le ciel de la nuit, tamisé, et quelques étoiles, sur les bords seulement : sous un texte, elles passaient pour des points.
struct CielNuit: View {
    private static let etoiles: [(x: CGFloat, y: CGFloat, o: Double)] = [(0.31, 0.045, 0.35), (0.57, 0.035, 0.55), (0.82, 0.05, 0.4), (0.967, 0.33, 0.5), (0.03, 0.64, 0.3)]

    var body: some View {
        LinearGradient(colors: [Color(hex: 0x2A2154), Color(hex: 0x3A2D70), Color(hex: 0x5B478F)], startPoint: .topLeading, endPoint: .bottomTrailing)
            .overlay {
                GeometryReader { g in
                    ForEach(Array(Self.etoiles.enumerated()), id: \.offset) { _, s in
                        Circle().fill(Color.white.opacity(s.o)).frame(width: 2.4, height: 2.4).position(x: g.size.width * s.x, y: g.size.height * s.y)
                    }
                }
            }
    }
}

struct TeteNuit: View {
    let m: Etat.Membre
    var taille: CGFloat
    var bord: Color = .clear
    var epais: CGFloat = 0

    var body: some View {
        let t = Theme.teinte(m.c)
        ZStack {
            Circle().fill(LinearGradient(colors: [t.clair, t.soutenu], startPoint: .top, endPoint: .bottom))
            if let image = Persos.image(m) {
                image.resizable().couleurs().scaledToFill()
            } else {
                Text(String(Nuits.prenomBebe(m.n).prefix(1)).uppercased()).font(rond(taille * 0.44)).foregroundStyle(t.vif)
            }
        }
        .frame(width: taille, height: taille)
        .clipShape(Circle())
        .background(Circle().fill(bord).padding(-epais))
    }
}

extension NuitsEtat.Bebe {
    var membre: Etat.Membre { Etat.Membre(id: id, n: n, a: a ?? "", c: c, h: nil, tel: false) }
    var prenom: String { Nuits.prenomBebe(n) }
    /// Mamie ou papi, sans Nidoo : leur portrait (du catalogue d’images), comme dans l'appli (src/components/quiVeille.tsx).
    private static func grand(_ id: String) -> String {
        guard id.hasPrefix("nom:") else { return "" }
        let n = id.dropFirst(4).lowercased()
        if ["mamie", "mamy", "mami", "mémé", "meme", "grand-m", "nonna", "grandma", "abuela", "oma"].contains(where: { n.hasPrefix($0) }) { return "exemple:ex-2" }
        if ["papi", "papy", "papou", "pépé", "pepe", "grand-p", "nonno", "grandpa", "abuelo", "opa"].contains(where: { n.hasPrefix($0) }) { return "exemple:ex-6" }
        return ""
    }
    func parent(_ id: String) -> Etat.Membre {
        let p = (parents + (autres ?? [])).first { $0.id == id }
        return Etat.Membre(id: id, n: p?.n ?? "", a: p?.a ?? Self.grand(id), c: p?.c ?? "lavande", h: nil, tel: true)
    }
}

/// Un biberon : la tétine, la bague, le corps et ses deux graduations, dans un carré de 24 (le même, au trait, dans nuits.tsx).
struct Biberon: Shape {
    func path(in r: CGRect) -> Path {
        let e = min(r.width, r.height) / 24
        var t = Path()
        t.move(to: CGPoint(x: 10.3, y: 3.3))
        t.addLine(to: CGPoint(x: 10.3, y: 2.4))
        t.addArc(center: CGPoint(x: 12, y: 2.4), radius: 1.7, startAngle: .degrees(180), endAngle: .degrees(360), clockwise: false)
        t.addLine(to: CGPoint(x: 13.7, y: 3.3))
        t.addCurve(to: CGPoint(x: 15.2, y: 5.1), control1: CGPoint(x: 13.7, y: 4.2), control2: CGPoint(x: 14.3, y: 4.5))
        t.addCurve(to: CGPoint(x: 17.2, y: 7.8), control1: CGPoint(x: 16.4, y: 5.9), control2: CGPoint(x: 17.1, y: 6.7))
        t.addLine(to: CGPoint(x: 6.8, y: 7.8))
        t.addCurve(to: CGPoint(x: 8.8, y: 5.1), control1: CGPoint(x: 6.9, y: 6.7), control2: CGPoint(x: 7.6, y: 5.9))
        t.addCurve(to: CGPoint(x: 10.3, y: 3.3), control1: CGPoint(x: 9.7, y: 4.5), control2: CGPoint(x: 10.3, y: 4.2))
        t.closeSubpath()
        t.addRoundedRect(in: CGRect(x: 5, y: 8.8, width: 14, height: 2.8), cornerSize: CGSize(width: 1.3, height: 1.3))
        t.move(to: CGPoint(x: 6.4, y: 12.7))
        for (x, y) in [(17.6, 12.7), (17.6, 14.6), (13, 14.6), (13, 16), (17.6, 16), (17.6, 17.7), (13, 17.7), (13, 19.1), (17.6, 19.1)] { t.addLine(to: CGPoint(x: x, y: y)) }
        t.addArc(tangent1End: CGPoint(x: 17.6, y: 23.2), tangent2End: CGPoint(x: 12, y: 23.2), radius: 3.8)
        t.addArc(tangent1End: CGPoint(x: 6.4, y: 23.2), tangent2End: CGPoint(x: 6.4, y: 12.7), radius: 3.8)
        t.closeSubpath()
        return t.applying(CGAffineTransform(a: e, b: 0, c: 0, d: e, tx: r.midX - 12 * e, ty: r.midY - 12 * e))
    }
}

/// Une flèche à la main qui part du mot et retombe sur le bouton.
struct FlecheNuit: Shape {
    func path(in r: CGRect) -> Path {
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.minX + x * r.width, y: r.minY + y * r.height) }
        let bout = p(0.16, 1), avant = p(0.06, 0.34)
        var t = Path()
        t.move(to: p(1, 0.06))
        t.addCurve(to: bout, control1: p(0.6, -0.06), control2: avant)
        let sens = atan2(bout.y - avant.y, bout.x - avant.x), bras = max(r.width, r.height) * 0.34
        for (k, a) in [CGFloat(0.6), -0.62].enumerated() {
            let q = CGPoint(x: bout.x - cos(sens + a) * bras, y: bout.y - sin(sens + a) * bras)
            if k == 0 { t.move(to: q); t.addLine(to: bout) } else { t.addLine(to: q) }
        }
        return t
    }
}

/// Ce qu'un bouton note, son mot et son icône (les mêmes que dans l'appli : une goutte, un biberon, des étincelles, un cœur).
struct GenreNuit: Hashable {
    var k: String
    var cote: String? = nil

    var mot: String {
        switch k {
        case "tetee": return cote == nil ? "Tétée" : cote == "g" ? "Gauche" : "Droite"
        case "biberon": return "Biberon"
        case "couche": return "Couche"
        default: return "Câlin"
        }
    }

    /// Un verbe, quand il y a la place : « Côté droit » se lisait comme la dernière tétée, alors que c'est la prochaine (Elisa,
    /// 26 déc. : « que le parent comprenne immédiatement qu'il peut enregistrer une action, même à 3 h du matin »).
    var noter: String {
        switch k {
        case "tetee": return cote == nil ? "Noter une tétée" : cote == "g" ? "Noter à gauche" : "Noter à droite"
        case "biberon": return "Noter un biberon"
        case "couche": return "Noter un change"
        default: return "Noter un câlin"
        }
    }

    /// Entre les deux : « À droite », « Biberon ».
    var court: String { k == "tetee" && cote != nil ? "À \(mot.lowercased())" : mot }

    /// (iOS n'a pas de biberon, seulement une gourde : voir Biberon)
    var icone: String? {
        switch k {
        case "tetee": return "drop.fill"
        case "biberon": return nil
        case "couche": return "sparkles"
        default: return "heart.fill"
        }
    }

    /// Le bouton principal : la prochaine tétée (l'autre côté que la dernière), ou le biberon. Rien de noté encore au sein :
    /// les deux côtés, on ne devine pas.
    static func principal(_ repas: String, suivant: String?, dernier: String?) -> [GenreNuit] {
        let bib = GenreNuit(k: "biberon")
        if repas == "biberon" { return [bib] }
        guard let suivant else { return repas == "mixte" ? [bib] : [GenreNuit(k: "tetee", cote: "g"), GenreNuit(k: "tetee", cote: "d")] }
        let sein = GenreNuit(k: "tetee", cote: suivant)
        if repas == "sein" { return [sein] }
        return dernier == "biberon" ? [bib, sein] : [sein, bib]
    }

    /// Tous les boutons, dans l'ordre de l'appli.
    static func tous(_ repas: String) -> [GenreNuit] {
        var l: [GenreNuit] = []
        if repas != "biberon" { l += [GenreNuit(k: "tetee", cote: "g"), GenreNuit(k: "tetee", cote: "d")] }
        if repas != "sein" { l.append(GenreNuit(k: "biberon")) }
        return l + [GenreNuit(k: "couche"), GenreNuit(k: "calin")]
    }
}

struct BoutonNuit: View {
    let bebe: String
    let g: GenreNuit
    var texte: String?
    /// le bouton principal, plein
    var allume = false
    /// celui qu'on suggère parmi plusieurs : cerclé, pas rempli (rempli, il avait l'air déjà choisi)
    var cercle = false
    /// l'icône au-dessus du mot
    var debout = false
    var haut: CGFloat = 38
    var rayon: CGFloat = 19
    var taille: CGFloat = 14
    @Environment(\.teintesNuit) private var c

    var body: some View {
        BoutonChez(intent: NoterNuit(bebe: bebe, k: g.k, cote: g.cote)) {
            Group {
                // le « + » : ça s'ajoute, d'un appui
                if debout {
                    VStack(spacing: taille * 0.2) {
                        icone
                        HStack(spacing: taille * 0.2) { plus; mot }
                    }
                } else if texte == nil {
                    HStack(spacing: taille * 0.12) { plus; icone }
                } else {
                    HStack(spacing: taille * 0.36) { plus; mot }
                }
            }
            .padding(.horizontal, 3)
            .foregroundStyle(allume ? c.appuiEncre : c.encre)
            .frame(maxWidth: .infinity)
            .frame(height: haut)
            .contentShape(Rectangle())
            .socle(RoundedRectangle(cornerRadius: rayon, style: .continuous), allume ? c.appui : c.bouton)
            .overlay {
                if cercle { RoundedRectangle(cornerRadius: rayon, style: .continuous).strokeBorder(c.appui, lineWidth: 2) }
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(g.noter)\(cercle ? ", suggéré" : "")")
        .accessibilityInputLabels([Text(g.mot), Text(g.noter)])
    }

    private var plus: some View {
        Image(systemName: "plus").font(.system(size: taille * (texte == nil ? 0.66 : 0.8), weight: .black))
    }

    private var icone: some View {
        Group {
            if let nom = g.icone {
                Image(systemName: nom).font(.system(size: taille * (texte == nil ? 1.2 : 1.15), weight: .bold))
            } else {
                Biberon().frame(width: taille * 1.45, height: taille * 1.45).rotationEffect(.degrees(28))
            }
        }
        .frame(height: taille * 1.3)
    }

    @ViewBuilder private var mot: some View {
        if let texte { Text(texte).font(rond(taille, .bold)).lineLimit(1).minimumScaleFactor(0.7) }
    }
}

/// Les boutons d'un bébé, en ligne : celui qui vient est cerclé.
struct BoutonsNuit: View {
    let bebe: String
    let repas: String
    var suivant: String?
    var haut: CGFloat = 48
    /// les petits iPhone : le mot rétrécit avec sa tuile
    var u: CGFloat = 1

    var body: some View {
        let tous = GenreNuit.tous(repas)
        HStack(spacing: tous.count > 4 ? 6 : 7) {
            ForEach(tous, id: \.self) { g in
                BoutonNuit(bebe: bebe, g: g, texte: g.mot, cercle: Self.suggere(g, repas, suivant), debout: true, haut: haut, rayon: 15, taille: (tous.count > 4 ? 11.5 : 12.5) * min(1, u))
            }
        }
    }

    static func suggere(_ g: GenreNuit, _ repas: String, _ suivant: String?) -> Bool {
        repas == "biberon" ? g.k == "biberon" : g.k == "tetee" && g.cote == suivant
    }
}

/// « Tétée notée à 3 h 12 », « Côté droit », et « Annuler ».
struct NoteNuit: View {
    let n: NuitsMemoire.Note
    let heure: String
    var haut: CGFloat = 48
    @Environment(\.teintesNuit) private var c

    var body: some View {
        HStack(spacing: 7) {
            HStack(spacing: 8) {
                Image(systemName: "checkmark").font(.system(size: 14, weight: .black)).foregroundStyle(c.coche)
                VStack(alignment: .leading, spacing: 0) {
                    Text("\(Nuits.fait(n.k)) à \(heure)").font(rond(14)).foregroundStyle(c.encre)
                    if let cote = Nuits.cote(n.c) { Text("C\(cote.dropFirst())").font(rond(11.5, .semibold)).foregroundStyle(c.brume) }
                }
                .lineLimit(1).minimumScaleFactor(0.75)
                Spacer(minLength: 0)
            }
            .padding(.leading, 14).padding(.trailing, 6)
            .frame(height: haut)
            .background(RoundedRectangle(cornerRadius: 15, style: .continuous).fill(c.note))
            BoutonChez(intent: AnnulerNuit(id: n.id)) {
                Text("Annuler").font(rond(13.5)).foregroundStyle(c.encre)
                    .padding(.horizontal, 17)
                    .frame(height: haut)
                    .contentShape(Rectangle())
                    .socle(RoundedRectangle(cornerRadius: 15, style: .continuous), c.bouton)
            }
            .buttonStyle(.plain)
            .fixedSize()
        }
    }
}

/// « Dors bien », et un cœur blanc.
struct Doux: View {
    let texte: String
    let taille: CGFloat
    var coeur = true

    var body: some View {
        HStack(spacing: taille * 0.32) {
            Text(texte).font(rond(taille, .heavy)).lineLimit(1).minimumScaleFactor(0.75)
            if coeur { Image(systemName: "heart.fill").font(.system(size: taille * 0.74, weight: .bold)).opacity(0.92) }
        }
        .foregroundStyle(.white)
    }
}

/// La nuit en frise : chacun sa part, celui qui veille en clair.
struct FriseNuit: View {
    let b: NuitsEtat.Bebe
    let g: Nuits.Garde
    let moi: String
    var haut: CGFloat = 28
    /// le jour : les heures dessous
    var heures = false
    var encre: Color = Theme.encre
    var brume: Color = Theme.brume

    var body: some View {
        let cal = Nuits.calendrier(b)
        let total = max(1, g.fin.timeIntervalSince(g.debut))
        let part = min(0.68, max(0.32, g.releve.timeIntervalSince(g.debut) / total))
        VStack(spacing: 5) {
            GeometryReader { c in
                HStack(spacing: 3) {
                    segment(g.premier, premier: true, cal).frame(width: g.entiere ? c.size.width : (c.size.width - 3) * part)
                    if !g.entiere { segment(g.second, premier: false, cal) }
                }
            }
            .frame(height: haut)
            if heures {
                GeometryReader { c in
                    ZStack(alignment: .topLeading) {
                        HStack {
                            Text(verbatim: Langue.heure(Nuits.heure(g.debut, cal)))
                            Spacer()
                            Text(verbatim: Langue.heure(Nuits.heure(g.fin, cal)))
                        }
                        .foregroundStyle(brume)
                        if !g.entiere { Text(verbatim: Langue.heure(Nuits.heure(g.releve, cal))).font(rond(12)).foregroundStyle(encre).fixedSize().position(x: c.size.width * part, y: 8) }
                    }
                    .font(rond(12, .semibold))
                }
                .frame(height: 16)
                .padding(.horizontal, 3)
            }
        }
    }

    private func segment(_ qui: String, premier: Bool, _ cal: Calendar) -> some View {
        let mien = qui == moi
        let r = haut / 2, petit = haut * 0.18
        let actif = !g.enCours || g.qui == qui
        let nom = mien ? "Toi" : Nuits.prenom(b.parent(qui).n)
        return HStack(spacing: haut * 0.2) {
            TeteNuit(m: b.parent(qui), taille: haut * 0.75)
            Text(g.enCours && actif && !heures ? "\(nom) · \(Langue.heure(Nuits.heure(g.jusqua, cal)))" : nom)
                .font(rond(min(16, haut * 0.4)))
                .lineLimit(1).minimumScaleFactor(0.7)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, haut * 0.13)
        .foregroundStyle(mien ? CouleurNuit.mienEncre : CouleurNuit.sienEncre)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .socle(
            UnevenRoundedRectangle(topLeadingRadius: premier ? r : petit, bottomLeadingRadius: premier ? r : petit, bottomTrailingRadius: premier && !g.entiere ? petit : r, topTrailingRadius: premier && !g.entiere ? petit : r, style: .continuous),
            mien ? CouleurNuit.mien : CouleurNuit.sien
        )
        .opacity(actif ? 1 : 0.6)
    }
}

// ───────── Le widget ─────────

struct NuitsWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooNuits", intent: ChoixMaison.self, provider: ParMaison(FournisseurNuits())) { e in
            Selon(e.chez) { f in VueNuits(e: e, f: f) }
        }
        .configurationDisplayName("Nos nuits")
        .description("Qui veille sur bébé, et depuis quand il a mangé. Note une tétée, un biberon ou une couche d’un toucher, sans ouvrir l’appli.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
        .contentMarginsDisabled()
    }
}

struct VueNuits: View {
    let e: EntreeNuits
    let f: WidgetFamily
    /// En veille sur la table de nuit (StandBy), iOS enlève le fond : les textes sombres du jour y seraient noirs sur noir.
    @Environment(\.showsWidgetContainerBackground) private var fondVisible

    private var petit: Bool { f == .systemSmall }

    var body: some View {
        if f == .accessoryCircular {
            // Le raccourci reste neutre, même en dehors d’un tour de veille.
            ZStack {
                DisqueVerrou()
                Image(systemName: "moon.stars.fill").font(.system(size: 24, weight: .semibold))
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Nos nuits")
            .fond(f) { Color.clear }
            .ouvre("nuits")
        } else if let etat = e.etat, e.branche {
            switch MomentNuit.de(etat, e.date) {
            case .jeVeille(let bebes, seul: let seul):
                cadre(nuit: true, "nuits/\(bebes[0].id)") { u in jeVeille(bebes, etat.moi, seul, u, .nuit) }
            case .ilVeille(let bebes, let g):
                cadre(nuit: true, "nuits/\(bebes[0].id)") { u in dodo(bebes, g, etat.moi, u) }
            case .journee(let b, _) where Nuits.seul(b):
                // un parent seul note le jour comme la nuit (Elisa, 26 déc.) : les mêmes boutons, en clair
                cadre(nuit: !fondVisible, "nuits/\(b.id)") { u in jeVeille(etat.bebes.filter { Nuits.seul($0) }, etat.moi, true, u, fondVisible ? .jour : .nuit, jour: true) }
            case .journee(let b, let g):
                cadre(nuit: !fondVisible, "nuits/\(b.id)") { u in jour(b, g, etat.moi, u) }
            case .rien:
                cadre(nuit: true, "nuits") { u in invite(u) }
            }
        } else {
            VueVide(e: Entree(date: e.date, etat: nil, branche: e.branche, rebrancher: e.rebrancher), f: f, titre: "Nos nuits", destination: "nuits")
        }
    }

    /// Le widget d'un bord à l'autre ; `u` : sa taille, 1 sur un grand iPhone, 0,87 sur un petit.
    private func cadre<C: View>(nuit: Bool, _ lien: String, @ViewBuilder _ contenu: @escaping (CGFloat) -> C) -> some View {
        GeometryReader { g in
            contenu(min(1.06, g.size.height / 170)).frame(width: g.size.width, height: g.size.height)
        }
        .fondPlein(f) {
            if nuit { CielNuit() } else { Theme.lavande }
        }
        .privacySensitive()
        .ouvre(lien)
    }

    private func note(_ b: NuitsEtat.Bebe) -> NuitsMemoire.Note? {
        guard let n = e.note, n.bebe == b.id, n.visible(e.date) else { return nil }
        return n
    }

    // ── C'est ma garde ──

    /// « 2 h 50 » et « depuis la tétée, côté gauche » ; rien depuis 12 h : on le dit.
    private func dernier(_ b: NuitsEtat.Bebe, long: Bool) -> (gros: String, petit: String) {
        guard let r = Nuits.derniers(b, e.date).repas, let le = Nuits.date(r.at) else {
            return ("Rien de noté", "depuis 12\u{00A0}h")
        }
        let min = Nuits.depuis(le, e.date)
        let cote = long && r.c != nil ? ", côté \(r.c == "g" ? "gauche" : "droit")" : ""
        if min < 2 { return ("À l’instant", r.k == "biberon" ? "un biberon" : "une tétée\(cote)") }
        return (Nuits.duree(min), r.k == "biberon" ? "depuis le biberon" : "depuis la tétée\(cote)")
    }

    @ViewBuilder
    private func jeVeille(_ bebes: [NuitsEtat.Bebe], _ moi: String, _ seul: Bool, _ u: CGFloat, _ c: TeintesNuit, jour: Bool = false) -> some View {
        Group {
            if bebes.count > 1 {
                plusieurs(bebes, u, c, jour)
            } else if petit {
                gardePetit(bebes[0], seul, u, c, jour)
            } else {
                gardeMoyen(bebes[0], moi, seul, u, c, jour)
            }
        }
        .environment(\.teintesNuit, c)
    }

    /// Le matin : « 3 réveils », la nuit qu'on vient de passer (l'après-midi, ce n'est plus la question).
    private func reveils(_ b: NuitsEtat.Bebe) -> String? {
        let n = Nuits.reveilsHier(b, e.date)
        return Nuits.minutes(e.date, Nuits.calendrier(b)) < 12 * 60 && n > 0 ? "\(n) réveil\(n > 1 ? "s" : "")" : nil
    }

    private func gardePetit(_ b: NuitsEtat.Bebe, _ seul: Bool, _ u: CGFloat, _ c: TeintesNuit, _ jour: Bool) -> some View {
        let g = Nuits.garde(b, e.date), cal = Nuits.calendrier(b)
        let n = note(b), d = dernier(b, long: false), r = Nuits.derniers(b, e.date)
        return VStack(alignment: .leading, spacing: 0) {
            VStack(alignment: .leading, spacing: 0) {
                Text(jour ? "Les nuits \(Nuits.de(b.prenom))" : "Tu veilles sur \(b.prenom)").font(rond(14.5 * u, .heavy)).foregroundStyle(c.encre)
                if !jour {
                    Text("jusqu’à \(Nuits.heure(seul ? g.fin : g.jusqua, cal))").font(rond(12 * u, .semibold)).foregroundStyle(c.brume)
                } else if let n = reveils(b) {
                    Text("\(n) cette nuit").font(rond(12 * u, .semibold)).foregroundStyle(c.brume)
                }
            }
            .lineLimit(1).minimumScaleFactor(0.75)
            .padding(.horizontal, 4 * u)
            Spacer(minLength: 0)
            if let n {
                fait(n, cal, u, c).padding(.horizontal, 4 * u)
            } else if e.premiere, r.repas == nil {
                premierePetit(GenreNuit.principal(b.repas, suivant: nil, dernier: nil).count, u, c)
            } else {
                HStack(spacing: 6 * u) {
                    temps(d, u, c)
                    if e.premiere { iciPetit(u, c) } else { TeteNuit(m: b.membre, taille: 40 * u) }
                }
                .padding(.leading, 4 * u)
                .padding(.trailing, 2 * u)
            }
            Spacer(minLength: 0)
            if let n, n.refus != true {
                BoutonChez(intent: AnnulerNuit(id: n.id)) {
                    Text("Annuler").font(rond(14 * u)).foregroundStyle(c.encre)
                        .frame(maxWidth: .infinity).frame(height: 38 * u)
                        .contentShape(Rectangle())
                        .socle(Capsule(), c.bouton)
                }
                .buttonStyle(.plain)
            } else {
                boutonsPetit(b, r, u)
            }
        }
        .padding(.horizontal, 12 * u)
        .padding(.top, 14 * u)
        .padding(.bottom, 12 * u)
    }

    /// Depuis combien de temps il a mangé.
    private func temps(_ d: (gros: String, petit: String), _ u: CGFloat, _ c: TeintesNuit) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(d.gros).font(rond(29 * u, .heavy)).monospacedDigit().foregroundStyle(c.encre).minimumScaleFactor(0.5)
            Text(d.petit).font(rond(11.5 * u, .semibold)).foregroundStyle(c.brume)
        }
        .lineLimit(1).minimumScaleFactor(0.7)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// Ce qu'on vient de noter, comme une phrase, sur toute la largeur : « Tétée notée », « à 3 h 09, côté droit ».
    private func fait(_ n: NuitsMemoire.Note, _ cal: Calendar, _ u: CGFloat, _ c: TeintesNuit) -> some View {
        let refus = n.refus == true, heure = "à \(Nuits.heure(Date(timeIntervalSince1970: n.at), cal))"
        return VStack(alignment: .leading, spacing: 1 * u) {
            HStack(spacing: 6 * u) {
                Image(systemName: refus ? "exclamationmark" : "checkmark").font(.system(size: 15.5 * u, weight: .black))
                Text(refus ? "Pas noté" : Nuits.fait(n.k)).font(rond(19 * u, .heavy))
            }
            .foregroundStyle(c.coche)
            Text(refus ? "Ouvre Nidoo pour voir" : e.attente ? "Gardé, en attendant le réseau" : [heure, Nuits.cote(n.c)].compactMap { $0 }.joined(separator: ", "))
                .font(rond(12.5 * u, .semibold)).foregroundStyle(c.brume)
        }
        .lineLimit(1).minimumScaleFactor(0.7)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    // ── La première fois ──

    /// « Appuie ici », et une flèche à la main vers le bouton, à la place du visage ; dès le premier appui, il revient.
    private func iciPetit(_ u: CGFloat, _ c: TeintesNuit) -> some View {
        VStack(spacing: 1 * u) {
            Text("Appuie ici").font(rond(12 * u)).multilineTextAlignment(.center).lineLimit(2)
            FlecheNuit().stroke(c.appui, style: StrokeStyle(lineWidth: 2.3 * u, lineCap: .round, lineJoin: .round)).frame(width: 15 * u, height: 17 * u)
        }
        .foregroundStyle(c.appui)
        .frame(width: 50 * u, height: 48 * u)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    /// Rien de noté encore : « Appuie pour noter », sur toute la largeur, et une flèche vers chaque bouton.
    private func premierePetit(_ boutons: Int, _ u: CGFloat, _ c: TeintesNuit) -> some View {
        VStack(spacing: 4 * u) {
            Text("Appuie pour noter").font(rond(15 * u)).foregroundStyle(c.appui).lineLimit(1).minimumScaleFactor(0.8)
            HStack(spacing: 0) {
                ForEach(0..<boutons, id: \.self) { i in
                    FlecheNuit().stroke(c.appui, style: StrokeStyle(lineWidth: 2.3 * u, lineCap: .round, lineJoin: .round)).frame(width: 15 * u, height: 17 * u)
                        .scaleEffect(x: i == 0 ? 1 : -1)
                        .frame(maxWidth: .infinity)
                }
            }
            .accessibilityHidden(true)
        }
        .frame(maxWidth: .infinity)
        .allowsHitTesting(false)
    }

    /// « Appuie pour noter », au-dessus des boutons. La première fois, avec une flèche à la main vers celui qu'on suggère.
    @ViewBuilder
    private func consigne(_ repas: String, _ suivant: String?, _ seul: Bool, _ u: CGFloat, _ c: TeintesNuit) -> some View {
        let tous = GenreNuit.tous(repas), vise = tous.firstIndex { BoutonsNuit.suggere($0, repas, suivant) } ?? 0
        if e.premiere {
            GeometryReader { g in
                let x = (g.size.width + 7) / CGFloat(tous.count) * (CGFloat(vise) + 0.5) - 3.5
                FlecheNuit().stroke(c.appui, style: StrokeStyle(lineWidth: 2.4 * u, lineCap: .round, lineJoin: .round))
                    .frame(width: 20 * u, height: 15 * u)
                    .offset(x: x - 3 * u, y: 1 * u)
                Text("Appuie pour noter").font(rond(13 * u)).foregroundStyle(c.appui).lineLimit(1).fixedSize()
                    .offset(x: x + 21 * u, y: (seul ? -4 : -2) * u)
            }
            .frame(height: 16 * u)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Appuie pour noter")
        } else {
            HStack(spacing: 4 * u) {
                Image(systemName: "plus.circle.fill").accessibilityHidden(true)
                Text("Appuie pour noter").lineLimit(1).minimumScaleFactor(0.82)
                Spacer(minLength: 2)
                if let cible = tous.first(where: { BoutonsNuit.suggere($0, repas, suivant) }), cible.k == "tetee" {
                    Image(systemName: "drop.fill").accessibilityHidden(true)
                    Text(cible.noter).lineLimit(1).minimumScaleFactor(0.82)
                }
            }
                .font(rond(12 * u, .semibold)).foregroundStyle(c.appui)
                .frame(maxWidth: .infinity, alignment: .leading)
                .frame(height: 16 * u)
        }
    }

    private func boutonsPetit(_ b: NuitsEtat.Bebe, _ r: Nuits.Derniers, _ u: CGFloat) -> some View {
        let l = GenreNuit.principal(b.repas, suivant: r.coteSuivant, dernier: r.repas?.k)
        // (rien de noté au sein : les deux côtés, à égalité ; sein et biberon : l'autre, en petit)
        let deuxCotes = l.count > 1 && l[1].k == l[0].k
        let texte = l.count == 1 ? l[0].noter : deuxCotes ? l[0].mot : l[0].court
        let taille: CGFloat = (deuxCotes ? 12.5 : texte.count > 14 ? 13 : 14) * u
        return HStack(spacing: 6 * u) {
            BoutonNuit(bebe: b.id, g: l[0], texte: texte, allume: !deuxCotes, haut: 38 * u, rayon: 19 * u, taille: taille)
            if l.count > 1 {
                if deuxCotes {
                    BoutonNuit(bebe: b.id, g: l[1], texte: l[1].mot, haut: 38 * u, rayon: 19 * u, taille: taille)
                } else {
                    BoutonNuit(bebe: b.id, g: l[1], haut: 38 * u, rayon: 19 * u, taille: taille).frame(width: 42 * u)
                }
            }
        }
    }

    private func gardeMoyen(_ b: NuitsEtat.Bebe, _ moi: String, _ seul: Bool, _ u: CGFloat, _ c: TeintesNuit, _ jour: Bool) -> some View {
        let g = Nuits.garde(b, e.date), r = Nuits.derniers(b, e.date), d = dernier(b, long: true), n = note(b)
        return VStack(spacing: 0) {
            HStack(spacing: 10 * u) {
                TeteNuit(m: b.membre, taille: (seul ? 50 : 40) * u)
                VStack(alignment: .leading, spacing: 0) {
                    Text(d.gros).font(rond((seul ? 27 : 22) * u, .heavy)).foregroundStyle(c.encre)
                    Text(d.petit).font(rond(12 * u, .semibold)).foregroundStyle(c.brume)
                }
                .lineLimit(1).minimumScaleFactor(0.75)
                Spacer(minLength: 0)
                if jour, let n = reveils(b) {
                    VStack(alignment: .trailing, spacing: 0) {
                        Text(n).font(rond(13.5 * u)).foregroundStyle(c.encre)
                        Text("cette nuit").font(rond(11 * u, .semibold)).foregroundStyle(c.brume)
                    }
                    .fixedSize()
                } else if let couche = r.couche, let le = Nuits.date(couche.at) {
                    VStack(alignment: .trailing, spacing: 0) {
                        Text(Nuits.duree(Nuits.depuis(le, e.date))).font(rond(13.5 * u)).foregroundStyle(c.encre)
                        Text("la couche").font(rond(11 * u, .semibold)).foregroundStyle(c.brume)
                    }
                    .fixedSize()
                }
            }
            Spacer(minLength: 0)
            if !seul {
                FriseNuit(b: b, g: g, moi: moi, haut: 28 * u)
                Spacer(minLength: 0)
            }
            if let n, n.refus != true {
                NoteNuit(n: n, heure: Nuits.heure(Date(timeIntervalSince1970: n.at), Nuits.calendrier(b)), haut: (seul ? 66 : 46) * u)
            } else {
                consigne(b.repas, r.coteSuivant, seul, u, c).padding(.bottom, (seul ? 6 : 4) * u)
                BoutonsNuit(bebe: b.id, repas: b.repas, suivant: r.coteSuivant, haut: (seul ? 66 : 46) * u, u: u)
            }
        }
        .padding(.horizontal, 15 * u)
        .padding(.top, 13 * u)
        .padding(.bottom, 13 * u)
    }

    /// Des jumeaux : chacun sa ligne, un toucher chacun.
    private func plusieurs(_ bebes: [NuitsEtat.Bebe], _ u: CGFloat, _ c: TeintesNuit, _ jour: Bool) -> some View {
        let l = Array(bebes.prefix(petit ? 2 : 3))
        let titre = l.count < 3
        let g = Nuits.garde(l[0], e.date)
        return VStack(alignment: .leading, spacing: 0) {
            if titre {
                let mise = petit ? AnyLayout(VStackLayout(alignment: .leading, spacing: 0)) : AnyLayout(HStackLayout(spacing: 5 * u))
                mise {
                    Text(jour ? "Les nuits \(Nuits.de(Nuits.ensemble(l.map(\.prenom))))" : "Tu veilles sur \(Nuits.ensemble(l.map(\.prenom)))").font(rond(13.5 * u, .heavy)).foregroundStyle(c.encre)
                    if !jour {
                        Text("jusqu’à \(Nuits.heure(Nuits.seul(l[0], e.date) ? g.fin : g.jusqua, Nuits.calendrier(l[0])))").font(rond((petit ? 11.5 : 12) * u, .semibold)).foregroundStyle(c.brume)
                    }
                }
                .lineLimit(1).minimumScaleFactor(0.65)
                .padding(.horizontal, petit ? 3 * u : 0)
                Spacer(minLength: 0)
            }
            ForEach(Array(l.enumerated()), id: \.offset) { i, b in
                rang(b, u, (!titre ? 42 : petit ? 46 : 51) * u, c)
                    .background(RoundedRectangle(cornerRadius: 14 * u, style: .continuous).fill(c.encre.opacity(0.055)).padding(.horizontal, -4 * u))
                if i < l.count - 1 { Spacer(minLength: 0) }
            }
        }
        .padding(.horizontal, (petit ? 12 : 15) * u)
        .padding(.top, 13 * u)
        .padding(.bottom, 13 * u)
    }

    private func rang(_ b: NuitsEtat.Bebe, _ u: CGFloat, _ haut: CGFloat, _ c: TeintesNuit) -> some View {
        let r = Nuits.derniers(b, e.date), d = dernier(b, long: false), n = note(b)
        let l = GenreNuit.principal(b.repas, suivant: r.coteSuivant, dernier: r.repas?.k)
        let quoi = r.repas == nil ? "rien de noté" : Nuits.nomRepas(r.repas?.k ?? "")
        let lettre: String? = l[0].k == "tetee" ? (l[0].cote == "g" ? "G" : "D") : nil
        return HStack(spacing: (petit ? 7 : 10) * u) {
            Vers("nuits/\(b.id)") {
                HStack(spacing: (petit ? 7 : 10) * u) {
                    TeteNuit(m: b.membre, taille: haut * (petit ? 0.78 : 0.92))
                    VStack(alignment: .leading, spacing: 0) {
                        Text(r.repas == nil ? "–" : d.gros).font(rond((petit ? 15 : 18) * u, .heavy)).monospacedDigit().foregroundStyle(c.encre)
                        Text(petit ? b.prenom : "\(b.prenom), \(quoi)").font(rond(11.5 * u, .semibold)).foregroundStyle(c.brume)
                    }
                    .lineLimit(1).minimumScaleFactor(0.7)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            if let n, n.refus != true {
                BoutonChez(intent: AnnulerNuit(id: n.id)) {
                    HStack(spacing: 5) {
                        Image(systemName: "checkmark").font(.system(size: 13 * u, weight: .black)).foregroundStyle(c.coche)
                        if !petit { Text("Annuler").font(rond(13.5 * u)).foregroundStyle(c.encre) }
                    }
                    .frame(width: (petit ? 44 : 104) * u, height: haut * 0.92)
                    .socle(RoundedRectangle(cornerRadius: 15 * u, style: .continuous), c.bouton)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Noté. Annuler")
            } else if petit {
                BoutonNuit(bebe: b.id, g: l[0], texte: lettre, allume: true, debout: lettre != nil, haut: haut * 0.9, rayon: 15 * u, taille: 12.5 * u).frame(width: 46 * u)
            } else {
                BoutonNuit(bebe: b.id, g: l[0], texte: l[0].court, allume: true, haut: haut * 0.92, rayon: 15 * u, taille: 13.5 * u).frame(width: 104 * u)
                BoutonNuit(bebe: b.id, g: GenreNuit(k: "couche"), haut: haut * 0.92, rayon: 15 * u, taille: 14 * u).frame(width: 46 * u)
            }
        }
        .frame(height: haut)
    }

    // ── L'autre veille ──

    private func dodo(_ bebes: [NuitsEtat.Bebe], _ g: Nuits.Garde, _ moi: String, _ u: CGFloat) -> some View {
        let b = bebes[0], cal = Nuits.calendrier(b)
        let lui = b.parent(g.qui ?? g.premier)
        let noms = Nuits.ensemble(bebes.prefix(3).map(\.prenom))
        // le dernier quart d'heure avant de me lever : dans combien de temps
        let reste = Int((g.releve.timeIntervalSince(e.date) / 60).rounded(.up))
        let bientot = g.avantReleve && g.second == moi && reste > 0 && reste <= 15
        let titre = bientot ? "Tu prends le relais" : "Dors bien"
        let sous = bientot ? "dans \(reste)\u{00A0}min" : "\(Nuits.prenom(lui.n)) veille sur \(noms) jusqu’à \(Nuits.heure(g.jusqua, cal))"
        let tetes = HStack(alignment: .bottom, spacing: -11 * u) {
            TeteNuit(m: lui, taille: (petit ? 64 : 60) * u, bord: CouleurNuit.anneau, epais: 2.5 * u)
            ForEach(bebes.prefix(2)) { x in TeteNuit(m: x.membre, taille: 45 * u, bord: CouleurNuit.anneau, epais: 2.5 * u) }
        }
        return Group {
            if petit {
                // (tout au milieu : en haut et en bas, il laissait un trou entre les deux ; Elisa, 25 déc. : « centrer un peu »)
                VStack(alignment: .leading, spacing: 0) {
                    tetes.padding(.bottom, 9 * u)
                    Doux(texte: titre, taille: 18.5 * u, coeur: !bientot)
                    Text(sous).font(rond(12.5 * u, .semibold)).foregroundStyle(CouleurNuit.doux).lineLimit(3).minimumScaleFactor(0.8).fixedSize(horizontal: false, vertical: true).padding(.top, 2 * u)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            } else {
                VStack(spacing: 13 * u) {
                    HStack(spacing: 14 * u) {
                        tetes
                        VStack(alignment: .leading, spacing: 2 * u) {
                            Doux(texte: titre, taille: 22 * u, coeur: !bientot)
                            Text(sous).font(rond(13.5 * u, .semibold)).foregroundStyle(CouleurNuit.doux).lineLimit(2).minimumScaleFactor(0.85)
                        }
                        Spacer(minLength: 0)
                    }
                    FriseNuit(b: b, g: g, moi: moi, haut: 40 * u, heures: true, encre: .white, brume: CouleurNuit.doux)
                }
            }
        }
        .padding(.horizontal, 16 * u)
    }

    // ── Le jour ──

    private func jour(_ b: NuitsEtat.Bebe, _ g: Nuits.Garde, _ moi: String, _ u: CGFloat) -> some View {
        let cal = Nuits.calendrier(b)
        let encre = fondVisible ? Theme.encre : .white, brume = fondVisible ? Theme.brume : CouleurNuit.doux
        let hier = Nuits.reveilsHier(b, e.date)
        // (le matin, on dit la nuit qu'on vient de passer ; l'après-midi, ce n'est plus la question)
        let nuit = Nuits.minutes(e.date, cal) < 12 * 60 && hier > 0 ? "Cette nuit : \(hier) réveil\(hier > 1 ? "s" : "")" : nil
        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 6 * u) {
                Image(systemName: "moon.fill").font(.system(size: 14 * u, weight: .bold)).foregroundStyle(fondVisible ? Theme.violet : CouleurNuit.ambre)
                Text(petit ? "Ce soir" : "Nos nuits").font(rond(15 * u)).foregroundStyle(encre).lineLimit(1).minimumScaleFactor(0.75)
                Spacer(minLength: 0)
                if !petit, let nuit { Text(nuit).font(rond(12 * u, .semibold)).foregroundStyle(brume).lineLimit(1) }
            }
            Spacer(minLength: 0)
            if petit {
                ligne(b, g.premier, moi, "\(Langue.heure(Nuits.heure(g.debut, cal))) – \(Langue.heure(Nuits.heure(g.entiere ? g.fin : g.releve, cal)))", encre, brume, u)
                Spacer(minLength: 0)
                if !g.entiere { ligne(b, g.second, moi, "\(Langue.heure(Nuits.heure(g.releve, cal))) – \(Langue.heure(Nuits.heure(g.fin, cal)))", encre, brume, u) }
            } else {
                Text("Ce soir").font(rond(13 * u, .semibold)).foregroundStyle(brume).padding(.bottom, 6 * u)
                FriseNuit(b: b, g: g, moi: moi, haut: 56 * u, heures: true, encre: encre, brume: brume)
            }
        }
        .padding(16 * u)
    }

    private func ligne(_ b: NuitsEtat.Bebe, _ qui: String, _ moi: String, _ heures: String, _ encre: Color, _ brume: Color, _ u: CGFloat) -> some View {
        HStack(spacing: 10 * u) {
            TeteNuit(m: b.parent(qui), taille: 47 * u, bord: .white, epais: 1.6 * u)
            VStack(alignment: .leading, spacing: 0) {
                Text(qui == moi ? "Toi" : Nuits.prenom(b.parent(qui).n)).font(rond(15 * u, .heavy)).foregroundStyle(encre)
                Text(heures).font(rond(12 * u, .semibold)).foregroundStyle(brume)
            }
            .lineLimit(1).minimumScaleFactor(0.7)
        }
    }

    // ── Pas encore de nuits ──

    private func invite(_ u: CGFloat) -> some View {
        VStack(spacing: 8 * u) {
            Image(systemName: "moon.fill").font(.system(size: 22 * u, weight: .bold)).foregroundStyle(CouleurNuit.ambre)
                .frame(width: 50 * u, height: 50 * u)
                .background(Circle().fill(Color.white.opacity(0.13)))
            Text("Nos nuits").font(rond(15 * u, .heavy)).foregroundStyle(.white)
            Text("Organisez-vous pour que chacun puisse se reposer").font(rond(12 * u, .semibold)).foregroundStyle(CouleurNuit.doux).multilineTextAlignment(.center).lineLimit(3).minimumScaleFactor(0.85)
        }
        .padding(14 * u)
    }
}

// ───────── L'île dynamique et l'écran verrouillé ─────────

/// « 2 h 50 min », ou « 2:50 » dans l'île fermée : iOS le fait avancer tout seul, sans secondes (rien qui clignote la nuit). Avant iOS 18, il ne sait compter
/// qu'avec les secondes : on dit l'heure de la dernière tétée à la place.
struct DepuisNuit: View {
    let b: GardeNuit.Bebe
    var taille: CGFloat
    /// l'île fermée : « 2:50 » (iOS choisit ses mots d'après la largeur qu'on lui donne)
    var serre = false
    var cote: Alignment = .trailing

    static var compte: Bool { if #available(iOS 18.0, *) { return true } else { return false } }

    static func dit(_ b: GardeNuit.Bebe) -> String {
        guard b.dernier != nil else { return "rien de noté" }
        if b.genre == "biberon" { return compte ? "depuis le biberon" : "le biberon" }
        return compte ? "depuis la tétée" : "la tétée"
    }

    var body: some View {
        Group {
            if let d = b.dernier {
                if #available(iOS 18.0, *) {
                    Text(TimeDataSource<Date>.currentDate, format: .timer(countingUpIn: d..<d.addingTimeInterval(86400), showsHours: true, maxFieldCount: 2, maxPrecision: .seconds(60)))
                        .textVariant(.sizeDependent)
                } else {
                    Text(Temps.heure(d))
                }
            } else {
                Image(systemName: "moon.fill")
            }
        }
        .font(rond(taille, .heavy))
        .multilineTextAlignment(cote == .leading ? .leading : .trailing)
        .lineLimit(1)
        .foregroundStyle(CouleurNuit.ambre)
        .frame(width: taille * (serre ? 3.7 : 5.25), alignment: cote)
        .environment(\.locale, Temps.fr)
    }
}

/// La tête du bébé, dans l'anneau ambre de ma garde.
struct TeteGarde: View {
    let b: GardeNuit.Bebe
    var taille: CGFloat
    var body: some View { TeteDirect(m: EnDirect.membre(b.id, b.n), taille: taille, bord: CouleurNuit.bouton, epais: 1.8) }
}

/// Une ligne par bébé, quand ils sont deux.
struct RangGarde: View {
    let b: GardeNuit.Bebe
    let note: NuitsMemoire.Note?

    var body: some View {
        let l = GenreNuit.principal(b.repas, suivant: b.suivant, dernier: b.genre)
        HStack(spacing: 10) {
            Vers("nuits/\(b.id)") {
                HStack(spacing: 10) {
                    TeteGarde(b: b, taille: 38)
                    VStack(alignment: .leading, spacing: 0) {
                        Text(b.n).font(rond(12.5, .semibold)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.7)
                        DepuisNuit(b: b, taille: 16.5, cote: .leading)
                    }
                    Spacer(minLength: 0)
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            if let note, note.bebe == b.id {
                BoutonChez(intent: AnnulerNuit(id: note.id)) {
                    HStack(spacing: 5) {
                        Image(systemName: "checkmark").font(.system(size: 12, weight: .black)).foregroundStyle(CouleurNuit.ambre)
                        Text("Annuler").font(rond(13)).foregroundStyle(.white)
                    }
                    .frame(width: 144, height: 42)
                    .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Color.white.opacity(0.14)))
                }
                .buttonStyle(.plain)
            } else {
                BoutonNuit(bebe: b.id, g: l[0], texte: l[0].court, allume: true, haut: 42, rayon: 14, taille: 13).frame(width: 96)
                BoutonNuit(bebe: b.id, g: GenreNuit(k: "couche"), haut: 42, rayon: 14, taille: 13).frame(width: 42)
            }
        }
    }
}

/// Les boutons sous la garde, ou « Noté · Annuler » juste après.
struct BasGarde: View {
    let s: GardeNuit.ContentState
    var haut: CGFloat = 46

    var body: some View {
        if s.bebes.count > 1 {
            VStack(spacing: 8) { ForEach(s.bebes, id: \.id) { b in RangGarde(b: b, note: s.note) } }
        } else if let b = s.bebes.first {
            if let n = s.note {
                NoteNuit(n: n, heure: Temps.heure(Date(timeIntervalSince1970: n.at)), haut: haut)
            } else {
                BoutonsNuit(bebe: b.id, repas: b.repas, suivant: b.suivant, haut: haut)
            }
        }
    }
}

/// La garde est passée, et l'appli n'a pas encore été rouverte : un mot, sans bouton.
struct FinGarde: View {
    let s: GardeNuit.ContentState

    var body: some View {
        HStack(spacing: 12) {
            if let b = s.bebes.first { TeteGarde(b: b, taille: 42) }
            VStack(alignment: .leading, spacing: 1) {
                Doux(texte: s.releve.map { "\($0) prend le relais" } ?? "La nuit est passée", taille: 16.5, coeur: s.releve != nil)
                Text(s.releve == nil ? "Bonjour !" : "À toi de te reposer").font(rond(13, .semibold)).foregroundStyle(CouleurNuit.doux)
            }
            .lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: 0)
        }
    }
}

struct VueGardeVerrou: View {
    let s: GardeNuit.ContentState
    var fini = false

    var body: some View {
        VStack(spacing: 11) {
            if fini {
                FinGarde(s: s)
            } else {
                if s.bebes.count == 1, let b = s.bebes.first {
                    HStack(spacing: 11) {
                        TeteGarde(b: b, taille: 42)
                        VStack(alignment: .leading, spacing: 0) {
                            Text("Tu veilles sur \(b.n)").font(rond(16, .heavy)).foregroundStyle(.white).minimumScaleFactor(0.75)
                            Text("jusqu’à \(s.fin)").font(rond(12.5, .semibold)).foregroundStyle(CouleurNuit.doux)
                        }
                        Spacer(minLength: 0)
                        VStack(alignment: .trailing, spacing: -1) {
                            DepuisNuit(b: b, taille: 24)
                            Text(DepuisNuit.dit(b)).font(rond(11.5, .semibold)).foregroundStyle(CouleurNuit.doux)
                        }
                    }
                    .lineLimit(1)
                }
                BasGarde(s: s)
            }
        }
        .padding(.horizontal, 15)
        .padding(.vertical, 14)
        .background { CielNuit() }
    }
}

struct GardeEnDirect: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: GardeNuit.self) { c in
            VueGardeVerrou(s: c.state, fini: c.isStale)
                .environment(\.chez, Chez(id: c.attributes.maison))
                .activityBackgroundTint(Rdv.dessous)
                .activitySystemActionForegroundColor(.white)
                .widgetURL(Partage.lien(Self.lien(c.state), chez: c.attributes.maison))
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    if !c.isStale, c.state.bebes.count == 1, let b = c.state.bebes.first {
                        TeteGarde(b: b, taille: 42).padding(.leading, 4)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if !c.isStale, c.state.bebes.count == 1, let b = c.state.bebes.first {
                        DepuisNuit(b: b, taille: 21).frame(height: 42).padding(.trailing, 4)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    IleGarde(s: c.state, fini: c.isStale).padding(.horizontal, 4).environment(\.chez, Chez(id: c.attributes.maison))
                }
            } compactLeading: {
                if let b = c.state.bebes.first { TeteGarde(b: b, taille: 23).frame(width: 25, height: 25) }
            } compactTrailing: {
                if c.isStale {
                    Image(systemName: "moon.zzz.fill").font(.system(size: 13, weight: .bold)).foregroundStyle(CouleurNuit.ambre)
                } else if let b = Self.presse(c.state) {
                    DepuisNuit(b: b, taille: 13.5, serre: true)
                }
            } minimal: {
                if let b = c.state.bebes.first { TeteGarde(b: b, taille: 21).frame(width: 23, height: 23) }
            }
            .keylineTint(CouleurNuit.bouton)
            .widgetURL(Partage.lien(Self.lien(c.state), chez: c.attributes.maison))
        }
    }

    static func lien(_ s: GardeNuit.ContentState) -> String { "nuits" + (s.bebes.first.map { "/\($0.id)" } ?? "") }
    /// Des jumeaux : celui qui a mangé il y a le plus longtemps.
    static func presse(_ s: GardeNuit.ContentState) -> GardeNuit.Bebe? { s.bebes.min { ($0.dernier ?? .distantPast) < ($1.dernier ?? .distantPast) } }
}

/// L'île ouverte (appui long), sous l'appareil photo.
struct IleGarde: View {
    let s: GardeNuit.ContentState
    var fini = false

    var body: some View {
        if fini {
            FinGarde(s: s)
        } else {
            VStack(spacing: 8) {
                if s.bebes.count == 1, let b = s.bebes.first {
                    HStack(spacing: 5) {
                        Text("Tu veilles sur \(b.n)").font(rond(14.5, .heavy)).foregroundStyle(.white)
                        Text("jusqu’à \(s.fin)").font(rond(12.5, .semibold)).foregroundStyle(CouleurNuit.doux)
                        Spacer(minLength: 0)
                        Text(DepuisNuit.dit(b)).font(rond(12, .semibold)).foregroundStyle(CouleurNuit.doux)
                    }
                    .lineLimit(1).minimumScaleFactor(0.8)
                }
                BasGarde(s: s, haut: 44)
            }
        }
    }
}

// ───────── La famille d'exemple ─────────

extension NuitsEtat {
    /// Lou (et Sam) dans la nuit qui entoure `date` : Papa commence, je prends le relais à 2 h.
    static func exemple(_ date: Date, repas: String = "sein", jumeaux: Bool = false, moiDabord: Bool = false, notes: [(min: Double, k: String, c: String?)] = [(170, "tetee", "g"), (165, "couche", nil)]) -> NuitsEtat {
        let cal = Calendar.current
        let c = cal.dateComponents([.year, .month, .day, .hour], from: date)
        // la nuit de référence est celle-ci : après minuit, elle a commencé la veille
        let soir = (c.hour ?? 0) < 12 ? (cal.date(byAdding: .day, value: -1, to: date) ?? date) : date
        let s = cal.dateComponents([.year, .month, .day], from: soir)
        let ref = String(format: "%04d-%02d-%02d", s.year ?? 2026, s.month ?? 1, s.day ?? 1)
        func bebe(_ id: String, _ n: String, _ couleur: String, _ plusTard: Double) -> Bebe {
            Bebe(id: id, n: n, c: couleur, debut: 1260, releve: 120, fin: 420, premier: moiDabord ? "exemple:ex-1" : "exemple:ex-3", ref: ref, repas: repas, parents: [
                Parent(id: "exemple:ex-1", n: "Moi", c: "lavande", la: true, a: "exemple:ex-1"),
                Parent(id: "exemple:ex-3", n: "Papa", c: "ciel", la: true, a: "exemple:ex-3"),
            ], reveils: notes.enumerated().map { i, x in
                Reveil(id: "\(id)-\(i)", k: x.k, c: x.c, at: Nuits.iso(date.addingTimeInterval(-(x.min - plusTard) * 60)), de: "exemple:ex-1")
            }, a: id)
        }
        var l = [bebe("exemple:ex-lou", "Lou", "lavande", 0)]
        if jumeaux { l.append(bebe("exemple:ex-sam", "Sam", "mousse", 105)) }
        return NuitsEtat(moi: "exemple:ex-1", bebes: l)
    }
}

extension EntreeNuits {
    static func a(_ h: Int, _ m: Int) -> Date { Calendar.current.date(bySettingHour: h, minute: m, second: 0, of: Date()) ?? Date() }

    /// Dans la galerie des widgets : 3 h 10, c'est mon tour.
    static var exemple: EntreeNuits {
        let d = a(3, 10)
        return EntreeNuits(date: d, etat: .exemple(d))
    }
}
