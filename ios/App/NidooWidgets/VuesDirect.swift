import ActivityKit
import AppIntents
import SwiftUI
import UIKit
import WidgetKit

// L'île dynamique et l'écran verrouillé (Elisa, 25 déc. : « améliore le design de la Dynamic Island »). Deux activités :
//  • le prochain rendez-vous : son illustration dans un anneau qui se vide, la barre qui va de la maison à l'endroit où l'on
//    va, les têtes de ceux qui viennent, et « Y aller » ou « Rejoindre » ;
//  • un geste reçu : Mamie te serre dans ses bras, et le bouton pour lui rendre son câlin.

/// Un proche dans une activité en direct : elle ne connaît que son identifiant, le reste vient du dernier état gardé.
enum EnDirect {
    static func membre(_ id: String, _ nom: String = "") -> Etat.Membre {
        // la galerie des captures (ci/galerie) : la famille d'exemple
        if id.hasPrefix("exemple:") { return Etat.Membre(id: id, n: nom, a: id, c: "rose", h: nil, tel: true) }
        return Memoire.etat()?.membre(id) ?? Etat.Membre(id: id, n: nom, a: "", c: "lavande", h: nil, tel: true)
    }

    /// Sa tête, à la taille de l'île : iOS refuse une activité dont une image est plus grande que sa place.
    static func tete(_ m: Etat.Membre, _ px: CGFloat) -> Image? {
        let ui = m.a.hasPrefix("exemple:") ? UIImage(named: String(m.a.dropFirst(8))) : UIImage(contentsOfFile: Partage.fichierPerso(m.id).path)
        return ui?.preparingThumbnail(of: CGSize(width: px, height: px)).map { Image(uiImage: $0) }
    }
}

struct TeteDirect: View {
    let m: Etat.Membre
    var taille: CGFloat = 26
    var bord: Color = .black
    var epais: CGFloat = 2

    var body: some View {
        let t = Theme.teinte(m.c)
        ZStack {
            Circle().fill(LinearGradient(colors: [t.clair, t.soutenu], startPoint: .top, endPoint: .bottom))
            if let image = EnDirect.tete(m, taille * 3) {
                image.resizable().scaledToFill()
            } else {
                Text(String(m.n.prefix(1)).uppercased()).font(rond(taille * 0.46)).foregroundStyle(t.vif)
            }
        }
        .frame(width: taille, height: taille)
        .clipShape(Circle())
        .overlay(Circle().strokeBorder(bord, lineWidth: epais).padding(-epais * 0.5))
    }
}

// ───────── Le prochain rendez-vous ─────────

enum Rdv {
    /// Ce qu'iOS montre derrière nos cartes de l'écran verrouillé : dans les deux coins du bas, qu'il arrondit, et sous « Voulez-vous
    /// toujours autoriser les activités en direct ? ». Elisa, 26 déc. : un arrondi net (avec un bleu nuit ou un violet plus clair, les
    /// coins faisaient deux petits triangles) et des pastilles aux boutons d'iOS (sur du noir, elles disparaissaient).
    /// iOS retire environ 25 à chaque couleur sous la question, et teinte ses boutons d'après ce qu'il reste : presque pas de rouge
    /// ni de vert, pour que les coins ne s'éclaircissent pas, et juste assez de bleu pour voir les pastilles.
    static let dessous = Color(hex: 0x080044)
    static let lilas = Color(hex: 0xCFC1FF)
    static let peche = Color(hex: 0xFF9A6B)

    /// « 14 h 00 »
    static func heure(_ d: Date) -> String {
        guard Langue.francais else { return Temps.heure(d) }
        let f = DateFormatter()
        f.locale = Temps.fr
        f.dateFormat = "H'\u{00A0}h\u{00A0}'mm"
        return f.string(from: d)
    }

