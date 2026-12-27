import AppIntents
import SwiftUI
import WidgetKit

/// Le compagnon de la famille, dans son jardin (le ciel suit l'heure, comme « Notre maison ») : une friandise depuis l'écran
/// d'accueil, et où il en est (bébé, jeune, adulte : il grandit avec l'amour qu'on lui donne).
struct VueCompagnon: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            Group {
                if let c = etat.compagnon { if f == .systemMedium { moyen(c) } else { petit(c) } } else { aucun }
            }
            .bandeau(e)
            // il est assis devant la lune (le jour, devant le soleil)
            .fond(f) { Decor(date: e.date, astre: f == .systemMedium ? (0.215, 0.46, 0.7) : (0.5, 0.46, 0.56)) }
            // le toucher ouvre sa page (Elisa, 15 déc.) : le nourrir, le caresser, racheter des friandises, ou en adopter un
            .widgetURL(Partage.lien("compagnon"))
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
        return bouts.dropFirst().reduce(Text(verbatim: bouts[0])) { $0 + Text(Image(systemName: "heart.fill")) + Text(verbatim: $1) }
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

    /// Lui, posé dans l'herbe avec son ombre ; il prend la hauteur qu'on lui laisse.
    private func animal(_ c: Etat.Compagnon) -> some View {
        Art("pet-\(c.e)")
            .background {
                GeometryReader { g in
                    Ellipse().fill(Color.black.opacity(0.14)).blur(radius: 2)
                        .frame(width: g.size.width * 0.72, height: g.size.height * 0.1)
                        .position(x: g.size.width / 2, y: g.size.height * 0.975)
                }
            }
            .frame(maxHeight: .infinity, alignment: .bottom)
    }

    private func friandise(_ c: Etat.Compagnon, court: Bool) -> some View {
        Button(intent: DonnerFriandise()) {
            HStack(spacing: 5) {
                Art("friandises").frame(width: 17, height: 19)
                Text(court ? "Friandise" : "Une friandise").font(rond(13)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.8)
                Text("×\(c.friandises)").font(rond(11.5)).foregroundStyle(.white.opacity(0.85)).contentTransition(.numericText()).invalidatableContent()
            }
            .frame(maxWidth: .infinity)
            .frame(height: court ? 33 : 38)
            .socle(Capsule(), Color(hex: 0x6D4AD6), ombre: Theme.violetFonce.opacity(0.3), flou: 3, y: 2)
        }
        .buttonStyle(.plain)
    }

    /// Le moyen (20 déc.) : lui en grand à gauche, son nom et la friandise à droite.
    private func moyen(_ c: Etat.Compagnon) -> some View {
        let s = etape(c.a)
        return HStack(alignment: .bottom, spacing: 14) {
            animal(c).frame(width: 126)
            VStack(alignment: .leading, spacing: 5) {
                HStack(spacing: 6) {
                    Text(c.n).font(rond(21, .heavy)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
                    Spacer(minLength: 0)
                    amour(c, 16)
                }
                // sa vie, de bébé à adulte
                VStack(alignment: .leading, spacing: 5) {
                    GeometryReader { g in
                        ZStack(alignment: .leading) {
                            Capsule().fill(Color(hex: 0xE9E0FF))
                            Capsule().fill(Color(hex: 0xE77BA0)).frame(width: max(10, g.size.width * min(1, s.part)))
                        }
                    }
                    .frame(height: 10)
                    avecCoeur(s.reste.map { "\(s.nom) · \($0)" } ?? "\(s.nom) · grâce à votre amour").font(rond(11.5, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.7)
                }
                Spacer(minLength: 0)
                if c.friandises > 0 {
                    friandise(c, court: false)
                } else {
                    Text("Plus de friandises : passe à la boutique").font(rond(11, .semibold)).foregroundStyle(Theme.brume).lineLimit(2)
                }
            }
            .padding(11)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .socle(RoundedRectangle(cornerRadius: 19, style: .continuous), .white.opacity(0.92), ombre: .black.opacity(0.1), flou: 5, y: 2)
        }
    }

    private func petit(_ c: Etat.Compagnon) -> some View {
        VStack(spacing: 5) {
            HStack(spacing: 6) {
                Text(c.n).font(rond(13, .heavy)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
                amour(c, 11.5)
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 4)
            .socle(Capsule(), .white.opacity(0.92), ombre: .black.opacity(0.08), flou: 3, y: 1)
            animal(c)
            if c.friandises > 0 {
                friandise(c, court: true)
            } else {
                Text("Plus de friandises").font(rond(10.5)).foregroundStyle(Theme.encre).lineLimit(1)
                    .padding(.horizontal, 9).padding(.vertical, 4)
                    .socle(Capsule(), .white.opacity(0.92))
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
