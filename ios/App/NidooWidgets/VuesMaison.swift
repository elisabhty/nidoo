import AppIntents
import SwiftUI
import WidgetKit

// Notre maison (Elisa, 21 novembre : « il n'y a pas la maison en widget ») : la maison de la famille dans son décor
// du moment (le jour, le soir, la nuit), et toute la famille devant, en pied, chacun avec son humeur — comme dans
// l'appli. Toucher un proche lui dit « je pense à toi » ; toucher la maison ouvre l'appli sur la maison.

/// Le décor : le ciel du moment, là où est le téléphone (Partage/Soleil.swift : la nuit tombe à la même heure que dans l'appli),
/// le soleil ou la lune, l'herbe.
struct Decor: View {
    let date: Date
    /// où est le soleil (ou la lune), en part du widget, et sa taille en part de sa hauteur : en haut à droite, sauf quand
    /// quelque chose y est déjà écrit ; derrière le compagnon, en grand.
    var astre: (x: CGFloat, y: CGFloat, t: CGFloat) = (0.84, 0.18, 0.2)
    /// la déco du jour : ses couleurs d'herbe et de ciel
    var deco: Deco? = nil

    /// (les captures de ci/galerie, à l'heure de la montre : elles ne dépendent ni du Mac, ni de la saison)
    private var ciel: Ciel { Soleil.ciel(date, Contexte.galerie ? nil : Soleil.ici) }

    /// Les mêmes teintes que le ciel de l'accueil (SKY, src/components/House.tsx).
    private static func haut(_ c: Ciel) -> [Color] {
        switch c {
        case .matin: return [Color(hex: 0xFFDCC4), Color(hex: 0xFBE6EC)]
        case .jour: return [Color(hex: 0xBFDDFF), Color(hex: 0xEAF4FF)]
        case .soir: return [Color(hex: 0xF9BC96), Color(hex: 0xEBB9CC)]
        case .nuit: return [Color(hex: 0x2C1B70), Color(hex: 0x5A43B4)]
        }
    }

    private static func herbe(_ c: Ciel) -> [Color] {
        switch c {
        case .nuit: return [Color(hex: 0x4E7A5C), Color(hex: 0x3B5F48)]
        case .soir: return [Color(hex: 0xBFDDAA), Color(hex: 0x9CC68F)]
        default: return [Color(hex: 0xCFEBC4), Color(hex: 0xA9D69C)]
        }
    }

    private static func couleurs(_ l: [String]?) -> [Color]? {
        let c = (l ?? []).compactMap { UInt32($0.dropFirst(), radix: 16) }.map { Color(hex: $0) }
        return c.count > 1 ? c : nil
    }

    var body: some View {
        let ciel = ciel, nuit = ciel == .nuit
        let moment = nuit ? "nuit" : ciel == .soir ? "soir" : ciel == .matin ? "matin" : "jour"
        let herbe = Self.couleurs(deco?.sol?[moment]) ?? (nuit ? nil : Self.couleurs(deco?.sol?["jour"])) ?? Self.herbe(ciel)
        GeometryReader { g in
            ZStack {
                LinearGradient(colors: Self.couleurs(deco?.ciel?[moment]) ?? Self.haut(ciel), startPoint: .top, endPoint: .bottom)
                // le soleil ou la lune
                Circle()
                    .fill(nuit ? Color(hex: 0xFFF4C9) : ciel == .soir ? Color(hex: 0xFFD08F) : Color(hex: 0xFFE27A))
                    .frame(width: g.size.height * astre.t, height: g.size.height * astre.t)
                    .shadow(color: (nuit ? Color.white : Color(hex: 0xFFD25A)).opacity(0.7), radius: 14)
                    .position(x: g.size.width * astre.x, y: g.size.height * astre.y)
                if nuit {
                    ForEach(0..<9, id: \.self) { i in
                        Circle().fill(Color.white.opacity(0.75))
                            .frame(width: i % 3 == 0 ? 2.6 : 1.8, height: i % 3 == 0 ? 2.6 : 1.8)
                            .position(x: g.size.width * CGFloat([0.08, 0.2, 0.33, 0.93, 0.58, 0.68, 0.14, 0.4, 0.62][i]),
                                      y: g.size.height * CGFloat([0.12, 0.3, 0.08, 0.54, 0.06, 0.32, 0.45, 0.4, 0.42][i]))
                    }
                }
                // l'herbe
                Ellipse()
                    .fill(LinearGradient(colors: herbe, startPoint: .top, endPoint: .bottom))
                    .frame(width: g.size.width * 1.6, height: g.size.height * 0.62)
                    .position(x: g.size.width * 0.5, y: g.size.height * 1.02)
            }
        }
    }
}