    /// « 14 h 00 · Cabinet du Dr Martin ». Le lieu n'y est pas quand le titre le dit déjà (« Dîner chez Mamie », chez Mamie).
    static func details(_ s: RendezVous.ContentState) -> String {
        [heure(s.debut), lieu(s)].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · ")
    }

    /// Une longue adresse : sa rue suffit sur la carte (la ville et le code postal sont dans la fiche).
    static func lieu(_ s: RendezVous.ContentState) -> String? {
        guard let l = s.lieu?.trimmingCharacters(in: .whitespaces), !l.isEmpty, s.titre.range(of: l, options: [.caseInsensitive, .diacriticInsensitive]) == nil else { return nil }
        guard l.count > 30, let rue = l.split(separator: ",").first, rue.count >= 6 else { return l }
        return String(rue)
    }

    /// Ce que propose la carte (son mot et son icône) : la visio, l'itinéraire, ou la pièce jointe, par son vrai nom : « Billet »
    /// seulement si c'en est un, sinon les mots de la fiche. L'heure venue, on est arrivé : le fichier prend la place de « Y aller ».
    static func geste(_ s: RendezVous.ContentState, _ passe: Bool) -> (texte: String, icone: String, chemin: String)? {
        switch s.apres ?? "" {
        case "billet": return fichier(s.piece)
        case "visio": return ("Rejoindre", "video.fill", "rejoindre")
        case "route": return s.piece != nil && venue(s, passe) ? fichier(s.piece) : ("Y aller", "location.fill", "y-aller")
        default: return nil
        }
    }

    private static func fichier(_ p: String?) -> (texte: String, icone: String, chemin: String) {
        switch p ?? "billet" {
        // (le trombone : l'icône d'une photo faisait penser à l'album ; Elisa, 26 déc.)
        case "image": return ("Image", "paperclip", "billet")
        case "pdf": return ("PDF", "doc.text.fill", "billet")
        case "fichier": return ("Fichier", "paperclip", "billet")
        case "fichiers": return ("Fichiers", "paperclip", "billet")
        default: return ("Billet", "ticket.fill", "billet")
        }
    }

    /// Le cercle entier : deux heures avant, toujours (Elisa, 26 déc. : « je pense pas que les calculs sont bons pour le cercle »).
    /// Il partait du moment où l'on avait ouvert l'appli : plein à 1 h 50 comme à 20 minutes, la même part ne voulait jamais dire
    /// la même chose. Maintenant la moitié, c'est une heure ; le quart, une demi-heure. Affiché plus tôt à la main : il reste plein,
    /// et la barre attend à la maison, jusqu'aux deux heures.
    static let entier: TimeInterval = 7200
    static func depuis(_ s: RendezVous.ContentState) -> Date { s.debut.addingTimeInterval(-entier) }

    static func venue(_ s: RendezVous.ContentState, _ passe: Bool) -> Bool { passe || s.debut <= Date() }

    /// Où mène un toucher : la fiche du rendez-vous ; l'heure venue, le billet, la visio ou l'itinéraire.
    static func lien(id: String, s: RendezVous.ContentState, passe: Bool, chez: String? = nil) -> URL {
        Partage.lien(venue(s, passe) ? "agenda/\(id)\(geste(s, passe).map { "/" + $0.chemin } ?? "")" : "agenda/\(id)", chez: chez)
    }
}

/// Le temps qu'il reste : iOS le fait défiler tout seul. L'heure venue : « C'est l'heure ».
/// (Un texte qui compte prend toute la largeur qu'on lui laisse : on lui donne juste celle de ses chiffres.)
struct RdvCompte: View {
    let debut: Date
    var taille: CGFloat = 26
    var passe = false

