import AppIntents
import SwiftUI
import UIKit
import WidgetKit

// « Photos et dessins », dessiné. En petit : une photo d'un bord à l'autre (celle qu'un proche m'a envoyée : son tirage, en entier),
// celle d'après en coin (on la touche, elle passe devant), et au bout de la pile le défi du jour. En grand : une pile de tirages, avec dessous le défi photo et « Envoyer
// une photo ». (Les mêmes dans l'appli : src/components/apercusWidgets.tsx.)

/// Le bord d'une photo penchée sur son tirage : iOS le crénelle ; un filet de papier par-dessus le rend net.
private struct BordNet: ViewModifier {
    let rayon: CGFloat
    func body(content: Content) -> some View {
        content.clipShape(RoundedRectangle(cornerRadius: rayon, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: rayon, style: .continuous).stroke(Color(hex: 0xFFFDF8), lineWidth: 1.6))
    }
}

/// Le cœur, qui se remplit d'un petit bond dès qu'on le touche, sans attendre le réseau (Elisa, 25 déc. : « animer légèrement
/// le cœur lorsqu'on appuie dessus »). `deja` : un cœur envoyé à un proche ne se reprend pas, il reste plein.
private struct CoeurQuiBat: ToggleStyle {
    let taille: CGFloat
    var deja = false

    func makeBody(configuration: Configuration) -> some View {
        let plein = configuration.isOn || deja
        ZStack {
            Circle().fill(.clear).socle(Circle(), plein ? Color(hex: 0xD73565) : .white, ombre: .black.opacity(0.24), flou: 4, y: 2)
            if plein {
                Image(systemName: "heart.fill").foregroundStyle(.white).transition(.scale(scale: 0.2))
            } else {
                Image(systemName: "heart").foregroundStyle(Color(hex: 0xB52656)).transition(.opacity)
            }
        }
        .font(.system(size: taille * 0.47, weight: .bold))
        .frame(width: taille, height: taille)
        .contentShape(Circle())
        .animation(.spring(duration: 0.55, bounce: 0.62), value: plein)
    }
}

/// Une flèche courbée, tracée d'un geste : elle part sous les mots et finit contre les photos du coin.
private struct FlecheMain: Shape {
    func path(in r: CGRect) -> Path {
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.minX + x * r.width, y: r.minY + y * r.height) }
        let bout = p(1, 0.12), avant = p(0.64, 1.12)
        var t = Path()
        t.move(to: p(0, 0))
        t.addCurve(to: bout, control1: p(0.14, 1.02), control2: avant)
        let sens = atan2(bout.y - avant.y, bout.x - avant.x), bras = r.width * 0.19
        for (k, a) in [CGFloat(0.62), -0.52].enumerated() {
            let q = CGPoint(x: bout.x - cos(sens + a) * bras, y: bout.y - sin(sens + a) * bras)
            if k == 0 { t.move(to: q); t.addLine(to: bout) } else { t.addLine(to: q) }
        }
        return t
    }
}

/// La place du doigt autour des petites photos du coin : plus large qu'elles, sans prendre la photo.
private struct ZoneDuCoin: ViewModifier {
    let u: CGFloat
    func body(content: Content) -> some View {
        content.frame(width: 78 * u, height: 74 * u, alignment: .topTrailing)
            .background(Color.white.opacity(0.001))
            .contentShape(Rectangle())
    }
}

struct VuePhoto: View {
    let e: Entree
    let f: WidgetFamily
    @Environment(\.chez) private var chez

    private let ecriture = Color(hex: 0x3B2F4A)
    private var petit: Bool { f == .systemSmall }

    var body: some View {
        if let etat = e.etat {
            GeometryReader { g in
                if petit {
                    ZStack { glisse(carte(etat, g.size), dessus(etat).page.id, g.size.width) }
                } else {
                    grand(etat, g.size)
                }
            }
            .fondPlein(f) { fond(etat) }
            .privacySensitive()
            .ouvre(chemin(etat))
        } else if !petit {
            GeometryReader { g in vide(g.size) }
                .fondPlein(f) { LinearGradient(colors: [Color(hex: 0xF6F1FF), Color(hex: 0xD8C9FB)], startPoint: .top, endPoint: .bottom) }
                .ouvre("maison")
        } else {
            VueVide(e: e, f: f, titre: "Photos et dessins", destination: "fil")
        }
    }

    /// Tourner la page, comme avec de vrais tirages (Elisa, 25 déc. : « des widgets qui clignotent ») : celle du dessus glisse
    /// hors du widget, pleine et opaque, et la suivante est déjà en place dessous. Avant, les deux se fondaient l'une dans
    /// l'autre, et toute la pile blanchissait un instant. (`zIndex` : la page d'après est toujours sous celle qui s'en va.)
    /// Vite : pendant qu'elle glisse, le widget n'écoute pas le doigt (Elisa, 27 déc. : « des fois ça bascule pas »).
    private func glisse<V: View>(_ vue: V, _ id: String, _ largeur: CGFloat) -> some View {
        vue
            .frame(width: largeur)
            .transition(.asymmetric(insertion: .identity, removal: .move(edge: .trailing).animation(.smooth(duration: 0.38))))
            .zIndex(-e.date.timeIntervalSinceReferenceDate)
            .id(id)
    }

    // ───────── Quelle page, où elle mène ─────────

    private func dessus(_ etat: Etat) -> (page: Pile.Page, suivante: Pile.Page?, apres: Pile.Page?, neuve: Bool) {
        Pile.tete(etat, e.local, e.date, grand: !petit, nouvelles: e.nouvelles) ?? (.defi, nil, nil, false)
    }

    /// Une photo : la publication, dans le fil (celle qu'un proche m'a envoyée : les attentions reçues) ; le défi, ou à qui
    /// envoyer une photo.
    private func chemin(_ etat: Etat) -> String {
        guard petit else { return Pile.photos(etat).isEmpty ? "defi" : "fil" }
        switch dessus(etat).page {
        case .photo(let id): return cheminDe(Pile.photos(etat).first { $0.id == id })
        case .defi: return "defi"
        case .envoyer: return etat.autresAvecTelephone.isEmpty ? "inviter" : "photo"
        }
    }