enum Pied {
    /// Le personnage d'un proche en entier, photographié par l'appli (ou d'exemple dans la galerie).
    static func image(_ m: Etat.Membre) -> Image? {
        if m.a.hasPrefix("exemple:") { return Image("pied-" + String(m.a.dropFirst(8))) }
        if let ui = UIImage(contentsOfFile: Partage.fichierPerso("pied-" + m.id).path) { return Image(uiImage: ui) }
        return nil
    }

    /// Sa silhouette, en part de la hauteur de son image : le vide au-dessus de sa tête (un enfant n'en prend pas toute la hauteur, et
    /// son humeur flottait bien au-dessus de lui), et sa vraie largeur (l'image a de grands bords vides, qui écartaient tout le monde).
    struct Mesure {
        var vide: CGFloat = 0.6
        var large: CGFloat = 0.4
    }

    static func mesure(_ m: Etat.Membre) -> Mesure {
        let ui = m.a.hasPrefix("exemple:") ? UIImage(named: "pied-" + String(m.a.dropFirst(8))) : UIImage(contentsOfFile: Partage.fichierPerso("pied-" + m.id).path)
        // (pas encore dessiné : sa pastille ronde, posée en bas)
        guard let cg = ui?.cgImage, cg.height > 0 else { return Mesure() }
        let l = 45, h = 66
        var points = [UInt8](repeating: 0, count: l * h)
        points.withUnsafeMutableBytes { p in
            CGContext(data: p.baseAddress, width: l, height: h, bitsPerComponent: 8, bytesPerRow: l, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.alphaOnly.rawValue)?
                .draw(cg, in: CGRect(x: 0, y: 0, width: l, height: h))
        }
        let pleins = points.indices.filter { points[$0] > 90 }
        guard let premier = pleins.first else { return Mesure() }
        let colonnes = pleins.map { $0 % l }
        let large = CGFloat((colonnes.max() ?? l) - (colonnes.min() ?? 0) + 1) / CGFloat(l) * CGFloat(cg.width) / CGFloat(cg.height)
        return Mesure(vide: CGFloat(premier / l) / CGFloat(h), large: min(0.66, max(0.3, large)))
    }
}

/// Les couches de la déco du jour (Partage/Decos.swift) qui vont à cet endroit, dans une vue de cette taille.
struct CouchesDeco: View {
    let e: Entree
    let ou: String
    let f: WidgetFamily

    static func deco(_ e: Entree) -> Deco? { Decos.du(e.date, parmi: Contexte.galerie ? Contexte.decos : nil) }

    static func couches(_ e: Entree, _ ou: String, _ f: WidgetFamily) -> [Deco.Couche] {
        guard let etat = e.etat, let d = deco(e) else { return [] }
        let nuit = Soleil.ciel(e.date, Contexte.galerie ? nil : Soleil.ici) == .nuit
        return d.couches.filter { c in
            c.ou == ou && (c.t == nil || c.t == (f == .systemSmall ? "petit" : "moyen")) && (c.nuit == nil || c.nuit == nuit)
                && (c.m == nil || c.m == etat.famille.m) && (c.max == nil || min(6, etat.membres.count) <= c.max ?? 6)
        }
    }

    static func image(_ nom: String) -> UIImage? {
        UIImage(contentsOfFile: Contexte.galerie ? Bundle.main.path(forResource: nom, ofType: "webp") ?? "" : Decos.fichier(nom).path)
    }