    var body: some View {
        let maintenant = Date()
        if passe || debut <= maintenant {
            Text("C’est l’heure").font(rond(max(11, taille * 0.62), .heavy)).lineLimit(1).fixedSize()
        } else {
            Text(timerInterval: maintenant...debut, countsDown: true)
                .font(.system(size: taille, weight: .heavy, design: .rounded))
                .monospacedDigit()
                .multilineTextAlignment(.trailing)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .frame(width: taille * (debut.timeIntervalSince(maintenant) < 3600 ? 3.0 : 4.0), alignment: .trailing)
        }
    }
}

/// Le nom du rendez-vous, en entier (Elisa : jamais de texte coupé) : sur une ligne s'il y tient, sinon sur deux, et un très
/// long titre (l'appli en laisse écrire 80 lettres) un peu plus petit, sur ce qu'il lui faut.
struct RdvTitre: View {
    let texte: String
    var taille: CGFloat = 17
    /// combien de lettres tiennent à peu près sur une ligne, à cette taille
    var parLigne = 16
    var maxi = 4

    var body: some View {
        ViewThatFits(in: .horizontal) {
            Text(texte).font(rond(taille, .heavy)).lineLimit(1)
            Text(texte).font(rond(taille * 0.9, .heavy)).lineLimit(1)
            plusieurs
        }
        .foregroundStyle(.white)
    }

    private var plusieurs: some View {
        let n = Self.lignes(texte, parLigne), t = n <= 2 ? taille * 0.97 : n == 3 ? taille * 0.86 : taille * 0.78
        return Text(texte).font(rond(t, .heavy)).lineLimit(maxi).minimumScaleFactor(0.8).lineSpacing(-1).fixedSize(horizontal: false, vertical: true)
    }

    /// Le nombre de lignes, mot après mot (un mot composé se coupe à son trait d'union).
    static func lignes(_ t: String, _ parLigne: Int) -> Int {
        var n = 1, l = 0
        for m in t.replacingOccurrences(of: "-", with: "- ").split(separator: " ") {
            if l > 0, l + m.count > parLigne { n += 1; l = 0 }
            l += m.count + (m.hasSuffix("-") ? 0 : 1)
        }
        return n
    }
}

/// L'heure et le lieu, sous le titre : sur une ligne, sinon l'heure puis le lieu dessous (`serre` : l'île, une seule ligne).
struct RdvDetails: View {
    let s: RendezVous.ContentState
    var encre: Double = 0.8
    var serre = false

    var body: some View {
        ViewThatFits(in: .horizontal) {
            Text(Rdv.details(s)).font(rond(12.5, .semibold)).lineLimit(1)
            Text(Rdv.details(s)).font(rond(11.5, .semibold)).lineLimit(1)
            if serre {
                Text(Rdv.details(s)).font(rond(11.5, .semibold)).lineLimit(1).minimumScaleFactor(0.7)
            } else {
                Text(Rdv.details(s)).font(rond(12, .semibold)).lineLimit(2).minimumScaleFactor(0.8).fixedSize(horizontal: false, vertical: true)
            }
        }
        .foregroundStyle(Color.white.opacity(encre))
    }
}

/// L'illustration du rendez-vous, dans un anneau qui se vide jusqu'à l'heure.
struct RdvAnneau: View {
    let genre: String
    let s: RendezVous.ContentState
    var passe = false
    var taille: CGFloat = 25

    var body: some View {
        ZStack {
            if Rdv.venue(s, passe) {
                Circle().stroke(Rdv.peche, lineWidth: 2.4).padding(1.2)
            } else {
                ProgressView(timerInterval: Rdv.depuis(s)...s.debut, countsDown: true, label: { EmptyView() }, currentValueLabel: { EmptyView() })
                    .progressViewStyle(.circular)
                    .tint(Rdv.lilas)
            }
            Art(Mots.art(date: genre)).frame(width: taille * 0.6, height: taille * 0.6)
        }
        .frame(width: taille, height: taille)
    }
}

/// L'illustration sur sa tuile violette.
struct RdvTuile: View {
    let genre: String
    var taille: CGFloat = 46

