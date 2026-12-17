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
                if let c = etat.compagnon { compagnon(c) } else { aucun }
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
