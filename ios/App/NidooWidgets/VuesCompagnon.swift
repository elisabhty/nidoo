import AppIntents
import SwiftUI
import WidgetKit

/// Le compagnon de la famille, dans son jardin (le ciel suit l'heure, comme « Notre maison ») : le caresser, le nourrir, jouer
/// avec lui et le brosser depuis l'écran d'accueil ; il réagit tout de suite (Compagnon.swift). En moyen, où il en est (bébé,
/// jeune, adulte : il grandit avec l'amour qu'on lui donne).
struct VueCompagnon: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if f == .accessoryCircular {
            ZStack {
                AccessoryWidgetBackground()
                if let c = e.etat?.compagnon, e.branche {
                    Image(Soins.dessin(c)).resizable().scaledToFit().padding(4)
                } else {
                    Image(systemName: "pawprint.fill").font(.title2)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Notre compagnon")
            .fond(f) { Color.clear }
            .ouvre("compagnon")
        } else if let etat = e.etat {
            Group {
                if let c = etat.compagnon { if f == .systemMedium { moyen(c) } else { petit(c) } } else { aucun }
            }
            .bandeau(e)
            // il est assis devant la lune (le jour, devant le soleil)
            .fond(f) { Decor(date: e.date, astre: f == .systemMedium ? (0.185, 0.36, 0.54) : (0.5, 0.45, 0.54), deco: CouchesDeco.deco(e)) }
            // le toucher ouvre sa page (Elisa, 15 déc.) : le nourrir, le caresser, racheter des friandises, ou en adopter un
            .ouvre("compagnon")
        } else {
            VueVide(e: e, f: f, titre: "Notre compagnon")
        }
    }