    var body: some View {
        GeometryReader { g in
            ForEach(Array(Self.couches(e, ou, f).enumerated()), id: \.offset) { _, c in
                if let ui = Self.image(c.i) {
                    let h = g.size.height * c.h
                    Image(uiImage: ui).resizable().couleurs()
                        .frame(width: c.l.map { g.size.width * $0 } ?? h * ui.size.width / max(1, ui.size.height), height: h)
                        .position(x: g.size.width * c.x, y: g.size.height * c.y - h / 2)
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// La maison, avec ce que la déco y accroche.
private struct MaisonDecoree: View {
    @Environment(\.chez) private var chez
    let e: Entree
    let etat: Etat
    let f: WidgetFamily
    let taille: CGFloat

    var body: some View {
        let autre = CouchesDeco.couches(e, "maison", f).contains { $0.remplace == true && CouchesDeco.image($0.i) != nil }
        // (plusieurs maisons : la deuxième a son toit vert)
        Art(chez.fiche?.image ?? "maison-\(etat.famille.m)")
            .opacity(autre ? 0 : 1)
            .overlay { CouchesDeco(e: e, ou: "maison", f: f) }
            .frame(width: taille, height: taille, alignment: .bottom)
    }
}

/// Un proche debout devant la maison, son humeur au-dessus de la tête. Le toucher lui envoie « je pense à toi ».
struct Habitant: View {
    let e: Entree
    let m: Etat.Membre
    let moi: String
    let hauteur: CGFloat
    /// sa place dans la rangée (pour son coucou)
    var rang = 0
    let mesure: Pied.Mesure

    var body: some View {
        let bulle = min(hauteur * 0.35, hauteur * mesure.large * 0.94)
        let salut = e.coucou > 0 ? Coucou.images(m) : nil
        // le personnage, posé en bas de sa case ; son humeur, juste au-dessus de sa tête
        // (sa case a la largeur de sa silhouette : les bords vides de son image passent sur ses voisins, et le doigt ne touche que lui)
        let dessin = Color.clear.frame(width: hauteur * mesure.large, height: hauteur)
            .overlay(alignment: .bottom) {
                Group {
                    if let image = Pied.image(m) {
                        image.resizable().couleurs().scaledToFit().frame(width: hauteur * 180 / 264, height: hauteur, alignment: .bottom)
                    } else {
                        Pastille(m: m, taille: hauteur * mesure.large, humeur: false)
                    }
                }
                .opacity(salut == nil ? 1 : 0)
                .overlay { if let salut { Salut(vues: salut, battement: e.coucou, rang: rang).transition(.identity) } }
                .animation(nil, value: salut == nil)
                .shadow(color: .black.opacity(0.12), radius: 2, y: 2)
            }
            .overlay(alignment: .top) {
                ZStack {
                    if let h = m.h {
                        Art("humeur-\(h)")
                            .padding(2)
                            .background(Circle().fill(Color.white).shadow(color: .black.opacity(0.18), radius: 2, y: 1))
                            .overlay(alignment: .bottomTrailing) {
                                if e.local.vientDEnvoyer(a: m.id, date: e.date) {
                                    Art("geste-coeur").frame(width: bulle * 0.48, height: bulle * 0.48)
                                        .background(Circle().fill(.white)).offset(x: 2, y: 2)
                                }
                            }
                    } else if e.local.vientDEnvoyer(a: m.id, date: e.date) {
                        Art("geste-coeur")
                    }
                }
                .frame(width: bulle, height: bulle)
                .offset(y: mesure.vide * hauteur - bulle * 0.84)
            }
            .contentShape(Rectangle())
        // soi-même, ou un proche sans téléphone (il ne verrait pas le « je pense à toi ») : juste sa silhouette
        if m.id == moi {
            Vers("humeur") { dessin }.buttonStyle(.plain).accessibilityLabel("Mon humeur")
        } else if !m.tel {
            dessin
        } else {
            BoutonChez(intent: EnvoyerAttention(a: m.id, k: "coeur")) { dessin }.buttonStyle(.plain)
        }
    }
}

struct VueMaison: View {
    let e: Entree
    let f: WidgetFamily
    @Environment(\.chez) private var chez

    var body: some View {
        if let etat = e.etat {
            Group {
                switch f {
                case .systemSmall: petit(etat)
                case .systemLarge: grand(etat)
                default: moyen(etat)
                }
            }
            .bandeau(e)
            .privacySensitive()
            .fond(f) { Decor(date: e.date, astre: astre(etat), deco: CouchesDeco.deco(e)).overlay { CouchesDeco(e: e, ou: "fond", f: f) } }
            .ouvre("maison")
        } else {
            VueVide(e: e, f: f, titre: "Notre maison")
        }
    }

    /// Notre maison, avec le toit qui la distingue de l'autre quand on en a deux.
    private func toit(_ etat: Etat) -> String { chez.fiche?.image ?? "maison-\(etat.famille.m)" }

    /// Le soleil se pousse quand « +2 » ou « Invite ta famille » prend son coin.
    private func astre(_ etat: Etat) -> (x: CGFloat, y: CGFloat, t: CGFloat) {
        let pris = etat.membres.count > 6 || etat.autres.isEmpty
        // (en petit, il touchait le nom de la maison : il est à côté du toit, sous lui ; Elisa, 27 déc.)
        if f == .systemSmall { return etat.membres.count > 6 ? (0.13, 0.37, 0.17) : (0.87, 0.33, 0.15) }
        return pris ? (0.1, 0.44, 0.19) : (0.84, 0.18, 0.2)
    }

    private func nom(_ etat: Etat, taille: CGFloat) -> some View {
        HStack(spacing: 4) {
            Text(verbatim: etat.famille.n).font(rond(taille)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
            Art("picto-etoile").frame(width: taille, height: taille)
            Text("\(etat.famille.e)").font(rond(taille - 1.5, .heavy)).foregroundStyle(Theme.violetFonce).monospacedDigit()
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 4)
        .socle(Capsule(), .white.opacity(0.92), ombre: Theme.violetFonce.opacity(0.15), flou: 3, y: 1)
    }

    /// Ceux qu'on voit devant la maison : les n premiers, moi toujours parmi eux (à la place du dernier s'il le faut).
    static func devant(_ etat: Etat, _ n: Int) -> [Etat.Membre] {
        var g = Array(etat.membres.prefix(n))
        if let moi = etat.moiMeme, !g.isEmpty, !g.contains(where: { $0.id == moi.id }) { g[g.count - 1] = moi }
        return g
    }

    /// Plus de six à la maison : « +2 », pour dire que tout le monde n'a pas la place d'être dessiné.
    private func enPlus(_ etat: Etat, taille: CGFloat) -> some View {
        Text("+\(etat.membres.count - 6)")
            .font(rond(taille))
            .foregroundStyle(Theme.violetFonce)
            .padding(.horizontal, 8)
            .padding(.vertical, 3)
            .socle(Capsule(), .white.opacity(0.92))
    }

    /// Seul dans la maison : « Invite ta famille », en violet (ça se touche), qui ouvre l'invitation dans NIDOO.
    private var inviter: some View {
        Vers("inviter") {
            HStack(spacing: 3) {
                Image(systemName: "person.badge.plus").font(.system(size: 11, weight: .bold))
                Text("Invite ta famille").font(rond(12)).lineLimit(1)
            }
            .foregroundStyle(Theme.violetFonce)
            .padding(.horizontal, 9)
            .padding(.vertical, 4)
            .socle(Capsule(), .white.opacity(0.92), ombre: Theme.violetFonce.opacity(0.15), flou: 3, y: 1)
        }
    }

    /// Un proche devant la maison, sa silhouette mesurée, et sa place parmi tous.
    private struct Debout: Identifiable {
        let m: Etat.Membre
        let rang: Int
        let mesure: Pied.Mesure
        var id: String { m.id }
    }

    private func debout(_ etat: Etat) -> [Debout] { Self.devant(etat, 6).enumerated().map { Debout(m: $1, rang: $0, mesure: Pied.mesure($1)) } }

    private func rangee(_ etat: Etat, _ l: [Debout], _ h: CGFloat) -> some View {
        HStack(alignment: .bottom, spacing: 0) {
            ForEach(l) { d in Habitant(e: e, m: d.m, moi: etat.moi, hauteur: h, rang: d.rang, mesure: d.mesure) }
        }
    }

    private func largeur(_ l: [Debout]) -> CGFloat { l.reduce(0) { $0 + $1.mesure.large } }

    /// Le petit : la famille en rang devant la maison. Elisa, 28 déc. : « agrandir les personnages ». Ils sont serrés l'un contre
    /// l'autre (avant, le vide de leurs images les écartait) : ils font jusqu'à la moitié du widget, et tiennent toujours à six.
    private func petit(_ etat: Etat) -> some View {
        let gens = debout(etat)
        return GeometryReader { g in
            let u = min(1.06, min(g.size.width, g.size.height) / 138)
            // aussi grands que possible, sans cacher tout le toit, et sans toucher les bords
            let h = min((gens.count <= 2 ? 84 : gens.count == 3 ? 82 : 78) * u, (g.size.width + 16) / max(0.4, largeur(gens)))
            ZStack(alignment: .bottom) {
                MaisonDecoree(e: e, etat: etat, f: f, taille: 112 * u).padding(.bottom, 4 * u)
                CouchesDeco(e: e, ou: "sol", f: f)
                rangee(etat, gens, h).offset(y: 6 * u)
                CouchesDeco(e: e, ou: "devant", f: f)
            }
            .frame(width: g.size.width, height: g.size.height, alignment: .bottom)
        }
        .overlay(alignment: .top) {
            Text(verbatim: etat.famille.n)
                .font(rond(12.5))
                .foregroundStyle(Theme.encre)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .padding(.horizontal, 9)
                .padding(.vertical, 3)
                .socle(Capsule(), .white.opacity(0.9))
        }
        // « +1 » dans le ciel, à côté du toit : à côté du nom, il le coupait (« Les Vandenbr… » ; les 20 familles, 22 déc.)
        .overlay(alignment: .topTrailing) {
            if etat.membres.count > 6 { enPlus(etat, taille: 11.5).offset(x: 4, y: 27) }
        }
    }

    /// Le moyen : la maison, et la famille de part et d'autre, les pieds devant son seuil ; à six comme à deux, chacun aussi
    /// grand que la hauteur le permet.
    private func moyen(_ etat: Etat) -> some View {
        let gens = debout(etat)
        let gauche = Array(gens.filter { $0.rang % 2 == 0 }.reversed()), droite = gens.filter { $0.rang % 2 == 1 }
        return GeometryReader { g in
            let u = min(1.06, min(g.size.width / 332, g.size.height / 138))
            let h = min(88 * u, (g.size.width + 18 - 112 * u) / max(0.4, largeur(gens)))
            ZStack(alignment: .bottom) {
                HStack(alignment: .bottom, spacing: 0) {
                    Color.clear.frame(width: h * largeur(gauche), height: h)
                    MaisonDecoree(e: e, etat: etat, f: f, taille: 112 * u).padding(.bottom, 8 * u)
                    Color.clear.frame(width: h * largeur(droite), height: h)
                }
                CouchesDeco(e: e, ou: "sol", f: f)
                HStack(alignment: .bottom, spacing: 0) {
                    rangee(etat, gauche, h)
                    Color.clear.frame(width: 112 * u, height: h).allowsHitTesting(false)
                    rangee(etat, droite, h)
                }
                CouchesDeco(e: e, ou: "devant", f: f)
            }
            .offset(y: 6 * u)
            .frame(width: g.size.width, height: g.size.height, alignment: .bottom)
        }
        .overlay(alignment: .top) {
            HStack(spacing: 6) {
                nom(etat, taille: 13)
                Spacer(minLength: 0)
                if etat.membres.count > 6 {
                    enPlus(etat, taille: 13)
                } else if etat.autres.isEmpty {
                    inviter
                }
            }
        }
    }

    private func grand(_ etat: Etat) -> some View {
        VStack(spacing: 8) {
            HStack {
                nom(etat, taille: 15)
                Spacer(minLength: 0)
            }
            Spacer(minLength: 0)
            devant(etat, maison: 170, perso: 100)
            Spacer(minLength: 0)
            ligne(etat)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    /// Le grand : toute la famille en rang devant la maison, les pieds dans l'herbe. De part et d'autre de la porte, six
    /// personnages ne tenaient pas dans la largeur : iOS les rapetissait, et certains semblaient flotter (Elisa, 20 déc.).
    /// Serrés juste ce qu'il faut pour tenir à six, sans que personne ne rapetisse plus que les autres.
    private func devant(_ etat: Etat, maison: CGFloat, perso: CGFloat) -> some View {
        let gens = debout(etat)
        let h = gens.count <= 4 ? perso : gens.count == 5 ? perso * 0.94 : perso * 0.88
        return ZStack(alignment: .bottom) {
            Art(toit(etat))
                .frame(width: maison, height: maison)
                .padding(.bottom, h * 0.62)
            rangee(etat, gens, h)
        }
    }

    /// En bas du grand widget : la dernière attention reçue, sinon la prochaine date, sinon un petit mot.
    @ViewBuilder
    private func ligne(_ etat: Etat) -> some View {
        let contenu: (art: String, texte: String) = {
            if let r = etat.recues.first, let de = etat.membre(r.de) { return ("geste-\(r.k)", "\(de.n) \(Mots.dit(r.k))") }
            if let d = etat.datesAVenir(e.date).first { return (Mots.art(date: d.k), "\(d.t) · \(Temps.dansTexte(max(0, Temps.dans(d.j, depuis: e.date))))") }
            return ("geste-coeur", "Touche un proche : « je pense à toi »")
        }()
        HStack(spacing: 8) {
            Art(contenu.art).frame(width: 24, height: 24)
            Text(contenu.texte).font(rond(13, .semibold)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 11)
        .padding(.vertical, 7)
        .socle(RoundedRectangle(cornerRadius: 14, style: .continuous), .white.opacity(0.9))
    }
}
