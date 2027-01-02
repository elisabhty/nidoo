import AppIntents
import SwiftUI
import WidgetKit
import UIKit

// Les widgets pour s'organiser : les prochaines dates, ce qu'il reste à faire, le sondage du moment, les repas de la semaine.

/// Prochaines dates : le compte à rebours, sur l'écran d'accueil comme sur l'écran verrouillé.
struct VueDates: View {
    let e: Entree
    let f: WidgetFamily
    @Environment(\.chez) private var chez
    @Environment(\.widgetContentMargins) private var marges
    private let niveauViolet: Double = 121

    var body: some View {
        if let etat = e.etat {
            Group {
                if let d = etat.datesAVenir(e.date).first {
                    switch f {
                    // le jour d'abord : au bout, un titre long le cachait (« Visite de l’appartement · de… »)
                    case .accessoryInline: Text(verbatim: Langue.tr(compteCourt(d)) + " · " + d.t)
                    case .accessoryCircular: cercle(d)
                    case .accessoryRectangular: rectangle(d)
                    case .systemMedium:
                        if etat.datesAVenir(e.date).count > 1 { moyen(etat, d) } else { seule(d) }
                    default: GeometryReader { c in petit(d, taille: c.size) }
                    }
                } else {
                    rien
                }
            }
            .fond(f) {
                if f == .systemSmall, etat.datesAVenir(e.date).first != nil {
                    ZStack {
                        Theme.degrade(0xFDFBFF, 0xF3EDFF)
                        GeometryReader { cadre in
                            VaguesNidoo(y: niveauViolet, u: cadre.size.height / 170)
                        }
                    }
                } else {
                    Opaline()
                }
            }
            // toucher : la fiche de cet événement dans l'agenda (Elisa, 21 novembre : « ça nous emmène que rien ») ; le
            // petit, le jour même, fait ce que dit son bouton (tout le petit widget est un seul bouton)
            .ouvre(cheminPrincipal(etat))
        } else {
            VueVide(e: e, f: f, titre: "Prochaines dates", destination: "agenda")
        }
    }

    private func jours(_ d: Etat.Jour) -> Int { max(0, Temps.dans(d.j, depuis: e.date)) }
    /// « Auj. », « Demain », « J-3 »
    private func compteCourt(_ d: Etat.Jour) -> String { jours(d) == 0 ? "Auj." : jours(d) == 1 ? "Demain" : "J-\(jours(d))" }

    // ── « Rejoindre », « Y aller » (Elisa, 18 déc. : « pouvoir la rejoindre via le widget quand c'est renseigné, ou le
    // lieu ») : le jour même, un bouton pour ce qu'on va faire. Il ouvre NIDOO sur la fiche de l'événement, qui lance
    // la visio (Zoom, Meet, Teams…) ou propose l'itinéraire ; un widget ne peut pas ouvrir une autre appli lui-même.

    enum Geste {
        case rejoindre, aller
        var titre: String { self == .rejoindre ? "Rejoindre" : "Y aller" }
        var icone: String { self == .rejoindre ? "video.fill" : "arrow.triangle.turn.up.right.diamond.fill" }
        var chemin: String { self == .rejoindre ? "rejoindre" : "y-aller" }
    }

    /// Le geste de cette date : aujourd'hui, pas encore fini (3 h après son heure), avec une visio ou un endroit.
    private func geste(_ d: Etat.Jour) -> Geste? {
        guard jours(d) == 0, !finie(d) else { return nil }
        if let v = d.v, !v.isEmpty { return .rejoindre }
        if d.ya == true { return .aller }
        return nil
    }

    private func finie(_ d: Etat.Jour) -> Bool { d.fini.map { e.date >= $0 } ?? false }

    private func cheminPrincipal(_ etat: Etat) -> String {
        guard let d = etat.datesAVenir(e.date).first else { return "agenda" }
        if f == .systemSmall, let g = geste(d) { return "agenda/\(d.id)/\(g.chemin)" }
        return "agenda/\(d.id)"
    }

    /// Le bouton : violet, comme tout ce qui se touche dans NIDOO.
    private func bouton(_ g: Geste) -> some View {
        HStack(spacing: 5) {
            Image(systemName: g.icone).font(.system(size: 11.5, weight: .bold))
            Text(g.titre).font(rond(13)).lineLimit(1).minimumScaleFactor(0.8)
        }
        .foregroundStyle(.white)
        .frame(maxWidth: .infinity)
        .padding(.vertical, 7)
        .background(Capsule().fill(Theme.violetFonce).shadow(color: Theme.violetFonce.opacity(0.28), radius: 3, y: 1.5))
    }

    private func quand(_ d: Etat.Jour) -> String {
        var texte = Temps.jourCourt(jours(d) == 0 && d.j != d.f ? d.f : d.j)
        if jours(d) == 0, d.j != d.f { texte = "jusqu’au " + texte }
        if let h = d.h { texte += " · " + Temps.heureDe(h) }
        return texte
    }

    private var jourLibre: String {
        let jour = "aujourd’hui"
        return Langue.tr("Rien de prévu \(jour).")
    }

