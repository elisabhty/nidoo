import AppIntents
import SwiftUI
import WidgetKit

// « Câlins et bisous », dessiné : la figurine de Mamie serre la tienne dans ses bras, Léa t'embrasse et sa marque reste sur
// ta joue, Papa rêve à toi dans un nuage, Tom tient une pancarte « Allez Elisa ! », et un petit mot est une lettre tenue à
// deux mains. Tout est placé sur une toile de 170 de haut (le petit widget d'un grand iPhone), puis mis à l'échelle.
//
// Chaque geste a plusieurs scènes, qui passent chacune à leur tour (Elisa, 26 déc.) : l'appli les joue (sceneVivante.tsx), et en
// donne ici l'image, sans son fond ni son texte (src/lib/scenesVivantes.ts). Les personnages en morceaux, plus bas, servent tant
// qu'elle n'est pas dessinée.

/// Un nuage de pensée.
struct Nuage: Shape {
    func path(in r: CGRect) -> Path {
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.minX + x / 100 * r.width, y: r.minY + y / 78 * r.height) }
        var c = Path()
        c.move(to: p(28, 71))
        c.addCurve(to: p(5, 49), control1: p(13, 72), control2: p(3, 62))
        c.addCurve(to: p(18, 26), control1: p(-2, 38), control2: p(6, 25))
        c.addCurve(to: p(51, 11), control1: p(21, 10), control2: p(40, 3))
        c.addCurve(to: p(84, 22), control1: p(62, 2), control2: p(82, 7))
        c.addCurve(to: p(94, 48), control1: p(96, 24), control2: p(101, 39))
        c.addCurve(to: p(73, 69), control1: p(97, 62), control2: p(86, 72))
        c.addCurve(to: p(41, 72), control1: p(64, 77), control2: p(48, 78))
        c.addCurve(to: p(28, 71), control1: p(36, 75), control2: p(31, 74))
        c.closeSubpath()
        return c
    }
}

/// Les rayons derrière celui qui encourage.
struct Rayons: Shape {
    func path(in r: CGRect) -> Path {
        let c = CGPoint(x: r.midX, y: r.midY), l = r.width / 2
        var p = Path()
        for i in 0..<12 {
            let a = Double(i) * .pi / 6 + 0.14
            p.move(to: c)
            p.addLine(to: CGPoint(x: c.x + l * cos(a - 0.12), y: c.y + l * sin(a - 0.12)))
            p.addLine(to: CGPoint(x: c.x + l * cos(a + 0.12), y: c.y + l * sin(a + 0.12)))
            p.closeSubpath()
        }
        return p
    }
}

/// Les personnages et leur décor. `cx` : leur milieu ; `bas` : là où ils sont coupés (le bord du widget, ou le bouton) ;
/// `e` : l'échelle, en points par point de toile.
struct SceneGeste: View {
    let s: Attention
    let cx: CGFloat
    let bas: CGFloat
    let e: CGFloat
    /// le geste vient de partir : ils se serrent, les cœurs montent (0 à 5)
    var battement = 0
    var lignes = 3
    /// le petit cœur, au coin de la lettre
    var sceau = true
    /// le petit widget : une longue lettre est signée, il n'y a plus de titre au-dessus
    var signe: String? = nil
    /// la largeur de l'image d'une scène, en points
    var large: CGFloat = 0
    /// (sur du noir, les rayons éblouissaient)
    @Environment(\.surNoir) private var surNoir

    private var fete: Bool { s.etape != .recu }
    private var serre: Bool { battement % 2 == 1 }

