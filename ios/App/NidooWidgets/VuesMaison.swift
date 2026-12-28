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

    var body: some View {
        let ciel = ciel, nuit = ciel == .nuit
        GeometryReader { g in
            ZStack {
                LinearGradient(colors: Self.haut(ciel), startPoint: .top, endPoint: .bottom)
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
                    .fill(LinearGradient(colors: nuit ? [Color(hex: 0x4E7A5C), Color(hex: 0x3B5F48)] : ciel == .soir ? [Color(hex: 0xBFDDAA), Color(hex: 0x9CC68F)] : [Color(hex: 0xCFEBC4), Color(hex: 0xA9D69C)], startPoint: .top, endPoint: .bottom))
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
}

/// Un proche debout devant la maison, son humeur au-dessus de la tête. Le toucher lui envoie « je pense à toi ».
struct Habitant: View {
    let e: Entree
    let m: Etat.Membre
    let moi: String
    let hauteur: CGFloat
    /// sa place dans la rangée (pour son coucou)
    var rang = 0

    var body: some View {
        let bulle = hauteur * 0.3
        let salut = e.coucou > 0 ? Coucou.images(m) : nil
        // le personnage, posé en bas de sa case : rapetissé faute de place, il restait au milieu de sa case et semblait
        // flotter au-dessus de l'herbe (Elisa, 20 déc.). Son humeur est accrochée au haut de son dessin : elle le suit.
        let dessin = Group {
            if let image = Pied.image(m) {
                image.resizable().couleurs().scaledToFit()
            } else {
                Pastille(m: m, taille: hauteur * 0.55, humeur: false)
            }
        }
        .opacity(salut == nil ? 1 : 0)
        .overlay { if let salut { Salut(vues: salut, battement: e.coucou, rang: rang).transition(.identity) } }
        .animation(nil, value: salut == nil)
        .shadow(color: .black.opacity(0.12), radius: 2, y: 2)
        .overlay(alignment: .top) {
            ZStack {
                if e.local.vientDEnvoyer(a: m.id, date: e.date) {
                    Art("geste-coeur")
                } else if let h = m.h {
                    Art("humeur-\(h)")
                        .padding(2)
                        .background(Circle().fill(Color.white).shadow(color: .black.opacity(0.12), radius: 2, y: 1))
                }
            }
            .frame(width: bulle, height: bulle)
            .offset(y: -bulle * 0.8)
        }
        .frame(height: hauteur, alignment: .bottom)
        .padding(.top, bulle * 0.8)
        // soi-même, ou un proche sans téléphone (il ne verrait pas le « je pense à toi ») : juste sa silhouette
        if m.id == moi || !m.tel {
            dessin
        } else {
            Button(intent: EnvoyerAttention(a: m.id, k: "coeur")) { dessin }.buttonStyle(.plain)
        }
    }
}

struct VueMaison: View {
    let e: Entree
    let f: WidgetFamily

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
            .fond(f) { Decor(date: e.date, astre: astre(etat)) }
            .widgetURL(Partage.lien("maison"))
        } else {
            VueVide(e: e, f: f, titre: "Notre maison")
        }
    }

    /// Le soleil se pousse quand « +2 » ou « Invite ta famille » prend son coin.
    private func astre(_ etat: Etat) -> (x: CGFloat, y: CGFloat, t: CGFloat) {
        let pris = etat.membres.count > 6 || etat.autres.isEmpty
        // (en petit, il touchait le nom de la maison : il est à côté du toit, sous lui ; Elisa, 27 déc.)
        if f == .systemSmall { return etat.membres.count > 6 ? (0.13, 0.37, 0.17) : (0.87, 0.33, 0.15) }
        return pris ? (0.1, 0.44, 0.19) : (0.84, 0.18, 0.2)
    }

    /// Seulement les anniversaires déjà visibles dans l’agenda de ce membre.
    private func maisonDuJour(_ etat: Etat, cote: CGFloat) -> some View {
        let fete = etat.dates.contains { $0.k == "anniversaire" && Temps.dans($0.j, depuis: e.date) == 0 }
        let lieu = Contexte.galerie ? nil : Soleil.ici
        let ciel = Soleil.ciel(e.date, lieu)
        let soir = ciel == .soir || ciel == .nuit
        let mois = Calendar(identifier: .gregorian).component(.month, from: e.date)
        let automne = lieu.map { abs($0.lat) > 23 && ($0.lat < 0 ? (3...5) : (9...11)).contains(mois) } ?? false
        return Art("maison-\(etat.famille.m)")
            .frame(width: cote, height: cote)
            .background {
                if soir {
                    Circle().fill(Color(hex: 0xFFD485).opacity(0.52)).blur(radius: 13)
                }
            }
            .overlay(alignment: .topLeading) {
                if fete {
                    Image(systemName: "balloon.2.fill").symbolRenderingMode(.palette)
                        .foregroundStyle(Theme.rose, Theme.violet)
                        .font(.system(size: cote * 0.21)).rotationEffect(.degrees(-12))
                        .offset(x: cote * 0.05, y: cote * 0.07)
                } else if automne {
                    Image(systemName: "leaf.fill").foregroundStyle(Theme.peche)
                        .font(.system(size: cote * 0.12)).rotationEffect(.degrees(24))
                        .offset(x: cote * 0.12, y: cote * 0.11)
                }
            }
            .accessibilityHidden(true)
    }

    private func nom(_ etat: Etat, taille: CGFloat) -> some View {
        HStack(spacing: 4) {
            Text(verbatim: etat.famille.n).font(rond(taille)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
            Art("picto-etoile").frame(width: taille, height: taille)
            Text("\(etat.famille.e)").font(rond(taille - 1.5)).foregroundStyle(Theme.violetFonce)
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
        Link(destination: Partage.lien("inviter")) {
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

    /// La maison et, devant, la famille de part et d'autre de la porte.
    private func scene(_ etat: Etat, maison: CGFloat, perso: CGFloat, nombre: Int) -> some View {
        let gens = Self.devant(etat, nombre)
        let gauche = Array(gens.enumerated().filter { $0.offset % 2 == 0 }.map(\.element))
        let droite = Array(gens.enumerated().filter { $0.offset % 2 == 1 }.map(\.element))
        return HStack(alignment: .bottom, spacing: -perso * 0.12) {
            HStack(alignment: .bottom, spacing: -perso * 0.16) {
                ForEach(Array(gauche.reversed())) { m in Habitant(e: e, m: m, moi: etat.moi, hauteur: perso, rang: gens.firstIndex { $0.id == m.id } ?? 0) }
            }
            maisonDuJour(etat, cote: maison)
                .padding(.bottom, -maison * 0.07)
            HStack(alignment: .bottom, spacing: -perso * 0.16) {
                ForEach(droite) { m in Habitant(e: e, m: m, moi: etat.moi, hauteur: perso, rang: gens.firstIndex { $0.id == m.id } ?? 0) }
            }
        }
    }

    private func petit(_ etat: Etat) -> some View {
        VStack(spacing: 4) {
            Text(verbatim: etat.famille.n)
                .font(rond(12.5))
                .foregroundStyle(Theme.encre)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .padding(.horizontal, 9)
                .padding(.vertical, 3)
                .socle(Capsule(), .white.opacity(0.9))
            Spacer(minLength: 0)
            // toute la famille, jusqu'à six : ils se serrent un peu plus à chaque proche (Elisa, 20 déc. : à six, on n'en
            // voyait que trois)
            let gens = Self.devant(etat, 6)
            let h: CGFloat = gens.count <= 3 ? 55 : gens.count == 4 ? 48 : gens.count == 5 ? 40 : 35
            ZStack(alignment: .bottom) {
                maisonDuJour(etat, cote: 112)
                HStack(alignment: .bottom, spacing: -h * 0.2) {
                    ForEach(gens) { m in Habitant(e: e, m: m, moi: etat.moi, hauteur: h, rang: gens.firstIndex { $0.id == m.id } ?? 0) }
                }
                .offset(y: 6)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        // « +1 » dans le ciel, à côté du toit : à côté du nom, il le coupait (« Les Vandenbr… » ; les 20 familles, 22 déc.)
        .overlay(alignment: .topTrailing) {
            if etat.membres.count > 6 { enPlus(etat, taille: 11.5).offset(x: 4, y: 27) }
        }
    }

    private func moyen(_ etat: Etat) -> some View {
        VStack(spacing: 2) {
            HStack(spacing: 6) {
                nom(etat, taille: 13)
                Spacer(minLength: 0)
                if etat.membres.count > 6 {
                    enPlus(etat, taille: 13)
                } else if etat.autres.isEmpty {
                    inviter
                }
            }
            Spacer(minLength: 0)
            // les six de part et d'autre de la porte (on n'en voyait que quatre), un peu plus petits pour tenir aussi sur
            // un petit iPhone
            let n = min(6, etat.membres.count)
            scene(etat, maison: 112, perso: n <= 3 ? 74 : n == 4 ? 68 : n == 5 ? 60 : 56, nombre: 6)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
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
        let gens = Self.devant(etat, 6)
        let h = gens.count <= 4 ? perso : gens.count == 5 ? perso * 0.94 : perso * 0.88
        return ZStack(alignment: .bottom) {
            maisonDuJour(etat, cote: maison)
                .padding(.bottom, h * 0.62)
            HStack(alignment: .bottom, spacing: -h * 0.2) {
                ForEach(gens) { m in Habitant(e: e, m: m, moi: etat.moi, hauteur: h, rang: gens.firstIndex { $0.id == m.id } ?? 0) }
            }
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