    var body: some View {
        Art(Mots.art(date: genre))
            .frame(width: taille * 0.8, height: taille * 0.8)
            .frame(width: taille, height: taille)
            .background(RoundedRectangle(cornerRadius: taille * 0.32, style: .continuous).fill(LinearGradient(colors: [Color(hex: 0x7A5FE0), Color(hex: 0x45309E)], startPoint: .topLeading, endPoint: .bottomTrailing)))
    }
}

/// De la maison à l'endroit où l'on va : la barre avance toute seule jusqu'à l'heure.
struct RdvChemin: View {
    let s: RendezVous.ContentState
    var passe = false

    var body: some View {
        HStack(spacing: 8) {
            Art("maison-maison").frame(width: 26, height: 26)
            Group {
                if Rdv.venue(s, passe) {
                    Capsule().fill(Rdv.peche)
                } else {
                    ProgressView(timerInterval: Rdv.depuis(s)...s.debut, countsDown: false, label: { EmptyView() }, currentValueLabel: { EmptyView() })
                        .progressViewStyle(.linear)
                        .tint(Rdv.peche)
                        .scaleEffect(x: 1, y: 1.6)
                }
            }
            .frame(height: 7)
            Art("picto-lieu").frame(width: 19, height: 23)
        }
    }
}

/// Ceux qui viennent, côte à côte.
struct RdvGens: View {
    let gens: [String]
    var taille: CGFloat = 28
    var bord: Color = .black

    var body: some View {
        HStack(spacing: -taille * 0.28) {
            ForEach(Array(gens.prefix(3).enumerated()), id: \.offset) { _, id in
                TeteDirect(m: EnDirect.membre(id), taille: taille, bord: bord)
            }
        }
    }
}

/// « Y aller », « Rejoindre », « Billet », « PDF »…
struct RdvGeste: View {
    let id: String
    let s: RendezVous.ContentState
    var passe = false

    var body: some View {
        if let a = Rdv.geste(s, passe) {
            Vers("agenda/\(id)/\(a.chemin)") {
                HStack(spacing: 4) {
                    Image(systemName: a.icone).font(.system(size: 10.5, weight: .bold))
                    Text(a.texte).font(rond(12.5)).lineLimit(1)
                }
                .foregroundStyle(.white)
                .padding(.horizontal, 11)
                .frame(height: 30)
                .background(Capsule().fill(Color(hex: 0x7A5AE0)))
            }
            .fixedSize()
        }
    }
}

/// Sur l'écran verrouillé : le rendez-vous, où et avec qui, le temps qu'il reste, et le chemin.
struct VueRdvVerrou: View {
    let id: String
    let genre: String
    let s: RendezVous.ContentState
    var passe = false

    var body: some View {
        VStack(spacing: 13) {
            HStack(spacing: 12) {
                RdvTuile(genre: genre, taille: 50)
                VStack(alignment: .leading, spacing: 1) {
                    RdvTitre(texte: s.titre)
                    RdvDetails(s: s)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                VStack(alignment: .trailing, spacing: -1) {
                    if !Rdv.venue(s, passe) {
                        Text("dans").font(rond(10.5)).foregroundStyle(Color.white.opacity(0.62))
                    }
                    RdvCompte(debut: s.debut, taille: 25, passe: passe).foregroundStyle(Rdv.venue(s, passe) ? Rdv.peche : Color(hex: 0xE6DEFF))
                }
            }
            HStack(spacing: 10) {
                RdvChemin(s: s, passe: passe)
                if let gens = s.gens, !gens.isEmpty { RdvGens(gens: gens, taille: 29, bord: Color(hex: 0x4B3799)) }
                RdvGeste(id: id, s: s, passe: passe)
            }
        }
        .padding(.horizontal, 15)
        .padding(.vertical, 14)
        .background {
            ZStack {
                LinearGradient(colors: [Color(hex: 0x2A1F5C), Color(hex: 0x4B3799), Color(hex: 0x6E50BE)], startPoint: .topLeading, endPoint: .bottomTrailing)
                Colline().fill(Color.white.opacity(0.07))
            }
        }
    }
}

/// Une colline claire, au pied de l'activité.
struct Colline: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: r.minX, y: r.minY + r.height * 0.78))
        p.addCurve(to: CGPoint(x: r.midX, y: r.minY + r.height * 0.76), control1: CGPoint(x: r.width * 0.15, y: r.height * 0.6), control2: CGPoint(x: r.width * 0.34, y: r.height * 0.63))
        p.addCurve(to: CGPoint(x: r.maxX, y: r.minY + r.height * 0.66), control1: CGPoint(x: r.width * 0.66, y: r.height * 0.89), control2: CGPoint(x: r.width * 0.84, y: r.height * 0.86))
        p.addLine(to: CGPoint(x: r.maxX, y: r.maxY))
        p.addLine(to: CGPoint(x: r.minX, y: r.maxY))
        p.closeSubpath()
        return p
    }
}