    var body: some View {
        // Les longs mots ont besoin des quatre lignes de la lettre signée.
        let vue = large > 0 && signe == nil ? s.vue : nil
        return ZStack {
            if let vue {
                entiere(vue.n, vue.image)
            } else {
                switch s.k {
                case "calin", "bisou": duo
                case "coeur": pense
                case "courage": pancarte
                default: lettre
                }
            }
            if fete && vue == nil { envol }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .animation(.spring(duration: 0.7, bounce: 0.45), value: battement)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: dit))
    }

    /// Ce que lit VoiceOver : « Mamie te fait un câlin », « Mamie t'a écrit : … ».
    private var dit: String {
        if fete { return Langue.tr("Toi et " + s.proche.n) }
        let quoi = s.de.n + Langue.tr(" " + Geste.fait(s.k))
        guard let mot = s.mot, !mot.isEmpty else { return quoi }
        return quoi + " : " + mot
    }

    /// « Allez Elisa ! » : le premier prénom (long, il passe à la ligne).
    private var allez: String {
        let prenom = s.a.n.split(separator: " ").first.map(String.init) ?? s.a.n
        if !Langue.francais { return Langue.tr("Allez \(prenom) !").replacingOccurrences(of: " \(prenom)", with: (prenom.count > 8 ? "\n" : " ") + prenom) }
        return "Allez" + (prenom.count > 8 ? "\n" : " ") + prenom + "\u{00A0}!"
    }

    // ── les morceaux ──

    private func coeur(_ x: CGFloat, _ y: CGFloat, _ t: CGFloat, _ angle: Double, art: String = "picto-coeur") -> some View {
        Art(art).frame(width: t * e, height: t * e).rotationEffect(.degrees(angle)).position(x: cx + x * e, y: bas + y * e)
    }

    /// Les cœurs qui s'envolent quand le geste est parti.
    private var envol: some View {
        let art: String
        switch s.k {
        case "bisou": art = "geste-bisou"
        case "courage": art = "picto-etoile"
        case "coeur": art = "geste-coeur"
        default: art = "picto-coeur"
        }
        // (« je pense à toi » : le nuage prend le haut à droite)
        let places: [(CGFloat, CGFloat, CGFloat, Double)] = s.k == "coeur"
            ? [(-70, -46, 13, -20), (-66, -84, 18, 12), (-44, -110, 12, -8), (30, -34, 13, 14), (54, -20, 18, -12), (68, -46, 12, 18)]
            : large > 0 && s.vue != nil
            // (ceux de la scène sont déjà sur les bords)
            ? [(-62, -50, 11, -20), (-54, -78, 13, 12), (-40, -97, 10, -8), (38, -97, 11, 10), (54, -80, 13, -12), (62, -52, 11, 18)]
            : [(-70, -46, 13, -20), (-58, -84, 18, 12), (-40, -106, 12, -8), (44, -108, 15, 10), (60, -82, 20, -12), (69, -44, 13, 18)]
        return ForEach(0..<places.count, id: \.self) { i in
            let p = places[i]
            coeur(p.0, p.1, p.2, p.3, art: art)
                .offset(y: CGFloat(battement) * -2.4 * e)
                .scaleEffect(serre == (i % 2 == 0) ? 1.12 : 0.94)
        }
        .transition(.scale(scale: 0.2).combined(with: .opacity))
    }

    // ── une scène, telle que l'appli la joue ──

    /// L'image de la scène, au milieu de sa place ; son fond et ce qui y est écrit, dessinés ici. Les mêmes mesures :
    /// src/lib/scenesVivantes.ts (LARGE, HAUT, `texte`), une toile de 940 sur 614.
    private func entiere(_ n: Int, _ image: Image) -> some View {
        let p = large / 940, haut = 614 * p, x0 = cx - large / 2, y0 = bas - haut
        return ZStack {
            switch s.k {
            case "calin", "bisou":
                Art("picto-coeur").frame(width: 860 * p, height: 860 * p).opacity(0.38).scaleEffect(serre ? 1.05 : 1).position(x: cx, y: y0 + 300 * p)
            case "courage":
                Rayons().fill(Color.white.opacity(surNoir ? 0.1 : 0.36)).frame(width: 3200 * p, height: 3200 * p).position(x: cx, y: y0 + 350 * p)
            case "coeur" where n == 1:
                Rayons().fill(Color.white.opacity(surNoir ? 0.1 : 0.36)).frame(width: 3200 * p, height: 3200 * p).position(x: cx, y: y0 + 350 * p)
            case "coeur" where n == 2:
                Art("geste-coeur").frame(width: 640 * p, height: 640 * p).opacity(0.2).position(x: cx, y: y0 + 330 * p)
            default: EmptyView()
            }
            // (une scène a déjà ses cœurs : ceux-ci ne passent qu'au moment où le geste part, et derrière eux : jamais sur un visage)
            if fete && battement % 5 != 0 { envol }
            image.resizable().couleurs().frame(width: large, height: haut)
                .scaleEffect(serre ? 1.035 : 1, anchor: .bottom)
                .position(x: cx, y: bas - haut / 2)
            if let e = Self.ecrit(s.k, n) {
                let r = CGRect(x: x0 + e.place.minX * p, y: y0 + e.place.minY * p, width: e.place.width * p, height: e.place.height * p)
                let texte = Self.insecable(s.k == "courage" ? allez.replacingOccurrences(of: "\n", with: " ") : (s.mot ?? Langue.tr("Un petit mot pour toi")))
                Text(verbatim: texte)
                    .font(rond(Self.taille(texte, r.size, e.max * p, e.lignes), s.k == "courage" ? .heavy : .bold))
                    .foregroundStyle(s.k == "courage" ? Color.white : Color(hex: 0x3B3350))
                    .multilineTextAlignment(.center)
                    .lineLimit(e.lignes)
                    .minimumScaleFactor(0.6)
                    .frame(width: r.width, height: r.height)
                    .position(x: r.midX, y: r.midY)
            }
        }
    }

    /// Où s'écrit le mot (en points de scène), la taille de ses lettres et son nombre de lignes, au plus : le ruban du
    /// supporter, la bulle, la lettre qui sort de l'enveloppe.
    private static func ecrit(_ k: String, _ n: Int) -> (place: CGRect, max: CGFloat, lignes: Int)? {
        switch (k, n) {
        case ("courage", 2): return (CGRect(x: 150, y: 462, width: 640, height: 108), 74, 1)
        case ("mot", 1): return (CGRect(x: 480, y: 110, width: 396, height: 296), 66, 4)
        case ("mot", 2): return (CGRect(x: 172, y: 280, width: 596, height: 160), 66, 3)
        default: return nil
        }
    }

    /// Ni « ! » seul en début de ligne, ni « à » seul au bout.
    private static func insecable(_ t: String) -> String {
        var s = t
        for p in ["!", "?", ":", ";", "»"] { s = s.replacingOccurrences(of: " " + p, with: "\u{00A0}" + p) }
        for m in ["à", "À", "y", "a"] { s = s.replacingOccurrences(of: " " + m + " ", with: " " + m + "\u{00A0}") }
        return s.hasPrefix("À ") ? "À\u{00A0}" + s.dropFirst(2) : s
    }

    /// Les plus grandes lettres qui tiennent, sans couper un mot en deux (une lettre fait à peu près 0,56 fois sa taille).
    private static func taille(_ texte: String, _ place: CGSize, _ max: CGFloat, _ lignes: Int) -> CGFloat {
        let mots = texte.split(separator: " ").map { CGFloat($0.count) }
        var t = max
        while t > 6 {
            let parLigne = place.width / (t * 0.56)
            var n = 1, ici: CGFloat = 0
            for m in mots {
                if ici > 0, ici + 1 + m > parLigne { n += 1; ici = m } else { ici += (ici > 0 ? 1 : 0) + m }
            }
            if n <= lignes, CGFloat(n) * t * 1.22 <= place.height, (mots.max() ?? 0) <= parLigne { break }
            t -= 0.5
        }
        return t
    }

    // ── à deux ──

    /// Le câlin est le même dans les deux sens ; pour un bisou, celui qui embrasse change.
    private var image: Image? {
        if s.k == "calin" { return Persos.pose("calin", s.proche) }
        return Persos.pose(s.etape == .recu ? "bisou" : "bisoua", s.proche)
    }

    private var duo: some View {
        let l = 152 * e, h = l * 660 / 940
        return ZStack {
            Art("picto-coeur").frame(width: 164 * e, height: 164 * e).opacity(0.42)
                .scaleEffect(serre ? 1.06 : 1)
                .position(x: cx, y: bas - h * 0.56)
            if let image {
                image.resizable().couleurs().frame(width: l, height: h)
                    .scaleEffect(x: serre ? 0.965 : 1, y: serre ? 1.03 : 1, anchor: .bottom)
                    .position(x: cx, y: bas - h / 2)
            } else {
                pastilles(h)
            }
            if !fete {
                coeur(-62, -90, 16, -16)
                coeur(62, -74, 20, 14)
                coeur(52, -102, 12, -8)
            }
        }
    }

    /// Les poses ne sont pas encore dessinées (l'appli les prépare à son ouverture) : les deux têtes, joue contre joue.
    private func pastilles(_ h: CGFloat) -> some View {
        let t = h * 0.66
        return ZStack(alignment: .bottom) {
            HStack(spacing: -t * 0.16) {
                Pastille(m: s.de, taille: t, humeur: false)
                Pastille(m: s.a, taille: t, humeur: false)
            }
            Art("geste-\(s.k)").frame(width: t * 0.5, height: t * 0.5).offset(y: t * 0.14)
        }
        .position(x: cx, y: bas - h * 0.52)
    }

    /// Sa pose à lui seul, sinon sa pastille.
    @ViewBuilder
    private func seul(_ pose: String, _ m: Etat.Membre, _ l: CGFloat) -> some View {
        if let image = Persos.pose(pose, m) {
            image.resizable().couleurs().frame(width: l, height: l)
        } else if let image = Persos.image(m) {
            image.resizable().couleurs().frame(width: l, height: l)
        } else {
            Pastille(m: m, taille: l * 0.7, humeur: false).frame(width: l, height: l)
        }
    }

    // ── il pense à toi ──

    private var pense: some View {
        let l = 112 * e, n = 84 * e
        let nx = cx - 6 * e, ny = bas - 122 * e
        return ZStack {
            seul("pense", s.de, l).position(x: cx - 84 * e + l / 2, y: bas - l / 2)
            Group {
                Nuage().fill(Color.white).frame(width: n, height: n * 0.78).position(x: nx + n / 2, y: ny + n * 0.39)
                Circle().fill(Color.white).frame(width: 11 * e, height: 11 * e).position(x: cx + 6 * e, y: bas - 52 * e)
                Circle().fill(Color.white).frame(width: 6.5 * e, height: 6.5 * e).position(x: cx - 3 * e, y: bas - 41 * e)
            }
            .shadow(color: Color(hex: 0x5E3FC4, opacite: 0.2), radius: 3 * e, y: 2 * e)
            dansLeNuage(44 * e).scaleEffect(serre ? 1.07 : 1).position(x: nx + 42 * e, y: ny + 31 * e)
            Art("geste-coeur").frame(width: 20 * e, height: 20 * e).rotationEffect(.degrees(12)).scaleEffect(serre ? 1.2 : 1)
                .position(x: nx + 63 * e, y: ny + 48 * e)
        }
    }

    private func dansLeNuage(_ t: CGFloat) -> some View {
        ZStack {
            LinearGradient(colors: [Color(hex: 0xEFE6FF), Color(hex: 0xD5C6F7)], startPoint: .top, endPoint: .bottom)
            seul("joie", s.a, t * 1.55).offset(y: t * 0.21)
        }
        .frame(width: t, height: t)
        .clipShape(Circle())
    }

    // ── sa pancarte, sa lettre ──

    /// Il tient sa pancarte (ou sa lettre) devant lui, les bras posés dessus : une seule image, dont la ligne des mains suit le
    /// haut de la pancarte (`TIENT`, src/lib/posesGestes.tsx). `haut` : ce qu'on voit de la pancarte ; ce qui y est écrit est
    /// au milieu. (Elisa, 25 déc. : « ça fait bizarre là », deux mains coupées flottaient au-dessus.)
    private func tient<C: View>(haut: CGFloat, large: CGFloat, angle: Double, k: CGFloat, perso: CGFloat = 80, papier: Color, ombre: Color, couture: Color? = nil, @ViewBuilder _ contenu: () -> C) -> some View {
        let l = perso * k, ligne = l * 0.95, plein = (haut + 26) * k
        let image = Persos.pose("tient", s.de)
        return ZStack(alignment: .top) {
            // sa pose n'est pas encore dessinée : il dépasse derrière
            if image == nil { seul("joie", s.de, l).offset(y: l * 0.06) }
            contenu()
                .padding(.top, 2 * k)
                .frame(width: large * k, height: haut * k)
                .frame(height: plein, alignment: .top)
                .socle(RoundedRectangle(cornerRadius: 11 * k, style: .continuous), papier, ombre: ombre, flou: 4.5 * k, y: 3 * k)
                .overlay {
                    if let couture {
                        RoundedRectangle(cornerRadius: 8 * k, style: .continuous)
                            .strokeBorder(couture, style: StrokeStyle(lineWidth: 1.4 * k, dash: [5 * k, 4 * k])).padding(4 * k)
                    }
                }
                .offset(y: ligne)
            if let image {
                image.resizable().couleurs().frame(width: l * 1.6, height: l * 1.05)
                    .shadow(color: ombre, radius: 1.6 * k, y: 1.2 * k)
            }
        }
        .frame(width: max(large * k, l * 1.6), height: ligne + plein, alignment: .top)
        .rotationEffect(.degrees(angle), anchor: UnitPoint(x: 0.5, y: ligne / (ligne + plein)))
        .offset(y: serre ? -2 * k : 0)
        .position(x: cx, y: bas - haut * k + (plein - ligne) / 2)
    }

    private var pancarte: some View {
        // en moyen, il a plus de place
        let k = lignes > 2 ? e * 1.08 : e
        return ZStack {
            Rayons().fill(Color.white.opacity(surNoir ? 0.1 : 0.36)).frame(width: 460 * k, height: 460 * k).position(x: cx, y: bas - 62 * k)
            tient(haut: 50, large: 130, angle: -2, k: k, papier: Color(hex: 0xFFFDF6), ombre: Color(hex: 0x8A4F00, opacite: 0.28), couture: Color(hex: 0xF2B34B)) {
                Text(verbatim: allez)
                    .font(rond((allez.contains("\n") ? 17 : 20) * k, .heavy))
                    .foregroundStyle(Color(hex: 0xB75208))
                    .multilineTextAlignment(.center)
                    .lineLimit(allez.contains("\n") ? 2 : 1)
                    .minimumScaleFactor(0.55)
                    .padding(.horizontal, 10 * k)
            }
        }
    }

    private var lettre: some View {
        let mot = s.mot ?? Langue.tr("Un petit mot pour toi")
        let f = Feuille(mot, grande: lignes > 2, signee: signe != nil)
        return ZStack {
            tient(haut: f.haut, large: f.large, angle: 1.2, k: e, perso: f.perso, papier: Color(hex: 0xFFFBF1), ombre: Color(hex: 0x1B659C, opacite: 0.26)) {
                VStack(spacing: 0) {
                    Text(verbatim: mot)
                        .font(rond(f.taille * e, f.court ? .heavy : .semibold))
                        .foregroundStyle(Color(hex: 0x3B3350))
                        .lineLimit(f.lignes)
                        .lineSpacing(f.court ? 1.5 * e : 0.6 * e)
                        // (des lettres très larges : elle rapetisse plutôt que de couper la fin)
                        .minimumScaleFactor(0.6)
                        .multilineTextAlignment(f.court ? .center : .leading)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: f.court ? .center : .leading)
                    if f.signee, let signe {
                        HStack(spacing: 3 * e) {
                            Text(signe).font(rond(12.5 * e, .heavy)).foregroundStyle(Geste.teinte("mot").encre).lineLimit(1).minimumScaleFactor(0.7)
                            Art("picto-coeur").frame(width: 13 * e, height: 13 * e)
                        }
                        .frame(maxWidth: .infinity, alignment: .trailing)
                        .padding(.bottom, 5 * e)
                    }
                }
                .padding(.horizontal, 12 * e)
            }
            if sceau && !f.signee { coeur(f.large / 2 - 3, -8, 19, 10) }
        }
    }
}