    private func cheminDe(_ p: Etat.Photo?) -> String {
        guard let p else { return "fil" }
        if p.billet && p.recue { return "recus/\(p.id)" }
        return p.recue ? "attentions/\(p.id)" : "fil/\(p.id)"
    }

    private func fond(_ etat: Etat) -> LinearGradient {
        if petit, dessus(etat).page == .defi { return LinearGradient(colors: [Color(hex: 0xFFF3E4), Color(hex: 0xFFD6BD)], startPoint: .top, endPoint: .bottom) }
        return LinearGradient(colors: [Color(hex: 0xF6F1FF), Color(hex: 0xD8C9FB)], startPoint: .top, endPoint: .bottom)
    }

    // ───────── Les morceaux ─────────

    /// Le fond d'une page sans photo. Sur un écran d'accueil teinté (iOS 18), un voile : un fond plein avalerait le texte.
    private struct Papier: View {
        @Environment(\.widgetRenderingMode) private var rendu
        let defi: Bool
        var body: some View {
            LinearGradient(colors: defi ? [Color(hex: 0xFFF3E4), Color(hex: 0xFFD6BD)] : [Color(hex: 0xF6F1FF), Color(hex: 0xD8C9FB)], startPoint: .top, endPoint: .bottom)
                .opacity(rendu == .accented ? 0.12 : 1)
        }
    }

    /// L'image d'une photo, qui remplit sa place, d'un bord à l'autre. Une photo décorée, une carte ou un dessin est déjà à la
    /// forme d'un tirage (234 × 184, src/lib/vignette.ts) : rien n'est coupé.
    @ViewBuilder
    private func image(_ id: String, _ l: CGFloat, _ h: CGFloat) -> some View {
        if let ui = e.images[id] ?? (e.apercu ? UIImage(named: "photo-\(id)") : nil) {
            Image(uiImage: ui).resizable().antialiased(true).couleurs().scaledToFill()
                .frame(width: l, height: h)
                .clipped()
        } else {
            // elle n'est pas encore là (pas de réseau) : l'appareil photo, en attendant
            ZStack {
                Theme.lavande
                Art("picto-photo").frame(width: min(l, h) * 0.42, height: min(l, h) * 0.42).opacity(0.75)
            }
            .frame(width: l, height: h)
        }
    }

    /// « Défi du jour » (Elisa, 26 déc. : « au lieu de défi photo ») : d'où vient cette photo. Rien sur celle qu'on m'envoie : elle cacherait ses stickers, c'est écrit dessous.
    @ViewBuilder
    private func etiquette(_ p: Etat.Photo, _ u: CGFloat) -> some View {
        // (dans une autre langue, « Challenge of the day » passerait sur la photo du coin : le mot seul)
        if Pile.souvenir(p, e.date) {
            badge("Souvenirs", "picto-photo", Theme.violetFonce, u)
        } else if !p.recue, let d = p.defi, !d.isEmpty { badge(Langue.francais ? "Défi du jour" : "Défi", "picto-photo", Theme.violetFonce, u) }
    }

    /// « pour toi », « pour nous » : à qui un proche l'a envoyée.
    private func pourQui(_ p: Etat.Photo, _ etat: Etat) -> String { p.pour == etat.moi ? "pour toi" : "pour nous" }

    /// Ce que c'est : une photo, un dessin, une carte (Elisa, 25 déc. : un seul widget, et on sait ce qu'on regarde).
    private func quoi(_ p: Etat.Photo) -> (seul: String, un: String) {
        switch p.pourTous ?? p.s {
        case "dessin": return ("Dessin", "Un dessin")
        case "carte": return ("Carte", "Une carte")
        default: return ("Photo", "Une photo")
        }
    }

    private func badge(_ texte: String, _ art: String, _ couleur: Color, _ u: CGFloat) -> some View {
        HStack(spacing: 4 * u) {
            Art(art).frame(width: 15 * u, height: 15 * u)
            Text(texte).font(rond(10.5 * u, .heavy)).foregroundStyle(couleur).lineLimit(1).fixedSize()
        }
        .padding(.leading, 6 * u)
        .padding(.trailing, 9 * u)
        .frame(height: 22 * u)
        .socle(Capsule(), .white, ombre: .black.opacity(0.2), flou: 3 * u, y: 1.5 * u)
    }

    private func nom(_ p: Etat.Photo, _ etat: Etat) -> String { p.de == etat.moi ? "Toi" : (etat.membre(p.de)?.n ?? "La famille") }

    /// Le défi est de nous : il se dit dans la langue ; la légende est de lui.
    private func defiDit(_ p: Etat.Photo) -> String? { p.defi.map(Langue.tr) }