    private var aucun: some View {
        VStack(spacing: 5) {
            Art("pet-panda").frame(height: 64).opacity(0.75)
            VStack(spacing: 1) {
                Text("Pas encore de compagnon").font(rond(12.5)).foregroundStyle(Theme.encre)
                Text("Adoptez-en un dans NIDOO").font(rond(10.5, .medium)).foregroundStyle(Theme.brume)
            }
            .multilineTextAlignment(.center)
            .padding(.horizontal, 9)
            .padding(.vertical, 5)
            .socle(RoundedRectangle(cornerRadius: 13, style: .continuous), .white.opacity(0.9))
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    /// Le « ♥ » d'une phrase, dessiné : la police ne l'a pas, iOS y mettrait un gros cœur rouge d'emoji.
    private func avecCoeur(_ phrase: String) -> Text {
        let bouts = Langue.tr(phrase).components(separatedBy: "♥")
        return bouts.dropFirst().reduce(Text(verbatim: bouts[0])) { $0 + Text(Image(systemName: "heart.fill")).font(.system(size: 9)) + Text(verbatim: $1) }
    }

    /// Les étapes de sa vie (PET_STAGES, src/lib/data.ts) : bébé, jeune à 20 cœurs, adulte à 60.
    private func etape(_ amour: Int) -> (nom: String, part: Double, reste: String?) {
        if amour < 20 { return ("Bébé", Double(amour) / 20, "encore \(20 - amour) ♥ pour grandir") }
        if amour < 60 { return ("Jeune", Double(amour - 20) / 40, "encore \(60 - amour) ♥ pour être adulte") }
        return ("Adulte", 1, nil)
    }

    private func amour(_ c: Etat.Compagnon, _ taille: CGFloat) -> some View {
        HStack(spacing: 3) {
            Image(systemName: "heart.fill").font(.system(size: taille * 0.86))
            Text("\(c.a)").font(rond(taille)).contentTransition(.numericText()).invalidatableContent()
        }
        .foregroundStyle(Color(hex: 0xC2416F))
    }

    // ───────── Lui, et ce qu'on lui fait ─────────

    private var b: Int { e.battement }
    private var soin: Local.Soin? { b > 0 ? e.local.soin : nil }

    /// Lui, posé dans l'herbe avec son ombre ; il prend la hauteur qu'on lui laisse. Un geste : il change de pose à chaque temps
    /// (il mange, il ferme les yeux sous la main, il saute après sa balle), et des cœurs s'envolent.
    private func animal(_ c: Etat.Compagnon) -> some View {
        let nom = Soins.dessin(c), g = soin?.g ?? "", impair = b % 2 == 1
        return GeometryReader { r in
            let h = r.size.height, x = r.size.width / 2
            let taille = UIImage(named: nom)?.size ?? CGSize(width: 1, height: 1)
            let l = min(r.size.width, h * taille.width / taille.height)
            let saut: CGFloat = g == "jeu" && impair ? h * 0.1 : 0
            ZStack {
                Ellipse().fill(Color.black.opacity(saut > 0 ? 0.09 : 0.14)).blur(radius: 2)
                    .frame(width: l * (saut > 0 ? 0.6 : 0.72), height: h * 0.1)
                    .position(x: x, y: h * 0.975)
                Art(nom + Soins.pose(g, b))
                    .id(Soins.pose(g, b))
                    .transition(.opacity.animation(.easeInOut(duration: 0.18)))
                    .frame(width: l, height: h, alignment: .bottom)
                    .scaleEffect(x: souffle(g, impair).x, y: souffle(g, impair).y, anchor: .bottom)
                    .rotationEffect(.degrees(g == "caresse" || g == "brosse" ? (impair ? 2.5 : -2.5) : 0), anchor: .bottom)
                    .position(x: x, y: h / 2 - saut)
                if let s = soin {
                    autour(s, l: l, h: h, x: x, impair: impair)
                } else if Soleil.ciel(e.date, Contexte.galerie ? nil : Soleil.ici) == .nuit {
                    Image(systemName: "zzz").font(.system(size: h * 0.18, weight: .heavy))
                        .foregroundStyle(.white).shadow(color: Theme.violetFonce, radius: 2)
                        .position(x: min(r.size.width - h * 0.14, x + l * 0.39), y: h * 0.15)
                        .accessibilityHidden(true)
                }
            }
            .animation(.spring(duration: 0.55, bounce: 0.38), value: b)
        }
        .frame(maxHeight: .infinity)
    }

    /// Il mâche : un peu plus rond, un peu plus haut.
    private func souffle(_ g: String, _ impair: Bool) -> (x: CGFloat, y: CGFloat) {
        g == "repas" || g == "friandise" ? (impair ? (1.03, 0.97) : (0.99, 1.02)) : (1, 1)
    }

    /// Ce qu'on lui donne ou ce qu'on lui fait, à la même place que sur sa page, et les cœurs.
    @ViewBuilder
    private func autour(_ s: Local.Soin, l: CGFloat, h: CGFloat, x: CGFloat, impair: Bool) -> some View {
        switch s.g {
        case "repas":
            Art("gamelle").frame(width: h * 0.42).position(x: x + l * 0.42, y: h * 0.88)
        case "friandise":
            Art("friandises").frame(height: h * 0.44).rotationEffect(.degrees(impair ? -16 : -6)).position(x: x + l * (impair ? 0.52 : 0.6), y: h * (impair ? 0.63 : 0.68))
        case "jeu":
            Art("jouet-\((s.j ?? "jeu:balle").replacingOccurrences(of: "jeu:", with: ""))").frame(width: h * 0.36, height: h * 0.36)
                .rotationEffect(.degrees(Double(b) * 70)).position(x: x - l * (impair ? 0.6 : 0.46), y: h * (impair ? 0.5 : 0.82))
        case "brosse":
            Art("brosse").frame(width: h * 0.5).rotationEffect(.degrees(impair ? -10 : 8)).position(x: x + l * (impair ? 0.52 : 0.46), y: h * (impair ? 0.2 : 0.62))
        default:
            if let main = Soins.main(e) {
                main.resizable().couleurs().scaledToFit().frame(width: h * 0.5).rotationEffect(.degrees(impair ? 8 : -8)).position(x: x + l * (impair ? 0.16 : -0.12), y: h * 0.06)
            }
        }
        // (ils montent sur les côtés : jamais sur son visage)
        if b < 6 {
            ForEach(s.g == "jeu" ? [1] : [0, 1, 2], id: \.self) { i in
                Image(systemName: "heart.fill").couleurs()
                    .font(.system(size: h * CGFloat([0.15, 0.19, 0.13][i]), weight: .bold))
                    .foregroundStyle(Color(hex: [0xEE6E97, 0xE2507F, 0xF394B2][i]))
                    .rotationEffect(.degrees([-14, 10, 16][i]))
                    .position(x: x + l * CGFloat([-0.62, 0.66, -0.5][i]), y: h * (CGFloat([0.66, 0.56, 0.92][i]) - CGFloat(b) * 0.1))
                    .opacity(b == 5 ? 0.35 : 1)
            }
        }
    }

    /// Ce qu'il répond, et l'amour gagné.
    private func reponse(_ s: Local.Soin, _ taille: CGFloat, lignes: Int = 1, max: Int = 60) -> some View {
        HStack(spacing: 5) {
            Text(Soins.mot(s, max: max)).font(rond(taille)).foregroundStyle(Theme.encre).lineLimit(lignes).minimumScaleFactor(0.62)
            if let n = s.gain, n > 0 {
                HStack(spacing: 2) {
                    Text(verbatim: "+\(n)").font(rond(taille))
                    Image(systemName: "heart.fill").font(.system(size: taille * 0.86))
                }
                .foregroundStyle(Color(hex: 0xC2416F))
                .fixedSize()
            }
        }
    }

    // ───────── Les gestes ─────────

    private struct Bouton: Identifiable {
        var id: String
        var mot: String
        /// ce qu'il en reste (les friandises)
        var reste: Int? = nil
        /// on peut le faire d'ici ; sinon (plus de friandises, pas de jouet), toucher ouvre sa page
        var pret = true
        var fait = false
        var jouet = ""
    }

    /// Le repas du jour, tant que personne ne l'a servi ; après, les friandises. En moyen, les deux.
    private func boutons(_ c: Etat.Compagnon) -> [Bouton] {
        let nourri = c.repas ?? true, jouets = (c.jouets ?? []).filter { Soins.jouets.contains($0.replacingOccurrences(of: "jeu:", with: "")) }
        // un jouet différent à chaque fois
        let jouet = jouets.isEmpty ? "" : jouets[(Int(e.local.soin?.le ?? 0) + 1) % jouets.count]
        let repas = Bouton(id: "repas", mot: "Nourrir", pret: !nourri && (c.croquettes ?? 0) > 0, fait: nourri)
        let friandise = Bouton(id: "friandise", mot: "Friandise", reste: c.friandises, pret: c.friandises > 0)
        let manger = f == .systemMedium ? (c.repas == nil ? [friandise] : [repas, friandise]) : [repas.pret ? repas : friandise]
        return [Bouton(id: "caresse", mot: "Caresser")] + manger + [Bouton(id: "jeu", mot: "Jouer", pret: !jouet.isEmpty, jouet: jouet), Bouton(id: "brosse", mot: "Brosser")]
    }

    @ViewBuilder
    private func icone(_ x: Bouton) -> some View {
        switch x.id {
        case "repas": Art("gamelle")
        case "friandise": Art("friandises")
        case "jeu": Art("jouet-\(x.jouet.isEmpty ? "balle" : x.jouet.replacingOccurrences(of: "jeu:", with: ""))")
        case "brosse": Art("brosse")
        default: if let main = Soins.main(e) { main.resizable().couleurs().scaledToFit() } else { Art("geste-coeur") }
        }
    }

    private func teinte(_ id: String) -> Color {
        switch id {
        case "repas": return Color(hex: 0xFFE9E4)
        case "friandise": return Color(hex: 0xFFF3DC)
        case "jeu": return Color(hex: 0xEEE8FB)
        case "brosse": return Color(hex: 0xE6F0FD)
        default: return Color(hex: 0xFDE8EF)
        }
    }

    @ViewBuilder
    private func touche<V: View>(_ x: Bouton, _ dessin: V) -> some View {
        if x.pret {
            BoutonChez(intent: SoignerCompagnon(x.id, jouet: x.jouet)) { dessin }.buttonStyle(.plain).accessibilityLabel(x.mot)
        } else if f == .systemMedium {
            Vers("compagnon") { dessin }.accessibilityLabel(x.mot)
        } else {
            dessin.accessibilityLabel(x.mot)
        }
    }

    /// La pastille d'un bouton : ce qu'il en reste, « + » s'il faut en racheter, ou c'est fait.
    @ViewBuilder
    private func pastille(_ x: Bouton) -> some View {
        if x.fait {
            Image(systemName: "checkmark.circle.fill").font(.system(size: 13, weight: .bold)).foregroundStyle(.white, Color(hex: 0x58A67B))
        } else if !x.pret {
            Image(systemName: "plus.circle.fill").font(.system(size: 13, weight: .bold)).foregroundStyle(.white, Color(hex: 0x6D4AD6))
        } else if let n = x.reste {
            Text(verbatim: n > 99 ? "99" : "\(n)").font(rond(9.5, .heavy)).foregroundStyle(.white).contentTransition(.numericText()).invalidatableContent()
                .padding(.horizontal, 3).frame(minWidth: 15, minHeight: 15)
                .socle(Capsule(), Color(hex: 0x6D4AD6))
        }
    }

    // ───────── Les deux tailles ─────────

    /// Le moyen : lui à gauche, sa vie à droite (ou ce qu'il répond), et les cinq gestes sur toute la largeur.
    private func moyen(_ c: Etat.Compagnon) -> some View {
        let s = etape(c.a)
        return VStack(spacing: 8) {
            HStack(alignment: .bottom, spacing: 12) {
                animal(c).frame(width: 104)
                VStack(alignment: .leading, spacing: 5) {
                    HStack(spacing: 6) {
                        MarqueMaison(.dessin, 13.5)
                        Text(c.n).font(rond(19, .heavy)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
                        Spacer(minLength: 0)
                        amour(c, 15)
                    }
                    if let s = soin {
                        reponse(s, 14, lignes: 2).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                            .transition(.scale(scale: 0.9, anchor: .leading).combined(with: .opacity))
                    } else {
                        VStack(alignment: .leading, spacing: 5) {
                            GeometryReader { g in
                                ZStack(alignment: .leading) {
                                    Capsule().fill(Color(hex: 0xE9E0FF))
                                    Capsule().fill(Color(hex: 0xE77BA0)).frame(width: max(9, g.size.width * min(1, s.part)))
                                }
                            }
                            .frame(height: 9)
                            avecCoeur(s.reste.map { "\(s.nom) · \($0)" } ?? "\(s.nom) · grâce à votre amour").font(rond(11.5, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.7)
                        }
                        .frame(maxHeight: .infinity, alignment: .center)
                        .transition(.opacity)
                    }
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 9)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .socle(RoundedRectangle(cornerRadius: 18, style: .continuous), .white.opacity(0.92), ombre: .black.opacity(0.1), flou: 5, y: 2)
            }
            HStack(spacing: 7) {
                ForEach(boutons(c)) { x in
                    touche(x, VStack(spacing: 1) {
                        icone(x).frame(width: 27, height: 25).overlay(alignment: .topTrailing) { pastille(x).fixedSize().offset(x: 9, y: -4) }
                        Text(x.mot).font(rond(10.5, .bold)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.65)
                    }
                    .opacity(x.fait ? 0.55 : 1)
                    .padding(.horizontal, 4)
                    .frame(maxWidth: .infinity)
                    .frame(height: 45)
                    .socle(RoundedRectangle(cornerRadius: 15, style: .continuous), soin?.g == x.id ? .white : .white.opacity(0.9), ombre: Theme.violetFonce.opacity(0.16), flou: 3, y: 2))
                }
            }
        }
    }

    /// Le petit : son nom (ou ce qu'il répond), lui, et quatre gestes sous le pouce.
    private func petit(_ c: Etat.Compagnon) -> some View {
        VStack(spacing: 4) {
            Group {
                if let s = soin {
                    reponse(s, 12.5, max: 22).transition(.scale(scale: 0.8).combined(with: .opacity))
                } else {
                    HStack(spacing: 6) {
                        MarqueMaison(.dessin, 11.5)
                        Text(c.n).font(rond(13, .heavy)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
                        amour(c, 11.5)
                    }
                    .transition(.opacity)
                }
            }
            .padding(.horizontal, 10)
            .frame(height: 24)
            .socle(Capsule(), .white.opacity(0.94), ombre: .black.opacity(0.08), flou: 3, y: 1)
            .padding(.horizontal, -7)
            .padding(.top, -4)
            animal(c)
            HStack(spacing: 4) {
                ForEach(boutons(c)) { x in
                    touche(x, icone(x).frame(width: 23, height: 23)
                        .frame(maxWidth: .infinity)
                        .frame(height: 35)
                        .socle(Circle(), teinte(x.id), ombre: Theme.violetFonce.opacity(0.2), flou: 3, y: 2)
                        .overlay { Circle().strokeBorder(.white.opacity(soin?.g == x.id ? 1 : 0.85), lineWidth: soin?.g == x.id ? 2.5 : 1.5) }
                        .overlay(alignment: .topTrailing) { pastille(x).fixedSize().offset(x: 2, y: -3) }
                        .contentShape(Rectangle()))
                }
            }
            .padding(.horizontal, -7)
            .padding(.bottom, -5)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