/// La lettre s'adapte à la longueur du mot, pour qu'il se lise toujours en entier (Elisa, 25 déc. : « le max de caractères
/// que le widget peut contenir, pour pas que ça fasse chelou »). L'appli n'en laisse pas écrire plus de 60 : les mêmes
/// mesures, et la limite, dans src/lib/petitMot.ts. Tout est en points de toile.
struct Feuille {
    var taille: CGFloat = 18, lignes = 2, haut: CGFloat = 63, large: CGFloat = 142, perso: CGFloat = 80
    /// « Bisous ! » s'écrit en grand, au milieu
    var court = true
    /// au bas de la lettre, le prénom de celui qui écrit (il remplace le titre, au-dessus de lui)
    var signee = false

    /// Au-delà, dans le petit widget et dans l'île, elle prend toute la place.
    static let longue = 30
    static func longueur(_ mot: String) -> Int { mot.unicodeScalars.count }

    init(_ mot: String, grande: Bool, signee: Bool) {
        let n = Self.longueur(mot)
        if grande {
            if n > 44 { taille = 10.8; lignes = 4; large = 150; court = false } else if n > 28 { taille = 13; lignes = 3; large = 150; court = false } else if n > 18 { taille = 15; lignes = 3 }
        } else if n <= 14 {
            haut = 47; lignes = 1
        } else if n <= Self.longue {
            taille = 13; haut = 47
        } else {
            large = 164; court = false; lignes = 4
            if signee { taille = 13; haut = 88; perso = 60; self.signee = true } else { taille = 11.8; haut = 62; perso = 59 }
        }
    }
}