/// L'île ouverte (appui long), sous l'appareil photo : le nom, où et avec qui, et le chemin. iOS n'y laisse que 73 points de
/// haut et rogne le reste : un titre qui prend deux ou trois lignes prend la place du chemin, et le bouton passe à sa droite
/// (vu sur l'iPhone simulé, 26 déc. : « Y aller » disparaissait).
struct IleRdvBas: View {
    let id: String
    let s: RendezVous.ContentState
    var passe = false

    private var gens: [String] { s.gens ?? [] }
    private var long: Bool { RdvTitre.lignes(s.titre, gens.isEmpty ? 34 : 27) > 1 }

    var body: some View {
        if long {
            HStack(alignment: .center, spacing: 10) {
                VStack(alignment: .leading, spacing: 1) {
                    RdvTitre(texte: s.titre, taille: 16.5, parLigne: 25, maxi: 3)
                    RdvDetails(s: s, encre: 0.78, serre: true)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                VStack(alignment: .trailing, spacing: 6) {
                    if !gens.isEmpty { RdvGens(gens: gens) }
                    RdvGeste(id: id, s: s, passe: passe)
                }
            }
            .frame(height: 70)
        } else {
            VStack(spacing: 7) {
                HStack(alignment: .center, spacing: 8) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(s.titre).font(rond(16.5, .heavy)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.75).fixedSize(horizontal: false, vertical: true)
                        RdvDetails(s: s, encre: 0.78, serre: true)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    if !gens.isEmpty { RdvGens(gens: gens) }
                }
                HStack(spacing: 10) {
                    RdvChemin(s: s, passe: passe)
                    RdvGeste(id: id, s: s, passe: passe)
                }
            }
        }
    }
}

/// L'activité en direct : le prochain rendez-vous sur l'écran verrouillé et dans l'île dynamique.
/// Toucher : la fiche de l'événement dans l'agenda.
struct RendezVousDirect: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RendezVous.self) { c in
            VueRdvVerrou(id: c.attributes.id, genre: c.attributes.genre, s: c.state, passe: c.isStale)
                .environment(\.chez, Chez(id: c.attributes.maison))
                .activityBackgroundTint(Rdv.dessous)
                .activitySystemActionForegroundColor(.white)
                .widgetURL(Rdv.lien(id: c.attributes.id, s: c.state, passe: c.isStale, chez: c.attributes.maison))
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    RdvTuile(genre: c.attributes.genre, taille: 44).padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    RdvCompte(debut: c.state.debut, taille: 24, passe: c.isStale)
                        .foregroundStyle(Rdv.venue(c.state, c.isStale) ? Rdv.peche : Rdv.lilas)
                        .frame(height: 44)
                        .padding(.trailing, 4)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    IleRdvBas(id: c.attributes.id, s: c.state, passe: c.isStale).padding(.horizontal, 4).environment(\.chez, Chez(id: c.attributes.maison)) // (collé au haut : l'arrondi de l'île rognait le coin du bouton)
                }
            } compactLeading: {
                RdvAnneau(genre: c.attributes.genre, s: c.state, passe: c.isStale)
            } compactTrailing: {
                RdvCompte(debut: c.state.debut, taille: 14, passe: c.isStale)
                    .foregroundStyle(Rdv.venue(c.state, c.isStale) ? Rdv.peche : Rdv.lilas)
            } minimal: {
                RdvAnneau(genre: c.attributes.genre, s: c.state, passe: c.isStale)
            }
            .keylineTint(Rdv.lilas)
            .widgetURL(Rdv.lien(id: c.attributes.id, s: c.state, passe: c.isStale, chez: c.attributes.maison))
        }
    }
}