    @ViewBuilder
    private var rien: some View {
        switch f {
        case .accessoryInline: Text(verbatim: jourLibre)
        case .accessoryCircular:
            ZStack {
                DisqueVerrou()
                Image(systemName: "calendar").font(.system(size: 22, weight: .semibold))
            }
        case .accessoryRectangular:
            VStack(alignment: .leading) {
                Text(verbatim: jourLibre).font(.headline).lineLimit(2).minimumScaleFactor(0.8)
                Text("Ajoute une date dans NIDOO").font(.caption)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            VStack(spacing: 6) {
                Art("picto-agenda").frame(width: 52, height: 52)
                Text(verbatim: jourLibre).font(rond(15)).foregroundStyle(Theme.texte).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.8)
                Text("Ajoute une date dans NIDOO").font(rond(11.5, .medium)).foregroundStyle(Theme.texteDoux).multilineTextAlignment(.center)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }

    /// Le compte à rebours, dans un rond de verre à part du reste (Elisa, 25 déc. : « comme un rond, glace, pour bien le faire
    /// démarquer ») : un grand chiffre, ou « auj. » le jour même.
    private func compte(_ d: Etat.Jour, rond cote: CGFloat) -> some View {
        let n = jours(d)
        // (trois chiffres : un peu plus petits, ils restent loin du bord)
        let taille = cote * (n > 99 ? 0.36 : n == 0 ? 0.33 : 0.46)
        return VStack(spacing: n == 0 ? -1 : -cote * 0.055) {
            if n == 0 {
                Text("C’est").font(rond(cote * 0.18, .semibold)).foregroundStyle(Theme.texteDoux)
                Text("auj.").font(rond(taille, .heavy)).foregroundStyle(Theme.texteViolet)
            } else {
                Text("\(n)").font(rond(taille, .heavy)).foregroundStyle(Theme.texteViolet).contentTransition(.numericText())
                Text(n == 1 ? "jour" : "jours").font(rond(cote * 0.18, .bold)).foregroundStyle(Theme.texteDoux)
            }
        }
        .lineLimit(1)
        .frame(width: cote, height: cote)
        .verre()
        .overlay {
            // Le dernier mois, le cercle se remplit à mesure que le jour approche.
            if n < 30 {
                Circle().trim(from: 0, to: CGFloat(30 - n) / 30)
                    .stroke(Theme.texteViolet, style: StrokeStyle(lineWidth: 2, lineCap: .round))
                    .rotationEffect(.degrees(-90)).accessibilityHidden(true)
            }
        }
    }

    /// Le petit format garde le titre en haut et le jour dans les vagues.
    private func petit(_ d: Etat.Jour, taille: CGSize) -> some View {
        let n = jours(d)
        let u = min(1.1, min(taille.width, taille.height) / 138)
        let action = geste(d)
        let compact = chez.fiche != nil || d.t.count > 14
        // La vague est dessinée sur tout le fond. Le texte, lui, est dans les marges du widget.
        let bas: CGFloat = Contexte.galerie ? 16 : marges.bottom
        let haut: CGFloat = Contexte.galerie ? 16 : marges.top
        let violet = (taille.height + haut + bas) * (170 - CGFloat(niveauViolet)) / 170
        let hauteurPied = 27 * u
        return VStack(alignment: .leading, spacing: 0) {
            VStack(alignment: .leading, spacing: 2 * u) {
                if chez.fiche != nil { MarqueMaison(.nue, 10 * u) }
                Text(verbatim: d.t).font(rond((compact ? 14 : 16) * u))
                    .foregroundStyle(Theme.texte).lineLimit(2).minimumScaleFactor(0.75)
                if n > 0 {
                    HStack(alignment: .firstTextBaseline, spacing: 5 * u) {
                        Text(verbatim: String(n)).font(rond((compact ? 29 : 40) * u, .heavy))
                            .contentTransition(.numericText())
                        Text(n == 1 ? "jour" : "jours").font(rond(16 * u, .bold))
                    }
                    .foregroundStyle(Theme.texte).lineLimit(1).minimumScaleFactor(0.7)
                } else {
                    Text("Aujourd’hui").font(rond(22 * u, .heavy)).foregroundStyle(Theme.texte)
                        .lineLimit(1).minimumScaleFactor(0.65)
                }
                if n > 0 || action != nil {
                    Text(quand(d)).font(rond(12 * u, .semibold)).foregroundStyle(Theme.texteDoux)
                        .lineLimit(1).minimumScaleFactor(0.72)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .padding(.bottom, 14 * u)
            HStack(spacing: 4 * u) {
                if let action { Image(systemName: action.icone).font(.system(size: 12 * u, weight: .bold)) }
                Text(verbatim: action.map { Langue.tr($0.titre) } ?? (n > 0 ? jourLibre : Langue.tr(quand(d))))
                    .font(rond((n > 0 ? 12 : 14) * u)).lineLimit(2).minimumScaleFactor(0.72)
                    .multilineTextAlignment(.center)
            }
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity)
            .frame(height: hauteurPied, alignment: .center)
            .offset(y: bas + hauteurPied / 2 - violet / 2)
        }
        .frame(width: taille.width, height: taille.height)
    }

    /// La première date du format moyen, à côté des autres rendez-vous.
    private func premiere(_ d: Etat.Jour) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            if chez.fiche != nil { MarqueMaison(.nue, 11) }
            Text(verbatim: d.t).font(rond(15)).foregroundStyle(Theme.texte)
                .lineLimit(2).minimumScaleFactor(0.75)
            Text(Temps.dansTexte(jours(d))).font(rond(18, .heavy))
                .foregroundStyle(Theme.texteViolet).lineLimit(1).minimumScaleFactor(0.65)
            Text(quand(d)).font(rond(11.5, .semibold)).foregroundStyle(Theme.texteDoux)
                .lineLimit(1).minimumScaleFactor(0.75)
            if let g = geste(d) {
                Vers("agenda/\(d.id)/\(g.chemin)") { bouton(g) }
            } else if jours(d) > 0 {
                libre
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private var libre: some View {
        Text(verbatim: jourLibre).font(rond(11.5, .semibold)).foregroundStyle(Theme.texteDoux)
            .lineLimit(2).minimumScaleFactor(0.8).padding(.top, 3)
    }

    /// Une seule date à venir : elle prend tout le widget.
    private func seule(_ d: Etat.Jour) -> some View {
        HStack(spacing: 14) {
            Art(d.k == "anniversaire" ? "mochi-anniversaire" : "picto-agenda").frame(width: 70, height: 70)
            VStack(alignment: .leading, spacing: 3) {
                MarqueMaison().padding(.leading, -4)
                Text(verbatim: d.t).font(rond(19)).foregroundStyle(Theme.texte).lineLimit(2).minimumScaleFactor(0.75)
                Text(quand(d)).font(rond(13, .semibold)).foregroundStyle(Theme.texteDoux).lineLimit(1).minimumScaleFactor(0.8)
                if let g = geste(d) {
                    Vers("agenda/\(d.id)/\(g.chemin)") { bouton(g) }.padding(.top, 6)
                } else if jours(d) > 0 {
                    libre
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            compte(d, rond: 78)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private func moyen(_ etat: Etat, _ d: Etat.Jour) -> some View {
        HStack(spacing: 12) {
            premiere(d).frame(width: 126)
            VStack(spacing: 6) {
                let suite = Array(etat.datesAVenir(e.date).dropFirst().prefix(3))
                ForEach(suite) { s in
                    let action = geste(s)
                    let hauteur: CGFloat = suite.count == 1 ? 74 : suite.count == 2 ? 56 : 38
                    HStack(spacing: 0) {
                        Vers("agenda/\(s.id)") {
                            HStack(spacing: 8) {
                                VStack(spacing: -2) {
                                    Text(Temps.numero(s.j)).font(rond(15)).foregroundStyle(Theme.violetFonce)
                                    Text(Temps.mois(s.j)).font(rond(9, .semibold)).foregroundStyle(Theme.brume)
                                }
                                .frame(width: 30)
                                // (un titre qui ne tient pas sur une ligne en prend deux ; à trois dates, à la place de « dans 5 jours » :
                                // le jour est déjà écrit à gauche)
                                ViewThatFits(in: .horizontal) {
                                    VStack(alignment: .leading, spacing: 0) {
                                        Text(verbatim: s.t).font(rond(12.5, .semibold)).foregroundStyle(Theme.encre).lineLimit(1)
                                        dans(s)
                                    }
                                    VStack(alignment: .leading, spacing: 0) {
                                        Text(verbatim: s.t).font(rond(suite.count == 3 ? 11.5 : 12.5, .semibold)).foregroundStyle(Theme.encre).lineLimit(suite.count == 1 ? 3 : 2).minimumScaleFactor(0.75)
                                        if suite.count < 3 { dans(s) }
                                    }
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                            }
                            .padding(.leading, 7)
                            .padding(.trailing, action == nil ? 7 : 4)
                            .padding(.vertical, 4)
                            .frame(minHeight: hauteur)
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        // une autre réunion, un autre rendez-vous aujourd'hui : son petit bouton rond
                        if let g = action {
                            Vers("agenda/\(s.id)/\(g.chemin)") {
                                Image(systemName: g.icone)
                                    .font(.system(size: 10.5, weight: .bold))
                                    .foregroundStyle(.white)
                                    .frame(width: 24, height: 24)
                                    .background(Circle().fill(Theme.violetFonce))
                                    .padding(.leading, 4)
                                    .padding(.trailing, 7)
                                    .frame(minHeight: hauteur)
                                    .contentShape(Rectangle())
                            }
                            .accessibilityLabel(g.titre)
                        }
                    }
                    .socle(RoundedRectangle(cornerRadius: 12, style: .continuous), .white.opacity(0.85))
                    .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(Color(hex: 0x967AEB, opacite: 0.14), lineWidth: 1))
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }

    /// « dans 5 jours », sous le titre des dates qui suivent.
    private func dans(_ d: Etat.Jour) -> some View {
        Text(Temps.dansTexte(max(0, Temps.dans(d.j, depuis: e.date)))).font(rond(10.5, .medium)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.8)
    }

    /// Le rond de l'écran verrouillé : de quoi il s'agit (l'icône et le nom), et quand (« Demain », « J-5 »).
    private func cercle(_ d: Etat.Jour) -> some View {
        let n = jours(d)
        return ZStack {
            DisqueVerrou()
            VStack(spacing: 0) {
                Image(systemName: Self.icone(d.k)).font(.system(size: 12, weight: .bold))
                Text(compteCourt(d))
                    .font(.system(size: n == 1 ? 13 : 17, weight: .bold, design: .rounded))
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                Text(Self.enBref(Self.nomCourt(d)))
                    .font(.system(size: 8.5, weight: .semibold, design: .rounded))
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                    .opacity(0.85)
            }
            .padding(.horizontal, 7)
        }
    }

    /// Un anniversaire : le prénom suffit (le gâteau dit déjà que c'est un anniversaire).
    static func nomCourt(_ d: Etat.Jour) -> String {
        guard d.k == "anniversaire" else { return d.t }
        for p in ["Anniversaire de ", "Anniversaire d’", "Anniversaire d'"] where d.t.hasPrefix(p) {
            return String(d.t.dropFirst(p.count))
        }
        return d.t
    }

    /// Les premiers mots qui tiennent dans le rond (« Orthodontiste », « Spectacle », « Vol pour Paris ») : le titre entier
    /// y devenait illisible.
    static func enBref(_ titre: String) -> String {
        if titre.count <= 14 { return titre }
        var mots: [Substring] = []
        for m in titre.split(separator: " ") {
            if !mots.isEmpty, (mots + [m]).joined(separator: " ").count > 14 { break }
            mots.append(m)
        }
        let vides: Set<String> = ["de", "du", "des", "la", "le", "les", "à", "au", "aux", "avec", "pour", "chez", "et", "en", "un", "une"]
        while mots.count > 1, let dernier = mots.last, vides.contains(dernier.lowercased()) { mots.removeLast() }
        return mots.joined(separator: " ")
    }

    static func icone(_ k: String) -> String {
        switch k {
        case "anniversaire": return "birthday.cake.fill"
        case "rdv": return "mappin.and.ellipse"
        case "repas": return "fork.knife"
        case "vacances": return "suitcase.fill"
        case "ecole": return "book.fill"
        case "fete": return "party.popper.fill"
        case "sortie": return "ticket.fill"
        default: return "calendar"
        }
    }

    private func rectangle(_ d: Etat.Jour) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            // le titre sur deux lignes : sur une seule, « Orthodontiste de… », et la date se disait deux fois dessous
            Text(verbatim: d.t)
                .font(.system(size: 14, weight: .bold, design: .rounded))
                .lineLimit(2)
                .minimumScaleFactor(0.85)
                .fixedSize(horizontal: false, vertical: true)
            Label(Langue.tr(jours(d) <= 1 ? [Temps.dansTexte(jours(d)), d.h.map(Temps.heureDe)].compactMap { $0 }.joined(separator: " · ") : quand(d)), systemImage: Self.icone(d.k))
                .font(.system(size: 12.5, weight: .semibold, design: .rounded))
                .lineLimit(1)
                .minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Une case à cocher ronde ; cochée, la ligne se raye tout de suite (avant même la réponse du serveur).
struct CaseACocher: ToggleStyle {
    var compacte = false

    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: compacte ? 5 : 8) {
            Image(systemName: configuration.isOn ? "checkmark.circle.fill" : "circle")
                .font(.system(size: compacte ? 16 : 19, weight: .semibold))
                .foregroundStyle(configuration.isOn ? Theme.vert : Theme.violet.opacity(compacte ? 0.85 : 0.6))
            configuration.label
                .strikethrough(configuration.isOn)
                .opacity(configuration.isOn ? 0.45 : 1)
        }
    }
}

/// ‹ › : la page d'avant, celle d'après. Au bout, la flèche pâlit et ne répond plus ; à deux pages, une seule flèche, toujours sous le
/// même doigt.
struct FlechesPage: View {
    let cle: String
    let page: Int
    let pages: Int

    var body: some View {
        HStack(spacing: 3) {
            if pages > 2 || page > 0 { fleche("chevron.left", vers: page - 1, "Page précédente") }
            Text(verbatim: "\(page + 1)/\(pages)").font(rond(10.5, .bold)).monospacedDigit().foregroundStyle(Theme.encre).fixedSize()
            if pages > 2 || page == 0 { fleche("chevron.right", vers: page + 1, "Page suivante") }
        }
    }

    private func fleche(_ symbole: String, vers p: Int, _ dit: LocalizedStringKey) -> some View {
        let va = p >= 0 && p < pages
        return BoutonChez(intent: TournerPage(cle: cle, page: p)) {
            Image(systemName: symbole)
                .font(.system(size: 11, weight: .heavy))
                .foregroundStyle(Theme.violetFonce)
                .frame(width: 25, height: 25)
                .socle(Circle(), .white.opacity(0.8))
                // (le doigt est plus large que le rond)
                .padding(EdgeInsets(top: 10, leading: 3.5, bottom: 6, trailing: 3.5)).contentShape(Rectangle())
                .padding(EdgeInsets(top: -10, leading: -3.5, bottom: -6, trailing: -3.5))
                .opacity(va ? 1 : 0.4)
        }
        .buttonStyle(.plain)
        .disabled(!va)
        // (une rangée de 20 de haut : le rond dépasse un peu, il ne la grandit pas)
        .padding(.vertical, -2.5)
        .accessibilityLabel(Text(dit))
    }
}

private extension View {
    /// La page suivante arrive de la droite, celle d'avant de la gauche.
    func pageQuiGlisse(_ page: Int, _ local: Local) -> some View {
        id(page).transition(.push(from: local.avance == false ? .leading : .trailing))
    }
}

/// À faire : la liste de la maison, à cocher sans ouvrir l'appli.
struct VueAFaire: View {
    @Environment(\.chez) private var chez
    let e: Entree
    let f: WidgetFamily

    private var titre: String { e.liste == "courses" ? "À acheter" : e.liste == "tout" ? "À faire et à acheter" : "À faire" }

    var body: some View {
        if let etat = e.etat {
            let choses = etat.choses(e.liste)
            if e.discret || f.surEcranVerrouille {
                resume(choses.count)
            } else if e.liste == "tout", f == .systemMedium, !choses.isEmpty {
                mixte(etat, choses)
                    .bandeau(e)
                    .privacySensitive()
                    .fond(f) { fond }
                    .ouvre(chemin)
            } else {
                liste(etat, choses)
            }
        } else {
            VueVide(e: e, f: f, titre: titre, destination: chemin)
        }
    }

    private var fond: LinearGradient {
        switch e.nuance {
        case .menthe: return Theme.menthe
        case .lavande: return Theme.lavande
        case .aurore: return Theme.aurore
        case .miel: return Theme.miel
        }
    }

    private var chemin: String {
        e.liste == "courses" ? "courses" : e.liste == "tout" ? "organiser" : "afaire"
    }

    private func resume(_ n: Int) -> some View {
        let symbole = n == 0 ? "checkmark.seal.fill" : e.liste == "courses" ? "cart.fill" : "checklist"
        return HStack(spacing: 8) {
            Image(systemName: symbole).font(f.surEcranVerrouille ? .title3 : .largeTitle)
            VStack(alignment: .leading, spacing: 0) {
                Text(titre).font(.system(size: 14, weight: .bold, design: .rounded)).lineLimit(chez.fiche == nil ? 2 : 1).minimumScaleFactor(0.82)
                if let m = chez.fiche { Text(verbatim: m.n).font(.caption).lineLimit(1).minimumScaleFactor(0.8) }
            }
            Spacer(minLength: 0)
            Text(verbatim: String(n)).font(rond(21, .heavy)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.65)
                .padding(.horizontal, 7).background(Capsule().fill(.primary.opacity(0.14))).contentTransition(.numericText())
        }
        .foregroundStyle(f.surEcranVerrouille ? Color.primary : Theme.encre)
        .accessibilityElement(children: .combine)
        .privacySensitive()
        .fond(f) { fond }
        .ouvre(chemin)
    }

    /// Les deux listes gardent chacune leur colonne. Une page ne peut jamais déplacer les courses sous « À faire ».
    private func mixte(_ etat: Etat, _ choses: [Etat.Chose]) -> some View {
        let taches = choses.filter { $0.k != "course" }
        let courses = choses.filter { $0.k == "course" }
        let place = 2
        let pages = max(1, max((taches.count + place - 1) / place, (courses.count + place - 1) / place))
        let cle = "liste-\(e.liste)"
        let page = e.local.page(cle, sur: pages, e.date)
        let gauche = Array(taches.dropFirst(page * place).prefix(place))
        let droite = Array(courses.dropFirst(page * place).prefix(place))
        let fait = e.local.vientDeCocher(e.liste, e.date)
        return VStack(spacing: 5) {
            HStack(spacing: 8) {
                colonne(etat, gauche, total: taches.count, courses: false)
                colonne(etat, droite, total: courses.count, courses: true)
            }
            .pageQuiGlisse(page, e.local)
            if pages > 1 || chez.fiche != nil || fait {
                HStack(spacing: 4) {
                    MarqueMaison(.nue, 11)
                    if pages > 1 {
                        HStack(spacing: 0) {
                            tourner(cle, page - 1, pages, retour: true)
                            Text(verbatim: "\(page + 1) / \(pages)").font(rond(11.5)).monospacedDigit()
                                .foregroundStyle(Theme.encre).fixedSize()
                            tourner(cle, page + 1, pages, retour: false)
                        }
                        .socle(Capsule(), .white.opacity(0.74))
                    }
                    if fait {
                        Label(Langue.tr("Fait"), systemImage: "checkmark.circle.fill")
                            .font(rond(11)).foregroundStyle(Theme.encre).lineLimit(1)
                    }
                }
            }
        }
        .padding(.horizontal, -5).padding(.vertical, -6)
    }

    private func tourner(_ cle: String, _ numero: Int, _ pages: Int, retour: Bool) -> some View {
        let actif = (0..<pages).contains(numero)
        return BoutonChez(intent: TournerPage(cle: cle, page: numero)) {
            Image(systemName: retour ? "chevron.left" : "chevron.right")
                .font(.system(size: 12, weight: .bold)).foregroundStyle(Theme.violetFonce)
                .frame(width: 36, height: 25).contentShape(Rectangle()).opacity(actif ? 1 : 0.28)
        }
        .buttonStyle(.plain).disabled(!actif)
        .accessibilityLabel(retour ? "Page précédente" : "Page suivante")
    }

    private func enteteMixte(_ courses: Bool, _ total: Int) -> some View {
        HStack(spacing: 4) {
            Art(courses ? "picto-courses" : "picto-missions").frame(width: 19, height: 19)
            Text(courses ? "Courses" : "À faire").font(rond(14.5, .heavy))
                .foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
            Spacer(minLength: 0)
            Text(verbatim: String(total)).font(rond(11.5))
                .foregroundStyle(courses ? Color(hex: 0x883D1D) : Theme.violetFonce)
                .padding(.horizontal, 6).frame(minWidth: 20, minHeight: 20)
                .background(Capsule().fill(Color(hex: courses ? 0xFFDDC9 : 0xEBDFFF)))
                .contentTransition(.numericText()).invalidatableContent()
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
    }

    private func colonne(_ etat: Etat, _ lignes: [Etat.Chose], total: Int, courses: Bool) -> some View {
        VStack(spacing: 2) {
            Vers(courses ? "courses" : "afaire") { enteteMixte(courses, total).contentShape(Rectangle()) }.buttonStyle(.plain)
            if lignes.isEmpty {
                // Jusqu'au bout, chaque catégorie garde sa place, son total et son propre accès.
                if total == 0 {
                    Text(courses ? "Rien à acheter" : "Tout est fait !")
                        .font(rond(11, .semibold)).foregroundStyle(Theme.brume)
                        .lineLimit(2).minimumScaleFactor(0.8).multilineTextAlignment(.center)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    Vers(courses ? "courses" : "afaire") {
                        Label(Langue.tr("Tout voir"), systemImage: "arrow.up.right")
                            .font(rond(11, .semibold)).foregroundStyle(Theme.violetFonce)
                            .lineLimit(1).minimumScaleFactor(0.8)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .contentShape(Rectangle())
                    }.buttonStyle(.plain)
                }
            } else {
                ForEach(lignes) { c in
                    if c.id != lignes.first?.id { Divider().padding(.leading, 22) }
                    ligneMixte(etat, c, court: true).frame(maxHeight: .infinity)
                }
            }
        }
        .padding(.horizontal, 9).padding(.vertical, 6)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .socle(RoundedRectangle(cornerRadius: 17, style: .continuous), .white.opacity(0.65))
    }

    private func ligneMixte(_ etat: Etat, _ c: Etat.Chose, court: Bool) -> some View {
        BasculeChez(isOn: false, intent: CocherTache(id: c.id)) {
            HStack(spacing: 4) {
                Text(verbatim: c.t).font(rond(13, .semibold)).foregroundStyle(Theme.encre)
                    .lineLimit(court ? 2 : 1).minimumScaleFactor(0.8)
                    .multilineTextAlignment(.leading)
                Spacer(minLength: 0)
                SigneChose(etat: etat, c: c, taille: 15)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .contentShape(Rectangle())
        }
        .toggleStyle(CaseACocher(compacte: true))
    }

    @ViewBuilder private func liste(_ etat: Etat, _ choses: [Etat.Chose]) -> some View {
        // trop de choses (18 tâches, par exemple) : quatre par page, et deux flèches (Elisa, 28 déc. : « passer la page s'il y a
        // plus de cases à cocher ») ; avant, il fallait ouvrir Nidoo pour voir les autres
        let place = f == .systemLarge ? 10 : 4
        let pages = max(1, (choses.count + place - 1) / place), cle = "liste-\(e.liste)"
        let page = e.local.page(cle, sur: pages, e.date)
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 6) {
                Art(e.liste == "courses" ? "picto-courses" : "picto-missions").frame(width: 20, height: 20)
                Text(titre).font(Txt.titre(f)).foregroundStyle(Theme.encre).lineLimit(1).layoutPriority(1)
                MarqueMaison()
                Spacer(minLength: 0)
                if e.local.vientDeCocher(e.liste, e.date) {
                    Label(Langue.tr("Fait"), systemImage: "checkmark.circle.fill")
                        .font(rond(12)).foregroundStyle(Theme.encre).lineLimit(1)
                        .padding(.horizontal, 7).padding(.vertical, 2)
                        .background(Capsule().fill(Theme.vert.opacity(0.20)))
                }
                if !choses.isEmpty {
                    Text("\(choses.count)")
                        .font(rond(12))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 7)
                        .padding(.vertical, 1.5)
                        .background(Capsule().fill(Theme.violet))
                        .contentTransition(.numericText())
                        .invalidatableContent()
                }
                if pages > 1 { FlechesPage(cle: cle, page: page, pages: pages) }
            }
            .padding(.bottom, Esp.s)
            if choses.isEmpty {
                VStack(spacing: Esp.xs) {
                    Image(systemName: "checkmark.seal.fill").font(.system(size: 30)).foregroundStyle(Theme.vert)
                    Text(e.liste == "courses" ? "Rien à acheter" : e.liste == "tout" ? "Rien à faire ni à acheter" : "Tout est fait !")
                        .font(rond(14)).foregroundStyle(Theme.encre)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                // les lignes se répartissent dans la hauteur (4 à 12 points entre deux), au lieu d'un vide en bas
                let montrees = Array(choses.dropFirst(page * place).prefix(place))
                Group {
                    if montrees.count <= 2 {
                        // une ou deux seulement : chacune sur sa carte, et elles remplissent le widget
                        VStack(spacing: Esp.s) {
                            ForEach(montrees) { c in
                                ligne(etat, c)
                                    .padding(.horizontal, 12)
                                    .frame(maxHeight: montrees.count == 1 ? 86 : 50)
                                    .socle(RoundedRectangle(cornerRadius: 16, style: .continuous), .white.opacity(0.8))
                            }
                        }
                        .frame(maxHeight: .infinity)
                    } else {
                        VStack(alignment: .leading, spacing: 0) {
                            ForEach(Array(montrees.enumerated()), id: \.element.id) { i, c in
                                ligne(etat, c).ecartDessous(i == montrees.count - 1)
                            }
                            Spacer(minLength: 0)
                        }
                    }
                }
                .pageQuiGlisse(page, e.local)
            }
        }
        .bandeau(e)
        .privacySensitive()
        .fond(f) { fond }
        .ouvre(chemin)
    }

    private func ligne(_ etat: Etat, _ c: Etat.Chose) -> some View {
        HStack(spacing: 6) {
            BasculeChez(isOn: false, intent: CocherTache(id: c.id)) {
                Text(verbatim: c.t).font(Txt.ligne).foregroundStyle(Theme.encre).lineLimit(1)
            }
            .toggleStyle(CaseACocher())
            Spacer(minLength: 0)
            SigneChose(etat: etat, c: c)
        }
    }
}

/// Le sondage du moment : on vote d'un toucher, les barres bougent.
struct VueSondage: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            Group {
                if let s = etat.sondage { sondage(etat, s) } else { rien }
            }
            .bandeau(e)
            .privacySensitive()
            .fond(f) { Theme.lavande }
            .ouvre(etat.sondage.map { "fil/\($0.id)" } ?? "fil")
        } else {
            VueVide(e: e, f: f, titre: "Sondage", destination: "fil")
        }
    }

    private var rien: some View {
        VStack(spacing: 5) {
            Art("picto-bulle").frame(width: 46, height: 46)
            Text("Pas de sondage en ce moment").font(rond(14)).foregroundStyle(Theme.encre)
            Text("Lance-en un dans le fil de la famille").font(rond(11.5, .medium)).foregroundStyle(Theme.brume)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private func sondage(_ etat: Etat, _ s: Etat.Sondage) -> some View {
        // en moyen, jusqu'à 4 choix tiennent, en grand jusqu'à 6 (même sur le plus petit iPhone) ; au-delà, des pages de même
        // longueur, 3 et 2 plutôt que 4 et 1, et deux flèches (Elisa, 28 déc.)
        let grand = f == .systemLarge, n = s.choix.count
        let pages = max(1, (n + (grand ? 5 : 3)) / (grand ? 6 : 4)), place = max(1, (n + pages - 1) / pages)
        let cle = "sondage-\(grand ? "grand" : "moyen")-\(s.id)", page = e.local.page(cle, sur: pages, e.date)
        let montres = Array(Array(s.choix.enumerated()).dropFirst(page * place).prefix(place))
        let serre = !grand && place >= 4
        let total = max(1, s.personnes)
        // peu de choix : des barres plus hautes (en grand, à trois, la moitié du widget restait vide ; Elisa, 25 déc.)
        // (en moyen, elles prennent la hauteur qu'il y a, d'un petit iPhone à un grand)
        let hauts: ClosedRange<CGFloat> = serre ? 18...24 : montres.count <= 2 ? 32...46 : 20...31
        let haut: CGFloat = !grand ? hauts.upperBound : place <= 3 ? 74 : place == 4 ? 52 : place == 5 ? 42 : 36
        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 7) {
                Pastille(m: etat.membre(s.de), taille: grand ? 34 : serre ? 20 : 24, humeur: false)
                Text(verbatim: s.q?.isEmpty == false ? (s.q ?? "") : Langue.tr("Sondage")).font(rond(grand ? 17 : 14)).foregroundStyle(Theme.encre).lineLimit(grand ? 2 : 1).layoutPriority(1).minimumScaleFactor(0.8)
                Spacer(minLength: 0)
                MarqueMaison()
                if pages > 1 { FlechesPage(cle: cle, page: page, pages: pages) }
            }
            .padding(.bottom, Esp.s)
            // les choix se répartissent dans la hauteur (avant : serrés en haut, un vide en bas)
            VStack(alignment: .leading, spacing: grand ? 0 : serre ? 5 : 9) {
                ForEach(montres, id: \.offset) { i, choix in
                    barre(etat, s, i, choix, total: total, grand: grand, serre: serre, haut: haut)
                        .frame(minHeight: grand ? haut : hauts.lowerBound, maxHeight: haut)
                        .ecartDessous(!grand || i == montres.last?.offset, min: 5, max: montres.count <= 3 ? 26 : 14)
                }
            }
            .pageQuiGlisse(page, e.local)
            .layoutPriority(grand ? 0 : 1)
            Spacer(minLength: 0)
            if grand {
                let votes = s.personnes, miens = s.miennes.compactMap { s.choix[sur: $0] }
                HStack(spacing: 5) {
                    Image(systemName: miens.isEmpty ? "person.2.fill" : "checkmark.circle.fill")
                    Text(votes == 0 ? "Pas encore de vote : sois le premier" : s.plusieurs == true ? (votes == 1 ? "1 a répondu" : "\(votes) ont répondu") : votes == 1 ? "1 vote" : "\(votes) votes").lineLimit(1).layoutPriority(1)
                    Spacer(minLength: 0)
                    if !miens.isEmpty {
                        Text(verbatim: miens.joined(separator: ", ")).lineLimit(1).foregroundStyle(Theme.violetFonce)
                    }
                }
                .font(Txt.lien).foregroundStyle(Theme.brume).padding(.top, 5)
            }
        }
    }

    private func barre(_ etat: Etat, _ s: Etat.Sondage, _ i: Int, _ choix: String, total: Int, grand: Bool, serre: Bool, haut: CGFloat) -> some View {
        let voix = s.voix[sur: i] ?? 0
        let mienne = s.miennes.contains(i)
        let ids = (s.votants?[sur: i] ?? (mienne ? [etat.moi] : []))
        let personnes = ids.compactMap { etat.membre($0) }
        let part = CGFloat(voix) / CGFloat(total)
        let coin: CGFloat = haut > 45 ? (grand ? 17 : 14) : 11
        let taille: CGFloat = haut > 45 ? 17 : 14.5
        return BoutonChez(intent: Voter(id: s.id, c: i, v: !mienne || s.plusieurs != true)) {
            ZStack(alignment: .leading) {
                RoundedRectangle(cornerRadius: coin, style: .continuous).fill(Color.white.opacity(0.85))
                GeometryReader { g in
                    RoundedRectangle(cornerRadius: coin, style: .continuous)
                        .fill((mienne ? Theme.violet : Theme.violet.opacity(0.45)).opacity(0.38))
                        .frame(width: max(voix > 0 ? 22 : 0, g.size.width * part))
                }
                HStack(spacing: 5) {
                    if mienne { Image(systemName: s.plusieurs == true ? "checkmark.square.fill" : "checkmark.circle.fill").font(.system(size: 13)).foregroundStyle(Theme.violetFonce) }
                    Text(verbatim: choix).font(grand ? rond(taille, .semibold) : Txt.ligne).foregroundStyle(Theme.encre).lineLimit(serre || haut < 32 ? 1 : 2).minimumScaleFactor(0.8)
                    Spacer(minLength: 2)
                    // « Qui veut quoi ? » : on prépare, donc chaque tête compte, et un pourcentage n'aide pas (Elisa, 2 janv.)
                    portraitsVotants(personnes, taille: serre ? 15 : 18, max: s.plusieurs == true ? 6 : 3)
                    if s.plusieurs != true && (grand || !serre && choix.count <= 18 && personnes.isEmpty) && voix > 0 {
                        Text(Double(voix) / Double(total), format: .percent.precision(.fractionLength(0)))
                            .font(Txt.lien).foregroundStyle(Theme.brume).fixedSize()
                    }
                    Text("\(voix)").font(grand ? rond(taille) : rond(12, .heavy)).monospacedDigit().foregroundStyle(Theme.violetFonce)
                        .padding(.horizontal, 5).background(Capsule().fill(.white.opacity(0.74))).contentTransition(.numericText()).invalidatableContent()
                }
                .padding(.horizontal, grand ? (haut > 45 ? 16 : 12) : 10)
            }
            .overlay {
                if mienne {
                    RoundedRectangle(cornerRadius: coin, style: .continuous).strokeBorder(Theme.violetFonce, lineWidth: 1.5)
                }
            }
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(mienne ? .isSelected : [])
    }
    /// Même principe que le fil : `max` têtes au plus, puis un +N sans déplacer le compteur.
    @ViewBuilder private func portraitsVotants(_ personnes: [Etat.Membre], taille: CGFloat, max: Int = 3) -> some View {
        if !personnes.isEmpty {
            let visibles = Array(personnes.prefix(personnes.count > max ? max - 1 : max))
            let reste = personnes.count - visibles.count
            HStack(spacing: -3) {
                ForEach(visibles, id: \.id) { m in
                    Pastille(m: m, taille: taille, humeur: false)
                }
                if reste > 0 {
                    Text(verbatim: "+\(reste)").font(rond(9, .heavy))
                        .foregroundStyle(Theme.violetFonce)
                        .padding(.horizontal, 3).frame(minWidth: taille, minHeight: taille)
                        .background(Capsule().fill(.white))
                }
            }
            .fixedSize(horizontal: true, vertical: false)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: personnes.map(\.n).joined(separator: ", ")))
        }
    }

}

// ───────── L'activité en direct : le prochain rendez-vous (écran verrouillé et île dynamique) ─────────

// Réutiliser les images de l’app sans les dupliquer dans l’extension ni appeler le réseau.
// Le titre reçu ne sert jamais de chemin. Seul l’identifiant du catalogue embarqué est utilisé.
private enum PhotosRepas {
    static let dossier = Bundle.main.bundleURL.deletingLastPathComponent().deletingLastPathComponent()
        .appendingPathComponent("public/art/plats")
    static let catalogue: [String: String] = {
        guard Bundle.main.bundleURL.pathExtension == "appex",
              let data = try? Data(contentsOf: dossier.appendingPathComponent("widget.json")),
              let noms = try? JSONDecoder().decode([String: String].self, from: data) else { return [:] }
        return noms
    }()

    static func photo(_ plat: Etat.Plat?) -> UIImage? {
        guard let t = plat?.t, let id = catalogue[t],
              let data = try? Data(contentsOf: dossier.appendingPathComponent(id + ".webp")) else { return nil }
        return PhotoWidget.reduire(data, 96)
    }
}

/// Repas de la semaine (Elisa, 20 déc. : « un widget aussi courses / semaine des menus ») : la bande des sept jours,
/// les prochains repas prévus et, en grand, toute la semaine et les courses à cocher. Toucher : l'onglet Repas.
struct VueRepas: View {
    let e: Entree
    let f: WidgetFamily
    @Environment(\.chez) private var chez

    private var grand: Bool { f == .systemLarge }

    var body: some View {
        if let etat = e.etat {
            let plats = aVenir(etat)
            if f.surEcranVerrouille {
                prochainVerrou(plats)
            } else if f == .systemSmall {
                repasDuJour(plats)
            } else {
                contenu(etat, plats)
            }
        } else {
            VueVide(e: e, f: f, titre: f == .systemSmall ? "Repas du jour" : "Repas de la semaine", destination: "repas")
        }
    }

    private func aServir(_ plats: [Etat.Plat]) -> [Etat.Plat] {
        let heure = Calendar.nidoo.component(.hour, from: e.date)
        let auj = cleDe(e.date)
        return plats.filter { $0.j != auj || heure < (Etat.repasPasse[$0.r] ?? 24) }
    }

    /// Le petit format est le menu d'aujourd'hui, pas une prévision de demain :
    /// le midi et le soir restent visibles jusqu'à minuit, même après le repas.
    private func repasDuJour(_ plats: [Etat.Plat]) -> some View {
        let aujourdHui = cleDe(e.date)
        let duJour = plats.filter { $0.j == aujourdHui }
        let midi = duJour.filter { $0.r == "midi" }
        let soir = duJour.filter { $0.r == "soir" }
        let deux = !midi.isEmpty && !soir.isEmpty
        return VStack(alignment: .leading, spacing: 5) {
            HStack(spacing: 4) {
                Art("picto-repas").frame(width: 19, height: 19)
                Text("Repas du jour").font(Txt.titre(f)).foregroundStyle(Theme.encre)
                    .lineLimit(1).minimumScaleFactor(0.75)
                Spacer(minLength: 0)
                MarqueMaison(.dessin, 9)
            }
            if duJour.isEmpty {
                VStack(spacing: 5) {
                    Art("picto-repas").frame(width: 36, height: 36)
                    Text("Rien de prévu aujourd’hui").font(rond(12, .semibold)).foregroundStyle(Theme.brume)
                        .multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.8)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .padding(6)
                .socle(RoundedRectangle(cornerRadius: 13, style: .continuous), .white.opacity(0.85))
            } else {
                VStack(alignment: .leading, spacing: deux ? 3 : 5) {
                    if !midi.isEmpty { repasPetit(midi, midi: true, seul: !deux) }
                    if deux { Divider() }
                    if !soir.isEmpty { repasPetit(soir, midi: false, seul: !deux) }
                }
                .padding(.horizontal, 7).padding(.vertical, 5)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
                .socle(RoundedRectangle(cornerRadius: 13, style: .continuous), .white.opacity(0.85))
            }
        }
        .bandeau(e)
        .fond(f) { Theme.aurore }
        .ouvre("repas/\(aujourdHui)")
        .privacySensitive()
    }

    private func repasPetit(_ plats: [Etat.Plat], midi: Bool, seul: Bool) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            Label {
                Text(midi ? "Midi" : "Soir")
            } icon: {
                Image(systemName: midi ? "sun.max.fill" : "moon.fill")
            }
            .font(rond(10.5, .bold)).foregroundStyle(midi ? Color(hex: 0x98561E) : Theme.violetFonce)
            HStack(spacing: 5) {
                if seul, let photo = PhotosRepas.photo(plats.first) {
                    Image(uiImage: photo).resizable().scaledToFit()
                        .frame(width: 28, height: 28).accessibilityHidden(true)
                } else if seul, let emoji = plats.first?.e, !emoji.isEmpty {
                    Text(verbatim: emoji).font(.system(size: 23)).frame(width: 27).accessibilityHidden(true)
                }
                Text(verbatim: plats.map(nom).joined(separator: " · "))
                    .font(rond(seul ? 14 : 12, .semibold)).foregroundStyle(Theme.encre)
                    .lineLimit(seul ? 3 : 2).minimumScaleFactor(0.8)
                    .fixedSize(horizontal: false, vertical: true)
                    .layoutPriority(1)
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }

    private func prochainVerrou(_ plats: [Etat.Plat]) -> some View {
        let restants = aServir(plats)
        return VStack(alignment: .leading, spacing: 1) {
            if let p = restants.first {
                Label { Text(moment(p.j, p.r)) } icon: { Image(systemName: "fork.knife") }.font(.system(size: 12, weight: .semibold, design: .rounded)).opacity(0.86)
                Text(verbatim: restants.prefix { $0.j == p.j && $0.r == p.r }.map(nom).joined(separator: " · "))
                    .font(.system(size: 15, weight: .bold, design: .rounded)).lineLimit(2).minimumScaleFactor(0.82)
            } else {
                Text("Repas de la semaine").font(.headline)
                Text("Rien de prévu").font(.caption)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .privacySensitive()
        .fond(f) { Color.clear }
        .ouvre(restants.first.map { "repas/\($0.j)" } ?? "repas")
    }

    @ViewBuilder private func contenu(_ etat: Etat, _ plats: [Etat.Plat]) -> some View {
        VStack(alignment: .leading, spacing: Esp.s) {
            entete(etat, aServir(plats).first)
            bande(plats)
            if plats.isEmpty && grand && !etat.choses("courses").isEmpty {
                // rien au menu, mais des courses : elles restent là, à cocher
                rien.frame(maxHeight: 84)
                ViewThatFits(in: .vertical) {
                    courses(etat, 6)
                    courses(etat, 5)
                    courses(etat, 4)
                    courses(etat, 3)
                    courses(etat, 2)
                }
                .frame(maxHeight: .infinity, alignment: .top)
            } else if plats.isEmpty {
                rien
            } else if grand {
                // la semaine et les courses prennent ce qu'il y a de place : une semaine pleine (midi et soir
                // chaque jour) raccourcit d'abord les courses, puis le nombre de jours — rien ne sort du cadre
                // (les sept jours d'abord : avec de la place, on s'arrêtait au cinquième ; les 20 familles, 22 déc.)
                ViewThatFits(in: .vertical) {
                    dessous(etat, plats, jours: 7, courses: 5)
                    dessous(etat, plats, jours: 7, courses: 3)
                    dessous(etat, plats, jours: 7, courses: 2)
                    dessous(etat, plats, jours: 6, courses: 3)
                    dessous(etat, plats, jours: 6, courses: 2)
                    dessous(etat, plats, jours: 5, courses: 3)
                    dessous(etat, plats, jours: 5, courses: 2)
                    dessous(etat, plats, jours: 4, courses: 3)
                    dessous(etat, plats, jours: 4, courses: 2)
                    dessous(etat, plats, jours: 3, courses: 3)
                    dessous(etat, plats, jours: 3, courses: 2)
                    dessous(etat, plats, jours: 3, courses: 1)
                    dessous(etat, plats, jours: 2, courses: 1)
                    dessous(etat, plats, jours: 2, courses: 0)
                }
                .frame(maxHeight: .infinity, alignment: .top)
            } else {
                // les prochains repas dans une carte blanche qui occupe la place qui reste (comme en grand) :
                // autant de lignes qu'il en tient
                ViewThatFits(in: .vertical) {
                    prochains(plats, 3)
                    prochains(plats, 2)
                    prochains(plats, 1)
                }
                .frame(maxHeight: .infinity)
            }
        }
        .bandeau(e)
        .fond(f) { Theme.aurore }
        .ouvre(aServir(plats).first.map { "repas/\($0.j)" } ?? "repas")
        .privacySensitive()
    }

    // ───────── Les jours ─────────

    private static let cle: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    /// Aujourd'hui et les six jours suivants.
    private var jours: [Date] {
        let cal = Calendar.nidoo
        let auj = cal.startOfDay(for: e.date)
        return (0..<7).compactMap { cal.date(byAdding: .day, value: $0, to: auj) }
    }

    private func cleDe(_ d: Date) -> String { Self.cle.string(from: d) }

    /// Les plats d'aujourd'hui à dans six jours, dans l'ordre (le midi avant le soir).
    private func aVenir(_ etat: Etat) -> [Etat.Plat] {
        let du = cleDe(jours.first ?? e.date)
        let au = cleDe(jours.last ?? e.date)
        return (etat.menus ?? [])
            .filter { $0.j >= du && $0.j <= au }
            .sorted { ($0.j, $0.r == "midi" ? 0 : 1) < ($1.j, $1.r == "midi" ? 0 : 1) }
    }

    /// « Ce midi », « Ce soir », « Demain midi », « Mer. soir »
    private func moment(_ j: String, _ r: String) -> String {
        let n = Temps.dans(j, depuis: e.date)
        let quand = r == "midi" ? "midi" : "soir"
        if n <= 0 { return r == "midi" ? "Ce midi" : "Ce soir" }
        if n == 1 { return "Demain \(quand)" }
        guard let d = Temps.jour(j) else { return quand }
        let f = DateFormatter()
        f.locale = Temps.fr
        f.calendar = .nidoo
        f.dateFormat = "EEE"
        return "\(f.string(from: d).capitalized) \(quand)"
    }

    private func nom(_ p: Etat.Plat) -> String {
        guard let titre = p.t else { return Langue.tr("Un plat") }
        return PhotosRepas.catalogue[titre] == nil ? titre : Langue.tr(titre)
    }

    // ───────── Les morceaux ─────────

    private func entete(_ etat: Etat, _ prochain: Etat.Plat?) -> some View {
        let n = etat.choses("courses").count
        return HStack(spacing: 6) {
            // (plusieurs maisons, en moyen : la sienne prend la place du plat, et son nom tient en entier)
            if chez.fiche == nil || grand {
                if let photo = PhotosRepas.photo(prochain) {
                    Image(uiImage: photo).resizable().scaledToFit().frame(width: 28, height: 24).accessibilityHidden(true)
                } else {
                    Art("picto-repas").frame(width: 22, height: 22)
                }
            }
            Text("Repas de la semaine").font(Txt.titre(f)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.8).layoutPriority(1)
            MarqueMaison()
            Spacer(minLength: 2)
            if n > 0 && !grand {
                Vers("courses") {
                    HStack(spacing: 3) {
                        Art("picto-courses").frame(width: 15, height: 15)
                        Text("\(n)").font(rond(12)).foregroundStyle(Theme.encre)
                    }
                    .padding(.horizontal, 7)
                    .padding(.vertical, 2.5)
                    .socle(Capsule(), .white.opacity(0.85))
                }
            }
        }
    }

    /// La bande des sept jours (comme dans l'onglet Repas) : aujourd'hui en violet, un point sous les jours prévus.
    private func bande(_ plats: [Etat.Plat]) -> some View {
        let prevus = Set(plats.map(\.j))
        let lettre = DateFormatter()
        lettre.locale = Temps.fr
        lettre.calendar = .nidoo
        lettre.dateFormat = "EEEEE"
        return HStack(spacing: 4) {
            ForEach(Array(jours.enumerated()), id: \.offset) { i, d in
                let auj = i == 0
                Vers("repas/\(cleDe(d))") {
                    VStack(spacing: 0) {
                        Text(lettre.string(from: d).uppercased()).font(rond(9.5, .semibold))
                            .foregroundStyle(auj ? Color.white.opacity(0.85) : Theme.brume)
                        Text("\(Calendar.nidoo.component(.day, from: d))").font(rond(grand ? 14 : 13))
                            .foregroundStyle(auj ? Color.white : Theme.encre)
                        Circle()
                            .fill(prevus.contains(cleDe(d)) ? (auj ? Color.white : Theme.violet) : Color.clear)
                            .frame(width: 4, height: 4)
                            .padding(.top, 1)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 3)
                    .background(RoundedRectangle(cornerRadius: 10, style: .continuous).fill(auj ? Theme.violet : Color.white.opacity(0.7)))
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .frame(maxWidth: .infinity)
            }
        }
    }

    /// Le moyen : les n prochains repas prévus, dans une carte qui prend toute la hauteur libre.
    private func prochains(_ plats: [Etat.Plat], _ n: Int) -> some View {
        let restants = aServir(plats)
        var groupes: [(j: String, r: String, plats: [Etat.Plat])] = []
        for p in restants {
            if let i = groupes.firstIndex(where: { $0.j == p.j && $0.r == p.r }) { groupes[i].plats.append(p) } else { groupes.append((p.j, p.r, [p])) }
        }
        let montres = Array(groupes.prefix(n).enumerated())
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(montres, id: \.offset) { i, g in
                Vers("repas/\(g.j)") {
                    ligne(moment(g.j, g.r), g.plats, prochain: i == 0)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .ecartDessous(i == montres.count - 1, min: Esp.xs, max: Esp.s)
            }
            // seuls les repas d'aujourd'hui étaient prévus, et ils sont passés : la carte ne reste pas vide
            if montres.isEmpty {
                Text("Plus rien de prévu cette semaine").font(Txt.ligne).foregroundStyle(Theme.brume).lineLimit(1)
                Text("Planifie la suite dans NIDOO").font(Txt.detail).foregroundStyle(Theme.brume).lineLimit(1)
            }
        }
        .padding(.horizontal, Esp.m)
        .padding(.vertical, Esp.s)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .socle(RoundedRectangle(cornerRadius: 14, style: .continuous), .white.opacity(0.85))
    }

    private func ligne(_ quand: String, _ plats: [Etat.Plat], prochain: Bool = false) -> some View {
        HStack(spacing: 6) {
            Text(quand).font(prochain ? rond(12) : Txt.detail).foregroundStyle(prochain ? Theme.violetFonce : Theme.brume).lineLimit(1).minimumScaleFactor(0.75).frame(width: 82, alignment: .leading)
            if let emoji = plats.first?.e, !emoji.isEmpty { Text(emoji).font(.system(size: 14)) }
            Text(verbatim: plats.map(nom).joined(separator: " · ")).font(prochain ? rond(14, .heavy) : Txt.ligne).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.82)
            Spacer(minLength: 0)
        }
    }

    private func dessous(_ etat: Etat, _ plats: [Etat.Plat], jours n: Int, courses k: Int) -> some View {
        VStack(alignment: .leading, spacing: Esp.s) {
            semaine(plats, n)
            // les courses suivent la semaine ; la place libre va dessous, pas au milieu
            courses(etat, k).padding(.top, Esp.xs)
            Spacer(minLength: 0)
        }
    }

    /// Le grand : jour par jour (n jours au plus), le midi et le soir.
    private func semaine(_ plats: [Etat.Plat], _ n: Int) -> some View {
        let parJour = Dictionary(grouping: plats, by: \.j)
        let lesJours = Array(jours.map(cleDe).filter { parJour[$0] != nil }.prefix(n))
        // les jours s'écartent avec la place libre (6 à 12 points) : la carte grandit au lieu de laisser un trou dessous
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(lesJours.enumerated()), id: \.element) { i, j in
                HStack(alignment: .top, spacing: Esp.s) {
                    Text(etiquette(j)).font(Txt.detail).foregroundStyle(Theme.brume).lineLimit(1).frame(width: 58, alignment: .leading)
                    VStack(alignment: .leading, spacing: 2) {
                        ForEach(["midi", "soir"], id: \.self) { r in
                            let ps = (parJour[j] ?? []).filter { $0.r == r }
                            if !ps.isEmpty {
                                HStack(spacing: Esp.xs) {
                                    Image(systemName: r == "midi" ? "sun.max.fill" : "moon.fill").font(.system(size: 9, weight: .bold))
                                        .foregroundStyle(r == "midi" ? Theme.or : Theme.violet)
                                        .frame(width: 12)
                                    Text(verbatim: ps.map { [$0.e, nom($0)].compactMap { $0 }.joined(separator: " ") }.joined(separator: " · "))
                                        .font(Txt.ligne).foregroundStyle(Theme.encre).lineLimit(1)
                                }
                            }
                        }
                    }
                    Spacer(minLength: 0)
                }
                .ecartDessous(i == lesJours.count - 1, min: 6, max: Esp.m)
            }
        }
        .padding(.horizontal, Esp.m)
        .padding(.vertical, 10)
        .socle(RoundedRectangle(cornerRadius: 14, style: .continuous), .white.opacity(0.85))
    }

    /// « Auj. », « Demain », « Mer. 23 »
    private func etiquette(_ j: String) -> String {
        let n = Temps.dans(j, depuis: e.date)
        if n <= 0 { return "Auj." }
        if n == 1 { return "Demain" }
        guard let d = Temps.jour(j) else { return j }
        return Langue.date(d, "EEE d").capitalized
    }

    /// Le grand, en bas : les courses, à cocher d'ici (k lignes au plus ; à zéro, l'en-tête seul, qui mène aux courses).
    private func courses(_ etat: Etat, _ k: Int) -> some View {
        let liste = etat.choses("courses")
        return VStack(alignment: .leading, spacing: Esp.xs) {
            HStack(spacing: 6) {
                Art("picto-courses").frame(width: 18, height: 18)
                Text("Courses").font(rond(14)).foregroundStyle(Theme.encre)
                if !liste.isEmpty {
                    Text("\(liste.count)").font(rond(11.5)).foregroundStyle(.white)
                        .padding(.horizontal, 6).padding(.vertical, 1)
                        .background(Capsule().fill(Theme.violet))
                }
                Spacer(minLength: 0)
            }
            if liste.isEmpty {
                Text("Rien à acheter pour l’instant").font(Txt.detail).foregroundStyle(Theme.brume)
            } else {
                let montrees = liste.count > k ? max(k - 1, 0) : k
                ForEach(Array(liste.prefix(montrees))) { c in
                    BasculeChez(isOn: false, intent: CocherTache(id: c.id)) {
                        Text(verbatim: c.t).font(Txt.ligne).foregroundStyle(Theme.encre).lineLimit(1)
                    }
                    .toggleStyle(CaseACocher())
                }
                if liste.count > k && k > 0 {
                    VoirPlus(texte: montrees == 0 ? "Voir la liste dans NIDOO" : "Voir les \(liste.count - montrees) autres dans NIDOO", chemin: "courses")
                }
            }
        }
    }

    private var rien: some View {
        VStack(spacing: 3) {
            Text("Rien de prévu cette semaine").font(rond(13.5)).foregroundStyle(Theme.encre)
            Text("Planifie les repas dans NIDOO").font(rond(11.5, .medium)).foregroundStyle(Theme.brume)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