struct VueGestes: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            let s = Gestes.scene(etat, e.local, e.date)
            Group {
                switch f {
                case .accessoryCircular: cercle(s, sansDestinataire: etat.autresAvecTelephone.isEmpty)
                case .accessoryRectangular: rectangle(s, sansDestinataire: etat.autresAvecTelephone.isEmpty)
                default: GeometryReader { g in accueil(etat, s, g.size) }
                }
            }
            .bandeau(e)
            .fondPlein(f) { fond(s.montre) }
            .privacySensitive()
            .ouvre(destination(s, sansDestinataire: etat.autresAvecTelephone.isEmpty))
        } else {
            VueVide(e: e, f: f, titre: "Câlins et bisous", destination: "attention")
        }
    }

    private func destination(_ scene: Gestes.Scene, sansDestinataire: Bool) -> String {
        if let geste = scene.montre, geste.etape == .recu { return "recus/\(geste.id)" }
        if sansDestinataire { return "inviter" }
        return "attention"
    }

    private func fond(_ s: Attention?) -> LinearGradient { Geste.teinte(s?.k ?? e.local.aEnvoyer ?? "calin").fond }

    @ViewBuilder
    private func accueil(_ etat: Etat, _ s: Gestes.Scene, _ t: CGSize) -> some View {
        if let montre = s.montre, !etat.autresAvecTelephone.isEmpty || montre.etape == .recu {
            if f == .systemSmall { petit(montre, s, t) } else { moyen(montre, s, t) }
        } else if etat.autresAvecTelephone.isEmpty {
            personne(t)
        } else {
            aQui(etat, t)
        }
    }

    private func bas(_ s: Attention) -> CGFloat {
        // (une scène monte un peu : leurs mains, le ruban et la lettre se voient au-dessus du bouton)
        if s.vue != nil { return s.k == "courage" ? 131 : s.k == "coeur" || s.k == "mot" ? 134 : 138 }
        return deux(s.k) ? 144 : s.k == "coeur" ? 142 : 126
    }
    private func deux(_ k: String) -> Bool { k == "calin" || k == "bisou" }

    // ───────── Le petit ─────────

    private func petit(_ s: Attention, _ tout: Gestes.Scene, _ t: CGSize) -> some View {
        let u = t.height / 170
        // un long petit mot : la lettre prend toute la place, et porte sa signature
        let lettre = s.k == "mot" && s.etape == .recu && Feuille.longueur(s.mot ?? "") > Feuille.longue
        return ZStack(alignment: .bottom) {
            SceneGeste(s: s, cx: t.width / 2, bas: bas(s) * u, e: (deux(s.k) ? 0.98 : s.k == "coeur" ? 0.92 : 0.83) * u, battement: e.battement, lignes: 2, signe: lettre ? Mots.prenomCourt(s.de.n) : nil, large: (s.k == "mot" ? 152 : 172) * u)
            if !lettre {
                titre(s, 12.5 * u)
                    .padding(.horizontal, 9 * u)
                    .padding(.top, 10 * u)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            }
            // plusieurs gestes attendent : le suivant est dans la même capsule que le bouton
            HStack(spacing: 0) {
                bouton(s, u, serre: tout.suivant != nil)
                if let id = tout.suivant { suivant(id, tout.attendent, s.k, u, largeur: 38) }
            }
            .socle(Capsule(), tout.suivant == nil ? .clear : .white, ombre: .black.opacity(tout.suivant == nil ? 0 : 0.14), flou: 4 * u, y: 2 * u)
            .padding(.horizontal, 12 * u)
            .padding(.bottom, 11 * u)
        }
    }

    /// « Mamie te fait un câlin », sur une ligne ; un prénom trop long s'abrège.
    private func titre(_ s: Attention, _ taille: CGFloat) -> some View {
        HStack(spacing: 4) {
            MarqueMaison(.dessin, taille * 0.88)
            ViewThatFits(in: .horizontal) {
                ligne(s, s.proche.n, taille)
                ligne(s, Mots.prenomCourt(s.proche.n), taille).minimumScaleFactor(0.75)
            }
        }
    }

    private func ligne(_ s: Attention, _ nom: String, _ taille: CGFloat) -> some View {
        let qui = Text(s.etape == .recu ? nom : "Toi et \(nom)").font(rond(taille, .heavy)).foregroundStyle(Theme.texte)
        let quoi = Text(s.etape == .recu ? " " + Geste.fait(s.k) : "").font(rond(taille)).foregroundStyle(Geste.teinte(s.k).texte)
        return (qui + quoi).lineLimit(1)
    }

    // ───────── Le moyen ─────────

    private func moyen(_ s: Attention, _ tout: Gestes.Scene, _ t: CGSize) -> some View {
        let u = t.height / 170
        let x = t.width - 156 * u
        return ZStack(alignment: .topLeading) {
            SceneGeste(s: s, cx: x * 0.49, bas: 170 * u, e: (deux(s.k) ? 1.32 : 1.24) * u, battement: e.battement, lignes: 3, large: (deux(s.k) ? 218 : 212) * u)
            colonne(s, tout, u)
                .frame(width: 142 * u, height: 139 * u, alignment: .topLeading)
                .padding(.leading, x - 1)
                .padding(.top, 16 * u)
            MarqueMaison(.pastille, 11.5 * u).padding(10 * u)
        }
        .frame(width: t.width, height: t.height, alignment: .topLeading)
    }

    private func colonne(_ s: Attention, _ tout: Gestes.Scene, _ u: CGFloat) -> some View {
        let t = Geste.teinte(s.k)
        return VStack(alignment: .leading, spacing: 0) {
            if s.etape != .recu { Spacer(minLength: 0) }
            HStack(alignment: .top, spacing: 4 * u) {
                if s.etape == .recu {
                    ViewThatFits(in: .horizontal) {
                        nom(s.proche.n, u)
                        nom(Mots.prenomCourt(s.proche.n), u).minimumScaleFactor(0.75)
                    }
                } else {
                    Text("Toi et \(s.proche.n)").font(rond(19 * u, .heavy)).foregroundStyle(Theme.encre).lineLimit(2).minimumScaleFactor(0.7)
                }
                Spacer(minLength: 0)
                if let id = tout.suivant {
                    suivant(id, tout.attendent, s.k, u, largeur: 34, hauteur: 27)
                        .socle(Capsule(), .white, ombre: .black.opacity(0.1), flou: 3 * u, y: 1.5 * u)
                }
            }
            if s.etape == .recu {
                Text(Geste.fait(s.k)).font(rond(14.5 * u)).foregroundStyle(t.encre).lineLimit(1).minimumScaleFactor(0.8)
                Text(Temps.ilYA(s.quand, maintenant: e.date)).font(rond(11 * u, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).padding(.top, 2 * u)
            }
            if s.etape == .recu { Spacer(minLength: 0) } else { Color.clear.frame(height: 11 * u) }
            bouton(s, u)
            HStack(spacing: 7 * u) {
                ForEach(Geste.autres(s.etape == .recu ? Geste.retour(s.k) : s.k), id: \.self) { k in autre(k, s, u) }
            }
            .padding(.top, 9 * u)
            if s.etape != .recu { Spacer(minLength: 0) }
        }
    }

    private func nom(_ n: String, _ u: CGFloat) -> some View {
        Text(n).font(rond(19 * u, .heavy)).foregroundStyle(Theme.encre).lineLimit(1)
    }

    /// Un autre geste, à la place (ou en plus) de celui du bouton.
    @ViewBuilder
    private func autre(_ k: String, _ s: Attention, _ u: CGFloat) -> some View {
        let dessin = Art("geste-\(k)").frame(width: 23 * u, height: 23 * u)
            .frame(maxWidth: .infinity).frame(height: 32 * u)
            .socle(Capsule(), .white.opacity(0.78))
            .contentShape(Capsule())
        if s.etape == .recu {
            BoutonChez(intent: RendreGeste(id: s.id, a: s.de.id, k: k)) { dessin }.buttonStyle(.plain).accessibilityLabel("Lui envoyer : \(Geste.nom(k))")
        } else {
            BoutonChez(intent: EnvoyerAttention(a: s.a.id, k: k)) { dessin }.buttonStyle(.plain).accessibilityLabel("Lui envoyer : \(Geste.nom(k))")
        }
    }

    // ───────── Les boutons ─────────

    @ViewBuilder
    private func bouton(_ s: Attention, _ u: CGFloat, serre: Bool = false) -> some View {
        let t = Geste.teinte(s.k)
        if s.etape == .recu {
            BoutonChez(intent: RendreGeste(id: s.id, a: s.de.id, k: Geste.retour(s.k))) {
                // (d'autres gestes attendent, à côté : « Un cœur en retour » n'y tenait plus)
                Text(serre ? Geste.rendreCourt(s.k) : Geste.rendre(s.k))
                    .font(rond(13.5 * u)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.75)
                    .padding(.horizontal, 9 * u)
                    .frame(maxWidth: .infinity).frame(height: 34 * u)
                    .socle(Capsule(), t.bouton, ombre: .black.opacity(0.18), flou: 4 * u, y: 2 * u)
                    .contentShape(Capsule())
            }
            .buttonStyle(.plain)
            .invalidatableContent()
        } else {
            HStack(spacing: 5 * u) {
                Image(systemName: "checkmark").font(.system(size: 12 * u, weight: .black))
                Text(Geste.parti(s.k, rendu: s.etape == .rendu)).font(rond(13.5 * u)).lineLimit(1).minimumScaleFactor(0.8)
            }
            .foregroundStyle(t.encre)
            .frame(maxWidth: .infinity).frame(height: 34 * u)
            .socle(Capsule(), .white, ombre: .black.opacity(0.14), flou: 4 * u, y: 2 * u)
        }
    }

    private func suivant(_ id: String, _ n: Int, _ k: String, _ u: CGFloat, largeur: CGFloat, hauteur: CGFloat = 34) -> some View {
        BoutonChez(intent: GesteSuivant(id: id)) {
            Text("+\(n)").font(rond(12 * u, .heavy)).foregroundStyle(Geste.teinte(k).encre)
                .frame(width: largeur * u, height: hauteur * u)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Voir le geste suivant, \(n) en attente")
    }

    // ───────── Personne n'attend de réponse : à qui fait-on un câlin ? ─────────

    private func aQui(_ etat: Etat, _ t: CGSize) -> some View {
        let u = t.height / 170, moyen = f != .systemSmall
        let k = e.local.aEnvoyer ?? "calin"
        // Ceux qui ne peuvent pas recevoir de geste ne deviennent pas des boutons.
        // On réserve une place à « + Inviter » si la maison a des proches sans téléphone.
        let gens = etat.autresAvecTelephone
        let invitation = gens.count < etat.autres.count
        let vus = Array(gens.prefix((moyen ? 5 : 4) - (invitation ? 1 : 0)))
        let nombre = vus.count + (invitation ? 1 : 0)
        return ZStack(alignment: .topLeading) {
            Art(k == "coeur" ? "geste-coeur" : "picto-coeur").frame(width: (moyen ? 130 : 96) * u, height: (moyen ? 130 : 96) * u)
                .rotationEffect(.degrees(-14)).opacity(0.19)
                .position(x: t.width - (moyen ? 26 : 20) * u, y: (moyen ? 150 : 158) * u)
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 6 * u) {
                    if !moyen { Art("geste-\(k)").frame(width: 19 * u, height: 19 * u) }
                    Text(moyen ? "Envoyer une attention à quelqu’un" : Geste.nom(k))
                        .font(rond((moyen ? 15 : 13) * u, .heavy)).foregroundStyle(Theme.texte).lineLimit(1).minimumScaleFactor(0.8).layoutPriority(1)
                    Spacer(minLength: 0)
                    MarqueMaison(moyen ? .pastille : .dessin, 12 * u)
                }
                if moyen { choix(k, u).padding(.top, 8 * u) }
                Spacer(minLength: 0)
                if moyen || nombre < 3 {
                    let taille: CGFloat = moyen ? (nombre > 4 ? 51 : 56) : nombre == 1 ? 84 : 60
                    HStack(spacing: 0) {
                        ForEach(vus) { m in tete(m, k, taille, u) }
                        if invitation { inviterProche(k, taille, u) }
                    }
                } else {
                    VStack(spacing: 3 * u) {
                        HStack(spacing: 0) { ForEach(vus.prefix(2)) { m in tete(m, k, 41, u) } }
                        HStack(spacing: 0) {
                            ForEach(vus.dropFirst(2)) { m in tete(m, k, 41, u) }
                            if invitation { inviterProche(k, 41, u) }
                        }
                    }
                }
                if !moyen && nombre < 3 { Spacer(minLength: 0) }
            }
            .padding(.horizontal, (moyen ? 18 : 12) * u)
            .padding(.top, 15 * u)
            .padding(.bottom, (moyen ? 13 : 9) * u)
        }
        .frame(width: t.width, height: t.height)
    }

    private func choix(_ k: String, _ u: CGFloat) -> some View {
        HStack(spacing: 6 * u) {
            ForEach(Geste.tous, id: \.self) { x in
                BoutonChez(intent: ChoisirGeste(k: x)) {
                    HStack(spacing: 4 * u) {
                        Art("geste-\(x)").frame(width: 18 * u, height: 18 * u)
                        Text(Geste.nom(x)).font(rond(11.5 * u)).lineLimit(1).minimumScaleFactor(0.8)
                    }
                    .foregroundStyle(x == k ? Color.white : Color(hex: 0x4A4560))
                    .frame(maxWidth: .infinity).frame(height: 30 * u)
                    .socle(Capsule(), x == k ? Geste.teinte(k).bouton : .white.opacity(0.86))
                    .contentShape(Capsule())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(x == k ? .isSelected : [])
            }
        }
    }

    private func tete(_ m: Etat.Membre, _ k: String, _ taille: CGFloat, _ u: CGFloat) -> some View {
        BoutonChez(intent: EnvoyerAttention(a: m.id, k: k)) {
            VStack(spacing: 2 * u) {
                Pastille(m: m, taille: taille * u, humeur: false).shadow(color: Geste.teinte(k).encre.opacity(0.22), radius: 3 * u, y: 2 * u)
                Text(Mots.prenomCourt(m.n)).font(rond(10.5 * u)).foregroundStyle(Theme.texte).lineLimit(1).minimumScaleFactor(0.8)
            }
            .frame(maxWidth: .infinity)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(m.n) : \(Geste.nom(k))")
    }

    /// La place d'un destinataire devient une invitation, sans déclencher d'envoi.
    private func inviterProche(_ k: String, _ taille: CGFloat, _ u: CGFloat) -> some View {
        Vers("inviter") {
            VStack(spacing: 2 * u) {
                Image(systemName: "plus")
                    .font(.system(size: taille * 0.37 * u, weight: .semibold))
                    .foregroundStyle(Geste.teinte(k).encre)
                    .frame(width: taille * u, height: taille * u)
                    .background(.white.opacity(0.76), in: Circle())
                    .overlay { Circle().strokeBorder(.white.opacity(0.9), lineWidth: 1.5 * u) }
                Text("Inviter").font(rond(10.5 * u)).foregroundStyle(Theme.texte).lineLimit(1).minimumScaleFactor(0.7)
            }
            .frame(maxWidth: .infinity)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(verbatim: Langue.tr("+ Inviter")))
    }

    /// Seul, ou seulement avec des proches sans téléphone : le widget ouvre les invitations.
    private func personne(_ t: CGSize) -> some View {
        let u = t.height / 170
        return VStack(spacing: 4 * u) {
            Art("geste-calin").frame(height: 58 * u)
            Text("Les attentions arrivent ici").font(rond(13.5 * u, .heavy)).foregroundStyle(Theme.texte).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.82)
            Vers("inviter") {
                Text("+ Inviter").font(rond(13 * u, .heavy))
                    .foregroundStyle(Geste.teinte("calin").encre)
                    .padding(.horizontal, 15 * u).frame(height: 32 * u)
                    .socle(Capsule(), .white.opacity(0.85))
            }.buttonStyle(.plain)
        }
        .padding(.horizontal, 10 * u)
        .frame(width: t.width, height: t.height)
    }

    // ───────── L'écran verrouillé ─────────

    private func cercle(_ s: Gestes.Scene, sansDestinataire: Bool) -> some View {
        let libelle: String
        if let m = s.montre, m.etape == .recu {
            libelle = m.proche.n + Langue.tr(" " + Geste.fait(m.k))
        } else {
            libelle = Langue.tr(sansDestinataire ? "+ Inviter" : "Envoyer une attention à quelqu’un")
        }
        return ZStack {
            DisqueVerrou()
            if let m = s.montre, m.etape == .recu {
                VStack(spacing: 0) {
                    Image(systemName: Geste.symbole(m.k)).font(.system(size: 20, weight: .semibold))
                    Text(verbatim: Mots.prenomCourt(m.de.n)).font(.system(size: 11, weight: .bold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.6)
                }
                .padding(.horizontal, 5)
            } else if sansDestinataire {
                VStack(spacing: 2) {
                    Image(systemName: "plus").font(.system(size: 20, weight: .semibold))
                    Text("Inviter").font(.system(size: 11, weight: .bold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.6)
                }
                .padding(.horizontal, 5)
            } else {
                Image(systemName: "heart.fill").font(.system(size: 25, weight: .bold))
            }
        }
        .accessibilityLabel(Text(verbatim: libelle))
    }

    private func motVerrou(_ mot: String, _ taille: CGFloat) -> some View {
        Text(verbatim: mot)
            .font(.system(size: taille, weight: .semibold, design: .rounded))
            .lineLimit(nil)
            .fixedSize(horizontal: false, vertical: true)
    }

    private func rectangle(_ s: Gestes.Scene, sansDestinataire: Bool) -> some View {
        HStack(spacing: 6) {
            if let m = s.montre, m.etape == .recu {
                // (un long petit mot prend toute la largeur)
                if m.k == "mot", Feuille.longueur(m.mot ?? "") > 28 {
                    EmptyView()
                } else if deux(m.k), let image = m.vue?.image ?? Persos.pose(m.k, m.proche) {
                    image.resizable().scaledToFit().frame(width: 70)
                } else if let image = Persos.pose(m.k == "coeur" ? "pense" : "joie", m.proche) ?? Persos.image(m.proche) {
                    image.resizable().scaledToFit().frame(width: 50)
                }
                VStack(alignment: .leading, spacing: 0) {
                    Text(verbatim: Mots.prenomCourt(m.de.n)).font(.system(size: 15, weight: .bold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.7)
                    if m.k == "mot", let mot = m.mot, !mot.isEmpty {
                        // Mesurer le texte entier avant de choisir la taille, même pour les emoji.
                        ViewThatFits(in: .vertical) {
                            motVerrou(mot, 12)
                            motVerrou(mot, 11)
                            motVerrou(mot, 10)
                            Text(verbatim: mot)
                                .font(.system(size: 9.5, weight: .semibold, design: .rounded))
                                .lineLimit(4).allowsTightening(true).minimumScaleFactor(0.8)
                        }
                    } else {
                        Text(verbatim: Langue.tr(Geste.fait(m.k))).font(.system(size: 12, weight: .semibold, design: .rounded)).lineLimit(2).minimumScaleFactor(0.8)
                    }
                }
            } else if sansDestinataire {
                Text("+ Inviter").font(.system(size: 13, weight: .semibold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.7)
            } else {
                Image(systemName: "heart.fill").font(.system(size: 18, weight: .bold)).frame(width: 32, height: 32).background(Circle().fill(Color.primary.opacity(0.18)))
                Text("Envoyer une attention à quelqu’un").font(.system(size: 13, weight: .semibold, design: .rounded)).lineLimit(2).minimumScaleFactor(0.8).allowsTightening(true)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}