// ───────── Un geste reçu ─────────

extension GesteDirect {
    /// Le geste tel que le widget « Câlins et bisous » le dessine ; rendu : le mien, vers lui.
    func attention(_ s: ContentState) -> Attention {
        let lui = EnDirect.membre(de, nom), je = EnDirect.membre(moi, monNom)
        if let k = s.rendu { return Attention(id: id, k: k, de: je, a: lui, etape: .rendu, n: s.rs ?? 0) }
        return Attention(id: id, k: s.k, de: lui, a: je, mot: s.mot, n: s.s ?? 0)
    }
}

/// Les boutons d'un geste en direct : le rendre, ou en envoyer un autre.
struct BoutonsDirect: View {
    let g: GesteDirect
    let s: GesteDirect.ContentState
    /// sur le fond noir de l'île
    var ile = false

    var body: some View {
        let a = g.attention(s)
        let t = Geste.teinte(a.k)
        HStack(spacing: 7) {
            if a.etape == .rendu {
                HStack(spacing: 5) {
                    Image(systemName: "checkmark").font(.system(size: 12, weight: .black))
                    Text(Geste.parti(a.k, rendu: true)).font(rond(13.5)).lineLimit(1)
                }
                .foregroundStyle(ile ? Color.white : t.encre)
                .frame(maxWidth: .infinity).frame(height: 36)
                .background(Capsule().fill(ile ? Color.white.opacity(0.18) : Color.white))
            } else {
                BoutonChez(intent: RendreDirect(id: g.id, a: g.de, k: Geste.retour(s.k))) {
                    Text(s.rate == true ? "Réessayer" : Geste.rendreCourt(s.k)).font(rond(13.5)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.75)
                        .padding(.horizontal, 8)
                        .frame(maxWidth: .infinity).frame(height: 36)
                        .background(Capsule().fill(t.bouton))
                }
                .buttonStyle(.plain)
                .invalidatableContent()
                if let autre = Geste.autres(Geste.retour(s.k)).first {
                    BoutonChez(intent: RendreDirect(id: g.id, a: g.de, k: autre)) {
                        Art("geste-\(autre)").frame(width: 23, height: 23)
                            .frame(width: 40, height: 36)
                            .background(Capsule().fill(ile ? Color.white.opacity(0.16) : Color.white.opacity(0.8)))
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }
}

private struct TitreDirect: View {
    let a: Attention
    var ile = false

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(a.etape == .recu ? a.proche.n : "Toi et \(a.proche.n)")
                .font(rond(18, .heavy)).foregroundStyle(ile ? Color.white : Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
            if a.etape == .recu {
                Text(Geste.fait(a.k)).font(rond(14)).foregroundStyle(ile ? Geste.teinte(a.k).bas : Geste.teinte(a.k).encre).lineLimit(1).minimumScaleFactor(0.8)
            }
        }
    }
}

/// Sur l'écran verrouillé : la même scène que le widget.
struct VueGesteVerrou: View {
    let g: GesteDirect
    let s: GesteDirect.ContentState

    var body: some View {
        let a = g.attention(s)
        let deux = a.k == "calin" || a.k == "bisou"
        GeometryReader { c in
            let u = c.size.height / 170
            let x = c.size.width - 188 * u
            ZStack(alignment: .topLeading) {
                SceneGeste(s: a, cx: x * 0.49, bas: 170 * u, e: (deux ? 1.3 : 1.22) * u, battement: a.etape == .rendu ? 1 : 0, large: (deux ? 236 : 212) * u)
                // le nom et son bouton ensemble, au milieu
                VStack(alignment: .leading, spacing: 14 * u) {
                    TitreDirect(a: a)
                    BoutonsDirect(g: g, s: s)
                }
                .frame(width: 174 * u, height: 134 * u, alignment: .leading)
                .padding(.leading, x)
                .padding(.top, 18 * u)
            }
        }
        .frame(height: 150)
        .background(Geste.teinte(a.k).fond)
    }
}

/// L'île ouverte (appui long) : leur scène dans une fenêtre de sa couleur, comme le widget (posés sur le noir de l'île, les
/// cheveux noirs et les pulls sombres disparaissaient), et le bouton pour le rendre.
struct IleGeste: View {
    let g: GesteDirect
    let s: GesteDirect.ContentState

    private static let haut: CGFloat = 102

    /// Chaque scène à sa taille : le nuage, la pancarte et la lettre montent plus haut que deux personnages enlacés.
    private static func place(_ k: String) -> (e: CGFloat, bas: CGFloat) {
        switch k {
        case "calin", "bisou": return (0.9, haut)
        case "coeur": return (0.82, haut)
        case "mot": return (0.86, haut)
        default: return (0.83, haut)
        }
    }

    var body: some View {
        let a = g.attention(s)
        let p = Self.place(a.k)
        HStack(spacing: 12) {
            SceneGeste(s: a, cx: 78, bas: p.bas, e: p.e, battement: a.etape == .rendu ? 1 : 0, lignes: 2, sceau: false, large: 156)
                .frame(width: 156, height: Self.haut)
                .background(Geste.teinte(a.k).fond)
                .clipShape(RoundedRectangle(cornerRadius: 30, style: .continuous))
            VStack(alignment: .leading, spacing: 12) {
                TitreDirect(a: a, ile: true)
                BoutonsDirect(g: g, s: s, ile: true)
            }
            .frame(height: Self.haut)
        }
    }
}

/// L'activité en direct d'un geste reçu. Toucher : les attentions reçues, dans l'appli.
struct GesteEnDirect: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: GesteDirect.self) { c in
            VueGesteVerrou(g: c.attributes, s: c.state)
                .environment(\.chez, Chez(id: c.attributes.chez))
                .activityBackgroundTint(Rdv.dessous)
                .activitySystemActionForegroundColor(.white)
                .widgetURL(Partage.lien("recus/\(c.attributes.id)", chez: c.attributes.chez))
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.bottom) {
                    IleGeste(g: c.attributes, s: c.state).environment(\.chez, Chez(id: c.attributes.chez))
                }
            } compactLeading: {
                // (son anneau tient dans les 25 points : dehors, l'appareil photo le coupait)
                TeteDirect(m: EnDirect.membre(c.attributes.de, c.attributes.nom), taille: 23, bord: Geste.teinte(c.state.k).bas, epais: 1.8).frame(width: 25, height: 25)
            } compactTrailing: {
                Art("geste-\(c.state.rendu ?? c.state.k)").frame(width: 25, height: 25)
            } minimal: {
                Art("geste-\(c.state.rendu ?? c.state.k)").frame(width: 22, height: 22)
            }
            .keylineTint(Geste.teinte(c.state.k).bas)
            .widgetURL(Partage.lien("recus/\(c.attributes.id)", chez: c.attributes.chez))
        }
    }
}