    private func legende(_ p: Etat.Photo) -> String? {
        [p.l, defiDit(p)].compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }.first { !$0.isEmpty }
    }

    /// Le cœur : une réaction sur une photo du fil ; à celui qui m'a envoyé la sienne, « je pense à toi ».
    @ViewBuilder
    private func coeur(_ p: Etat.Photo, _ etat: Etat, _ taille: CGFloat) -> some View {
        if p.recue {
            let envoye = e.local.vientDEnvoyer(a: p.de, k: "coeur", date: e.date) || etat.envoyees.contains { x in
                x.a == p.de && (Temps.date(x.q) ?? .distantPast) > (Temps.date(p.q) ?? .distantFuture)
            }
            BasculeChez(isOn: envoye, intent: EnvoyerAttention(a: p.de, k: "coeur")) { EmptyView() }
                .toggleStyle(CoeurQuiBat(taille: taille, deja: envoye))
                .accessibilityLabel("Lui envoyer un cœur")
        } else if let aime = p.aime {
            BasculeChez(isOn: aime, intent: CoeurPhoto(photo: p.id, aimer: !aime)) { EmptyView() }
                .toggleStyle(CoeurQuiBat(taille: taille))
                .accessibilityLabel(aime ? "Retirer mon cœur" : "Envoyer un cœur")
        }
    }

    /// Les photos qui attendent, dans le coin : deux petits tirages l'un sur l'autre, épais, avec leur ombre, et une flèche. On
    /// voit qu'il y en a d'autres, et que ça se touche (Elisa, 26 déc. : « ça ressemble à un élément décoratif »). La pastille
    /// rose : il y en a une que je n'ai pas encore regardée.
    private func coin(_ page: Pile.Page, _ apres: Pile.Page?, neuve: Bool, _ c: CGFloat, _ u: CGFloat) -> some View {
        ZStack {
            mini(apres, c * 0.95).rotationEffect(.degrees(-10)).offset(x: -5.5 * u, y: 1.5 * u)
            mini(page, c).rotationEffect(.degrees(7))
        }
        .overlay(alignment: .bottomTrailing) {
            Image(systemName: "chevron.right").font(.system(size: 7.5 * u, weight: .heavy)).foregroundStyle(.white).offset(x: 0.4 * u)
                .frame(width: 16.5 * u, height: 16.5 * u)
                .socle(Circle(), Color(hex: 0x6D4AD6), ombre: .black.opacity(0.25), flou: 2 * u, y: 1 * u)
                .overlay(Circle().strokeBorder(.white, lineWidth: 1.7 * u))
                .offset(x: 4 * u, y: 3 * u)
        }
        .overlay(alignment: .topTrailing) {
            if neuve {
                Circle().fill(Color(hex: 0xF2568C)).frame(width: 11.5 * u, height: 11.5 * u)
                    .overlay(Circle().strokeBorder(.white, lineWidth: 1.7 * u))
                    .offset(x: 2 * u, y: -2.5 * u)
                    .transition(.scale(scale: 0.1))
            }
        }
    }

    /// Un tout petit tirage : le bord blanc épais, plus large en bas.
    private func mini(_ page: Pile.Page?, _ c: CGFloat) -> some View {
        let bord = c * 0.09
        let l = c - 2 * bord
        return Group {
            switch page {
            case .photo(let id): image(id, l, l)
            case .defi: ZStack { Color(hex: 0xFFE4CF); Art("picto-photo").padding(c * 0.08) }
            case .envoyer: ZStack { Color(hex: 0xEDE4FF); Art("geste-mot").padding(c * 0.08) }
            case .none: Color(hex: 0xE6DBFF)
            }
        }
        .frame(width: l, height: l)
        .clipShape(RoundedRectangle(cornerRadius: c * 0.07, style: .continuous))
        .padding([.top, .horizontal], bord)
        .padding(.bottom, bord * 2)
        .socle(RoundedRectangle(cornerRadius: c * 0.13, style: .continuous), Color(hex: 0xFFFEFB), ombre: .black.opacity(0.3), flou: c * 0.1, y: c * 0.06)
    }

    /// Pas sur une photo qu'on m'envoie : elle cacherait ses stickers.
    private func flechee(_ etat: Etat) -> Bool {
        guard e.fleche, case .photo(let id) = dessus(etat).page, dessus(etat).suivante != nil else { return false }
        return Pile.photos(etat).first { $0.id == id }?.tirage != true
    }

    /// Les premières fois : « Touche ici » et une flèche à la main vers les photos du coin. En haut, au-dessus des visages (à la
    /// place de « Défi du jour »). Dès le premier toucher, elle s'en va.
    private func fleche(_ u: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            LinearGradient(colors: [Color(hex: 0x180C28, opacite: 0.42), .clear], startPoint: .top, endPoint: .bottom).frame(height: 66 * u)
            Group {
                ALaMain(Langue.tr("Touche ici"), largeur: 90 * u, hauteur: 24 * u, tailles: [21 * u]).foregroundStyle(.white)
                    .rotationEffect(.degrees(-4))
                    .offset(x: 15 * u, y: 9 * u)
                FlecheMain().stroke(.white, style: StrokeStyle(lineWidth: 2.6 * u, lineCap: .round, lineJoin: .round))
                    .frame(width: 50 * u, height: 12 * u)
                    .offset(x: 58 * u, y: 34 * u)
            }
            .compositingGroup()
            .shadow(color: Color(hex: 0x180C28, opacite: 0.55), radius: 2 * u, y: 1 * u)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    // ───────── Le petit ─────────

    @ViewBuilder
    private func carte(_ etat: Etat, _ t: CGSize) -> some View {
        let d = dessus(etat)
        switch d.page {
        case .photo(let id):
            if let p = Pile.photos(etat).first(where: { $0.id == id }) {
                if p.tirage { recue(p, etat, t) } else { plein(p, etat, t) }
            }
        case .defi:
            invitation("Défi du jour", Defis.duJour(e.date), "Je relève", Color(hex: 0xB75208), etat, t)
        case .envoyer:
            if etat.autresAvecTelephone.isEmpty {
                invitation("Envoyer une photo", "Invite un proche pour partager", "Inviter", Theme.violetFonce, etat, t)
            } else {
                invitation("Envoyer une photo", "Avec qui partager ton instant\u{00A0}?", "Choisir", Theme.violetFonce, etat, t)
            }
        }
    }

    private func plein(_ p: Etat.Photo, _ etat: Etat, _ t: CGSize) -> some View {
        let u = t.height / 170
        return ZStack(alignment: .bottom) {
            image(p.id, t.width, t.height).accessibilityLabel("\(quoi(p).seul) de \(nom(p, etat))")
            LinearGradient(stops: [.init(color: .clear, location: 0.45), .init(color: Color(hex: 0x180C28, opacite: 0.76), location: 1)], startPoint: .top, endPoint: .bottom)
            ZStack(alignment: .top) { passer(etat, 9 * u, t, u) }.frame(maxHeight: .infinity, alignment: .top)
            if !flechee(etat) {
                etiquette(p, u)
                    .padding(9 * u)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
            HStack(alignment: .center, spacing: 6 * u) {
                Pastille(m: etat.membre(p.de), taille: 27 * u, humeur: false)
                    .overlay(alignment: .bottomTrailing) { MarqueMaison(.ronde, 8.5 * u).offset(x: 5 * u, y: 3 * u) }
                mots(p, etat, sinon: Temps.ilYA(p.q, maintenant: e.date), .white, .white.opacity(0.95), t.width - 92 * u, u)
                    .shadow(color: .black.opacity(0.4), radius: 2, y: 1)
                coeur(p, etat, 35 * u)
            }
            .padding(.leading, 9 * u)
            .padding(.trailing, 9 * u)
            .padding(.bottom, 8 * u)
        }
        .frame(width: t.width, height: t.height)
    }

    /// Toucher les petites photos du coin : la suivante passe devant. Partout ailleurs, la photo s'ouvre dans l'appli, là où on
    /// répond à celui qui l'a prise (Elisa, 27 déc. ; avant, les deux tiers du haut tournaient la page : « des fois ça bascule »).
    @ViewBuilder
    private func passer(_ etat: Etat, _ marge: CGFloat, _ t: CGSize, _ u: CGFloat) -> some View {
        let d = dessus(etat)
        if let suivante = d.suivante {
            if flechee(etat) { fleche(u) }
            BoutonChez(intent: FeuilleterPhotos(id: suivante.id)) {
                coin(suivante, d.apres, neuve: d.neuve, 38 * u, u)
                    .padding(.top, marge)
                    .padding(.trailing, marge + 2 * u)
                    .modifier(ZoneDuCoin(u: u))
            }
            .buttonStyle(.plain)
            .frame(maxWidth: .infinity, alignment: .trailing)
            .accessibilityLabel(d.neuve ? "Voir la nouvelle photo" : "Voir la photo suivante")
        }
    }

    /// Une photo qu'un proche m'a envoyée : le widget devient son tirage. On la voit entière, avec ses stickers, telle qu'elle
    /// est partie.
    private func recue(_ p: Etat.Photo, _ etat: Etat, _ t: CGSize) -> some View {
        let u = t.height / 170
        let bord = 8 * u
        let l = t.width - 2 * bord
        let h = l * 184 / 234
        return ZStack(alignment: .top) {
            Color(hex: 0xFFFDF8)
            image(p.id, l, h).accessibilityLabel("\(quoi(p).seul) de \(nom(p, etat))")
                .clipShape(RoundedRectangle(cornerRadius: 16 * u, style: .continuous))
                .padding(.top, bord)
            passer(etat, 9 * u, t, u)
            HStack(alignment: .center, spacing: 6 * u) {
                Pastille(m: etat.membre(p.de), taille: 27 * u, humeur: false)
                    .overlay(alignment: .bottomTrailing) { MarqueMaison(.ronde, 8.5 * u).offset(x: 5 * u, y: 3 * u) }
                // (« Dessin pour nous » ne tient pas à côté du cœur)
                mots(p, etat, sinon: p.pour == etat.moi ? "\(quoi(p).seul) pour toi" : "Pour nous", Theme.encre, Color(hex: 0x705D70), t.width - 92 * u, u)
                coeur(p, etat, 33 * u)
            }
            .padding(.horizontal, 10 * u)
            .frame(height: t.height - bord - h)
            .frame(maxHeight: .infinity, alignment: .bottom)
        }
        .frame(width: t.width, height: t.height)
    }

    /// Le bout de la pile : le défi du jour, ou (une fois relevé) une photo à envoyer. Tout le widget est un seul bouton.
    private func invitation(_ titre: String, _ texte: String, _ bouton: String, _ couleur: Color, _ etat: Etat, _ t: CGSize) -> some View {
        let u = t.height / 170
        let d = dessus(etat)
        return ZStack(alignment: .topLeading) {
            // (sa propre page, pleine : quand elle s'en va, ses mots ne traversent plus la photo d'après ; Elisa, 27 déc. : « il y
            // a les écritures qui restent »)
            Papier(defi: d.page == .defi)
            Art("panda-photo").frame(height: 106 * u)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
                .offset(x: 13 * u, y: 8 * u)
            VStack(alignment: .leading, spacing: 3 * u) {
                HStack(spacing: 4 * u) {
                    MarqueMaison(.dessin, 10.5 * u)
                    Text(titre).font(rond(10.5 * u, .heavy)).foregroundStyle(couleur).lineLimit(1).minimumScaleFactor(0.8)
                }
                Text(texte).font(rond(14 * u, .heavy)).foregroundStyle(Theme.encre).lineLimit(3).minimumScaleFactor(0.8).fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
                Text(bouton).font(rond(12.5 * u)).foregroundStyle(.white)
                    .padding(.horizontal, 13 * u).frame(height: 31 * u)
                    .socle(Capsule(), Color(hex: 0x6D4AD6), ombre: Theme.violetFonce.opacity(0.35), flou: 4 * u, y: 2 * u)
            }
            .padding(.leading, 13 * u)
            .padding(.trailing, (d.suivante == nil ? 12 : 53) * u)
            .padding(.vertical, 12 * u)
            if let suivante = d.suivante {
                BoutonChez(intent: FeuilleterPhotos(id: suivante.id)) {
                    coin(suivante, d.apres, neuve: d.neuve, 34 * u, u).padding(9 * u).modifier(ZoneDuCoin(u: u))
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Revoir les photos")
                .frame(maxWidth: .infinity, alignment: .trailing)
            }
        }
        .frame(width: t.width, height: t.height)
    }

    // ───────── Le grand ─────────

    /// La hauteur du bas du grand widget : la question, les têtes et leur cercle (il ne touche pas le texte), les prénoms.
    private static let barre: CGFloat = 113

    /// Pas de réseau, ou un widget pas encore branché : la même allure que d'habitude, plutôt qu'un grand vide.
    private func vide(_ t: CGSize) -> some View {
        let u = t.width / 364
        return ZStack(alignment: .bottom) {
            attente(u, e.branche ? "Tes photos arrivent" : "Vos photos, ici")
                .frame(width: t.width, height: t.height - (Self.barre + 13) * u)
                .frame(maxHeight: .infinity, alignment: .top)
            HStack(alignment: .bottom, spacing: 7 * u) {
                Art("panda-photo").frame(width: 80 * u, height: 98 * u, alignment: .bottom).offset(y: 2 * u)
                VStack(alignment: .leading, spacing: 0) {
                    Text("Photos et dessins").font(rond(11 * u, .heavy)).foregroundStyle(Theme.violetFonce).lineLimit(1)
                    Text(e.rebrancher ? "Ouvre Nidoo pour rebrancher ce widget" : e.branche ? "Pas de réseau pour l’instant" : "Ouvre Nidoo pour brancher ce widget")
                        .font(rond(14.5 * u, .heavy)).foregroundStyle(Theme.encre).lineLimit(2).minimumScaleFactor(0.8).padding(.top, 1 * u)
                    Spacer(minLength: 3 * u)
                    Text("Ouvrir Nidoo").font(rond(12.5 * u)).foregroundStyle(.white)
                        .frame(maxWidth: .infinity).frame(height: 34 * u)
                        .socle(Capsule(), Color(hex: 0x6D4AD6))
                }
                .padding(.vertical, 12 * u)
            }
            .padding(.leading, 5 * u)
            .padding(.trailing, 11 * u)
            .frame(maxWidth: .infinity).frame(height: Self.barre * u)
            .socle(RoundedRectangle(cornerRadius: 20 * u, style: .continuous), .white.opacity(0.88))
            .padding(.horizontal, 13 * u)
            .padding(.bottom, 13 * u)
        }
    }

    private func grand(_ etat: Etat, _ t: CGSize) -> some View {
        let u = t.width / 364
        let pages = Pile.pages(etat, e.date, grand: true)
        let i = min(Pile.rang(etat, e.local, e.date, grand: true), max(0, pages.count - 1))
        let barre = Self.barre * u
        let cartes = Pile.photos(etat)
        let actif = i < cartes.count ? cartes[i].de : nil
        var vus = Set<String>()
        let auteurs = cartes.filter { $0.de != etat.moi && etat.membre($0.de) != nil && vus.insert($0.de).inserted }.prefix(7)
        let echelle = min(0.957 * u, (t.height - barre - (auteurs.isEmpty ? 13 : 58) * u) / 265)
        return ZStack(alignment: .bottom) {
            VStack(spacing: 0) {
                if !auteurs.isEmpty {
                    HStack(spacing: 9 * u) {
                        ForEach(auteurs) { p in
                            BoutonChez(intent: FeuilleterPhotos(id: p.id)) {
                                Pastille(m: etat.membre(p.de), taille: 30 * u, humeur: false)
                                    .padding(2 * u)
                                    .overlay(Circle().stroke(p.de == actif ? Theme.violetFonce : .white, lineWidth: 2 * u))
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("Voir le dernier envoi de \(nom(p, etat))")
                        }
                    }
                    .frame(height: 40 * u).padding(.top, 5 * u)
                }
                if pages.isEmpty { attente(u, "Votre première photo") }
                else { pile(pages, i, etat, echelle, t.width).frame(maxHeight: .infinity) }
            }
            .frame(width: t.width, height: t.height - barre - 13 * u)
            .frame(maxHeight: .infinity, alignment: .top)
            envoi(etat, u)
                .frame(height: barre)
                .padding(.horizontal, 13 * u)
                .padding(.bottom, 13 * u)
        }
    }

    /// Un tirage : son bord blanc, plus large en bas.
    private func tirage<C: View>(_ l: CGFloat, _ h: CGFloat, _ u: CGFloat, angle: Double, @ViewBuilder _ contenu: () -> C) -> some View {
        contenu()
            .padding(.top, 9 * u)
            .frame(width: l * u, height: h * u, alignment: .top)
            .socle(RoundedRectangle(cornerRadius: 6 * u, style: .continuous), Color(hex: 0xFFFDF8), ombre: Color(hex: 0x312053, opacite: 0.28), flou: 8 * u, y: 4 * u)
            .rotationEffect(.degrees(angle))
    }

    private func pile(_ pages: [Pile.Page], _ i: Int, _ etat: Etat, _ u: CGFloat, _ largeur: CGFloat) -> some View {
        let dessous = (1..<3).compactMap { pages.count > $0 ? pages[(i + $0) % pages.count] : nil }
        let suivante = pages.count > 1 ? pages[(i + 1) % pages.count] : nil
        return ZStack {
            // (deux places fixes : quand la page tourne, leur bord blanc ne bouge pas, seule l'image change ; pas assez de
            // photos : des tirages vides, qui attendent les prochaines)
            ForEach([1, 0], id: \.self) { j in
                tirage(222, 234, u, angle: j == 0 ? 8 : -9) { fondDe(j < dessous.count ? dessous[j] : nil, u) }
                    .offset(x: (j == 0 ? 42 : -42) * u, y: 7 * u)
                    .zIndex(-1e12)
            }
            glisse(devant(pages[i], etat, u), pages[i].id, largeur)
            points(pages.count, i, u).offset(y: 56 * u).zIndex(1e12)
            tourner(suivante, u).offset(x: 126 * u, y: -23 * u).zIndex(1e12)
        }
        .padding(.top, 7 * u)
    }

    /// Un tirage de dessous : la photo d'après, le défi du jour, ou rien encore.
    @ViewBuilder
    private func fondDe(_ page: Pile.Page?, _ u: CGFloat) -> some View {
        switch page {
        case .photo(let id):
            if e.etat?.photos?.first(where: { $0.id == id })?.billet == true {
                Theme.lavande.frame(width: 204 * u, height: 178 * u)
            } else { image(id, 204 * u, 178 * u).modifier(BordNet(rayon: 3 * u)) }
        case .none: Color(hex: 0xEDE4FF).frame(width: 204 * u, height: 178 * u)
        default: Self.peche.frame(width: 204 * u, height: 178 * u)
        }
    }
    private static let peche = LinearGradient(colors: [Color(hex: 0xFFF3E4), Color(hex: 0xFFDCC6)], startPoint: .top, endPoint: .bottom)

    private func billet(_ p: Etat.Photo, _ etat: Etat, _ u: CGFloat) -> some View {
        let genre = p.s ?? "mot"
        let couleur = Geste.teinte(genre == "biscuit" ? "courage" : genre)
        let phrase = ["bisou": "t’a envoyé un bisou", "calin": "t’a envoyé un câlin",
                      "coeur": "t’a envoyé un cœur", "courage": "t’a envoyé du courage",
                      "mot": "t’a écrit un petit mot", "biscuit": "a partagé son mot de chance"][genre] ?? ""
        return tirage(252, 248, u, angle: -1.5) {
            Vers(cheminDe(p)) {
                VStack(spacing: 0) {
                    VStack(spacing: 6 * u) {
                        if genre == "biscuit" { Text("🥠").font(.system(size: 31 * u)) }
                        else { Art("geste-" + genre).frame(width: 42 * u, height: 42 * u) }
                        Text(verbatim: nom(p, etat) + " " + Langue.tr(phrase))
                            .font(rond((p.l == nil ? 22 : 16) * u, .heavy)).lineLimit(3).minimumScaleFactor(0.72)
                        if let texte = p.l {
                            Text(verbatim: texte).font(rond(16 * u, .semibold)).lineLimit(6).minimumScaleFactor(0.7)
                        }
                    }
                    .multilineTextAlignment(.center).foregroundStyle(couleur.encre)
                    .padding(.horizontal, 12 * u).padding(.bottom, 20 * u)
                    .frame(width: 234 * u, height: 184 * u).background(couleur.fond)
                    HStack(spacing: 6 * u) {
                        Pastille(m: etat.membre(p.de), taille: 25 * u, humeur: false)
                        Text(Temps.ilYA(p.q, maintenant: e.date)).font(rond(13 * u)).foregroundStyle(Theme.encre)
                    }.frame(height: 50 * u)
                }
            }
        }
    }

    @ViewBuilder
    private func devant(_ page: Pile.Page, _ etat: Etat, _ u: CGFloat) -> some View {
        if case .photo(let id) = page, let p = Pile.photos(etat).first(where: { $0.id == id }) {
            if p.billet { billet(p, etat, u) } else {
                tirage(252, 248, u, angle: -1.5) {
                    VStack(spacing: 0) {
                        // (la photo et ses mots ouvrent la même page, là où on répond ; la flèche, sur le bord, passe à la suivante)
                        Vers(cheminDe(p)) { image(p.id, 234 * u, 184 * u).modifier(BordNet(rayon: 3 * u)) }
                            .accessibilityLabel("\(quoi(p).seul) de \(nom(p, etat))")
                        Vers(cheminDe(p)) { signature(p, etat, u) }
                    }
                }
                .overlay(alignment: .bottomTrailing) { coeur(p, etat, 40 * u).padding(.trailing, 8 * u).padding(.bottom, 8 * u) }
                .overlay(alignment: .topLeading) { etiquette(p, 1.12 * u).rotationEffect(.degrees(-1.5)).offset(x: 17 * u, y: 17 * u) }
            }
        } else {
            defi(u)
        }
    }

    /// Le défi du jour, tant qu'il n'est pas relevé : un tirage vide qui attend ta photo, le défi déjà écrit dessous. Toute la page
    /// le relève : avant, « Je relève » était posé sur un autre bouton, et le doigt tombait parfois à côté (Elisa, 27 déc.).
    private func defi(_ u: CGFloat) -> some View {
        tirage(252, 248, u, angle: -1.5) {
            VStack(spacing: 0) {
                Vers("defi") {
                    ZStack {
                        Self.peche
                        Art("picto-photo").frame(width: 80 * u, height: 80 * u).offset(y: -20 * u)
                        Text("Je relève").font(rond(13 * u)).foregroundStyle(.white).lineLimit(1)
                            .padding(.horizontal, 16 * u).frame(height: 34 * u)
                            .socle(Capsule(), Color(hex: 0x6D4AD6), ombre: Theme.violetFonce.opacity(0.35), flou: 4 * u, y: 2 * u)
                            .offset(y: 44 * u)
                    }
                    .frame(width: 234 * u, height: 184 * u)
                    .modifier(BordNet(rayon: 3 * u))
                }
                Vers("defi") {
                    ALaMain(Langue.tr(Defis.duJour(e.date)), largeur: 226 * u, hauteur: 46 * u, tailles: [26, 24, 22.5, 21, 19.5].map { $0 * u })
                        .foregroundStyle(ecriture)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.horizontal, 13 * u)
                        .frame(width: 252 * u, height: 55 * u)
                }
            }
        }
        .overlay(alignment: .topLeading) { badge("Défi du jour", "picto-photo", Theme.violetFonce, 1.12 * u).rotationEffect(.degrees(-1.5)).offset(x: 17 * u, y: 17 * u) }
    }

    /// La même flèche que dans le petit, sur le bord du tirage : la photo du dessus glisse, la suivante est là. Elle ne bouge pas avec
    /// la photo : on peut la toucher plusieurs fois de suite.
    @ViewBuilder
    private func tourner(_ suivante: Pile.Page?, _ u: CGFloat) -> some View {
        if let suivante {
            BoutonChez(intent: FeuilleterPhotos(id: suivante.id)) {
                Image(systemName: "chevron.right").font(.system(size: 13 * u, weight: .heavy)).foregroundStyle(.white).offset(x: 0.7 * u)
                    .frame(width: 31 * u, height: 31 * u)
                    .socle(Circle(), Color(hex: 0x6D4AD6), ombre: .black.opacity(0.28), flou: 3 * u, y: 1.5 * u)
                    .overlay(Circle().strokeBorder(.white, lineWidth: 2.4 * u))
                    .frame(width: 54 * u, height: 90 * u)
                    .background(Color.white.opacity(0.001))
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Voir la photo suivante")
        }
    }

    /// Combien de photos, et laquelle : on comprend qu'il y en a d'autres (Elisa, 25 déc.). Ils restent en place quand la photo
    /// glisse ; le point allongé avance d'un cran.
    @ViewBuilder
    private func points(_ n: Int, _ i: Int, _ u: CGFloat) -> some View {
        if n > 1 {
            HStack(spacing: 4 * u) {
                ForEach(0..<n, id: \.self) { k in
                    Capsule().fill(.white.opacity(k == i ? 1 : 0.6)).frame(width: (k == i ? 14 : 5) * u, height: 5 * u)
                }
            }
            .padding(.horizontal, 7 * u)
            .padding(.vertical, 5 * u)
            .background(Color(hex: 0x1E1430, opacite: 0.58), in: Capsule())
            .animation(.spring(duration: 0.45, bounce: 0.3), value: i)
            .allowsHitTesting(false)
            .accessibilityLabel("\(i + 1) sur \(n)")
        }
    }

    /// Sous la photo, comme au dos d'un tirage : la légende écrite à la main, et qui, quand.
    private func signature(_ p: Etat.Photo, _ etat: Etat, _ u: CGFloat) -> some View {
        let coeurLa = p.recue || p.aime != nil
        return VStack(alignment: .leading, spacing: 0) {
            // le défi en entier (Elisa, 25 déc. : « on voit pas tout le texte ») : en grand s'il est court, sinon sur deux lignes
            ALaMain(legende(p) ?? Langue.tr(p.tirage ? "\(quoi(p).un) \(pourQui(p, etat))" : "En famille"), largeur: (252 - 13 - (coeurLa ? 53 : 13)) * u, hauteur: 35.5 * u, tailles: [23, 21, 19.5, 18, 17, 16.25, 15.5, 14.75].map { $0 * u })
                .foregroundStyle(ecriture)
            HStack(spacing: 4.5 * u) {
                Pastille(m: etat.membre(p.de), taille: 16 * u, humeur: false)
                if let rate = e.local.erreurVisible(e.date) {
                    Text(rate).font(rond(10.5 * u, .bold)).foregroundStyle(Color(hex: 0xC02F4E)).lineLimit(1).minimumScaleFactor(0.8)
                } else {
                    Text("\(nom(p, etat)) · \(p.tirage && legende(p) != nil ? pourQui(p, etat) + " · " : "")\(Temps.ilYA(p.q, maintenant: e.date))").font(rond(11.5 * u, .semibold)).foregroundStyle(Color(hex: 0x624F62)).lineLimit(1).minimumScaleFactor(0.8)
                }
            }
            .layoutPriority(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.leading, 13 * u)
        .padding(.trailing, (coeurLa ? 53 : 13) * u)
        .padding(.bottom, 3 * u)
        .frame(width: 252 * u, height: 55 * u)
    }

    /// À côté du visage, en petit : le prénom, et la légende entière dessous si elle tient. Un défi trop long pour la place ne se
    /// coupe pas : l'heure à sa place (« Défi du jour » est déjà sur l'image). Un mot écrit par un proche passe sur deux lignes,
    /// et s'il en faut trois, il prend la place du prénom (son visage dit déjà qui l'envoie). `largeur` : la place, à côté du cœur.
    @ViewBuilder
    private func mots(_ p: Etat.Photo, _ etat: Etat, sinon: String, _ fort: Color, _ doux: Color, _ largeur: CGFloat, _ u: CGFloat) -> some View {
        let prenom = Text(nom(p, etat)).font(rond(12.5 * u, .heavy)).foregroundStyle(fort).lineLimit(1).minimumScaleFactor(0.75)
        let l = legende(p) ?? ""
        let une = !l.isEmpty && ALaMain.tient(l, largeur: largeur, hauteur: 14 * u, taille: 14 * u)
        VStack(alignment: .leading, spacing: 0) {
            if let rate = e.local.erreurVisible(e.date) {
                prenom
                Text(rate).font(rond(11.5 * u, .bold)).foregroundStyle(doux).lineLimit(2).minimumScaleFactor(0.75)
            } else if une {
                prenom
                ALaMain(l, largeur: largeur, hauteur: 17 * u, tailles: [17, 16, 15, 14].map { $0 * u }).foregroundStyle(doux)
            } else if l.isEmpty || l == defiDit(p) {
                prenom
                Text(sinon).font(rond(11.5 * u, .semibold)).foregroundStyle(doux).lineLimit(1).minimumScaleFactor(0.62).padding(.top, 1 * u)
            } else if ALaMain.tient(l, largeur: largeur, hauteur: 26 * u, taille: 13.25 * u) {
                prenom
                ALaMain(l, largeur: largeur, hauteur: 26 * u, tailles: [13.25 * u]).foregroundStyle(doux)
            } else {
                ALaMain(l, largeur: largeur, hauteur: 38 * u, tailles: [16, 14.5, 13.5, 12.75].map { $0 * u }).foregroundStyle(fort)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: 41 * u, alignment: .leading)
    }

    /// Pas encore de photo : deux tirages vides attendent les vôtres.
    private func attente(_ u: CGFloat, _ mots: String) -> some View {
        ZStack {
            tirage(188, 200, u, angle: 9) { Color(hex: 0xEDE4FF).frame(width: 170 * u, height: 146 * u) }.offset(x: 46 * u, y: 6 * u)
            tirage(200, 212, u, angle: -5) {
                VStack(spacing: 8 * u) {
                    ZStack {
                        LinearGradient(colors: [Color(hex: 0xFFF3E4), Color(hex: 0xFFDCC6)], startPoint: .top, endPoint: .bottom)
                        Art("picto-photo").frame(width: 92 * u, height: 92 * u)
                    }
                    .frame(width: 182 * u, height: 148 * u)
                    ALaMain(Langue.tr(mots), largeur: 182 * u, hauteur: 24 * u, tailles: [22 * u, 20 * u]).foregroundStyle(ecriture)
                }
            }
            .offset(x: -26 * u)
        }
    }

    /// Les trois raccourcis partagent le même destinataire.
    private func envoi(_ etat: Etat, _ u: CGFloat) -> some View {
        let clin = e.battement == 1
        return HStack(alignment: .bottom, spacing: 7 * u) {
            // Mochi : un clin d'œil et un petit bond quand on choisit quelqu'un
            Art(clin ? "panda-photo-clin" : "panda-photo").frame(width: 80 * u, height: 98 * u, alignment: .bottom)
                .scaleEffect(clin ? 1.07 : 1, anchor: .bottom)
                .rotationEffect(.degrees(clin ? 4 : 0), anchor: .bottom)
                .animation(.spring(duration: 0.6, bounce: 0.55), value: clin)
                .offset(y: 2 * u)
            VStack(alignment: .leading, spacing: 0) {
                question(etat, u)
                Spacer(minLength: 5 * u)
                if etat.autresAvecTelephone.isEmpty { inviter(u) } else { destinataires(etat, u) }
            }
            .padding(.top, 8 * u)
            .padding(.bottom, 6 * u)
        }
        .padding(.leading, 5 * u)
        .padding(.trailing, 11 * u)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .socle(RoundedRectangle(cornerRadius: 20 * u, style: .continuous), .white.opacity(0.88))
    }

    /// Ceux à qui l'on peut envoyer : toute la maison d'abord (dès qu'ils sont deux), puis chacun.
    private struct Cible: Identifiable {
        let id: String
        let nom: String
        var membre: Etat.Membre?
    }
    private func cibles(_ etat: Etat) -> [Cible] {
        let gens = etat.autresAvecTelephone.prefix(5).map { Cible(id: $0.id, nom: $0.n, membre: $0) }
        return gens.count > 1 ? [Cible(id: "tous", nom: "Tous")] + gens : gens
    }

    private func question(_ etat: Etat, _ u: CGFloat) -> some View {
        let choisi = e.local.partageAvec(e.date).flatMap { id in cibles(etat).first { $0.id == id } }
        return VStack(alignment: .leading, spacing: 2 * u) {
            HStack {
                Text(choisi.map { $0.id == "tous" ? "Pour toute la maison" : "Pour \($0.nom)" } ?? "Envoyer")
                    .font(rond(11 * u, .heavy)).foregroundStyle(Theme.encre).lineLimit(1)
                MarqueMaison(.nue, 10.5 * u)
            }
            if !etat.autresAvecTelephone.isEmpty {
                HStack(spacing: 4 * u) {
                    raccourci("mot", "Mot", "envelope.fill", choisi, u)
                    raccourci("photo", "Photo", "camera.fill", choisi, u)
                    raccourci("attention", "Attention", "heart.fill", choisi, u)
                }
            }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }

    private func raccourci(_ chemin: String, _ titre: String, _ symbole: String, _ cible: Cible?, _ u: CGFloat) -> some View {
        Vers(chemin + (cible.map { "/" + $0.id } ?? "")) {
            HStack(spacing: 3 * u) {
                Image(systemName: symbole).font(.system(size: 11 * u, weight: .semibold))
                Text(titre).font(rond(11 * u, .heavy)).lineLimit(1).minimumScaleFactor(0.75)
            }
            .foregroundStyle(Theme.violetFonce).padding(.horizontal, 7 * u)
            .frame(maxWidth: .infinity).frame(height: 30 * u)
            .socle(Capsule(), Color(hex: 0xEEE7FF)).contentShape(Capsule())
        }
    }

    private func inviter(_ u: CGFloat) -> some View {
        Vers("inviter") {
            HStack(spacing: 5 * u) {
                Image(systemName: "person.badge.plus").font(.system(size: 12 * u, weight: .bold))
                Text("Inviter un proche").font(rond(12.5 * u)).lineLimit(1)
            }
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity).frame(height: 36 * u)
            .socle(Capsule(), Color(hex: 0x6D4AD6))
        }
        .padding(.bottom, 5 * u)
    }

    /// On en touche un : il bondit, un cercle violet l'entoure et une coche le choisit (Elisa, 25 déc.). « Tous » : toute la
    /// maison (26 déc. : « on peut envoyer ça à tout le monde »). Un seul proche : son prénom à côté, sur toute la largeur.
    private func destinataires(_ etat: Etat, _ u: CGFloat) -> some View {
        let l = cibles(etat)
        let choisi = e.local.partageAvec(e.date)
        let serre = l.count > 5
        return HStack(alignment: .top, spacing: 0) {
            ForEach(Array(l.enumerated()), id: \.element.id) { i, c in
                let lui = c.id == choisi
                if i > 0 { Spacer(minLength: 0) }
                BoutonChez(intent: ChoisirAvecQui(id: c.id)) {
                    if l.count == 1 {
                        HStack(spacing: 8 * u) {
                            tete(c, etat, 33 * u, lui, u)
                            Text(verbatim: c.nom).font(rond(13 * u)).foregroundStyle(Theme.violetFonce).lineLimit(1).minimumScaleFactor(0.75)
                        }
                        .padding(.horizontal, 11 * u)
                        .frame(maxWidth: .infinity).frame(height: 43 * u)
                        .socle(Capsule(), Color(hex: 0xE9E0FF))
                    } else {
                        VStack(spacing: 4.5 * u) {
                            tete(c, etat, (serre ? 30.5 : 32) * u, lui, u)
                            // (« Tonton Karim » ne tient pas sous une tête : « Tonton K. »)
                            ViewThatFits(in: .horizontal) {
                                ForEach([10, 9.25], id: \.self) { (n: CGFloat) in Text(verbatim: c.nom).font(rond(n * u, lui ? .heavy : .semibold)).lineLimit(1).fixedSize() }
                                Text(verbatim: Mots.prenomCourt(c.nom)).font(rond(10 * u, lui ? .heavy : .semibold)).lineLimit(1).minimumScaleFactor(0.75)
                            }
                            .foregroundStyle(lui ? Theme.violetFonce : Color(hex: 0x5B4E6E))
                        }
                        .frame(width: (serre ? 38.5 : 45) * u)
                        .contentShape(Rectangle())
                    }
                }
                .buttonStyle(.plain)
                .accessibilityLabel(lui ? "\(c.nom), choisi" : c.membre == nil ? "Partager avec toute la maison" : "Partager avec \(c.nom)")
            }
        }
    }

    private func tete(_ c: Cible, _ etat: Etat, _ taille: CGFloat, _ choisi: Bool, _ u: CGFloat) -> some View {
        Group {
            if let m = c.membre {
                Pastille(m: m, taille: taille, humeur: false)
            } else {
                // toute la maison : la nôtre
                Art(chez.fiche?.image ?? "maison-\(etat.famille.m)").padding(taille * 0.15).frame(width: taille, height: taille)
                    .socle(Circle(), Color(hex: 0xE6DBFF))
                    .overlay(Circle().strokeBorder(Color.white.opacity(0.95), lineWidth: 1.2))
            }
        }
        .overlay { Circle().strokeBorder(Theme.violet, lineWidth: 2.4 * u).padding(-2.6 * u).opacity(choisi ? 1 : 0) }
        .overlay(alignment: .bottomTrailing) {
            if choisi {
                Image(systemName: "checkmark").font(.system(size: 7.5 * u, weight: .heavy)).foregroundStyle(.white)
                    .frame(width: 15 * u, height: 15 * u)
                    .socle(Circle(), Theme.violet)
                    .overlay(Circle().strokeBorder(.white, lineWidth: 1.5 * u))
                    .offset(x: 5 * u, y: 3 * u)
                    .transition(.scale(scale: 0.1))
            }
        }
        .shadow(color: Theme.violetFonce.opacity(0.2), radius: 2.5 * u, y: 1.5 * u)
        .scaleEffect(choisi ? 1.07 : 1, anchor: .bottom)
        .animation(.spring(duration: 0.55, bounce: 0.6), value: choisi)
    }
}
